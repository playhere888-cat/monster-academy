# 怪獸學院：給 Claude 的工作說明

國小 1–6 年級複習網站，純靜態、不需編譯。檔案分工見 `README.md`。用繁體中文（台灣）回覆。

## 開始前

- 先 `git fetch origin main` 並合併最新版；使用者可能同時在別的對話修改。
- 不可用舊的單一 `index.html`（約 1.9 MB）整份覆蓋。遠端若有新提交，要合併，不要強推。

## 修改時

- JS 依編號載入，後面的檔案會包裝前面的函式，不要調換順序。
- 改了 CSS 或 JS，`index.html` 裡所有 `?v=` 要一起換成新值。
- 主要使用者用 iPhone 直向瀏覽：先看 390px，再看 320、768、1280。
- 進度存在 `localStorage` 的 `monster-academy-progress-v1`。新增狀態要同時接上 `encodeProgress` 與 `restoreProgress`，舊存檔必須還能還原。
- 預覽模式（`window.__previewMode`）不可存檔；`window.__loadFailed` 時也不可存檔。
- 節慶主題會改版面（`html.xmas`、`html.fest-on`），改首頁要連節慶樣式一起看。

## 檢查與上線

```
node tools/check.mjs    # 健檢，數秒
node tools/smoke.mjs    # 操作測試，需先 npm install --no-save playwright 並安裝 chromium
```

- 兩項都過才推。推上 `main` 約 1 分鐘後由 GitHub Pages 上線。
- 測試不可連外，避免被算進訪客數，也不可真的送出留言。
- `.github/workflows/guard.yml` 會在每次推送後重跑檢查；被舊檔覆蓋時自動還原，對方內容留在 `overwritten/` 分支。

## 目前狀態（2026-12-18）

- 主選單平常 5 項，「更多」展開共 10 項。競賽模擬、考前衝刺點了才展開；行事曆先列 3 個月。
- 家長進階版只有鎖定預覽與 7 天試閱碼，未開放收款。鎖定與試閱碼都在前端，正式收費前需要後端驗證。
- 題庫 1,567 題（v4，2026-12-18），目標 3,000 題。每週一、週四 00:00（台北）由排程任務自動擴充約 250–280 題。
- 擴充方式：在 `js/01-question-bank.js` 最後一輪之後新增 `BANK_Vn_ZH／EN／FACT／MATH`，呼叫 `mergeBankRound(...)` 併入；以題目文字去重，數學列要避開舊題（含程式生成題）。更新 `index.html` 的 `?v=` 與「更新紀錄」第一條。
- 待辦建議：收合「年級專區」與「學習單」縮短手機首頁；512×512 主畫面圖示需要原圖；語音與麥克風需真機測試。
