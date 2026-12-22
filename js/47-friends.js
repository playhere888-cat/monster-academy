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
  var ctl=window.AbortController?new AbortController():null;
  var timer=ctl?setTimeout(function(){ctl.abort()},15000):null;
  return fetch(s.api.replace(/\/+$/,"")+path,{method:opts.method||"GET",headers:h,
    signal:ctl?ctl.signal:undefined,
    body:opts.body?JSON.stringify(opts.body):undefined})
    .then(function(r){if(timer)clearTimeout(timer);return r},
      function(e){if(timer)clearTimeout(timer);
        throw new Error(e&&e.name==="AbortError"?"網路太慢，請再試一次":(e.message||"網路錯誤"))}).then(function(r){
    return r.json().catch(function(){return{}}).then(function(d){
      if(!r.ok)throw new Error(d.error||("雲端回應錯誤（"+r.status+"）"));return d})});
}
/* 好友分享連結：連結帶好友碼，點開自動帶入邀請（2026-12-20） */
var SITE_URL="https://monster-academy.onrender.com/";
function friendShareLink(code){return SITE_URL+"?friend="+encodeURIComponent(code||"")}
function friendShareText(code){
  return "來怪獸學院跟我當好同學！點連結就會自動帶入我的好友碼 "+code+
    "，家長註冊登入後按「送出邀請」，我們就能互相監督練習、組隊打錯題魔王："+
    friendShareLink(code);
}
function copyText(t,done,fail){
  if(navigator.clipboard&&navigator.clipboard.writeText)
    navigator.clipboard.writeText(t).then(done,fail||done);
  else{
    var ta=document.createElement("textarea");ta.value=t;
    ta.style.position="fixed";ta.style.opacity="0";
    document.body.appendChild(ta);ta.select();
    try{document.execCommand("copy");done()}catch(e){(fail||done)()}
    ta.remove();
  }
}
var PENDING_KEY="ma-pending-friend";
var pendingFromUrl=false;
function capturePendingFriend(){
  try{
    var q=new URLSearchParams(location.search);
    var code=(q.get("friend")||"").trim().toUpperCase();
    if(/^MON-[A-Z0-9]{4}$/.test(code)){
      localStorage.setItem(PENDING_KEY,code);
      pendingFromUrl=true;
      q.delete("friend");
      var qs=q.toString();
      history.replaceState(null,"",location.pathname+(qs?"?"+qs:"")+location.hash);
      return code;
    }
  }catch(e){}
  return pendingFriend();
}
function pendingFriend(){
  try{var c=localStorage.getItem(PENDING_KEY)||"";
    return /^MON-[A-Z0-9]{4}$/.test(c)?c:""}catch(e){return""}
}
function clearPendingFriend(){try{localStorage.removeItem(PENDING_KEY)}catch(e){}}
/* 本週成績：自己記每日答對/總數（舊進度用 LS.days＋history 種子） */
var STAT_KEY="ma-friend-stats-v1";
function myStats(){try{return JSON.parse(localStorage.getItem(STAT_KEY)||"{}")}catch(e){return{}}}
function saveStats(s){try{localStorage.setItem(STAT_KEY,JSON.stringify(s))}catch(e){}}
function dayKey(d){return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()}
function weekStart(){var d=new Date();var dow=(d.getDay()+6)%7;d.setHours(0,0,0,0);
  d.setDate(d.getDate()-dow);return d}
function weekScores(){
  var s=myStats(),start=weekStart(),total=0,correct=0,days=0,has=false;
  for(var i=0;i<7;i++){var d=new Date(start);d.setDate(d.getDate()+i);
    var v=s[dayKey(d)];if(v){has=true;total+=v.t||0;correct+=v.c||0;if((v.t||0)>0)days++}}
  if(!has&&typeof LS!=="undefined"){ /* 第一次：用既有紀錄估本週 */
    for(var j=0;j<7;j++){var d2=new Date(start);d2.setDate(d2.getDate()+j);
      var n=(LS.days&&LS.days[dayKey(d2)])||0;total+=n;if(n>0)days++}
    (LS.history||[]).forEach(function(h){if(h.t>=start.getTime()&&h.right)correct++});
    if(correct>total)correct=total;
  }
  return{total:total,correct:correct,days:Math.min(7,days)};
}
if(typeof recordAnswer==="function"&&!window.__friendHook){
  window.__friendHook=true;
  var orig=recordAnswer;
  recordAnswer=function(q,right,source,grade){
    try{var s=myStats(),k=dayKey(new Date());
      if(!s[k])s[k]={t:0,c:0};s[k].t++;if(right)s[k].c++;
      var keys=Object.keys(s).sort();while(keys.length>60)delete s[keys.shift()];
      saveStats(s);}catch(e){}
    return orig.apply(this,arguments); /* 2026-12-21：要把第 5 個參數（作答明細）傳下去，否則家長看不到孩子的答案 */
  };
}
function nickname(){
  try{return localStorage.getItem("ma-friend-nick")||"小怪獸"}catch(e){return"小怪獸"}
}
function syncProfile(enabled){
  var w=weekScores();
  var today=(myStats()[dayKey(new Date())]||{t:0,c:0});
  var body={nickname:nickname(),
    petName:(typeof profile!=="undefined"&&profile.pet)?profile.pet.name:"",
    grade:(typeof profile!=="undefined"&&profile.grade)||0,
    level:(typeof currentPetLevel==="function")?currentPetLevel():1,
    weekTotal:w.total,weekCorrect:w.correct,weekDays:w.days,todayTotal:today.t||0,todayCorrect:today.c||0,
    streak:(typeof streakDays==="function")?streakDays():0};
  if(enabled!==undefined)body.enabled=enabled;
  return api("/api/friends/profile",{method:"POST",body:body});
}
var state=null;
function updateInviteBadge(){
  var fr=(state&&state.incoming)?state.incoming.length:0;
  var tm=(state&&state.teamInvites)?state.teamInvites.length:0; /* 組隊邀請也算（2026-12-20） */
  var n=fr+tm;
  var pill=el("petPill");
  if(pill){var pb=pill.querySelector(".invite-badge");
    if(n>0){if(!pb){pb=document.createElement("span");pb.className="invite-badge";
      pb.setAttribute("aria-hidden","true");pill.appendChild(pb)}
      pb.textContent=n>9?"9+":String(n);
      pill.setAttribute("aria-label","打開小怪獸面板，有 "+n+" 個好友邀請待同意");}
    else{if(pb)pb.remove();pill.setAttribute("aria-label","打開小怪獸面板");}}
  var b=el("ppFriends");if(!b)return;
  var badge=b.querySelector(".invite-badge");
  var small=b.querySelector("small");
  if(n>0){
    b.classList.add("has-invite");
    b.setAttribute("aria-label","開啟好同學好友模式，有 "+n+" 個好友邀請待同意");
    if(!badge){badge=document.createElement("span");badge.className="invite-badge";badge.setAttribute("aria-hidden","true");b.appendChild(badge)}
    badge.textContent=n>9?"9+":String(n);
    if(small)small.innerHTML=fr?"📩 有人想加你！<br>點我同意":"🛡️ 有人邀你組隊！<br>到地圖魔王關同意";
  }else{
    b.classList.remove("has-invite");
    b.setAttribute("aria-label","開啟好同學好友模式");
    if(badge)badge.remove();
    if(small)small.innerHTML="互相監督・合作目標<br>送星星";
  }
}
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
    ";border-radius:14px;padding:10px;min-width:0\">"+
    "<div style=\"font-size:17px;font-weight:800;color:#24513a\">"+
    (rank>=0?["🥇","🥈","🥉"][rank]||("第"+(rank+1)+"名")+" ":"")+esc(f.nickname)+
    (isMe?"（我）":"")+"</div>"+
    "<div style=\"color:#4a7a5c;font-size:13px;line-height:1.6\">"+
    (f.petName?"怪獸 "+esc(f.petName)+"・":"")+"Lv."+(f.level||1)+
    (f.grade?"・"+f.grade+"年級":"")+"<br>本週 "+f.weekTotal+" 題・答對 "+f.weekCorrect+
    (typeof f.weekDays==="number"?"・練習 "+f.weekDays+" 天":"")+
    "<br>🔥 連續 "+f.streak+" 天"+(b?"<br><b>"+b+"</b>":"")+"</div>"+
    (isMe?"":"<div style=\"display:flex;gap:6px;margin-top:8px;flex-wrap:wrap\">"+
      "<button type=\"button\" class=\"btn ghost\" data-star=\""+esc(f.code)+"\" style=\"padding:6px 12px\">⭐ 送星星</button>"+
      "</div>")+"</div>";
}
function render(){
  var box=el("friendBody");if(!box)return;
  if(!cloud().token){
    box.innerHTML="<p style=\"line-height:1.8\">好同學模式需要家長雲端帳號（免費）。"+
      "請家長到<b>家長專區 → 雲端跨裝置同步</b>註冊或登入，就會自動產生好友碼，"+
      "同學輸入好友碼、你按同意，就能互相監督練習。</p>"+
      (pendingFriend()?"<p style=\"line-height:1.8;background:#fff7e0;border:2px solid #f2c94c;border-radius:14px;padding:12px\">📩 <b>收到好同學邀請！</b>好友碼 <b>"+esc(pendingFriend())+"</b> 已幫你記住，家長註冊或登入雲端後，再打開好同學按「送出邀請」就好，不用自己打碼。</p>":"")+
      "<p style=\"line-height:1.8;color:#4a7a5c\">只會分享暱稱、怪獸等級、本週題數和連續天數，"+
      "不會公開真名、Email 或錯題內容；沒有自由聊天，只能送星星和罐頭鼓勵語。</p>";
    return;
  }
  if(!state){box.innerHTML="<p>載入好同學中…</p>";return}
  var me=state.me;
  if(me&&me.enabled===false){
    box.innerHTML="<p style=\"line-height:1.8\">家長已關閉好同學模式。"+
      "要重新開啟，請家長到<b>家長專區 → 好同學好友模式</b>開啟開關。</p>";return;
  }
  var html="";
  /* 排版（2026-12-20）：監督牆優先，好友碼與分享連結收最底 */
  var all=(me?[Object.assign({},me,{__me:true})]:[]).concat(state.friends);
  /* 合作週目標（B 包）：大家合計本週練習天數，不排名、不比誰多；
     後端還沒回 weekDays 時，先用既有本週答對數合計，標示照實寫。 */
  var hasDays=all.length&&all.every(function(f){return typeof f.weekDays==="number"});
  var people=Math.max(1,all.length);
  var goal=hasDays?Math.min(14,5+Math.max(0,people-2)*2):100;
  var got=all.reduce(function(n,f){return n+(hasDays?(f.weekDays||0):(f.weekCorrect||0))},0);
  var pct=Math.min(100,Math.round(got/goal*100));
  html+="<div style=\"background:#eef8f0;border:2px solid #9fd3bd;border-radius:16px;padding:12px 14px;margin:0 0 12px\">"+
    "<h4 style=\"color:#24513a;margin:0 0 4px\">🤝 合作週目標</h4>"+
    "<p style=\"color:#24513a;margin:0;font-size:15px;line-height:1.65\">"+
    (state.friends.length?
      "大家一起完成：本週合計"+(hasDays?"練習 <b>"+got+" / "+goal+" 天</b>":"答對 <b>"+got+" / "+goal+" 題</b>")+
      (got>=goal?"，達成了！一起慶祝 🎉":"，還差 "+(goal-got)+(hasDays?" 天":" 題")+"。每個人練一點點就好，不用比誰多。"):
      "加一位好同學後，大家本週的練習天數會合起來算，一起完成合作目標。")+"</p>"+
    "<div role=\"progressbar\" aria-label=\"合作週目標進度\" aria-valuemin=\"0\" aria-valuemax=\""+goal+"\" aria-valuenow=\""+Math.min(got,goal)+"\" style=\"height:14px;border-radius:7px;background:#dcebe4;overflow:hidden;margin-top:8px\">"+
    "<i style=\"display:block;height:100%;width:"+pct+"%;background:#35a07f\"></i></div></div>";
  html+="<h4 style=\"color:#24513a;margin:2px 0 4px\">👀 互相監督牆</h4>"+
    "<p style=\"color:#4a7a5c;margin:0 0 8px;font-size:14px\">看看好同學這週有沒有一起練習，週一重新開始。送一顆星星鼓勵對方吧！</p>"+
    "<div style=\"display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px\">"+
    all.map(function(f){return friendCard(f,-1,!!f.__me)}).join("")+"</div>";
  if(!state.friends.length)
    html+="<p style=\"color:#4a7a5c;margin:8px 0 0\">還沒有好同學，到最下面把好友分享連結傳給同學，或輸入同學的好友碼送邀請。</p>";
  if(state.incoming.length){
    html+="<h4 style=\"color:#24513a;margin:14px 0 4px\">📩 有人想加你</h4>";
    state.incoming.forEach(function(f){
      html+="<div style=\"display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0;background:#fff0f3;border:2px solid #f3b8c6;border-radius:14px;padding:8px 10px\">"+
        "<b>"+esc(f.nickname)+"</b><span style=\"color:#4a7a5c\">Lv."+f.level+"・"+esc(f.code)+"</span>"+
        "<button type=\"button\" class=\"btn solid\" data-accept=\""+esc(f.friendshipId)+"\">同意</button>"+
        "<button type=\"button\" class=\"btn ghost\" data-reject=\""+esc(f.friendshipId)+"\">不要</button></div>";
    });
  }
  html+="<h4 style=\"color:#24513a;margin:14px 0 4px\">➕ 加好同學</h4>"+
    "<div style=\"display:flex;gap:8px;flex-wrap:wrap\">"+
    "<input id=\"friendCodeIn\" placeholder=\"輸入好友碼 MON-XXXX\" maxlength=\"8\" "+
    "style=\"flex:1;min-width:160px;padding:11px;border:1px solid #bfe3c8;border-radius:12px;font-size:16px;text-transform:uppercase\">"+
    "<button type=\"button\" class=\"btn solid\" id=\"friendAdd\">送出邀請</button></div>"+
    "<p id=\"friendMsg\" role=\"status\" style=\"min-height:22px;margin:4px 0 0;color:#24513a\"></p>";
  if(state.outgoing.length){
    html+="<p style=\"color:#4a7a5c;margin:2px 0 0\">邀請已送出，等同意："+
      state.outgoing.map(function(f){return esc(f.nickname)}).join("、")+"</p>";
  }
  if(state.gifts&&state.gifts.length){
    html+="<h4 style=\"color:#24513a;margin:14px 0 4px\">⭐ 收到的星星</h4>"+
      state.gifts.slice(0,8).map(function(g){
        return "<div style=\"margin:3px 0\">⭐ <b>"+esc(g.from)+"</b>："+esc(STAR_MSGS[g.msg]||STAR_MSGS[0])+"</div>";
      }).join("");
  }
  html+="<p style=\"color:#4a7a5c;margin:12px 0 0;font-size:14px\">👹 組隊打錯題魔王在大冒險 → 世界地圖最終關。</p>";
  /* 最底：我的好友碼＋好友分享連結 */
  html+="<div style=\"margin-top:16px;border-top:2px dashed #bfe3c8;padding-top:14px\">"+
    "<div style=\"background:#eef8f0;border:1px solid #bfe3c8;border-radius:16px;padding:12px;text-align:center\">"+
    "<div style=\"color:#4a7a5c;font-weight:700;font-size:14px\">🔗 我的好友碼・分享給同學</div>"+
    "<div style=\"font-size:30px;font-weight:900;letter-spacing:2px;color:#24513a;line-height:1.25\">"+esc(me?me.code:"產生中…")+"</div>"+
    "<div style=\"color:#4a7a5c;font-size:13px;margin-bottom:8px\">傳分享連結給同學，點開自動帶入邀請；也可以只給好友碼讓同學輸入。</div>"+
    "<div style=\"display:flex;gap:8px;flex-wrap:wrap;justify-content:center\">"+
    "<button type=\"button\" class=\"btn solid\" id=\"friendShareCopy\">複製分享連結</button>"+
    "<button type=\"button\" class=\"btn solid\" id=\"friendShareNative\">分享給同學</button>"+
    "<button type=\"button\" class=\"btn ghost\" id=\"friendShareLine\">LINE 分享</button>"+
    "<button type=\"button\" class=\"btn ghost\" id=\"friendCopy\">複製好友碼</button></div>"+
    "<div id=\"friendCopyMsg\" role=\"status\" style=\"min-height:22px;margin-top:4px;color:#24513a\"></div></div></div>";
  box.innerHTML=html;
  bind();
  var pend=pendingFriend();
  if(pend&&me&&pend!==me.code){
    var inp=el("friendCodeIn");if(inp)inp.value=pend;
    msg("📩 已自動帶入好友碼 "+pend+"，按「送出邀請」就好！");
  }else if(pend&&me&&pend===me.code){
    clearPendingFriend();msg("這是你自己的好友分享連結，傳給同學吧！");
  }
}
function msg(t){var m=el("friendMsg");if(m)m.textContent=t;else if(window.toast)toast(t)}
function refresh(){
  return syncProfile().then(function(){return api("/api/friends")})
    .then(function(d){state=d;render();renderParentFriends();updateInviteBadge()})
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
  function shareMsg(t){var m=el("friendCopyMsg");if(m)m.textContent=t}
  var sc=el("friendShareCopy");
  if(sc)sc.onclick=function(){
    var code=state&&state.me?state.me.code:"";
    copyText(friendShareText(code),function(){shareMsg("分享連結複製好了，傳給同學吧！")});
  };
  var sn=el("friendShareNative");
  if(sn)sn.onclick=function(){
    var code=state&&state.me?state.me.code:"";
    if(navigator.share){
      navigator.share({title:"來怪獸學院跟我當好同學",
        text:friendShareText(code),url:friendShareLink(code)}).catch(function(){});
    }else copyText(friendShareText(code),
      function(){shareMsg("這台裝置沒有系統分享，連結已複製，貼給同學吧！")});
  };
  var sl=el("friendShareLine");
  if(sl)sl.onclick=function(){
    var code=state&&state.me?state.me.code:"";
    window.open("https://line.me/R/msg/text/?"+
      encodeURIComponent(friendShareText(code)),"monster-share","noopener");
  };
  var add=el("friendAdd");
  if(add)add.onclick=function(){
    var code=(el("friendCodeIn").value||"").trim().toUpperCase();
    if(code&&code.indexOf("MON-")!==0)code="MON-"+code.replace(/^MON-?/,"");
    msg("送出邀請中…");
    api("/api/friends/request",{method:"POST",body:{code:code}})
      .then(function(d){clearPendingFriend();msg("已邀請 "+(d.nickname||"好同學")+"，等對方同意就會出現在監督牆。");refresh()})
      .catch(function(e){
        /* 已是好友/已送出/找不到碼：清掉 pending，不要每次都帶入死碼 */
        if(/已經是好同學|邀請已送出|找不到這個好友碼|自己的好友碼/.test(e.message))clearPendingFriend();
        msg(e.message)});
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
  box.insertBefore(d,box.firstChild);
  d.querySelectorAll("[data-starmsg]").forEach(function(b){
    b.onclick=function(){
      api("/api/friends/star",{method:"POST",
        body:{code:code,msg:Number(b.getAttribute("data-starmsg"))}})
        .then(function(){d.innerHTML="<b>⭐ 星星送出去了！</b>";refresh()})
        .catch(function(e){d.innerHTML="<b>"+esc(e.message)+"</b>"});
    };});
  d.scrollIntoView({behavior:"smooth",block:"center"});
}
/* 入口：怪獸面板功能方塊（2026-12-20 移入面板、移除左下浮動按鈕） */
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
  var old=el("friendEntryBtn");if(old)old.remove();
  if(el("ppFriends")){updateInviteBadge();return;}
  var panel=el("petPanel");if(!panel)return;
  var b=document.createElement("button");
  b.id="ppFriends";b.type="button";b.className="btn ghost";
  b.setAttribute("aria-label","開啟好同學好友模式");
  b.innerHTML="<span class=\"btn-ic\" aria-hidden=\"true\">👥</span>"+
    "<span>好同學<br><small>互相監督・合作目標<br>送星星</small></span>";
  b.onclick=function(){panel.classList.add("hidden");openFriends()};
  var grid=panel.querySelector(".pp-actions");
  if(grid)grid.appendChild(b);
  else{
    var chg=el("ppChange");
    if(chg&&chg.parentNode===panel)panel.insertBefore(b,chg);
    else panel.appendChild(b);
  }
  updateInviteBadge();
}
/* 家長控制：家長專區雲端區下方 */
function renderParentFriends(){
  var host=el("cloudParentBox");if(!host)return;
  /* 家長正在打暱稱/切開關時，每分鐘檢查不要整段重繪吃掉輸入 */
  var ae=document.activeElement;
  if(ae&&(ae.id==="parentFriendNick"||ae.id==="parentFriendToggle"))return;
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
      .then(function(d){state=d;renderParentFriends();updateInviteBadge();
        var m=el("parentFriendMsg");if(m)m.textContent=on?"已開啟好同學模式。":"已關閉，別人看不到也加不了。"})
      .catch(function(e){el("parentFriendMsg").textContent="儲存失敗："+e.message});
  };
  box.querySelectorAll("[data-parentremove]").forEach(function(b){
    b.onclick=function(){
      if(!window.confirm("確定移除這位好同學嗎？"))return;
      api("/api/friends/remove",{method:"POST",
        body:{friendshipId:b.getAttribute("data-parentremove")}})
        .then(function(){return api("/api/friends")})
        .then(function(d){state=d;renderParentFriends();updateInviteBadge()})
        .catch(function(e){var m=el("parentFriendMsg");if(m)m.textContent=e.message});
    };});
}
function checkInvites(){
  if(!cloud().token||window.__previewMode)return;
  api("/api/friends").then(function(d){state=d;renderParentFriends();updateInviteBadge()}).catch(function(){});
}
var pendingCaptured=false;
function init(){addEntry();renderParentFriends();checkInvites();
  if(pendingCaptured)return;pendingCaptured=true;
  var pend=capturePendingFriend();
  /* 只有這次點分享連結進來才自動跳視窗；舊 pending 只在好同學頁帶入，不每次開站打擾 */
  if(!pend||!pendingFromUrl||window.__previewMode)return;
  setTimeout(function(){
    if(cloud().token){openFriends()}
    else if(typeof toast==="function")
      toast("📩 收到好同學邀請！好友碼 "+pend+" 已記住，家長註冊登入雲端後到好同學按送出邀請");
  },900);
}
setInterval(checkInvites,60000);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
setTimeout(init,1600);
window.__openFriends=openFriends;
})();
