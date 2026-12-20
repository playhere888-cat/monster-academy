"use strict";
/* ═══════════ 卡關時小怪獸先給提示（2026-12-20）═══════════
   練習區、闖關／每日挑戰（計時挑戰除外）連錯 2 題以上時，下一題一出現就跳小怪獸提示框：
   - 一步提示（不是答案）：數學看題目關鍵字提示該用哪種算法，其他科用題目自帶提示或 hintFor。
   - 「刪掉一個不可能的答案」：隨機刪掉一個錯的選項（3 個選項以上才有）。
   答對一題就歸零。提示框取代原本的「我需要小提示」按鈕，朗讀等其他按鈕不動。 */
(function(){
if(typeof showQuestion!=="function"||typeof answer!=="function")return;
var LIMIT=2,miss={qOpts:0,chOpts:0};
function $(id){return document.getElementById(id)}

function mathStep(t){
  var m;
  if(/周長/.test(t))return "周長是繞外面一圈的長度：把每一條邊都加起來。";
  if(/面積/.test(t))return "面積是裡面有多大：長方形是「長 × 寬」，三角形是「底 × 高 ÷ 2」。";
  if(/平均/.test(t))return "平均就是「全部加起來，再除以有幾個」。";
  if(/幾點|幾分|小時|分鐘/.test(t)&&/經過|後|前|多久/.test(t))return "可以先在心裡畫一個時鐘，一段一段往前或往後數。";
  if((m=t.match(/平分|分給|分成|每人分|平均分|幾組|幾盒|幾包|幾袋|可以分/)))return "題目裡有「"+m[0]+"」，想想看是不是要用除法：把全部分成一樣多。";
  if((m=t.match(/每|倍/)))return "題目裡有「"+m[0]+"」，想想看是不是要用乘法：一份有多少，有幾份。";
  if((m=t.match(/還剩|剩下|用掉|吃掉|走了|飛走|送給|送出|賣掉|相差|少了|多多少|少多少|比.*多|比.*少/)))
    return "題目裡有「"+m[0]+"」，想想看是不是要用減法：拿走或比較差多少。";
  if((m=t.match(/一共|共有|總共|合起來|加起來|又|再/)))return "題目裡有「"+m[0]+"」，想想看是不是要用加法：把它們合起來。";
  if(/[＋+−\-×÷]/.test(t))return "一步一步來：先乘除、後加減，有括號先算括號裡面。";
  return "先把題目裡的數字圈起來，再想想題目最後在問什麼。";
}
function stepHint(q,g){
  var subj=typeof normSubj==="function"?normSubj(q.subj):q.subj;
  if(q.hint)return q.hint;
  if(subj==="數學")return mathStep(String(q.q||""));
  if(typeof hintFor==="function")return hintFor(q,g);
  return "慢慢讀題目，先刪掉一定不對的答案。";
}
function petArt(){
  try{
    if(typeof profile!=="undefined"&&profile.pet&&typeof window.petArtHTML==="function")
      return window.petArtHTML(profile.pet.id,"happy",typeof levelInfo==="function"&&typeof petState!=="undefined"?levelInfo(petState.xp).level:1);
  }catch(e){}
  return "";
}
function render(rowId,optsId,q,g){
  var row=$(rowId),box=$(optsId);if(!row||!box||!q)return;
  row.querySelectorAll(".hint-btn,.hint-box,.stuck-help").forEach(function(el){el.remove()});
  var wrap=document.createElement("div");wrap.className="stuck-help";wrap.setAttribute("role","status");
  var canCut=(q.opts||[]).length>=3;
  wrap.innerHTML='<div class="sh-pet" aria-hidden="true">'+petArt()+'</div><div class="sh-body">'+
    '<b>剛剛比較難，沒關係！小怪獸給你一個提示：</b>'+
    '<p>'+iconSVG("hint","fb-ic")+'<span>'+esc(stepHint(q,g))+'</span></p>'+
    (canCut?'<button type="button" class="hint-btn sh-cut">'+iconSVG("wand","btn-ic")+'幫我刪掉一個答案</button>':"")+'</div>';
  row.insertBefore(wrap,row.firstChild);
  var cut=wrap.querySelector(".sh-cut");
  if(cut)cut.onclick=function(){
    var opts=box.querySelectorAll(".opt"),cand=[];
    for(var i=0;i<opts.length;i++)if(i!==q.ans&&!opts[i].disabled)cand.push(opts[i]);
    if(!cand.length)return;
    var o=cand[Math.floor(Math.random()*cand.length)];
    o.disabled=true;o.classList.add("opt-cut");o.setAttribute("aria-label","小怪獸刪掉的答案");
    var p=document.createElement("p");p.className="sh-done";p.textContent="小怪獸刪掉了一個答案，剩下的你來選！";
    cut.replaceWith(p);
  };
}
/* answer、answerCh、showQuestion、showChQuestion 是全域函式，前面的檔案已包裝過，這裡再包一層 */
var _ans=answer;
answer=function(i){
  var q=quizQs[quizIdx],was=quizAnswered;
  var r=_ans.apply(this,arguments);
  if(!was&&q)miss.qOpts=(i===q.ans)?0:miss.qOpts+1;
  return r;
};
var _show=showQuestion;
showQuestion=function(){
  var r=_show.apply(this,arguments);
  try{if(miss.qOpts>=LIMIT)render("qHintRow","qOpts",quizQs[quizIdx],quizGrade)}catch(e){}
  return r;
};
if(typeof answerCh==="function"&&typeof showChQuestion==="function"){
  var _ansCh=answerCh;
  answerCh=function(i){
    var q=ch.qs[ch.idx],was=ch.answered;
    var r=_ansCh.apply(this,arguments);
    if(!was&&q&&chMode!=="timed")miss.chOpts=(i===q.ans)?0:miss.chOpts+1;
    return r;
  };
  var _showCh=showChQuestion;
  showChQuestion=function(){
    var r=_showCh.apply(this,arguments);
    try{if(chMode!=="timed"&&miss.chOpts>=LIMIT)render("chHintRow","chOpts",ch.qs[ch.idx],chGrade)}catch(e){}
    return r;
  };
}
window.__stuckHint={miss:miss,stepHint:stepHint}; /* 測試用 */
})();
