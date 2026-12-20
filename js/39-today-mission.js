"use strict";
/* ═══════════ 今日任務：一鍵開始 ═══════════
   首頁內容區最上面一張大卡片，按一下就用練習的作答畫面開始今天該做的：
   到期的間隔複習（最多 3 題）→ 錯題本（最多 3 題，錯最多次的先）→ 數學（22 號檔會偏向目前單元）→ 最弱的一科 → 其他科補滿。
   題數＝每日目標（goalTarget：8／12／15）。複習題答對照錯題本的規則排下一次複習。
   完成後當天標記 ma-mission（每個孩子各自，36 號檔 EXTRA），第一次完成多給一份獎勵，之後可以「再來一輪」。 */
(function(){
if(typeof startQuiz!=="function"||typeof poolFor!=="function")return;
var KEY="ma-mission",active=false;
function todayK(){return dayKeyOf(new Date())}
function doneToday(){try{return localStorage.getItem(KEY)===todayK()}catch(e){return false}}
function hasMe(){return typeof profile!=="undefined"&&profile&&profile.name&&profile.pet}
function shuffleA(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function weakest(g){
  var best=null,br=2;
  subjectsOf(g).forEach(function(s){var st=LS.stats[normSubj(s)];if(!st||st.total<5)return;var r=st.correct/st.total;if(r<br){br=r;best=s}});
  return best;
}
function plan(){
  var g=+profile.grade||currentGrade||3,n=goalTarget(),out=[],seen={},info={review:0,wrong:0,math:0,weak:"",weakN:0};
  function add(q){if(!q||!q.q||seen[q.q]||!q.opts||q.ans<0||q.ans>=q.opts.length)return false;seen[q.q]=1;out.push(q);return true}
  dueReviews().slice(0,3).forEach(function(r){if(add({q:r.q,opts:r.opts.slice(),ans:r.ans,ex:r.ex,subj:r.subj,diff:2,_review:true,stage:r.stage,grade:r.grade,misses:r.misses}))info.review++});
  LS.wrong.slice().sort(function(a,b){return (b.misses||1)-(a.misses||1)}).slice(0,3).forEach(function(w){
    if(add({q:w.q,opts:w.opts.slice(),ans:w.ans,ex:w.ex,subj:w.subj,diff:2,grade:w.grade}))info.wrong++});
  var left=n-out.length,subs=subjectsOf(g);
  var mathN=subs.indexOf("數學")>=0?Math.max(2,Math.round(left*0.35)):0;
  for(var i=0,t=0;i<mathN&&t<mathN*6;t++){var m=mathQuestion(g,2);if(add(m)){i++;info.math++}}
  var weak=weakest(g);
  if(weak&&weak!=="數學"){
    var wp=shuffleA(poolFor(g,weak).slice()),wn=Math.max(2,Math.round((n-out.length)*0.5));
    for(var k=0;k<wp.length&&info.weakN<wn;k++)if(add(finalizeBankQ(wp[k],g)))info.weakN++;
    if(info.weakN)info.weak=weak;
  }
  var others=subs.filter(function(s){return s!=="數學"&&s!==weak}),guard=0;
  while(out.length<n&&guard++<200){
    var s=others.length?others[guard%others.length]:"數學";
    if(s==="數學"){add(mathQuestion(g,2));continue}
    var p=poolFor(g,s);if(p.length)add(finalizeBankQ(p[Math.floor(Math.random()*p.length)],g));
  }
  return{qs:shuffleA(out).slice(0,n),info:info,g:g};
}
function start(){
  if(!hasMe())return;
  var pl=plan();if(!pl.qs.length){toast("今天的題目準備不出來，先去練習區選一科練練看");return}
  if(typeof setQuizGrade==="function"&&quizGrade!==pl.g)setQuizGrade(pl.g);
  var q=document.getElementById("quiz");if(q)q.scrollIntoView({behavior:"smooth"});
  setTimeout(function(){
    quizQs=pl.qs;quizIdx=0;quizScore=0;quizWrong=[];active=true;
    $("quizSetup").classList.add("hidden");$("quizResult").classList.add("hidden");$("quizPlay").classList.remove("hidden");
    showQuestion();
    toast("今日任務開始！共 "+pl.qs.length+" 題，加油 ★");
  },350);
}
window.startTodayMission=start;

/* 作答：複習題答對要排下一次（同錯題本規則） */
var _ans=answer;
answer=function(i,btn){
  var q=quizQs[quizIdx],was=quizAnswered;
  var r=_ans.apply(this,arguments);
  try{
    if(active&&!was&&q&&q._review&&i===q.ans){
      LS.review=LS.review.filter(function(x){return x.q!==q.q});
      if(q.stage>=3){LS.learned++;toast("間隔複習完成，這題真正學會了 ★")}
      else scheduleReview(q,q.stage+1,q.stage===1?3:7);
      renderLearnStrip();renderWrongBook();renderParentReport();
    }
  }catch(e){}
  return r;
};
var _res=showResult;
showResult=function(){
  var was=active;active=false;
  var r=_res.apply(this,arguments);
  if(was){
    var first=!doneToday();
    try{localStorage.setItem(KEY,todayK())}catch(e){}
    if(first&&window.award)award(15,5,1,"今日任務完成");
    toast(first?"今日任務完成！多拿 15 經驗、5 金幣和 1 顆星 ★":"又完成一輪，太厲害了！");
    render();
  }
  return r;
};
/* 從練習區自己按開始或離開，就不算任務 */
var _sq=startQuiz;startQuiz=function(){active=false;return _sq.apply(this,arguments)}; /* 弱點專練等程式呼叫 startQuiz 也算一般練習 */
$("startQuiz").addEventListener("click",function(){active=false},true);
$("qQuit").addEventListener("click",function(){active=false});

/* 首頁卡片 */
/* 2026-12-20：改成首頁小怪獸講話的對話泡泡（在小怪獸正下方，尾巴指向牠），× 關掉後當天不再出現 */
/* 2026-12-20 改：× 只關這次開頁，整個關掉再打開會再出現（記在記憶體，不存 localStorage） */
var sec=document.createElement("section");sec.className="mission-pop";sec.id="todayMission";sec.setAttribute("aria-label","今日任務");
var pet=document.getElementById("foxImg");
if(pet&&pet.parentNode)pet.parentNode.insertBefore(sec,pet.nextSibling);
else{var anchor=document.querySelector("main .entries")||document.getElementById("training");if(anchor)anchor.parentNode.insertBefore(sec,anchor)}
var HIDE_KEY="ma-mission-hide";
var closedThisOpen="";  /* 記關掉當天日期，隔天就算沒重開也會再出現 */
try{localStorage.removeItem(HIDE_KEY)}catch(e){}
function hiddenToday(){return closedThisOpen===dayKeyOf(new Date())}
sec.addEventListener("click",function(e){
  if(e.target.closest("[data-mission-close]")){
    closedThisOpen=dayKeyOf(new Date());
    sec.classList.add("bye");setTimeout(render,260);return;
  }
  if(e.target.closest("[data-mission]"))start();
});
function render(){
  if(!hasMe()||window.__previewMode&&!profile.name||hiddenToday()){sec.innerHTML="";sec.hidden=true;return}
  var wasHidden=sec.hidden;sec.hidden=false;sec.classList.remove("bye");
  if(wasHidden||!sec.innerHTML){sec.classList.remove("pop-in");void sec.offsetWidth;sec.classList.add("pop-in")}
  var due=0,wrong=0;try{due=dueReviews().length;wrong=LS.wrong.length}catch(e){}
  var g=+profile.grade||3,n=goalTarget(),weak=weakest(g),parts=[];
  if(due)parts.push("複習 "+Math.min(3,due)+" 題");
  if(wrong)parts.push("錯題 "+Math.min(3,wrong)+" 題");
  if(subjectsOf(g).indexOf("數學")>=0)parts.push("數學");
  if(weak&&weak!=="數學")parts.push("加強"+subjLabel(weak,g));
  parts.push("其他科");
  var done=doneToday();
  var petName=(profile.pet&&profile.pet.name)||"小怪獸";
  sec.innerHTML='<button type="button" class="mp-close" data-mission-close="1" aria-label="先關掉">×</button>'
    +'<p class="mp-say"><b>'+esc(petName)+'：</b>'+(done?"今天的任務完成了，好棒！想再陪我練一輪嗎？":"今天的任務準備好了，我們一起完成吧！")+'</p>'
    +'<p class="mp-what">'+(done?"再來一輪 "+n+" 題":n+" 題・"+esc(parts.join("、")))+'</p>'
    +'<button type="button" class="mp-go'+(done?" done":"")+'" data-mission="1">'+iconSVG(done?"retry":"play","")+(done?"再來一輪":"開始今天的任務")+'</button>';
}
window.renderTodayMission=render;
/* 切年級或回首頁時，任務對話重新出現（× 只關這一次停留） */
window.addEventListener("ma-page",function(e){if(e.detail&&e.detail.page==="home"){closedThisOpen="";render()}});
if(typeof syncAllGrades==="function"){var _sag=syncAllGrades;syncAllGrades=function(g){var prev=currentGrade;var r=_sag.apply(this,arguments);if(g!==prev){closedThisOpen="";try{render()}catch(e){}}return r}}
render();
var gs=document.getElementById("gateStart");if(gs)gs.addEventListener("click",function(){setTimeout(render,80)});
if(typeof renderLearnStrip==="function"){var _rl=renderLearnStrip;renderLearnStrip=function(){var r=_rl.apply(this,arguments);try{render()}catch(e){}return r}}
})();
