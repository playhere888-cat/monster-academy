"use strict";
/* ═══════════ 版本對應標示（數學）═══════════
   練習、挑戰的數學題目（競賽題不對應課本，不標）下方標出這題在課本的哪一單元：
   - 家長選了版本（康軒／南一／翰林）→「康軒 3上 第 2 單元 四位數的加減」
   - 沒選或選課綱通用 → 三家同單元時合併成一句，不同時並列「課本：康軒 3下 第 2 單元・南一 3上 第 6 單元…」
   題型對應課綱代碼用 22 號檔的 mathCodeOf；以前年級的代碼標「複習」。 */
(function(){
if(typeof TEXTBOOK_UNITS==="undefined"||typeof mathCodeOf!=="function")return;
var PUBS=["康軒","南一","翰林"];

/* 同一代碼出現在好幾個單元（例如因數、倍數分兩單元）：挑單元名稱和題目重疊字最多的，平手取前面的 */
function overlap(name,text){var n=0;for(var i=0;i+1<name.length;i++)if(text.indexOf(name.substr(i,2))>=0)n++;return n}
function findUnit(pub,g,code,text){
  var gr=(TEXTBOOK_UNITS[pub]||{})[g];if(!gr)return null;
  var best=null,bs=-1;
  for(var s=1;s<=2;s++){var list=gr[s]||[];
    for(var i=0;i<list.length;i++)if(list[i].c.indexOf(code)>=0){
      var sc=overlap(list[i].name||"",text||"");if(sc>bs){bs=sc;best={sem:s,u:list[i]}}}}
  return best;
}
/* 不用 22 號檔最後的「/./」兜底規則：認不出題型就不標，免得標錯單元 */
function strictCode(g,text){
  var k=typeof mathKindOf==="function"?mathKindOf(text):String(text),rules=MATH_CODE_RULES[g]||[];
  for(var i=0;i<rules.length;i++){if(rules[i][0].source===".")continue;if(rules[i][0].test(k))return rules[i][1]}
  return "";
}
function semText(g,s){return g+(s===1?"上":"下")}
function verTagText(g,text){
  g=+g;if(!(g>=1&&g<=6))return "";
  var code=strictCode(g,text);if(!code)return "";
  var cg=+code.split("-")[1]||g,ug=cg<g?cg:g,pre=cg<g?"複習・":"";
  var pub=typeof tbPublisher==="function"?tbPublisher():"";
  if(pub){
    var f=findUnit(pub,ug,code,text);
    if(f)return pre+pub+" "+semText(ug,f.sem)+" 第 "+f.u.n+" 單元 "+f.u.name;
  }
  var fs=[];
  PUBS.forEach(function(p){var f=findUnit(p,ug,code,text);if(f)fs.push({p:p,f:f})});
  if(!fs.length)return "";
  var same=fs.length===PUBS.length&&fs.every(function(x){return x.f.sem===fs[0].f.sem&&x.f.u.n===fs[0].f.u.n});
  if(same)return pre+"三家課本都在 "+semText(ug,fs[0].f.sem)+" 第 "+fs[0].f.u.n+" 單元 "+fs[0].f.u.name;
  return pre+"課本："+fs.map(function(x){return x.p+" "+semText(ug,x.f.sem)+" 第 "+x.f.u.n+" 單元"}).join("・");
}
window.verTagText=verTagText;

function putTag(qEl,g,q){
  if(!qEl)return;
  var tag=qEl.nextElementSibling;
  if(!tag||!tag.classList||!tag.classList.contains("ver-tag")){
    tag=document.createElement("div");tag.className="ver-tag";tag.setAttribute("aria-label","課本對應單元");
    qEl.parentNode.insertBefore(tag,qEl.nextSibling);
  }
  var t=(q&&q.subj==="數學")?verTagText(g,q.q):"";
  tag.textContent=t;tag.classList.toggle("hidden",!t);
}

if(typeof showQuestion==="function"){
  var _sq=showQuestion;
  showQuestion=function(){var r=_sq.apply(this,arguments);
    try{var q=quizQs[quizIdx];putTag($("qText"),(q&&q.grade)||quizGrade,q)}catch(e){}return r};
}
if(typeof showChQuestion==="function"){
  var _sc=showChQuestion;
  showChQuestion=function(){var r=_sc.apply(this,arguments);
    try{var q=ch.qs[ch.idx];putTag($("chQ"),q.grade||chGrade,q)}catch(e){}return r};
}
})();
