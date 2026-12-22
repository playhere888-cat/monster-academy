/* ═══════════ 家長專區精簡（2026-12-19）═══════════
   - 學習、設定、說明：每個小標題連同底下內容收成一張可點開的卡片（第一張預設打開），
     卡片標題旁有一句說明，版面縮短。程式捲動或聚焦到收起的卡片內時自動打開。
   - 總覽：拿掉與練習報告重複的「積分總覽」數字，「最近練習／學習狀態」收成點開。
   - 各分類上方重複的說明文字隱藏（分頁按鈕已寫名稱）。 */
(function(){
"use strict";
var HINT={
  "作答明細與弱點專練":"每一題的對錯、答案與解析",
  "學習月報":"每月答題數、答對率與跨月比較",
  "護眼":"玩多久休息一次",
  "節慶與行事曆":"節慶主題、學校考試與活動",
  "備份與安全":"進度碼、備份檔、家長密碼",
  "孩子檔案":"新增或切換孩子",
  "刪除帳號":"清除這台裝置的進度",
  "使用指南":"怎麼陪孩子用怪獸學院",
  "題庫與更新":"題庫題數與最新更新",
  "使用統計":"訪客數與本機統計",
  "聯絡我們":"寫信給怪獸學院"
};
function txt(el){return ((el&&el.textContent)||"").replace(/\s+/g," ").trim()}

function foldCat(key){
  var cat=document.getElementById("parentCat-"+key);
  if(!cat||cat.__folded)return;
  var kids=[].slice.call(cat.children),cur=null,first=true;
  kids.forEach(function(el){
    if(el.classList.contains("parent-sub-head")){
      var title=txt(el.querySelector("h3"))||txt(el);
      var d=document.createElement("details");d.className="pfold";
      if(first){d.open=true;first=false}
      var sm=document.createElement("summary");
      sm.innerHTML='<b></b>'+(HINT[title]?'<small></small>':"");
      sm.querySelector("b").textContent=title;
      if(HINT[title])sm.querySelector("small").textContent=HINT[title];
      d.appendChild(sm);
      var p=el.querySelector("p");if(p&&txt(p)){var pp=document.createElement("p");pp.className="pfold-desc";pp.textContent=txt(p);d.appendChild(pp)}
      el.parentNode.insertBefore(d,el);el.remove();
      cur=d;return;
    }
    if(el.classList.contains("parent-cat-head")||el.classList.contains("parent-demo-sample"))return;
    if(cur)cur.appendChild(el);
  });
  /* 卡片裡和標題同名的小標題（例如月報的「學習月報」）不再重複 */
  cat.querySelectorAll(".pfold").forEach(function(d){
    var t=txt(d.querySelector("summary b"));
    d.querySelectorAll("h4").forEach(function(h){if(txt(h)===t)h.style.display="none"});
  });
  cat.__folded=true;
}

function tidyOverview(){
  var pts=document.getElementById("pointsOverview");
  var wrap=pts&&pts.closest(".progress-code");
  if(wrap&&wrap.closest("#parentCat-overview"))wrap.classList.add("ptidy-hide");
}
/* 最近練習／學習狀態：收成點開（renderParentReport 每次重畫後套用） */
function foldReportCols(){
  var el=document.getElementById("parentReport");if(!el)return;
  var cols=el.querySelector(".report-cols");
  if(!cols||cols.parentNode.tagName==="DETAILS")return;
  var d=document.createElement("details");d.className="pfold pfold-sm";
  if(foldReportCols.open)d.open=true;
  d.innerHTML="<summary><b>最近練習與學習狀態</b></summary>";
  cols.parentNode.insertBefore(d,cols);d.appendChild(cols);
  d.addEventListener("toggle",function(){foldReportCols.open=d.open});
}
if(typeof window.renderParentReport==="function"){
  var _rpr=window.renderParentReport;
  window.renderParentReport=function(){var r=_rpr.apply(this,arguments);try{foldReportCols()}catch(e){}return r};
}

/* 捲到或聚焦到收起的卡片內：先打開 */
function openFolds(el){
  var d=el&&el.closest&&el.closest("details.pfold");
  while(d){if(!d.open)d.open=true;d=d.parentElement&&d.parentElement.closest("details.pfold")}
}
var _siv=Element.prototype.scrollIntoView;
Element.prototype.scrollIntoView=function(){openFolds(this);return _siv.apply(this,arguments)};
var _foc=HTMLElement.prototype.focus;
HTMLElement.prototype.focus=function(){openFolds(this);return _foc.apply(this,arguments)};

var css=document.createElement("style");
css.textContent=[
"body.parent-page:not(.parent-demo) .parent-cat-head{display:none}",
".ptidy-hide{display:none!important}",
".ans-filter-fold{margin:0 0 10px}",
".ans-filter-fold>summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:6px;border:1.5px solid #d6dee3;border-radius:999px;padding:7px 14px;font-weight:800;color:#4a6670;background:#fff;font-size:14px}",
".ans-filter-fold>summary::-webkit-details-marker{display:none}",
".ans-filter-fold>summary::before{content:'';width:14px;height:10px;background:linear-gradient(#4a6670,#4a6670) 0 0/14px 2px no-repeat,linear-gradient(#4a6670,#4a6670) 2px 4px/10px 2px no-repeat,linear-gradient(#4a6670,#4a6670) 4px 8px/6px 2px no-repeat}",
".ans-filter-fold>summary b{color:#1f6f5f}",
".ans-filter-fold[open]>summary{margin-bottom:10px}",
/* 公開測試期間方案卡縮小成一行 */
"body.public-test .sub-plan{padding:12px 14px!important}",
"body.public-test .sub-plan #subPlanTitle{font-size:15px!important;margin:0!important}",
"body.public-test .sub-plan #subStatus,body.public-test .sub-plan #subPlanLead{display:none!important}",
".pfold{background:#fff;border:1px solid #e3e8ec;border-radius:18px;margin:0 0 12px;box-shadow:0 2px 8px rgba(30,50,70,.05);overflow:hidden}",
".pfold>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px;padding:15px 44px 15px 18px;position:relative;min-height:56px}",
".pfold>summary::-webkit-details-marker{display:none}",
".pfold>summary::after{content:'';position:absolute;right:20px;top:50%;width:9px;height:9px;border-right:2.5px solid #7b8a94;border-bottom:2.5px solid #7b8a94;transform:translateY(-70%) rotate(45deg);transition:transform .2s}",
".pfold[open]>summary::after{transform:translateY(-30%) rotate(-135deg)}",
".pfold>summary b{font-size:17px;color:#24433d;flex:0 0 auto}",
".pfold>summary small{color:#7b8a94;font-weight:700;font-size:13.5px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
".pfold[open]>summary{border-bottom:1px solid #eef1f3}",
".pfold>*:not(summary){margin-left:14px;margin-right:14px}",
".pfold>*:not(summary):nth-child(2){margin-top:14px}",
".pfold>*:last-child{margin-bottom:14px}",
".pfold .panel,.pfold .progress-code,.pfold .parent-box{box-shadow:none}",
".pfold-desc{color:#7b8a94;font-weight:700;font-size:14px;margin-top:10px}",
".pfold-sm{margin-top:14px;border-radius:14px}",
".pfold-sm>summary{min-height:46px;padding:11px 40px 11px 14px}",
".pfold-sm>summary b{font-size:15px}",
/* 作答明細：一題一行 */
".ans-row{border:1px solid #e3e8ec;border-radius:12px;margin:0 0 6px;background:#fff;padding:0}",
".ans-row.wrong{border-color:#f0c9c4;background:#fffafa}",
".ans-row>summary{list-style:none;display:flex;align-items:center;gap:8px;padding:10px 12px;cursor:pointer;min-height:44px}",
".ans-row>summary::-webkit-details-marker{display:none}",
".ans-mark{flex:0 0 24px;height:24px;border-radius:50%;display:grid;place-items:center;font-weight:900;font-size:14px;background:#e2f4ea;color:#2b7a55}",
".ans-mark.wrong{background:#fde3df;color:#c2453a}",
".ans-subj{flex:0 0 auto;font-size:12.5px;font-weight:800;color:#4a6670;background:#eef3f5;border-radius:999px;padding:2px 8px}",
".ans-qt{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700;color:#24433d;font-size:14.5px}",
".ans-row .ans-time{flex:0 0 auto;font-size:12px;color:#8a979e;margin:0}",
".ans-body{padding:0 12px 10px 44px}",
".ans-body p{margin:4px 0}",
".ans-more{width:100%;justify-content:center;margin-top:6px}",
"@media(max-width:360px){.ans-row .ans-time{display:none}.pfold>summary small{display:none}}"
].join("\n");
document.head.appendChild(css);


/* 作答明細的「科目／對錯」選單收成一個「篩選」，標題顯示目前條件 */
function foldAnsFilters(){
  var f=document.querySelector(".ans-filters");
  if(!f||f.parentNode.classList.contains("ans-filter-fold"))return;
  var d=document.createElement("details");d.className="ans-filter-fold";
  d.innerHTML='<summary>篩選：<b class="aff-now"></b></summary>';
  f.parentNode.insertBefore(d,f);d.appendChild(f);
  function now(){
    var a=document.getElementById("ansFilterSubj"),b=document.getElementById("ansFilterRight");
    var t=(a&&a.selectedIndex>=0?a.options[a.selectedIndex].text:"全部科目")+"・"+(b&&b.selectedIndex>=0?b.options[b.selectedIndex].text:"全部");
    d.querySelector(".aff-now").textContent=t;
  }
  f.addEventListener("change",now);now();
}

/* 保險：之後新增的輸入欄若字小於 16px，手指一碰就先調成 16px，避免 iPhone 自動放大畫面 */
document.addEventListener("touchstart",function(e){
  var t=e.target;if(!t||!t.matches||!t.matches("input,select,textarea"))return;
  if(/^(checkbox|radio|range|button|submit)$/.test(t.type||""))return;
  if(parseFloat(getComputedStyle(t).fontSize)<16)t.style.fontSize="16px";
},{capture:true,passive:true});
function run(){
  try{foldAnsFilters()}catch(e){}
  document.querySelectorAll("#parents .fold-off").forEach(function(el){el.classList.remove("fold-off")});
  ["detail","eye","msg"].forEach(function(k){try{foldCat(k)}catch(e){}});
  try{tidyOverview()}catch(e){}
  try{foldReportCols()}catch(e){}
}
run();
/* 其他檔案晚一點才放進來的區塊（孩子檔案、刪除帳號等）也一起收 */
setTimeout(function(){
  ["detail","eye","msg"].forEach(function(k){
    var cat=document.getElementById("parentCat-"+k);if(!cat)return;
    var last=null;
    [].slice.call(cat.children).forEach(function(el){
      if(el.tagName==="DETAILS"&&el.classList.contains("pfold")){last=el;return}
      if(el.classList.contains("parent-sub-head")){cat.__folded=false;last=null;return}
      if(last&&el.id!=="parentLinkBox"&&!el.classList.contains("parent-cat-head")&&!el.classList.contains("parent-demo-sample"))last.appendChild(el);
    });
    if(!cat.__folded)foldCat(k);
  });
},0);
})();
