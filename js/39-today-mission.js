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
  mixSubjects(g).forEach(function(s){var st=LS.stats[normSubj(s)];if(!st||st.total<5)return;var r=st.correct/st.total;if(r<br){br=r;best=s}});
  return best;
}
function plan(){
  var g=+profile.grade||currentGrade||3,n=goalTarget(),out=[],seen={},info={review:0,wrong:0,math:0,weak:"",weakN:0};
  function add(q){if(!q||!q.q||seen[q.q]||!q.opts||q.ans<0||q.ans>=q.opts.length)return false;seen[q.q]=1;out.push(q);return true}
  dueReviews().slice(0,3).forEach(function(r){if(add({q:r.q,opts:r.opts.slice(),ans:r.ans,ex:r.ex,subj:r.subj,diff:2,_review:true,stage:r.stage,grade:r.grade,misses:r.misses}))info.review++});
  LS.wrong.filter(function(w){return typeof wrongReady!=="function"||wrongReady(w)}).sort(function(a,b){return (b.misses||1)-(a.misses||1)}).slice(0,3).forEach(function(w){
    if(add({q:w.q,opts:w.opts.slice(),ans:w.ans,ex:w.ex,subj:w.subj,diff:2,grade:w.grade}))info.wrong++});
  var left=n-out.length,subs=mixSubjects(g);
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
/* 首頁「開始練習」按鈕用：任務做到一半時回報進度（70 號檔） */
window.todayMissionState=function(){
  var p=document.getElementById("quizPlay");
  return active&&p&&!p.classList.contains("hidden")&&quizQs&&quizQs.length?{i:quizIdx,n:quizQs.length}:null;
};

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
var sec=document.createElement("section");sec.className="mission-pop";sec.id="todayMission";sec.setAttribute("aria-label","每日金句");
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
var QUOTES=["今天比昨天多懂一點，就是進步。", "答錯沒關係，知道錯在哪裡就變強了。", "慢慢來，認真做完比做得快更重要。", "遇到難題先深呼吸，一步一步想。", "你的好奇心，是最厲害的超能力。", "願意再試一次的人，已經贏了一半。", "每天練一點點，累積起來很驚人。", "不會的題目，是來教你新本事的。", "專心十分鐘，勝過分心一小時。", "把字寫工整，也是一種認真。", "問問題不丟臉，不懂裝懂才可惜。", "小小的努力，怪獸都看在眼裡。", "今天的你，正在變成更厲害的自己。", "錯題本不是罰單，是升級地圖。", "先想一想，再下筆，答案會更穩。", "勇敢舉手，說出你的想法。", "讀書像爬山，一階一階就到山頂。", "相信自己，你比想像中更能幹。", "把難題拆小，就沒有那麼可怕了。", "完成比完美更重要，先做完再修好。", "對同學好一點，快樂會加倍。", "誠實說出不懂，老師最喜歡這樣的你。", "今天也要開開心心學新東西。", "失敗是練習的另一種名字。", "你的想法很特別，值得說出來。", "整理好書包，明天的你會謝謝你。", "讀一頁書，就多看見一個世界。", "不跟別人比，跟昨天的自己比。", "遇到挫折休息一下，再出發也不遲。", "把每一題當小怪獸，一隻一隻打倒。", "認真的眼睛，最閃亮。", "學會等待和輪流，也是一種本事。", "謝謝你今天也努力學習。", "夢想很大，腳步可以很小很穩。", "先做會的，再挑戰難的。", "你的笑容，讓教室都亮起來。", "記住的知識，誰也拿不走。", "跌倒了拍拍灰，我們繼續走。", "今天的任務，從右下角小怪獸開始喔。", "快樂學習，學習好快樂！"];
function dailyQuote(){var d=new Date();var day=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);return QUOTES[((day%QUOTES.length)+QUOTES.length)%QUOTES.length]}
window.dailyQuote=dailyQuote;window.DAILY_QUOTES=QUOTES;
function render(){
  if(!hasMe()||window.__previewMode&&!profile.name||hiddenToday()){sec.innerHTML="";sec.hidden=true;return}
  var wasHidden=sec.hidden;sec.hidden=false;sec.classList.remove("bye");
  if(wasHidden||!sec.innerHTML){sec.classList.remove("pop-in");void sec.offsetWidth;sec.classList.add("pop-in")}
  var petName=(profile.pet&&profile.pet.name)||"小怪獸";
  sec.innerHTML='<button type="button" class="mp-close" data-mission-close="1" aria-label="先關掉">×</button>'
    +'<p class="mp-say"><b>'+esc(petName)+'的每日金句：</b></p>'
    +'<p class="mp-what" style="font-size:19px;line-height:1.6;color:#2c4a43">「'+esc(dailyQuote())+'」</p>'
    +'<p class="mp-what">開始任務點右下角小怪獸喔！</p>';
}
window.renderTodayMission=render;
/* 切年級或回首頁時，任務對話重新出現（× 只關這一次停留） */
window.addEventListener("ma-page",function(e){if(e.detail&&e.detail.page==="home"){closedThisOpen="";render()}});
if(typeof syncAllGrades==="function"){var _sag=syncAllGrades;syncAllGrades=function(g){var prev=currentGrade;var r=_sag.apply(this,arguments);if(g!==prev){closedThisOpen="";try{render()}catch(e){}}return r}}
render();
var gs=document.getElementById("gateStart");if(gs)gs.addEventListener("click",function(){setTimeout(render,80)});
if(typeof renderLearnStrip==="function"){var _rl=renderLearnStrip;renderLearnStrip=function(){var r=_rl.apply(this,arguments);try{render()}catch(e){}return r}}
})();
