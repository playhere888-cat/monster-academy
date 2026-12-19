"use strict";
/* ═══════════ 分頁模式：選單切換頁面，不用一路往下滑 ═══════════
   main 的每個區塊歸到一個分頁；點選單、頁內連結（#quiz 等）或程式呼叫
   scrollIntoView 時，先切到目標所在的分頁再捲過去。沒有列出的區塊歸首頁。
   練習、挑戰、資源頁上方有小標籤，一次只顯示一個區塊。
   家長專區仍由 18 號檔另開一頁。 */
(function(){
var PAGE_OF={
  quiz:"quiz",typelab:"quiz",flash:"quiz",speaking:"quiz",trace:"quiz",
  challenge:"challenge",speed:"challenge",contest:"challenge",sprint:"challenge",
  monsterPlus:"adventure",starShop:"shop",
  grades:"resource",units:"resource",worksheet:"resource",calendar:"resource"
};
/* 頁內小標籤：一次只顯示一個區塊，頁面不會太長 */
/* [區塊 id, 名稱, 圖示, 一句說明]：做成方塊，一眼看出每項在做什麼 */
var SUBS={
  quiz:[["quiz","練習題","pencil","選科目開始練"],["typelab","題型樂園","dice","聽、排、填換著玩"],
["flash","字卡","cards","翻卡記生字單字"],
    ["speaking","口說跟讀","speaker","聽完跟著唸"],["trace","觸控描寫","brush","手指描注音國字"]],
  challenge:[["challenge","每日挑戰","calendar-sun","闖關・計時・每日"],["speed","速算","calc-bolt","心算比快"],
    ["contest","競賽模擬","trophy","盃賽題型計時考"],["sprint","考前衝刺","target","期中期末倒數複習"]],
  resource:[["grades","複習重點","books","各年級重點整理"],["worksheet","學習單","printer","選好就能列印"],
    ["calendar","行事曆","calendar-star","考試與節慶日期"]]
};
var SUB_OF={units:"grades"};
/* 各分頁對應的選單連結 */
var NAV_OF={home:"#top",quiz:"#quiz",challenge:"#challenge",adventure:"#monsterPlus",resource:"#grades"};
var main=document.querySelector("main");
var hero=document.getElementById("top");
if(!main)return;
var current="",curSub={};

function pageOfBlock(el){
  if(el.id==="pgSubs")return current;
  return PAGE_OF[el.id]||"home";
}
function subOfBlock(el){return SUB_OF[el.id]||el.id}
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
}
var bar=document.createElement("div");
bar.id="pgSubs";bar.className="pg-subs";bar.setAttribute("role","tablist");bar.setAttribute("aria-label","這一頁的項目");
main.insertBefore(bar,main.firstChild);
function renderSubs(page){
  var list=SUBS[page];
  if(!list){bar.innerHTML="";return}
  var on=curSub[page]||list[0][0];
  bar.style.setProperty("--pg-cols",list.length);
  bar.innerHTML=list.map(function(x){
    return '<button type="button" role="tab" class="pg-sub'+(x[0]===on?" on":"")+'" aria-selected="'+(x[0]===on)+'" data-sub="'+x[0]+'">'
      +'<span class="pg-sub-t">'+(x[2]?'<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><use href="#ic-'+x[2]+'"/></svg>':"")
      +'<b>'+x[1]+"</b></span>"+(x[3]?'<span class="pg-sub-d">'+x[3]+"</span>":"")+"</button>";
  }).join("");
}
bar.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("[data-sub]");if(!b)return;
  setSub(current,b.dataset.sub);
  window.scrollTo(0,0);
  try{history.replaceState(null,"",location.pathname+location.search+"#"+b.dataset.sub)}catch(err){}
});
function openFold(id){
  var sec=document.getElementById(id);
  if(sec&&sec.classList.contains("folded")){
    var t=sec.querySelector(".fold-toggle");if(t)t.click();
  }
}
function setSub(page,sub){
  if(!SUBS[page])return;
  curSub[page]=sub;
  if(page===current)apply();
  if(sub==="contest"||sub==="sprint")openFold(sub);
}
function apply(){
  var page=current,list=SUBS[page],on=list?(curSub[page]||list[0][0]):null;
  for(var i=0;i<main.children.length;i++){
    var el=main.children[i];
    var off=pageOfBlock(el)!==page;
    if(!off&&on&&el.id!=="pgSubs"&&subOfBlock(el)!==on)off=true;
    el.classList.toggle("pg-off",off);
  }
  bar.classList.toggle("pg-off",!list);
  if(hero)hero.classList.toggle("pg-off",page!=="home");
  renderSubs(page);
}
function showPage(page,keepScroll){
  if(!page)return;
  var changed=page!==current;
  current=page;
  document.documentElement.dataset.page=page;
  apply();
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
  if(b&&SUBS[page])setSub(page,subOfBlock(b));
  showPage(page,true);
  /* 點的是區塊本身（例如選單、小標籤）就從頁首開始 */
  if(b===el||(b&&b.querySelector(".sec-head")&&b.querySelector(".sec-head").contains(el)))window.scrollTo(0,0);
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

function focusBlock(el){
  /* 在家長專區按「一鍵派題」等要去孩子端的按鈕：先離開家長專區 */
  if(document.body.classList.contains("parent-page")&&main.contains(el)){
    var par=document.getElementById("parents"),back=document.getElementById("parentBackBtn");
    if(par&&!par.contains(el)&&back)back.click();
  }
  var page=pageOfEl(el),b=blockOf(el);
  if(!page||!b||b.id==="pgSubs")return;
  if(SUBS[page]&&subOfBlock(b)!==curSub[page])setSub(page,subOfBlock(b));
  if(page!==current)showPage(page,true);
}
/* 程式捲到某個區塊（開始練習、看結果等）：先切到那一頁 */
var _siv=Element.prototype.scrollIntoView;
Element.prototype.scrollIntoView=function(){
  focusBlock(this);
  return _siv.apply(this,arguments);
};
/* 程式把焦點移到別頁的元素時也切過去 */
var _focus=HTMLElement.prototype.focus;
HTMLElement.prototype.focus=function(){
  if(main.contains(this)){
    focusBlock(this);
  }
  return _focus.apply(this,arguments);
};

goHash(location.hash==="#parents"?"":location.hash)||showPage("home");
})();
