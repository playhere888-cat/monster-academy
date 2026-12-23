"use strict";
/* ═══ 歡迎信＋每週悄悄話（2026-12-23）═══
   不另開入口：兩種信都寄進 25 號檔的「敲敲話信箱」（右下小怪獸面板），
   通知沿用信件的小怪獸提示條，只在首頁、沒有其他彈窗、不在作答時跳出。
   1. 歡迎信：新同學第一次按「開始學習」建檔後寄一封，寫給同學和家長，介紹怎麼玩、鼓勵開始。
      回來的舊用戶、還原進度、預覽模式都不寄。
   2. 每週悄悄話：每週一起第一次打開時，小怪獸寫一封上週（週一到週日）回顧：
      練習天數、答題數、答對率、和前一週比較、最拿手科目、可以加強的科目與單元、錯題本剩幾題、這週小目標。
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
"歡迎加入怪獸學院！我是"+p+"，以後由我陪你一起複習功課。\n\n"+
"在這裡，每天 10 到 15 分鐘就夠了：\n"+
"・想練習：按首頁的「開始練習」，選一科就能開始。\n"+
"・不知道做什麼：點右下角的我，看看今天的任務。\n"+
"・答錯沒關係：錯的題目會收進錯題本，隔天再來挑戰。\n"+
"・答對有獎勵：拿到經驗和星星，我會長大進化，還能換新衣服。\n\n"+
"每個星期一，我會寫一封悄悄話給你，告訴你上週進步了多少、哪裡可以再加油。\n\n"+
"給家長：怪獸學院免費使用，不用註冊，進度存在這台裝置。首頁最下方的「家長專區」可以看學習報告，也能把家長連結傳到自己的手機；換手機前，記得在家長專區備份進度碼。想鼓勵孩子，可以在「敲敲話」寫信，信會寄到這個信箱。\n\n"+
"慢慢來，每天進步一點點，學習就會好快樂！"};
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
  var p=pet(),L=[];
  if(!w.total){
    L.push("我是"+p+"。上週我們沒有一起練習，我有點想你！沒關係，隨時回來都可以。");
    L.push("");
    if(w.wrong)L.push("錯題本還有 "+w.wrong+" 題在等你，答對它們，我會很開心。");
    L.push("這週的小目標：選 3 天，每次 10 分鐘，從首頁的「開始練習」出發。");
    L.push("");
    L.push("我在右下角等你喔！");
    return L.join("\n");
  }
  L.push("我是"+p+"，來說說你上週的學習：");
  L.push("");
  L.push("・上週練習了 "+w.days+" 天，一共答了 "+w.total+" 題"+(w.acc!=null?"，答對 "+w.acc+"%":"")+"。");
  if(w.firstWeek)L.push("・這是我們一起練習的第一週，很棒的開始！");
  else if(!w.prevTotal)L.push("・前一週休息，上週你回來了，我好開心！");
  else if(w.total>w.prevTotal)L.push("・比前一週多答了 "+(w.total-w.prevTotal)+" 題，進步看得見！");
  else if(w.total<w.prevTotal)L.push("・比前一週少了一點，沒關係，這週我們一起追回來。");
  if(w.best)L.push("・最拿手："+w.best.s+"，答對 "+w.best.r+"%，好厲害！");
  if(w.weak)L.push("・可以再加強："+w.weak.s+"（答對 "+w.weak.r+"%）"+(w.unit?"，特別是「"+w.unit.u+"」。":"。"));
  else if(w.unit)L.push("・常卡住的地方："+w.unit.s+"「"+w.unit.u+"」，上週錯了 "+w.unit.n+" 次。");
  if(w.wrong)L.push("・錯題本還有 "+w.wrong+" 題，每天訂正 2 題，"+Math.ceil(w.wrong/2)+" 天就清完了。");
  L.push("");
  var goal;
  if(w.days<3)goal="這週練 3 天，每次 10 分鐘就好。";
  else if(w.unit)goal="每天練一點「"+w.unit.u+"」，答對率就會往上爬。";
  else if(w.wrong)goal="先把錯題本清空，再挑戰新題目。";
  else goal="繼續保持，每週練 "+w.days+" 天，你一定會越來越棒！";
  L.push("這週的小目標："+goal);
  L.push("");
  L.push("我會一直陪著你，我們一起加油！");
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
