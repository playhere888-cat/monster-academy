"use strict";
/* ═══ 出題邏輯重整（2026-12-20）═══
   使用者反映「題庫很多，玩起來都差不多」。原因：
   1. 原本只避開「近期答對」的同一題，換句話問同一個概念（例如答案都是「擬人」「鐵釘」）照樣一直出；
   2. 數學一半是出題器，同一題型只換數字，連續幾輪反覆出現。
   這裡在所有抽題上加一層：
   ・概念鍵：數字答案的題用題型（mathKindOf），其他用正確答案文字；同一輪同概念只出一題；
   ・看過就記（答對答錯都算）：最近看過的題目與概念往後排，越久沒看越優先；
   ・數學出題器：最近幾輪出過的題型先換別的。
   紀錄存 ma-seen-q（每位孩子自己的，已加入 36 號檔 EXTRA）；只是出題參考，不影響進度。 */
(function(){
var KEY="ma-seen-q",MAXQ=4000,MAXC=1500,DAY=86400000;
var mem={q:{},c:{}};
try{var raw=JSON.parse(localStorage.getItem(KEY)||"null");if(raw&&raw.q&&raw.c)mem={q:raw.q,c:raw.c}}catch(e){}
function trim(o,max){var ks=Object.keys(o);if(ks.length<=max)return;ks.sort(function(a,b){return o[a]-o[b]});ks.slice(0,ks.length-max).forEach(function(k){delete o[k]})}
var saveT=0;
function save(){
  if(window.__previewMode||window.__loadFailed)return;
  clearTimeout(saveT);saveT=setTimeout(function(){
    trim(mem.q,MAXQ);trim(mem.c,MAXC);
    try{localStorage.setItem(KEY,JSON.stringify(mem))}catch(e){}
  },400);
}
function hash(s){s=String(s||"");var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)}
function textOf(q){return Array.isArray(q)?q[0]:q&&q.q}
function ansOf(q){
  if(Array.isArray(q))return q[1]&&q[1][q[2]];
  if(!q)return "";
  if(q.opts&&typeof q.ans==="number")return q.opts[q.ans];
  return q.ansText!=null?q.ansText:q.ans;
}
/* 概念鍵：答案是數字（含單位）→ 題型；其他 → 答案文字 */
function conceptOf(q){
  var a=String(ansOf(q)==null?"":ansOf(q)).trim(),t=textOf(q);
  if(/^[-0-9０-９.,/：:\s]+[^\s]{0,4}$/.test(a)&&typeof mathKindOf==="function")return "K:"+mathKindOf(t);
  return "A:"+a.replace(/\s+/g,"").toLowerCase();
}
window.__conceptOf=conceptOf;
/* 同概念／同句型題組（46b 號檔，晚一步載入，第一次用到才解析） */
var GROUP=null;
function groupOf(q){
  if(!GROUP){
    if(!window.__CONCEPT_GROUP_RAW)return "";
    GROUP={};
    window.__CONCEPT_GROUP_RAW.split(";").forEach(function(g,i){g.split(",").forEach(function(h){GROUP[h]="G"+i})});
  }
  return GROUP[hash(textOf(q))]||"";
}
/* 一題可能同時有概念鍵和題組鍵，任一個重複就算同概念 */
function keysOf(q){var k=[conceptOf(q)],g=groupOf(q);if(g)k.push(g);return k}
window.__groupOf=groupOf;
function anyUsed(used,q){return keysOf(q).some(function(k){return used[k]})}
function useKeys(used,q){keysOf(q).forEach(function(k){used[k]=1})}
function ageQ(q){var t=mem.q[hash(textOf(q))];return t?Date.now()-t:Infinity}
function ageC(q){var t=mem.c[conceptOf(q)];return t?Date.now()-t:Infinity}
function seenPenalty(q){var a=ageQ(q);return a<DAY?60:a<3*DAY?30:a<7*DAY?12:a<14*DAY?5:0}
function conceptPenalty(q){
  var a=ageC(q),p=a<DAY?18:a<3*DAY?8:a<7*DAY?3:0,g=groupOf(q);
  /* 題組跨輪只稍微延後：同組題可能有幾十題，不能整組好幾天都抽不到 */
  if(g&&mem.c[g]){var b=Date.now()-mem.c[g];p+=b<3*3600000?8:b<DAY?3:0}
  return p;
}
function mark(q){
  if(!q||!textOf(q))return;
  var now=Date.now(),g=groupOf(q);mem.q[hash(textOf(q))]=now;mem.c[conceptOf(q)]=now;if(g)mem.c[g]=now;save();
}
window.__markSeenQ=mark;

/* 答題時記下（答對答錯都算看過） */
if(typeof recordAnswer==="function"){
  var _rec=recordAnswer;
  recordAnswer=function(q){var r=_rec.apply(this,arguments);try{mark(q)}catch(e){}return r};
}

/* 依新鮮度排序，並讓前面的題目概念不重複（呼叫端 slice 前幾題就是一輪） */
if(typeof preferFresh==="function"){
  var _pf=preferFresh;
  preferFresh=function(list){
    var lv=window.__adapt?window.__adapt.level:2;
    var scored=(list||[]).map(function(q){
      var t=textOf(q);
      var s=(typeof recentRightPenalty==="function"?recentRightPenalty(t):0)
        +(typeof recentQHas==="function"&&recentQHas(t)?10:0)
        +(typeof qDiffOf==="function"?Math.abs(qDiffOf(q)-lv)*3:0)
        +seenPenalty(q)+conceptPenalty(q)+Math.random()*4;
      return {q:q,s:s};
    }).sort(function(a,b){return a.s-b.s});
    /* 77 號檔：目前單元的題目和其他題交錯（一輪約一半跟著學校進度） */
    if(typeof window.__unitInterleave==="function")try{scored=window.__unitInterleave(scored)}catch(e){}
    var used={},head=[],tail=[];
    scored.forEach(function(x){if(anyUsed(used,x.q))tail.push(x.q);else{useKeys(used,x.q);head.push(x.q)}});
    return head.concat(tail);
  };
}

/* 一輪題目整理：同概念、最近一天看過的題換掉（從同一題庫補新的） */
/* 錯題複習排進來的題不換（16 號檔 withDueWrong） */
function isReview(q){
  if(typeof LS==="undefined"||!LS.wrong)return false;
  var t=textOf(q);return LS.wrong.some(function(w){return w&&w.q===t&&(typeof wrongReady!=="function"||wrongReady(w))});
}
function refreshRound(qs,pool){
  if(!qs||!qs.length||!pool||!pool.length)return qs;
  var inRound={},usedC={},out=[];
  qs.forEach(function(q){inRound[textOf(q)]=1});
  var cand=preferFresh(pool.filter(function(q){return !inRound[textOf(q)]})),ci=0;
  qs.forEach(function(q){
    var bad=!isReview(q)&&(anyUsed(usedC,q)||(q.subj!=="數學"&&ageQ(q)<DAY));
    if(bad){
      while(ci<cand.length){
        var r=cand[ci++];
        if(anyUsed(usedC,r)||inRound[textOf(r)]||ageQ(r)<DAY)continue;
        if(r.subj===q.subj||!q.subj){q=finalizeBankQ(r,r.g||q.g||window.quizGrade||3);break}
      }
    }
    useKeys(usedC,q);inRound[textOf(q)]=1;out.push(q);
  });
  return out;
}
if(typeof drawQuestions==="function"&&typeof poolFor==="function"){
  var _dq=drawQuestions;
  drawQuestions=function(g,subject,count,stageNo){
    var qs=_dq.apply(this,arguments);
    try{
      var avoid=window.__stageAvoid||function(){return false};
      var pool=poolFor(g,subject).filter(function(q){return q.subj!=="數學"&&!avoid(q.q)});
      pool.forEach(function(q){q.g=g});
      qs=refreshRound(qs,pool);
    }catch(e){}
    return qs;
  };
}
if(typeof buildQuiz==="function"&&typeof poolFor==="function"){
  var _bq=buildQuiz;
  buildQuiz=function(){
    var qs=_bq.apply(this,arguments);
    try{
      var g=quizGrade,pool=poolFor(g,quizSubject).filter(function(q){return q.subj!=="數學"});
      pool.forEach(function(q){q.g=g});
      qs=refreshRound(qs,pool);
    }catch(e){}
    return qs;
  };
}

/* 數學出題器：同一輪題型不重複（原本就有），再加上最近 30 分鐘出過的題型先換別的；
   候選題先判斷、選中才寫進 seen，避免丟掉的題目把題型都佔走 */
if(typeof mathQuestionUnique==="function"&&typeof mathQuestion==="function"){
  var _mq=mathQuestionUnique;
  mathQuestionUnique=function(g,diff,seen,rng){
    seen=seen||{};
    var used={},fb=null,fbAge=-1;
    Object.keys(seen).forEach(function(k){try{used[mathKindOf(k)]=1}catch(e){}});
    for(var i=0;i<60;i++){
      var q=mathQuestion(g,diff,rng);
      if(!q||seen[q.q]||used[mathKindOf(q.q)])continue;
      var a=ageC(q);
      if(a>30*60000){seen[q.q]=1;return q}
      if(a>fbAge){fbAge=a;fb=q}
    }
    if(fb){seen[fb.q]=1;return fb}
    return _mq(g,diff,seen,rng);
  };
}
})();
