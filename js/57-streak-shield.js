"use strict";
/* ═══════════ 連續天數保護卡＋里程碑慶祝（2026-12-20）═══════════
   狀態在 05 號檔 LS.shield（跟著進度碼、雲端、多孩子存檔走）：
   - 每連續 7 天送 1 張保護卡，最多拿 2 張；新玩家和舊存檔先送 1 張。
   - 哪天忘了練習（最多連兩天），05 號檔 shieldCheck 自動用卡補上，連續天數不歸零（補上的日子不加天數）。
   - 每天第一次答題時檢查：連續 3、7、14、21、30、50、77、100、150、200、365 天，或拿到新保護卡，跳慶祝畫面。
   - 保護卡用掉時（LS.shield.note），下次看到首頁跳通知一次。
   - 點狀態列的「保護卡 ×N」可看說明。 */
(function(){
if(typeof recordAnswer!=="function"||typeof LS==="undefined"||typeof shieldState!=="function")return;
var MS=[3,7,14,21,30,50,77,100,150,200,365],MAX=2;
function $(id){return document.getElementById(id)}

/* ── 彈窗（沿用升級視窗的樣式） ── */
var pop=document.createElement("div");
pop.className="levelup hidden streak-pop";pop.id="streakPop";
pop.setAttribute("role","dialog");pop.setAttribute("aria-modal","true");pop.setAttribute("aria-labelledby","streakPopTitle");
pop.innerHTML='<div class="levelup-card"><div class="sp-burst" aria-hidden="true"><i>★</i><i>★</i><i>★</i><i>★</i><i>★</i></div>'+
  '<div class="sp-badge" id="streakPopBadge"></div>'+
  '<div class="levelup-art sp-art" id="streakPopArt" aria-hidden="true"></div>'+
  '<h3 id="streakPopTitle"></h3><p id="streakPopText"></p>'+
  '<button class="btn solid" id="streakPopOk" type="button" style="width:100%;justify-content:center"></button></div>';
document.body.appendChild(pop);
var queue=[],showing=false;
function busy(){
  if(document.body.classList.contains("parent-page"))return true;
  var gate=$("gate");if(gate&&!gate.classList.contains("hidden")&&gate.getClientRects().length)return true;
  if(["levelup","rewardModal","eyeRest","letterModal","letterNote","a2hsPanel","cloudGuideSkip"].some(function(id){
    var m=$(id);return m&&!m.hidden&&!m.classList.contains("hidden")&&m.getClientRects().length>0;
  }))return true;
  /* 其他彈窗（進站、試閱、設計怪獸…）開著也先等 */
  var ds=document.querySelectorAll('[role="dialog"]');
  for(var i=0;i<ds.length;i++)if(ds[i]!==pop&&!ds[i].classList.contains("hidden")&&!ds[i].hidden&&ds[i].getClientRects().length)return true;
  return false;
}
function petArt(mood){
  try{
    if(typeof profile!=="undefined"&&profile.pet&&typeof window.petArtHTML==="function")
      return window.petArtHTML(profile.pet.id,mood,typeof levelInfo==="function"&&typeof petState!=="undefined"?levelInfo(petState.xp).level:1);
  }catch(e){}
  return "";
}
function nextMs(n){for(var i=0;i<MS.length;i++)if(MS[i]>n)return MS[i];return 0}
function cardWord(n){return n?"現在有 "+n+" 張保護卡。":"保護卡用完了，連續 7 天就能再拿 1 張。"}
function fill(item){
  var s=shieldState(),name=(typeof profile!=="undefined"&&profile.name)?profile.name:"小朋友";
  var badge=$("streakPopBadge"),title=$("streakPopTitle"),text=$("streakPopText"),ok=$("streakPopOk");
  pop.classList.toggle("sp-save",item.kind!=="ms");
  $("streakPopArt").innerHTML=petArt(item.kind==="save"?"happy":"celebrate");
  if(item.kind==="ms"){
    badge.innerHTML=iconSVG("flame","sp-ic")+"<b>"+item.n+"</b><span>天</span>";
    title.textContent="連續練習 "+item.n+" 天！";
    var nx=nextMs(item.n);
    text.textContent=name+"，你每天都來陪小怪獸練習，真的好厲害！"+
      (item.card?"送你 1 張保護卡：哪天忘了練習，連續天數也不會歸零。"+cardWord(s.n):
       item.full?"保護卡已經有 "+MAX+" 張，收得滿滿的！":"")+
      (nx?"下一個目標：連續 "+nx+" 天。":"");
    ok.innerHTML=iconSVG("rocket")+"耶！繼續加油";
  }else if(item.kind==="save"){
    badge.innerHTML=iconSVG("shield","sp-ic")+"<span>保護卡</span>";
    title.textContent="還好有保護卡！";
    text.textContent=(item.days>1?"前兩天":"昨天")+"沒有練習也沒關係，小怪獸用了 "+item.days+" 張保護卡，幫你保住連續 "+streakDays()+" 天。"+
      "今天答一題，就能繼續往上加！"+cardWord(s.n);
    ok.innerHTML=iconSVG("check")+"好，今天也來練習";
  }else{
    badge.innerHTML=iconSVG("shield","sp-ic")+"<b>"+(s.n||0)+"</b><span>張</span>";
    title.textContent="保護卡是什麼？";
    text.textContent="哪天忘了練習，小怪獸會自動用 1 張保護卡，連續天數就不會歸零。每連續練習 7 天可以拿 1 張，最多放 "+MAX+" 張。"+cardWord(s.n);
    ok.innerHTML=iconSVG("check")+"知道了";
  }
}
function pump(){
  if(showing||!queue.length)return;
  if(busy()){setTimeout(pump,800);return}
  showing=true;fill(queue.shift());
  pop.classList.remove("hidden");
  try{$("streakPopOk").focus({preventScroll:true})}catch(e){}
}
function close(){
  pop.classList.add("hidden");showing=false;
  if(typeof renderLearnStrip==="function")try{renderLearnStrip()}catch(e){}
  setTimeout(pump,300);
}
$("streakPopOk").addEventListener("click",close);
pop.addEventListener("click",function(e){if(e.target===pop)close()});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&showing)close()});
function push(item){
  for(var i=0;i<queue.length;i++)if(queue[i].kind===item.kind)return;
  queue.push(item);setTimeout(pump,450);
}
window.__streakPopShow=push; /* 測試用：push({kind:"ms",n:7,card:true}) */

/* ── 每天第一次答題：發保護卡、里程碑慶祝 ── */
var _rec=recordAnswer;
recordAnswer=function(){
  var k=dayKeyOf(new Date()),first=!LS.days[k];
  var r=_rec.apply(this,arguments);
  if(first&&LS.days[k])try{firstOfDay(k)}catch(e){}
  return r;
};
function firstOfDay(k){
  var s=shieldState(),n=streakDays(),card=false,full=false;
  if(n>0&&n%7===0&&s.earned!==k){
    s.earned=k;
    if((s.n||0)<MAX){s.n=(s.n||0)+1;card=true}else full=true;
  }
  if((MS.indexOf(n)>=0||card)&&s.ms!==k){s.ms=k;push({kind:"ms",n:n,card:card,full:full})}
  if(typeof renderLearnStrip==="function")renderLearnStrip();
}

/* ── 保護卡用掉了：下次看到畫面時通知一次 ── */
function checkNote(){
  if(window.__previewMode)return;
  try{streakDays()}catch(e){} /* 跨日時讓 shieldCheck 再跑一次 */
  var s=shieldState();if(!s.note)return;
  var days=Number(String(s.note).split("|")[1])||1;
  s.note="";
  push({kind:"save",days:days});
  if(typeof renderLearnStrip==="function")try{renderLearnStrip()}catch(e){}
}
setTimeout(checkNote,2500);
document.addEventListener("visibilitychange",function(){if(!document.hidden)setTimeout(checkNote,800)});

/* ── 點「保護卡 ×N」看說明 ── */
document.addEventListener("click",function(e){
  var c=e.target.closest?e.target.closest(".shield-chip"):null;
  if(c)push({kind:"info"});
});
if(typeof renderLearnStrip==="function")try{renderLearnStrip()}catch(e){}
})();
