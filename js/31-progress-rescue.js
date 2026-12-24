"use strict";
/* ═══ 找回進度 ═══
   1. 開頭畫面加「我有進度碼」：搬家後從主畫面新圖示打開是空的（iPhone 主畫面、Safari、LINE 各存各的），
      可直接貼進度碼還原，不必先建新檔。
   2. 這台裝置留著的上一份進度（-backup：還原失敗或搬家時被換掉的；-moved：搬家帶來但當時按了取消的）
      可以在開頭畫面與家長專區「找回上一份進度」。
   3. 還原成功立刻存檔，不等 3 秒自動存檔。 */
(function(){
  var KEY="monster-academy-progress-v1";
  function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function info(code){
    try{var d=decodeProgress(code);if(!d||!d.profile||!d.profile.name||!d.profile.petId)return null;
      var lv=1;try{lv=levelInfo(Number(d.petState&&d.petState.xp)||0).level}catch(e){}
      return{name:String(d.profile.name).slice(0,8),grade:Number(d.profile.grade)||0,lv:lv,xp:Number(d.petState&&d.petState.xp)||0}}
    catch(e){return null}
  }
  /* 找「和現在不同、看起來比較完整」的一份 */
  function spare(){
    var cur=get(KEY),best=null,ci=cur?info(cur):null;
    ["-moved","-backup","-backup2","-snapshot"].forEach(function(s){
      var c=get(KEY+s);if(!c||c===cur)return;var i=info(c);if(!i)return;
      if(ci&&ci.name===i.name&&ci.xp===i.xp&&ci.grade===i.grade)return; /* 和現在這份一樣 */
      if(!best||i.xp>best.i.xp)best={code:c,i:i,key:KEY+s};
    });
    return best;
  }
  function saveNow(){
    try{if(!window.__previewMode&&!window.__loadFailed&&profile&&profile.name&&profile.pet)localStorage.setItem(KEY,encodeProgress())}catch(e){}
  }
  function closeEntry(){
    var m=document.getElementById("entryModal");if(m)m.classList.add("hidden");
    var g=document.getElementById("gate");if(g)g.classList.add("hidden");
    document.body.classList.remove("gate-open");
  }
  function doRestore(code,from){
    code=String(code||"").trim();
    if(!info(code)){toast("進度碼不完整，請確認有整段複製貼上");return false}
    var cur=get(KEY);
    if(from)try{localStorage.removeItem(from)}catch(e){}
    try{if(cur&&cur!==code)localStorage.setItem(KEY+"-backup",cur)}catch(e){}
    try{window.__previewMode=false;restoreProgress(code)}catch(e){toast("進度碼不正確，請確認有完整貼上");return false}
    saveNow();closeEntry();
    return true;
  }
  window.__rescueRestore=doRestore;

  /* ── 開頭畫面 ── */
  var card=document.querySelector("#entryModal .entry-card");
  if(card){
    var box=document.createElement("div");box.className="rescue";
    var sp=spare();
    /* 從 iPhone 主畫面圖示第一次打開會是空的：直接說明怎麼接回 Safari 的進度（2026-12-25） */
    var iosHome=navigator.standalone===true&&!get(KEY);
    box.innerHTML=(iosHome?'<p class="rescue-home">在 Safari 玩過了嗎？圖示這邊要貼上進度碼，才會接著原本的進度。</p>':'')
      +'<button class="'+(iosHome?'btn solid':'rescue-link')+'" type="button" data-rs="open">'+(iosHome?'貼上進度碼接著玩':'已經有進度？貼上進度碼接著玩')+'</button>'
      +(sp?'<button class="btn ghost rescue-spare" type="button" data-rs="spare">找回這台的上一份進度：'+esc(sp.i.name)+'（'+sp.i.grade+' 年級・Lv.'+sp.i.lv+'）</button>':"")
      +'<div class="rescue-form hidden"><textarea aria-label="貼上進度碼" placeholder="把進度碼整段貼在這裡"></textarea>'
      +'<button class="btn solid" type="button" data-rs="go">還原進度</button>'
      +'<p>進度存在這台裝置這個網址裡：舊網址、新網址、LINE、主畫面圖示各存各的，不會自動互通。進度碼在原本那台／原本那個網址的「家長專區 → 保存進度」按「產生進度碼」取得，貼到這裡就能接著玩。</p></div>';
    var note=card.querySelector(".entry-note");
    card.insertBefore(box,note||null);
    var form=box.querySelector(".rescue-form"),ta=box.querySelector("textarea");
    box.addEventListener("click",function(e){
      var t=e.target.closest("[data-rs]");if(!t)return;
      var a=t.getAttribute("data-rs");
      if(a==="open"){form.classList.toggle("hidden");if(!form.classList.contains("hidden"))setTimeout(function(){ta.focus()},30)}
      else if(a==="go"){doRestore(ta.value)}
      else if(a==="spare"){var s=spare();if(s&&confirm("要找回「"+s.i.name+"」的進度（"+s.i.grade+" 年級・Lv."+s.i.lv+"）嗎？"))doRestore(s.code,s.key)}
    });
  }

  /* ── 家長專區：保存進度區 ── */
  var restoreBtn=document.getElementById("restoreCode");
  if(restoreBtn){
    var pbtn=document.createElement("button");pbtn.type="button";pbtn.className="btn ghost";pbtn.id="rescueSpare";
    restoreBtn.parentNode.appendChild(pbtn);
    var refresh=function(){var s=spare();pbtn.hidden=!s;
      if(s)pbtn.innerHTML='<span class="btn-ic" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false"><use href="#ic-retry"/></svg></span>找回上一份進度（'+esc(s.i.name)+'・Lv.'+s.i.lv+'）'};
    refresh();setInterval(refresh,5000);
    pbtn.addEventListener("click",function(){
      var s=spare();if(!s)return;
      var cur=info(get(KEY));
      if(confirm("要換回「"+s.i.name+"」的進度（"+s.i.grade+" 年級・Lv."+s.i.lv+"）嗎？"
        +(cur?"\n現在的「"+cur.name+"・Lv."+cur.lv+"」會留一份，之後可以再換回來。":""))){
        if(doRestore(s.code,s.key))refresh();
      }
    });
    /* 原本的還原按鈕也立刻存檔、留備份 */
    restoreBtn.onclick=function(){if(doRestore(document.getElementById("progressCode").value))toast("進度還原成功，歡迎回來！")};
  }
})();
