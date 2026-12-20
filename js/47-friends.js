/* 47：好同學好友模式（2026-12-20）
   雲端帳號自動生成好友碼 MON-XXXX；輸入好友碼送邀請、對方同意才加入。
   互相監督牆（暱稱/本週題數/連續天數/怪獸等級）、週挑戰排行徽章、
   送星星罐頭鼓勵語（無自由聊天）、組隊 2–4 人合力打錯題魔王。
   家長在家長專區可開關、移除好友；只顯示暱稱，不公開真名與錯題。 */
(function(){
"use strict";
function el(id){return document.getElementById(id)}
function esc(s){return String(s==null?"":s).replace(/[&<>\"']/g,function(c){
  return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
var STAR_MSGS=["你好棒，繼續加油！","今天也要一起打卡喔！","你的怪獸超厲害！",
  "錯題打敗它，你可以的！","本週挑戰一起衝！","休息一下，眼睛也要放鬆喔！"];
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
      if(!r.ok)throw new Error(d.error||("雲端回應錯誤（"+r.status+"）"));return d})});
}
/* 本週成績：自己記每日答對/總數（舊進度用 LS.days＋history 種子） */
var STAT_KEY="ma-friend-stats-v1";
function myStats(){try{return JSON.parse(localStorage.getItem(STAT_KEY)||"{}")}catch(e){return{}}}
function saveStats(s){try{localStorage.setItem(STAT_KEY,JSON.stringify(s))}catch(e){}}
function dayKey(d){return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()}
function weekStart(){var d=new Date();var dow=(d.getDay()+6)%7;d.setHours(0,0,0,0);
  d.setDate(d.getDate()-dow);return d}
function weekScores(){
  var s=myStats(),start=weekStart(),total=0,correct=0,has=false;
  for(var i=0;i<7;i++){var d=new Date(start);d.setDate(d.getDate()+i);
    var v=s[dayKey(d)];if(v){has=true;total+=v.t||0;correct+=v.c||0}}
  if(!has&&typeof LS!=="undefined"){ /* 第一次：用既有紀錄估本週 */
    for(var j=0;j<7;j++){var d2=new Date(start);d2.setDate(d2.getDate()+j);
      total+=(LS.days&&LS.days[dayKey(d2)])||0}
    (LS.history||[]).forEach(function(h){if(h.t>=start.getTime()&&h.right)correct++});
    if(correct>total)correct=total;
  }
  return{total:total,correct:correct};
}
if(typeof recordAnswer==="function"&&!window.__friendHook){
  window.__friendHook=true;
  var orig=recordAnswer;
  recordAnswer=function(q,right,source,grade){
    try{var s=myStats(),k=dayKey(new Date());
      if(!s[k])s[k]={t:0,c:0};s[k].t++;if(right)s[k].c++;
      var keys=Object.keys(s).sort();while(keys.length>60)delete s[keys.shift()];
      saveStats(s);
      if(cloud().token&&!window.__friendSyncTimer){
        window.__friendSyncTimer=setTimeout(function(){
          window.__friendSyncTimer=null;syncProfile().catch(function(){});
        },20000);
      }}catch(e){}
    return orig(q,right,source,grade);
  };
}
function todayScores(){
  var s=myStats(),v=s[dayKey(new Date())];
  if(v)return{total:v.t||0,correct:v.c||0};
  var total=0,correct=0,start=new Date();start.setHours(0,0,0,0);
  if(typeof LS!=="undefined"){
    total=(LS.days&&LS.days[dayKey(new Date())])||0;
    (LS.history||[]).forEach(function(h){if(h.t>=start.getTime()&&h.right)correct++});
    if(correct>total)correct=total;
  }
  return{total:total,correct:correct};
}
function nickname(){
  try{return localStorage.getItem("ma-friend-nick")||
    ((typeof profile!=="undefined"&&profile.name)?profile.name:"小怪獸")}catch(e){return"小怪獸"}
}
function syncProfile(enabled){
  var w=weekScores(),today=todayScores();
  var body={nickname:nickname(),
    petName:(typeof profile!=="undefined"&&profile.pet)?profile.pet.name:"",
    grade:(typeof profile!=="undefined"&&profile.grade)||0,
    level:(typeof currentPetLevel==="function")?currentPetLevel():1,
    weekTotal:w.total,weekCorrect:w.correct,todayTotal:today.total,todayCorrect:today.correct,
    streak:(typeof streakDays==="function")?streakDays():0};
  if(enabled!==undefined)body.enabled=enabled;
  return api("/api/friends/profile",{method:"POST",body:body});
}
var state=null;
function badgeFor(rank,correct){
  if(correct>=100)return"👑 本週王者";
  if(rank===0&&correct>0)return"🥇 本週第一";
  if(rank===1&&correct>0)return"🥈 本週第二";
  if(rank===2&&correct>0)return"🥉 本週第三";
  if(correct>=50)return"🌟 本週之星";
  if(correct>=20)return"🔥 衝刺中";
  return"";
}
function friendCard(f,rank,isMe){
  var b=badgeFor(rank,f.weekCorrect);
  return "<div style=\"background:"+(isMe?"#fff7e0":"#f2fbf4")+
    ";border:2px solid "+(isMe?"#f2c94c":"#bfe3c8")+
    ";border-radius:16px;padding:12px;min-width:0\">"+
    "<div style=\"font-size:19px;font-weight:800;color:#24513a\">"+
    (rank>=0?["🥇","🥈","🥉"][rank]||("第"+(rank+1)+"名")+" ":"")+esc(f.nickname)+
    (isMe?"（我）":"")+"</div>"+
    "<div style=\"color:#4a7a5c;font-size:14px;line-height:1.7\">"+
    (f.petName?"怪獸 "+esc(f.petName)+"・":"")+"Lv."+(f.level||1)+
    (f.grade?"・"+f.grade+" 年級":"")+"<br>本週 "+f.weekTotal+" 題・答對 "+f.weekCorrect+
    "<br>🔥 連續 "+f.streak+" 天"+(b?"<br><b>"+b+"</b>":"")+"</div>"+
    (isMe?"":"<div style=\"display:flex;gap:6px;margin-top:8px;flex-wrap:wrap\">"+
      "<button type=\"button\" class=\"btn ghost\" data-star=\""+esc(f.code)+"\" style=\"padding:6px 12px\">⭐ 送星星</button>"+
      (state&&state.team&&state.team.members.length<4&&
        !state.team.members.some(function(m){return m.code===f.code})
        ?"<button type=\"button\" class=\"btn ghost\" data-teamadd=\""+esc(f.code)+"\" style=\"padding:6px 12px\">🛡️ 邀進隊伍</button>":"")+
      "</div>")+"</div>";
}
function render(){
  var box=el("friendBody");if(!box)return;
  if(!cloud().token){
    box.innerHTML="<p style=\"line-height:1.8\">好同學模式需要家長雲端帳號（免費）。"+
      "請家長到<b>家長專區 → 雲端跨裝置同步</b>註冊或登入，就會自動產生好友碼，"+
      "同學輸入好友碼、你按同意，就能互相監督練習。</p>"+
      "<p style=\"line-height:1.8;color:#4a7a5c\">只會分享暱稱、怪獸等級、本週題數和連續天數，"+
      "不會公開真名、Email 或錯題內容；沒有自由聊天，只能送星星和罐頭鼓勵語。</p>";
    return;
  }
  if(!state){box.innerHTML="<p>載入好同學中…</p>";return}
  var me=state.me;
  if(me&&me.enabled===false){
    box.innerHTML="<p style=\"line-height:1.8\">家長已關閉好同學模式。"+
      "要重新開啟，請家長到<b>家長專區 → 好同學好友模式</b>打開開關。</p>";return;
  }
  var html="";
  html+="<div style=\"background:#eef8f0;border:1px solid #bfe3c8;border-radius:16px;padding:14px;text-align:center\">"+
    "<div style=\"color:#4a7a5c;font-weight:700\">我的好友碼（給同學輸入）</div>"+
    "<div style=\"font-size:34px;font-weight:900;letter-spacing:2px;color:#24513a\">"+esc(me?me.code:"產生中…")+"</div>"+
    "<button type=\"button\" class=\"btn solid\" id=\"friendCopy\">複製好友碼</button> "+
    "<span id=\"friendCopyMsg\" role=\"status\"></span></div>";
  html+="<h4 style=\"color:#24513a;margin:16px 0 6px\">➕ 加好同學</h4>"+
    "<div style=\"display:flex;gap:8px;flex-wrap:wrap\">"+
    "<input id=\"friendCodeIn\" placeholder=\"輸入好友碼 MON-XXXX\" maxlength=\"8\" "+
    "style=\"flex:1;min-width:170px;padding:12px;border:1px solid #bfe3c8;border-radius:12px;font-size:17px;text-transform:uppercase\">"+
    "<button type=\"button\" class=\"btn solid\" id=\"friendAdd\">送出邀請</button></div>"+
    "<p id=\"friendMsg\" role=\"status\" style=\"min-height:24px;color:#24513a\"></p>";
  if(state.incoming.length){
    html+="<h4 style=\"color:#24513a;margin:10px 0 6px\">📩 有人想加你</h4>";
    state.incoming.forEach(function(f){
      html+="<div style=\"display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0\">"+
        "<b>"+esc(f.nickname)+"</b><span style=\"color:#4a7a5c\">Lv."+f.level+"・"+esc(f.code)+"</span>"+
        "<button type=\"button\" class=\"btn solid\" data-accept=\""+esc(f.friendshipId)+"\">同意</button>"+
        "<button type=\"button\" class=\"btn ghost\" data-reject=\""+esc(f.friendshipId)+"\">不要</button></div>";
    });
  }
  if(state.outgoing.length){
    html+="<p style=\"color:#4a7a5c\">邀請已送出，等同意："+
      state.outgoing.map(function(f){return esc(f.nickname)}).join("、")+"</p>";
  }
  /* 監督牆＋週排行 */
  var all=(me?[Object.assign({},me,{__me:true})]:[]).concat(state.friends);
  all.sort(function(a,b){return b.weekCorrect-a.weekCorrect||b.weekTotal-a.weekTotal});
  html+="<h4 style=\"color:#24513a;margin:16px 0 6px\">👀 互相監督牆・本週挑戰排行</h4>"+
    "<p style=\"color:#4a7a5c;margin:0 0 8px\">比本週答對題數，週一重新開始。前三名有獎牌，答對 50 題是本週之星、100 題是本週王者！</p>"+
    "<div style=\"display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px\">"+
    all.map(function(f,i){return friendCard(f,i,!!f.__me)}).join("")+"</div>";
  if(!state.friends.length)
    html+="<p style=\"color:#4a7a5c\">還沒有好同學，把你的好友碼給同學，或輸入同學的好友碼送邀請。</p>";
  if(state.gifts&&state.gifts.length){
    html+="<h4 style=\"color:#24513a;margin:16px 0 6px\">⭐ 收到的星星</h4>"+
      state.gifts.slice(0,8).map(function(g){
        return "<div style=\"margin:4px 0\">⭐ <b>"+esc(g.from)+"</b>："+esc(STAR_MSGS[g.msg]||STAR_MSGS[0])+"</div>";
      }).join("");
  }
  /* 組隊闖關 */
  html+="<h4 style=\"color:#24513a;margin:18px 0 6px\">🛡️ 組隊闖關・錯題魔王</h4>";
  if(!state.team){
    html+="<p style=\"line-height:1.8;color:#4a7a5c\">和 1–3 位好同學組隊（共 2–4 人），"+
      "一起打本週錯題魔王（120 血）。答對錯題就造成傷害，每人每天最多打 30 血。</p>"+
      "<button type=\"button\" class=\"btn solid\" id=\"teamCreate\">建立我的隊伍</button>";
  }else{
    var t=state.team,pct=Math.max(0,Math.round(t.bossHp/t.bossMax*100));
    html+="<div style=\"background:#fdf2f2;border:1px solid #f3c2c2;border-radius:16px;padding:14px\">"+
      "<div style=\"font-size:20px;font-weight:800;color:#7a2e2e\">👹 錯題魔王 "+esc(t.name)+"</div>"+
      "<div style=\"background:#f3d9d9;border-radius:999px;height:20px;margin:10px 0;overflow:hidden\">"+
      "<div style=\"background:#e05252;height:100%;width:"+pct+"%\"></div></div>"+
      "<div style=\"font-weight:700;color:#7a2e2e\">"+(t.defeated?"🎉 魔王被打敗了！全隊都是英雄！":
        "魔王還剩 "+t.bossHp+" / "+t.bossMax+" 血")+"</div>"+
      "<div style=\"margin-top:8px;line-height:1.9\">隊員："+
      t.members.map(function(m){return esc(m.nickname)+(m.isMe?"（我）":"")+" 打了 "+m.contributed+" 血"}).join("・")+
      "</div>"+
      (t.members.length<2?"<p style=\"color:#7a2e2e\">再邀 1 位好同學進隊伍（上方好友卡按「邀進隊伍」），湊滿 2 人就能開打。</p>":"")+
      "<div style=\"display:flex;gap:8px;flex-wrap:wrap;margin-top:10px\">"+
      (t.defeated?"":"<button type=\"button\" class=\"btn solid\" id=\"teamFight\">⚔️ 打魔王（10 題錯題）</button>")+
      "<button type=\"button\" class=\"btn ghost\" id=\"teamLeave\">離開隊伍</button></div>"+
      "<div id=\"teamQuiz\"></div></div>";
  }
  box.innerHTML=html;
  bind();
}
function msg(t){var m=el("friendMsg");if(m)m.textContent=t;else if(window.toast)toast(t)}
function refresh(){
  return syncProfile().then(function(){return api("/api/friends")})
    .then(function(d){state=d;render();renderParentFriends()})
    .catch(function(e){var b=el("friendBody");
      if(b)b.innerHTML="<p style=\"line-height:1.8\">好同學載入失敗："+esc(e.message)+
        "<br>請確認家長已登入雲端帳號，再重新打開。</p>"});
}
function bind(){
  var c=el("friendCopy");
  if(c)c.onclick=function(){
    var code=state&&state.me?state.me.code:"";
    function done(){el("friendCopyMsg").textContent="已複製！傳給同學吧"}
    if(navigator.clipboard&&navigator.clipboard.writeText)
      navigator.clipboard.writeText(code).then(done,function(){el("friendCopyMsg").textContent=code});
    else el("friendCopyMsg").textContent=code;
  };
  var add=el("friendAdd");
  if(add)add.onclick=function(){
    var code=(el("friendCodeIn").value||"").trim().toUpperCase();
    if(code&&code.indexOf("MON-")!==0)code="MON-"+code.replace(/^MON-?/,"");
    msg("送出邀請中…");
    api("/api/friends/request",{method:"POST",body:{code:code}})
      .then(function(d){msg("已邀請 "+(d.nickname||"好同學")+"，等對方同意就會出現在監督牆。");refresh()})
      .catch(function(e){msg(e.message)});
  };
  document.querySelectorAll("[data-accept]").forEach(function(b){
    b.onclick=function(){api("/api/friends/respond",{method:"POST",
      body:{friendshipId:b.getAttribute("data-accept"),accept:true}}).then(refresh)
      .catch(function(e){msg(e.message)})};});
  document.querySelectorAll("[data-reject]").forEach(function(b){
    b.onclick=function(){api("/api/friends/respond",{method:"POST",
      body:{friendshipId:b.getAttribute("data-reject"),accept:false}}).then(refresh)
      .catch(function(e){msg(e.message)})};});
  document.querySelectorAll("[data-star]").forEach(function(b){
    b.onclick=function(){pickStar(b.getAttribute("data-star"))};});
  document.querySelectorAll("[data-teamadd]").forEach(function(b){
    b.onclick=function(){api("/api/team/add",{method:"POST",
      body:{code:b.getAttribute("data-teamadd")}}).then(function(){msg("已邀進隊伍！");refresh()})
      .catch(function(e){msg(e.message)})};});
  var tc=el("teamCreate");
  if(tc)tc.onclick=function(){api("/api/team/create",{method:"POST",body:{}})
    .then(refresh).catch(function(e){msg(e.message)})};
  var tl=el("teamLeave");
  if(tl)tl.onclick=function(){if(window.confirm("確定離開本週隊伍嗎？"))
    api("/api/team/leave",{method:"POST",body:{}}).then(refresh).catch(function(e){msg(e.message)})};
  var tf=el("teamFight");
  if(tf)tf.onclick=startBossQuiz;
}
function pickStar(code){
  var box=el("friendBody");if(!box)return;
  var old=el("starPicker");if(old)old.remove();
  var d=document.createElement("div");d.id="starPicker";
  d.style.cssText="background:#fff7e0;border:2px solid #f2c94c;border-radius:16px;padding:14px;margin:12px 0";
  d.innerHTML="<b style=\"color:#7a5a00\">⭐ 選一句鼓勵話送出（每天每位好友一次）</b>"+
    "<div style=\"display:flex;gap:8px;flex-wrap:wrap;margin-top:10px\">"+
    STAR_MSGS.map(function(m,i){
      return "<button type=\"button\" class=\"btn ghost\" data-starmsg=\""+i+"\">"+esc(m)+"</button>"}).join("")+
    "</div>";
  box.insertBefore(d,box.children[2]||null);
  d.querySelectorAll("[data-starmsg]").forEach(function(b){
    b.onclick=function(){
      api("/api/friends/star",{method:"POST",
        body:{code:code,msg:Number(b.getAttribute("data-starmsg"))}})
        .then(function(){d.innerHTML="<b>⭐ 星星送出去了！</b>";refresh()})
        .catch(function(e){d.innerHTML="<b>"+esc(e.message)+"</b>"});
    };});
  d.scrollIntoView({behavior:"smooth",block:"center"});
}
/* 打魔王：優先自己的錯題，不夠用題庫補滿 10 題 */
function bossQuestions(){
  var qs=[];
  if(typeof LS!=="undefined"&&LS.wrong)
    LS.wrong.slice(0,10).forEach(function(w){
      if(w.opts&&w.opts.length>=2)qs.push({q:w.q,opts:w.opts,ans:w.ans,ex:w.ex||""})});
  if(qs.length<10&&typeof BANK!=="undefined"){
    var g=(typeof profile!=="undefined"&&profile.grade)||3;
    var subs=(typeof subjectsOf==="function")?subjectsOf(g):["國語"];
    var pool=[];
    subs.forEach(function(s){(BANK[g]&&BANK[g][s]||[]).forEach(function(q){
      pool.push({q:q[0],opts:q[1],ans:q[2],ex:q[3]||""})})});
    pool.sort(function(){return Math.random()-.5});
    for(var i=0;i<pool.length&&qs.length<10;i++)
      if(!qs.some(function(x){return x.q===pool[i].q}))qs.push(pool[i]);
  }
  return qs.slice(0,10);
}
function startBossQuiz(){
  var host=el("teamQuiz");if(!host)return;
  var qs=bossQuestions();
  if(!qs.length){host.innerHTML="<p>目前沒有題目可以打，先去練習幾題再回來。</p>";return}
  var idx=0,correct=0;
  function show(){
    if(idx>=qs.length){
      host.innerHTML="<p style=\"font-weight:800\">⚔️ 打完了！答對 "+correct+" / "+qs.length+" 題，送出傷害中…</p>";
      api("/api/team/hit",{method:"POST",body:{correct:correct}})
        .then(function(d){
          host.innerHTML="<p style=\"font-weight:800\">造成 "+d.damage+" 點傷害！"+
            (d.defeated?"🎉 魔王被打敗了！":"魔王還剩 "+d.bossHp+" 血。")+"</p>";
          setTimeout(refresh,1200);
        }).catch(function(e){host.innerHTML="<p>"+esc(e.message)+"</p>"});
      return;
    }
    var q=qs[idx];
    host.innerHTML="<div style=\"margin-top:12px;background:#fff;border-radius:14px;padding:14px\">"+
      "<div style=\"color:#7a2e2e;font-weight:700\">第 "+(idx+1)+" / "+qs.length+" 題・已答對 "+correct+"</div>"+
      "<div style=\"font-size:19px;font-weight:700;margin:8px 0;line-height:1.6\">"+esc(q.q)+"</div>"+
      q.opts.map(function(o,i){
        return "<button type=\"button\" class=\"btn ghost\" data-bossans=\""+i+
          "\" style=\"display:block;width:100%;text-align:left;margin:6px 0;padding:12px\">"+
          esc(o)+"</button>"}).join("")+
      "<p id=\"bossFb\" role=\"status\" style=\"min-height:24px;font-weight:700\"></p></div>";
    host.querySelectorAll("[data-bossans]").forEach(function(b){
      b.onclick=function(){
        var pick=Number(b.getAttribute("data-bossans")),right=pick===q.ans;
        if(right)correct++;
        if(typeof recordAnswer==="function")
          try{recordAnswer({q:q.q,opts:q.opts,ans:q.ans,ex:q.ex,subj:"錯題魔王"},right,"組隊闖關")}catch(e){}
        host.querySelectorAll("[data-bossans]").forEach(function(x){x.disabled=true});
        el("bossFb").textContent=right?"答對了！魔王扣血 ⚔️":
          "答錯了，正確答案是「"+q.opts[q.ans]+"」"+(q.ex?"。"+q.ex:"");
        setTimeout(function(){idx++;show()},right?700:1800);
      };});
  }
  show();
}
/* 入口：浮動按鈕，不動首圖版面 */
function openFriends(){
  var old=el("friendOverlay");if(old)old.remove();
  var d=document.createElement("div");d.id="friendOverlay";
  d.setAttribute("role","dialog");d.setAttribute("aria-label","好同學好友模式");
  d.style.cssText="position:fixed;inset:0;z-index:9998;background:rgba(20,50,35,.55);"+
    "display:flex;align-items:flex-start;justify-content:center;padding:14px;overflow:auto";
  d.innerHTML="<div style=\"background:#fff;border-radius:22px;max-width:720px;width:100%;"+
    "padding:20px;color:#24513a;margin:auto 0\">"+
    "<div style=\"display:flex;justify-content:space-between;align-items:center;gap:10px\">"+
    "<h3 style=\"margin:0;font-size:24px\">👥 好同學</h3>"+
    "<button type=\"button\" class=\"btn ghost\" id=\"friendClose\">關閉</button></div>"+
    "<div id=\"friendBody\" style=\"margin-top:10px\"></div></div>";
  document.body.appendChild(d);
  el("friendClose").onclick=function(){d.remove()};
  d.addEventListener("click",function(e){if(e.target===d)d.remove()});
  render();
  if(cloud().token)refresh();
}
function addEntry(){
  if(el("friendEntryBtn"))return;
  var b=document.createElement("button");
  b.id="friendEntryBtn";b.type="button";b.textContent="👥 好同學";
  b.setAttribute("aria-label","開啟好同學好友模式");
  b.style.cssText="position:fixed;left:14px;bottom:calc(14px + env(safe-area-inset-bottom));"+
    "z-index:9990;background:#2e9e5b;color:#fff;border:none;border-radius:999px;"+
    "padding:12px 18px;font-size:16px;font-weight:800;box-shadow:0 6px 18px rgba(0,0,0,.25);cursor:pointer";
  b.onclick=openFriends;
  document.body.appendChild(b);
}
/* 家長控制：家長專區雲端區下方 */
function renderParentFriends(){
  var host=el("cloudParentBox");if(!host)return;
  var box=el("parentFriendBox");
  if(!box){box=document.createElement("div");box.id="parentFriendBox";host.appendChild(box)}
  if(!cloud().token){
    box.innerHTML="<h4 style=\"color:var(--green);font-size:19px;margin:16px 0 6px\">👥 好同學好友模式（家長控制）</h4>"+
      "<p class=\"visit-note\">登入上方雲端帳號後自動產生好友碼。孩子只能用好友碼加同學、對方同意才成立；"+
      "只分享暱稱與學習量，無自由聊天。家長可隨時關閉或移除好友。</p>";return;
  }
  var me=state&&state.me;
  box.innerHTML="<h4 style=\"color:var(--green);font-size:19px;margin:16px 0 6px\">👥 好同學好友模式（家長控制）</h4>"+
    "<p class=\"visit-note\">好友碼：<b>"+esc(me?me.code:"開啟好同學頁後產生")+"</b>・只顯示暱稱，不公開真名與錯題。</p>"+
    "<label style=\"display:flex;gap:8px;align-items:center;font-weight:700;margin:8px 0\">"+
    "<input id=\"parentFriendToggle\" type=\"checkbox\" "+(!me||me.enabled!==false?"checked":"")+"> 允許好同學模式</label>"+
    "<div class=\"admin-field\"><label for=\"parentFriendNick\">顯示暱稱（不要用真名）</label>"+
    "<input id=\"parentFriendNick\" maxlength=\"12\" value=\""+esc(nickname())+"\"></div>"+
    "<div class=\"qactions\" style=\"margin-top:10px\">"+
    "<button type=\"button\" class=\"btn solid\" id=\"parentFriendSave\">儲存暱稱與開關</button></div>"+
    "<p id=\"parentFriendMsg\" role=\"status\"></p>"+
    (state&&state.friends.length?"<div style=\"margin-top:8px\"><b>目前好同學（可移除）：</b>"+
      state.friends.map(function(f){
        return "<div style=\"display:flex;gap:8px;align-items:center;margin:6px 0;flex-wrap:wrap\">"+
          "<span>"+esc(f.nickname)+"（"+esc(f.code)+"）</span>"+
          "<button type=\"button\" class=\"btn ghost\" data-parentremove=\""+esc(f.friendshipId)+"\">移除</button></div>";
      }).join("")+"</div>":"");
  el("parentFriendSave").onclick=function(){
    var nick=(el("parentFriendNick").value||"").trim().slice(0,12);
    if(nick)try{localStorage.setItem("ma-friend-nick",nick)}catch(e){}
    var on=el("parentFriendToggle").checked;
    el("parentFriendMsg").textContent="儲存中…";
    syncProfile(on).then(function(){return api("/api/friends")})
      .then(function(d){state=d;renderParentFriends();
        var m=el("parentFriendMsg");if(m)m.textContent=on?"已開啟好同學模式。":"已關閉，別人看不到也加不了。"})
      .catch(function(e){el("parentFriendMsg").textContent="儲存失敗："+e.message});
  };
  box.querySelectorAll("[data-parentremove]").forEach(function(b){
    b.onclick=function(){
      if(!window.confirm("確定移除這位好同學嗎？"))return;
      api("/api/friends/remove",{method:"POST",
        body:{friendshipId:b.getAttribute("data-parentremove")}})
        .then(function(){return api("/api/friends")})
        .then(function(d){state=d;renderParentFriends()})
        .catch(function(e){var m=el("parentFriendMsg");if(m)m.textContent=e.message});
    };});
}
function init(){addEntry();renderParentFriends();
  if(cloud().token)api("/api/friends").then(function(d){state=d;renderParentFriends()}).catch(function(){});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
setTimeout(init,1600);
window.__openFriends=openFriends;
})();
