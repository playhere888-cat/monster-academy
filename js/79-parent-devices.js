"use strict";
/* ═══ 家長專區：孩子手機和家長手機分開（2026-12-25）═══
   首頁只有一個家長入口 #parentHomeCard：
   - 孩子手機：「連接爸媽手機」（先驗證家長密碼，再產生邀請碼）和「在這支手機看報告」。
   - 家長手機（輸入過邀請碼）：只有「看孩子的報告」。
   家長手機的家長專區最上面顯示孩子名字、最後更新時間和「更新」；設定類只能看。
   連接、上傳和抓進度在 74 號檔。 */
(function(){
function $(id){return document.getElementById(id)}
var link=window.__parentLink,section=$("parents");
if(!link||!section)return;
var linked=link.linked(),readOnly=link.readOnly();
document.body.classList.toggle("parent-phone",linked);
function open(cat){if(window.__openParentPage)window.__openParentPage(cat||"overview",false)}
function kidName(){return typeof profile!=="undefined"&&profile&&profile.pet&&profile.name||"孩子"}

/* ── 首頁方塊 ── */
var view=$("parentHomeView"),connect=$("parentHomeConnect"),text=$("parentHomeText");
if(view)view.addEventListener("click",function(e){e.preventDefault();open("overview")});
if(linked&&view){
  if(connect)connect.remove();
  view.className="btn solid";view.textContent="看"+kidName()+"的報告";
  if(text)text.textContent="這支是家長手機，已連接"+kidName()+"的手機。";
}else if(connect&&link.state().childToken){
  connect.textContent="再連接一支手機";
  if(text)text.textContent="這支手機會把新進度傳給已連接的家長手機。";
}
/* 連接爸媽手機：沒驗證過先跳家長密碼，驗證完自動產生 */
var pending=false;
function makeInvite(){
  pending=false;
  var b=$("inviteCreate"),box=$("parentInviteBox");if(!b||!box)return;
  b.click();box.scrollIntoView({behavior:"smooth",block:"start"});
}
function unlocked(){return typeof parentUnlocked!=="undefined"&&parentUnlocked===true}
if(connect&&!linked)connect.addEventListener("click",function(){
  if(window.__previewMode){if(typeof toast==="function")toast("預覽模式不能連接，按「正式開始」建立小朋友後就可以");return}
  window.__parentConnecting=true;
  open("eye");
  if(unlocked()){makeInvite();return}
  pending=true;if(window.__showParentLock)window.__showParentLock();
});
["parentSetupSave","adminUnlock"].forEach(function(id){
  var b=$(id);if(b)b.addEventListener("click",function(){if(pending&&unlocked())setTimeout(makeInvite,50)});
});
var back=$("parentBackBtn");if(back)back.addEventListener("click",function(){pending=false;window.__parentConnecting=false});

/* ── 家長專區最上面 ── */
var css=document.createElement("style");
css.textContent=[
".parent-device{display:none;margin:10px 0 4px;background:#fff;border:1.5px solid #cfe6d6;border-radius:18px;padding:14px 16px}",
"body.parent-page:not(.parent-demo) .parent-device{display:block}",
".parent-device .pd-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap}",
".parent-device .pd-main{flex:1 1 180px;min-width:0}",
".parent-device b{display:block;font-size:19px;color:#173f36;line-height:1.35;overflow-wrap:anywhere}",
".parent-device span,.parent-device p{color:#4c6a61;font-weight:700;font-size:14.5px;line-height:1.55;margin:0}",
".parent-device p:empty{display:none}.parent-device p{margin-top:6px}",
".parent-device input{flex:1 1 180px;min-width:0;padding:11px 8px;font-size:21px;font-weight:800;letter-spacing:3px;text-align:center}",
".parent-phone-note{background:#fff6e6;border-left:4px solid #d9893a;border-radius:10px;color:#6b4a1f!important;font-weight:700!important;padding:12px 14px;margin:0 0 14px;line-height:1.6}",
/* 會在這支手機開始練習的按鈕，家長手機不顯示（練習要在孩子手機做） */
"body.parent-phone.parent-page [data-ps-weak],body.parent-phone.parent-page [data-ps-mission]{display:none!important}",
"body.parent-phone.parent-page #parents>.sec-head p{display:none}",
"body.parent-page #parents #parentReport .report-grid,body.parent-page #parents .wk-stats{grid-template-columns:repeat(3,1fr)}",
"@media(max-width:560px){body.parent-page #parents #parentReport .report-stat{padding:12px 4px}body.parent-page #parents #parentReport .report-stat b{font-size:22px}}"
].join("\n");
document.head.appendChild(css);
var hasKid=typeof profile!=="undefined"&&profile&&profile.pet,bar=null;
if(linked||!hasKid){
  bar=document.createElement("div");bar.className="parent-device";bar.id="parentDevice";
  if(linked){
    var at=link.state().parentUpdatedAt,t=at?new Date(at):null,when="還沒收到進度";
    if(t&&!isNaN(t))when="最後更新 "+(t.getMonth()+1)+"/"+t.getDate()+" "+("0"+t.getHours()).slice(-2)+":"+("0"+t.getMinutes()).slice(-2);
    bar.innerHTML='<div class="pd-row"><div class="pd-main"><b></b><span></span></div><button class="btn solid" id="parentRefresh" type="button">更新</button></div><p id="parentDeviceMsg" role="status"></p>';
    bar.querySelector("b").textContent=kidName()+"的學習報告";bar.querySelector("span").textContent=when;
  }else{
    bar.innerHTML='<b>連接孩子的手機</b><p>輸入孩子手機上的 8 碼邀請碼，就能看報告。</p><div class="pd-row" style="margin-top:10px"><input id="parentCodeIn" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="9" placeholder="8 碼" aria-label="邀請碼"><button class="btn solid" id="parentCodeGo" type="button">連接</button></div><p id="parentDeviceMsg" role="status"></p>';
  }
  var head=section.querySelector(".sec-head");
  section.insertBefore(bar,head?head.nextSibling:section.firstChild);
}
function msg(t){var m=$("parentDeviceMsg");if(m)m.textContent=t||""}
window.__parentDeviceMsg=msg;
if($("parentCodeGo"))$("parentCodeGo").addEventListener("click",function(){if(window.__redeemInvite)window.__redeemInvite($("parentCodeIn").value)});
if(linked){
  $("parentRefresh").addEventListener("click",function(){window.__parentSync(true,msg)});
  var auto=function(){if(document.body.classList.contains("parent-page")&&!document.hidden)window.__parentSync(false,msg)};
  auto();
  document.addEventListener("visibilitychange",auto);
  if(window.__openParentPage){var _open=window.__openParentPage;window.__openParentPage=function(){var r=_open.apply(this,arguments);auto();return r}}
}
if(readOnly)[["reward","獎勵"],["letter","敲敲話"],["eye","設定"]].forEach(function(c){
  var cat=$("parentCat-"+c[0]);if(!cat)return;
  var n=document.createElement("p");n.className="parent-phone-note";
  n.textContent=c[0]==="letter"?"寫信請到孩子手機的家長專區，這裡寫的傳不過去。":c[1]+"在這裡只能看，要改請到孩子手機的家長專區。";
  var h=cat.querySelector(":scope > .parent-cat-head");cat.insertBefore(n,h?h.nextSibling:cat.firstChild);
});
})();
