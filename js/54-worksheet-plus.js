"use strict";
/* ═══ 學習單修正＋依單元出卷優化（2026-12-20）═══
   1) 成語練習學習單：02 號檔加了「成語練習」種類按鈕，但出題走 FLASH[年級].idiom（不存在）
      會出錯、預覽停在上一張（選成語卻看到數學單元卷）。本檔接管成語出卷：
      依年級＋學期進度（只出到本月教過的）從 IDIOM_TERM 抽題，例句填空／看意思寫成語交替。
   2) 依單元出卷優化：難度（基礎／標準／挑戰，多抽幾組挑最符合的）、答案解析開關
      （題庫題帶原解析、成語帶意思、數學給檢查提示）、列印按鈕＋A4 列印版面。
   3) 成語卷題數可選（10／15／20）。 */
(function(){
if(typeof genWorksheet!=="function"||!document.getElementById("wsPreview"))return;
function $(id){return document.getElementById(id)}
var SEQ=[9,10,11,12,1,2,3,4,5,6];
var state={idiomCount:15,diff:"std",explain:true};

/* ── 成語池：到本月為止教過的 ── */
function idiomPool(g){
  var m=new Date().getMonth()+1,idx=SEQ.indexOf(m);if(idx<0)idx=SEQ.length-1;
  var byMon=(window.IDIOM_TERM&&IDIOM_TERM[g])||{},out=[],seen={};
  SEQ.slice(0,idx+1).forEach(function(mon){
    String(byMon[mon]||"").split(";").forEach(function(x){
      var p=x.split("|"),w=(p[0]||"").trim(),mean=(p[1]||"").trim(),sent=(p[2]||"").trim();
      if(!w||!mean||!sent||seen[w])return;seen[w]=1;
      out.push({word:w,mean:mean,sent:sent,mon:mon});
    });
  });
  return out;
}
function genIdiom(){
  wsShowAns=false;
  var all=idiomPool(wsGrade),nowM=new Date().getMonth()+1;
  var cur=shuffle(all.filter(function(it){return it.mon===nowM}));
  var back=shuffle(all.filter(function(it){return it.mon!==nowM}));
  var target=Math.min(state.idiomCount,all.length);
  var takeCur=Math.min(cur.length,Math.ceil(target/2));
  var pool=shuffle(cur.slice(0,takeCur).concat(back.slice(0,target-takeCur)));
  if(pool.length<target)pool=pool.concat(cur.slice(takeCur,takeCur+(target-pool.length)));
  wsItems=pool.slice(0,target).map(function(it,i){
    var fill=i%2===0;
    return{q:fill?it.sent:("「"+it.mean+"」是哪一個成語？____"),a:it.word,
      mean:it.mean,sent:it.sent,fill:fill,idiom:true};
  });
}
function idiomTitle(){return wsGrade+" 年級 · 成語練習學習單"}
function idiomNote(){
  var m=new Date().getMonth()+1;
  return "依學期進度出題（到 "+m+" 月為止教過的成語）・共 "+wsItems.length+" 題，先想意思再填";
}
function renderIdiom(){
  var html="<h3>"+iconSVG("subj-chinese","ws-ic")+esc(idiomTitle())+"</h3>"
    +'<div class="ws-meta"><span class="nb">姓名：＿＿＿＿＿＿</span>　<span class="nb">日期：＿＿月＿＿日</span>　<span class="nb">得分：＿＿＿＿</span></div>'
    +'<div class="ws-meta" style="margin-top:-10px">'+esc(idiomNote())+"</div>";
  if(!wsItems.length)html+='<p class="ws-unit-note">這個年級目前還沒有成語可以出卷，換個年級試試。</p>';
  html+='<div class="ws-unit-items ws-idiom-items">'+wsItems.map(function(it,i){
    var qh=esc(it.q);
    if(wsShowAns)qh=qh.replace(/_{3,}([。，？！、）]?)/,function(mm,pu){
      return '<span class="ws-ans-keep"><span class="ws-ans">'+esc(it.a)+"</span>"+pu+"</span>"});
    return "<div>"+(i+1)+". "+qh
      +(wsShowAns?'<div class="ws-idiom-mean">意思：'+esc(it.mean)+"</div>":"")+"</div>";
  }).join("")+"</div>";
  if(wsShowAns)html+='<div class="ws-answer-box"><h4>答案</h4><p>'
    +wsItems.map(function(it,i){return (i+1)+". "+esc(it.a)}).join("　")+"</p></div>";
  html+='<p class="ws-source">出處：怪獸團長個人製作・玩學教育天地｜成語意思與例句為原創整理｜可供個人、親子共學與學校課堂免費列印，未經授權不得營利使用</p>';
  $("wsPreview").innerHTML=html;
  $("wsAnswers").innerHTML=iconSVG("eye")+(wsShowAns?"隱藏答案":"顯示答案");
  $("wsAnswers").setAttribute("aria-pressed",wsShowAns?"true":"false");
}

/* ── 解析：題庫題查原解析，成語用意思，數學給檢查提示 ── */
function explainOf(it){
  if(it.idiom)return "「"+it.a+"」："+it.mean+"。例句："+it.sent.replace("____",it.a);
  if(typeof BANK!=="undefined"&&BANK[wsGrade]){
    var subs=Object.keys(BANK[wsGrade]);
    for(var s=0;s<subs.length;s++){
      var arr=BANK[wsGrade][subs[s]]||[];
      for(var i=0;i<arr.length;i++)if(arr[i][0]===it.q&&arr[i][3])return arr[i][3];
    }
  }
  var q=it.q||"";
  if(/分數|\d+\/\d+/.test(q))return "先通分或約分再計算，答案記得化成最簡分數。";
  if(/%|百分率|折/.test(q))return "先找出「全部是多少」，再用百分率換算。";
  if(/面積|周長|體積|表面積/.test(q))return "先寫公式再代入數字，單位不要忘記（面積用平方、體積用立方）。";
  if(/小時|分鐘|星期|幾點/.test(q))return "注意單位換算：1 小時＝60 分鐘、1 星期＝7 天。";
  if(/公尺|公分|公里|公斤|公克|公升|毫升/.test(q))return "先把單位換成一樣再計算。";
  if(/平均/.test(q))return "平均＝總和 ÷ 個數，先加起來再除。";
  return "把題目慢慢讀一次，圈出關鍵數字，算完再檢查一次答案合不合理。";
}
function injectExplain(){
  if(!wsShowAns||!state.explain||!wsItems.length)return;
  if(wsKind!=="unit"&&wsKind!=="idiom")return;
  var box=document.querySelector("#wsPreview .ws-answer-box");if(!box)return;
  var div=document.createElement("div");div.className="ws-explain-box";
  div.innerHTML="<h4>解析</h4>"+wsItems.map(function(it,i){
    return "<p><b>"+(i+1)+". "+esc(it.a)+"</b>　"+esc(explainOf(it))+"</p>";
  }).join("");
  box.parentNode.insertBefore(div,box.nextSibling);
}

/* ── 依單元出卷難度：多抽幾組，挑平均複雜度最符合的一組 ── */
function itemScore(it){
  var q=it.q||"",digits=(q.match(/\d/g)||[]).length;
  return q.length+digits*3+(it.choice?6:0)+(/分數|\/|%|面積|體積|速率|比例/.test(q)?10:0);
}
function genUnitWithDiff(origGen){
  if(state.diff==="std"){origGen();return}
  var best=null,bestScore=state.diff==="easy"?Infinity:-Infinity;
  for(var t=0;t<6;t++){
    origGen();
    if(!wsItems.length)continue;
    var avg=wsItems.reduce(function(s,it){return s+itemScore(it)},0)/wsItems.length;
    if(state.diff==="easy"?avg<bestScore:avg>bestScore){bestScore=avg;best=wsItems.slice()}
  }
  if(best){wsItems=best;wsShowAns=false;renderWorksheet()}
}

/* ── 包裝出題／標題／說明／預覽 ── */
var _gen=genWorksheet,_title=worksheetTitle,_note=worksheetNote,_render=renderWorksheet;
genWorksheet=function(){
  if(wsKind==="idiom"){genIdiom();renderWorksheet();syncPanel();return}
  if(wsKind==="unit")genUnitWithDiff(function(){_gen()});
  else _gen();
  syncPanel();
};
worksheetTitle=function(){return wsKind==="idiom"?idiomTitle():_title()};
worksheetNote=function(){return wsKind==="idiom"?idiomNote():_note()};
renderWorksheet=function(){
  if(wsKind==="idiom")renderIdiom();else _render();
  injectExplain();
};
$("wsGen").onclick=function(){genWorksheet()};

/* ── 成語卷下載（02 號檔的下載不認識成語種類）── */
$("wsDownload").addEventListener("click",function(e){
  if(wsKind!=="idiom")return;
  e.stopImmediatePropagation();e.preventDefault();
  var body=wsItems.map(function(it,i){return "<p>"+(i+1)+". "+esc(it.q)+"</p>"}).join("")
    +"<hr><h3>答案與解析</h3>"+wsItems.map(function(it,i){
      return "<p>"+(i+1)+". <b>"+esc(it.a)+"</b>　"+esc(explainOf(it))+"</p>"}).join("");
  var doc="<!doctype html><html lang='zh-Hant'><head><meta charset='utf-8'><title>"+esc(idiomTitle())
    +"</title><style>body{font-family:sans-serif;max-width:760px;margin:40px auto;padding:0 24px;line-height:2}h1{text-align:center}p{page-break-inside:avoid}</style></head><body>"
    +"<h1>"+esc(idiomTitle())+"</h1><p>姓名：＿＿＿＿＿＿　日期：＿＿月＿＿日　得分：＿＿＿＿</p><p>"+esc(idiomNote())+"</p>"+body
    +"<p style='margin-top:32px;border-top:1px solid #ccc;padding-top:8px;font-size:13px;color:#666;line-height:1.6'>出處：怪獸團長個人製作・玩學教育天地。成語意思與例句為原創整理。學習單可供個人、親子共學與學校課堂免費列印使用，請註明出處「怪獸團長個人製作」；未經授權不得用於商業販售、收費課程等營利用途。</p></body></html>";
  var blob=new Blob([doc],{type:"text/html;charset=utf-8"}),a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download="學習單-"+idiomTitle().replace(/\s/g,"")+".html";
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href)},2000);
},true);

/* ── 優化面板：成語題數／單元難度＋解析＋列印 ── */
var panel=document.createElement("div");
panel.className="ws-plus no-print";panel.id="wsPlusPanel";
var unitPanel=$("wsUnitPanel"),kindsBox=$("wsKinds");
if(unitPanel)unitPanel.parentNode.insertBefore(panel,unitPanel.nextSibling);
else kindsBox.parentNode.insertBefore(panel,kindsBox.nextSibling);
function chip(label,on,attr){return '<button type="button" class="pill'+(on?" on":"")+'" '+attr+">"+esc(label)+"</button>"}
function syncPanel(){
  var show=wsKind==="idiom"||wsKind==="unit";
  panel.style.display=show?"":"none";
  if(!show)return;
  var h="";
  if(wsKind==="idiom"){
    h+='<div class="sel-row"><span class="lab">題數</span>'
      +[10,15,20].map(function(n){return chip(n+" 題",state.idiomCount===n,'data-wp-count="'+n+'"')}).join("")+"</div>";
  }else{
    h+='<div class="sel-row"><span class="lab">難度</span>'
      +[["easy","基礎"],["std","標準"],["hard","挑戰"]].map(function(t){
        return chip(t[1],state.diff===t[0],'data-wp-diff="'+t[0]+'"')}).join("")+"</div>";
  }
  h+='<div class="sel-row"><span class="lab">解析</span>'
    +chip(state.explain?"解析：開":"解析：關",state.explain,'data-wp-explain="1"')
    +'<button type="button" class="pill ws-print-btn" data-wp-print="1">列印</button></div>';
  panel.innerHTML=h;
}
panel.addEventListener("click",function(e){
  var b=e.target.closest("button");if(!b)return;var d=b.dataset;
  if(d.wpCount){state.idiomCount=+d.wpCount;genWorksheet()}
  else if(d.wpDiff){state.diff=d.wpDiff;genWorksheet()}
  else if(d.wpExplain){state.explain=!state.explain;renderWorksheet();syncPanel()}
  else if(d.wpPrint){window.print()}
});
/* 種類／年級切換後同步面板（02、33 號檔重建按鈕列時） */
var _setWsGrade=setWsGrade;
setWsGrade=function(g){_setWsGrade.apply(this,arguments);syncPanel()};
syncPanel();

/* ── 樣式：面板、成語意思、解析框、A4 列印 ── */
var st=document.createElement("style");
st.textContent=
".ws-plus{background:#f4faf7;border:2px solid var(--line);border-radius:20px;padding:12px 12px 2px;margin:0 0 14px}"
+"#worksheet .ws-plus .pill{min-height:46px;padding:8px 14px;font-size:15.5px;border-radius:14px;white-space:nowrap}"
+"#worksheet .ws-plus .sel-row{margin-bottom:12px}"
+".ws-idiom-mean{font-size:14.5px;font-weight:700;color:#7c5310;margin-top:2px}"
+".ws-explain-box{background:#fffaf0;border:2px solid #f0dfba;border-radius:16px;padding:12px 16px;margin-top:12px;text-align:left}"
+".ws-explain-box h4{margin:0 0 6px;color:#7c5310}"
+".ws-explain-box p{margin:4px 0;font-size:15.5px;line-height:1.6}"
+"@media print{@page{size:A4 portrait;margin:12mm}"
+"#worksheet .panel{border:none;box-shadow:none;padding:0}"
+".ws-unit-items>div,.ws-grid>div,.ws-words .w{page-break-inside:avoid}"
+".ws-answer-box,.ws-explain-box{page-break-inside:avoid}}";
document.head.appendChild(st);
})();
