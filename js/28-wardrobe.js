"use strict";
/* ═══════════ 怪獸衣櫥（2026-12-19）═══════════
   小怪獸面板的「怪獸衣櫥」：一個小房間，架子上擺著星星商店買過的東西，
   點一下穿上、再點一下卸下。商店只賣還沒買的；換裝都在這裡。
   狀態沿用 plusState().shop（owned／equipped），不新增存檔欄位。 */
(function(){
if(typeof plusState!=="function"||typeof SHOP_ITEMS==="undefined")return;
var SLOTS=[["head","帽子架"],["face","臉上小物"],["body","衣服和披風"],["fun","搞怪零件"],["pal","小夥伴"],["fest","節慶套裝"]];
var ROOM_ART='<svg class="wr-deco" viewBox="0 0 360 150" preserveAspectRatio="xMidYMin meet" aria-hidden="true" focusable="false">'
 +'<path d="M0 14 Q45 34 90 14 Q135 34 180 14 Q225 34 270 14 Q315 34 360 14" stroke="#c98c55" stroke-width="2.5" fill="none"/>'
 +[22,67,112,157,202,247,292,337].map(function(x,i){
   var c=["#e07a4f","#f0b84a","#6fb7a0","#7fb6d9"][i%4];
   return '<path d="M'+(x-9)+' '+(18+(i%2?3:6))+' L'+(x+9)+' '+(18+(i%2?3:6))+' L'+x+' '+(38+(i%2?3:6))+'Z" fill="'+c+'" stroke="#3a3630" stroke-width="2" stroke-linejoin="round"/>';
 }).join("")
 +'<g transform="translate(22 50)"><rect width="62" height="58" rx="8" fill="#bfe3f2" stroke="#3a3630" stroke-width="3"/>'
 +'<path d="M31 0 V58 M0 29 H62" stroke="#3a3630" stroke-width="3"/>'
 +'<path d="M14 12 l2 4 4.4.6 -3.2 3 .8 4.4 -4 -2.1 -4 2.1 .8 -4.4 -3.2 -3 4.4 -.6Z" fill="#f0b84a"/>'
 +'<circle cx="47" cy="44" r="6" fill="#fff8e0" stroke="#3a3630" stroke-width="2"/></g>'
 +'<g transform="translate(286 54)"><rect width="50" height="62" rx="5" fill="#fff8ec" stroke="#3a3630" stroke-width="3"/>'
 +'<path d="M25 14 l4.5 9.2 10.1 1.4 -7.3 7.1 1.7 10 -9 -4.8 -9 4.8 1.7 -10 -7.3 -7.1 10.1 -1.4Z" fill="#e07a4f" stroke="#3a3630" stroke-width="2" stroke-linejoin="round"/>'
 +'<path d="M12 52 H38" stroke="#c98c55" stroke-width="3" stroke-linecap="round"/></g></svg>';
function eqNow(){return plusState().shop.equipped}
function ownedItems(){
 var p=plusState();
 var list=p.shop.owned.map(shopItem).filter(Boolean);
 var free=typeof window.__festFreeItem==="function"?window.__festFreeItem():null;
 if(free&&p.shop.owned.indexOf(free.id)<0)list.push(free); /* 節慶期間免費出現在衣櫥 */
 return list;
}
function isFreeFest(it){
 return !!(it&&it.fest&&window.__festAccessory===it.fest&&plusState().shop.owned.indexOf(it.id)<0);
}
var modal=document.createElement("div");
modal.className="wr-modal hidden";modal.id="wardrobe";
modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");modal.setAttribute("aria-labelledby","wrTitle");
document.body.appendChild(modal);
function render(){
 var p=plusState(),pet=plusPet(),eq=eqNow(),items=ownedItems();
 var names=Object.keys(eq).map(function(k){var it=shopItem(eq[k]);return it?it.name:""}).filter(Boolean);
 var shelves=SLOTS.map(function(s){
  var list=items.filter(function(it){return it.slot===s[0]});
  if(!list.length)return "";
  return '<div class="wr-shelf"><h4>'+s[1]+'<small>'+list.length+' 件</small></h4><div class="wr-items">'
   +list.map(function(it){
    var on=eq[it.slot]===it.id;
    return '<button type="button" class="wr-item'+(on?" on":"")+'" data-wr="'+it.id+'" aria-pressed="'+on+'">'
     +'<span class="wr-ic">'+shopIcon(it)+'</span><b>'+esc(it.name)+'</b>'
     +(on?'<span class="wr-tag">穿著中</span>':(isFreeFest(it)?'<span class="wr-tag">節慶免費</span>':""))+'</button>';
   }).join("")+'</div></div>';
 }).join("");
 modal.innerHTML='<div class="wr-card">'
  +'<button type="button" class="wr-x" data-wr-close aria-label="關閉衣櫥">×</button>'
  +'<h3 id="wrTitle">'+esc(pet.name)+'的衣櫥</h3>'
  +'<div class="wr-room">'+ROOM_ART
  +'<div class="wr-pet">'+petStageHTML(pet.id,"happy",currentPetLevel())+'</div><span class="wr-rug" aria-hidden="true"></span></div>'
  +(items.length?'<p class="wr-now">'+(names.length?"現在穿著："+esc(names.join("、")):"現在沒穿配件")+'</p>':"")
  +(items.length
   ?'<p class="wr-lead">點一下穿上，再點一下卸下。</p><div class="wr-closet">'+shelves+'</div>'
   :'<p class="wr-empty">衣櫥還空空的～<br>去星星商店試穿看看，買下的東西都會收在這裡！節慶期間套裝會免費出現在這裡喔。</p>')
  +'<div class="wr-acts">'
  +(names.length?'<button type="button" class="btn ghost" id="wrOff">全部卸下</button>':"")
  +'<button type="button" class="btn solid-o" id="wrShop">去星星商店逛逛</button></div></div>';
}
function open(){
 render();modal.classList.remove("hidden");
 var c=modal.querySelector(".wr-card");if(c)c.scrollTop=0;
 var x=modal.querySelector(".wr-x");if(x)x.focus({preventScroll:true});
}
function close(){modal.classList.add("hidden")}
function changed(){
 refreshPetArt();
 if(typeof renderShop==="function")renderShop();
 render();
}
modal.addEventListener("click",function(e){
 if(e.target===modal||e.target.closest("[data-wr-close]")){close();return}
 var b=e.target.closest("[data-wr]");
 if(b){
  var it=shopItem(b.getAttribute("data-wr")),eq=eqNow();if(!it)return;
  var keep=modal.querySelector(".wr-card").scrollTop;
  if(eq[it.slot]===it.id){eq[it.slot]="";toast("卸下「"+it.name+"」")}
  else{eq[it.slot]=it.id;toast(plusPet().name+"穿上「"+it.name+"」了！")}
  changed();
  modal.querySelector(".wr-card").scrollTop=keep;
  return;
 }
 if(e.target.closest("#wrOff")){
  var q=eqNow();Object.keys(q).forEach(function(k){q[k]=""});
  changed();toast("配件全部卸下來了");return;
 }
 if(e.target.closest("#wrShop")){close();window.openShop?window.openShop():openPlusTab("world",true)}
});
document.addEventListener("keydown",function(e){
 if(e.key==="Escape"&&!modal.classList.contains("hidden"))close();
});
var btn=$("ppWardrobe");
if(btn)btn.addEventListener("click",function(){$("petPanel").classList.add("hidden");open()});
window.openWardrobe=open;
})();
