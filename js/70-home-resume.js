"use strict";
/* ═══ 首頁繼續任務＋浮動元件避讓（2026-12-22）═══
   1. （已關閉）首頁「練習挑戰」卡按鈕維持「開始練習」；做到一半的任務改由右下小怪獸驚嘆號提醒（69 號檔）。
   2. 右下小怪獸：答題、換題後也檢查會不會蓋住解析或按鈕，會就收到旁邊（24 號檔只在捲動後檢查）。
   3. 提示條：出現時若蓋住按鈕，改顯示在畫面上方。 */
(function(){
var btn=document.querySelector('.entries .entry a.btn[href="#quiz"]');
var origHTML=btn?btn.innerHTML:"";
var RESUME_ON_ENTRY=false; /* 2026-12-22 使用者選首頁留金句、提醒放右下驚嘆號：練習卡維持「開始練習」 */
function paintBtn(){
  if(!btn||!RESUME_ON_ENTRY)return;
  var st=typeof window.todayMissionState==="function"?window.todayMissionState():null;
  if(st){
    var n=Math.min(st.n,st.i+1);
    btn.innerHTML='<span class="btn-ic" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false"><use href="#ic-play"/></svg></span>繼續今日任務 '+n+'/'+st.n;
    btn.setAttribute("data-resume","1");
  }else if(btn.getAttribute("data-resume")){
    btn.innerHTML=origHTML;btn.removeAttribute("data-resume");
  }
}
window.addEventListener("ma-page",function(e){if(e.detail&&e.detail.page==="home")paintBtn()});
if(typeof showQuestion==="function"){var _sq=showQuestion;showQuestion=function(){var r=_sq.apply(this,arguments);try{paintBtn()}catch(e){}return r}}
if(typeof showResult==="function"){var _sr=showResult;showResult=function(){var r=_sr.apply(this,arguments);try{paintBtn()}catch(e){}return r}}
var qq=document.getElementById("qQuit");if(qq)qq.addEventListener("click",function(){setTimeout(paintBtn,0)});
paintBtn();

/* 小怪獸：點按鈕（作答、下一題、換分頁）後重新檢查 */
var widget=document.getElementById("petWidget");
var t=0,t2=0;
document.addEventListener("click",function(e){
  if(!widget||(e.target.closest&&e.target.closest(".pet-widget,#petPanel")))return;
  clearTimeout(t);clearTimeout(t2);
  function go(){if(typeof window.petSettle==="function")window.petSettle()}
  t=setTimeout(go,450);t2=setTimeout(go,1300); /* 解析框展開、畫面捲動停下後再看一次 */
},true);

/* 提示條：蓋到按鈕或連結就移到上方 */
var wrap=document.getElementById("toastWrap");
function coversButton(){
  if(!wrap||!wrap.children.length)return false;
  var r=wrap.getBoundingClientRect();if(r.width<=0||r.height<=0)return false;
  for(var x=0;x<5;x++)for(var y=0;y<2;y++){
    var el=document.elementFromPoint(r.left+r.width*(0.1+x*0.2),r.top+r.height*(0.3+y*0.4));
    if(el&&el.closest&&el.closest("button,a,input,select,textarea,label,[role=button]"))return true;
  }
  return false;
}
if(wrap&&"MutationObserver" in window){
  new MutationObserver(function(){
    if(!wrap.children.length){wrap.classList.remove("toast-top");return}
    if(wrap.classList.contains("toast-top"))return;
    if(coversButton())wrap.classList.add("toast-top");
  }).observe(wrap,{childList:true});
}
var css=document.createElement("style");
css.textContent=".toast-wrap.toast-top{bottom:auto!important;top:calc(88px + env(safe-area-inset-top,0px))}";
document.head.appendChild(css);
})();
