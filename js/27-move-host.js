"use strict";
/* ═══ 搬家到新網址（Render）═══
   舊網址（github.io）頂端顯示「帶著進度搬家」：把進度碼放在新網址的 # 後面
   （# 後面的內容不會傳到伺服器）。新網址讀到 #move= 就寫入存檔、清掉網址再重新載入，
   由 21 號檔照平常方式還原。舊網址保留，舊的主畫面捷徑一樣能用。 */
(function(){
  var NEW_ORIGIN="https://monster-academy.onrender.com";
  var KEY="monster-academy-progress-v1";
  var host=location.hostname;
  var isOld=/github\.io$/.test(host)||!!window.__forceMoveSource;
  var isNew=location.origin===NEW_ORIGIN||window.__forceMoveTarget;

  /* ── 新網址：接收進度 ── */
  var m=/^#move=(.+)$/.exec(location.hash||"");
  if(m&&(isNew||!isOld)){
    var code="";
    try{code=decodeURIComponent(m[1])}catch(e){}
    try{history.replaceState(null,"",location.pathname+location.search)}catch(e){}
    var ok=false;
    try{var d=decodeProgress(code);ok=!!(d&&d.profile&&d.profile.name&&d.profile.petId)}catch(e){}
    if(!ok){toast("搬家用的進度碼不完整，請回舊網址再按一次搬家");return}
    /* 先留一份搬來的進度：就算下面按了取消，之後也能在開頭畫面或家長專區找回 */
    try{localStorage.setItem(KEY+"-moved",code)}catch(e){}
    var cur=null;try{cur=localStorage.getItem(KEY)}catch(e){}
    if(cur&&cur!==code&&!confirm("這個網址已經有一份進度。要改用舊網址帶來的進度（"
      +d.profile.name+"）嗎？\n按「取消」會保留這裡原本的進度。"))return;
    /* 重新載入前凍結所有存檔：否則關頁時會把畫面上原本那份進度存回去，蓋掉剛搬來的（2026-12-19 修正） */
    window.__loadFailed=true;
    try{
      if(cur&&cur!==code)localStorage.setItem(KEY+"-backup",cur);
      localStorage.setItem(KEY,code);
      localStorage.removeItem(KEY+"-moved");
      sessionStorage.setItem("maMovedIn","1");
    }catch(e){window.__loadFailed=false;toast("瀏覽器不允許存檔，請改用家長專區的進度碼貼上還原");return}
    location.reload();
    return;
  }
  if(isNew){
    var moved=false;try{moved=sessionStorage.getItem("maMovedIn")==="1";sessionStorage.removeItem("maMovedIn")}catch(e){}
    if(moved)setTimeout(function(){
      alert("搬家完成！進度都帶過來了。\n\n記得把這個新網址加到主畫面：Safari 下方的「分享」→「加入主畫面」。\n\n小提醒：iPhone 主畫面圖示和 Safari 各存各的進度。從新圖示打開如果是空的，在開頭畫面按「已經有進度？貼上進度碼」，再到家長專區產生進度碼貼過去就好。");
    },800);
    return;
  }
  if(!isOld)return;

  /* ── 舊網址：開頁直接跳出搬家視窗 ── */
  function hasProgress(){
    try{return !!localStorage.getItem(KEY)}catch(e){return false}
  }
  function build(){
    if(document.getElementById("moveHost"))return;
    var name="";
    try{var sv=localStorage.getItem(KEY);if(sv)name=decodeProgress(sv).profile.name||""}catch(e){}
    var bar=document.createElement("div");
    bar.id="moveHost";bar.className="move-host";
    bar.setAttribute("role","dialog");bar.setAttribute("aria-modal","true");bar.setAttribute("aria-labelledby","moveTitle");
    bar.innerHTML='<div class="move-in"><div class="move-ic" aria-hidden="true">🚀</div>'
      +'<h2 id="moveTitle">怪獸學院搬新家了！</h2>'
      +'<p>新網址是<br><b class="move-url">monster-academy<wbr>.onrender.com</b></p>'
      +(name?'<p>按下面的按鈕，<b>'+esc(name)+'</b> 的進度、星星和怪獸會一起帶過去，接著玩就好。</p>'
        :'<p>按下面的按鈕前往新網址。</p>')
      +'<a class="btn solid" id="moveGo" href="'+NEW_ORIGIN+'/">'+(name?"帶著進度搬過去":"前往新網址")+'</a>'
      +(name?'<button class="btn ghost" type="button" id="moveCopy">複製進度碼（備用）</button>':"")
      +'<button class="btn ghost" type="button" id="moveLater">先留在這裡</button>'
      +'<small>舊網址 <b>12/26</b> 起停用，到時會自動帶著進度轉到新網址。搬過去之後，記得把新網址加到主畫面。</small></div>';
    document.body.appendChild(bar);
    document.documentElement.classList.add("move-open");
    var go=document.getElementById("moveGo");
    go.onclick=function(){
      var code="";
      try{
        if(!window.__previewMode&&typeof profile!=="undefined"&&profile.name&&profile.pet)code=encodeProgress();
        else code=localStorage.getItem(KEY)||"";
      }catch(err){}
      this.href=NEW_ORIGIN+"/"+(code?"#move="+encodeURIComponent(code):"");
      /* 順便複製一份進度碼到剪貼簿，萬一搬過去開在別的瀏覽器還能貼上 */
      try{if(code&&navigator.clipboard)navigator.clipboard.writeText(code)}catch(err){}
    };
    var cp=document.getElementById("moveCopy");
    if(cp)cp.onclick=function(){
      var code="";try{code=(!window.__previewMode&&profile.name&&profile.pet)?encodeProgress():(localStorage.getItem(KEY)||"")}catch(err){}
      var btn=this;
      function shown(){var t=document.createElement("textarea");t.className="move-code";t.readOnly=true;t.value=code;btn.after(t);t.select()}
      if(navigator.clipboard)navigator.clipboard.writeText(code).then(function(){btn.textContent="已複製！搬過去空白時，到開頭畫面貼上"},shown);else shown();
    };
        document.getElementById("moveLater").onclick=function(){
      bar.remove();document.documentElement.classList.remove("move-open");
      try{sessionStorage.setItem("maMoveLater","1")}catch(e){}
    };
    setTimeout(function(){try{go.focus()}catch(e){}},50);
  }
  var later=false;try{later=sessionStorage.getItem("maMoveLater")==="1"}catch(e){}
  if(!later)build();
})();
