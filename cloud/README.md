# 怪獸學院雲端同步後端（Cloudflare Workers + D1）

家長用 Email + 密碼註冊帳號，孩子的進度碼上傳到雲端，換裝置登入就能下載還原。
全部跑在 Cloudflare 免費方案，不用信用卡、不用自己顧伺服器。

| 檔案 | 用途 |
|---|---|
| `worker.js` | API 本體（註冊／登入／進度上傳下載／登出） |
| `schema.sql` | D1 資料表：`users`、`sessions`、`progress` |
| `wrangler.toml` | 部署設定範本（不含密鑰，`database_id` 要換成自己的） |

進度碼相容：雲端存的就是前端 `encodeProgress()` 產生的 `MA1.` + base64 字串，
原樣存、原樣回。前端下載後直接 `restoreProgress(code)`，不用改還原邏輯；
原本的「複製進度碼」功能也照常可用，兩者互為備份。

## API 規格（前端串接用）

所有回應都是 JSON。錯誤一律 `{ "error": "中文訊息" }`，前端可直接顯示 `error`。
需登入的 API 帶 header：`Authorization: Bearer <token>`（token 由前端存 localStorage）。

| 方法 | 路徑 | 請求 | 成功回應 | 常見錯誤 |
|---|---|---|---|---|
| POST | `/api/register` | `{ email, password }` | `201 { token, email }`（註冊完直接登入） | `400` Email 格式／密碼不到 8 字；`409` 已註冊 |
| POST | `/api/login` | `{ email, password }` | `200 { token, email }` | `401` Email 或密碼不正確；`429` 失敗太多次鎖 15 分鐘 |
| GET | `/api/progress` | （Bearer token） | `200 { code, updatedAt }` | `404` 雲端還沒有進度；`401` 登入過期 |
| PUT | `/api/progress` | `{ code }` | `200 { updatedAt }` | `400` 進度格式不正確；`401` 登入過期 |
| POST | `/api/logout` | （Bearer token） | `200 { ok: true }` | `401` 登入過期 |
| GET | `/` | — | `200 { ok: true, service: "monster-academy-cloud" }` | 部署後健康檢查用 |

說明：

- `updatedAt` 是 ISO 8601 UTC 字串（例 `2026-12-19T12:00:00.000Z`），前端顯示時轉本地時間。
- `code` 上限 500 萬字；後端會驗證是解得開的完整進度碼才存，壞資料不會蓋掉雲端好的那份。
- 一個帳號存一份進度，後上傳的覆蓋先前的（last-write-wins）。
  前端建議：下載前先比 `updatedAt`，雲端比較舊時提醒家長、不要默默蓋掉本機進度。
- session 有效 90 天；登出只失效目前這台裝置的 token。
- CORS 只允許 `https://monster-academy.onrender.com` 與 `https://*.github.io`，
  其他網站呼叫不到（本機 `localhost` 開發也會被擋，測試請用 curl 或正式站）。

前端串接範例：

```js
var API = "https://monster-academy-cloud.<你的子網域>.workers.dev";
function api(path, opts) {
  opts = opts || {};
  var headers = { "Content-Type": "application/json" };
  var token = localStorage.getItem("ma-cloud-token");
  if (token) headers.Authorization = "Bearer " + token;
  return fetch(API + path, {
    method: opts.method || "GET",
    headers: headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  }).then(function (r) {
    return r.json().then(function (data) {
      if (!r.ok) throw new Error(data.error || "連線失敗，請稍後再試");
      return data;
    });
  });
}
// 註冊／登入後存 token；上傳用 encodeProgress()，下載用 restoreProgress(data.code)
```

## 部署步驟

前置：一個 Cloudflare 帳號（免費），電腦裝 Node.js。在 `cloud/` 目錄裡依序執行：

```bash
cd cloud

# 1. 登入 Cloudflare（會開瀏覽器授權）
npx wrangler login

# 2. 建立 D1 資料庫，輸出裡有一段 database_id
npx wrangler d1 create monster-academy
#    把 database_id 貼進 wrangler.toml，取代 REPLACE_WITH_D1_DATABASE_ID

# 3. 建立資料表（--remote 是正式雲端資料庫）
npx wrangler d1 execute monster-academy --remote --file=./schema.sql

# 4.（選用，建議）設定 SESSION_PEPPER secret
#    先產生一串隨機值：openssl rand -hex 32
#    再執行下面指令，把隨機值貼進去（不會顯示在畫面上）
npx wrangler secret put SESSION_PEPPER

# 5. 部署 Worker
npx wrangler deploy
#    輸出會給網址：https://monster-academy-cloud.<你的子網域>.workers.dev
```

部署後驗證：

```bash
# 健康檢查
curl https://monster-academy-cloud.<你的子網域>.workers.dev/

# 註冊測試帳號，應該回 { token, email }
curl -X POST https://monster-academy-cloud.<你的子網域>.workers.dev/api/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test1234"}'
```

不想用指令列的話，也可以用 Cloudflare 後台的 Workers Builds 連 GitHub repo 自動部署
（root directory 設 `cloud/`），但 `wrangler.toml` 的 `database_id` 還是要先填好、
`schema.sql` 還是要先套用（後台 D1 的 Console 可貼上執行）。

本機開發：`npx wrangler d1 execute monster-academy --local --file=./schema.sql` 建本機表，
再 `npx wrangler dev`。注意 CORS 不允許 localhost，瀏覽器串接測試請用正式站或 curl。

## 免費額度（以 Cloudflare 官網現行方案為準）

- **Workers 免費**：每天 10 萬次請求。家長註冊／登入／上下傳進度，一天用掉的量遠低於此。
- **D1 免費**：總儲存 5 GB、每天讀 500 萬列、寫 10 萬列。
  一份進度通常 1 列（超過 50 萬字才分塊），幾千個家庭也用不完。
- 超過額度時 Cloudflare 會回錯誤（不會自動扣款，免費方案不綁卡就不會被收費），
  到時再評估要不要升級付費方案（Workers Paid 每月 US$5 起）。

## 安全設計

- 密碼以 PBKDF2-HMAC-SHA256 雜湊（每人 16 bytes 隨機鹽、10 萬次迭代），不存明碼。
- session token 是 32 bytes 隨機值，資料庫只存 SHA-256 雜湊；外洩也不能直接登入。
- 登入連續失敗 10 次鎖 15 分鐘；帳號不存在時也跑一次雜湊，避免猜出哪些 Email 有註冊。
- 進度上傳前驗證格式，壞資料不會覆蓋雲端的好進度。

## 已知限制（上線前要知道）

- **沒有忘記密碼功能**：目前不寄驗證信，家長忘記密碼就登不進去。
  緩解方式：提醒家長進度碼照樣可以複製保存（本機進度不受影響）；
  之後要做重設密碼需接寄信服務（例如 Resend 免費方案）。
- **一個帳號一份進度**：多孩子家庭目前只能同步一位孩子的進度（最後上傳的那位）。
  之後可擴充 `progress` 表加 `kid_id` 支援多份。
- **進度含孩子姓名、學校等資料**：上傳雲端前，前端要讓家長清楚知道並同意，
  家長專區的隱私說明也要同步更新（原本是「只存自己裝置」）。

## 需要使用者配合的步驟清單

1. 確認要用哪個 Cloudflare 帳號部署（免費帳號即可，不用綁信用卡）。
2. 執行 `npx wrangler login` 在瀏覽器授權（或授權助手代跑部署指令）。
3. 把 `npx wrangler d1 create` 輸出的 `database_id` 填進 `wrangler.toml`
   （助手可代填，值本身不是密鑰）。
4. 設定 `SESSION_PEPPER` secret：自己產生隨機值貼入，不要貼到聊天室。
5. 部署完成後把 Worker 網址（`https://monster-academy-cloud.*.workers.dev`）
   交給前端串接，並用測試帳號實際註冊→上傳→換瀏覽器登入下載驗證一次。
6. 決定上線文案：家長專區加雲端同步說明與隱私告知（見上方「已知限制」）。
