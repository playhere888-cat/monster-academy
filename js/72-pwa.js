"use strict";
/* ═══════════ PWA 強化（2026-12-22）═══════════
   1. Android/Chrome 原生安裝：beforeinstallprompt 先存起來，首頁「加入主畫面」區出現
      「安裝怪獸學院」按鈕，點了跳系統安裝視窗；iPhone 沒有這個事件，維持圖文步驟。
   2. 離線白話提示：斷網時上方出現一條「現在沒有網路…」橫幅（不是只有 toast 一閃），
      恢復連線自動收起並短暫顯示「網路回來了」。
   3. 自己年級題庫離線快取：開站後確認 service worker 快取裡有自己年級的 bank-gN，
      沒有就主動抓一次存進快取（只抓自己年級，不抓其他五個）；狀態寫在加入主畫面區，
      讓家長看得到「離線也能練習」是不是真的準備好了。 */
(function(){
var standalone=(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true;

/* ── 1. 原生安裝按鈕 ── */
var deferred=null;
window.addEventListener("beforeinstallprompt",function(e){
  e.preventDefault();deferred=e;showInstallBtn();
});
window.addEventListener("appinstalled",function(){
  deferred=null;
  var b=document.getElementById("pwaInstall");if(b)b.remove();
  if(typeof toast==="function")toast("安裝好了！之後從主畫面圖示打開怪獸學院 🎉");
});
function showInstallBtn(){
  if(standalone||!deferred)return;
  var host=document.getElementById("a2hsHome");if(!host)return;
  var panel=host.querySelector(".a2hs-home");if(!panel||document.getElementById("pwaInstall"))return;
  var b=document.createElement("button");
  b.type="button";b.id="pwaInstall";b.className="btn solid";
  b.textContent="安裝怪獸學院";
  b.addEventListener("click",function(){
    if(!deferred)return;
    deferred.prompt();
    deferred.userChoice.then(function(r){
      if(r&&r.outcome==="accepted"){b.remove()}
      deferred=null;
    }).catch(function(){deferred=null});
  });
  var steps=document.getElementById("a2hsOpen");
  if(steps&&steps.parentNode===panel)panel.insertBefore(b,steps);else panel.appendChild(b);
}

/* ── 2. 離線白話橫幅 ── */
var offBar=null,offTimer=null;
function ensureBar(){
  if(offBar)return offBar;
  offBar=document.createElement("div");
  offBar.id="pwaOfflineBar";offBar.setAttribute("role","status");
  offBar.style.cssText="position:fixed;left:12px;right:12px;top:calc(10px + env(safe-area-inset-top,0px));z-index:9997;background:#fff8ea;color:#7a5a12;border:3px solid #f0c75e;border-radius:18px;padding:12px 16px;font:800 15px/1.55 system-ui,'Noto Sans TC',sans-serif;box-shadow:0 10px 26px rgba(0,0,0,.18);text-align:center;display:none";
  var x=document.createElement("button");x.type="button";x.textContent="×";x.setAttribute("aria-label","關閉離線提示");
  x.style.cssText="float:right;border:0;background:transparent;font:900 20px/1 system-ui,sans-serif;color:#7a5a12;padding:2px 4px;cursor:pointer";
  x.addEventListener("click",function(){offBar.style.display="none"});
  offBar.appendChild(x);
  var msg=document.createElement("span");msg.id="pwaOfflineMsg";offBar.appendChild(msg);
  document.body.appendChild(offBar);
  return offBar;
}
function showOffline(){
  var bar=ensureBar();
  bar.querySelector("#pwaOfflineMsg").textContent="現在沒有網路，沒關係——題目已經存在這台裝置，可以繼續練習，進度一樣會保存。好同學和雲端同步要等網路回來。";
  bar.style.display="block";
  if(offTimer){clearTimeout(offTimer);offTimer=null}
}
function showOnline(){
  var bar=ensureBar();
  bar.querySelector("#pwaOfflineMsg").textContent="✅ 網路回來了！好同學和雲端同步都可以正常用了。";
  bar.style.display="block";
  if(offTimer)clearTimeout(offTimer);
  offTimer=setTimeout(function(){bar.style.display="none"},3500);
}
window.addEventListener("offline",showOffline);
window.addEventListener("online",showOnline);
if(navigator.onLine===false)setTimeout(showOffline,800);

/* ── 3. 自己年級題庫快取確認 ── */
function grade(){
  /* 已建檔就用孩子的年級；新同學開站時還沒選，__bankInitialGrade 會是預設的 3 */
  var g=(typeof profile!=="undefined"&&profile&&profile.pet&&+profile.grade)||window.__bankInitialGrade;
  if(!(g>=1&&g<=6)){try{g=+localStorage.getItem("ma-bank-grade")}catch(e){}}
  return (g>=1&&g<=6)?g:3;
}
function setStatus(text){
  var host=document.getElementById("a2hsHome");if(!host)return;
  var el=document.getElementById("pwaCacheStatus");
  if(!el){
    el=document.createElement("p");el.id="pwaCacheStatus";
    el.style.cssText="margin:10px 0 0;color:var(--muted);font-weight:800;font-size:14px";
    var panel=host.querySelector(".a2hs-home");
    if(panel)panel.appendChild(el);
  }
  el.textContent=text;
}
function bankUrl(){
  var v=window.__bankVer||"";
  return "js/bank-g"+grade()+".js"+(v?"?v="+v:"");
}
function ensureBankCached(){
  if(!("caches" in window)||!("serviceWorker" in navigator))return;
  var url=new URL(bankUrl(),location.href).href;
  caches.match(url,{ignoreSearch:true}).then(function(hit){
    if(hit){setStatus("✅ 離線練習準備好了："+grade()+" 年級題庫已存在這台裝置，沒網路也能玩。");return}
    if(navigator.onLine===false){setStatus("離線題庫還沒存好，連上網路打開一次就會自動存起來。");return}
    setStatus("⏳ 正在把 "+grade()+" 年級題庫存到這台裝置，之後沒網路也能練習…");
    fetch(url).then(function(r){
      if(!r.ok)throw new Error(r.status);
      return caches.open("ma-cache-v5").then(function(c){return c.put(url,r)});
    }).then(function(){
      setStatus("✅ 離線練習準備好了："+grade()+" 年級題庫已存在這台裝置，沒網路也能玩。");
    }).catch(function(){
      setStatus("離線題庫還沒存好，連上網路打開一次就會自動存起來。");
    });
  }).catch(function(){});
}
if(document.readyState==="complete")setTimeout(ensureBankCached,1500);
else window.addEventListener("load",function(){setTimeout(ensureBankCached,1500)});
window.addEventListener("ma-bank-grade",function(){setTimeout(ensureBankCached,600)});
window.__pwaEnsureBank=ensureBankCached;
})();
