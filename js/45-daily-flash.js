"use strict";
/* ═══ 字卡每日 8 張（依學期進度）═══
   每個年級的國語、英文字卡＝原本 8 張（算 9 月）＋ 44a 號檔 FLASH_TERM 的學期字卡（每張標月份），
   只出「到這個月為止」教過的：這個月的新卡優先，再來是前幾個月還沒記住的，最後是已記住的複習；
   7、8 月暑假全年級複習。每天依日期固定抽 8 張；記住的紀錄存在 ma-flash-v1，
   也跟著進度碼（data.flash）搬家。覆寫 02 號檔的 flashDeck／resetFlash／showFlash。 */
(function(){
if(typeof FLASH==="undefined"||!document.getElementById("flashCard"))return;
function $(id){return document.getElementById(id)}
var KEY="ma-flash-v1",PER=8,MAXK=3000;
var mem={known:{}};
function dayKey(d){d=d||new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()}
function clean(m){
  var out={known:{}};
  if(m&&m.known&&typeof m.known==="object"){
    Object.keys(m.known).slice(-MAXK).forEach(function(k){
      var v=m.known[k];if(typeof k==="string"&&k.length<80&&typeof v==="string"&&v.length<=10)out.known[k]=v;
    });
  }
  return out;
}
function load(){
  try{var raw=localStorage.getItem(KEY);if(raw){mem=clean(JSON.parse(raw));return}}catch(e){}
  /* 新裝置（搬家、進度碼還原後重新載入）：從主存檔取回 */
  try{
    var main=localStorage.getItem("monster-academy-progress-v1");
    if(main&&typeof decodeProgress==="function"){var d=decodeProgress(main);if(d&&d.flash)mem=clean(d.flash)}
  }catch(e){}
}
function save(){
  if(window.__previewMode||window.__loadFailed)return;
  try{localStorage.setItem(KEY,JSON.stringify(mem))}catch(e){}
}
load();

/* 大卡堆：卡片格式同 FLASH：[正面, 注音／音標, 背面, 補充]；學期字卡 big=true，mon=月份 */
var SEQ=[9,10,11,12,1,2,3,4,5,6];
function nowIdx(){var m=new Date().getMonth()+1,i=SEQ.indexOf(m);return i<0?SEQ.length:i} /* 暑假＝全部 */
function nowMon(){return new Date().getMonth()+1}
var deckCache={};
function bigDeck(g,kind){
  var k=g+kind;if(deckCache[k])return deckCache[k];
  var list=[],seen={};
  if(kind==="idiom"){
    var byMon2=window.IDIOM_TERM&&IDIOM_TERM[g]||{},n=0;
    SEQ.forEach(function(m){
      String(byMon2[m]||"").split(";").forEach(function(x){
        var p=x.split("|"),w=(p[0]||"").trim(),mean=(p[1]||"").trim(),sent=(p[2]||"").trim();
        if(!w||!mean||!sent||seen[w])return;
        seen[w]=1;n++;
        /* 兩種練法輪替：例句填空／看意思猜成語 */
        var fill=n%2===1;
        var c=[fill?sent:mean,"",w,mean];
        c.big=true;c.idiom=true;c.word=w;c.mean=mean;c.sent=sent;c.fill=fill;c.mon=m;list.push(c);
      });
    });
    return deckCache[k]=list;
  }
  (FLASH[g]&&FLASH[g][kind]||[]).forEach(function(c){var id=kind==="chinese"?c[2]:c[0];if(seen[id])return;seen[id]=1;c.mon=9;list.push(c)});
  var src=window.FLASH_TERM&&FLASH_TERM[kind==="english"?"en":"zh"],byMon=src&&src[g]||{};
  SEQ.forEach(function(m){
    String(byMon[m]||"").split(";").forEach(function(x){
      var p=x.split("|"),w=(p[0]||"").trim(),mean=(p[1]||"").trim();
      if(!w||!mean||seen[w])return;
      seen[w]=1;var c=[w,"",mean,""];c.big=true;c.mon=m;list.push(c);
    });
  });
  return deckCache[k]=list;
}
/* 到這個月為止教過的卡 */
function taughtDeck(g,kind){var n=nowIdx();return bigDeck(g,kind).filter(function(c){return SEQ.indexOf(c.mon)<=n})}
function cardId(c,kind){return kind==="idiom"?c.word:(kind==="chinese"?(c.big?c[0]:c[2]):c[0])}
function memKey(g,kind,c){return g+"|"+kind+"|"+cardId(c,kind)}
function seeded(arr,seedStr){
  var h=2166136261;for(var i=0;i<seedStr.length;i++){h^=seedStr.charCodeAt(i);h=Math.imul(h,16777619)}
  var rng=typeof mulberry32==="function"?mulberry32(h>>>0):Math.random,a=arr.slice();
  for(var j=a.length-1;j>0;j--){var r=Math.floor(rng()*(j+1)),t=a[j];a[j]=a[r];a[r]=t}
  return a;
}
var batch={}; /* 「再多來 8 張」：同一天第幾組 */
function todaysCards(g,kind){
  var today=dayKey(),deck=taughtDeck(g,kind),m=nowMon();
  var order=seeded(deck,today+"|"+g+"|"+kind);
  function isFresh(c){var v=mem.known[memKey(g,kind,c)];return !v||v===today} /* 今天記住的留在今天這組 */
  /* 這個月的新卡 → 前幾個月還沒記住的 → 已記住的複習 */
  var cur=order.filter(function(c){return c.mon===m&&isFresh(c)});
  var back=order.filter(function(c){return c.mon!==m&&isFresh(c)});
  var old=order.filter(function(c){return !isFresh(c)});
  var all=cur.concat(back,old),b=batch[g+kind]||0;
  var start=(b*PER)%Math.max(1,all.length);
  var pick=all.slice(start,start+PER);
  if(pick.length<PER)pick=pick.concat(all.slice(0,PER-pick.length));
  return pick;
}
var cur=[];
window.flashDeck=function(){return cur};
var _origShow=window.showFlash;
window.resetFlash=function(shuffleIt){
  cur=todaysCards(flashGrade,flashKind);
  var n=cur.length,idx=Array.from({length:n},function(_,i){return i});
  flashOrder=shuffleIt?shuffle(idx):idx;
  flashPos=0;flashKnown={};
  var today=dayKey();
  cur.forEach(function(c,i){if(mem.known[memKey(flashGrade,flashKind,c)]===today)flashKnown[i]=1});
  window.showFlash();
};
window.showFlash=function(){
  if(!cur.length){cur=todaysCards(flashGrade,flashKind)}
  _origShow();
  var card=cur[flashOrder[flashPos]];
  if(!(card&&card.big)){$("flashFront").style.fontSize="";$("flashFront").style.lineHeight="";$("flashBack").style.fontSize="";$("flashBack").style.lineHeight=""}
  if(card&&card.big){
    /* 題庫詞語沒有注音／例句：正面提示與背面補充改寫 */
    setTimeout(function(){
      if(card.idiom){
        var kw=/^(.)\1(.)\2$/.test(card.word)&&card.word!=="堂堂正正"&&card.word!=="三三兩兩"?"四字語詞":"成語"; /* 疊字詞不是成語（2026-12-23） */
        $("flashFrontSub").textContent=card.fill?"想一想：空格裡要填哪個"+kw+"？":"想一想：這是哪個"+kw+"的意思？";
        $("flashBackSub").textContent=card.mean+"。例句："+card.sent.replace("____",card.word);
      }else{
        /* 先問後答：正面是意思，背面是詞語／單字（02 號檔已對調） */
        $("flashFrontSub").textContent=flashKind==="chinese"?"想一想：這是哪個詞語？":"想一想：英文怎麼說？";
        $("flashBackSub").textContent="";
      }
      /* 正面文字長（意思、例句）時字體縮小，避免擠出卡片 */
      var f=$("flashFront"),n=(card.idiom?card[0]:card[2]).length;
      f.style.fontSize=card.idiom?(n>14?"24px":n>8?"30px":"38px"):(n>14?"26px":n>9?"30px":n>6?"36px":"");
      f.style.lineHeight=f.style.fontSize?"1.25":"";
      var bk=$("flashBack"),bn=card[0].length,en=flashKind==="english";
      bk.style.fontSize=card.idiom?"":(en?(bn>16?"30px":bn>10?"38px":""):(bn>6?"30px":bn>4?"40px":""));
      bk.style.lineHeight=bk.style.fontSize?"1.25":"";
    },230);
  }
  var known=Object.keys(flashKnown).length,deck=taughtDeck(flashGrade,flashKind);
  var total=deck.filter(function(c){return mem.known[memKey(flashGrade,flashKind,c)]}).length;
  var done=known>=flashOrder.length,mon=nowMon(),summer=nowIdx()>=SEQ.length;
  var unit=flashKind==="idiom"?" 個成語":(flashKind==="chinese"?" 個詞語":" 個單字");
  $("flashCount").innerHTML=flashGrade+" 年級・"+(summer?"暑假複習":mon+" 月進度")+"字卡・第 "+(flashPos+1)+" / "+flashOrder.length+" 張・已記住 "+known+" 張"
    +(done?"<br><b>今天的 "+flashOrder.length+" 張都記住了，太棒了！明天會換新卡。</b>":"")
    +'<span class="flash-total">'+(summer?"這學年":"到 "+mon+" 月為止")+"要認識 "+deck.length+unit+"，已認識 "+total+" 個</span>"
    +(done?'<button type="button" class="btn ghost flash-more" id="flashMore">再多來 '+PER+" 張</button>":"");
  var more=$("flashMore");
  if(more)more.onclick=function(){batch[flashGrade+flashKind]=(batch[flashGrade+flashKind]||0)+1;window.resetFlash(false)};
};
/* 按「我記住了」：在 02 號檔移到下一張之前先記下這張（document 捕獲階段先執行） */
document.addEventListener("click",function(e){
  if(!e.target.closest||!e.target.closest("#flashKnow"))return;
  var card=cur[flashOrder[flashPos]];if(!card)return;
  var k=memKey(flashGrade,flashKind,card);
  if(!mem.known[k]){mem.known[k]=dayKey();save()}
},true);
/* 唸給我聽：題庫國語詞要唸正面的詞 */
var sp=$("flashSpeak");
if(sp)sp.onclick=function(){
  var card=cur[flashOrder[flashPos]];if(!card)return;
  var text=card.idiom?card.word:(flashKind==="english"?card[0]:(card.big?card[0]:card[2]));
  if(!speakText(text,flashKind==="english"?"en-US":"zh-TW"))toast("這台裝置沒有語音功能");
};
/* 進度碼帶著走 */
if(typeof encodeProgress==="function"&&typeof decodeProgress==="function"&&typeof encodeRawProgress==="function"){
  var _enc=encodeProgress;
  encodeProgress=function(){var d=decodeProgress(_enc());d.flash=mem;return encodeRawProgress(d)};
  var _res=restoreProgress;
  restoreProgress=function(code){
    var d=null;try{d=decodeProgress(code)}catch(e){}
    _res(code);
    if(d&&d.flash){mem=clean(d.flash);save();if(window.resetFlash)window.resetFlash(false)}
  };
}
/* 跨日：頁面開著過了午夜，下次切到字卡時換新 */
var lastDay=dayKey();
document.addEventListener("visibilitychange",function(){
  if(document.hidden)return;
  if(dayKey()!==lastDay){lastDay=dayKey();batch={};window.resetFlash(false)}
});
window.resetFlash(false);
})();
