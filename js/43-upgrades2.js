/* 43：雲端同步前端＋AI適性診斷＋英文語音升級（2026-12-19）
   雲端：家長帳號（email+密碼）登入後進度上傳/下載，後端為 cloud/ 的
   Cloudflare Workers+D1（免費方案）；未部署/未登入時完全維持裝置版。
   適性：依作答明細與錯題本診斷弱點，自動排 7 天路徑，可一鍵套用弱點專練。
   語音：挑最佳英文語音、慢速示範、同音字/縮寫正規化、逐字模糊評分與回饋。 */
(function(){
"use strict";
function el(id){return document.getElementById(id)}
function esc2(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){
  return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}

/* ───────── 英文語音升級 ───────── */
var HOMO={their:"there",there:"there",theyre:"there",to:"to",too:"to",two:"to",
  for:"for",four:"for",by:"by",buy:"by",bye:"by",see:"see",sea:"see",
  hear:"hear",here:"here",right:"right",write:"right",know:"know",no:"no",
  new:"new",knew:"new",one:"one",won:"one",sun:"sun",son:"sun",
  week:"week",weak:"week",hour:"hour",our:"hour",where:"where",wear:"where",
  i:"i",eye:"i",you:"you",u:"you",are:"are",r:"are",be:"be",bee:"be"};
function norm2(s){
  return String(s||"").toLowerCase()
    .replace(/’/g,"'").replace(/n't\b/g," not").replace(/'re\b/g," are")
    .replace(/'m\b/g," am").replace(/'ll\b/g," will").replace(/'ve\b/g," have")
    .replace(/'s\b/g," is").replace(/'d\b/g," would").replace(/'/g,"")
    .replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim()
    .split(" ").map(function(w){return HOMO[w]||w}).join(" ");
}
function wordSim(a,b){
  if(a===b)return 1;
  if(typeof editDistance!=="function")return 0;
  var d=editDistance(a,b),m=Math.max(a.length,b.length);
  return m?Math.max(0,1-d/m):0;
}
/* 逐字對齊評分：每字找最像的聽到字，平均相似度換星（比舊版整句比例更準） */
window.__scoreSpeak2=function(target,heardList){
  var t=norm2(target).split(" ").filter(Boolean),best=0,bestMiss=[];
  (heardList||[]).forEach(function(h){
    var hw=norm2(h).split(" ").filter(Boolean);if(!hw.length||!t.length)return;
    var sum=0,miss=[];
    t.forEach(function(w){
      var s=0;hw.forEach(function(x){s=Math.max(s,wordSim(w,x))});
      sum+=s;if(s<0.75)miss.push(w);
    });
    var ratio=sum/t.length;
    var stars=ratio>=0.92?3:ratio>=0.68?2:ratio>=0.4?1:0;
    if(stars>best||(stars===best&&miss.length<bestMiss.length)){best=stars;bestMiss=miss}
  });
  return{stars:best,miss:bestMiss};
};
if(typeof scoreSpeak==="function"){
  var _score=scoreSpeak;
  scoreSpeak=function(target,heardList){
    var r=window.__scoreSpeak2(target,heardList);
    window.__lastSpeakMiss=r.miss;
    return Math.max(r.stars,_score(target,heardList));
  };
}
/* 唸完後補一句：哪個字再練一次 */
if(typeof recordSpeak==="function"){
  var _rec=recordSpeak;
  recordSpeak=function(stars,item,source,heardText){
    _rec(stars,item,source,heardText);
    var miss=window.__lastSpeakMiss||[];
    var fb=el("speakFeedback");
    if(fb&&source==="recognition"&&miss.length&&stars<3)
      fb.textContent+=" 再練這個字："+miss.slice(0,3).join("、")+"，聽一次示範跟著唸。";
    window.__lastSpeakMiss=[];
  };
}
/* 最佳英文語音＋慢速示範 */
function bestEnVoice(){
  if(!("speechSynthesis" in window))return null;
  var vs=window.speechSynthesis.getVoices()||[];
  var pref=["Google US English","Samantha","Microsoft Aria","Microsoft Jenny",
    "Karen","Daniel","Google UK English Female"];
  for(var i=0;i<pref.length;i++)
    for(var j=0;j<vs.length;j++)if(vs[j].name.indexOf(pref[i])>=0)return vs[j];
  var en=vs.filter(function(v){return /^en[-_]/i.test(v.lang||"")});
  return en.filter(function(v){return /en[-_]US/i.test(v.lang)})[0]||en[0]||null;
}
window.speakEnSlow=function(text){
  if(!("speechSynthesis" in window))return false;
  try{
    window.speechSynthesis.cancel();
    var words=String(text).trim().split(/\s+/);
    /* 先逐字慢唸（句子才拆），再整句正常唸一次 */
    if(words.length>1&&words.length<=8){
      var u1=new SpeechSynthesisUtterance(words.join(" … "));
      u1.lang="en-US";u1.rate=0.55;u1.voice=bestEnVoice();
      window.speechSynthesis.speak(u1);
    }
    var u=new SpeechSynthesisUtterance(text);
    u.lang="en-US";u.rate=words.length>1?0.8:0.7;u.voice=bestEnVoice();
    window.speechSynthesis.speak(u);
    return true;
  }catch(e){return false}
};
if(typeof speakText==="function"){
  var _speak=speakText;
  speakText=function(text,lang){
    if(/^en/i.test(lang||"")&&("speechSynthesis" in window)){
      try{
        window.speechSynthesis.cancel();
        var u=new SpeechSynthesisUtterance(text);
        u.lang="en-US";u.voice=bestEnVoice();
        u.rate=(typeof currentGrade==="number"&&currentGrade<=2)?0.8:0.88;
        u.pitch=1.05;
        window.speechSynthesis.speak(u);
        return true;
      }catch(e){}
    }
    return _speak(text,lang);
  };
}
function addSlowBtn(){
  var listen=el("speakListen");
  if(!listen||el("speakSlow"))return;
  var b=document.createElement("button");
  b.type="button";b.id="speakSlow";b.className=listen.className;
  b.textContent="🐢 慢速示範";
  b.onclick=function(){
    if(typeof currentSpeakItem==="function"&&!window.speakEnSlow(currentSpeakItem().text))
      if(window.toast)toast("這台裝置沒有語音功能，請大人唸給你聽喔");
  };
  listen.parentNode.insertBefore(b,listen.nextSibling);
}

/* ───────── AI 適性診斷：弱點路徑自動排程 ───────── */
function diagnose(){
  var log=(typeof LS!=="undefined"&&Array.isArray(LS.answerLog))?LS.answerLog:[];
  var wrong=(typeof LS!=="undefined"&&Array.isArray(LS.wrong))?LS.wrong:[];
  var stat={};
  log.forEach(function(a,i){
    if(!a||!a.subj)return;
    var unit=a.unit||(a.subj+"複習"),k=a.subj+"|"+unit;
    var s=stat[k]||(stat[k]={subj:a.subj,unit:unit,total:0,correct:0,recentWrong:0});
    s.total++;if(a.right)s.correct++;else if(i<60)s.recentWrong++;
  });
  wrong.forEach(function(w){
    if(!w)return;
    var subj=w.subj||"綜合",unit=w.unit||(subj+"複習"),k=subj+"|"+unit;
    var s=stat[k]||(stat[k]={subj:subj,unit:unit,total:0,correct:0,recentWrong:0});
    s.wrongBook=(s.wrongBook||0)+1;
  });
  var rows=Object.keys(stat).map(function(k){
    var s=stat[k];
    s.acc=s.total?Math.round(s.correct/s.total*100):null;
    /* 弱點分數：答對率越低、近期錯越多、錯題本越多，分數越高 */
    s.score=(s.acc==null?30:(100-s.acc))*0.6+s.recentWrong*6+(s.wrongBook||0)*8
      +Math.min(20,s.total);
    return s;
  }).filter(function(s){return s.total>=3||(s.wrongBook||0)>=2})
    .sort(function(a,b){return b.score-a.score});
  return rows;
}
window.__diagnose=diagnose;
function plan7(rows){
  var days=["今天","明天","第 3 天","第 4 天","第 5 天","第 6 天","第 7 天"];
  var top=rows.slice(0,4);
  if(!top.length)return[];
  return days.map(function(d,i){
    var r=top[i%top.length];
    var count=i<2?10:8;
    return{day:d,subj:r.subj,unit:r.unit,count:count,
      why:r.acc==null?"錯題本待重練":("答對率 "+r.acc+"%（"+r.correct+"/"+r.total+"）")};
  });
}
function renderAdaptive(){
  var host=el("weakAssignSettings");
  if(!host||el("adaptiveBox"))return;
  var box=document.createElement("div");
  box.id="adaptiveBox";box.className="progress-code";
  host.parentNode.insertBefore(box,host);
  var rows=diagnose(),plan=plan7(rows);
  if(!plan.length){
    box.innerHTML="<h4 style=\"color:var(--green);font-size:19px;margin:0 0 6px\">🤖 適性診斷・弱點路徑</h4>"+
      "<p class=\"visit-note\">練習紀錄還不夠（每個單元至少答 3 題），先讓孩子正常練習幾天，這裡會自動診斷弱點並排好 7 天專練路徑，不用家長手動指派。</p>";
    return;
  }
  var html="<h4 style=\"color:var(--green);font-size:19px;margin:0 0 6px\">🤖 適性診斷・弱點路徑（自動排程）</h4>"+
    "<p class=\"visit-note\">依最近作答與錯題本自動診斷：最需要加強的是 <b>"+
    esc2(rows[0].subj)+"・"+esc2(rows[0].unit)+"</b>。已排好 7 天路徑，點「套用今天的專練」就指定給孩子。</p><ul style=\"margin:8px 0;padding-left:20px;line-height:1.9\">";
  plan.forEach(function(p){
    html+="<li><b>"+p.day+"</b>："+esc2(p.subj)+"・"+esc2(p.unit)+" "+p.count+" 題（"+esc2(p.why)+"）</li>";
  });
  html+="</ul><div class=\"qactions\"><button class=\"btn solid\" id=\"adaptiveApply\" type=\"button\">套用今天的專練</button></div>"+
    "<p class=\"cloud-status\" id=\"adaptiveStatus\" role=\"status\"></p>";
  box.innerHTML=html;
  el("adaptiveApply").onclick=function(){
    var p=plan[0];
    try{
      if(typeof plusState==="function"){
        plusState().weak={grade:(typeof currentGrade==="number"?currentGrade:3),
          subject:p.subj,unit:p.unit,count:p.count,
          note:"適性診斷自動排程："+p.why,active:true,assignedAt:Date.now(),done:0,correct:0,completedAt:0,auto:true};
      }
      if(typeof renderWeakChild==="function")renderWeakChild();
      el("adaptiveStatus").textContent="已指定："+p.subj+"・"+p.unit+" "+p.count+" 題，孩子到「大冒險」就能開始專練。";
      if(window.toast)toast("已套用今日弱點專練");
    }catch(e){el("adaptiveStatus").textContent="套用失敗，請改用下方手動指定。"}
  };
}

/* ───────── 雲端跨裝置同步（前端串接） ───────── */
var CLOUD_KEY="ma-cloud-v1";
var CLOUD_DEFAULT_API="https://monster-academy.playhere888.workers.dev";
function cloudState(){
  try{var s=JSON.parse(localStorage.getItem(CLOUD_KEY)||"{}");if(!s.api)s.api=CLOUD_DEFAULT_API;return s}catch(e){return{api:CLOUD_DEFAULT_API}}
}
function cloudSaveState(s){
  try{localStorage.setItem(CLOUD_KEY,JSON.stringify(s))}catch(e){}
}
function cloudApi(path,opts){
  var s=cloudState();
  if(!s.api)throw new Error("尚未設定雲端網址");
  opts=opts||{};
  var headers={"Content-Type":"application/json"};
  if(s.token)headers.Authorization="Bearer "+s.token;
  var ctl=window.AbortController?new AbortController():null;
  var timer=ctl?setTimeout(function(){ctl.abort()},15000):null;
  return fetch(s.api.replace(/\/+$/,"")+path,{
    method:opts.method||"GET",headers:headers,signal:ctl?ctl.signal:undefined,
    body:opts.body?JSON.stringify(opts.body):undefined
  }).then(function(r){if(timer)clearTimeout(timer);return r},
    function(e){if(timer)clearTimeout(timer);
      throw new Error(e&&e.name==="AbortError"?"網路太慢，請再試一次":(e.message||"網路錯誤"))}).then(function(r){
    return r.json().catch(function(){return{}}).then(function(d){
      if(!r.ok){var err=new Error(d.error||("雲端回應錯誤（"+r.status+"）"));err.status=r.status;err.data=d;throw err}
      return d;
    });
  });
}
/* ── 多裝置衝突檢查（2026-12-20）──
   cloudAt＝這台最後一次上傳／下載時雲端那份的 updatedAt。雲端的時間跟它不同，代表別台裝置傳過新的進度：
   自動同步暫停、提醒家長，手動上傳要先確認，不再後上傳的默默蓋掉先上傳的。 */
function cloudTime(iso){try{return new Date(iso).toLocaleString("zh-TW",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})}catch(e){return ""}}
function cloudMeta(){
  /* ?meta=1 新版後端只回時間；舊版後端忽略參數、回整份，一樣讀得到 updatedAt */
  return cloudApi("/api/progress?meta=1").then(function(d){return{updatedAt:d.updatedAt||null}},
    function(e){if(e.status===404)return{updatedAt:null};throw e});
}
function cloudConflictOf(st,m){
  if(!m||!m.updatedAt)return false;               /* 雲端還沒有進度 */
  if(st.cloudAt)return m.updatedAt!==st.cloudAt;
  /* 舊版沒記 cloudAt：雲端時間不晚於這台上次同步（容許 2 分鐘誤差）就當作是這台傳的 */
  var t=Date.parse(m.updatedAt);
  return !(st.lastSync&&t<=st.lastSync+120000);
}
function hideConflictBar(){var b=el("cloudConflictBar");if(b)b.remove()}
function markConflict(at){
  var st=cloudState();st.conflict=at||st.conflict||"?";cloudSaveState(st);
  var line=el("cloudSyncStatus");
  if(line)line.textContent="雲端有其他裝置在 "+cloudTime(st.conflict)+" 上傳的較新進度，已暫停自動同步。保留另一台的進度請按「下載進度」；要用這台的進度，請按「上傳進度」確認覆蓋。";
  if(el("cloudConflictBar")||document.body.classList.contains("parent-page"))return;
  var bar=document.createElement("div");bar.id="cloudConflictBar";bar.className="cloud-conflict-bar";bar.setAttribute("role","alert");
  bar.innerHTML="<span>☁️ 雲端有另一台裝置的較新進度，已暫停自動同步。請家長到「家長專區 › 設定」選擇保留哪一份。</span><button type=\"button\" class=\"btn solid\">知道了</button>";
  bar.querySelector("button").onclick=hideConflictBar;
  document.body.appendChild(bar);
}
/* 開頁檢查一次：登入且開自動同步的裝置，雲端被別台更新過就先提醒，不等到上傳才發現 */
function cloudStartCheck(){
  var st=cloudState();
  if(!st.token||!st.auto||!st.api||window.__previewMode||window.__loadFailed)return;
  cloudMeta().then(function(m){
    var s2=cloudState();
    if(cloudConflictOf(s2,m))markConflict(m.updatedAt);
    else if(s2.conflict){delete s2.conflict;cloudSaveState(s2)}
  }).catch(function(){});
}
setTimeout(cloudStartCheck,4000);
function renderCloud(){
  var host=el("cloudParentBox");
  if(!host||el("cloudSyncBox"))return;
  var s=cloudState();
  var box=document.createElement("div");
  box.id="cloudSyncBox";
  box.innerHTML=
    "<h4 style=\"color:var(--green);font-size:19px;margin:14px 0 6px\">☁️ 雲端跨裝置同步（家長帳號）</h4>"+
    "<p class=\"visit-note\">免費方案（Cloudflare Workers＋D1）。家長註冊帳號後，進度可上傳雲端，換手機登入下載就回來；<b>不註冊也能照常在裝置上玩</b>，進度碼搬移照舊可用。進度含孩子名字與學習紀錄，註冊上傳即表示家長同意存到雲端。</p>"+
    "<div style=\"background:#eef8f0;border:1px solid #bfe3c8;border-radius:14px;padding:12px 14px;margin:10px 0;color:#24513a;line-height:1.7\">"+
    "<b>📌 註冊小提醒（花 10 秒，進度更安心）</b><br>"+
    "・建議用<b>常用 Email</b> 註冊，比較不會忘記<br>"+
    "・密碼請<b>記下來或截圖保存</b>；忘記了可用下方「忘記密碼」寄重設連結到 Email<br>"+
    "・請用<b>收得到信的常用 Email</b>，重設信才寄得到<br>"+
    "・註冊完成後，馬上按「<b>上傳進度</b>」備份一次<br>"+
    "・再打開下方「<b>自動同步</b>」，之後就自動幫你備份</div>"+
    "<div class=\"admin-grid\">"+
    "<div class=\"admin-field\"><label for=\"cloudApi\">雲端網址（已預設，不用改）</label>"+
    "<input id=\"cloudApi\" type=\"url\" placeholder=\"https://monster-academy-cloud.xxx.workers.dev\" value=\""+esc2(s.api||"")+"\"></div>"+
    "<div class=\"admin-field\"><label for=\"cloudEmail\">家長 Email</label>"+
    "<input id=\"cloudEmail\" type=\"email\" autocomplete=\"username\" value=\""+esc2(s.email||"")+"\"></div>"+
    "<div class=\"admin-field\"><label for=\"cloudPass\">密碼（至少 8 碼）</label>"+
    "<input id=\"cloudPass\" type=\"password\" autocomplete=\"current-password\"></div></div>"+
    "<div class=\"qactions\" style=\"margin-top:12px\">"+
    "<button class=\"btn solid\" id=\"cloudLogin\" type=\"button\">登入</button>"+
    "<button class=\"btn ghost\" id=\"cloudRegister\" type=\"button\">註冊新帳號</button>"+
    "<button class=\"btn ghost\" id=\"cloudUpload\" type=\"button\">上傳進度</button>"+
    "<button class=\"btn ghost\" id=\"cloudDownload\" type=\"button\">下載進度</button>"+
    "<button class=\"btn ghost\" id=\"cloudLogout\" type=\"button\">登出</button>"+
    "<button class=\"btn ghost\" id=\"cloudForgot\" type=\"button\">忘記密碼</button></div>"+
    "<label style=\"display:flex;gap:8px;align-items:center;margin-top:10px;font-weight:700\">"+
    "<input id=\"cloudAuto\" type=\"checkbox\" "+(s.auto?"checked":"")+"> 自動同步（登入後每 5 分鐘有變更就上傳）</label>"+
    "<p class=\"cloud-status\" id=\"cloudSyncStatus\" role=\"status\">"+
    (s.token?("已登入："+esc2(s.email||"")+(s.lastSync?"・上次同步 "+new Date(s.lastSync).toLocaleString("zh-TW"):"")):"尚未登入")+"</p>";
  host.appendChild(box);
  if(s.token&&s.conflict)setTimeout(function(){markConflict(s.conflict)},0);
  function status(t){el("cloudSyncStatus").textContent=t}
  function readForm(){
    var st=cloudState();
    st.api=el("cloudApi").value.trim();st.email=el("cloudEmail").value.trim();
    cloudSaveState(st);return st;
  }
  function auth(path,label){
    var st=readForm(),pass=el("cloudPass").value;
    if(!st.api){status("請先填入站長部署的雲端網址。");return}
    /* 說清楚哪裡不對：缺 Email、Email 格式、密碼還差幾碼 */
    if(!st.email){status("請先填家長 Email。");return}
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(st.email)){status("Email 格式好像不對，請再檢查一次。");return}
    if(pass.length<8){status("密碼要至少 8 碼，現在只有 "+pass.length+" 碼，還差 "+(8-pass.length)+" 碼。");return}
    status(label+"中…");
    cloudApi(path,{method:"POST",body:{email:st.email,password:pass}})
      .then(function(d){
        var s2=cloudState();s2.token=d.token;s2.email=d.email||st.email;
        delete s2.cloudAt;delete s2.lastSync;delete s2.lastCode;delete s2.conflict;
        cloudSaveState(s2);el("cloudPass").value="";
        status(label==="註冊"
          ?("註冊完成！已登入："+s2.email+"。請馬上按「上傳進度」備份一次，再打開下方「自動同步」。")
          :("已登入："+s2.email+"，可以上傳或下載進度了。"));
      }).catch(function(e){status(label+"失敗："+e.message)});
  }
  el("cloudForgot").onclick=function(){
    var st=readForm();
    if(!st.email||st.email.indexOf("@")<0){status("請先在上方填家長 Email，再按「忘記密碼」，重設信會寄到這個信箱。");return}
    status("寄送重設信中…");
    cloudApi("/api/forgot-password",{method:"POST",body:{email:st.email}})
      .then(function(d){
        if(d&&d.mailConfigured===false){status("重設信功能還在設定中，請先用進度碼保存進度，或聯絡站長。");return}
        status("如果這個 Email 有註冊，重設信已寄出（1 小時內有效）。請到信箱點連結設定新密碼，沒看到請看垃圾信匣。");
      }).catch(function(e){status("寄送失敗："+e.message)});
  };
  el("cloudLogin").onclick=function(){auth("/api/login","登入")};
  el("cloudRegister").onclick=function(){auth("/api/register","註冊")};
  el("cloudLogout").onclick=function(){
    var st=cloudState();
    cloudApi("/api/logout",{method:"POST"}).catch(function(){});
    delete st.token;delete st.cloudAt;delete st.conflict;cloudSaveState(st);hideConflictBar();status("已登出，裝置上的進度不受影響。");
  };
  el("cloudUpload").onclick=function(){upload(true)};
  el("cloudDownload").onclick=function(){
    readForm();status("下載中…");
    cloudApi("/api/progress").then(function(d){
      if(!d.code){status("雲端還沒有進度，先在有進度的裝置按「上傳進度」。");return}
      if(!window.confirm("下載會用雲端進度取代這台裝置目前的進度（舊的會留備份槽），確定嗎？"))return;
      try{
        if(typeof restoreProgress==="function")restoreProgress(d.code);
        var st=cloudState();st.lastSync=Date.now();st.cloudAt=d.updatedAt||st.cloudAt;delete st.conflict;delete st.lastCode;cloudSaveState(st);
        status("下載完成，重新整理後就是雲端進度。");
        setTimeout(function(){location.reload()},800);
      }catch(e){status("雲端進度格式不正確，沒有覆蓋目前進度。")}
    }).catch(function(e){status("下載失敗："+e.message)});
  };
  el("cloudAuto").onchange=function(){
    var st=cloudState();st.auto=this.checked;cloudSaveState(st);
  };
  function upload(manual){
    readForm();
    var st=cloudState();
    if(!st.token){if(manual)status("請先登入家長帳號。");return}
    if(window.__previewMode||window.__loadFailed){if(manual)status("預覽模式不上傳進度。");return}
    if(!manual&&st.conflict)return; /* 有衝突時暫停自動同步，等家長選擇 */
    var code;
    try{code=encodeProgress()}catch(e){if(manual)status("目前還沒有可上傳的進度。");return}
    if(!manual&&st.lastCode===code)return;
    if(manual)status("上傳中…");
    /* 先看雲端那份是不是這台上次同步的；別台裝置傳過新的就不直接覆蓋 */
    cloudMeta().then(function(m){
      if(cloudConflictOf(cloudState(),m)){
        if(!manual){markConflict(m.updatedAt);return null}
        if(!window.confirm("雲端有一份 "+cloudTime(m.updatedAt)+" 從其他裝置上傳的進度，比這台上次同步還新。\n\n按「確定」：用這台的進度覆蓋雲端（另一台那份會被取代）。\n按「取消」：先不上傳，想保留另一台的進度請改按「下載進度」。")){
          status("沒有上傳。想用另一台的進度，請按「下載進度」。");return null;
        }
      }
      return cloudApi("/api/progress",{method:"PUT",body:{code:code,baseUpdatedAt:m.updatedAt||null}}).then(function(d){
        var s2=cloudState();s2.lastSync=Date.now();s2.lastCode=code;s2.cloudAt=d.updatedAt||s2.cloudAt;delete s2.conflict;cloudSaveState(s2);
        hideConflictBar();
        if(manual)status("上傳完成，換裝置登入下載就回來。");
      });
    }).catch(function(e){
      if(e.status===409){markConflict(e.data&&e.data.updatedAt);if(manual)status("剛好有其他裝置上傳了新進度，這次沒有覆蓋。請再按一次「上傳進度」或改按「下載進度」。");return}
      if(manual)status("上傳失敗："+e.message);
    });
  }
  window.__cloudUpload=upload;
  setInterval(function(){
    var st=cloudState();
    if(st.auto&&st.token&&st.api)upload(false);
  },5*60*1000);
}


/* ───────── 忘記密碼：點 Email 重設連結回站設定新密碼 ───────── */
function checkResetLink(){
  var m=/[?&]reset=([^&#]+)/.exec(location.search);
  if(!m||el("cloudResetBox"))return;
  var token=decodeURIComponent(m[1]);
  var box=document.createElement("div");
  box.id="cloudResetBox";
  box.setAttribute("role","dialog");
  box.style.cssText="position:fixed;inset:0;z-index:9999;background:rgba(20,50,35,.55);display:flex;align-items:center;justify-content:center;padding:18px";
  box.innerHTML=
    "<div style=\"background:#fff;border-radius:20px;max-width:420px;width:100%;padding:22px;color:#24513a;line-height:1.7\">"+
    "<h3 style=\"margin:0 0 6px;font-size:21px\">☁️ 設定新密碼</h3>"+
    "<p style=\"margin:0 0 12px\">這是怪獸學院家長帳號的密碼重設。設定好之後，用新密碼到家長專區登入，再按「下載進度」把孩子進度找回來。</p>"+
    "<label style=\"font-weight:700\">新密碼（至少 8 碼）<br>"+
    "<input id=\"cloudResetPass\" type=\"password\" autocomplete=\"new-password\" style=\"width:100%;box-sizing:border-box;padding:12px;border:1px solid #bfe3c8;border-radius:12px;font-size:17px;margin:4px 0 10px\"></label>"+
    "<label style=\"font-weight:700\">再輸入一次<br>"+
    "<input id=\"cloudResetPass2\" type=\"password\" autocomplete=\"new-password\" style=\"width:100%;box-sizing:border-box;padding:12px;border:1px solid #bfe3c8;border-radius:12px;font-size:17px;margin:4px 0 10px\"></label>"+
    "<p id=\"cloudResetStatus\" role=\"status\" style=\"min-height:24px;margin:4px 0\"></p>"+
    "<div style=\"display:flex;gap:10px;flex-wrap:wrap\">"+
    "<button class=\"btn solid\" id=\"cloudResetGo\" type=\"button\">設定新密碼</button>"+
    "<button class=\"btn ghost\" id=\"cloudResetClose\" type=\"button\">先不要</button></div></div>";
  document.body.appendChild(box);
  function cleanUrl(){try{history.replaceState(null,"",location.pathname+location.hash)}catch(e){}}
  el("cloudResetClose").onclick=function(){cleanUrl();box.remove()};
  el("cloudResetGo").onclick=function(){
    var a=el("cloudResetPass").value,b=el("cloudResetPass2").value,st=el("cloudResetStatus");
    if(a.length<8){st.textContent="新密碼至少要 8 個字。";return}
    if(a!==b){st.textContent="兩次輸入不一樣，請再確認。";return}
    st.textContent="設定中…";
    cloudApi("/api/reset-password",{method:"POST",body:{token:token,password:a}})
      .then(function(){
        cleanUrl();
        box.querySelector("div").innerHTML=
          "<h3 style=\"margin:0 0 6px;font-size:21px\">✅ 密碼重設完成</h3>"+
          "<p>請到家長專區「雲端跨裝置同步」用新密碼登入，再按「下載進度」把孩子進度找回來。其他裝置會被登出，重新登入即可。</p>"+
          "<button class=\"btn solid\" id=\"cloudResetDone\" type=\"button\">知道了</button>";
        el("cloudResetDone").onclick=function(){box.remove()};
      }).catch(function(e){st.textContent=e.message});
  };
}

/* ───────── 首次建檔後：雲端註冊引導（可略過，只跳一次） ───────── */
var CLOUD_GUIDE_KEY="ma-cloud-guide-shown";
function cloudGuideShown(){try{return localStorage.getItem(CLOUD_GUIDE_KEY)==="1"}catch(e){return true}}
function cloudGuideDone(){try{localStorage.setItem(CLOUD_GUIDE_KEY,"1")}catch(e){}}
function cloudGuideBusy(){
  var b=document.body;
  if(b.classList.contains("gate-open")||b.classList.contains("parent-page"))return true;
  var ids=["levelup","rewardModal","entryModal","eyeRest","letterModal","a2hsPanel","cloudResetBox"];
  for(var i=0;i<ids.length;i++){var e=el(ids[i]);
    if(e&&!e.classList.contains("hidden")&&e.getClientRects().length)return true;} /* 彈窗多是 fixed，offsetParent 永遠是 null，改看有沒有畫在畫面上 */
  return false;
}
function showCloudGuide(){
  if(el("cloudGuideBox"))return;
  var box=document.createElement("div");
  box.id="cloudGuideBox";box.setAttribute("role","dialog");
  box.style.cssText="position:fixed;inset:0;z-index:9998;background:rgba(20,50,35,.55);display:flex;align-items:center;justify-content:center;padding:18px;overflow:auto";
  box.innerHTML=
    "<div style=\"background:#fff;border-radius:20px;max-width:440px;width:100%;padding:22px;color:#24513a;line-height:1.7\">"+
    "<h3 style=\"margin:0 0 6px;font-size:21px\">☁️ 家長先花 1 分鐘：備份孩子進度</h3>"+
    "<p style=\"margin:0 0 10px\">進度原本只存在這台裝置，<b>換手機、清瀏覽器資料，進度就會不見</b>。現在註冊家長帳號，進度自動備份到雲端，換任何裝置登入就回來。</p>"+
    "<p style=\"margin:0 0 12px;background:#eef8f0;border:1px solid #bfe3c8;border-radius:12px;padding:10px 12px\">📌 用<b>常用 Email</b> 註冊，密碼記下來或截圖保存；註冊後自動上傳並開啟自動同步。</p>"+
    "<p style=\"margin:0 0 12px;color:#2e7d4f;font-weight:700\">🔑 忘記密碼可 Email 重設，不用擔心帳號遺失。</p>"+
    "<label style=\"font-weight:700\">家長 Email<br>"+
    "<input id=\"cloudGuideEmail\" type=\"email\" autocomplete=\"username\" style=\"width:100%;box-sizing:border-box;padding:12px;border:1px solid #bfe3c8;border-radius:12px;font-size:17px;margin:4px 0 10px\"></label>"+
    "<label style=\"font-weight:700\">密碼（至少 8 碼）<br>"+
    "<input id=\"cloudGuidePass\" type=\"password\" autocomplete=\"new-password\" style=\"width:100%;box-sizing:border-box;padding:12px;border:1px solid #bfe3c8;border-radius:12px;font-size:17px;margin:4px 0 10px\"></label>"+
    "<p id=\"cloudGuideStatus\" role=\"status\" style=\"min-height:24px;margin:4px 0\"></p>"+
    "<div style=\"display:flex;gap:10px;flex-wrap:wrap\">"+
    "<button class=\"btn solid\" id=\"cloudGuideRegister\" type=\"button\">註冊並備份</button>"+
    "<button class=\"btn ghost\" id=\"cloudGuideLogin\" type=\"button\">已有帳號，登入</button>"+
    "<button class=\"btn ghost\" id=\"cloudGuideSkip\" type=\"button\">先略過</button></div>"+
    "<p style=\"margin:10px 0 0;color:#5b7a68\">略過也能照常玩，只是進度只存這台；之後隨時可到家長專區「雲端跨裝置同步」註冊。</p></div>";
  document.body.appendChild(box);
  function status(t){el("cloudGuideStatus").textContent=t}
  function finish(msg){
    cloudGuideDone();
    box.querySelector("div").innerHTML=
      "<h3 style=\"margin:0 0 6px;font-size:21px\">✅ "+msg+"</h3>"+
      "<p>之後進度會自動備份到雲端。換裝置時到家長專區登入，按「下載進度」就回來。</p>"+
      "<button class=\"btn solid\" id=\"cloudGuideOk\" type=\"button\">開始學習</button>";
    el("cloudGuideOk").onclick=function(){box.remove()};
  }
  function saveLogin(d,email){
    var st=cloudState();st.token=d.token;st.email=d.email||email;st.auto=true;
    delete st.cloudAt;delete st.lastSync;delete st.lastCode;delete st.conflict;cloudSaveState(st);
  }
  function uploadNow(){
    var code=encodeProgress();
    return cloudApi("/api/progress",{method:"PUT",body:{code:code}}).then(function(d){
      var st=cloudState();st.lastSync=Date.now();st.lastCode=code;st.cloudAt=d.updatedAt||st.cloudAt;delete st.conflict;cloudSaveState(st);
    });
  }
  function creds(){
    var email=el("cloudGuideEmail").value.trim(),pass=el("cloudGuidePass").value;
    if(email.indexOf("@")<0||pass.length<8){status("請填常用 Email 與至少 8 碼密碼。");return null}
    return {email:email,pass:pass};
  }
  el("cloudGuideSkip").onclick=function(){cloudGuideDone();box.remove()};
  el("cloudGuideRegister").onclick=function(){
    var c=creds();if(!c)return;
    status("註冊中…");
    cloudApi("/api/register",{method:"POST",body:{email:c.email,password:c.pass}})
      .then(function(d){saveLogin(d,c.email);status("註冊完成，備份進度中…");return uploadNow()})
      .then(function(){finish("註冊完成，進度已備份")})
      .catch(function(e){status("註冊失敗："+e.message+"（已有帳號請按「已有帳號，登入」）")});
  };
  el("cloudGuideLogin").onclick=function(){
    var c=creds();if(!c)return;
    status("登入中…");
    cloudApi("/api/login",{method:"POST",body:{email:c.email,password:c.pass}})
      .then(function(d){
        saveLogin(d,c.email);
        return cloudApi("/api/progress").then(function(p){
          if(p&&p.code&&window.confirm("雲端已有進度，要下載取代這台裝置剛建立的進度嗎？（按取消則改上傳這台的進度）")){
            restoreProgress(p.code);cloudGuideDone();
            var s3=cloudState();s3.cloudAt=p.updatedAt||null;s3.lastSync=Date.now();delete s3.conflict;cloudSaveState(s3);
            status("下載完成，重新整理後就是雲端進度。");
            setTimeout(function(){location.reload()},800);
            return null;
          }
          return uploadNow().then(function(){finish("登入完成，進度已備份")});
        }).catch(function(e){
          /* 讀不到雲端進度（網路錯誤等）絕不直接上傳覆蓋，先停下來讓家長重試 */
          status("登入成功，但讀不到雲端進度（"+e.message+"），沒有上傳覆蓋。請確認網路後到家長專區雲端同步處理。");
          return null;
        });
      })
      .catch(function(e){status("登入失敗："+e.message)});
  };
}
/* 2026-12-21：不在孩子按「開始學習」時跳（孩子第一眼不該是大人的註冊表單）。
   首次建檔只先記下「待提醒」，等家長第一次進家長專區（解鎖後），或孩子練習滿 3 天時再跳一次。 */
var CLOUD_GUIDE_PENDING="ma-cloud-guide-pending";
function guidePending(){try{return localStorage.getItem(CLOUD_GUIDE_PENDING)==="1"}catch(e){return false}}
document.addEventListener("click",function(e){
  var t=e.target&&e.target.closest?e.target.closest("#gateStart"):null;
  if(!t||t.disabled)return;
  if(window.__previewMode||window.__autoRestoring)return;
  if(typeof petState==="undefined"||petState.welcomed)return; /* 只引導首次建檔 */
  if(cloudGuideShown()||cloudState().token)return;
  try{localStorage.setItem(CLOUD_GUIDE_PENDING,"1")}catch(e2){}
},true);
function guideReady(){
  return guidePending()&&!cloudGuideShown()&&!cloudState().token&&!window.__previewMode&&!window.__loadFailed;
}
function parentUnlocked(){
  if(window.__parentConnecting)return false; /* 正在連接爸媽手機：註冊引導會蓋住邀請碼，下次再提醒 */
  var b=document.body,p=el("parents");
  /* 2026-12-22 新定義：唯讀看報告不跳註冊引導，家長驗證改設定後才提醒備份 */
  return b.classList.contains("parent-page")&&!b.classList.contains("parent-demo")&&p&&window.parentUnlocked===true;
}
function practiceDays(){
  try{var d=(typeof LS!=="undefined"&&LS.days)||{},n=0;for(var k in d)if(Number(d[k])>0)n++;return n}catch(e){return 0}
}
var guideWaiting=false;
function queueGuide(forParent){
  if(guideWaiting||!guideReady())return;
  guideWaiting=true;
  var tries=0;
  (function wait(){
    if(++tries>90||!guideReady()){guideWaiting=false;return}
    if(forParent){
      if(!parentUnlocked()){guideWaiting=false;return}
      var ids=["levelup","rewardModal","eyeRest","letterModal","a2hsPanel","cloudResetBox"],busy=false;
      ids.forEach(function(i){var e=el(i);if(e&&!e.classList.contains("hidden")&&e.getClientRects().length)busy=true});
      if(busy){setTimeout(wait,700);return}
    }else if(cloudGuideBusy()){setTimeout(wait,700);return}
    guideWaiting=false;
    showCloudGuide();
  })();
}
if(window.MutationObserver){
  var guideMo=function(){if(parentUnlocked())queueGuide(true)};
  new MutationObserver(guideMo).observe(document.body,{attributes:true,attributeFilter:["class"]});
  var pEl=el("parents");if(pEl)new MutationObserver(guideMo).observe(pEl,{attributes:true,attributeFilter:["class"]});
}
setTimeout(function(){if(practiceDays()>=3)queueGuide(false)},4000);
function init(){addSlowBtn();renderAdaptive();renderCloud();checkResetLink()}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
/* 家長專區是動態顯示，晚一點再補掛一次（冪等） */
setTimeout(init,1500);
})();
