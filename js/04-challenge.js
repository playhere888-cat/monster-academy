"use strict";
/* ═══════════ 挑戰模式：闖關＋計時＋每日 ═══════════ */
var chMode="daily",chGrade=3,chSubject="綜合";
var stageProgress={},usedPool={},dailyDone={};
var ch={qs:[],idx:0,score:0,correct:0,combo:0,bestCombo:0,answered:false,timer:null,left:60,stage:0,pool:[],poolPos:0,answeredCount:0,runId:0};

function mulberry32(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffleR(a,rng){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(rng()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function subjLabel(s,g){return s==="綜合"?"綜合":s==="英文"?(g<=2?"英文啟蒙":"英語"):s==="自然"?"自然科學":s}

function flashQuestions(g,kind,rng){
  var cards=FLASH[g][kind],out=[];
  cards.forEach(function(card,i){
    var others=shuffleR(cards.filter(function(_,j){return j!==i}),rng||Math.random).slice(0,diffOf(g).opts-1);
    if(kind==="chinese"){
      var askPron=rng?rng()<0.5:Math.random()<0.5;
      if(askPron)out.push({q:"「"+card[0]+"」的注音是哪一個？",opts:[card[1]].concat(others.map(function(c){return c[1]})),ans:0,ex:"「"+card[0]+"」唸 "+card[1]+"，例如「"+card[2]+"」。",subj:"國語"});
      else out.push({q:"「"+card[0]+"」可以組成哪一個詞語？",opts:[card[2]].concat(others.map(function(c){return c[2]})),ans:0,ex:"「"+card[0]+"」"+card[1]+"，詞語是「"+card[2]+"」。",subj:"國語"});
    }else{
      var askZh=rng?rng()<0.5:Math.random()<0.5;
      if(askZh)out.push({q:card[0]+" 的中文意思是什麼？",opts:[card[2]].concat(others.map(function(c){return c[2]})),ans:0,ex:card[0]+" "+card[1]+" 是「"+card[2]+"」，例如 "+card[3]+"。",subj:"英文"});
      else out.push({q:"「"+card[2]+"」的英文是什麼？",opts:[card[0]].concat(others.map(function(c){return c[0]})),ans:0,ex:"「"+card[2]+"」是 "+card[0]+" "+card[1]+"。",subj:"英文"});
    }
  });
  return out;
}
function poolFor(g,subject,rng){
  var out=[];
  var subs=subject==="綜合"?mixSubjects(g):[subject];
 subs.forEach(function(s){
(BANK[g][s]||[]).forEach(function(q){out.push({q:q[0],opts:q[1].slice(),ans:q[2],ex:q[3],subj:s,diff:q[4]||2})});
if(s==="數學")return;
    if(s==="國語")out=out.concat(flashQuestions(g,"chinese",rng));
    if(s==="英文")out=out.concat(flashQuestions(g,"english",rng));
  });
  var seenQ={},dedup=[];
  out.forEach(function(q){if(!seenQ[q.q]){seenQ[q.q]=1;dedup.push(q)}});
  return dedup;
}
function finalizeQ(q,g,rng){
  return finalizeBankQ(q,g||chGrade,rng);
}
function stageDiff(stageNo){return stageNo<=2?1:stageNo<=4?2:3}
function drawQuestions(g,subject,count,stageNo){
  var qs=[],i,diff=stageDiff(stageNo||3);
 var key=g+"-"+subject;
if(!usedPool[key])usedPool[key]={};
if(subject==="數學"){
/* 固定情境題與程式生成題各約一半混合，固定題避免短期重複 */
var seenS={},fixedN=Math.ceil(count/2);
var avoidM=window.__stageAvoid||function(){return false};
var fixedPool=preferFresh(shuffle(poolFor(g,"數學")))
.filter(function(q){return !usedPool[key][q.q]&&!avoidM(q.q)});
var kindsS={};
fixedPool.forEach(function(q){
if(qs.length>=fixedN||kindsS[mathKindOf(q.q)])return;
kindsS[mathKindOf(q.q)]=1;usedPool[key][q.q]=1;seenS[q.q]=1;qs.push(finalizeQ(q,g));});
while(qs.length<count)qs.push(mathQuestionUnique(g,diff,seenS));
return shuffle(qs);
}
var avoid=window.__stageAvoid||function(){return false};
var pool=poolFor(g,subject);
var fresh=pool.filter(function(q){return !usedPool[key][q.q]&&!recentQHas(q.q)&&!avoid(q.q)});
if(fresh.length<count)fresh=pool.filter(function(q){return !usedPool[key][q.q]&&!avoid(q.q)});
if(fresh.length<count)fresh=pool.filter(function(q){return !usedPool[key][q.q]});
if(fresh.length<count){usedPool[key]={};fresh=preferFresh(pool)}
  var picked=shuffle(fresh).slice(0,count);
  picked.forEach(function(q){usedPool[key][q.q]=1});
  qs=picked.map(function(q){return finalizeQ(q,g)});
  if(subject==="綜合"){
    /* 綜合關卡混入數學題 */
    var mathCount=Math.max(1,Math.floor(count/3)),seenC={};
    qs.forEach(function(q){seenC[q.q]=1});
    for(i=0;i<mathCount;i++)qs[qs.length-1-i]=mathQuestionUnique(g,diff,seenC);
    qs=shuffle(qs);
  }
  return qs;
}

/* ── 設定畫面 ── */
function stageKey(){return chGrade+"-"+chSubject}
/* 闖關每天重新開始：今天的解鎖／星星／分數每日歸零；歷史最佳星星留在 best（成就、獎勵規則用） */
function stageState(){
  var k=stageKey(),today=todayKey(),st=stageProgress[k];
  if(!st)st=stageProgress[k]={unlocked:1,stars:{},scores:{},best:{},day:today};
  if(!st.best||typeof st.best!=="object")st.best={};
  /* 防刷（2026-12-21）：passes＝今天同關通過次數、fails＝沒通過領安慰獎次數、heartCoins＝今天愛心換的金幣；都跟著進度存、每日歸零 */
  if(!st.passes||typeof st.passes!=="object")st.passes={};
  if(!st.fails||typeof st.fails!=="object")st.fails={};
  if(typeof st.heartCoins!=="number")st.heartCoins=0;
  if(st.day!==today){
    Object.keys(st.stars||{}).forEach(function(n){if((st.stars[n]||0)>(st.best[n]||0))st.best[n]=st.stars[n]});
    st.unlocked=1;st.stars={};st.scores={};st.passes={};st.fails={};st.heartCoins=0;st.day=today;
  }
  return st;
}
/* 闖關題目每天換新：記住今天和前一天出過的題，抽題時先避開 */
var STAGE_SEEN_KEY="ma-stage-seen";
function stageSeen(key){
  var all={};try{all=JSON.parse(localStorage.getItem(STAGE_SEEN_KEY)||"{}")||{}}catch(e){}
  var rec=all[key]||{day:todayKey(),today:[],before:[]};
  if(rec.day!==todayKey()){rec={day:todayKey(),today:[],before:(rec.today||[]).slice(-200)}}
  return {has:function(q){return rec.today.indexOf(q)>=0||rec.before.indexOf(q)>=0},
    add:function(list){
      list.forEach(function(q){if(rec.today.indexOf(q)<0)rec.today.push(q)});
      rec.today=rec.today.slice(-300);all[key]=rec;
      if(window.__previewMode||window.__loadFailed)return;
      try{localStorage.setItem(STAGE_SEEN_KEY,JSON.stringify(all))}catch(e){}
    }};
}
function renderChallengeSetup(){
  document.querySelectorAll("#modeTabs .mode-tab").forEach(function(t){
    t.classList.toggle("on",t.dataset.mode===chMode);
  });
  buildPills($("chGrades"),GRADE_ITEMS,chGrade,function(g){syncAllGrades(g)});
  var subs=["綜合"].concat(subjectsOf(chGrade));
  if(subs.indexOf(chSubject)<0)chSubject="綜合";
  buildSubjectGrid($("chSubjects"),subs,chSubject,chGrade,function(s){chSubject=s;renderChallengeSetup()});
  $("chSubjects").style.display=chMode==="daily"?"none":"";
  $("chStageMap").classList.toggle("hidden",chMode!=="stage");
  $("chTimedBox").classList.toggle("hidden",chMode!=="timed");
  $("chDailyBox").classList.toggle("hidden",chMode!=="daily");
  if(chMode==="stage")renderStageMap();
  if(chMode==="daily")renderDailyBox();
  var d=diffOf(chGrade);
  $("chTimedDate").textContent=d.timed+" 秒計時 · "+chGrade+" 年級難度";
  updateDiffLines(chGrade);
}
function renderStageMap(){
  var st=stageState(),names=["暖身關","小試身手","穩扎穩打","進階挑戰","高手關","關主魔王"];
  var totalStars=Object.keys(st.stars).reduce(function(a,k){return a+st.stars[k]},0);
  var html='<p style="font-weight:700;color:var(--muted);margin:16px 0 0">'+iconSVG("map-flag","hud-ic")+chGrade+" 年級難度 · "+subjLabel(chSubject,chGrade)+
    "闖關地圖（每關 "+diffOf(chGrade).stage+" 題，越後面越進階）：今天已收集 "+totalStars+" / 18 顆星。答對率達四成就能解鎖下一關；每天重新開始，題目也每天換新。</p><div class=\"stage-map\">";
  for(var i=1;i<=6;i++){
    var locked=i>st.unlocked,stars=st.stars[i]||0,score=st.scores[i];
    var starHtml="";
    for(var j=0;j<3;j++)starHtml+='<span class="'+(j<stars?"":"off")+'">★</span>';
    html+='<button class="stage-node'+(i===6?" boss":"")+'" type="button" data-stage="'+i+'"'+(locked?" disabled":"")+">"+
      '<span class="stage-ic" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false"><use href="#ic-stage-'+i+'"/></svg><span class="sn-badge">'+(locked?iconSVG("lock",""):i)+'</span></span><b>第 '+i+' 關 · '+names[i-1]+'</b>'+
      '<span class="sn-stars">'+starHtml+"</span>"+
      '<span class="sn-score">'+(locked?"先通過前一關":score?"最佳分數 "+score:diffOf(chGrade).stage+" 題 · 點我開始")+"</span></button>";
  }
  html+="</div>";
  $("chStageMap").innerHTML=html;
  $("chStageMap").querySelectorAll(".stage-node").forEach(function(b){
    b.onclick=function(){startStage(+b.dataset.stage)};
  });
}
function todayKey(){
  var d=new Date();
  return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();
}
function renderDailyBox(){
  var key=todayKey()+"-"+chGrade,done=dailyDone[key];
  var n=diffOf(chGrade).daily;
  $("chDailyBox").innerHTML='<div class="daily-card"><div class="d-date">'+iconSVG("calendar-sun","hud-ic")+todayKey()+" · "+chGrade+" 年級難度</div>"+
    "<h3>"+iconSVG("calendar-sun","daily-ic")+"加分回合 "+n+" 題</h3><p>今天的題目已經排好了，同年級的大家都是同一組。連續答對有連擊加分，完成拿星星和小怪獸經驗值。"
    +(window.__festDailyNote&&window.__festDailyNote()?"<b>"+esc(window.__festDailyNote())+"</b>":"")+"</p>"+
    (done?'<p style="font-weight:900;color:var(--green2)">今天已完成：答對 '+done.correct+" / "+n+" 題 · "+done.score+" 分 · "+"★".repeat(done.stars)+"</p>":"")+
    '<button class="btn solid" id="chDailyStart" type="button">'+iconSVG(done?"retry":"play")+(done?"再玩一次（不重複給獎）":"開始加分回合")+"</button></div>";
  $("chDailyStart").onclick=startDaily;
}
document.querySelectorAll("#modeTabs .mode-tab").forEach(function(t){
  t.onclick=function(){chMode=t.dataset.mode;renderChallengeSetup()};
});
window.setChallengeGrade=function(g){chGrade=g;renderChallengeSetup()};

/* ── 作答流程 ── */
function beginPlay(meta){
  if(window.petSetBase)petSetBase("run");
  $("chPetSay").textContent="加油，我陪你一起挑戰！";
  $("modeTabs").classList.add("hidden");
  $("chSetup").classList.add("hidden");
  $("chResult").classList.add("hidden");
  $("chPlay").classList.remove("hidden");
  ch.finished=false;ch.idx=0;ch.score=0;ch.correct=0;ch.combo=0;ch.bestCombo=0;ch.answeredCount=0;
  ch.runId++;ch.metaBase=meta;
  $("chPlay").scrollIntoView({behavior:"smooth",block:"start"});
  $("chMeta").textContent=meta;
  showChQuestion();
}
function startStage(n){
  ch.stage=n;
  var seen=stageSeen(chGrade+"-"+chSubject);
  window.__stageAvoid=seen.has;
  try{ch.qs=drawQuestions(chGrade,chSubject,diffOf(chGrade).stage,n)}finally{window.__stageAvoid=null}
  seen.add(ch.qs.map(function(q){return q.q}));
  beginPlay(chGrade+" 年級難度 · "+subjLabel(chSubject,chGrade)+" · 第 "+n+" 關");
}
function startDaily(){
  var seed=parseInt(todayKey().replace(/-/g,""),10)*10+chGrade;
  var rng=mulberry32(seed);
  var n=diffOf(chGrade).daily,mathN=Math.max(1,Math.round(n/3));
  var pool=poolFor(chGrade,"綜合",rng);
  ch.qs=shuffleR(pool,rng).slice(0,n-mathN).map(function(q){return finalizeQ(q,chGrade,rng)});
  var seenD={};ch.qs.forEach(function(q){seenD[q.q]=1});
  for(var i=0;i<mathN;i++)ch.qs.push(mathQuestionUnique(chGrade,2,seenD,rng));
  ch.qs=shuffleR(ch.qs,rng);
  if(window.__festDailyQuestions){
    var festQs=window.__festDailyQuestions(chGrade);
    if(festQs.length){
      ch.qs=ch.qs.slice(0,Math.max(0,n-festQs.length)).concat(festQs);
      ch.qs=shuffleR(ch.qs,rng);
    }
  }
  ch.stage=0;
  beginPlay("加分回合 · "+todayKey()+" · "+chGrade+" 年級難度");
}
$("chTimedStart").addEventListener("click",function(){
  ch.stage=0;ch.left=diffOf(chGrade).timed;
  ch.pool=preferFresh(shuffle(poolFor(chGrade,chSubject)));ch.poolPos=0;
  window.__timedSeenReset=true;
  ch.qs=[nextTimedQ()];
  beginPlay("計時挑戰 · "+chGrade+" 年級難度 · "+subjLabel(chSubject,chGrade));
  window.__timedPlaying=true;
  $("chTimerWrap").classList.remove("hidden");
  $("chTimer").textContent=ch.left;
  setBar("chBar",1);
  var start=Date.now(),total=ch.left,run=ch.runId;
  clearInterval(ch.timer);
  ch.timer=setInterval(function(){
    if(run!==ch.runId){clearInterval(ch.timer);return}
    ch.left=total-(Date.now()-start)/1000;
    if(ch.left<=0){if(!ch.finished)finishChallenge();return}
    $("chTimer").textContent=Math.ceil(ch.left);
    setBar("chBar",ch.left/total);
  },100);
});
function nextTimedQ(){
if(chSubject==="數學"){
window.__timedMathFlip=!window.__timedMathFlip;
if(window.__timedMathFlip){
if(ch.poolPos>=ch.pool.length){ch.pool=preferFresh(shuffle(poolFor(chGrade,"數學")));ch.poolPos=0}
return finalizeQ(ch.pool[ch.poolPos++],chGrade);
}
return mathQuestion(chGrade,2);
}
  if(ch.poolPos>=ch.pool.length){ch.pool=preferFresh(shuffle(poolFor(chGrade,chSubject)));ch.poolPos=0}
  var q=finalizeQ(ch.pool[ch.poolPos++],chGrade);
  if(chSubject==="綜合"&&Math.random()<0.3)return mathQuestion(chGrade,2);
  return q;
}
window.resetChallengePlay=function(){
  if($("chPlay").classList.contains("hidden"))return;
  clearInterval(ch.timer);ch.runId++;window.__timedPlaying=false;
  if(window.petSetBase)petSetBase("idle");
  $("chPlay").classList.add("hidden");
  $("modeTabs").classList.remove("hidden");
  $("chSetup").classList.remove("hidden");
};
function showChQuestion(){
  ch.answered=false;
  var q=ch.qs[ch.idx];
  $("chQ").textContent=q.q;
  $("chCombo").textContent=ch.combo>=2?("連擊 ×"+ch.combo+"！"):"";
  $("chScore").textContent="分數 "+ch.score;
  if(chMode!=="timed"){
    $("chTimerWrap").classList.add("hidden");
    setBar("chBar",ch.idx/ch.qs.length);
    $("chMeta").textContent=ch.metaBase+" · 第 "+(ch.idx+1)+" / "+ch.qs.length+" 題";
  }
  renderHint($("chHintRow"),q,chGrade,chMode!=="timed");
  $("chFeedback").className="feedback";$("chFeedback").innerHTML="";
  $("chNext").classList.add("hidden");
  var box=$("chOpts");box.innerHTML="";
  q.opts.forEach(function(opt,i){
    var b=document.createElement("button");b.type="button";b.className="opt";
    b.innerHTML='<span class="k">'+"ABCD"[i]+"</span><span>"+esc(opt)+"</span>";
    b.onclick=function(){answerCh(i,b)};
    box.appendChild(b);
  });
}
function answerCh(i,btn){
  if(ch.answered)return;ch.answered=true;ch.answeredCount++;
  var q=ch.qs[ch.idx],right=i===q.ans;
  var opts=$("chOpts").querySelectorAll(".opt");
  opts.forEach(function(o){o.disabled=true});
  opts[q.ans].classList.add("right");
  if(right){
    ch.correct++;ch.combo++;ch.bestCombo=Math.max(ch.bestCombo,ch.combo);
    ch.score+=100+(ch.combo>=2?(ch.combo-1)*20:0);
  }else{
    btn.classList.add("wrong");ch.combo=0;
  }
  $("chScore").textContent="分數 "+ch.score;
  $("chCombo").textContent=ch.combo>=2?("連擊 ×"+ch.combo+"！"):"";
  if(window.petReact)petReact(right);
  $("chPetSay").textContent=right
    ?(ch.combo>=3?"連擊 ×"+ch.combo+"，太厲害了！":"答對了，繼續衝！")
    :"沒關係，看懂答案再下一題！";
  var fb=$("chFeedback");
  if(chMode==="timed"){
    fb.className="feedback show "+(right?"good":"bad");
    fb.innerHTML=iconSVG(right?"check":"sprout-check","fb-ic")+"<span>"+(right?"<b>答對！</b>":"<b>正確答案是「"+esc(q.opts[q.ans])+"」</b>")+"</span>";
    var run=ch.runId;
    setTimeout(function(){
      if(run!==ch.runId||ch.left<=0)return;
      ch.qs=[nextTimedQ()];ch.idx=0;showChQuestion();
    },right?280:750);
    return;
  }
  fb.className="feedback show "+(right?"good":"bad");
  fb.innerHTML=iconSVG(right?"check":"sprout-check","fb-ic")+"<span>"+(right?"<b>答對了！</b> ":"<b>差一點！正確答案是「"+esc(q.opts[q.ans])+"」。</b> ")+esc(q.ex)+"</span>";
  setBar("chBar",(ch.idx+1)/ch.qs.length);
  var next=$("chNext");
  next.innerHTML=(ch.idx===ch.qs.length-1?"看結算":"下一題")+iconSVG("arrow-right");
  next.classList.remove("hidden");next.focus();
}
$("chNext").addEventListener("click",function(){
  if(ch.finished)return;
  if(ch.idx<ch.qs.length-1){ch.idx++;showChQuestion()}else finishChallenge();
});
$("chQuit").addEventListener("click",function(){
  clearInterval(ch.timer);ch.runId++;window.__timedPlaying=false;
  if(window.petSetBase)petSetBase("idle");
  $("chPlay").classList.add("hidden");
  $("modeTabs").classList.remove("hidden");
  $("chSetup").classList.remove("hidden");
  renderChallengeSetup();
});
function starsFor(ratio){return ratio>=0.9?3:ratio>=0.6?2:ratio>=0.4?1:0}
function finishChallenge(){
  if(ch.finished)return; /* 同一回合只結算一次 */
  ch.finished=true;
  clearInterval(ch.timer);ch.runId++;window.__timedPlaying=false;
  if(window.flushPendingLevelup)setTimeout(window.flushPendingLevelup,700);
  if(window.petSetBase){petSetBase("idle");setPetMood("happy",2200)}
  $("chPlay").classList.add("hidden");
  $("modeTabs").classList.remove("hidden");
  var answered=chMode==="timed"?Math.max(1,ch.answeredCount):ch.qs.length;
  var ratio=chMode==="timed"?Math.min(1,ch.correct/diffOf(chGrade).timedStars[0]):ch.correct/ch.qs.length;
  var th=diffOf(chGrade).timedStars;
  var stars=chMode==="timed"?(ch.correct>=th[0]?3:ch.correct>=th[1]?2:ch.correct>=Math.max(2,Math.round(th[1]/2))?1:0):starsFor(ratio);
  var title,extra="";
  if(chMode==="stage"){
    var st=stageState(),passed=ratio>=0.4;
    var prevStars=st.stars[ch.stage]||0;
    if(stars>prevStars)st.stars[ch.stage]=stars;
    if(ch.score>(st.scores[ch.stage]||0))st.scores[ch.stage]=ch.score;
    if(passed&&ch.stage<6)st.unlocked=Math.max(st.unlocked,ch.stage+1);
    title=passed?("第 "+ch.stage+" 關通過！"):"這一關還沒通過，再試一次";
    extra=passed&&ch.stage<6?"下一關已經解鎖了。":passed?"六關全部完成，你是闖關高手！":"答對率達四成就能過關，看完解析再挑戰。";
    /* 防刷：同一關今天第一次通過全額，之後結算獎勵 50%→25%→0；沒通過的安慰獎同一關每天只給第一次；
       星星只給比今天這一關最佳多出來的（進步才有星，重刷不刷星） */
    var factor=0;
    if(passed){var pc=st.passes[ch.stage]||0;factor=pc===0?1:pc===1?0.5:pc===2?0.25:0;st.passes[ch.stage]=pc+1}
    else if(!(st.fails[ch.stage]>0)){factor=1;st.fails[ch.stage]=1}
    var xpGain=Math.floor((passed?15:5)*factor),coinGain=Math.floor((passed?5:2)*factor);
    var starGain=Math.max(0,stars-prevStars);
    if(passed&&(st.passes[ch.stage]||0)>1)extra+=factor>0?"同一關今天重複通過，結算獎勵遞減中。":"同一關今天的結算獎勵領完了，練習照常，星星只給進步的部分。";
    else if(!passed&&factor===0)extra+="同一關今天的安慰獎領過了，過關就有完整獎勵！";
    if(window.award&&(xpGain||coinGain||starGain))award(xpGain,coinGain,starGain,"闖關結算");
  }else if(chMode==="daily"){
    var key=todayKey()+"-"+chGrade,first=!dailyDone[key];
    dailyDone[key]={correct:ch.correct,score:ch.score,stars:stars};
    title="加分回合完成！";
    extra=first?"明天會有新的一組題目，記得回來挑戰。":"重複挑戰不重複給獎，明天見！";
    if(first&&window.award)award(25,10,stars,"加分回合完成");
  }else{
    title=diffOf(chGrade).timed+" 秒答對 "+ch.correct+" 題！";
    extra="最高連擊 ×"+ch.bestCombo+"。";
    if(window.award)award(Math.min(30,ch.correct*2),ch.correct,stars,"計時挑戰結算");
  }
  var starHtml="";
  for(var i=0;i<3;i++)starHtml+='<span class="'+(i<stars?"":"off")+'">★</span>';
  var box=$("chResult");
  box.innerHTML='<div class="result">'+(window.petResultHTML?petResultHTML():"")
    +'<div class="stars">'+starHtml+"</div><h3>"+title+"</h3>"+
    "<p>答對 "+ch.correct+(chMode==="timed"?" 題":" / "+answered+" 題")+" · 分數 "+ch.score+" · 最高連擊 ×"+ch.bestCombo+"</p>"+
    "<p>"+extra+"</p>"+
    '<div class="qactions" style="justify-content:center;margin-top:20px">'+
    (chMode==="stage"&&ratio>=0.4&&ch.stage<6?'<button class="btn solid" id="chNextStage" type="button">'+iconSVG("map-flag")+'挑戰下一關</button>':"")+
    '<button class="btn '+(chMode==="stage"&&ratio>=0.4&&ch.stage<6?"ghost":"solid")+'" id="chRetry" type="button">'+iconSVG("retry")+'再挑戰一次</button>'+
    '<button class="btn ghost" id="chBack" type="button">'+iconSVG("compass")+'回挑戰選單</button>'+
    (chMode==="daily"?'<button class="btn ghost" id="chCopy" type="button">'+iconSVG("copy")+'複製加分回合戰績</button>':"")+
    "</div></div>";
  box.classList.remove("hidden");
  box.scrollIntoView({behavior:"smooth",block:"start"});
  var ns=$("chNextStage");if(ns)ns.onclick=function(){startStage(ch.stage+1)};
  $("chRetry").onclick=function(){
    if(chMode==="stage")startStage(ch.stage);
    else if(chMode==="daily")startDaily();
    else $("chTimedStart").click();
  };
  $("chBack").onclick=function(){
    box.classList.add("hidden");
    $("chSetup").classList.remove("hidden");
    renderChallengeSetup();
  };
  var cp=$("chCopy");
  if(cp)cp.onclick=function(){
    var text="【加分回合 "+todayKey()+"】"+chGrade+"年級答對 "+ch.correct+"/"+diffOf(chGrade).daily+" 題，"+ch.score+" 分，"+"★".repeat(stars);
    if(navigator.clipboard)navigator.clipboard.writeText(text).then(function(){cp.innerHTML=iconSVG("check")+"已複製！"},function(){cp.textContent=text});
    else cp.textContent=text;
  };
}
renderChallengeSetup();
updateDiffLines(chGrade);
