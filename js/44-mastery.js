"use strict";
/* ═══ 知識點精熟試煉（2026-12-20）═══
   知識點＝年級×科目（題目未逐題標單元，不冒充單元精熟）。
   四級：0未學 1學習中 2熟練 3精通。每次試煉最多10題：
   答對≥8升級、5–7停留（未學→學習中）、≤4降一級（最低學習中）。
   試煉後依等級排間隔複測：學習中3天、熟練7天、精通21天。
   狀態存 LS.mastery，跟著進度碼/雲端同步（encode/restore 包裝），舊存檔無此欄位視為未學。 */
(function(){
if(!LS.mastery||typeof LS.mastery!=="object")LS.mastery={};
/* 自救：21-autosave 開頁還原時本檔尚未載入，精熟紀錄要自己從存檔讀回，
   不然每次重新整理等級歸零、還被自動存檔把空值寫回雲端（2026-12-20 偵錯） */
try{
  if(!Object.keys(LS.mastery).length&&typeof decodeProgress==="function"){
    var _saved=localStorage.getItem("monster-academy-progress-v1");
    var _d=_saved?decodeProgress(_saved):null;
    if(_d&&_d.mastery&&typeof _d.mastery==="object")LS.mastery=_d.mastery;
  }
}catch(e){}
var LV=["未學","學習中","熟練","精通"];
var DUE_DAYS=[3,3,7,21];
function key(g,s){return g+"|"+s}
function rec(g,s){return LS.mastery[key(g,s)]||{lv:0,due:0,last:0,right:0,total:0}}
function dueList(){
  var now=Date.now(),out=[];
  Object.keys(LS.mastery).forEach(function(k){
    var r=LS.mastery[k];
    if(r&&r.lv>0&&r.due&&r.due<=now)out.push(k);
  });
  return out;
}
function masteredCount(){
  var n=0;Object.keys(LS.mastery).forEach(function(k){if(LS.mastery[k]&&LS.mastery[k].lv>=3)n++});
  return n;
}
window.masteryDueCount=function(){return dueList().length};
window.masteryMasteredCount=masteredCount;

/* ── 進度碼接線 ── */
if(typeof encodeProgress==="function"&&typeof decodeProgress==="function"&&typeof encodeRawProgress==="function"){
  var _enc=encodeProgress;
  encodeProgress=function(){
    var data=decodeProgress(_enc());
    data.mastery=LS.mastery;
    return encodeRawProgress(data);
  };
  var _res=restoreProgress;
  restoreProgress=function(code){
    var data=null;try{data=decodeProgress(code)}catch(e){}
    _res(code);
    LS.mastery={};
    var m=data&&data.mastery;
    if(m&&typeof m==="object"){
      Object.keys(m).slice(0,60).forEach(function(k){
        if(!/^[1-6]\|(國語|數學|英文|生活|自然|社會)$/.test(k))return;
        var r=m[k]||{};
        function num(v){var n=Number(v);return isFinite(n)?Math.max(0,Math.round(n)):0}
        LS.mastery[k]={lv:Math.min(3,num(r.lv)),due:num(r.due),last:num(r.last),
          right:num(r.right),total:num(r.total)};
      });
    }
    refreshEntry();
  };
}

/* ── 家長月報顯示已精通數 ── */
if(typeof renderMonthly==="function"){
  var _rm=renderMonthly;
  renderMonthly=function(){
    _rm();
    var el=document.getElementById("monthlyReport");
    if(!el)return;
    var started=Object.keys(LS.mastery).filter(function(k){return LS.mastery[k].lv>0}).length;
    var d=document.createElement("div");
    d.className="empty-note";d.id="masteryMonthlyLine";
    d.textContent="知識點精熟：已精通 "+masteredCount()+" 個・挑戰中 "+started+
      " 個・待複測 "+dueList().length+" 個（學習中3天、熟練7天、精通21天後複測）";
    el.appendChild(d);
  };
}
if(typeof monthlyText==="function"){
  var _mt=monthlyText;
  monthlyText=function(){
    return _mt()+"\n知識點精熟：已精通 "+masteredCount()+" 個，待複測 "+dueList().length+" 個";
  };
}

/* ── 入口按鈕（練習設定區，不動首圖版面）── */
var entryBtn=null;
function refreshEntry(){
  if(!entryBtn)return;
  var n=dueList().length;
  entryBtn.textContent="🏆 精熟試煉"+(n?"（"+n+" 個待複測）":"");
}
function injectEntry(){
  var setup=document.getElementById("quizSetup");
  if(!setup||document.getElementById("masteryOpen"))return;
  var row=document.createElement("div");
  row.className="qactions";row.style.marginTop="10px";
  entryBtn=document.createElement("button");
  entryBtn.type="button";entryBtn.className="btn solid-o";entryBtn.id="masteryOpen";
  entryBtn.onclick=openModal;
  var hint=document.createElement("span");
  hint.style.cssText="align-self:center;color:var(--muted);font-weight:700";
  hint.textContent="每科 10 題挑戰精熟等級，答得好就升級！";
  row.appendChild(entryBtn);row.appendChild(hint);
  setup.appendChild(row);
  refreshEntry();
}

/* ── 試煉彈窗 ── */
var modal=null,body=null,run=null;
function ensureModal(){
  if(modal)return;
  modal=document.createElement("div");
  modal.className="trial-modal hidden";modal.id="masteryModal";
  modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");
  modal.setAttribute("aria-label","知識點精熟試煉");
  modal.innerHTML='<div class="trial-card"><div id="masteryBody"></div></div>';
  document.body.appendChild(modal);
  body=modal.querySelector("#masteryBody");
  modal.addEventListener("click",function(e){if(e.target===modal)closeModal()});
}
function closeModal(){if(modal)modal.classList.add("hidden");refreshEntry()}
function openModal(){ensureModal();modal.classList.remove("hidden");renderHome()}
function gradeNow(){
  var g=(typeof profile!=="undefined"&&profile.grade)||
    (typeof currentGrade!=="undefined"&&currentGrade)||3;
  return Math.min(6,Math.max(1,g));
}
function renderHome(){
  var g=gradeNow(),due=dueList();
  var rows=subjectsOf(g).map(function(s){
    var r=rec(g,s),isDue=r.lv>0&&r.due&&r.due<=Date.now();
    var stars="★★★".slice(0,r.lv)+"☆☆☆".slice(0,3-r.lv);
    return '<div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line,#e5e0d5)">'+
      '<b style="min-width:52px;font-size:18px">'+esc(s)+'</b>'+
      '<span style="white-space:nowrap" aria-label="等級 '+LV[r.lv]+'">'+stars+' '+LV[r.lv]+'</span>'+
      (isDue?'<span style="color:#c0392b;font-weight:900;white-space:nowrap">待複測</span>':
        r.due?'<span style="color:var(--muted);font-weight:700;white-space:nowrap">'+
          Math.max(1,Math.ceil((r.due-Date.now())/86400000))+' 天後複測</span>':"")+
      '<button type="button" class="btn solid" style="margin-left:auto;white-space:nowrap;padding:10px 16px" data-mastery-subj="'+esc(s)+'">'+
      (isDue?"開始複測":"挑戰 10 題")+'</button></div>';
  }).join("");
  body.innerHTML='<h3 style="margin-top:0">🏆 知識點精熟試煉</h3>'+
    '<p>'+g+' 年級每科一個知識點：未學 → 學習中 → 熟練 → 精通。'+
    '每次 10 題，答對 8 題以上升級；複測間隔 3／7／21 天，記得回來守住等級！</p>'+
    (due.length?'<p style="font-weight:900;color:#c0392b">有 '+due.length+' 個知識點到期複測，先挑戰它們吧。</p>':"")+
    rows+
    '<div class="trial-actions" style="margin-top:14px">'+
    '<button type="button" class="btn ghost" id="masteryClose">關閉</button></div>';
  body.querySelectorAll("[data-mastery-subj]").forEach(function(b){
    b.onclick=function(){startRun(g,b.getAttribute("data-mastery-subj"))};
  });
  body.querySelector("#masteryClose").onclick=closeModal;
}
function pickQuestions(g,s){
  var qs=[],seen={};
  if(s==="數學"){
    shuffle(poolFor(g,"數學")).forEach(function(q){
      if(qs.length>=5||seen[q.q])return;seen[q.q]=1;qs.push(finalizeBankQ(q,g));
    });
    while(qs.length<10)qs.push(mathQuestionUnique(g,2,seen));
  }else{
    shuffle((BANK[g]&&BANK[g][s])||[]).forEach(function(q){
      if(qs.length>=10||seen[q[0]])return;seen[q[0]]=1;
      qs.push(finalizeBankQ({q:q[0],opts:q[1],ans:q[2],ex:q[3],subj:s,diff:q[4]||2},g));
    });
  }
  return shuffle(qs).slice(0,10);
}
function startRun(g,s){
  run={g:g,s:s,qs:pickQuestions(g,s),idx:0,score:0,answered:false};
  if(!run.qs.length){body.innerHTML="<p>這個科目暫時沒有題目。</p>";return}
  showQ();
}
function showQ(){
  run.answered=false;
  var q=run.qs[run.idx],r=rec(run.g,run.s);
  body.innerHTML='<div class="trial-meta">'+run.g+' 年級・'+esc(run.s)+
    '精熟試煉（目前 '+LV[r.lv]+'）· 第 '+(run.idx+1)+' / '+run.qs.length+' 題</div>'+
    '<div class="trial-q">'+esc(q.q)+'</div>'+
    '<div class="trial-opts">'+q.opts.map(function(opt,i){
      return '<button type="button" class="opt" data-m-opt="'+i+'"><span class="k">'+
        "ABCD"[i]+'</span><span>'+esc(opt)+'</span></button>';
    }).join("")+'</div>'+
    '<div class="trial-fb" id="masteryFb" role="status"></div>'+
    '<div class="trial-actions"><button type="button" class="btn solid hidden" id="masteryNext">'+
    (run.idx===run.qs.length-1?"看試煉結果":"下一題")+'</button>'+
    '<button type="button" class="btn ghost" id="masteryQuit">先離開</button></div>';
  body.querySelector("#masteryQuit").onclick=function(){run=null;renderHome()};
  body.querySelectorAll("[data-m-opt]").forEach(function(b){
    b.onclick=function(){
      if(run.answered)return;run.answered=true;
      var i=+b.getAttribute("data-m-opt"),right=i===q.ans;
      if(right)run.score++;
      body.querySelectorAll("[data-m-opt]").forEach(function(o,j){
        o.disabled=true;
        if(j===q.ans)o.classList.add("right");
        else if(j===i)o.classList.add("wrong");
      });
      var fb=body.querySelector("#masteryFb");
      fb.className="trial-fb show "+(right?"good":"bad");
      fb.innerHTML="<b>"+(right?"答對了！":"正確答案是「"+esc(q.opts[q.ans])+"」。")+
        "</b> "+esc(q.ex||"");
      var next=body.querySelector("#masteryNext");
      next.classList.remove("hidden");next.focus();
      next.onclick=function(){
        if(run.idx<run.qs.length-1){run.idx++;showQ()}else finishRun();
      };
    };
  });
}
function finishRun(){
  var k=key(run.g,run.s),old=rec(run.g,run.s),lv=old.lv;
  if(run.score>=8)lv=Math.min(3,lv+1);
  else if(run.score>=5)lv=Math.max(1,lv);
  else lv=Math.max(1,lv-1);
  var due=Date.now()+DUE_DAYS[lv]*86400000;
  LS.mastery[k]={lv:lv,due:due,last:Date.now(),
    right:(old.right||0)+run.score,total:(old.total||0)+run.qs.length};
  if(window.award&&run.score>=8)award(20,5,lv>=3?1:0,"精熟試煉升級");
  var msg=lv>old.lv&&run.score>=8?"升級了！現在是「"+LV[lv]+"」🎉":
    lv>old.lv?"先從「"+LV[lv]+"」開始，練熟了再升級！":
    lv<old.lv?"這次先退到「"+LV[lv]+"」，複習一下再挑戰回來！":
    "守住「"+LV[lv]+"」等級！";
  body.innerHTML='<h3 style="margin-top:0">'+esc(run.s)+'試煉完成：答對 '+run.score+
    ' / '+run.qs.length+' 題</h3><p style="font-size:18px;font-weight:900">'+msg+'</p>'+
    '<p>'+DUE_DAYS[lv]+' 天後記得回來複測，守住精熟等級。已精通知識點：'+
    masteredCount()+' 個。</p>'+
    '<div class="trial-actions"><button type="button" class="btn solid" id="masteryBack">回精熟地圖</button>'+
    '<button type="button" class="btn ghost" id="masteryDone">關閉</button></div>';
  run=null;refreshEntry();
  body.querySelector("#masteryBack").onclick=renderHome;
  body.querySelector("#masteryDone").onclick=closeModal;
}
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",injectEntry);
else injectEntry();
})();
