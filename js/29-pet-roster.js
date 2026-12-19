"use strict";
/* ═══════════ 我的怪獸們：滿級 Lv.30 與領養新怪獸（2026-12-19）═══════════
   - 等級最高 Lv.30，經驗值停在滿級。
   - 每隻培養過的怪獸各自記經驗值：petState.roster = { 怪獸id: 經驗值 }，
     目前陪學的那隻以 petState.xp 為準，換怪獸時互相交換。舊存檔只有目前這隻。
   - 目前的怪獸到 Lv.30，才能花 500 顆星星領養一隻新怪獸（含自己設計），從 Lv.1 重新培養。
   - 已經有怪獸的小朋友，進站畫面只能選培養過的怪獸；沒領養的顯示鎖定。
   星星、金幣、商店配件全部怪獸共用。 */
(function(){
if(typeof petState==="undefined"||typeof levelInfo!=="function")return;
var MAX_LV=30,PRICE=500,XP_MAX=xpForLevel(MAX_LV);
window.PET_MAX_LV=MAX_LV;

/* ── 等級上限 ── */
var _levelInfo=levelInfo;
levelInfo=function(xp){
  if(xp>=XP_MAX){var r=_levelInfo(XP_MAX);r.into=r.need;r.max=true;return r}
  return _levelInfo(xp);
};
function clampXp(){if(petState.xp>XP_MAX)petState.xp=XP_MAX}

/* ── 名冊 ── */
function roster(){
  if(!petState.roster||typeof petState.roster!=="object")petState.roster={};
  if(profile.pet&&!(profile.pet.id in petState.roster))petState.roster[profile.pet.id]=petState.xp;
  if(profile.pet)petState.roster[profile.pet.id]=petState.xp;
  Object.keys(petState.roster).forEach(function(k){if(petState.roster[k]>XP_MAX)petState.roster[k]=XP_MAX});
  return petState.roster;
}
function owned(id){return Object.prototype.hasOwnProperty.call(roster(),id)}
function petById(id){for(var i=0;i<PETS.length;i++)if(PETS[i].id===id)return PETS[i];return null}
function lvOf(id){return levelInfo(profile.pet&&profile.pet.id===id?petState.xp:(roster()[id]||0)).level}
function isMax(){return levelInfo(petState.xp).level>=MAX_LV}
function settle(){clampXp();if(profile.pet)roster()}
settle();

var _award=window.award;
if(_award)window.award=function(){
  var r=_award.apply(this,arguments);
  if(petState.xp>XP_MAX){petState.xp=XP_MAX;renderPet()}
  if(profile.pet)roster();
  return r;
};
var _restore=restoreProgress;
restoreProgress=function(code){
  var r=_restore.apply(this,arguments);settle();renderPet();return r;
};

/* ── 換成另一隻已培養的怪獸：沿用進站流程，把全站的名字、圖都換掉 ── */
function switchTo(p){
  if(!p||!profile.pet||p.id===profile.pet.id)return;
  openGate();
  gateSel.pet=p;
  $("gateStart").click();
}
/* 進站畫面「開始」：換怪獸時交換經驗值；沒培養過的不能直接換 */
document.addEventListener("click",function(e){
  var b=e.target&&e.target.closest&&e.target.closest("#gateStart");
  if(!b||b.disabled||!gateSel.pet)return;
  if(!profile.pet){petState.roster={};return} /* 第一次建檔：從選的這隻開始（清掉預覽留下的） */
  var from=profile.pet.id,to=gateSel.pet.id;
  if(from===to)return;
  var r=roster();
  if(!owned(to)){
    e.preventDefault();e.stopImmediatePropagation();
    toast("「"+gateSel.pet.name+"」還沒領養。目前的怪獸練到 Lv.30，就能用 ★"+PRICE+" 領養！");
    return;
  }
  r[from]=petState.xp;
  petState.xp=r[to]||0;
},true);

/* ── 進站畫面：已經有怪獸時，沒培養過的怪獸鎖起來 ── */
var _buildGate=buildGate;
buildGate=function(){
  _buildGate.apply(this,arguments);
  if(!profile.pet)return; /* 第一次建檔：隨便選 */
  var btns=$("gatePets").querySelectorAll(".pet-opt");
  PETS.forEach(function(p,i){
    var b=btns[i];if(!b)return;
    if(owned(p.id)){
      if(p.id!==profile.pet.id){
        var art=b.querySelector(".pet-art");
        if(art)art.outerHTML=petStageHTML(p.id,gateSel.pet&&gateSel.pet.id===p.id?"happy":"idle",lvOf(p.id));
      }
      var tag=document.createElement("em");tag.className="pet-lv-tag";tag.textContent="Lv."+lvOf(p.id);
      b.appendChild(tag);
    }else{
      b.classList.add("pet-locked");
      b.setAttribute("aria-disabled","true");
      var lk=document.createElement("em");lk.className="pet-lock-tag";lk.textContent="★"+PRICE+" 領養";
      b.appendChild(lk);
      b.onclick=function(){
        toast(isMax()?"到小怪獸面板的「我的怪獸們」，用 ★"+PRICE+" 領養"+p.name+"！"
          :"目前的怪獸練到 Lv.30，就能用 ★"+PRICE+" 領養"+p.name+"！");
      };
    }
  });
  var d=$("designOpenGate");
  if(d)d.classList.toggle("pet-locked",!owned("custom"));
};
/* 自己設計的怪獸：還沒領養時不能直接從進站畫面設計（領養流程會打開設計器） */
var adoptingCustom=false;
document.addEventListener("click",function(e){
  var b=e.target&&e.target.closest&&e.target.closest("#designOpenGate");
  if(!b||!profile.pet||owned("custom")||adoptingCustom)return;
  e.preventDefault();e.stopImmediatePropagation();
  toast(isMax()?"到小怪獸面板的「我的怪獸們」，用 ★"+PRICE+" 領養並設計新怪獸！"
    :"目前的怪獸練到 Lv.30，就能用 ★"+PRICE+" 領養一隻自己設計的怪獸！");
},true);
/* 設計器存檔：領養中就扣星星、從 Lv.1 開始；已經培養過的自訂怪獸換過去時交換經驗值 */
var designFrom=null;
document.addEventListener("click",function(e){
  var b=e.target&&e.target.closest&&e.target.closest("#designSave");
  if(!b)return;
  designFrom=profile.pet?profile.pet.id:null;
  var adopting=adoptingCustom;
  setTimeout(function(){
    if(!profile.pet||!designFrom||profile.pet.id!=="custom"||designFrom==="custom"){adoptingCustom=false;roster();renderPet();return}
    var r=petState.roster||{};
    r[designFrom]=petState.xp;
    if(adopting){
      petState.stars-=PRICE;
      r.custom=0;petState.xp=0;
      celebrate(petById("custom"));
    }else petState.xp=r.custom||0;
    adoptingCustom=false;
    renderPet();
    document.querySelectorAll("[data-pet-live]").forEach(function(el){el.dataset.petId="";el.dataset.petLevel=""});
    if(typeof syncLivePets==="function")syncLivePets();
    if(typeof refreshPetArt==="function")refreshPetArt();
    render();
  },0);
},true);
var dc=$("designClose");
if(dc)dc.addEventListener("click",function(){adoptingCustom=false});

/* ── 領養 ── */
function adopt(p){
  if(!p||owned(p.id))return;
  if(!isMax()){toast("目前的怪獸練到 Lv.30 才能領養新怪獸");return}
  if(petState.stars<PRICE){toast("星星還不夠，還差 "+(PRICE-petState.stars)+" 顆");return}
  if(p.id==="custom"){
    if(!window.confirm("要花 ★"+PRICE+" 領養一隻自己設計的怪獸嗎？\n設計好按「存成我的怪獸」就完成領養，從 Lv.1 開始培養。"))return;
    adoptingCustom=true;close();
    if(typeof openDesigner==="function")openDesigner();
    return;
  }
  if(!window.confirm("要花 ★"+PRICE+" 領養「"+p.name+"」嗎？\n"+profile.pet.name+"會留在「我的怪獸們」，隨時可以換回來。"+p.name+"從 Lv.1 開始培養。"))return;
  petState.stars-=PRICE;
  roster()[p.id]=0;
  close();
  switchTo(p);
  celebrate(p);
}
function celebrate(p){
  if(window.confetti)confetti();
  toast("歡迎新夥伴「"+(p?p.name:"")+"」！從 Lv.1 開始一起學習吧！");
  if(window.setPetMood)setPetMood("celebrate",2600);
}

/* ── 「我的怪獸們」視窗 ── */
var modal=document.createElement("div");
modal.className="wr-modal roster-modal hidden";modal.id="petRoster";
modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");modal.setAttribute("aria-labelledby","rosterTitle");
document.body.appendChild(modal);
function render(){
  if(modal.classList.contains("hidden")||!profile.pet)return;
  var r=roster(),max=isMax(),info=levelInfo(petState.xp);
  var mine=PETS.filter(function(p){return owned(p.id)});
  var others=PETS.filter(function(p){return !owned(p.id)});
  function card(p,isOwned){
    var active=profile.pet.id===p.id,lv=isOwned?lvOf(p.id):1;
    var foot;
    if(active)foot='<span class="rs-now">陪學中</span>';
    else if(isOwned)foot='<button type="button" class="btn ghost" data-rs-switch="'+p.id+'">換牠陪我</button>';
    else foot='<button type="button" class="btn solid-o" data-rs-adopt="'+p.id+'"'+(max&&petState.stars>=PRICE?"":" disabled")+'>★'+PRICE+" 領養</button>";
    return '<div class="rs-card'+(active?" on":"")+(isOwned?"":" locked")+'">'
      +'<div class="rs-art">'+petStageHTML(p.id,active?"happy":"idle",lv)+"</div>"
      +"<b>"+esc(p.id==="custom"&&!isOwned?"自己設計一隻":p.name)+"</b>"
      +"<small>"+(isOwned?"Lv."+lv+(lv>=MAX_LV?" 滿級畢業":"")+"":esc(p.trait))+"</small>"+foot+"</div>";
  }
  var need=max?"":"<p class=\"rs-need\">"+esc(profile.pet.name)+"目前 Lv."+info.level+"，練到 <b>Lv."+MAX_LV+" 滿級</b>就能用 ★"+PRICE+" 領養新怪獸（還差 "+(XP_MAX-petState.xp)+" 經驗值）。</p>";
  var short=max&&petState.stars<PRICE?'<p class="rs-need">你有 ★'+petState.stars+"，還差 "+(PRICE-petState.stars)+" 顆星星就能領養。</p>":"";
  modal.innerHTML='<div class="wr-card">'
    +'<button type="button" class="wr-x" data-rs-close aria-label="關閉">×</button>'
    +'<h3 id="rosterTitle">我的怪獸們</h3>'
    +'<p class="wr-lead">每隻怪獸最高 Lv.'+MAX_LV+'。滿級後可以用 ★'+PRICE+' 領養新怪獸，從 Lv.1 重新培養；培養過的怪獸都會留在這裡，隨時換回來。星星、金幣和裝扮大家共用。</p>'
    +'<h4 class="rs-h">培養過的怪獸</h4><div class="rs-grid">'+mine.map(function(p){return card(p,true)}).join("")+"</div>"
    +(others.length?'<h4 class="rs-h">可以領養的怪獸</h4>'+need+short+'<div class="rs-grid">'+others.map(function(p){return card(p,false)}).join("")+"</div>":'<p class="rs-need">全部怪獸都領養了，太厲害了！</p>')
    +"</div>";
}
function open(){
  modal.classList.remove("hidden");render();
  var c=modal.querySelector(".wr-card");if(c)c.scrollTop=0;
}
function close(){modal.classList.add("hidden")}
modal.addEventListener("click",function(e){
  if(e.target===modal||e.target.closest("[data-rs-close]")){close();return}
  var s=e.target.closest("[data-rs-switch]");
  if(s){var p=petById(s.getAttribute("data-rs-switch"));close();switchTo(p);if(p)toast("換成「"+p.name+"」陪你學習！");return}
  var a=e.target.closest("[data-rs-adopt]");
  if(a)adopt(petById(a.getAttribute("data-rs-adopt")));
});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!modal.classList.contains("hidden"))close()});
window.openPetRoster=open;

/* ── 小怪獸面板：按鈕、滿級說明 ── */
var panel=$("petPanel"),btn=null;
if(panel){
  btn=document.createElement("button");btn.type="button";btn.className="btn ghost";btn.id="ppRoster";
  var chg=$("ppChange");
  if(chg&&chg.parentNode===panel)panel.insertBefore(btn,chg);else panel.appendChild(btn);
  btn.addEventListener("click",function(){panel.classList.add("hidden");open()});
}
var _renderPet=renderPet;
renderPet=function(){
  _renderPet.apply(this,arguments);
  if(!profile.pet)return;
  var info=levelInfo(petState.xp);
  if(btn)btn.innerHTML='<span class="btn-ic" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false"><use href="#ic-paw"/></svg></span><span>我的怪獸們<br><small>'
    +(info.level>=MAX_LV?"滿級了！★"+PRICE+" 領養新怪獸":"Lv."+MAX_LV+" 滿級後可領養新怪獸")+"</small></span>";
  var t=$("ppXpText"),n=$("evoNext");
  if(info.level>=MAX_LV){
    $("pillLevel").textContent="Lv."+MAX_LV+" 滿級";
    $("ppTitle").textContent="Lv."+MAX_LV+" 滿級 "+info.title;
    if(t)t.textContent="已經滿級 Lv."+MAX_LV+"！可以到「我的怪獸們」用 ★"+PRICE+" 領養新怪獸，重新培養。"+(petState.fed?" · 已餵點心 "+petState.fed+" 次":"");
    if(n)n.innerHTML='<div class="evo-next-art">'+petStageHTML(profile.pet.id,"celebrate",info.level)+"</div>"
      +"<p><b>滿級畢業！</b>"+esc(profile.pet.name)+"已經是 Lv."+MAX_LV+" 學院守護者。到「我的怪獸們」領養新夥伴，一起從頭培養吧！</p>";
  }else if(info.stage>=EVO_STAGES.length-1){
    if(t)t.textContent=t.textContent.replace(" · 已經是最終型態！"," · 最終型態，距離 Lv."+MAX_LV+" 滿級還差 "+(XP_MAX-petState.xp)+" 經驗值");
    if(n)n.innerHTML='<div class="evo-next-art">'+petStageHTML(profile.pet.id,"celebrate",info.level)+"</div>"
      +"<p><b>學院守護者</b>是最終型態！繼續練到 <b>Lv."+MAX_LV+" 滿級</b>，就能用 ★"+PRICE+" 領養新怪獸。</p>";
  }
  render();
};
renderPet();
})();
