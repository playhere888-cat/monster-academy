"use strict";
/* ═══════════ 學習訓練：今日路徑／每日目標／認知遊戲／弱點派題 ═══════════
   結合講解、診斷派題、任務獎勵、引導路徑與連續天數的強項，
   用怪獸學院自己的方式陪孩子養成好習慣。 */
function todayCount(){return LS.days[dayKeyOf(new Date())]||0}
function goalTarget(){return currentGrade<=2?8:currentGrade<=4?12:15}
function historyToday(source){
  var today=dayKeyOf(new Date());
  return LS.history.some(function(h){
    return dayKeyOf(new Date(h.t))===today&&(!source||h.source===source);
  });
}
function subjectsToday(){
  var today=dayKeyOf(new Date()),set={};
  LS.history.forEach(function(h){
    if(dayKeyOf(new Date(h.t))===today)set[h.subj]=1;
  });
  return Object.keys(set).length;
}
function renderTrainingPath(){
  var el=$("pathBox");if(!el)return;
  var due=dueReviews().length;
  var dailyDoneToday=Object.keys(dailyDone).some(function(k){
    return k.indexOf(todayKey())===0;
  });
  var steps=[
    {t:"先想再答",d:"看講解卡，在心裡先想答案再作答",href:"#quiz",link:"去練習",
     done:historyToday()},
    {t:"交錯練習",d:"科目和題型混著練，不容易忘",href:"#typelab",link:"玩交錯挑戰",
     done:historyToday("交錯挑戰")||subjectsToday()>=2},
    {t:"打錯題魔王",d:due?"今天有 "+due+" 題到期複習":"答錯的題目隔天、三天後再出現",
     href:"#wrongbook",link:"打錯題魔王",
     done:historyToday("錯題重練")||historyToday("間隔複習")||(historyToday()&&!LS.wrong.length&&!due)},
    {t:"認知訓練",d:"記憶翻牌和專注找找，練專注力",href:"#cogTabs",link:"玩小遊戲",
     done:LS.cogDay===dayKeyOf(new Date())},
    {t:"今日任務加分回合",d:"做完今日任務，再玩題型混合的加分回合",href:"#top",link:"去今日任務",
     done:dailyDoneToday}
  ];
  var doneCount=steps.filter(function(s){return s.done}).length;
  var target=goalTarget(),count=todayCount();
  var claimed=LS.goalClaimed===dayKeyOf(new Date());
  el.innerHTML='<p style="font-weight:900;color:var(--green);margin:0">今天完成 '+doneCount+" / "+steps.length+
    " 步・連續練習 "+streakDays()+" 天</p>"+
    '<div class="path-steps">'+steps.map(function(s,i){
      /* 整個方塊都能點，直接進對應的練習 */
      return '<a class="path-step'+(s.done?" done":"")+'" href="'+s.href+'"><span class="ps-n">'+(s.done?"✓":i+1)+"</span>"+
        "<b>"+s.t+"</b><span>"+esc(s.d)+'</span><br><span class="ps-go">'+s.link+" →</span></a>";
    }).join("")+"</div>"+
    '<div class="goal-row"><div class="goal-main"><b>每日目標：今天答 '+target+" 題</b>"+
    '<span style="color:var(--muted);font-weight:900">（已完成 '+Math.min(count,target)+" / "+target+"）</span>"+
    '<div class="goal-track"><i style="width:'+Math.min(100,Math.round(count/target*100))+'%"></i></div></div>'+
    (claimed?'<span style="font-weight:900;color:var(--green2)">今日獎勵已領取 ★</span>'
      :count>=target?'<button class="btn solid-o" id="claimGoal" type="button">'+iconSVG("trophy")+"領取任務獎勵</button>"
      :'<span style="font-weight:900;color:var(--muted)">達成目標有金幣和星星獎勵</span>')+"</div>";
  var claim=$("claimGoal");
  if(claim)claim.onclick=function(){
    LS.goalClaimed=dayKeyOf(new Date());
    if(window.award)award(10,10,1,"每日目標達成");
    renderTrainingPath();
  };
}
window.startWeakPractice=function(subj){
  quizSubject=subj;setQuizGrade(quizGrade);
  document.getElementById("quiz").scrollIntoView({behavior:"smooth"});
  setTimeout(startQuiz,450);
  toast("已幫你派好"+subj+"練習，先看講解卡再作答");
};

/* ── 認知訓練：記憶翻牌 ── */
var cogMode="memory",memState=null,findState=null;
function setCogMode(mode){
  cogMode=mode;
  document.querySelectorAll("#cogTabs .type-tab").forEach(function(t){
    t.classList.toggle("on",t.dataset.cog===mode);
  });
  if(mode==="memory")startMemory();else startFind();
}
function markCogDone(label){
  LS.cogDay=dayKeyOf(new Date());
  recordSession(label,1,1);
  renderTrainingPath();
}
function startMemory(){
  var g=currentGrade,pairCount=g<=2?4:6;
  var zh=shuffle(FLASH[g].chinese).slice(0,Math.ceil(pairCount/2));
  var en=shuffle(FLASH[g].english).slice(0,pairCount-zh.length);
  var cards=[];
  zh.forEach(function(c,i){cards.push({key:"z"+i,text:c[0]});cards.push({key:"z"+i,text:c[2]})});
  en.forEach(function(c,i){cards.push({key:"e"+i,text:c[0]});cards.push({key:"e"+i,text:c[2]})});
  memState={cards:shuffle(cards),open:[],matched:{},moves:0,lock:false,pairs:pairCount};
  renderMemory();
}
function renderMemory(){
  var box=$("cogPlay");if(!box||!memState)return;
  var done=Object.keys(memState.matched).length;
  box.innerHTML='<p class="cog-status">翻開兩張牌，找出配對的字和詞・已配對 '+done+" / "+memState.pairs+
    "・翻了 "+memState.moves+" 次</p>"+
    '<div class="memory-grid">'+memState.cards.map(function(c,i){
      var isOpen=memState.open.indexOf(i)>=0,isMatched=!!memState.matched[c.key];
      return '<button type="button" class="memory-card'+(isMatched?" matched":isOpen?" open":"")+
        '" data-mem="'+i+'" '+(isMatched?"disabled":"")+' aria-label="'+(isOpen||isMatched?esc(c.text):"蓋住的牌")+'">'+
        (isOpen||isMatched?esc(c.text)
          :'<svg viewBox="0 0 64 64" focusable="false" aria-hidden="true"><use href="#ic-paw"/></svg>')+"</button>";
    }).join("")+"</div>"+
    '<div class="qactions" style="justify-content:center;margin-top:16px">'+
    '<button class="btn ghost" id="memRestart" type="button">'+iconSVG("shuffle")+"重新洗牌</button></div>"+
    (done===memState.pairs?'<p class="cog-status">全部配對成功，記憶力超棒！</p>':"");
  box.querySelectorAll("[data-mem]").forEach(function(b){
    b.onclick=function(){flipMemory(+b.dataset.mem)};
  });
  $("memRestart").onclick=startMemory;
}
function flipMemory(i){
  if(!memState||memState.lock)return;
  if(memState.open.indexOf(i)>=0||memState.matched[memState.cards[i].key])return;
  memState.open.push(i);
  if(memState.open.length<2){renderMemory();return}
  memState.moves++;
  var a=memState.cards[memState.open[0]],b=memState.cards[memState.open[1]];
  if(a.key===b.key){
    memState.matched[a.key]=1;memState.open=[];
    if(Object.keys(memState.matched).length===memState.pairs){
      if(window.award)award(10,5,0,"記憶翻牌完成");
      markCogDone("記憶翻牌（"+memState.moves+" 次）");
    }
    renderMemory();
  }else{
    memState.lock=true;renderMemory();
    setTimeout(function(){memState.open=[];memState.lock=false;renderMemory()},850);
  }
}

/* ── 認知訓練：專注找找 ── */
var FIND_SETS=[["日","目"],["人","入"],["大","太"],["木","本"],["土","士"],["未","末"],["q","p"],["b","d"],["6","9"],["天","夭"]];
function startFind(){
  findState={round:0,rounds:5,wrong:0};
  nextFindRound();
}
function nextFindRound(){
  var g=currentGrade,size=g<=2?4:g<=4?5:6;
  var set=pick(FIND_SETS),flip=Math.random()<0.5;
  findState.base=flip?set[1]:set[0];
  findState.target=flip?set[0]:set[1];
  findState.size=size;
  findState.pos=ri(0,size*size-1);
  findState.lock=false;
  renderFind();
}
function renderFind(){
  var box=$("cogPlay");if(!box||!findState)return;
  var cells="";
  for(var i=0;i<findState.size*findState.size;i++){
    cells+='<button type="button" class="find-cell" data-find="'+i+'">'+
      esc(i===findState.pos?findState.target:findState.base)+"</button>";
  }
  box.innerHTML='<p class="cog-status">找出不一樣的「'+esc(findState.target)+"」・第 "+
    (findState.round+1)+" / "+findState.rounds+" 回合・點錯 "+findState.wrong+" 次</p>"+
    '<div class="find-grid" style="grid-template-columns:repeat('+findState.size+',1fr)">'+cells+"</div>";
  box.querySelectorAll("[data-find]").forEach(function(b){
    b.onclick=function(){
      if(findState.lock)return;
      if(+b.dataset.find===findState.pos){
        b.classList.add("right-pick");findState.lock=true;findState.round++;
        if(findState.round>=findState.rounds){
          if(window.award)award(10,5,0,"專注找找完成");
          markCogDone("專注找找（點錯 "+findState.wrong+" 次）");
          setTimeout(function(){
            $("cogPlay").innerHTML='<p class="cog-status">五回合全部找到，專注力超棒！</p>'+
              '<div class="qactions" style="justify-content:center">'+
              '<button class="btn solid" id="findAgain" type="button">'+iconSVG("retry")+"再玩一次</button></div>";
            $("findAgain").onclick=startFind;
          },650);
        }else setTimeout(nextFindRound,550);
      }else{
        b.classList.add("wrong-pick");b.disabled=true;findState.wrong++;
      }
    };
  });
}

/* ── 接上紀錄與主動回想提示 ── */
var _trainRecordAnswer=recordAnswer;
recordAnswer=function(q,right,source,grade){
  _trainRecordAnswer(q,right,source,grade);
  renderTrainingPath();
};
var _trainRecordSession=recordSession;
recordSession=function(label,correct,total){
  _trainRecordSession(label,correct,total);
  renderTrainingPath();
};
var _trainShowQuestion=showQuestion;
showQuestion=function(){
  _trainShowQuestion();
  var row=$("qHintRow");
  if(row&&!row.querySelector(".recall-tip")){
    var s=document.createElement("span");s.className="recall-tip";
    s.style.cssText="font-weight:900;color:var(--orange-d);font-size:14.5px";
    s.textContent="先在心裡想好答案，再點選項";
    row.appendChild(s);
  }
};
document.querySelectorAll("#cogTabs .type-tab").forEach(function(t){
  t.onclick=function(){setCogMode(t.dataset.cog)};
});
/* 換年級時，每日目標題數跟著更新 */
var _trainSyncAllGrades=syncAllGrades;
syncAllGrades=function(g){_trainSyncAllGrades(g);renderTrainingPath()};
renderTrainingPath();startMemory();
