"use strict";
/* ═══ 自動存檔／開頁還原 ═══
   每 3 秒與離開頁面時存檔，內容沒變就不重寫；預覽模式一律不存。 */
(function(){
  var KEY="monster-academy-progress-v1",last="";
  /* 舊版會把預覽狀態誤存成「預覽小朋友」：沒有學習紀錄的就清掉 */
  function isEmptyPreview(code){
    try{
      var d=decodeProgress(code);
      return d.profile.name==="預覽小朋友"&&!(d.petState&&d.petState.xp)&&!(d.learn&&d.learn.history&&d.learn.history.length);
    }catch(e){return false}
  }
  try{
    var saved=localStorage.getItem(KEY);
    if(saved&&isEmptyPreview(saved)){localStorage.removeItem(KEY);saved=null}
    if(saved){
      window.__autoRestoring=true;
      restoreProgress(saved);
    }
  }catch(e){
    console.warn("進度還原失敗",e);
    /* 還原失敗先備份，避免被之後的新進度蓋掉 */
    try{if(saved)localStorage.setItem(KEY+"-backup",saved)}catch(e2){}
  }
  window.__autoRestoring=false;
  document.documentElement.classList.remove("has-save");
  function info(code){try{var d=decodeProgress(code);return{name:d.profile.name,pet:d.profile.petId,xp:Number(d.petState&&d.petState.xp)||0}}catch(e){return null}}
  var snapAt=0;
  function save(){
    if(window.__loadFailed)return; /* 程式不完整時不存，避免蓋掉完整進度 */
    if(window.__previewMode||!profile.grade||!profile.name||!profile.pet)return;
    try{
      var code=encodeProgress();
      if(code===last)return;
      var cur=localStorage.getItem(KEY);
      if(cur&&cur!==code){
        var a=info(cur),b=info(code);
        /* 換了名字/怪獸或經驗倒退（新帳號、還原出錯）先把舊的留進備份槽，絕不直接蓋掉 */
        if(a&&b&&(a.name!==b.name||a.pet!==b.pet||b.xp<a.xp)){
          var old=localStorage.getItem(KEY+"-backup");
          if(old&&old!==cur)localStorage.setItem(KEY+"-backup2",old);
          localStorage.setItem(KEY+"-backup",cur);
        }
      }
      localStorage.setItem(KEY,code);last=code;
      /* 每分鐘留一份快照，萬一主存檔損壞還有上一份可救 */
      if(Date.now()-snapAt>60000){snapAt=Date.now();localStorage.setItem(KEY+"-snapshot",code)}
    }catch(e){}
  }
  /* 22、22b、37 號檔改設定或按「更新」時會呼叫 saveProgressNow 立刻存檔（之前沒有定義，只能等 3 秒的定時存檔） */
  window.saveProgressNow=save;
  setInterval(save,3000);
  window.addEventListener("pagehide",save);
  window.addEventListener("beforeunload",save);
  document.addEventListener("visibilitychange",function(){if(document.hidden)save()});
})();
