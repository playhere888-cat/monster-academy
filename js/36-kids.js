"use strict";
/* ═══════════ 多孩子檔案（同一台裝置）═══════════
   主存檔 monster-academy-progress-v1 永遠是「現在這個孩子」；其他孩子整份原樣收在 ma-kids-v1：
   {kids:[{id,name,grade,petId,lv,saved,data:{存檔鍵:原字串,…}}]}。
   切換＝把現在這位收進去、把目標那位寫回各鍵，設 __loadFailed 後重新載入（同搬家，避免關頁存檔蓋回）。
   每個孩子跟著走的鍵：主存檔＋EXTRA（自訂怪獸設計、難度調整、最近出過的題目、敲敲話署名）。
   家長密碼、護眼、行事曆等是整台共用。
   入口：小怪獸面板「換小朋友」、家長專區「設定 → 孩子檔案」（可刪除）、開頭畫面（沒有存檔時）。 */
(function(){
var KEY="monster-academy-progress-v1",STORE="ma-kids-v1";
var EXTRA=["ma-custom-pet","ma-stage-seen","ma-flash-v1","ma-seen-q","ma-adapt","ma-recent-q","ma-recent-right-q","ma-letter-from","ma-last-backup","ma-mission","ma-friend-nick","ma-zhuyin","ma-auto-read","ma-friend-stats-v1","ma-pending-friend","monster-academy-progress-v1-backup","monster-academy-progress-v1-backup2","monster-academy-progress-v1-snapshot"];
var MAX_KIDS=8;
function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
function load(){
  try{var s=JSON.parse(get(STORE)||"{}");if(!s||!Array.isArray(s.kids))s={kids:[]};
    s.kids=s.kids.filter(function(k){return k&&k.id&&k.data&&typeof k.data[KEY]==="string"});return s}
  catch(e){return{kids:[]}}
}
function put(s){localStorage.setItem(STORE,JSON.stringify({kids:s.kids}))}
function hasMe(){return typeof profile!=="undefined"&&profile&&profile.name&&profile.pet}
function petName(id){var p=(typeof PETS!=="undefined"?PETS:[]).filter(function(x){return x.id===id})[0];return p?p.name:""}
function myLv(){try{return levelInfo(petState.xp).level}catch(e){return 1}}

/* 把現在這位存好、打包（沒有完整存檔回傳 null） */
function snapshot(){
  try{if(hasMe()&&!window.__previewMode&&!window.__loadFailed)localStorage.setItem(KEY,encodeProgress())}catch(e){}
  var raw=get(KEY);if(!raw||!hasMe())return null;
  var data={};data[KEY]=raw;
  EXTRA.forEach(function(k){var v=get(k);if(v!=null)data[k]=v});
  return{id:"k"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
    name:String(profile.name).slice(0,12),grade:+profile.grade||0,petId:profile.pet.id,lv:myLv(),saved:Date.now(),data:data};
}
function clearMine(){[KEY].concat(EXTRA).forEach(function(k){try{localStorage.removeItem(k)}catch(e){}})}
function writeKid(k){clearMine();Object.keys(k.data).forEach(function(key){localStorage.setItem(key,k.data[key])})}
function reload(){window.__loadFailed=true;location.replace(location.pathname)}
/* 換孩子先關自動同步：雲端是單槽，沒確認前自動上傳會把另一位的雲端進度蓋掉 */
function pauseAutoSync(){
  try{var s=JSON.parse(get("ma-cloud-v1")||"{}");
    if(s&&s.auto){s.auto=false;delete s.lastCode;localStorage.setItem("ma-cloud-v1",JSON.stringify(s))}}catch(e){}
}
function fail(msg){if(typeof toast==="function")toast(msg);else alert(msg)}

function switchTo(id){
  var s=load(),t=s.kids.filter(function(k){return k.id===id})[0];if(!t)return;
  var cur=snapshot();
  /* 先存「含目前這位、也還含目標」的名單，寫入失敗時兩份都還在 */
  try{if(cur){s.kids.push(cur);put(s)}}catch(e){fail("裝置空間不足，沒辦法切換。可以先到家長專區刪掉用不到的孩子檔案。");return}
  window.__loadFailed=true;
  try{writeKid(t)}catch(e){
    try{if(cur)writeKid(cur);s.kids=s.kids.filter(function(k){return k!==cur});put(s)}catch(e2){}
    window.__loadFailed=false;fail("切換失敗，裝置空間可能不足。");return;
  }
  try{s.kids=s.kids.filter(function(k){return k.id!==id});put(s)}catch(e){}
  pauseAutoSync();reload();
}
function addNew(){
  var s=load();
  if(s.kids.length>=MAX_KIDS){fail("這台裝置最多存 "+(MAX_KIDS+1)+" 位小朋友。");return}
  var cur=snapshot();
  if(cur){try{s.kids.push(cur);put(s)}catch(e){fail("裝置空間不足，沒辦法新增。");return}}
  window.__loadFailed=true;clearMine();pauseAutoSync();reload();
}
function removeKid(id){
  var s=load(),t=s.kids.filter(function(k){return k.id===id})[0];if(!t)return;
  if(!confirm("確定要刪除「"+t.name+"」的檔案？他的小怪獸、進度、星星都會清掉，無法復原。"))return;
  s.kids=s.kids.filter(function(k){return k.id!==id});
  try{put(s)}catch(e){}
  renderAll();
}
window.__kids={load:load,switchTo:switchTo,addNew:addNew};

function kidLine(k){return esc(k.name)+'<small>'+(k.grade?k.grade+" 年級・":"")+esc(petName(k.petId)||"小怪獸")+" Lv."+(k.lv||1)+"</small>"}
function art(id){try{return '<span class="kid-art">'+petSVG(id,"idle")+"</span>"}catch(e){return '<span class="kid-art"></span>'}}

/* ── 選人視窗（小怪獸面板、開頭畫面） ── */
var modal=document.createElement("div");modal.className="reward-modal kids-modal hidden";modal.id="kidsModal";
modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");modal.setAttribute("aria-labelledby","kidsTitle");
modal.innerHTML='<div class="reward-card kids-card"><h3 id="kidsTitle">換小朋友</h3><p class="kids-sub">兄弟姊妹共用這台裝置時，各自的小怪獸和進度分開存。</p>'
  +'<div class="kids-list" id="kidsList"></div>'
  +'<button class="btn ghost kids-add" type="button" data-k="add">'+iconSVG("name-tag","btn-ic")+'新增一位小朋友</button>'
  +'<button class="btn solid kids-close" type="button" data-k="close">繼續玩</button></div>';
document.body.appendChild(modal);
function renderModal(){
  var s=load(),h="";
  if(hasMe())h+='<div class="kid-row now">'+art(profile.pet.id)+'<span class="kid-name">'+kidLine({name:profile.name,grade:profile.grade,petId:profile.pet.id,lv:myLv()})+'</span><span class="kid-now">現在</span></div>';
  s.kids.forEach(function(k){h+='<button type="button" class="kid-row" data-k="go" data-id="'+esc(k.id)+'">'+art(k.petId)+'<span class="kid-name">'+kidLine(k)+'</span><span class="kid-go">切換</span></button>'});
  if(!s.kids.length)h+='<p class="kids-empty">還沒有其他小朋友。按下面「新增一位小朋友」，就會回到開頭畫面幫他建立自己的小怪獸；之後在這裡就能切換。</p>';
  document.getElementById("kidsList").innerHTML=h;
}
function openModal(){renderModal();modal.classList.remove("hidden")}
function closeModal(){modal.classList.add("hidden")}
modal.addEventListener("click",function(e){
  if(e.target===modal)return closeModal();
  var b=e.target.closest("[data-k]");if(!b)return;
  var k=b.getAttribute("data-k");
  if(k==="close")closeModal();
  else if(k==="go")switchTo(b.getAttribute("data-id"));
  else if(k==="add"){if(!hasMe()||confirm("要新增一位小朋友嗎？現在這位「"+profile.name+"」的進度會先存好，之後可以再切換回來。"))addNew()}
});
window.openKids=openModal;

/* 小怪獸面板：「我的資料」旁邊 */
var chg=document.getElementById("ppChange");
if(chg){
  var row=document.createElement("div");row.className="pp-me-row";
  chg.parentNode.insertBefore(row,chg);row.appendChild(chg);
  var kb=document.createElement("button");kb.type="button";kb.className="btn ghost";kb.id="ppKids";
  kb.innerHTML=iconSVG("swap","btn-ic")+"換小朋友";
  kb.onclick=function(){var p=document.getElementById("petPanel");if(p)p.classList.add("hidden");openModal()};
  row.appendChild(kb);
}

/* ── 開頭畫面：沒有存檔時列出其他孩子 ── */
var card=document.querySelector("#entryModal .entry-card");
var entryBox=null;
if(card){
  entryBox=document.createElement("div");entryBox.className="kids-entry";
  var rs=card.querySelector(".rescue");
  card.insertBefore(entryBox,rs||card.querySelector(".entry-note")||null);
  entryBox.addEventListener("click",function(e){var b=e.target.closest("[data-id]");if(b)switchTo(b.getAttribute("data-id"))});
}
function renderEntry(){
  if(!entryBox)return;
  var s=load();
  if(hasMe()||!s.kids.length){entryBox.innerHTML="";entryBox.hidden=true;return}
  entryBox.hidden=false;
  entryBox.innerHTML='<p class="kids-entry-t">這台裝置上的小朋友，點名字接著玩：</p>'+s.kids.map(function(k){
    return '<button type="button" class="kid-row" data-id="'+esc(k.id)+'">'+art(k.petId)+'<span class="kid-name">'+kidLine(k)+'</span><span class="kid-go">接著玩</span></button>'}).join("");
}

/* ── 家長專區 → 設定 → 孩子檔案（放在刪除帳號前面） ── */
var pbox=document.getElementById("parentCat-eye"),pcard=null;
if(pbox){
  var head=document.createElement("div");head.className="parent-sub-head";
  head.innerHTML="<h3>孩子檔案</h3><p>兄弟姊妹共用一台裝置，各自的進度分開存。</p>";
  pcard=document.createElement("div");pcard.className="panel kids-parent";pcard.id="kidsParent";
  var del=document.getElementById("delAccount"),delHead=del&&del.previousElementSibling;
  var before=(delHead&&delHead.classList.contains("parent-sub-head"))?delHead:del;
  pbox.insertBefore(head,before||null);pbox.insertBefore(pcard,before||null);
  pcard.addEventListener("click",function(e){
    var b=e.target.closest("[data-kp]");if(!b)return;
    var k=b.getAttribute("data-kp"),id=b.getAttribute("data-id");
    if(k==="go")switchTo(id);else if(k==="del")removeKid(id);
    else if(k==="add"){if(!hasMe()||confirm("要新增一位小朋友嗎？現在這位「"+profile.name+"」的進度會先存好，之後可以切換回來。"))addNew()}
  });
}
function renderParent(){
  if(!pcard)return;
  var s=load(),h='<div class="kids-list">';
  if(hasMe())h+='<div class="kid-row now">'+art(profile.pet.id)+'<span class="kid-name">'+kidLine({name:profile.name,grade:profile.grade,petId:profile.pet.id,lv:myLv()})+'</span><span class="kid-now">使用中</span></div>';
  s.kids.forEach(function(k){
    h+='<div class="kid-row">'+art(k.petId)+'<span class="kid-name">'+kidLine(k)+'</span><span class="kid-btns">'
      +'<button type="button" class="btn ghost" data-kp="go" data-id="'+esc(k.id)+'">切換</button>'
      +'<button type="button" class="btn ghost kid-del" data-kp="del" data-id="'+esc(k.id)+'">刪除</button></span></div>'});
  h+="</div>";
  if(!s.kids.length)h+='<p class="kids-empty">目前只有一位小朋友。按「新增一位小朋友」會先存好現在的進度，再回到開頭畫面建立新的；孩子也可以在小怪獸面板按「換小朋友」切換。</p>';
  h+='<button type="button" class="btn ghost kids-add" data-kp="add">'+iconSVG("name-tag","btn-ic")+'新增一位小朋友</button>'
    +'<p class="kids-note">進度碼、刪除帳號只對「使用中」的小朋友；家長密碼、護眼和行事曆設定大家共用。</p>';
  pcard.innerHTML=h;
}
function renderAll(){renderEntry();renderParent();if(!modal.classList.contains("hidden"))renderModal()}
window.renderKids=renderAll;
renderAll();
/* 建檔、換名字或換怪獸後更新 */
var gs=document.getElementById("gateStart");if(gs)gs.addEventListener("click",function(){setTimeout(renderAll,50)});
if(typeof renderPet==="function"){var _rp=renderPet;renderPet=function(){var r=_rp.apply(this,arguments);try{renderParent()}catch(e){}return r}}
})();
