"use strict";
/* ═══ 觸控描寫（原創實作，只參考玩法概念）═══ */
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
      u.lang=(tKind==="英文")?"en-US":"zh-TW";u.rate=window.speechRate?window.speechRate(u.lang):0.9;
      speechSynthesis.cancel();speechSynthesis.speak(u);
    }catch(err){$("traceMsg").textContent="這台裝置不支援唸讀，請家長唸給孩子聽。"}
  });
  drawGuide();traceUI();
}

})();
