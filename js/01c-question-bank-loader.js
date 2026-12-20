"use strict";
/* ═══ 題庫分年級載入（2026-12-20） ═══
   這個檔案由 node tools/build.mjs 從 tools/bank-loader.template.js 產生，請勿手改。
   題庫擴充的原始檔仍是 js/01b-question-bank-extra.js（照舊在檔尾加新的一輪），
   build 會把它依年級拆成 js/bank/g1.js～g6.js，孩子只下載自己年級那一份。
   - 有存檔的孩子：index.html 的內嵌程式依存檔年級，把該年級題庫排在所有程式之後 defer 載入
     （和以前 01b 一樣在 DOMContentLoaded 前併入）。
   - 其他年級：任何程式第一次讀 BANK[年級] 時才在背景載入，載完併入並發 ma-bank-ready。
   - 題數總覽（__bankTotal、各年級各科題數）用 build 預先算好的全部題數，不用為了顯示數字下載全部年級。 */
(function(){
var STATS={"total":31012,"byDiff":{"1":9103,"2":13295,"3":8614},"counts":{"1":{"國語":1160,"英文":1161,"生活":1156,"數學":1149},"2":{"國語":1163,"英文":1161,"生活":1156,"數學":1148},"3":{"國語":1096,"英文":1091,"自然":1083,"社會":1086,"數學":1085},"4":{"國語":1097,"英文":1092,"自然":1088,"社會":1076,"數學":1085},"5":{"國語":1102,"英文":1087,"自然":1086,"社會":1083,"數學":1077},"6":{"國語":1098,"英文":1091,"自然":1089,"社會":1082,"數學":1084}}};
var files=window.__bankFiles||[];
var state={};            /* 年級 → "loading"｜"done" */
var real={},merging=false; /* 併入時 mergeBankRound 會掃過 1–6 年級，這時不觸發載入 */
if(window.__bankBoot)state[window.__bankBoot]="loading";

function applyStats(){
  if(!STATS)return;
  window.__bankTotal=STATS.total;
  window.__bankByDiff={1:STATS.byDiff[1],2:STATS.byDiff[2],3:STATS.byDiff[3]};
}
window.__bankStats=STATS;
applyStats();

function ensure(g){
  if(merging||state[g]||!files[g-1])return;
  state[g]="loading";
  var s=document.createElement("script");
  s.src=files[g-1];s.async=true;
  s.onerror=function(){state[g]=0}; /* 沒載到：下次讀到這個年級時再試 */
  (document.head||document.documentElement).appendChild(s);
}
window.ensureBankGrade=ensure;

/* 讀到某年級才載入：BANK[g] 換成 getter，程式其他地方照常用 BANK[g][科目] */
Object.keys(BANK).forEach(function(k){
  var g=Number(k);real[g]=BANK[k];
  Object.defineProperty(BANK,k,{configurable:true,enumerable:true,
    get:function(){ensure(g);return real[g]},
    set:function(v){real[g]=v}});
});

window.__bankGradeData=function(g,rounds){
  if(state[g]==="done")return;
  state[g]="done";
  merging=true;
  try{
    rounds.forEach(function(r){
      if(Array.isArray(r))mergeBankRound(r[0]||{},r[1]||{},r[2]||{},r[3]||{});
      else mergeBankRound({},{},r,{});
    });
  }finally{merging=false}
  applyStats();
  window.__bankExtraLoaded=true;
  window.__bankLoadedGrades=(window.__bankLoadedGrades||[]).concat([g]);
  try{if(typeof renderBankMatrix==="function")renderBankMatrix()}catch(e){}
  try{window.dispatchEvent(new CustomEvent("ma-bank-ready",{detail:{grade:g}}))}catch(e){}
};
})();
