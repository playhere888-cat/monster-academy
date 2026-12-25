"use strict";
/* ═══════════ A 包：首屏減負（2026-12-22）═══════════
   1. 首頁金句卡加一顆主按鈕「繼續今天任務」：到期錯題→每日任務（含到期複習優先），
      每日任務完成後接今日微課程，不用先點右下小怪獸再選。
   2. 面板貨幣說明一行：經驗升級・金幣餵食・星星裝扮。
   3. 家長專區第一屏結論：本週最弱科目／單元一句話＋一鍵弱點專練。
   4. 冷啟動喚醒畫面收尾（splash 在 index.html 內嵌，本檔載入完成即淡出移除）。
   驚嘆號只留一個主提醒在 69 號檔處理。 */
(function(){

/* ── 4. 冷啟動喚醒畫面：程式都載入了，淡出移除 ── */
var splash=document.getElementById("maSplash");
if(splash){
  splash.classList.add("done");
  setTimeout(function(){if(splash.parentNode)splash.parentNode.removeChild(splash)},450);
}

function hasMe(){return typeof profile!=="undefined"&&profile&&profile.name&&profile.pet}
function missionDone(){try{return localStorage.getItem("ma-mission")===dayKeyOf(new Date())}catch(e){return false}}
function dueCount(){try{return typeof dueReviews==="function"?dueReviews().length:0}catch(e){return 0}}
function esc2(s){return typeof esc==="function"?esc(s):String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")}

var css=document.createElement("style");
css.textContent=[
".mp-main{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:56px;margin-top:12px;border:0;border-radius:999px;background:linear-gradient(135deg,#35a07f,#1f6f5f);color:#fff;font:inherit;font-weight:900;font-size:19px;cursor:pointer;box-shadow:0 5px 14px rgba(31,111,95,.32);-webkit-tap-highlight-color:transparent}",
".mp-main:active{transform:scale(.98)}",
".mp-main small{font-size:13px;font-weight:800;opacity:.92}",
"#petPanel .pp-currency{margin:7px 0 0;text-align:center;font-size:12px;font-weight:800;color:#6b7c78;letter-spacing:.02em;white-space:nowrap}",
".ps-conclusion{margin-top:10px;background:#f2f8f4;border:1.5px solid #dcebe4;border-radius:16px;padding:12px 14px}",
".ps-conclusion p{margin:0;font-size:15.5px;line-height:1.6;color:#2c4a43;font-weight:700}",
".ps-conclusion p b{color:#1f6f5f}",
".ps-conclusion .btn{margin-top:10px;min-height:48px;width:100%;font-size:16px}"
].join("\n");
document.head.appendChild(css);

/* ── 1. 首頁主按鈕 ── */
function mainLabel(){
  var st=typeof window.todayMissionState==="function"?window.todayMissionState():null;
  if(st)return{t:"▶ 繼續今天任務",s:"第 "+Math.min(st.n,st.i+1)+"／"+st.n+" 題"};
  var due=dueCount();
  if(!missionDone()){
    var n=typeof goalTarget==="function"?goalTarget():12;
    return due?{t:"▶ 繼續今天任務",s:"先複習 "+due+" 題到期錯題"}:{t:"▶ 開始今天任務",s:n+" 題・約 5 分鐘"};
  }
  return{t:"▶ 今日微課程",s:"看觀念＋答 3 題"};
}
/* 2026-12-22 使用者：「首頁留金句，提醒改驚嘆號在右下入口提醒」→ 金句卡不放主按鈕，
   任務提醒只在右下小怪獸的驚嘆號（69 號檔），做到一半點小怪獸面板的每日任務就接著做 */
var MAIN_BTN_OFF=true;
function addMainBtn(){
  if(MAIN_BTN_OFF){var s0=document.getElementById("todayMission");var o0=s0&&s0.querySelector(".mp-main");if(o0)o0.remove();return}
  var sec=document.getElementById("todayMission");
  if(!sec||sec.hidden||!hasMe())return;
  var old=sec.querySelector(".mp-main");
  var lab=mainLabel();
  if(old){
    if(old.dataset.label!==lab.t+lab.s){old.dataset.label=lab.t+lab.s;old.innerHTML=esc2(lab.t)+" <small>"+esc2(lab.s)+"</small>"}
    return;
  }
  var hint=sec.querySelector(".mp-what:last-child");
  if(hint&&/右下角小怪獸/.test(hint.textContent))hint.remove();
  var b=document.createElement("button");
  b.type="button";b.className="mp-main";b.dataset.label=lab.t+lab.s;
  b.innerHTML=esc2(lab.t)+" <small>"+esc2(lab.s)+"</small>";
  b.addEventListener("click",function(){
    var st=typeof window.todayMissionState==="function"?window.todayMissionState():null;
    if(st){var q=document.getElementById("quiz");if(q)q.scrollIntoView({behavior:"smooth"});return}
    if(!missionDone()){if(typeof startTodayMission==="function")startTodayMission();return}
    try{
      var pick=typeof todayMicroPick==="function"?todayMicroPick():null;
      if(pick&&typeof startMicroLesson==="function"){startMicroLesson(pick.g,pick.s,pick.idx);return}
    }catch(e){}
    if(typeof startTodayMission==="function")startTodayMission();
  });
  sec.appendChild(b);
}
if(typeof renderTodayMission==="function"){
  var _rtm=renderTodayMission;
  renderTodayMission=function(){var r=_rtm.apply(this,arguments);try{addMainBtn()}catch(e){}return r};
}
window.addEventListener("ma-page",function(){setTimeout(addMainBtn,0)});
addMainBtn();

/* ── 2. 面板貨幣說明一行 ── */
(function(){
  var stats=document.querySelector("#petPanel .pet-stats");
  if(!stats||document.querySelector("#petPanel .pp-currency"))return;
  var p=document.createElement("p");
  p.className="pp-currency";
  p.textContent="💎 經驗升級・🪙 金幣餵食・⭐ 星星裝扮";
  stats.parentNode.insertBefore(p,stats.nextSibling);
})();

/* ── 3. 家長第一屏結論＋一鍵專練 ── */
function weekWeak(){
  var since=Date.now()-7*86400000,bySubj={},byUnit={};
  (typeof LS!=="undefined"&&Array.isArray(LS.answerLog)?LS.answerLog:[]).forEach(function(a){
    if(!a||a.t<since||!a.subj)return;
    var s=bySubj[a.subj]||(bySubj[a.subj]={c:0,t:0});s.t++;if(a.right)s.c++;
    if(a.unit){var k=a.subj+"・"+a.unit;var u=byUnit[k]||(byUnit[k]={c:0,t:0,subj:a.subj,unit:a.unit});u.t++;if(a.right)u.c++}
  });
  function worst(map,min){
    var best=null;
    Object.keys(map).forEach(function(k){
      var v=map[k];if(v.t<min)return;
      var r=v.c/v.t;
      if(!best||r<best.rate||(r===best.rate&&v.t>best.t))best={key:k,rate:r,c:v.c,t:v.t,subj:v.subj||k,unit:v.unit||""};
    });
    return best;
  }
  var unit=worst(byUnit,4),subj=worst(bySubj,3);
  if(unit&&unit.rate<0.85)return{kind:"unit",subj:unit.subj,unit:unit.unit,rate:unit.rate,c:unit.c,t:unit.t};
  if(subj&&subj.rate<0.85)return{kind:"subj",subj:subj.subj,unit:"",rate:subj.rate,c:subj.c,t:subj.t};
  if(subj)return{kind:"good",subj:subj.subj,rate:subj.rate,c:subj.c,t:subj.t};
  return null;
}
function addConclusion(){
  var sum=document.getElementById("parentSummary");
  if(!sum||sum.querySelector(".ps-conclusion"))return;
  if(document.body.classList.contains("parent-demo"))return;
  var w=weekWeak(),due=dueCount(),wrong=(typeof LS!=="undefined"&&LS.wrong)?LS.wrong.length:0;
  var box=document.createElement("div");box.className="ps-conclusion";
  if(w&&w.kind!=="good"){
    var pct=Math.round(w.rate*100);
    box.innerHTML="<p>📌 本週結論：最需要加強的是 <b>"+esc2(w.kind==="unit"?w.subj+"・"+w.unit:w.subj)+"</b>（近 7 天答對率 "+pct+"%，"+w.c+"／"+w.t+" 題）。建議今天陪孩子做一回合 <b>"+esc2(w.subj)+"弱點專練</b>，約 5 分鐘就好。</p>"
      +'<button type="button" class="btn solid" data-ps-weak="'+esc2(w.subj)+'">🎯 一鍵開始'+esc2(w.subj)+"弱點專練</button>";
  }else if(w){
    box.innerHTML="<p>📌 本週結論：答滿 3 題的科目都答得不錯（最低的 <b>"+esc2(w.subj)+"</b> 也有 "+Math.round(w.rate*100)+"%）。"+(due?"今天有 <b>"+due+" 題</b>間隔複習到期，做完今日任務就會一起複習。":"維持每天一回合就很好，不用加量。")+"</p>"
      +'<button type="button" class="btn solid" data-ps-mission="1">▶ 開始今天任務</button>';
  }else{
    box.innerHTML="<p>📌 本週結論：近 7 天作答還不夠多，先陪孩子完成一回合，這裡就會指出最需要加強的科目和單元。"+(wrong?"錯題本目前有 <b>"+wrong+" 題</b>待重練。":"")+"</p>"
      +'<button type="button" class="btn solid" data-ps-mission="1">▶ 開始今天任務</button>';
  }
  sum.appendChild(box);
  var wb=box.querySelector("[data-ps-weak]");
  if(wb)wb.addEventListener("click",function(){
    if(typeof startWeakPractice==="function")startWeakPractice(wb.getAttribute("data-ps-weak"));
  });
  var mb=box.querySelector("[data-ps-mission]");
  if(mb)mb.addEventListener("click",function(){
    var back=document.getElementById("parentBackBtn");
    if(document.body.classList.contains("parent-page")&&back)back.click();
    if(typeof startTodayMission==="function")setTimeout(startTodayMission,80);
  });
}
var sumEl=document.getElementById("parentSummary");
if(sumEl&&window.MutationObserver){
  new MutationObserver(function(){addConclusion()}).observe(sumEl,{childList:true});
}
addConclusion();
window.__aPack={addMainBtn:addMainBtn,addConclusion:addConclusion,weekWeak:weekWeak};
})();
