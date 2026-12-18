"use strict";
/* ═══════════ 護眼時間設定（家長後台）＋休息鎖定 ═══════════
   玩 N 分鐘 → 前台全屏鎖住休息 M 分鐘，跳休息安全提醒倒數，
   結束自動解鎖；家長可用家長密碼提前解鎖。設定併入進度碼，
   計時狀態存這台裝置，重新整理不會歸零。取代舊版固定 20 分鐘提醒。 */
var EYE_KEY="monsterAcademyEyeCare";
var EYE_TIPS=["看看遠方，讓眼睛放鬆","眨眨眼睛，眼睛不乾乾","站起來伸展一下身體","喝口水，活動活動"];
function eyeClamp(v,lo,hi,def){
  var n=Math.round(Number(v));
  if(!isFinite(n))n=def;
  return Math.min(hi,Math.max(lo,n));
}
function eyeNormCfg(c){
  c=c&&typeof c==="object"?c:{};
  return{enabled:c.enabled!==false,
    playMin:eyeClamp(c.playMin,5,60,20),
    restMin:eyeClamp(c.restMin,1,30,5)};
}
LS.eyeCare=eyeNormCfg(LS.eyeCare);
/* eyeState：phase 為 play／rest；playSec 本輪已玩秒數；restEndsAt 休息結束時間 */
var eyeState={phase:"play",playSec:0,restEndsAt:0,restTotalSec:0,updatedAt:Date.now()};
var eyeLocked=false,eyeTipIdx=-1,eyeLastTick=Date.now(),eyeSaveCounter=0;

function eyeLoad(){
  try{
    var raw=localStorage.getItem(EYE_KEY);if(!raw)return;
    var d=JSON.parse(raw);if(!d||typeof d!=="object")return;
    if(d.cfg)LS.eyeCare=eyeNormCfg(d.cfg);
    eyeState.phase=d.phase==="rest"?"rest":"play";
    eyeState.playSec=Math.max(0,Number(d.playSec)||0);
    eyeState.restEndsAt=Number(d.restEndsAt)||0;
    eyeState.restTotalSec=Math.max(0,Number(d.restTotalSec)||0);
    eyeState.updatedAt=Number(d.updatedAt)||Date.now();
  }catch(e){}
}
function eyeSave(){
  eyeState.updatedAt=Date.now();
  try{localStorage.setItem(EYE_KEY,JSON.stringify({
    cfg:LS.eyeCare,phase:eyeState.phase,playSec:Math.floor(eyeState.playSec),
    restEndsAt:eyeState.restEndsAt,restTotalSec:eyeState.restTotalSec,
    updatedAt:eyeState.updatedAt}))}catch(e){}
}
function eyeBusy(){
  /* 計時比賽／競賽模擬進行中不中途鎖定，等這一回合結束 */
  return (typeof speedTimer!=="undefined"&&!!speedTimer)||!!window.__timedPlaying;
}
function eyeGateOpen(){
  var g=$("gate");
  return document.body.classList.contains("gate-open")||(g&&!g.classList.contains("hidden"));
}
function eyeFmtClock(sec){
  sec=Math.max(0,Math.ceil(sec));
  var m=Math.floor(sec/60),s=sec%60;
  return m+":"+(s<10?"0":"")+s;
}
function eyeFmtMin(sec){
  sec=Math.max(0,Math.floor(sec));
  var m=Math.floor(sec/60),s=sec%60;
  if(m<=0)return s+" 秒";
  return m+" 分"+(s?" "+s+" 秒":"");
}
var eyeAudioCtx=null;
function eyeChime(){
  try{
    var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    if(!eyeAudioCtx)eyeAudioCtx=new AC();
    if(eyeAudioCtx.state==="suspended")eyeAudioCtx.resume();
    var t=eyeAudioCtx.currentTime;
    [659.25,523.25].forEach(function(freq,i){
      var o=eyeAudioCtx.createOscillator(),g=eyeAudioCtx.createGain();
      o.type="sine";o.frequency.value=freq;
      g.gain.setValueAtTime(0.0001,t+i*0.22);
      g.gain.exponentialRampToValueAtTime(0.12,t+i*0.22+0.03);
      g.gain.exponentialRampToValueAtTime(0.0001,t+i*0.22+0.5);
      o.connect(g);g.connect(eyeAudioCtx.destination);
      o.start(t+i*0.22);o.stop(t+i*0.22+0.55);
    });
  }catch(e){}
}
function eyeRenderPet(){
  var box=$("eyePet");if(!box)return;
  var zzz='<span class="eye-zzz" aria-hidden="true">Z z z</span>';
  if(typeof profile!=="undefined"&&profile.pet&&typeof petStageHTML==="function"){
    var lv=1;try{lv=currentPetLevel()}catch(e){}
    box.innerHTML=zzz+petStageHTML(profile.pet.id,"happy",lv);
    box.setAttribute("aria-label","休息中的"+(profile.pet.alt||"小怪獸"));
  }else{
    box.innerHTML=zzz+'<svg viewBox="0 0 64 64" style="width:96px;height:96px;display:block;margin:10px auto" aria-hidden="true" focusable="false"><use href="#ic-eye"/></svg>';
    box.setAttribute("aria-label","休息中的小怪獸");
  }
}
function eyeShowLock(){
  var el=$("eyeRest");if(!el)return;
  eyeLocked=true;eyeTipIdx=-1;
  eyeRenderPet();
  $("eyeDesc").textContent="你已經玩了 "+LS.eyeCare.playMin+" 分鐘，先讓眼睛休息 "+
    LS.eyeCare.restMin+" 分鐘。倒數結束就會自動打開，怪獸會在這裡等你。";
  $("eyeParentMsg").textContent="";
  $("eyeParentCode").value="";
  $("eyeParentZone").classList.toggle("hidden",!LS.parentCodeHash);
  el.classList.remove("hidden");
  document.body.classList.add("eye-locked");
  eyeUpdateLockUI();
  var card=el.querySelector(".eye-card");
  if(card){
    card.setAttribute("tabindex","-1");
    try{card.focus({preventScroll:true})}catch(e){card.focus()}
  }
}
function eyeHideLock(){
  eyeLocked=false;
  var el=$("eyeRest");if(el)el.classList.add("hidden");
  document.body.classList.remove("eye-locked");
}
function eyeStartRest(){
  eyeState.phase="rest";
  eyeState.restTotalSec=LS.eyeCare.restMin*60;
  eyeState.restEndsAt=Date.now()+eyeState.restTotalSec*1000;
  eyeState.playSec=0;
  eyeSave();eyeShowLock();eyeRenderStatus();eyeChime();
}
function eyeEndRest(byParent){
  eyeState.phase="play";eyeState.playSec=0;
  eyeState.restEndsAt=0;eyeState.restTotalSec=0;
  eyeSave();eyeHideLock();eyeRenderStatus();
  toast(byParent?"家長已提前解鎖，休息結束":"休息時間結束，眼睛亮晶晶，繼續學習！");
  if(!byParent)eyeChime();
}
function eyeUpdateLockUI(){
  var left=Math.max(0,(eyeState.restEndsAt-Date.now())/1000);
  $("eyeCount").textContent=eyeFmtClock(left);
  var total=eyeState.restTotalSec||LS.eyeCare.restMin*60;
  var pct=total?Math.min(100,Math.max(0,(1-left/total)*100)):100;
  $("eyeBarFill").style.width=pct+"%";
  var idx=Math.floor(Math.max(0,total-left)/10)%EYE_TIPS.length;
  if(idx!==eyeTipIdx){
    eyeTipIdx=idx;
    $("eyeTip").textContent=EYE_TIPS[idx];
    var chips=$("eyeSteps").children;
    for(var i=0;i<chips.length;i++)chips[i].classList.toggle("on",i===idx);
  }
}
function eyeTick(){
  var now=Date.now();
  var dt=Math.min(5,Math.max(0,(now-eyeLastTick)/1000));
  eyeLastTick=now;
  if(!LS.eyeCare.enabled){
    if(eyeLocked){
      eyeState.phase="play";eyeState.playSec=0;eyeState.restEndsAt=0;
      eyeSave();eyeHideLock();
    }
    eyeRenderStatus();
    return;
  }
  if(eyeState.phase==="rest"){
    if(now>=eyeState.restEndsAt){eyeEndRest(false);return}
    if(!eyeLocked)eyeShowLock();
    else eyeUpdateLockUI();
    eyeRenderStatus();
    return;
  }
  /* 玩耍計時：畫面打開、過了選年級門才累積 */
  if(!document.hidden&&!eyeGateOpen()){
    eyeState.playSec+=dt;
    if(++eyeSaveCounter>=5){eyeSaveCounter=0;eyeSave()}
    if(eyeState.playSec>=LS.eyeCare.playMin*60&&!eyeBusy()){
      eyeStartRest();return;
    }
  }
  eyeRenderStatus();
}
setInterval(eyeTick,1000);
document.addEventListener("visibilitychange",function(){
  if(document.hidden)eyeSave();else eyeTick(); /* 回到畫面立刻刷新倒數／解鎖 */
});
window.addEventListener("pagehide",eyeSave);
window.addEventListener("focus",eyeTick);
/* 鎖定期間鍵盤不能操作到後面的畫面，Tab 焦點留在鎖定卡片內 */
document.addEventListener("keydown",function(e){
  if(!eyeLocked)return;
  var el=$("eyeRest");if(!el)return;
  if(el.contains(e.target)){
    if(e.key==="Tab"){
      var list=[];
      el.querySelectorAll("input,button").forEach(function(x){
        if(!x.disabled&&x.getClientRects().length)list.push(x);
      });
      if(!list.length){e.preventDefault();return}
      var first=list[0],last=list[list.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    }
    return;
  }
  e.preventDefault();e.stopPropagation();
},true);

/* ── 家長後台護眼設定表單 ── */
function eyeSyncFormDisabled(){
  var off=!$("eyeEnabled").checked;
  ["eyePlayRange","eyePlayMin","eyeRestRange","eyeRestMin","eyeRestNow"]
    .forEach(function(id){$(id).disabled=off});
}
function eyeRenderForm(){
  if(!$("eyeEnabled"))return;
  $("eyeEnabled").checked=!!LS.eyeCare.enabled;
  $("eyePlayRange").value=LS.eyeCare.playMin;
  $("eyePlayMin").value=LS.eyeCare.playMin;
  $("eyeRestRange").value=LS.eyeCare.restMin;
  $("eyeRestMin").value=LS.eyeCare.restMin;
  eyeSyncFormDisabled();
}
function eyeRenderStatus(){
  var el=$("eyeStatus");if(!el)return;
  var text;
  if(!LS.eyeCare.enabled)text="已關閉，不會鎖定休息";
  else if(eyeState.phase==="rest")
    text="休息中，還剩 "+eyeFmtClock((eyeState.restEndsAt-Date.now())/1000);
  else{
    var left=LS.eyeCare.playMin*60-eyeState.playSec;
    text=left<=0?"這一回合結束後開始休息"
      :"已玩 "+eyeFmtMin(eyeState.playSec)+"，還剩 "+eyeFmtMin(left)+" 休息";
  }
  if(el.textContent!==text)el.textContent=text;
}
function eyeApplyForm(){
  LS.eyeCare={enabled:$("eyeEnabled").checked,
    playMin:eyeClamp($("eyePlayMin").value,5,60,20),
    restMin:eyeClamp($("eyeRestMin").value,1,30,5)};
  eyeRenderForm();
  return LS.eyeCare;
}
function eyeBindPair(rangeId,numId,lo,hi,def){
  var r=$(rangeId),n=$(numId);if(!r||!n)return;
  r.addEventListener("input",function(){n.value=r.value});
  n.addEventListener("input",function(){r.value=eyeClamp(n.value,lo,hi,def)});
  n.addEventListener("change",function(){
    n.value=eyeClamp(n.value,lo,hi,def);r.value=n.value;
  });
}
eyeBindPair("eyePlayRange","eyePlayMin",5,60,20);
eyeBindPair("eyeRestRange","eyeRestMin",1,30,5);
$("eyeEnabled").addEventListener("change",eyeSyncFormDisabled);
$("eyeSave").onclick=function(){
  var cfg=eyeApplyForm();
  eyeState.phase="play";eyeState.playSec=0;
  eyeState.restEndsAt=0;eyeState.restTotalSec=0;
  eyeSave();eyeHideLock();eyeRenderStatus();
  $("eyeFormMsg").textContent=cfg.enabled
    ?"已儲存：玩 "+cfg.playMin+" 分鐘、休息 "+cfg.restMin+" 分鐘，計時從現在重新開始。"
    :"已儲存：護眼休息鎖定已關閉，孩子可以連續使用。";
  toast("護眼設定已儲存");
};
$("eyeRestNow").onclick=function(){
  var cfg=eyeApplyForm();
  if(!cfg.enabled){
    $("eyeFormMsg").textContent="護眼休息鎖定目前是關閉的，先啟用並儲存，再開始休息。";
    return;
  }
  eyeSave();
  $("eyeFormMsg").textContent="已用目前設定開始休息：休息 "+cfg.restMin+" 分鐘，倒數結束自動解鎖。";
  eyeStartRest();
};
$("eyeResetTimer").onclick=function(){
  eyeState.phase="play";eyeState.playSec=0;
  eyeState.restEndsAt=0;eyeState.restTotalSec=0;
  eyeSave();eyeHideLock();eyeRenderStatus();
  $("eyeFormMsg").textContent="計時已重新開始。";
  toast("護眼計時已重新開始");
};

/* ── 鎖定畫面：家長密碼提前解鎖 ── */
function eyeTryParentUnlock(){
  var code=$("eyeParentCode").value.trim();
  if(typeof parentCodeMatches==="function"&&parentCodeMatches(code)){
    $("eyeParentCode").value="";
    parentUnlocked=true; /* 家長已驗證，家長專區一併解鎖 */
    if(typeof renderAdminLock==="function")renderAdminLock();
    eyeEndRest(true);
  }else{
    $("eyeParentMsg").textContent="家長密碼不正確，再試一次。";
    $("eyeParentCode").select();
  }
}
$("eyeParentUnlock").onclick=eyeTryParentUnlock;
$("eyeParentCode").addEventListener("keydown",function(e){
  if(e.key==="Enter"){e.preventDefault();eyeTryParentUnlock()}
});
$("gateStart").addEventListener("click",function(){
  if(eyeLocked)eyeRenderPet();
  eyeRenderStatus();
});

/* ── 併入家長專區解鎖渲染與進度碼 ── */
var _eyeRenderAdminLock=renderAdminLock;
renderAdminLock=function(){
  _eyeRenderAdminLock();
  eyeRenderForm();eyeRenderStatus();
};
var _eyeEncodeProgress=encodeProgress;
encodeProgress=function(){
  var data=decodeProgress(_eyeEncodeProgress());
  data.eyeCare=eyeNormCfg(LS.eyeCare);
  return encodeRawProgress(data);
};
var _eyeRestoreProgress=restoreProgress;
restoreProgress=function(code){
  var data=null;
  try{data=decodeProgress(code)}catch(e){}
  _eyeRestoreProgress(code);
  /* 開頁自動還原時不動計時，否則重新整理就能跳過休息 */
  if(data&&data.eyeCare&&!window.__autoRestoring){
    LS.eyeCare=eyeNormCfg(data.eyeCare);
    eyeState.phase="play";eyeState.playSec=0;
    eyeState.restEndsAt=0;eyeState.restTotalSec=0;
    eyeSave();eyeHideLock();eyeRenderForm();eyeRenderStatus();
  }
};

/* ── 初始化：接續上次計時（重新整理不歸零）── */
(function eyeInit(){
  eyeLoad();
  var now=Date.now();
  if(!LS.eyeCare.enabled){
    eyeState.phase="play";eyeState.playSec=0;eyeState.restEndsAt=0;
  }else if(eyeState.phase==="rest"){
    if(now>=eyeState.restEndsAt){
      eyeState.phase="play";eyeState.playSec=0;eyeState.restEndsAt=0;
    }
    /* 還在休息：eyeTick 會立刻跳出鎖定畫面接續倒數 */
  }else if(now-eyeState.updatedAt>=LS.eyeCare.restMin*60000){
    /* 離開的時間已超過休息分鐘數，視同休息過了，重新計時 */
    eyeState.playSec=0;
  }
  eyeSave();
  eyeRenderForm();eyeRenderStatus();
  eyeTick();
})();
