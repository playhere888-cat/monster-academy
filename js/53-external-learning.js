"use strict";
/* 教育百科＋均一外連優化（2026-12-20）
   授權：教育百科 CC BY-ND 3.0 TW（只外連標來源、不改作搬運）；
   均一 CC BY-NC-SA 3.0 TW（只外連、不搬內容）；注音資料取自本站原創字卡。 */
(function(){
function $(id){return document.getElementById(id)}
function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e}
var PEDIA="https://pedia.cloud.edu.tw/Entry/Detail/?title=";
var JUNYI_MATH="https://www.junyiacademy.org/topics/cooc-ele-math";
var JUNYI_ALL="https://www.junyiacademy.org/topics/course-compare";

/* 1) 字卡（成語/生字）教育百科查詢連結：跟著目前卡片更新 */
var flashBtns=document.querySelector("#flash .flash-btns");
if(flashBtns){
  var link=el("p","type-note");link.style.textAlign="center";
  link.innerHTML='<a id="pediaFlashLink" target="_blank" rel="noopener" href="https://pedia.cloud.edu.tw">🔍 去教育百科查典故／注音（教育部）</a>';
  flashBtns.parentNode.insertBefore(link,flashBtns.nextSibling);
  function updFlash(){
    var back=($("flashBack")||{}).textContent||"",front=($("flashFront")||{}).textContent||"";
    var m=(back+" "+front).match(/[\u4e00-\u9fff]{2,4}/)||front.match(/[\u4e00-\u9fff]/);
    var a=$("pediaFlashLink");if(!a)return;
    if(m){a.href=PEDIA+encodeURIComponent(m[0]);a.textContent="🔍 去教育百科查「"+m[0]+"」典故／注音（教育部）"}
    else{a.href="https://pedia.cloud.edu.tw";a.textContent="🔍 去教育百科查詢（教育部）"}
  }
  ["flashFront","flashBack"].forEach(function(id){var n=$(id);if(n)new MutationObserver(updFlash).observe(n,{childList:true,characterData:true,subtree:true})});
  updFlash();
}

/* 2) 資源頁：教育百科查詢工具＋均一影片外連（插在學習單區後） */
var ws=$("worksheet");
if(ws){
  var sec=el("section","sec");sec.id="extlearn";
  sec.innerHTML='<div class="sec-head"><h2>📚 外部好資源</h2><p>本站沒有的，用官方免費資源補：查字詞去教育百科，看教學影片去均一。</p></div>'
  +'<div class="panel">'
  +'<h3>🔍 教育百科查詢（教育部）</h3>'
  +'<p class="type-note">輸入成語、生字或詞語，跳到教育部教育百科看官方解釋、典故、注音與筆畫。</p>'
  +'<div class="qactions"><input id="pediaQ" type="text" maxlength="12" placeholder="例：一心一意" aria-label="查詢字詞" style="flex:1;min-width:140px;padding:10px;border-radius:12px;border:2px solid #d8e2d0;font-size:16px">'
  +'<button type="button" class="btn solid" id="pediaGo">查詢</button></div>'
  +'<h3 style="margin-top:18px">🎬 均一教學影片（免費）</h3>'
  +'<p class="type-note">卡關的單元，先看均一老師講一遍，再回來練習。連結開啟均一教育平台（免費、免付費）。</p>'
  +'<div class="qactions">'
  +'<a class="btn solid-o" target="_blank" rel="noopener" href="'+JUNYI_MATH+'">國小數學影片</a>'
  +'<a class="btn ghost" target="_blank" rel="noopener" href="'+JUNYI_ALL+'">各科課程總覽</a>'
  +'<a class="btn ghost" target="_blank" rel="noopener" href="https://www.junyiacademy.org">均一首頁</a></div>'
  +'<p class="type-note" style="margin-top:14px">來源標示：教育百科內容屬教育部，授權 CC BY-ND 3.0 臺灣，本站僅提供連結、不改作搬運；均一課程屬均一平台教育基金會，授權 CC BY-NC-SA 3.0 TW，本站僅外連、不複製其題目影片講義。</p>'
  +'</div>';
  ws.parentNode.insertBefore(sec,ws.nextSibling);
  var go=function(){var q=($("pediaQ").value||"").trim();if(q)window.open(PEDIA+encodeURIComponent(q),"_blank","noopener")};
  $("pediaGo").addEventListener("click",go);
  $("pediaQ").addEventListener("keydown",function(e){if(e.key==="Enter")go()});
}

/* 3) 練習區「看均一老師講」外連（答題區下方） */
var qf=$("qFeedback");
if(qf&&qf.parentNode){
  var jp=el("p","type-note");
  jp.innerHTML='看不懂這一題？<a target="_blank" rel="noopener" href="'+JUNYI_MATH+'">🎬 看均一老師講（免費影片）</a>，看完再回來練。';
  qf.parentNode.insertBefore(jp,qf.nextSibling);
}

/* 4) 低年級全站注音開關：用本站字卡的注音資料，題目與選項加 ruby */
var zyMap={};
try{
  if(typeof FLASH!=="undefined")Object.keys(FLASH).forEach(function(g){
    ((FLASH[g]||{}).chinese||[]).forEach(function(c){if(c[0]&&c[1]&&!zyMap[c[0]])zyMap[c[0]]=c[1]});
  });
}catch(e){}
var zyOn=false;try{zyOn=localStorage.getItem("ma-zhuyin")==="1"}catch(e){}
function zyApply(root){
  if(!root||!zyOn)return;
  var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  var nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  nodes.forEach(function(n){
    if(!/[\u4e00-\u9fff]/.test(n.nodeValue))return;
    if(n.parentNode&&n.parentNode.tagName==="RT")return;
    var frag=document.createDocumentFragment(),buf="";
    function flush(){if(buf){frag.appendChild(document.createTextNode(buf));buf=""}}
    n.nodeValue.split("").forEach(function(ch){
      if(zyMap[ch]){flush();var r=el("ruby");r.innerHTML=ch+"<rt style=\"font-size:.45em\">"+zyMap[ch]+"</rt>";frag.appendChild(r)}
      else buf+=ch;
    });flush();
    n.parentNode.replaceChild(frag,n);
  });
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

/* 5) 學習單 QR：產生後在預覽下方附 QR，掃碼回站對答案練同類題 */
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

/* 6) 免責/來源出處補上教育百科與均一 */
var disc=$("disclaimer");
if(disc&&!disc.querySelector("[data-ext-src]")){
  var p=el("p");p.setAttribute("data-ext-src","1");
  p.innerHTML='外部資源連結：<a target="_blank" rel="noopener" href="https://pedia.cloud.edu.tw">教育部教育百科</a>（CC BY-ND 3.0 臺灣，僅連結查詢、不改作搬運）；<a target="_blank" rel="noopener" href="https://www.junyiacademy.org">均一教育平台</a>（CC BY-NC-SA 3.0 TW，僅外連觀看、不複製其內容）。學習單 QR Code 由 api.qrserver.com 產生，僅編碼本站網址。';
  disc.appendChild(p);
}
})();
