"use strict";
/* ═══════════ 右下怪獸（合併原本入口）：每日任務／簽到表／今日微課程 ═══════════
   取代首頁「開始任務」對話泡泡：只留原本右下小怪獸一個入口，驚嘆號徽章掛在原本按鈕上，
   點開原本面板，面板最上方就是每日任務、每日簽到表、今日微課程，下方保留原本功能。
   簽到紀錄 LS.signin 跟進度碼／雲端同步；一天只能簽一次，獎勵依連續天數、防刷。 */
(function(){
if(typeof LS==="undefined")return;
function todayK(){return dayKeyOf(new Date())}
function pad(n){return (n<10?"0":"")+n}
function keyOf(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())}
function hasMe(){return typeof profile!=="undefined"&&profile&&profile.name&&profile.pet}
function missionDone(){try{return localStorage.getItem("ma-mission")===todayK()}catch(e){return false}}

/* ── 簽到資料與進度碼 ── */
function normSignin(m){
  var out={days:{},total:0};
  if(m&&typeof m==="object"&&m.days&&typeof m.days==="object"){
    Object.keys(m.days).slice(-400).forEach(function(k){
      if(/^\d{4}-\d{2}-\d{2}$/.test(k))out.days[k]=1;
    });
  }
  out.total=Object.keys(out.days).length;
  return out;
}
LS.signin=normSignin(LS.signin);
try{
  if(!LS.signin.total&&typeof decodeProgress==="function"){
    var _sv=localStorage.getItem("monster-academy-progress-v1");
    var _d=_sv?decodeProgress(_sv):null;
    if(_d&&_d.signin)LS.signin=normSignin(_d.signin);
  }
}catch(e){}
if(typeof encodeProgress==="function"&&typeof decodeProgress==="function"&&typeof encodeRawProgress==="function"){
  var _enc=encodeProgress;
  encodeProgress=function(){var data=decodeProgress(_enc());data.signin=LS.signin;return encodeRawProgress(data)};
  var _res=restoreProgress;
  restoreProgress=function(code){
    var data=null;try{data=decodeProgress(code)}catch(e){}
    _res(code);
    LS.signin=normSignin(data&&data.signin);
    refresh();
  };
}
function signedToday(){return !!LS.signin.days[keyOf(new Date())]}
function streak(){
  var d=new Date(),n=0;
  if(!LS.signin.days[keyOf(d)])d.setDate(d.getDate()-1);
  while(LS.signin.days[keyOf(d)]){n++;d.setDate(d.getDate()-1)}
  return n;
}
function rewardFor(st){ /* 連續天數獎勵：第7天星星，之後每7天循環 */
  var c=((st-1)%7)+1;
  return c===7?{xp:20,coins:10,stars:1}:{xp:5+c*2,coins:2+c,stars:0};
}
function doSignin(){
  if(!hasMe()||signedToday())return false;
  LS.signin.days[keyOf(new Date())]=1;
  LS.signin.total=Object.keys(LS.signin.days).length;
  var st=streak(),r=rewardFor(st);
  if(window.award)award(r.xp,r.coins,r.stars,"每日簽到（連續 "+st+" 天）");
  if(typeof saveProgressNow==="function")saveProgressNow();
  refresh();renderPanel("signin");
  return true;
}
window.dailySignin={doSignin:doSignin,signedToday:signedToday,streak:streak};

/* ── 樣式 ── */
var css=document.createElement("style");
css.textContent=
".pet-pill{position:relative}"+
".pet-pill .df-badge{position:absolute;top:-8px;left:-8px;width:28px;height:28px;border-radius:50%;background:#e4572e;color:#fff;font-weight:900;font-size:19px;line-height:28px;text-align:center;border:2.5px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.25);animation:dfPulse 1.6s ease-in-out infinite;z-index:3}"+
"@keyframes dfPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}"+
"@media(prefers-reduced-motion:reduce){.pet-pill .df-badge{animation:none}}"+
"#petPanel{width:min(360px,calc(100vw - 16px));max-width:calc(100vw - 16px);padding:16px 16px 14px;max-height:calc(100dvh - 96px);overflow-y:auto;overscroll-behavior:contain}"+
".dp-daily{margin:12px 0 0;padding-top:12px;border-top:1.5px dashed #dcebe4}"+
".dp-daily .dp-head{display:flex;align-items:baseline;justify-content:flex-start;gap:8px;flex-wrap:nowrap}"+
".dp-daily .dp-head h3{font-size:16.5px;line-height:1.3;white-space:nowrap}"+
".dp-daily .dp-say{margin:0;font-size:13px;line-height:1.4;white-space:nowrap;color:#5b6b66;font-weight:700}"+
".dp-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px}"+
".dp-daily .dp-opt{position:relative;flex-direction:column;align-items:center;justify-content:flex-start;gap:3px;text-align:center;padding:12px 5px 10px;margin:0;min-height:96px;border-radius:18px;border-width:2.5px}"+
".dp-daily .dp-opt .dp-ic{font-size:26px;line-height:1.1}"+
".dp-daily .dp-opt b{font-size:16.5px;line-height:1.25;white-space:nowrap}"+
".dp-daily .dp-opt span{font-size:12px;line-height:1.45;margin-top:1px;word-break:break-word;text-wrap:balance}"+
".dp-daily .dp-opt .dp-sub{display:block;white-space:nowrap}"+
".dp-daily .dp-opt .dp-tag{position:absolute;top:5px;right:5px;margin:0;padding:0 7px;font-size:12px;line-height:1.55}"+
"#petPanel .pp-head{display:flex;align-items:center;gap:12px;margin:0;padding-top:2px}"+
"#petPanel .pp-art{width:68px;height:68px;flex:none;border-radius:16px;padding:3px 6px 0}"+
"#petPanel .pp-head h3{display:inline;font-size:20px;line-height:1.2;margin-right:7px}"+
"#petPanel .pp-title{display:inline;font-size:14px}"+
"#petPanel .pet-mini-bar{width:170px!important;height:9px!important;margin-top:6px}"+
"#petPanel .pet-stats{display:flex;gap:6px;margin:9px 0 0}"+
"#petPanel .pet-stats div{flex:1;min-width:0;display:flex;flex-direction:row;align-items:center;justify-content:center;gap:4px;min-height:42px;padding:5px 2px;border-radius:12px;white-space:nowrap}"+
"#petPanel .stat-ic{width:18px;height:18px;margin:0;flex:none}"+
"#petPanel .pet-stats b{display:inline;font-size:17px;line-height:1.2}"+
"#petPanel .pet-stats span{display:inline;font-size:11.5px}"+
"#petPanel .pet-xp-text{font-size:12px;margin:8px 0 0;line-height:1.65;letter-spacing:.01em;text-wrap:balance;white-space:normal;overflow:visible;color:#6b7c78}"+
"#petPanel .evo-track{display:flex;gap:4px;margin:7px 0 0}"+
"#petPanel .evo-step{flex:1;min-width:0;padding:5px 0;font:inherit;font-size:10.5px;font-weight:900;line-height:1.3;border-radius:9px;white-space:nowrap;overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent}"+
"#petPanel .evo-step.open{outline:2.5px solid #dd9a2e;outline-offset:1px}"+
"#petPanel .evo-step:focus-visible{outline:2.5px solid #dd9a2e;outline-offset:1px}"+
"#petPanel .evo-step b{font-size:11px;margin-right:2px}"+
"#petPanel .evo-ic{display:none}"+
"#petPanel .evo-next{padding:10px 12px;gap:12px;margin-top:8px;border-radius:14px}"+
"#petPanel .evo-next[hidden]{display:none!important}"+
"#petPanel .evo-next-art{display:block;width:64px;flex:none}"+
"#petPanel .evo-next p{font-size:13.5px;line-height:1.55;white-space:normal;overflow:visible;margin:0}"+
"#petPanel .pp-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:12px}"+
"#petPanel .pp-actions .btn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:72px;padding:10px 6px;font-size:16px;white-space:nowrap;line-height:1.3;border-radius:16px}"+
"#petPanel .pp-actions .btn .btn-ic svg{width:26px;height:26px}"+
"#petPanel .pp-actions .btn small{display:block;font-size:12px;white-space:normal;line-height:1.5;text-wrap:balance}"+
"#petPanel .pp-actions #ppFriends{grid-column:auto;flex-direction:column;gap:3px;padding:10px 6px;text-align:center}"+
"#petPanel .pp-actions #ppFriends .btn-ic{font-size:25px;line-height:1.1}"+
"#petPanel .pp-foot{display:grid;grid-template-columns:minmax(0,1.62fr) minmax(0,1fr);grid-template-rows:46px 46px;gap:8px;margin-top:11px;padding-top:9px;border-top:1.5px dashed #dcebe4}"+
"#petPanel #ppLetters{grid-column:1;grid-row:1;display:flex;flex-direction:row;align-items:center;justify-content:center;gap:6px;width:100%;min-width:0;min-height:46px;height:46px;margin:0;padding:8px 6px;font-size:14px;line-height:1.3;border-radius:14px;opacity:.94;white-space:nowrap}"+
"#petPanel #ppLetters .btn-ic svg{width:17px;height:17px}"+
"#petPanel #ppLetters small{font-size:11.5px}"+
"#petPanel #ppLetters br{display:none}"+
"#petPanel #ppChange{grid-column:1;grid-row:2}"+
"#petPanel #ppKids{grid-column:2;grid-row:1/3;flex-direction:column;gap:5px;font-size:15px}"+
"#petPanel #ppChange,#petPanel #ppKids{min-width:0;width:100%;display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:46px;height:100%;margin:0;padding:8px 4px;font-size:13.5px;line-height:1.3;white-space:nowrap;border-radius:14px}"+
"#petPanel #ppChange{letter-spacing:-.02em}"+
"#petPanel #ppKids{font-size:15px}"+
"#petPanel #ppChange .btn-ic svg{width:15px;height:15px;flex:none}"+
"#petPanel #ppKids .btn-ic svg{width:22px;height:22px;flex:none}"+
"#petPanel .pet-earn{display:none}"+
".pet-sub{position:fixed;inset:0;z-index:960;background:rgba(30,45,40,.45);display:flex;align-items:flex-end;justify-content:center}"+
".pet-sub[hidden]{display:none}"+
".pet-sub-card{background:#fff;width:min(430px,100%);max-height:88vh;overflow:auto;border-radius:26px 26px 0 0;padding:18px 18px calc(20px + env(safe-area-inset-bottom));box-shadow:0 -10px 34px rgba(0,0,0,.25)}"+
"@media(min-width:640px){.pet-sub{align-items:center}.pet-sub-card{border-radius:26px}}"+
".pet-sub-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}"+
".pet-sub-grid .btn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:92px;padding:14px 8px;font-size:17px;line-height:1.3;border-radius:18px;text-align:center;background:#fff!important;color:#1c5a50!important;border:2.5px solid #2e8b74!important;box-shadow:none!important;-webkit-tap-highlight-color:transparent}"+
".pet-sub-grid .btn:active,.pet-sub-grid .btn:focus,.pet-sub-grid .btn:focus-visible{background:#eef8f1!important;color:#1c5a50!important;border-color:#2e8b74!important;outline:none;transform:scale(.985)}"+
".pet-sub-grid .btn small{color:#5b7a72!important}"+
".pet-sub-grid .btn .btn-ic svg{width:32px;height:32px}"+
".pet-sub-grid .btn small{display:block;font-size:12.5px;margin-top:3px}"+
".pet-sub-grid #ppFeed{grid-column:1/-1;flex-direction:row;gap:12px;min-height:72px}"+
".daily-panel{position:fixed;inset:0;z-index:950;background:rgba(30,45,40,.45);display:flex;align-items:flex-end;justify-content:center}"+
".daily-panel[hidden]{display:none}"+
".dp-card{background:#fff;width:min(430px,100%);max-height:88vh;overflow:auto;border-radius:26px 26px 0 0;padding:18px 18px calc(20px + env(safe-area-inset-bottom));box-shadow:0 -10px 34px rgba(0,0,0,.25)}"+
"@media(min-width:640px){.daily-panel{align-items:center}.dp-card{border-radius:26px}}"+
".dp-head{display:flex;align-items:center;justify-content:space-between;gap:10px}"+
".dp-head h3{margin:0;font-size:21px;color:#2c4a43}"+
".dp-close{width:38px;height:38px;border:0;border-radius:50%;background:#f2f4f3;font-size:22px;cursor:pointer;color:#5b6b66;flex:none}"+
".dp-say{margin:6px 0 14px;color:#5b6b66;font-weight:700;line-height:1.55}"+
".dp-opt{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:2.5px solid #dcebe4;background:#f7fbf9;border-radius:18px;padding:14px;margin:0 0 10px;cursor:pointer;font:inherit}"+
".dp-opt:active{transform:scale(.985)}"+
".dp-opt .dp-ic{font-size:28px;flex:none}"+
".dp-opt b{display:block;font-size:18px;color:#2c4a43}"+
".dp-opt span{display:block;font-size:14px;color:#6b7c78;font-weight:700;margin-top:2px;line-height:1.45}"+
".dp-opt .dp-tag{margin-left:auto;flex:none;background:#e4572e;color:#fff;font-weight:900;font-size:13px;border-radius:999px;padding:3px 10px}"+
".dp-opt .dp-tag.ok{background:#2e8b6e}"+
".dp-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:10px 0}"+
".dp-cal .dp-dow{text-align:center;font-weight:900;color:#8aa39a;font-size:13px;padding:2px 0}"+
".dp-day{aspect-ratio:1;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:12px;background:#f2f6f4;color:#7d9189;font-weight:800;font-size:15px}"+
".dp-day small{font-size:11px;line-height:1}"+
".dp-day.signed{background:#dff3e8;color:#1f6f5f}"+
".dp-day.today{outline:3px solid #f0c75e;color:#2c4a43}"+
".dp-day.empty{background:transparent}"+
".dp-sign{width:100%;min-height:54px;border:0;border-radius:999px;background:linear-gradient(135deg,var(--green2,#35a07f),var(--green,#1f6f5f));color:#fff;font:inherit;font-weight:900;font-size:18px;cursor:pointer;box-shadow:0 4px 12px rgba(31,111,95,.3)}"+
".dp-sign:disabled{background:#e6efeb;color:#7d9189;box-shadow:none;cursor:default}"+
".dp-back{border:0;background:transparent;color:#1f6f5f;font:inherit;font-weight:900;font-size:16px;cursor:pointer;padding:6px 0}";
document.head.appendChild(css);

/* ── 合併原本右下入口：驚嘆號掛 petPill，選項放進 petPanel 最上方 ── */
var fab=document.getElementById("petPill");
var petPanel=document.getElementById("petPanel");
if(!fab||!petPanel)return;
var badge=document.createElement("span");
badge.className="df-badge";badge.hidden=true;badge.textContent="!";badge.setAttribute("aria-hidden","true");
fab.appendChild(badge);
var dailyBox=document.createElement("div");
dailyBox.className="dp-daily";dailyBox.id="dpDaily";
/* 怪獸資訊（名字等級／經驗金幣星星／等級階段）在最上面，每日三格在其下 */
var evoNextEl=document.getElementById("evoNext");
if(evoNextEl&&evoNextEl.parentNode===petPanel)petPanel.insertBefore(dailyBox,evoNextEl.nextSibling);
else petPanel.insertBefore(dailyBox,petPanel.querySelector(".pp-head"));
/* 面板重排：功能小格在中、敲敲話與資料收最底 */
(function(){
  var actions=petPanel.querySelector(".pp-actions");
  var myPet=document.createElement("button");
  myPet.type="button";myPet.className="btn solid-o";myPet.id="ppMyPet";
  myPet.innerHTML='<span class="btn-ic" aria-hidden="true">🐾</span><span>我的寵物<small>餵食・商店<br>衣櫥・怪獸們</small></span>';
  if(actions){actions.appendChild(myPet);var fr=document.getElementById("ppFriends");if(fr){actions.appendChild(fr);var fsm=fr.querySelector("small");if(fsm)fsm.innerHTML="互相監督・週挑戰<br>送星星"}}
  var sub=document.createElement("div");sub.className="pet-sub";sub.id="petSubPanel";sub.hidden=true;
  sub.setAttribute("role","dialog");sub.setAttribute("aria-modal","true");sub.setAttribute("aria-label","我的寵物");
  sub.innerHTML='<div class="pet-sub-card"><div class="dp-head"><h3>🐾 我的寵物</h3><button type="button" class="dp-close" data-pet-sub-close aria-label="關閉">×</button></div><p class="dp-say">餵點心、買裝扮、換衣服、領養新怪獸都在這裡。</p><div class="pet-sub-grid"></div><button type="button" class="dp-back" data-pet-sub-back>← 回小怪獸面板</button></div>';
  document.body.appendChild(sub);
  var subGrid=sub.querySelector(".pet-sub-grid");
  ["ppFeed","ppShop","ppWardrobe","ppRoster"].forEach(function(id){var el=document.getElementById(id);if(el)subGrid.appendChild(el)});
  function closeSub(){sub.hidden=true}
  myPet.addEventListener("click",function(){petPanel.classList.add("hidden");sub.hidden=false});
  sub.addEventListener("click",function(e){
    if(e.target===sub||e.target.closest("[data-pet-sub-close]")){closeSub();return}
    if(e.target.closest("[data-pet-sub-back]")){closeSub();petPanel.classList.remove("hidden");return}
    var hit=e.target.closest("#ppFeed,#ppShop,#ppWardrobe,#ppRoster");
    if(hit){if(hit.blur)hit.blur();setTimeout(closeSub,0)}
  });
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!sub.hidden)closeSub()});
  var foot=document.createElement("div");foot.className="pp-foot";petPanel.appendChild(foot);
  /* 底部左2右1：左敲敲話＋我的資料上下，右換小朋友一格高 */
  ["ppLetters","ppChange","ppKids"].forEach(function(id){var el=document.getElementById(id);if(el)foot.appendChild(el)});
  var meRow=petPanel.querySelector(".pp-me-row");if(meRow&&!meRow.children.length)meRow.remove();
})();
var panel=document.createElement("div");
panel.className="daily-panel";panel.id="dailyPanel";panel.hidden=true;
panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");panel.setAttribute("aria-label","每日簽到表");
panel.innerHTML='<div class="dp-card"></div>';
document.body.appendChild(panel);
var card=panel.firstChild;

function refresh(){
  var show=hasMe();
  var need=show&&(!missionDone()||!signedToday());
  var mst=show&&typeof window.todayMissionState==="function"?window.todayMissionState():null;
  badge.hidden=!need;
  fab.setAttribute("aria-label",mst?"打開小怪獸面板，今日任務做到第 "+Math.min(mst.n,mst.i+1)+" 題，點每日任務繼續":need?"打開小怪獸面板，有每日任務或簽到提醒":"打開小怪獸面板");
  renderDailyBox();
}
window.refreshDailyFab=refresh;

function microInfo(){
  try{
    var pick=typeof todayMicroPick==="function"?todayMicroPick():null;
    if(pick&&pick.unit)return{label:"今日微課程",sub:(pick.s==="英文"?(pick.g<=2?"英文啟蒙":"英語"):pick.s==="自然"?"自然科學":pick.s)+"・"+pick.unit[0]+"，看觀念＋答 3 題",pick:pick};
  }catch(e){}
  return{label:"今日微課程",sub:"看觀念＋答 3 題",pick:null};
}
function esc2(s){return typeof esc==="function"?esc(s):String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")}
function renderPanel(view){
  var petName=(profile.pet&&profile.pet.name)||"小怪獸";
  if(view==="signin"){
    var now=new Date(),y=now.getFullYear(),m=now.getMonth();
    var first=new Date(y,m,1),daysIn=new Date(y,m+1,0).getDate(),st=streak(),done=signedToday();
    var cells=["日","一","二","三","四","五","六"].map(function(d){return '<div class="dp-dow">'+d+"</div>"}).join("");
    for(var i=0;i<first.getDay();i++)cells+='<div class="dp-day empty"></div>';
    for(var d=1;d<=daysIn;d++){
      var k=y+"-"+pad(m+1)+"-"+pad(d),signed=!!LS.signin.days[k],isToday=d===now.getDate();
      cells+='<div class="dp-day'+(signed?" signed":"")+(isToday?" today":"")+'">'+d+(signed?"<small>✓</small>":"")+"</div>";
    }
    var nextR=rewardFor(st+(done?0:1));
    card.innerHTML='<div class="dp-head"><h3>📅 每日簽到表</h3><button type="button" class="dp-close" data-dp-close aria-label="關閉">×</button></div>'
      +'<p class="dp-say">'+y+" 年 "+(m+1)+" 月・已連續簽到 <b>"+st+" 天</b>・累計 "+LS.signin.total+" 天<br>連續第 7 天有星星獎勵，每天只能簽一次。</p>"
      +'<div class="dp-cal">'+cells+"</div>"
      +'<button type="button" class="dp-sign" data-dp-sign '+(done?"disabled":"")+">"+(done?"今天已簽到 ✓ 明天見！":"簽到領獎勵（+"+nextR.xp+" 經驗、+"+nextR.coins+" 金幣"+(nextR.stars?"、+1 ★":"")+"）")+"</button>"
      +'<button type="button" class="dp-back" data-dp-menu>← 回選單</button>';
    return;
  }
  renderDailyBox();
}
function renderDailyBox(){
  if(!hasMe()){dailyBox.innerHTML="";return}
  var petName=(profile.pet&&profile.pet.name)||"小怪獸";
  var mdone=missionDone(),sdone=signedToday(),mi=microInfo();
  var mst=typeof window.todayMissionState==="function"?window.todayMissionState():null;
  /* A 包：驚嘆號只留一個主提醒（每日任務優先，其次簽到），不三處同時催 */
  var primary=!mdone?"mission":(!sdone?"signin":"");
  var n=typeof goalTarget==="function"?goalTarget():12;
  var microParts=mi.pick?mi.sub.replace("，看觀念＋答 3 題","").split("・"):["看觀念","答 3 題"];
  var microSub=microParts.map(function(x){return '<span class="dp-sub">'+esc2(x)+"</span>"}).join("");
  dailyBox.innerHTML='<div class="dp-head"><h3>'+esc2(petName)+'提醒你</h3>'
    +'<p class="dp-say">'+(mdone&&sdone?"今天都完成了，好棒！":"今天一起完成吧！")+"</p></div>"
    +'<div class="dp-grid">'
    +'<button type="button" class="dp-opt" data-dp-mission><span class="dp-ic">▶️</span><span><b>每日任務</b><span>'+(mst?'<span class="dp-sub">做到 '+Math.min(mst.n,mst.i+1)+'/'+mst.n+'</span><span class="dp-sub">點我繼續</span>':mdone?'<span class="dp-sub">已完成</span><span class="dp-sub">再來一輪</span>':'<span class="dp-sub">'+n+' 題</span><span class="dp-sub">複習＋錯題</span>')+"</span></span>"+(mdone?'<span class="dp-tag ok">✓</span>':primary==="mission"?'<span class="dp-tag">!</span>':"")+"</button>"
    +'<button type="button" class="dp-opt" data-dp-signin><span class="dp-ic">📅</span><span><b>簽到表</b><span>'+(sdone?'<span class="dp-sub">已簽到</span><span class="dp-sub">連續 '+streak()+' 天</span>':'<span class="dp-sub">未簽到</span><span class="dp-sub">點我打卡</span>')+"</span></span>"+(sdone?'<span class="dp-tag ok">✓</span>':primary==="signin"?'<span class="dp-tag">!</span>':"")+"</button>"
    +'<button type="button" class="dp-opt" data-dp-micro><span class="dp-ic">📚</span><span><b>微課程</b><span>'+microSub+"</span></span></button>"
    +"</div>";
}
function openPanel(view){
  if(!hasMe())return;
  if(view==="signin"){renderPanel("signin");panel.hidden=false;return}
  petPanel.classList.remove("hidden");refresh();
}
function closePanel(){panel.hidden=true;refresh()}
function handleDailyClick(e){
  if(e.target.closest("[data-dp-signin]")){petPanel.classList.add("hidden");openPanel("signin");return true}
  if(e.target.closest("[data-dp-mission]")){
    petPanel.classList.add("hidden");
    var st=typeof window.todayMissionState==="function"?window.todayMissionState():null;
    if(st){ /* 做到一半：回到原題，不重新開始 */
      var qa=document.querySelector('.nav-in a[href="#quiz"]');
      if(qa)qa.click();else{var q=document.getElementById("quiz");if(q)q.scrollIntoView({behavior:"smooth"})}
      return true;
    }
    if(typeof startTodayMission==="function")startTodayMission();
    return true;
  }
  if(e.target.closest("[data-dp-micro]")){
    var mi=microInfo();petPanel.classList.add("hidden");
    if(mi.pick&&typeof startMicroLesson==="function")startMicroLesson(mi.pick.g,mi.pick.s,mi.pick.idx);
    return true;
  }
  return false;
}
dailyBox.addEventListener("click",handleDailyClick);
fab.addEventListener("click",function(){setTimeout(refresh,0)});
panel.addEventListener("click",function(e){
  if(e.target===panel||e.target.closest("[data-dp-close]")){closePanel();return}
  if(e.target.closest("[data-dp-menu]")){closePanel();petPanel.classList.remove("hidden");return}
  if(e.target.closest("[data-dp-sign]")){doSignin();return}
});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!panel.hidden)closePanel()});
window.openDailyPanel=openPanel;

/* 任務完成／切頁／建檔後更新驚嘆號 */
if(typeof renderTodayMission==="function"){
  var _rtm=renderTodayMission;
  renderTodayMission=function(){var r=_rtm.apply(this,arguments);try{refresh()}catch(e){}return r};
}
window.addEventListener("ma-page",function(){refresh()});
var gs=document.getElementById("gateStart");
if(gs)gs.addEventListener("click",function(){setTimeout(refresh,120)});
setInterval(refresh,60000);
refresh();
})();
