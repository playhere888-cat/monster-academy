"use strict";
/* ═══════════ 答錯馬上練一題類似的 ═══════════
   練習、闖關／每日挑戰答錯時，回饋框下方多一個「再練一題類似的」：
   在回饋框裡直接作答，不改變本回合的題數、分數、愛心；答對給一點經驗值。
   找題：數學先找同題型（mathKindOf 相同、數字不同），再找同課綱代碼的題庫題；
   其他科從同科題庫挑題目字詞最接近的。 */
(function(){
if(typeof poolFor!=="function"||typeof finalizeBankQ!=="function")return;

function bigrams(t){var o={},s=String(t).replace(/[\s\d０-９_＿，。？！、：；（）()「」?!.,:;]/g,"");for(var i=0;i+1<s.length;i++)o[s.substr(i,2)]=1;return o}
function sim(a,b){var n=0,k;for(k in a)if(b[k])n++;return n}
function codeOf(g,t){
  var k=typeof mathKindOf==="function"?mathKindOf(t):t,rules=(typeof MATH_CODE_RULES!=="undefined"&&MATH_CODE_RULES[g])||[];
  for(var i=0;i<rules.length;i++){if(rules[i][0].source===".")continue;if(rules[i][0].test(k))return rules[i][1]}
  return "";
}
function similarQ(q,g){
  if(!q||!q.q)return null;
  var subj=q.subj,diff=q.diff||2;
  if(subj==="數學"&&typeof mathQuestion==="function"){
    var kind=mathKindOf(q.q),i,m;
    for(i=0;i<250;i++){m=mathQuestion(g,diff);if(m&&m.q!==q.q&&mathKindOf(m.q)===kind)return m}
    var code=codeOf(g,q.q);
    if(code){
      var bank=poolFor(g,"數學").filter(function(x){return x.q!==q.q&&codeOf(g,x.q)===code});
      if(bank.length)return finalizeBankQ(bank[Math.floor(Math.random()*bank.length)],g);
      for(i=0;i<250;i++){m=mathQuestion(g,diff);if(m&&m.q!==q.q&&codeOf(g,m.q)===code)return m}
    }
  }
  var pool=[];try{pool=poolFor(g,subj)}catch(e){}
  var me=bigrams(q.q),scored=[];
  pool.forEach(function(x){if(x.q===q.q||!x.opts||x.opts.length<2)return;scored.push({x:x,s:sim(me,bigrams(x.q))})});
  if(!scored.length)return null;
  scored.sort(function(a,b){return b.s-a.s});
  var top=scored.filter(function(o){return o.s>0&&o.s>=scored[0].s-1}).slice(0,6);
  if(!top.length)top=scored.slice(0,Math.min(20,scored.length));
  return finalizeBankQ(top[Math.floor(Math.random()*top.length)].x,g);
}
window.similarQ=similarQ;

function offer(fb,q,g,label){
  if(!fb||fb.querySelector(".sim-wrap"))return;
  var wrap=document.createElement("div");wrap.className="sim-wrap";
  var b=document.createElement("button");b.type="button";b.className="btn ghost sim-btn";
  b.innerHTML=iconSVG("retry","btn-ic")+"再練一題類似的";
  wrap.appendChild(b);fb.appendChild(wrap);
  b.onclick=function(){
    var s=similarQ(q,g);
    if(!s){wrap.innerHTML='<p class="sim-none">這題暫時找不到類似題，先看上面的講解，下一題加油！</p>';return}
    renderSim(wrap,s,g,label);
  };
}
function renderSim(wrap,s,g,label){
  var done=false;wrap.__sim=s;
  wrap.innerHTML='<div class="sim-box" role="group" aria-label="類似題"><div class="sim-head">'+iconSVG("retry","fb-ic")+'類似題・不算分</div>'+
    '<div class="sim-q">'+esc(s.q)+'</div><div class="sim-opts"></div><div class="sim-fb" role="status"></div></div>';
  var box=wrap.querySelector(".sim-opts");
  s.opts.forEach(function(o,i){
    var bt=document.createElement("button");bt.type="button";bt.className="opt";
    bt.innerHTML='<span class="k">'+"ABCD"[i]+"</span><span>"+esc(o)+"</span>";
    bt.onclick=function(){
      if(done)return;done=true;
      var all=box.querySelectorAll(".opt");all.forEach(function(x){x.disabled=true});
      all[s.ans].classList.add("right");
      var ok=i===s.ans,f=wrap.querySelector(".sim-fb");
      if(!ok)bt.classList.add("wrong");
      f.className="sim-fb "+(ok?"ok":"no");
      f.innerHTML=(ok?"<b>答對了！這次學會了。</b> ":"<b>正確答案是「"+esc(s.opts[s.ans])+"」。</b> ")+esc(s.ex||"");
      if(ok&&window.award)award(5,1,0,"類似題答對");
      if(window.petReact)petReact(ok);
      try{if(typeof recordAnswer==="function")recordAnswer(s,ok,label+"・類似題",g,{given:o,correct:s.opts[s.ans]})}catch(e){}
      if(!ok){var again=document.createElement("button");again.type="button";again.className="btn ghost sim-btn";
        again.innerHTML=iconSVG("retry","btn-ic")+"再換一題";
        again.onclick=function(){var n=similarQ(s,g);if(n)renderSim(wrap,n,g,label)};
        f.appendChild(again)}
    };
    box.appendChild(bt);
  });
}

if(typeof answer==="function"){
  var _a=answer;
  answer=function(i,btn){
    var q=quizQs[quizIdx],was=quizAnswered;
    var r=_a.apply(this,arguments);
    try{if(!was&&q&&i!==q.ans)offer($("qFeedback"),q,quizGrade,"練習挑戰")}catch(e){}
    return r;
  };
}
if(typeof answerCh==="function"){
  var _c=answerCh;
  answerCh=function(i,btn){
    var q=ch.qs[ch.idx],was=ch.answered;
    var r=_c.apply(this,arguments);
    try{if(!was&&q&&i!==q.ans&&chMode!=="timed")offer($("chFeedback"),q,chGrade,chMode==="stage"?"闖關挑戰":"每日挑戰")}catch(e){}
    return r;
  };
}
})();
