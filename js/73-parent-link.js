/* 73：家長專區獨立連結（2026-12-22；2026-12-25 合併入口）
   家長連結 parent.html（OG 分享預覽、獨立主畫面圖示）→ ?parent=1。
   首頁只有一個家長入口：下方「家長專區」方塊（index.html #parentHomeCard，按鈕在 79 號檔）。
   哪一支是家長手機只看有沒有輸入過邀請碼（08 號檔 isParentDevice），開過連結不算。 */
(function(){
/* 首頁不再顯示長頁入口卡；用 class 判斷，才不會把打開的家長頁一起藏掉 */
var hideCss=document.createElement("style");
hideCss.textContent="body:not(.parent-page) #parents{display:none!important}";
document.head.appendChild(hideCss);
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
 '<h4 style="color:var(--green);font-size:19px;margin:0 0 6px">🔗 家長專區連結</h4>'+
 '<p class="visit-note">家長手機打開這個連結，可以加入主畫面，圖示名稱是「家長專區」，和孩子版分開。第一次用要輸入孩子手機產生的邀請碼。</p>'+
 '<p style="word-break:break-all;font-weight:900;color:var(--green);background:var(--mint,#e7f6ec);border-radius:14px;padding:12px 14px;margin:10px 0" id="parentLinkText">'+link+'</p>'+
 '<div class="qactions" style="display:flex;gap:8px;flex-wrap:wrap">'+
 '<button class="btn solid" id="parentLinkCopy" type="button">複製家長連結</button>'+
 '<button class="btn solid-o" id="parentLinkShare" type="button">分享到 LINE／訊息</button></div>'+
 '<p class="visit-note" style="margin-top:12px">有註冊家長帳號的，也可以在兩支手機登入同一個帳號，用下面的「雲端跨裝置同步」。</p>';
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
  var data={title:"怪獸學院家長專區",text:"怪獸學院家長專區：",url:link};
  if(navigator.share)navigator.share(data).catch(function(){});
  else copyBtn.click();
});
})();
