"use strict";
/* ═══════════ 進度備份提醒＋備份檔 ═══════════
   進度碼常常超過 10 萬字，QR code 放不下，所以改用「備份檔」：
   - 家長專區「保存進度」多兩個按鈕：存成備份檔（手機可直接分享到 LINE／雲端，不支援時下載 .txt）、從備份檔還原。
   - 開頭畫面「貼上進度碼」旁也能選備份檔還原。
   - 記錄上次備份時間 ma-last-backup（每個孩子各自一份，36 號檔 EXTRA）；產生、複製進度碼或存備份檔都算。
   - 超過 7 天沒備份（或從沒備份、已答 20 題以上）：家長專區總覽最上方提醒，孩子端每 7 天提醒一次。 */
(function(){
var LAST="ma-last-backup",NAG="ma-backup-nag",DAY=864e5;
function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
function set(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function hasMe(){return typeof profile!=="undefined"&&profile&&profile.name&&profile.pet&&!window.__previewMode}
function mark(){set(LAST,String(Date.now()));renderRemind()}
function daysSince(){var t=+get(LAST)||0;return t?Math.floor((Date.now()-t)/DAY):-1}
function answered(){try{return LS.history.length}catch(e){return 0}}
function overdue(){if(!hasMe())return false;var d=daysSince();return d<0?answered()>=20:d>=7}
function ymd(){var d=new Date();return d.getFullYear()+("0"+(d.getMonth()+1)).slice(-2)+("0"+d.getDate()).slice(-2)}

function backupFile(){
  if(!hasMe()){toast("先建立小朋友的資料，才有進度可以備份");return}
  var code;try{code=encodeProgress()}catch(e){toast("備份失敗，請改用「產生進度碼」再複製");return}
  /* 檔名用英數字（有些瀏覽器會把中文檔名換成 download） */
  var d=new Date(),name="monster-academy-backup-"+ymd()+"-"+("0"+d.getHours()).slice(-2)+("0"+d.getMinutes()).slice(-2)+".txt";
  var file=null;try{file=new File([code],name,{type:"text/plain"})}catch(e){}
  if(file&&navigator.canShare&&navigator.share){
    try{
      if(navigator.canShare({files:[file]})){
        navigator.share({files:[file],title:"怪獸學院進度備份"}).then(function(){mark();toast("「"+profile.name+"」的備份檔已分享，記得存在找得到的地方 ★")}).catch(function(e){
          if(e&&e.name==="AbortError")return;download(code,name)});
        return;
      }
    }catch(e){}
  }
  download(code,name);
}
function download(code,name){
  try{
    var url=URL.createObjectURL(new Blob([code],{type:"text/plain"}));
    var a=document.createElement("a");a.href=url;a.download=name;a.style.display="none";document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(url);a.remove()},4000);
    mark();toast("已下載「"+profile.name+"」的備份檔："+name);
  }catch(e){toast("這個瀏覽器不能存檔，請改用「產生進度碼」再複製")}
}
function pickFile(){
  var inp=document.createElement("input");inp.type="file";inp.accept=".txt,text/plain";
  inp.onchange=function(){
    var f=inp.files&&inp.files[0];if(!f)return;
    if(f.size>5e6){toast("這個檔案太大，不是怪獸學院的備份檔");return}
    var rd=new FileReader();
    rd.onload=function(){
      var code=String(rd.result||"").trim();
      if(typeof window.__rescueRestore==="function"){if(window.__rescueRestore(code))toast("已從備份檔還原進度 ★")}
      else{try{restoreProgress(code);toast("已從備份檔還原進度 ★")}catch(e){toast("這個檔案不是怪獸學院的備份檔")}}
    };
    rd.onerror=function(){toast("讀不到這個檔案，請再試一次")};
    rd.readAsText(f);
  };
  inp.click();
}
window.backupFile=backupFile;

/* 家長專區「保存進度」 */
var pcEl=document.getElementById("progressCode");
var codeBox=(pcEl&&pcEl.closest&&pcEl.closest(".progress-code"))||document.querySelector(".progress-code");
if(codeBox){
  var acts=codeBox.querySelector(".qactions");
  var row=document.createElement("div");row.className="qactions backup-row";
  row.innerHTML='<button class="btn solid-o" type="button" id="backupFile">'+iconSVG("download","btn-ic")+'存成備份檔／分享</button>'
    +'<button class="btn ghost" type="button" id="backupPick">'+iconSVG("retry","btn-ic")+'從備份檔還原</button>';
  codeBox.insertBefore(row,acts?acts.nextSibling:null);
  var tip=document.createElement("p");tip.className="backup-tip";tip.id="backupTip";
  codeBox.insertBefore(tip,row.nextSibling);
  document.getElementById("backupFile").onclick=backupFile;
  document.getElementById("backupPick").onclick=pickFile;
}
["makeCode","copyCode"].forEach(function(id){var b=document.getElementById(id);if(b)b.addEventListener("click",function(){if(hasMe())mark()})});

/* 開頭畫面「貼上進度碼」 */
var rform=document.querySelector("#entryModal .rescue-form");
if(rform){
  var rb=document.createElement("button");rb.type="button";rb.className="btn ghost backup-entry";
  rb.innerHTML=iconSVG("retry","btn-ic")+"選擇備份檔還原";rb.onclick=pickFile;
  var go=rform.querySelector('[data-rs="go"]');rform.insertBefore(rb,go?go.nextSibling:null);
}

/* 家長專區總覽：提醒 */
var ov=document.getElementById("parentCat-overview"),banner=null;
if(ov){
  banner=document.createElement("div");banner.className="backup-remind hidden";banner.id="backupRemind";
  ov.insertBefore(banner,ov.firstChild);
  banner.addEventListener("click",function(e){if(e.target.closest("[data-bk]"))backupFile()});
}
function renderRemind(){
  var tipEl=document.getElementById("backupTip");
  var d=daysSince();
  if(tipEl)tipEl.textContent=!hasMe()?"":d<0?"還沒有備份過。建議每週存一次備份檔，手機壞掉或換手機時才找得回來。"
    :"上次備份："+(d===0?"今天":d+" 天前")+(d>=7?"，該再備份一次了。":"。");
  if(!banner)return;
  if(!overdue()){banner.classList.add("hidden");return}
  banner.classList.remove("hidden");
  banner.innerHTML='<div class="bk-text"><b>'+(d<0?"還沒有備份過「"+esc(profile.name)+"」的進度":"已經 "+d+" 天沒有備份進度了")+'</b>'
    +'<span>手機壞掉、換手機或清除瀏覽器資料時，進度會不見。存一份備份檔，一鍵就好。</span></div>'
    +'<button class="btn solid" type="button" data-bk="1">'+iconSVG("download","btn-ic")+'現在備份</button>';
}
window.renderBackupRemind=renderRemind;
renderRemind();
if(typeof renderParentReport==="function"){var _rpr=renderParentReport;renderParentReport=function(){var r=_rpr.apply(this,arguments);try{renderRemind()}catch(e){}return r}}
var _gs=document.getElementById("gateStart");if(_gs)_gs.addEventListener("click",function(){setTimeout(renderRemind,80)});
setInterval(renderRemind,60000);

/* 孩子端：每 7 天提醒一次（開頁 20 秒後，有其他視窗開著就不提醒） */
setTimeout(function(){
  if(!overdue()||document.body.classList.contains("parent-page"))return;
  var n=+get(NAG)||0;if(Date.now()-n<7*DAY)return;
  set(NAG,String(Date.now()));
  toast("記得請爸爸媽媽到「家長專區」幫你備份進度，小怪獸才不會走丟喔！");
},20000);
})();
