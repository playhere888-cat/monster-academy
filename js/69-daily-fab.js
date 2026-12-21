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
"#petPanel{width:min(356px,calc(100vw - 20px));max-width:calc(100vw - 20px);padding:14px;max-height:calc(100dvh - 112px);overflow-y:auto;overscroll-behavior:contain}"+
".dp-daily{margin:0 0 4px}"+
".dp-daily .dp-head h3{font-size:17px}"+
".dp-daily .dp-say{margin:1px 0 8px;font-size:13px;line-height:1.4}"+
".dp-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}"+
".dp-daily .dp-opt{position:relative;flex-direction:column;align-items:center;justify-content:flex-start;gap:3px;text-align:center;padding:9px 4px 8px;margin:0;min-height:88px;border-radius:16px}"+
".dp-daily .dp-opt .dp-ic{font-size:23px;line-height:1.15}"+
".dp-daily .dp-opt b{font-size:15px;line-height:1.25;white-space:nowrap}"+
".dp-daily .dp-opt span{font-size:11.5px;line-height:1.35;margin-top:1px;word-break:break-word}"+
".dp-daily .dp-opt .dp-tag{position:absolute;top:5px;right:5px;margin:0;padding:1px 7px;font-size:11px;line-height:1.5}"+
"#petPanel .pp-head{gap:10px;margin-top:2px}"+
"#petPanel .pp-art{width:58px;height:58px;border-radius:16px;padding:3px 5px 0}"+
"#petPanel h3{font-size:18px;line-height:1.25}"+
"#petPanel .pp-title{font-size:12.5px}"+
"#petPanel .pet-stats{margin:8px 0 4px;gap:7px}"+
"#petPanel .pet-stats div{padding:6px 2px;border-radius:13px}"+
"#petPanel .stat-ic{width:20px;height:20px;margin:0 auto}"+
"#petPanel .pet-stats b{font-size:17px}"+
"#petPanel .pet-stats span{font-size:11px}"+
"#petPanel .pet-xp-text{font-size:12px;margin:2px 0 4px;line-height:1.4}"+
"#petPanel .evo-track{margin:5px 0 4px;gap:4px}"+
"#petPanel .evo-next{padding:7px 9px;gap:8px;margin-top:5px}"+
"#petPanel .evo-next-art{width:42px}"+
"#petPanel .evo-next p{font-size:12.5px;line-height:1.45}"+
"#petPanel .pp-actions{gap:7px;margin-top:8px}"+
"#petPanel .pp-actions .btn{padding:8px 4px 7px;font-size:14.5px;border-radius:15px}"+
"#petPanel .pp-actions .btn .btn-ic svg{width:22px;height:22px}"+
"#petPanel .pp-actions .btn small{font-size:11px;margin-top:1px}"+
"#petPanel .pp-actions #ppFeed,#petPanel .pp-actions #ppFriends{padding:8px 10px;gap:8px}"+
"#petPanel .pp-actions #ppFeed .btn-ic svg{width:26px;height:26px}"+
"#petPanel #ppChange,#petPanel #ppKids{min-height:44px;margin-top:7px;border-radius:15px}"+
"#petPanel .pet-earn{display:none;grid-template-columns:1fr 1fr;gap:2px 8px;margin:8px 0 0;padding:0;list-style:none;font-size:11.5px;line-height:1.45}"+
"#petPanel .pet-xp-text{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"+
"#petPanel .evo-step{padding:4px 1px;font-size:11px;border-radius:11px}"+
"#petPanel .evo-step b{font-size:11.5px}"+
"#petPanel .evo-ic svg{width:18px;height:18px}"+
"#petPanel .pp-actions{grid-template-columns:repeat(3,minmax(0,1fr))}"+
"#petPanel .pp-actions .btn{font-size:13.5px;padding:7px 2px 6px;gap:2px}"+
"#petPanel .pp-actions .btn small{font-size:10.5px}"+
"#petPanel .pp-actions .btn .btn-ic svg{width:20px;height:20px}"+
"#petPanel #ppChange,#petPanel #ppKids{width:calc(50% - 4px);display:inline-flex;vertical-align:top;font-size:13.5px;padding:6px 4px}"+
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
petPanel.insertBefore(dailyBox,petPanel.querySelector(".pp-head"));
var panel=document.createElement("div");
panel.className="daily-panel";panel.id="dailyPanel";panel.hidden=true;
panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");panel.setAttribute("aria-label","每日簽到表");
panel.innerHTML='<div class="dp-card"></div>';
document.body.appendChild(panel);
var card=panel.firstChild;

function refresh(){
  var show=hasMe();
  var need=show&&(!missionDone()||!signedToday());
  badge.hidden=!need;
  fab.setAttribute("aria-label",need?"打開小怪獸面板，有每日任務或簽到提醒":"打開小怪獸面板");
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
  var n=typeof goalTarget==="function"?goalTarget():12;
  var microSub=mi.pick?mi.sub.replace("，看觀念＋答 3 題",""):"看觀念＋答 3 題";
  dailyBox.innerHTML='<div class="dp-head"><h3>'+esc2(petName)+'提醒你</h3></div>'
    +'<p class="dp-say">'+(mdone&&sdone?"今天都完成了，好棒！":"今天一起完成吧！")+"</p>"
    +'<div class="dp-grid">'
    +'<button type="button" class="dp-opt" data-dp-mission><span class="dp-ic">▶️</span><span><b>每日任務</b><span>'+(mdone?"完成・再來一輪":n+" 題・複習＋錯題")+"</span></span>"+(mdone?'<span class="dp-tag ok">✓</span>':'<span class="dp-tag">!</span>')+"</button>"
    +'<button type="button" class="dp-opt" data-dp-signin><span class="dp-ic">📅</span><span><b>簽到表</b><span>'+(sdone?"已簽到・連續 "+streak()+" 天":"未簽到・點我打卡")+"</span></span>"+(sdone?'<span class="dp-tag ok">✓</span>':'<span class="dp-tag">!</span>')+"</button>"
    +'<button type="button" class="dp-opt" data-dp-micro><span class="dp-ic">📚</span><span><b>微課程</b><span>'+esc2(microSub)+"</span></span></button>"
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
