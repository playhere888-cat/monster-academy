/* 50：好站分享（2026-12-20）
   首頁底部「好站分享」：複製連結／系統分享／LINE 分享，口語文案。
   好友分享連結在 47-friends.js（連結帶好友碼、點開自動帶入邀請）。 */
(function(){
"use strict";
var SITE="https://monster-academy.onrender.com/";
var TEXT="欸，我發現一個免費的國小複習網站，叫怪獸學院。"+
  "小孩選一隻怪獸陪著寫題目，還能跟同學組隊打魔王，家長也看得到練習進度。"+
  "不用註冊就能玩，你也給小孩試試看：";
function el(id){return document.getElementById(id)}
function msg(t){var m=el("shareMsg");if(m)m.textContent=t;
  else if(typeof toast==="function")toast(t)}
function copy(t,done){
  if(navigator.clipboard&&navigator.clipboard.writeText)
    navigator.clipboard.writeText(t).then(done,function(){msg(t)});
  else{
    var ta=document.createElement("textarea");ta.value=t;
    ta.style.position="fixed";ta.style.opacity="0";
    document.body.appendChild(ta);ta.select();
    try{document.execCommand("copy");done()}catch(e){msg(t)}
    ta.remove();
  }
}
function init(){
  var c=el("shareCopy"),n=el("shareNative"),l=el("shareLine");
  if(c)c.onclick=function(){copy(TEXT+SITE,function(){msg("複製好了，貼給朋友吧！")})};
  if(n)n.onclick=function(){
    if(navigator.share){
      navigator.share({title:"怪獸學院｜國小1–6年級免費課業複習",
        text:TEXT,url:SITE}).catch(function(){});
    }else copy(TEXT+SITE,function(){msg("這台裝置沒有系統分享，連結已複製，貼給朋友吧！")});
  };
  if(l)l.onclick=function(){
    window.open("https://line.me/R/msg/text/?"+encodeURIComponent(TEXT+SITE),
      "monster-share","noopener");
  };
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
})();
