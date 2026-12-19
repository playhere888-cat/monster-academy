/* ═══════════ 家長專區獨立頁面＋分類導覽 ═══════════
   家長後台不再擠在長頁最下方：點「家長專區」另開站內一頁，
   上方分類籤（手機可左右滑）點哪類只顯示哪類。
   直達：?parent=1（需家長密碼）、?parent=1&demo=1（示範版面、唯讀）、
   ?parent=monthly 等分類代號也可直達該分類。預覽模式進家長專區自動看示範。 */
(function(){
var section=document.getElementById("parents");
if(!section||document.getElementById("parentTabs"))return;
function $(id){return document.getElementById(id)}
function closest(el,sel){while(el&&el!==document){if(el.matches&&el.matches(sel))return el;el=el.parentNode}return null}
function blockOf(id){var el=$(id);return el?closest(el,".progress-code")||closest(el,".panel"):null}

/* 2026-12-19 整合成 5 類；舊代號（monthly、calendar）由 CAT_ALIAS 導到新分類 */
var CATS=[
 {key:"overview",label:"總覽",desc:"孩子的練習報告、積分與家長進階版方案。"},
 {key:"detail",label:"學習",desc:"作答明細、弱點專練與學習月報。"},
 {key:"reward",label:"獎勵",desc:"設定獎勵規則，孩子達成時跳慶祝並記成待兌換。"},
 {key:"letter",label:"敲敲話",desc:"把平常不好意思說的話寫成一封信，孩子上線時小怪獸會通知有信來了。"},
 {key:"eye",label:"設定",desc:"護眼時間、節慶主題、行事曆、進度備份與家長密碼。"},
 {key:"msg",label:"說明",desc:"使用指南、常見問題、題庫更新、使用統計與留言。"}
];
var CAT_ALIAS={monthly:"detail",calendar:"eye"};
var catKeys=CATS.map(function(c){return c.key});

/* ── 樣式（由程式注入，程式沒跑時維持原長頁） ── */
var css=document.createElement("style");
css.textContent=[
"body:not(.parent-page) #parents>*:not(.sec-head):not(.parent-entry-card){display:none!important}",
"body.parent-page{padding-bottom:48px!important}",
"body.parent-page>nav,body.parent-page>header,body.parent-page>footer,body.parent-page .guest-bar,body.parent-page .pet-widget,body.parent-page #a2hsBar{display:none!important}",
"body.parent-page main>*:not(#parents){display:none!important}",
"body.parent-page #parents{padding-top:18px}",
"body.parent-page #parents .parent-entry-card{display:none!important}",
"body.parent-page #parents.locked>.parent-page-bar{display:flex!important}",
"body.parent-page #parents.locked>.sec-head{display:block!important}",
"body.parent-demo #parents.locked>*:not(.parent-entry-card):not(#parentLock):not(.parent-tabs):not(#parentAdmin):not(.cat-off){display:block!important}",
"body.parent-demo #parents.locked>.parent-tabs{display:flex!important}",
"body.parent-page #parents>.parent-entry-card{display:none!important}",
"body.parent-demo #parents.locked>.parent-page-bar{display:flex!important}",
"body.parent-demo #parentLock{display:none!important}",
"body.parent-is-locked:not(.parent-demo) .parent-tabs{display:none!important}",
".parent-entry-card{background:var(--paper);border-radius:34px;box-shadow:var(--shadow);padding:26px 28px;margin-bottom:18px}",
".parent-entry-card p{margin:0 0 14px;color:var(--muted);font-weight:700;line-height:1.7}",
".parent-entry-chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 18px;padding:0;list-style:none}",
".parent-entry-chips li{background:var(--mint);color:var(--green);font-weight:900;font-size:14.5px;border-radius:999px;padding:7px 14px}",
".parent-page-bar{display:none;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:6px}",
"body.parent-page .parent-page-bar{display:flex}",
".parent-page-bar .ppb-title{font-weight:900;color:var(--green);font-size:17px}",
".parent-demo-note{display:none;background:#fff6e6;border:2px dashed #d99a2b;color:#7c5310;font-weight:800;border-radius:18px;padding:13px 18px;margin:12px 0 4px;line-height:1.65}",
"body.parent-demo .parent-demo-note{display:block}",
".parent-tabs{position:sticky;top:8px;z-index:60;display:flex;flex-wrap:wrap;gap:8px;padding:10px 4px;margin:10px -4px 16px;background:linear-gradient(180deg,var(--cream) 82%,transparent)}",
".parent-tabs::-webkit-scrollbar{display:none}",
".parent-tab{flex:1 1 auto;text-align:center;border:2.5px solid var(--line);background:var(--paper);color:var(--green);font-family:inherit;font-weight:900;font-size:16px;border-radius:999px;padding:11px 18px;min-height:48px;cursor:pointer}",
".parent-sub-head{margin:26px 0 14px;padding-top:20px;border-top:2.5px dashed var(--line)}",
".parent-sub-head h3{color:var(--green);font-size:22px;margin:0 0 4px}",
".parent-sub-head p{margin:0;color:var(--muted);font-weight:700;line-height:1.65}",
".parent-tab.on{background:var(--green);border-color:var(--green);color:#fff}",
".parent-tab:focus-visible{outline:3px solid var(--amber,#f0b84a);outline-offset:2px}",
".parent-cat-head{margin:2px 0 16px}",
".parent-cat-head h3{color:var(--green);font-size:24px;margin:0 0 4px}",
".parent-cat-head p{margin:0;color:var(--muted);font-weight:700;line-height:1.65}",
"body.parent-page #parents .cat-off{display:none!important}",
"body.parent-demo #parents.locked>.parent-cat.cat-off{display:none!important}",
".parent-cat>.progress-code{margin-top:0}",
".parent-cat>*{margin-bottom:18px}",
".parent-cat>.parent-cat-head{margin-bottom:16px}",
".parent-demo-sample{display:none;background:var(--paper);border:2.5px dashed var(--line);border-radius:28px;padding:24px 26px;box-shadow:var(--shadow)}",
".parent-demo-sample h4{color:var(--green);font-size:19px;margin:0 0 10px}",
".parent-demo-sample p,.parent-demo-sample li{color:var(--muted);font-weight:700;line-height:1.75}",
".parent-demo-sample ul{margin:0;padding-left:22px}",
"body.parent-demo .parent-cat>*:not(.parent-cat-head):not(.parent-demo-sample){display:none!important}",
"body.parent-demo .parent-demo-sample{display:block!important}",
"@media(max-width:560px){.parent-entry-card{padding:22px 20px;border-radius:28px}.parent-tabs{gap:6px;padding:8px 2px}.parent-tab{font-size:14.5px;padding:9px 10px;min-height:44px}.parent-cat-head h3{font-size:21px}.parent-sub-head h3{font-size:20px}}",
"@media print{.parent-tabs,.parent-page-bar,.parent-entry-card{display:none!important}}"
].join("\n");
document.head.appendChild(css);

/* ── 分類容器 ── */
var secHead=section.querySelector(".sec-head");
var bar=document.createElement("div");bar.className="parent-page-bar";
bar.innerHTML='<button class="btn ghost" id="parentBackBtn" type="button">← 回到怪獸學院</button>'+
'';
section.insertBefore(bar,section.firstChild);
var demoNote=document.createElement("p");demoNote.className="parent-demo-note";
demoNote.innerHTML='這是<b>示範版面</b>：六個分類先給你看，每區用示範說明呈現，不顯示孩子的真實資料、設定也不會存檔。正式使用請用家長密碼解鎖。'+
 ' <button class="btn ghost" id="parentDemoExit" type="button" style="margin-left:6px">離開示範</button>';
if(secHead&&secHead.nextSibling)section.insertBefore(demoNote,secHead.nextSibling);
else section.appendChild(demoNote);

var tabs=document.createElement("div");tabs.className="parent-tabs";tabs.id="parentTabs";
tabs.setAttribute("role","tablist");tabs.setAttribute("aria-label","家長專區分類");
CATS.forEach(function(c){
 var b=document.createElement("button");b.type="button";b.className="parent-tab";
 b.textContent=c.label;b.setAttribute("role","tab");
 b.setAttribute("data-parent-cat",c.key);b.setAttribute("aria-selected","false");
 b.addEventListener("click",function(){showCat(c.key,true)});
 tabs.appendChild(b);
});
section.insertBefore(tabs,demoNote.nextSibling);

var catEls={};
CATS.forEach(function(c){
 var d=document.createElement("div");d.className="parent-cat cat-off";
 d.id="parentCat-"+c.key;d.setAttribute("data-parent-cat-panel",c.key);
 d.innerHTML='<div class="parent-cat-head"><h3>'+c.label+'</h3><p>'+c.desc+'</p></div>';
 section.appendChild(d);catEls[c.key]=d;
});
var DEMO_SAMPLE={
 overview:["練習報告（示範）","各科答對率、最近練習與錯題本數量會出現在這裡。例如：數學答對率 82%、最弱科目國語、錯題本剩 6 題（示範數字）。下方是積分總覽與家長進階版方案。"],
 detail:["學習（示範）","基本明細免費：最近作答的每一題包含科目、單元、題目、孩子的答案與正確答案，可篩選科目與對錯。弱點專練排程為家長進階版功能，正式版面平常以模糊預覽＋鎖頭呈現，輸入有效試閱碼可免費試閱 7 天解鎖；訂閱與收款尚未開放。"],
 monthly:["學習月報（示範）","月報詳細分析（答題數、答對率、練習天數、連續天數、競賽成績、跨月比較、複製與下載列印）規劃為家長進階版功能，平常顯示模糊鎖定預覽，輸入有效試閱碼可免費試閱 7 天完整使用；訂閱與收款尚未開放。"],
 reward:["獎勵機制（示範）","獎勵機制免費使用：可設定多條獎勵規則（連續天數、答題數、競賽分數等條件）、套用快速範本；孩子達成時跳慶祝並記成「待兌換」，家長給了獎勵後再標記已兌換；也能直接送星星或金幣，達成時自動發給孩子。"],
 letter:["敲敲話（示範）","寫一封信給孩子：選署名（媽媽、爸爸…）、用快速開頭或自己寫，按「寄出信件」。孩子下次打開怪獸學院，小怪獸會跳出來說「有信來了」，孩子讀完可以回一個心情（謝謝你、好開心、抱抱、我會加油），家長在寄件清單看得到已讀時間與回應。"],
 eye:["設定（示範）","護眼設定免費：設定玩幾分鐘、休息幾分鐘（預設玩 20 分鐘、休息 5 分鐘），時間到全屏鎖住提醒休息，家長可用密碼提前解鎖。雲端保存為家長進階版預覽，試閱期間可開啟查看，目前尚未連線、不會上傳。"],
 calendar:["行事曆節慶（示範）","節慶主題依台灣行事曆自動換裝，家長可先預覽每個節慶或固定顯示；也能新增學校活動、考試日等自訂行程，顯示在首頁怪獸行事曆。"],
 msg:["說明（示範）","使用指南、常見問題、題庫題數與更新紀錄都在這裡；再往下先顯示全站訪客統計數字（只計次數、不收集個人資料）與本機統計，下方接「留言給怪獸學院」表單：填名字和內容，按「送出留言」就直接送到站長，可回報題目問題或建議。"]
};
CATS.forEach(function(c){
 var sm=document.createElement("div");sm.className="parent-demo-sample";
 sm.innerHTML="<h4>"+DEMO_SAMPLE[c.key][0]+"</h4><p>"+DEMO_SAMPLE[c.key][1]+"</p>"+
  "<p>正式使用時，這裡會顯示孩子的真實資料；示範版面不顯示真實資料，設定也不會存檔。</p>";
 catEls[c.key].appendChild(sm);
});
function move(key,el){if(el&&catEls[key])catEls[key].appendChild(el)}
function subHead(title,desc,key){
 var d=document.createElement("div");d.className="parent-sub-head";
 d.innerHTML="<h3>"+title+"</h3>"+(desc?"<p>"+desc+"</p>":"");
 catEls[key||"overview"].appendChild(d);
 return d;
}

/* 總覽：練習報告／積分（加入主畫面在首頁最下方 #a2hsHome） */
move("overview",closest($("parentReport"),".panel"));
var points=$("pointsOverview");
if(points){
 var wrap=document.createElement("div");wrap.className="progress-code";
 var h4=points.previousElementSibling;
 if(h4&&h4.tagName==="H4")wrap.appendChild(h4);
 wrap.appendChild(points);move("overview",wrap);
}
/* 說明：使用指南 */
subHead("使用指南","","msg");
var details=section.querySelectorAll("details.parent-box"),updateLogEl=null;
for(var i=0;i<details.length;i++){
 if(details[i].id==="updateLog")updateLogEl=details[i];
 else move("msg",details[i]);
}
/* 學習：作答明細／弱點專練／月報 */
subHead("作答明細與弱點專練","","detail");
move("detail",blockOf("answerLogList"));
move("detail",$("weakAssignSettings"));
/* 月報：標題＋月份選單＋報告＋複製下載，收成一盒 */
var monthlyWrap=document.createElement("div");monthlyWrap.className="progress-code";
var mh=null,heads=section.querySelectorAll("h4");
for(var j=0;j<heads.length;j++)if((heads[j].textContent||"").trim()==="學習月報")mh=heads[j];
if(mh){var mhBox=closest(mh,".progress-code");monthlyWrap.appendChild(mh);if(mhBox&&!mhBox.children.length)mhBox.remove()}
var mSel=$("monthlySelect");if(mSel)monthlyWrap.appendChild(closest(mSel,".admin-grid")||mSel);
if($("monthlyReport"))monthlyWrap.appendChild($("monthlyReport"));
var mAct=$("copyMonthly");if(mAct)monthlyWrap.appendChild(closest(mAct,".qactions")||mAct);
subHead("學習月報","","detail");
move("detail",monthlyWrap);
/* 獎勵／護眼與設定／行事曆節慶／留言統計 */
move("reward",blockOf("ruleSave"));
subHead("護眼","","eye");
move("eye",$("eyeCareSettings"));
subHead("節慶與行事曆","","eye");
move("eye",$("festSettings"));
move("eye",$("calSettings"));
/* 說明：題庫與更新 */
subHead("題庫更新","","msg");
move("msg",$("bankMatrixBox"));
move("msg",updateLogEl);
/* 更新紀錄：每則只顯示日期、標題與第一行（…），點一下展開全文；
   先列最近 5 則，其餘按「看全部更新」展開，所有紀錄都保留 */
(function(){
 var list=updateLogEl&&updateLogEl.querySelector(".update-list");if(!list)return;
 var items=list.children,n=items.length,SHOW=5;
 for(var k=0;k<n;k++)(function(li){
  li.setAttribute("tabindex","0");li.setAttribute("role","button");li.setAttribute("aria-expanded","false");
  function tg(){var o=li.classList.toggle("open");li.setAttribute("aria-expanded",o?"true":"false")}
  li.addEventListener("click",function(e){if(e.target.closest&&e.target.closest("a"))return;tg()});
  li.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();tg()}});
 })(items[k]);
 if(n<=SHOW)return;
 var b=document.createElement("button");b.type="button";b.className="btn ghost log-more";
 b.textContent="看全部更新（共 "+n+" 則）";
 b.addEventListener("click",function(){
  var all=updateLogEl.classList.toggle("log-all");
  b.textContent=all?"只看最近 "+SHOW+" 則":"看全部更新（共 "+n+" 則）";
  if(!all)updateLogEl.scrollIntoView({block:"start"});
 });
 list.parentNode.insertBefore(b,list.nextSibling);
})();
subHead("備份與安全","","eye");
move("eye",blockOf("progressCode"));
move("eye",blockOf("parentCodeNew"));
move("eye",$("cloudParentBox"));
/* 說明：統計與留言 */
subHead("使用統計","","msg");
move("msg",$("visitStatsBox"));
subHead("聯絡我們","","msg");
move("msg",$("parentMsgBox"));
/* 說明頁內容多：上方加小標籤，一次只顯示一組（使用指南／題庫與更新／使用統計／聯絡我們） */
var msgTabs=null;
function showMsgGroup(name){
 if(!msgTabs)return;
 var el=catEls.msg,cur="";
 Array.prototype.forEach.call(el.children,function(c){
  if(c===msgTabs||c.classList.contains("parent-cat-head"))return;
  if(c.classList.contains("parent-sub-head"))cur=c.textContent.trim();
  c.classList.toggle("msg-off",!!cur&&cur!==name);
 });
 msgTabs.querySelectorAll("button").forEach(function(b){
  var on=b.dataset.msgTab===name;
  b.classList.toggle("on",on);b.setAttribute("aria-selected",on?"true":"false");
 });
}
(function(){
 var el=catEls.msg,names=[];
 Array.prototype.forEach.call(el.querySelectorAll(":scope > .parent-sub-head"),function(h){names.push(h.textContent.trim())});
 if(names.length<2)return;
 msgTabs=document.createElement("div");msgTabs.className="msg-tabs";msgTabs.setAttribute("role","tablist");msgTabs.setAttribute("aria-label","說明分類");
 msgTabs.innerHTML=names.map(function(n){return '<button type="button" role="tab" data-msg-tab="'+n+'">'+n+"</button>"}).join("");
 var head=el.querySelector(".parent-cat-head");
 el.insertBefore(msgTabs,head?head.nextSibling:el.firstChild);
 msgTabs.querySelectorAll("button").forEach(function(b){b.onclick=function(){showMsgGroup(b.dataset.msgTab)}});
 showMsgGroup(names[0]);
})();
/* 原「家長後台」外框已搬空，收起來 */
var admin=$("parentAdmin");if(admin)admin.style.display="none";

/* ── 長頁入口卡（取代原本一長串） ── */
var entry=document.createElement("div");entry.className="parent-entry-card";
entry.innerHTML='<p>家長後台另開一頁，分成六個分類，不用再往下滑找。積分總覽、今日學習、基本明細、護眼設定與獎勵機制免費；家長進階版有試閱碼可免費試閱 7 天，訂閱與收款尚未開放。點進去先輸入家長密碼，再從上方分類籤選要看的：</p>'+
 '<ul class="parent-entry-chips">'+CATS.map(function(c){return "<li>"+c.label+"</li>"}).join("")+"</ul>"+
 '<button class="btn solid" id="parentEntryOpen" type="button">進入家長專區</button>';
section.insertBefore(entry,tabs);

/* 鎖定畫面加示範入口 */
var lockBox=section.querySelector(".lock-box");
if(lockBox){
 var demoBtn=document.createElement("button");
 demoBtn.className="btn ghost";demoBtn.type="button";demoBtn.id="parentDemoOpen";
 demoBtn.textContent="先看示範版面（不用密碼）";
 var row=document.createElement("div");row.className="lock-row";row.appendChild(demoBtn);
 lockBox.appendChild(row);
 demoBtn.addEventListener("click",function(){setDemo(true);showCat(currentCat,false)});
}

/* ── 開關頁面 ── */
var currentCat="overview",savedScroll=0,openedFromGate=false;
function syncLocked(){document.body.classList.toggle("parent-is-locked",section.classList.contains("locked"))}
syncLocked();
if(window.MutationObserver)new MutationObserver(syncLocked).observe(section,{attributes:true,attributeFilter:["class"]});
function setDemo(on){document.body.classList.toggle("parent-demo",!!on);syncLocked()}
function showCat(key,scroll){
 if(CAT_ALIAS[key])key=CAT_ALIAS[key];
 if(catKeys.indexOf(key)<0)key="overview";
 currentCat=key;
 CATS.forEach(function(c){
  catEls[c.key].classList.toggle("cat-off",c.key!==key);
 });
 var bs=tabs.querySelectorAll(".parent-tab");
 for(var i=0;i<bs.length;i++){
  var on=bs[i].getAttribute("data-parent-cat")===key;
  bs[i].classList.toggle("on",on);bs[i].setAttribute("aria-selected",on?"true":"false");
  if(on&&bs[i].scrollIntoView)bs[i].scrollIntoView({block:"nearest",inline:"nearest"});
 }
 if(document.body.classList.contains("parent-page")){
  try{var q=new URLSearchParams(window.location.search);
   q.set("parent",key==="overview"?"1":key);
   if(document.body.classList.contains("parent-demo"))q.set("demo","1");else q.delete("demo");
   history.replaceState(null,"",window.location.pathname+"?"+q.toString())}catch(e){}
 }
 if(scroll)window.scrollTo(0,0);
}
function openParent(cat,demo){
 if(!document.body.classList.contains("parent-page")){
  savedScroll=window.scrollY||0;
  openedFromGate=document.body.classList.contains("gate-open");
 }
 document.body.classList.add("parent-page");
 document.body.classList.remove("gate-open");
 var gate=$("gate");if(gate)gate.classList.add("hidden");
 var modal=$("entryModal");if(modal)modal.classList.add("hidden");
 if(demo||window.__previewMode)setDemo(true);
 syncLocked();showCat(cat||currentCat,false);
 window.scrollTo(0,0);
}
function closeParent(){
 document.body.classList.remove("parent-page");
 setDemo(false);
 try{var q2=new URLSearchParams(window.location.search);
  q2.delete("parent");q2.delete("demo");
  var qs=q2.toString();
  history.replaceState(null,"",window.location.pathname+(qs?"?"+qs:""))}catch(e){}
 var hasProfile=(typeof profile!=="undefined"&&profile&&profile.pet);
 if(!hasProfile&&!window.__previewMode&&openedFromGate){
  document.body.classList.add("gate-open");
  var gate=$("gate");if(gate)gate.classList.remove("hidden");
  var modal=$("entryModal");if(modal)modal.classList.remove("hidden");
  window.scrollTo(0,0);
 }else{
  window.scrollTo(0,savedScroll||0);
 }
 openedFromGate=false;
}
window.__openParentPage=openParent;
$("parentBackBtn").addEventListener("click",closeParent);
$("parentEntryOpen").addEventListener("click",function(){openParent("overview",false)});
var demoExit=$("parentDemoExit");
if(demoExit)demoExit.addEventListener("click",function(){
 if(window.__previewMode){closeParent()}else{setDemo(false);window.scrollTo(0,0)}
});
var leave=$("parentLockLeave");
if(leave)leave.onclick=function(){closeParent()};
document.addEventListener("click",function(e){
 var a=e.target&&e.target.closest?e.target.closest('a[href="#parents"]'):null;
 if(a){e.preventDefault();openParent("overview",false)}
});
/* 示範模式唯讀：分類籤、返回、展開說明可用，設定按鈕不存檔 */
document.addEventListener("click",function(e){
 if(!document.body.classList.contains("parent-demo"))return;
 if(!document.body.classList.contains("parent-page"))return;
 var t=e.target;
 if(!t||!t.closest||!t.closest("#parents"))return;
 if(t.closest(".parent-tab")||t.closest("#parentBackBtn")||t.closest("#parentDemoExit")||t.closest(".sub-plan")||t.closest(".sub-demo-lock")||
    t.closest("summary")||t.closest("#a2hsOpen")||t.closest("#copyReport")||t.closest("#copyMonthly"))return;
 var btn=t.closest("button,a");
 if(btn){e.preventDefault();e.stopImmediatePropagation();
  if(typeof toast==="function")toast("示範版面先給你看，正式使用請用家長密碼解鎖");}
},true);

/* ── 直達參數與 #parents ── */
function fromUrl(){
 var q;try{q=new URLSearchParams(window.location.search)}catch(e){q=null}
 var p=q?q.get("parent"):null;
 if(p!==null){
  var demo=q.get("demo")==="1"||p==="demo";
  openParent(CAT_ALIAS[p]||(catKeys.indexOf(p)>=0?p:"overview"),demo);
  return true;
 }
 if(window.location.hash==="#parents"){openParent("overview",false);return true}
 return false;
}
window.addEventListener("hashchange",function(){
 if(window.location.hash==="#parents"&&!document.body.classList.contains("parent-page"))
  openParent("overview",false);
});
fromUrl();
/* 頁尾「到家長專區留言索取訂閱碼」：開到說明頁並捲到留言框 */
(function(){
 var a=$("sloganMsgLink");if(!a)return;
 a.addEventListener("click",function(e){
  e.preventDefault();
  openParent("msg",false);showMsgGroup("聯絡我們");
  setTimeout(function(){
   var box=$("msgBody");
   if(box&&box.offsetParent){
    box.scrollIntoView({behavior:"smooth",block:"center"});
    if(!box.value)box.value="您好，想索取怪獸學院訂閱碼。";
   }
  },350);
 });
})();
})();
