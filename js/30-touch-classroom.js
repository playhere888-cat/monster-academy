"use strict";
/* ═══ 觸控描寫 + 課室小幫手（原創實作，只參考玩法概念）═══ */
(function(){
function $(id){return document.getElementById(id)}

/* ── 觸控描寫 ── */
var TRACE={
  "注音":{age:"適合 4–7 歲",items:["ㄅ","ㄆ","ㄇ","ㄈ","ㄉ","ㄊ","ㄋ","ㄌ","ㄍ","ㄎ","ㄏ","ㄐ","ㄑ","ㄒ","ㄓ","ㄔ","ㄕ","ㄖ","ㄗ","ㄘ","ㄙ","ㄚ","ㄛ","ㄜ","ㄝ","ㄞ","ㄟ","ㄠ","ㄡ","ㄢ","ㄣ","ㄤ","ㄥ","ㄦ","ㄧ","ㄨ","ㄩ"]},
  "國字":{age:"適合 6–9 歲",items:["日","月","山","水","火","木","人","口","手","心","天","地","花","鳥","魚","馬","車","門","雨","雲"]},
  "數字":{age:"適合 4–7 歲",items:["0","1","2","3","4","5","6","7","8","9","10"]},
  "英文":{age:"適合 6–10 歲",items:["A","B","C","D","E","F","G","H","a","b","c","d","e","f","g","h"]}
};
var tKind="注音",tIdx=0,tDone=0,drawing=false,last=null,hasInk=false;
var cv=$("traceCanvas");
function traceItem(){return TRACE[tKind].items[tIdx]}
function drawGuide(){
  if(!cv)return;
  var ctx=cv.getContext("2d"),W=cv.width,H=cv.height;
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle="#fffdf6";ctx.fillRect(0,0,W,H);
  ctx.strokeStyle="#cfe6e2";ctx.lineWidth=2;ctx.setLineDash([8,8]);
  ctx.beginPath();ctx.moveTo(W/2,0);ctx.lineTo(W/2,H);ctx.moveTo(0,H/2);ctx.lineTo(W,H/2);ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle="#e3efe9";ctx.strokeRect(W*0.08,H*0.08,W*0.84,H*0.84);
  ctx.fillStyle="rgba(46,139,116,.16)";
  ctx.font="900 "+Math.round(H*0.72)+"px 'DFKai-SB','BiauKai','KaiTi','標楷體',serif";
  ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillText(traceItem(),W/2,H/2+4);
  hasInk=false;
}
function traceUI(){
  var box=$("traceKinds");if(!box)return;
  box.innerHTML=Object.keys(TRACE).map(function(k){
    return '<button type="button" class="chip'+(k===tKind?" on":"")+'" data-trace-kind="'+k+'">'+k+'</button>';
  }).join("");
  $("traceNow").textContent="描寫："+traceItem()+"（"+TRACE[tKind].age+"）";
  $("traceCount").textContent="第 "+(tIdx+1)+" / "+TRACE[tKind].items.length+" 個・已完成 "+tDone+" 個 ⭐";
}
function traceGo(d){
  var n=TRACE[tKind].items.length;
  tIdx=(tIdx+d+n)%n;drawGuide();traceUI();
}
if(cv){
  var kinds=$("traceKinds");
  kinds.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-trace-kind]");if(!b)return;
    tKind=b.dataset.traceKind;tIdx=0;drawGuide();traceUI();
  });
  function pos(e){
    var r=cv.getBoundingClientRect();
    return {x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height};
  }
  cv.addEventListener("pointerdown",function(e){drawing=true;last=pos(e);cv.setPointerCapture(e.pointerId);e.preventDefault()});
  cv.addEventListener("pointermove",function(e){
    if(!drawing)return;
    var p=pos(e),ctx=cv.getContext("2d");
    ctx.strokeStyle="#1f7a66";ctx.lineWidth=13;ctx.lineCap="round";ctx.lineJoin="round";
    ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();
    last=p;hasInk=true;e.preventDefault();
  });
  ["pointerup","pointercancel"].forEach(function(ev){cv.addEventListener(ev,function(){drawing=false})});
  $("traceClear").addEventListener("click",drawGuide);
  $("tracePrev").addEventListener("click",function(){traceGo(-1)});
  $("traceNext").addEventListener("click",function(){traceGo(1)});
  $("traceDone").addEventListener("click",function(){
    if(!hasInk){$("traceMsg").textContent="先用手指沿著淡淡的字描一遍，再按完成喔！";return}
    tDone++;$("traceMsg").textContent="太棒了！「"+traceItem()+"」描好了 ⭐ 接著練下一個吧！";
    traceGo(1);
  });
  $("traceSpeak").addEventListener("click",function(){
    try{
      var u=new SpeechSynthesisUtterance(traceItem());
      u.lang=(tKind==="英文")?"en-US":"zh-TW";u.rate=0.8;
      speechSynthesis.cancel();speechSynthesis.speak(u);
    }catch(err){$("traceMsg").textContent="這台裝置不支援唸讀，請家長唸給孩子聽。"}
  });
  drawGuide();traceUI();
}

/* ── 課室小幫手：抽籤 / 轉盤 / 計時（名單只存這台裝置）── */
var LS_KEY="monster-academy-classroom-v1",drawn=[];
function names(){
  return ($("classNames").value||"").split(/\n+/).map(function(s){return s.trim()}).filter(Boolean).slice(0,60);
}
function saveNames(){try{localStorage.setItem(LS_KEY,$("classNames").value)}catch(e){}}
if($("classNames")){
  try{$("classNames").value=localStorage.getItem(LS_KEY)||""}catch(e){}
  $("classNames").addEventListener("input",function(){saveNames();drawn=[];classMsg("名單已更新，抽過的紀錄重新開始。")});
  $("classQuick").addEventListener("click",function(){
    var a=parseInt($("classFrom").value,10),b=parseInt($("classTo").value,10);
    if(!(a>=1&&b>=a&&b-a<100)){classMsg("請輸入正確號碼範圍，例如 1 到 30。");return}
    var out=[];for(var i=a;i<=b;i++)out.push(i+" 號");
    $("classNames").value=out.join("\n");saveNames();drawn=[];
    classMsg("已產生 "+out.length+" 個號碼，可以開始抽了！");
  });
  $("classDraw").addEventListener("click",function(){
    var all=names();if(!all.length){classMsg("先輸入名單或產生號碼喔！");return}
    var pool=all.filter(function(n){return drawn.indexOf(n)<0});
    if(!pool.length){drawn=[];pool=all;classMsg("全班都抽過了，重新開始一輪！")}
    var pick=pool[Math.floor(Math.random()*pool.length)];
    drawn.push(pick);
    $("classResult").textContent="🎉 "+pick;
    classMsg("已抽 "+drawn.length+" / "+all.length+"，抽過的不會重複。");
  });
  $("classWheel").addEventListener("click",function(){
    var all=names();if(!all.length){classMsg("先輸入名單或產生號碼喔！");return}
    var ticks=0,total=18+Math.floor(Math.random()*10);
    var btn=$("classWheel");btn.disabled=true;
    var iv=setInterval(function(){
      $("classResult").textContent="🌀 "+all[Math.floor(Math.random()*all.length)];
      if(++ticks>=total){
        clearInterval(iv);btn.disabled=false;
        var pick=all[Math.floor(Math.random()*all.length)];
        $("classResult").textContent="🎡 "+pick;
        classMsg("轉盤停在「"+pick+"」！");
      }
    },90);
  });
}
function classMsg(t){var el=$("classMsg");if(el)el.textContent=t}

/* 倒數計時 */
var timerIv=null,timerLeft=0;
function timerShow(){
  var m=Math.floor(timerLeft/60),s=timerLeft%60;
  $("classTimer").textContent=(m<10?"0":"")+m+":"+(s<10?"0":"")+s;
}
if($("classTimer")){
  document.querySelectorAll("[data-timer-min]").forEach(function(b){
    b.addEventListener("click",function(){
      clearInterval(timerIv);timerLeft=parseInt(b.dataset.timerMin,10)*60;timerShow();
      classMsg("計時 "+b.dataset.timerMin+" 分鐘，按開始！");
    });
  });
  $("timerStart").addEventListener("click",function(){
    if(timerLeft<=0){classMsg("先選一個時間（1／3／5／10 分鐘）。");return}
    clearInterval(timerIv);
    timerIv=setInterval(function(){
      timerLeft--;timerShow();
      if(timerLeft<=0){
        clearInterval(timerIv);
        $("classResult").textContent="⏰ 時間到！";
        classMsg("時間到，大家把手放下來休息一下。");
        try{
          var AC=window.AudioContext||window.webkitAudioContext;
          if(AC){var ac=new AC(),o=ac.createOscillator(),g=ac.createGain();
            o.frequency.value=880;o.connect(g);g.connect(ac.destination);
            g.gain.setValueAtTime(0.15,ac.currentTime);
            o.start();o.stop(ac.currentTime+0.6);}
        }catch(e){}
      }
    },1000);
  });
  $("timerStop").addEventListener("click",function(){clearInterval(timerIv);classMsg("計時暫停。")});
  timerShow();
}
})();
