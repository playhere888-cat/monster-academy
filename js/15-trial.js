"use strict";
/* ═══ P0：訪客試玩 3 題／先逛逛，玩完引導建檔（名字可後填）═══ */
var trialGrade=3,trialQs=[],trialIdx=0,trialScore=0,trialAnswered=false;
function trialPickQuestions(g){
  var subs=shuffle(mixSubjects(g)),out=[],seen={};
  subs.forEach(function(subj){
    if(out.length>=3)return;
    var bank=shuffle((BANK[g]&&BANK[g][subj])||[]);
    for(var i=0;i<bank.length;i++){
      if(seen[bank[i][0]])continue;seen[bank[i][0]]=1;
      out.push(finalizeBankQ({q:bank[i][0],opts:bank[i][1],ans:bank[i][2],ex:bank[i][3],subj:subj},g));
      break;
    }
  });
  while(out.length<3){
    var mq=mathQuestion(g,2);
    if(seen[mq.q])continue;seen[mq.q]=1;out.push(mq);
  }
  return shuffle(out);
}
function trialRenderSetup(){
  var grades=[1,2,3,4,5,6].map(function(g){
    return '<button type="button" data-trial-grade="'+g+'"'+(g===trialGrade?' class="on" aria-pressed="true"':' aria-pressed="false"')+'>'+g+' 年級</button>';
  }).join("");
  $("trialBody").innerHTML=
    '<h3 id="trialTitle">先試玩 3 題</h3>'+
    '<p>不用建檔、不用填名字。選一個年級，馬上玩 3 題看看，喜歡再建檔保存進度。</p>'+
    '<div class="trial-grades" aria-label="試玩年級">'+grades+'</div>'+
    '<div class="trial-actions">'+
    '<button class="btn solid" id="trialStart" type="button">開始試玩</button>'+
    '<button class="btn ghost" id="trialClose" type="button">先不用</button></div>';
  $("trialBody").querySelectorAll("[data-trial-grade]").forEach(function(b){
    b.onclick=function(){trialGrade=+b.getAttribute("data-trial-grade");trialRenderSetup()};
  });
  $("trialStart").onclick=function(){
    trialQs=trialPickQuestions(trialGrade);trialIdx=0;trialScore=0;trialShowQ();
  };
  $("trialClose").onclick=function(){$("trialModal").classList.add("hidden")};
}
function trialShowQ(){
  trialAnswered=false;
  var q=trialQs[trialIdx];
  $("trialBody").innerHTML=
    '<div class="trial-meta">'+trialGrade+' 年級試玩 · 第 '+(trialIdx+1)+' / 3 題 · '+esc(q.subj)+'</div>'+
    '<div class="trial-q">'+esc(q.q)+'</div>'+
    '<div class="trial-opts">'+q.opts.map(function(opt,i){
      return '<button type="button" class="opt" data-trial-opt="'+i+'"><span class="k">'+"ABCD"[i]+'</span><span>'+esc(opt)+'</span></button>';
    }).join("")+'</div>'+
    '<div class="trial-fb" id="trialFb" role="status"></div>'+
    '<div class="trial-actions"><button class="btn solid hidden" id="trialNext" type="button">'+
    (trialIdx===2?"看試玩結果":"下一題")+'</button></div>';
  $("trialBody").querySelectorAll("[data-trial-opt]").forEach(function(b){
    b.onclick=function(){
      if(trialAnswered)return;trialAnswered=true;
      var i=+b.getAttribute("data-trial-opt"),right=i===q.ans;
      if(right)trialScore++;
      $("trialBody").querySelectorAll("[data-trial-opt]").forEach(function(o,j){
        o.disabled=true;
        if(j===q.ans)o.classList.add("right");
        else if(j===i)o.classList.add("wrong");
      });
      var fb=$("trialFb");
      fb.className="trial-fb show "+(right?"good":"bad");
      fb.innerHTML="<b>"+(right?"答對了，好棒！":"差一點，正確答案是「"+esc(q.opts[q.ans])+"」。")+"</b> "+esc(q.ex);
      var next=$("trialNext");next.classList.remove("hidden");next.focus();
      next.onclick=function(){
        if(trialIdx<2){trialIdx++;trialShowQ()}else trialShowResult();
      };
    };
  });
}
function trialShowResult(){
  var msg=trialScore===3?"3 題全對，太厲害了！":trialScore>=1?"答對 "+trialScore+" 題，玩得不錯！":"沒關係，建檔後小怪獸會陪你慢慢練。";
  $("trialBody").innerHTML=
    '<h3 id="trialTitle">'+msg+'</h3>'+
    '<p>建檔後可以保存星星、錯題和怪獸進化，名字之後再填也可以。也可以先逛逛其他功能。</p>'+
    '<div class="trial-actions">'+
    '<button class="btn solid" id="trialJoin" type="button">建檔保存進度</button>'+
    '<button class="btn solid-o" id="trialAgain" type="button">再試玩 3 題</button>'+
    '<button class="btn ghost" id="trialBrowse" type="button">先逛逛</button></div>';
  $("trialJoin").onclick=function(){
    $("trialModal").classList.add("hidden");
    gateSel.grade=trialGrade;
    openGate();
    gateSel.grade=trialGrade;buildGate();buildVersionSelects();gateCheck();
  };
  $("trialAgain").onclick=function(){
    trialQs=trialPickQuestions(trialGrade);trialIdx=0;trialScore=0;trialShowQ();
  };
  $("trialBrowse").onclick=function(){
    $("trialModal").classList.add("hidden");guestBrowse(trialGrade);
  };
}
function openTrial(){
  trialGrade=(typeof gateSel!=="undefined"&&gateSel.grade)||currentGrade||3;
  trialRenderSetup();
  $("trialModal").classList.remove("hidden");
  var start=$("trialStart");if(start)start.focus();
}
function guestBrowse(g){
  if(profile.pet){ /* 已建檔者只是關閉建檔畫面，不進訪客模式 */
    $("gate").classList.add("hidden");document.body.classList.remove("gate-open");return;
  }
  $("gate").classList.add("hidden");
  document.body.classList.remove("gate-open");
  syncAllGrades(g||gateSel.grade||currentGrade||3);
  $("heroSmall").textContent="訪客模式 · "+currentGrade+" 年級 · 先逛逛看";
  $("guestBar").classList.remove("hidden");
  window.scrollTo({top:0,behavior:"smooth"});
  toast("訪客模式：先逛逛，喜歡再點下方建檔保存進度");
}


$("guestBarTrial").addEventListener("click",openTrial);

$("gateStart").addEventListener("click",function(){$("guestBar").classList.add("hidden")});
$("trialModal").addEventListener("click",function(e){
  if(e.target===this)this.classList.add("hidden");
});
document.addEventListener("keydown",function(e){
  if(e.key==="Escape"&&!$("trialModal").classList.contains("hidden"))$("trialModal").classList.add("hidden");
});

/* ═══ P0：家長密碼重置成人驗證（兩位數乘法）═══ */
var adultVerifyAns=null,adultResetArmed=false;
function newAdultVerify(){
  var a=12+Math.floor(Math.random()*78);      /* 12–89 */
  var b=11+Math.floor(Math.random()*89);      /* 11–99 */
  adultVerifyAns=a*b;
  var q=$("adultVerifyQ");if(q)q.textContent=a+" × "+b;
  var input=$("adultVerifyInput");if(input)input.value="";
  adultResetArmed=false;
  var btn=$("parentResetCode");if(btn)btn.textContent="重置家長密碼";
}
$("adultVerifyNew").addEventListener("click",function(){
  newAdultVerify();
  $("adminLockMsg").textContent="已換一題，請家長本人計算後再重置。";
  $("adultVerifyInput").focus();
});
$("parentForgotToggle").onclick=function(){
  $("parentForgotZone").classList.toggle("hidden");
  if(!$("parentForgotZone").classList.contains("hidden"))newAdultVerify();
};
$("parentResetCode").onclick=function(){
  var val=parseInt($("adultVerifyInput").value.trim(),10);
  if(!adultResetArmed){
    if(adultVerifyAns===null||val!==adultVerifyAns){
      $("adminLockMsg").textContent="成人驗證答案不正確，請家長本人計算 "+$("adultVerifyQ").textContent+" 後再重置。學習進度不會被刪除。";
      newAdultVerify();
      $("adultVerifyInput").focus();
      return;
    }
    adultResetArmed=true;
    this.textContent="驗證通過，確定重置？再點一次（不刪學習進度）";
    $("adminLockMsg").textContent="成人驗證通過。重置只會清除家長密碼，學習進度、星星、錯題和獎勵紀錄都保留。確定請再點一次。";
    return;
  }
  adultResetArmed=false;
  this.textContent="重置家長密碼";
  clearParentPassword();
  $("parentForgotZone").classList.add("hidden");
  $("adminLockMsg").textContent="家長密碼已重置，學習進度完整保留。請設定一組新家長密碼。";
  renderAdminLock();
  newAdultVerify();
  $("parentSetupCode").focus();
};
newAdultVerify();
