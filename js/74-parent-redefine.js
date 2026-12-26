/* 74：家長專區新定義（2026-12-22 使用者定版）
   家長專區＝家長手機的報告＋設定，不再是孩子裝置的分頁把關：
   - 看報告／月報／明細／弱點：免密碼直接看。
   - 改設定（獎勵、敲敲話、護眼、行事曆、進度碼、雲端、刪除、邀請碼產生）：要家長密碼，
     第一次先設定，家長裝置解鎖記住 30 天（08 號檔既有機制）。
   - 2026-12-25：輸入過邀請碼的才是家長手機；資料只從孩子傳到家長，家長手機的設定只能看（readOnlyPhone）。
   - 孩子邀請碼串接：孩子裝置產生 8 碼邀請碼（24 小時有效），家長手機開 parent.html
     輸入邀請碼（或點邀請連結）直接連上、免註冊；之後孩子裝置自動上傳、
     家長裝置進專區自動抓最新。家長帳號註冊保留選配（跨多台備份）。
   - 2026-12-26：孩子手機看得到連了幾支家長手機，可以一次全部中斷。重新產生邀請碼不會中斷已連接的。 */
(function(){
"use strict";
function $(id){return document.getElementById(id)}
var API="https://monster-academy.playhere888.workers.dev";
var LINK_KEY="ma-parent-link-v1";
function linkState(){try{return JSON.parse(localStorage.getItem(LINK_KEY)||"{}")}catch(e){return{}}}
function saveLink(s){try{localStorage.setItem(LINK_KEY,JSON.stringify(s))}catch(e){}}
function api(path,opts){
  opts=opts||{};var headers={"Content-Type":"application/json"};
  if(opts.token)headers.Authorization="Bearer "+opts.token;
  return fetch(API+path,{method:opts.method||"GET",headers:headers,
    body:opts.body?JSON.stringify(opts.body):undefined}).then(function(r){
    return r.json().catch(function(){return{}}).then(function(d){
      if(!r.ok){var e=new Error(d.error||("雲端回應錯誤（"+r.status+"）"));e.status=r.status;throw e}
      return d;
    });
  });
}
/* 這支是連接過孩子的家長手機；有登入家長帳號的另有雙向同步，不限制 */
function linkedPhone(){var s=linkState();return !!s.parentToken&&!s.childToken}
function readOnlyPhone(){
  if(!linkedPhone())return false;
  try{return !JSON.parse(localStorage.getItem("ma-cloud-v1")||"{}").token}catch(e){return true}
}

/* ── 改設定閘門 ── */
function settingsUnlocked(){
  try{return typeof parentUnlocked!=="undefined"&&parentUnlocked===true}catch(e){return false}
}
function showLock(){
  window.__parentLockWanted=true;
  if(typeof renderAdminLock==="function")renderAdminLock();
  var lock=$("parentLock");if(!lock)return;
  lock.classList.remove("hidden");
  lock.scrollIntoView({behavior:"smooth",block:"start"});
  var inp=$("adminCodeInput")&&!$("parentUnlockZone").classList.contains("hidden")?$("adminCodeInput"):$("parentSetupCode");
  if(inp)setTimeout(function(){try{inp.focus()}catch(e){}},350);
  if(typeof toast==="function")toast("看報告免密碼，改設定請先驗證家長");
}
window.__showParentLock=showLock;
function isSensitive(t){
  if(!t||!t.closest)return false;
  if(t.closest("#parentLock"))return false;
  if(t.closest(".pdesc-more,.lt-text"))return false; /* 展開說明、看信的全文只是看，不用密碼 */
  if(t.closest("#parentInviteBox .invite-redeem"))return false; /* 家長輸入邀請碼免密碼 */
  if(t.closest("#parentCat-reward,#parentCat-letter"))return true;
  if(t.closest("#parentCat-eye")){
    if(t.closest(".parent-cat-head"))return false;
    if(t.closest("#parentLinkBox")&&t.closest("button")&&/複製|分享|顯示家長入口|隱藏這台/.test(t.closest("button").textContent))return false;
    return true;
  }
  var btn=t.closest("button,a,input,select,textarea");
  if(btn&&/^(makeCode|copyCode|restoreCode)$/.test(btn.id||""))return true;
  if(btn&&btn.closest&&btn.closest("#cloudSyncBox"))return true;
  if(btn&&/指定.*專練|套用.*弱點|弱點專練排程/.test(btn.textContent||"")&&t.closest("#parentCat-detail"))return true;
  return false;
}
["click","change","input"].forEach(function(ev){
  document.addEventListener(ev,function(e){
    if(document.body.classList.contains("parent-demo"))return;
    if(!document.body.classList.contains("parent-page"))return;
    if(readOnlyPhone()){
      /* 家長手機用邀請碼連接時資料只會從孩子傳過來，在這裡改會被下次更新蓋掉，所以只能看 */
      if(e.target.closest&&(e.target.closest("summary,#parentInviteBox,#parentLinkBox")||!isSensitive(e.target)))return;
      e.preventDefault();e.stopImmediatePropagation();
      if(ev==="click"&&e.target.closest("button,a,input,select,textarea,label")&&typeof toast==="function")toast("這裡只能看，要改請到孩子手機的家長專區");
      return;
    }
    if(settingsUnlocked())return;
    if(!isSensitive(e.target))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(ev==="click")showLock();
  },true);
});

/* ── 邀請碼串接 UI（放設定分類、連結卡下方） ── */
var host=$("parentCat-eye");
if(host&&!$("parentInviteBox")){
  var st=linkState();
  var box=document.createElement("div");
  box.className="progress-code";box.id="parentInviteBox";
  var linked=linkedPhone();
  box.innerHTML=
   (linked?
   '<h4 style="color:var(--green);font-size:19px;margin:0 0 6px">已連接孩子的手機</h4>'+
   '<p class="visit-note">打開家長專區會自動抓最新進度。不想再看這位孩子時，可以取消連接。</p>'+
   '<div class="qactions" style="margin:10px 0"><button class="btn ghost" id="inviteUnlink" type="button">取消連接</button></div>'
   :
   '<h4 style="color:var(--green);font-size:19px;margin:0 0 6px">連接爸媽手機</h4>'+
   '<p class="visit-note">在這支手機產生 8 碼邀請碼，傳給爸媽。爸媽打開連結輸入邀請碼，就能在自己的手機看報告，不用註冊。</p>'+
   '<div class="qactions" style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">'+
   '<button class="btn solid" id="inviteCreate" type="button">產生邀請碼</button></div>'+
   '<p id="inviteCodeShow" style="display:none;font-size:34px;font-weight:900;letter-spacing:6px;color:var(--green);background:var(--mint,#e7f6ec);border-radius:14px;padding:12px 14px;margin:10px 0;text-align:center"></p>'+
   '<div class="qactions" style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">'+
   '<a class="btn solid hidden" id="inviteLine" target="monster-share" rel="noopener" href="#" style="text-decoration:none">傳到 LINE</a>'+
   '<button class="btn ghost hidden" id="inviteShare" type="button">其他分享方式</button></div>'+
   '<div id="linkedPhones" class="hidden" style="border-top:2px dashed var(--line,#cfe6d6);margin-top:14px;padding-top:14px">'+
   '<p id="linkedPhonesText" style="font-weight:800;margin:0"></p>'+
   '<p class="visit-note" style="margin:6px 0 10px">看到不認得的連接，就全部中斷，再產生新的邀請碼給爸媽。</p>'+
   '<button class="btn ghost" id="inviteDisconnect" type="button">中斷所有家長手機</button></div>')+
   '<p class="visit-note" id="inviteStatus" role="status" style="margin-top:10px">'+
   (linked?"":st.childToken?"這支手機會把進度傳給用邀請碼連接的家長手機。":"")+'</p>'+
   '<details class="invite-redeem" style="border-top:2px dashed var(--line,#cfe6d6);margin-top:14px;padding-top:14px">'+
   '<summary style="cursor:pointer;font-weight:800;color:var(--green);min-height:32px">'+(linked?"改連另一位孩子":"這支是家長手機？輸入邀請碼")+'</summary>'+
   '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">'+
   '<input id="inviteInput" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="9" placeholder="8 碼邀請碼" aria-label="邀請碼" style="flex:1 1 160px;padding:12px;border:1px solid #bfe3c8;border-radius:12px;font-size:20px;letter-spacing:4px;text-align:center">'+
   '<button class="btn solid" id="inviteRedeem" type="button">連接孩子</button></div></details>';
  var linkBox=$("parentLinkBox");
  if(linkBox&&linkBox.parentNode===host)host.insertBefore(box,linkBox);
  else host.insertBefore(box,host.children[1]||null);

  function status(t){$("inviteStatus").textContent=t;if(window.__parentDeviceMsg)window.__parentDeviceMsg(t)}
  function inviteLink(){return location.origin+location.pathname.replace(/[^/]*$/,"")+"parent.html?invite="+encodeURIComponent(lastInvite)}
  function inviteText(){return "怪獸學院家長專區：打開連結，輸入邀請碼 "+lastInvite+"（24 小時內有效），就能看孩子的學習報告。"}
  var lastInvite="";
  if($("inviteCreate"))$("inviteCreate").addEventListener("click",function(){
    if(!settingsUnlocked()){showLock();return}
    if(window.__previewMode||window.__loadFailed){status("預覽模式不能產生邀請碼。");return}
    var code;try{code=encodeProgress()}catch(e){status("目前還沒有可連接的進度，先幫小朋友建檔。");return}
    status("產生邀請碼中…");
    var s=linkState();
    var req=s.childToken
      ?api("/api/parent-link/refresh",{method:"POST",token:s.childToken,body:{code:code}})
      :api("/api/parent-link/create",{method:"POST",body:{code:code}});
    req.then(function(d){
      var s2=linkState();
      if(d.childToken)s2.childToken=d.childToken;
      s2.childUpdatedAt=d.updatedAt||s2.childUpdatedAt;s2.lastCode=code;saveLink(s2);
      lastInvite=d.inviteCode||"";
      var show=$("inviteCodeShow");show.style.display="block";show.textContent=lastInvite.replace(/(\d{4})(?=\d)/g,"$1 "); /* 四碼一組比較好念 */
      $("inviteShare").classList.remove("hidden");$("inviteLine").classList.remove("hidden");
      $("inviteLine").href="https://line.me/R/share?text="+encodeURIComponent(inviteText()+"\n"+inviteLink());
      $("inviteCreate").textContent="重新產生邀請碼";
      status("把邀請碼傳給爸媽，24 小時內有效。這支手機開著怪獸學院時，會把新進度傳過去。");
      loadPhones();
    }).catch(function(e){
      status("產生失敗："+e.message);
    });
  });
  /* 連了幾支家長手機：打開「設定」時查一次 */
  function showPhones(list){
    var p=$("linkedPhones");if(!p)return;
    p.classList.toggle("hidden",!list.length);
    var days=list.slice(0,5).map(function(t){var d=new Date(t);return (d.getMonth()+1)+"/"+d.getDate()+" "+("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)});
    $("linkedPhonesText").textContent=list.length?"已連接 "+list.length+" 支家長手機（連接時間："+days.join("、")+(list.length>5?"…":"")+"）":"";
  }
  function loadPhones(){
    var s=linkState();if(linked||!s.childToken||window.__previewMode)return;
    api("/api/parent-link/phones",{token:s.childToken}).then(function(d){showPhones(d.phones||[])}).catch(function(){});
  }
  document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest('.pg-btn[data-cat="eye"],#parentHomeConnect'))loadPhones()});
  if($("inviteDisconnect"))$("inviteDisconnect").addEventListener("click",function(){
    if(!settingsUnlocked()){showLock();return}
    if(!window.confirm("所有家長手機都會停止收到新進度，還沒用的邀請碼也會失效。要中斷嗎？"))return;
    status("中斷中…");
    api("/api/parent-link/disconnect",{method:"POST",token:linkState().childToken}).then(function(){
      showPhones([]);lastInvite="";$("inviteCodeShow").style.display="none";
      $("inviteShare").classList.add("hidden");$("inviteLine").classList.add("hidden");
      status("已中斷所有家長手機。要再連接，請重新產生邀請碼。");
    }).catch(function(e){status("中斷失敗："+e.message)});
  });
  if($("inviteShare"))$("inviteShare").addEventListener("click",function(){
    var link=inviteLink(),data={title:"怪獸學院家長專區",text:inviteText(),url:link};
    if(navigator.share){navigator.share(data).catch(function(){});return}
    if(navigator.clipboard&&navigator.clipboard.writeText)
      navigator.clipboard.writeText(link).then(function(){status("邀請連結已複製，貼給家長開啟就自動連接。")},function(){});
  });
  function redeem(code){
    code=String(code||"").replace(/\D/g,"");
    if(code.length!==8){status(code.length===6?"邀請碼改成 8 碼了，請在孩子手機重新產生一組。":"邀請碼是 8 個數字，請再確認。");return}
    /* 這支手機原本有自己的進度：連接後會換成孩子手機的，先問清楚 */
    var s0=linkState(),own=typeof profile!=="undefined"&&profile&&profile.pet;
    if(!s0.parentToken&&own&&!window.confirm("這支手機已經有「"+(profile.name||"小朋友")+"」的進度。連接後會變成家長手機，改成顯示孩子手機的進度。要繼續嗎？")){status("沒有連接，這支手機的進度沒有變。");return}
    status("連接中…");
    api("/api/parent-link/redeem",{method:"POST",body:{inviteCode:code}}).then(function(d){
      var s=linkState();s.parentToken=d.parentToken;s.parentUpdatedAt=d.updatedAt;delete s.childToken;delete s.lastCode;saveLink(s);
      try{history.replaceState(null,"",location.pathname+"?parent=1")}catch(e){}
      if(d.code&&typeof restoreProgress==="function"){
        restoreProgress(d.code);
        status("連接成功，正在打開孩子的報告…");
        setTimeout(function(){location.reload()},900);
      }else{status("連接成功。孩子手機還沒有進度，練習後就看得到。");setTimeout(function(){location.reload()},900)}
    }).catch(function(e){
      status("連接失敗："+e.message);
    });
  }
  $("inviteRedeem").addEventListener("click",function(){redeem($("inviteInput").value)});
  window.__redeemInvite=redeem;
  if($("inviteUnlink"))$("inviteUnlink").addEventListener("click",function(){
    if(!window.confirm("取消後，這支手機不會再收到孩子的新進度。要取消連接嗎？"))return;
    var s=linkState();delete s.parentToken;delete s.parentUpdatedAt;saveLink(s);location.reload();
  });
  /* 邀請連結 parent.html?invite=12345678 → ?parent=1&invite=… 自動連接 */
  var q=new URLSearchParams(location.search),inv=q.get("invite");
  if(inv&&/^\d{6,8}$/.test(inv)&&document.body.classList.contains("parent-page")){
    $("inviteInput").value=inv;
    try{history.replaceState(null,"",location.pathname+"?parent=1")}catch(e){}
    setTimeout(function(){redeem(inv)},600);
  }
}

/* ── 自動同步 ── */
function childUpload(){
  var s=linkState();
  if(!s.childToken||window.__previewMode||window.__loadFailed)return;
  var code;try{code=encodeProgress()}catch(e){return}
  if(s.lastCode===code)return;
  api("/api/parent-link/progress",{method:"PUT",token:s.childToken,body:{code:code}})
    .then(function(d){var s2=linkState();s2.lastCode=code;s2.childUpdatedAt=d.updatedAt;saveLink(s2)})
    .catch(function(){});
}
setInterval(childUpload,5*60*1000);
setTimeout(childUpload,20000);
document.addEventListener("visibilitychange",function(){if(document.hidden)childUpload()}); /* 孩子離開畫面時先傳一次 */
/* 家長手機抓最新進度：打開家長專區、回到畫面、按「更新」時。結果用 cb(狀態文字) 回報 */
var syncing=false,lastSync=0;
window.__parentSync=function(manual,cb){
  cb=cb||function(){};
  var s=linkState();
  if(!linkedPhone()||window.__previewMode||window.__loadFailed||syncing)return;
  if(!manual&&Date.now()-lastSync<30000)return;
  syncing=true;lastSync=Date.now();
  if(manual)cb("更新中…");
  api("/api/parent-link/progress",{token:s.parentToken}).then(function(d){
    syncing=false;
    if(!d.code||d.updatedAt===s.parentUpdatedAt){cb(manual?"已經是最新的了。":"");return}
    var s2=linkState();
    if(typeof restoreProgress!=="function")return;
    restoreProgress(d.code);s2.parentUpdatedAt=d.updatedAt;saveLink(s2);location.reload();
  }).catch(function(e){
    syncing=false;
    cb(e&&e.status===401?"連接已失效，請在孩子手機重新產生邀請碼，再到「設定」輸入。":
      e&&e.status===404?"孩子手機還沒有傳進度過來。":manual?"現在連不上，請稍後再試。":"現在連不上，先顯示上次的報告。");
  });
};
window.__parentLink={state:linkState,linked:linkedPhone,readOnly:readOnlyPhone};
})();
