"use strict";
/* 題庫品質修正（2026-12-20）：不改題庫資料，出題時即時處理
   1) 正解獨自最長時截短正解的附加子句＋低年級保留最長干擾項，減少「選最長」線索
   2) 數學解析數字黏連正規化（運算詞/符號加空格、複合單位分隔、千分位、補句號）
   3) 難度依內容重算（題長/推論詞/圖表實驗/運算步數等），取代位置配額標籤 */
(function(){
function normalizeEx(ex){
  if(!ex)return ex;
  var s=String(ex).trim();
  s=s.replace(/(\d)x(?=\d)/g,"$1 × ");
  s=s.replace(/(\d(?:\.\d+)?)(乘以|除以|等於|加|減|乘|除)(?=\d)/g,"$1 $2 ");
  s=s.replace(/(\d)\s*([×÷＋－＝=+])\s*(?=\d)/g,"$1 $2 ");
  s=s.replace(/(\d)(小時|公尺|公斤|公升|時|點|份|個)(?=\d)/g,"$1$2 ");
  s=s.replace(/\b(\d{5,})(?!\d)/g,function(m){return Number(m).toLocaleString("en-US")});
  s=s.replace(/ {2,}/g," ");
  if(s&&!/。$/.test(s)&&/[一-鿿0-9]$/.test(s))s+="。";
  return s;
}
function contentDiff(qtext,ex,subj){
  var t=qtext||"",score=0;
  if(t.length>=34)score+=2;else if(t.length>=24)score+=1;
  if(/短文|段落|故事|圖表|長條圖|統計|資料|實驗|觀察記錄|地圖|告示|對話|Dialogue|Read:|Chart/.test(t))score+=2;
  if(/推論|為什麼|最可能|由此可知|主要目的|主要原因|判斷|比較|排序|不正確|錯誤的是|不是/.test(t))score+=1;
  if(subj==="數學"||/[0-9]/.test(t)){
    var ops=((t+" "+(ex||"")).match(/[+\-×÷=＋－＝]/g)||[]).length;
    if(ops>=4)score+=2;else if(ops>=2)score+=1;
    if(/分數|小數|%|百分|比例|平均|餘數|至少|原本|換算|公分|公尺|公斤|公升|毫|面積|周長|體積/.test(t))score+=1;
    var nums=t.match(/\d+(?:\.\d+)?/g)||[];
    if(nums.some(function(n){return +n>=1000}))score+=1;
    if(t.length<=16&&ops<=2)score-=2;
  }
  if(/注音|相反詞|近義|量詞|字母|單字的意思|是什麼意思/.test(t)&&t.length<26)score-=1;
  if(score>=3)return 3;
  if(score>=1)return 2;
  return 1;
}
var origQDiff=window.qDiffOf;
window.qDiffOf=function(q){
  var text=Array.isArray(q)?q[0]:(q&&q.q)||"";
  var ex=Array.isArray(q)?q[3]:(q&&q.ex)||"";
  var subj=(q&&q.subj)||"";
  if(!text)return origQDiff?origQDiff(q):2;
  return contentDiff(text,ex,subj);
};
var origFinalize=window.finalizeBankQ;
if(typeof origFinalize==="function"){
  window.finalizeBankQ=function(q,g,rng){
    var opts=(q.opts||[]).slice(),ans=q.ans;
    var lens=opts.map(function(o){return String(o).length});
    var wrongMax=Math.max.apply(null,lens.filter(function(_,i){return i!==ans}).concat([0]));
    /* 正解獨自最長且長至少2字：截掉附加子句（、並，或，）保留主幹 */
    if(lens[ans]>=wrongMax+2&&typeof opts[ans]==="string"){
      var m=opts[ans].match(/^(.{3,}?)(、|並|，|或)/);
      if(m&&opts.indexOf(m[1])<0)opts[ans]=m[1];
    }
    /* 低年級只顯示3選項：把最長的干擾項排前面，finalize 的 shuffle+slice 仍隨機，
       改為先縮減選項池為正解+最長兩個干擾項，確保長度線索被稀釋 */
    var need=(typeof diffOf==="function"?diffOf(g).opts:4);
    var qq={q:q.q,opts:opts,ans:ans,ex:normalizeEx(q.ex),hint:q.hint,subj:q.subj,
            diff:contentDiff(q.q,q.ex,q.subj)};
    if(need<opts.length){
      var wrong=opts.map(function(o,i){return{o:o,i:i}}).filter(function(x){return x.i!==ans})
        .sort(function(a,b){return String(b.o).length-String(a.o).length}).slice(0,need-1);
      var keep=[{o:opts[ans],i:ans}].concat(wrong);
      qq.opts=keep.map(function(x){return x.o});qq.ans=0;
    }
    var out=origFinalize(qq,g,rng);
    out.diff=qq.diff;out.ex=qq.ex;
    return out;
  };
}
window.__bankQuality={normalizeEx:normalizeEx,contentDiff:contentDiff};
})();
