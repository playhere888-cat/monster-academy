/* ═══════════ 節慶主題進站保留（正式開始與預覽一致） ═══════════
   聖誕季（12/1–12/25）等節慶自動主題不因建檔消失：正式開始／預覽進站後
   重新套用節慶（雪、燈串、聖誕樹圖、怪獸聖誕帽、活動卡、每日限定題），
   首頁 hero 也顯示節慶徽章（原本只有進站卡有，進站後看起來像活動不見）。 */
(function(){
function $(id){return document.getElementById(id)}
/* 活動卡移到主內容最上方，進站就看得到（預覽與正式一致） */
var card=$("festCard"),main=document.querySelector("main");
if(card&&main&&main.firstChild!==card)main.insertBefore(card,main.firstChild);
/* hero 節慶徽章 */
var heroBadge=$("heroFestBadge");
if(!heroBadge){
 var slogan=document.querySelector(".hero .slogan");
 if(slogan){
  heroBadge=document.createElement("p");
  heroBadge.className="xmas-badge fest-badge";heroBadge.id="heroFestBadge";
  heroBadge.setAttribute("aria-hidden","true");
  heroBadge.style.margin="12px auto 0";
  slogan.parentNode.insertBefore(heroBadge,slogan.nextSibling);
 }
}
function syncBadge(){
 var b=$("festBadge");
 if(heroBadge&&b)heroBadge.textContent=b.textContent;
}
function reapplyFest(mode){
 if(typeof applyFest!=="function"||typeof festAutoId!=="function")return;
 if(typeof festPreview!=="undefined"&&festPreview)return; /* 家長預覽其他主題時不打斷 */
 applyFest(festAutoId());
 syncBadge();
 var small=$("heroSmall");
 if(!small)return;
 if(mode==="preview"){
  var g=window.__previewGrade||3;
  small.textContent="預覽模式 · "+g+" 年級 · 姊姊陪你體驗";
 }else if(typeof festCurrent!=="undefined"&&festCurrent&&typeof FEST!=="undefined"&&FEST[festCurrent]
     &&typeof profile!=="undefined"&&profile&&profile.pet){
  small.textContent=FEST[festCurrent].greet+"，"+profile.name+"！"+profile.grade+" 年級 · 課後複習";
 }
}
window.__reapplyFest=reapplyFest;
var gateStart=$("gateStart");
if(gateStart)gateStart.addEventListener("click",function(){
 setTimeout(function(){reapplyFest("formal")},0);
});
var previewStart=$("previewStart");
if(previewStart)previewStart.addEventListener("click",function(){
 setTimeout(function(){reapplyFest("preview")},0);
});
/* 已建檔直接進站（不用再選）也保留節慶 */
if(typeof profile!=="undefined"&&profile&&profile.pet){
 var gate=$("gate");
 if(!gate||gate.classList.contains("hidden"))reapplyFest("formal");
 else syncBadge();
}else syncBadge();
})();
