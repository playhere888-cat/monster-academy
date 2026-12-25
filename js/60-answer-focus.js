"use strict";
/* ═══════════ 作答畫面專心模式（2026-12-21）═══════════
   1. 換題時捲回題目：按「下一題」（含答對自動跳題）後，題目不在畫面上就捲到主選單下方，
      連錯 2 題的小怪獸提示（58 號檔，放在題目和選項中間）也就看得到。
   2. 作答時題目放最上面：練習題（含今日任務）、挑戰作答中，收起頁面上方的子選單方塊（#pgSubs）
      和「目前難度」長說明（[data-diff-line]）；結束或看結果時恢復。只加 body class，不動原本版面。
   3. 加入主畫面說明：只顯示這台裝置的步驟（另一套可點開），新玩家改在第一次完成一回合練習後才跳。 */
(function(){
function $(id){return document.getElementById(id)}

/* ── 樣式 ── */
var css=document.createElement("style");
css.textContent=
"body.ma-answering #pgSubs{display:none!important}"+
"body.ma-answering-quiz #quiz [data-diff-line],body.ma-answering-ch #challenge [data-diff-line]{display:none!important}"+
"#quizPlay,#chPlay,#wrongPlay{scroll-margin-top:96px}"+
".a2hs-panel.only-mine .a2hs-col:not(.mine){display:none}"+
".a2hs-panel.only-mine .a2hs-cols{grid-template-columns:1fr}"+
".a2hs-other{display:block;margin:2px auto 6px;background:none;border:0;color:var(--muted,#5b7a68);font-weight:800;font-size:15px;text-decoration:underline;cursor:pointer;padding:6px 8px}";
document.head.appendChild(css);

/* ── 2. 作答中收起上方方塊與難度說明 ── */
function shown(el){return !!el&&!el.classList.contains("hidden")}
function syncAnswering(){
  var q=shown($("quizPlay")),c=shown($("chPlay")),b=document.body.classList;
  b.toggle("ma-answering-quiz",q);
  b.toggle("ma-answering-ch",c);
  b.toggle("ma-answering",q||c);
}
["quizPlay","chPlay"].forEach(function(id){
  var el=$(id);
  if(el&&window.MutationObserver)new MutationObserver(syncAnswering).observe(el,{attributes:true,attributeFilter:["class"]});
});
syncAnswering();

/* ── 1. 換題時捲回題目 ── */
var NEXT_BOX={qNext:"quizPlay",chNext:"chPlay",wrongNext:"wrongPlay"};
function navBottom(){
  var nav=document.querySelector('nav[aria-label="主選單"]');
  if(!nav)return 0;
  var r=nav.getBoundingClientRect();
  return r.top<80&&r.bottom>0?r.bottom:0;
}
function boxFor(btn){
  if(NEXT_BOX[btn.id])return $(NEXT_BOX[btn.id]);
  /* 題型樂園、弱點專練、試玩：往上找含題目的作答區 */
  var el=btn.parentElement;
  while(el&&el!==document.body){
    if(el.querySelector(".qtext,.opts")&&el.getBoundingClientRect().height>120)return el;
    el=el.parentElement;
  }
  return null;
}
function bringIntoView(box){
  if(!box||!box.getClientRects().length)return;
  var top=box.getBoundingClientRect().top,nb=navBottom();
  /* 作答區頂端已經在主選單下方、畫面上半部內，就不動 */
  if(top>=nb-4&&top<=window.innerHeight*0.45)return;
  var reduced=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  var y=window.scrollY+top-nb-12;
  /* 小螢幕：連錯的小怪獸提示若被切到下緣，再往下捲一點，但題目本身不能被主選單蓋住 */
  var help=box.querySelector(".stuck-help"),qt=box.querySelector(".qtext");
  if(help&&help.getClientRects().length){
    var hb=window.scrollY+help.getBoundingClientRect().bottom,extra=hb-(y+window.innerHeight)+12;
    if(extra>0){
      var maxY=qt?window.scrollY+qt.getBoundingClientRect().top-nb-8:y;
      y=Math.max(y,Math.min(y+extra,maxY));
    }
  }
  try{window.scrollTo({top:Math.max(0,y),behavior:reduced?"auto":"smooth"})}catch(e){window.scrollTo(0,Math.max(0,y))}
}
document.addEventListener("click",function(e){
  var t=e.target&&e.target.closest?e.target.closest("#qNext,#chNext,#wrongNext,#typeNext,#weakNext,#trialNext"):null;
  if(!t)return;
  var box=boxFor(t);
  /* 等新題目畫好、版面穩定再捲 */
  setTimeout(function(){bringIntoView(box)},60);
},false);
window.__maBringIntoView=bringIntoView; /* 測試用 */
/* 開始作答（2026-12-25）：練習設定收起後頁面變短，畫面會停在頁尾；作答區一出現就捲到第一題 */
var qp=$("quizPlay"),qpOpen=shown(qp);
if(qp&&window.MutationObserver)new MutationObserver(function(){
  var now=shown(qp);if(now===qpOpen)return;qpOpen=now;
  if(now)setTimeout(function(){if(shown(qp))bringIntoView(qp)},60);
}).observe(qp,{attributes:true,attributeFilter:["class"]});

/* 新玩家第一次完成一回合後，才打開加入主畫面說明（09 號檔 __a2hsAfterRound） */
["quizResult","chResult"].forEach(function(id){
  var el=$(id);
  if(!el||!window.MutationObserver)return;
  new MutationObserver(function(){
    if(shown(el)&&el.innerHTML.trim()&&typeof window.__a2hsAfterRound==="function")window.__a2hsAfterRound();
  }).observe(el,{attributes:true,attributeFilter:["class"],childList:true});
});

/* ── 3. 加入主畫面：只顯示這台裝置的步驟 ── */
var panel=$("a2hsPanel");
if(panel&&panel.querySelector(".a2hs-col.mine")){
  panel.classList.add("only-mine");
  var cols=panel.querySelector(".a2hs-cols");
  if(cols){
    var other=document.createElement("button");
    other.type="button";other.className="a2hs-other";
    other.textContent=panel.querySelector("#a2hsIos.mine")?"用 Android 手機？看另一種做法":"用 iPhone？看另一種做法";
    other.onclick=function(){panel.classList.remove("only-mine");other.remove()};
    cols.parentNode.insertBefore(other,cols.nextSibling);
  }
}
})();
