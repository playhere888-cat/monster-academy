"use strict";
/* ═══════════ 每週家長摘要＋一鍵分享到 LINE（2026-12-20）═══════════
   家長專區「總覽」最上方一張卡：最近 7 天（含今天）練習天數、答題數、答對率、最拿手／可以多練的科目、
   連續天數、錯題待重練，並和前 7 天比較。
   資料：答題數與練習天數用 LS.days（完整）；答對率與各科用 08 號檔 LS.answerLog（最近 200 題，超過時註明）。
   分享：LINE 分享網址（line.me/R/share）、手機的系統分享（navigator.share）、複製文字；不需要帳號或後端。
   示範模式只顯示範例數字，不碰真實資料。免費功能（詳細月報仍是家長進階版）。 */
(function(){
var section=document.getElementById("parents");
if(!section||typeof LS==="undefined"||typeof dayKeyOf!=="function")return;
var SITE="https://monster-academy.onrender.com/";
var ORDER=["國語","數學","英文","生活","自然","社會"];
function $(id){return document.getElementById(id)}
function md(d){return (d.getMonth()+1)+"/"+d.getDate()}

function weekData(){
  var now=new Date(),start=new Date(now.getFullYear(),now.getMonth(),now.getDate()-6),from=start.getTime();
  var days=0,total=0,prevDays=0,prevTotal=0;
  for(var i=0;i<14;i++){
    var d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-i),v=Number(LS.days[dayKeyOf(d)])||0;
    if(i<7){total+=v;if(v)days++}else{prevTotal+=v;if(v)prevDays++}
  }
  var log=Array.isArray(LS.answerLog)?LS.answerLog:[],subj={},right=0,cnt=0;
  log.forEach(function(a){
    if(!a||!(a.t>=from))return;
    cnt++;if(a.right)right++;
    var s=typeof normSubj==="function"?normSubj(a.subj):a.subj;
    if(ORDER.indexOf(s)<0)return;
    if(!subj[s])subj[s]={t:0,c:0};
    subj[s].t++;if(a.right)subj[s].c++;
  });
  var list=ORDER.filter(function(s){return subj[s]&&subj[s].t>=5}).map(function(s){
    return{s:s,t:subj[s].t,c:subj[s].c,r:Math.round(subj[s].c/subj[s].t*100)};
  });
  var best=null,weak=null;
  list.forEach(function(x){
    if(!best||x.r>best.r)best=x;
    if(!weak||x.r<weak.r)weak=x;
  });
  if(best&&weak&&(best===weak||best.r-weak.r<10))weak=null;
  var oldest=log.length?log[log.length-1].t:0;
  return{from:start,to:now,days:days,total:total,prevDays:prevDays,prevTotal:prevTotal,
    acc:cnt?Math.round(right/cnt*100):null,cnt:cnt,partial:log.length>=200&&oldest>=from,
    list:list,best:best,weak:weak,
    streak:typeof streakDays==="function"?streakDays():0,
    wrong:(LS.wrong||[]).length,cards:LS.shield?LS.shield.n||0:0};
}
function demoData(){
  var now=new Date(),from=new Date(now.getFullYear(),now.getMonth(),now.getDate()-6);
  var list=[{s:"國語",t:32,c:27,r:84},{s:"數學",t:28,c:26,r:93},{s:"英文",t:20,c:12,r:60}];
  return{from:from,to:now,days:5,total:86,prevDays:4,prevTotal:70,acc:76,cnt:80,partial:false,
    list:list,best:list[1],weak:list[2],streak:9,wrong:4,cards:1,demo:true};
}
function goalText(w){
  if(!w.total)return "每天練 5 題就好，先把習慣養起來";
  if(w.days<4)return "每週練 4 天以上，每天 10 題";
  if(w.weak)return "多練一點"+w.weak.s+(w.wrong?"，也把錯題本的 "+w.wrong+" 題重練一次":"");
  if(w.wrong)return "把錯題本的 "+w.wrong+" 題重練一次";
  return "維持每天練習，挑戰連續 "+(Math.ceil((w.streak+1)/7)*7)+" 天";
}
function diff(a,b,unit){
  if(a===b)return "和前一週一樣";
  return "比前一週"+(a>b?"多 ":"少 ")+Math.abs(a-b)+unit;
}
function who(){
  if(typeof profile==="undefined"||!profile.name)return "";
  return profile.name+(profile.grade?"（"+profile.grade+" 年級）":"");
}
function shareText(w){
  var lines=["【怪獸學院・本週學習摘要】"+md(w.from)+"–"+md(w.to)];
  var name=w.demo?"示範小朋友（3 年級）":who();if(name)lines.push(name);
  if(!w.total){lines.push("這一週還沒有練習紀錄。");}
  else{
    lines.push("練習 "+w.days+" 天，共答 "+w.total+" 題"+(w.acc!=null?"，答對率 "+w.acc+"%":"")+"（"+diff(w.total,w.prevTotal," 題")+"）");
    if(w.best)lines.push("最拿手："+w.best.s+" "+w.best.r+"%"+(w.weak?"；可以多練："+w.weak.s+" "+w.weak.r+"%":""));
  }
  lines.push("連續練習 "+w.streak+" 天，錯題本還有 "+w.wrong+" 題待重練");
  lines.push("下週小目標："+goalText(w));
  lines.push(SITE);
  return lines.join("\n");
}

/* ── 卡片 ── */
var card=document.createElement("div");card.className="progress-code weekly-card";card.id="weeklySummary";
function render(){
  var demo=document.body.classList.contains("parent-demo");
  var w;try{w=demo?demoData():weekData()}catch(e){return}
  var stats=[[w.days+" 天","練習天數"],[w.total+" 題","答題數"],[w.acc==null?"—":w.acc+"%","答對率"],[w.streak+" 天","連續練習"]];
  var bars=w.list.map(function(x){
    return '<div class="ws-subj"><span>'+esc(x.s)+'</span><span class="ws-track"><i class="'+(x.r<60?"low":"")+'" style="width:'+x.r+'%"></i></span><span class="ws-val">'+x.r+'%（'+x.c+'/'+x.t+'）</span></div>';
  }).join("");
  card.innerHTML='<h4>'+iconSVG("calendar-star","foot-ic")+'本週學習摘要<span class="wk-range">'+md(w.from)+'–'+md(w.to)+(w.demo?"・示範":"")+'</span></h4>'+
    '<div class="wk-stats">'+stats.map(function(s){return '<div><b>'+s[0]+'</b><span>'+s[1]+'</span></div>'}).join("")+'</div>'+
    (w.total?'<p class="wk-line">'+esc(diff(w.total,w.prevTotal," 題"))+"・"+esc(diff(w.days,w.prevDays," 天"))+'</p>':
      '<p class="wk-line">這一週還沒有練習紀錄，孩子答第一題後這裡就會出現。</p>')+
    (bars?'<div class="wk-subjs">'+bars+'</div>':(w.total?'<p class="wk-line wk-muted">各科答滿 5 題後會顯示答對率。</p>':""))+
    '<ul class="wk-points">'+
      (w.best?'<li><b>最拿手：</b>'+esc(w.best.s)+" "+w.best.r+"%</li>":"")+
      (w.weak?'<li><b>可以多練：</b>'+esc(w.weak.s)+" "+w.weak.r+"%</li>":"")+
      '<li><b>錯題本：</b>還有 '+w.wrong+' 題待重練</li>'+
      '<li><b>保護卡：</b>'+w.cards+' 張（忘了練習一天，連續天數不會歸零）</li>'+
      '<li><b>下週小目標：</b>'+esc(goalText(w))+'</li></ul>'+
    (w.partial?'<p class="wk-line wk-muted">這週答題很多，答對率以最近 200 題計算。</p>':"")+
    '<div class="qactions wk-actions">'+
      '<a class="btn solid wk-line-btn" id="weeklyLine" target="monster-share" rel="noopener" href="https://line.me/R/share?text='+encodeURIComponent(shareText(w))+'">'+iconSVG("arrow-right")+'分享到 LINE</a>'+
      '<button class="btn ghost" type="button" id="weeklyShare">'+iconSVG("copy")+(navigator.share?"其他分享方式":"複製文字")+'</button></div>'+
    '<p class="wk-line wk-muted wk-note" id="weeklyNote" aria-live="polite"></p>';
  $("weeklyLine").onclick=function(){
    try{this.href="https://line.me/R/share?text="+encodeURIComponent(shareText(demo?demoData():weekData()))}catch(e){}
  };
  $("weeklyShare").onclick=function(){
    var text=shareText(demo?demoData():weekData()),note=$("weeklyNote");
    if(navigator.share){navigator.share({title:"怪獸學院本週學習摘要",text:text}).catch(function(){});return}
    copy(text,function(ok){note.textContent=ok?"已複製，可以貼到 LINE 或簡訊。":"複製不了，請長按下面的文字複製："+text});
  };
}
function copy(text,cb){
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){cb(true)},function(){cb(fallback(text))});return}
  cb(fallback(text));
}
function fallback(text){
  try{var t=document.createElement("textarea");t.value=text;t.style.position="fixed";t.style.opacity="0";document.body.appendChild(t);t.select();
    var ok=document.execCommand("copy");t.remove();return ok}catch(e){return false}
}
function place(){
  var cat=$("parentCat-overview");
  if(!cat){if(!card.parentNode){var rep=$("parentReport");if(rep&&rep.parentNode)rep.parentNode.insertBefore(card,rep)}return}
  var head=cat.querySelector(":scope > .parent-cat-head");
  if(card.parentNode!==cat)cat.insertBefore(card,head?head.nextSibling:cat.firstChild);
}
place();render();
/* 打開家長專區、切到總覽、回到畫面時重新整理數字；分享時再用最新資料組一次文字 */
function refresh(){try{place();render()}catch(e){}}
if(window.__openParentPage){var _open=window.__openParentPage;
  window.__openParentPage=function(){var r=_open.apply(this,arguments);refresh();return r}}
var wasOpen=false;
new MutationObserver(function(){
  var open=document.body.classList.contains("parent-page");
  if(open&&!wasOpen)refresh();wasOpen=open;
}).observe(document.body,{attributes:true,attributeFilter:["class"]});
document.addEventListener("click",function(e){
  var t=e.target.closest?e.target.closest('[data-parent-cat="overview"],.pg-btn[data-cat="overview"]'):null;
  if(t)setTimeout(refresh,0);
},true);
document.addEventListener("visibilitychange",function(){if(!document.hidden&&document.body.classList.contains("parent-page"))refresh()});
window.__weeklySummaryText=function(){return shareText(weekData())}; /* 測試用 */
})();
