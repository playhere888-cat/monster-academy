/* 73：家長專區獨立連結＋裝置分流（2026-12-22）
   家長連結 parent.html（OG 分享預覽、獨立主畫面圖示）→ ?parent=1。
   開過 parent.html 的裝置標記為家長裝置：顯示家長入口、解鎖記住 30 天（08 號檔）。
   沒開過的裝置（孩子手機）預設不顯示家長入口；家長專區「設定」開關可強制顯示／隱藏，
   直接開 parent.html 永遠進得來（密碼把關），不會被鎖在外面。 */
(function(){
var KEY="ma_hide_parent_entry",SHOW_KEY="ma_show_parent_entry";
function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
function isParentDevice(){return lsGet("ma_parent_device")==="1"}
function hidden(){
  if(window.__previewMode)return false;
  if(lsGet(KEY)==="1")return true;
  if(lsGet(SHOW_KEY)==="1")return false;
  return !isParentDevice();
}
function applyHide(){
  if(document.body.classList.contains("parent-page"))return;
  var hide=hidden();
  var sec=document.getElementById("parents");if(sec)sec.style.display=hide?"none":"";
}
applyHide();
/* 18 號檔稍後切 parent-page 時再檢查一次，避免隱藏誤傷家長頁 */
setTimeout(applyHide,600);
/* 首頁家長方塊「分享家長連結給家長」：原生分享，沒支援就複製連結 */
var homeShare=document.getElementById("parentHomeShare");
if(homeShare)homeShare.addEventListener("click",function(){
  var link=location.origin+location.pathname.replace(/[^/]*$/,"")+"parent.html";
  var data={title:"怪獸學院家長專區",text:"怪獸學院家長專區（需家長密碼）：",url:link};
  if(navigator.share){navigator.share(data).catch(function(){});return}
  function done(){var o=homeShare.textContent;homeShare.textContent="已複製家長連結 ✓";setTimeout(function(){homeShare.textContent=o},2000)}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(link).then(done,function(){});
});
/* 家長入口在首頁分享卡下方方塊（index.html #parentHomeCard，2026-12-22 定版），
   頁尾小連結與主選單家長標籤已移除避免重複（2026-12-22 使用者定版），只留方塊入口。 */
/* 從家長專區加入主畫面時，存的是家長版圖示（獨立 manifest），不是孩子版 */
if(/[?&]parent=/.test(location.search)){
  var mf=document.querySelector('link[rel="manifest"]');
  if(mf)mf.href="parent.webmanifest";
  var at=document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if(!at){at=document.createElement("meta");at.name="apple-mobile-web-app-title";document.head.appendChild(at)}
  at.content="家長專區";
  document.title="怪獸學院家長專區";
}

var host=document.getElementById("parentCat-eye")||document.getElementById("parents");
if(!host||document.getElementById("parentLinkBox"))return;
var link=location.origin+location.pathname.replace(/[^/]*$/,"")+"parent.html";
var box=document.createElement("div");
box.className="progress-code";box.id="parentLinkBox";
box.innerHTML=
 '<h4 style="color:var(--green);font-size:19px;margin:0 0 6px">🔗 家長專屬連結（和孩子手機分開用）</h4>'+
 '<p class="visit-note">把這個連結存在家長自己的手機，第一次開會教你加入主畫面，圖示名稱是「家長專區」，和孩子版分開。在家長手機解鎖一次會記住 30 天；孩子手機沒開過這個連結，就不會顯示家長入口。</p>'+
 '<p style="word-break:break-all;font-weight:900;color:var(--green);background:var(--mint,#e7f6ec);border-radius:14px;padding:12px 14px;margin:10px 0" id="parentLinkText">'+link+'</p>'+
 '<div class="qactions" style="display:flex;gap:8px;flex-wrap:wrap">'+
 '<button class="btn solid" id="parentLinkCopy" type="button">複製家長連結</button>'+
 '<button class="btn solid-o" id="parentLinkShare" type="button">分享到 LINE／訊息</button></div>'+
 '<p class="visit-note" style="margin-top:12px"><b>另一支手機第一次用：</b>開連結 → 輸入家長密碼（新裝置會先請你設定）→ 到上方「雲端跨裝置同步」登入<b>同一個家長帳號</b>並按「下載進度」，就看得到孩子的資料。孩子那台要先登入同一帳號並開啟自動同步，資料才會即時更新。</p>'+
 '<div style="border-top:2px dashed var(--line,#cfe6d6);margin-top:14px;padding-top:14px">'+
 '<p class="visit-note" style="margin:0 0 10px"><b>這台裝置的家長入口：</b>'+(hidden()?"目前隱藏（孩子手機預設）。":"目前顯示。")+'沒開過家長連結的裝置預設不顯示；需要時可在這裡強制顯示或隱藏，家長用上面的連結永遠進得來。</p>'+
 '<button class="btn '+(hidden()?"solid":"solid-o")+'" id="parentHideToggle" type="button">'+(hidden()?"在這台裝置顯示家長入口":"隱藏這台裝置的家長入口")+'</button></div>';
/* 連結卡放「設定」最上方、不進摺疊（2026-12-22 修：原本被精簡程式收進摺疊卡找不到） */
var head=host.querySelector(".parent-cat-head");
if(head&&head.parentNode===host)host.insertBefore(box,head.nextSibling);
else host.insertBefore(box,host.firstChild);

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
    if(hidden()){localStorage.removeItem(KEY);localStorage.setItem(SHOW_KEY,"1")}
    else{localStorage.setItem(KEY,"1");localStorage.removeItem(SHOW_KEY)}
  }catch(e){}
  location.reload();
});
})();
