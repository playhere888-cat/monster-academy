"use strict";
/* ═══ 刪除帳號，重新開始（家長專區 → 設定）═══
   清掉這台裝置上怪獸學院的所有資料（進度、備份、家長密碼、信件、設定），重新載入回到開頭畫面。
   刪除前要輸入「刪除」確認，並提醒先產生進度碼備份。訪客計數標記（ma-hits-counted）保留，避免重複計算訪客。 */
(function(){
var box=document.getElementById("parentCat-eye");if(!box)return;
var KEEP={"ma-hits-counted":1,"ma-kids-v1":1}; /* 其他孩子的檔案（36 號檔）保留 */
function ours(k){return /^(ma-|monster)/.test(k)&&!KEEP[k]}
var head=document.createElement("div");head.className="parent-sub-head";
head.innerHTML="<h3>刪除帳號</h3><p>想讓使用中的小朋友從頭開始時用；其他孩子的檔案會保留。</p>";
var card=document.createElement("div");card.className="panel del-account";card.id="delAccount";
card.innerHTML='<h4>刪除帳號，重新開始</h4>'
 +'<p>會清掉<b>這台裝置</b>上怪獸學院的所有資料（「孩子檔案」裡其他小朋友的除外）：名字、年級、小怪獸、經驗值、星星金幣、裝扮、闖關與冒險進度、錯題本、學習報告、敲敲話信件、獎勵規則、家長密碼和設定。刪除後回到開頭畫面重新建檔。</p>'
 +'<p class="del-warn">刪除後無法復原。想留一份的話，先到上面「保存進度」按「產生進度碼」並複製保存。</p>'
 +'<button class="btn ghost del-open" type="button" id="delAccountOpen">刪除帳號</button>'
 +'<div class="del-confirm hidden"><label for="delAccountInput">確定要刪除的話，請輸入「刪除」兩個字：</label>'
 +'<input id="delAccountInput" type="text" autocomplete="off" placeholder="刪除">'
 +'<div class="del-btns"><button class="btn del-go" type="button" id="delAccountGo" disabled>刪除並重新開始</button>'
 +'<button class="btn ghost" type="button" id="delAccountCancel">先不要</button></div></div>';
box.appendChild(head);box.appendChild(card);
var conf=card.querySelector(".del-confirm"),inp=document.getElementById("delAccountInput"),go=document.getElementById("delAccountGo");
document.getElementById("delAccountOpen").onclick=function(){conf.classList.remove("hidden");this.hidden=true;inp.value="";go.disabled=true;setTimeout(function(){inp.focus()},30)};
document.getElementById("delAccountCancel").onclick=function(){conf.classList.add("hidden");document.getElementById("delAccountOpen").hidden=false};
inp.addEventListener("input",function(){go.disabled=inp.value.trim()!=="刪除"});
go.onclick=function(){
  if(inp.value.trim()!=="刪除")return;
  window.__loadFailed=true; /* 停止所有自動存檔，避免關頁時又存回去 */
  try{var ks=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&ours(k))ks.push(k)}ks.forEach(function(k){localStorage.removeItem(k)})}catch(e){}
  try{sessionStorage.clear()}catch(e){}
  alert("帳號已經刪除，接下來會回到開頭畫面重新開始。");
  location.replace(location.pathname);
};
window.__deleteAccountKeys=ours;
})();
