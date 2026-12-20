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
var STATS=/*STATS*/null;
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
