"use strict";
/* ═══════════ 版面自動調整：字體縮放、浮動小怪獸讓位 ═══════════
   1. 短文字（選單、小標籤、按鈕、卡片標題）放不下或被擠成兩行時，
      字體自動縮小到剛好一行，最小到原本的 72%。
   2. 右下角浮動小怪獸：捲動時先收到右邊；停下來時如果下面有文字或按鈕，
      只露出一小截，點一下才完整出來，避免蓋住內容。 */
(function(){
var FIT_SEL=[".nav-in a",".pg-sub-t b",".plus-tab",".parent-tab",".shop-filter",".type-tab",
  ".btn",".tag",".badge",".path-step b",".shop-card h4",".gcard h3",".sec-head h2"].join(",");
var MIN_RATIO=0.72;

function textLen(el){return (el.innerText||"").replace(/\s+/g,"").length}
function lineCount(el){
  /* 只算文字實際排出的行數 */
  var r=document.createRange(),tops=[];
  var walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,null);
  var n;
  while((n=walker.nextNode())){
    if(!n.textContent.trim())continue;
    var p=n.parentElement;if(p&&getComputedStyle(p).display==="none")continue;
    r.selectNodeContents(n);
    var rects=r.getClientRects();
    for(var i=0;i<rects.length;i++){
      if(rects[i].width<1)continue;
      var t=Math.round(rects[i].top);
      if(!tops.some(function(x){return Math.abs(x-t)<4}))tops.push(t);
    }
  }
  return tops.length;
}
function overflowing(el){
  if(el.scrollWidth>el.clientWidth+1)return true;
  /* 短字被擠成兩行以上（例如「家長專區」變成兩行） */
  var len=textLen(el),limit=el.matches(".sec-head h2")?14:10;
  if(len>0&&len<=limit&&!el.querySelector("br,small,p")&&lineCount(el)>1)return true;
  return false;
}
function fitOne(el){
  if(!el.offsetParent&&getComputedStyle(el).position!=="fixed")return;
  /* 按鈕有 transition（含字體大小）：重算時先關掉，否則每次重算都會看到放大再縮小 */
  var prevTr=el.style.transition;
  el.style.transition="none";
  el.style.fontSize="";
  if(overflowing(el)){
    var base=parseFloat(getComputedStyle(el).fontSize)||16,fs=base,min=base*MIN_RATIO;
    while(fs>min&&overflowing(el)){
      fs=Math.max(min,fs-0.5);
      el.style.fontSize=fs+"px";
    }
  }
  void el.offsetWidth; /* 先套用新字級，再恢復 transition */
  el.style.transition=prevTr;
}
var pending=0;
function fitAll(){
  pending=0;
  document.querySelectorAll(FIT_SEL).forEach(function(el){
    if(el.closest(".pet-widget,svg"))return;
    try{fitOne(el)}catch(e){}
  });
}
function scheduleFit(){
  if(pending)return;
  pending=setTimeout(function(){
    (window.requestAnimationFrame||setTimeout)(fitAll);
  },120);
}
window.__fitText=fitAll;
window.addEventListener("resize",scheduleFit);
window.addEventListener("orientationchange",scheduleFit);
window.addEventListener("ma-page",scheduleFit);
document.addEventListener("click",function(){setTimeout(scheduleFit,60)},true);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(scheduleFit);
if(window.MutationObserver){
  var main=document.querySelector("main")||document.body;
  /* 護眼計時等每秒更新的小字不觸發重算 */
  var QUIET="#eyeStatus,.eye-status,[data-ticker]";
  new MutationObserver(function(list){
    for(var i=0;i<list.length;i++){var t=list[i].target;t=t.nodeType===1?t:t.parentElement;if(!t||!t.closest(QUIET)){scheduleFit();return}}
  }).observe(main,{childList:true,subtree:true});
  var nav=document.querySelector("nav");
  if(nav)new MutationObserver(scheduleFit).observe(nav,{childList:true,subtree:true});
}
scheduleFit();

/* ── 浮動小怪獸讓位 ── */
var widget=document.getElementById("petWidget");
if(!widget)return;
var css=document.createElement("style");
css.textContent=[
".pet-widget.pet-tuck{transform:translateX(calc(100% - 26px));opacity:.85}",
".pet-widget.pet-tuck:hover,.pet-widget.pet-tuck:focus-within{transform:none;opacity:1}",
".pet-widget.pet-tuck::before{content:'';position:absolute;left:4px;top:50%;width:6px;height:28px;margin-top:-14px;border-radius:3px;background:var(--amber,#f0b84a);box-shadow:0 0 0 2px #fff}",
"@media(prefers-reduced-motion:reduce){.pet-widget.pet-tuck{transition:none}}"
].join("\n");
document.head.appendChild(css);
var timer=0,heldOpen=0;
/* 小怪獸面板打開時不收起，面板上的按鈕一點就有反應 */
function panelOpen(){var pp=document.getElementById("petPanel");return !!(pp&&!pp.classList.contains("hidden"))}

function coversContent(){
  if(widget.classList.contains("hidden"))return false;
  var r=widget.getBoundingClientRect();
  if(r.width<=0)return false;
  /* 作答解析和答案按鈕：只要框有重疊就收起（2026-12-22，解析框內的字常落在取樣點之間） */
  var boxes=document.querySelectorAll(".feedback.show,.opt,#qNext,#chNext,#qQuit,#chQuit,#typeNext");
  for(var k=0;k<boxes.length;k++){
    var b=boxes[k].getBoundingClientRect();
    if(b.width>0&&b.height>0&&!(b.right<r.left||b.left>r.right||b.bottom<r.top||b.top>r.bottom))return true;
  }
  var hit=false;
  var prev=widget.style.visibility;
  widget.style.visibility="hidden";
  for(var x=0;x<4&&!hit;x++){
    for(var y=0;y<3&&!hit;y++){
      var px=r.left+r.width*(0.12+x*0.25),py=r.top+r.height*(0.2+y*0.3);
      var el=document.elementFromPoint(px,py);
      if(!el||el===document.body||el===document.documentElement)continue;
      if(el.closest("footer")&&!el.closest("a,button,details,summary,p,li,h3,h4"))continue;
      if(el.matches("a,button,input,select,textarea,img,svg,use,label,summary")||el.closest("a,button,label,summary"))hit=true;
      else if([].some.call(el.childNodes,function(n){return n.nodeType===3&&n.textContent.trim()}))hit=true;
    }
  }
  widget.style.visibility=prev;
  return hit;
}
function settle(){
  if(panelOpen()){widget.classList.remove("pet-tuck");return}
  if(Date.now()<heldOpen){widget.classList.remove("pet-tuck");return}
  widget.classList.toggle("pet-tuck",coversContent());
}
window.addEventListener("scroll",function(){
  if(Date.now()<heldOpen||panelOpen())return;
  widget.classList.add("pet-tuck");
  clearTimeout(timer);timer=setTimeout(settle,700);
},{passive:true});
window.addEventListener("ma-page",function(){clearTimeout(timer);timer=setTimeout(settle,400)});
window.petSettle=function(){if(Date.now()<heldOpen||panelOpen())return;clearTimeout(timer);timer=setTimeout(settle,0)};
window.addEventListener("resize",function(){clearTimeout(timer);timer=setTimeout(settle,400)});
/* 收起時第一下點擊只把小怪獸拉出來，不觸發原本的動作 */
widget.addEventListener("click",function(e){
  if(widget.classList.contains("pet-tuck")){
    if(panelOpen()&&e.target.closest&&e.target.closest("#petPanel")){widget.classList.remove("pet-tuck");return}
    e.preventDefault();e.stopPropagation();
    widget.classList.remove("pet-tuck");
    heldOpen=Date.now()+5000;
    clearTimeout(timer);timer=setTimeout(function(){heldOpen=0;settle()},5200);
  }
},true);
setTimeout(settle,1200);
})();
