"use strict";
/* 低年級注音開關＋學習單 QR（2026-12-20）
   注音資料取自本站原創字卡；QR 僅編碼本站網址。
   外部資源連結（教育百科／均一）已依家長要求移除。 */
(function(){
function $(id){return document.getElementById(id)}
function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e}

/* 1) 全站注音開關：題目、選項、提示的國字右邊加直排注音。
   注音資料在 53a 號檔（McBopomofo，MIT；破音標記衍生自 bpmfvs，Apache 2.0）：逐字預設讀音＋詞表斷詞（詞頻最高的切法），破音字依詞判斷；「一」「不」標本調。
   考注音的題目（題目或選項有注音符號、或問注音／拼音／聲調／讀音）不加，避免洩漏答案。 */
var zyMap=null,zyCF=null,zyW=null,zyLT=12;
function zyLoad(){
  if(zyMap)return true;
  if(typeof window.ZY_CHARS!=="string")return false;
  var B="0123456789abcdefghijklmnopqrstuvwxyz";
  zyMap={};zyCF={};zyW={};zyLT=window.ZY_LT||12;
  window.ZY_CHARS.split("|").forEach(function(e){if(e.length>2){var c=e.charAt(0);zyMap[c]=e.slice(1,-1);zyCF[c]=B.indexOf(e.slice(-1))/2}});
  (window.ZY_WORDS||"").split("|").forEach(function(e){var p=e.split(":");if(p.length===3)zyW[p[0]]={r:p[1]?p[1].split(","):null,f:B.indexOf(p[2])/2}});
  return true;
}
/* 斷詞後給讀音：每段分數＝詞頻碼－ZY_LT，取總分最高的切法（「題目／的」勝過「題／目的」） */
function zySeg(s){
  var n=s.length,best=[0],from=[null],i,L;
  for(i=1;i<=n;i++)best[i]=-1e18;
  for(i=0;i<n;i++){
    if(best[i]<-1e17)continue;
    var sc=best[i]+(zyCF[s.charAt(i)]||0)-zyLT;
    if(sc>best[i+1]){best[i+1]=sc;from[i+1]=[i,null]}
    for(L=2;L<=5&&i+L<=n;L++){var w=s.substr(i,L),d=zyW[w];if(d){sc=best[i]+d.f-zyLT;if(sc>best[i+L]){best[i+L]=sc;from[i+L]=[i,d]}}}
  }
  var out=new Array(n),j=n;
  while(j>0){var f=from[j],k=f[0];for(var x=k;x<j;x++)out[x]=(f[1]&&f[1].r)?f[1].r[x-k]:(zyMap[s.charAt(x)]||null);j=k}
  return out;
}
function zyReadings(s){
  var out=new Array(s.length),re=/[\u3400-\u9fff]+/g,m;
  while((m=re.exec(s))){var r=zySeg(m[0]);for(var k=0;k<r.length;k++)out[m.index+k]=r[k]}
  return out;
}
/* 2026-12-25：1–2 年級預設打開；孩子或家長按過開關（"1"／"0"）就照他們選的 */
var zyOn=true;try{zyOn=localStorage.getItem("ma-zhuyin")!=="0"}catch(e){}
var zyBusy=false;
var ZY_QUIZ=/[\u3105-\u3129\u02ca\u02c7\u02cb\u02d9]|注音|拼音|聲調|讀音|破音|同音|發音|唸作|讀作|怎麼唸|怎麼讀/;
/* 取文字但不含已加上的注音（.zp），否則加過注音的題目會被誤判成考注音 */
function zyPlain(node){
  if(!node)return "";
  var t="",w=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
  while(w.nextNode()){var n=w.currentNode;if(!(n.parentNode&&n.parentNode.closest&&n.parentNode.closest(".zp")))t+=n.nodeValue}
  return t;
}
function zySkip(root){
  /* 這題在考注音就整題不加 */
  var box=root&&root.closest&&root.closest(".quiz-box,.card,section")||root;
  var qt=box&&box.querySelector&&box.querySelector("#qText,#chQ");
  var opts=box&&box.querySelector&&box.querySelector("#qOpts,#chOpts");
  var t=zyPlain(qt)+zyPlain(opts);
  return ZY_QUIZ.test(t);
}
/* 一個字：國字＋右邊直排注音（台灣課本樣式）；聲調ˊˇˋ在注音右側，輕聲˙在注音上方 */
function zyBox(ch,rd){
  var box=el("span","zy"),c=el("span","zc"),pp=el("span","zp");
  c.textContent=ch;
  var tone="",light=false,m=rd.match(/[ˊˇˋ˙]/);
  if(m){tone=m[0];light=tone==="˙";rd=rd.replace(/[ˊˇˋ˙]/g,"")}
  if(light){var l=el("span","zl");l.textContent="˙";pp.appendChild(l)}
  var sy=el("span","zs");
  rd.split("").forEach(function(b){var k=el("span",b==="ㄧ"?"zb zi":"zb");k.textContent=b;sy.appendChild(k)});
  if(tone&&!light){var t=el("span","zt");t.style.top=(rd.length-1)+"em";t.textContent=tone;sy.appendChild(t)}
  pp.appendChild(sy);
  pp.setAttribute("aria-hidden","true");
  box.appendChild(c);box.appendChild(pp);return box;
}
/* 只有 1、2 年級加注音（2026-12-20 使用者要求）：練習／任務看 quizGrade，闖關看 chGrade */
function zyGradeOk(root){
  var id=root&&root.id||"",g=/^ch/.test(id)?(typeof chGrade!=="undefined"?chGrade:3):(typeof quizGrade!=="undefined"?quizGrade:3);
  return +g<=2;
}
function zyApply(root){
  if(!root||!zyOn||zyBusy||!zyGradeOk(root)||!zyLoad())return;
  if(zySkip(root))return;
  zyBusy=true;
  try{
  var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  var nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  nodes.forEach(function(n){
    if(!n.parentNode)return;
    /* 已包過注音的字（.zy 內）絕不再包，避免 MutationObserver 反覆重包當機（2026-12-20 修）；按鈕、版本標示不加 */
    if(n.parentNode.closest&&n.parentNode.closest(".zy,button.speak-btn,.ver-tag,.k,.recall-tip"))return;
    var s=n.nodeValue;
    if(!/[\u3400-\u9fff]/.test(s))return;
    var frag=document.createDocumentFragment(),buf="",i=0,hit=false,rds=zyReadings(s);
    function flush(){if(buf){frag.appendChild(document.createTextNode(buf));buf=""}}
    while(i<s.length){
      var ch=s.charAt(i);
      if(!rds[i]){
        /* 句讀黏在前一個字後面，換行時不會單獨跑到下一行開頭 */
        var lastBox=frag.lastChild;
        if(!buf&&lastBox&&lastBox.className==="zy"&&/[，。、！？：；」』）》,.!?:;)]/.test(ch)){
          var pu=lastBox.querySelector(".zpu")||lastBox.appendChild(el("span","zpu"));pu.textContent+=ch;i++;continue;
        }
        buf+=ch;i++;continue;
      }
      /* 緊貼在國字前的數字（如「3顆」）跟國字放在一起，不會被拆到兩行 */
      var pre=(buf.match(/[0-9A-Za-z.]+$/)||[""])[0];
      buf=buf.slice(0,buf.length-pre.length);
      flush();hit=true;
      var bx=zyBox(ch,rds[i]);
      if(pre){var pr=el("span","zpre");pr.textContent=pre;bx.insertBefore(pr,bx.firstChild)}
      frag.appendChild(bx);i++;
    }
    flush();
    if(hit)n.parentNode.replaceChild(frag,n);
  });
  }finally{zyBusy=false}
}
var ZY_IDS=["qText","qOpts","qHintRow","chQ","chOpts"];
function zyAll(){ZY_IDS.forEach(function(id){zyApply($(id))})}
var quizSetup=$("quizSetup");
if(quizSetup){
  var row=el("div","sel-row");
  row.innerHTML='<span class="lab">注音</span><button type="button" class="btn ghost" id="zyToggle" aria-pressed="'+zyOn+'">'+(zyOn?"注音：開":"注音：關")+'</button><span class="type-note">題目旁邊會標注音，按一下可以開或關</span>';
  quizSetup.appendChild(row);
  /* 注音開關只在 1、2 年級顯示 */
  var zyRowSync=function(){var g=typeof currentGrade!=="undefined"?currentGrade:(typeof quizGrade!=="undefined"?quizGrade:3);row.style.display=+g<=2?"":"none"};
  zyRowSync();
  if(typeof syncAllGrades==="function"){var _zySag=syncAllGrades;syncAllGrades=function(){var r=_zySag.apply(this,arguments);try{zyRowSync()}catch(e){}return r}}
  $("zyToggle").addEventListener("click",function(){
    zyOn=!zyOn;try{localStorage.setItem("ma-zhuyin",zyOn?"1":"0")}catch(e){}
    this.textContent=zyOn?"注音：開":"注音：關";this.setAttribute("aria-pressed",zyOn);
    if(zyOn)zyAll();
  });
}
ZY_IDS.forEach(function(id){var n=$(id);if(n)new MutationObserver(function(){zyApply(n)}).observe(n,{childList:true,subtree:true})});
window.zyApply=zyApply;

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
  var p2=el("p");p2.innerHTML='注音資料取自開源注音輸入法 McBopomofo（MIT 授權，授權全文見 licenses/McBopomofo-MIT.txt），破音字標記衍生自 bpmfvs（Apache License 2.0）。';
  disc.appendChild(p2);
}
})();
