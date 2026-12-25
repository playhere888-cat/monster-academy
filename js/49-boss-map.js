/* 49：錯題魔王移入世界地圖（2026-12-20）
   魔王住在地圖飛船旁的最終關：收集星星碎片解鎖，2–4 人組隊，
   隊員怪獸站在魔王格旁，打魔王用自己的錯題、答對扣血。
   魔王每週換屬性科目、血量逐週變強（後端依週計算），
   打贏全隊領限定徽章＋星星（每週一次）。好同學頁只留監督牆與週挑戰。 */
(function(){
"use strict";
function el(id){return document.getElementById(id)}
function esc(s){return String(s==null?"":s).replace(/[&<>\"']/g,function(c){
  return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
var API_DEFAULT="https://monster-academy.playhere888.workers.dev";
function cloud(){try{var s=JSON.parse(localStorage.getItem("ma-cloud-v1")||"{}");
  if(!s.api)s.api=API_DEFAULT;return s}catch(e){return{api:API_DEFAULT}}}
function api(path,opts){
  var s=cloud();opts=opts||{};
  var h={"Content-Type":"application/json"};
  if(s.token)h.Authorization="Bearer "+s.token;
  return fetch(s.api.replace(/\/+$/,"")+path,{method:opts.method||"GET",headers:h,
    body:opts.body?JSON.stringify(opts.body):undefined}).then(function(r){
    return r.json().catch(function(){return{}}).then(function(d){
      if(!r.ok){var e=new Error(d.error||("雲端回應錯誤（"+r.status+"）"));e.status=r.status;throw e}return d})});
}
/* 本週魔王屬性：週一換科目，血量等級同步後端（120 起、每週 +20、8 週循環） */
var BOSS_SUBJS=["國語","數學","英文","自然","社會"];
function weekIndex(){
  var d=new Date();var dow=(d.getDay()+6)%7;d.setHours(0,0,0,0);
  d.setDate(d.getDate()-dow);
  return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/(7*86400000));
}
function bossInfo(){
  var w=weekIndex(),lv=1+(w%8);
  return{subj:BOSS_SUBJS[w%BOSS_SUBJS.length],level:lv,hp:120+(lv-1)*20,week:w};
}
var NEED_FRAG=6; /* 收集 6 塊碎片解鎖魔王戰 */
var state=null,loading=false;
function fragments(){
  try{return (typeof worldFragments==="function")?worldFragments():0}catch(e){return 0}
}
function rewardKey(){return "ma-boss-reward-"+bossInfo().week}
/* 魔王獎勵（2026-12-20 改）：由後端記錄每人每週只能領一次、要有出手打魔王才算，
   換裝置、清資料都不會重複領；舊版後端沒有 /api/team/claim 時退回本機記錄。 */
var claiming=false;
function giveReward(){
  try{localStorage.setItem(rewardKey(),"1")}catch(e){}
  if(typeof award==="function")award(50,30,20,"🏆 打敗本週錯題魔王・限定徽章「魔王剋星」");
}
function claimReward(){
  try{if(localStorage.getItem(rewardKey()))return}catch(e){return}
  if(claiming)return;claiming=true;
  api("/api/team/claim",{method:"POST",body:{}}).then(function(d){
    claiming=false;
    if(d.granted){giveReward();msg("🏆 領到限定徽章「魔王剋星」＋20 顆星星！");setTimeout(refresh,600)}
    else if(d.reason)msg(d.reason);
  }).catch(function(e){
    claiming=false;
    if(e.status===404&&/找不到這個功能/.test(e.message))giveReward(); /* 舊版後端 */
  });
}
function memberChips(t){
  return "<div style=\"display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:10px 0\">"+
    t.members.map(function(m){
      return "<div style=\"text-align:center;min-width:64px\">"+
        "<div style=\"font-size:34px;line-height:1.2\">"+(m.isMe?"🦖":"👾")+"</div>"+
        "<div style=\"font-weight:800;color:#24513a;font-size:14px\">"+esc(m.nickname)+(m.isMe?"（我）":"")+"</div>"+
        "<div style=\"color:#7a2e2e;font-size:13px\">打了 "+m.contributed+" 血</div></div>";
    }).join("")+
    "<div style=\"text-align:center;min-width:64px\">"+
    "<div style=\"font-size:44px;line-height:1.1\">👹</div>"+
    "<div style=\"font-weight:800;color:#7a2e2e;font-size:14px\">魔王</div></div></div>";
}
function invitesHtml(){
  var list=(state&&state.teamInvites)||[];if(!list.length)return "";
  return "<div style=\"background:#fff4e5;border:2px solid #f0b429;border-radius:14px;padding:10px 12px;margin:10px 0\">"+
    list.map(function(v){
      return "<div style=\"margin:6px 0;line-height:1.6\"><b>"+esc(v.from)+"</b> 邀你加入「"+esc(v.teamName)+"」一起打魔王"+
        "<div style=\"display:flex;gap:8px;margin-top:6px;flex-wrap:wrap\">"+
        "<button type=\"button\" class=\"btn solid\" data-teamresp=\""+esc(v.id)+"\" data-acc=\"1\">好，加入</button>"+
        "<button type=\"button\" class=\"btn ghost\" data-teamresp=\""+esc(v.id)+"\" data-acc=\"0\">這週先不要</button></div></div>";
    }).join("")+"<p style=\"margin:4px 0 0;font-size:13px;color:#8a5a5a\">一週只能加入一隊。</p></div>";
}
function render(){
  var box=el("bossMapCard");if(!box)return;
  var b=bossInfo(),frag=fragments(),unlocked=frag>=NEED_FRAG;
  var head="<h3 style=\"margin:0 0 4px;color:#7a2e2e\">👹 最終關・錯題魔王</h3>"+
    "<p style=\"margin:0;color:#8a5a5a;line-height:1.7\">魔王就住在飛船旁邊！本週是<b>"+b.subj+
    "魔王 Lv."+b.level+"</b>（"+b.hp+" 血，下週更強）。和好同學組隊，答對自己的錯題就扣魔王血，連續答對 3 題起每題爆擊扣 2 血（在錯題本自己打錯題魔王，扣的血也算進來），"+
    "打贏全隊領限定徽章＋20 顆星星。</p>";
  if(!unlocked){
    box.innerHTML=head+"<p style=\"font-weight:800;color:#7a2e2e;margin:10px 0 0\">🔒 收集 "+
      NEED_FRAG+" 塊星星碎片解鎖（目前 "+frag+" / "+NEED_FRAG+"），先去地點格子冒險吧！</p>"+invitesHtml()+
      (state&&state.team?"<p style=\"color:#7a2e2e\">你本週已在「"+esc(state.team.name)+"」隊伍裡。</p>"+
        "<button type=\"button\" class=\"btn ghost\" id=\"bossLeave\">離開隊伍</button>"+
        "<p id=\"bossMsg\" role=\"status\" style=\"min-height:24px;color:#7a2e2e\"></p>":"");
    bind();return;
  }
  if(!cloud().token){
    box.innerHTML=head+"<p style=\"line-height:1.8;margin:10px 0 0\">組隊打魔王需要家長雲端帳號（免費）。"+
      "請家長到<b>家長專區 → 雲端跨裝置同步</b>註冊或登入，再用好友碼加好同學一起組隊。</p>";
    return;
  }
  if(!state){box.innerHTML=head+"<p style=\"margin:10px 0 0\">載入隊伍中…</p>";return}
  var html=head+invitesHtml();
  if(!state.team){
    html+="<p style=\"line-height:1.8;color:#8a5a5a\">還沒有隊伍。建立隊伍後邀 1–3 位好同學（共 2–4 人）就能開打，"+
      "每人每天最多打 30 血。</p>"+
      "<button type=\"button\" class=\"btn solid\" id=\"bossTeamCreate\">🛡️ 建立我的隊伍</button>";
  }else{
    var t=state.team,pct=Math.max(0,Math.round(t.bossHp/t.bossMax*100));
    html+="<div style=\"font-size:20px;font-weight:800;color:#7a2e2e;margin-top:8px\">"+
      b.subj+"魔王 Lv."+b.level+"・"+esc(t.name)+"</div>"+memberChips(t)+
      "<div style=\"background:#f3d9d9;border-radius:999px;height:20px;margin:8px 0;overflow:hidden\">"+
      "<div style=\"background:#e05252;height:100%;width:"+pct+"%\"></div></div>"+
      "<div style=\"font-weight:700;color:#7a2e2e\">"+(t.defeated?
        "🎉 魔王被打敗了！全隊都是英雄，下週魔王更強再來挑戰！":
        "魔王還剩 "+t.bossHp+" / "+t.bossMax+" 血")+"</div>";
    var pending=t.pending||[];
    if(t.defeated){
      if(t.claimed)html+="<p style=\"font-weight:800;color:#24513a\">🏆 本週獎勵已領：限定徽章「魔王剋星」＋20 顆星星</p>";
      else setTimeout(claimReward,0);
    }
    if(pending.length)
      html+="<p style=\"color:#8a5a5a;margin:6px 0\">等待同意："+pending.map(function(x){return esc(x.nickname)}).join("、")+"</p>";
    var invitable=t.defeated?[]:(state.friends||[]).filter(function(f){
      return t.members.length+pending.length<4&&!t.members.some(function(m){return m.code===f.code})&&
        !pending.some(function(x){return x.code===f.code})});
    if(invitable.length)
      html+="<div style=\"display:flex;gap:8px;flex-wrap:wrap;margin-top:10px\">"+
        invitable.map(function(f){
          return "<button type=\"button\" class=\"btn ghost\" data-bossadd=\""+esc(f.code)+
            "\">🛡️ 邀 "+esc(f.nickname)+" 進隊伍</button>"}).join("")+"</div>";
    if(t.members.length<2)
      html+="<p style=\"color:#7a2e2e\">再邀 1 位好同學進隊伍，湊滿 2 人就能開打。</p>";
    html+="<div style=\"display:flex;gap:8px;flex-wrap:wrap;margin-top:10px\">"+
      (t.defeated||t.members.length<2?"":"<button type=\"button\" class=\"btn solid\" id=\"bossFight\">⚔️ 打魔王（10 題錯題）</button>")+
      "<button type=\"button\" class=\"btn ghost\" id=\"bossLeave\">離開隊伍</button></div>"+
      "<p id=\"bossMsg\" role=\"status\" style=\"min-height:24px;color:#7a2e2e\"></p>"+
      "<div id=\"bossQuiz\"></div>";
  }
  box.innerHTML=html;
  bind();
}
function msg(t){var m=el("bossMsg");if(m)m.textContent=t;else if(window.toast)toast(t)}
function refresh(){
  if(loading||!cloud().token)return;
  loading=true;
  api("/api/friends").then(function(d){state=d;loading=false;render()})
    .catch(function(e){loading=false;var box=el("bossMapCard");
      if(box)box.innerHTML="<p style=\"line-height:1.8\">魔王載入失敗："+esc(e.message)+
        "<br>請確認家長已登入雲端帳號，再重新打開地圖。</p>"});
}
function bind(){
  var tc=el("bossTeamCreate");
  if(tc)tc.onclick=function(){api("/api/team/create",{method:"POST",body:{}})
    .then(refresh).catch(function(e){msg(e.message)})};
  var tl=el("bossLeave");
  if(tl)tl.onclick=function(){if(window.confirm("確定離開本週隊伍嗎？"))
    api("/api/team/leave",{method:"POST",body:{}}).then(refresh).catch(function(e){msg(e.message)})};
  var tf=el("bossFight");
  if(tf)tf.onclick=startBossQuiz;
  document.querySelectorAll("[data-bossadd]").forEach(function(btn){
    btn.onclick=function(){api("/api/team/add",{method:"POST",
      body:{code:btn.getAttribute("data-bossadd")}})
      .then(function(d){if(d&&d.invited)msg("已邀請 "+(d.nickname||"好同學")+"，等他按同意就會進隊伍。");refresh()})
      .catch(function(e){msg(e.message)})};});
  document.querySelectorAll("[data-teamresp]").forEach(function(btn){
    btn.onclick=function(){
      var acc=btn.getAttribute("data-acc")==="1";
      api("/api/team/respond",{method:"POST",body:{inviteId:btn.getAttribute("data-teamresp"),accept:acc}})
        .then(function(d){msg(d.joined?"已加入「"+(d.teamName||"隊伍")+"」，一起打魔王！":"已婉拒這次邀請。");refresh()})
        .catch(function(e){msg(e.message);refresh()})};});
}
/* 打魔王：優先自己本週屬性科目的錯題，再補其他錯題，不夠用題庫補滿 10 題 */
function bossQuestions(){
  var b=bossInfo(),qs=[],seen={};
  function push(q){if(q&&q.q&&!seen[q.q]&&q.opts&&q.opts.length>=2){
    seen[q.q]=1;
    var pairs=q.opts.map(function(o,i){return{o:o,right:i===q.ans}});
    for(var i=pairs.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=pairs[i];pairs[i]=pairs[j];pairs[j]=t}
    qs.push({q:q.q,opts:pairs.map(function(x){return x.o}),
      ans:pairs.map(function(x){return x.right}).indexOf(true),ex:q.ex||""})}}
  if(typeof LS!=="undefined"&&LS.wrong){
    LS.wrong.filter(function(w){return w.subj===b.subj}).forEach(push);
    LS.wrong.forEach(push);
  }
  qs=qs.slice(0,10);
  if(qs.length<10&&typeof BANK!=="undefined"){
    var g=(typeof profile!=="undefined"&&profile.grade)||3;
    var pool=((BANK[g]&&BANK[g][b.subj])||[]).map(function(q){
      return{q:q[0],opts:q[1],ans:q[2],ex:q[3]||""}});
    if(!pool.length&&typeof subjectsOf==="function")
      mixSubjects(g).forEach(function(s){(BANK[g]&&BANK[g][s]||[]).forEach(function(q){
        pool.push({q:q[0],opts:q[1],ans:q[2],ex:q[3]||""})})});
    pool.sort(function(){return Math.random()-.5});
    for(var i=0;i<pool.length&&qs.length<10;i++)push(pool[i]);
  }
  return qs.slice(0,10);
}
function startBossQuiz(){
  var host=el("bossQuiz");if(!host)return;
  var qs=bossQuestions();
  if(!qs.length){host.innerHTML="<p>目前沒有題目可以打，先去練習幾題再回來。</p>";return}
  /* 2026-12-21 魔王規則：連擊爆擊。答對扣 1 血，連續答對第 3 題起每題扣 2 血，答錯連擊歸零。
     傷害仍由後端上限把關（每次 20、每人每天 30）。 */
  var idx=0,correct=0,streak=0,dmg=0;
  function show(){
    if(idx>=qs.length){
      host.innerHTML="<p style=\"font-weight:800\">⚔️ 打完了！答對 "+correct+" / "+qs.length+" 題，連擊爆擊後共 "+dmg+" 點傷害，送出中…</p>";
      api("/api/team/hit",{method:"POST",body:{correct:Math.min(20,dmg)}})
        .then(function(d){
          host.innerHTML="<p style=\"font-weight:800\">造成 "+d.damage+" 點傷害！"+
            (d.defeated?"🎉 魔王被打敗了！":"魔王還剩 "+d.bossHp+" 血。")+"</p>";
          if(d.defeated)claimReward();
          setTimeout(refresh,1200);
        }).catch(function(e){host.innerHTML="<p>"+esc(e.message)+"</p>"});
      return;
    }
    var q=qs[idx];
    host.innerHTML="<div style=\"margin-top:12px;background:#fff;border-radius:14px;padding:14px\">"+
      "<div style=\"color:#7a2e2e;font-weight:700\">第 "+(idx+1)+" / "+qs.length+" 題・已打 "+dmg+" 血"+
        (streak>=2?"・連擊 ×"+streak+(streak===2?"（再對一題就爆擊）":"（爆擊中）"):"")+"</div>"+
      "<div style=\"font-size:19px;font-weight:700;margin:8px 0;line-height:1.6\">"+esc(q.q)+"</div>"+
      q.opts.map(function(o,i){
        return "<button type=\"button\" class=\"btn ghost\" data-bossans=\""+i+
          "\" style=\"display:block;width:100%;text-align:left;margin:6px 0;padding:12px\">"+
          esc(o)+"</button>"}).join("")+
      "<p id=\"bossFb\" role=\"status\" style=\"min-height:24px;font-weight:700\"></p></div>";
    host.querySelectorAll("[data-bossans]").forEach(function(btn){
      btn.onclick=function(){
        var pick=Number(btn.getAttribute("data-bossans")),right=pick===q.ans;
        var hit=0;
        if(right){correct++;streak++;hit=streak>=3?2:1;dmg+=hit}else streak=0;
        if(typeof recordAnswer==="function")
          try{recordAnswer({q:q.q,opts:q.opts,ans:q.ans,ex:q.ex,subj:"錯題魔王"},right,"組隊闖關")}catch(e){}
        host.querySelectorAll("[data-bossans]").forEach(function(x){x.disabled=true});
        el("bossFb").textContent=right?(hit===2?"連擊爆擊！魔王扣 2 血 ⚔️⚔️":"答對了！魔王扣 1 血 ⚔️"):
          "答錯了，正確答案是「"+q.opts[q.ans]+"」"+(q.ex?"。"+q.ex:"");
        setTimeout(function(){idx++;show()},right?700:1800);
      };});
  }
  show();
}
/* 地圖下方掛魔王卡：包裝 renderWorld，只在地圖畫面顯示 */
function mount(){
  var box=el("worldBox");if(!box||el("bossMapCard"))return;
  if(typeof worldView!=="undefined"&&worldView.screen!=="map")return;
  var card=document.createElement("div");card.id="bossMapCard";
  card.style.cssText="background:#fdf2f2;border:2px solid #f3c2c2;border-radius:18px;"+
    "padding:16px;margin-top:16px";
  box.appendChild(card);
  render();
  if(cloud().token)refresh(); /* 未解鎖也要知道自己是否已被拉進隊伍，才能離隊 */
}
if(typeof renderWorld==="function"&&!window.__bossMapHook){
  window.__bossMapHook=true;
  var origRenderWorld=renderWorld;
  renderWorld=function(){origRenderWorld();mount()};
}
function init(){mount()}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
setTimeout(init,1800);
})();
