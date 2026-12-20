"use strict";
/* ═══ 觸控描寫（原創實作，只參考玩法概念）═══ */
(function(){
function $(id){return document.getElementById(id)}

/* ── 觸控描寫 ── */
var TRACE={
  "注音":{age:"適合 4–7 歲",items:["ㄅ","ㄆ","ㄇ","ㄈ","ㄉ","ㄊ","ㄋ","ㄌ","ㄍ","ㄎ","ㄏ","ㄐ","ㄑ","ㄒ","ㄓ","ㄔ","ㄕ","ㄖ","ㄗ","ㄘ","ㄙ","ㄚ","ㄛ","ㄜ","ㄝ","ㄞ","ㄟ","ㄠ","ㄡ","ㄢ","ㄣ","ㄤ","ㄥ","ㄦ","ㄧ","ㄨ","ㄩ"]},
  "國字":{age:"適合 6–9 歲",items:["日","月","山","水","火","木","人","口","手","心","天","地","花","鳥","魚","馬","車","門","雨","雲"]},
  "數字":{age:"適合 4–7 歲",items:["0","1","2","3","4","5","6","7","8","9","10"]},
  "英文":{age:"適合 6–10 歲",items:"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")}
};
var LOWER="abcdefghijklmnopqrstuvwxyz".split(""),tCase="upper";
function tItems(){return (tKind==="英文"&&tCase==="lower")?LOWER:TRACE[tKind].items}
var tKind="注音",tIdx=0,tDone=0,drawing=false,last=null,hasInk=false;
var cv=$("traceCanvas");
function traceItem(){return tItems()[tIdx]}
/* ── 筆順：國字用 hanzi-writer 資料（30-stroke-data.js），其他用自繪路徑 ── */
var SHZ=window.__STROKE_HZ||{},SPATH=window.__STROKE_PATH||{};
var animId=0,animating=false,measurer=null;
function pathLen(d){
  try{
    if(!measurer){
      var svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
      svg.setAttribute("width","0");svg.setAttribute("height","0");
      svg.style.cssText="position:absolute;width:0;height:0;overflow:hidden;visibility:hidden";
      measurer=document.createElementNS("http://www.w3.org/2000/svg","path");
      svg.appendChild(measurer);document.body.appendChild(svg);
    }
    measurer.setAttribute("d",d);return measurer.getTotalLength()||1;
  }catch(e){return 100}
}
function polyLen(m){var L=0;for(var i=1;i<m.length;i++)L+=Math.hypot(m[i][0]-m[i-1][0],m[i][1]-m[i-1][1]);return L||1}
var cache={};
function strokesOf(ch){
  if(cache[ch])return cache[ch];
  var list=null;
  if(SHZ[ch])list=SHZ[ch].map(function(s){
    return {hz:true,o:new Path2D(s.o),m:s.m,clip:s.clip,len:polyLen(s.m),start:s.m[0]};
  });
  else if(SPATH[ch])list=SPATH[ch].map(function(d){
    var subs=d.split(/(?=M)/).map(function(x){return x.trim()}).filter(Boolean);
    var parts=subs.map(function(x){return {p:new Path2D(x),len:pathLen(x)}});
    var n=d.match(/-?[\d.]+/g);
    return {hz:false,parts:parts,subs:subs,d:d,whole:new Path2D(d),len:parts.reduce(function(t,x){return t+x.len},0),start:[+n[0],+n[1]]};
  });
  if(list)cache[ch]=list;
  return list;
}
function geo(){var W=cv.width;return {off:W*0.08,k:W*0.84/100}}
function setHz(ctx){var g=geo(),s=g.k*100/1024;ctx.setTransform(s,0,0,-s,g.off,g.off+900*s)}
function setPath(ctx){var g=geo();ctx.setTransform(g.k,0,0,g.k,g.off,g.off)}
function startPx(st){
  var g=geo();
  if(st.hz){var s=g.k*100/1024;return [g.off+st.start[0]*s,g.off+(900-st.start[1])*s]}
  return [g.off+st.start[0]*g.k,g.off+st.start[1]*g.k];
}
function fillHz(ctx,st){
  if(st.clip){ctx.save();ctx.beginPath();ctx.rect(st.clip[0],-300,st.clip[1]-st.clip[0],1500);ctx.clip();ctx.fill(st.o);ctx.restore()}
  else ctx.fill(st.o);
}
/* 畫一畫的前 t（0–1）部分 */
function drawStroke(ctx,st,t,color){
  ctx.save();
  if(st.hz){
    setHz(ctx);ctx.beginPath();
    if(st.clip){ctx.rect(st.clip[0],-300,st.clip[1]-st.clip[0],1500);ctx.clip()}
    ctx.clip(st.o);
    ctx.strokeStyle=color;ctx.lineWidth=170;ctx.lineCap="round";ctx.lineJoin="round";
    ctx.setLineDash([Math.max(0.01,st.len*t),st.len+400]);
    ctx.beginPath();ctx.moveTo(st.m[0][0],st.m[0][1]);
    for(var i=1;i<st.m.length;i++)ctx.lineTo(st.m[i][0],st.m[i][1]);
    ctx.stroke();
  }else{
    setPath(ctx);ctx.strokeStyle=color;ctx.lineWidth=9;ctx.lineCap="round";ctx.lineJoin="round";
    var left=st.len*t;
    st.parts.forEach(function(pt){
      if(left<=0)return;
      ctx.setLineDash([Math.max(0.01,Math.min(left,pt.len)),pt.len+50]);
      ctx.stroke(pt.p);left-=pt.len;
    });
  }
  ctx.restore();
}
/* 每一畫中線的像素座標（可能有好幾段） */
function strokePx(st){
  var g=geo();
  if(st.hz){var s=g.k*100/1024;return [st.m.map(function(p){return [g.off+p[0]*s,g.off+(900-p[1])*s]})]}
  return st.parts.map(function(pt,i){
    var d=st.parts.length>1?st.subs[i]:st.d,out=[];
    try{
      pathLen(d);var L=measurer.getTotalLength(),n=Math.max(6,Math.ceil(L/2));
      for(var j=0;j<=n;j++){var q=measurer.getPointAtLength(L*j/n);out.push([g.off+q.x*g.k,g.off+q.y*g.k])}
    }catch(e){}
    return out;
  }).filter(function(a){return a.length>1});
}
/* 細線＋箭頭：照著箭頭方向寫 */
function drawArrows(ctx,list){
  var W=cv.width,lw=Math.max(2,W*0.0065),ah=W*0.03;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  ctx.strokeStyle="#2b3a3a";ctx.fillStyle="#2b3a3a";ctx.lineWidth=lw;ctx.lineCap="round";ctx.lineJoin="round";ctx.setLineDash([]);
  list.forEach(function(st){
    strokePx(st).forEach(function(pts){
      var tot=0;for(var z=1;z<pts.length;z++)tot+=Math.hypot(pts[z][0]-pts[z-1][0],pts[z][1]-pts[z-1][1]);
      if(tot<ah*1.4){ctx.beginPath();ctx.arc(pts[0][0],pts[0][1],lw*1.6,0,Math.PI*2);ctx.fill();return}
      /* 頭尾相接（0、8、b 的圓）：線停在約 88%，箭頭才看得到 */
      if(pts.length>8&&Math.hypot(pts[0][0]-pts[pts.length-1][0],pts[0][1]-pts[pts.length-1][1])<ah*1.6)pts=pts.slice(0,Math.round(pts.length*0.88));
      /* 箭頭方向：從終點往回找約一個箭頭長的點 */
      var e=pts[pts.length-1],k=pts.length-2,acc=0;
      while(k>0&&acc<ah*0.9){acc+=Math.hypot(pts[k+1][0]-pts[k][0],pts[k+1][1]-pts[k][1]);k--}
      var b=pts[Math.max(0,k)],ang=Math.atan2(e[1]-b[1],e[0]-b[0]);
      var tip=[e[0],e[1]],base=[e[0]-Math.cos(ang)*ah*0.8,e[1]-Math.sin(ang)*ah*0.8];
      ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
      for(var i=1;i<pts.length;i++){
        var q=pts[i];
        if(i===pts.length-1)q=base;
        ctx.lineTo(q[0],q[1]);
      }
      ctx.stroke();
      ctx.beginPath();ctx.moveTo(tip[0],tip[1]);
      ctx.lineTo(tip[0]-Math.cos(ang-0.45)*ah,tip[1]-Math.sin(ang-0.45)*ah);
      ctx.lineTo(base[0]+Math.cos(ang)*ah*0.15,base[1]+Math.sin(ang)*ah*0.15);
      ctx.lineTo(tip[0]-Math.cos(ang+0.45)*ah,tip[1]-Math.sin(ang+0.45)*ah);
      ctx.closePath();ctx.fill();
    });
  });
  ctx.restore();
}
function drawNumbers(ctx,list){
  drawArrows(ctx,list);
  var W=cv.width,r=Math.round(W*0.026);
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  var placed=[],D=r*2.15;
  list.forEach(function(st,i){
    var p0=startPx(st),p=p0;
    /* 起點太近就往旁邊挪，數字不疊在一起 */
    var cands=[[0,0]];
    [1,1.8].forEach(function(m){[[0,-1],[-1,0],[1,0],[0,1],[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]].forEach(function(d){cands.push([d[0]*D*m,d[1]*D*m])})});
    for(var c=0;c<cands.length;c++){
      var q=[p0[0]+cands[c][0],p0[1]+cands[c][1]];
      if(q[0]<r||q[1]<r||q[0]>W-r||q[1]>W-r)continue;
      if(placed.every(function(o){return Math.hypot(o[0]-q[0],o[1]-q[1])>=D})){p=q;break}
    }
    placed.push(p);
    if(p!==p0){ctx.strokeStyle="rgba(31,43,43,.5)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p0[0],p0[1]);ctx.lineTo(p[0],p[1]);ctx.stroke();
      ctx.beginPath();ctx.arc(p0[0],p0[1],3,0,Math.PI*2);ctx.fillStyle="rgba(31,43,43,.75)";ctx.fill()}
    ctx.beginPath();ctx.arc(p[0],p[1],r,0,Math.PI*2);
    ctx.fillStyle="#1f2b2b";ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle="#fff";ctx.font="900 "+Math.round(r*1.15)+"px system-ui,sans-serif";
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(String(i+1),p[0],p[1]+1);
  });
  ctx.restore();
}
function drawBase(withNumbers){
  var ctx=cv.getContext("2d"),W=cv.width,H=cv.height;
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle="#fffdf6";ctx.fillRect(0,0,W,H);
  ctx.strokeStyle="#cfe6e2";ctx.lineWidth=2;ctx.setLineDash([8,8]);
  ctx.beginPath();ctx.moveTo(W/2,0);ctx.lineTo(W/2,H);ctx.moveTo(0,H/2);ctx.lineTo(W,H/2);ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle="#e3efe9";ctx.strokeRect(W*0.08,H*0.08,W*0.84,H*0.84);
  var list=strokesOf(traceItem()),guide="#d5ebe3";
  if(list){
    ctx.save();
    list.forEach(function(st){
      if(st.hz){setHz(ctx);ctx.fillStyle=guide;fillHz(ctx,st)}
      else{setPath(ctx);ctx.strokeStyle=guide;ctx.lineWidth=9;ctx.lineCap="round";ctx.lineJoin="round";ctx.stroke(st.whole)}
    });
    ctx.restore();
    if(withNumbers)drawNumbers(ctx,list);
  }else{
    ctx.fillStyle=guide;
    ctx.font="900 "+Math.round(H*0.72)+"px 'DFKai-SB','BiauKai','KaiTi','標楷體',serif";
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText(traceItem(),W/2,H/2+4);
  }
  return list;
}
function drawGuide(){
  if(!cv)return;
  animId++;animating=false;
  var b=$("traceOrder");if(b)b.classList.remove("on");
  drawBase(true);
  hasInk=false;
}
/* 看筆順：一畫一畫慢慢畫出來 */
function playOrder(){
  if(!cv)return;
  if(animating){drawGuide();return}
  var list=strokesOf(traceItem());if(!list)return;
  drawGuide();
  var my=++animId;animating=true;
  var b=$("traceOrder");if(b)b.classList.add("on");
  var ctx=cv.getContext("2d"),i=0,t0=0;
  var msg=$("traceMsg");if(msg)msg.textContent="仔細看：「"+traceItem()+"」共 "+list.length+" 畫，照著數字順序寫。";
  drawBase(false);
  function dur(st){return Math.min(1100,Math.max(420,(st.hz?st.len/1024:st.len/100)*900))}
  function frame(ts){
    if(my!==animId)return;
    if(!t0)t0=ts;
    var st=list[i],t=Math.min(1,(ts-t0)/dur(st));
    drawStroke(ctx,st,t,"#e0702e");
    if(t>=1){
      i++;t0=0;
      if(i>=list.length){
        setTimeout(function(){
          if(my!==animId)return;
          drawNumbers(ctx,list);
          setTimeout(function(){if(my===animId){drawGuide();if(msg)msg.textContent="換你了！從 1 號開始，一畫一畫描描看。"}},1400);
        },250);
        return;
      }
      setTimeout(function(){if(my===animId)requestAnimationFrame(frame)},180);
      return;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function traceUI(){
  var box=$("traceKinds");if(!box)return;
  box.innerHTML='<span class="lab">種類</span>'+Object.keys(TRACE).map(function(k){
    return '<button type="button" class="pill'+(k===tKind?" on":"")+'" data-trace-kind="'+k+'">'+k+'</button>';
  }).join("");
  var sl=strokesOf(traceItem());
  var cs=tKind==="英文"?'<span class="trace-case" role="group" aria-label="大小寫">'
    +'<button type="button" class="pill'+(tCase==="upper"?" on":"")+'" data-trace-case="upper">大寫 A</button>'
    +'<button type="button" class="pill'+(tCase==="lower"?" on":"")+'" data-trace-case="lower">小寫 a</button></span>':"";
  $("traceNow").innerHTML='<span class="trace-title">描寫：'+traceItem()+(sl?"・共 "+sl.length+" 畫":"")+"</span>"+cs;
  $("traceCount").textContent=TRACE[tKind].age+"・第 "+(tIdx+1)+" / "+tItems().length+" 個・已完成 "+tDone+" 個 ⭐";
}
function traceGo(d){
  var n=tItems().length;
  tIdx=(tIdx+d+n)%n;drawGuide();traceUI();
}
if(cv){
  var kinds=$("traceKinds");
  $("traceNow").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-trace-case]");if(!b)return;
    if(tCase!==b.dataset.traceCase){tCase=b.dataset.traceCase;tIdx=0;drawGuide();traceUI()}
  });
  kinds.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-trace-kind]");if(!b)return;
    tKind=b.dataset.traceKind;tIdx=0;drawGuide();traceUI();
  });
  function pos(e){
    var r=cv.getBoundingClientRect();
    return {x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height};
  }
  cv.addEventListener("pointerdown",function(e){if(animating)drawGuide();drawing=true;last=pos(e);cv.setPointerCapture(e.pointerId);e.preventDefault()});
  cv.addEventListener("pointermove",function(e){
    if(!drawing)return;
    var p=pos(e),ctx=cv.getContext("2d");
    ctx.strokeStyle="#1f7a66";ctx.lineWidth=13;ctx.lineCap="round";ctx.lineJoin="round";
    ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();
    last=p;hasInk=true;e.preventDefault();
  });
  ["pointerup","pointercancel"].forEach(function(ev){cv.addEventListener(ev,function(){drawing=false})});
  $("traceClear").addEventListener("click",drawGuide);
  var ob=$("traceOrder");if(ob)ob.addEventListener("click",playOrder);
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
