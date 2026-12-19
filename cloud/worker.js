// 怪獸學院雲端同步後端 — Cloudflare Workers + D1（免費方案）
//
// API（錯誤一律回 { error: "中文訊息" }）：
//   POST /api/register  { email, password }            -> 201 { token, email }
//   POST /api/login     { email, password }            -> 200 { token, email }
//   GET  /api/progress  Authorization: Bearer <token>  -> 200 { code, updatedAt } | 404
//   PUT  /api/progress  Authorization: Bearer <token>  { code } -> 200 { updatedAt }
//   POST /api/logout    Authorization: Bearer <token>  -> 200 { ok: true }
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

let schemaReady=false;
async function ensureSchema(env){
  if(schemaReady)return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE COLLATE NOCASE,password_hash TEXT NOT NULL,password_salt TEXT NOT NULL,pbkdf2_iterations INTEGER NOT NULL,failed_logins INTEGER NOT NULL DEFAULT 0,locked_until INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,created_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,last_used_at INTEGER NOT NULL)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at)"),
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
      if (path.startsWith("/api/")) await ensureSchema(env);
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
      if (path.startsWith("/api/")) return fail(origin, 404, "找不到這個功能");
      return fail(origin, 404, "找不到這個頁面");
    } catch (e) {
      console.error("monster-academy-cloud error:", e && e.stack ? e.stack : e);
      return fail(origin, 500, "伺服器忙碌中，請稍後再試");
    }
  },
};
