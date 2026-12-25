"use strict";
/* ═══════════ 英文口說跟讀／學習月報／家長獎勵後台 ═══════════
   月報、獎勵規則、徽章、口說紀錄與家長碼（雜湊）都併入進度碼。 */
if(!LS.monthly||typeof LS.monthly!=="object")LS.monthly={};
if(!Array.isArray(LS.rewards))LS.rewards=[];
if(!Array.isArray(LS.badges))LS.badges=[];
if(!LS.speak||typeof LS.speak!=="object")LS.speak={total:0,stars:0,done:{}};
if(typeof LS.parentCodeHash!=="string")LS.parentCodeHash="";
var parentUnlocked=!LS.parentCodeHash;
var lastKnownLearned=LS.learned||0;
function syncLearnedMonthly(){
  if(LS.learned>lastKnownLearned){
    monthBucket(monthKeyOf(Date.now())).learned+=LS.learned-lastKnownLearned;
  }
  lastKnownLearned=LS.learned;
}
var editingRuleId=null,deleteArmId=null;

function monthKeyOf(t){var d=new Date(t||Date.now());
  return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)}
function monthLabel(key){var p=key.split("-");return p[0]+" 年 "+Number(p[1])+" 月"}
function prevMonthKey(key){var p=key.split("-"),y=Number(p[0]),m=Number(p[1])-1;
  if(m<1){m=12;y--}return y+"-"+("0"+m).slice(-2)}
function monthBucket(key){
  if(!LS.monthly[key])LS.monthly[key]={total:0,correct:0,subj:{},days:{},
    learned:0,speakTotal:0,speakStars:0,contests:[]};
  return LS.monthly[key];
}
function trimMonthly(){
  var keys=Object.keys(LS.monthly).sort();
  while(keys.length>14){delete LS.monthly[keys.shift()]}
}
/* 第一次啟用月報：用既有答題／競賽紀錄回填，避免本月從零開始 */
(function seedMonthly(){
  if(Object.keys(LS.monthly).length)return;
  (LS.history||[]).forEach(function(h){
    if(!h||!h.t)return;
    var b=monthBucket(monthKeyOf(h.t)),s=normSubj(h.subj);
    b.total++;if(h.right)b.correct++;
    if(!b.subj[s])b.subj[s]={total:0,correct:0};
    b.subj[s].total++;if(h.right)b.subj[s].correct++;
    b.days[dayKeyOf(new Date(h.t))]=1;
  });
  syncMonthlyContests();trimMonthly();
})();
function syncMonthlyContests(){
  (LS.contests||[]).forEach(function(c){
    if(!c||!c.t)return;
    var b=monthBucket(monthKeyOf(c.t));
    var exists=b.contests.some(function(x){return x.t===c.t&&x.id===c.id});
    if(!exists){
      b.contests.push({id:c.id,name:contestDisplayName(c),score:c.score,
        total:c.total,pct:c.pct,t:c.t});
      b.contests.sort(function(a,b2){return a.t-b2.t});
      if(b.contests.length>12)b.contests=b.contests.slice(-12);
    }
  });
}

/* ── 獎勵規則 ── */
var COND_DEFS={
  correct:{label:"答對題數",unit:"題",cumulative:true,
    value:function(){var n=0;Object.keys(LS.stats).forEach(function(s){n+=LS.stats[s].correct});return n}},
  streak:{label:"連續練習天數",unit:"天",cumulative:false,
    value:function(){return streakDays()}},
  stageStars:{label:"闖關星星數",unit:"顆",cumulative:true,
    value:function(){return stageStarsTotal()}},
  contestPct:{label:"競賽模擬分數",unit:"分（%）",cumulative:false,
    value:function(){var m=0;(LS.contests||[]).forEach(function(c){if(c.pct>m)m=c.pct});return m}},
  learned:{label:"錯題學會數",unit:"題",cumulative:true,
    value:function(){return LS.learned}},
  /* 2026-12-19 新增條件 */
  subjCorrect:{label:"指定科目答對題數",unit:"題",cumulative:true,needSubj:true,
    value:function(r){var st=LS.stats[(r&&r.subj)||"國語"];return st?st.correct:0}},
  monthCorrect:{label:"本月答對題數",unit:"題",cumulative:false,
    value:function(){var b=LS.monthly[monthKeyOf(Date.now())];return b?b.correct:0}},
  accuracy:{label:"正確率",unit:"%",cumulative:false,ratio:true,maxTarget:100,minTotal:20,
    value:function(r){
      var c=0,t=0;Object.keys(LS.stats).forEach(function(k){c+=LS.stats[k].correct;t+=LS.stats[k].total});
      if(!r)return 0;
      var dt=t-(r.baseTotal||0),dc=c-(r.baseline||0);
      return dt>=20?Math.round(Math.max(0,dc)/dt*100):0;
    },
    totals:function(){var c=0,t=0;Object.keys(LS.stats).forEach(function(k){c+=LS.stats[k].correct;t+=LS.stats[k].total});return{c:c,t:t}}},
  worldFrag:{label:"世界地圖碎片數",unit:"塊",cumulative:true,
    value:function(){return worldAllGrades("frag")}},
  worldBadge:{label:"世界地圖徽章數",unit:"枚",cumulative:true,
    value:function(){return worldAllGrades("badge")}}
};
var RULE_SUBJS=["國語","數學","英文","生活","自然","社會"];
/* 世界地圖在 14 號檔：各年級加總，還沒載入時回傳 0 */
function worldAllGrades(kind){
  if(typeof plusState!=="function"||typeof worldFragments!=="function")return 0;
  var w=plusState().world||{},n=0;
  Object.keys(w).forEach(function(g){
    g=Number(g);if(!(g>=1&&g<=6))return;
    n+=kind==="badge"?worldBadges(g):worldFragments(g);
  });
  return n;
}
/* 建立或重設規則時的起點：累計型記當下數值；正確率記當下的答對數與作答數 */
function ruleBaseline(r){
  var def=COND_DEFS[r.cond]||COND_DEFS.correct;
  if(def.ratio){var tt=def.totals();r.baseline=tt.c;r.baseTotal=tt.t;return}
  r.baseTotal=0;
  r.baseline=def.cumulative?def.value(r):0;
}
function ruleProgress(r){
  var def=COND_DEFS[r.cond]||COND_DEFS.correct;
  var cur=def.ratio?def.value(r):def.cumulative?Math.max(0,def.value(r)-(r.baseline||0)):def.value(r);
  return Math.min(cur,r.target);
}
function isPayKind(k){return k==="coins"||k==="stars"}
function payAmount(r){return Math.max(1,Math.min(100,Math.round(Number(r.reward)||0)||1))}
function ruleStatus(r){
  if(r.redeemedAt)return{key:"redeemed",text:isPayKind(r.kind)?"已自動發放":"已兌換"};
  if(r.achievedAt)return{key:"wait",text:"已達成・待兌換"};
  if(!r.enabled)return{key:"off",text:"已停用"};
  return{key:"doing",text:"進行中"};
}
function condText(r){
  var def=COND_DEFS[r.cond]||COND_DEFS.correct;
  if(def.needSubj)return (r.subj||"國語")+"答對題數達到 "+r.target+" 題";
  if(def.ratio)return "正確率達到 "+r.target+"%（從設定起至少答 20 題）";
  return def.label+"達到 "+r.target+" "+def.unit;
}
function rewardText(r){
  if(r.kind==="badge")return "站內徽章："+r.reward;
  if(r.kind==="accessory")return "怪獸配件："+r.reward;
  if(r.kind==="coins")return "金幣 "+payAmount(r)+" 枚（自動發放）";
  if(r.kind==="stars")return "星星 ★"+payAmount(r)+" 顆（自動發放）";
  return r.reward;
}
function grantPay(r){
  if(!isPayKind(r.kind)||r.redeemedAt||!r.achievedAt)return;
  if(!window.award||typeof profile==="undefined"||!profile.pet)return;
  var n=payAmount(r);
  r.redeemedAt=r.achievedAt||Date.now();
  if(window.award)window.award(0,r.kind==="coins"?n:0,r.kind==="stars"?n:0,"",true);
}
function grantBadge(r){
  grantPay(r);
  if(r.kind!=="badge"&&r.kind!=="accessory")return;
  if(LS.badges.some(function(b){return b.rewardId===r.id}))return;
  LS.badges.push({rewardId:r.id,label:r.reward,icon:r.badge||"trophy",
    kind:r.kind,at:Date.now()});
  if(LS.badges.length>30)LS.badges=LS.badges.slice(-30);
}
var celebrateQueue=[],celebrateOpen=false;
function showNextCelebrate(){
  if(celebrateOpen||!celebrateQueue.length)return;
  var r=celebrateQueue.shift(),modal=$("rewardModal");
  if(!modal)return;
  celebrateOpen=true;
  $("rewardModalIcon").innerHTML=iconSVG(r.badge||"trophy","");
  $("rewardModalTitle").textContent="目標達成，太厲害了！";
  $("rewardModalCond").textContent=condText(r)+"，你做到了！";
  $("rewardModalText").textContent=rewardText(r);
  $("rewardModalNote").textContent=isPayKind(r.kind)
    ?(r.kind==="stars"?"星星已經放進你的口袋，可以去星星商店買裝扮喔！":"金幣已經放進你的口袋，可以餵小怪獸點心喔！")
    :(r.kind==="text")
    ?"獎勵已記下來，請找家長兌換喔！"
    :"已經戴到小怪獸身上了，點右下角的小怪獸看看！";
  modal.classList.remove("hidden");
  if(window.confetti)confetti();
  if(window.setPetMood)setPetMood("celebrate",3000);
  $("rewardModalOk").focus();
}
function checkRewards(silent){
  var changed=false;
  LS.rewards.forEach(function(r){
    if(r.achievedAt&&!r.redeemedAt&&isPayKind(r.kind)){grantPay(r);changed=true}
    if(!r.enabled||r.achievedAt)return;
    if(ruleProgress(r)>=r.target){
      r.achievedAt=Date.now();grantBadge(r);changed=true;
      if(!silent)celebrateQueue.push(r);
    }
  });
  renderGoals();renderRules();renderPetBadges();
  if(changed&&!silent)showNextCelebrate();
  return changed;
}
function renderGoals(){
  var panel=$("goalPanel"),list=$("goalList");
  if(!panel||!list)return;
  var show=LS.rewards.filter(function(r){
    return (r.enabled&&!r.redeemedAt)||r.achievedAt&&!r.redeemedAt;
  });
  if(!show.length){panel.classList.add("hidden");list.innerHTML="";return}
  panel.classList.remove("hidden");
  list.innerHTML=show.map(function(r){
    var def=COND_DEFS[r.cond]||COND_DEFS.correct;
    var prog=ruleProgress(r),pct=r.target?Math.round(prog/r.target*100):0;
    var done=!!r.achievedAt;
    return '<div class="goal-card'+(done?" done":"")+'">'+
      '<b>'+esc(condText(r))+'</b><br>'+
      '<span class="goal-reward">獎勵：'+esc(rewardText(r))+'</span>'+
      '<div class="goal-bar" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="'+esc(condText(r))+'進度"><i style="width:'+pct+'%"></i></div>'+
      '<span class="goal-meta">'+(done?(isPayKind(r.kind)?"已達成！獎勵已自動發給你 ★":"已達成！找家長兌換獎勵吧 ★"):
        ratioMeta(r,prog)||("目前 "+prog+" / "+r.target+" "+def.unit+"，還差 "+(r.target-prog)+" "+def.unit))+'</span></div>';
  }).join("");
}
function ratioMeta(r,prog){
  var def=COND_DEFS[r.cond];if(!def||!def.ratio)return "";
  var tt=def.totals(),n=Math.max(0,tt.t-(r.baseTotal||0));
  if(n<20)return "已答 "+n+" 題，再答 "+(20-n)+" 題就開始算正確率";
  return "目前正確率 "+prog+"%（已答 "+n+" 題），目標 "+r.target+"%";
}
function renderPetBadges(){
  var pill=$("petPill");
  if(pill){
    var old=pill.querySelector(".pill-badge");if(old)old.remove();
    if(LS.badges.length){
      var b=LS.badges[LS.badges.length-1];
      var span=document.createElement("span");
      span.className="pill-badge";span.title="最新徽章："+b.label;
      span.innerHTML='<svg viewBox="0 0 64 64" focusable="false" aria-hidden="true"><use href="#ic-'+esc(b.icon)+'"/></svg>';
      pill.appendChild(span);
    }
  }
  var panel=$("petPanel");
  if(panel){
    var row=panel.querySelector(".pet-badges");
    if(!LS.badges.length){if(row)row.remove();return}
    if(!row){
      row=document.createElement("div");row.className="pet-badges";
      row.setAttribute("aria-label","小怪獸的徽章與配件");
      var earn=panel.querySelector(".pet-earn");
      panel.insertBefore(row,earn||null);
    }
    row.innerHTML=LS.badges.map(function(b){
      return '<span class="pet-badge"><svg viewBox="0 0 64 64" focusable="false" aria-hidden="true"><use href="#ic-'+esc(b.icon)+'"/></svg>'+esc(b.label)+'</span>';
    }).join("");
  }
}

/* ── 家長後台：規則列表與表單 ── */
function renderRules(){
  var list=$("ruleList");if(!list)return;
  if(!LS.rewards.length){
    list.innerHTML='<div class="empty-note">還沒有獎勵規則。用上面的範本一鍵帶入，或自己設定第一條吧。</div>';
    return;
  }
  list.innerHTML=LS.rewards.map(function(r){
    var def=COND_DEFS[r.cond]||COND_DEFS.correct;
    var prog=ruleProgress(r),pct=r.target?Math.round(prog/r.target*100):0;
    var st=ruleStatus(r);
    var statusCls=st.key==="wait"?"wait":st.key==="redeemed"?"done":st.key==="off"?"off":"";
    return '<div class="rule-card'+(r.enabled?"":" off")+'" data-rule="'+esc(r.id)+'">'+
      '<div class="rule-head"><b style="color:var(--green);font-size:17px">'+esc(condText(r))+'</b>'+
      '<span class="rule-status '+statusCls+'">'+st.text+'</span></div>'+
      '<div>獎勵：<b style="color:var(--orange-d)">'+esc(rewardText(r))+'</b></div>'+
      '<div class="goal-bar"><i style="width:'+pct+'%"></i></div>'+
      '<div class="goal-meta" style="font-size:13.5px;color:var(--muted);font-weight:700">進度 '+prog+" / "+r.target+" "+def.unit+
      (r.achievedAt?"・達成於 "+fmtTime(r.achievedAt):"")+
      (r.redeemedAt?"・兌換於 "+fmtTime(r.redeemedAt):"")+'</div>'+
      '<div class="rule-actions">'+
      (r.achievedAt&&!r.redeemedAt&&!isPayKind(r.kind)?'<button class="btn solid" type="button" data-act="redeem">標記已兌換</button>':"")+
      (r.redeemedAt&&!isPayKind(r.kind)?'<button class="btn ghost" type="button" data-act="unredeem">取消兌換標記</button>':"")+
      '<button class="btn ghost" type="button" data-act="edit">編輯</button>'+
      '<button class="btn ghost" type="button" data-act="toggle">'+(r.enabled?"停用":"啟用")+'</button>'+
      '<button class="btn ghost" type="button" data-act="delete">'+
        (deleteArmId===r.id?"確定刪除？再點一次":"刪除")+'</button>'+
      '</div></div>';
  }).join("");
  list.querySelectorAll("[data-rule]").forEach(function(card){
    var id=card.dataset.rule;
    card.querySelectorAll("[data-act]").forEach(function(btn){
      btn.onclick=function(){ruleAction(id,btn.dataset.act)};
    });
  });
}
function findRule(id){
  for(var i=0;i<LS.rewards.length;i++)if(LS.rewards[i].id===id)return LS.rewards[i];
  return null;
}
function ruleAction(id,act){
  var r=findRule(id);if(!r)return;
  if(act==="redeem"){r.redeemedAt=Date.now();toast("已標記兌換，孩子收到獎勵了 ★")}
  else if(act==="unredeem"){r.redeemedAt=null;toast("已取消兌換標記")}
  else if(act==="toggle"){
    r.enabled=!r.enabled;deleteArmId=null;
    toast(r.enabled?"規則已啟用":"規則已停用，孩子端先看不到");
    if(r.enabled)checkRewards(true);
  }
  else if(act==="edit"){startEditRule(r);return}
  else if(act==="delete"){
    if(deleteArmId!==id){deleteArmId=id;renderRules();return}
    LS.rewards=LS.rewards.filter(function(x){return x.id!==id});
    deleteArmId=null;toast("獎勵規則已刪除");
    if(editingRuleId===id)cancelEditRule();
  }
  renderRules();renderGoals();renderPetBadges();
}
function syncRuleFormCond(){
  var def=COND_DEFS[$("ruleCond").value]||COND_DEFS.correct;
  $("ruleSubjField").classList.toggle("hidden",!def.needSubj);
  var t=$("ruleTarget");
  t.max=def.maxTarget||10000;
  if(def.maxTarget&&Number(t.value)>def.maxTarget)t.value=90;
  $("ruleTargetLabel").textContent=def.ratio?"目標正確率（%）":"目標數字（"+def.unit+"）";
}
function syncRuleFormKind(){
  var kind=$("ruleKind").value;
  var pay=isPayKind(kind);
  $("ruleBadgeField").classList.toggle("hidden",kind==="text"||pay);
  $("ruleReward").inputMode=pay?"numeric":"text";
  $("ruleRewardLabel").textContent=pay?(kind==="coins"?"金幣數量（1–100）":"星星數量（1–100）"):"獎勵內容";
  if(pay&&!/^\d+$/.test($("ruleReward").value.trim()))$("ruleReward").value=kind==="coins"?"30":"5";
  if(!pay&&/^\d+$/.test($("ruleReward").value.trim()))$("ruleReward").value="";
  $("ruleReward").placeholder=pay?"填數字，例如："+(kind==="coins"?"30":"5"):kind==="text"?"例如：週末多玩 30 分鐘":
    kind==="badge"?"徽章名稱，例如：數學小達人":"配件名稱，例如：閃亮小皇冠";
}
function startEditRule(r){
  editingRuleId=r.id;deleteArmId=null;
  $("ruleCond").value=r.cond;$("ruleTarget").value=r.target;
  $("ruleSubj").value=r.subj||"國語";syncRuleFormCond();
  $("ruleKind").value=r.kind;$("ruleReward").value=r.reward;
  $("ruleBadge").value=r.badge||"trophy";$("ruleEnabled").checked=!!r.enabled;
  syncRuleFormKind();
  $("ruleSave").textContent="儲存修改";
  $("ruleCancel").classList.remove("hidden");
  $("ruleFormMsg").textContent="編輯中："+condText(r)+"。改條件會從現在重新計算進度；已達成的規則改完會回到進行中。";
  $("ruleCond").focus();
  renderRules();
}
function cancelEditRule(){
  editingRuleId=null;
  $("ruleSave").textContent="新增獎勵規則";
  $("ruleCancel").classList.add("hidden");
  $("ruleFormMsg").textContent="";
}
function saveRule(){
  var cond=$("ruleCond").value;
  var target=Math.round(Number($("ruleTarget").value)||0);
  var kind=$("ruleKind").value;
  var reward=$("ruleReward").value.trim().slice(0,40);
  var def=COND_DEFS[cond];
  if(isPayKind(kind)){
    var amt=Number(reward.replace(/[^\d.]/g,""));
    if(!(amt>=1&&amt<=100)||Math.round(amt)!==amt){$("ruleFormMsg").textContent="請填 1 到 100 的整數，例如 "+(kind==="coins"?"30 枚金幣":"5 顆星星")+"。";$("ruleReward").focus();return}
    reward=String(amt);$("ruleReward").value=reward;
  }
  if(!def){$("ruleFormMsg").textContent="請先選達成條件。";return}
  if(target<1){$("ruleFormMsg").textContent="目標數字至少要是 1。";$("ruleTarget").focus();return}
  if(cond==="contestPct"&&target>100){$("ruleFormMsg").textContent="競賽分數目標最多 100 分。";return}
  if(def&&def.ratio&&target>100){$("ruleFormMsg").textContent="正確率目標最多 100%。";$("ruleTarget").focus();return}
  var subj=def&&def.needSubj?$("ruleSubj").value:"";
  if(subj&&RULE_SUBJS.indexOf(subj)<0)subj="國語";
  if(!reward){
    reward=kind==="badge"?"努力徽章":kind==="accessory"?"閃亮配件":"";
    if(!reward){$("ruleFormMsg").textContent="請填獎勵內容，例如「週末多玩 30 分鐘」。";$("ruleReward").focus();return}
    $("ruleReward").value=reward;
  }
  var enabled=$("ruleEnabled").checked;
  if(editingRuleId){
    var r=findRule(editingRuleId);
    if(r){
      if(r.cond!==cond||(r.subj||"")!==subj||r.achievedAt||r.kind!==kind&&(isPayKind(r.kind)||isPayKind(kind))){
        r.cond=cond;r.subj=subj;ruleBaseline(r);
        r.achievedAt=null;r.redeemedAt=null;
        LS.badges=LS.badges.filter(function(b){return b.rewardId!==r.id});
      }
      r.cond=cond;r.subj=subj;r.target=target;r.kind=kind;r.reward=reward;
      r.badge=$("ruleBadge").value;r.enabled=enabled;
      toast("獎勵規則已更新");
    }
    cancelEditRule();
  }else{
    var nr={id:"r"+Date.now().toString(36)+Math.floor(Math.random()*999),
      cond:cond,subj:subj,target:target,kind:kind,reward:reward,badge:$("ruleBadge").value,
      enabled:enabled,createdAt:Date.now(),
      baseline:0,baseTotal:0,achievedAt:null,redeemedAt:null};
    ruleBaseline(nr);LS.rewards.push(nr);
    toast("獎勵規則已新增，孩子端看得到目標了");
  }
  renderRules();renderGoals();renderPetBadges();
  checkRewards(false);
}
var RULE_PRESETS=[
  {cond:"correct",target:50,kind:"text",reward:"週末多玩 30 分鐘",badge:"trophy"},
  {cond:"streak",target:5,kind:"text",reward:"選一本喜歡的故事書",badge:"star"},
  {cond:"stageStars",target:10,kind:"badge",reward:"闖關小達人徽章",badge:"trophy"},
  {cond:"correct",target:30,kind:"stars",reward:"5",badge:"star"},
  {cond:"streak",target:3,kind:"coins",reward:"30",badge:"trophy"},
  {cond:"subjCorrect",subj:"數學",target:30,kind:"stars",reward:"10",badge:"star"},
  {cond:"accuracy",target:90,kind:"text",reward:"挑一個喜歡的點心",badge:"cookie"},
  {cond:"worldBadge",target:2,kind:"coins",reward:"50",badge:"rocket"}
];

/* ── 家長後台第一步（同台裝置）：積分總覽＋試題對錯明細 ── */
if(!Array.isArray(LS.answerLog))LS.answerLog=[];
function unitGuess(q,subj,source){
  if(q&&q.unit)return q.unit;
  if(subj==="數學"&&q&&q.q&&typeof unitOfMathText==="function"){
    try{return unitOfMathText(q.q)}catch(e){}
  }
  if(source&&source.indexOf("口說")>=0)return "口說跟讀";
  if(subj==="英文")return "單字與句型";
  if(subj==="國語")return "字詞與閱讀";
  return subj+"複習";
}
function pushAnswerLog(entry){
  LS.answerLog.unshift(entry);
  if(LS.answerLog.length>200)LS.answerLog=LS.answerLog.slice(0,200);
}
function renderPointsOverview(){
  var el=$("pointsOverview");if(!el)return;
  var r=reportData();
  var acc=r.total?Math.round(r.correct/r.total*100):null;
  var bestContest=null;
  (LS.contests||[]).forEach(function(c){
    if(!bestContest||c.pct>bestContest.pct)bestContest=c;
  });
  var petName=(typeof profile!=="undefined"&&profile.pet)?profile.pet.name:"小怪獸";
  var html='<div class="report-grid">'+
    '<div class="report-stat"><b>'+petState.stars+'</b><span>星星<br>'+esc(petName)+' Lv.'+currentPetLevel()+'・經驗 '+petState.xp+'</span></div>'+
    '<div class="report-stat"><b>'+streakDays()+' 天</b><span>連續練習</span></div>'+
    '<div class="report-stat"><b>'+stageStarsTotal()+'</b><span>闖關星星</span></div>'+
    '<div class="report-stat"><b>'+petState.coins+'</b><span>金幣</span></div>'+
    '<div class="report-stat"><b>'+r.correct+' / '+r.total+'</b><span>累計答對／答題'+(acc!=null?"（"+acc+"%）":"")+'</span></div>'+
    '<div class="report-stat"><b>'+(bestContest?bestContest.pct+" 分":"—")+'</b><span>競賽模擬最佳<br>'+
      (bestContest?esc(contestDisplayName(bestContest)):"還沒有紀錄")+'</span></div></div>';
  var order=["國語","數學","英文","生活","自然","社會"];
  var bars=order.filter(function(s){return LS.stats[s]}).map(function(s){
    var st=LS.stats[s],rate=st.total?Math.round(st.correct/st.total*100):0;
    return '<div class="subj-bar"><span>'+s+'</span><span class="track"><span class="fill" style="display:block;width:'+rate+'%"></span></span>'+
      '<span class="val">'+rate+"%（"+st.correct+"/"+st.total+"）</span></div>";
  }).join("");
  html+=bars||'<div class="empty-note">還沒有練習紀錄，完成一回合練習後，這裡會出現各科答對率。</div>';
  if(LS.contests&&LS.contests.length){
    html+='<div class="weak-note">競賽模擬最近成績：'+LS.contests.slice(-3).reverse().map(function(c){
      return esc(contestDisplayName(c))+" "+fmtScore(c.score)+"/"+c.total+" 分（"+c.pct+"%）";
    }).join("・")+"</div>";
  }
  el.innerHTML=html;
}
function renderAnswerLog(){
  var list=$("answerLogList");if(!list)return;
  var subj=$("ansFilterSubj").value,right=$("ansFilterRight").value;
  var rows=LS.answerLog.filter(function(a){
    if(subj&&a.subj!==subj)return false;
    if(right==="right"&&!a.right)return false;
    if(right==="wrong"&&a.right)return false;
    return true;
  });
  $("ansCountLine").textContent=LS.answerLog.length
    ?"共記錄 "+LS.answerLog.length+" 題，符合篩選 "+rows.length+" 題"+
      (rows.length>50?"，最多顯示最近 50 題":"")+"。點一題看答案與解析。"
    :"明細從現在開始記錄：孩子答完題，這裡就會出現每一題的對錯。";
  if(!rows.length){
    list.innerHTML='<div class="empty-note">'+(LS.answerLog.length
      ?"這個篩選條件下還沒有作答紀錄，換個科目或對錯看看。"
      :"還沒有作答明細。陪孩子完成一回合練習或挑戰，再回來這裡看。")+'</div>';
    return;
  }
  /* 精簡列表：一題一行（對錯、科目、題目），點開看答案與解析；先列 10 題 */
  var shown=renderAnswerLog.more||10;
  list.innerHTML=rows.slice(0,Math.min(shown,50)).map(function(a){
    return '<details class="ans-item ans-row'+(a.right?"":" wrong")+'"><summary>'+
      '<span class="ans-mark'+(a.right?"":" wrong")+'" aria-label="'+(a.right?"答對":"答錯")+'">'+(a.right?"✓":"✗")+'</span>'+
      '<span class="ans-subj">'+esc(a.subj)+'</span>'+
      '<span class="ans-qt">'+esc(a.q)+'</span>'+
      '<span class="ans-time">'+fmtTime(a.t)+'</span></summary>'+
      '<div class="ans-body"><p class="ans-q">'+esc(a.q)+'</p>'+
      '<p class="ans-line">'+esc(a.unit)+(a.source?"・"+esc(a.source):"")+'</p>'+
      '<p class="ans-line">孩子的答案：<b class="'+(a.right?"correct":"given-wrong")+'">'+
        esc(a.given||"（未作答）")+'</b></p>'+
      (a.right?"":'<p class="ans-line">正確答案：<b class="correct">'+esc(a.correct||"")+'</b></p>')+
      (a.ex?'<p class="ans-ex">解析：'+esc(a.ex)+'</p>':"")+
      '</div></details>';
  }).join("")
  +(rows.length>shown&&shown<50?'<button type="button" class="btn ghost ans-more">再看 '+Math.min(20,Math.min(rows.length,50)-shown)+' 題</button>':"");
  var mb=list.querySelector(".ans-more");
  if(mb)mb.onclick=function(){renderAnswerLog.more=shown+20;renderAnswerLog()};
}
function renderAdminStep1(){
  /* 2026-12-22 家長新定義：看報告免密碼，改設定才要密碼 */
  renderPointsOverview();renderAnswerLog();
}

/* ── 家長密碼：只保護改設定（獎勵／敲敲話／護眼／進度碼／雲端），看報告免密碼；雜湊存裝置、不存明文 ── */
var PARENT_HASH_KEY="monsterAcademyParentHash";
function loadParentHash(){
  try{return localStorage.getItem(PARENT_HASH_KEY)||""}catch(e){return ""}
}
function storeParentHash(){
  try{
    if(LS.parentCodeHash)localStorage.setItem(PARENT_HASH_KEY,LS.parentCodeHash);
    else localStorage.removeItem(PARENT_HASH_KEY);
  }catch(e){}
}
if(!LS.parentCodeHash)LS.parentCodeHash=loadParentHash();
parentUnlocked=false;
/* 家長裝置記住解鎖 30 天：只在用邀請碼連接過的家長手機生效，孩子裝置每次都要密碼。
   憑證綁家長密碼雜湊，改密碼／清除／重新上鎖即失效，不存明文。 */
var PARENT_REMEMBER_KEY="ma_parent_remember_until";
/* 輸入過孩子邀請碼的才算家長手機（2026-12-25；以前開過 parent.html 就算，孩子手機會被誤認） */
function isParentDevice(){try{var s=JSON.parse(localStorage.getItem("ma-parent-link-v1")||"{}");return !!s.parentToken&&!s.childToken}catch(e){return false}}
function rememberParentUnlock(){
  if(!isParentDevice()||!LS.parentCodeHash)return;
  try{localStorage.setItem(PARENT_REMEMBER_KEY,JSON.stringify({until:Date.now()+30*864e5,fp:LS.parentCodeHash}))}catch(e){}
}
function forgetParentUnlock(){try{localStorage.removeItem(PARENT_REMEMBER_KEY)}catch(e){}}
(function(){
  if(!isParentDevice()||!LS.parentCodeHash)return;
  try{
    var r=JSON.parse(localStorage.getItem(PARENT_REMEMBER_KEY)||"null");
    if(r&&r.fp===LS.parentCodeHash&&Number(r.until)>Date.now())parentUnlocked=true;
    else if(r)forgetParentUnlock();
  }catch(e){}
})();
function hashParentCode(code){
  var h1=5381,h2=52711,s="monster-academy-parent:"+code;
  for(var round=0;round<1000;round++){
    for(var i=0;i<s.length;i++){
      h1=((h1<<5)+h1+s.charCodeAt(i))>>>0;
      h2=((h2<<5)-h2+s.charCodeAt(i)+round)>>>0;
    }
  }
  return "h2."+h1.toString(36)+"."+h2.toString(36);
}
function legacyHashParentCode(code){
  var h=5381,s="monster-academy:"+code;
  for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;
  return "h"+h.toString(36);
}
function parentCodeMatches(code){
  return !!code&&(hashParentCode(code)===LS.parentCodeHash||
    legacyHashParentCode(code)===LS.parentCodeHash);
}
function setParentPassword(code){
  LS.parentCodeHash=hashParentCode(code);
  storeParentHash();
  parentUnlocked=true;
  rememberParentUnlock();
}
function clearParentPassword(){
  LS.parentCodeHash="";
  storeParentHash();
  parentUnlocked=false;
  forgetParentUnlock();
}
function renderAdminLock(){
  var lm=$("lockMonster");if(lm&&!lm.innerHTML&&typeof petSVG==="function"){try{lm.innerHTML=petStageHTML(LS.pet||"coral","idle",LS.level||1)}catch(e){}}
  var section=$("parents"),lock=$("parentLock");
  if(!section||!lock)return;
  var needsSetup=!LS.parentCodeHash;
  var locked=!parentUnlocked;
  /* 新定義：專區本身不鎖（唯讀報告直接看）；密碼面板只在要改設定時由 74 號檔叫出 */
  section.classList.remove("locked");
  if(parentUnlocked){window.__parentLockWanted=false;lock.classList.add("hidden")}
  else if(!window.__parentLockWanted)lock.classList.add("hidden");
  $("parentSetupZone").classList.toggle("hidden",!needsSetup);
  $("parentUnlockZone").classList.toggle("hidden",needsSetup);
  $("parentLockTitle").textContent=needsSetup?"首次設定家長密碼":"改設定前先驗證家長";
  $("parentLockDesc").textContent=needsSetup
    ?"看報告不用密碼。先設定一組 4–6 位數字家長密碼，之後只有改獎勵、護眼、進度碼等設定時才要輸入。"
    :"看報告不用密碼；改獎勵、敲敲話、護眼、進度碼或雲端設定前，請輸入家長密碼，避免孩子自己改。";
  var state=$("parentCodeState");
  if(state)state.textContent=LS.parentCodeHash
    ?(isParentDevice()?"家長密碼已設定：看報告免密碼，改設定解鎖一次記住 30 天；按「立即上鎖」會立刻清除。密碼只以雜湊存在這台裝置，不存明文。":"家長密碼已設定：看報告免密碼，每次開啟頁面後改設定要先輸入密碼。密碼只以雜湊存在這台裝置，不存明文。")
    :"尚未設定家長密碼。";
  var clear=$("parentCodeClear"),relock=$("adminRelock");
  if(clear)clear.classList.toggle("hidden",!LS.parentCodeHash);
  if(relock)relock.classList.toggle("hidden",!LS.parentCodeHash);
  renderAdminStep1();renderMonthly();renderRules();
  if(parentUnlocked)window.__parentLockWanted=false;
}

/* ── 學習月報 ── */
var monthlyKey=monthKeyOf(Date.now());
function monthlyKeys(){
  var set={};set[monthKeyOf(Date.now())]=1;set[prevMonthKey(monthKeyOf(Date.now()))]=1;
  Object.keys(LS.monthly).forEach(function(k){set[k]=1});
  return Object.keys(set).sort().reverse();
}
function deltaText(cur,prev,unit,invert){
  if(prev==null)return "";
  var d=cur-prev;
  if(d===0)return ' <span class="monthly-delta">（和上月相同）</span>';
  var good=invert?d<0:d>0;
  return ' <span class="monthly-delta '+(good?"up":"down")+'">（比上月 '+
    (d>0?"＋":"−")+Math.abs(d)+unit+'）</span>';
}
function monthlyData(key){
  syncMonthlyContests();
  var b=LS.monthly[key]||{total:0,correct:0,subj:{},days:{},learned:0,
    speakTotal:0,speakStars:0,contests:[]};
  var pb=LS.monthly[prevMonthKey(key)]||null;
  return{b:b,pb:pb,
    acc:b.total?Math.round(b.correct/b.total*100):null,
    pAcc:pb&&pb.total?Math.round(pb.correct/pb.total*100):null,
    practiceDays:Object.keys(b.days||{}).length};
}
function renderMonthly(){
  var sel=$("monthlySelect"),el=$("monthlyReport");
  if(!sel||!el)return;
  var keys=monthlyKeys();
  if(keys.indexOf(monthlyKey)<0)monthlyKey=keys[0];
  sel.innerHTML=keys.map(function(k){
    return '<option value="'+k+'"'+(k===monthlyKey?" selected":"")+'>'+monthLabel(k)+
      (k===monthKeyOf(Date.now())?"（本月）":"")+'</option>';
  }).join("");
  var d=monthlyData(monthlyKey),b=d.b,pb=d.pb;
  var isCurrent=monthlyKey===monthKeyOf(Date.now());
  var html='<div class="report-grid">'+
    '<div class="report-stat"><b>'+b.total+'</b><span>答題數'+
      deltaText(b.total,pb?pb.total:null," 題")+'</span></div>'+
    '<div class="report-stat"><b>'+(d.acc==null?"—":d.acc+"%")+'</b><span>答對率'+
      (d.acc!=null?deltaText(d.acc,d.pAcc," 個百分點"):"")+'</span></div>'+
    '<div class="report-stat"><b>'+d.practiceDays+' 天</b><span>本月練習天數'+
      (isCurrent?"・目前連續 "+streakDays()+" 天":"")+'</span></div>'+
    '<div class="report-stat"><b>'+b.learned+' 題</b><span>錯題學會（累計 '+LS.learned+'）</span></div></div>';
  if(!b.total&&!b.contests.length&&!b.speakTotal){
    html+='<div class="empty-note">'+monthLabel(monthlyKey)+'還沒有學習紀錄。完成練習、競賽模擬或口說跟讀後，月報就會自動整理在這裡。</div>';
  }else{
    var order=["國語","數學","英文","生活","自然","社會"];
    html+=order.filter(function(s){return b.subj[s]}).map(function(s){
      var st=b.subj[s],rate=Math.round(st.correct/st.total*100);
      var pst=pb&&pb.subj[s]?pb.subj[s]:null;
      var prate=pst&&pst.total?Math.round(pst.correct/pst.total*100):null;
      return '<div class="subj-bar"><span>'+s+'</span><span class="track"><span class="fill" style="display:block;width:'+rate+'%"></span></span>'+
        '<span class="val">'+rate+"%（"+st.correct+"/"+st.total+"）</span></div>"+
        (prate!=null?'<div style="text-align:right;font-size:13.5px;margin:-2px 0 4px">'+s+"答對率"+deltaText(rate,prate," 個百分點")+"</div>":"");
    }).join("");
    html+='<div class="report-cols"><div><h4>競賽模擬成績</h4>'+
      (b.contests.length?"<ul>"+b.contests.slice().reverse().map(function(c){
        return "<li>"+fmtTime(c.t)+"・"+esc(c.name)+"："+c.score+"/"+c.total+" 分（"+c.pct+"%）</li>";
      }).join("")+"</ul>":"<ul><li>這個月還沒有競賽模擬紀錄</li></ul>")+"</div>"+
      '<div><h4>口說與錯題</h4><ul>'+
      "<li>英文口說跟讀 "+b.speakTotal+" 次，拿到 "+b.speakStars+" 顆星</li>"+
      "<li>錯題學會 "+b.learned+" 題（累計 "+LS.learned+" 題）</li>"+
      "<li>錯題本目前待重練 "+LS.wrong.length+" 題</li>"+
      (isCurrent?"<li>目前連續練習 "+streakDays()+" 天</li>":"")+
      "</ul></div></div>";
  }
  el.innerHTML=html;
}
function monthlyText(){
  var d=monthlyData(monthlyKey),b=d.b,pb=d.pb;
  var lines=["怪獸學院學習月報・"+monthLabel(monthlyKey)];
  if(typeof profile!=="undefined"&&profile.name)
    lines.push(profile.name+"・"+profile.grade+" 年級");
  lines.push("答題 "+b.total+" 題，答對 "+b.correct+" 題"+
    (d.acc!=null?"（答對率 "+d.acc+"%）":""));
  if(pb)lines.push("和上月比較：答題 "+(b.total-pb.total>=0?"＋":"−")+Math.abs(b.total-pb.total)+" 題"+
    (d.acc!=null&&d.pAcc!=null?"，答對率 "+(d.acc-d.pAcc>=0?"＋":"−")+Math.abs(d.acc-d.pAcc)+" 個百分點":""));
  ["國語","數學","英文","生活","自然","社會"].forEach(function(s){
    var st=b.subj[s];if(!st)return;
    lines.push(s+"："+Math.round(st.correct/st.total*100)+"%（"+st.correct+"/"+st.total+"）");
  });
  lines.push("練習天數 "+d.practiceDays+" 天"+
    (monthlyKey===monthKeyOf(Date.now())?"，目前連續 "+streakDays()+" 天":""));
  lines.push("錯題學會 "+b.learned+" 題（累計 "+LS.learned+" 題），錯題本待重練 "+LS.wrong.length+" 題");
  lines.push("英文口說跟讀 "+b.speakTotal+" 次，拿到 "+b.speakStars+" 顆星");
  b.contests.forEach(function(c){
    lines.push("競賽："+c.name+" "+c.score+"/"+c.total+" 分（"+c.pct+"%）");
  });
  var active=LS.rewards.filter(function(r){return r.enabled&&!r.redeemedAt});
  active.forEach(function(r){
    lines.push("獎勵目標："+condText(r)+" → "+rewardText(r)+
      "（進度 "+ruleProgress(r)+"/"+r.target+(r.achievedAt?"，已達成待兌換":"")+"）");
  });
  return lines.join("\n");
}

/* ── 英文口說跟讀 ── */
var SPEAK_SENTENCES={
  1:[["I see a cat.","我看到一隻貓"],["This is my book.","這是我的書"],["I like red.","我喜歡紅色"],["Good morning!","早安！"]],
  2:[["This is my mother.","這是我媽媽"],["I like bananas.","我喜歡香蕉"],["The fish is blue.","這條魚是藍色的"],["I drink milk.","我喝牛奶"]],
  3:[["I am happy today.","我今天很開心"],["How is the weather?","今天天氣怎麼樣？"],["I go to the library.","我去圖書館"],["This is my pencil.","這是我的鉛筆"]],
  4:[["I usually get up at six.","我通常六點起床"],["We play together.","我們一起玩"],["The food is delicious.","食物很好吃"],["I do my homework.","我寫回家作業"]],
  5:[["I was happy yesterday.","我昨天很開心"],["He is taller than me.","他比我高"],["Exercise is important.","運動很重要"],["I visit my grandma.","我去看奶奶"]],
  6:[["See you tomorrow.","明天見"],["Go straight, please.","請直走"],["Healthy food is good.","健康食物很好"],["I remember to smile.","我記得要微笑"]]
};
var speakMode="word",speakIdx=0,speakListening=false,recognition=null;
function speakItems(){
  var g=Math.min(6,Math.max(1,currentGrade||3));
  if(speakMode==="sentence")
    return SPEAK_SENTENCES[g].map(function(s){return{text:s[0],zh:s[1],phon:""}});
  return FLASH[g].english.map(function(c){
    return{text:c[0],zh:c[2],phon:c[1]+"・"+c[3]}});
}
function currentSpeakItem(){
  var items=speakItems();
  speakIdx=((speakIdx%items.length)+items.length)%items.length;
  return items[speakIdx];
}
/* iPhone 從主畫面圖示開（App 模式）時語音辨識常卡死，改玩聽音選字 */
function speakStandaloneIOS(){
  var ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  var standalone=window.navigator.standalone===true||(window.matchMedia&&matchMedia("(display-mode: standalone)").matches);
  return ios&&standalone;
}
var speakBroken=false; /* 這次開頁辨識卡住過就不再用 */
function speakSupported(){
  /* 主畫面圖示開啟時預設改玩聽音選字；孩子按「還是試試麥克風」就讓他試（6 秒沒回應會自動退回） */
  if(speakBroken||(speakStandaloneIOS()&&!window.__speakForce))return false;
  return !!(window.SpeechRecognition||window.webkitSpeechRecognition);
}
function renderSpeak(){
  var g=Math.min(6,Math.max(1,currentGrade||3));
  var item=currentSpeakItem(),items=speakItems();
  $("speakGradeLine").textContent=g+" 年級"+(speakMode==="word"?"單字":"句子")+
    "・第 "+(speakIdx+1)+" / "+items.length+" 個・口說累計 "+LS.speak.total+" 次、"+LS.speak.stars+" 顆星";
  var word=$("speakWord");
  word.textContent=item.text;
  word.classList.toggle("sentence",speakMode==="sentence");
  $("speakPhon").textContent=item.phon||"";
  $("speakZh").textContent=item.zh;
  setSpeakStars(0);
  $("speakFeedback").textContent="";
  $("speakHeard").textContent="";
  document.querySelectorAll("#speakTabs .type-tab").forEach(function(t){
    t.classList.toggle("on",t.dataset.speak===speakMode);
  });
  var supported=speakSupported();
  $("speakMicZone").classList.toggle("hidden",!supported);
  $("speakFallback").classList.toggle("hidden",supported);
  if(!supported){
    renderSpeakOpts();
    /* 不支援的原因直接寫進下方橘色提示框，不另加一段（另加的會疊到上一個／下一個按鈕） */
    var note=document.querySelector("#speakFallback .speak-note");
    if(note){
      if(!note.dataset.def)note.dataset.def=note.innerHTML;
      note.innerHTML=speakStandaloneIOS()?"<b>從主畫面圖示開啟時，iPhone 麥克風辨識不穩</b>，先玩下面的「聽音選字」，一樣拿星星。用 Safari 開就能跟讀，也可以按下面試試看。<br><button type=\"button\" class=\"btn small\" id=\"speakTryMic\" style=\"margin-top:10px\">🎤 還是試試麥克風</button>"
        :speakBroken?"<b>麥克風辨識剛剛沒有回應</b>，先玩下面的「聽音選字」；重新整理頁面後可以再試麥克風。":note.dataset.def;
    }
  }
}
function setSpeakStars(n){
  $("speakStars").innerHTML=[1,2,3].map(function(i){
    return '<span class="'+(i<=n?"on":"")+'">★</span>'}).join("");
  $("speakStars").setAttribute("aria-label","這題拿到 "+n+" 顆星");
}
function normSpeak(s){
  return String(s||"").toLowerCase().replace(/['’]/g,"")
    .replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
}
function editDistance(a,b){
  var m=a.length,n=b.length,dp=[],i,j;
  for(i=0;i<=m;i++){dp[i]=[i]}
  for(j=0;j<=n;j++)dp[0][j]=j;
  for(i=1;i<=m;i++)for(j=1;j<=n;j++)
    dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  return dp[m][n];
}
function scoreSpeak(target,heardList){
  var t=normSpeak(target),best=0;
  heardList.forEach(function(h){
    var heard=normSpeak(h);if(!heard)return;
    var score=0;
    if(heard===t)score=3;
    else{
      var tw=t.split(" "),hw=heard.split(" ");
      if(tw.length===1){
        var d=editDistance(t,heard);
        if(d===1)score=2;
        else if(heard.indexOf(t)>=0||t.indexOf(heard)>=0)score=1;
        else if(d<=2&&t.length>=5)score=1;
      }else{
        var hit=0;
        tw.forEach(function(w){if(hw.indexOf(w)>=0)hit++});
        var ratio=hit/tw.length;
        if(ratio>=0.85)score=3;
        else if(ratio>=0.6)score=2;
        else if(ratio>=0.35)score=1;
      }
    }
    if(score>best)best=score;
  });
  return best;
}
function recordSpeak(stars,item,source,heardText){
  LS.speak.total++;LS.speak.stars+=stars;
  pushAnswerLog({t:Date.now(),subj:"英文",unit:"口說跟讀",
    source:source==="self"?"錄音自評":source==="listen"?"聽音選字":"英文口說跟讀",
    q:"跟讀："+item.text+"（"+item.zh+"）",
    given:String(heardText||(stars>0?"唸對了（"+stars+" 顆星）":"還在練習")).slice(0,200),
    correct:item.text,ex:"",right:stars>0,grade:currentGrade});
  renderAdminStep1();
  var b=monthBucket(monthKeyOf(Date.now()));
  b.speakTotal++;b.speakStars+=stars;
  LS.days[dayKeyOf(new Date())]=(LS.days[dayKeyOf(new Date())]||0)+1;
  b.days[dayKeyOf(new Date())]=1;
  var key=dayKeyOf(new Date())+"|"+speakMode+"|"+item.text;
  var firstToday=!LS.speak.done[key];
  if(firstToday){
    LS.speak.done[key]=stars;
    var keys=Object.keys(LS.speak.done);
    if(keys.length>120)keys.slice(0,keys.length-120).forEach(function(k){delete LS.speak.done[k]});
  }
  setSpeakStars(stars);
  var praise=["差一點點，再聽一次示範，慢慢唸一次看看！",
    "有唸出來了！再大聲一點、清楚一點就更棒！",
    "唸得很好，發音很清楚！",
    "太厲害了，唸得又準又順！"][stars];
  $("speakFeedback").textContent=praise+(stars>0&&firstToday?"（+"+stars+" 星星）":
    stars>0?"（今天這個已經拿過星星了，繼續練習！）":"");
  if(stars>0&&firstToday&&window.award)
    award(5,1,stars,"口說跟讀"+(source==="self"?"自評":"")+"完成");
  if(stars===3&&window.confetti)confetti();
  if(window.setPetMood)setPetMood(stars>=2?"celebrate":stars===1?"happy":"oops",2000);
  renderLearnStrip();
  $("speakGradeLine").textContent=$("speakGradeLine").textContent
    .replace(/口說累計.*$/,"口說累計 "+LS.speak.total+" 次、"+LS.speak.stars+" 顆星");
}
var speakGuard=0;
function speakReset(msg){
  clearTimeout(speakGuard);speakGuard=0;
  speakListening=false;
  $("speakMic").classList.remove("listening");
  $("speakMicHint").textContent="按下麥克風，大聲唸出上面的英文";
  if(msg)$("speakFeedback").textContent=msg;
}
function startRecognition(){
  if(speakListening){
    try{recognition&&recognition.abort()}catch(e){}
    speakReset("跟讀取消了，想唸的時候再按麥克風。");return;
  }
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR||!speakSupported()){renderSpeak();return}
  /* 示範語音還在播時先停掉，iPhone 同時播放和錄音會卡住 */
  try{if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}
  var item=currentSpeakItem();
  recognition=new SR();
  recognition.lang="en-US";
  var ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  recognition.interimResults=!ios;
  recognition.maxAlternatives=5; /* 候選多一點，評分挑最像的（55 號檔容錯）*/
  recognition.continuous=false;
  var finalHeard=[];
  var started=false,me=recognition;
  /* 逾時保護：6 秒沒開始、或開始後 12 秒沒結束，就取消並恢復按鈕 */
  clearTimeout(speakGuard);
  speakGuard=setTimeout(function(){
    if(recognition!==me)return;
    try{me.abort()}catch(e){}
    if(!started){speakBroken=true;speakReset();renderSpeak();$("speakFeedback").textContent="麥克風沒有回應，先改玩聽音選字。"}
    else speakReset("沒有聽清楚，靠近一點再按一次麥克風唸唸看。");
  },6000);
  recognition.onstart=function(){
    started=true;
    clearTimeout(speakGuard);
    speakGuard=setTimeout(function(){if(recognition!==me)return;try{me.abort()}catch(e){}speakReset("沒有聽清楚，靠近一點再按一次麥克風唸唸看。")},12000);
    speakListening=true;
    $("speakMic").classList.add("listening");
    $("speakMicHint").textContent="正在聽你唸…唸完停一下就好";
    $("speakFeedback").textContent="";
    $("speakHeard").textContent="";
  };
  recognition.onresult=function(e){
    var interim="";
    for(var i=e.resultIndex;i<e.results.length;i++){
      var res=e.results[i];
      if(res.isFinal){
        for(var j=0;j<res.length;j++)finalHeard.push(res[j].transcript);
      }else interim+=res[0].transcript;
    }
    if(interim)$("speakHeard").textContent="聽到你唸："+interim;
  };
  recognition.onerror=function(e){
    var msg="辨識出了點狀況，再試一次看看。";
    if(e.error==="not-allowed"||e.error==="service-not-allowed")
      msg="麥克風還沒允許：請家長在瀏覽器詢問時點「允許」，或到瀏覽器設定開啟麥克風權限。也可以改玩聽音選字，不用開麥克風。";
    else if(e.error==="no-speech")msg="沒有聽到聲音，靠近一點、大聲唸一次看看！";
    else if(e.error==="network")msg="網路不穩，語音辨識連不上。先聽示範跟著唸，等等再試。";
    else if(e.error==="aborted")msg="跟讀取消了，想唸的時候再按麥克風。";
    $("speakFeedback").textContent=msg;
  };
  recognition.onend=function(){
    if(recognition!==me)return;
    speakReset();
    if(finalHeard.length){
      $("speakHeard").textContent="聽到你唸："+finalHeard[0];
      recordSpeak(scoreSpeak(item.text,finalHeard),item,"recognition",finalHeard[0]);
    }
  };
  try{recognition.start()}catch(err){
    speakReset("麥克風啟動失敗，請家長確認瀏覽器麥克風權限後再試。");
  }
}
/* 不支援辨識時的替代玩法：聽音選字 */
function renderSpeakOpts(){
  var box=$("speakOpts");if(!box)return;
  var item=currentSpeakItem(),items=speakItems();
  var others=shuffle(items.filter(function(x){return x.text!==item.text})).slice(0,2);
  var opts=shuffle([item].concat(others));
  box.innerHTML="";
  opts.forEach(function(o){
    var b=document.createElement("button");
    b.type="button";b.className="speak-opt";
    b.textContent=speakMode==="word"?o.zh:o.text;
    if(speakMode==="sentence")b.lang="en";
    b.onclick=function(){
      box.querySelectorAll(".speak-opt").forEach(function(x){x.disabled=true});
      var right=o.text===item.text;
      b.classList.add(right?"right":"wrong");
      if(!right)box.querySelectorAll(".speak-opt").forEach(function(x){
        if(x.textContent===(speakMode==="word"?item.zh:item.text))x.classList.add("right");
      });
      $("speakHeard").textContent="正確答案："+item.text+"（"+item.zh+"）";
      recordSpeak(right?2:0,item,"listen");
    };
    box.appendChild(b);
  });
}
/* 錄音自評 */
var mediaRecorder=null,recordChunks=[],recordStream=null;
function toggleRecording(){
  var btn=$("speakRec");
  if(mediaRecorder&&mediaRecorder.state==="recording"){mediaRecorder.stop();return}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder){
    $("speakFeedback").textContent="這台裝置不支援錄音，可以大聲唸給家人聽，再自己打星星。";
    return;
  }
  navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
    recordStream=stream;recordChunks=[];
    mediaRecorder=new MediaRecorder(stream);
    mediaRecorder.ondataavailable=function(e){if(e.data.size)recordChunks.push(e.data)};
    mediaRecorder.onstop=function(){
      btn.textContent="重新錄音";
      var blob=new Blob(recordChunks,{type:mediaRecorder.mimeType||"audio/webm"});
      var audio=$("speakAudio");
      if(audio.src)URL.revokeObjectURL(audio.src);
      audio.src=URL.createObjectURL(blob);
      audio.classList.remove("hidden");
      recordStream.getTracks().forEach(function(t){t.stop()});
      $("speakFeedback").textContent="錄好了！播出來和示範比一比，再自己打星星。";
    };
    mediaRecorder.start();
    btn.textContent="停止錄音";
    $("speakFeedback").textContent="錄音中…大聲唸出上面的英文，唸完按停止。";
  }).catch(function(){
    $("speakFeedback").textContent="麥克風還沒允許：請家長在瀏覽器詢問時點「允許」。也可以直接大聲唸給家人聽，再自己打星星。";
  });
}

/* ── 併入既有流程 ── */
var _adminRecordAnswer=recordAnswer;
recordAnswer=function(q,right,source,grade,detail){
  _adminRecordAnswer(q,right,source,grade);
  detail=detail||{};
  var logSubj=normSubj(q&&q.subj);
  pushAnswerLog({t:Date.now(),subj:logSubj,
    unit:detail.unit||unitGuess(q,logSubj,source),source:source||"練習",
    q:String(detail.qtext||(q&&q.q)||"").slice(0,400),
    given:String(detail.given!=null?detail.given:"").slice(0,200),
    correct:String(detail.correct!=null?detail.correct:
      (q&&q.opts?q.opts[q.ans]:"")).slice(0,200),
    ex:String((q&&q.ex)||"").slice(0,300),right:!!right,
    grade:grade||currentGrade});
  renderAdminStep1();
  var b=monthBucket(monthKeyOf(Date.now())),s=normSubj(q&&q.subj);
  b.total++;if(right)b.correct++;
  if(!b.subj[s])b.subj[s]={total:0,correct:0};
  b.subj[s].total++;if(right)b.subj[s].correct++;
  b.days[dayKeyOf(new Date())]=1;
  syncLearnedMonthly();
  trimMonthly();
  checkRewards(false);
  renderMonthly();
};
var _adminAward=window.award;
window.award=function(xp,coins,stars,label,quiet){
  _adminAward(xp,coins,stars,label,quiet);
  checkRewards(false);
};
var _adminRenderParentReport=renderParentReport;
renderParentReport=function(){
  _adminRenderParentReport();
  syncLearnedMonthly();
  syncMonthlyContests();
  renderAdminStep1();
  renderMonthly();
  checkRewards(true);
};
var _adminSyncAllGrades=syncAllGrades;
syncAllGrades=function(g){
  _adminSyncAllGrades(g);
  speakIdx=0;renderSpeak();
};
function sanitizeAdminData(data){
  function num(v){var n=Number(v);return isFinite(n)?Math.max(0,Math.round(n)):0}
  function str(v,max){return typeof v==="string"?v.slice(0,max||100):""}
  LS.monthly={};
  if(data&&data.monthly&&typeof data.monthly==="object"){
    Object.keys(data.monthly).sort().slice(-14).forEach(function(k){
      if(!/^\d{4}-\d{2}$/.test(k))return;
      var src=data.monthly[k]||{},b=monthBucket(k);
      b.total=num(src.total);b.correct=Math.min(b.total,num(src.correct));
      b.learned=num(src.learned);b.speakTotal=num(src.speakTotal);b.speakStars=num(src.speakStars);
      if(src.subj&&typeof src.subj==="object")
        ["國語","數學","英文","生活","自然","社會"].forEach(function(s){
          if(src.subj[s])b.subj[s]={total:num(src.subj[s].total),
            correct:Math.min(num(src.subj[s].total),num(src.subj[s].correct))};
        });
      if(src.days&&typeof src.days==="object")
        Object.keys(src.days).slice(0,31).forEach(function(dk){
          if(/^\d{4}-\d{1,2}-\d{1,2}$/.test(dk))b.days[dk]=1;
        });
      b.contests=(Array.isArray(src.contests)?src.contests:[]).slice(-12)
        .filter(function(c){return c&&typeof c.name==="string"})
        .map(function(c){return{id:str(c.id,30),name:str(c.name,40),
          score:Math.max(0,Number(c.score)||0),total:Math.max(1,Number(c.total)||100),
          pct:Math.min(100,num(c.pct)),t:num(c.t)}});
    });
  }
  LS.rewards=(data&&Array.isArray(data.rewards)?data.rewards:[]).slice(0,30)
    .filter(function(r){return r&&COND_DEFS[r.cond]})
    .map(function(r){
      return{id:str(r.id,30)||("r"+Math.random().toString(36).slice(2,9)),
        cond:r.cond,subj:RULE_SUBJS.indexOf(r.subj)>=0?r.subj:(COND_DEFS[r.cond].needSubj?"國語":""),
        target:Math.max(1,Math.min(COND_DEFS[r.cond].maxTarget||10000,num(r.target)||1)),
        kind:["text","badge","accessory","coins","stars"].indexOf(r.kind)>=0?r.kind:"text",
        reward:str(r.reward,40)||"獎勵",badge:str(r.badge,20)||"trophy",
        enabled:r.enabled!==false,createdAt:num(r.createdAt),
        baseline:num(r.baseline),baseTotal:num(r.baseTotal),achievedAt:num(r.achievedAt)||null,
        redeemedAt:num(r.redeemedAt)||null};
    });
  LS.badges=(data&&Array.isArray(data.badges)?data.badges:[]).slice(-30)
    .filter(function(b){return b&&typeof b.label==="string"})
    .map(function(b){return{rewardId:str(b.rewardId,30),label:str(b.label,40),
      icon:str(b.icon,20)||"trophy",kind:str(b.kind,12),at:num(b.at)}});
  var sp=(data&&data.speak)||{};
  LS.speak={total:num(sp.total),stars:num(sp.stars),done:{},learned:{}};
  if(sp.done&&typeof sp.done==="object")
    Object.keys(sp.done).slice(-120).forEach(function(k){
      LS.speak.done[str(k,80)]=Math.min(3,num(sp.done[k]));
    });
  if(sp.learned&&typeof sp.learned==="object")
    Object.keys(sp.learned).slice(-3000).forEach(function(k){
      LS.speak.learned[str(k,80)]=str(sp.learned[k],12);
    });
  LS.answerLog=(data&&Array.isArray(data.answerLog)?data.answerLog:[]).slice(0,200)
    .filter(function(a){return a&&typeof a.q==="string"})
    .map(function(a){return{t:num(a.t),subj:str(a.subj,12)||"綜合",
      unit:str(a.unit,30),source:str(a.source,30),q:str(a.q,400),
      given:str(a.given,200),correct:str(a.correct,200),ex:str(a.ex,300),
      right:!!a.right,grade:Math.min(6,Math.max(1,num(a.grade)||3))}});
  var restoredHash=str(data&&data.parentCodeHash,40);
  if(restoredHash&&!LS.parentCodeHash)LS.parentCodeHash=restoredHash; /* 本機已有密碼不被進度碼覆蓋 */
  storeParentHash();
  parentUnlocked=false;
  editingRuleId=null;deleteArmId=null;cancelEditRule();
  monthlyKey=monthKeyOf(Date.now());
  lastKnownLearned=LS.learned;
}
var _adminEncodeProgress=encodeProgress;
encodeProgress=function(){
  var data=decodeProgress(_adminEncodeProgress());
  syncMonthlyContests();trimMonthly();
  data.monthly=LS.monthly;data.rewards=LS.rewards;data.badges=LS.badges;
  data.speak=LS.speak;data.parentCodeHash=""; /* 家長密碼雜湊不進進度碼，避免外流被枚舉 */
  data.answerLog=LS.answerLog;
  return encodeRawProgress(data);
};
var _adminRestoreProgress=restoreProgress;
restoreProgress=function(code){
  var data=null;
  try{data=decodeProgress(code)}catch(e){}
  _adminRestoreProgress(code);
  sanitizeAdminData(data);
  renderAdminLock();renderGoals();renderPetBadges();renderSpeak();renderAdminStep1();
  checkRewards(true);
};

/* ── 事件綁定與初始化 ── */
document.querySelectorAll("#speakTabs .type-tab").forEach(function(t){
  t.onclick=function(){speakMode=t.dataset.speak;speakIdx=0;renderSpeak()};
});
$("speakListen").onclick=function(){
  if(!speakText(currentSpeakItem().text,"en-US"))
    toast("這台裝置沒有語音功能，請大人唸給你聽喔");
};
$("speakPrev").onclick=function(){speakIdx--;renderSpeak()};
$("speakNext").onclick=function(){speakIdx++;renderSpeak()};
$("speakMic").onclick=startRecognition;
$("speakRec").onclick=toggleRecording;
document.querySelectorAll("[data-self-star]").forEach(function(b){
  b.onclick=function(){recordSpeak(Number(b.dataset.selfStar),currentSpeakItem(),"self")};
});
$("rewardModalOk").onclick=function(){
  $("rewardModal").classList.add("hidden");
  celebrateOpen=false;showNextCelebrate();
};
$("monthlySelect").onchange=function(){monthlyKey=this.value;renderMonthly()};
$("ansFilterSubj").onchange=renderAnswerLog;
$("ansFilterRight").onchange=renderAnswerLog;
$("copyMonthly").onclick=function(){
  var text=monthlyText();
  if(navigator.clipboard)navigator.clipboard.writeText(text).then(
    function(){toast("月報已複製，可以貼到 LINE 分享")},
    function(){$("progressCode").value=text;toast("月報已放進進度碼框框，請長按複製")});
  else{$("progressCode").value=text;toast("月報已放進進度碼框框，請長按複製")}
};
$("downloadMonthly").onclick=function(){
  var blob=new Blob(["\ufeff"+monthlyText()],{type:"text/plain;charset=utf-8"});
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="怪獸學院學習月報-"+monthlyKey+".txt";
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href)},2000);
  toast("月報已下載，可以列印或傳給家人");
};
$("ruleKind").onchange=syncRuleFormKind;
$("ruleCond").onchange=syncRuleFormCond;
$("ruleSave").onclick=saveRule;
$("ruleCancel").onclick=function(){cancelEditRule();renderRules()};
document.querySelectorAll("[data-preset]").forEach(function(b){
  b.onclick=function(){
    var p=RULE_PRESETS[Number(b.dataset.preset)];
    cancelEditRule();
    $("ruleCond").value=p.cond;$("ruleSubj").value=p.subj||"國語";syncRuleFormCond();$("ruleTarget").value=p.target;
    $("ruleKind").value=p.kind;$("ruleReward").value=p.reward;
    $("ruleBadge").value=p.badge;$("ruleEnabled").checked=true;
    syncRuleFormKind();
    $("ruleFormMsg").textContent="範本已帶入，確認後按「新增獎勵規則」。";
  };
});
$("parentSetupSave").onclick=function(){
  var code=$("parentSetupCode").value.trim();
  var code2=$("parentSetupCode2").value.trim();
  if(!/^\d{4,6}$/.test(code)){
    $("adminLockMsg").textContent="家長密碼要是 4–6 位數字。";
    $("parentSetupCode").focus();return;
  }
  if(code!==code2){
    $("adminLockMsg").textContent="兩次輸入的密碼不一樣，再確認一次。";
    $("parentSetupCode2").focus();return;
  }
  setParentPassword(code);
  $("parentSetupCode").value="";$("parentSetupCode2").value="";
  $("adminLockMsg").textContent="";
  renderAdminLock();
  toast("家長密碼已設定，可以改設定了");
};
var unlockFails=0,unlockLockUntil=0;
try{unlockLockUntil=Number(localStorage.getItem("ma-parent-lock-until")||0)||0}catch(e){}
$("adminUnlock").onclick=function(){
  if(Date.now()<unlockLockUntil){
    $("adminLockMsg").textContent="家長密碼試太多次了，請等 "+Math.ceil((unlockLockUntil-Date.now())/1000)+" 秒再試。";
    return;
  }
  var code=$("adminCodeInput").value.trim();
  if(parentCodeMatches(code)){
    unlockFails=0;
    parentUnlocked=true;rememberParentUnlock();$("adminCodeInput").value="";
    $("adminLockMsg").textContent="";
    window.__parentLockWanted=false;renderAdminLock();toast("已驗證家長，可以改設定了");
  }else{
    unlockFails++;
    if(unlockFails>=5){
      unlockFails=0;unlockLockUntil=Date.now()+60000;
      try{localStorage.setItem("ma-parent-lock-until",String(unlockLockUntil))}catch(e){}
      $("adminLockMsg").textContent="家長密碼連續錯誤 5 次，先休息 60 秒再試。";
    }else{
      $("adminLockMsg").textContent="家長密碼不正確，再試一次。忘記密碼可以點「忘記密碼？」，用進度碼或重置找回，不會刪除學習進度。";
    }
  }
};
$("adminCodeInput").addEventListener("keydown",function(e){
  if(e.key==="Enter"){e.preventDefault();$("adminUnlock").click()}
});
$("parentForgotToggle").onclick=function(){
  $("parentForgotZone").classList.toggle("hidden");
};
$("parentForgotByCode").onclick=function(){
  var data=null;
  try{data=decodeProgress($("parentForgotCode").value)}catch(e){}
  if(!data||!data.profile){
    $("adminLockMsg").textContent="進度碼不正確，請確認有完整貼上之前保存的進度碼。";
    return;
  }
  /* 進度碼必須是這位小朋友本人的（名字＋年級相符），自己捏的碼不能重置家長密碼 */
  if(typeof profile!=="undefined"&&profile.name&&
     (String(data.profile.name||"")!==String(profile.name)||
      Number(data.profile.grade||0)!==Number(profile.grade||0))){
    $("adminLockMsg").textContent="這組進度碼不是這位小朋友的，不能用來重置家長密碼。請貼之前為這位小朋友保存的進度碼，或用下方成人驗證重置。";
    return;
  }
  clearParentPassword();
  $("parentForgotCode").value="";
  $("parentForgotZone").classList.add("hidden");
  $("adminLockMsg").textContent="已用進度碼驗證，舊密碼已清除（學習進度沒有刪除）。請設定一組新家長密碼。";
  renderAdminLock();
  $("parentSetupCode").focus();
};
var resetArmed=false;
$("parentResetCode").onclick=function(){
  if(!resetArmed){
    resetArmed=true;
    this.textContent="確定重置？再點一次（不刪學習進度）";
    $("adminLockMsg").textContent="重置只會清除家長密碼，學習進度、星星、錯題和獎勵紀錄都保留。確定請再點一次。";
    return;
  }
  resetArmed=false;
  this.textContent="重置家長密碼";
  clearParentPassword();
  $("parentForgotZone").classList.add("hidden");
  $("adminLockMsg").textContent="家長密碼已重置，學習進度完整保留。請設定一組新家長密碼。";
  renderAdminLock();
  $("parentSetupCode").focus();
};
$("parentCodeSave").onclick=function(){
  var code=$("parentCodeNew").value.trim();
  if(!/^\d{4,6}$/.test(code)){
    toast("家長密碼要是 4–6 位數字");$("parentCodeNew").focus();return;
  }
  setParentPassword(code);
  $("parentCodeNew").value="";
  renderAdminLock();
  toast("家長密碼已更新，之後改設定要用新密碼");
};
$("parentCodeClear").onclick=function(){
  clearParentPassword();
  renderAdminLock();
  toast("家長密碼已清除，改設定前請重新設定一組新密碼");
  $("parents").scrollIntoView({behavior:"smooth",block:"start"});
};
$("adminRelock").onclick=function(){
  parentUnlocked=false;forgetParentUnlock();renderAdminLock();
  toast("設定已上鎖，看報告仍可直接看");
  $("parents").scrollIntoView({behavior:"smooth",block:"start"});
};
$("gateStart").addEventListener("click",function(){
  renderSpeak();renderGoals();renderPetBadges();renderAdminLock();
});
syncRuleFormKind();
renderSpeak();renderGoals();renderPetBadges();renderAdminLock();
checkRewards(true);

/* 「還是試試麥克風」：只在這次開頁有效，不存檔 */
document.addEventListener("click",function(e){
  if(!e.target.closest||!e.target.closest("#speakTryMic"))return;
  window.__speakForce=true;speakBroken=false;renderSpeak();
});
