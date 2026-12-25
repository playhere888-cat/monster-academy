"use strict";
/* ═══ 歡迎信＋每週悄悄話（2026-12-23）═══
   不另開入口：兩種信都寄進 25 號檔的「敲敲話信箱」（右下小怪獸面板），
   通知沿用信件的小怪獸提示條，只在首頁、沒有其他彈窗、不在作答時跳出。
   1. 歡迎信：新同學第一次按「開始學習」建檔後寄一封，寫給同學和家長，介紹怎麼玩、鼓勵開始。
      回來的舊用戶、還原進度、預覽模式都不寄。
   2. 每週悄悄話：每週一起第一次打開時，小怪獸寫一封上週（週一到週日）回顧：
      開頭一句練習天數與題數，再三點：一個稱讚、一個加強（科目／單元／錯題本）、一個小目標（使用者要求內容精簡）。
      資料全部來自這台裝置的存檔（LS.days、LS.answerLog、LS.wrong），不上傳、不需要後端。
   信件跟著進度碼（25 號檔 letters），換裝置也看得到；同一週只寄一封（id = wk-週一日期）。 */
(function(){
if(!window.__letters||typeof window.__letters.addSystem!=="function"||typeof LS==="undefined"||typeof dayKeyOf!=="function")return;
var ORDER=["國語","數學","英文","生活","自然","社會"];
var GENERIC_UNIT=/^(字詞與閱讀|單字與句型|口說跟讀|.+複習)$/;
function pet(){return (typeof profile!=="undefined"&&profile.pet&&profile.pet.name)||"小怪獸"}
function kid(){return (typeof profile!=="undefined"&&profile.name)||"小同學"}
function ready(){
  return !window.__previewMode&&!window.__loadFailed&&typeof profile!=="undefined"&&profile.pet&&profile.grade&&
    typeof petState!=="undefined"&&petState.welcomed;
}
function md(d){return (d.getMonth()+1)+"/"+d.getDate()}
function has(id){return window.__letters.list().some(function(l){return l.id===id})}

/* ── 1. 歡迎信 ── */
function welcomeLetter(){
  var p=pet(),n=kid();
  return {id:"welcome",kind:"welcome",from:"怪獸學院",t:Date.now(),
    title:"歡迎來到怪獸學院！",meta:"給新同學和家長的信",
    to:"親愛的 "+n+" 和家長：",sign:"怪獸學院 和 "+p,
    text:
"歡迎加入怪獸學院！我是"+p+"，以後陪你一起複習功課。\n"+
"・每天 15 分鐘就夠了。\n"+
"・不知道做什麼？點右下角的我，看今天的任務。\n"+
"・答錯沒關係，錯的題目明天會再來找你。\n"+
"・每個星期一，我會寫一封悄悄話給你。\n\n"+
"給家長：首頁最下方的「家長專區」可以看學習報告、備份進度。"};
}
var joining=false;
document.addEventListener("click",function(e){
  var t=e.target&&e.target.closest?e.target.closest("#gateStart"):null;
  if(!t||t.disabled)return;
  if(window.__previewMode||window.__autoRestoring)return;
  if(typeof petState==="undefined"||petState.welcomed)return; /* 只寄給第一次建檔的新同學 */
  joining=true;
  setTimeout(function(){
    joining=false;
    if(!ready()||has("welcome"))return;
    var answered=0;for(var k in LS.days)answered+=Number(LS.days[k])||0;
    if(answered>0)return;
    window.__letters.addSystem(welcomeLetter());
  },800);
},true);

/* ── 2. 每週悄悄話 ── */
function mondayOf(d){var day=(d.getDay()+6)%7;return new Date(d.getFullYear(),d.getMonth(),d.getDate()-day)}
function addDays(d,n){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n)}
function unitOf(a){
  try{
    if(typeof conceptUnitFor==="function"){
      var u=conceptUnitFor({q:a.q,opts:[a.correct],ans:0,ex:a.ex},a.subj,a.grade);
      if(u&&u[0])return u[0];
    }
  }catch(e){}
  return a.unit&&!GENERIC_UNIT.test(a.unit)?String(a.unit):"";
}
function weekData(mon){
  var from=addDays(mon,-7),prevFrom=addDays(mon,-14),fromT=from.getTime(),toT=mon.getTime();
  var days=0,total=0,prevTotal=0,before=false;
  for(var i=0;i<14;i++){
    var d=addDays(prevFrom,i),v=Number(LS.days[dayKeyOf(d)])||0;
    if(i>=7){total+=v;if(v)days++}else prevTotal+=v;
  }
  for(var k in LS.days){
    var m=/^(\d+)-(\d+)-(\d+)$/.exec(k);
    if(m&&Number(LS.days[k])>0&&new Date(+m[1],+m[2]-1,+m[3]).getTime()<prevFrom.getTime()){before=true;break}
  }
  var log=Array.isArray(LS.answerLog)?LS.answerLog:[],subj={},right=0,cnt=0,units={};
  log.forEach(function(a){
    if(!a||!(a.t>=fromT&&a.t<toT))return;
    cnt++;if(a.right)right++;
    var s=typeof normSubj==="function"?normSubj(a.subj):a.subj;
    if(ORDER.indexOf(s)<0)return;
    if(!subj[s])subj[s]={t:0,c:0};
    subj[s].t++;if(a.right)subj[s].c++;
    if(!a.right){var u=unitOf(a);if(u){var key=s+"|"+u;units[key]=(units[key]||0)+1}}
  });
  var list=ORDER.filter(function(s){return subj[s]&&subj[s].t>=5}).map(function(s){
    return {s:s,t:subj[s].t,r:Math.round(subj[s].c/subj[s].t*100)};
  });
  var best=null,weak=null;
  list.forEach(function(x){if(!best||x.r>best.r)best=x;if(!weak||x.r<weak.r)weak=x});
  if(weak&&(weak===best||weak.r>=85||(best&&best.r-weak.r<10)))weak=null;
  if(best&&best.r<70)best=null;
  /* 要加強的單元：優先挑弱科裡錯最多的單元，沒有弱科就挑全部錯最多的 */
  var unit=null,un=0;
  Object.keys(units).forEach(function(key){
    var s=key.split("|")[0];
    if(weak&&s!==weak.s)return;
    if(units[key]>un){un=units[key];unit={s:s,u:key.slice(s.length+1),n:units[key]}}
  });
  if(unit&&unit.n<2&&!weak)unit=null;
  return {from:from,to:addDays(mon,-1),days:days,total:total,prevTotal:prevTotal,firstWeek:!prevTotal&&!before,
    acc:cnt>=5?Math.round(right/cnt*100):null,best:best,weak:weak,unit:unit,
    wrong:(LS.wrong||[]).length};
}
function whisperText(w){
  /* 2026-12-23 使用者：內容不要太多。開頭一句進度，再三點：一個稱讚、一個加強、一個小目標 */
  var p=pet(),L=[];
  if(!w.total){
    L.push("我是"+p+"，上週我們沒有一起練習，我有點想你！");
    L.push("・這週小目標：選 3 天，每次 15 分鐘就好。");
    L.push("");
    L.push("我在右下角等你喔！");
    return L.join("\n");
  }
  L.push("我是"+p+"，上週你練習了 "+w.days+" 天、答了 "+w.total+" 題！");
  var praise;
  if(w.best)praise=w.best.s+"答對 "+w.best.r+"%，好厲害！";
  else if(!w.firstWeek&&w.prevTotal&&w.total>w.prevTotal)praise="比前一週多答了 "+(w.total-w.prevTotal)+" 題！";
  else if(w.firstWeek)praise="第一週就這麼認真，很棒的開始！";
  else praise="每一天的練習都算數，你很努力！";
  L.push("・最棒的："+praise);
  var gain="";
  if(w.weak)gain=w.weak.s+(w.unit?"的「"+w.unit.u+"」":"")+"（答對 "+w.weak.r+"%）";
  else if(w.unit)gain=w.unit.s+"的「"+w.unit.u+"」";
  else if(w.wrong)gain="錯題本還有 "+w.wrong+" 題";
  if(gain)L.push("・再加油："+gain+"。");
  var goal;
  if(w.days<3)goal="練 3 天，每次 15 分鐘就好。";
  else if(w.weak)goal="每天練幾題"+(w.unit?"「"+w.unit.u+"」":w.weak.s)+"。";
  else if(w.unit)goal="每天練一點「"+w.unit.u+"」。";
  else if(w.wrong)goal="每天訂正 2 題錯題。";
  else goal="繼續保持，每週練 "+w.days+" 天！";
  L.push("・這週小目標："+goal);
  L.push("");
  L.push("我們一起加油！");
  return L.join("\n");
}
function existedBefore(mon){
  var t=mon.getTime();
  for(var k in LS.days){
    var m=/^(\d+)-(\d+)-(\d+)$/.exec(k);
    if(m&&new Date(+m[1],+m[2]-1,+m[3]).getTime()<t)return true;
  }
  if((LS.answerLog||[]).some(function(a){return a&&a.t&&a.t<t}))return true;
  return window.__letters.list().some(function(l){return l.kind==="welcome"&&l.t<t});
}
function checkWeekly(){
  if(!ready()||joining)return;
  var mon=mondayOf(new Date()),id="wk-"+dayKeyOf(mon);
  if(has(id)||!existedBefore(mon))return;
  var w=weekData(mon),p=pet();
  window.__letters.addSystem({id:id,kind:"weekly",from:p,t:Date.now(),
    title:p+"的悄悄話",meta:md(w.from)+"–"+md(w.to)+" 一週回顧",
    to:"給 "+kid()+"：",sign:"你的好朋友 "+p,text:whisperText(w)});
}
setTimeout(checkWeekly,3000);
document.addEventListener("visibilitychange",function(){if(!document.hidden)setTimeout(checkWeekly,2000)});
setInterval(checkWeekly,30*60*1000);
window.__whisper={check:checkWeekly,data:function(d){return weekData(mondayOf(d||new Date()))},text:whisperText,welcome:welcomeLetter};
})();
