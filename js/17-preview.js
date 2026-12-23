"use strict";
/* ═══ 預覽操作模式：不用填資料完整體驗，預設姊姊、年級可切換、不存進度 ═══ */
if(typeof $!=="function")window.$=function(id){return document.getElementById(id)};
if(typeof window.__previewMode==="undefined")window.__previewMode=false;
var previewToastAt=0;
function previewNote(){
  var now=Date.now();
  if(now-previewToastAt<4000)return;
  previewToastAt=now;
  pToast("預覽模式：體驗不會保存進度，正式開始後星星和錯題都會保存");
}
function pToast(m){if(typeof toast==="function")toast(m)}
/* 預覽不存進度：答題紀錄與怪獸獎勵都不寫入 */
if(typeof recordAnswer==="function"){
  var _previewRecordAnswer=recordAnswer;
  recordAnswer=function(q,right,source,grade,detail){
    if(window.__previewMode){previewNote();return}
    _previewRecordAnswer(q,right,source,grade,detail);
  };
}
if(window.award){
  var _previewAward=window.award;
  window.award=function(xp,coins,stars,label,quiet){
    if(window.__previewMode){if(label)previewNote();return}
    _previewAward(xp,coins,stars,label,quiet);
  };
}
function renderPreviewGrades(){
  var box=$("previewGrades");if(!box)return;
  box.innerHTML=[1,2,3,4,5,6].map(function(g){
    return '<button type="button" data-preview-grade="'+g+'"'+
      (g===currentGrade?' class="on" aria-pressed="true"':' aria-pressed="false"')+
      ' style="padding:8px 14px;min-height:44px;font-size:15px">'+g+' 年級</button>';
  }).join("");
  box.querySelectorAll("[data-preview-grade]").forEach(function(b){
    b.onclick=function(){
      var g=+b.getAttribute("data-preview-grade");
      if(typeof syncAllGrades==="function")syncAllGrades(g);
      profile.grade=g;
      $("heroSmall").textContent="預覽模式 · "+g+" 年級 · 姊姊陪你體驗";
      $("foxBubble").textContent="預覽模式：這是 "+g+" 年級的難度，各模式都點進去玩玩看！";
      renderPreviewGrades();
      pToast("已切換到 "+g+" 年級難度（預覽不保存）");
    };
  });
}
function hideEntryModal(){var m=$("entryModal");if(m)m.classList.add("hidden")}
var __lastEnterPreview=0;
function enterPreview(){
  var now=Date.now();
  if(now-__lastEnterPreview<800)return; /* inline＋listener 同一次點擊只執行一次 */
  __lastEnterPreview=now;
  hideEntryModal();
  var hasProfile=(typeof profile!=="undefined"&&profile);
  if(hasProfile&&profile.pet&&!window.__previewMode){
    /* 已正式建檔：直接回到站內，不進預覽 */
    $("gate").classList.add("hidden");
    document.body.classList.remove("gate-open");
    return;
  }
  window.__previewMode=true;
  document.body.classList.add("preview-on");
  var g=(window.__pendingGate&&window.__pendingGate.grade)||window.__previewGrade
    ||(typeof gateSel!=="undefined"&&gateSel.grade)
    ||(typeof currentGrade!=="undefined"&&currentGrade)||3;
  window.__previewGrade=g;
  if(hasProfile){
    profile.grade=g;
    profile.name="預覽小朋友";
    if(typeof PETS!=="undefined"&&PETS&&PETS[0])profile.pet=PETS[0]; /* 預設姊姊 */
  }
  $("gate").classList.add("hidden");
  document.body.classList.remove("gate-open");
  if(typeof syncAllGrades==="function")syncAllGrades(g);
  $("heroSmall").textContent="預覽模式 · "+g+" 年級 · 姊姊陪你體驗";
  $("foxBubble").textContent="嗨！我是姊姊，這是預覽模式，各模式都點進去玩玩看，喜歡再正式開始！";
  var heroPet=$("foxImg");
  if(heroPet){heroPet.title="點姊姊說話";
    heroPet.setAttribute("aria-label","陪學小怪獸姊姊，點一下聽打氣話")}
  $("petTag").innerHTML="預覽模式 · 陪學小怪獸 <b>姊姊</b>";
  if(hasProfile&&profile.pet&&profile.pet.desc)$("petDesc").textContent=profile.pet.desc;
  if(typeof syncLivePets==="function")syncLivePets();
  $("petWidget").classList.remove("hidden");
  if(typeof renderPet==="function")renderPet();
  $("guestBarText").textContent="預覽模式・姊姊陪你體驗，進度不會保存";
  $("guestBar").classList.remove("hidden");
  renderPreviewGrades();
  window.scrollTo({top:0,behavior:"smooth"});
  pToast("預覽模式開始：各模式都能試玩，年級可切換看難度");
}
function exitPreviewToFormal(){
  var g=currentGrade||3;
  window.__previewMode=false;
  document.body.classList.remove("preview-on");
  $("guestBar").classList.add("hidden");
  $("petWidget").classList.add("hidden");
  profile.name="";
  profile.pet=null;
  profile.grade=0;
  /* 預覽期間的闖關、每日挑戰、成績與口說紀錄不帶進正式進度 */
  stageProgress={};dailyDone={};speedBest={};
  LS.sessions=[];LS.days={};LS.contests=[];LS.answerLog=[];LS.monthly={};
  LS.speak={total:0,stars:0,done:{},learned:{}};
  openGate();
  gateSel.grade=g;gateSel.pet=null;
  buildGate();buildVersionSelects();gateCheck();
  $("gateName").value="";
  window.scrollTo({top:0,behavior:"smooth"});
  pToast("正式開始：填年級、名字（可後填）、選怪獸，進度就會保存");
}
var __lastFormalEntry=0;
function formalEntry(){
  var now=Date.now();
  if(now-__lastFormalEntry<800)return; /* inline＋listener 同一次點擊只執行一次 */
  __lastFormalEntry=now;
  hideEntryModal();
  if(window.__previewMode){exitPreviewToFormal();return}
  var gate=$("gate"),step=document.querySelector(".gate-step");
  if(gate&&step){
    var top=gate.scrollTop+step.getBoundingClientRect().top-gate.getBoundingClientRect().top-18;
    gate.scrollTo({top:Math.max(0,top),behavior:"smooth"});
    step.classList.add("entry-flash");
    setTimeout(function(){step.classList.remove("entry-flash")},1800);
  }
  /* 2026-12-23：不再跳提示條（會蓋住最下方的「開始學習」）；進站畫面標題已寫「選年級・寫名字・挑怪獸」 */
}
$("previewStart").addEventListener("click",enterPreview);
$("formalStart").addEventListener("click",formalEntry);
$("entryClose").addEventListener("click",formalEntry);
/* 預覽列「正式開始」取代舊建檔入口行為 */
$("guestBarJoin").onclick=function(){
  if(window.__previewMode)exitPreviewToFormal();
  else{
    $("guestBar").classList.add("hidden");
    openGate();
    gateSel.grade=currentGrade;buildGate();buildVersionSelects();gateCheck();
  }
};
$("gateStart").addEventListener("click",function(){
  hideEntryModal();
  window.__previewMode=false;
  document.body.classList.remove("preview-on");
  $("guestBar").classList.add("hidden");
});
/* 預覽時不產生進度碼，避免把預覽狀態存下來 */
document.addEventListener("click",function(e){
  if(window.__previewMode&&e.target&&e.target.closest&&e.target.closest("#makeCode")){
    e.preventDefault();e.stopImmediatePropagation();
    pToast("預覽模式不保存進度；正式開始建檔後就能產生進度碼");
  }
},true);
window.__enterPreview=enterPreview;
window.__formalEntry=formalEntry;
window.__previewGradeApply=function(g){
  if(typeof syncAllGrades==="function")syncAllGrades(g);
  if(typeof profile!=="undefined"&&profile)profile.grade=g;
  var hs=$("heroSmall");if(hs)hs.textContent="預覽模式 · "+g+" 年級 · 姊姊陪你體驗";
  var fb=$("foxBubble");if(fb)fb.textContent="預覽模式：這是 "+g+" 年級的難度，各模式都點進去玩玩看！";
  renderPreviewGrades();
};
/* 主程式就緒：接手首屏入口，並執行載入期間先點下的選擇 */
window.__entryReady=true;
if(typeof profile!=="undefined"&&profile.pet&&$("gate").classList.contains("hidden"))hideEntryModal();
$("previewStart").textContent="預覽體驗";
$("formalStart").textContent="正式開始";
if(window.__pendingEntry==="preview"){window.__pendingEntry="";__lastEnterPreview=0;enterPreview()}
else if(window.__pendingEntry==="formal"){window.__pendingEntry="";__lastFormalEntry=0;formalEntry()}
if(window.__pendingTrial){window.__pendingTrial=false;
  var tb=$("guestBarTrial");if(tb)tb.textContent="試玩 3 題";
  if(typeof openTrial==="function")openTrial()}
