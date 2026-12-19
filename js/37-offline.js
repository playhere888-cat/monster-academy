"use strict";
/* ═══════════ 離線使用＋新版本提示 ═══════════
   - 註冊根目錄的 sw.js（舊網址 github.io 只負責搬家，不註冊）。
   - 版本檢查：開頁 1 分鐘後、回到畫面時（至少隔 10 分鐘）、每 30 分鐘，用 no-store 抓首頁比對 ?v=；
     不同就在下方顯示「有新版本」，按了先存檔再重新載入。離線抓不到就不管。
   - 斷網／恢復時各提示一次。 */
(function(){
var me=document.currentScript&&document.currentScript.src||"";
var CUR=(me.match(/[?&]v=([0-9a-z]+)/i)||[])[1]||"";
var ok="serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost"||location.hostname==="127.0.0.1")&&!/github\.io$/i.test(location.hostname);
if(ok){
  window.addEventListener("load",function(){
    navigator.serviceWorker.register("sw.js").catch(function(){});
  });
}

var bar=null,shown=false,lastCheck=0;
function showBar(){
  if(shown)return;shown=true;
  bar=document.createElement("div");bar.className="update-bar";bar.setAttribute("role","status");
  bar.innerHTML='<span>怪獸學院有新版本了！</span><button type="button" class="btn solid">點一下更新</button><button type="button" class="update-x" aria-label="稍後再說">×</button>';
  document.body.appendChild(bar);
  bar.querySelector(".btn").onclick=function(){
    try{if(typeof saveProgressNow==="function")saveProgressNow()}catch(e){}
    location.reload();
  };
  bar.querySelector(".update-x").onclick=function(){bar.remove()};
}
function check(){
  if(!CUR||shown||document.hidden||navigator.onLine===false)return;
  var now=Date.now();if(now-lastCheck<10*60*1000)return;lastCheck=now;
  fetch("index.html?check="+now,{cache:"no-store"}).then(function(r){return r.ok?r.text():""}).then(function(t){
    var v=(t.match(/js\/01-question-bank\.js\?v=([0-9a-z]+)/i)||[])[1];
    if(v&&v!==CUR)showBar();
  }).catch(function(){});
}
window.__checkUpdate=function(){lastCheck=0;check()};
setTimeout(check,60*1000);
setInterval(check,30*60*1000);
document.addEventListener("visibilitychange",function(){if(!document.hidden)check()});

window.addEventListener("offline",function(){if(typeof toast==="function")toast("現在沒有網路，可以繼續練習，進度一樣會存在這台裝置。")});
window.addEventListener("online",function(){if(typeof toast==="function")toast("網路恢復了！");lastCheck=0;setTimeout(check,3000)});
})();
