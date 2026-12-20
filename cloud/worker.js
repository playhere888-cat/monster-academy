// 怪獸學院雲端同步後端 — Cloudflare Workers + D1（免費方案）
//
// API（錯誤一律回 { error: "中文訊息" }）：
//   POST /api/register  { email, password }            -> 201 { token, email }
//   POST /api/login     { email, password }            -> 200 { token, email }
//   GET  /api/progress  Authorization: Bearer <token>  -> 200 { code, updatedAt } | 404
//   PUT  /api/progress  Authorization: Bearer <token>  { code } -> 200 { updatedAt }
//   POST /api/logout    Authorization: Bearer <token>  -> 200 { ok: true }
//   POST /api/delete-account Authorization: Bearer <token> { password } -> 200 { ok: true }（刪帳號與全部關聯資料）
//   POST /api/forgot-password { email }                -> 200 { ok: true }（一律回成功，不洩漏是否註冊）
//   POST /api/reset-password  { token, password }      -> 200 { ok: true }
//   GET  /              健康檢查                        -> 200 { ok: true, service: "monster-academy-cloud" }
//
// 進度碼相容：code 就是前端 encodeProgress() 產生的 "MA1." + base64 字串，
// 原樣存、原樣回，前端拿回去直接 restoreProgress(code) 即可。
// 進度碼常超過 10 萬字、可能超過 D1 單列大小上限，所以內部切成多列存放
// （progress 表一列一塊），對外 API 完全看不到分塊。
//
// 安全：
// - 密碼 PBKDF2-HMAC-SHA256（每人隨機鹽，迭代次數存欄位，之後可調高）
// - session token 為 32 bytes 隨機值，資料庫只存它的 SHA-256 雜湊
// - 登入連續失敗 10 次鎖 15 分鐘
// - CORS 只允許 monster-academy.onrender.com 與 *.github.io（https）

const PBKDF2_ITERATIONS = 100000;
const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000; // 90 天
const MAX_FAILED_LOGINS = 10;
const LOCK_MS = 15 * 60 * 1000;
const MAX_CODE_CHARS = 5000000; // 進度碼上限 500 萬字
const CHUNK_CHARS = 500000; // 每列存 50 萬字，避開 D1 單列上限
const MAX_AUTH_BODY = 16384;
const MAX_PROGRESS_BODY = MAX_CODE_CHARS + 65536;
const RESET_TTL_MS = 60 * 60 * 1000; // 重設連結 1 小時有效
const MAX_RESET_PER_HOUR = 3; // 同一帳號每小時最多寄 3 封
const DEFAULT_SITE_URL = "https://monster-academy.onrender.com";

// ── CORS ──────────────────────────────────────────────────────────────
function allowedOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return null;
  let url;
  try {
    url = new URL(origin);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.toLowerCase();
  if (host === "monster-academy.onrender.com") return origin;
  if (host === "github.io" || host.endsWith(".github.io")) return origin;
  return null;
}

function corsHeaders(origin) {
  if (!origin) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(origin, status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin) },
  });
}

function fail(origin, status, message) {
  return json(origin, status, { error: message });
}

// ── 編碼小工具 ─────────────────────────────────────────────────────────
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToBase64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  }
  return btoa(bin);
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function bytesToBase64Url(bytes) {
  return bytesToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// ── 密碼與 token ───────────────────────────────────────────────────────
async function hashPassword(password, saltBytes, iterations) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: saltBytes, iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}

// 資料庫只存 token 的雜湊；有設 SESSION_PEPPER secret 就一起混入。
// 注意：改了 SESSION_PEPPER 之後舊 session 全部失效（重新登入即可）。
async function hashToken(env, token) {
  const pepper = env.SESSION_PEPPER || "";
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(pepper + ":" + token));
  return bytesToBase64(new Uint8Array(digest));
}

async function createSession(env, userId) {
  const token = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO sessions (token_hash, user_id, created_at, expires_at, last_used_at) VALUES (?, ?, ?, ?, ?)",
  )
    .bind(await hashToken(env, token), userId, now, now + SESSION_TTL_MS, now)
    .run();
  return token;
}

async function authenticate(request, env) {
  const header = request.headers.get("Authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match) return null;
  const row = await env.DB.prepare(
    "SELECT s.user_id AS user_id, s.expires_at AS expires_at, u.email AS email " +
      "FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?",
  )
    .bind(await hashToken(env, match[1].trim()))
    .first();
  if (!row || row.expires_at <= Date.now()) return null;
  return { userId: row.user_id, email: row.email, token: match[1].trim() };
}

// ── 請求驗證 ───────────────────────────────────────────────────────────
async function readJsonBody(request, maxBytes) {
  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > maxBytes) return { error: "資料太大了" };
  const text = await request.text();
  if (text.length > maxBytes) return { error: "資料太大了" };
  try {
    const body = JSON.parse(text);
    if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "格式不正確" };
    return { body };
  } catch {
    return { error: "格式不正確" };
  }
}

function normalizeEmail(value) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length < 3 || email.length > 254) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

function validPassword(value) {
  return typeof value === "string" && value.length >= 8 && value.length <= 128;
}

// 進度碼就是前端的 "MA1." + base64(JSON)。存之前先驗證解得開、
// 而且是完整的孩子存檔，避免把壞掉的資料蓋掉雲端上好的那份。
function validProgressCode(code) {
  if (typeof code !== "string") return false;
  if (code.length < 10 || code.length > MAX_CODE_CHARS) return false;
  if (!code.startsWith("MA1.")) return false;
  const payload = code.slice(4);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(payload)) return false;
  try {
    const data = JSON.parse(decoder.decode(base64ToBytes(payload)));
    return Boolean(
      data &&
        data.profile &&
        data.profile.grade &&
        data.profile.name &&
        data.profile.petId,
    );
  } catch {
    return false;
  }
}

// ── 路由 ───────────────────────────────────────────────────────────────
async function handleRegister(request, env, origin) {
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  const email = normalizeEmail(body.email);
  if (!email) return fail(origin, 400, "Email 格式不正確");
  if (!validPassword(body.password)) return fail(origin, 400, "密碼至少要 8 個字");

  const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ?")
    .bind(email)
    .first();
  if (existing) return fail(origin, 409, "這個 Email 已經註冊過了，請直接登入");

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashPassword(body.password, salt, PBKDF2_ITERATIONS);
  const userId = crypto.randomUUID();
  const now = Date.now();
  try {
    await env.DB.prepare(
      "INSERT INTO users (id, email, password_hash, password_salt, pbkdf2_iterations, failed_logins, locked_until, created_at, updated_at) " +
        "VALUES (?, ?, ?, ?, ?, 0, 0, ?, ?)",
    )
      .bind(userId, email, bytesToBase64(hash), bytesToBase64(salt), PBKDF2_ITERATIONS, now, now)
      .run();
  } catch (e) {
    // 兩個註冊請求同時進來的競態：UNIQUE 擋下後回同一個訊息
    if (String(e && e.message).includes("UNIQUE")) {
      return fail(origin, 409, "這個 Email 已經註冊過了，請直接登入");
    }
    throw e;
  }
  const token = await createSession(env, userId);
  return json(origin, 201, { token, email });
}

async function handleLogin(request, env, origin) {
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  const email = normalizeEmail(body.email);
  if (!email || typeof body.password !== "string" || !body.password) {
    return fail(origin, 400, "請輸入 Email 和密碼");
  }

  const user = await env.DB.prepare(
    "SELECT id, email, password_hash, password_salt, pbkdf2_iterations, failed_logins, locked_until FROM users WHERE email = ?",
  )
    .bind(email)
    .first();

  // 帳號不存在也跑一次雜湊，避免用回應時間猜出哪些 Email 有註冊
  const salt = user ? base64ToBytes(user.password_salt) : new Uint8Array(16);
  const iterations = user ? user.pbkdf2_iterations : PBKDF2_ITERATIONS;
  const hash = await hashPassword(body.password, salt, iterations);
  const passwordOk =
    user && timingSafeEqual(hash, base64ToBytes(user.password_hash));

  const now = Date.now();
  if (user && user.locked_until > now) {
    return fail(origin, 429, "登入失敗太多次，請 15 分鐘後再試");
  }
  if (!passwordOk) {
    if (user) {
      const failed = (user.failed_logins || 0) + 1;
      const lockedUntil = failed >= MAX_FAILED_LOGINS ? now + LOCK_MS : 0;
      await env.DB.prepare(
        "UPDATE users SET failed_logins = ?, locked_until = ?, updated_at = ? WHERE id = ?",
      )
        .bind(lockedUntil ? 0 : failed, lockedUntil, now, user.id)
        .run();
    }
    return fail(origin, 401, "Email 或密碼不正確");
  }

  if (user.failed_logins || user.locked_until) {
    await env.DB.prepare(
      "UPDATE users SET failed_logins = 0, locked_until = 0, updated_at = ? WHERE id = ?",
    )
      .bind(now, user.id)
      .run();
  }
  // 順手清掉過期 session，免得表一直長大
  await env.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now).run();
  const token = await createSession(env, user.id);
  return json(origin, 200, { token, email: user.email });
}

async function handleGetProgress(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  const { results } = await env.DB.prepare(
    "SELECT chunk, total_chunks, updated_at FROM progress WHERE user_id = ? ORDER BY chunk_index ASC",
  )
    .bind(auth.userId)
    .all();
  if (!results || results.length === 0) return fail(origin, 404, "雲端還沒有進度");
  if (results.length !== results[0].total_chunks) {
    return fail(origin, 500, "雲端進度不完整，請重新上傳");
  }
  const code = results.map((row) => row.chunk).join("");
  return json(origin, 200, {
    code,
    updatedAt: new Date(results[0].updated_at).toISOString(),
  });
}

async function handlePutProgress(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  const { body, error } = await readJsonBody(request, MAX_PROGRESS_BODY);
  if (error) return fail(origin, 413, error);
  if (!validProgressCode(body.code)) {
    return fail(origin, 400, "進度格式不正確，沒有上傳");
  }
  const code = body.code;
  const chunks = [];
  for (let i = 0; i < code.length; i += CHUNK_CHARS) {
    chunks.push(code.slice(i, i + CHUNK_CHARS));
  }
  const now = Date.now();
  const statements = [
    env.DB.prepare("DELETE FROM progress WHERE user_id = ?").bind(auth.userId),
    ...chunks.map((chunk, index) =>
      env.DB.prepare(
        "INSERT INTO progress (user_id, chunk_index, total_chunks, chunk, updated_at) VALUES (?, ?, ?, ?, ?)",
      ).bind(auth.userId, index, chunks.length, chunk, now),
    ),
  ];
  await env.DB.batch(statements); // D1 batch 是同一個交易，不會存到一半
  return json(origin, 200, { updatedAt: new Date(now).toISOString() });
}

async function handleLogout(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?")
    .bind(await hashToken(env, auth.token))
    .run();
  return json(origin, 200, { ok: true });
}


// ── 忘記密碼：Email 重設連結 ────────────────────────────────────────────
// 寄信服務（免費）：優先 Brevo（每天 300 封、驗證單一寄件信箱即可、免自有網域），
// 其次 Resend（每天 100 封，但寄給家長需先驗證自有網域）。
// 需要的 secret（Cloudflare 後台 Settings → Variables and Secrets，或 wrangler secret put）：
//   BREVO_API_KEY 或 RESEND_API_KEY（二選一，不要寫進程式或聊天室）
//   MAIL_FROM     已驗證的寄件信箱（例如家長看得懂的信箱）
// 選用：SITE_URL（重設連結指向的網站，預設正式站）
function mailConfigured(env) {
  return Boolean(env.MAIL_FROM && (env.BREVO_API_KEY || env.RESEND_API_KEY));
}

async function sendResetEmail(env, email, resetUrl) {
  const subject = "怪獸學院：重設家長帳號密碼";
  const text =
    "您好，這是怪獸學院家長帳號的密碼重設信。\n\n" +
    "請點下面的連結設定新密碼（1 小時內有效，只能用一次）：\n" + resetUrl + "\n\n" +
    "重設後請用新密碼登入，再按「下載進度」把孩子進度找回來。\n" +
    "如果不是您申請的，請忽略這封信，密碼不會被更改。\n\n怪獸學院";
  const html =
    "<div style=\"font-family:sans-serif;line-height:1.8;color:#24513a\">" +
    "<h2>怪獸學院：重設家長帳號密碼</h2>" +
    "<p>請點下面的按鈕設定新密碼（1 小時內有效，只能用一次）：</p>" +
    "<p><a href=\"" + resetUrl + "\" style=\"display:inline-block;background:#2e9e5b;color:#fff;" +
    "padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold\">設定新密碼</a></p>" +
    "<p>按鈕打不開時，複製這個網址貼到瀏覽器：<br>" + resetUrl + "</p>" +
    "<p>重設後請用新密碼登入，再按「下載進度」把孩子進度找回來。<br>" +
    "如果不是您申請的，請忽略這封信，密碼不會被更改。</p></div>";
  if (env.BREVO_API_KEY) {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": env.BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: { name: "怪獸學院", email: env.MAIL_FROM },
        to: [{ email }],
        subject, htmlContent: html, textContent: text,
      }),
    });
    if (!r.ok) throw new Error("Brevo 寄信失敗（" + r.status + "）");
    return;
  }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "怪獸學院 <" + env.MAIL_FROM + ">", to: [email], subject, html, text }),
  });
  if (!r.ok) throw new Error("Resend 寄信失敗（" + r.status + "）");
}

async function handleForgotPassword(request, env, origin) {
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  const email = normalizeEmail(body.email);
  if (!email) return fail(origin, 400, "Email 格式不正確");
  // 一律回成功，不讓人試出哪些 Email 有註冊；mailConfigured 只揭露功能是否已設定
  const reply = () => json(origin, 200, { ok: true, mailConfigured: mailConfigured(env) });
  if (!mailConfigured(env)) return reply();
  const user = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
  if (!user) return reply();
  const now = Date.now();
  const recent = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM password_resets WHERE user_id = ? AND created_at > ?",
  ).bind(user.id, now - 60 * 60 * 1000).first();
  if (recent && recent.n >= MAX_RESET_PER_HOUR) return reply(); // 太頻繁就默默不寄
  const token = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  // 舊連結先失效，一次只有一封有效
  await env.DB.batch([
    env.DB.prepare("DELETE FROM password_resets WHERE user_id = ? AND used_at = 0").bind(user.id),
    env.DB.prepare(
      "INSERT INTO password_resets (token_hash, user_id, created_at, expires_at, used_at) VALUES (?, ?, ?, ?, 0)",
    ).bind(await hashToken(env, token), user.id, now, now + RESET_TTL_MS),
  ]);
  const site = String(env.SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "");
  try {
    await sendResetEmail(env, email, site + "/?reset=" + encodeURIComponent(token));
  } catch (e) {
    console.error("reset email failed:", e && e.message ? e.message : e);
    // 寄信失敗也回成功（不洩漏帳號存在與否），站長從 Cloudflare log 看得到
  }
  return reply();
}

async function handleResetPassword(request, env, origin) {
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  if (typeof body.token !== "string" || !body.token) return fail(origin, 400, "重設連結不正確，請重新申請");
  if (!validPassword(body.password)) return fail(origin, 400, "新密碼至少要 8 個字");
  const row = await env.DB.prepare(
    "SELECT user_id, expires_at, used_at FROM password_resets WHERE token_hash = ?",
  ).bind(await hashToken(env, body.token.trim())).first();
  if (!row || row.used_at || row.expires_at <= Date.now()) {
    return fail(origin, 400, "重設連結已失效（超過 1 小時或已用過），請回家長專區重新申請");
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashPassword(body.password, salt, PBKDF2_ITERATIONS);
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare(
      "UPDATE users SET password_hash = ?, password_salt = ?, pbkdf2_iterations = ?, " +
        "failed_logins = 0, locked_until = 0, updated_at = ? WHERE id = ?",
    ).bind(bytesToBase64(hash), bytesToBase64(salt), PBKDF2_ITERATIONS, now, row.user_id),
    env.DB.prepare("UPDATE password_resets SET used_at = ? WHERE token_hash = ?")
      .bind(now, await hashToken(env, body.token.trim())),
    // 重設後所有裝置登出，避免舊登入被別人續用
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(row.user_id),
  ]);
  return json(origin, 200, { ok: true });
}


// ── 好同學好友模式（2026-12-20）────────────────────────────────────────
// 安全原則：只分享暱稱/怪獸/本週題數/連續天數/等級；不公開真名、Email、
// 錯題內容。加好友只能輸入好友碼送邀請，對方同意才成立；無自由聊天，
// 送星星只能選罐頭鼓勵語。家長可關閉（enabled=0 後別人看不到也加不了）。
const FRIEND_CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // 去掉易混淆字
const STAR_MESSAGES = 6; // 罐頭鼓勵語數量，前端對照顯示
const MAX_FRIENDS = 30;
const TEAM_MAX = 4;
const BOSS_HP = 120;

function taipeiWeekKey(now) {
  const d = new Date(now + 8 * 3600 * 1000); // 台北時間
  const day = (d.getUTCDay() + 6) % 7; // 週一=0
  d.setUTCDate(d.getUTCDate() - day);
  return d.getUTCFullYear() + "-" + (d.getUTCMonth() + 1) + "-" + d.getUTCDate();
}
function taipeiDayKey(now) {
  const d = new Date(now + 8 * 3600 * 1000);
  return d.getUTCFullYear() + "-" + (d.getUTCMonth() + 1) + "-" + d.getUTCDate();
}
function genFriendCode() {
  const b = crypto.getRandomValues(new Uint8Array(4));
  let s = "";
  for (let i = 0; i < 4; i++) s += FRIEND_CODE_CHARS[b[i] % FRIEND_CODE_CHARS.length];
  return "MON-" + s;
}
function cleanText(v, max) {
  if (typeof v !== "string") return "";
  return v.replace(/[<>&"']/g, "").trim().slice(0, max);
}
function clampInt(v, lo, hi) {
  const n = Math.floor(Number(v) || 0);
  return Math.min(hi, Math.max(lo, n));
}

async function getFriendProfile(env, userId) {
  return env.DB.prepare("SELECT * FROM friend_profiles WHERE user_id = ?").bind(userId).first();
}
function publicProfile(row, weekKey) {
  if (!row) return null;
  const sameWeek = row.week_key === weekKey;
  return {
    code: row.code,
    nickname: row.nickname || "小怪獸",
    petName: row.pet_name || "",
    grade: row.grade || 0,
    level: row.level || 1,
    weekTotal: sameWeek ? row.week_total : 0,
    weekCorrect: sameWeek ? row.week_correct : 0,
    streak: row.streak || 0,
    enabled: row.enabled !== 0,
    updatedAt: row.updated_at,
  };
}

// POST /api/friends/profile：同步自己的暱稱與本週成績；第一次自動生成好友碼
async function handleFriendProfile(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  const now = Date.now();
  const weekKey = taipeiWeekKey(now);
  const nickname = cleanText(body.nickname, 12) || "小怪獸";
  const petName = cleanText(body.petName, 12);
  const grade = clampInt(body.grade, 0, 6);
  const level = clampInt(body.level, 1, 30);
  const weekTotal = clampInt(body.weekTotal, 0, 100000);
  const weekCorrect = Math.min(weekTotal, clampInt(body.weekCorrect, 0, 100000));
  const streak = clampInt(body.streak, 0, 3650);
  const existing = await getFriendProfile(env, auth.userId);
  if (existing) {
    const enabled = body.enabled === undefined ? existing.enabled : body.enabled ? 1 : 0;
    await env.DB.prepare(
      "UPDATE friend_profiles SET nickname=?, pet_name=?, grade=?, level=?, week_key=?, week_total=?, week_correct=?, streak=?, enabled=?, updated_at=? WHERE user_id=?",
    ).bind(nickname, petName, grade, level, weekKey, weekTotal, weekCorrect, streak, enabled, now, auth.userId).run();
    return json(origin, 200, { me: publicProfile(await getFriendProfile(env, auth.userId), weekKey) });
  }
  const enabled = body.enabled === false ? 0 : 1;
  for (let tries = 0; tries < 8; tries++) {
    try {
      await env.DB.prepare(
        "INSERT INTO friend_profiles (user_id, code, nickname, pet_name, grade, level, week_key, week_total, week_correct, streak, enabled, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
      ).bind(auth.userId, genFriendCode(), nickname, petName, grade, level, weekKey, weekTotal, weekCorrect, streak, enabled, now, now).run();
      return json(origin, 200, { me: publicProfile(await getFriendProfile(env, auth.userId), weekKey) });
    } catch (e) {
      if (!String(e && e.message).includes("UNIQUE")) throw e; // 好友碼撞號就換一組
    }
  }
  return fail(origin, 500, "好友碼產生失敗，請再試一次");
}

// GET /api/friends：我的資料＋好友牆＋待處理邀請＋收到的星星＋我的隊伍
async function handleFriendList(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  const weekKey = taipeiWeekKey(Date.now());
  const me = await getFriendProfile(env, auth.userId);
  const { results: rels } = await env.DB.prepare(
    "SELECT f.id, f.status, f.requested_by, f.a_id, f.b_id FROM friendships f WHERE f.a_id=? OR f.b_id=?",
  ).bind(auth.userId, auth.userId).all();
  const friends = [], incoming = [], outgoing = [];
  for (const r of rels || []) {
    const otherId = r.a_id === auth.userId ? r.b_id : r.a_id;
    const other = await getFriendProfile(env, otherId);
    if (!other) continue;
    const item = { friendshipId: r.id, ...publicProfile(other, weekKey) };
    if (r.status === "accepted") { if (other.enabled !== 0) friends.push(item); }
    else if (r.requested_by === auth.userId) outgoing.push(item);
    else incoming.push(item);
  }
  friends.sort((x, y) => y.weekCorrect - x.weekCorrect || y.weekTotal - x.weekTotal);
  const { results: gifts } = await env.DB.prepare(
    "SELECT g.msg_idx, g.created_at, p.nickname, p.code FROM star_gifts g JOIN friend_profiles p ON p.user_id=g.from_id WHERE g.to_id=? ORDER BY g.created_at DESC LIMIT 20",
  ).bind(auth.userId).all();
  // 隊伍（本週的）
  let team = null;
  const myTeam = await env.DB.prepare(
    "SELECT t.* FROM teams t JOIN team_members m ON m.team_id=t.id WHERE m.user_id=? AND t.week_key=? ORDER BY t.created_at DESC",
  ).bind(auth.userId, weekKey).first();
  if (myTeam) {
    const { results: members } = await env.DB.prepare(
      "SELECT m.contributed, p.nickname, p.code, p.level FROM team_members m JOIN friend_profiles p ON p.user_id=m.user_id WHERE m.team_id=? ORDER BY m.contributed DESC",
    ).bind(myTeam.id).all();
    team = {
      id: myTeam.id, name: myTeam.name, bossHp: myTeam.boss_hp, bossMax: myTeam.boss_max,
      defeated: myTeam.boss_hp <= 0, members: (members || []).map((m) => ({
        nickname: m.nickname, code: m.code, level: m.level, contributed: m.contributed,
        isMe: me && m.code === me.code,
      })),
    };
  }
  return json(origin, 200, {
    me: publicProfile(me, weekKey), friends, incoming, outgoing,
    gifts: (gifts || []).map((g) => ({ msg: g.msg_idx, from: g.nickname, code: g.code, at: g.created_at })),
    team, weekKey,
  });
}

// POST /api/friends/request { code }
async function handleFriendRequest(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  const code = String(body.code || "").trim().toUpperCase();
  if (!/^MON-[A-Z0-9]{4}$/.test(code)) return fail(origin, 400, "好友碼格式不對，要像 MON-8K2P 這樣");
  const me = await getFriendProfile(env, auth.userId);
  if (!me) return fail(origin, 400, "先開啟好同學模式產生自己的好友碼");
  if (me.enabled === 0) return fail(origin, 403, "家長已關閉好同學模式");
  if (me.code === code) return fail(origin, 400, "這是你自己的好友碼喔");
  const target = await env.DB.prepare("SELECT * FROM friend_profiles WHERE code=?").bind(code).first();
  if (!target || target.enabled === 0) return fail(origin, 404, "找不到這個好友碼，請再確認一次");
  const [a, b] = [auth.userId, target.user_id].sort();
  const existing = await env.DB.prepare("SELECT * FROM friendships WHERE a_id=? AND b_id=?").bind(a, b).first();
  if (existing) {
    if (existing.status === "accepted") return fail(origin, 409, "你們已經是好同學了");
    return fail(origin, 409, existing.requested_by === auth.userId ? "邀請已送出，等對方同意" : "對方已經邀請你了，到邀請區按同意");
  }
  const count = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM friendships WHERE (a_id=? OR b_id=?) AND status='accepted'",
  ).bind(auth.userId, auth.userId).first();
  if (count && count.n >= MAX_FRIENDS) return fail(origin, 409, "好同學最多 " + MAX_FRIENDS + " 位");
  await env.DB.prepare(
    "INSERT INTO friendships (id, a_id, b_id, status, requested_by, created_at) VALUES (?,?,?,'pending',?,?)",
  ).bind(crypto.randomUUID(), a, b, auth.userId, Date.now()).run();
  return json(origin, 200, { ok: true, nickname: target.nickname });
}

// POST /api/friends/respond { friendshipId, accept }
async function handleFriendRespond(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  const rel = await env.DB.prepare("SELECT * FROM friendships WHERE id=?").bind(String(body.friendshipId || "")).first();
  if (!rel || (rel.a_id !== auth.userId && rel.b_id !== auth.userId)) return fail(origin, 404, "找不到這個邀請");
  if (body.accept) {
    if (rel.requested_by === auth.userId) return fail(origin, 400, "要等對方同意喔");
    await env.DB.prepare("UPDATE friendships SET status='accepted' WHERE id=?").bind(rel.id).run();
  } else {
    await env.DB.prepare("DELETE FROM friendships WHERE id=?").bind(rel.id).run();
  }
  return json(origin, 200, { ok: true });
}

// POST /api/friends/remove { friendshipId }（家長或孩子都可移除/取消邀請）
async function handleFriendRemove(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  await env.DB.prepare("DELETE FROM friendships WHERE id=? AND (a_id=? OR b_id=?)")
    .bind(String(body.friendshipId || ""), auth.userId, auth.userId).run();
  return json(origin, 200, { ok: true });
}

// POST /api/friends/star { code, msg }：送星星＋罐頭鼓勵語，每天每位好友一次
async function handleFriendStar(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  const code = String(body.code || "").trim().toUpperCase();
  const msg = clampInt(body.msg, 0, STAR_MESSAGES - 1);
  const target = await env.DB.prepare("SELECT * FROM friend_profiles WHERE code=?").bind(code).first();
  if (!target) return fail(origin, 404, "找不到這位好同學");
  const [a, b] = [auth.userId, target.user_id].sort();
  const rel = await env.DB.prepare("SELECT status FROM friendships WHERE a_id=? AND b_id=?").bind(a, b).first();
  if (!rel || rel.status !== "accepted") return fail(origin, 403, "要先成為好同學才能送星星");
  const day = taipeiDayKey(Date.now());
  const sent = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM star_gifts WHERE from_id=? AND to_id=? AND day=?",
  ).bind(auth.userId, target.user_id, day).first();
  if (sent && sent.n >= 1) return fail(origin, 409, "今天已經送過星星給他了，明天再送");
  await env.DB.prepare(
    "INSERT INTO star_gifts (id, from_id, to_id, msg_idx, day, created_at) VALUES (?,?,?,?,?,?)",
  ).bind(crypto.randomUUID(), auth.userId, target.user_id, msg, day, Date.now()).run();
  return json(origin, 200, { ok: true });
}

// POST /api/team/create { name }：建立本週隊伍（2–4 人，之後邀好友加入）
async function handleTeamCreate(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  const me = await getFriendProfile(env, auth.userId);
  if (!me || me.enabled === 0) return fail(origin, 403, "先開啟好同學模式");
  const weekKey = taipeiWeekKey(Date.now());
  const existing = await env.DB.prepare(
    "SELECT t.id FROM teams t JOIN team_members m ON m.team_id=t.id WHERE m.user_id=? AND t.week_key=?",
  ).bind(auth.userId, weekKey).first();
  if (existing) return fail(origin, 409, "你本週已經有隊伍了");
  const teamId = crypto.randomUUID();
  const name = cleanText(body.name, 16) || (me.nickname + "的隊伍");
  await env.DB.batch([
    env.DB.prepare("INSERT INTO teams (id, name, owner_id, boss_hp, boss_max, week_key, created_at) VALUES (?,?,?,?,?,?,?)")
      .bind(teamId, name, auth.userId, BOSS_HP, BOSS_HP, weekKey, Date.now()),
    env.DB.prepare("INSERT INTO team_members (team_id, user_id, contributed, joined_at) VALUES (?,?,0,?)")
      .bind(teamId, auth.userId, Date.now()),
  ]);
  return json(origin, 200, { ok: true, teamId });
}

// POST /api/team/add { code }：把已同意的好同學拉進本週隊伍（上限 4 人）
async function handleTeamAdd(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  const weekKey = taipeiWeekKey(Date.now());
  const team = await env.DB.prepare(
    "SELECT t.* FROM teams t JOIN team_members m ON m.team_id=t.id WHERE m.user_id=? AND t.week_key=?",
  ).bind(auth.userId, weekKey).first();
  if (!team) return fail(origin, 404, "先建立隊伍");
  const target = await env.DB.prepare("SELECT * FROM friend_profiles WHERE code=?")
    .bind(String(body.code || "").trim().toUpperCase()).first();
  if (!target || target.enabled === 0) return fail(origin, 404, "找不到這位好同學");
  const [a, b] = [auth.userId, target.user_id].sort();
  const rel = await env.DB.prepare("SELECT status FROM friendships WHERE a_id=? AND b_id=?").bind(a, b).first();
  if (!rel || rel.status !== "accepted") return fail(origin, 403, "只能邀請已同意的好同學");
  const cnt = await env.DB.prepare("SELECT COUNT(*) AS n FROM team_members WHERE team_id=?").bind(team.id).first();
  if (cnt && cnt.n >= TEAM_MAX) return fail(origin, 409, "隊伍最多 " + TEAM_MAX + " 人");
  const inTeam = await env.DB.prepare(
    "SELECT t.id FROM teams t JOIN team_members m ON m.team_id=t.id WHERE m.user_id=? AND t.week_key=?",
  ).bind(target.user_id, weekKey).first();
  if (inTeam) return fail(origin, 409, "他本週已經在別的隊伍了");
  await env.DB.prepare("INSERT INTO team_members (team_id, user_id, contributed, joined_at) VALUES (?,?,0,?)")
    .bind(team.id, target.user_id, Date.now()).run();
  return json(origin, 200, { ok: true });
}

// POST /api/team/hit { correct }：錯題闖關答對造成傷害（每人每天上限 30）
async function handleTeamHit(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  const weekKey = taipeiWeekKey(Date.now());
  const team = await env.DB.prepare(
    "SELECT t.* FROM teams t JOIN team_members m ON m.team_id=t.id WHERE m.user_id=? AND t.week_key=?",
  ).bind(auth.userId, weekKey).first();
  if (!team) return fail(origin, 404, "你本週還沒有隊伍");
  if (team.boss_hp <= 0) return json(origin, 200, { ok: true, bossHp: 0, defeated: true, damage: 0 });
  const day = taipeiDayKey(Date.now());
  const today = await env.DB.prepare(
    "SELECT COALESCE(SUM(damage),0) AS n FROM team_hits WHERE user_id=? AND day=?",
  ).bind(auth.userId, day).first();
  const remain = Math.max(0, 30 - (today ? today.n : 0));
  const damage = Math.min(clampInt(body.correct, 0, 20), remain, team.boss_hp);
  if (damage > 0) {
    await env.DB.batch([
      env.DB.prepare("UPDATE teams SET boss_hp = boss_hp - ? WHERE id=?").bind(damage, team.id),
      env.DB.prepare("UPDATE team_members SET contributed = contributed + ? WHERE team_id=? AND user_id=?")
        .bind(damage, team.id, auth.userId),
      env.DB.prepare("INSERT INTO team_hits (id, team_id, user_id, damage, day, created_at) VALUES (?,?,?,?,?,?)")
        .bind(crypto.randomUUID(), team.id, auth.userId, damage, day, Date.now()),
    ]);
  }
  const after = await env.DB.prepare("SELECT boss_hp FROM teams WHERE id=?").bind(team.id).first();
  return json(origin, 200, { ok: true, damage, bossHp: after.boss_hp, defeated: after.boss_hp <= 0, dailyRemain: remain - damage });
}

// POST /api/team/leave
async function handleTeamLeave(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  const weekKey = taipeiWeekKey(Date.now());
  const team = await env.DB.prepare(
    "SELECT t.id FROM teams t JOIN team_members m ON m.team_id=t.id WHERE m.user_id=? AND t.week_key=?",
  ).bind(auth.userId, weekKey).first();
  if (team) {
    await env.DB.prepare("DELETE FROM team_members WHERE team_id=? AND user_id=?").bind(team.id, auth.userId).run();
  }
  return json(origin, 200, { ok: true });
}


// ── 刪除帳號（2026-12-20）──────────────────────────────────────────────
// 刪 users 與全部關聯：sessions/password_resets/progress/好友/星星/隊伍。
async function deleteUserData(env, userId) {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM team_hits WHERE user_id=?").bind(userId),
    env.DB.prepare("DELETE FROM team_members WHERE user_id=?").bind(userId),
    env.DB.prepare("DELETE FROM teams WHERE owner_id=?").bind(userId),
    env.DB.prepare("DELETE FROM star_gifts WHERE from_id=? OR to_id=?").bind(userId, userId),
    env.DB.prepare("DELETE FROM friendships WHERE a_id=? OR b_id=? OR requested_by=?").bind(userId, userId, userId),
    env.DB.prepare("DELETE FROM friend_profiles WHERE user_id=?").bind(userId),
    env.DB.prepare("DELETE FROM progress WHERE user_id=?").bind(userId),
    env.DB.prepare("DELETE FROM password_resets WHERE user_id=?").bind(userId),
    env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(userId),
    env.DB.prepare("DELETE FROM users WHERE id=?").bind(userId),
  ]);
}
async function handleDeleteAccount(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  if (typeof body.password !== "string" || !body.password) return fail(origin, 400, "請輸入密碼確認刪除");
  const user = await env.DB.prepare(
    "SELECT id, password_hash, password_salt, pbkdf2_iterations FROM users WHERE id = ?",
  ).bind(auth.userId).first();
  if (!user) return fail(origin, 404, "帳號不存在");
  const hash = await hashPassword(body.password, base64ToBytes(user.password_salt), user.pbkdf2_iterations);
  if (!timingSafeEqual(hash, base64ToBytes(user.password_hash))) return fail(origin, 401, "密碼不正確，沒有刪除");
  await deleteUserData(env, auth.userId);
  return json(origin, 200, { ok: true, deleted: true });
}
// 一次性清理（站長 2026-12-20 要求刪除指定帳號）：只存 Email 的 SHA-256 雜湊，
// 部署後首次請求觸發刪除；驗證完成後移除本段再推送。
const ONE_TIME_DELETE_EMAIL_SHA256 = "2e9a17d62543cdcfa54b957baeefff6455719b3c4ebe97258e2ee70bffe3a136";
let oneTimeCleanupDone = false;
async function oneTimeCleanup(env) {
  if (oneTimeCleanupDone) return;
  oneTimeCleanupDone = true;
  const { results } = await env.DB.prepare("SELECT id, email FROM users").all();
  for (const u of results || []) {
    const digest = await crypto.subtle.digest("SHA-256", encoder.encode(String(u.email).trim().toLowerCase()));
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (hex === ONE_TIME_DELETE_EMAIL_SHA256) await deleteUserData(env, u.id);
  }
}

let schemaReady=false;
async function ensureSchema(env){
  if(schemaReady)return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE COLLATE NOCASE,password_hash TEXT NOT NULL,password_salt TEXT NOT NULL,pbkdf2_iterations INTEGER NOT NULL,failed_logins INTEGER NOT NULL DEFAULT 0,locked_until INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,created_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,last_used_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS password_resets (token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,created_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,used_at INTEGER NOT NULL DEFAULT 0)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_resets_user ON password_resets(user_id)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS friend_profiles (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,code TEXT NOT NULL UNIQUE,nickname TEXT NOT NULL DEFAULT '',pet_name TEXT NOT NULL DEFAULT '',grade INTEGER NOT NULL DEFAULT 0,level INTEGER NOT NULL DEFAULT 1,week_key TEXT NOT NULL DEFAULT '',week_total INTEGER NOT NULL DEFAULT 0,week_correct INTEGER NOT NULL DEFAULT 0,streak INTEGER NOT NULL DEFAULT 0,enabled INTEGER NOT NULL DEFAULT 1,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS friendships (id TEXT PRIMARY KEY,a_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,b_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,status TEXT NOT NULL DEFAULT 'pending',requested_by TEXT NOT NULL,created_at INTEGER NOT NULL,UNIQUE(a_id,b_id))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS star_gifts (id TEXT PRIMARY KEY,from_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,to_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,msg_idx INTEGER NOT NULL DEFAULT 0,day TEXT NOT NULL,created_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS teams (id TEXT PRIMARY KEY,name TEXT NOT NULL,owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,boss_hp INTEGER NOT NULL,boss_max INTEGER NOT NULL,week_key TEXT NOT NULL,created_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS team_members (team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,contributed INTEGER NOT NULL DEFAULT 0,joined_at INTEGER NOT NULL,PRIMARY KEY(team_id,user_id))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS team_hits (id TEXT PRIMARY KEY,team_id TEXT NOT NULL,user_id TEXT NOT NULL,damage INTEGER NOT NULL,day TEXT NOT NULL,created_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS progress (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,chunk_index INTEGER NOT NULL,total_chunks INTEGER NOT NULL,chunk TEXT NOT NULL,updated_at INTEGER NOT NULL,PRIMARY KEY (user_id, chunk_index))")
  ]);
  schemaReady=true;
}
export default {
  async fetch(request, env) {
    const origin = allowedOrigin(request);
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (request.method === "OPTIONS") {
      if (!origin) return fail(null, 403, "不允許的來源");
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    try {
      await ensureSchema(env);
      await oneTimeCleanup(env);
      if (path === "/" && request.method === "GET") {
        return json(origin, 200, { ok: true, service: "monster-academy-cloud" });
      }
      if (path === "/api/register" && request.method === "POST") {
        return await handleRegister(request, env, origin);
      }
      if (path === "/api/login" && request.method === "POST") {
        return await handleLogin(request, env, origin);
      }
      if (path === "/api/progress" && request.method === "GET") {
        return await handleGetProgress(request, env, origin);
      }
      if (path === "/api/progress" && request.method === "PUT") {
        return await handlePutProgress(request, env, origin);
      }
      if (path === "/api/logout" && request.method === "POST") {
        return await handleLogout(request, env, origin);
      }
      if (path === "/api/delete-account" && request.method === "POST") return await handleDeleteAccount(request, env, origin);
      if (path === "/api/forgot-password" && request.method === "POST") {
        return await handleForgotPassword(request, env, origin);
      }
      if (path === "/api/reset-password" && request.method === "POST") {
        return await handleResetPassword(request, env, origin);
      }
      if (path === "/api/friends" && request.method === "GET") return await handleFriendList(request, env, origin);
      if (path === "/api/friends/profile" && request.method === "POST") return await handleFriendProfile(request, env, origin);
      if (path === "/api/friends/request" && request.method === "POST") return await handleFriendRequest(request, env, origin);
      if (path === "/api/friends/respond" && request.method === "POST") return await handleFriendRespond(request, env, origin);
      if (path === "/api/friends/remove" && request.method === "POST") return await handleFriendRemove(request, env, origin);
      if (path === "/api/friends/star" && request.method === "POST") return await handleFriendStar(request, env, origin);
      if (path === "/api/team/create" && request.method === "POST") return await handleTeamCreate(request, env, origin);
      if (path === "/api/team/add" && request.method === "POST") return await handleTeamAdd(request, env, origin);
      if (path === "/api/team/hit" && request.method === "POST") return await handleTeamHit(request, env, origin);
      if (path === "/api/team/leave" && request.method === "POST") return await handleTeamLeave(request, env, origin);
      if (path.startsWith("/api/")) return fail(origin, 404, "找不到這個功能");
      return fail(origin, 404, "找不到這個頁面");
    } catch (e) {
      console.error("monster-academy-cloud error:", e && e.stack ? e.stack : e);
      return fail(origin, 500, "伺服器忙碌中，請稍後再試");
    }
  },
};
