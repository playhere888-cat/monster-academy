/* 74：家長專區新定義（2026-12-22 使用者定版）
   家長專區＝家長手機的報告＋設定，不再是孩子裝置的分頁把關：
   - 看報告／月報／明細／弱點：免密碼直接看。
   - 改設定（獎勵、敲敲話、護眼、行事曆、進度碼、雲端、刪除、邀請碼產生）：要家長密碼，
     第一次先設定，家長裝置解鎖記住 30 天（08 號檔既有機制）。
   - 孩子邀請碼串接：孩子裝置產生 6 碼邀請碼（24 小時有效），家長手機開 parent.html
     輸入邀請碼（或點邀請連結）直接連上、免註冊；之後孩子裝置自動上傳、
     家長裝置進專區自動抓最新。家長帳號註冊保留選配（跨多台備份）。 */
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
function notDeployed(e){return e&&e.status===404}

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
  box.innerHTML=
   '<h4 style="color:var(--green);font-size:19px;margin:0 0 6px">🔑 用小朋友邀請碼連接（免註冊）</h4>'+
   '<p class="visit-note">不用註冊帳號也能在家長手機看報告：<b>在小朋友那台</b>按「產生邀請碼」，把 6 碼（或邀請連結）給家長；<b>家長手機</b>開家長專區連結，在下方輸入邀請碼就連上了。邀請碼 24 小時有效，連上後孩子練習進度會自動同步到家長手機。想跨多台備份，再用下方家長帳號註冊也可以。</p>'+
   '<div class="qactions" style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">'+
   '<button class="btn solid" id="inviteCreate" type="button">在這台產生邀請碼（小朋友裝置）</button>'+
   '<button class="btn solid-o hidden" id="inviteShare" type="button">分享邀請連結給家長</button></div>'+
   '<p id="inviteCodeShow" style="display:none;font-size:34px;font-weight:900;letter-spacing:6px;color:var(--green);background:var(--mint,#e7f6ec);border-radius:14px;padding:12px 14px;margin:10px 0;text-align:center"></p>'+
   '<div class="invite-redeem" style="border-top:2px dashed var(--line,#cfe6d6);margin-top:14px;padding-top:14px">'+
   '<p class="visit-note" style="margin:0 0 10px"><b>家長手機在這裡連接：</b>輸入小朋友裝置顯示的 6 碼邀請碼。</p>'+
   '<div style="display:flex;gap:8px;flex-wrap:wrap">'+
   '<input id="inviteInput" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6 碼邀請碼" aria-label="邀請碼" style="flex:1 1 160px;padding:12px;border:1px solid #bfe3c8;border-radius:12px;font-size:20px;letter-spacing:4px;text-align:center">'+
   '<button class="btn solid" id="inviteRedeem" type="button">連接小朋友</button></div></div>'+
   '<p class="visit-note" id="inviteStatus" role="status" style="margin-top:10px">'+
   (st.parentToken?"✅ 這台已用邀請碼連接小朋友，進家長專區會自動抓最新進度。":
    st.childToken?"✅ 這台小朋友裝置已連接家長，進度會自動上傳；要加另一支家長手機，再產生一組邀請碼。":"尚未連接。")+'</p>';
  var linkBox=$("parentLinkBox");
  if(linkBox&&linkBox.parentNode===host)host.insertBefore(box,linkBox.nextSibling);
  else host.insertBefore(box,host.children[1]||null);

  function status(t){$("inviteStatus").textContent=t}
  var lastInvite="";
  $("inviteCreate").addEventListener("click",function(){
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
      var show=$("inviteCodeShow");show.style.display="block";show.textContent=lastInvite;
      $("inviteShare").classList.remove("hidden");
      status("邀請碼 24 小時內有效。請家長在自己的手機開家長專區連結，輸入這 6 碼就連上了（不用註冊）。");
    }).catch(function(e){
      status(notDeployed(e)
        ?"邀請碼後端還沒部署到雲端（Worker 需重新部署），部署後這裡就能產生邀請碼；目前先用家長帳號同步。"
        :"產生失敗："+e.message);
    });
  });
  $("inviteShare").addEventListener("click",function(){
    var link=location.origin+location.pathname.replace(/[^/]*$/,"")+"parent.html?invite="+encodeURIComponent(lastInvite);
    var data={title:"怪獸學院家長專區",text:"用邀請碼連接小朋友（24 小時內有效）：",url:link};
    if(navigator.share){navigator.share(data).catch(function(){});return}
    if(navigator.clipboard&&navigator.clipboard.writeText)
      navigator.clipboard.writeText(link).then(function(){status("邀請連結已複製，貼給家長開啟就自動連接。")},function(){});
  });
  function redeem(code){
    code=String(code||"").replace(/\D/g,"");
    if(code.length!==6){status("邀請碼是 6 碼數字，請再確認。");return}
    status("連接中…");
    api("/api/parent-link/redeem",{method:"POST",body:{inviteCode:code}}).then(function(d){
      var s=linkState();s.parentToken=d.parentToken;s.parentUpdatedAt=d.updatedAt;saveLink(s);
      try{localStorage.setItem("ma_parent_device","1")}catch(e){}
      if(d.code&&typeof restoreProgress==="function"){
        restoreProgress(d.code);
        status("連接成功！已抓到小朋友最新進度，重新整理後就是最新報告。");
        setTimeout(function(){location.reload()},900);
      }else status("連接成功！之後進家長專區會自動抓最新進度。");
    }).catch(function(e){
      status(notDeployed(e)
        ?"邀請碼後端還沒部署到雲端（Worker 需重新部署），部署後輸入邀請碼就能連；目前先用家長帳號同步。"
        :"連接失敗："+e.message);
    });
  }
  $("inviteRedeem").addEventListener("click",function(){redeem($("inviteInput").value)});
  /* 邀請連結 parent.html?invite=123456 → ?parent=eye&invite=… 自動連接 */
  var q=new URLSearchParams(location.search),inv=q.get("invite");
  if(inv&&/^\d{6}$/.test(inv)&&document.body.classList.contains("parent-page")){
    $("inviteInput").value=inv;
    try{history.replaceState(null,"",location.pathname+"?parent=eye")}catch(e){}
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
/* 家長裝置進專區抓最新（只在家長裝置，避免蓋掉孩子本機進度） */
(function(){
  var s=linkState();
  var isParent=false;try{isParent=localStorage.getItem("ma_parent_device")==="1"}catch(e){}
  if(!s.parentToken||!isParent||window.__previewMode||window.__loadFailed)return;
  if(!/[?&]parent=/.test(location.search))return;
  api("/api/parent-link/progress",{token:s.parentToken}).then(function(d){
    if(!d.code||d.updatedAt===s.parentUpdatedAt)return;
    var s2=linkState();s2.parentUpdatedAt=d.updatedAt;saveLink(s2);
    if(typeof restoreProgress==="function"){restoreProgress(d.code);location.reload()}
  }).catch(function(){});
})();
})();
