/* 68：同視窗開啟（2026-12-21）
   問題：外連／分享每次都開新分頁，開幾次多幾個視窗，原本的頁面反而找不回來。
   做法：
   - 站內連結（含 # 錨點）一律同視窗，不准 target=_blank 把自己複製一份。
   - 必要外連保留，但用固定視窗名稱 monster-external，重複點只重用同一個外連分頁。
   - LINE 分享用固定名稱 monster-share（47／50／59 已改），不再每次新開。
   - PWA 本體重用由 manifest launch_handler navigate-existing 處理。 */
(function(){
"use strict";
function fix(a){
  if(!a||!a.getAttribute)return;
  var href=a.getAttribute("href")||"";
  if(!href||a.hasAttribute("download"))return;
  if(href.charAt(0)==="#"){a.removeAttribute("target");return}
  var u;
  try{u=new URL(href,location.href)}catch(e){return}
  if(u.origin===location.origin){a.removeAttribute("target");return}
  if(/^https?:$/.test(u.protocol)&&(a.target==="_blank"||a.target==="monster-external")){
    a.target="monster-external";
    if(!/noopener/.test(a.rel||""))a.rel=((a.rel||"")+" noopener").trim();
  }
}
function fixAll(root){
  (root||document).querySelectorAll&& (root||document).querySelectorAll("a[href]").forEach(fix);
}
document.addEventListener("click",function(e){
  var a=e.target&&e.target.closest?e.target.closest("a[href]"):null;
  if(a)fix(a);
},true);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){fixAll()});
else fixAll();
window.__fixSameWindowLinks=fixAll;
})();
