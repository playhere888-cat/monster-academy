"use strict";
/* ═══ 新同學第一天更好上手（2026-12-23，使用者挑「建議調整的部分」）═══
   新同學按「開始學習」建檔後、完成第一回合（練習或挑戰看到成績）以前：
   - 首頁只留小怪獸和歡迎信（信裡有「開始練習」），先不跳上方「加入主畫面」跑馬燈、先藏每日金句卡；
     加入主畫面說明照舊在第一回合後打開（09 號檔）。
   - 開始學習時先清掉還沒消失的提示條，不帶到首頁蓋住選單。
   回來的舊同學、預覽模式不受影響。狀態存 ma-newbie（"1"＝還沒完成第一回合）。 */
(function(){
var KEY="ma-newbie",A2HS_KEY="monsterAcademyA2hsUntil";
function get(){try{return localStorage.getItem(KEY)==="1"}catch(e){return false}}
function set(on){try{on?localStorage.setItem(KEY,"1"):localStorage.removeItem(KEY)}catch(e){}apply()}
function apply(){document.body.classList.toggle("ma-newbie",get()&&!window.__previewMode)}
var css=document.createElement("style");
css.textContent="body.ma-newbie #todayMission{display:none!important}";
document.head.appendChild(css);
document.addEventListener("click",function(e){
  var t=e.target&&e.target.closest?e.target.closest("#gateStart"):null;
  if(!t||t.disabled)return;
  var w=document.getElementById("toastWrap");if(w)w.innerHTML="";
  if(window.__previewMode||window.__autoRestoring)return;
  if(typeof petState==="undefined"||petState.welcomed)return; /* 只管第一次建檔 */
  /* 第一天不跑上方加入主畫面跑馬燈（09 號檔 run 會讀這個靜音時間） */
  try{if(!(+localStorage.getItem(A2HS_KEY)>Date.now()))localStorage.setItem(A2HS_KEY,String(Date.now()+864e5))}catch(e2){}
  set(true);
},true);
/* 第一次看到練習或挑戰的成績：恢復一般首頁 */
["quizResult","chResult"].forEach(function(id){
  var el=document.getElementById(id);
  if(!el||!window.MutationObserver)return;
  new MutationObserver(function(){
    if(!get())return;
    if(!el.classList.contains("hidden")&&el.innerHTML.trim()&&el.getClientRects().length)set(false);
  }).observe(el,{attributes:true,attributeFilter:["class"],childList:true});
});
apply();
window.__onboardEasy={on:get,set:set};
})();
