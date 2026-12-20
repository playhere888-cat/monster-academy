"use strict";
/* 低年級注音開關＋學習單 QR（2026-12-20）
   注音資料取自本站原創字卡；QR 僅編碼本站網址。
   外部資源連結（教育百科／均一）已依家長要求移除。 */
(function(){
function $(id){return document.getElementById(id)}
function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e}

/* 1) 低年級全站注音開關：用本站字卡的注音資料，題目與選項加 ruby */
var zyMap={};
try{
  if(typeof FLASH!=="undefined")Object.keys(FLASH).forEach(function(g){
    ((FLASH[g]||{}).chinese||[]).forEach(function(c){if(c[0]&&c[1]&&!zyMap[c[0]])zyMap[c[0]]=c[1]});
  });
}catch(e){}
var zyOn=false;try{zyOn=localStorage.getItem("ma-zhuyin")==="1"}catch(e){}
var zyBusy=false;
function zyApply(root){
  if(!root||!zyOn||zyBusy)return;
  zyBusy=true;
  try{
  var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  var nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  nodes.forEach(function(n){
    if(!n.parentNode)return;
    /* 已包過注音的字（ruby/rt 內）絕不再包：舊版只擋 rt，ruby 裡的字會被
       MutationObserver 反覆重包成巢狀 ruby，畫面凍結當機（2026-12-20 修） */
    if(n.parentNode.closest&&n.parentNode.closest("ruby,rt"))return;
    var chars=n.nodeValue.split("");
    if(!chars.some(function(ch){return zyMap[ch]}))return;
    var frag=document.createDocumentFragment(),buf="";
    function flush(){if(buf){frag.appendChild(document.createTextNode(buf));buf=""}}
    chars.forEach(function(ch){
      if(zyMap[ch]){flush();var r=el("ruby");r.innerHTML=ch+"<rt style=\"font-size:.45em\">"+zyMap[ch]+"</rt>";frag.appendChild(r)}
      else buf+=ch;
    });flush();
    n.parentNode.replaceChild(frag,n);
  });
  }finally{zyBusy=false}
}
var quizSetup=$("quizSetup");
if(quizSetup){
  var row=el("div","sel-row");
  row.innerHTML='<span class="lab">注音</span><button type="button" class="btn ghost" id="zyToggle" aria-pressed="'+zyOn+'">'+(zyOn?"注音：開":"注音：關")+'</button><span class="type-note">一、二年級建議打開，題目會標注音</span>';
  quizSetup.appendChild(row);
  $("zyToggle").addEventListener("click",function(){
    zyOn=!zyOn;try{localStorage.setItem("ma-zhuyin",zyOn?"1":"0")}catch(e){}
    this.textContent=zyOn?"注音：開":"注音：關";this.setAttribute("aria-pressed",zyOn);
    if(zyOn){zyApply($("qText"));zyApply($("qOpts"))}
  });
  ["qText","qOpts"].forEach(function(id){var n=$(id);if(n)new MutationObserver(function(){zyApply(n)}).observe(n,{childList:true})});
}

/* 2) 學習單 QR：產生後在預覽下方附 QR，掃碼回站對答案練同類題 */
var wsPreview=$("wsPreview");
if(wsPreview){
  new MutationObserver(function(){
    if(!wsPreview.innerHTML.trim()||$("wsQr"))return;
    var url="https://monster-academy.onrender.com/?from=worksheet";
    var box=el("div","no-print");box.id="wsQr";box.style.cssText="text-align:center;margin-top:12px";
    box.innerHTML='<img alt="怪獸學院 QR Code" width="140" height="140" loading="lazy" src="https://api.qrserver.com/v1/create-qr-code/?size=280x280&data='+encodeURIComponent(url)+'">'
      +'<p class="type-note">📱 印出來寫完，掃 QR 回怪獸學院對答案、練同類題</p>';
    wsPreview.parentNode.insertBefore(box,wsPreview.nextSibling);
  }).observe(wsPreview,{childList:true});
}

/* 3) 免責/來源出處：學習單 QR 說明 */
var disc=$("disclaimer");
if(disc&&!disc.querySelector("[data-qr-src]")){
  var p=el("p");p.setAttribute("data-qr-src","1");
  p.innerHTML='學習單 QR Code 由 api.qrserver.com 產生，僅編碼本站網址。';
  disc.appendChild(p);
}
})();
