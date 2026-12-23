"use strict";
/* ═══ 知識冒險地圖（2026-12-21）═══
   世界地圖（大冒險 → 世界地圖）棋盤下方多一張「知識冒險路線」卡：
   61 號檔的微課程單元依順序變成路線格，學會一格（該單元微課程最佳答對 2 題以上）才開下一格，
   整條路線學完開「章節魔王」：從各單元抽題，魔王血量 = 題數 − 2，答錯扣 1 顆愛心（共 3 顆），
   連對 3 題起暴擊 2 傷害。
   進度：格子直接讀 LS.micro（不另存）；魔王紀錄存 LS.kmap["年級|科目"]={win,first,last,best}，
   跟著進度碼；第一次打倒才給 3 顆星，之後每天第一次再打倒只給少量經驗（不能重複領星星）。
   和棋盤的碎片、徽章（plusState().world）分開，不會動到原本的地圖進度。 */
(function(){
if(typeof renderWorld!=="function"||!window.microUnits||typeof window.startMicroLesson!=="function"||
   typeof window.microPickQuestions!=="function"||typeof recordAnswer!=="function")return;

var KEY_RE=/^[1-6]\|(國語|數學|英文|生活|自然|社會)$/;
function cleanRec(r){
  r=r||{};function num(v){var n=Number(v);return isFinite(n)?Math.max(0,Math.round(n)):0}
  return{win:r.win?1:0,first:typeof r.first==="string"?r.first.slice(0,12):"",
    last:typeof r.last==="string"?r.last.slice(0,12):"",best:Math.min(99,num(r.best))};
}
function cleanAll(m){
  var out={};
  if(m&&typeof m==="object")Object.keys(m).slice(0,60).forEach(function(k){if(KEY_RE.test(k))out[k]=cleanRec(m[k])});
  return out;
}
if(!LS.kmap||typeof LS.kmap!=="object")LS.kmap={};
try{
  if(!Object.keys(LS.kmap).length&&typeof decodeProgress==="function"){
    var saved=localStorage.getItem("monster-academy-progress-v1");
    var d0=saved?decodeProgress(saved):null;
    if(d0&&d0.kmap)LS.kmap=cleanAll(d0.kmap);
  }
}catch(e){}
if(typeof encodeProgress==="function"&&typeof decodeProgress==="function"&&typeof encodeRawProgress==="function"){
  var _enc=encodeProgress;
  encodeProgress=function(){
    var data=decodeProgress(_enc());
    if(LS.kmap&&Object.keys(LS.kmap).length)data.kmap=LS.kmap;
    return encodeRawProgress(data);
  };
  var _res=restoreProgress;
  restoreProgress=function(code){
    var data=null;try{data=decodeProgress(code)}catch(e){}
    var r=_res.apply(this,arguments);
    LS.kmap=cleanAll(data&&data.kmap);
    repaint();
    return r;
  };
}

var st=document.createElement("style");
st.textContent=
  "#kmapCard{background:#f3f8f5;border:2px solid #cfe6dc;border-radius:18px;padding:16px;margin-top:16px}"+
  "#kmapCard h3{margin:0 0 4px;font-size:20px}"+
  "#kmapCard .km-lead{margin:0 0 10px;color:var(--muted,#5f6b66);font-weight:700;font-size:15px;line-height:1.6}"+
  ".km-subjs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}"+
  ".km-subjs .pill{flex:0 0 auto;white-space:nowrap;padding:7px 14px;font-size:15px;min-height:42px}"+
  ".km-subjs .pill small{margin-left:4px;font-weight:900}"+
  ".km-path{list-style:none;margin:0;padding:0 0 0 6px;position:relative}"+
  ".km-path::before{content:'';position:absolute;left:36px;top:22px;bottom:22px;width:4px;border-radius:2px;background:#cfe6dc}"+
  ".km-path li{position:relative;margin:0 0 8px}"+
  ".km-node{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:#fff;border:2.5px solid #dfe9e4;"+
  "border-radius:16px;padding:8px 12px 8px 6px;font-weight:800;font-size:16px;cursor:pointer;min-height:54px;color:inherit}"+
  ".km-node .dot{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#dfe9e4;"+
  "font-weight:900;font-size:17px;position:relative;z-index:1}"+
  ".km-node small{display:block;color:var(--muted,#7a7568);font-weight:700;font-size:13px;margin-top:2px}"+
  ".km-node .st{margin-left:auto;white-space:nowrap;font-weight:900;font-size:14px}"+
  ".km-node.done{border-color:#9fd3bd}.km-node.done .dot{background:#1f7a66;color:#fff}.km-node.done .st{color:#1f7a66}"+
  ".km-node.open{border-color:#e8912d;box-shadow:0 0 0 3px #fbe1c6}.km-node.open .dot{background:#e8912d;color:#fff}.km-node.open .st{color:#c85a32}"+
  ".km-node.locked{opacity:.62}.km-node.locked .st{color:#8a8578}"+
  ".km-node.boss .dot{background:#b0506f;color:#fff;font-size:20px}.km-node.boss.locked .dot{background:#dccbd2}"+
  ".km-node.boss.win{border-color:#e6b84d}.km-node.boss.win .dot{background:#e6b84d}"+
  ".km-sum{font-weight:900;margin:6px 0 0;color:#1c5a50}"+
  ".km-shake{animation:kmShake .35s}@keyframes kmShake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}"+
  ".km-boss-top{display:flex;align-items:center;gap:12px;margin:4px 0 10px}"+
  ".km-boss-top .mon{font-size:54px;line-height:1}"+
  ".km-boss-top .mon.hit{animation:kmShake .35s}"+
  ".km-bars{flex:1}.km-bar{height:14px;border-radius:7px;background:#f1dfe5;overflow:hidden;margin:4px 0}"+
  ".km-bar i{display:block;height:100%;background:#b0506f;transition:width .3s}"+
  ".km-hearts{font-size:20px;letter-spacing:2px}"+
  "@media(prefers-reduced-motion:reduce){.km-shake,.km-boss-top .mon.hit{animation:none}}";
document.head.appendChild(st);

function el(id){return document.getElementById(id)}
function grade(){return typeof plusGrade==="function"?plusGrade():Math.min(6,Math.max(1,+currentGrade||3))}
function units(g,s){return (window.microUnits[g]&&window.microUnits[g][s])||[]}
function subjs(g){return subjectsOf(g).filter(function(s){return units(g,s).length})}
function rec(g,s,i){return (LS.micro||{})[g+"|"+s+"|"+i]}
function learned(g,s,i){var r=rec(g,s,i);return !!(r&&r.best>=2)}
function opened(g,s,i){return i===0||learned(g,s,i)||learned(g,s,i-1)}
function learnedCount(g,s){return units(g,s).filter(function(_,i){return learned(g,s,i)}).length}
function bossRec(g,s){return LS.kmap[g+"|"+s]||null}
function todayK(){return dayKeyOf(new Date())}
function label(s,g){return typeof subjLabel==="function"?subjLabel(s,g):s}

var curSubj="",lastSeen={};
function pickSubj(g){
  var list=subjs(g);
  if(list.indexOf(curSubj)>=0)return curSubj;
  for(var i=0;i<list.length;i++){var b=bossRec(g,list[i]);if(!(b&&b.win))return curSubj=list[i]}
  return curSubj=list[0]||"";
}
function paint(){
  var card=el("kmapCard");if(!card)return;
  var g=grade(),list=subjs(g);
  if(!list.length){card.remove();return}
  var s=pickSubj(g),us=units(g,s),n=learnedCount(g,s),all=n>=us.length,b=bossRec(g,s);
  var key=g+"|"+s;
  if(lastSeen[key]!=null&&n>lastSeen[key])
    toast(all?"🗺️ 路線全部學會了，章節魔王出現了！":"🗺️ 學會了！知識冒險路線的下一格打開了");
  lastSeen[key]=n;
  var html='<h3>📚 知識冒險路線</h3>'+
    '<p class="km-lead">微課程單元排成一條路：學會一格（答對 2 題以上）就開下一格，整條學完挑戰章節魔王。</p>'+
    '<div class="km-subjs" role="group" aria-label="選科目路線">'+list.map(function(x){
      var bx=bossRec(g,x);
      return '<button type="button" class="pill'+(x===s?" on":"")+'" data-km-subj="'+x+'">'+esc(label(x,g))+
        '<small>'+(bx&&bx.win?"👑":learnedCount(g,x)+"/"+units(g,x).length)+'</small></button>';
    }).join("")+'</div><ol class="km-path">';
  us.forEach(function(u,i){
    var dn=learned(g,s,i),op=opened(g,s,i),r=rec(g,s,i);
    var cls=dn?"done":op?"open":"locked";
    var stt=dn?"學會 ✓":op?(r&&r.count?"再挑戰 ▶":"出發 ▶"):"🔒";
    html+='<li><button type="button" class="km-node '+cls+'" data-km-unit="'+i+'" aria-label="第 '+(i+1)+' 格：'+esc(u[0])+'，'+stt+'">'+
      '<span class="dot">'+(dn?"✓":i+1)+'</span><span>'+esc(u[0])+'<small>'+esc(u[1])+'</small></span>'+
      '<span class="st">'+stt+'</span></button></li>';
  });
  var win=b&&b.win;
  html+='<li><button type="button" class="km-node boss '+(win?"win":all?"open":"locked")+'" data-km-boss="1" aria-label="章節魔王，'+(win?"已打倒":all?"可以挑戰":"還沒解鎖")+'">'+
    '<span class="dot">'+(win?"👑":"👹")+'</span><span>章節魔王<small>'+
    (win?"已打倒！可以再挑戰（每天第一次給經驗）":all?"從這條路線的單元出題，打倒拿 3 顆星":"整條路線學會就會出現")+'</small></span>'+
    '<span class="st">'+(win?"再戰 ▶":all?"挑戰 ▶":"🔒")+'</span></button></li></ol>'+
    '<p class="km-sum">'+esc(label(s,g))+'：已學會 '+n+' / '+us.length+' 格'+(win?"・章節徽章 👑":"")+'</p>';
  card.innerHTML=html;
  card.querySelectorAll("[data-km-subj]").forEach(function(btn){
    btn.onclick=function(){curSubj=btn.getAttribute("data-km-subj");paint()};
  });
  card.querySelectorAll("[data-km-unit]").forEach(function(btn){
    btn.onclick=function(){
      var i=+btn.getAttribute("data-km-unit");
      if(!opened(g,s,i)){shake(btn);toast("先學會上一格（微課程答對 2 題以上），這一格就會打開！");return}
      window.startMicroLesson(g,s,i);
    };
  });
  card.querySelector("[data-km-boss]").onclick=function(){
    if(learnedCount(g,s)<units(g,s).length){shake(this);toast("把這條路線的每一格都學會，章節魔王就會出現！");return}
    startBoss(g,s);
  };
}
function shake(b){b.classList.remove("km-shake");void b.offsetWidth;b.classList.add("km-shake")}
function mount(){
  var box=el("worldBox");if(!box)return;
  if(typeof worldView!=="undefined"&&worldView.screen!=="map")return;
  if(!box.querySelector(".wd-board"))return;
  var card=el("kmapCard");
  if(!card){
    card=document.createElement("section");card.id="kmapCard";card.setAttribute("aria-label","知識冒險路線");
    var boss=el("bossMapCard");
    if(boss&&boss.parentNode===box)box.insertBefore(card,boss);else box.appendChild(card);
  }
  paint();
}
function repaint(){if(el("kmapCard"))paint();else mount()}
var _rw=renderWorld;
renderWorld=function(){var r=_rw.apply(this,arguments);try{mount()}catch(e){}return r};

/* 微課程彈窗關上時重畫路線（新的一格可能打開了） */
function watchMicro(){
  var m=el("microModal");if(!m||m.__kmWatch)return !!m;
  m.__kmWatch=true;
  new MutationObserver(function(){if(m.classList.contains("hidden"))repaint()}).observe(m,{attributes:true,attributeFilter:["class"]});
  return true;
}
if(!watchMicro()&&typeof MutationObserver!=="undefined"){
  var bo=new MutationObserver(function(){if(watchMicro())bo.disconnect()});
  bo.observe(document.body,{childList:true});
}

/* ═══ 章節魔王 ═══ */
var modal=null,body=null,fight=null;
function ensureModal(){
  if(modal)return;
  modal=document.createElement("div");
  modal.className="trial-modal hidden";modal.id="kmapModal";
  modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");modal.setAttribute("aria-label","章節魔王");
  modal.innerHTML='<div class="trial-card"><div id="kmapBody"></div></div>';
  document.body.appendChild(modal);
  body=modal.querySelector("#kmapBody");
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&modal&&!modal.classList.contains("hidden"))closeBoss();
  });
}
function closeBoss(){if(modal)modal.classList.add("hidden");fight=null;repaint()}
function bossQs(g,s){
  var us=units(g,s),pools=us.map(function(u){return shuffle(window.microPickQuestions(g,s,u))});
  var out=[],seen={},want=Math.min(8,Math.max(6,us.length*2));
  for(var round=0;out.length<want&&round<3;round++){
    pools.forEach(function(p){var q=p[round];if(q&&!seen[q.q]&&out.length<want){seen[q.q]=1;out.push(q)}});
  }
  return out;
}
function startBoss(g,s){
  ensureModal();
  var qs=bossQs(g,s);
  if(qs.length<4){toast("這一科的題目還不夠，先去練習區多做幾題吧！");return}
  var hp=qs.length-2;
  fight={g:g,s:s,qs:qs,i:0,hp:hp,max:hp,hearts:3,streak:0,right:0,answered:false};
  modal.classList.remove("hidden");
  body.innerHTML='<h3 style="margin-top:0">👹 '+esc(label(s,g))+'章節魔王</h3>'+
    '<p><b>關主魔王</b>（和闖關第 6 關同一種）：用這條路線學過的單元出題，答對打魔王（連對 3 題起暴擊 ×2），答錯少 1 顆愛心，3 顆愛心用完就輸了，打倒才算過關。</p>'+
    '<div class="trial-actions"><button type="button" class="btn solid" id="kmGo">開始對戰</button>'+
    '<button type="button" class="btn ghost" id="kmBack">先不要</button></div>';
  el("kmGo").onclick=showQ;el("kmBack").onclick=closeBoss;
  el("kmGo").focus();
}
function top(hit){
  var f=fight;
  return '<div class="km-boss-top"><span class="mon'+(hit?" hit":"")+'" aria-hidden="true">'+(f.hp>0?"👹":"😵")+'</span>'+
    '<div class="km-bars"><b>魔王血量 '+f.hp+' / '+f.max+'</b>'+
    '<div class="km-bar" role="progressbar" aria-label="魔王血量" aria-valuemin="0" aria-valuemax="'+f.max+'" aria-valuenow="'+f.hp+'"><i style="width:'+(f.hp/f.max*100)+'%"></i></div>'+
    '<span class="km-hearts" aria-label="剩 '+f.hearts+' 顆愛心">'+new Array(f.hearts+1).join("❤️")+new Array(4-f.hearts).join("🤍")+'</span></div></div>';
}
function showQ(){
  var f=fight;if(!f)return;
  if(f.hp<=0||f.hearts<=0||f.i>=f.qs.length)return endBoss();
  f.answered=false;
  var q=f.qs[f.i];
  body.innerHTML=top(false)+
    '<div class="trial-meta">第 '+(f.i+1)+' / '+f.qs.length+' 題'+(f.streak>=2?"・連對 "+f.streak+" 題":"")+'</div>'+
    '<div class="trial-q">'+esc(q.q)+'</div><div class="trial-opts">'+q.opts.map(function(o,i){
      return '<button type="button" class="opt" data-km-opt="'+i+'"><span>'+esc(o)+'</span></button>';
    }).join("")+'</div><div class="trial-fb" id="kmFb" role="status"></div>'+
    '<div class="trial-actions"><button type="button" class="btn solid hidden" id="kmNext">下一題</button>'+
    '<button type="button" class="btn ghost" id="kmQuit">逃跑</button></div>';
  el("kmQuit").onclick=closeBoss;
  body.querySelectorAll("[data-km-opt]").forEach(function(b){
    b.onclick=function(){
      if(f.answered||fight!==f)return;f.answered=true;
      var i=+b.getAttribute("data-km-opt"),right=i===q.ans,dmg=0;
      body.querySelectorAll("[data-km-opt]").forEach(function(o,j){
        o.disabled=true;if(j===q.ans)o.classList.add("right");else if(j===i)o.classList.add("wrong");
      });
      if(right){f.right++;f.streak++;dmg=f.streak>=3?2:1;f.hp=Math.max(0,f.hp-dmg)}
      else{f.streak=0;f.hearts--}
      if(window.petReact)petReact(right);
      recordAnswer(q,right,"知識冒險魔王",f.g);
      var t=body.querySelector(".km-boss-top");if(t)t.outerHTML=top(right);
      var fb=el("kmFb");
      fb.className="trial-fb show "+(right?"good":"bad");
      fb.innerHTML="<b>"+(right?(dmg>1?"暴擊！魔王少了 2 格血！":"打中了！"):"被魔王打到了，少 1 顆愛心。")+"</b> "+
        (right?"":"正確答案是「"+esc(q.opts[q.ans])+"」，已收進錯題本。")+esc(q.ex||"");
      var n=el("kmNext");n.classList.remove("hidden");
      n.textContent=f.hp<=0||f.hearts<=0||f.i+1>=f.qs.length?"看結果":"下一題";
      n.onclick=function(){f.i++;showQ()};n.focus();
    };
  });
}
function endBoss(){
  var f=fight;if(!f||f.ended)return;f.ended=true;
  var win=f.hp<=0,key=f.g+"|"+f.s,old=LS.kmap[key]?cleanRec(LS.kmap[key]):cleanRec(null),today=todayK(),msg;
  if(typeof recordSession==="function")recordSession(f.g+" 年級"+label(f.s,f.g)+"章節魔王",f.right,f.i);
  if(win){
    var first=!old.win,daily=!first&&old.last!==today;
    LS.kmap[key]={win:1,first:old.first||today,last:today,best:Math.max(old.best,f.hearts)};
    if(first&&window.award){award(40,10,3,"知識冒險魔王完成");msg="第一次打倒章節魔王！拿到 40 經驗、10 金幣、3 顆星，還有章節徽章 👑"}
    else if(daily&&window.award){award(10,2,0,"知識冒險魔王複習");msg="又打倒一次！今天第一次再戰，拿到 10 經驗和 2 金幣。"}
    else msg="又打倒一次，好厲害！今天的再戰獎勵已經拿過了。";
  }else{
    msg="魔王還剩 "+f.hp+" 格血。答錯的題目進了錯題本，複習完再來挑戰！";
  }
  if(typeof saveProgressNow==="function")saveProgressNow();
  body.innerHTML=top(false)+'<h3 style="margin-top:0">'+(win?"🎉 打倒章節魔王！":"💪 差一點點！")+'</h3>'+
    '<p style="font-weight:800">答對 '+f.right+' 題。'+esc(msg)+'</p>'+
    '<div class="trial-actions">'+(win?"":'<button type="button" class="btn solid" id="kmRetry">再挑戰一次</button>')+
    '<button type="button" class="btn '+(win?"solid":"ghost")+'" id="kmDone">回地圖</button></div>';
  var g=f.g,s=f.s;
  if(el("kmRetry"))el("kmRetry").onclick=function(){startBoss(g,s)};
  el("kmDone").onclick=closeBoss;
  el("kmDone").focus();
}

window.__knowledgeMap={repaint:repaint,startBoss:startBoss,units:units,learned:learned,fight:function(){return fight}};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
setTimeout(mount,1900);
})();
