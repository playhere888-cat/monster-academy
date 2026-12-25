"use strict";
/* ═══ 低年級自動唸題＋iPhone 帶著進度加入主畫面（2026-12-25）═══
   1. 1–2 年級的練習（含今日任務）和闖關、加分回合，換題時自動唸題目；計時挑戰不唸。
      題目裡有注音符號就不自動唸（免得唸出答案），「朗讀題目」照舊可以自己按。
      開關在練習設定和題目旁邊，存 ma-auto-read（"1"／"0"，沒按過＝開），跟著進度碼（56 號檔）和換小朋友（36 號檔）。
      一作答、離開或切到別的分頁就停止唸。
   2. 加入主畫面說明裡的「複製進度碼」（iPhone 主畫面圖示和 Safari 各存各的進度）。 */
(function(){
var KEY="ma-auto-read";
function $(id){return document.getElementById(id)}
function on(){try{return localStorage.getItem(KEY)!=="0"}catch(e){return true}}
function stop(){try{if("speechSynthesis" in window)speechSynthesis.cancel()}catch(e){}}
function label(){return on()?"自動唸題：開":"自動唸題：關"}
function sync(){
  document.querySelectorAll("[data-auto-read]").forEach(function(b){b.textContent=label();b.setAttribute("aria-pressed",on())});
}
function toggle(q){
  var v=!on();try{localStorage.setItem(KEY,v?"1":"0")}catch(e){}
  if(!v)stop();else if(q)read(q);
  sync();
}
function read(q){
  if(!q||!on()||document.hidden||!("speechSynthesis" in window)||typeof speakQuestion!=="function")return;
  if(/[\u3105-\u3129]/.test(q.q))return;
  speakQuestion(q);
}
function after(row,q,g){
  if(!(+g<=2)||!row||!q)return;
  var sp=row.querySelector(".speak-btn");
  if(!sp||!sp.getClientRects().length)return;
  if(!row.querySelector("[data-auto-read]")){
    var b=document.createElement("button");b.type="button";b.className="speak-btn auto-read-btn";
    b.setAttribute("data-auto-read","1");b.onclick=function(){toggle(q)};
    sp.insertAdjacentElement("afterend",b);
  }
  sync();read(q);
}
if(typeof showQuestion==="function"){
  var _sq=showQuestion;
  showQuestion=function(){var r=_sq.apply(this,arguments);try{after($("qHintRow"),quizQs[quizIdx],quizGrade)}catch(e){}return r};
}
if(typeof showChQuestion==="function"){
  var _sc=showChQuestion;
  showChQuestion=function(){var r=_sc.apply(this,arguments);try{if(!window.__timedPlaying&&chMode!=="timed")after($("chHintRow"),ch.qs[ch.idx],chGrade)}catch(e){}return r};
}
document.addEventListener("click",function(e){
  var t=e.target&&e.target.closest?e.target.closest("#qOpts .opt,#chOpts button,#qQuit,#chQuit,nav a"):null;
  if(t)stop();
},true);
document.addEventListener("visibilitychange",function(){if(document.hidden)stop()});

/* 練習設定：只在 1–2 年級顯示 */
var setup=$("quizSetup");
if(setup&&"speechSynthesis" in window){
  var row=document.createElement("div");row.className="sel-row";
  row.innerHTML='<span class="lab">唸題</span><button type="button" class="btn ghost" id="autoReadToggle" data-auto-read="1"></button><span class="type-note">每一題會自動唸出來，按一下可以開或關</span>';
  setup.appendChild(row);
  $("autoReadToggle").onclick=function(){toggle()};
  var rowSync=function(){row.style.display=+(typeof currentGrade!=="undefined"?currentGrade:3)<=2?"":"none"};
  rowSync();sync();
  if(typeof syncAllGrades==="function"){var _sag=syncAllGrades;syncAllGrades=function(){var r=_sag.apply(this,arguments);try{rowSync()}catch(e){}return r}}
}
window.__autoRead={on:on,toggle:toggle};

/* 複製進度碼 */
var cp=$("a2hsCopyCode");
if(cp)cp.onclick=function(){
  if(typeof profile==="undefined"||!profile.pet){toast("先建立小朋友的資料，才有進度可以帶過去");return}
  var code;try{code=encodeProgress()}catch(e){toast("進度碼產生失敗，請到家長專區再試一次");return}
  function ok(){try{localStorage.setItem("ma-last-backup",String(Date.now()))}catch(e){}cp.textContent="已複製，可以去加入主畫面了"}
  function bad(){toast("這個瀏覽器不能自動複製，請到家長專區「保存進度」產生進度碼再複製")}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(code).then(ok,bad);else bad();
};
})();
