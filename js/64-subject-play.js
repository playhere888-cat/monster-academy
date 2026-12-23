"use strict";
/* ═══ 科目專屬玩法（2026-12-21）═══
   題型樂園多一個「科目玩法」分頁（跨整排的第 5 格，不改原本 4 個分頁），每科一種自己的玩法：
   - 數學：拖拉數線、分數披薩（3 年級起）、積木點數，用手操作算出答案（出題器生成，不靠題庫文字）。
   - 國語：成語接龍（44b 號檔 IDIOM_TERM 的成語與意思）、部首拼字（同一個部件配不同部首）。
   - 自然（1–2 年級是生活）：分類籃，把東西放進對的籃子；分類清單依微課程單元整理。
   - 社會：時間軸排序，把事件依先後排好，檢查後顯示年代。
   - 英文：聽音拼字，聽單字（listenPool 的英文單字）用字母方塊拼出來。
   作答沿用題型樂園的 #typeFeedback／#typeNext，26 號檔會自動跳下一題；答錯照常進錯題本
   （記成四選一題，錯題本重練時能用）。不新增存檔欄位。 */
(function(){
var tabs=document.getElementById("typeTabs"),box=document.getElementById("typePlay");
if(!tabs||!box||typeof newTypeQuestion!=="function"||typeof recordAnswer!=="function")return;

/* ── 樣式 ── */
var st=document.createElement("style");
st.textContent=
  "#typeTabs .type-tab.sp-tab{grid-column:1/-1;border-style:dashed}"+
  "#typeTabs .type-tab.sp-tab.on{border-style:solid}"+
  "#typeTabs .type-tab.sp-tab>span{flex-direction:row;justify-content:center;gap:8px;white-space:normal}"+
  ".sp-subjs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}"+
  ".sp-subjs .pill{padding:8px 16px;font-size:16px;min-height:44px}"+
  ".sp-kind{display:inline-block;background:#fdf0e7;color:#a5501f;border-radius:999px;padding:3px 12px;font-size:14px;font-weight:900;margin-bottom:6px}"+
  ".sp-board{margin:6px 0 4px}"+
  /* 數線 */
  ".sp-line{position:relative;height:96px;margin:6px 14px 8px;touch-action:none;cursor:pointer;user-select:none;-webkit-user-select:none}"+
  ".sp-line .tr{position:absolute;left:0;right:0;top:44px;height:6px;border-radius:3px;background:#3f7bab}"+
  ".sp-line .tk{position:absolute;top:38px;width:2px;height:18px;margin-left:-1px;background:#3f7bab}"+
  ".sp-line .tk.mj{top:32px;height:30px;width:3px;margin-left:-1.5px}"+
  ".sp-line .lb{position:absolute;top:66px;transform:translateX(-50%);font-weight:900;font-size:15px;color:#2b4f6e;white-space:nowrap}"+
  ".sp-line .mk{position:absolute;top:0;width:40px;margin-left:-20px;text-align:center;font-size:26px;line-height:30px;color:#c85a32;transition:left .12s}"+
  ".sp-line .mk::after{content:'';display:block;width:4px;height:14px;margin:-2px auto 0;background:#c85a32;border-radius:2px}"+
  ".sp-line.ok .mk{color:#1f7a66}.sp-line.ok .mk::after{background:#1f7a66}"+
  ".sp-line .ans{position:absolute;top:0;width:40px;margin-left:-20px;text-align:center;font-size:24px;color:#1f7a66}"+
  ".sp-nudge{display:flex;align-items:center;justify-content:center;gap:12px;font-weight:900;font-size:18px;margin:4px 0 10px}"+
  ".sp-nudge span{white-space:nowrap}.sp-nudge button{flex:none;width:58px;min-width:0;min-height:48px;padding:0;font-size:20px}"+
  /* 披薩 */
  ".sp-pizza{display:block;width:min(240px,70vw);height:auto;margin:4px auto 6px}"+
  ".sp-pizza path{fill:#fff3d6;stroke:#c4861f;stroke-width:2.5;cursor:pointer}"+
  ".sp-pizza path.on{fill:#e8912d}"+
  ".sp-pizza path:focus{outline:none;stroke:#1f7a66;stroke-width:4}"+
  ".sp-count{text-align:center;font-weight:900;font-size:18px;margin:2px 0 8px}"+
  /* 積木 */
  ".sp-blocks{display:grid;gap:10px;margin:4px 0 8px}"+
  ".sp-col{border:2px solid #d7ecec;border-radius:16px;background:#fff;padding:8px 10px;display:flex;align-items:center;gap:10px}"+
  ".sp-col .nm{min-width:3.6em;font-weight:900;font-size:17px}"+
  ".sp-col .vis{flex:1;display:flex;flex-wrap:wrap;gap:3px;align-items:flex-end;min-height:30px}"+
  ".sp-col .vis i{display:block;background:#3f7bab;border-radius:2px}"+
  ".sp-col .vis i.b0{width:26px;height:26px;background:#2f6690}"+
  ".sp-col .vis i.b1{width:7px;height:26px;background:#3f7bab}"+
  ".sp-col .vis i.b2{width:8px;height:8px;background:#6d9ec7}"+
  ".sp-col .vis i.b3{width:5px;height:5px;background:#9cc0dd}"+
  ".sp-col .ct{min-width:1.6em;text-align:center;font-weight:900;font-size:20px}"+
  ".sp-col button{min-width:44px;min-height:44px;font-size:20px;padding:0}"+
  ".sp-sum{text-align:center;font-weight:900;font-size:19px;margin:4px 0 8px}"+
  /* 選項類（接龍、部首） */
  ".sp-big{text-align:center;font-size:clamp(28px,8vw,40px);font-weight:900;letter-spacing:.08em;margin:4px 0}"+
  ".sp-mean{text-align:center;color:var(--muted,#7a7568);font-weight:700;margin:0 0 10px}"+
  ".sp-chain{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:0 0 10px}"+
  ".sp-chain span{background:#eef7f2;border-radius:10px;padding:3px 8px;font-weight:800;font-size:14px}"+
  "#spOpts.opts .opt{font-size:20px}"+
  ".sp-rad .opt{font-size:30px!important;padding:12px}"+
  /* 分類籃、時間軸 */
  ".sp-items{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:4px 0 12px;min-height:48px}"+
  ".sp-item{border:2.5px solid #e5e0d5;background:#fff;border-radius:14px;padding:9px 14px;font-weight:800;font-size:17px;"+
  "cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;min-height:46px}"+
  ".sp-item.sel{border-color:#e8912d;background:#fdf0e7;box-shadow:0 0 0 3px #f6c99b}"+
  ".sp-item.bad{border-color:#c85a32;background:#ffedd9}"+
  ".sp-item.good{border-color:#1f7a66;background:#dcf3e4}"+
  ".sp-item.ghost{position:fixed;z-index:9999;pointer-events:none;opacity:.9;box-shadow:0 6px 18px rgba(0,0,0,.2)}"+
  ".sp-bins{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px}"+
  ".sp-bin{border:2.5px dashed #c4861f;border-radius:18px;background:#fff8ea;padding:8px;min-height:110px;cursor:pointer}"+
  ".sp-bin.hot{background:#fdeccc;border-style:solid}"+
  ".sp-bin h5{margin:0 0 6px;font-size:17px;text-align:center;color:#8a5a12}"+
  ".sp-bin .sp-item{display:block;width:100%;margin:4px 0;padding:6px 8px;font-size:15px;min-height:40px}"+
  ".sp-tl{display:grid;gap:8px;margin:4px 0 12px}"+
  ".sp-slot{display:flex;align-items:center;gap:10px;border:2.5px dashed #b0506f;border-radius:16px;background:#fdf2f6;min-height:52px;padding:6px 10px;cursor:pointer}"+
  ".sp-slot .no{flex:none;width:30px;height:30px;border-radius:50%;background:#b0506f;color:#fff;display:grid;place-items:center;font-weight:900}"+
  ".sp-slot .sp-item{flex:1;margin:0}"+
  ".sp-slot .yr{flex:none;font-weight:900;color:#7d3651;font-size:14px}"+
  /* 拼字 */
  ".sp-play{display:flex;justify-content:center;margin:2px 0 8px}"+
  ".sp-slots{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:6px 0 12px}"+
  ".sp-slots button{width:44px;height:52px;border:2.5px solid #c9653d;border-radius:12px;background:#fff;font-size:26px;font-weight:900;padding:0;text-transform:lowercase}"+
  ".sp-slots button:empty{border-style:dashed;background:#fff4ee}"+
  ".sp-tiles{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:0 0 12px}"+
  ".sp-tiles button{width:48px;height:52px;border:2.5px solid #e5e0d5;border-radius:12px;background:#fff;font-size:26px;font-weight:900;padding:0}"+
  ".sp-tiles button:disabled{opacity:.25}"+
  "@media(max-width:360px){.sp-slots button{width:38px;height:46px;font-size:22px}.sp-tiles button{width:42px;height:46px;font-size:22px}"+
  ".sp-col .nm{min-width:3em;font-size:15px}.sp-item{font-size:15px;padding:8px 10px}}";
document.head.appendChild(st);

/* ── 分頁按鈕（插在原本 4 格後面，自己一整排） ── */
var tab=document.createElement("button");
tab.type="button";tab.className="type-tab sp-tab";tab.setAttribute("data-subject-play","1");
tab.innerHTML='<span><span class="btn-ic" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false"><use href="#ic-target"/></svg></span>'+
  '科目玩法<small>數線・接龍・分類籃・時間軸・拼字</small></span>';
tabs.appendChild(tab);

var active=false,subj="",R=null,kindTurn={},spStreak=0;
function grade(){return Math.min(6,Math.max(1,+currentGrade||3))}
function subjList(g){
  var s=subjectsOf(g),order=["數學","國語","自然","生活","社會","英文"];
  return order.filter(function(x){return s.indexOf(x)>=0});
}
var SUBJ_GAME={"數學":"數線・披薩・積木","國語":"成語接龍・部首拼字","自然":"分類籃","生活":"分類籃","社會":"時間軸排序","英文":"聽音拼字"};

/* ═══ 數學 ═══ */
function gcd(a,b){return b?gcd(b,a%b):a}
function fracText(n,d){return n+"/"+d}
function makeLine(g){
  var c;
  if(g===1){var t=ri(1,19);c={min:0,n:20,step:1,unit:1,target:t,show:String(t),lab:5}}
  else if(g===2){var t2=ri(1,19)*5;if(t2%10===0)t2+=5;c={min:0,n:20,step:5,unit:5,target:t2/5,show:String(t2),lab:4}}
  else if(g===3){var t3=ri(1,19)*50;c={min:0,n:20,step:50,unit:50,target:t3/50,show:String(t3),lab:4}}
  else if(g===4){var k=ri(1,19);if(k===10)k=13;c={min:0,n:20,step:0.1,unit:0.1,target:k,show:fmt(k/10),lab:5}}
  else{
    var d=pick(g===5?[4,5,6,8,10]:[6,8,10,12]),k5=ri(1,2*d-1);
    if(k5===d)k5=d+1;
    var show;
    if(g===6&&Math.random()<0.5){
      var gg=gcd(k5,d);show=(k5/gg)+"/"+(d/gg);
      if(d===10||(d===8&&k5%2===0))show=fmt(k5/d); /* 小數寫法（只用除得盡的） */
    }else show=fracText(k5,d);
    c={min:0,n:2*d,step:1/d,frac:d,target:k5,show:show,lab:d};
  }
  var labelOf=function(i){
    if(c.frac)return i%c.frac===0?String(i/c.frac):fracText(i,c.frac);
    return fmt(c.min+i*c.step);
  };
  var opts=[labelOf(c.target)];
  [c.target-1,c.target+1,c.target+2,c.target-2].forEach(function(i){if(i>=0&&i<=c.n&&opts.length<4)opts.push(labelOf(i))});
  var stepTxt=c.frac?"1/"+c.frac:fmt(c.step);
  return{kind:"line",cfg:c,pos:0,labelOf:labelOf,
    title:"拖拉數線",prompt:"把小紅箭頭拖到「"+c.show+"」的位置",
    q:"數線：0 到 "+labelOf(c.n)+" 的數線上，每一小格是 "+stepTxt+"，「"+c.show+"」在哪裡？",
    opts:opts,ans:0,
    ex:"從 0 開始，每一小格是 "+stepTxt+"，數 "+c.target+" 格就到「"+c.show+"」"+(c.show!==labelOf(c.target)?"（也就是 "+labelOf(c.target)+"）":"")+"。",
    subj:"數學"};
}
function drawLine(r){
  var c=r.cfg,h='<div class="sp-line" id="spLine" role="slider" tabindex="0" aria-label="數線，用左右鍵移動箭頭" aria-valuemin="0" aria-valuemax="'+c.n+'" aria-valuenow="'+r.pos+'"><div class="tr"></div>';
  for(var i=0;i<=c.n;i++){
    var x=(i/c.n*100).toFixed(3),major=i%c.lab===0;
    h+='<i class="tk'+(major?" mj":"")+'" style="left:'+x+'%"></i>';
    if(major)h+='<span class="lb" style="left:'+x+'%">'+esc(r.labelOf(i))+'</span>';
  }
  h+='<b class="mk" id="spMark" style="left:'+(r.pos/c.n*100)+'%">▼</b></div>'+
    '<div class="sp-nudge"><button type="button" class="btn ghost" id="spLeft" aria-label="往左一格">◀</button>'+
    '<span>箭頭在：<span id="spPosTxt">'+esc(r.labelOf(r.pos))+'</span></span>'+
    '<button type="button" class="btn ghost" id="spRight" aria-label="往右一格">▶</button></div>'+
    '<div class="qactions"><button class="btn solid" id="spCheck" type="button">放好了，檢查</button></div>';
  return h;
}
function bindLine(r){
  var line=el("spLine"),c=r.cfg,down=false;
  function setPos(p){
    if(R!==r||r.done)return;
    r.pos=Math.max(0,Math.min(c.n,p));
    el("spMark").style.left=(r.pos/c.n*100)+"%";
    el("spPosTxt").textContent=r.labelOf(r.pos);
    line.setAttribute("aria-valuenow",r.pos);
  }
  function fromX(x){var b=line.getBoundingClientRect();setPos(Math.round((x-b.left)/b.width*c.n))}
  line.addEventListener("pointerdown",function(e){down=true;try{line.setPointerCapture(e.pointerId)}catch(_){}fromX(e.clientX)});
  line.addEventListener("pointermove",function(e){if(down)fromX(e.clientX)});
  line.addEventListener("pointerup",function(){down=false});
  line.addEventListener("pointercancel",function(){down=false});
  line.addEventListener("keydown",function(e){
    if(e.key==="ArrowLeft"){setPos(r.pos-1);e.preventDefault()}
    else if(e.key==="ArrowRight"){setPos(r.pos+1);e.preventDefault()}
  });
  el("spLeft").onclick=function(){setPos(r.pos-1)};
  el("spRight").onclick=function(){setPos(r.pos+1)};
  el("spCheck").onclick=function(){
    var right=r.pos===c.target;
    line.classList.toggle("ok",right);
    if(!right){var a=document.createElement("b");a.className="ans";a.style.left=(c.target/c.n*100)+"%";a.textContent="★";line.appendChild(a)}
    finish(right,r.labelOf(r.pos),r.labelOf(c.target));
  };
}

function makePizza(g){
  var a,b,k=1,need,d,prompt;
  if(g<=4){d=pick(g===3?[2,3,4,5,6,8]:[3,4,5,6,8,10,12]);a=ri(1,d-1);need=a;
    prompt="披薩切成 "+d+" 片，塗出 "+a+"/"+d+" 個披薩";}
  else{
    do{b=pick([2,3,4,5,6]);a=ri(1,b-1)}while(gcd(a,b)!==1);
    k=pick(b<=3?[2,3,4]:[2]);d=b*k;need=a*k;
    prompt="披薩切成 "+d+" 片，塗出和 "+a+"/"+b+" 一樣多";
  }
  var show=g<=4?a+"/"+d:a+"/"+b;
  var opts=[need+" 片"];[need+1,need-1,d-need,need+2].forEach(function(x){if(x>0&&x<=d&&opts.indexOf(x+" 片")<0&&opts.length<4)opts.push(x+" 片")});
  return{kind:"pizza",d:d,need:need,on:[],
    title:"分數披薩",prompt:prompt,
    q:"分數披薩：一個披薩平分成 "+d+" 片，"+show+" 個披薩是幾片？",
    opts:opts,ans:0,
    ex:g<=4?"平分成 "+d+" 片，取其中 "+a+" 片就是 "+a+"/"+d+"。"
      :a+"/"+b+" 的分子分母同乘 "+k+" 變成 "+need+"/"+d+"（擴分），所以要塗 "+need+" 片。",
    subj:"數學"};
}
function drawPizza(r){
  var d=r.d,cx=110,cy=110,rad=100,h='<svg class="sp-pizza" viewBox="0 0 220 220" role="group" aria-label="披薩，點一片塗色">';
  for(var i=0;i<d;i++){
    var a0=-Math.PI/2+i*2*Math.PI/d,a1=a0+2*Math.PI/d;
    var x0=cx+rad*Math.cos(a0),y0=cy+rad*Math.sin(a0),x1=cx+rad*Math.cos(a1),y1=cy+rad*Math.sin(a1);
    var p=d===1?"M10,110a100,100 0 1,0 200,0a100,100 0 1,0 -200,0":
      "M"+cx+","+cy+"L"+x0.toFixed(2)+","+y0.toFixed(2)+"A"+rad+","+rad+" 0 0,1 "+x1.toFixed(2)+","+y1.toFixed(2)+"Z";
    h+='<path d="'+p+'" data-slice="'+i+'" tabindex="0" role="button" aria-pressed="false" aria-label="第 '+(i+1)+' 片"/>';
  }
  return h+'</svg><div class="sp-count" id="spCount">已塗 0 片</div>'+
    '<div class="qactions"><button class="btn solid" id="spCheck" type="button">塗好了，檢查</button></div>';
}
function bindPizza(r){
  function tog(p){
    if(R!==r||r.done)return;
    var i=+p.getAttribute("data-slice"),at=r.on.indexOf(i);
    if(at>=0)r.on.splice(at,1);else r.on.push(i);
    p.classList.toggle("on",at<0);p.setAttribute("aria-pressed",at<0?"true":"false");
    el("spCount").textContent="已塗 "+r.on.length+" 片";
  }
  box.querySelectorAll(".sp-pizza path").forEach(function(p){
    p.addEventListener("click",function(){tog(p)});
    p.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();tog(p)}});
  });
  el("spCheck").onclick=function(){finish(r.on.length===r.need,r.on.length+" 片",r.need+" 片")};
}

function makeBlocks(g){
  var cols,target;
  if(g===1){cols=[["十",10,1],["一",1,2]];target=ri(11,59)}
  else if(g===2){cols=[["百",100,0],["十",10,1],["一",1,2]];target=ri(101,599)}
  else if(g===3){cols=[["千",1000,0],["百",100,0],["十",10,1],["一",1,2]];target=ri(1001,5999)}
  else{cols=[["個",100,0],["十分位",10,2],["百分位",1,3]];target=ri(101,599);if(target%10===0)target+=3}
  var dec=g>=4,show=dec?fmt(target/100):String(target);
  var digits=cols.map(function(c){return Math.floor(target/c[1])%10});
  var parts=cols.map(function(c,i){return digits[i]+" 個"+(dec?(c[1]===100?"一":c[1]===10?" 0.1":" 0.01"):c[0])});
  var opts=[parts.join("、")];
  var sw=digits.slice().reverse();if(sw.join()!==digits.join())opts.push(cols.map(function(c,i){return sw[i]+" 個"+(dec?(c[1]===100?"一":c[1]===10?" 0.1":" 0.01"):c[0])}).join("、"));
  var bump=digits.slice();bump[bump.length-1]=(bump[bump.length-1]+1)%10;opts.push(cols.map(function(c,i){return bump[i]+" 個"+(dec?(c[1]===100?"一":c[1]===10?" 0.1":" 0.01"):c[0])}).join("、"));
  return{kind:"blocks",cols:cols,cnt:cols.map(function(){return 0}),target:target,dec:dec,show:show,
    title:"積木點數",prompt:"用積木湊出 "+show+"（每一種最多 9 個）",
    q:"積木點數："+show+" 要用哪些積木湊出來？",opts:opts,ans:0,
    ex:show+" ＝ "+parts.join(" ＋ ")+"。",subj:"數學"};
}
function blockVal(r){return r.cnt.reduce(function(s,n,i){return s+n*r.cols[i][1]},0)}
function blockTxt(r,v){return r.dec?fmt(v/100):String(v)}
function drawBlocks(r){
  return '<div class="sp-blocks">'+r.cols.map(function(c,i){
    return '<div class="sp-col"><span class="nm">'+(r.dec?(c[1]===100?"1":c[1]===10?"0.1":"0.01"):c[0])+'</span>'+
      '<span class="vis" id="spVis'+i+'" aria-hidden="true"></span>'+
      '<button type="button" class="btn ghost" data-bk="'+i+'" data-d="-1" aria-label="少一個">－</button>'+
      '<span class="ct" id="spCt'+i+'">0</span>'+
      '<button type="button" class="btn ghost" data-bk="'+i+'" data-d="1" aria-label="多一個">＋</button></div>';
  }).join("")+'</div><div class="sp-sum" id="spSum">現在湊出：0</div>'+
  '<div class="qactions"><button class="btn solid" id="spCheck" type="button">湊好了，檢查</button></div>';
}
function bindBlocks(r){
  function upd(){
    r.cols.forEach(function(c,i){
      el("spCt"+i).textContent=r.cnt[i];
      el("spVis"+i).innerHTML=new Array(r.cnt[i]+1).join('<i class="b'+c[2]+'"></i>');
    });
    el("spSum").textContent="現在湊出："+blockTxt(r,blockVal(r));
  }
  box.querySelectorAll("[data-bk]").forEach(function(b){
    b.onclick=function(){
      if(R!==r||r.done)return;
      var i=+b.getAttribute("data-bk");
      r.cnt[i]=Math.max(0,Math.min(9,r.cnt[i]+(+b.getAttribute("data-d"))));upd();
    };
  });
  el("spCheck").onclick=function(){finish(blockVal(r)===r.target,blockTxt(r,blockVal(r)),r.show)};
}

/* ═══ 國語 ═══ */
var idiomCache=null;
/* 疊字詞（快快樂樂、乾乾淨淨…）不是成語，不放進成語接龍；堂堂正正、三三兩兩是成語，保留（2026-12-23 校對） */
var AABB_OK=["堂堂正正","三三兩兩"];
function idioms(){
  if(idiomCache)return idiomCache;
  var T=window.IDIOM_TERM||{},all=[],seen={};
  Object.keys(T).forEach(function(g){Object.keys(T[g]).forEach(function(m){
    String(T[g][m]).split(";").forEach(function(x){
      var p=x.split("|");
      if(p[0]&&p[0].length===4&&p[1]&&!seen[p[0]]&&!(p[0][0]===p[0][1]&&p[0][2]===p[0][3]&&AABB_OK.indexOf(p[0])<0)){seen[p[0]]=1;all.push({w:p[0],m:p[1],g:+g})}
    });
  })});
  return idiomCache=all;
}
var chainNow=null,chainLen=0;
function makeChain(g){
  var all=idioms();if(all.length<20)return null;
  function pool(maxG){return all.filter(function(x){return x.g<=maxG})}
  var P=pool(Math.min(6,g+1));
  function nexts(w,list){return list.filter(function(x){return x.w!==w.w&&x.w[0]===w.w[3]})}
  if(P.filter(function(x){return nexts(x,P).length}).length<12)P=all;
  var cur=chainNow&&nexts(chainNow,P).length?chainNow:null;
  if(!cur){chainLen=0;cur=pick(P.filter(function(x){return nexts(x,P).length}))}
  var right=pick(nexts(cur,P));
  var others=shuffle(P.filter(function(x){return x.w[0]!==cur.w[3]&&x.w!==cur.w})).slice(0,3);
  var opts=shuffle([right].concat(others));
  return{kind:"chain",cur:cur,right:right,list:opts,
    title:"成語接龍",prompt:"接下一個成語：第一個字要是「"+cur.w[3]+"」",
    q:"成語接龍：「"+cur.w+"」後面要接哪一個成語？（第一個字要是「"+cur.w[3]+"」）",
    opts:opts.map(function(x){return x.w}),ans:opts.indexOf(right),
    ex:"「"+cur.w+"」最後一個字是「"+cur.w[3]+"」，所以接「"+right.w+"」，意思是："+right.m+"。",
    subj:"國語"};
}
/* 部件＋部首拼字：同一個部件配不同部首，變成不同的字（常用字） */
var RAD=[
 ["青",[["日","晴","晴天"],["氵","清","清水"],["言","請","請坐"],["目","睛","眼睛"],["忄","情","心情"]]],
 ["包",[["扌","抱","擁抱"],["足","跑","跑步"],["氵","泡","泡泡"],["飠","飽","吃飽"]]],
 ["方",[["攵","放","放學"],["戶","房","房間"],["言","訪","拜訪"],["阝","防","防災"]]],
 ["皮",[["衤","被","棉被"],["石","破","打破"],["土","坡","山坡"],["氵","波","水波"]]],
 ["主",[["亻","住","住家"],["氵","注","注水"],["木","柱","柱子"]]],
 ["交",[["木","校","學校"],["口","咬","咬一口"],["飠","餃","水餃"],["車","較","比較"]]],
 ["令",[["冫","冷","寒冷"],["金","鈴","鈴聲"],["頁","領","領帶"],["雨","零","零分"]]],
 ["也",[["亻","他","他人"],["女","她","她是姊姊"],["土","地","地板"],["氵","池","水池"]]],
 ["每",[["氵","海","大海"],["木","梅","梅花"],["艹","莓","草莓"]]],
 ["古",[["女","姑","姑姑"],["木","枯","枯葉"],["艹","苦","辛苦"],["攵","故","故事"]]],
 ["采",[["扌","採","採收"],["彡","彩","彩虹"],["艹","菜","青菜"]]],
 ["反",[["飠","飯","吃飯"],["木","板","木板"],["辶","返","返校"]]],
 ["良",[["女","娘","新娘"],["氵","浪","海浪"],["犭","狼","大野狼"]]],
 ["生",[["日","星","星星"],["女","姓","姓名"]]]
];
var radRecent=[];
function makeRadical(){
  var set,item,tries=0;
  do{set=pick(RAD);item=pick(set[1]);tries++}while(radRecent.indexOf(item[1])>=0&&tries<20);
  radRecent.push(item[1]);if(radRecent.length>12)radRecent.shift();
  var rads=set[1].map(function(x){return x[0]}).filter(function(x,i,a){return a.indexOf(x)===i&&x!==item[0]});
  rads=shuffle(rads).slice(0,3);
  var extra=shuffle(["氵","木","口","扌","亻","女","言","日","土","艹"]);
  while(rads.length<3){var e=extra.shift();if(e!==item[0]&&rads.indexOf(e)<0)rads.push(e)}
  var opts=shuffle([item[0]].concat(rads));
  var blank=item[2].replace(item[1],"＿");
  return{kind:"radical",comp:set[0],item:item,blank:blank,
    title:"部首拼字",prompt:"「"+set[0]+"」加上哪個部首，才能填進「"+blank+"」？",
    q:"部首拼字：「"+blank+"」的空格是「"+set[0]+"」加上哪個部首？",
    opts:opts,ans:opts.indexOf(item[0]),
    ex:"「"+set[0]+"」加上「"+item[0]+"」是「"+item[1]+"」，組成「"+item[2]+"」。"+
      set[1].filter(function(x){return x!==item}).slice(0,2).map(function(x){return "加「"+x[0]+"」是「"+x[1]+"」（"+x[2]+"）"}).join("，")+"。",
    subj:"國語"};
}
function drawChoice(r){
  var top="";
  if(r.kind==="chain"){
    top=(chainLen?'<div class="sp-chain">'+'<span>接龍 '+chainLen+' 連 🔗</span></div>':"")+
      '<div class="sp-big">'+esc(r.cur.w)+'</div><p class="sp-mean">'+esc(r.cur.m)+'</p>';
  }else{
    top='<div class="sp-big">'+esc(r.comp)+' ＋ ？</div><p class="sp-mean">要組成：'+esc(r.blank)+'</p>';
  }
  return top+'<div class="opts'+(r.kind==="radical"?" sp-rad":"")+'" id="spOpts">'+r.opts.map(function(o,i){
    return '<button type="button" class="opt" data-sp-opt="'+i+'"><span>'+esc(o)+'</span></button>';
  }).join("")+'</div>';
}
function bindChoice(r){
  box.querySelectorAll("[data-sp-opt]").forEach(function(b){
    b.onclick=function(){
      if(R!==r||r.done)return;
      var i=+b.getAttribute("data-sp-opt"),right=i===r.ans;
      box.querySelectorAll("[data-sp-opt]").forEach(function(o,j){
        o.disabled=true;if(j===r.ans)o.classList.add("right");else if(j===i)o.classList.add("wrong");
      });
      if(r.kind==="chain"){
        if(right){chainLen++;chainNow=r.right}else{chainNow=null;chainLen=0}
      }else if(right){b.querySelector("span").textContent=r.item[1]}
      finish(right,r.opts[i],r.opts[r.ans]);
    };
  });
}

/* ═══ 自然／生活：分類籃（依微課程單元整理的常見分類） ═══ */
var SORT={
 low:[
  {t:"垃圾分類",bins:["資源回收","廚餘","一般垃圾"],items:[["寶特瓶",0],["鋁罐",0],["玻璃瓶",0],["紙盒",0],["果皮",1],["吃剩的飯菜",1],["菜葉",1],["用過的衛生紙",2],["用過的口罩",2]]},
  {t:"動物和植物",bins:["動物","植物"],items:[["小狗",0],["金魚",0],["蝴蝶",0],["麻雀",0],["玫瑰花",1],["大樹",1],["小草",1],["向日葵",1]]},
  {t:"天氣和穿著",bins:["天氣冷時","天氣熱時"],items:[["穿外套",0],["戴圍巾",0],["戴手套",0],["穿短袖",1],["戴遮陽帽",1],["多喝水防中暑",1]]}
 ],
 3:[
  {t:"磁鐵吸得住嗎？",bins:["會被磁鐵吸住","不會被吸住"],items:[["迴紋針",0],["鐵釘",0],["鐵湯匙",0],["大頭針",0],["橡皮擦",1],["塑膠尺",1],["木筷子",1],["玻璃杯",1],["鋁罐",1]]},
  {t:"水和物質的三態",bins:["固體","液體","氣體"],items:[["冰塊",0],["石頭",0],["木塊",0],["牛奶",1],["果汁",1],["雨水",1],["空氣",2],["水蒸氣",2]]},
  {t:"植物身體的工作",bins:["根","莖","葉"],items:[["吸收水分",0],["抓住土壤",0],["運送水分和養分",1],["支撐植物",1],["製造養分",2],["行光合作用",2]]}
 ],
 4:[
  {t:"電路：導電嗎？",bins:["容易導電","不容易導電"],items:[["銅線",0],["鐵釘",0],["鋁箔紙",0],["迴紋針",0],["塑膠尺",1],["橡皮擦",1],["木筷子",1],["玻璃杯",1]]},
  {t:"會不會自己發光？",bins:["光源","不是光源"],items:[["太陽",0],["點亮的燈泡",0],["蠟燭的火焰",0],["月亮",1],["鏡子",1],["課本",1]]},
  {t:"住在哪裡？",bins:["水中生活","陸地生活"],items:[["金魚",0],["吳郭魚",0],["鯨魚",0],["海星",0],["兔子",1],["牛",1],["螞蟻",1],["麻雀",1]]}
 ],
 5:[
  {t:"水溶液的酸鹼",bins:["酸性","中性","鹼性"],items:[["檸檬汁",0],["醋",0],["糖水",1],["食鹽水",1],["純水",1],["肥皂水",2],["小蘇打水",2],["石灰水",2]]},
  {t:"動物世界",bins:["哺乳類","鳥類","昆蟲"],items:[["狗",0],["鯨魚",0],["蝙蝠",0],["麻雀",1],["企鵝",1],["雞",1],["蝴蝶",2],["螞蟻",2],["蜜蜂",2]]},
  {t:"燃燒需要什麼？",bins:["燃燒需要的","可以滅火的方法"],items:[["可燃物",0],["空氣（氧氣）",0],["達到燃點的溫度",0],["蓋上鍋蓋隔絕空氣",1],["用水降溫",1],["移走可燃物",1]]}
 ],
 6:[
  {t:"能源分一分",bins:["再生能源","化石燃料"],items:[["太陽能",0],["風力",0],["水力",0],["地熱",0],["煤",1],["石油",1],["天然氣",1]]},
  {t:"生態系的角色",bins:["生產者","消費者","分解者"],items:[["小草",0],["大樹",0],["藻類",0],["兔子",1],["老鷹",1],["蝗蟲",1],["細菌",2],["蕈類",2]]},
  {t:"電流的磁效應",bins:["磁力變強","磁力變弱"],items:[["線圈圈數變多",0],["電池串聯變多",0],["放進鐵棒當鐵心",0],["線圈圈數變少",1],["拿掉鐵心",1],["電池電量變少",1]]}
 ]
};
var sortTurn={};
function makeSort(g,s){
  var list=g<=2?SORT.low:SORT[g]||SORT[3];
  var k=(sortTurn[g]=(sortTurn[g]||0)+1)%list.length,set=list[k];
  var per=set.bins.length===2?3:2,items=[];
  set.bins.forEach(function(_,bi){
    items=items.concat(shuffle(set.items.filter(function(x){return x[1]===bi})).slice(0,per));
  });
  items=shuffle(items).map(function(x){return{t:x[0],bin:x[1],at:-1}});
  return{kind:"sort",set:set,items:items,sel:-1,
    title:"分類籃・"+set.t,prompt:"把每個東西放進對的籃子：點一下東西，再點籃子（也可以拖過去）",
    subj:s};
}
function drawSort(r){
  return '<div class="sp-items" id="spPool"></div><div class="sp-bins">'+r.set.bins.map(function(b,i){
    return '<div class="sp-bin" data-bin="'+i+'" role="button" tabindex="0" aria-label="'+esc(b)+'籃子"><h5>🧺 '+esc(b)+'</h5><div data-in="'+i+'"></div></div>';
  }).join("")+'</div><div class="qactions"><button class="btn solid" id="spCheck" type="button" disabled>都放好了，檢查</button></div>';
}
function itemBtn(r,i){
  var it=r.items[i];
  return '<button type="button" class="sp-item'+(r.sel===i?" sel":"")+(it.mark?" "+it.mark:"")+'" data-it="'+i+'">'+esc(it.t)+'</button>';
}
function paintSort(r){
  el("spPool").innerHTML=r.items.map(function(it,i){return it.at<0?itemBtn(r,i):""}).join("");
  r.set.bins.forEach(function(_,b){
    box.querySelector('[data-in="'+b+'"]').innerHTML=r.items.map(function(it,i){return it.at===b?itemBtn(r,i):""}).join("");
  });
  el("spCheck").disabled=r.items.some(function(it){return it.at<0});
  bindItems(r,function(i,binIdx){ /* 放進籃子 */
    r.items[i].at=binIdx;r.sel=-1;paintSort(r);
  },function(i){ /* 點籃子裡的東西：拿回來 */
    r.items[i].at=-1;r.sel=-1;paintSort(r);
  });
}
/* 點選或拖拉：拖到 [data-bin]／[data-slot] 放下；只點一下就選取 */
function bindItems(r,place,takeBack){
  box.querySelectorAll("[data-it]").forEach(function(b){
    var i=+b.getAttribute("data-it"),sx=0,sy=0,drag=null,down=false;
    b.addEventListener("pointerdown",function(e){if(r.done)return;down=true;sx=e.clientX;sy=e.clientY;try{b.setPointerCapture(e.pointerId)}catch(_){}});
    b.addEventListener("pointermove",function(e){
      if(!down)return;
      if(!drag&&Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)>12){
        drag=b.cloneNode(true);drag.classList.add("ghost");drag.removeAttribute("data-it");document.body.appendChild(drag);
      }
      if(drag){drag.style.left=(e.clientX-30)+"px";drag.style.top=(e.clientY-22)+"px";
        box.querySelectorAll(".hot").forEach(function(h){h.classList.remove("hot")});
        var t=dropTarget(e);if(t)t.classList.add("hot");}
    });
    function end(e,cancel){
      if(!down)return;down=false;
      box.querySelectorAll(".hot").forEach(function(h){h.classList.remove("hot")});
      if(drag){var t=cancel?null:dropTarget(e);drag.remove();drag=null;
        if(t)place(i,+(t.getAttribute("data-bin")||t.getAttribute("data-slot")));
        return;}
      if(r.done)return;
      /* 已選取待放的東西時，點到籃子／格子裡已放的東西＝放進同一籃／格，不要把已放的拿回來 */
      if(r.sel>=0&&r.sel!==i&&r.items[i].at>=0){var host=b.closest("[data-bin],[data-slot]");if(host){place(r.sel,+(host.getAttribute("data-bin")||host.getAttribute("data-slot")));return}}
      if(r.items[i].at>=0)takeBack(i);
      else{r.sel=r.sel===i?-1:i;box.querySelectorAll("[data-it]").forEach(function(x){x.classList.toggle("sel",+x.getAttribute("data-it")===r.sel)})}
    }
    b.addEventListener("pointerup",function(e){end(e)});
    b.addEventListener("pointercancel",function(e){end(e,true)});
    b.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();down=true;end(e)}});
  });
  box.querySelectorAll("[data-bin],[data-slot]").forEach(function(t){
    t.onclick=function(e){
      if(r.done||r.sel<0||e.target.closest("[data-it]"))return;
      place(r.sel,+(t.getAttribute("data-bin")||t.getAttribute("data-slot")));
    };
    t.onkeydown=function(e){if((e.key==="Enter"||e.key===" ")&&r.sel>=0&&!r.done){e.preventDefault();t.onclick(e)}};
  });
}
function dropTarget(e){
  var x=document.elementFromPoint(e.clientX,e.clientY);
  return x&&x.closest?x.closest("#typePlay [data-bin],#typePlay [data-slot]"):null;
}
function bindSort(r){
  paintSort(r);
  el("spCheck").onclick=function(){
    if(r.items.some(function(it){return it.at<0}))return;
    var bad=null;
    r.items.forEach(function(it){it.mark=it.at===it.bin?"good":"bad";if(it.at!==it.bin&&!bad)bad=it});
    r.done=true;paintSort(r);
    var q=bad?{q:"分類籃（"+r.set.t+"）：「"+bad.t+"」要放進哪一籃？",opts:r.set.bins.slice(),ans:bad.bin,
      ex:"「"+bad.t+"」屬於「"+r.set.bins[bad.bin]+"」。",subj:r.subj}:null;
    finish(!bad,bad?r.set.bins[bad.at]:"",bad?r.set.bins[bad.bin]:"",q,
      bad?"放錯的東西已標成橘色，正確是："+r.items.filter(function(it){return it.at!==it.bin}).map(function(it){return "「"+it.t+"」→"+r.set.bins[it.bin]}).join("、")+"。"
        :"全部分對了！「"+r.set.t+"」都記住了。");
  };
}

/* ═══ 社會：時間軸排序 ═══ */
var TL={
 3:[
  {t:"一年裡的節日（照農曆時間）",ev:[["春節（過年）","正月初一"],["元宵節","正月十五"],["端午節","五月初五"],["中秋節","八月十五"]]},
  {t:"我的成長",ev:[["出生","嬰兒"],["上幼兒園","約 3 歲"],["上國小一年級","約 6 歲"],["升上三年級","約 8 歲"]]}
 ],
 4:[
  {t:"交通工具的改變",ev:[["走路、牛車","很久以前"],["火車","清朝末年開始"],["汽車、公車","日治以後普及"],["高速鐵路","2007 年通車"]]},
  {t:"通訊方式的改變",ev:[["寫信、託人帶口信","很久以前"],["有線電話","後來"],["手機","再後來"],["網路視訊通話","現在"]]}
 ],
 5:[
  {t:"台灣歷史的時期",ev:[["原住民族生活在台灣","很早以前"],["荷蘭、西班牙來台","1624 年起"],["鄭氏時期","1662 年起"],["清朝統治","1683 年起"],["日本統治","1895 年起"],["戰後中華民國時期","1945 年起"]]},
  {t:"大航海時代前後",ev:[["原住民族生活在台灣","很早以前"],["荷蘭人在台南建熱蘭遮城","1624 年起"],["鄭成功趕走荷蘭人","1662 年"],["清朝打敗鄭氏、統治台灣","1683 年"]]}
 ],
 6:[
  {t:"台灣民主的發展",ev:[["解除戒嚴","1987 年"],["國會全面改選","1992 年"],["第一次總統直選","1996 年"],["第一次政黨輪替","2000 年"]]},
  {t:"台灣經濟的發展",ev:[["以農業為主","1950 年代"],["設立加工出口區","1966 年"],["推動十大建設","1970 年代"],["設立新竹科學園區","1980 年"]]},
  {t:"世界大事",ev:[["工業革命開始","18 世紀"],["第一次世界大戰","1914 年"],["第二次世界大戰","1939 年"],["聯合國成立","1945 年"]]}
 ]
};
var tlTurn={};
function makeTimeline(g){
  var list=TL[g]||TL[3],k=(tlTurn[g]=(tlTurn[g]||0)+1)%list.length,set=list[k];
  var ev=g<=4?set.ev.slice(0,4):set.ev.slice();
  var items=shuffle(ev.map(function(e,i){return{t:e[0],yr:e[1],ord:i,at:-1}}));
  var o=ev.map(function(e){return e[0]}).join(" → ");
  return{kind:"timeline",set:set,ev:ev,items:items,sel:-1,
    title:"時間軸・"+set.t,prompt:"從最早到最晚排好：點事件，再點空格（也可以拖過去）",
    q:"時間軸（"+set.t+"）：哪一個是從早到晚的正確順序？",
    opts:[o,ev.slice().reverse().map(function(e){return e[0]}).join(" → "),
      [ev[1],ev[0]].concat(ev.slice(2)).map(function(e){return e[0]}).join(" → ")],ans:0,
    ex:"正確順序："+ev.map(function(e){return e[0]+"（"+e[1]+"）"}).join(" → ")+"。",
    subj:"社會"};
}
function drawTimeline(r){
  return '<div class="sp-items" id="spPool"></div><div class="sp-tl">'+r.ev.map(function(_,i){
    return '<div class="sp-slot" data-slot="'+i+'" role="button" tabindex="0" aria-label="第 '+(i+1)+' 個（'+(i===0?"最早":i===r.ev.length-1?"最晚":"中間")+'）">'+
      '<span class="no">'+(i+1)+'</span><span data-in="'+i+'" style="flex:1;display:flex"></span><span class="yr" data-yr="'+i+'"></span></div>';
  }).join("")+'</div><div class="qactions"><button class="btn solid" id="spCheck" type="button" disabled>排好了，檢查</button></div>';
}
function paintTimeline(r){
  el("spPool").innerHTML=r.items.map(function(it,i){return it.at<0?itemBtn(r,i):""}).join("");
  r.ev.forEach(function(_,s){
    var i=-1;r.items.forEach(function(it,j){if(it.at===s)i=j});
    box.querySelector('[data-in="'+s+'"]').innerHTML=i>=0?itemBtn(r,i):"";
    box.querySelector('[data-yr="'+s+'"]').textContent=r.done&&i>=0?r.items[i].yr:"";
  });
  el("spCheck").disabled=r.items.some(function(it){return it.at<0});
  bindItems(r,function(i,slot){
    r.items.forEach(function(it){if(it.at===slot)it.at=-1}); /* 空格已有事件就換回去 */
    r.items[i].at=slot;r.sel=-1;paintTimeline(r);
  },function(i){r.items[i].at=-1;r.sel=-1;paintTimeline(r)});
}
function bindTimeline(r){
  paintTimeline(r);
  el("spCheck").onclick=function(){
    if(r.items.some(function(it){return it.at<0}))return;
    var ok=true;r.items.forEach(function(it){it.mark=it.at===it.ord?"good":"bad";if(it.at!==it.ord)ok=false});
    r.done=true;paintTimeline(r);
    var given=r.ev.map(function(_,s){var t="";r.items.forEach(function(it){if(it.at===s)t=it.t});return t}).join(" → ");
    finish(ok,given,r.opts[0]);
  };
}

/* ═══ 英文：聽音拼字 ═══ */
var spellRecent=[];
function makeSpell(g){
  var pool=(typeof listenPool==="function"?listenPool(g,true):[]).filter(function(c){
    return /^[a-z]+$/i.test(c.w)&&c.w.length>=3&&c.w.length<=(g<=2?5:g<=4?7:8);
  });
  if(pool.length<5)return null;
  var c,tries=0;
  do{c=pick(pool);tries++}while(spellRecent.indexOf(c.w)>=0&&tries<20);
  spellRecent.push(c.w);if(spellRecent.length>20)spellRecent.shift();
  var w=c.w.toLowerCase(),letters=w.split("");
  var abc="abcdefghijklmnopqrstuvwxyz".split("").filter(function(x){return w.indexOf(x)<0});
  var tiles=shuffle(letters.concat(shuffle(abc).slice(0,g<=2?1:2)));
  var swap=letters.slice();if(swap.length>2){var t=swap[1];swap[1]=swap[2];swap[2]=t}
  var opts=[w];if(swap.join("")!==w)opts.push(swap.join(""));
  var drop=letters.slice();drop.splice(Math.min(drop.length-1,2),1);opts.push(drop.join(""));
  return{kind:"spell",w:w,mean:c.m,tiles:tiles,used:[],slots:[],
    title:"聽音拼字",prompt:"按喇叭聽單字，用字母拼出來（中文：「"+c.m+"」，"+w.length+" 個字母）",
    q:"聽音拼字：「"+c.m+"」的英文怎麼拼？",opts:opts,ans:0,
    ex:"「"+c.m+"」的英文是 "+w+"，拼法："+letters.join("-")+"。",subj:"英文"};
}
function drawSpell(r){
  return '<div class="sp-play"><button class="listen-play" id="spSay" type="button" aria-label="播放單字">'+
    '<svg viewBox="0 0 64 64" focusable="false" aria-hidden="true"><use href="#ic-speaker"/></svg></button></div>'+
    '<div class="sp-slots" id="spSlots" aria-label="拼字答案"></div><div class="sp-tiles" id="spTiles"></div>'+
    '<div class="qactions"><button class="btn solid" id="spCheck" type="button" disabled>拼好了，檢查</button></div>';
}
function bindSpell(r){
  function paint(){
    el("spSlots").innerHTML=r.w.split("").map(function(_,i){
      var ti=r.slots[i];return '<button type="button" data-slot-i="'+i+'" aria-label="第 '+(i+1)+' 個字母">'+(ti!=null?esc(r.tiles[ti]):"")+'</button>';
    }).join("");
    el("spTiles").innerHTML=r.tiles.map(function(t,i){
      return '<button type="button" data-tile="'+i+'"'+(r.slots.indexOf(i)>=0?" disabled":"")+'>'+esc(t)+'</button>';
    }).join("");
    el("spCheck").disabled=r.slots.filter(function(x){return x!=null}).length<r.w.length;
    box.querySelectorAll("[data-tile]").forEach(function(b){b.onclick=function(){
      if(r.done)return;var i=+b.getAttribute("data-tile");
      for(var k=0;k<r.w.length;k++)if(r.slots[k]==null){r.slots[k]=i;break}
      paint();
    }});
    box.querySelectorAll("[data-slot-i]").forEach(function(b){b.onclick=function(){
      if(r.done)return;r.slots[+b.getAttribute("data-slot-i")]=null;paint();
    }});
  }
  paint();
  function say(){if(!speakText(r.w,"en-US"))toast("這台裝置沒有語音，請看中文提示拼拼看")}
  el("spSay").onclick=say;
  if(r.autoSay)say();
  el("spCheck").onclick=function(){
    var given=r.slots.map(function(i){return r.tiles[i]}).join("");
    finish(given===r.w,given,r.w);
  };
}

/* ═══ 共用：出題、畫面、作答 ═══ */
function el(id){return document.getElementById(id)}
function makeRound(){
  var g=grade(),subs=subjList(g);
  if(subs.indexOf(subj)<0)subj=subs[0];
  var r=null;
  if(subj==="數學"){
    var kinds=g<=2?["line","blocks"]:["line","pizza","blocks"];
    var k=kinds[(kindTurn.m=(kindTurn.m||0)+1)%kinds.length];
    r=k==="line"?makeLine(g):k==="pizza"?makePizza(g):makeBlocks(g);
  }else if(subj==="國語"){
    var kk=(kindTurn.z=(kindTurn.z||0)+1)%2;
    r=kk?makeChain(g):null;if(!r)r=makeRadical();
  }else if(subj==="自然"||subj==="生活")r=makeSort(g,subj);
  else if(subj==="社會")r=makeTimeline(g);
  else r=makeSpell(g);
  if(!r){subj="數學";return makeRound()}
  return r;
}
function render(autoSay){
  if(!active)return;
  var g=grade(),subs=subjList(g);
  if(!R||R.g!==g)R=makeRound(),R.g=g;
  R.autoSay=!!autoSay;
  var line=el("typeGradeLine");
  if(line)line.textContent="跟著 "+g+" 年級：每一科有自己的玩法，選一科開始。";
  box.innerHTML='<div class="sp-subjs" role="group" aria-label="選科目">'+subs.map(function(s){
      return '<button type="button" class="pill'+(s===subj?" on":"")+'" data-sp-subj="'+s+'">'+esc(subjLabel(s,g))+'</button>';
    }).join("")+'</div>'+
    '<span class="sp-kind">'+esc(R.title)+'</span>'+
    '<div class="type-q">'+esc(R.prompt)+'</div><div class="sp-board">'+
    (R.kind==="line"?drawLine(R):R.kind==="pizza"?drawPizza(R):R.kind==="blocks"?drawBlocks(R):
     R.kind==="sort"?drawSort(R):R.kind==="timeline"?drawTimeline(R):R.kind==="spell"?drawSpell(R):drawChoice(R))+
    '</div><div class="feedback" id="typeFeedback" role="status"></div>'+
    '<div class="qactions"><button class="btn solid hidden" id="typeNext" type="button">下一題'+iconSVG("arrow-right")+
    '</button><button class="btn ghost" id="typeSkip" type="button">'+iconSVG("shuffle")+'換一題</button></div>';
  box.querySelectorAll("[data-sp-subj]").forEach(function(b){
    b.onclick=function(){subj=b.getAttribute("data-sp-subj");chainNow=null;chainLen=0;R=null;render(true)};
  });
  var k=R.kind;
  (k==="line"?bindLine:k==="pizza"?bindPizza:k==="blocks"?bindBlocks:k==="sort"?bindSort:
   k==="timeline"?bindTimeline:k==="spell"?bindSpell:bindChoice)(R);
  el("typeNext").onclick=function(){R=null;render(true)};
  el("typeSkip").onclick=function(){if(R&&R.kind==="chain"&&!R.done){chainNow=null;chainLen=0}R=null;render(true)};
}
/* 作答結果：recordAnswer 用四選一題（錯題本能重練），答對給和題型樂園一樣的小獎勵 */
function finish(right,given,correct,qOverride,msg){
  var r=R;if(!r||r.finished)return;
  r.finished=true;r.done=true;
  if(window.petReact)petReact(right);
  var rec=qOverride||(r.opts?{q:r.q,opts:r.opts.slice(),ans:r.ans,ex:r.ex,subj:r.subj}:null);
  if(rec)recordAnswer(rec,right,"科目玩法",grade(),{given:given,correct:correct,qtext:rec.q});
  else if(right)recordAnswer({q:"科目玩法："+r.title,opts:["對"],ans:0,ex:"",subj:r.subj},true,"科目玩法",grade());
  spStreak=right?spStreak+1:0;
  if(right&&window.award)award(10,2,0,"科目玩法答對");
  var fb=el("typeFeedback");
  fb.className="feedback show "+(right?"good":"bad");
  fb.innerHTML=iconSVG(right?"check":"sprout-check","fb-ic")+"<span>"+
    (right?"<b>答對了，好棒！</b> "+(spStreak>=3?"連續 "+spStreak+" 題答對！ ":""):"<b>差一點！</b> ")+
    esc(msg||(rec&&rec.ex)||"")+(!right&&rec?" 已收進錯題本。":"")+"</span>";
  el("typeSkip").classList.add("hidden");
  el("typeNext").classList.remove("hidden");
}

/* ── 分頁切換：點科目玩法時關掉其他分頁；點其他分頁時交還給題型樂園 ── */
function open(){
  active=true;typeTouched=true;
  tabs.querySelectorAll(".type-tab").forEach(function(t){t.classList.toggle("on",t===tab)});
  R=null;render(true);
}
tab.onclick=open;
tabs.querySelectorAll(".type-tab").forEach(function(t){
  if(t===tab)return;
  t.addEventListener("click",function(){active=false;tab.classList.remove("on")},true);
});
/* 換年級時題型樂園會重新出題：科目玩法打開中就改畫自己的 */
var _ntq=newTypeQuestion;
newTypeQuestion=function(){
  if(active){R=null;render(false);return}
  return _ntq.apply(this,arguments);
};
var _rtq=renderTypeQuestion;
renderTypeQuestion=function(){
  if(active){if(!R)render(false);return}
  return _rtq.apply(this,arguments);
};
window.__subjectPlay={open:function(s){if(s)subj=s;open()},makeRound:function(s){subj=s||subj;return makeRound()},
  current:function(){return R},sets:{SORT:SORT,TL:TL,RAD:RAD}};
})();
