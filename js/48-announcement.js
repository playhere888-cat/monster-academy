/* 48：站長公告（2026-12-20）
   後台發布的公告顯示在首頁上方，可關閉；同一則關閉後不再跳出，
   新公告（id 不同）會再顯示。讀不到雲端時安靜不顯示，不擋學習。 */
(function(){
"use strict";
var API="https://monster-academy.playhere888.workers.dev";
try{
  var s=JSON.parse(localStorage.getItem("ma-cloud-v1")||"{}");
  if(s&&s.api)API=String(s.api).replace(/\/+$/,"");
}catch(e){}
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){
  return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
fetch(API+"/api/announcement",{cache:"no-store"}).then(function(r){
  return r.ok?r.json():null;
}).then(function(d){
  var a=d&&d.announcement;
  if(!a||!a.title||!a.body)return;
  try{if(localStorage.getItem("ma-announcement-dismissed")===a.id)return}catch(e){}
  var main=document.querySelector("main");
  if(!main||document.getElementById("siteAnnouncement"))return;
  var box=document.createElement("section");
  box.id="siteAnnouncement";
  box.setAttribute("aria-label","站長公告");
  box.style.cssText="background:#fff7e0;border:2px solid #f2c94c;border-radius:18px;"+
    "padding:14px 16px;margin:14px 0;color:#5c4700;line-height:1.7";
  box.innerHTML="<div style=\"display:flex;gap:10px;align-items:flex-start;justify-content:space-between\">"+
    "<div><b style=\"font-size:18px\">📣 "+esc(a.title)+"</b>"+
    "<div style=\"white-space:pre-wrap\">"+esc(a.body)+"</div></div>"+
    "<button type=\"button\" class=\"btn ghost\" id=\"announcementClose\" aria-label=\"關閉公告\">關閉</button></div>";
  main.insertBefore(box,main.firstChild);
  document.getElementById("announcementClose").onclick=function(){
    try{localStorage.setItem("ma-announcement-dismissed",a.id)}catch(e){}
    box.remove();
  };
}).catch(function(){});
})();
