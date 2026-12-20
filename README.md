# 怪獸學院

國小 1–6 年級免費課業複習網站：<https://monster-academy.onrender.com/>（舊網址 <https://playhere888-cat.github.io/monster-academy/> 保留，會提示帶進度搬家）

純靜態網頁，不需要編譯。改在分支上做、開合併請求，GitHub 檢查全過再合併；推上 `main` 後檢查通過才由 Render 與 GitHub Pages 發布。

> **修改前請先抓 `main` 最新版。** 這個網站已拆成多個檔案，請勿用舊的單一 `index.html`（約 1.9 MB）整份覆蓋，否則選單、進度與護眼等修正會全部消失。

## 檔案

| 位置 | 內容 |
|---|---|
| `index.html` | 頁面結構、SEO 資訊、功能圖示、首屏入口程式（必須最早執行，所以留在頁內） |
| `css/style.css` | 全站樣式 |
| `js/01-question-bank.js` | 題庫、字卡、數學出題器 |
| `js/01b-question-bank-extra.js` | 題庫擴充的原始檔（不直接載入，`node tools/build.mjs` 拆成 `js/bank/g1.js`～`g6.js`，依年級載入） |
| `js/01c-question-bank-loader.js` | 題庫分年級載入程式（build 產生，勿手改） |
| `js/02-core-quiz.js` | 共用工具、練習挑戰、字卡、速算、學習單 |
| `js/03-pets.js` | 怪獸養成、進站建檔 |
| `js/04-challenge.js` | 闖關、計時、每日挑戰 |
| `js/05-progress.js` | 進度碼、錯題本、家長報告 |
| `js/06-training.js` | 每日目標、認知遊戲 |
| `js/07-contest.js` | 競賽模擬 |
| `js/08-speak-report-admin.js` | 英文口說、月報、獎勵規則（條件含答對題數、連續天數、闖關星星、競賽分數、錯題學會、指定科目、本月答對、正確率、世界地圖碎片／徽章；獎勵可自訂文字、徽章、配件，或直接送星星／金幣，達成時自動發放）、家長密碼 |
| `js/09-add-to-home.js` | 加入主畫面提示 |
| `js/10-eye-care.js` | 護眼休息鎖定 |
| `js/11-festival.js` | 節慶主題、行事曆 |
| `js/12-stats-message.js` | 訪客統計、留言 |
| `js/13-pet-designer.js` | 自行設計怪獸 |
| `js/14-adventure.js` | 教怪獸、世界地圖（故事冒險，進度和闖關分開）、星星商店、證書、弱點專練。商店一般商品 71 件（原有 14 件、2026 年 12 月新品 52 件、2027 年 1 月新品 5 件，每月 1 號依 `month` 自動上架），另有節慶造型 16 套；欄位：頭上、臉上、身上、搞怪零件、小夥伴、節慶造型 |
| `js/15-trial.js` | 試玩 3 題 |
| `js/16-question-dedup.js` | 出題去重 |
| `js/17-preview.js` | 預覽模式 |
| `js/18-parent-page.js` | 家長專區分類頁 |
| `js/19-festival-entry.js` | 進站後保留節慶主題 |
| `js/20-parent-plan.js` | 家長進階版鎖定預覽、7 天試閱碼 |
| `js/21-autosave.js` | 自動存檔、開頁還原 |
| `js/22-textbook-progress.js` | 數學依康軒／南一／翰林單元順序與進度出題（`TEXTBOOK_UNITS`） |
| `js/23-page-tabs.js` | 分頁模式：選單切換頁面，頁內連結自動切到目標分頁 |
| `js/24-layout-fit.js` | 版面自動調整：短文字放不下時縮小字體；右下角小怪獸會蓋住內容時自動收到旁邊 |
| `js/25-letters.js` | 敲敲話：家長寫信給孩子，孩子上線時小怪獸通知有信、讀信與回心情；信件存在進度（`letters`） |
| `js/26-auto-next.js` | 答對自動跳下一題（答錯仍停下來看解析） |
| `js/27-move-host.js` | 搬家到新網址 monster-academy.onrender.com：舊網址開頁跳出搬家視窗，用網址 # 帶進度碼過去自動還原 |
| `js/28-wardrobe.js` | 怪獸衣櫥：小怪獸面板開的小房間，擺出商店買過的配件，點一下穿上／卸下 |
| `js/29-pet-roster.js` | 我的怪獸們：等級上限 Lv.30、各怪獸各自的經驗值、滿級後用 500 星星領養新怪獸、進站畫面鎖定未領養的怪獸 |
| `img/` | 插圖與圖示 |

## 修改時注意

- JS 依編號順序載入，後面的檔案會擴充前面的函式，不要調換順序。
- 改完跑 `node tools/build.mjs`：版號依內容自動計算、更新紀錄與題庫分年級檔自動組好，不要手改 `?v=`。
- 整個資料夾要一起上傳，只傳 `index.html` 會缺樣式和功能。

## 自動防護與偵錯

合併請求與推上 `main` 時，GitHub Actions（`.github/workflows/guard.yml`）會自動：

1. **健檢**（`tools/check.mjs`）：檔案、語法、版本號、元素 id。
2. **被舊的單一檔案覆蓋時自動還原**（`tools/restore.sh`，只在 main），對方的內容留在 `overwritten/日期-編號` 分支，並開一個 issue 通知。
3. **組版檢查**：忘了跑 `node tools/build.mjs` 時，main 上自動補一次提交，合併請求上算沒過。
4. **操作測試**（`tools/smoke.mjs`）：用手機與電腦尺寸實際操作主要流程。
5. **全部通過才發布** GitHub Pages；Render 設成 CI 檢查通過後才部署。
6. **通知**：沒過只會有一則「網站檢查沒過」issue，之後沒過只更新內容，下一次通過自動關閉。

本機檢查：`node tools/check.mjs`

| `js/31-progress-rescue.js` | 找回進度：開頭畫面「已經有進度？貼上進度碼」、這台裝置上一份進度（`-backup`／`-moved`）在開頭畫面與家長專區「找回上一份進度」，還原後立即存檔 |
| `js/32-delete-account.js` | 家長專區「設定」最下面「刪除帳號，重新開始」：輸入「刪除」後清掉這台裝置的存檔與設定（保留訪客計數旗標），回到開頭畫面 |
| `js/33-unit-worksheet.js` | 學習單「依單元出卷」：`UNIT_GEN`（課綱代碼→出題器）＋`makeMath`／題庫依 `mathCodeOf` 篩選，選版本、學期、單元、題數、題型出數學單元卷；其他科從題庫出選擇題卷。包裝 `setWsGrade`、`genWorksheet`、`renderWorksheet`、標題與下載 |
| `js/34-version-tag.js` | 版本對應標示：練習、挑戰的數學題目下方 `.ver-tag` 標出課本單元（選了版本只顯示該版，否則三家並列；以前年級標「複習」）；`verTagText(g,題目)`，不用兜底規則，認不出題型不標 |
| `js/35-similar-question.js` | 答錯練類似題：包裝 `answer`、`answerCh`（計時模式不出），答錯時回饋框加「再練一題類似的」；`similarQ(q,g)` 數學找同 `mathKindOf`、再找同課綱代碼，其他科用字詞相似度挑題；不改本回合分數、愛心，答對 +5 經驗，作答照樣 `recordAnswer`（答錯進錯題本） |
| `js/36-kids.js` | 多孩子檔案：其他孩子的整份存檔原樣收在 `ma-kids-v1`，切換時互換並重新載入；小怪獸面板「換小朋友」、家長專區「設定 → 孩子檔案」（可刪除）、開頭畫面（沒有存檔時）列出可切換的孩子 |
| `js/37-offline.js`＋`sw.js` | 離線使用：根目錄 `sw.js`（首頁先網路、4 秒或斷網用快取；帶 `?v=` 的 js/css/圖片先快取並清掉同檔舊版本），37 號檔註冊（github.io 不註冊）、比對首頁 `?v=` 顯示「有新版本」提示、斷網提示 |
| `js/38-backup-remind.js` | 進度備份：進度碼太長放不進 QR code，改用備份檔（分享或下載 .txt、從檔案還原，開頭畫面也可選檔）；`ma-last-backup` 記上次備份，超過 7 天家長專區總覽提醒、孩子端每 7 天提醒一次 |
| `js/39-today-mission.js` | 今日任務：首頁大卡片（`main .entries` 前）一鍵開始，題目＝到期複習＋錯題＋數學＋最弱科＋其他科，題數＝`goalTarget()`；用練習作答畫面，複習題答對照錯題本規則排下次；當天第一次完成多給獎勵（`ma-mission`） |
- `js/41-parent-tidy.js`：家長專區精簡（可點開卡片、作答明細一題一行）
