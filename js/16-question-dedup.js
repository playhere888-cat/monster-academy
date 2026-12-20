"use strict";
/* ═══ 出題去重：近期答對暫時排除／降權、同一輪不重複、錯題間隔優先 ═══ */
window.__recentRightQ=[];
try{
  var __rr=JSON.parse(localStorage.getItem("ma-recent-right-q")||"[]");
  if(Array.isArray(__rr))window.__recentRightQ=__rr.filter(function(x){
    return x&&typeof x.q==="string"&&typeof x.t==="number";
  }).slice(-200);
}catch(e){}
function saveRecentRight(){
  try{localStorage.setItem("ma-recent-right-q",JSON.stringify(window.__recentRightQ.slice(-200)))}catch(e){}
}
var _dedupRecordAnswer=recordAnswer;
recordAnswer=function(q,right,source,grade,detail){
  _dedupRecordAnswer(q,right,source,grade,detail);
  if(q&&q.q){
    window.__recentRightQ=window.__recentRightQ.filter(function(x){return x.q!==q.q});
    if(right)window.__recentRightQ.push({q:q.q,t:Date.now()});
    if(window.__recentRightQ.length>200)window.__recentRightQ=window.__recentRightQ.slice(-200);
    saveRecentRight();
  }
};
function dedupeRound(qs){
  var seen={},out=[];
  (qs||[]).forEach(function(q){
    if(q&&q.q&&!seen[q.q]){seen[q.q]=1;out.push(q)}
  });
  return spreadSimilar(out);
}
/* 同一輪中句型相同的題目（例如連續兩題「○○的意思是？」）盡量不相鄰；只調順序，題目與題數不變 */
function qPattern(t){
  return String(t||"").replace(/「[^」]*」/g,"").replace(/[0-9.,\/]+/g,"").replace(/[A-Za-z'＿ ]+/g,"").slice(0,10);
}
function spreadSimilar(qs){
  var a=qs.slice();
  for(var i=1;i<a.length;i++){
    if(qPattern(a[i].q)!==qPattern(a[i-1].q))continue;
    for(var j=i+1;j<a.length;j++){
      if(qPattern(a[j].q)!==qPattern(a[i-1].q)){var t=a[i];a[i]=a[j];a[j]=t;break}
    }
  }
  return a;
}
function dueWrongPriority(g,subject,existing){
  if(typeof LS==="undefined")return [];
  var seen={};existing.forEach(function(q){seen[q.q]=1});
  var due=(typeof dueReviews==="function"?dueReviews():[]).slice()
    .sort(function(a,b){return a.due-b.due});
  var wrong=(LS.wrong||[]).slice()
    .sort(function(a,b){return (a.last||0)-(b.last||0)});
  var out=[];
  due.concat(wrong).forEach(function(item){
    if(out.length>=2||!item||!item.q||seen[item.q])return;
    if(item.grade&&+item.grade!==g)return;
    var subj=typeof normSubj==="function"?normSubj(item.subj):item.subj;
    if(subject&&subject!=="綜合"&&subj!==subject)return;
    if(!item.opts||item.opts.length<2)return;
    seen[item.q]=1;
    out.push(finalizeBankQ({q:item.q,opts:item.opts.slice(),ans:item.ans,
      ex:item.ex||"",subj:subj||subject,diff:2},g));
  });
  return out;
}
function withDueWrong(qs,g,subject){
  qs=dedupeRound(qs);
  var due=dueWrongPriority(g,subject,qs);
  if(!due.length||!qs.length)return qs;
  /* 到期錯題優先排入本輪（最多 2 題），總題數不變 */
  return due.concat(qs.slice(0,Math.max(0,qs.length-due.length)));
}
if(typeof buildQuiz==="function"){
  var _dedupBuildQuiz=buildQuiz;
  buildQuiz=function(){
    return withDueWrong(_dedupBuildQuiz(),quizGrade,quizSubject);
  };
}
if(typeof drawQuestions==="function"){
  var _dedupDrawQuestions=drawQuestions;
  drawQuestions=function(g,subject,count,stageNo){
    return withDueWrong(_dedupDrawQuestions(g,subject,count,stageNo),g,subject);
  };
}
if(typeof nextTimedQ==="function"){
  var _dedupNextTimedQ=nextTimedQ,timedSeen={};
  nextTimedQ=function(){
    if(window.__timedSeenReset){window.__timedSeenReset=false;timedSeen={}}
    var q=_dedupNextTimedQ(),tries=0;
    while(q&&timedSeen[q.q]&&tries<12){q=_dedupNextTimedQ();tries++}
    if(q)timedSeen[q.q]=1;
    return q;
  };
}
/* 進度碼併入近期答對紀錄（向後相容：舊進度碼沒有此欄位也能還原） */
if(typeof encodeProgress==="function"&&typeof decodeProgress==="function"&&
   typeof encodeRawProgress==="function"){
  var _dedupEncodeProgress=encodeProgress;
  encodeProgress=function(){
    var data=decodeProgress(_dedupEncodeProgress());
    data.recentRightQ=window.__recentRightQ.slice(-200);
    return encodeRawProgress(data);
  };
  var _dedupRestoreProgress=restoreProgress;
  restoreProgress=function(code){
    var data=null;
    try{data=decodeProgress(code)}catch(e){}
    _dedupRestoreProgress(code);
    if(data&&Array.isArray(data.recentRightQ)){
      window.__recentRightQ=data.recentRightQ.filter(function(x){
        return x&&typeof x.q==="string"&&typeof x.t==="number";
      }).slice(-200);
      saveRecentRight();
    }
  };
}

/* ═══ 家長後台：各年級 × 科目題數表（最薄格子標記）═══ */
function renderBankMatrix(){
  var el=$("bankMatrix");if(!el)return;
  var subjects=["國語","數學","英文","生活","自然","社會"];
  var counts={},min=Infinity,total=0;
  for(var g=1;g<=6;g++){
    counts[g]={};
    subjectsOf(g).forEach(function(s){
      var seen={},n=0,st=window.__bankStats;
      /* 題庫分年級載入後，用 build 預先算好的全部題數，不為了顯示數字去下載每個年級 */
      if(st&&st.counts&&st.counts[g]&&st.counts[g][s]!==undefined)n=st.counts[g][s];
      else ((BANK[g]&&BANK[g][s])||[]).forEach(function(q){
        if(!seen[q[0]]){seen[q[0]]=1;n++}
      });
      counts[g][s]=n;total+=n;
      if(n<min)min=n;
    });
  }
  var thin=[];
  var html='<div class="bank-grid" role="table" aria-label="各年級各科目題數">'+
    '<div class="bank-head">年級</div>'+
    subjects.map(function(s){return '<div class="bank-head">'+s+'</div>'}).join("")+
    '<div class="bank-head">合計</div>';
  for(var gg=1;gg<=6;gg++){
    var rowTotal=0;
    html+='<div class="bank-grade">'+gg+' 年級</div>';
    subjects.forEach(function(s){
      var n=counts[gg][s];
      if(n===undefined){html+='<div aria-label="無此科目">—</div>';return}
      rowTotal+=n;
      var isThin=n===min;
      if(isThin)thin.push(gg+" 年級"+s+"（"+n+" 題）");
      html+='<div'+(isThin?' class="bank-thin" title="目前最薄，優先補題"':"")+'>'+n+(isThin?" ★":"")+'</div>';
    });
    html+='<div class="bank-total">'+rowTotal+'</div>';
  }
  html+='</div><p class="bank-note">固定題庫共 '+total+' 題。最薄格子：'+
    esc(thin.join("、"))+'，每週補題優先補這裡。</p>';
  el.innerHTML=html;
}
renderBankMatrix();
if(typeof renderAdminLock==="function"){
  var _bankRenderAdminLock=renderAdminLock;
  renderAdminLock=function(){_bankRenderAdminLock();renderBankMatrix()};
}
