/* 答對自動跳下一題（2026-12-19）
   各作答區答對時，不顯示「下一題」按鈕，約 1 秒後自動前往下一題（最後一題自動看成績）。
   答錯照舊停下來，顯示正確答案與解析，讓孩子自己按「下一題」。
   作法：監看回饋框的 class，出現 good 時把對應的下一題按鈕藏起來並稍後代按。 */
(function(){
  var PAIRS=[["qFeedback","qNext"],["chFeedback","chNext"],["wrongFeedback","wrongNext"],
    ["typeFeedback","typeNext"],["weakFeedback","weakNext"],["trialFb","trialNext"]];
  var DELAY=1100;
  function modalOpen(){
    return ["levelup","rewardModal","eyeRest","letterModal","letterNote","streakPop"].some(function(id){
      var m=document.getElementById(id);
      return m&&!m.hidden&&!m.classList.contains("hidden")&&m.getClientRects().length>0;
    });
  }
  function watch(fbId,nextId){
    var fb=document.getElementById(fbId);
    if(!fb)return;
    var n=document.getElementById(nextId);
    if(fb.__autoNext){
      /* 下一題按鈕被重新產生時，也要接上監看 */
      if(n&&!n.__autoNextObs){n.__autoNextObs=true;new MutationObserver(fb.__autoNext).observe(n,{attributes:true,attributeFilter:["class"]})}
      return;
    }
    var timer=null,seq=0,fired=false;
    function go(my,tries){
      var next=document.getElementById(nextId);
      if(my!==seq||!next||!fb.classList.contains("good"))return;
      if(!fb.isConnected||!next.isConnected)return;
      /* 已離開作答區（作答區被藏起來）就不在背景代按；等待中的按鈕本身 display:none 不能拿來判斷 */
      var anc=fb.parentElement,leftQuiz=false;
      while(anc&&anc!==document.body){if(anc.classList&&anc.classList.contains("hidden")){leftQuiz=true;break}anc=anc.parentElement}
      if(leftQuiz){next.classList.remove("auto-next-wait");return}
      /* 升級、獎勵等彈窗開著時先等它關掉；等太久就解除等待，讓孩子自己按（不要卡死） */
      if(modalOpen()){
        if(tries<60){timer=setTimeout(function(){go(my,tries+1)},500)}
        else{next.classList.remove("auto-next-wait");fired=false}
        return;
      }
      /* 同一次答對只代按一次（避免最後一題「看結算」被一直重按、重複發獎勵） */
      fired=true;
      if(next.classList.contains("auto-next-wait"))next.classList.remove("auto-next-wait");
      next.click();
    }
    function check(){
      var next=document.getElementById(nextId);
      var good=fb.classList.contains("show")&&fb.classList.contains("good");
      if(!good){fired=false;if(next&&next.classList.contains("auto-next-wait")){clearTimeout(timer);seq++;next.classList.remove("auto-next-wait")}return}
      if(fired||!next||next.classList.contains("hidden")||!next.getClientRects().length)return;
      if(next.classList.contains("auto-next-wait"))return;
      next.classList.add("auto-next-wait");
      clearTimeout(timer);var my=++seq;
      timer=setTimeout(function(){go(my,0)},DELAY);
    }
    fb.__autoNext=check;
    new MutationObserver(check).observe(fb,{attributes:true,attributeFilter:["class"]});
    if(n){n.__autoNextObs=true;new MutationObserver(check).observe(n,{attributes:true,attributeFilter:["class"]})}
  }
  function scan(){PAIRS.forEach(function(p){watch(p[0],p[1])})}
  scan();
  /* 題型樂園、弱點專練、試玩的作答區是動態產生的，出現時再接上 */
  new MutationObserver(function(){scan()}).observe(document.body,{childList:true,subtree:true});
})();

/* 獎勵總防線（2026-12-19）：同一種「完成／結算／達成」獎勵 3 秒內只發一次，
   避免任何按鈕被連按或重複觸發時一直加經驗、金幣、星星。每題答對的小獎勵不受影響。 */
(function(){
  if(!window.award)return;
  var inner=window.award,last={};
  window.award=function(xp,coins,stars,label,quiet){
    if(label&&/結算|完成|達成/.test(label)){
      var k=label+"|"+xp+"|"+coins+"|"+stars,now=Date.now();
      if(last[k]&&now-last[k]<3000)return;
      last[k]=now;
    }
    return inner.apply(this,arguments);
  };
})();
