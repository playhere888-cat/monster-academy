/* ═══════════ 家長進階版訂閱鎖定＋免費試閱碼（尚未收款） ═══════════
   免費：積分總覽／今日學習／基本明細／護眼設定，孩子練習永遠免費。
   鎖定預覽：月報詳細分析／弱點專練排程／多孩子檔案／
   （獎勵機制免費，不列入訂閱：2026-12-19 使用者要求）
   雲端保存／競賽進階題組。輸入站長提供的有效試閱碼，鎖定區免費
   解鎖試閱 7 天（顯示剩餘天數），到期自動鎖回並提示訂閱；
   試閱狀態存裝置並併入進度碼。試閱碼只以雜湊驗證、頁面不列明文，
   每組碼同一份進度限啟用一次。方案價格僅示意，訂閱與收款未開放，
   試閱與輸入錯誤都不扣款、不開通訂閱。 */
(function(){
/* 訂閱價格示意卡暫時隱藏（2026-12-18 使用者要求）；改成 true 即恢復顯示 */
var SHOW_PRICES=false;
/* 公開測試：2026/12/31 23:59（裝置時間）前進階功能全開，2027/1/1 起自動恢復鎖定與試閱碼（2026-12-18 使用者要求） */
var PUBLIC_TEST_END=new Date(2027,0,1,0,0,0).getTime();
function publicTest(){return Date.now()<PUBLIC_TEST_END}
var section=document.getElementById("parents");
if(!section||document.getElementById("subPlan"))return;
function $(id){return document.getElementById(id)}
function lockSVG(cls){return '<span class="'+(cls||"sub-lock-ic")+'" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false"><use href="#ic-lock"/></svg></span>'}

/* ── 免費試閱碼：只存雜湊、明文由站長發給家長 ── */
var TRIAL_DAYS=7,TRIAL_MS=TRIAL_DAYS*24*60*60*1000,TRIAL_KEY="ma-parent-trial-v1";
var TRIAL_HASHES=["t1.5z63b1.hk6ezf","t1.rn8ccl.126044b","t1.6i14ed.cyl04b","t1.aavjcd.emm2cb","t1.1b7fm65.16nhefv","t1.1bmhwjp.1eq04wr","t1.1gou8l1.avf7x7","t1.k65sjp.16ao2xn","t1.19wlxf9.1mlrzrv","t1.3ahvp1.5suifv","t1.13geynp.hzi0gr","t1.dnnncl.awx597","t1.1rmhom5.y6u6vv","t1.pwaab1.a1nivv","t1.14z3lb1.6fr13v","t1.13z6o9x.1ewsmaj","t1.1vzbmyl.b8w197","t1.1q7h3c5.18jws0r","t1.1yxd74t.dgosbf","t1.1lhxa7p.uv5jvf"];
function trialNormalize(code){return String(code||"").toUpperCase().replace(/[^A-Z0-9]/g,"")}
function trialHash(code){
 var h1=5381,h2=52711,s="monster-academy-trial:"+trialNormalize(code);
 for(var round=0;round<1000;round++){
  for(var i=0;i<s.length;i++){
   h1=((h1<<5)+h1+s.charCodeAt(i))>>>0;
   h2=((h2<<5)-h2+s.charCodeAt(i)+round)>>>0;
  }
 }
 return "t1."+h1.toString(36)+"."+h2.toString(36);
}
function trialValidHash(h){return TRIAL_HASHES.indexOf(h)>=0}
function sanitizeTrial(raw){
 var out={h:"",startAt:0,expiresAt:0,used:[],expiredAt:0};
 if(!raw||typeof raw!=="object")return out;
 if(Array.isArray(raw.used))raw.used.slice(0,60).forEach(function(h){
  if(typeof h==="string"&&trialValidHash(h)&&out.used.indexOf(h)<0)out.used.push(h);
 });
 var h=typeof raw.h==="string"&&trialValidHash(raw.h)?raw.h:"";
 var startAt=Math.max(0,Number(raw.startAt)||0),expiresAt=Math.max(0,Number(raw.expiresAt)||0);
 out.expiredAt=Math.max(0,Number(raw.expiredAt)||0);
 if(h&&startAt&&expiresAt>startAt&&expiresAt-startAt<=TRIAL_MS+60000){
  if(expiresAt>Date.now()){out.h=h;out.startAt=startAt;out.expiresAt=expiresAt;
   if(out.used.indexOf(h)<0)out.used.push(h);}
  else{if(out.used.indexOf(h)<0)out.used.push(h);
   out.expiredAt=Math.max(out.expiredAt,expiresAt);}
 }
 return out;
}
function loadTrialState(){
 try{return sanitizeTrial(JSON.parse(localStorage.getItem(TRIAL_KEY)||"null"))}
 catch(e){return sanitizeTrial(null)}
}
var trialState=loadTrialState();
function saveTrialState(){
 try{localStorage.setItem(TRIAL_KEY,JSON.stringify(trialState))}catch(e){}
}
function trialActive(){return !!trialState.h&&trialState.expiresAt>Date.now()}
function unlockedNow(){return trialActive()||publicTest()}
function trialDaysLeft(){
 return trialActive()?Math.max(1,Math.ceil((trialState.expiresAt-Date.now())/(24*60*60*1000))):0;
}
function trialDateText(t){
 var d=new Date(t);
 return d.getFullYear()+"/"+(d.getMonth()+1)+"/"+d.getDate();
}
saveTrialState();

var css=document.createElement("style");
css.textContent=[
".sub-plan{background:linear-gradient(160deg,#fffaf0,#ffffff 58%,#eef8f1);border:3px solid #f0d9a8;border-radius:28px;padding:24px 26px;box-shadow:var(--shadow);min-width:0}",
".sub-plan-head{display:flex;flex-wrap:wrap;align-items:flex-start;gap:14px}",
".sub-plan-head .sub-head-main{flex:1 1 300px;min-width:0}",
".sub-plan h3{color:var(--green);font-size:24px;margin:0 0 6px;line-height:1.35}",
".sub-plan .sub-lead{margin:0;color:var(--muted);font-weight:700;line-height:1.7}",
".sub-status{flex:none;background:#fff3da;border:2.5px solid var(--amber);color:#7c5310;border-radius:999px;padding:8px 16px;font-weight:900;font-size:15px;line-height:1.4}",
".sub-free-note{margin:16px 0 0;background:var(--mint);border-radius:18px;padding:13px 18px;color:var(--green);font-weight:900;line-height:1.65}",
".sub-free-row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:14px 0 4px;padding:0;list-style:none}",
".sub-free-row li{background:#fff;border:2.5px solid var(--line);border-radius:18px;padding:12px 10px;text-align:center;color:var(--green);font-weight:900;line-height:1.45;min-width:0;overflow-wrap:anywhere}",
".sub-free-row li small{display:block;color:var(--muted);font-size:13px;font-weight:800;margin-top:2px}",
".sub-plan h4{color:var(--green);font-size:19px;margin:20px 0 10px}",
".sub-feature-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(215px,100%),1fr));gap:12px}",
".sub-feature{position:relative;background:#fff;border:2.5px solid var(--line);border-radius:20px;padding:16px;min-width:0;overflow:hidden}",
".sub-feature .sub-f-head{display:flex;align-items:center;gap:9px;color:var(--green);font-weight:900;font-size:17px;line-height:1.4}",
".sub-feature p{margin:8px 0 0;color:var(--muted);font-weight:700;font-size:15px;line-height:1.65}",
".sub-lock-ic{display:inline-flex;flex:none;align-items:center;justify-content:center;width:38px;height:38px;border-radius:50%;background:#fff3da}",
".sub-lock-ic svg{width:26px;height:26px}",
".sub-blur-lines{margin-top:12px;filter:blur(3px);opacity:.55;user-select:none}",
".sub-blur-lines i{display:block;height:11px;border-radius:999px;background:linear-gradient(90deg,var(--mint),#f7d9a0);margin-top:7px}",
".sub-blur-lines i:nth-child(2){width:78%}.sub-blur-lines i:nth-child(3){width:58%}",
".sub-price-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}",
".sub-price{background:#fff;border:3px solid var(--line);border-radius:22px;padding:18px;min-width:0}",
".sub-price.hot{border-color:var(--amber);background:#fffaf0}",
".sub-price .sub-p-name{color:var(--green);font-weight:900;font-size:18px}",
".sub-price .sub-p-amt{color:var(--orange-d);font-weight:900;font-size:34px;line-height:1.25;margin:4px 0 2px}",
".sub-price .sub-p-amt small{font-size:16px;color:var(--muted)}",
".sub-price p{margin:0 0 12px;color:var(--muted);font-weight:700;line-height:1.65}",
".sub-price .btn{width:100%;justify-content:center;min-width:0}",
".sub-price .btn:disabled{opacity:.62;cursor:not-allowed}",
".sub-unlock{margin-top:18px;background:#fff;border:2.5px dashed var(--line);border-radius:20px;padding:16px 18px}",
".sub-unlock label{display:block;color:var(--green);font-weight:900;margin-bottom:9px}",
".sub-unlock-row{display:flex;flex-wrap:wrap;gap:10px}",
".sub-unlock-row input{flex:1 1 200px;min-width:0;min-height:56px;font-family:inherit;font-size:18px;font-weight:800;padding:10px 16px;border:3px solid var(--line);border-radius:16px;color:var(--ink)}",
".sub-unlock-row .btn{min-width:0;justify-content:center}",
".sub-unlock-msg{margin:10px 0 0;color:var(--muted);font-weight:800;line-height:1.65}",
".sub-plan .sub-fine{margin:14px 0 0;color:var(--muted);font-weight:700;font-size:15px;line-height:1.7}",
".sub-plan.trial-on{border-color:#9fd3c7;background:linear-gradient(160deg,#eef8f1,#ffffff 58%,#fffaf0)}",
".sub-plan.trial-on .sub-status{background:var(--mint);border-color:#9fd3c7;color:var(--green)}",
".sub-plan.trial-on .sub-blur-lines{display:none}",
".sub-plan.trial-on .sub-feature .sub-lock-ic{background:var(--mint)}",
".sub-unlock-msg.ok{color:var(--green)}",
".sub-unlock-msg.err{color:#b94a44}",
"body.parent-demo.trial-on #parents .parent-cat>.sub-demo-lock{display:none!important}",
".sub-free-badge{display:inline-block;vertical-align:2px;margin-left:9px;background:var(--mint);color:var(--green);border-radius:999px;padding:3px 12px;font-size:13.5px;font-weight:900;line-height:1.5}",
".sub-tab-badge{display:inline-block;margin-left:7px;background:#fff3da;color:#7c5310;border-radius:999px;padding:1px 9px;font-size:12.5px;font-weight:900;line-height:1.6;vertical-align:1px}",
".parent-tab.on .sub-tab-badge{background:rgba(255,255,255,.24);color:#fff}",
".sub-locked{position:relative;overflow:hidden;max-height:460px;min-height:320px}",
".sub-lock-content{filter:blur(5px) saturate(.75);opacity:.58;pointer-events:none;user-select:none}",
".sub-lock-overlay{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:20px;background:linear-gradient(180deg,rgba(234,246,247,.42),rgba(255,250,240,.78) 55%,rgba(234,246,247,.55))}",
".sub-lock-card{background:rgba(255,255,255,.96);border:3px solid #f0d9a8;border-radius:26px;box-shadow:0 16px 34px rgba(58,110,120,.18);padding:24px 26px;text-align:center;max-width:540px;width:100%;min-width:0}",
".sub-lock-card .sub-lock-ic{width:64px;height:64px;margin:0 auto 10px}",
".sub-lock-card .sub-lock-ic svg{width:44px;height:44px}",
".sub-lock-card h4{color:var(--green);font-size:22px;margin:0 0 6px;line-height:1.4}",
".sub-lock-card .sub-soon{color:var(--orange-d);font-weight:900;font-size:18px;margin:0 0 8px}",
".sub-lock-card p{color:var(--muted);font-weight:700;line-height:1.7;margin:0 0 16px}",
".sub-lock-card .btn{min-width:0;justify-content:center}",
".sub-demo-lock{display:none;position:relative;overflow:hidden;background:#fff;border:3px solid #f0d9a8;border-radius:26px;padding:22px 24px;box-shadow:var(--shadow)}",
"body.parent-demo #parents .parent-cat>.sub-plan,body.parent-demo #parents .parent-cat>.sub-demo-lock{display:block!important}",
".sub-demo-lock .sub-demo-blur{filter:blur(4px);opacity:.55;user-select:none;margin-bottom:14px}",
".sub-demo-lock .sub-demo-blur i{display:block;height:13px;border-radius:999px;background:linear-gradient(90deg,var(--mint),#f7d9a0);margin-top:9px}",
".sub-demo-lock .sub-demo-blur i:nth-child(2){width:82%}.sub-demo-lock .sub-demo-blur i:nth-child(3){width:64%}",
".sub-demo-lock h4{color:var(--green);font-size:20px;margin:0 0 6px;display:flex;align-items:center;gap:9px;line-height:1.4}",
".sub-demo-lock .sub-soon{color:var(--orange-d);font-weight:900;margin:0 0 6px}",
".sub-demo-lock p{color:var(--muted);font-weight:700;line-height:1.7;margin:0 0 14px}",
"@media(max-width:640px){.sub-plan{padding:20px 17px;border-radius:24px}.sub-free-row{grid-template-columns:repeat(2,minmax(0,1fr))}.sub-free-row li:last-child:nth-child(odd){grid-column:1/-1}.sub-price-grid{grid-template-columns:minmax(0,1fr)}.sub-unlock-row .btn{flex:1 1 100%}.sub-locked{max-height:520px}.sub-lock-overlay{padding:14px}.sub-lock-card{padding:20px 17px}}",
".sub-plan:not(.sub-open)>.sub-more{display:none}",
".sub-toggle{width:100%;margin-top:14px}",
".sub-plan:not(.sub-open) .sub-lead{display:none}",
"@media(max-width:640px){.sub-feature-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px!important}.sub-feature{padding:14px 12px!important}.sub-feature p{font-size:13.5px;margin:6px 0 0}.sub-feature .sub-blur-lines{display:none}.sub-f-head{font-size:15.5px}}",
"@media print{.sub-unlock,.sub-lock-overlay .btn{display:none!important}}"
].join("\n");
document.head.appendChild(css);

var FEATURES=[
 ["月報詳細分析","跨月趨勢、各科變化、競賽成績整理，複製與下載列印一次完成。"],
 ["弱點專練排程","依錯題與弱點科目自動排程，家長指定單元後孩子照表練習。"],
 ["多孩子檔案","兄弟姊妹各自一份檔案，切換不用再搬進度碼。"],
 ["雲端保存","進度同步到雲端，換手機登入就回來，家長跨裝置看後台。"],
 ["競賽進階題組","卓越盃型／超越盃型／OMC型進階題組與弱點解析。"]
];
var plan=document.createElement("div");
plan.className="sub-plan";plan.id="subPlan";
plan.innerHTML=
 '<div class="sub-plan-head"><div class="sub-head-main">'+
 '<h3 id="subPlanTitle">家長進階版：先免費試閱 7 天</h3>'+
 '<p class="sub-lead" id="subPlanLead">免費功能照常使用；進階功能平常以模糊預覽＋鎖頭呈現，輸入站長提供的<b>試閱碼</b>即可免費解鎖試閱 7 天，先體驗再決定要不要訂閱。<b>訂閱與收款目前尚未開放</b>，試閱不會扣款。</p></div>'+
 '<span class="sub-status" id="subStatus">目前狀態：免費版使用中</span></div>'+
 '<p class="sub-free-note">孩子練習永遠免費，孩子端不會出現付費牆或廣告。</p>'+
 '<ul class="sub-free-row" aria-label="免費功能">'+
 '<li>積分總覽<small>免費</small></li><li>今日學習<small>免費</small></li>'+
 '<li>基本明細<small>免費</small></li><li>護眼設定<small>免費</small></li><li>獎勵機制<small>免費</small></li></ul>'+
 '<h4 id="subFeatureHead">進階版鎖定功能預覽</h4>'+
 '<div class="sub-feature-grid">'+FEATURES.map(function(f){
   return '<div class="sub-feature"><div class="sub-f-head">'+lockSVG()+f[0]+'</div><p>'+f[1]+'</p>'+
     '<div class="sub-blur-lines" aria-hidden="true"><i></i><i></i><i></i></div></div>';
 }).join("")+'</div>'+
 (SHOW_PRICES?(
 '<h4>訂閱方案（示意）</h4>'+
 '<div class="sub-price-grid">'+
 '<div class="sub-price"><div class="sub-p-name">家長進階版</div>'+
 '<div class="sub-p-amt">NT$99<small>／月（示意）</small></div>'+
 '<p>適合一位孩子：月報詳細分析、弱點專練排程、雲端保存與競賽進階題組。</p>'+
 '<button class="btn ghost" type="button" disabled>尚未開放訂閱</button></div>'+
 '<div class="sub-price hot"><div class="sub-p-name">家庭版</div>'+
 '<div class="sub-p-amt">NT$149<small>／月（示意）</small></div>'+
 '<p>適合多位孩子：包含進階版全部功能，再加多孩子檔案，兄弟姊妹分開看報告。</p>'+
 '<button class="btn ghost" type="button" disabled>尚未開放訂閱</button></div>'+
 '</div>'):"")+
 '<div class="sub-unlock"><label for="subUnlockCode">有試閱碼？免費試閱家長進階版 7 天</label>'+
 '<div class="sub-unlock-row"><input id="subUnlockCode" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" placeholder="輸入試閱碼" aria-label="試閱碼">'+
 '<button class="btn solid" id="subUnlockBtn" type="button">啟用免費試閱</button></div>'+
 '<p class="sub-unlock-msg" id="subUnlockMsg" role="status">輸入站長提供的試閱碼，月報、弱點排程與雲端預覽等鎖定區立即全開 7 天；到期自動鎖回。試閱不扣款、不會自動訂閱。</p></div>'+
 '<p class="sub-fine">'+(SHOW_PRICES?"上方月費僅為版面示意，不構成報價。":"")+'試閱狀態存在這台裝置，也會跟著進度碼保存；每組試閱碼在同一份進度只能啟用一次。訂閱正式開放前會另行公告價格、功能範圍、付款與退訂方式；免費功能與孩子練習不受影響。</p>';
var overview=$("parentCat-overview");
if(overview){
 /* 方案卡放在練習報告與積分總覽之後，家長一進來先看到孩子的狀況 */
 var a2=$("a2hsOpen"),after=a2?a2.closest(".panel"):null;
 var head=overview.querySelector(".parent-cat-head");
 if(after&&after.parentNode===overview)overview.insertBefore(plan,after);
 else if(head&&head.nextSibling)overview.insertBefore(plan,head.nextSibling);
 else overview.appendChild(plan);
}
/* 方案卡平常收合：只顯示標題、狀態與一顆展開按鈕 */
(function(){
 var hd=plan.querySelector(".sub-plan-head");if(!hd)return;
 var more=document.createElement("div");more.className="sub-more";more.id="subMore";
 while(hd.nextSibling)more.appendChild(hd.nextSibling);
 var tg=document.createElement("button");tg.type="button";tg.className="btn ghost sub-toggle";
 tg.setAttribute("aria-controls","subMore");
 plan.appendChild(tg);plan.appendChild(more);
 function set(open){plan.classList.toggle("sub-open",open);tg.setAttribute("aria-expanded",open?"true":"false");
  tg.textContent=open?"收合方案說明 ▴":"查看進階功能與試閱碼 ▾"}
 set(false);
 tg.addEventListener("click",function(){set(!plan.classList.contains("sub-open"))});
 plan.__openPlan=function(){set(true)};
})();
var unlockBtn=$("subUnlockBtn"),unlockInput=$("subUnlockCode"),unlockMsg=$("subUnlockMsg");
function tryUnlock(){
 var raw=unlockInput.value.trim();
 if(!raw){
  applyTrialState("請先輸入試閱碼。試閱完全免費，不會扣款，也不會自動訂閱。","err");
  unlockInput.focus();return;
 }
 var h=trialHash(raw);
 unlockInput.value="";
 if(!trialValidHash(h)){
  applyTrialState("這組試閱碼不正確，請確認英文字母與數字後再輸入一次。輸入錯誤不會扣款，也不會開通訂閱。","err");
  unlockInput.focus();return;
 }
 if(trialActive()&&trialState.h===h){
  applyTrialState("這組試閱碼已經啟用中：家長進階版免費試閱剩餘 "+trialDaysLeft()+" 天（至 "+trialDateText(trialState.expiresAt)+"），鎖定區已全部解鎖。","ok");
  return;
 }
 if(trialState.used.indexOf(h)>=0){
  applyTrialState("這組試閱碼已經使用過了，每組碼在同一份進度只能啟用一次。想繼續使用家長進階版，訂閱開放後歡迎訂閱；也可以在留言統計聯絡站長。輸入不會扣款。","err");
  return;
 }
 var now=Date.now();
 trialState.h=h;trialState.startAt=now;trialState.expiresAt=now+TRIAL_MS;
 trialState.used.push(h);trialState.expiredAt=0;
 saveTrialState();
 applyTrialState("試閱啟用成功！家長進階版免費試閱 7 天，剩餘 "+trialDaysLeft()+" 天（至 "+trialDateText(trialState.expiresAt)+"）：月報、弱點排程與雲端預覽等鎖定區已全部解鎖，先體驗再決定要不要訂閱。到期會自動鎖回，不扣款、不自動訂閱。","ok");
 if(typeof toast==="function")toast("家長進階版免費試閱已啟用，剩餘 "+trialDaysLeft()+" 天");
}
if(unlockBtn)unlockBtn.addEventListener("click",tryUnlock);
if(unlockInput)unlockInput.addEventListener("keydown",function(e){if(e.key==="Enter")tryUnlock()});

function goPlan(){
 if(plan.__openPlan)plan.__openPlan();
 var tab=document.querySelector('.parent-tab[data-parent-cat="overview"]');
 if(tab)tab.click();
 setTimeout(function(){plan.scrollIntoView({behavior:"smooth",block:"start"})},60);
}
var LOCK_TARGETS=[];
function lockBlock(el,title,desc){
 if(!el)return;
 var known=false;
 LOCK_TARGETS.forEach(function(t){if(t.el===el)known=true});
 if(!known)LOCK_TARGETS.push({el:el,title:title,desc:desc});
 if(unlockedNow()){unlockBlock(el);return}
 if(el.classList.contains("sub-locked")){refreshLockOverlay(el,title,desc);return}
 el.classList.add("sub-locked");
 var content=document.createElement("div");
 content.className="sub-lock-content";
 content.setAttribute("aria-hidden","true");
 while(el.firstChild)content.appendChild(el.firstChild);
 try{content.inert=true}catch(e){}
 el.appendChild(content);
 var overlay=document.createElement("div");
 overlay.className="sub-lock-overlay";
 el.appendChild(overlay);
 refreshLockOverlay(el,title,desc);
}
function refreshLockOverlay(el,title,desc){
 var overlay=null;
 for(var i=0;i<el.children.length;i++)
  if(el.children[i].classList.contains("sub-lock-overlay"))overlay=el.children[i];
 if(!overlay)return;
 var expired=!!trialState.expiredAt;
 overlay.innerHTML='<div class="sub-lock-card">'+lockSVG()+
  '<h4>'+title+'</h4><p class="sub-soon">'+(expired?"免費試閱已到期":"家長進階版・免費試閱 7 天")+'</p>'+
  '<p>'+desc+(expired
   ?"你的 7 天免費試閱已結束，這一區已自動鎖回。訂閱家長進階版即可繼續使用（訂閱即將開放，目前尚未收款）；免費功能與孩子練習不受影響。"
   :"輸入站長提供的試閱碼即可免費解鎖試閱 7 天，先體驗再決定要不要訂閱。目前尚未開放訂閱與收款，免費功能與孩子練習不受影響。")+'</p>'+
  '<button class="btn solid" type="button">'+(SHOW_PRICES?(expired?"查看訂閱方案":"查看方案與試閱碼"):"輸入試閱碼")+'</button></div>';
 overlay.querySelector("button").addEventListener("click",goPlan);
}
function unlockBlock(el){
 if(!el||!el.classList.contains("sub-locked"))return;
 var content=null,overlay=null;
 for(var i=0;i<el.children.length;i++){
  if(el.children[i].classList.contains("sub-lock-content"))content=el.children[i];
  if(el.children[i].classList.contains("sub-lock-overlay"))overlay=el.children[i];
 }
 if(content){
  while(content.firstChild)el.insertBefore(content.firstChild,content);
  content.remove();
 }
 if(overlay)overlay.remove();
 el.classList.remove("sub-locked");
}
function blockOf(id){var el=$(id);return el?el.closest(".progress-code"):null}
lockBlock(blockOf("monthlyReport"),"月報詳細分析",
 "跨月趨勢、各科變化、競賽成績整理，以及複製、下載列印月報，是家長進階版功能。既有月報資料仍會跟著進度碼保存。");
lockBlock($("weakAssignSettings"),"弱點專練排程",
 "依錯題自動排程與家長指定單元，是家長進階版功能。先前已指定的弱點專練不受影響，孩子端照常練習。");
lockBlock($("cloudParentBox"),"雲端保存",
 "跨裝置同步、換手機自動還原與雲端家長後台，是家長進階版功能，試閱期間可先開啟雲端保存預覽。目前仍用進度碼備份，不會上傳資料。");

/* 示範版面也看得到鎖定預覽（不顯示真實資料） */
[["detail","弱點專練排程","基本明細免費看；自動排程與指定單元為進階功能。"],
 ["monthly","月報詳細分析","跨月趨勢與下載列印為進階功能。"],
 ["eye","雲端保存","護眼設定免費；雲端同步為進階功能，目前不會上傳。"]
].forEach(function(d){
 var cat=$("parentCat-"+d[0]);if(!cat)return;
 var card=document.createElement("div");
 card.className="sub-demo-lock";
 card.innerHTML='<div class="sub-demo-blur" aria-hidden="true"><i></i><i></i><i></i></div>'+
  '<h4>'+lockSVG()+d[1]+'</h4><p class="sub-soon">家長進階版・免費試閱 7 天</p>'+
  '<p>'+d[2]+'在總覽輸入試閱碼即可免費解鎖試閱 7 天；訂閱與收款尚未開放。</p>'+
  '<button class="btn solid" type="button">'+(SHOW_PRICES?"查看方案與試閱碼":"輸入試閱碼")+'</button>';
 card.querySelector("button").addEventListener("click",goPlan);
 var h=cat.querySelector(".parent-cat-head");
 if(h&&h.nextSibling)cat.insertBefore(card,h.nextSibling);else cat.appendChild(card);
});

/* 免費區標示＋分類籤進階標籤 */
function freeBadge(heading){
 if(!heading||heading.querySelector(".sub-free-badge"))return;
 var b=document.createElement("span");b.className="sub-free-badge";b.textContent="免費";
 heading.appendChild(b);
}
var report=$("parentReport");
if(report&&report.closest(".panel"))freeBadge(report.closest(".panel").querySelector("h3"));
var points=$("pointsOverview");
if(points&&points.parentElement)freeBadge(points.parentElement.querySelector("h4"));
var ans=blockOf("answerLogList");
if(ans)freeBadge(ans.querySelector("h4"));
var eye=$("eyeCareSettings");
if(eye)freeBadge(eye.querySelector("h4"));
var reward=blockOf("ruleSave");
if(reward)freeBadge(reward.querySelector("h4"));
["monthly"].forEach(function(key){
 var tab=document.querySelector('.parent-tab[data-parent-cat="'+key+'"]');
 if(tab&&!tab.querySelector(".sub-tab-badge")){
  var b=document.createElement("span");b.className="sub-tab-badge";b.textContent="進階";
  tab.appendChild(b);
 }
});

/* ── 試閱狀態套用到畫面：解鎖/鎖回、剩餘天數、到期提示 ── */
function applyTrialState(msg,kind){
 var wasActive=document.body.classList.contains("trial-on");
 if(trialState.h&&!trialActive()){
  if(trialState.used.indexOf(trialState.h)<0)trialState.used.push(trialState.h);
  trialState.expiredAt=Math.max(trialState.expiredAt,trialState.expiresAt);
  trialState.h="";trialState.startAt=0;trialState.expiresAt=0;
  saveTrialState();
 }
 var pt=publicTest()&&!trialActive();
 var active=unlockedNow(),left=trialDaysLeft(),expired=!pt&&!!trialState.expiredAt;
 document.body.classList.toggle("trial-on",active);
 document.body.classList.toggle("public-test",pt);
 plan.classList.toggle("trial-on",active);
 var ptNote=$("publicTestNote");
 if(ptNote)ptNote.hidden=!publicTest();
 var title=$("subPlanTitle"),lead=$("subPlanLead"),status=$("subStatus"),head=$("subFeatureHead");
 if(pt){
  if(title)title.textContent="公開測試中：進階功能全部開放";
  if(lead)lead.innerHTML="12/31 前公開測試，月報詳細分析、弱點專練排程與雲端保存預覽等鎖定區<b>全部免費開放</b>，不用輸入試閱碼。2027/1/1 起恢復鎖定，屆時可用試閱碼免費試閱 7 天；有需要可以向怪獸團長索取折扣碼。多孩子檔案與競賽進階題組目前仍為功能預覽。";
  if(status)status.textContent="目前狀態：公開測試・全開至 12/31";
  if(head)head.textContent="進階版功能（公開測試中，全部開放）";
 }else if(active){
  if(title)title.textContent="家長進階版免費試閱中";
  if(lead)lead.innerHTML="試閱期間月報詳細分析、弱點專練排程與雲端保存預覽等鎖定區已<b>全部解鎖</b>，剩餘 <b>"+left+" 天</b>（至 "+trialDateText(trialState.expiresAt)+"）。到期自動鎖回、不扣款、不自動訂閱；喜歡再訂閱（訂閱即將開放）。多孩子檔案與競賽進階題組目前仍為功能預覽。";
  if(status)status.textContent="目前狀態：免費試閱中・剩餘 "+left+" 天";
  if(head)head.textContent="進階版功能（試閱中，全部解鎖）";
 }else if(expired){
  if(title)title.textContent="免費試閱已到期";
  if(lead)lead.innerHTML="你的 7 天免費試閱已結束，進階功能已自動鎖回。訂閱家長進階版即可繼續使用月報、弱點排程與雲端保存（<b>訂閱即將開放，目前尚未收款</b>）；有新的試閱碼也可以在下方再啟用。免費功能與孩子練習不受影響。";
  if(status)status.textContent="目前狀態：試閱已到期";
  if(head)head.textContent="進階版鎖定功能預覽";
 }else{
  if(title)title.textContent="家長進階版：先免費試閱 7 天";
  if(lead)lead.innerHTML="免費功能照常使用；進階功能平常以模糊預覽＋鎖頭呈現，輸入站長提供的<b>試閱碼</b>即可免費解鎖試閱 7 天，先體驗再決定要不要訂閱。<b>訂閱與收款目前尚未開放</b>，試閱不會扣款。";
  if(status)status.textContent="目前狀態：免費版使用中";
  if(head)head.textContent="進階版鎖定功能預覽";
 }
 LOCK_TARGETS.forEach(function(t){
  if(active)unlockBlock(t.el);else lockBlock(t.el,t.title,t.desc);
 });
 document.querySelectorAll(".sub-tab-badge").forEach(function(b){
  b.textContent=pt?"開放":active?"試閱":"進階";
 });
 if(unlockMsg){
  unlockMsg.className="sub-unlock-msg"+(kind?" "+kind:"");
  if(msg)unlockMsg.textContent=msg;
  else if(pt)unlockMsg.textContent="公開測試期間（至 12/31）不用輸入試閱碼，鎖定區已全部開放。試閱碼請留到 2027/1/1 恢復鎖定後再用，免費試閱 7 天。";
  else if(active)unlockMsg.textContent="家長進階版免費試閱中，剩餘 "+left+" 天（至 "+trialDateText(trialState.expiresAt)+"），鎖定區已全部解鎖。到期自動鎖回，不扣款、不自動訂閱。";
  else if(expired)unlockMsg.textContent="免費試閱已到期，進階功能已自動鎖回。訂閱即將開放；有新的試閱碼可在上方輸入再啟用 7 天。";
 }
 if(wasActive&&!active&&expired&&typeof toast==="function")
  toast("家長進階版免費試閱已到期，已自動鎖回；訂閱即將開放");
}
applyTrialState();
setInterval(function(){applyTrialState()},30000);
document.addEventListener("visibilitychange",function(){
 if(!document.hidden)applyTrialState();
});

/* ── 試閱狀態併入進度碼：換裝置還原後剩餘天數跟著走 ── */
function mergeTrialState(raw){
 var inc=sanitizeTrial(raw),used=trialState.used.slice();
 inc.used.forEach(function(h){if(used.indexOf(h)<0)used.push(h)});
 var cur=trialActive()?trialState:null;
 var incoming=(inc.h&&!(trialState.used.indexOf(inc.h)>=0&&(!cur||cur.h!==inc.h)))?inc:null;
 var pick=cur&&incoming?(incoming.expiresAt>cur.expiresAt?incoming:cur):(cur||incoming);
 trialState={h:pick?pick.h:"",startAt:pick?pick.startAt:0,
  expiresAt:pick?pick.expiresAt:0,used:used,
  expiredAt:pick?0:Math.max(trialState.expiredAt,inc.expiredAt)};
 saveTrialState();
 applyTrialState(trialActive()
  ?"進度還原完成，家長進階版免費試閱也一起回來了：剩餘 "+trialDaysLeft()+" 天（至 "+trialDateText(trialState.expiresAt)+"），鎖定區已解鎖。"
  :null,trialActive()?"ok":null);
}
if(typeof encodeProgress==="function"&&typeof decodeProgress==="function"&&typeof encodeRawProgress==="function"){
 var _trialEncodeProgress=encodeProgress;
 encodeProgress=function(){
  var data=decodeProgress(_trialEncodeProgress());
  data.trial={h:trialState.h,startAt:trialState.startAt,expiresAt:trialState.expiresAt,
   used:trialState.used.slice(),expiredAt:trialState.expiredAt};
  return encodeRawProgress(data);
 };
 var _trialRestoreProgress=restoreProgress;
 restoreProgress=function(code){
  var data=null;
  try{data=decodeProgress(code)}catch(e){}
  _trialRestoreProgress(code);
  if(data&&data.trial)mergeTrialState(data.trial);
  else applyTrialState();
 };
}
})();
