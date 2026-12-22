"use strict";
/* ═══════════ B 包：今日路線＋錯題贖回＋精熟星星（2026-12-22）═══════════
   今日路線固定三站：微課程 3 題 → 到期錯題 → 加分回合，完成就收尾。
   錯題隔日答對＝贖回成功，只慶祝不另外發獎，同一題一天只慶祝一次。
   知識冒險地圖每格顯示精熟星星（微課程最佳答對 0–3 題＝0–3 星）。
   好同學合作週目標在 47 號檔（大家合計本週練習天數），本檔不重複處理。
   路線與贖回紀錄存 LS.bpack，跟著進度碼／雲端同步，舊存檔相容。 */
(function(){
if(typeof LS==="undefined")return;
function todayK(){return dayKeyOf(new Date())}
function hasMe(){return typeof profile!=="undefined"&&profile&&profile.name&&profile.pet}
function esc2(s){return typeof esc==="function"?esc(s):String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;")}
function hashQ(q){var h=2166136261,s=String(q||"");for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)}
function cleanBpack(v){
  var out={route:{day:"",started:0,wrongKeys:[],wrongDone:0,celebrated:""},redeemed:{}};
  if(!v||typeof v!=="object")return out;
  var r=v.route||{};
  out.route.day=typeof r.day==="string"?r.day.slice(0,12):"";
  out.route.started=r.started?1:0;
  out.route.wrongDone=r.wrongDone?1:0;
  out.route.celebrated=typeof r.celebrated==="string"?r.celebrated.slice(0,12):"";
  if(Array.isArray(r.wrongKeys))out.route.wrongKeys=r.wrongKeys.slice(0,8).filter(function(k){return /^[a-z0-9]{1,12}$/.test(k)});
  if(v.redeemed&&typeof v.redeemed==="object"){
    Object.keys(v.redeemed).slice(-120).forEach(function(k){
      if(/^[a-z0-9]{1,12}$/.test(k)&&typeof v.redeemed[k]==="string")out.redeemed[k]=v.redeemed[k].slice(0,12);
    });
  }
  return out;
}
LS.bpack=cleanBpack(LS.bpack);
try{
  if(!LS.bpack.route.day&&typeof decodeProgress==="function"){
    var saved=localStorage.getItem("monster-academy-progress-v1");
    var d0=saved?decodeProgress(saved):null;
    if(d0&&d0.bpack)LS.bpack=cleanBpack(d0.bpack);
  }
}catch(e){}
if(typeof encodeProgress==="function"&&typeof decodeProgress==="function"&&typeof encodeRawProgress==="function"){
  var _enc=encodeProgress;
  encodeProgress=function(){
    var data=decodeProgress(_enc());
    data.bpack=cleanBpack(LS.bpack);
    return encodeRawProgress(data);
  };
  var _res=restoreProgress;
  restoreProgress=function(code){
    var data=null;try{data=decodeProgress(code)}catch(e){}
    var r=_res.apply(this,arguments);
    LS.bpack=cleanBpack(data&&data.bpack);
    syncRoute(true);
    return r;
  };
}
function route(){
  var r=LS.bpack.route;
  if(r.day!==todayK()){
    var celebrated=r.celebrated;
    LS.bpack.route=r={day:todayK(),started:0,wrongKeys:[],wrongDone:0,celebrated:celebrated};
  }
  return r;
}
function save(){try{if(typeof saveProgressNow==="function")saveProgressNow()}catch(e){}}

/* ── 三站狀態 ── */
function microPick(){try{return typeof todayMicroPick==="function"?todayMicroPick():null}catch(e){return null}}
function microDone(){
  var p=microPick();if(!p)return true;
  var rec=(LS.micro||{})[p.g+"|"+p.s+"|"+p.idx];
  return !!(rec&&rec.day===todayK());
}
function dueItems(){
  var out=[],seen={};
  function add(it,review){
    if(!it||!it.q||seen[it.q]||out.length>=5)return;
    seen[it.q]=1;
    var c={q:it.q,opts:(it.opts||[]).slice(),ans:it.ans,ex:it.ex||"",subj:it.subj,grade:it.grade,misses:it.misses||1};
    if(review){c._review=true;c.stage=it.stage||1}
    out.push(c);
  }
  (typeof dueReviews==="function"?dueReviews():[]).forEach(function(r){add(r,true)});
  (LS.wrong||[]).filter(function(w){return typeof wrongReady!=="function"||wrongReady(w)})
    .sort(function(a,b){return (b.misses||1)-(a.misses||1)})
    .forEach(function(w){add(w,false)});
  return out;
}
function snapshotItems(){
  var r=route();if(!r.wrongKeys.length)return dueItems();
  var out=[];
  r.wrongKeys.forEach(function(k){
    var rev=(LS.review||[]).filter(function(x){return hashQ(x.q)===k})[0];
    var wr=(LS.wrong||[]).filter(function(x){return hashQ(x.q)===k})[0];
    var it=rev||wr;if(!it)return;
    var c={q:it.q,opts:(it.opts||[]).slice(),ans:it.ans,ex:it.ex||"",subj:it.subj,grade:it.grade,misses:it.misses||1};
    if(rev){c._review=true;c.stage=rev.stage||1}
    out.push(c);
  });
  return out;
}
function wrongDone(){
  var r=route();
  if(r.wrongDone)return true;
  if(!r.wrongKeys.length)return dueItems().length===0;
  return false;
}
function bonusDone(){
  try{
    var g=(typeof profile!=="undefined"&&+profile.grade)||(typeof chGrade!=="undefined"&&chGrade)||3;
    return typeof dailyDone!=="undefined"&&!!dailyDone[todayKey()+"-"+g];
  }catch(e){return false}
}
function steps(){
  return[
    {id:"micro",icon:"📚",name:"微課程",done:microDone()},
    {id:"wrong",icon:"🎯",name:"到期錯題",done:wrongDone()},
    {id:"bonus",icon:"⭐",name:"加分回合",done:bonusDone()}
  ];
}
function currentStep(){
  var ss=steps();
  for(var i=0;i<ss.length;i++)if(!ss[i].done)return ss[i];
  return null;
}

/* ── 右下小怪獸面板路線條（首頁只留金句，使用者 2026-12-22 定版）── */
var css=document.createElement("style");
css.textContent=[
".bp-route-wrap{margin:8px 0 2px}",
".bp-route-main{width:100%;border:0;border-radius:14px;padding:9px 12px;background:linear-gradient(135deg,#ff8a3d,#ffb03a);color:#fff;font:inherit;cursor:pointer;box-shadow:0 4px 12px rgba(255,138,61,.35);display:flex;flex-direction:column;align-items:center;gap:1px}",
".bp-route-main b{font-size:16px;line-height:1.25}",
".bp-route-main small{font-size:12px;opacity:.95}",
".bp-route{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:7px}",
".bp-step{border:2px solid #dcebe4;background:rgba(255,255,255,.72);border-radius:14px;padding:7px 4px;text-align:center;font-size:14px;font-weight:900;color:#6b7c78;white-space:nowrap;line-height:1.35}",
".bp-step small{display:block;font-size:11px;font-weight:800}",
".bp-step.cur{border-color:#e8912d;color:#9a4b16;background:#fff7e8;box-shadow:0 0 0 3px #fbe1c6}",
".bp-step.done{border-color:#9fd3bd;color:#1f7a66;background:#eef8f2}",
".bp-route-note{margin:7px 0 0;text-align:center;font-size:13px;font-weight:800;color:#5f6b66}",
".km-stars{display:block;margin-top:2px;font-size:14px;letter-spacing:2px;color:#e6a817}",
".km-stars .off{color:#d8ddd9}",
".bp-redeem{position:fixed;left:50%;top:18px;transform:translate(-50%,-16px);z-index:10020;width:min(92vw,430px);background:#fff7e0;border:2.5px solid #f2c94c;border-radius:20px;padding:14px 16px;box-shadow:0 14px 34px rgba(90,60,0,.24);text-align:center;opacity:0;transition:.3s;color:#5c4300}",
".bp-redeem.show{opacity:1;transform:translate(-50%,0)}",
".bp-redeem b{display:block;font-size:20px;margin-bottom:3px}",
".bp-redeem span{font-weight:800;line-height:1.55}",
".bp-redeem button{margin-top:9px;min-height:42px;padding:7px 18px;border:0;border-radius:999px;background:#1f7a66;color:#fff;font:inherit;font-weight:900;cursor:pointer}"
].join("\n");
document.head.appendChild(css);

function startStep(step){
  var r=route();r.started=1;save();
  if(step.id==="micro"){
    var p=microPick();
    if(p&&typeof startMicroLesson==="function"){startMicroLesson(p.g,p.s,p.idx);return}
  }
  if(step.id==="wrong"){
    var items=snapshotItems();
    if(!items.length){r.wrongDone=1;save();syncRoute(true);return}
    if(!r.wrongKeys.length){r.wrongKeys=items.map(function(x){return hashQ(x.q)});save()}
    if(typeof openPlusTab==="function")openPlusTab("wrong",false);
    if(typeof startWrongRetry==="function")startWrongRetry(items);
    return;
  }
  if(step.id==="bonus"&&typeof startDailyBonus==="function"){startDailyBonus();return}
}
function renderRoute(){
  if(!hasMe())return;
  var box=document.getElementById("dpDaily");if(!box)return;
  var ss=steps(),cur=currentStep(),r=route();
  var labels={micro:"3 題",wrong:snapshotItems().length+" 題",bonus:"收尾"}; /* 副標已有站名，不重複 */
  var anyDone=ss.some(function(x){return x.done});
  var label=!cur?"🎉 今日路線完成":(r.started?"▶ 繼續今日路線":"▶ 開始今日路線");
  var sub=!cur?"三站都完成了，今天收尾":("下一站："+cur.name+"・"+labels[cur.id]+"・完成三站就收尾");
  var html=ss.map(function(x,i){
    var cls=x.done?"done":cur&&cur.id===x.id?"cur":"";
    var state=x.done?"完成 ✓":cur&&cur.id===x.id?"出發":"等一下";
    return '<div class="bp-step '+cls+'">'+x.icon+" "+esc2(x.name)+"<small>第 "+(i+1)+" 站・"+state+"</small></div>";
  }).join("");
  var sig=label+"|"+sub+"|"+html;
  var wrap=box.querySelector(".bp-route-wrap");
  if(!wrap||wrap.dataset.sig!==sig){
    if(wrap)wrap.remove();
    wrap=document.createElement("div");wrap.className="bp-route-wrap";wrap.dataset.sig=sig;
    wrap.innerHTML='<button type="button" class="bp-route-main" data-bp-route><b>'+esc2(label)+'</b><small>'+esc2(sub)+'</small></button>'
      +'<div class="bp-route" aria-label="今日路線">'+html+'</div>';
    var head=box.querySelector(".dp-head");
    if(head&&head.nextSibling)box.insertBefore(wrap,head.nextSibling);else box.appendChild(wrap);
  }
  if(cur){
    var badge=document.querySelector(".df-badge");
    if(badge)badge.hidden=false;
  }
  if(!cur&&r.started&&r.celebrated!==todayK()){
    r.celebrated=todayK();save();
    if(window.toast)toast("🎉 今日路線三站全部完成，今天收尾啦！");
    if(window.petReact)petReact(true);
  }
}
document.addEventListener("click",function(e){
  var main=e.target.closest&&e.target.closest("[data-bp-route]");
  if(!main)return;
  var cur=currentStep();
  if(!cur)return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  var pp=document.getElementById("petPanel");if(pp)pp.classList.add("hidden");
  startStep(cur);
},true);

/* ── 每站完成後給下一站入口 ── */
function nextButtonHTML(){
  var cur=currentStep();
  if(!cur)return '<button type="button" class="btn solid" data-bp-home="1">🎉 今日路線完成，回首頁</button>';
  var name={micro:"微課程",wrong:"到期錯題",bonus:"加分回合"}[cur.id];
  return '<button type="button" class="btn solid" data-bp-next="'+cur.id+'">下一站：'+name+" ▶</button>";
}
document.addEventListener("click",function(e){
  var next=e.target.closest&&e.target.closest("[data-bp-next]");
  if(next){
    var id=next.getAttribute("data-bp-next");
    var mm=document.getElementById("microModal");if(mm)mm.classList.add("hidden");
    startStep({id:id});return;
  }
  if(e.target.closest&&e.target.closest("[data-bp-home]")){
    if(window.__showPage)window.__showPage("home");
    window.scrollTo({top:0,behavior:"smooth"});
    renderRoute();
  }
});
function injectNext(container,selector){
  if(!container||container.querySelector("[data-bp-next],[data-bp-home]"))return;
  var host=selector?container.querySelector(selector):container;
  if(!host)return;
  var wrap=document.createElement("div");
  wrap.className="trial-actions";wrap.style.marginTop="10px";
  wrap.innerHTML=nextButtonHTML();
  host.appendChild(wrap);
}
function syncRoute(force){
  try{
    renderRoute();
    var r=route();
    if(!r.started)return;
    var microBody=document.getElementById("microBody");
    if(microBody&&/微課程完成/.test(microBody.textContent))
      injectNext(microBody,".trial-actions");
    var wrongPlay=document.getElementById("wrongPlay");
    if(wrongPlay&&/這一輪重練完成/.test(wrongPlay.textContent)&&!r.wrongDone){
      r.wrongDone=1;save();renderRoute();
      injectNext(wrongPlay,null);
    }
    var chResult=document.getElementById("chResult");
    if(chResult&&!chResult.classList.contains("hidden")&&bonusDone()&&/加分回合完成/.test(chResult.textContent)){
      var acts=chResult.querySelector(".qactions");
      if(acts&&!acts.querySelector("[data-bp-home]")){
        var b=document.createElement("button");
        b.type="button";b.className="btn solid";b.setAttribute("data-bp-home","1");
        b.textContent=currentStep()?"回首頁":"🎉 今日路線完成，回首頁";
        acts.insertBefore(b,acts.firstChild);
      }
      renderRoute();
    }
  }catch(e){}
}
window.addEventListener("ma-page",function(){setTimeout(syncRoute,0)});
setInterval(syncRoute,800);
syncRoute(true);

/* ── 錯題贖回：隔日答對只慶祝、不另外發獎 ── */
function showRedeem(){
  var old=document.querySelector(".bp-redeem");if(old)old.remove();
  var box=document.createElement("div");
  box.className="bp-redeem";box.setAttribute("role","status");
  box.innerHTML="<b>🎉 錯題贖回成功！</b><span>昨天還不會的題目，今天被你打敗了。<br>這題會排進間隔複習，記得更牢。</span>"+
    '<br><button type="button">太棒了</button>';
  document.body.appendChild(box);
  requestAnimationFrame(function(){box.classList.add("show")});
  function close(){box.classList.remove("show");setTimeout(function(){box.remove()},320)}
  box.querySelector("button").onclick=close;
  setTimeout(close,4200);
}
if(typeof recordAnswer==="function"){
  var _rec=recordAnswer;
  recordAnswer=function(q,right,source,grade,detail){
    var wasWrong=null,wasReview=null;
    try{
      if(q&&right&&!window.__previewMode){
        wasWrong=(LS.wrong||[]).filter(function(w){return w.q===q.q})[0]||null;
        wasReview=(LS.review||[]).filter(function(w){return w.q===q.q&&w.due<=Date.now()})[0]||null;
      }
    }catch(e){}
    var r=_rec.apply(this,arguments);
    try{
      if(q&&right&&!window.__previewMode){
        var oldMiss=wasWrong&&wasWrong.last&&dayKeyOf(new Date(wasWrong.last))!==todayK();
        if(oldMiss||wasReview){
          var k=hashQ(q.q);
          if(LS.bpack.redeemed[k]!==todayK()){
            LS.bpack.redeemed[k]=todayK();
            var keys=Object.keys(LS.bpack.redeemed);
            while(keys.length>120)delete LS.bpack.redeemed[keys.shift()];
            save();
            setTimeout(showRedeem,650);
          }
        }
      }
    }catch(e){}
    setTimeout(syncRoute,0);
    return r;
  };
}

/* ── 知識冒險地圖：每格精熟星星 ── */
function decorateMap(){
  var card=document.getElementById("kmapCard");if(!card)return;
  var active=card.querySelector(".km-subjs .pill.on");
  var subj=active?active.getAttribute("data-km-subj"):"";
  var g=typeof plusGrade==="function"?plusGrade():((typeof profile!=="undefined"&&+profile.grade)||3);
  if(!subj)return;
  var total=0,max=0;
  card.querySelectorAll("[data-km-unit]").forEach(function(btn){
    var i=+btn.getAttribute("data-km-unit");
    var rec=(LS.micro||{})[g+"|"+subj+"|"+i];
    var best=Math.min(3,Math.max(0,(rec&&rec.best)||0));
    total+=best;max+=3;
    var sig=g+"|"+subj+"|"+i+"|"+best;
    var old=btn.querySelector(".km-stars");
    if(old&&old.dataset.sig===sig)return;
    if(old)old.remove();
    var stars="";
    for(var j=0;j<3;j++)stars+='<span class="'+(j<best?"":"off")+'">★</span>';
    var span=document.createElement("span");
    span.className="km-stars";span.dataset.sig=sig;
    span.setAttribute("aria-label","精熟星星 "+best+" / 3");
    span.innerHTML=stars;
    var textBox=btn.children[1];
    if(textBox)textBox.appendChild(span);else btn.appendChild(span);
  });
  var sum=card.querySelector(".km-sum");
  if(sum&&max){
    var suffix="・精熟星星 "+total+" / "+max+" ★";
    var next=sum.textContent.indexOf("精熟星星")<0?sum.textContent+suffix:
      sum.textContent.replace(/・精熟星星 \d+ \/ \d+ ★/,suffix);
    if(next!==sum.textContent)sum.textContent=next;
  }
}
decorateMap();
setInterval(decorateMap,1200);

window.__bPack={steps:steps,currentStep:currentStep,startStep:startStep,syncRoute:syncRoute,decorateMap:decorateMap,hashQ:hashQ};
})();
