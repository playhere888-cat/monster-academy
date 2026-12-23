"use strict";
/* ═══════════ 63：合併重複的模式（2026-12-21，使用者同意「照計畫合併」）═══════════
   1. 每日挑戰併進今日任務：挑戰頁不再有「每日」分頁（預設闖關）；做完今日任務的成績畫面多一個
      「加分回合」按鈕，玩的就是原本的每日挑戰（同一組題目、題型混合、獎勵與 dailyDone 紀錄都不變）。
      節慶卡的「去玩加分回合」也直接開加分回合（data-daily-bonus）。
   2. 錯題收成一個出口：錯題本的「全部錯題重練一輪」改成「打錯題魔王」，一個人就能打、不用雲端。
      題目和原本重練一樣（到期複習＋錯題本），答對照原本規則移出錯題本、排間隔複習；
      魔王血量＝題數，答對扣 1 血，連續答對第 3 題起每題扣 2 血。不另外發獎、不新增存檔欄位。
      精熟試煉、家長指派的弱點專練、地圖上的組隊魔王都不變。 */
(function(){
function $(id){return document.getElementById(id)}
function ic(n){return typeof iconSVG==="function"?iconSVG(n):""}

/* ── 1. 每日挑戰 → 今日任務加分回合 ── */
var tabs=$("modeTabs");
if(tabs){
  tabs.classList.add("mm-two");
  if(typeof chMode!=="undefined"&&chMode==="daily"&&typeof renderChallengeSetup==="function"){chMode="stage";renderChallengeSetup()}
}
function backToStage(){if(typeof chMode!=="undefined"&&chMode==="daily")chMode="stage"}
["chBack","chQuit"].forEach(function(id){
  document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest("#"+id))backToStage()},true);
});
function startDailyBonus(){
  if(typeof startDaily!=="function")return;
  if(typeof window.resetChallengePlay==="function")window.resetChallengePlay();
  var sec=$("challenge");if(sec)sec.scrollIntoView({behavior:"smooth",block:"start"});
  chMode="daily";
  setTimeout(function(){
    $("chResult").classList.add("hidden");
    startDaily();
  },350);
}
window.startDailyBonus=startDailyBonus;
document.addEventListener("click",function(e){
  var a=e.target.closest&&e.target.closest("[data-daily-bonus]");
  if(!a)return;e.preventDefault();startDailyBonus();
});

/* 今日任務做完，成績畫面加「加分回合」 */
var missionRun=false;
document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest("[data-mission]"))missionRun=true},true);
if(typeof startQuiz==="function"){var _sq=startQuiz;startQuiz=function(){missionRun=false;return _sq.apply(this,arguments)}}
var qq=$("qQuit");if(qq)qq.addEventListener("click",function(){missionRun=false});
function dailyDoneToday(){
  try{return !!dailyDone[todayKey()+"-"+chGrade]}catch(e){return false}
}
if(typeof showResult==="function"){
  var _res=showResult;
  showResult=function(){
    var was=missionRun;missionRun=false;
    var r=_res.apply(this,arguments);
    try{
      if(was){
        var box=$("quizResult"),acts=box&&box.querySelector(".qactions");
        if(acts&&!$("mmBonus")){
          var done=dailyDoneToday(),n=diffOf(chGrade).daily;
          var b=document.createElement("button");b.type="button";b.id="mmBonus";b.className="btn solid";
          b.innerHTML=ic("calendar-sun")+(done?"再玩一次加分回合（不重複給獎）":"加分回合 "+n+" 題");
          b.onclick=startDailyBonus;
          acts.insertBefore(b,acts.firstChild);
          var p=document.createElement("p");p.className="mm-bonus-note";
          p.textContent=done?"今天的加分回合已經玩過了，想再挑戰也可以。":"今日任務完成！再玩加分回合：是非、填空、配對混著來，完成多拿星星。";
          acts.parentNode.insertBefore(p,acts);
        }
      }
    }catch(e){}
    return r;
  };
}

/* ── 2. 錯題本 → 打錯題魔王（一個人） ── */
var boss={on:false,pending:false,hp:0,max:0,streak:0,beaten:false,dmg:0};
var wa=$("wrongAll");
if(wa&&typeof startWrongRetry==="function"&&typeof showWrongQuestion==="function"){
  wa.innerHTML=ic("flame")+"打錯題魔王";
  var _waClick=wa.onclick;
  wa.onclick=function(e){boss.pending=true;try{return _waClick&&_waClick.call(this,e)}finally{boss.pending=false}};
  var _swr=startWrongRetry;
  startWrongRetry=function(items){
    boss.on=boss.pending;boss.streak=0;boss.beaten=false;boss.dmg=0;
    var r;
    try{r=_swr.apply(this,arguments)}finally{
      if(boss.on){boss.max=boss.hp=Math.max(1,(typeof wrongQueue!=="undefined"&&wrongQueue.length)||1);drawHud()}
    }
    return r;
  };
  var _sw=showWrongQuestion;
  showWrongQuestion=function(){
    var r=_sw.apply(this,arguments);
    try{
      if(!boss.on)return r;
      if(typeof wrongQueue!=="undefined"&&!wrongQueue.length){
        var end=document.createElement("p");end.className="mm-boss-end";
        end.textContent=boss.beaten?"🎉 你打倒了錯題魔王！"
          :"👹 錯題魔王還剩 "+boss.hp+" / "+boss.max+" 血，答錯的題目還在錯題本，明天再來打！";
        var box=$("wrongPlay");box.insertBefore(end,box.firstChild);
        boss.on=false;teamHit(boss.dmg,end);
      }else drawHud();
    }catch(e){}
    return r;
  };
  if(typeof recordAnswer==="function"){
    var _rec=recordAnswer;
    recordAnswer=function(q,right,source){
      var r=_rec.apply(this,arguments);
      try{
        if(boss.on&&(source==="錯題重練"||source==="間隔複習")&&typeof wrongCurrent!=="undefined"&&q===wrongCurrent){
          var hit=0;
          if(right){boss.streak++;hit=boss.streak>=3?2:1;boss.hp=Math.max(0,boss.hp-hit);boss.dmg+=hit}else boss.streak=0;
          if(right&&boss.hp===0&&!boss.beaten){
            boss.beaten=true;
            if(window.toast)toast("打倒錯題魔王了！剩下的錯題小怪獸也一起收服吧");
          }
          drawHud(hit);
        }
      }catch(e){}
      return r;
    };
  }
}
function drawHud(hit){
  var box=$("wrongPlay");if(!box||!boss.on)return;
  var hud=$("mmBossHud");
  if(!hud){hud=document.createElement("div");hud.id="mmBossHud";hud.className="mm-boss";box.insertBefore(hud,box.firstChild)}
  else if(hud.parentNode!==box||box.firstChild!==hud)box.insertBefore(hud,box.firstChild);
  var pct=boss.max?Math.round(boss.hp/boss.max*100):0;
  hud.innerHTML='<div class="mm-boss-top"><span class="mm-boss-face" aria-hidden="true">👹</span><b>錯題魔王</b>'+
    '<span>'+(boss.beaten?"被你打倒了！":"血量 "+boss.hp+" / "+boss.max)+'</span></div>'+
    '<div class="mm-boss-bar" role="progressbar" aria-valuemin="0" aria-valuemax="'+boss.max+'" aria-valuenow="'+boss.hp+'"><i style="width:'+pct+'%"></i></div>'+
    '<p class="mm-boss-tip">'+(boss.beaten?"魔王已經被打倒了，剩下的錯題一起收服吧！":
      hit===2?"連擊爆擊！魔王扣 2 血":hit===1?"答對了！魔王扣 1 血":
      boss.streak===2?"連對 2 題，再對一題就爆擊":"答對扣 1 血，連續答對 3 題起每題扣 2 血")+"</p>"+
    '<p class="mm-boss-tip mm-boss-kind">錯題魔王不會輸：答錯的題目留在錯題本，下次再打。有組隊的話，打掉的血也算進本週組隊魔王。</p>';
}
/* 錯題魔王只有一種（2026-12-23）：錯題本自己打的血，有隊伍時也算進本週組隊魔王
   （後端 /api/team/hit 每人每天上限 30 血、沒隊伍回 404 就不顯示；不送任何題目或個資） */
function teamHit(dmg,end){
  if(!dmg||window.__previewMode)return;
  var c={};try{c=JSON.parse(localStorage.getItem("ma-cloud-v1")||"{}")||{}}catch(e){}
  if(!c.token)return;
  var api=(c.api||"https://monster-academy.playhere888.workers.dev").replace(/\/+$/,"");
  try{
    fetch(api+"/api/team/hit",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+c.token},
      body:JSON.stringify({correct:Math.min(20,dmg)})}).then(function(r){return r.ok?r.json():null}).then(function(d){
      if(d&&d.damage>0&&end&&end.parentNode)end.textContent+=" 你的隊伍組隊魔王也被打掉 "+d.damage+" 血！";
    }).catch(function(){});
  }catch(e){}
}
window.__modeMerge={boss:boss,startDailyBonus:startDailyBonus}; /* 測試用 */
})();
