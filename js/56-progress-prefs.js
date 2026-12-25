"use strict";
/* ═══════════ 進度碼補帶：好同學暱稱、注音開關（2026-12-20）═══════════
   這兩個設定原本只存在裝置的 localStorage（ma-friend-nick、ma-zhuyin），換裝置用進度碼／雲端搬家會不見。
   encodeProgress 多寫 data.prefs＝{nick, zy, ar}（ar＝低年級自動唸題 ma-auto-read）；restoreProgress 讀到才寫回，舊進度碼沒有 prefs 就不動。
   多孩子切換由 36 號檔 EXTRA 帶著走（兩個鍵都已列入）。 */
(function(){
if(typeof encodeProgress!=="function"||typeof decodeProgress!=="function"||typeof encodeRawProgress!=="function")return;
function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
function set(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function cleanNick(s){return typeof s==="string"?s.replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,12):""}
function readPrefs(){
  var p={},nick=get("ma-friend-nick"),zy=get("ma-zhuyin");
  if(nick)p.nick=cleanNick(nick);
  if(zy==="1"||zy==="0")p.zy=zy;
  var ar=get("ma-auto-read");if(ar==="1"||ar==="0")p.ar=ar;
  return p;
}
var _enc=encodeProgress;
encodeProgress=function(){
  var code=_enc.apply(this,arguments),p=readPrefs();
  if(!p.nick&&!p.zy&&!p.ar)return code;
  var d=decodeProgress(code);d.prefs=p;return encodeRawProgress(d);
};
var _res=restoreProgress;
restoreProgress=function(code){
  var d=null;try{d=decodeProgress(code)}catch(e){}
  var r=_res.apply(this,arguments);
  var p=d&&d.prefs;
  if(p&&typeof p==="object"){
    var nick=cleanNick(p.nick);if(nick)set("ma-friend-nick",nick);
    if(p.zy==="1"||p.zy==="0")set("ma-zhuyin",p.zy);
    if(p.ar==="1"||p.ar==="0")set("ma-auto-read",p.ar);
  }
  return r;
};
})();
