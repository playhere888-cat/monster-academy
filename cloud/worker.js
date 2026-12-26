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
//   GET  /admin         站長監測後台（ADMIN_PASSWORD secret 保護）
//   POST /api/parent-link/create { code } -> { inviteCode, childToken }（孩子裝置，免註冊）
//   POST /api/parent-link/redeem { inviteCode } -> { parentToken, code }（家長手機，免註冊）
//   GET  /api/parent-link/phones / POST /api/parent-link/disconnect（孩子裝置：看連了幾支、全部中斷）
//   GET  /api/announcement                              -> 目前公告
//   POST /api/report    { type, name, message, version } -> 錯誤/留言同步進後台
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
const MAX_REPORT_BODY = 600000; // 留言可附 1 張壓縮截圖（JPEG data URL，約 360KB 內）
const REPORT_IMAGE_MAX_CHARS = 520000;
const REPORT_IMAGE_KEEP_MS = 90 * 24 * 60 * 60 * 1000; // 附圖保留 90 天，之後自動清除圖片只留文字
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

function json(origin, status, body, extraHeaders) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin), ...(extraHeaders || {}) },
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
  // ?meta=1：只回更新時間，前端上傳前比對有沒有其他裝置傳過新的（不必下載整份）
  if (new URL(request.url).searchParams.get("meta") === "1") {
    const at = await progressUpdatedAt(env, auth.userId);
    if (at === null) return fail(origin, 404, "雲端還沒有進度");
    return json(origin, 200, { updatedAt: at });
  }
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

async function progressUpdatedAt(env, userId) {
  const row = await env.DB.prepare("SELECT updated_at FROM progress WHERE user_id = ? LIMIT 1").bind(userId).first();
  return row ? new Date(row.updated_at).toISOString() : null;
}

async function handlePutProgress(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  const { body, error } = await readJsonBody(request, MAX_PROGRESS_BODY);
  if (error) return fail(origin, 413, error);
  if (!validProgressCode(body.code)) {
    return fail(origin, 400, "進度格式不正確，沒有上傳");
  }
  // 多裝置衝突檢查：前端帶 baseUpdatedAt（上次看到的雲端時間，沒有進度時為 null），
  // 跟現在雲端的不同就代表其他裝置傳過新的，不覆蓋。舊版前端不帶這個欄位，照舊直接覆蓋。
  if (Object.prototype.hasOwnProperty.call(body, "baseUpdatedAt")) {
    const cur = await progressUpdatedAt(env, auth.userId);
    if (cur !== (body.baseUpdatedAt || null)) {
      return json(origin, 409, { error: "其他裝置剛上傳了新進度，這次沒有覆蓋", conflict: true, updatedAt: cur });
    }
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
const FRIEND_TRIES_PER_HOUR = 10;  // 每個帳號每小時最多試 10 次好友碼（含打錯的），防止亂猜別人的碼
const FRIEND_TRIES_PER_DAY = 30;
const BOSS_HP = 120;
// 魔王每週變強：120 起、每週 +20 血、8 週循環（與前端 js/49-boss-map.js 同步）
function bossHpForWeek(weekKey) {
  const [y, m, d] = weekKey.split("-").map(Number);
  const weekIdx = Math.floor(Date.UTC(y, m - 1, d) / (7 * 86400000));
  return BOSS_HP + (((weekIdx % 8) + 8) % 8) * 20;
}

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
    weekDays: sameWeek ? Math.min(7, row.week_days || 0) : 0,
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
  const weekDays = clampInt(body.weekDays, 0, 7);
  const streak = clampInt(body.streak, 0, 3650);
  const dayKey = taipeiDayKey(now);
  const dayTotal = clampInt(body.todayTotal, 0, 100000);
  const dayCorrect = Math.min(dayTotal, clampInt(body.todayCorrect, 0, 100000));
  const existing = await getFriendProfile(env, auth.userId);
  if (existing) {
    const enabled = body.enabled === undefined ? existing.enabled : body.enabled ? 1 : 0;
    /* 同一週/同一天成績只進不退：第二台裝置沒玩過也不能把本週成績洗成 0 */
    const keepWeekTotal = existing.week_key === weekKey ? Math.max(existing.week_total || 0, weekTotal) : weekTotal;
    const keepWeekCorrect = existing.week_key === weekKey ? Math.max(existing.week_correct || 0, weekCorrect) : weekCorrect;
    const keepWeekDays = existing.week_key === weekKey ? Math.max(existing.week_days || 0, weekDays) : weekDays;
    const keepDayTotal = existing.day_key === dayKey ? Math.max(existing.day_total || 0, dayTotal) : dayTotal;
    const keepDayCorrect = existing.day_key === dayKey ? Math.max(existing.day_correct || 0, dayCorrect) : dayCorrect;
    await env.DB.prepare(
      "UPDATE friend_profiles SET nickname=?, pet_name=?, grade=?, level=?, week_key=?, week_total=?, week_correct=?, week_days=?, streak=?, enabled=?, day_key=?, day_total=?, day_correct=?, updated_at=? WHERE user_id=?",
    ).bind(nickname, petName, grade, level, weekKey, keepWeekTotal, keepWeekCorrect, keepWeekDays, streak, enabled, dayKey, keepDayTotal, keepDayCorrect, now, auth.userId).run();
    return json(origin, 200, { me: publicProfile(await getFriendProfile(env, auth.userId), weekKey) });
  }
  const enabled = body.enabled === false ? 0 : 1;
  for (let tries = 0; tries < 8; tries++) {
    try {
      await env.DB.prepare(
        "INSERT INTO friend_profiles (user_id, code, nickname, pet_name, grade, level, week_key, week_total, week_correct, week_days, streak, enabled, created_at, updated_at, day_key, day_total, day_correct) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      ).bind(auth.userId, genFriendCode(), nickname, petName, grade, level, weekKey, weekTotal, weekCorrect, weekDays, streak, enabled, now, now, dayKey, dayTotal, dayCorrect).run();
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
  const { results: tinv } = await env.DB.prepare(
    "SELECT i.id, t.name, p.nickname FROM team_invites i JOIN teams t ON t.id=i.team_id JOIN friend_profiles p ON p.user_id=i.from_id WHERE i.to_id=? AND i.week_key=? AND i.status='pending' ORDER BY i.created_at DESC LIMIT 10",
  ).bind(auth.userId, weekKey).all();
  const teamInvites = (tinv || []).map((x) => ({ id: x.id, teamName: x.name, from: x.nickname }));
  if (team) {
    const { results: tp } = await env.DB.prepare(
      "SELECT p.nickname, p.code FROM team_invites i JOIN friend_profiles p ON p.user_id=i.to_id WHERE i.team_id=? AND i.status='pending'",
    ).bind(team.id).all();
    team.pending = (tp || []).map((x) => ({ nickname: x.nickname, code: x.code }));
    const claimed = await env.DB.prepare("SELECT 1 AS x FROM boss_claims WHERE user_id=? AND week_key=?").bind(auth.userId, weekKey).first();
    team.claimed = Boolean(claimed);
  }
  return json(origin, 200, {
    me: publicProfile(me, weekKey), friends, incoming, outgoing, teamInvites,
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
  const nowTry = Date.now();
  const tries = await env.DB.prepare(
    "SELECT SUM(CASE WHEN created_at>? THEN 1 ELSE 0 END) AS h, COUNT(*) AS d FROM friend_code_tries WHERE user_id=? AND created_at>?",
  ).bind(nowTry - 3600000, auth.userId, nowTry - 86400000).first();
  if (tries && (tries.h || 0) >= FRIEND_TRIES_PER_HOUR) return fail(origin, 429, "好友碼試太多次了，請 1 小時後再試");
  if (tries && (tries.d || 0) >= FRIEND_TRIES_PER_DAY) return fail(origin, 429, "今天加好友試太多次了，明天再試");
  await env.DB.batch([
    env.DB.prepare("DELETE FROM friend_code_tries WHERE user_id=? AND created_at<?").bind(auth.userId, nowTry - 86400000),
    env.DB.prepare("INSERT INTO friend_code_tries (id, user_id, created_at) VALUES (?,?,?)").bind(crypto.randomUUID(), auth.userId, nowTry),
  ]);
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
  /* 邀請轟炸防護：自己送出待同意上限、對方待處理上限 */
  const outPending = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM friendships WHERE requested_by=? AND status='pending'",
  ).bind(auth.userId).first();
  if (outPending && outPending.n >= MAX_FRIENDS) return fail(origin, 429, "送出的邀請太多了，先等同學回覆");
  const inPending = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM friendships WHERE (a_id=? OR b_id=?) AND requested_by<>? AND status='pending'",
  ).bind(target.user_id, target.user_id, target.user_id).first();
  if (inPending && inPending.n >= MAX_FRIENDS) return fail(origin, 429, "對方待處理的邀請太多了，晚點再邀");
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
    const me = await getFriendProfile(env, auth.userId);
    if (!me || me.enabled === 0) return fail(origin, 403, "家長已關閉好同學模式");
    const count = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM friendships WHERE (a_id=? OR b_id=?) AND status='accepted'",
    ).bind(auth.userId, auth.userId).first();
    if (count && count.n >= MAX_FRIENDS) return fail(origin, 409, "好同學最多 " + MAX_FRIENDS + " 位");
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
  const meStar = await getFriendProfile(env, auth.userId);
  if (!meStar || meStar.enabled === 0) return fail(origin, 403, "家長已關閉好同學模式");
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
      .bind(teamId, name, auth.userId, bossHpForWeek(weekKey), bossHpForWeek(weekKey), weekKey, Date.now()),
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
  const meAdd = await getFriendProfile(env, auth.userId);
  if (!meAdd || meAdd.enabled === 0) return fail(origin, 403, "家長已關閉好同學模式");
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
  if (team.boss_hp <= 0) return fail(origin, 409, "本週魔王已經打敗了，下週再一起組隊");
  const inTeam = await env.DB.prepare(
    "SELECT t.id FROM teams t JOIN team_members m ON m.team_id=t.id WHERE m.user_id=? AND t.week_key=?",
  ).bind(target.user_id, weekKey).first();
  if (inTeam) return fail(origin, 409, "他本週已經在別的隊伍了");
  // 不直接拉進隊伍：先送邀請，對方同意（/api/team/respond）才入隊
  const pend = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM team_invites WHERE team_id=? AND status='pending'",
  ).bind(team.id).first();
  if (cnt && pend && cnt.n + pend.n >= TEAM_MAX) return fail(origin, 409, "隊伍加上等回覆的邀請已滿 " + TEAM_MAX + " 人");
  const old = await env.DB.prepare("SELECT status FROM team_invites WHERE team_id=? AND to_id=?").bind(team.id, target.user_id).first();
  if (old && old.status === "pending") return fail(origin, 409, "已經邀請了，等對方同意");
  if (old && old.status === "declined") return fail(origin, 409, "對方這週先不加入，下週再邀吧");
  await env.DB.prepare(
    "INSERT INTO team_invites (id, team_id, from_id, to_id, week_key, status, created_at) VALUES (?,?,?,?,?,'pending',?)",
  ).bind(crypto.randomUUID(), team.id, auth.userId, target.user_id, weekKey, Date.now()).run();
  return json(origin, 200, { ok: true, invited: true, nickname: target.nickname });
}
async function handleTeamRespond(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  const weekKey = taipeiWeekKey(Date.now());
  const inv = await env.DB.prepare("SELECT * FROM team_invites WHERE id=? AND to_id=?")
    .bind(String(body.inviteId || ""), auth.userId).first();
  if (!inv || inv.status !== "pending") return fail(origin, 404, "這個邀請已經不在了");
  if (!body.accept) {
    await env.DB.prepare("UPDATE team_invites SET status='declined' WHERE id=?").bind(inv.id).run();
    return json(origin, 200, { ok: true, joined: false });
  }
  if (inv.week_key !== weekKey) {
    await env.DB.prepare("UPDATE team_invites SET status='expired' WHERE id=?").bind(inv.id).run();
    return fail(origin, 409, "邀請已經過期了（每週一換新隊伍）");
  }
  const me = await getFriendProfile(env, auth.userId);
  if (!me || me.enabled === 0) return fail(origin, 403, "家長已關閉好同學模式");
  const team = await env.DB.prepare("SELECT * FROM teams WHERE id=?").bind(inv.team_id).first();
  if (!team || team.week_key !== weekKey) return fail(origin, 404, "這個隊伍已經不在了");
  if (team.boss_hp <= 0) return fail(origin, 409, "這隊已經打敗魔王了，下週再一起組隊");
  const [a, b] = [auth.userId, inv.from_id].sort();
  const rel = await env.DB.prepare("SELECT status FROM friendships WHERE a_id=? AND b_id=?").bind(a, b).first();
  if (!rel || rel.status !== "accepted") return fail(origin, 403, "你們已經不是好同學了");
  const inTeam = await env.DB.prepare(
    "SELECT t.id FROM teams t JOIN team_members m ON m.team_id=t.id WHERE m.user_id=? AND t.week_key=?",
  ).bind(auth.userId, weekKey).first();
  if (inTeam) return fail(origin, 409, "你本週已經有隊伍了，先離開原本的隊伍");
  const cnt = await env.DB.prepare("SELECT COUNT(*) AS n FROM team_members WHERE team_id=?").bind(team.id).first();
  if (cnt && cnt.n >= TEAM_MAX) return fail(origin, 409, "隊伍已經滿了");
  await env.DB.batch([
    env.DB.prepare("INSERT INTO team_members (team_id, user_id, contributed, joined_at) VALUES (?,?,0,?)")
      .bind(team.id, auth.userId, Date.now()),
    env.DB.prepare("UPDATE team_invites SET status='accepted' WHERE id=?").bind(inv.id),
    // 一週只能在一隊：其他待回覆的邀請一併婉拒
    env.DB.prepare("UPDATE team_invites SET status='declined' WHERE to_id=? AND week_key=? AND status='pending' AND id<>?")
      .bind(auth.userId, weekKey, inv.id),
  ]);
  return json(origin, 200, { ok: true, joined: true, teamName: team.name });
}
async function handleTeamClaim(request, env, origin) {
  const auth = await authenticate(request, env);
  if (!auth) return fail(origin, 401, "登入已過期，請重新登入");
  const weekKey = taipeiWeekKey(Date.now());
  const team = await env.DB.prepare(
    "SELECT t.*, m.contributed FROM teams t JOIN team_members m ON m.team_id=t.id WHERE m.user_id=? AND t.week_key=?",
  ).bind(auth.userId, weekKey).first();
  if (!team) return fail(origin, 404, "你本週還沒有隊伍");
  if (team.boss_hp > 0) return json(origin, 200, { ok: true, granted: false, reason: "魔王還沒被打敗" });
  if (!(team.contributed > 0)) return json(origin, 200, { ok: true, granted: false, reason: "這週沒有出手打魔王，下週一起打就能領獎勵" });
  const done = await env.DB.prepare("SELECT 1 AS x FROM boss_claims WHERE user_id=? AND week_key=?").bind(auth.userId, weekKey).first();
  if (done) return json(origin, 200, { ok: true, granted: false, reason: "本週獎勵已經領過了" });
  await env.DB.prepare("INSERT OR IGNORE INTO boss_claims (user_id, week_key, team_id, created_at) VALUES (?,?,?,?)")
    .bind(auth.userId, weekKey, team.id, Date.now()).run();
  return json(origin, 200, { ok: true, granted: true });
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
  const meHit = await getFriendProfile(env, auth.userId);
  if (!meHit || meHit.enabled === 0) return fail(origin, 403, "家長已關閉好同學模式");
  const memberCnt = await env.DB.prepare("SELECT COUNT(*) AS n FROM team_members WHERE team_id=?").bind(team.id).first();
  if (!memberCnt || memberCnt.n < 2) return fail(origin, 409, "隊伍要 2 人以上才能打魔王，先邀一位好同學");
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



// ── 家長邀請碼串接（2026-12-22 新定義）──────────────────────────────
// 孩子裝置產生 8 碼邀請碼（24 小時有效、只存雜湊），家長手機輸入即連、免註冊。
// 孩子端拿 childToken 之後自動上傳；家長端兌換拿 parentToken 之後唯讀抓最新。
// 兌換限流：同來源每小時最多試 10 次，防亂猜；IPv6 以前四段（/64，同一戶）算同一來源，換位址不能重算。
// 孩子端可以看到連了幾支、一次中斷所有家長手機（2026-12-26）。重新產生邀請碼不會中斷已連接的，才能再連第二支。
const INVITE_TTL_MS = 24 * 60 * 60 * 1000;
const INVITE_DIGITS = 8;
const INVITE_TRIES_PER_HOUR = 10;
function inviteSource(ip) {
  if (!ip.includes(":")) return ip;
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (v4) return v4[1];
  const [head, tail] = ip.toLowerCase().split("::");
  const a = head ? head.split(":") : [], b = tail ? tail.split(":") : [];
  const full = tail === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b];
  return full.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}
async function inviteIpHash(request, env) {
  const ip = inviteSource(request.headers.get("CF-Connecting-IP") || "unknown");
  return bytesToBase64(await sha256Bytes((env.SESSION_PEPPER || "") + ":invite-ip:" + ip));
}
function genInviteCode() {
  const max = 10 ** INVITE_DIGITS, limit = Math.floor(2 ** 32 / max) * max;
  let n;
  do { n = crypto.getRandomValues(new Uint32Array(1))[0]; } while (n >= limit); // 每組碼機率一樣
  return String(n % max).padStart(INVITE_DIGITS, "0");
}
async function storeLinkProgress(env, linkId, code) {
  const chunks = [];
  for (let i = 0; i < code.length; i += CHUNK_CHARS) chunks.push(code.slice(i, i + CHUNK_CHARS));
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM parent_link_progress WHERE link_id = ?").bind(linkId),
    ...chunks.map((chunk, index) =>
      env.DB.prepare(
        "INSERT INTO parent_link_progress (link_id, chunk_index, total_chunks, chunk, updated_at) VALUES (?, ?, ?, ?, ?)",
      ).bind(linkId, index, chunks.length, chunk, now),
    ),
    env.DB.prepare("UPDATE parent_links SET updated_at = ? WHERE id = ?").bind(now, linkId),
  ]);
  return new Date(now).toISOString();
}
async function readLinkProgress(env, linkId) {
  const { results } = await env.DB.prepare(
    "SELECT chunk, total_chunks, updated_at FROM parent_link_progress WHERE link_id = ? ORDER BY chunk_index ASC",
  ).bind(linkId).all();
  if (!results || !results.length) return null;
  if (results.length !== results[0].total_chunks) return null;
  return { code: results.map((r) => r.chunk).join(""), updatedAt: new Date(results[0].updated_at).toISOString() };
}
async function linkByToken(env, request, column) {
  const header = request.headers.get("Authorization") || "";
  const m = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!m) return null;
  return env.DB.prepare("SELECT * FROM parent_links WHERE " + column + " = ?")
    .bind(await hashToken(env, m[1].trim())).first();
}
async function linkedPhones(env, linkId) {
  const { results } = await env.DB.prepare(
    "SELECT created_at FROM parent_link_parents WHERE link_id = ? ORDER BY created_at DESC LIMIT 50",
  ).bind(linkId).all();
  return (results || []).map((r) => new Date(r.created_at).toISOString());
}
// 孩子手機查連了幾支家長手機（只回連接時間）
async function handleParentLinkPhones(request, env, origin) {
  const link = await linkByToken(env, request, "child_token_hash");
  if (!link) return fail(origin, 401, "連接已失效，請重新產生邀請碼");
  return json(origin, 200, { phones: await linkedPhones(env, link.id) });
}
// 孩子手機中斷所有家長手機：刪掉家長端憑證，還沒用的邀請碼也一起作廢
async function handleParentLinkDisconnect(request, env, origin) {
  const link = await linkByToken(env, request, "child_token_hash");
  if (!link) return fail(origin, 401, "連接已失效，請重新產生邀請碼");
  await env.DB.batch([
    env.DB.prepare("UPDATE parent_links SET invite_code_hash = '', invite_expires_at = 0, updated_at = ? WHERE id = ?").bind(Date.now(), link.id),
    env.DB.prepare("DELETE FROM parent_link_parents WHERE link_id = ?").bind(link.id),
  ]);
  return json(origin, 200, { ok: true, phones: [] });
}
async function handleParentLinkCreate(request, env, origin) {
  const { body, error } = await readJsonBody(request, MAX_PROGRESS_BODY);
  if (error) return fail(origin, 413, error);
  if (!validProgressCode(body.code)) return fail(origin, 400, "進度格式不正確，沒有建立連接");
  const now = Date.now();
  const linkId = crypto.randomUUID();
  const childToken = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const inviteCode = genInviteCode();
  await env.DB.prepare(
    "INSERT INTO parent_links (id, child_token_hash, parent_token_hash, invite_code_hash, invite_expires_at, created_at, updated_at) VALUES (?, ?, '', ?, ?, ?, ?)",
  ).bind(linkId, await hashToken(env, childToken), await hashToken(env, "invite:" + inviteCode), now + INVITE_TTL_MS, now, now).run();
  const updatedAt = await storeLinkProgress(env, linkId, body.code);
  return json(origin, 201, { inviteCode, childToken, expiresAt: new Date(now + INVITE_TTL_MS).toISOString(), updatedAt });
}
async function handleParentLinkRefresh(request, env, origin) {
  const link = await linkByToken(env, request, "child_token_hash");
  if (!link) return fail(origin, 401, "連接已失效，請重新產生邀請碼");
  const { body, error } = await readJsonBody(request, MAX_PROGRESS_BODY);
  if (error) return fail(origin, 413, error);
  if (!validProgressCode(body.code)) return fail(origin, 400, "進度格式不正確");
  const now = Date.now();
  const inviteCode = genInviteCode();
  await env.DB.prepare("UPDATE parent_links SET invite_code_hash = ?, invite_expires_at = ? WHERE id = ?")
    .bind(await hashToken(env, "invite:" + inviteCode), now + INVITE_TTL_MS, link.id).run();
  const updatedAt = await storeLinkProgress(env, link.id, body.code);
  return json(origin, 200, { inviteCode, expiresAt: new Date(now + INVITE_TTL_MS).toISOString(), updatedAt });
}
async function handleParentLinkPut(request, env, origin) {
  const link = await linkByToken(env, request, "child_token_hash");
  if (!link) return fail(origin, 401, "連接已失效");
  const { body, error } = await readJsonBody(request, MAX_PROGRESS_BODY);
  if (error) return fail(origin, 413, error);
  if (!validProgressCode(body.code)) return fail(origin, 400, "進度格式不正確，沒有上傳");
  const updatedAt = await storeLinkProgress(env, link.id, body.code);
  return json(origin, 200, { updatedAt });
}
async function handleParentLinkRedeem(request, env, origin) {
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  const code = typeof body.inviteCode === "string" ? body.inviteCode.replace(/\D/g, "") : "";
  if (code.length !== INVITE_DIGITS) return fail(origin, 400, "邀請碼是 " + INVITE_DIGITS + " 個數字。如果拿到的是舊的 6 碼，請在孩子手機重新產生");
  const now = Date.now();
  const ipHash = await inviteIpHash(request, env);
  // 計次和寫入在同一句完成，同時送很多次也不會超過上限
  const allowed = await env.DB.prepare(
    "INSERT INTO parent_invite_tries (id, ip_hash, created_at) SELECT ?, ?, ? " +
      "WHERE (SELECT COUNT(*) FROM parent_invite_tries WHERE ip_hash = ? AND created_at > ?) < ? RETURNING id",
  ).bind(crypto.randomUUID(), ipHash, now, ipHash, now - 3600 * 1000, INVITE_TRIES_PER_HOUR).first();
  if (!allowed) return fail(origin, 429, "邀請碼試太多次了，請 1 小時後再試");
  const link = await env.DB.prepare(
    "SELECT * FROM parent_links WHERE invite_code_hash = ? AND invite_expires_at > ? ORDER BY created_at DESC LIMIT 1",
  ).bind(await hashToken(env, "invite:" + code), now).first();
  if (!link) return fail(origin, 404, "邀請碼不正確或已過期（24 小時），請小朋友裝置重新產生一組");
  const parentToken = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.prepare("INSERT INTO parent_link_parents (token_hash, link_id, created_at) VALUES (?, ?, ?)")
    .bind(await hashToken(env, parentToken), link.id, now).run();
  const prog = await readLinkProgress(env, link.id);
  return json(origin, 200, { parentToken, code: prog ? prog.code : null, updatedAt: prog ? prog.updatedAt : null });
}
async function handleParentLinkGet(request, env, origin) {
  const header = request.headers.get("Authorization") || "";
  const m = /^Bearer\s+(.+)$/i.exec(header.trim());
  const row = m ? await env.DB.prepare("SELECT link_id FROM parent_link_parents WHERE token_hash = ?")
    .bind(await hashToken(env, m[1].trim())).first() : null;
  const link = row ? { id: row.link_id } : null;
  if (!link) return fail(origin, 401, "連接已失效，請重新輸入邀請碼");
  const prog = await readLinkProgress(env, link.id);
  if (!prog) return fail(origin, 404, "還沒有進度");
  return json(origin, 200, prog);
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

// ── 站長監測後台（2026-12-20）──────────────────────────────────────────
// 入口 GET /admin；API /api/admin/*。管理員密碼只讀 Cloudflare secret
// ADMIN_PASSWORD（不寫進公開 repo）；未設定時後台停用。登入失敗依來源
// IP 雜湊鎖定。登入成功發 30 天簽章 cookie 記住裝置（HttpOnly，密碼不存
// 前端），同時保留 12 小時 Bearer token 相容舊版。後台只看營運統計與
// 帳號 metadata，不讀孩子答題內容（progress 只算大小與最後同步時間）。
const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const ADMIN_COOKIE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const ADMIN_COOKIE_NAME = "ma-admin";
const ADMIN_MAX_FAILED = 8;
const QUESTION_BANK_FALLBACK = 50000;

function taipeiDayStart(now) {
  const d = new Date(now + 8 * 3600 * 1000);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - 8 * 3600 * 1000;
}
async function sha256Bytes(text) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(text)));
}
async function adminIpHash(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  return bytesToBase64(await sha256Bytes((env.SESSION_PEPPER || "") + ":admin-ip:" + ip));
}
// 記住裝置 cookie：值 = 到期時間.簽章，簽章金鑰由 ADMIN_PASSWORD 衍生
// （改密碼後舊 cookie 自動失效）。密碼本身不進 cookie、也不存前端。
async function adminCookieSignature(env, expiresAt) {
  const keyBytes = await sha256Bytes("ma-admin-cookie-key:" + String(env.ADMIN_PASSWORD || ""));
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode("ma-admin:" + expiresAt));
  return bytesToBase64Url(new Uint8Array(sig));
}
async function adminCookieHeader(env, expiresAt) {
  const value = expiresAt + "." + (await adminCookieSignature(env, expiresAt));
  return ADMIN_COOKIE_NAME + "=" + value + "; Path=/; Max-Age=" + Math.floor(ADMIN_COOKIE_TTL_MS / 1000) +
    "; HttpOnly; Secure; SameSite=Lax";
}
function adminCookieClearHeader() {
  return ADMIN_COOKIE_NAME + "=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax";
}
async function adminCookieValid(request, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const cookie = request.headers.get("Cookie") || "";
  const match = new RegExp("(?:^|;\\s*)" + ADMIN_COOKIE_NAME + "=([0-9]+)\\.([A-Za-z0-9_-]+)").exec(cookie);
  if (!match) return false;
  const expiresAt = Number(match[1]);
  if (!expiresAt || expiresAt <= Date.now() || expiresAt > Date.now() + ADMIN_COOKIE_TTL_MS + 60000) return false;
  const expected = await adminCookieSignature(env, expiresAt);
  return timingSafeEqual(encoder.encode(match[2]), encoder.encode(expected));
}
async function adminAuthenticate(request, env) {
  if (await adminCookieValid(request, env)) return true;
  const header = request.headers.get("Authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match) return false;
  const row = await env.DB.prepare(
    "SELECT expires_at FROM admin_sessions WHERE token_hash = ?",
  ).bind(await hashToken(env, "admin:" + match[1].trim())).first();
  return Boolean(row && row.expires_at > Date.now());
}
async function requireAdmin(request, env, origin) {
  if (!env.ADMIN_PASSWORD) return fail(origin, 503, "後台尚未設定管理員密碼（Cloudflare secret ADMIN_PASSWORD）");
  if (!(await adminAuthenticate(request, env))) return fail(origin, 401, "請先登入後台");
  return null;
}
async function handleAdminLogin(request, env, origin) {
  if (!env.ADMIN_PASSWORD) return fail(origin, 503, "後台尚未設定管理員密碼（Cloudflare secret ADMIN_PASSWORD）");
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  const ipHash = await adminIpHash(request, env);
  const now = Date.now();
  const guard = await env.DB.prepare(
    "SELECT failed, locked_until FROM admin_login_guard WHERE ip_hash = ?",
  ).bind(ipHash).first();
  if (guard && guard.locked_until > now) return fail(origin, 429, "登入失敗太多次，請 15 分鐘後再試");
  const given = typeof body.password === "string" ? body.password : "";
  const ok = timingSafeEqual(await sha256Bytes(given), await sha256Bytes(String(env.ADMIN_PASSWORD)));
  if (!ok) {
    const failed = (guard ? guard.failed || 0 : 0) + 1;
    const locked = failed >= ADMIN_MAX_FAILED ? now + LOCK_MS : 0;
    await env.DB.prepare(
      "INSERT INTO admin_login_guard (ip_hash, failed, locked_until, updated_at) VALUES (?, ?, ?, ?) " +
      "ON CONFLICT(ip_hash) DO UPDATE SET failed = excluded.failed, locked_until = excluded.locked_until, updated_at = excluded.updated_at",
    ).bind(ipHash, locked ? 0 : failed, locked, now).run();
    return fail(origin, 401, "管理員密碼不正確");
  }
  await env.DB.batch([
    env.DB.prepare("DELETE FROM admin_login_guard WHERE ip_hash = ?").bind(ipHash),
    env.DB.prepare("DELETE FROM admin_sessions WHERE expires_at <= ?").bind(now),
  ]);
  const token = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.prepare(
    "INSERT INTO admin_sessions (token_hash, created_at, expires_at, last_used_at) VALUES (?, ?, ?, ?)",
  ).bind(await hashToken(env, "admin:" + token), now, now + ADMIN_SESSION_TTL_MS, now).run();
  const cookieExpiresAt = now + ADMIN_COOKIE_TTL_MS;
  return json(origin, 200, {
    token,
    expiresAt: new Date(now + ADMIN_SESSION_TTL_MS).toISOString(),
    rememberedUntil: new Date(cookieExpiresAt).toISOString(),
  }, { "Set-Cookie": await adminCookieHeader(env, cookieExpiresAt) });
}
async function handleAdminLogout(request, env, origin) {
  const denied = await requireAdmin(request, env, origin);
  if (denied) return denied;
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (token) {
    await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash = ?")
      .bind(await hashToken(env, "admin:" + token)).run();
  }
  return json(origin, 200, { ok: true }, { "Set-Cookie": adminCookieClearHeader() });
}
async function countRow(env, sql, ...args) {
  const row = await env.DB.prepare(sql).bind(...args).first();
  return row ? Number(row.n || 0) : 0;
}
async function siteMeta() {
  try {
    const r = await fetch(DEFAULT_SITE_URL + "/?admin-meta=" + Date.now(), {
      headers: { "Cache-Control": "no-cache" },
    });
    if (!r.ok) throw new Error("site " + r.status);
    const html = await r.text();
    // 更新紀錄第一筆就是最新題數，寫法有「題庫新增 N 題（共 M 題）」與舊的
    // 「題庫擴充 …：M 題」；優先抓「共 M 題」，避免抓到新增題數或舊紀錄。
    const bank = /題庫(?:新增|擴充)[^<]*?共\s*([\d,]+)\s*題/.exec(html) ||
      /題庫擴充[^<]*?([\d,]+)\s*題/.exec(html);
    const ver = /name="ma-version" content="([^"]+)"/.exec(html) ||
      /js\/01b?-question-bank[^"]*\?v=([A-Za-z0-9_-]+)/.exec(html);
    return {
      questionBank: bank ? Number(bank[1].replace(/,/g, "")) : QUESTION_BANK_FALLBACK,
      siteVersion: ver ? ver[1] : "未知",
      siteOk: true,
    };
  } catch (e) {
    return { questionBank: QUESTION_BANK_FALLBACK, siteVersion: "讀取失敗", siteOk: false };
  }
}
// ── 模式使用統計（2026-12-21）：只存日期×模式×次數，不記個人/IP/年級/帳號 ──
const MODE_LABELS = {
  quiz: "練習挑戰", stage: "闖關", daily: "加分回合", timed: "計時挑戰",
  speed: "速算", contest: "競賽模擬", sprint: "考前衝刺", micro: "微課程",
  subject: "科目玩法", knowledge: "章節魔王", wrong: "錯題重練／魔王",
  weak: "弱點專練", teach: "教學", world: "知識冒險", today: "今日任務",
  mastery: "精熟試煉",
};
async function handleModeHit(request, env, origin) {
  if (!origin) return fail(origin, 403, "不允許的來源");
  const { body, error } = await readJsonBody(request, 1024);
  if (error) return fail(origin, 400, error);
  const mode = String(body.mode || "");
  if (!Object.prototype.hasOwnProperty.call(MODE_LABELS, mode)) {
    return fail(origin, 400, "未知的模式");
  }
  await env.DB.prepare(
    "INSERT INTO mode_daily (day, mode, count) VALUES (?, ?, 1) " +
    "ON CONFLICT(day, mode) DO UPDATE SET count = count + 1",
  ).bind(taipeiDayKey(Date.now()), mode).run();
  return json(origin, 200, { ok: true });
}
async function modeStats(env, now) {
  const days = [];
  for (let i = 0; i < 7; i++) days.push(taipeiDayKey(now - i * 86400000));
  const today = days[0];
  const placeholders = days.map(() => "?").join(",");
  const { results } = await env.DB.prepare(
    "SELECT mode, " +
    "SUM(CASE WHEN day = ? THEN count ELSE 0 END) AS today, " +
    "SUM(CASE WHEN day IN (" + placeholders + ") THEN count ELSE 0 END) AS week, " +
    "SUM(count) AS total FROM mode_daily GROUP BY mode",
  ).bind(today, ...days).all();
  const byMode = {};
  for (const r of results || []) byMode[r.mode] = r;
  return Object.keys(MODE_LABELS).map((mode) => ({
    mode, label: MODE_LABELS[mode],
    today: byMode[mode] ? Number(byMode[mode].today || 0) : 0,
    week: byMode[mode] ? Number(byMode[mode].week || 0) : 0,
    total: byMode[mode] ? Number(byMode[mode].total || 0) : 0,
  })).sort((a, b) => b.total - a.total || b.week - a.week);
}
async function handleAdminOverview(request, env, origin) {
  const denied = await requireAdmin(request, env, origin);
  if (denied) return denied;
  const now = Date.now();
  const dayStart = taipeiDayStart(now);
  const dayKey = taipeiDayKey(now);
  const weekKey = taipeiWeekKey(now);
  const meta = await siteMeta();
  const today = await env.DB.prepare(
    "SELECT COALESCE(SUM(day_total),0) AS total, COALESCE(SUM(day_correct),0) AS correct " +
    "FROM friend_profiles WHERE day_key = ?",
  ).bind(dayKey).first();
  const announcement = await env.DB.prepare(
    "SELECT id, title, body, enabled, created_at, updated_at FROM announcements ORDER BY updated_at DESC LIMIT 1",
  ).first();
  return json(origin, 200, {
    generatedAt: new Date(now).toISOString(),
    overview: {
      users: await countRow(env, "SELECT COUNT(*) AS n FROM users"),
      newUsersToday: await countRow(env, "SELECT COUNT(*) AS n FROM users WHERE created_at >= ?", dayStart),
      activeToday: await countRow(env,
        "SELECT COUNT(*) AS n FROM (" +
        "SELECT user_id FROM progress WHERE updated_at >= ? UNION " +
        "SELECT user_id FROM friend_profiles WHERE updated_at >= ? UNION " +
        "SELECT user_id FROM sessions WHERE created_at >= ?)",
        dayStart, dayStart, dayStart),
      answersToday: today ? Number(today.total || 0) : 0,
      correctToday: today ? Number(today.correct || 0) : 0,
      questionBank: meta.questionBank,
      progressAccounts: await countRow(env, "SELECT COUNT(DISTINCT user_id) AS n FROM progress"),
      progressBytes: await countRow(env, "SELECT COALESCE(SUM(LENGTH(chunk)),0) AS n FROM progress"),
    },
    friends: {
      profiles: await countRow(env, "SELECT COUNT(*) AS n FROM friend_profiles"),
      enabledProfiles: await countRow(env, "SELECT COUNT(*) AS n FROM friend_profiles WHERE enabled != 0"),
      acceptedPairs: await countRow(env, "SELECT COUNT(*) AS n FROM friendships WHERE status = 'accepted'"),
      pendingInvites: await countRow(env, "SELECT COUNT(*) AS n FROM friendships WHERE status = 'pending'"),
      starsToday: await countRow(env, "SELECT COUNT(*) AS n FROM star_gifts WHERE day = ?", dayKey),
      starsTotal: await countRow(env, "SELECT COUNT(*) AS n FROM star_gifts"),
      teamsThisWeek: await countRow(env, "SELECT COUNT(*) AS n FROM teams WHERE week_key = ?", weekKey),
      teamMembersThisWeek: await countRow(env,
        "SELECT COUNT(*) AS n FROM team_members m JOIN teams t ON t.id = m.team_id WHERE t.week_key = ?", weekKey),
      defeatedThisWeek: await countRow(env,
        "SELECT COUNT(*) AS n FROM teams WHERE week_key = ? AND boss_hp <= 0", weekKey),
      weeklyChallengeUsers: await countRow(env,
        "SELECT COUNT(*) AS n FROM friend_profiles WHERE week_key = ? AND week_total > 0", weekKey),
      weeklyAnswers: await countRow(env,
        "SELECT COALESCE(SUM(week_total),0) AS n FROM friend_profiles WHERE week_key = ?", weekKey),
      weeklyCorrect: await countRow(env,
        "SELECT COALESCE(SUM(week_correct),0) AS n FROM friend_profiles WHERE week_key = ?", weekKey),
    },
    system: {
      ok: true,
      siteOk: meta.siteOk,
      siteVersion: meta.siteVersion,
      mailConfigured: mailConfigured(env),
      adminConfigured: Boolean(env.ADMIN_PASSWORD),
      unresolvedErrors: await countRow(env,
        "SELECT COUNT(*) AS n FROM site_reports WHERE type = 'error' AND resolved_at = 0"),
      unresolvedMessages: await countRow(env,
        "SELECT COUNT(*) AS n FROM site_reports WHERE type = 'message' AND resolved_at = 0"),
      errorsToday: await countRow(env,
        "SELECT COUNT(*) AS n FROM site_reports WHERE type = 'error' AND created_at >= ?", dayStart),
      messagesToday: await countRow(env,
        "SELECT COUNT(*) AS n FROM site_reports WHERE type = 'message' AND created_at >= ?", dayStart),
    },
    announcement: announcement ? {
      id: announcement.id, title: announcement.title, body: announcement.body,
      enabled: announcement.enabled !== 0, updatedAt: announcement.updated_at,
    } : null,
    modes: await modeStats(env, now),
  });
}
async function handleAdminUsers(request, env, origin, url) {
  const denied = await requireAdmin(request, env, origin);
  if (denied) return denied;
  const q = String(url.searchParams.get("q") || "").trim().slice(0, 80);
  const limit = Math.min(200, Math.max(1, Number(url.searchParams.get("limit")) || 100));
  const where = q ? "WHERE u.email LIKE ?" : "";
  const args = q ? ["%" + q.replace(/[%_]/g, "") + "%", limit] : [limit];
  const { results } = await env.DB.prepare(
    "SELECT u.id, u.email, u.created_at, u.updated_at, u.locked_until, " +
    "(SELECT MAX(updated_at) FROM progress p WHERE p.user_id = u.id) AS last_sync_at, " +
    "(SELECT COALESCE(SUM(LENGTH(chunk)),0) FROM progress p WHERE p.user_id = u.id) AS progress_bytes, " +
    "(SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.expires_at > ?) AS sessions, " +
    "f.code AS friend_code, f.nickname, f.grade, f.level, f.enabled AS friend_enabled, " +
    "f.week_total, f.week_correct, f.day_key, f.day_total, f.day_correct, f.updated_at AS friend_updated_at " +
    "FROM users u LEFT JOIN friend_profiles f ON f.user_id = u.id " + where +
    " ORDER BY u.created_at DESC LIMIT ?",
  ).bind(Date.now(), ...args).all();
  const dayKey = taipeiDayKey(Date.now());
  return json(origin, 200, {
    users: (results || []).map((u) => ({
      id: u.id, email: u.email, createdAt: u.created_at, updatedAt: u.updated_at,
      lockedUntil: u.locked_until || 0, lastSyncAt: u.last_sync_at || null,
      progressBytes: Number(u.progress_bytes || 0), sessions: Number(u.sessions || 0),
      friendCode: u.friend_code || null, nickname: u.nickname || null,
      grade: u.grade || 0, level: u.level || 0,
      friendEnabled: u.friend_code ? u.friend_enabled !== 0 : null,
      weekTotal: u.week_total || 0, weekCorrect: u.week_correct || 0,
      todayTotal: u.day_key === dayKey ? u.day_total || 0 : 0,
      todayCorrect: u.day_key === dayKey ? u.day_correct || 0 : 0,
      friendUpdatedAt: u.friend_updated_at || null,
    })),
  });
}
async function handleAdminDeleteUser(request, env, origin) {
  const denied = await requireAdmin(request, env, origin);
  if (denied) return denied;
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  const email = normalizeEmail(body.email);
  if (!email || normalizeEmail(body.confirmEmail) !== email) {
    return fail(origin, 400, "請輸入相同 Email 兩次確認刪除");
  }
  const user = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
  if (!user) return fail(origin, 404, "找不到這個帳號");
  await deleteUserData(env, user.id);
  return json(origin, 200, { ok: true, deleted: email });
}
async function handleAdminResetUser(request, env, origin) {
  const denied = await requireAdmin(request, env, origin);
  if (denied) return denied;
  if (!mailConfigured(env)) return fail(origin, 503, "寄信服務尚未設定，無法寄重設信");
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  const email = normalizeEmail(body.email);
  if (!email) return fail(origin, 400, "Email 格式不正確");
  const user = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
  if (!user) return fail(origin, 404, "找不到這個帳號");
  const now = Date.now();
  const token = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.batch([
    env.DB.prepare("DELETE FROM password_resets WHERE user_id = ? AND used_at = 0").bind(user.id),
    env.DB.prepare(
      "INSERT INTO password_resets (token_hash, user_id, created_at, expires_at, used_at) VALUES (?, ?, ?, ?, 0)",
    ).bind(await hashToken(env, token), user.id, now, now + RESET_TTL_MS),
  ]);
  const site = String(env.SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "");
  await sendResetEmail(env, email, site + "/?reset=" + encodeURIComponent(token));
  return json(origin, 200, { ok: true, sentTo: email });
}
async function handleAdminAnnouncements(request, env, origin) {
  const denied = await requireAdmin(request, env, origin);
  if (denied) return denied;
  if (request.method === "GET") {
    const { results } = await env.DB.prepare(
      "SELECT id, title, body, enabled, created_at, updated_at FROM announcements ORDER BY updated_at DESC LIMIT 20",
    ).all();
    return json(origin, 200, { announcements: results || [] });
  }
  const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
  if (error) return fail(origin, 400, error);
  const now = Date.now();
  if (body.action === "delete") {
    await env.DB.prepare("DELETE FROM announcements WHERE id = ?").bind(String(body.id || "")).run();
    return json(origin, 200, { ok: true });
  }
  const title = cleanText(body.title, 60);
  const text = typeof body.body === "string" ? body.body.replace(/[<>&]/g, "").trim().slice(0, 500) : "";
  if (!title || !text) return fail(origin, 400, "公告標題和內容都要填");
  const enabled = body.enabled === false ? 0 : 1;
  if (body.id) {
    const old = await env.DB.prepare("SELECT id FROM announcements WHERE id = ?").bind(String(body.id)).first();
    if (!old) return fail(origin, 404, "找不到這則公告");
    await env.DB.prepare(
      "UPDATE announcements SET title = ?, body = ?, enabled = ?, updated_at = ? WHERE id = ?",
    ).bind(title, text, enabled, now, String(body.id)).run();
    return json(origin, 200, { ok: true, id: String(body.id) });
  }
  const id = crypto.randomUUID();
  await env.DB.prepare(
    "INSERT INTO announcements (id, title, body, enabled, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).bind(id, title, text, enabled, now, now).run();
  return json(origin, 201, { ok: true, id });
}
async function handlePublicAnnouncement(request, env, origin) {
  const row = await env.DB.prepare(
    "SELECT id, title, body, updated_at FROM announcements WHERE enabled != 0 ORDER BY updated_at DESC LIMIT 1",
  ).first();
  return json(origin, 200, {
    announcement: row ? { id: row.id, title: row.title, body: row.body, updatedAt: row.updated_at } : null,
  });
}
async function handlePublicReport(request, env, origin) {
  const { body, error } = await readJsonBody(request, MAX_REPORT_BODY);
  if (error) return fail(origin, 400, error);
  const type = body.type === "error" ? "error" : body.type === "message" ? "message" : null;
  if (!type) return fail(origin, 400, "回報類型不正確");
  const message = typeof body.message === "string"
    ? body.message.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[信箱]").trim().slice(0, 1000) : "";
  if (!message) return fail(origin, 400, "內容不能空白");
  // 附圖：只收前端壓縮後的 JPEG data URL（檔頭 /9j/），大小設上限，不收其他格式
  let image = "";
  if (body.image != null && body.image !== "") {
    if (type !== "message" || typeof body.image !== "string" ||
        body.image.length > REPORT_IMAGE_MAX_CHARS ||
        !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(body.image)) {
      return fail(origin, 400, "附圖格式不正確，請重新選擇截圖");
    }
    image = body.image;
  }
  const name = cleanText(body.name, 30);
  const version = cleanText(body.version, 40);
  const ipHash = await adminIpHash(request, env);
  const now = Date.now();
  const recent = await countRow(env,
    "SELECT COUNT(*) AS n FROM site_reports WHERE ip_hash = ? AND created_at > ?",
    ipHash, now - 60 * 60 * 1000);
  if (recent >= 20) return fail(origin, 429, "送出太頻繁，請稍後再試");
  if (image) {
    const recentImages = await countRow(env,
      "SELECT COUNT(*) AS n FROM site_reports WHERE ip_hash = ? AND image != '' AND created_at > ?",
      ipHash, now - 60 * 60 * 1000);
    if (recentImages >= 5) return fail(origin, 429, "附圖送出太頻繁，請稍後再試");
  }
  await env.DB.prepare(
    "INSERT INTO site_reports (id, type, name, message, version, ip_hash, created_at, resolved_at, image) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)",
  ).bind(crypto.randomUUID(), type, name, message, version, ipHash, now, image).run();
  // 附圖保留 90 天：順手清除過期圖片（文字保留）
  try {
    await env.DB.prepare(
      "UPDATE site_reports SET image = '' WHERE image != '' AND created_at < ?",
    ).bind(now - REPORT_IMAGE_KEEP_MS).run();
  } catch (e) { /* 清除失敗不影響本次送出 */ }
  return json(origin, 201, { ok: true, image: Boolean(image) });
}
async function handleAdminReports(request, env, origin, url) {
  const denied = await requireAdmin(request, env, origin);
  if (denied) return denied;
  if (request.method === "POST") {
    const { body, error } = await readJsonBody(request, MAX_AUTH_BODY);
    if (error) return fail(origin, 400, error);
    await env.DB.prepare("UPDATE site_reports SET resolved_at = ? WHERE id = ?")
      .bind(body.resolved === false ? 0 : Date.now(), String(body.id || "")).run();
    return json(origin, 200, { ok: true });
  }
  const type = url.searchParams.get("type");
  const where = type === "error" || type === "message" ? "WHERE type = ?" : "";
  const args = where ? [type] : [];
  const { results } = await env.DB.prepare(
    "SELECT id, type, name, message, version, created_at, resolved_at, image FROM site_reports " +
    where + " ORDER BY created_at DESC LIMIT 100",
  ).bind(...args).all();
  return json(origin, 200, { reports: results || [] });
}
function adminPage() {
  const html = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>怪獸學院監測後台</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,"Noto Sans TC",sans-serif;background:#f3f7f4;color:#173f2c}
.wrap{max-width:1180px;margin:auto;padding:20px}h1{margin:4px 0 4px;font-size:30px}h2{margin:0 0 14px;font-size:21px}
.sub{color:#5d7a68;margin:0 0 18px}.card{background:#fff;border:1px solid #d9e8dd;border-radius:18px;padding:18px;margin:14px 0;box-shadow:0 4px 18px rgba(30,80,50,.06)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:12px}.kpi{background:#eef8f0;border-radius:14px;padding:15px}
.kpi b{display:block;font-size:30px;line-height:1.15}.kpi span{color:#52705e;font-weight:700}
input,textarea,select{width:100%;padding:12px;border:1px solid #bcd8c3;border-radius:12px;font:inherit;background:#fff}
button{border:0;border-radius:999px;padding:11px 18px;font:inherit;font-weight:800;cursor:pointer;background:#2e9e5b;color:#fff}
button.ghost{background:#eef8f0;color:#24513a}button.danger{background:#c0392b}button:disabled{opacity:.55}
.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.row>*{flex:1}.row>button{flex:0 0 auto}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{padding:9px;border-bottom:1px solid #e3eee5;text-align:left;vertical-align:top}
.scroll{overflow:auto}.msg{min-height:26px;font-weight:700}.muted{color:#637d6d}.hide{display:none!important}
.pill{display:inline-block;background:#e8f5eb;border-radius:999px;padding:3px 9px;font-weight:700}.bad{background:#fdecec;color:#8b2727}
@media(max-width:640px){.wrap{padding:13px}h1{font-size:25px}.kpi b{font-size:25px}}
</style></head><body><main class="wrap">
<h1>怪獸學院監測後台</h1><p class="sub">站長專用・不公開・只看營運統計，不看孩子答題內容</p>
<section id="loginCard" class="card"><h2>管理員登入</h2>
<p class="muted">密碼是 Cloudflare Worker 的 secret <b>ADMIN_PASSWORD</b>，不會寫進公開程式碼。登入後這台裝置會記住 30 天，之後開啟不用再輸入；按「登出」可清除。</p>
<div class="row"><input id="pw" type="password" autocomplete="current-password" placeholder="輸入管理員密碼">
<button id="loginBtn">登入後台</button></div><p id="loginMsg" class="msg"></p></section>
<div id="dash" class="hide">
<div class="row"><p id="updated" class="muted" style="margin:0"></p><button id="refreshBtn" class="ghost">重新整理</button>
<button id="logoutBtn" class="ghost">登出</button></div><p id="dashMsg" class="msg"></p>
<section class="card"><h2>總覽</h2><div id="overview" class="grid"></div></section>
<section class="card"><h2>模式使用</h2>
<p class="muted">只記日期×模式×開始次數，不記個人、IP、年級或帳號。用來看哪些玩法常被玩、哪些可以收掉。</p>
<div class="scroll"><table><thead><tr><th>模式</th><th>今日</th><th>近 7 日</th><th>累計</th></tr></thead>
<tbody id="modes"></tbody></table></div></section>
<section class="card"><h2>好同學與週挑戰</h2><div id="friends" class="grid"></div></section>
<section class="card"><h2>系統健康</h2><div id="system" class="grid"></div>
<p class="muted">錯誤與留言由網站同步寫入雲端後台；原本 sendm8 信箱通知照常保留。</p></section>
<section class="card"><h2>公告發布</h2>
<input id="annTitle" maxlength="60" placeholder="公告標題">
<textarea id="annBody" maxlength="500" rows="3" placeholder="公告內容（會顯示在網站首頁上方，可關閉）" style="margin-top:10px"></textarea>
<label class="row" style="justify-content:flex-start;margin:10px 0"><input id="annEnabled" type="checkbox" checked style="width:auto;flex:0"> 立即顯示</label>
<div class="row"><button id="annSave">發布／更新公告</button><button id="annOff" class="ghost">下架目前公告</button></div>
<p id="annMsg" class="msg"></p><div id="annList"></div></section>
<section class="card"><h2>用戶清單</h2><div class="row">
<input id="userQ" placeholder="搜尋 Email"><button id="userSearch" class="ghost">搜尋</button></div>
<p class="muted">只顯示註冊、最後同步、進度大小與好同學暱稱；不顯示進度內容或錯題。</p>
<div class="scroll"><table><thead><tr><th>Email／暱稱</th><th>註冊</th><th>最後同步</th><th>進度大小</th>
<th>今日／本週</th><th>管理</th></tr></thead><tbody id="users"></tbody></table></div></section>
<section class="card"><h2>錯誤與留言</h2><div class="row">
<select id="reportType"><option value="">全部</option><option value="error">程式錯誤</option><option value="message">家長留言</option></select>
<button id="reportLoad" class="ghost">載入</button></div><div id="reports"></div></section>
</div></main><script>
var token="";
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function fmt(n){return Number(n||0).toLocaleString("zh-TW")}
function time(v){return v?new Date(v).toLocaleString("zh-TW",{hour12:false}):"—"}
function bytes(n){n=Number(n||0);if(n<1024)return n+" B";if(n<1048576)return(n/1024).toFixed(1)+" KB";return(n/1048576).toFixed(2)+" MB"}
function api(path,opts){opts=opts||{};var h={"Content-Type":"application/json"};if(token)h.Authorization="Bearer "+token;
return fetch(path,{method:opts.method||"GET",headers:h,credentials:"same-origin",body:opts.body?JSON.stringify(opts.body):undefined})
.then(function(r){return r.json().catch(function(){return{}}).then(function(d){
if(!r.ok)throw new Error(d.error||("錯誤 "+r.status));return d})})}
function kpi(label,value){return '<div class="kpi"><span>'+esc(label)+'</span><b>'+esc(value)+'</b></div>'}
function showDash(on){$("loginCard").classList.toggle("hide",on);$("dash").classList.toggle("hide",!on)}
var currentAnnouncement=null;
function load(){
$("dashMsg").textContent="載入中…";
return api("/api/admin/overview").then(function(d){
showDash(true);$("dashMsg").textContent="";
$("updated").textContent="更新時間："+time(d.generatedAt);
var o=d.overview,f=d.friends,s=d.system;
$("overview").innerHTML=kpi("註冊帳號",fmt(o.users))+kpi("今日新註冊",fmt(o.newUsersToday))+
kpi("今日活躍帳號",fmt(o.activeToday))+kpi("今日答題",fmt(o.answersToday))+
kpi("今日答對",fmt(o.correctToday))+kpi("題庫題數",fmt(o.questionBank))+
kpi("有雲端進度",fmt(o.progressAccounts))+kpi("雲端進度總大小",bytes(o.progressBytes));
$("modes").innerHTML=(d.modes||[]).map(function(m){
return "<tr><td><b>"+esc(m.label)+"</b></td><td>"+fmt(m.today)+"</td><td>"+fmt(m.week)+"</td><td>"+fmt(m.total)+"</td></tr>"}).join("")||
'<tr><td colspan="4">還沒有資料。</td></tr>';
$("friends").innerHTML=kpi("好同學檔案",fmt(f.profiles))+kpi("已開啟模式",fmt(f.enabledProfiles))+
kpi("好友對數",fmt(f.acceptedPairs))+kpi("待同意邀請",fmt(f.pendingInvites))+
kpi("週挑戰參與",fmt(f.weeklyChallengeUsers))+kpi("本週答題",fmt(f.weeklyAnswers))+
kpi("本週答對",fmt(f.weeklyCorrect))+kpi("今日送星星",fmt(f.starsToday))+
kpi("本週隊伍",fmt(f.teamsThisWeek))+kpi("組隊人數",fmt(f.teamMembersThisWeek))+
kpi("本週打敗魔王",fmt(f.defeatedThisWeek));
$("system").innerHTML=kpi("雲端後端",s.ok?"正常":"異常")+kpi("正式站",s.siteOk?"正常":"讀取失敗")+
kpi("網站版本",s.siteVersion)+kpi("寄信設定",s.mailConfigured?"已設定":"未設定")+
kpi("未處理錯誤",fmt(s.unresolvedErrors))+kpi("未處理留言",fmt(s.unresolvedMessages))+
kpi("今日錯誤",fmt(s.errorsToday))+kpi("今日留言",fmt(s.messagesToday));
currentAnnouncement=d.announcement;
if(currentAnnouncement){$("annTitle").value=currentAnnouncement.title;$("annBody").value=currentAnnouncement.body;
$("annEnabled").checked=!!currentAnnouncement.enabled;
$("annList").innerHTML='<p>目前公告：<span class="pill'+(currentAnnouncement.enabled?"":" bad")+'">'+
(currentAnnouncement.enabled?"顯示中":"已下架")+'</span> '+esc(currentAnnouncement.title)+'・'+time(currentAnnouncement.updatedAt)+'</p>'}
else $("annList").innerHTML='<p class="muted">目前沒有公告。</p>';
return Promise.all([loadUsers(),loadReports()]);
}).catch(function(e){token="";showDash(false);
$("loginMsg").textContent=e.message});
}
function loadUsers(){
var q=encodeURIComponent($("userQ").value.trim());
return api("/api/admin/users?limit=100&q="+q).then(function(d){
$("users").innerHTML=d.users.map(function(u){
return "<tr><td><b>"+esc(u.email)+"</b><br>"+esc(u.nickname||"未設暱稱")+
(u.friendCode?"・"+esc(u.friendCode):"")+(u.grade?"・"+u.grade+"年級":"")+
(u.level?"・Lv."+u.level:"")+"</td><td>"+time(u.createdAt)+"</td><td>"+time(u.lastSyncAt)+
"<br><span class=muted>登入裝置 "+u.sessions+"</span></td><td>"+bytes(u.progressBytes)+"</td><td>今日 "+
fmt(u.todayTotal)+" 題／答對 "+fmt(u.todayCorrect)+"<br>本週 "+fmt(u.weekTotal)+"／"+fmt(u.weekCorrect)+
'</td><td><div class="row"><button class="ghost" data-reset="'+esc(u.email)+'">寄重設密碼信</button>'+
'<button class="danger" data-del="'+esc(u.email)+'">刪除帳號</button></div></td></tr>'}).join("")||
'<tr><td colspan="6">沒有符合的帳號。</td></tr>';
document.querySelectorAll("[data-reset]").forEach(function(b){b.onclick=function(){
if(!confirm("寄密碼重設信給 "+b.dataset.reset+"？"))return;b.disabled=true;
api("/api/admin/users/reset-password",{method:"POST",body:{email:b.dataset.reset}})
.then(function(){alert("重設信已寄出，1 小時內有效。")}).catch(function(e){alert(e.message)})
.then(function(){b.disabled=false})}});
document.querySelectorAll("[data-del]").forEach(function(b){b.onclick=function(){
var email=b.dataset.del;var again=prompt("刪除後帳號、雲端進度與好友資料都不能復原。請再輸入一次 Email 確認：");
if(!again)return;b.disabled=true;
api("/api/admin/users/delete",{method:"POST",body:{email:email,confirmEmail:again}})
.then(function(){alert("帳號已刪除。");return load()}).catch(function(e){alert(e.message)})
.then(function(){b.disabled=false})}});
});
}
function loadReports(){
var t=$("reportType").value;
return api("/api/admin/reports"+(t?"?type="+encodeURIComponent(t):"")).then(function(d){
$("reports").innerHTML=d.reports.map(function(r){
return '<div class="card" style="box-shadow:none"><div class="row"><b>'+
(r.type==="error"?"程式錯誤":"家長留言")+"・"+esc(r.name||"未填名字")+'</b><span class="muted">'+time(r.created_at)+
(r.version?"・版本 "+esc(r.version):"")+'</span><span class="pill'+(r.resolved_at?"":" bad")+'">'+
(r.resolved_at?"已處理":"未處理")+'</span></div><p style="white-space:pre-wrap;line-height:1.7">'+esc(r.message)+
'</p>'+(r.image?'<p><img src="'+esc(r.image)+'" alt="家長附的截圖" loading="lazy" style="max-width:100%;max-height:480px;border:1px solid #d9e8dd;border-radius:12px"></p>':"")+
'<button class="ghost" data-resolve="'+esc(r.id)+'" data-on="'+(r.resolved_at?"0":"1")+'">'+
(r.resolved_at?"改回未處理":"標記已處理")+"</button></div>"}).join("")||'<p class="muted">目前沒有紀錄。</p>';
document.querySelectorAll("[data-resolve]").forEach(function(b){b.onclick=function(){
api("/api/admin/reports",{method:"POST",body:{id:b.dataset.resolve,resolved:b.dataset.on==="1"}})
.then(load).catch(function(e){alert(e.message)})}});
});
}
$("loginBtn").onclick=function(){var b=$("loginBtn");b.disabled=true;$("loginMsg").textContent="登入中…";
api("/api/admin/login",{method:"POST",body:{password:$("pw").value}}).then(function(d){
token=d.token;$("pw").value="";$("loginMsg").textContent="";return load();
}).catch(function(e){$("loginMsg").textContent=e.message}).then(function(){b.disabled=false})};
$("pw").addEventListener("keydown",function(e){if(e.key==="Enter")$("loginBtn").click()});
$("refreshBtn").onclick=load;
$("logoutBtn").onclick=function(){api("/api/admin/logout",{method:"POST",body:{}}).catch(function(){})
.then(function(){token="";showDash(false)})};
$("userSearch").onclick=loadUsers;$("reportLoad").onclick=loadReports;
$("annSave").onclick=function(){var b=$("annSave");b.disabled=true;$("annMsg").textContent="發布中…";
api("/api/admin/announcements",{method:"POST",body:{id:currentAnnouncement?currentAnnouncement.id:null,
title:$("annTitle").value,body:$("annBody").value,enabled:$("annEnabled").checked}})
.then(function(){$("annMsg").textContent="公告已更新，網站重新整理後顯示。";return load()})
.catch(function(e){$("annMsg").textContent=e.message}).then(function(){b.disabled=false})};
$("annOff").onclick=function(){if(!currentAnnouncement)return;
api("/api/admin/announcements",{method:"POST",body:{id:currentAnnouncement.id,
title:currentAnnouncement.title,body:currentAnnouncement.body,enabled:false}})
.then(function(){$("annMsg").textContent="公告已下架。";return load()})
.catch(function(e){$("annMsg").textContent=e.message})};
load();
</script></body></html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
    },
  });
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
    env.DB.prepare("CREATE TABLE IF NOT EXISTS friend_profiles (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,code TEXT NOT NULL UNIQUE,nickname TEXT NOT NULL DEFAULT '',pet_name TEXT NOT NULL DEFAULT '',grade INTEGER NOT NULL DEFAULT 0,level INTEGER NOT NULL DEFAULT 1,week_key TEXT NOT NULL DEFAULT '',week_total INTEGER NOT NULL DEFAULT 0,week_correct INTEGER NOT NULL DEFAULT 0,week_days INTEGER NOT NULL DEFAULT 0,streak INTEGER NOT NULL DEFAULT 0,enabled INTEGER NOT NULL DEFAULT 1,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,day_key TEXT NOT NULL DEFAULT '',day_total INTEGER NOT NULL DEFAULT 0,day_correct INTEGER NOT NULL DEFAULT 0)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS friendships (id TEXT PRIMARY KEY,a_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,b_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,status TEXT NOT NULL DEFAULT 'pending',requested_by TEXT NOT NULL,created_at INTEGER NOT NULL,UNIQUE(a_id,b_id))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS star_gifts (id TEXT PRIMARY KEY,from_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,to_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,msg_idx INTEGER NOT NULL DEFAULT 0,day TEXT NOT NULL,created_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS teams (id TEXT PRIMARY KEY,name TEXT NOT NULL,owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,boss_hp INTEGER NOT NULL,boss_max INTEGER NOT NULL,week_key TEXT NOT NULL,created_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS team_members (team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,contributed INTEGER NOT NULL DEFAULT 0,joined_at INTEGER NOT NULL,PRIMARY KEY(team_id,user_id))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS team_hits (id TEXT PRIMARY KEY,team_id TEXT NOT NULL,user_id TEXT NOT NULL,damage INTEGER NOT NULL,day TEXT NOT NULL,created_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_sessions (token_hash TEXT PRIMARY KEY,created_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,last_used_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_login_guard (ip_hash TEXT PRIMARY KEY,failed INTEGER NOT NULL DEFAULT 0,locked_until INTEGER NOT NULL DEFAULT 0,updated_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS announcements (id TEXT PRIMARY KEY,title TEXT NOT NULL,body TEXT NOT NULL,enabled INTEGER NOT NULL DEFAULT 1,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS site_reports (id TEXT PRIMARY KEY,type TEXT NOT NULL,name TEXT NOT NULL DEFAULT '',message TEXT NOT NULL,version TEXT NOT NULL DEFAULT '',ip_hash TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL,resolved_at INTEGER NOT NULL DEFAULT 0,image TEXT NOT NULL DEFAULT '')"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_reports_type_created ON site_reports(type,created_at)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS progress (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,chunk_index INTEGER NOT NULL,total_chunks INTEGER NOT NULL,chunk TEXT NOT NULL,updated_at INTEGER NOT NULL,PRIMARY KEY (user_id, chunk_index))"),
    // 2026-12-20：組隊邀請要對方同意、魔王獎勵每人每週一次、好友碼嘗試限流
    env.DB.prepare("CREATE TABLE IF NOT EXISTS team_invites (id TEXT PRIMARY KEY,team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,from_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,to_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,week_key TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at INTEGER NOT NULL,UNIQUE(team_id,to_id))"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_team_invites_to ON team_invites(to_id,week_key,status)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS boss_claims (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,week_key TEXT NOT NULL,team_id TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(user_id,week_key))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS friend_code_tries (id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,created_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_friend_tries_user ON friend_code_tries(user_id,created_at)"),
    // 2026-12-21：模式使用統計，只存日期×模式×次數
    env.DB.prepare("CREATE TABLE IF NOT EXISTS mode_daily (day TEXT NOT NULL,mode TEXT NOT NULL,count INTEGER NOT NULL DEFAULT 0,PRIMARY KEY (day,mode))"),
    // 2026-12-22：家長邀請碼串接（免註冊），token 與邀請碼只存雜湊
    env.DB.prepare("CREATE TABLE IF NOT EXISTS parent_links (id TEXT PRIMARY KEY,child_token_hash TEXT NOT NULL,parent_token_hash TEXT NOT NULL DEFAULT '',invite_code_hash TEXT NOT NULL DEFAULT '',invite_expires_at INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_parent_links_invite ON parent_links(invite_code_hash,invite_expires_at)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS parent_link_progress (link_id TEXT NOT NULL,chunk_index INTEGER NOT NULL,total_chunks INTEGER NOT NULL,chunk TEXT NOT NULL,updated_at INTEGER NOT NULL,PRIMARY KEY (link_id,chunk_index))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS parent_invite_tries (id TEXT PRIMARY KEY,ip_hash TEXT NOT NULL,created_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_invite_tries_ip ON parent_invite_tries(ip_hash,created_at)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS parent_link_parents (token_hash TEXT PRIMARY KEY,link_id TEXT NOT NULL,created_at INTEGER NOT NULL)")
  ]);
  for (const col of ["day_key TEXT NOT NULL DEFAULT ''", "day_total INTEGER NOT NULL DEFAULT 0", "day_correct INTEGER NOT NULL DEFAULT 0", "week_days INTEGER NOT NULL DEFAULT 0"]) {
    try { await env.DB.prepare("ALTER TABLE friend_profiles ADD COLUMN " + col).run(); } catch (e) { /* 已存在 */ }
  }
  // 2026-12-21：留言附圖欄位（壓縮 JPEG data URL，90 天後清除）
  try { await env.DB.prepare("ALTER TABLE site_reports ADD COLUMN image TEXT NOT NULL DEFAULT ''").run(); } catch (e) { /* 已存在 */ }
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
      if (path.startsWith("/api/") || path === "/admin") await ensureSchema(env);
      if (path === "/admin" && request.method === "GET") return adminPage();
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
      if (path === "/api/team/respond" && request.method === "POST") return await handleTeamRespond(request, env, origin);
      if (path === "/api/team/claim" && request.method === "POST") return await handleTeamClaim(request, env, origin);
      if (path === "/api/team/leave" && request.method === "POST") return await handleTeamLeave(request, env, origin);
      if (path === "/api/parent-link/create" && request.method === "POST") return await handleParentLinkCreate(request, env, origin);
      if (path === "/api/parent-link/refresh" && request.method === "POST") return await handleParentLinkRefresh(request, env, origin);
      if (path === "/api/parent-link/phones" && request.method === "GET") return await handleParentLinkPhones(request, env, origin);
      if (path === "/api/parent-link/disconnect" && request.method === "POST") return await handleParentLinkDisconnect(request, env, origin);
      if (path === "/api/parent-link/progress" && request.method === "PUT") return await handleParentLinkPut(request, env, origin);
      if (path === "/api/parent-link/progress" && request.method === "GET") return await handleParentLinkGet(request, env, origin);
      if (path === "/api/parent-link/redeem" && request.method === "POST") return await handleParentLinkRedeem(request, env, origin);
      if (path === "/api/announcement" && request.method === "GET") return await handlePublicAnnouncement(request, env, origin);
      if (path === "/api/report" && request.method === "POST") return await handlePublicReport(request, env, origin);
      if (path === "/api/mode-hit" && request.method === "POST") return await handleModeHit(request, env, origin);
      if (path === "/api/admin/login" && request.method === "POST") return await handleAdminLogin(request, env, origin);
      if (path === "/api/admin/logout" && request.method === "POST") return await handleAdminLogout(request, env, origin);
      if (path === "/api/admin/overview" && request.method === "GET") return await handleAdminOverview(request, env, origin);
      if (path === "/api/admin/users" && request.method === "GET") return await handleAdminUsers(request, env, origin, url);
      if (path === "/api/admin/users/delete" && request.method === "POST") return await handleAdminDeleteUser(request, env, origin);
      if (path === "/api/admin/users/reset-password" && request.method === "POST") return await handleAdminResetUser(request, env, origin);
      if (path === "/api/admin/announcements" && (request.method === "GET" || request.method === "POST")) return await handleAdminAnnouncements(request, env, origin);
      if (path === "/api/admin/reports" && (request.method === "GET" || request.method === "POST")) return await handleAdminReports(request, env, origin, url);
      if (path.startsWith("/api/")) return fail(origin, 404, "找不到這個功能");
      return fail(origin, 404, "找不到這個頁面");
    } catch (e) {
      console.error("monster-academy-cloud error:", e && e.stack ? e.stack : e);
      return fail(origin, 500, "伺服器忙碌中，請稍後再試");
    }
  },
};
