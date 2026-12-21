"use strict";
/* ═══ 單字跟讀依學期進度（2026-12-20）═══
   跟字卡（45 號檔）同一套：依選取年級＋目前月份，只出到這個月為止教過的單字
   （原本 8 個算 9 月＋44a 號檔 FLASH_TERM 英文學期單字），每天固定輪替 8 個不重複；
   這個月的新字優先，再來前幾個月還沒學會的，最後已學會的複習。7、8 月暑假複習全年。
   學會紀錄存 LS.speak.learned，跟著進度碼（data.speak）搬家。句子跟讀同樣每日輪替。 */
(function(){
if(typeof FLASH==="undefined"||typeof speakItems!=="function")return;
var SEQ=[9,10,11,12,1,2,3,4,5,6],PER=8;
function nowIdx(){var m=new Date().getMonth()+1,i=SEQ.indexOf(m);return i<0?SEQ.length:i}
function dayKey(){var d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()}
function ensureLearned(){if(!LS.speak||typeof LS.speak!=="object")LS.speak={total:0,stars:0,done:{}};if(!LS.speak.learned||typeof LS.speak.learned!=="object")LS.speak.learned={};return LS.speak.learned}
ensureLearned();
function seeded(arr,seedStr){
  var h=2166136261;for(var i=0;i<seedStr.length;i++){h^=seedStr.charCodeAt(i);h=Math.imul(h,16777619)}
  var rng=typeof mulberry32==="function"?mulberry32(h>>>0):Math.random,a=arr.slice();
  for(var j=a.length-1;j>0;j--){var r=Math.floor(rng()*(j+1)),t=a[j];a[j]=a[r];a[r]=t}
  return a;
}
var poolCache={};
function wordPool(g){
  if(poolCache[g])return poolCache[g];
  var list=[],seen={};
  (FLASH[g]&&FLASH[g].english||[]).forEach(function(c){
    if(seen[c[0]])return;seen[c[0]]=1;
    list.push({text:c[0],zh:c[2],phon:c[1]+"・"+c[3],mon:9});
  });
  var byMon=(window.FLASH_TERM&&FLASH_TERM.en&&FLASH_TERM.en[g])||{};
  SEQ.forEach(function(m){
    String(byMon[m]||"").split(";").forEach(function(x){
      var p=x.split("|"),w=(p[0]||"").trim(),mean=(p[1]||"").trim();
      if(!w||!mean||seen[w])return;seen[w]=1;
      list.push({text:w,zh:mean,phon:"",mon:m});
    });
  });
  return poolCache[g]=list;
}
function taught(g){var n=nowIdx();return wordPool(g).filter(function(c){return SEQ.indexOf(c.mon)<=n})}
function learnedKey(g,text){return g+"|"+text}
var _origItems=speakItems;
speakItems=function(){
  var g=Math.min(6,Math.max(1,currentGrade||3)),today=dayKey(),m=new Date().getMonth()+1;
  if(speakMode==="sentence"){
    var sents=_origItems();
    return seeded(sents,today+"|"+g+"|sentence");
  }
  var pool=taught(g),order=seeded(pool,today+"|"+g+"|word");
  var learned=ensureLearned();function fresh(c){var v=learned[learnedKey(g,c.text)];return !v||v===today}
  var cur=order.filter(function(c){return c.mon===m&&fresh(c)});
  var back=order.filter(function(c){return c.mon!==m&&fresh(c)});
  var old=order.filter(function(c){return !fresh(c)});
  return cur.concat(back,old).slice(0,PER);
};
/* 唸到 2 星以上算學會，之後排到複習區，不再天天重複出 */
var _origRecord=recordSpeak;
recordSpeak=function(stars,item,source,heardText){
  _origRecord(stars,item,source,heardText);
  if(stars>=2&&item&&item.text){
    var g=Math.min(6,Math.max(1,currentGrade||3));
    var k=learnedKey(g,item.text),learned=ensureLearned();
    if(!learned[k])learned[k]=dayKey();
    var keys=Object.keys(learned);
    if(keys.length>3000)keys.slice(0,keys.length-3000).forEach(function(x){delete learned[x]});
  }
};
/* 標題列顯示月份進度與已學會數 */
var _origRender=renderSpeak;
renderSpeak=function(){
  _origRender();
  var g=Math.min(6,Math.max(1,currentGrade||3)),m=new Date().getMonth()+1;
  var summer=nowIdx()>=SEQ.length,pool=taught(g);
  var learned=ensureLearned(),done=pool.filter(function(c){return learned[learnedKey(g,c.text)]}).length;
  var el=document.getElementById("speakGradeLine");if(!el)return;
  var items=speakItems();
  el.textContent=g+" 年級"+(speakMode==="word"?"單字":"句子")+"・"+(summer?"暑假複習":m+" 月進度")
    +"・今天第 "+(Math.min(speakIdx,items.length-1)+1)+" / "+items.length+" 個"
    +(speakMode==="word"?"・已學會 "+done+" / "+pool.length+" 個":"")
    +"・口說累計 "+LS.speak.total+" 次、"+LS.speak.stars+" 顆星";
};
renderSpeak();
})();
