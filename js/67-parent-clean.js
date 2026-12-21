/* ═══════════ 家長專區版面簡潔化＋留言附圖（2026-12-21）═══════════
   - 摘要卡與分類方塊縮小：手機第一屏就看得到該分類內容，不用先滑過一大段。
   - 非總覽分類隱藏近 7 天圖表（總覽才看），卡片內長說明收成兩行、點「更多說明」展開。
   - 卡片統一：標題一列、說明小字、欄位與按鈕間距一致；各功能按鈕列手機自動平均排。
   - 留言附圖：選截圖後在本機壓縮（最長邊 1280、JPEG、約 360KB 內）並重畫去除 EXIF，
     只送站長後台（Worker＋D1），不公開；原圖不存裝置。 */
(function(){
"use strict";
function $(id){return document.getElementById(id)}

var css=document.createElement("style");
css.textContent=[
/* ── 摘要卡縮小 ── */
"body.parent-page .parent-summary{padding:12px 14px;margin:10px 0 10px;border-radius:20px}",
"body.parent-page .ps-pet{flex-basis:56px;width:56px;height:56px;border-radius:16px}",
"body.parent-page .ps-pet svg{width:52px}",
"body.parent-page .ps-row{gap:10px}",
"body.parent-page .ps-main b{font-size:18px}",
"body.parent-page .ps-main span{font-size:13.5px;line-height:1.45}",
"body.parent-page .ps-nums{grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px}",
"body.parent-page .ps-nums div{padding:7px 2px;border-radius:12px}",
"body.parent-page .ps-nums b{font-size:18px}",
"body.parent-page .ps-nums span{font-size:11.5px}",
"body.parent-page .ps-dash{gap:8px;margin-top:10px}",
"body.parent-page .ps-card{padding:10px 12px;border-radius:14px}",
"body.parent-page .ps-bars{height:46px}",
"body.parent-page[data-parent-cat]:not([data-parent-cat=overview]) .ps-dash{display:none}",
/* ── 分類方塊縮小：手機 3 欄兩列 ── */
"body.parent-page .parent-grid{gap:8px;margin-bottom:12px}",
"body.parent-page .pg-btn{min-height:78px;padding:10px 4px 8px;border-radius:16px}",
"body.parent-page .pg-btn svg{width:26px;height:26px}",
"body.parent-page .pg-btn b{font-size:15px}",
"body.parent-page .pg-btn span{font-size:11.5px}",
"@media(max-width:560px){body.parent-page .parent-grid{grid-template-columns:repeat(3,1fr)}body.parent-page .ps-dash{grid-template-columns:1fr 1fr}}",
"@media(max-width:360px){body.parent-page .pg-btn span{display:none}body.parent-page .pg-btn{min-height:64px}}",
/* ── 卡片統一 ── */
"body.parent-page #parents .panel{border-radius:20px;padding:16px}",
"body.parent-page #parents .progress-code{border:1.5px solid #e3eee8;border-radius:16px;padding:14px;margin-top:12px;background:#fff}",
"body.parent-page #parents .pfold .progress-code{border:0;padding:0;margin-top:10px}",
"body.parent-page #parents .progress-code>h4,body.parent-page #parents .panel>h3{font-size:17px!important;margin:0 0 6px!important;line-height:1.35}",
"body.parent-page #parents .visit-note,body.parent-page #parents .progress-code>p{font-size:14px;line-height:1.6}",
"body.parent-page #parents .admin-grid{gap:10px}",
"body.parent-page #parents .admin-field label{font-size:13.5px;margin-bottom:4px}",
"body.parent-page #parents .admin-field input,body.parent-page #parents .admin-field select{min-height:48px}",
"body.parent-page #parents .qactions{margin-top:12px;gap:8px}",
"body.parent-page #parents .qactions .btn{min-height:48px}",
"body.parent-page #parents .report-grid{grid-template-columns:repeat(auto-fit,minmax(min(130px,100%),1fr));gap:8px;margin-bottom:12px}",
"body.parent-page #parents .report-stat{padding:10px 6px;border-radius:14px}",
"body.parent-page #parents .report-stat b{font-size:24px}",
"body.parent-page #parents .parent-cat>*{margin-bottom:12px}",
"body.parent-page #parents .pfold{margin-bottom:10px;border-radius:16px}",
"body.parent-page #parents .pfold>summary{min-height:52px;padding:12px 42px 12px 16px}",
"body.parent-page #parents details.parent-box{border-radius:16px;margin-bottom:10px}",
"body.parent-page #parents details.parent-box>summary{padding:14px 16px;min-height:52px}",
/* 長說明收兩行 */
".pdesc-clamp{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
".pdesc-more{border:0;background:none;color:#1f6f5f;font:inherit;font-size:13.5px;font-weight:900;cursor:pointer;padding:2px 0 6px}",
/* ── 各功能按鈕列：手機平均排、不擠不吃字 ── */
"@media(max-width:560px){.qactions .btn{flex:1 1 42%;min-width:0;padding-left:10px;padding-right:10px}.sel-row{gap:8px}.sel-row .lab{min-width:44px}}",
/* ── 留言附圖 ── */
".msg-attach{margin-top:10px;border:1.5px dashed #bcd8c3;border-radius:14px;padding:12px;background:#fbfdfb}",
".msg-attach .ma-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}",
".msg-attach .ma-note{font-size:13px;color:#637d6d;font-weight:700;line-height:1.55;margin:8px 0 0}",
".msg-attach img.ma-prev{max-width:100%;max-height:220px;border-radius:12px;border:1px solid #d9e8dd;display:block;margin-top:10px}",
".msg-attach .ma-meta{font-size:13px;font-weight:800;color:#35564c}"
].join("\n");
document.head.appendChild(css);

/* 目前分類寫到 body，非總覽隱藏圖表 */
function syncCat(){
  var on=document.querySelector(".pg-btn.on");
  var key=on?on.getAttribute("data-cat"):"overview";
  document.body.setAttribute("data-parent-cat",key);
}
document.addEventListener("click",function(e){
  if(e.target.closest&&e.target.closest(".pg-btn,.parent-tab"))setTimeout(syncCat,0);
},true);
syncCat();setTimeout(syncCat,300);

/* 卡片長說明收成兩行 */
function clampDescs(){
  var ps=document.querySelectorAll("#parents .progress-code>p, #parents .panel>p, #parents .visit-note");
  ps.forEach(function(p){
    if(p.__clamped||p.closest("#parentMsgBox"))return;
    var t=(p.textContent||"").trim();
    if(t.length<95)return;
    p.__clamped=true;p.classList.add("pdesc-clamp");
    var b=document.createElement("button");b.type="button";b.className="pdesc-more";b.textContent="更多說明 ▾";
    b.addEventListener("click",function(){
      var open=p.classList.toggle("pdesc-clamp");
      b.textContent=open?"更多說明 ▾":"收起說明 ▴";
    });
    p.parentNode.insertBefore(b,p.nextSibling);
  });
}
clampDescs();setTimeout(clampDescs,600);

/* ── 留言附圖 ── */
var box=$("parentMsgBox"),sendBtn=$("msgSend");
if(!box||!sendBtn)return;
var attach=document.createElement("div");attach.className="msg-attach";
attach.innerHTML=
 '<div class="ma-row"><button type="button" class="btn ghost" id="msgAttachBtn">📷 附上截圖</button>'+
 '<span class="ma-meta" id="msgAttachMeta">遇到錯誤畫面，截圖一起送比較好找問題</span></div>'+
 '<input type="file" id="msgAttachFile" accept="image/png,image/jpeg,image/webp,image/gif" hidden>'+
 '<img class="ma-prev hidden" id="msgAttachPrev" alt="留言附圖預覽">'+
 '<div class="ma-row hidden" id="msgAttachOps" style="margin-top:8px"><button type="button" class="btn ghost" id="msgAttachRemove">移除圖片</button></div>'+
 '<p class="ma-note">只附 1 張，送出前會自動壓縮並去除照片定位等資訊；圖片只送站長後台、不公開，90 天後自動清除。截圖請避開孩子全名、學校班級。</p>';
var actions=sendBtn.closest(".qactions");
if(actions)actions.parentNode.insertBefore(attach,actions);else box.appendChild(attach);

var attachData=""; /* 壓縮後 data URL */
var fileInput=$("msgAttachFile"),prev=$("msgAttachPrev"),meta=$("msgAttachMeta"),ops=$("msgAttachOps");
function setAttach(data,label){
  attachData=data||"";
  if(attachData){prev.src=attachData;prev.classList.remove("hidden");ops.classList.remove("hidden");
    meta.textContent=label||"已附上截圖";}
  else{prev.removeAttribute("src");prev.classList.add("hidden");ops.classList.add("hidden");
    meta.textContent="遇到錯誤畫面，截圖一起送比較好找問題";}
}
$("msgAttachBtn").addEventListener("click",function(){fileInput.click()});
$("msgAttachRemove").addEventListener("click",function(){fileInput.value="";setAttach("")});

function compress(file){
  return new Promise(function(resolve,reject){
    var url=URL.createObjectURL(file),img=new Image();
    img.onload=function(){
      URL.revokeObjectURL(url);
      var scale=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight));
      var w=Math.max(1,Math.round(img.naturalWidth*scale)),h=Math.max(1,Math.round(img.naturalHeight*scale));
      var data="";
      for(var q=0.82;q>=0.4;q-=0.14){
        var cv=document.createElement("canvas");cv.width=w;cv.height=h;
        var cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,w,h);
        cx.drawImage(img,0,0,w,h);
        data=cv.toDataURL("image/jpeg",q);
        if(data.length<=480000)break;
        if(q<=0.55){w=Math.round(w*0.8);h=Math.round(h*0.8)}
      }
      if(data.length>520000)reject(new Error("too-big"));else resolve(data);
    };
    img.onerror=function(){URL.revokeObjectURL(url);reject(new Error("bad-image"))};
    img.src=url;
  });
}
function takeFile(file){
  if(!file)return;
  if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)){
    meta.textContent="只能附圖片檔（PNG／JPG／WebP／GIF）";return;}
  if(file.size>10*1024*1024){meta.textContent="圖片太大了，請選 10MB 以內的截圖";return;}
  meta.textContent="圖片壓縮中…";
  compress(file).then(function(data){
    var kb=Math.round(data.length*3/4/1024);
    setAttach(data,"已附上截圖（壓縮後約 "+kb+"KB）");
  }).catch(function(){meta.textContent="這張圖讀不到，換一張試試";setAttach("")});
}
fileInput.addEventListener("change",function(){takeFile(fileInput.files&&fileInput.files[0])});
var bodyEl=$("msgBody");
if(bodyEl)bodyEl.addEventListener("paste",function(e){
  var items=e.clipboardData&&e.clipboardData.items;if(!items)return;
  for(var i=0;i<items.length;i++)if(items[i].type.indexOf("image/")===0){
    e.preventDefault();takeFile(items[i].getAsFile());break;}
});

/* 送出：有附圖時以後台為準（失敗保留內容可重送），文字另寄信箱並註明有附圖 */
sendBtn.onclick=function(){
  var text=(typeof buildParentMessage==="function")?buildParentMessage():"";
  if(!text)return;
  var st=$("msgStatus"),name=$("msgName").value.trim().slice(0,20);
  sendBtn.disabled=true;st.className="type-note";
  st.textContent=attachData?"留言與截圖送出中…":"留言送出中…";
  var reportBody={type:"message",name:name,message:text.slice(0,1000)};
  if(attachData)reportBody.image=attachData;
  var toWorker=fetch("https://monster-academy.playhere888.workers.dev/api/report",{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(reportBody)
  }).then(function(r){if(!r.ok)throw new Error("report "+r.status);return true});
  var fd=new FormData();
  fd.append("name",name||"怪獸學院家長");
  fd.append("message",text+(attachData?"\n（附圖 1 張，已送站長後台查看）":""));
  fd.append("_subject","怪獸學院留言");
  var toMail=fetch("https://sendm8.com/f/fdqybg6fjj",{method:"POST",headers:{Accept:"application/json"},body:fd})
    .then(function(r){return r.text().then(function(t){
      var j=null;try{j=JSON.parse(t)}catch(e){}
      if(!(r.ok&&(!j||j.ok===true||j.success===true||j.success==="true")))throw new Error("mail "+r.status);
      return true;})});
  var main=attachData?toWorker:toMail;
  var other=attachData?toMail:toWorker;
  other.catch(function(){});
  main.then(function(){
    st.className="type-note msg-ok";
    st.textContent=attachData?"已送出！留言和截圖站長都收到了，謝謝你。"
                              :"已送出！謝謝你的留言，站長收到後會再處理。";
    if(typeof toast==="function")toast("留言已送出，謝謝你！");
    $("msgBody").value="";fileInput.value="";setAttach("");
  }).catch(function(){
    st.className="type-note";
    st.textContent=attachData?"截圖送出失敗（可能是網路問題），內容都還在，請稍後再按一次。"
                             :"送出失敗（可能是網路問題），請稍後再按一次「送出留言」。";
  }).then(function(){sendBtn.disabled=false});
};
})();
