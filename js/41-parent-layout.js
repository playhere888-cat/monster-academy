/* 家長專區版面重編（2026-12-19）：孩子摘要卡＋功能方塊入口＋分組摺疊，縮短頁面 */
(function(){
var section=document.getElementById("parents"),tabs=document.getElementById("parentTabs");
if(!section||!tabs||document.getElementById("parentSummary"))return;
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
var css=document.createElement("style");css.textContent=[
".parent-summary{display:none;margin:12px 0 14px;background:#ffffff;border:1.5px solid #e2ece7;border-radius:24px;padding:16px;box-shadow:0 4px 16px rgba(31,111,95,.07)}",
"body.parent-page .parent-summary{display:block}",
"body.parent-is-locked .parent-summary,body.parent-is-locked:not(.parent-demo) .parent-grid{display:none!important}",
".ps-row{display:flex;gap:14px;align-items:center}",
".ps-pet{flex:0 0 84px;width:84px;height:84px;background:#fff;border-radius:20px;display:grid;place-items:center;overflow:hidden}",
".ps-pet svg{width:78px;height:auto}",
".ps-main{flex:1;min-width:0}.ps-main b{font-size:21px;color:#173f36;display:block;line-height:1.3}",
".ps-main span{color:#4c6a61;font-weight:700;font-size:14.5px;line-height:1.55;display:block}",
".ps-nums{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px}",
".ps-nums div{background:#fff;border-radius:16px;padding:10px 4px;text-align:center;border:1.5px solid #e3eee8}",
".ps-nums b{font-size:22px;color:#1f6f5f;display:block;line-height:1.15}",
".ps-nums span{font-size:12.5px;color:#5b6872;font-weight:800}",
".parent-grid{display:none;grid-template-columns:repeat(3,1fr);gap:10px;margin:0 0 16px}",
"body.parent-page .parent-grid{display:grid}",
".pg-btn{border:1.5px solid #e2ece7;background:#ffffff;border-radius:20px;padding:14px 8px 12px;min-height:104px;cursor:pointer;font:inherit;text-align:center;display:flex;flex-direction:column;align-items:center;gap:3px;box-shadow:0 3px 10px rgba(31,111,95,.06)}",
".pg-btn svg{width:34px;height:34px}.pg-btn b{font-size:16.5px;color:#173f36}",
".pg-btn span{font-size:12.5px;color:#527067;font-weight:700;line-height:1.4}",
".pg-btn.on{border-color:#1f6f5f;background:#eef7f2;box-shadow:0 5px 14px rgba(31,111,95,.16)}",
".pg-btn[data-cat=overview]{border-top:5px solid #2e8b74}.pg-btn[data-cat=detail]{border-top:5px solid #4a9e8f}",
".pg-btn[data-cat=reward]{border-top:5px solid #d9a441}.pg-btn[data-cat=letter]{border-top:5px solid #c97b84}",
".pg-btn[data-cat=eye]{border-top:5px solid #5b8a72}.pg-btn[data-cat=msg]{border-top:5px solid #7d9b76}",
"body.parent-page{background:#f6faf8}",
"body.parent-page #parents .panel{background:#ffffff;border:1.5px solid #e2ece7;box-shadow:0 4px 16px rgba(31,111,95,.06)}",
"body.parent-page #parents .parent-tabs{display:none!important}",
"body.parent-page #parents .parent-sub-head{cursor:pointer;user-select:none}",
"body.parent-page #parents .parent-sub-head h3::before{content:'▾';margin-right:2px;color:#1f6f5f}",
"body.parent-page #parents .parent-sub-head.folded h3::before{content:'▸'}",
".fold-off{display:none!important}",
"body.parent-page #parents .report-stat b{font-size:30px}",
"@media(max-width:560px){.ps-pet{flex-basis:70px;width:70px;height:70px}.ps-nums{grid-template-columns:repeat(2,1fr)}.parent-grid{grid-template-columns:repeat(2,1fr)}.pg-btn{min-height:96px}}",
".ps-dash{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}",
".ps-card{background:#fff;border:1.5px solid #e3eee8;border-radius:16px;padding:12px}",
".ps-card h4{margin:0 0 10px;font-size:14px;color:#173f36}",
".ps-bars{display:flex;align-items:flex-end;gap:6px;height:74px}",
".ps-bars i{flex:1;background:linear-gradient(180deg,#2e8b74,#57b598);border-radius:6px 6px 2px 2px;min-height:4px;position:relative}",
".ps-bars i.today{background:linear-gradient(180deg,#d9a441,#eec25e)}",
".ps-days{display:flex;gap:6px;margin-top:5px}.ps-days span{flex:1;text-align:center;font-size:11px;color:#5b6872;font-weight:800}",
".ps-subj{margin:7px 0}.ps-subj label{display:flex;justify-content:space-between;font-size:12.5px;font-weight:800;color:#35564c}",
".ps-track{height:9px;background:#edf3ef;border-radius:99px;overflow:hidden;margin-top:3px}",
".ps-fill{height:100%;border-radius:99px;background:linear-gradient(90deg,#2e8b74,#57b598)}",
".ps-fill.low{background:linear-gradient(90deg,#c97b84,#e0a3ab)}",
".ps-empty{color:#5b6872;font-size:13px;font-weight:700}",
"@media(max-width:560px){.ps-dash{grid-template-columns:1fr}}",
"@media print{.parent-summary,.parent-grid{display:none!important}}"
].join("\n");document.head.appendChild(css);

var sum=document.createElement("div");sum.className="parent-summary";sum.id="parentSummary";
tabs.parentNode.insertBefore(sum,tabs);

var ITEMS=[
 ["overview","ic-clipboard","總覽","報告與積分"],
 ["detail","ic-target","學習","明細・月報・弱點"],
 ["reward","ic-trophy","獎勵","規則與兌換"],
 ["letter","ic-doc","敲敲話","寫信給孩子"],
 ["eye","ic-clock","設定","護眼・備份・密碼"],
 ["msg","ic-books","說明","指南・更新・留言"]
];
var grid=document.createElement("div");grid.className="parent-grid";grid.id="parentGrid";
ITEMS.forEach(function(it){
 var b=document.createElement("button");b.type="button";b.className="pg-btn";b.setAttribute("data-cat",it[0]);
 b.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#'+it[1]+'"/></svg><b>'+it[2]+'</b><span>'+it[3]+'</span>';
 b.addEventListener("click",function(){
  var t=document.querySelector('.parent-tab[data-parent-cat="'+it[0]+'"]');
  if(t)t.click();syncGrid(it[0]);
  requestAnimationFrame(function(){var panel=document.getElementById("parentCat-"+it[0]);
   if(panel){var y=panel.getBoundingClientRect().top+window.pageYOffset-76;
    window.scrollTo({top:Math.max(0,y),behavior:"smooth"})}});
 });
 grid.appendChild(b);
});
tabs.parentNode.insertBefore(grid,tabs);
function syncGrid(key){
 var bs=grid.querySelectorAll(".pg-btn");
 for(var i=0;i<bs.length;i++)bs[i].classList.toggle("on",bs[i].getAttribute("data-cat")===key);
}
tabs.addEventListener("click",function(e){
 var t=e.target.closest?e.target.closest(".parent-tab"):null;
 if(t)syncGrid(t.getAttribute("data-parent-cat"));
});

function renderSummary(){
 var name="小朋友",grade="",petName="小怪獸",lv="—",stars=0,today=0,streak=0,wrong=0,art="";
 /* 示範模式只顯示範例數字，絕不洩漏真實孩子資料 */
 if(document.body.classList.contains("parent-demo")){
   sum.innerHTML='<div class="ps-row"><div class="ps-main"><b>示範小朋友・小怪獸 Lv.5</b><span>3 年級　今天已練習 12 題，做得很好！（示範資料）</span></div></div>'+
   '<div class="ps-nums"><div><b>12</b><span>今日題數</span></div><div><b>5 天</b><span>連續練習</span></div><div><b>★ 86</b><span>星星</span></div><div><b>3 題</b><span>錯題待重練</span></div></div>';
   return;
 }
 try{
  if(typeof profile!=="undefined"&&profile){name=profile.name||name;grade=profile.grade?profile.grade+" 年級":"";
   if(profile.pet){petName=profile.pet.name;if(window.petArtHTML)art=window.petArtHTML(profile.pet.id,"happy",typeof levelInfo==="function"?levelInfo(petState.xp).level:1)}}
  if(typeof petState!=="undefined"){stars=petState.stars||0;if(typeof levelInfo==="function")lv="Lv."+levelInfo(petState.xp).level}
  if(typeof LS!=="undefined"){wrong=(LS.wrong||[]).length;
   if(typeof dayKeyOf==="function")today=(LS.days&&LS.days[dayKeyOf(new Date())])||0}
  if(typeof streakDays==="function")streak=streakDays();
 }catch(e){}
 var dash="";
 try{
  var bars="",days="",max=1,vals=[];
  for(var d=6;d>=0;d--){var dt=new Date();dt.setDate(dt.getDate()-d);
   var v=(typeof LS!=="undefined"&&LS.days&&typeof dayKeyOf==="function")?(LS.days[dayKeyOf(dt)]||0):0;
   vals.push(v);if(v>max)max=v;
   days+='<span>'+(d===0?"今":"日一二三四五六"[dt.getDay()])+'</span>'}
  vals.forEach(function(v,i){bars+='<i class="'+(i===6?"today":"")+'" style="height:'+Math.max(6,Math.round(v/max*100))+'%" title="'+v+' 題"></i>'});
  var subj="";
  if(typeof LS!=="undefined"&&LS.stats)Object.keys(LS.stats).forEach(function(s){
   var st=LS.stats[s];if(!st||!st.total)return;
   var rate=Math.round(st.correct/st.total*100);
   subj+='<div class="ps-subj"><label><span>'+esc(s)+'</span><span>'+rate+'%（'+st.correct+'/'+st.total+'）</span></label><div class="ps-track"><div class="ps-fill'+(rate<60&&st.total>=3?" low":"")+'" style="width:'+rate+'%"></div></div></div>'});
  dash='<div class="ps-dash"><div class="ps-card"><h4>📊 近 7 天學習量</h4><div class="ps-bars">'+bars+'</div><div class="ps-days">'+days+'</div></div>'+
   '<div class="ps-card"><h4>🎯 各科正確率</h4>'+(subj||'<div class="ps-empty">開始練習後，各科答對率會出現在這裡</div>')+'</div></div>';
 }catch(e){}
 sum.innerHTML='<div class="ps-row"><div class="ps-pet">'+(art||"")+'</div><div class="ps-main"><b>'+esc(name)+'・'+esc(petName)+' '+esc(lv)+'</b><span>'+esc(grade)+'　今天已練習 '+today+' 題'+(today?"，做得很好！":"，還沒開始喔")+'</span></div></div>'+
 '<div class="ps-nums"><div><b>'+today+'</b><span>今日題數</span></div><div><b>'+streak+' 天</b><span>連續練習</span></div><div><b>★ '+stars+'</b><span>星星</span></div><div><b>'+wrong+' 題</b><span>錯題待重練</span></div></div>'+dash;
}
renderSummary();syncGrid("overview");
if(window.__openParentPage){var _open=window.__openParentPage;
 window.__openParentPage=function(cat,demo){_open(cat,demo);renderSummary();syncGrid(cat||"overview")}}

/* 分組摺疊：小標題點一下收合該組；每類第一組展開、其餘先收起，頁面變短 */
document.querySelectorAll(".parent-cat").forEach(function(cat){
 var heads=cat.querySelectorAll(":scope > .parent-sub-head");
 heads.forEach(function(h,idx){
  h.setAttribute("role","button");h.setAttribute("tabindex","0");
  function group(){var out=[],n=h.nextElementSibling;
   while(n&&!n.classList.contains("parent-sub-head")){out.push(n);n=n.nextElementSibling}return out}
  function setFold(f){h.classList.toggle("folded",f);h.setAttribute("aria-expanded",f?"false":"true");
   group().forEach(function(el){el.classList.toggle("fold-off",f)})}
  h._setFold=setFold;
  if(idx>0)setFold(true);
  h.addEventListener("click",function(){setFold(!h.classList.contains("folded"))});
  h.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();setFold(!h.classList.contains("folded"))}});
 });
});
/* 摺疊組裡的功能被程式要求顯示時（focus/scrollIntoView）自動展開 */
document.addEventListener("focusin",function(e){
 var el=e.target.closest?e.target.closest(".fold-off"):null;
 if(!el)return;var h=el.previousElementSibling;
 while(h&&!h.classList.contains("parent-sub-head"))h=h.previousElementSibling;
 if(h&&h._setFold)h._setFold(false);
});
})();
