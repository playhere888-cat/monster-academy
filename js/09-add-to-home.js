/* 加入主畫面跑馬燈：進站（過設定門）後跑一次自動消失；點開看步驟；已從主畫面開啟就不提醒。
   新加入的小朋友直接打開加入步驟一次。 */
(function(){
  var bar=document.getElementById("a2hsBar"),track=document.getElementById("a2hsTrack"),
      panel=document.getElementById("a2hsPanel");
  if(!bar||!track||!panel)return;
  var KEY="monsterAcademyA2hsUntil",DAY=864e5,timer=null,done=false;
  function store(days){try{localStorage.setItem(KEY,String(Date.now()+days*DAY));}catch(e){}}
  function muted(){try{return Date.now()<(+localStorage.getItem(KEY)||0);}catch(e){return false;}}
  var standalone=(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true;
  var ua=navigator.userAgent||"";
  var mine=/iPhone|iPad|iPod/.test(ua)?"a2hsIos":(/Android/.test(ua)?"a2hsAndroid":null);
  if(mine){var col=document.getElementById(mine);
    if(col){col.classList.add("mine");
      var tag=document.createElement("span");tag.className="mine-tag";tag.textContent="你這台";
      col.querySelector("h4").appendChild(tag);}}
  function hideBar(){bar.classList.add("hidden");track.classList.remove("run");
    document.documentElement.classList.remove("a2hs-on");
    /* 人在頁首才收回上方留白；往下滑時保留，避免內容突然跳動而點錯 */
    if(window.scrollY<60)document.documentElement.classList.remove("a2hs-space");
    if(timer){clearTimeout(timer);timer=null;}}
  function finish(days){if(done)return;done=true;hideBar();store(days);}
  function openPanel(){finish(30);panel.classList.remove("hidden");
    var ok=document.getElementById("a2hsOk");
    if(ok){try{ok.focus({preventScroll:true})}catch(e){ok.focus()}}
    panel.scrollTop=0;}
  function run(){
    if(done||standalone||muted())return;
    bar.classList.remove("hidden");
    document.documentElement.classList.add("a2hs-on");
    if(window.scrollY<60)document.documentElement.classList.add("a2hs-space");
    var reduced=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(reduced){timer=setTimeout(function(){finish(14);},14000);return;}
    var dist=window.innerWidth+track.scrollWidth;
    var secs=Math.max(14,Math.min(32,dist/110));
    track.style.animationDuration=secs+"s";
    /* 強制重排後再啟動，確保從右邊跑進來 */
    void track.offsetWidth;
    track.classList.add("run");
    timer=setTimeout(function(){finish(14);},secs*1000+500);
  }
  track.addEventListener("animationend",function(){finish(14);});
  document.getElementById("a2hsView").addEventListener("click",openPanel);
  document.getElementById("a2hsChip").addEventListener("click",openPanel);
  document.getElementById("a2hsClose").addEventListener("click",function(){finish(30);});
  document.getElementById("a2hsOk").addEventListener("click",function(){panel.classList.add("hidden");});
  var panelClose=document.getElementById("a2hsPanelClose");
  if(panelClose)panelClose.addEventListener("click",function(){panel.classList.add("hidden");});
  var openBtn=document.getElementById("a2hsOpen");
  if(openBtn)openBtn.addEventListener("click",function(){done=true;hideBar();panel.classList.remove("hidden");panel.scrollTop=0;});
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape")panel.classList.add("hidden");});
  /* 新加入的小朋友：按「開始學習」後，等歡迎禮物等彈窗關掉，直接打開加入步驟（每台裝置一次） */
  var NEW_KEY="monsterAcademyA2hsNewShown";
  function shownNew(){try{return localStorage.getItem(NEW_KEY)==="1"}catch(e){return true}}
  function busy(){
    var b=document.body;
    if(b.classList.contains("gate-open")||b.classList.contains("parent-page"))return true;
    var ids=["levelup","rewardModal","entryModal","eyeRest","letterModal","streakPop","cloudGuideBox"];
    for(var i=0;i<ids.length;i++){var el=document.getElementById(ids[i]);
      if(el&&!el.classList.contains("hidden")&&el.offsetParent!==null)return true;}
    return false;
  }
  function welcomeNew(){
    var tries=0;
    (function wait(){
      if(++tries>60)return;
      if(busy()){setTimeout(wait,700);return;}
      try{localStorage.setItem(NEW_KEY,"1")}catch(e){}
      var lead=panel.querySelector(".a2hs-lead");
      if(lead&&!panel.querySelector(".a2hs-welcome")){
        var w=document.createElement("p");w.className="a2hs-welcome";
        w.textContent="歡迎加入怪獸學院！先把我們加到主畫面，下次點圖示就能直接開始學習。";
        lead.parentNode.insertBefore(w,lead);
      }
      openPanel();
    })();
  }
  /* 2026-12-21：不在按「開始學習」時立刻跳；先記下「待提醒」，第一次完成一回合（練習、今日任務或挑戰）後才打開（60 號檔呼叫） */
  var PEND_KEY="monsterAcademyA2hsPending";
  document.addEventListener("click",function(e){
    var t=e.target&&e.target.closest?e.target.closest("#gateStart"):null;
    if(!t||t.disabled)return;
    if(window.__previewMode||window.__autoRestoring||standalone||shownNew())return;
    if(typeof petState==="undefined"||petState.welcomed)return; /* 回來的舊用戶不跳 */
    try{localStorage.setItem(PEND_KEY,"1")}catch(e2){}
  },true);
  window.__a2hsAfterRound=function(){
    var pend=false;try{pend=localStorage.getItem(PEND_KEY)==="1"}catch(e){}
    if(!pend||window.__previewMode||standalone||shownNew())return;
    try{localStorage.removeItem(PEND_KEY)}catch(e){}
    setTimeout(welcomeNew,1500);
  };
  if(!document.body.classList.contains("gate-open")){
    setTimeout(run,600);
  }else if(window.MutationObserver){
    var mo=new MutationObserver(function(){
      if(!document.body.classList.contains("gate-open")){mo.disconnect();setTimeout(run,600);}});
    mo.observe(document.body,{attributes:true,attributeFilter:["class"]});
  }
})();
