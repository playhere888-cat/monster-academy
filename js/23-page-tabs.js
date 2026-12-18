"use strict";
/* ═══════════ 分頁模式：選單切換頁面，不用一路往下滑 ═══════════
   main 的每個區塊歸到一個分頁；點選單、頁內連結（#quiz 等）或程式呼叫
   scrollIntoView 時，先切到目標所在的分頁再捲過去。沒有列出的區塊歸首頁。
   家長專區仍由 18 號檔另開一頁。 */
(function(){
var PAGE_OF={
  quiz:"quiz",typelab:"quiz",wrongbook:"quiz",
  challenge:"challenge",speed:"challenge",contest:"challenge",sprint:"challenge",
  monsterPlus:"adventure",
  grades:"review",units:"review",
  flash:"flash",speaking:"speaking",worksheet:"worksheet",calendar:"calendar"
};
/* 各分頁對應的選單連結 */
var NAV_OF={home:"#top",quiz:"#quiz",challenge:"#challenge",adventure:"#monsterPlus",
  review:"#grades",flash:"#flash",speaking:"#speaking",worksheet:"#worksheet",calendar:"#calendar"};
var main=document.querySelector("main");
var hero=document.getElementById("top");
if(!main)return;
var current="";

function pageOfBlock(el){return PAGE_OF[el.id]||"home"}
function blockOf(el){
  while(el&&el.parentElement&&el.parentElement!==main)el=el.parentElement;
  return el&&el.parentElement===main?el:null;
}
function pageOfEl(el){
  if(!el)return null;
  if(el===hero||(hero&&hero.contains(el)))return "home";
  var b=blockOf(el);
  return b?pageOfBlock(b):null;
}
function syncNav(page){
  var box=document.getElementById("navIn");if(!box)return;
  var href=NAV_OF[page];
  box.querySelectorAll("a").forEach(function(a){
    if(a.hasAttribute("data-parent-nav"))return;
    a.classList.toggle("on",a.getAttribute("href")===href);
  });
  var text=document.getElementById("navToggleText"),cur=box.querySelector("a.nav-more.on");
  if(text&&box.classList.contains("nav-collapsed"))
    text.textContent=cur?"更多・目前在"+cur.textContent.trim():"更多";
}
function showPage(page,keepScroll){
  if(!page)return;
  var changed=page!==current;
  current=page;
  document.documentElement.dataset.page=page;
  for(var i=0;i<main.children.length;i++){
    var el=main.children[i];
    el.classList.toggle("pg-off",pageOfBlock(el)!==page);
  }
  if(hero)hero.classList.toggle("pg-off",page!=="home");
  syncNav(page);
  if(changed&&!keepScroll)window.scrollTo(0,0);
  if(changed){
    try{window.dispatchEvent(new CustomEvent("ma-page",{detail:{page:page}}))}catch(e){}
  }
}
window.__showPage=showPage;
window.__currentPage=function(){return current};

/* 頁內連結：先切分頁，再讓瀏覽器照常捲到目標 */
function targetOfHash(hash){
  var id=String(hash||"").replace(/^#/,"");
  if(!id)return null;
  try{return document.getElementById(decodeURIComponent(id))}catch(e){return null}
}
function goHash(hash){
  if(hash==="#top"||hash==="#"||!hash){showPage("home");return true}
  var el=targetOfHash(hash),page=pageOfEl(el);
  if(!page)return false;
  var b=blockOf(el);
  /* 點的是分頁的第一個區塊（例如選單）就從頁首開始 */
  var first=b&&pageOfBlock(b)===page&&main.querySelector(":scope>:not(.pg-off)")===b;
  showPage(page,true);
  if(first)window.scrollTo(0,0);
  return true;
}
document.addEventListener("click",function(e){
  var a=e.target.closest&&e.target.closest('a[href^="#"]');
  if(!a||a.hasAttribute("data-parent-nav"))return;
  var hash=a.getAttribute("href");
  if(hash==="#parents")return;
  if(goHash(hash)&&(hash==="#top"||hash==="#")){e.preventDefault();window.scrollTo(0,0);
    try{history.replaceState(null,"",location.pathname+location.search+"#top")}catch(err){}}
},true);
window.addEventListener("hashchange",function(){
  if(location.hash==="#parents")return;
  goHash(location.hash);
});

/* 程式捲到某個區塊（開始練習、看結果等）：先切到那一頁 */
var _siv=Element.prototype.scrollIntoView;
Element.prototype.scrollIntoView=function(){
  var page=pageOfEl(this);
  if(page&&page!==current)showPage(page,true);
  return _siv.apply(this,arguments);
};
/* 程式把焦點移到別頁的元素時也切過去 */
var _focus=HTMLElement.prototype.focus;
HTMLElement.prototype.focus=function(){
  if(main.contains(this)){
    var page=pageOfEl(this);
    if(page&&page!==current)showPage(page,true);
  }
  return _focus.apply(this,arguments);
};

/* 每頁底部：快速換頁 */
function pagerHTML(){
  return '<nav class="pg-pager" aria-label="換頁">'
    +'<a href="#top">首頁</a><a href="#quiz">練習</a><a href="#challenge">挑戰</a>'
    +'<a href="#monsterPlus">大冒險</a><a href="#grades">複習重點</a><a href="#flash">字卡</a>'
    +'<a href="#worksheet">學習單</a></nav>';
}
var pager=document.createElement("div");
pager.className="pg-pager-wrap";pager.id="pgPager";
pager.innerHTML=pagerHTML();
main.appendChild(pager);
var _pageOfBlock=pageOfBlock;
pageOfBlock=function(el){return el.id==="pgPager"?current:_pageOfBlock(el)};

goHash(location.hash==="#parents"?"":location.hash)||showPage("home");
})();
