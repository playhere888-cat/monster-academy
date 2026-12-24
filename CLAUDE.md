# 怪獸學院：給 Claude 的工作說明

國小 1–6 年級複習網站，純靜態、不需編譯。檔案分工見 `README.md`。用繁體中文（台灣）回覆。

## 開始前

- 先 `git fetch origin main` 並合併最新版；使用者可能同時在別的對話修改。
- 不可用舊的單一 `index.html`（約 1.9 MB）整份覆蓋。遠端若有新提交，要合併，不要強推。

## 修改時

- JS 依編號載入，後面的檔案會包裝前面的函式，不要調換順序。
- **版號與更新紀錄不要手改（2026-12-20 起）**：`node tools/build.mjs` 依檔案內容算雜湊，寫進所有 `?v=` 與 `<meta name="ma-version">`（題庫組 `b…` 看 01 core＋bank-g1–g6，程式組 `a…` 看其他 JS、CSS 與 index.html），並把程式檔引用依檔名排好（bank-g 不寫死在 index，由 bootstrap 依年級動態載入）。內容一樣版號就一樣，兩個對話不會因為各自換版號而衝突。所有外部 JS 用 defer，每個 `<script>` 各占一行。
- 更新紀錄：在 `changelog/` 新增一個檔案，檔名 `YYYYMMDD-HHMM-英文短名.html`，內容一行 `<li><span class="update-date">YYYY/MM/DD</span><div><b>標題</b><p>說明</p></div></li>`；build 會組進 index.html 的自動區塊（`<!-- 自動更新紀錄 -->` 之間，不要手改）。2026-12-20 以前的紀錄留在區塊下方。
- 合併一律用 `node tools/merge.mjs`（先 commit）：會 fetch＋合併 origin/main，只在版號、程式檔引用、更新紀錄衝突時自動取兩邊聯集並重新組版；其他衝突會列出來請人處理。
- 推送流程：改檔 → 新增 changelog → `node tools/build.mjs` → check → smoke → commit → `node tools/merge.mjs` → 有合併就再跑一次 check → push。GitHub 防護流程（guard.yml）推送後也會檢查，忘了組版會自動補一次提交。
- 主要使用者用 iPhone 直向瀏覽：先看 390px，再看 320、768、1280。
- 進度存在 `localStorage` 的 `monster-academy-progress-v1`。新增狀態要同時接上 `encodeProgress` 與 `restoreProgress`，舊存檔必須還能還原。
- 預覽模式（`window.__previewMode`）不可存檔；`window.__loadFailed` 時也不可存檔。
- 節慶主題會改版面（`html.xmas`、`html.fest-on`），改首頁要連節慶樣式一起看。

## 檢查與上線

```
node tools/verify.mjs   # 改完自查，一次跑完下面的健檢、題庫、雲端後端、設定與機密；有瀏覽器時含操作測試，--full 再加全站掃描（見 .claude/skills/verify/SKILL.md）
node tools/check.mjs    # 健檢，數秒
node tools/smoke.mjs    # 操作測試，需先 npm install --no-save playwright 並安裝 chromium
node tools/sweep.mjs    # 全站掃描（約 10 分鐘）：程式錯誤、404、吃字／超出畫面、圖片圖示、按鍵沒反應或被蓋住、出題負數、學習單算式驗算
node tools/sweep.mjs --live   # 同上，掃正式站（上線後回測；每天由排程任務「怪獸學院 每日全站回測」自動跑）
```

- 兩項都過才推。推上 `main` 後，GitHub Pages（舊網址）與 Render（新網址 https://monster-academy.onrender.com ，靜態網站 `monster-academy`，自動部署 main）都會更新（Render 已連上 GitHub，2026-12-19 起自動部署；若部署沒跟上，用 Render 的 trigger_deploy 補一次）。
- 搬家（`js/27-move-host.js`，2026-12-19）：舊網址 github.io 開頁直接跳出搬家視窗，把進度碼放在新網址 `#move=` 後面；新網址收到就寫入存檔並重新載入（已有不同進度時先問，舊的存到 `-backup`；收到的先存 `-moved`，寫入後設 `__loadFailed` 再重新載入，否則關頁存檔會把原本那份蓋回去——2026-12-19 修過這個進度遺失 bug）。自訂怪獸（13 號檔，`custom`，`planet:"custom"`）：只有第一次建檔（`!profile.pet`）能用進站畫面 `#designOpenGate` 開設計器，建檔後 `openDesigner` 擋下、按鈕隱藏，「我的怪獸們」不能領養自訂怪獸（養過的顯示在咕嚕星球分頁）；存檔要用 `decodeProgress` 讀才判斷得到，含自訂怪獸的存檔／進度碼由 `ensureCustomPet` 補回 PETS，設計跟著進度碼 `customPet`；03 號檔 `#gateStart` 只在沒怪獸或 `window.__allowPetChange`（29 號檔：還原進度中、或切換已領養的怪獸）時換 `profile.pet`；29 號檔還原期間（`restoring`）不擋換怪獸、不清名冊、`roster()` 不寫入。`js/31-progress-rescue.js`：開頭畫面貼進度碼還原、`-backup`／`-moved` 找回上一份進度。舊網址 2026/12/26 00:00（台北）起停用：`index.html` 最前面的內嵌腳本直接把 localStorage 存檔帶到新網址 `#move=`（不顯示舊頁面；GitHub Pages 不要關，否則沒搬的孩子會失去進度）。canonical、og、sitemap 已改新網址；hits.sh 計數鍵維持舊網址以延續訪客數。
- 測試不可連外，避免被算進訪客數，也不可真的送出留言。
- `.github/workflows/guard.yml` 會在每次推送後重跑檢查；被舊檔覆蓋時自動還原，對方內容留在 `overwritten/` 分支。判斷舊檔：index.html 小於 20 KB、大於 1.5 MB，或沒引用 `js/01-question-bank.js`／`css/style.css`（超過 900 KB 健檢會提醒）。`tools/restore.sh` 會連合併進來的主線一起找可還原版本，並補回被刪的 js/css/img（2026-12-20 實測過）。

## 目前狀態（2026-12-18）

- 分頁模式（`js/23-page-tabs.js`）：`main` 的區塊依 `PAGE_OF` 歸到分頁，沒列的歸首頁；點選單、頁內連結或程式呼叫 `scrollIntoView`／`focus` 時自動切到目標所在分頁。新增區塊要決定放哪一頁。主選單固定 6 項（首頁、練習、挑戰、大冒險、資源、家長專區），「更多」按鈕已隱藏；練習、挑戰、資源頁上方用 `SUBS` 方塊選單（每項 [id, 名稱, 圖示, 一句說明]，手機每列 2 個、單數時最後一個佔滿，桌機一列）一次顯示一個區塊；方塊已寫名稱與說明，所以這些區塊自己的 `.sec-head` 大標題用 CSS 隱藏（保留錯題本 `#wrongCountLine` 與年級專區 `.more-info`）。競賽模擬、考前衝刺、首頁的今日學習路徑點了才展開；行事曆先列 3 個月。
- 獎勵機制免費，不列入訂閱（2026-12-19）。家長進階版只有鎖定預覽與 7 天試閱碼，未開放收款。公開測試：`js/20-parent-plan.js` 的 `PUBLIC_TEST_END`（2027/1/1 00:00）前鎖定區全開，到期自動恢復；頁尾最上方有「想要訂閱碼？來家長專區「聯絡我們」跟怪獸說一聲吧！」（`#sloganMsgLink` 開到家長專區「說明」的留言框）與公開測試提示（`#publicTestNote` 到期自動隱藏）。鎖定與試閱碼都在前端，正式收費前需要後端驗證。
- 題庫 49,932 題（2026-12-21 達 50,000；2026-12-23 使用者要求刪掉重複題：同年級題目和選項都一樣的 20 題，加上題目和答案一樣、只差選項的 43 組（每組留選項最好的 1 題）共 48 題，不補回；目標已達成，不再自動續補，等使用者開口）。**依年級分檔（2026-12-21）**：`js/01-question-bank.js` 是 core（圖示、GRADES、subjectsOf、年級難度、preferFresh、聽力詞彙、FLASH、題數 manifest `BANK_COUNTS`／`__bankTotal`、空 BANK 骨架、`ensureBankGrade(g)`／`bankGradeReady(g)` loader）；題目在 `js/bank-g1.js`–`js/bank-g6.js`（`__registerBankGrade(g,{科目:{難度:[題目]}})`，題目格式 `[題幹,選項陣列,答案索引,解析]`）。index.html bootstrap 依 `ma-bank-grade` 或存檔 `profile.grade`（無存檔預設 3 年級）用 document.write defer 載入該年級分檔；換年級由 `js/66-mode-stats.js` 包裝 `syncAllGrades` 載入並記 `ma-bank-grade`，開始作答入口有載入守門。新增題目：直接加進對應年級 `bank-g{年級}.js` 對應科目難度陣列，跑 `node tools/split-bank.mjs`（驗證＋更新 core manifest）再 build/check；新題先用 `node tools/bank-check.mjs 新題檔.js --write=過濾後.js` 去重（會先載入六年級比對）。舊 `01-question-bank2.js`／`01b-question-bank-extra.js` 已刪除，不要復活。
- 模式使用統計（2026-12-21）：`js/66-mode-stats.js` 包裝各模式開始入口，POST `/api/mode-hit` 只送模式代號；Worker D1 `mode_daily(day,mode,count)` 聚合，不記個人/IP/年級/帳號；後台 `/admin`「模式使用」看今日／近 7 日／累計。白名單模式在 worker `MODE_LABELS` 與 66 號檔 `MODES`，新增模式兩邊都要加。每裝置每模式每天上限 50 次、連點 2 秒內只算一次、預覽與本機不送。
- 題型要多樣（使用者反映過「題目太單一」）：`plusPairs` 會輪換詞→意思／意思→詞（國語）、英中互譯／拼字／缺字母（英文）；`plusMath` 依 `MATH_VARIANTS` 輪換算式與情境。國語、英文每輪手寫題至少一半要是非「詞語意思」的題型；`spreadSimilar`（16 號檔）讓同一輪同句型不相鄰。
- 數學「同一題換數字」也要避免：`mathKindOf`（01 號檔）辨識題型，換情境的題目算原算式的題型；`mathQuestionUnique`、練習與闖關的題庫抽題都讓同一輪題型不重複。出題器題型在 `makeMath`（原 7 種）與 `MATH_MORE`（02 號檔，各年級 8–9 種）；新增題型放 `MATH_MORE`，答案是數字就回傳 `ans`，選項題回傳 `opts`（正解放第一個）與 `ansText`。
- 數學依版本進度（22 號檔）：`TEXTBOOK_UNITS` 是三家版本各年級上下學期單元（名稱、週次、課綱代碼），`MATH_CODE_RULES` 用題型辨識課綱代碼；進度存 `profile.versions["數學進度"]`（"auto" 或「年-學期-單元」）。新增數學題型時要在 `MATH_CODE_RULES` 補對應代碼，否則該題型不受進度限制。生活、自然、社會（`js/22b-subject-units.js`，2026-12-20）：`SUBJECT_UNITS[科目][版本][年級][學期]` 只有單元名稱與週次（題庫沒有課綱代碼，所以不篩題），在「我的課本版本」下方一科一行顯示目前單元，點開可調，進度存 `profile.versions["自然科學進度"]` 等；資料由各校課程計畫多數決整理，翰林 1 下生活依原表手動校正。
- 節慶造型：`js/11-festival.js` 依日期設定 `window.__festAccessory`，節慶期間全站怪獸免費穿（`evoLayer`，03 號檔）；`js/14-adventure.js` 的 `FEST_OUTFIT_IDS` 產生商店「節慶造型」（slot `fest`，各 15 星），當下節慶的造型不賣，過節後才能買；買下後由 `window.__petFestOutfit` 畫出。商店只列還沒買的商品，每件有「試穿」（`shopTry`，用 `petWithEquip` 暫時換裝畫預覽，不存檔）；換裝在「怪獸衣櫥」（`js/28-wardrobe.js`，小怪獸面板 `#ppWardrobe`，原「設計我的怪獸」按鈕；設計怪獸改從「換年級／名字／小怪獸」進入），沿用 `shop.owned／equipped`。穿搭自動對位（03 號檔 `PET_FIT`／`petFitT`／`petFitWrap`）：配件照標準位置畫（帽 (107,62)、眼 (107,94)、鼻 (107,118)、脖子 (107,150)），各怪獸記 [x,y,縮放]，商店配件（`shopFitKind`：head／eyes／cheek／nose／neck，fun、pal 不動）與節慶、進化的帽子圍巾（`data-fit`）都套用；眼鏡類 7 件改由 `shopEyewear` 依 `PET_EYES`（與 eyes() 座標相同）一眼一片畫。新增怪獸要補 `PET_FIT` 與 `PET_EYES`；新增眼鏡類商品要加進 `SHOP_EYEWEAR` 並在 `shopEyewear` 畫。戴商店帽子時 `__petHeadTaken` 讓節慶帽與皇冠不畫。商店一般商品 71 件（原有 14、2026-12 新品 52、2027-01 預排 5；目前上架 66 件），節慶造型 16 套，欄位 head／face／body／fun／pal（小夥伴，畫在左下角）／fest；新增商品要在 `shopOverlayArt`／`shopOverlayArtMore` 畫圖（怪獸座標 214×226，眼睛約在 (76,94)、(138,94)），並在 `SHOP_VB` 設卡片圖示的裁切範圍。每月新品：商品加 `month:"YYYY-MM"`，到該月 1 號（裝置日期）才上架，當月顯示「本月新品」；每月 20 日由排程任務設計下個月約 5 件新品（已有下個月的就不重做）。
- 我的怪獸們（`js/29-pet-roster.js`，2026-12-19）：等級最高 Lv.30（`levelInfo` 包裝、經驗停在 `xpForLevel(30)`）；`petState.roster`＝{怪獸id: 經驗值}（進度碼跟著 petState，05 號檔還原時驗證；舊存檔由 29 號檔補上目前這隻），目前這隻以 `petState.xp` 為準，換怪獸時交換。目前怪獸滿級才能花 500 星星領養新怪獸（含自訂，走設計器存檔）；已有怪獸時進站畫面未領養的鎖定、`#designOpenGate` 也擋住。換怪獸一律走 `openGate()`＋`#gateStart`（29 號檔在 capture 階段交換經驗值）。星星、金幣、商店配件共用。
- 節慶套裝（03 號檔 `festGarment`／`festExtraHat`，`FEST_SUIT_KEYS`）：16 個節慶各一件衣服（data-fit neck）＋帽子（原有的或補的）＋配件，節慶期間免費穿、過節後商店賣「○○套裝」；穿套裝時進化圍巾不畫。`evoLayer(stage,petId,festOnly)` 的 festOnly 給商店圖示畫整套。
- 答對自動跳題（`js/26-auto-next.js`）：監看各作答區回饋框（`PAIRS`：qFeedback／chFeedback／wrongFeedback／typeFeedback／weakFeedback／trialFb 對應各自的下一題按鈕），出現 `good` 時藏起下一題（`.auto-next-wait`）並約 1.1 秒後代按；升級、獎勵、護眼、敲敲話視窗開著時先等。新增作答區要加進 `PAIRS`。注意 `classList.remove` 不存在的 class 也會觸發 MutationObserver，要先判斷 `contains`。同一次答對只代按一次（`fired`），按鈕看不見時不代按；2026-12-19 曾因此讓練習題、闖關結算被一直重按、重複發獎勵。結算入口要防重入（`quizIdx=quizQs.length`、`ch.finished`），26 號檔最後另有獎勵總防線：標籤含「結算／完成／達成」的同一筆獎勵 3 秒內只發一次。
- 世界地圖（14 號檔 `renderWorld`）：故事冒險，進度和闖關分開，存 `plusState().world[年級].done[科目]`（已完成段數 0–3，跟著 `data.plus` 進出進度碼，`sanitizePlus` 驗證）。每地點 3 段，1–2 年級每段 3 題、3–6 年級 5 題；2026-12-23 起不扣愛心、不會失敗，答錯就「繞路」插一題（`worldDetourQ`，每段最多繞 `worldQPer` 次），用來和闖關（有愛心、每天重來）拉開；第 3 段最後一題是守護者大題（抽題時挑最難的放最後，守護者答錯時繞路題也挑最難的放最後）。前一地點完成第 1 段就開放下一站，3 個地點完成開放「飛船核心」。首次完成給碎片（1、1、2＋徽章）與星星金幣。某年級第一次打開時，依舊的闖關通過關數換算一次。作答中或結果畫面時 `renderWorld` 不重畫；換年級、還原進度呼叫 `worldReset`。
- 獎勵規則（08 號檔）條件 `COND_DEFS`：correct／streak／stageStars／contestPct／learned，2026-12-19 新增 subjCorrect（規則存 `subj`）／monthCorrect／accuracy（`ratio`，起點存 `baseline`＝答對數、`baseTotal`＝作答數，從設定起滿 20 題才算）／worldFrag／worldBadge（`worldAllGrades` 加總各年級）；起點一律用 `ruleBaseline(r)` 設定，`def.value(r)` 收規則參數。類型：text／badge／accessory／stars／coins；stars、coins 的 `reward` 存數量（1–100），達成時 `grantPay` 用 `award` 自動發放並直接標記 `redeemedAt`（沒有寵物時延後到下次檢查再發）。
- 家長專區（`js/18-parent-page.js`）分 6 類：總覽（報告、積分、方案卡）、學習（明細、弱點專練、月報）、獎勵、敲敲話、設定（護眼、節慶行事曆、進度碼、家長密碼、雲端）、說明（使用指南三張點開卡片＋「聯絡我們：寫信給怪獸學院」卡片 `#contactBox`（內含 `#parentMsgBox`）、題庫與更新、使用統計）；「加入主畫面」在首頁最下方 `#a2hsHome`，新加入的小朋友按「開始學習」後會直接跳出加入步驟一次（`js/09`，`monsterAcademyA2hsNewShown`）；舊代號 `monthly`、`calendar` 由 `CAT_ALIAS` 導向。分組小標題用 `subHead(標題,"",分類)`。專業配色在 `css/style.css` 最後「家長專區：專業版面」，只作用於 `body.parent-page`。方案卡平常收合（`goPlan` 自動展開）；更新紀錄每則只顯示日期、標題、第一行，點擊展開，先列 5 則（`.log-all` 看全部）。
- 敲敲話（`js/25-letters.js`，免費）：家長寫信，存進度的 `letters`（最多 40 封、每封 600 字）。21 號檔開頁還原時本檔未載入，所以本檔自己讀存檔取回信件。孩子端只通知「本次開頁前」寫的信（家長離開家長專區 30 秒後或離開 5 分鐘再回來也算重新上線），家長頁、護眼休息、升級等彈窗開著時先等；小怪獸面板有「敲敲話信箱」。
- 版面自動調整（`js/24-layout-fit.js`）：`FIT_SEL` 列的短文字放不下或被擠成兩行時縮小字體（最小 72%）；新增按鈕、標籤類元件若會擠字，加進 `FIT_SEL`。右下角小怪獸捲動時收到旁邊（`.pet-tuck`），停下若蓋住文字或按鈕就維持收起，點一下拉出 5 秒；小怪獸面板打開時不收起。
- 刪除帳號（`js/32-delete-account.js`）：清除 `ma-`／`monster` 開頭的 localStorage（`ma-hits-counted` 除外）前先設 `__loadFailed`，避免關頁存檔寫回。依單元出卷（`js/33-unit-worksheet.js`）：數學依 `TEXTBOOK_UNITS` 的課綱代碼出題，`UNIT_GEN` 每個代碼一個出題器（回傳 q 含 `____`、a、選項題另有 opts）；新增課綱代碼或單元時補 `UNIT_GEN`，並確認每個單元能出 10 題以上。版本對應標示（`js/34-version-tag.js`）：包裝 `showQuestion`、`showChQuestion`，在題目下方插 `.ver-tag`；同一代碼出現在多個單元時，以單元名稱和題目重疊字挑單元。答錯練類似題（`js/35-similar-question.js`）：在回饋框內作答（`.sim-wrap`），不動 `quizIdx`／`ch` 狀態；回饋框本身的 class 不變，所以 26 號檔不會代按下一題。多孩子檔案（`js/36-kids.js`）：主存檔永遠是「使用中」的孩子，其他孩子整份原樣存在 `ma-kids-v1`（含 `EXTRA` 列的自訂怪獸、難度調整、最近題目、敲敲話署名等每位孩子自己的鍵；新增這類鍵要加進 `EXTRA`）；切換先存好名單再寫入、設 `__loadFailed` 再重新載入；刪除帳號（32 號檔）保留 `ma-kids-v1`。離線（`sw.js`＋`js/37-offline.js`）：新增 js/css/圖片一定要在 `index.html` 用 `src="…"`／`href="…"` 引用，`sw.js` 安裝時才會預先快取；改 `sw.js` 的快取行為要換 `CACHE` 名稱；新版本提示比對的是 `<meta name="ma-version">`（build 自動寫入）；題庫組版號只隨題庫內容變，題庫沒改就不會換，使用者不用重抓 4MB 題庫。備份檔（`js/38-backup-remind.js`）：進度碼常超過 10 萬字，不能做 QR code；檔名用英數字（中文檔名在部分瀏覽器會變 download）。今日任務（`js/39-today-mission.js`）：借用練習的 `quizQs`／`showQuestion`，`active` 旗標只在從任務卡開始時為真，練習區自己按開始或離開就清掉。
- 錯誤自動回報＋QR 搬家（`js/40-free-upgrades.js`，2026-12-19）：錯誤經 sendm8 回報（不含個資、去重、每天最多 3 次、間隔 10 分鐘，本機不送）；QR 為靜態矩陣只帶正式站網址，進度靠備份檔／進度碼搬。分享圖 og-cover.jpg 維持 2027/1/1 才換正常版，不要提前。
- 家長專區精簡（`js/41-parent-tidy.js`）：學習／設定／說明的 `parent-sub-head` 連同底下內容收成 `details.pfold`（第一張打開，`HINT` 是標題旁說明），程式 `scrollIntoView`／`focus` 到收起卡片內會自動打開；新增家長區塊照樣用 `subHead`，會自動收。總覽隱藏重複的積分總覽、`.report-cols` 收成點開；作答明細（08 號檔 `renderAnswerLog`）一題一行、先列 10 題。23 號檔：家長專區內捲到孩子端區塊時先關家長專區。
- 觸控描寫筆順（`js/30-stroke-data.js`＋30 號檔）：國字筆畫外形與中線取自 hanzi-writer-data（Arphic 授權，`licenses/ARPHICPL.TXT`），「花」的艹改台灣四畫；注音、數字、英文是自繪 SVG 路徑（0–100 字框）。字框上標筆順數字（深色圓，太近會自動挪開）與每畫中線＋箭頭（`drawArrows`，頭尾相接的圓停在 88% 畫箭頭），「看筆順」`#traceOrder` 一畫一畫畫出。新增描寫字要在資料檔補筆畫，沒資料的字退回字型淡字、不顯示筆順。
- 字卡每日 8 張（`js/45-daily-flash.js`，2026-12-20）：依學期進度，牌組＝FLASH 原 8 張（算 9 月）＋`js/44a-flash-term.js` 的 `FLASH_TERM.zh/en[年級][月]`（9–6 月，國語每月 25、英文每月 15，原創，跨年級不重複），只出到本月為止的卡，順序：本月未記住→前幾月未記住→已記住複習，7–8 月全學年；依日期種子洗牌；記住紀錄存 `ma-flash-v1`（已加入 36 號檔 `EXTRA`），也跟著進度碼 `data.flash`。依年級簡化（`body.grade-low/mid`）會藏 `.gcard ul`、`.more-info`，但複習重點頁 `#grades` 例外一律顯示。
- 出題邏輯（`js/46-fresh-pick.js`，2026-12-20）：概念鍵（數字答案用 `mathKindOf` 題型，其他用正確答案文字），同輪同概念只出一題；看過的題目與概念記在 `ma-seen-q`（EXTRA 已加），越久沒看越優先；包裝 `preferFresh`、`buildQuiz`、`drawQuestions`、`mathQuestionUnique`；錯題複習（LS.wrong）不換。題組（`js/46b-concept-groups.js`，題目 FNV 雜湊分組，相似度 ≥0.6，2026-12-20 依 30,004 題計算）也算概念鍵：同輪不重複、跨輪小幅延後；題庫大量擴充後可重算。數學題型擴充（`js/46a-math-more.js`）：每年級 12 種推進 `MATH_MORE`，規則 unshift 到 `MATH_CODE_RULES` 最前面，所以規則要用不會吃到舊題型的中文關鍵字（小數題都加「小數加法：」等開頭）。
- 雲端多裝置衝突（43 號檔，2026-12-20）：`ma-cloud-v1.cloudAt` 記上次同步時雲端的 `updatedAt`；上傳前 `GET /api/progress?meta=1` 比對，不同就 `markConflict`（暫停自動同步、`#cloudConflictBar` 提醒家長），手動上傳要確認；PUT 帶 `baseUpdatedAt`，後端不同回 409。登入／登出清掉 `cloudAt`。測試 `node cloud/test-sync.mjs`。
- 進度碼補帶設定（`js/56-progress-prefs.js`）：`data.prefs={nick,zy}`（好同學暱稱 `ma-friend-nick`、注音 `ma-zhuyin`），舊進度碼沒有就不動；`ma-zhuyin` 已加入 36 號檔 EXTRA。
- 組隊與魔王（後端 `cloud/worker.js`＋49 號檔，2026-12-20）：`/api/team/add` 只送邀請（`team_invites`），對方 `/api/team/respond` 同意才入隊（一週一隊，其他邀請自動婉拒；魔王倒了不能再拉人）；獎勵走 `/api/team/claim`（`boss_claims` 每人每週一次、要有出手），舊後端回「找不到這個功能」時退回本機記錄；好友碼 `friend_code_tries` 每小時 10 次、每天 30 次。測試 `node cloud/test-team.mjs`、`test-friends.mjs`。後端改了要部署 Worker（`cd cloud && npx wrangler deploy`）才生效。
- 學習單（54 號檔，2026-12-20）：按鈕只留「產生新學習單」「答案與解析」（開關，`.is-on` 反色）「列印」，`#wsDownload` 保留但隱藏；答案與解析合成 `.ws-ae-box` 一框。數學解析由 `mathSteps` 從題目數字湊出算式，`specialSteps` 處理常見題型，結果一定要等於答案（`chk`）才顯示；寫法依 108 課綱：三年級以下兩步驟分步寫（`splitSteps`），四年級起才寫併式。新增出題器題型時跑 `node tools/sweep.mjs --only=home --no-click` 看「出題／算式」一項。
- 待辦建議：512×512 主畫面圖示需要原圖；語音與麥克風需真機測試。

- 魔王只有兩種（2026-12-23）：「關主魔王」＝知識冒險章節魔王（65 號檔）與闖關第 6 關（62 號檔 `drawBoss`），一次打完、3 顆愛心、連對 3 題起暴擊 ×2、打倒才算贏；「錯題魔王」＝錯題本自己打（63 號檔，不會輸）與地圖組隊魔王（49 號檔），錯題本打掉的血有隊伍時也送 `/api/team/hit`（後端每人每天上限 30）。新增魔王玩法要歸進這兩種之一。

## 共通規則（2026-12-20 補）

@AGENTS.md

技術細節以本檔為準、共通規則以 AGENTS.md 為準；衝突時先問使用者。
