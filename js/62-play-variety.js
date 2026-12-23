"use strict";
/* ═══════════ 62：挑戰玩法分化（2026-12-21）═══════════
   使用者反映「玩法很雷同」：每個模式都是看題選四個選項。這裡不加入口，讓挑戰區三種模式各有自己的作答方式與規則：
   - 加分回合：題型混合——選擇、是非快答、數字填空、配對（3 題連成一組）。
   - 闖關：每關有愛心，答錯少一顆，用完就提前結束；愛心數＝floor(題數×0.6)+1，跟原本「答對四成過關」同一個標準。
           剩下的愛心換金幣。第 4 關起，答案是數字的題目改成自己填。
   - 計時：選擇和是非快答輪流出；連對 3 題分數 ×2、6 題 ×3，答錯連擊歸零。
   作法：題目本身（ch.qs[ch.idx]）不變，只把作答畫面換掉；作答結果一律換算成原本的 answerCh(選項, 按鈕)，
   所以錯題本、間隔複習、作答明細、解析、類似題、自動跳題都照舊。作答明細的「孩子的答案」記實際填的內容。 */
(function(){
if(typeof showChQuestion!=="function"||typeof answerCh!=="function"||typeof ch==="undefined")return;
function $(id){return document.getElementById(id)}
function E(s){return typeof esc==="function"?esc(s):String(s==null?"":s)}
function ic(n){return typeof iconSVG==="function"?iconSVG(n):""}

/* ── 判斷題目適合哪種作答方式 ── */
function ansText(q){return String(q&&q.opts?q.opts[q.ans]:"").trim()}
function toHalf(s){return String(s).replace(/[０-９．－]/g,function(c){
  return c==="．"?".":c==="－"?"-":String.fromCharCode(c.charCodeAt(0)-65248)})}
var NUM_RE=/^(-?\d+(?:\.\d+)?)\s*([^\d\s.\/:：()（）]{0,4})$/;
/* 答案是「數字＋最多 4 字單位」，而且其他選項也是同單位的數字，才改成填空（分數、時間、比例不改） */
function numInfo(q){
  if(!q||!q.opts||q.opts.length<2)return null;
  var m=toHalf(ansText(q).replace(/,/g,"")).match(NUM_RE);if(!m)return null;
  for(var i=0;i<q.opts.length;i++){
    var o=toHalf(String(q.opts[i]).trim().replace(/,/g,"")).match(NUM_RE);
    if(!o||o[2]!==m[2])return null;
  }
  return{num:parseFloat(m[1]),unit:m[2]};
}
function optNum(o){var m=toHalf(String(o).trim().replace(/,/g,"")).match(NUM_RE);return m?parseFloat(m[1]):null}
function tfOk(q){return q&&q.opts&&q.opts.length>=2&&ansText(q).length>0&&ansText(q).length<=40}
function matchOk(q){return q&&q.opts&&q.opts.length>=2&&ansText(q).length>0&&ansText(q).length<=12&&String(q.q||"").length<=70}
function firstWrong(q){for(var i=0;i<q.opts.length;i++)if(i!==q.ans)return i;return q.ans}

/* ── 每回合的題型安排 ── */
var plan=null,planRun=-1,tCount=0;
function makeDailyPlan(qs){
  var n=qs.length,p=[],i;
  for(i=0;i<n;i++)p.push("choice");
  /* 配對：找連續 3 題答案短、彼此不同的（從第 3 題起找，前面先用一般題暖身） */
  var ms=-1;
  for(i=Math.min(2,Math.max(0,n-3));i+2<n;i++){
    var a=qs[i],b=qs[i+1],c=qs[i+2];
    if(matchOk(a)&&matchOk(b)&&matchOk(c)){
      var t=[ansText(a),ansText(b),ansText(c)];
      if(t[0]!==t[1]&&t[1]!==t[2]&&t[0]!==t[2]){ms=i;break}
    }
  }
  if(ms>=0){p[ms]="match";p[ms+1]="skip";p[ms+2]="skip"}
  var cyc=0;
  for(i=0;i<n;i++){
    if(p[i]!=="choice")continue;
    var want=["choice","tf","fill"][cyc%3];cyc++;
    if(want==="fill"&&!numInfo(qs[i]))want=tfOk(qs[i])&&cyc%2?"tf":"choice";
    if(want==="tf"&&!tfOk(qs[i]))want="choice";
    p[i]=want;
  }
  return p;
}
function formatNow(){
  var q=ch.qs[ch.idx];if(!q)return "choice";
  if(chMode==="daily"){
    if(planRun!==ch.runId||!plan||plan.length!==ch.qs.length){plan=makeDailyPlan(ch.qs);planRun=ch.runId}
    return plan[ch.idx]||"choice";
  }
  if(chMode==="timed"){
    if(planRun!==ch.runId){planRun=ch.runId;tCount=0}
    tCount++;
    return tCount%2===0&&tfOk(q)?"tf":"choice";
  }
  if(chMode==="stage"&&ch.stage>=4&&numInfo(q))return "fill";
  return "choice";
}

/* ── 作答明細記實際作答內容 ── */
var pvGiven=null;
if(typeof recordAnswer==="function"){
  var _rec=recordAnswer;
  recordAnswer=function(q,right,source,grade,extra){
    if(pvGiven!==null&&q&&ch.qs[ch.idx]===q){
      var x={};if(extra)for(var k in extra)x[k]=extra[k];
      x.given=pvGiven;extra=x;
    }
    return _rec.call(this,q,right,source,grade,extra);
  };
}
function submit(i,given){
  var opts=$("chOpts").querySelectorAll(".opt");
  pvGiven=given==null?null:String(given);
  try{answerCh(i,opts[i]||opts[0])}finally{pvGiven=null}
}

/* ── 畫面 ── */
function cleanup(){
  var box=$("pvBox");if(box)box.remove();
  var o=$("chOpts");if(o)o.style.display="";
  var h=$("chHintRow");if(h)h.style.display="";
}
function mountBox(html){
  var o=$("chOpts");o.style.display="none";
  var box=document.createElement("div");box.id="pvBox";box.className="pv-box";box.innerHTML=html;
  o.parentNode.insertBefore(box,o.nextSibling);
  /* 卡關提示的「刪掉一個答案」只對四選一有用 */
  var cut=document.querySelector("#chHintRow .sh-cut");if(cut)cut.remove();
  return box;
}
function renderTF(q){
  var shown=Math.random()<0.5?q.ans:(function(){
    var w=[];for(var i=0;i<q.opts.length;i++)if(i!==q.ans)w.push(i);return w[Math.floor(Math.random()*w.length)]})();
  var box=mountBox('<p class="pv-tag">'+ic("calc-bolt")+'是非快答：小怪獸說的答案對不對？</p>'+
    '<p class="pv-claim">答案是「<b>'+E(q.opts[shown])+'</b>」</p>'+
    '<div class="opts pv-tf"><button type="button" class="opt pv-yes"><span class="k">○</span><span>對</span></button>'+
    '<button type="button" class="opt pv-no"><span class="k">✕</span><span>不對</span></button></div>');
  var yes=box.querySelector(".pv-yes"),no=box.querySelector(".pv-no");
  function pick(sayYes,btn){
    if(ch.answered)return;
    var truth=shown===q.ans,right=sayYes===truth;
    yes.disabled=no.disabled=true;
    (truth?yes:no).classList.add("right");
    if(!right)btn.classList.add("wrong");
    var i=right?q.ans:(shown!==q.ans?shown:firstWrong(q));
    submit(i,(sayYes?"對":"不對")+"（小怪獸說「"+q.opts[shown]+"」）");
  }
  yes.onclick=function(){pick(true,yes)};
  no.onclick=function(){pick(false,no)};
}
function renderFill(q,info){
  var box=mountBox('<p class="pv-tag">'+ic("pencil")+'自己算，把答案填進去</p>'+
    '<div class="fill-row pv-fill"><input class="fill-input" id="pvFill" type="text" inputmode="decimal" autocomplete="off" '+
    'aria-label="輸入答案" placeholder="輸入答案">'+(info.unit?'<span class="pv-unit">'+E(info.unit)+"</span>":"")+
    '<button class="btn solid" id="pvFillGo" type="button">'+ic("check")+"送出答案</button></div>"+
    '<button type="button" class="pv-swap" id="pvSwap">改用選的</button>');
  var input=$("pvFill");
  function go(){
    if(ch.answered)return;
    var raw=toHalf(input.value.trim()).replace(/[,，\s]/g,"");
    if(info.unit&&raw.slice(-info.unit.length)===info.unit)raw=raw.slice(0,-info.unit.length);
    if(!/^-?\d+(?:\.\d+)?$/.test(raw)){if(window.toast)toast("先填一個數字再送出喔");input.focus();return}
    var v=parseFloat(raw),right=Math.abs(v-info.num)<1e-9,i=q.ans;
    if(!right){
      i=-1;for(var k=0;k<q.opts.length;k++)if(k!==q.ans&&optNum(q.opts[k])===v){i=k;break}
      if(i<0)i=firstWrong(q);
    }
    input.disabled=true;$("pvFillGo").disabled=true;var sw=$("pvSwap");if(sw)sw.remove();
    input.classList.add(right?"pv-ok":"pv-bad");
    submit(i,raw+(info.unit||""));
  }
  $("pvFillGo").onclick=go;
  input.onkeydown=function(e){if(e.key==="Enter")go()};
  /* 想不出來可以改回選擇題（不扣分，只是換作答方式） */
  $("pvSwap").onclick=function(){if(!ch.answered)cleanup()};
}
function renderMatch(){
  var start=ch.idx,group=[ch.qs[start],ch.qs[start+1],ch.qs[start+2]];
  var hint=$("chHintRow");if(hint)hint.style.display="none";
  $("chQ").textContent="配對時間！把每一題和它的答案連起來";
  var meta=$("chMeta");if(meta&&ch.metaBase)meta.textContent=ch.metaBase+" · 第 "+(start+1)+"–"+(start+3)+" / "+ch.qs.length+" 題";
  var answers=group.map(function(q,k){return{t:ansText(q),k:k}});
  for(var i=answers.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=answers[i];answers[i]=answers[j];answers[j]=t}
  if(answers.every(function(a,i){return a.k===i})){answers.push(answers.shift())}
  var box=mountBox('<p class="pv-tag">'+ic("cards")+'先點左邊的題目，再點右邊的答案</p>'+
    '<div class="pv-match"><div class="pv-col">'+group.map(function(q,k){
      return '<button type="button" class="pv-left" data-l="'+k+'"><span class="pv-n">'+(k+1)+"</span><span>"+E(q.q)+"</span></button>"}).join("")+
    '</div><div class="pv-col">'+answers.map(function(a){
      return '<button type="button" class="pv-right" data-r="'+a.k+'">'+E(a.t)+"</button>"}).join("")+"</div></div>");
  var sel=0,done={},miss={};
  function lefts(){return box.querySelectorAll(".pv-left")}
  function mark(){lefts().forEach(function(b){var k=+b.dataset.l;b.classList.toggle("on",k===sel&&!done[k])})}
  lefts().forEach(function(b){b.onclick=function(){var k=+b.dataset.l;if(!done[k]){sel=k;mark()}}});
  box.querySelectorAll(".pv-right").forEach(function(b){
    b.onclick=function(){
      if(b.disabled||sel<0||done[sel])return;
      var k=+b.dataset.r;
      if(k===sel){
        done[sel]=1;b.disabled=true;b.classList.add("right");
        var lb=box.querySelector('[data-l="'+sel+'"]');lb.disabled=true;lb.classList.add("right");
        lb.querySelector(".pv-n").textContent="✓";
        sel=-1;for(var x=0;x<3;x++)if(!done[x]){sel=x;break}
        mark();
        if(sel<0)setTimeout(function(){finishMatch(start,group,miss)},350);
      }else{
        if(!(sel in miss))miss[sel]=b.textContent;
        b.classList.add("wrong");setTimeout(function(){b.classList.remove("wrong")},600);
        if(window.petReact)petReact(false);
      }
    };
  });
  mark();
}
function finishMatch(start,group,miss){
  if(ch.finished||ch.idx!==start)return;
  var o=$("chOpts");
  group.forEach(function(q,k){
    ch.idx=start+k;ch.answered=false;
    o.innerHTML="";
    q.opts.forEach(function(t){var b=document.createElement("button");b.type="button";b.className="opt";b.textContent=t;o.appendChild(b)});
    var wrong=k in miss;
    var i=q.ans;
    if(wrong){i=q.opts.indexOf(miss[k]);if(i<0||i===q.ans)i=firstWrong(q)}
    submit(i,wrong?"配對時先連到「"+miss[k]+"」":null);
  });
  var bad=Object.keys(miss).length;
  var fb=$("chFeedback");
  fb.className="feedback show "+(bad?"bad":"good");
  fb.innerHTML=iconSVG(bad?"sprout-check":"check","fb-ic")+"<span><b>"+(bad?"配對完成，有 "+bad+" 組一開始連錯，看一下正確的配對：":"三組一次全對，太厲害了！")+"</b>"+
    '<span class="pv-pairs">'+group.map(function(q,k){
      return "<span>"+(k in miss?"✗ ":"✓ ")+E(q.q)+" → <b>"+E(ansText(q))+"</b></span>"}).join("")+"</span></span>";
  if(window.petReact)petReact(!bad);
}

/* ── 闖關愛心 ── */
var hearts=0,heartsMax=0,heartsRun=-1,heartsOut=false;
function heartsEl(){
  var el=$("pvHearts");
  if(!el){
    var hud=document.querySelector("#chPlay .ch-hud");if(!hud)return null;
    el=document.createElement("span");el.id="pvHearts";el.className="pv-hearts";el.setAttribute("aria-label","愛心");
    hud.insertBefore(el,hud.children[1]||null);
  }
  return el;
}
function drawHearts(){
  var el=heartsEl();if(!el)return;
  if(chMode!=="stage"){el.hidden=true;return}
  el.hidden=false;
  var h="";for(var i=0;i<heartsMax;i++)h+='<span class="'+(i<hearts?"":"off")+'">♥</span>';
  el.innerHTML=h;el.setAttribute("aria-label","愛心剩 "+hearts+" / "+heartsMax);
}
var boss=null;
function drawBoss(hit){
  var el=$("pvBoss");
  if(chMode!=="stage"||!boss||boss.run!==ch.runId){if(el)el.hidden=true;return}
  if(!el){
    var q=$("chQ");if(!q||!q.parentNode)return;
    el=document.createElement("div");el.id="pvBoss";el.className="pv-boss";q.parentNode.insertBefore(el,q);
  }
  el.hidden=false;
  el.innerHTML='<span class="pv-boss-mon'+(hit?" hit":"")+'" aria-hidden="true">'+(boss.hp>0?"👹":"😵")+'</span>'+
    '<div class="pv-boss-bars"><b>關主魔王 血量 '+boss.hp+' / '+boss.max+'</b>'+
    '<div class="pv-boss-bar" role="progressbar" aria-label="魔王血量" aria-valuemin="0" aria-valuemax="'+boss.max+'" aria-valuenow="'+boss.hp+'"><i style="width:'+(boss.hp/boss.max*100)+'%"></i></div>'+
    '<small>答對打魔王，連對 3 題起暴擊 ×2；答錯少 1 顆愛心</small></div>';
}
var nextBtn=$("chNext");
if(nextBtn)nextBtn.addEventListener("click",function(e){
  if(chMode==="stage"&&heartsOut&&!ch.finished){
    e.stopImmediatePropagation();e.preventDefault();
    finishChallenge();
  }
},true);

/* ── 包裝出題 ── */
var _show=showChQuestion;
showChQuestion=function(){
  cleanup();
  if(chMode==="stage"&&heartsRun!==ch.runId){
    heartsRun=ch.runId;heartsMax=Math.floor(ch.qs.length*0.6)+1;hearts=heartsMax;heartsOut=false;
    /* 第 6 關＝關主魔王（2026-12-23）：和知識冒險的章節魔王同一種規則：3 顆愛心、答對打魔王、連對 3 題起暴擊 ×2，打倒才算贏 */
    boss=ch.stage===6?{hp:Math.max(2,ch.qs.length-1),max:Math.max(2,ch.qs.length-1),run:ch.runId}:null;
    if(boss){heartsMax=3;hearts=3}
  }
  var r=_show.apply(this,arguments);
  try{
    drawHearts();drawBoss(false);
    var q=ch.qs[ch.idx],f=formatNow();
    if(f==="tf")renderTF(q);
    else if(f==="fill")renderFill(q,numInfo(q));
    else if(f==="match")renderMatch();
  }catch(e){cleanup()}
  return r;
};

/* ── 包裝作答：計時連擊加倍、闖關扣愛心 ── */
var _ans=answerCh;
answerCh=function(i,btn){
  var q=ch.qs[ch.idx],was=ch.answered,before=ch.score;
  var r=_ans.apply(this,arguments);
  try{
    if(was||!q)return r;
    var right=i===q.ans;
    if(chMode==="timed"&&right){
      var mult=ch.combo>=6?3:ch.combo>=3?2:1;
      ch.score=before+100*mult;
      $("chScore").textContent="分數 "+ch.score;
      if(mult>1)$("chCombo").textContent="連擊 ×"+ch.combo+"・分數 ×"+mult+"！";
    }
    if(chMode==="stage"&&boss&&boss.run===ch.runId&&right&&boss.hp>0){
      var dmg=ch.combo>=3?2:1;boss.hp=Math.max(0,boss.hp-dmg);drawBoss(true);
      $("chPetSay").textContent=boss.hp<=0?"打倒關主魔王了！":dmg>1?"暴擊！魔王少了 2 格血！":"打中魔王了！";
      if(boss.hp<=0&&ch.idx<ch.qs.length-1){
        ch.qs=ch.qs.slice(0,ch.idx+1); /* 魔王倒了就結算，星星照答過的題目算 */
        setBar("chBar",1);
        var nb=$("chNext");if(nb)nb.innerHTML="看結算"+ic("arrow-right");
      }
    }
    if(chMode==="stage"&&!right&&!heartsOut){
      hearts=Math.max(0,hearts-1);drawHearts();
      if(hearts===0&&ch.idx<ch.qs.length-1){
        heartsOut=true;
        var n=$("chNext");if(n)n.innerHTML="看結算"+ic("arrow-right");
        $("chPetSay").textContent="愛心用完了，看完解析再挑戰一次！";
      }else if(hearts===0)heartsOut=true;
    }
  }catch(e){}
  return r;
};

/* ── 結算：愛心用完的說明、剩下的愛心換金幣 ── */
if(typeof finishChallenge==="function"){
  var _fin=finishChallenge;
  finishChallenge=function(){
    var mode=chMode,was=ch.finished,out=heartsOut,left=hearts,max=heartsMax,bs=boss&&boss.run===ch.runId?boss:null;
    var r=_fin.apply(this,arguments);
    try{
      if(was||mode!=="stage")return r;
      heartsOut=false;heartsRun=-1;boss=null;
      var passed=!out&&ch.qs.length&&ch.correct/ch.qs.length>=0.4;
      var res=document.querySelector("#chResult .result h3");
      if(!res)return r;
      var p=document.createElement("p");p.className="pv-heart-note";
      if(out)p.textContent="♥ 愛心用完了，這一關提前結束。答錯少一顆愛心，看懂解析再來！";
      else if(passed&&left>0){
        /* 防刷：愛心換金幣每天上限 20 枚（所有年級／科目合計），重刷低關卡換不到更多 */
        var cap=20,used=0;
        try{Object.keys(stageProgress).forEach(function(k){
          var st=stageProgress[k];if(st&&st.day===todayKey())used+=st.heartCoins||0}) }catch(e){}
        var grant=Math.max(0,Math.min(left*2,cap-used));
        if(grant>0){
          try{var cur=stageState();cur.heartCoins=(cur.heartCoins||0)+grant}catch(e){}
          if(window.award)award(0,grant,0,"闖關剩餘愛心",true);
        }
        p.textContent=grant>=left*2
          ?"♥ 還剩 "+left+" / "+max+" 顆愛心，換成 "+grant+" 枚金幣！（今天愛心金幣 "+(used+grant)+" / "+cap+"）"
          :grant>0
          ?"♥ 還剩 "+left+" / "+max+" 顆愛心，今天愛心換金幣上限 "+cap+" 枚，這次換 "+grant+" 枚就滿了！"
          :"♥ 還剩 "+left+" / "+max+" 顆愛心，今天愛心換金幣已達上限 "+cap+" 枚，明天再換！";
      }else p.textContent="♥ 還剩 "+left+" / "+max+" 顆愛心。";
      res.parentNode.insertBefore(p,res.nextSibling);
      if(bs){
        var bp=document.createElement("p");bp.className="pv-heart-note pv-boss-note";
        bp.textContent=bs.hp<=0?"👑 你打倒了關主魔王！":"👹 關主魔王還剩 "+bs.hp+" / "+bs.max+" 格血，看懂解析再來挑戰！";
        res.parentNode.insertBefore(bp,res.nextSibling);
      }
    }catch(e){}
    return r;
  };
}

/* ── 設定畫面：一句話說明這個模式的玩法 ── */
var RULES={
  daily:"加分回合玩法：選擇、是非快答、自己填、配對連連看，題型混著來。",
  stage:"闖關玩法：每天重新開始搶星星。每關有愛心，答錯少一顆，用完就要重來；剩下的愛心換金幣（每天上限 20 枚）。第 4 關起數字答案自己填，第 6 關是關主魔王。",
  timed:"計時玩法：選擇和是非快答輪流出，連對 3 題分數 ×2、連對 6 題 ×3，答錯連擊歸零。"
};
function drawRule(){
  var setup=$("chSetup");if(!setup)return;
  var p=$("pvRule");
  if(!p){p=document.createElement("p");p.id="pvRule";p.className="pv-rule";setup.insertBefore(p,setup.firstChild)}
  p.textContent=RULES[chMode]||"";
}
if(typeof renderChallengeSetup==="function"){
  var _rcs=renderChallengeSetup;
  renderChallengeSetup=function(){var r=_rcs.apply(this,arguments);try{drawRule()}catch(e){}return r};
}
drawRule();
window.__playVariety={numInfo:numInfo,makeDailyPlan:makeDailyPlan,tfOk:tfOk,matchOk:matchOk}; /* 測試用 */
})();
