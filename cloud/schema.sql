-- 怪獸學院雲端同步 — D1 schema
-- 套用方式（見 README.md）：
--   npx wrangler d1 execute monster-academy --remote --file=./schema.sql
-- 時間欄位一律存 Unix epoch 毫秒（INTEGER），API 對外轉成 ISO 字串。

-- 家長帳號。密碼只存 PBKDF2-HMAC-SHA256 雜湊 + 隨機鹽，永遠不存明碼。
CREATE TABLE IF NOT EXISTS users (
  id                TEXT PRIMARY KEY,               -- crypto.randomUUID()
  email             TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash     TEXT NOT NULL,                  -- base64，32 bytes
  password_salt     TEXT NOT NULL,                  -- base64，16 bytes 隨機鹽
  pbkdf2_iterations INTEGER NOT NULL,               -- 之後調高迭代次數不影響舊帳號
  failed_logins     INTEGER NOT NULL DEFAULT 0,     -- 連續登入失敗次數
  locked_until      INTEGER NOT NULL DEFAULT 0,     -- 鎖定到何時（epoch ms，0 = 未鎖）
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL
);

-- 登入 session。只存 token 的 SHA-256 雜湊，外洩也不能直接拿來登入。
CREATE TABLE IF NOT EXISTS sessions (
  token_hash   TEXT PRIMARY KEY,                    -- base64 SHA-256
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at   INTEGER NOT NULL,
  expires_at   INTEGER NOT NULL,                    -- 建立後 90 天
  last_used_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- 孩子進度：一位家長一份（多孩子之後再擴充）。
-- code 是前端 encodeProgress() 的 "MA1." + base64 字串原樣存放，
-- 常超過 10 萬字、可能超過 D1 單列上限，所以切成每列 50 萬字分塊存；
-- 讀取時依 chunk_index 串回完整進度碼，前端 restoreProgress(code) 直接還原。
CREATE TABLE IF NOT EXISTS progress (
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chunk_index  INTEGER NOT NULL,                    -- 0 起算
  total_chunks INTEGER NOT NULL,                    -- 這份進度共幾塊（驗證完整性）
  chunk        TEXT NOT NULL,                       -- 進度碼片段（<= 500000 字）
  updated_at   INTEGER NOT NULL,                    -- 整份進度的上傳時間（每塊相同）
  PRIMARY KEY (user_id, chunk_index)
);

-- 忘記密碼重設連結。只存 token 雜湊，1 小時有效、用過即失效。
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY,                    -- base64 SHA-256
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,                    -- 建立後 1 小時
  used_at    INTEGER NOT NULL DEFAULT 0           -- 0 = 未使用
);
CREATE INDEX IF NOT EXISTS idx_resets_user ON password_resets(user_id);

-- 站長監測後台（2026-12-20）：session 只存雜湊；公告；錯誤/留言同步。
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY, created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL, last_used_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_login_guard (
  ip_hash TEXT PRIMARY KEY, failed INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS site_reports (
  id TEXT PRIMARY KEY, type TEXT NOT NULL, name TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL, version TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL,
  resolved_at INTEGER NOT NULL DEFAULT 0,
  image TEXT NOT NULL DEFAULT ''  -- 留言附圖（壓縮 JPEG data URL，90 天後清除）
);

-- 模式使用統計（2026-12-21）：只存日期×模式×開始次數，不記個人/IP/年級/帳號。
CREATE TABLE IF NOT EXISTS mode_daily (
  day   TEXT NOT NULL,               -- 台北日期 YYYY-M-D（taipeiDayKey）
  mode  TEXT NOT NULL,               -- 白名單模式代號
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, mode)
);

-- 家長邀請碼串接（2026-12-22）：孩子裝置產生 6 碼邀請碼，家長手機兌換免註冊看報告。
-- token 與邀請碼只存雜湊；邀請碼 24 小時有效；兌換依來源 IP 限流。
CREATE TABLE IF NOT EXISTS parent_links (
  id TEXT PRIMARY KEY,
  child_token_hash TEXT NOT NULL,
  parent_token_hash TEXT NOT NULL DEFAULT '',
  invite_code_hash TEXT NOT NULL DEFAULT '',
  invite_expires_at INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_parent_links_invite ON parent_links(invite_code_hash, invite_expires_at);
CREATE TABLE IF NOT EXISTS parent_link_progress (
  link_id TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  total_chunks INTEGER NOT NULL,
  chunk TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (link_id, chunk_index)
);
CREATE TABLE IF NOT EXISTS parent_invite_tries (
  id TEXT PRIMARY KEY,
  ip_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_invite_tries_ip ON parent_invite_tries(ip_hash, created_at);
CREATE TABLE IF NOT EXISTS parent_link_parents (
  token_hash TEXT PRIMARY KEY,
  link_id TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
