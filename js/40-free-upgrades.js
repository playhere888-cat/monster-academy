"use strict";
/* ═══════════ 免費補強：錯誤自動回報＋QR 搬家 ═══════════
   - 錯誤經既有 sendm8 留言管道＋雲端後台回報：只送錯誤訊息、檔案位置、版本、螢幕尺寸，
     不送孩子名字、學校、進度或網址參數。同一錯誤只送一次、每天最多 3 次、間隔至少 10 分鐘。
   - QR 只帶正式站網址（進度碼太長放不進 QR）；另一台裝置掃描開站後，
     再用備份檔／進度碼搬移進度。QR 圖形為本機產生的靜態矩陣，不連外。 */
(function(){
var ENDPOINT="https://sendm8.com/f/fdqybg6fjj";
var SITE="https://monster-academy.onrender.com/";
var KEY="ma-error-report-v1",DAY=864e5;
function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
function set(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function clean(s){
  return String(s||"").replace(/https?:\/\/[^\s)]+/g,function(u){
    try{var x=new URL(u);return x.origin+x.pathname}catch(e){return "[網址]"}
  }).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,"[信箱]").slice(0,300);
}
function report(msg,src){
  msg=clean(msg);if(!msg||/ResizeObserver loop|Script error\.?$/i.test(msg))return;
  if(location.hostname==="localhost"||location.hostname==="127.0.0.1")return;
  var now=Date.now(),st={day:"",n:0,last:0,seen:{}};
  try{st=Object.assign(st,JSON.parse(get(KEY)||"{}"))}catch(e){}
  var today=new Date(now).toDateString();
  if(st.day!==today){st.day=today;st.n=0;st.seen={}}
  var sig=msg+"|"+(src||"");
  if(st.seen[sig]||st.n>=3||now-st.last<10*60*1000)return;
  st.seen[sig]=1;st.n++;st.last=now;set(KEY,JSON.stringify(st));
  var ver="";try{var sc=document.querySelector('script[src*="js/40-free-upgrades.js"]');
    ver=((sc&&sc.getAttribute("src")||"").split("v=")[1])||""}catch(e){}
  var fd=new FormData();
  fd.append("name","怪獸學院錯誤回報");
  fd.append("_subject","怪獸學院錯誤自動回報");
  fd.append("message",["網站發生程式錯誤（自動回報，不含個人資料）",
    "錯誤："+msg,"位置："+clean(src||"未知"),"版本："+ver,
    "網址："+location.origin+location.pathname,
    "螢幕："+window.innerWidth+"×"+window.innerHeight,
    "時間："+new Date(now).toLocaleString("zh-TW")].join("\n"));
  try{fetch(ENDPOINT,{method:"POST",headers:{Accept:"application/json"},body:fd,keepalive:true}).catch(function(){})}catch(e){}
  try{fetch("https://monster-academy.playhere888.workers.dev/api/report",{method:"POST",
    headers:{"Content-Type":"application/json"},keepalive:true,body:JSON.stringify({type:"error",
    name:"怪獸學院錯誤回報",version:ver,message:("錯誤："+msg+"\n位置："+clean(src||"未知")+
    "\n螢幕："+window.innerWidth+"×"+window.innerHeight).slice(0,1000)})}).catch(function(){})}catch(e){}
}
window.addEventListener("error",function(e){
  if(e.target&&e.target!==window)return; /* 檔案載入失敗由首頁既有提示處理，不重複回報 */
  report(e.message,String(e.filename||"").split("/").pop()+":"+(e.lineno||0));
});
window.addEventListener("unhandledrejection",function(e){
  var r=e.reason;report("Promise："+((r&&r.message)||r||"未知"),"unhandledrejection");
});

/* ── QR（正式站網址，靜態矩陣）── */
var QR=["11111110111010110100001111111","10000010011100001011001000001","10111010010010110110101011101","10111010100010001001001011101","10111010101001111110001011101","10000010110101101101001000001","11111110101010101010101111111","00000000110100000100100000000","10001011110001110101111111001","11010001001000111110011111111","11011110101001110010001010001","10111001100101001110111101011","00100010100101000101110100010","00110100111001111110001111111","01001010101010011010101111101","01110001011110100100001010011","00101110011101110101110000010","11000000010110010000011111011","00011010100101111000111010101","00001100100011001101010010011","11111110011001001101111111001","00000000101011111011100010001","11111110111010010111101011101","10000010011010110111100010001","10111010110001100101111111010","10111010000100011110100000001","10111010001101111010010001111","10000010010101010100100001011","11111110110101000100110101010"];
function qrSVG(){
  var n=QR.length,q=2,size=n+q*2,d="";
  for(var y=0;y<n;y++)for(var x=0;x<n;x++)if(QR[y][x]==="1")d+="M"+(x+q)+" "+(y+q)+"h1v1h-1z";
  return '<svg class="qr-svg" viewBox="0 0 '+size+' '+size+'" role="img" aria-label="怪獸學院正式站 QR code">'
    +'<rect width="'+size+'" height="'+size+'" fill="#fff"/><path d="'+d+'" fill="#173f38"/></svg>';
}
function showQR(){
  var old=document.getElementById("qrMove");if(old)old.remove();
  var box=document.createElement("div");box.id="qrMove";box.className="qr-move";
  box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");box.setAttribute("aria-label","QR code 搬家");
  box.innerHTML='<div class="qr-in"><h3>掃描 QR，換裝置接著玩</h3>'+qrSVG()
    +'<p>用另一台手機或平板的相機掃描，打開正式站<br><b>monster-academy.onrender.com</b></p>'
    +'<p class="qr-note">QR 只帶網址，進度不會自己跟過去：在這台裝置先「存成備份檔／分享」或複製進度碼，到新裝置開頭畫面貼上或選備份檔還原。</p>'
    +'<button class="btn solid" type="button" id="qrClose">知道了</button></div>';
  document.body.appendChild(box);
  box.addEventListener("click",function(e){if(e.target===box||e.target.id==="qrClose")box.remove()});
  var c=document.getElementById("qrClose");if(c)c.focus();
}
window.showMoveQR=showQR;
/* 家長專區「保存進度」加 QR 按鈕（接在備份檔按鈕列後） */
var pcEl=document.getElementById("progressCode"),tipEl=document.getElementById("backupTip");
var codeBox=(tipEl&&tipEl.parentNode)||(pcEl&&pcEl.closest&&pcEl.closest(".progress-code"))||document.querySelector(".progress-code");
if(codeBox&&!document.getElementById("qrMoveBtn")){
  var row=document.createElement("div");row.className="qactions qr-row";
  row.innerHTML='<button class="btn ghost" type="button" id="qrMoveBtn">顯示 QR code（換裝置掃描開站）</button>';
  var tip=document.getElementById("backupTip");
  codeBox.insertBefore(row,tip&&tip.parentNode===codeBox?tip.nextSibling:null);
  document.getElementById("qrMoveBtn").onclick=showQR;
}
})();
