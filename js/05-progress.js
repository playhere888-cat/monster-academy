"use strict";
/* ═══════════ 優化清單：進度／錯題本／家長報告／新題型／連續天數／講解卡／護眼 ═══════════
   進度保存在本次開啟的頁面中；家長專區可複製「進度碼」保存，
   下次開啟或換裝置時貼回來即可還原年級、怪獸、星星、闖關、錯題與報告。 */
var LS={stats:{},wrong:[],review:[],history:[],sessions:[],days:{},learned:0,goalClaimed:"",cogDay:"",
  shield:{n:1,used:{},earned:"",ms:"",note:""}};
/* 連續天數保護卡（2026-12-20）：n＝手上張數（最多 2），used＝被保護卡補上的日子，earned／ms＝當天已發卡／已慶祝，
   note＝「日期|張數」待通知孩子保護卡用掉了。發卡與慶祝畫面在 57 號檔。 */
function shieldState(){
  if(!LS.shield||typeof LS.shield!=="object")LS.shield={n:1,used:{},earned:"",ms:"",note:""};
  if(!LS.shield.used||typeof LS.shield.used!=="object")LS.shield.used={};
  return LS.shield;
}
/* 昨天（最多連兩天）沒練、前面還有至少連 2 天的紀錄時，自動用保護卡補上；預覽不動 */
function shieldCheck(){
  if(window.__previewMode)return;
  var s=shieldState();if(!(s.n>0))return;
  var d=new Date(),gap=[];d.setDate(d.getDate()-1);
  while(gap.length<=s.n){
    var k=dayKeyOf(d);if(LS.days[k]||s.used[k])break;
    gap.push(k);d.setDate(d.getDate()-1);
  }
  if(!gap.length||gap.length>s.n)return;
  var before=dayKeyOf(d);d.setDate(d.getDate()-1);
  if(!LS.days[before]||!(LS.days[dayKeyOf(d)]||s.used[dayKeyOf(d)]))return;
  gap.forEach(function(k){s.used[k]=1});
  s.n-=gap.length;s.note=dayKeyOf(new Date())+"|"+gap.length;
}
function dayKeyOf(d){return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()}
function normSubj(s){
  if(!s)return "綜合";
  if(s.indexOf("英語")===0||s.indexOf("英文")===0)return "英文";
  if(s.indexOf("自然")===0)return "自然";
  return s;
}
function streakDays(){
  shieldCheck();
  var n=0,d=new Date(),used=shieldState().used;
  if(!LS.days[dayKeyOf(d)])d.setDate(d.getDate()-1); /* 今天還沒練，從昨天往前數 */
  /* 保護卡補上的日子不加天數，但連續不中斷 */
  for(;;){var k=dayKeyOf(d);if(LS.days[k])n++;else if(!used[k])break;d.setDate(d.getDate()-1)}
  return n;
}
function dueReviews(){var t=Date.now();return LS.review.filter(function(r){return r.due<=t})}
function scheduleReview(item,stage,days){
  LS.review=LS.review.filter(function(r){return r.q!==item.q});
  LS.review.push({q:item.q,opts:(item.opts||[]).slice(),ans:item.ans,ex:item.ex||"",
    subj:item.subj,grade:item.grade,misses:item.misses||1,stage:stage,
    due:Date.now()+days*86400000});
}
function recordAnswer(q,right,source,grade){
  if(!q||!q.q)return;
  var subj=normSubj(q.subj);
  if(!LS.stats[subj])LS.stats[subj]={total:0,correct:0};
  LS.stats[subj].total++;if(right)LS.stats[subj].correct++;
  LS.days[dayKeyOf(new Date())]=(LS.days[dayKeyOf(new Date())]||0)+1;
  LS.history.push({t:Date.now(),subj:subj,right:!!right,source:source||"練習"});
  if(LS.history.length>80)LS.history=LS.history.slice(-80);
  var idx=-1;
  for(var i=0;i<LS.wrong.length;i++)if(LS.wrong[i].q===q.q){idx=i;break}
  if(right){
    if(idx>=0){
      var removed=LS.wrong.splice(idx,1)[0];
      scheduleReview(removed,1,1);
      toast("錯題答對了！明天會再出現複習一次，記得更牢 ★");
    }
  }else if(idx>=0){
    LS.wrong[idx].misses++;LS.wrong[idx].last=Date.now();
  }else{
    LS.review=LS.review.filter(function(r){return r.q!==q.q});
    LS.wrong.unshift({q:q.q,opts:(q.opts||[]).slice(),ans:q.ans,ex:q.ex||"",subj:subj,
      grade:grade||currentGrade,misses:1,last:Date.now()});
    if(LS.wrong.length>60)LS.wrong=LS.wrong.slice(0,60);
  }
  renderLearnStrip();renderWrongBook();renderParentReport();
}
function recordSession(label,correct,total){
  LS.sessions.unshift({t:Date.now(),label:label,correct:correct,total:total});
  if(LS.sessions.length>20)LS.sessions=LS.sessions.slice(0,20);
  renderParentReport();
}
function fmtTime(t){
  var d=new Date(t),today=dayKeyOf(new Date())===dayKeyOf(d);
  var hh=("0"+d.getHours()).slice(-2),mm=("0"+d.getMinutes()).slice(-2);
  return (today?"今天":(d.getMonth()+1)+"/"+d.getDate())+" "+hh+":"+mm;
}

/* ── 學習狀態列：連續天數＋錯題＋報告入口 ── */
function renderLearnStrip(){
  var el=$("learnStrip");if(!el)return;
  var dots="",names=["日","一","二","三","四","五","六"];
  for(var i=6;i>=0;i--){
    var d=new Date();d.setDate(d.getDate()-i);
    var dk=dayKeyOf(d),sh=!LS.days[dk]&&shieldState().used[dk];
    dots+='<i class="'+(LS.days[dk]?"done":sh?"shield":"")+(i===0?" today":"")+'" title="'+dk+(sh?" 保護卡":"")+'">'+names[d.getDay()]+'</i>';
  }
  var todayDone=!!LS.days[dayKeyOf(new Date())],cards=shieldState().n||0;
  el.innerHTML=
    '<div class="learn-chip"><span class="lc-ic" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false"><use href="#ic-flame"/></svg></span>'+
      '<span><b>連續練習 '+streakDays()+' 天</b><span>'+(todayDone?"今天已打卡，太棒了！":"今天答一題就打卡")+'</span>'+
      '<button type="button" class="shield-chip" title="保護卡：哪天忘了練習，連續天數也不會歸零">'+iconSVG("shield","chip-ic")+'保護卡 ×'+cards+'</button>'+
      '<span class="week-dots" aria-label="最近七天練習紀錄">'+dots+'</span></span></div>'+
    '<a class="learn-chip" href="#wrongbook"><span class="lc-ic" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false"><use href="#ic-notebook"/></svg></span>'+
      '<span><b>錯題本 '+LS.wrong.length+' 題</b><span>'+(dueReviews().length?"今天有 "+dueReviews().length+" 題間隔複習到期":LS.wrong.length?"點我重練，答對排入間隔複習":"目前沒有錯題，繼續保持")+(LS.learned?"・已學會 "+LS.learned+" 題":"")+'</span></span></a>'+
    '<a class="learn-chip" href="#typelab"><span class="lc-ic" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false"><use href="#ic-target"/></svg></span>'+
      '<span><b>題型樂園</b><span>聽力・排序・填空，換個玩法練</span></span></a>'+
    '<a class="learn-chip" href="#parents"><span class="lc-ic" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false"><use href="#ic-heart-house"/></svg></span>'+
      '<span><b>家長報告</b><span>各科答對率・弱點・最近練習</span></span></a>';
}

/* ── 觀念講解卡（答題前看、答錯後複習）── */
var CONCEPTS={
 low:{
  "國語":{t:"拼讀小訣竅",s:["先唸聲母，再唸韻母","加上聲調，慢慢拼成一個音","放回詞語裡，整句讀一次"],e:"例：ㄅㄚˋ＋ㄅㄚ˙，拼起來是「爸爸」"},
  "數學":{t:"算之前先看懂",s:["圈出數字，想想題目在問什麼","加法是合起來，減法是拿走或比較","算完用手指或畫圈圈檢查一次"],e:"例：8＋5，先把 8 湊成 10，再加 3"},
  "英文":{t:"聽音找單字",s:["先聽第一個音是什麼","跟著唸出聲一次","把單字和它的意思連起來想"],e:"例：cat 是貓，c-a-t 慢慢唸"},
  "生活":{t:"生活題想一想",s:["想想在學校或家裡會怎麼做","安全和禮貌先想到","選最健康、最安全的做法"],e:"例：過馬路先停下來、看左右、聽聲音"},
  "綜合":{t:"慢慢讀，不急",s:["一題一題慢慢看","不懂的字先跳過，看完整題","刪掉不可能的答案再選"],e:"例：先想想這題是在問哪一科"}}
,
 mid:{
  "國語":{t:"閱讀找線索",s:["先讀題目，知道要找什麼","回短文裡圈出關鍵句","成語和修辭想想它的畫面"],e:"例：問「主要在說什麼」，找每段第一句"},
  "數學":{t:"列式再計算",s:["圈關鍵字：共、剩、每、平均","先列算式，再一步一步算","檢查單位和答案合不合理"],e:"例：「每盒 6 顆，4 盒」就是 6×4"},
  "英文":{t:"句型先看時態",s:["找時間字：today、yesterday","主詞是 he/she，動詞常加 s","唸出聲，聽哪個最順"],e:"例：She likes apples.（她喜歡蘋果）"},
  "自然":{t:"想想實驗畫面",s:["回想課堂觀察到的現象","一個一個條件慢慢比較","把生活例子連起來想"],e:"例：磁鐵同極相斥、異極相吸"},
  "社會":{t:"地圖和家鄉",s:["先分清楚方位：上北下南","想想家鄉的產業和節慶","把課本例子和生活對照"],e:"例：地圖上方通常是北方"},
  "綜合":{t:"先易後難",s:["會的先寫，不會的先做記號","圈出題目關鍵字","最後回來檢查記號題"],e:"例：刪掉兩個不可能的選項，機會就變大"}}
,
 high:{
  "國語":{t:"推論要有證據",s:["答案要能在文中找到依據","成語先想典故和情境","比較選項的語氣和程度"],e:"例：「鍥而不捨」是堅持不放棄"},
  "數學":{t:"關係先理清",s:["把已知和未知分開寫","比、速率先統一單位","算完代回題目檢查"],e:"例：速率＝距離÷時間，單位要一致"},
  "英文":{t:"文法看上下文",s:["先判斷時態和主詞","比較級記得 than","整句唸一次檢查順不順"],e:"例：taller than me（比我高）"},
  "自然":{t:"變因要控制",s:["一次只改變一個條件","觀察結果再下結論","把現象和原理連起來"],e:"例：影子長短和太陽高度有關"},
  "社會":{t:"因果和立場",s:["分清楚原因和結果","權利和義務成對想","看地圖先看圖例和比例尺"],e:"例：納稅是義務，投票是權利"},
  "綜合":{t:"策略作答",s:["先分配時間，會的先完成","長題先看問題再讀內容","檢查時只改有把握的"],e:"例：四個選項先刪兩個，再二選一"}}
};
function conceptFor(subj,grade){
  var band=grade<=2?"low":grade<=4?"mid":"high";
  var set=CONCEPTS[band];
  return set[normSubj(subj)]||set["綜合"];
}
function renderConceptCard(){
  var el=$("conceptCard");if(!el)return;
  var c=conceptFor(quizSubject,quizGrade);
  var subjName=quizSubject==="綜合"?"綜合":subjLabel(quizSubject,quizGrade);
  el.innerHTML='<h3>'+iconSVG("lightbulb","btn-ic")+quizGrade+" 年級"+esc(subjName)+"觀念講解"+
    '<span class="cc-tag">答題前先看 30 秒</span></h3><p style="margin:6px 0 0;font-weight:900;color:var(--orange-d)">'+esc(c.t)+"</p><ol>"+
    c.s.map(function(s){return "<li>"+esc(s)+"</li>"}).join("")+
    '</ol><p class="cc-ex">'+esc(c.e)+"</p>"+
    '<p style="margin:8px 0 0;font-weight:900;color:var(--green)">主動回想：先遮住例子，在心裡把三個步驟唸一次，再開始答題。</p>';
}
/* 答錯後的觀念複習（2026-12-22）：依「這一題」找所屬單元（61 號檔微課程單元關鍵字），
   找不到就用通用的訂正步驟，不再套用和題目無關的科目策略卡 */
function conceptUnitFor(q,subj,grade){
  var M=window.microUnits;if(!M||!q||!q.q)return null;
  var g=+grade||+currentGrade||3,s=normSubj(subj||q.subj);
  var us=(M[g]&&M[g][s])||[];if(!us.length)return null;
  var text=String(q.q)+" "+(q.opts&&q.opts[q.ans]!=null?q.opts[q.ans]:"")+" "+(q.ex||"");
  var best=null,bs=0;
  us.forEach(function(u){
    var sc=0;
    String(u[2]||"").split(/\s+/).forEach(function(k){
      if(!k)return;
      if(/^[A-Za-z]+$/.test(k)&&k.length<3)return;
      if(text.indexOf(k)>=0)sc+=k.length>=2?2:1;
    });
    if(sc>bs){bs=sc;best=u}
  });
  return bs>=2?best:null;
}
function appendConceptMini(fb,subj,grade,q){
  if(!fb||fb.querySelector(".concept-mini"))return;
  var div=document.createElement("div");div.className="concept-mini";
  var u=conceptUnitFor(q,subj,grade);
  if(u){
    div.innerHTML="<b>這題的單元・"+esc(u[0])+"：</b>"+esc(u[1])+"。";
  }else{
    var tag=(q&&typeof window.unitTagText==="function")?String(window.unitTagText(q)||""):"";
    var topic=tag&&tag.indexOf("綜合複習")<0?tag.split("・").pop():"";
    div.innerHTML="<b>"+(topic?"這題考的是・"+esc(topic)+"：":"訂正小步驟：")+"</b>"+
      "把正確答案唸一遍 → 想想其他選項錯在哪裡 → 明天這題會再出現，再挑戰一次。";
  }
  fb.appendChild(div);
}
/* 今天才答錯的題，今天先不在其他模式重出（隔天再複習）；錯題本、錯題魔王自己點進去不受影響 */
function wrongReady(w){
  if(!w||!w.last)return true;
  return dayKeyOf(new Date(w.last))!==dayKeyOf(new Date());
}
window.wrongReady=wrongReady;

/* ── 語音朗讀（聽力）── */
/* 語速適中：中文 1–2 年級 0.9、3 年級以上 0.95；英文稍慢一點方便聽清楚（0.85／0.9） */
function speechRate(lang){
  var low=(typeof currentGrade==="number"?currentGrade:3)<=2,en=/^en/i.test(lang||"");
  return en?(low?0.85:0.9):(low?0.9:0.95);
}
window.speechRate=speechRate;
function speakText(text,lang){
  if(!("speechSynthesis" in window))return false;
  try{
    window.speechSynthesis.cancel();
    var u=new SpeechSynthesisUtterance(text);
    u.lang=lang||"zh-TW";u.rate=speechRate(u.lang);
    var voices=window.speechSynthesis.getVoices()||[];
    for(var i=0;i<voices.length;i++){
      if(voices[i].lang&&voices[i].lang.indexOf(u.lang.slice(0,2))===0){u.voice=voices[i];break}
    }
    window.speechSynthesis.speak(u);
    return true;
  }catch(e){return false}
}
function speakQuestion(q){
  if(normSubj(q.subj)==="英文"){
    var en=(q.q.match(/[A-Za-z][A-Za-z' ]*/g)||[]).join(" ").trim();
    if(en&&speakText(en,"en-US"))return;
  }
  var zh=q.q.replace(/[＿_★]/g,"").replace(/\s*＝\s*[?？]|\s*=\s*[?？]/g,"等於多少？").replace(/[=＝]/g,"等於").replace(/[+＋]/g,"加")
    .replace(/[−－]/g,"減").replace(/×/g,"乘").replace(/÷/g,"除以").replace(/□/g,"空格").trim(); /* 算式符號換成唸得出來的字 */
  if(!speakText(zh,"zh-TW"))toast("這台裝置沒有語音功能，請大人唸給你聽喔");
}
function addSpeakButton(row,q){
  if(!row||row.querySelector(".speak-btn"))return;
  var b=document.createElement("button");b.type="button";b.className="speak-btn";
  b.innerHTML=iconSVG("speaker","btn-ic")+"朗讀題目";
  b.onclick=function(){speakQuestion(q)};
  row.appendChild(b);
}

/* ── 錯題本：自動收集、重練、答對移出 ── */
var wrongQueue=[],wrongCurrent=null,wrongAnswered=false;
function renderWrongBook(){
var list=$("wrongList");if(!list)return;
var play=$("wrongPlay");
if(play&&!wrongQueue.length&&LS.wrong.length&&play.textContent.indexOf("錯題本清空")>=0){
play.innerHTML="";play.classList.add("hidden");
}
$("wrongCountLine").textContent=LS.wrong.length
?"目前有 "+LS.wrong.length+" 題待重練"+(LS.learned?"，已經學會 "+LS.learned+" 題":"")+"。重練答對，題目就會移出錯題本。"
:"答錯的題目會自動收進這裡，隔天再練一次記得最牢。";
var due=dueReviews();
  var reviewHtml="";
  if(due.length){
reviewHtml='<div class="review-note">間隔複習到期 '+due.length+' 題：隔天再答對一次，記憶會更牢；之後還會在三天、七天後再出現確認。</div>'+
due.map(function(w,i){
return '<div class="wrong-item"><div class="wi-head"><span class="wi-subj">間隔複習・'+esc(w.subj)+
"・"+w.grade+' 年級</span><span class="wi-miss">第 '+w.stage+' 次複習</span></div>'+
'<p class="wi-q">'+esc(w.q)+"</p>"+
'<button class="btn solid-o" type="button" data-review-retry="'+i+'">'+iconSVG("retry")+"現在複習</button></div>";
}).join("");
  }else if(LS.review.length){
var nextDue=Math.min.apply(null,LS.review.map(function(r){return r.due}));
reviewHtml='<div class="review-note">間隔複習排程中 '+LS.review.length+' 題，下次複習：'+
new Date(nextDue).toLocaleDateString("zh-TW")+"。到時候會自動出現在這裡。</div>";
  }
  if(!LS.wrong.length){
list.innerHTML=reviewHtml+'<div class="empty-note">'+iconSVG("sprout-check","btn-ic")+
(LS.learned?"錯題全部學會了，太厲害了！":"目前沒有錯題，繼續保持！")+"</div>";
bindReviewButtons(due);
return;
}
list.innerHTML=reviewHtml+LS.wrong.map(function(w,i){
return '<div class="wrong-item"><div class="wi-head"><span class="wi-subj">'+esc(w.subj)+
"・"+w.grade+' 年級</span><span class="wi-miss">錯了 '+w.misses+' 次</span></div>'+
'<p class="wi-q">'+esc(w.q)+"</p>"+
(w.ex?'<p>解析：'+esc(w.ex)+"</p>":"")+
'<button class="btn solid" type="button" data-wrong-retry="'+i+'">'+iconSVG("retry")+"重練這一題</button></div>";
}).join("");
list.querySelectorAll("[data-wrong-retry]").forEach(function(b){
b.onclick=function(){startWrongRetry([LS.wrong[+b.dataset.wrongRetry]])};
});
bindReviewButtons(due);
}
function bindReviewButtons(due){
  var list=$("wrongList");if(!list)return;
  list.querySelectorAll("[data-review-retry]").forEach(function(b){
    b.onclick=function(){
      var item=Object.assign({},due[+b.dataset.reviewRetry]);item._review=true;
      startWrongRetry([item]);
    };
  });
}
function startWrongRetry(items){
var seenW={};
wrongQueue=items.filter(function(it){if(!it||seenW[it.q])return false;seenW[it.q]=1;return true});
$("wrongPlay").classList.remove("hidden");
$("wrongPlay").scrollIntoView({behavior:"smooth",block:"start"});
showWrongQuestion();
}
function showWrongQuestion(){
wrongAnswered=false;
wrongCurrent=wrongQueue[0];
var box=$("wrongPlay");
if(!wrongCurrent){
box.innerHTML='<div class="empty-note">這一輪重練完成！'+(LS.wrong.length?"錯題本還剩 "+LS.wrong.length+" 題。":"錯題本清空了！")+"</div>";
return;
}
var w=wrongCurrent;
var order=shuffle(w.opts.map(function(o,i){return{o:o,right:i===w.ans}}));
box.innerHTML='<p class="type-note">錯題重練・'+esc(w.subj)+"・還剩 "+wrongQueue.length+" 題</p>"+
'<div class="type-q">'+esc(w.q)+'</div><div class="hint-row" id="wrongHintRow"></div>'+
'<div class="opts" id="wrongOpts"></div><div class="feedback" id="wrongFeedback" role="status"></div>'+
'<div class="qactions"><button class="btn solid hidden" id="wrongNext" type="button">下一題'+iconSVG("arrow-right")+"</button></div>";
addSpeakButton($("wrongHintRow"),w);
var optsBox=$("wrongOpts");
order.forEach(function(item){
var b=document.createElement("button");b.type="button";b.className="opt";
b.innerHTML='<span class="k">★</span><span>'+esc(item.o)+"</span>";
b.onclick=function(){
if(wrongAnswered)return;wrongAnswered=true;
optsBox.querySelectorAll(".opt").forEach(function(o){o.disabled=true});
var right=item.right;
b.classList.add(right?"right":"wrong");
if(!right)optsBox.querySelectorAll(".opt").forEach(function(o,j){if(order[j].right)o.classList.add("right")});
if(window.petReact)petReact(right);
recordAnswer(w,right,w._review?"間隔複習":"錯題重練",w.grade,{given:item.o,correct:w.opts[w.ans]});
      if(w._review&&right){
        LS.review=LS.review.filter(function(r){return r.q!==w.q});
        if(w.stage>=3){LS.learned++;toast("間隔複習完成，這題真正學會了 ★")}
        else{
          scheduleReview(w,w.stage+1,w.stage===1?3:7);
          toast("複習成功！"+(w.stage===1?"三天":"七天")+"後會再出現確認一次");
        }
        renderLearnStrip();renderWrongBook();renderParentReport();
      }
if(right&&window.award)award(5,1,0,"錯題重練答對");
var fb=$("wrongFeedback");
fb.className="feedback show "+(right?"good":"bad");
fb.innerHTML=iconSVG(right?"check":"sprout-check","fb-ic")+"<span>"+
(right?"<b>答對了，這題學會了！</b> ":"<b>差一點，正確答案是「"+esc(w.opts[w.ans])+"」。</b> ")+esc(w.ex)+"</span>";
if(!right)appendConceptMini(fb,w.subj,w.grade,w);
var next=$("wrongNext");
next.innerHTML=(wrongQueue.length>1?"下一題":"完成重練")+iconSVG("arrow-right");
next.classList.remove("hidden");next.focus();
};
optsBox.appendChild(b);
});
$("wrongNext").onclick=function(){wrongQueue.shift();showWrongQuestion()};
}

/* ── 家長報告 ── */
function reportData(){
var subs=Object.keys(LS.stats),total=0,correct=0;
subs.forEach(function(s){total+=LS.stats[s].total;correct+=LS.stats[s].correct});
var weak=null,enough=0,few=[];
subs.forEach(function(s){
var st=LS.stats[s];if(st.total<3){if(st.correct<st.total)few.push(s);return}
enough++;
var rate=st.correct/st.total;if(rate>=0.85)return; /* 答對率 85% 以上不算弱點（和 70 號檔本週結論同標準，2026-12-25） */
if(!weak||rate<weak.rate||(rate===weak.rate&&st.total>weak.total))
weak={subj:s,rate:rate,total:st.total,correct:st.correct};
});
return{subs:subs,total:total,correct:correct,weak:weak,enough:enough,few:few};
}
function stageStarsTotal(){
var n=0;
Object.keys(stageProgress).forEach(function(k){
var st=stageProgress[k],m={};
/* 歷史最佳（每日重新後仍保留）與今天的取較大 */
Object.keys(st.best||{}).forEach(function(s){m[s]=st.best[s]});
Object.keys(st.stars||{}).forEach(function(s){if((st.stars[s]||0)>(m[s]||0))m[s]=st.stars[s]});
Object.keys(m).forEach(function(s){n+=m[s]});
});
return n;
}
function renderParentReport(){
var el=$("parentReport");if(!el)return;
var r=reportData();
var acc=r.total?Math.round(r.correct/r.total*100):0;
var petLine=(typeof profile!=="undefined"&&profile.pet)
?profile.pet.name+" Lv."+currentPetLevel()+"・星星 "+petState.stars+"・闖關星星 "+stageStarsTotal()
:"尚未選小怪獸";
var html='<div class="report-grid">'+
'<div class="report-stat"><b>'+r.total+'</b><span>累計練習題數</span></div>'+
'<div class="report-stat"><b>'+(r.total?acc+"%":"—")+'</b><span>整體答對率</span></div>'+
'<div class="report-stat"><b>'+streakDays()+' 天</b><span>連續練習</span></div>'+
'<div class="report-stat"><b>'+LS.wrong.length+' 題</b><span>錯題待重練<br>已學會 '+LS.learned+' 題</span></div></div>';
if(!r.total){
html+='<div class="empty-note">還沒有練習紀錄。先陪孩子完成一回合練習或挑戰，這裡就會出現各科答對率和弱點科目。</div>';
}else{
var order=["國語","數學","英文","生活","自然","社會"];
html+=order.filter(function(s){return LS.stats[s]}).map(function(s){
var st=LS.stats[s],rate=Math.round(st.correct/st.total*100);
return '<div class="subj-bar"><span>'+s+'</span><span class="track"><span class="fill" style="display:block;width:'+rate+'%"></span></span>'+
'<span class="val">'+rate+"%（"+st.correct+"/"+st.total+"）</span></div>";
}).join("");
html+=r.weak
?'<div class="weak-note">目前最需要加強：'+esc(r.weak.subj)+"（答對率 "+Math.round(r.weak.rate*100)+
"%）。建議先重練錯題本裡的"+esc(r.weak.subj)+"題，再做一回合"+esc(r.weak.subj)+"練習。"+
        '<br><button class="btn solid" type="button" style="margin-top:10px" data-weak-subject="'+esc(r.weak.subj)+'">'+
        iconSVG("target")+"一鍵派題："+esc(r.weak.subj)+"練習</button></div>"
:'<div class="weak-note">'+(r.enough?"目前答滿 3 題的科目都答得不錯，沒有特別需要加強的。":"每一科都還在累積中，答滿 3 題以上就會指出最需要加強的科目。")+
(r.enough&&r.few.length?esc(r.few.join("、"))+"有答錯，但題數還少，多練幾題會看得更準。":"")+'</div>';
var recent=LS.sessions.slice(0,5);
html+='<div class="report-cols"><div><h4>最近練習</h4>'+
(recent.length?"<ul>"+recent.map(function(s){
return "<li>"+fmtTime(s.t)+"・"+esc(s.label)+"："+s.correct+(s.total?" / "+s.total:"")+" 題</li>";
}).join("")+"</ul>":"<ul><li>完成一回合後會記錄在這裡</li></ul>")+"</div>"+
'<div><h4>學習狀態</h4><ul><li>小怪獸：'+esc(petLine)+"</li>"+
"<li>今天已練習 "+(LS.days[dayKeyOf(new Date())]||0)+" 題</li>"+
"<li>錯題本待重練 "+LS.wrong.length+" 題，已學會 "+LS.learned+" 題</li>"+
      "<li>間隔複習：今天到期 "+dueReviews().length+" 題，排程中 "+LS.review.length+" 題</li></ul></div></div>";
}
el.innerHTML=html;
var weakBtn=el.querySelector("[data-weak-subject]");
if(weakBtn)weakBtn.onclick=function(){
if(window.startWeakPractice)startWeakPractice(weakBtn.dataset.weakSubject);
};
}
function parentReportText(){
var r=reportData();
var lines=[""+fmtTime(Date.now())];
if(typeof profile!=="undefined"&&profile.name)
lines.push(profile.name+"・"+profile.grade+" 年級・連續練習 "+streakDays()+" 天");
lines.push("累計 "+r.total+" 題，答對 "+r.correct+" 題"+(r.total?"（"+Math.round(r.correct/r.total*100)+"%）":""));
Object.keys(LS.stats).forEach(function(s){
var st=LS.stats[s];
lines.push(s+"："+Math.round(st.correct/st.total*100)+"%（"+st.correct+"/"+st.total+"）");
});
if(r.weak)lines.push("最需要加強："+r.weak.subj);
lines.push("錯題待重練 "+LS.wrong.length+" 題，已學會 "+LS.learned+" 題");
LS.sessions.slice(0,3).forEach(function(s){
lines.push("最近："+fmtTime(s.t)+" "+s.label+" "+s.correct+(s.total?"/"+s.total:""));
});
return lines.join("\n");
}

/* ── 進度碼：複製保存、貼回還原（換裝置也可用）── */
function encodeProgress(){
var data={v:1,
profile:{grade:profile.grade,name:profile.name,petId:profile.pet?profile.pet.id:"",
county:profile.county,school:profile.school,year:profile.year,versions:profile.versions},
petState:petState,stageProgress:stageProgress,dailyDone:dailyDone,speedBest:speedBest,
learn:{stats:LS.stats,wrong:LS.wrong,review:LS.review,history:LS.history,sessions:LS.sessions,days:LS.days,learned:LS.learned,goalClaimed:LS.goalClaimed,cogDay:LS.cogDay,shield:shieldState()}};
var bytes=new TextEncoder().encode(JSON.stringify(data)),bin="";
for(var i=0;i<bytes.length;i+=8192)
bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));
return "MA1."+btoa(bin);
}
function decodeProgress(code){
code=String(code||"").trim();
if(code.indexOf("MA1.")!==0)throw new Error("bad code");
var bin=atob(code.slice(4)),bytes=new Uint8Array(bin.length);
for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
return JSON.parse(new TextDecoder().decode(bytes));
}
function restoreProgress(code){
var data=decodeProgress(code);
if(!data||!data.profile||!data.profile.grade||!data.profile.name||!data.profile.petId)
throw new Error("incomplete");
var pet=null;
PETS.forEach(function(p){if(p.id===data.profile.petId)pet=p});
if(!pet)throw new Error("pet");
/* 進度碼可能來自他人：所有欄位先驗證型別，數字一律轉成數字、文字截斷 */
function num(v){var n=Number(v);return isFinite(n)?Math.max(0,Math.round(n)):0}
function str(v,max){return typeof v==="string"?v.slice(0,max||200):""}
function numMap(obj){
var out={};if(!obj||typeof obj!=="object")return out;
Object.keys(obj).slice(0,80).forEach(function(k){out[str(k,40)]=num(obj[k])});
return out;
}
/* 練習日保留約 11 年（4000 天）；先排序再取尾端，確保今天一定留著 */
function recentDays(obj){
var out={};if(!obj||typeof obj!=="object")return out;
Object.keys(obj).filter(function(k){return /^\d{4}-\d{1,2}-\d{1,2}$/.test(k)}).sort(function(a,b){
var x=a.split("-"),y=b.split("-");return x[0]-y[0]||x[1]-y[1]||x[2]-y[2];
}).slice(-4000).forEach(function(k){out[k]=num(obj[k])});
return out;
}
var ps=data.petState||{};
/* 每隻培養過的怪獸各自的經驗值（29 號檔，2026-12-19）；舊存檔沒有就由 29 號檔補上目前這隻 */
var roster={};
if(ps.roster&&typeof ps.roster==="object")Object.keys(ps.roster).slice(0,12).forEach(function(k){
if(/^[a-z]{2,12}$/.test(k))roster[k]=num(ps.roster[k]);
});
petState={xp:num(ps.xp),coins:num(ps.coins),stars:num(ps.stars),fed:num(ps.fed),welcomed:true,roster:roster};
stageProgress={};
if(data.stageProgress&&typeof data.stageProgress==="object"){
Object.keys(data.stageProgress).slice(0,60).forEach(function(k){
var st=data.stageProgress[k]||{};
stageProgress[str(k,30)]={unlocked:Math.min(6,Math.max(1,num(st.unlocked)||1)),
stars:numMap(st.stars),scores:numMap(st.scores),best:numMap(st.best),day:typeof st.day==="string"?str(st.day,12):"",
passes:numMap(st.passes),fails:numMap(st.fails),heartCoins:Math.min(20,num(st.heartCoins))};
});
}
dailyDone={};
if(data.dailyDone&&typeof data.dailyDone==="object"){
Object.keys(data.dailyDone).slice(-60).forEach(function(k){
var d=data.dailyDone[k]||{};
dailyDone[str(k,30)]={correct:num(d.correct),score:num(d.score),stars:num(d.stars)};
});
}
speedBest=numMap(data.speedBest);
var learn=data.learn||{};
LS.stats={};
if(learn.stats&&typeof learn.stats==="object"){
var KNOWN_SUBJ=["國語","數學","英文","生活","自然","社會","綜合"];
Object.keys(learn.stats).slice(0,12).forEach(function(k){
if(KNOWN_SUBJ.indexOf(k)<0)return;
var st=learn.stats[k]||{};
LS.stats[k]={total:num(st.total),correct:num(st.correct)};
});
}
LS.wrong=(Array.isArray(learn.wrong)?learn.wrong:[]).slice(0,60).filter(function(w){
return w&&typeof w.q==="string"&&Array.isArray(w.opts)&&w.opts.length>=2;
}).map(function(w){
return{q:str(w.q,400),opts:w.opts.slice(0,6).map(function(o){return str(String(o),120)}),
ans:Math.min(w.opts.length-1,num(w.ans)),ex:str(w.ex,400),subj:str(w.subj,12)||"綜合",
grade:Math.min(6,Math.max(1,num(w.grade)||3)),misses:Math.max(1,num(w.misses)||1),last:num(w.last)};
});
LS.history=(Array.isArray(learn.history)?learn.history:[]).slice(-80).map(function(h){
h=h||{};return{t:num(h.t),subj:str(h.subj,12),right:!!h.right,source:str(h.source,20)};
});
LS.sessions=(Array.isArray(learn.sessions)?learn.sessions:[]).slice(0,20).map(function(x){
x=x||{};return{t:num(x.t),label:str(x.label,60),correct:num(x.correct),total:num(x.total)};
});
LS.days=recentDays(learn.days);LS.learned=num(learn.learned);
LS.goalClaimed=str(learn.goalClaimed,12);LS.cogDay=str(learn.cogDay,12);
/* 保護卡：舊存檔沒有就送 1 張；補上的日子只留最近 400 天 */
var sh=learn.shield&&typeof learn.shield==="object"?learn.shield:null;
LS.shield={n:sh?Math.min(2,num(sh.n)):1,used:{},earned:sh?str(sh.earned,12):"",ms:sh?str(sh.ms,20):"",note:sh?str(sh.note,16):""};
if(sh&&sh.used&&typeof sh.used==="object")Object.keys(sh.used).filter(function(k){return /^\d{4}-\d{1,2}-\d{1,2}$/.test(k)}).slice(-400).forEach(function(k){LS.shield.used[k]=1});
LS.review=(Array.isArray(learn.review)?learn.review:[]).slice(0,60).filter(function(w){
return w&&typeof w.q==="string"&&Array.isArray(w.opts)&&w.opts.length>=2;
}).map(function(w){
return{q:str(w.q,400),opts:w.opts.slice(0,6).map(function(o){return str(String(o),120)}),
ans:Math.min(w.opts.length-1,num(w.ans)),ex:str(w.ex,400),subj:str(w.subj,12)||"綜合",
grade:Math.min(6,Math.max(1,num(w.grade)||3)),misses:Math.max(1,num(w.misses)||1),
stage:Math.min(3,Math.max(1,num(w.stage)||1)),due:num(w.due)};
});
gateSel.grade=Math.min(6,Math.max(1,num(data.profile.grade)||3));gateSel.pet=pet;
gateSel.versions={};
if(data.profile.versions&&typeof data.profile.versions==="object"){
Object.keys(data.profile.versions).slice(0,12).forEach(function(k){
gateSel.versions[str(k,20)]=str(data.profile.versions[k],20);
});
}
$("gateName").value=str(data.profile.name,8);
$("gateCounty").value=str(data.profile.county,10);
$("gateSchool").value=str(data.profile.school,20);
if(data.profile.year)$("gateYear").value=str(String(data.profile.year),4);
buildGate();buildVersionSelects();gateCheck();
$("gateStart").click();
renderLearnStrip();renderWrongBook();renderParentReport();renderConceptCard();
if(window.renderChallengeSetup)renderChallengeSetup();
if(!window.__autoRestoring)toast("進度還原成功，歡迎回來！");
}

/* ── 題型樂園：聽力朗讀選答／拖拉排序／填空輸入 ── */
var typeMode="listen",typeQ=null,typeAnswered=false,typeTouched=false,orderPicked=[];
var adaptLevel=2,mixedIdx=0;
var ORDER_SENTENCES={
 low:[["我","喜歡","看","故事書"],["小貓","在","椅子","下面"],["媽媽","買了","好吃的","蘋果"]],
 mid:[["小明","每天","早上","去學校","跑步"],["因為","下雨了","所以","我們","留在教室"],
      ["I","like","apples","very","much"],["她","把","書包","放在","桌子上"]],
 high:[["雖然","題目很難","但是","他","沒有放棄"],["She","went","to school","by bus","yesterday"],
       ["為了","保護環境","我們","應該","減少垃圾"],["We","will","visit","the museum","tomorrow"]]
};
function typeBand(){return currentGrade<=2?"low":currentGrade<=4?"mid":"high"}
function setTypeMode(mode){
  typeMode=mode;typeTouched=true;
  document.querySelectorAll("#typeTabs .type-tab").forEach(function(t){
    t.classList.toggle("on",t.dataset.type===mode);
  });
  newTypeQuestion();
}
/* 聽力詞彙庫：字卡＋題庫詞語（每年級國語、英文各約 50 個以上） */
var listenPoolCache={};
function listenPool(g,en){
  var k=g+(en?"en":"zh");if(listenPoolCache[k])return listenPoolCache[k];
  var list=[],seen={};
  function add(w,m,phon,ex){w=String(w||"").trim();m=String(m||"").trim();if(!w||!m||seen[w])return;seen[w]=1;list.push({w:w,m:m,phon:phon||"",ex:ex||""})}
  (FLASH[g]&&FLASH[g][en?"english":"chinese"]||[]).forEach(function(c){add(en?c[0]:c[2],en?c[2]:c[0],c[1],c[3])});
  ["BANK_PLUS","BANK_V2","BANK_V3","BANK_V4"].forEach(function(n){
    var src=window[n+(en?"_EN":"_ZH")];if(!src||!src[g])return;
    String(src[g]).split(";").forEach(function(x){var p=x.split("|");if(en)add(p[0],p[1]);else if(p[0].length<=6)add(p[0],p[1])});
  });
  return listenPoolCache[k]=list;
}
function makeListenQ(){
  var g=currentGrade,useEnglish=Math.random()<0.55;
  var pool=listenPool(g,useEnglish);
  var idx=ri(0,pool.length-1),card=pool[idx];
  var others=shuffle(pool.filter(function(_,i){return i!==idx})).slice(0,diffOf(g).opts-1);
  if(useEnglish){
    var speak=card.w;
    var opts=shuffle([{o:card.m,right:true}].concat(others.map(function(c){return{o:c.m,right:false}})));
    return{kind:"listen",speak:speak,lang:"en-US",
      prompt:"聽一聽，選出你聽到的英文是什麼意思",
      q:"聽力："+speak+" 是什麼意思？",
      opts:opts.map(function(x){return x.o}),
      ans:opts.map(function(x){return x.right}).indexOf(true),
      ex:card.w+(card.phon?" "+card.phon:"")+" 是「"+card.m+"」"+(card.ex?"，例如 "+card.ex:"")+"。",subj:"英文"};
  }
  var opts2=shuffle([{o:card.w,right:true}].concat(others.map(function(c){return{o:c.w,right:false}})));
  return{kind:"listen",speak:card.w,lang:"zh-TW",
    prompt:"聽一聽，選出你聽到的詞語",
    q:"聽力：你聽到的是哪一個詞語？"+(card.phon?"（"+card.phon+"）":""),
    opts:opts2.map(function(x){return x.o}),
    ans:opts2.map(function(x){return x.right}).indexOf(true),
    ex:"你聽到的是「"+card.w+"」"+(card.phon?"，唸 "+card.phon:"")+"，意思是："+card.m+"。",subj:"國語"};
}
function makeOrderQ(){
  var g=currentGrade,useSentence=Math.random()<0.5;
  if(useSentence){
    var s=pick(ORDER_SENTENCES[typeBand()]).slice();
    var isEn=/[A-Za-z]/.test(s.join(" "));
    return{kind:"order",prompt:isEn?"把英文單字排成正確的句子":"把詞語排成通順的句子",
      q:"排序："+s.join(" / "),answer:s.slice(),
      opts:[s.join(" "),s.slice().reverse().join(" ")],ans:0,
      ex:"正確順序是「"+s.join(isEn?" ":"")+"」。",
      subj:isEn?"英文":"國語"};
  }
  var count=Math.max(3,Math.min(6,(g<=2?4:5)+(adaptLevel-2))),desc=Math.random()<0.3,vals=[],seen={};
  var max=g===1?20:g===2?100:g<=4?1000:10000;
  while(vals.length<count){
    var v=g>=5&&Math.random()<0.4?Math.round(Math.random()*100)/10:ri(1,max);
    if(!seen[v]){seen[v]=1;vals.push(v)}
  }
  var sorted=vals.slice().sort(function(a,b){return desc?b-a:a-b});
  return{kind:"order",prompt:desc?"把數字從大到小排好":"把數字從小到大排好",
    q:"排序："+vals.join("、")+"（"+(desc?"大到小":"小到大")+"）",
    answer:sorted.map(String),
    opts:[sorted.join(" → "),sorted.slice().reverse().join(" → ")],ans:0,
    ex:"正確順序是 "+sorted.join(" → ")+"。",subj:"數學"};
}
function makeFillQ(){
  var g=currentGrade,roll=Math.random();
  if(g>=3&&roll<0.35){
    var cards=FLASH[g].english,card=pick(cards);
    return{kind:"fill",prompt:"看中文意思，輸入英文單字",
      q:"填空：「"+card[2]+"」的英文是 ____（"+card[0].length+" 個字母，開頭是 "+card[0][0]+"）",
      answerText:card[0],inputLabel:"輸入英文單字",
      opts:[card[0],card[0].split("").reverse().join("")],ans:0,
      ex:"「"+card[2]+"」是 "+card[0]+" "+card[1]+"，例如 "+card[3]+"。",subj:"英文"};
  }
  if(roll<0.65){
    var ccards=FLASH[g].chinese.filter(function(c){return c[2].length>=2});
    var c=pick(ccards),pos=ri(0,c[2].length-1);
    var blanked=c[2].slice(0,pos)+"＿"+c[2].slice(pos+1);
    return{kind:"fill",prompt:"想一想，空格裡是哪一個字",
      q:"填空："+blanked+"（注音提示 "+c[1]+"）",
      answerText:c[2][pos],inputLabel:"輸入一個國字",
      opts:[c[2][pos],c[0]===c[2][pos]?"的":c[0]],ans:0,
      ex:"正確詞語是「"+c[2]+"」，空格是「"+c[2][pos]+"」。",subj:"國語"};
  }
  var m=null;
  for(var i=0;i<12;i++){m=makeMath(g,adaptLevel);if(!m.opts)break}
  var ansText=m.ansText||fmt(m.ans);
  return{kind:"fill",prompt:"算一算，把答案填進空格",
    q:"填空："+m.q,answerText:String(ansText),inputLabel:"輸入答案",
    opts:[String(ansText),fmt((parseFloat(ansText)||0)+1)],ans:0,
    ex:m.ex,subj:"數學"};
}
function makeChoiceQ(){
  var r=reportData();
  var subj=(r.weak&&Math.random()<0.5&&mixSubjects(currentGrade).indexOf(r.weak.subj)>=0)
    ?r.weak.subj:"綜合";
  var pool=poolFor(currentGrade,subj);
  var q=finalizeQ(pick(pool),currentGrade);
  q.kind="choice";
  q.prompt="交錯練習・"+subjLabel(q.subj,currentGrade)+"：先想好答案再選";
  return q;
}
/* 最近出過的題目（含聽到的詞），新題先避開，避免一直重複 */
var typeRecent={};
function typeQKey(q){return (q.speak||"")+"|"+q.q}
function typeMake(kind){
  var make=kind==="listen"?makeListenQ:kind==="order"?makeOrderQ:kind==="fill"?makeFillQ:makeChoiceQ;
  var bag=typeRecent[kind+"|"+currentGrade]||(typeRecent[kind+"|"+currentGrade]=[]);
  var q=null,tries=0;
  do{q=make();tries++}while(bag.indexOf(typeQKey(q))>=0&&tries<20);
  if(tries>=20&&bag.indexOf(typeQKey(q))>=0)bag.length=0; /* 都出過了：重新輪一輪 */
  bag.push(typeQKey(q));if(bag.length>60)bag.shift();
  return q;
}
function newTypeQuestion(){
  typeAnswered=false;orderPicked=[];
  if(typeMode==="mixed"){
    var kinds=["listen","order","fill","choice"];
    typeQ=typeMake(kinds[mixedIdx++%kinds.length]);
  }else{
    typeQ=typeMake(typeMode==="listen"?"listen":typeMode==="order"?"order":"fill");
  }
  renderTypeQuestion();
}
function typeFeedback(right){
  var fb=$("typeFeedback");
  fb.className="feedback show "+(right?"good":"bad");
  fb.innerHTML=iconSVG(right?"check":"sprout-check","fb-ic")+"<span>"+
    (right?"<b>答對了，好棒！</b> ":"<b>差一點！</b> ")+esc(typeQ.ex)+"</span>";
  if(!right)appendConceptMini(fb,typeQ.subj,currentGrade,typeQ);
  $("typeNext").classList.remove("hidden");
}
function finishTypeAnswer(right,given,correct){
  if(typeAnswered)return;typeAnswered=true;
  if(window.petReact)petReact(right);
  recordAnswer(typeQ,right,typeMode==="mixed"?"交錯挑戰":"題型樂園",currentGrade,{given:given,correct:correct,qtext:(typeQ.prompt?typeQ.prompt+" ":"")+(typeQ.q||"")});
  var before=adaptLevel;
  adaptLevel=right?Math.min(3,adaptLevel+1):Math.max(1,adaptLevel-1);
  if(right&&window.award)award(10,2,0,"題型樂園答對");
  typeFeedback(right);
  if(adaptLevel!==before){
    var fb=$("typeFeedback");
    var note=document.createElement("div");note.className="concept-mini";
    note.innerHTML="<b>適性難度：</b>"+(adaptLevel>before
      ?"答對了，下一題升到第 "+adaptLevel+" 階，挑戰更難一點！"
      :"沒關係，下一題降到第 "+adaptLevel+" 階，先把觀念練穩。");
    fb.appendChild(note);
  }
}
function renderTypeQuestion(){
  var box=$("typePlay");if(!box||!typeQ)return;
  $("typeGradeLine").innerHTML="目前跟著 "+currentGrade+" 年級難度，換年級題目也會跟著變。"+
    ' <span class="adapt-line">適性階梯：第 '+adaptLevel+" / 3 階（答對升階、答錯降階）</span>";
  var html='<div class="type-q">'+esc(typeQ.prompt)+"</div>";
  if(typeQ.kind==="choice"){
    html+='<div class="type-q" style="font-size:clamp(19px,3vw,24px)">'+esc(typeQ.q)+"</div>"+
      '<div class="hint-row" id="typeHintRow"></div><div class="opts" id="typeOpts"></div>';
  }else if(typeQ.kind==="listen"){
    html+='<button class="listen-play" id="typeListenPlay" type="button" aria-label="播放聲音">'+
      '<svg viewBox="0 0 64 64" focusable="false" aria-hidden="true"><use href="#ic-speaker"/></svg></button>'+
      '<p class="type-note" style="text-align:center">點圓圈聽聲音，可以重複聽喔</p><div class="opts" id="typeOpts"></div>';
  }else if(typeQ.kind==="order"){
    html+='<p class="type-note">點下面的卡片排進框框，也可以拖拉；點框框裡的卡片可以拿回來。</p>'+
      '<div class="order-zone" id="orderZone" aria-label="排序答案區"></div>'+
      '<div class="order-pool" id="orderPool"></div>'+
      '<div class="qactions"><button class="btn solid" id="orderCheck" type="button" disabled>'+
      iconSVG("check")+"排好了，檢查答案</button></div>";
  }else{
    html+='<div class="type-q" style="font-size:clamp(19px,3vw,24px)">'+esc(typeQ.q.replace(/^填空：/,""))+"</div>"+
      '<div class="fill-row"><input class="fill-input" id="fillInput" type="text" autocomplete="off" '+
      'aria-label="'+esc(typeQ.inputLabel)+'" placeholder="'+esc(typeQ.inputLabel)+'">'+
      '<button class="btn solid" id="fillCheck" type="button">'+iconSVG("check")+"送出答案</button></div>";
  }
  html+='<div class="feedback" id="typeFeedback" role="status"></div>'+
    '<div class="qactions"><button class="btn solid hidden" id="typeNext" type="button">下一題'+
    iconSVG("arrow-right")+'</button><button class="btn ghost" id="typeSkip" type="button">'+
    iconSVG("shuffle")+"換一題</button></div>";
  box.innerHTML=html;
  $("typeNext").onclick=function(){typeTouched=true;newTypeQuestion()};
  $("typeSkip").onclick=function(){typeTouched=true;newTypeQuestion()};
  if(typeQ.kind==="choice"||typeQ.kind==="listen"){
    if(typeQ.kind==="choice")addSpeakButton($("typeHintRow"),typeQ);
    var play=function(){
      if(!speakText(typeQ.speak,typeQ.lang))
        toast("這台裝置沒有語音，請大人唸："+typeQ.speak);
    };
    if(typeQ.kind==="listen"){
      $("typeListenPlay").onclick=play;
      if(typeTouched)setTimeout(play,250);
    }
    var optsBox=$("typeOpts");
    typeQ.opts.forEach(function(opt,i){
      var b=document.createElement("button");b.type="button";b.className="opt";
      b.innerHTML='<span class="k">'+"ABCD"[i]+"</span><span>"+esc(opt)+"</span>";
      b.onclick=function(){
        if(typeAnswered)return;
        optsBox.querySelectorAll(".opt").forEach(function(o){o.disabled=true});
        optsBox.querySelectorAll(".opt")[typeQ.ans].classList.add("right");
        if(i!==typeQ.ans)b.classList.add("wrong");
        finishTypeAnswer(i===typeQ.ans,typeQ.opts[i],typeQ.opts[typeQ.ans]);
      };
      optsBox.appendChild(b);
    });
  }else if(typeQ.kind==="order"){
    var pool=shuffle(typeQ.answer.map(function(v,i){return{v:v,id:i}}));
    if(pool.map(function(x){return x.v}).join("|")===typeQ.answer.join("|")&&pool.length>1)
      pool.push(pool.shift());
    var zone=$("orderZone"),poolEl=$("orderPool");
    function renderOrder(){
      zone.innerHTML="";poolEl.innerHTML="";
      orderPicked.forEach(function(item){
        var b=document.createElement("button");b.type="button";b.className="order-chip in-zone";
        b.textContent=item.v;b.setAttribute("aria-label","拿回 "+item.v);
        b.onclick=function(){
          if(typeAnswered)return;
          orderPicked=orderPicked.filter(function(x){return x.id!==item.id});renderOrder();
        };
        zone.appendChild(b);
      });
      pool.forEach(function(item){
        var used=orderPicked.some(function(x){return x.id===item.id});
        var b=document.createElement("button");b.type="button";b.className="order-chip";
        b.textContent=item.v;b.disabled=used||typeAnswered;b.draggable=!used;
        b.onclick=function(){if(!typeAnswered){orderPicked.push(item);renderOrder()}};
        b.ondragstart=function(e){e.dataTransfer.setData("text/plain",String(item.id))};
        poolEl.appendChild(b);
      });
      $("orderCheck").disabled=orderPicked.length!==typeQ.answer.length||typeAnswered;
    }
    zone.ondragover=function(e){e.preventDefault()};
    zone.ondrop=function(e){
      e.preventDefault();if(typeAnswered)return;
      var id=+e.dataTransfer.getData("text/plain");
      var item=pool.filter(function(x){return x.id===id})[0];
      if(item&&!orderPicked.some(function(x){return x.id===id})){orderPicked.push(item);renderOrder()}
    };
    $("orderCheck").onclick=function(){
      var right=orderPicked.map(function(x){return x.v}).join("|")===typeQ.answer.join("|");
      finishTypeAnswer(right,orderPicked.map(function(x){return x.v}).join(" "),typeQ.answer.join(" "));renderOrder();
    };
    renderOrder();
  }else{
    var input=$("fillInput");
    var check=function(){
      if(typeAnswered)return;
      var mine=input.value.trim().toLowerCase().replace(/\s+/g,"");
      if(!mine){toast("先填答案再送出喔");input.focus();return}
      var norm=function(x){return String(x).trim().toLowerCase()
        .replace(/[０-９]/g,function(ch){return String.fromCharCode(ch.charCodeAt(0)-65248)})
        .replace(/[,，\s]/g,"")
        .replace(/^(-?\d+(?:\.\d+)?(?:\/-?\d+(?:\.\d+)?)?)(平方公分|立方公分|公分|公尺|公里|分鐘|小時|隻|顆|個|元|歲|袋|人|次|層|倍|片|杯|盒|箱|點|度|分)$/,"$1")};
      var val=function(x){var m=norm(x).match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);
        if(m)return parseFloat(m[1])/parseFloat(m[2]);
        return /^-?\d+(?:\.\d+)?$/.test(norm(x))?parseFloat(norm(x)):null};
      var mv=val(mine),av=val(typeQ.answerText);
      var right=(mv!==null&&av!==null)?Math.abs(mv-av)<0.0051:norm(mine)===norm(typeQ.answerText);
      input.disabled=true;$("fillCheck").disabled=true;
      finishTypeAnswer(right,input.value.trim(),typeQ.answerText);
    };
    $("fillCheck").onclick=check;
    input.onkeydown=function(e){if(e.key==="Enter")check()};
  }
}

/* ── 護眼休息鎖定已改由頁尾「護眼時間設定」模組處理（家長可調玩／休息分鐘數）── */

/* ── 接上既有流程：紀錄答案、講解卡、朗讀、報告更新 ── */
var _origAnswer=answer;
answer=function(i,btn){
  var q=quizQs[quizIdx],was=quizAnswered;
  _origAnswer(i,btn);
  if(!was&&q){
    recordAnswer(q,i===q.ans,"練習挑戰",quizGrade,{given:q.opts?q.opts[i]:"",correct:q.opts?q.opts[q.ans]:""});
    if(i!==q.ans)appendConceptMini($("qFeedback"),q.subj,quizGrade,q);
  }
};
var _origAnswerCh=answerCh;
answerCh=function(i,btn){
  var q=ch.qs[ch.idx],was=ch.answered;
  _origAnswerCh(i,btn);
  if(!was&&q){
    var label=chMode==="stage"?"闖關挑戰":chMode==="daily"?"加分回合":"計時挑戰";
    recordAnswer(q,i===q.ans,label,chGrade,{given:q.opts?q.opts[i]:"",correct:q.opts?q.opts[q.ans]:""});
    if(i!==q.ans&&chMode!=="timed")appendConceptMini($("chFeedback"),q.subj,chGrade,q);
  }
};
var _origShowQuestion=showQuestion;
showQuestion=function(){
  _origShowQuestion();
  if(quizQs[quizIdx])addSpeakButton($("qHintRow"),quizQs[quizIdx]);
};
var _origShowChQuestion=showChQuestion;
showChQuestion=function(){
  _origShowChQuestion();
  if(ch.qs[ch.idx])addSpeakButton($("chHintRow"),ch.qs[ch.idx]);
};
var _origSetQuizGrade=setQuizGrade;
setQuizGrade=function(g){_origSetQuizGrade(g);renderConceptCard()};
var _origSyncAllGrades=syncAllGrades;
syncAllGrades=function(g){
  var changed=g!==currentGrade;
  _origSyncAllGrades(g);
  renderConceptCard();renderLearnStrip();renderParentReport();
  if(changed)newTypeQuestion();
  else{var line=$("typeGradeLine");if(line)line.textContent="目前跟著 "+currentGrade+" 年級難度，換年級題目也會跟著變。"}
};
var _origShowResult=showResult;
showResult=function(){
  _origShowResult();
  recordSession(quizGrade+" 年級"+(quizSubject==="綜合"?"綜合挑戰":subjLabel(quizSubject,quizGrade))+"練習",
    quizScore,quizQs.length);
};
var _origFinishChallenge=finishChallenge;
finishChallenge=function(){
  var mode=chMode,correct=ch.correct,total=chMode==="timed"?ch.answeredCount:ch.qs.length;
  var label=mode==="stage"?"闖關第 "+ch.stage+" 關":mode==="daily"?"加分回合":"計時挑戰";
  _origFinishChallenge();
  recordSession(chGrade+" 年級"+label,correct,total);
  renderLearnStrip();renderParentReport();
};
var _origEndSpeed=endSpeed;
endSpeed=function(){
  _origEndSpeed();
  recordSession(speedGrade+" 年級速算挑戰",speedScore,0);
};
var _origRenderDailyBox=renderDailyBox;
renderDailyBox=function(){
  _origRenderDailyBox();
  var card=$("chDailyBox").querySelector(".daily-card");
  if(card&&!card.querySelector(".streak-line")){
    var p=document.createElement("p");p.className="streak-line";
    p.style.cssText="font-weight:900;color:var(--orange-d)";
    p.innerHTML=iconSVG("flame","hud-ic")+"連續練習 "+streakDays()+" 天"+
      (LS.days[dayKeyOf(new Date())]?"，今天已打卡！":"，今天完成挑戰就打卡！");
    card.appendChild(p);
  }
};
var _origAward=window.award;
window.award=function(xp,coins,stars,label,quiet){
  _origAward(xp,coins,stars,label,quiet);
  renderLearnStrip();renderParentReport();
};

/* ── 初始化新區塊 ── */
document.querySelectorAll("#typeTabs .type-tab").forEach(function(t){
  t.onclick=function(){setTypeMode(t.dataset.type)};
});
$("wrongAll").onclick=function(){
  var due=dueReviews().map(function(r){var c=Object.assign({},r);c._review=true;return c});
  if(!LS.wrong.length&&!due.length){toast("錯題本是空的，沒有要重練的題目");return}
  startWrongRetry(due.concat(LS.wrong.slice()));
};
$("copyReport").onclick=function(){
  var text=parentReportText();
  if(navigator.clipboard)navigator.clipboard.writeText(text).then(
    function(){toast("家長報告已複製")},function(){$("progressCode").value=text});
  else $("progressCode").value=text;
};
$("makeCode").onclick=function(){
  if(!profile.pet){toast("先選年級、名字和小怪獸，再產生進度碼");return}
  $("progressCode").value=encodeProgress();
  $("progressCode").select();
  toast("進度碼已產生，複製保存起來");
};
$("copyCode").onclick=function(){
  var code=$("progressCode").value.trim();
  if(!code){$("makeCode").click();code=$("progressCode").value.trim()}
  if(navigator.clipboard&&code)navigator.clipboard.writeText(code).then(
    function(){toast("進度碼已複製")},function(){toast("請長按進度碼手動複製")});
};
$("restoreCode").onclick=function(){
  try{restoreProgress($("progressCode").value)}
  catch(e){toast("進度碼不正確，請確認有完整貼上")}
};
/* 舊版護眼提醒按鈕已移除，休息鎖定由頁尾護眼模組接管 */
var flashBtns=document.querySelector(".flash-btns");
if(flashBtns&&!$("flashSpeak")){
  var fb=document.createElement("button");fb.type="button";fb.className="btn ghost";fb.id="flashSpeak";
  fb.innerHTML=iconSVG("speaker")+"唸給我聽";
  fb.onclick=function(){
    var card=flashDeck()[flashOrder[flashPos]];
    if(flashKind==="english"){if(!speakText(card[0],"en-US"))toast("這台裝置沒有語音功能")}
    else if(!speakText(card[2],"zh-TW"))toast("這台裝置沒有語音功能");
  };
  flashBtns.appendChild(fb);
}
$("gateStart").addEventListener("click",function(){
  renderLearnStrip();renderWrongBook();renderParentReport();renderConceptCard();
});
renderLearnStrip();renderWrongBook();renderParentReport();renderConceptCard();newTypeQuestion();
