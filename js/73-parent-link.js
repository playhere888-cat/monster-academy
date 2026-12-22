/* 73：家長專區獨立連結＋孩子端隱藏入口（2026-12-22）
   家長連結 parent.html（OG 分享預覽）→ ?parent=1，仍需家長密碼。
   孩子裝置可在家長專區「設定」開啟隱藏：主選單與首頁家長入口消失，
   直接開 parent.html 仍可進（密碼把關），家長不會被鎖在外面。 */
(function(){
var KEY="ma_hide_parent_entry";
function hidden(){try{return localStorage.getItem(KEY)==="1"}catch(e){return false}}
function applyHide(){
  if(!hidden()||document.body.classList.contains("parent-page"))return;
  var nav=document.querySelector("[data-parent-nav]");if(nav)nav.style.display="none";
  var sec=document.getElementById("parents");if(sec)sec.style.display="none";
  var sl=document.getElementById("sloganMsgLink");
  if(sl&&sl.parentNode)sl.parentNode.style.display="none";
}
applyHide();
/* 18 號檔稍後切 parent-page 時再檢查一次，避免隱藏誤傷家長頁 */
setTimeout(applyHide,600);

var host=document.getElementById("parentCat-eye")||document.getElementById("parents");
if(!host||document.getElementById("parentLinkBox"))return;
var link=location.origin+location.pathname.replace(/[^/]*$/,"")+"parent.html";
var box=document.createElement("div");
box.className="progress-code";box.id="parentLinkBox";
box.innerHTML=
 '<h4 style="color:var(--green);font-size:19px;margin:0 0 6px">🔗 家長專屬連結（和孩子手機分開用）</h4>'+
 '<p class="visit-note">把這個連結存在家長自己的手機（加入主畫面或書籤），點開直接進家長專區，仍要輸入家長密碼，孩子亂點也改不了設定。</p>'+
 '<p style="word-break:break-all;font-weight:900;color:var(--green);background:var(--mint,#e7f6ec);border-radius:14px;padding:12px 14px;margin:10px 0" id="parentLinkText">'+link+'</p>'+
 '<div class="qactions" style="display:flex;gap:8px;flex-wrap:wrap">'+
 '<button class="btn solid" id="parentLinkCopy" type="button">複製家長連結</button>'+
 '<button class="btn solid-o" id="parentLinkShare" type="button">分享到 LINE／訊息</button></div>'+
 '<p class="visit-note" style="margin-top:12px"><b>另一支手機第一次用：</b>開連結 → 輸入家長密碼（新裝置會先請你設定）→ 到上方「雲端跨裝置同步」登入<b>同一個家長帳號</b>並按「下載進度」，就看得到孩子的資料。孩子那台要先登入同一帳號並開啟自動同步，資料才會即時更新。</p>'+
 '<div style="border-top:2px dashed var(--line,#cfe6d6);margin-top:14px;padding-top:14px">'+
 '<p class="visit-note" style="margin:0 0 10px"><b>這台是孩子的手機？</b>開啟後這台裝置的主選單與首頁不再顯示「家長專區」入口；家長自己用上面的連結還是進得來（需密碼）。</p>'+
 '<button class="btn '+(hidden()?"solid":"solid-o")+'" id="parentHideToggle" type="button">'+(hidden()?"已隱藏家長入口（點我恢復顯示）":"隱藏這台裝置的家長入口")+'</button></div>';
host.appendChild(box);

var copyBtn=document.getElementById("parentLinkCopy");
copyBtn.addEventListener("click",function(){
  function done(){copyBtn.textContent="已複製 ✓";setTimeout(function(){copyBtn.textContent="複製家長連結"},2000)}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(link).then(done,function(){fallback()});
  else fallback();
  function fallback(){var t=document.createElement("textarea");t.value=link;document.body.appendChild(t);t.select();try{document.execCommand("copy");done()}catch(e){}t.remove()}
});
document.getElementById("parentLinkShare").addEventListener("click",function(){
  var data={title:"怪獸學院家長專區",text:"怪獸學院家長專區（需家長密碼）：",url:link};
  if(navigator.share)navigator.share(data).catch(function(){});
  else copyBtn.click();
});
document.getElementById("parentHideToggle").addEventListener("click",function(){
  try{
    if(hidden())localStorage.removeItem(KEY);else localStorage.setItem(KEY,"1");
  }catch(e){}
  location.reload();
});
})();
