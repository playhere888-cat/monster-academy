"use strict";
/* ═══ 模式使用統計＋題庫年級載入守門（2026-12-21）═══
   統計只送「模式代號」到雲端聚合（日期×模式×次數），不送年級、名字、
   帳號或任何個人資料；後台 /admin「模式使用」看今日／7 日／累計，
   一兩週後判斷哪些玩法值得加強、哪些可以收掉。
   同時負責：換年級時載入該年級題庫分檔，開始作答前若還沒載好先等它。 */
(function(){
var API="https://monster-academy.playhere888.workers.dev";
var MODES={quiz:1,stage:1,daily:1,timed:1,speed:1,contest:1,sprint:1,micro:1,
  subject:1,knowledge:1,wrong:1,weak:1,teach:1,world:1,today:1,mastery:1};
var lastHit={},dayCounts=null;
function todayStr(){var d=new Date(Date.now()+8*3600000);return d.toISOString().slice(0,10)}
function hit(mode){
  if(!MODES[mode]||window.__previewMode)return;
  if(!/monster-academy\.onrender\.com$|\.github\.io$/.test(location.hostname))return;
  var now=Date.now();
  if(lastHit[mode]&&now-lastHit[mode]<2000)return; /* 連點只算一次 */
  lastHit[mode]=now;
  try{ /* 每台裝置每模式每天最多送 50 次，避免灌水也省免費額度 */
    if(!dayCounts)dayCounts=JSON.parse(localStorage.getItem("ma-mode-hit-day")||"null");
    if(!dayCounts||dayCounts.day!==todayStr())dayCounts={day:todayStr(),counts:{}};
    if((dayCounts.counts[mode]||0)>=50)return;
    dayCounts.counts[mode]=(dayCounts.counts[mode]||0)+1;
    localStorage.setItem("ma-mode-hit-day",JSON.stringify(dayCounts));
  }catch(e){}
  try{
    fetch(API+"/api/mode-hit",{method:"POST",keepalive:true,
      headers:{"Content-Type":"text/plain"},
      body:JSON.stringify({mode:mode})}).catch(function(){});
  }catch(e){}
}
window.__modeHit=hit;

/* ── 換年級：記住年級（下次開站 bootstrap 直接載對的）＋載入該年級題庫 ── */
if(typeof syncAllGrades==="function"){
  var _msSync=syncAllGrades;
  syncAllGrades=function(g){
    var r=_msSync.apply(this,arguments);
    try{localStorage.setItem("ma-bank-grade",String(g))}catch(e){}
    if(window.ensureBankGrade)ensureBankGrade(g).then(function(){
      try{if(typeof genWorksheet==="function")genWorksheet()}catch(e){}
    }).catch(function(){});
    return r;
  };
}
/* 開站先把目前年級題庫確保載入（bootstrap 已 defer 載入，這裡多半直接通過） */
if(window.ensureBankGrade)ensureBankGrade(window.__bankInitialGrade||3).catch(function(){});

/* ── 開始作答守門：題庫還沒載好就先等，載好自動接著開始 ── */
function gradeNow(){return (typeof currentGrade==="number"&&currentGrade)||window.__bankInitialGrade||3}
function guard(mode,fn,gradeFn){
  if(typeof fn!=="function")return fn;
  return function(){
    var self=this,args=arguments,g=gradeFn?gradeFn.apply(self,args):gradeNow();
    hit(mode);
    if(!window.ensureBankGrade||bankGradeReady(g))return fn.apply(self,args);
    if(typeof toast==="function")toast(g+" 年級題庫載入中，馬上就好…");
    return ensureBankGrade(g).then(function(){return fn.apply(self,args)})
      .catch(function(){if(typeof toast==="function")toast("題庫載入失敗，請檢查網路後再按一次")});
  };
}
function wrap(name,mode,gradeFn){
  if(typeof window[name]==="function")window[name]=guard(mode,window[name],gradeFn);
}
wrap("startQuiz","quiz",function(){return typeof quizGrade==="number"?quizGrade:gradeNow()});
wrap("startStage","stage",function(){return typeof chGrade==="number"?chGrade:gradeNow()});
wrap("startDaily","daily",function(){return typeof chGrade==="number"?chGrade:gradeNow()});
wrap("startDailyBonus","daily");
wrap("startSpeed","speed");
wrap("startContest","contest");
wrap("startExamMock","sprint");
wrap("startMicroLesson","micro",function(g){return +g||gradeNow()});
wrap("startWrongRetry","wrong");
wrap("startWeakPractice","weak");
wrap("startTeach","teach");
wrap("startWorldSeg","world");
wrap("startTodayMission","today");
if(window.__knowledgeMap&&typeof window.__knowledgeMap.startBoss==="function")
  window.__knowledgeMap.startBoss=guard("knowledge",window.__knowledgeMap.startBoss,function(g){return +g||gradeNow()});
if(window.__subjectPlay&&typeof window.__subjectPlay.open==="function"){
  var _spOpen=window.__subjectPlay.open;
  window.__subjectPlay.open=function(){hit("subject");return _spOpen.apply(this,arguments)};
}
/* 按鈕型入口（函式在綁定時就被抓走的，用點擊委派補統計與守門） */
document.addEventListener("click",function(e){
  var t=e.target&&e.target.closest?e.target.closest("button"):null;
  if(!t)return;
  if(t.id==="chTimedStart"){hit("timed");return}
  if(t.id==="masteryOpen"){hit("mastery");return}
  if(t.hasAttribute&&t.hasAttribute("data-subject-play")){hit("subject");return}
  if(t.id==="startQuiz"||t.id==="quizAgain"||t.id==="sprintMockStart"){
    var g=gradeNow();
    if(window.ensureBankGrade&&!bankGradeReady(g)){
      e.preventDefault();e.stopImmediatePropagation();
      if(typeof toast==="function")toast(g+" 年級題庫載入中，馬上就好…");
      ensureBankGrade(g).then(function(){t.click()})
        .catch(function(){if(typeof toast==="function")toast("題庫載入失敗，請檢查網路後再按一次")});
    }
  }
},true);
})();
