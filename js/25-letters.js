"use strict";
/* ═══════════ 敲敲話：家長寫給孩子的信 ═══════════
   家長在家長專區「敲敲話」寫信（平常不好意思說出口的話）；
   孩子下次打開怪獸學院時，小怪獸跳出「有信來了」，點開讀信，
   還能回一個心情貼紙，家長在寄件清單看得到「已讀」與回應。
   信件存在進度裡（encodeProgress 的 letters），跟著進度碼搬家。
   21 號檔開頁還原時本檔還沒載入，所以這裡自己從存檔讀回信件。 */
(function(){
var KEY="monster-academy-progress-v1";
var MAX_LETTERS=40,MAX_TEXT=600,MAX_FROM=12;
var REACTS=[
 {k:"heart",t:"謝謝你",c:"#e0607a"},
 {k:"smile",t:"好開心",c:"#e0a030"},
 {k:"hug",t:"抱抱",c:"#d9775a"},
 {k:"go",t:"我會加油",c:"#2e8b74"}
];
/* 怪獸學院自動寄的信（75 號檔）：kind＝welcome 歡迎信、weekly 每週悄悄話；不用家長寫，也放進同一個信箱 */
var KINDS={welcome:1,weekly:1},MAX_SYS_TEXT=1200;
var STARTERS=["今天看到你","謝謝你","對不起，那天我","我想告訴你","其實我一直很驕傲，因為"];
var letters=[];

function $(id){return document.getElementById(id)}
function h(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
function str(v,max){return typeof v==="string"?v.slice(0,max):""}
function num(v){var n=Number(v);return isFinite(n)&&n>0?Math.round(n):0}
function norm(list){
 if(!Array.isArray(list))return [];
 return list.slice(0,MAX_LETTERS).map(function(l){
  l=l||{};
  var react=str(l.react,10);
  if(!REACTS.some(function(r){return r.k===react}))react="";
  var kind=KINDS[l.kind]===1?l.kind:"";
  var o={id:str(l.id,24)||String(num(l.t)),from:str(l.from,MAX_FROM).trim()||"家人",
   text:str(l.text,kind?MAX_SYS_TEXT:MAX_TEXT),t:num(l.t),read:num(l.read),react:react};
  if(kind){o.kind=kind;o.title=str(l.title,40);o.to=str(l.to,40);o.sign=str(l.sign,40);o.meta=str(l.meta,40)}
  return o;
 }).filter(function(l){return l.text.trim()&&l.t});
}
function unread(){return letters.filter(function(l){return !l.read})}
function fmtDate(t){var d=new Date(t);return (d.getMonth()+1)+"/"+d.getDate()+" "+("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)}
function reactOf(k){for(var i=0;i<REACTS.length;i++)if(REACTS[i].k===k)return REACTS[i];return null}
function envelopeSVG(){return '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><g stroke="#3a3630" stroke-width="3" stroke-linejoin="round"><rect x="7" y="16" width="50" height="34" rx="5" fill="#fff6e6"/><path d="M8 18 L32 36 L56 18" fill="none"/><path d="M27 31 Q32 24 37 31 Q32 38 32 38 Q32 38 27 31Z" fill="#e0607a" stroke-width="2"/></g></svg>'}
function petName(){return (typeof profile!=="undefined"&&profile.pet&&profile.pet.name)||"小怪獸"}
function childName(){return (typeof profile!=="undefined"&&profile.name)||"你"}
function petArt(mood){
 try{
  if(typeof profile!=="undefined"&&profile.pet&&typeof window.petArtHTML==="function"){
   var lv=(typeof levelInfo==="function"&&typeof petState!=="undefined")?levelInfo(petState.xp).level:1;
   return window.petArtHTML(profile.pet.id,mood||"happy",lv);
  }
 }catch(e){}
 return envelopeSVG();
}
function saveSoon(){
 /* 21 號檔每 3 秒自動存；這裡在可存檔時立刻存一次，避免剛寫完就關頁 */
 if(window.__previewMode||window.__loadFailed)return;
 try{
  if(typeof profile==="undefined"||!profile.grade||!profile.name||!profile.pet)return;
  localStorage.setItem(KEY,encodeProgress());
 }catch(e){}
}

/* ── 進度碼：寫入與還原 ── */
if(typeof encodeProgress==="function"&&typeof decodeProgress==="function"&&typeof encodeRawProgress==="function"){
 var _letterEncode=encodeProgress;
 encodeProgress=function(){
  var data=decodeProgress(_letterEncode());
  if(letters.length)data.letters=letters;
  return encodeRawProgress(data);
 };
 var _letterRestore=restoreProgress;
 restoreProgress=function(code){
  var data=null;try{data=decodeProgress(code)}catch(e){}
  var r=_letterRestore.apply(this,arguments);
  letters=norm(data&&data.letters);
  renderAll();
  return r;
 };
}
/* 開頁：從存檔讀回信件 */
try{
 var saved=localStorage.getItem(KEY);
 if(saved&&typeof decodeProgress==="function"){var d0=decodeProgress(saved);letters=norm(d0&&d0.letters)}
}catch(e){}

/* ── 樣式 ── */
var css=document.createElement("style");
css.textContent=[
/* 家長端 */
".ltr-starters{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}",
".ltr-starters button{min-height:34px;padding:4px 12px;border-radius:999px;border:1.5px solid var(--line);background:#fff;color:var(--ink);font-weight:600;font-size:13.5px}",
".ltr-form textarea{width:100%;min-height:150px;resize:vertical;font:inherit;line-height:1.7;padding:12px 14px;border-radius:12px;border:1.5px solid #cfd8de;box-sizing:border-box}",
".ltr-form input{width:100%;box-sizing:border-box;min-height:46px;padding:10px 14px;border-radius:10px;border:1.5px solid #cfd8de;font:inherit;font-size:16px}",
".ltr-form textarea{font-size:16px}",
".ltr-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:10px}",
".ltr-count{margin-left:auto;color:var(--muted);font-size:13px}",
".ltr-msg{min-height:1.4em;margin:8px 0 0;font-weight:600}",
".ltr-msg.ok{color:#1f6f5f}.ltr-msg.err{color:#c0453a}",
".ltr-list{list-style:none;margin:0;padding:0}",
".ltr-list li{border-top:1px solid #e6ebee;padding:12px 0;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:start}",
".ltr-list li:first-child{border-top:0}",
".ltr-list .lt-head{font-weight:700;color:var(--ink);font-size:14.5px}",
".ltr-list .lt-text{grid-column:1/-1;color:var(--muted);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}",
".ltr-list .lt-text.open{white-space:pre-line;overflow-wrap:anywhere}",
".ltr-list .lt-text::before{content:'▸ ';color:var(--green)}.ltr-list .lt-text.open::before{content:'▾ '}",
".ltr-list .lt-sys{display:inline-block;background:#eef4ff;color:#2f5fa8;border-radius:6px;font-size:12px;padding:1px 7px;margin-left:6px;font-weight:700}",
".ltr-list .lt-state{font-size:12.5px;font-weight:700;border-radius:6px;padding:2px 8px;white-space:nowrap}",
".lt-state.unread{background:#fff3da;color:#7c5310}.lt-state.read{background:#e8f3ef;color:#1f6f5f}",
".ltr-list .lt-del{min-height:32px;padding:2px 10px;font-size:13px}",
".ltr-list .lt-foot{grid-column:1/-1;display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13px;color:var(--muted)}",
".ltr-empty{color:var(--muted);margin:0}",
/* 孩子端：小怪獸通知 */
".ltr-note{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translate(-50%,140%);z-index:365;width:min(420px,calc(100vw - 24px));background:#fffdf7;border:3px solid #f0b84a;border-radius:24px;box-shadow:0 16px 40px rgba(40,60,70,.28);padding:14px 16px;display:grid;grid-template-columns:72px minmax(0,1fr);gap:4px 12px;align-items:center;transition:transform .45s cubic-bezier(.2,1.2,.4,1)}",
".ltr-note.show{transform:translate(-50%,0)}",
".ltr-note[hidden]{display:none!important}",
".ltr-note .ln-art{width:72px;height:72px;grid-row:1/3;position:relative}",
".ltr-note .ln-art>svg,.ltr-note .ln-art>*{width:100%;height:100%}",
".ltr-note .ln-env{position:absolute;right:-8px;bottom:-4px;width:34px;height:34px;animation:ltrBob 1.2s ease-in-out infinite}",
"@keyframes ltrBob{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-5px) rotate(6deg)}}",
".ltr-note p{margin:0;font-weight:800;color:#3a3630;line-height:1.5;font-size:15.5px}",
".ltr-note .ln-btns{display:flex;gap:8px;margin-top:6px}",
".ltr-note .ln-btns .btn{min-height:40px;padding:6px 14px;font-size:14.5px}",
"@media(prefers-reduced-motion:reduce){.ltr-note{transition:none}.ltr-note .ln-env{animation:none}}",
/* 孩子端：信紙 */
".ltr-modal{position:fixed;inset:0;z-index:372;background:rgba(28,60,70,.55);display:grid;place-items:center;padding:16px}",
".ltr-modal.hidden{display:none}",
".ltr-paper{position:relative;width:min(520px,100%);max-height:calc(100vh - 32px);overflow:auto;background:#fffaf0;border-radius:22px;box-shadow:0 20px 50px rgba(0,0,0,.3);padding:26px 24px 20px;border:3px solid #f0dcb4}",
".ltr-paper .lp-top{display:flex;align-items:center;gap:10px;margin-bottom:10px}",
".ltr-paper .lp-top .lp-ic{width:40px;height:40px;flex:none}",
".ltr-paper h3{margin:0;color:#3a3630;font-size:19px}",
".ltr-paper .lp-meta{color:#8a7a60;font-size:13px;font-weight:700}",
".ltr-paper .lp-to{font-weight:800;color:#3a3630;margin:8px 0 8px}",
".ltr-paper .lp-body{white-space:pre-wrap;overflow-wrap:anywhere;color:#3a3630;font-size:17px;line-height:1.85;font-weight:600;margin:0;padding:14px 16px;background:#fff;border-radius:14px;border:1.5px dashed #ead7b0}",
".ltr-paper .lp-sign{text-align:right;font-weight:800;color:#3a3630;margin:10px 4px 14px}",
".ltr-paper .lp-react-q{font-weight:800;color:#3a3630;margin:6px 0 8px;background:#fffaf0;display:inline-block}",
".ltr-reacts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}",
".ltr-reacts button{min-height:48px;border-radius:14px;border:2.5px solid #eadcc2;background:#fff;font-weight:800;color:#3a3630;font-size:14px;padding:6px 4px;display:flex;flex-direction:column;align-items:center;gap:2px}",
".ltr-reacts button i{width:14px;height:14px;border-radius:50%;display:block}",
".ltr-reacts button.on{border-color:var(--rc);background:#fff4f0}",
".ltr-paper .lp-nav{display:flex;gap:8px;align-items:center;margin-top:14px;flex-wrap:wrap}",
".ltr-paper .lp-nav .btn{min-height:44px}",
".ltr-paper .lp-nav .lp-close{margin-left:auto}",
".ltr-paper .lp-go{text-align:center;margin:0 0 14px}",
".ltr-paper .lp-go .lp-start{min-height:52px;min-width:180px;font-size:18px}",
"@media(max-width:360px),(max-height:700px){.ltr-modal.lp-welcome-on{padding:8px}.ltr-paper.is-welcome{max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);padding:14px 14px 12px;border-width:2px}.ltr-paper.is-welcome .lp-top{margin-bottom:4px;gap:8px}.ltr-paper.is-welcome .lp-top .lp-ic{width:30px;height:30px}.ltr-paper.is-welcome h3{font-size:17px}.ltr-paper.is-welcome .lp-meta{font-size:12px}.ltr-paper.is-welcome .lp-to{margin:4px 0}.ltr-paper.is-welcome .lp-body{font-size:15px;line-height:1.6;padding:9px 11px}.ltr-paper.is-welcome .lp-sign{margin:6px 2px 8px;font-size:14px}.ltr-paper.is-welcome .lp-go{margin:0 0 10px}.ltr-paper.is-welcome .lp-go .lp-start{min-height:48px;font-size:17px}}",
".ltr-paper .lp-thanks{min-height:1.4em;margin:8px 0 0;color:#1f6f5f;font-weight:800;background:#fffaf0;display:inline-block}",
"@media(max-width:420px){.ltr-reacts{grid-template-columns:repeat(2,minmax(0,1fr))}.ltr-paper{padding:22px 18px 18px}}",
/* 小怪獸面板與頭像的信件提示 */
".pet-pill{position:relative}",
".pet-pill .ltr-dot{position:absolute;top:-6px;left:-6px;width:28px;height:28px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.25);display:grid;place-items:center;animation:ltrBob 1.2s ease-in-out infinite}",
".pet-pill .ltr-dot svg{width:22px;height:22px}",
"#ppLetters .ltr-badge{background:#e0607a;color:#fff;border-radius:999px;font-size:12px;padding:1px 8px;margin-left:6px}",
"@media print{.ltr-note,.ltr-modal{display:none!important}}"
].join("\n");
document.head.appendChild(css);

/* ═════ 家長端：寫信＋寄件清單 ═════ */
var cat=$("parentCat-letter");
var form=null;
if(cat){
 var box=document.createElement("div");box.className="progress-code ltr-form";box.id="letterFormBox";
 box.innerHTML=
  '<h4>寫一封敲敲話 <span class="sub-free-badge">免費</span></h4>'+
  '<p>平常不好意思當面說的話，寫成一封信吧。孩子下次打開怪獸學院，'+h(petName())+'會跳出來通知「有信來了」。</p>'+
  '<label for="letterFrom">署名</label>'+
  '<input id="letterFrom" type="text" maxlength="'+MAX_FROM+'" placeholder="例如：媽媽、爸爸、阿嬤" autocomplete="off" list="letterFromList">'+
  '<datalist id="letterFromList"><option value="媽媽"><option value="爸爸"><option value="阿嬤"><option value="阿公"><option value="家人"></datalist>'+
  '<label for="letterText" style="display:block;margin-top:12px">信的內容</label>'+
  '<div class="ltr-starters" aria-label="快速開頭">'+STARTERS.map(function(s){return '<button type="button" data-start="'+h(s)+'">'+h(s)+'…</button>'}).join("")+'</div>'+
  '<textarea id="letterText" maxlength="'+MAX_TEXT+'" placeholder="例如：今天看到你自己把錯題又做了一遍，我真的很感動。"></textarea>'+
  '<div class="ltr-row"><button class="btn solid" id="letterSend" type="button">寄出信件</button><span class="ltr-count" id="letterCount">0 / '+MAX_TEXT+'</span></div>'+
  '<p class="ltr-msg" id="letterMsg" role="status"></p>';
 var listBox=document.createElement("div");listBox.className="progress-code";listBox.id="letterSent";
 listBox.innerHTML='<h4>寄出的信</h4><ul class="ltr-list" id="letterList"></ul>';
 var demo=cat.querySelector(".parent-demo-sample");
 cat.appendChild(box);cat.appendChild(listBox);
 if(demo)cat.insertBefore(demo,box);
 form=box;
 var ta=$("letterText"),from=$("letterFrom"),cnt=$("letterCount"),msg=$("letterMsg");
 function upd(){cnt.textContent=ta.value.length+" / "+MAX_TEXT}
 ta.addEventListener("input",upd);
 box.querySelectorAll("[data-start]").forEach(function(b){
  b.addEventListener("click",function(){
   var s=b.getAttribute("data-start");
   ta.value=(ta.value&&!/\n$/.test(ta.value)?ta.value+"\n":ta.value)+s;
   ta.focus();upd();
  });
 });
 $("letterSend").addEventListener("click",function(){
  var text=ta.value.replace(/\s+$/,"").slice(0,MAX_TEXT),who=(from.value||"").trim().slice(0,MAX_FROM)||"家人";
  msg.className="ltr-msg";
  if(!text.trim()){msg.className="ltr-msg err";msg.textContent="先寫幾句話再寄出喔。";ta.focus();return}
  if(window.__previewMode){msg.className="ltr-msg err";msg.textContent="預覽模式不會存檔，正式開始後再寫信。";return}
  if(typeof profile==="undefined"||!profile.pet){msg.className="ltr-msg err";msg.textContent="孩子還沒建立小怪獸，請先讓孩子正式開始，再寄信。";return}
  var t=Date.now();
  letters.unshift({id:t.toString(36),from:who,text:text,t:t,read:0,react:""});
  letters=letters.slice(0,MAX_LETTERS);
  try{localStorage.setItem("ma-letter-from",who)}catch(e){}
  ta.value="";upd();saveSoon();renderAll();
  msg.className="ltr-msg ok";
  msg.textContent="已寄出！孩子下次打開怪獸學院時，"+petName()+"會通知有信來了。";
 });
 try{var lastFrom=localStorage.getItem("ma-letter-from");if(lastFrom)from.value=lastFrom.slice(0,MAX_FROM)}catch(e){}
 function toggleText(e){var t=e.target.closest&&e.target.closest(".lt-text");if(!t)return false;
  t.setAttribute("aria-expanded",t.classList.toggle("open")?"true":"false");return true}
 $("letterList").addEventListener("keydown",function(e){if((e.key==="Enter"||e.key===" ")&&toggleText(e))e.preventDefault()});
 $("letterList").addEventListener("click",function(e){
  if(toggleText(e))return;
  var b=e.target.closest&&e.target.closest("[data-del]");if(!b)return;
  if(document.body.classList.contains("parent-demo"))return;
  var id=b.getAttribute("data-del");
  if(!window.confirm("確定刪除這封信？孩子也會看不到。"))return;
  letters=letters.filter(function(l){return l.id!==id});
  saveSoon();renderAll();
 });
}
function renderParent(){
 var ul=$("letterList");if(!ul)return;
 if(!letters.length){ul.innerHTML='<li><p class="ltr-empty">還沒有寄出的信。寫下第一封，孩子會很驚喜。</p></li>';return}
 ul.innerHTML=letters.map(function(l){
  var r=reactOf(l.react);
  return '<li><div class="lt-head">'+fmtDate(l.t)+'・'+h(l.kind?(l.title||l.from):l.from)+(l.kind?'<span class="lt-sys">怪獸學院自動寄出</span>':'')+'</div>'+
   '<span class="lt-state '+(l.read?"read":"unread")+'">'+(l.read?"已讀":"未讀")+'</span>'+
   '<div class="lt-text" role="button" tabindex="0" aria-expanded="false" title="點一下看全文">'+h(l.text)+'</div>'+
   '<div class="lt-foot">'+(l.read?"孩子在 "+fmtDate(l.read)+" 讀了":"等孩子上線")+
   (r?'・孩子回了「<b style="color:'+r.c+'">'+r.t+'</b>」':"")+
   '<button class="btn ghost lt-del" type="button" data-del="'+h(l.id)+'" style="margin-left:auto">刪除</button></div></li>';
 }).join("");
}

/* ═════ 孩子端：通知、信紙、信箱 ═════ */
var note=document.createElement("div");note.className="ltr-note";note.id="letterNote";
note.setAttribute("role","alert");note.hidden=true;
document.body.appendChild(note);
var modal=document.createElement("div");modal.className="ltr-modal hidden";modal.id="letterModal";
modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");modal.setAttribute("aria-labelledby","letterTitle");
document.body.appendChild(modal);
var viewIdx=0,lastFocus=null;

function busy(){
 var b=document.body;
 if(b.classList.contains("parent-page")||b.classList.contains("gate-open"))return true;
 if(window.__previewMode)return true;
 if(typeof profile==="undefined"||!profile.pet)return true;
 if(document.visibilityState==="hidden")return true;
 var ids=["eyeRest","levelup","rewardModal","entryModal","gate"];
 for(var i=0;i<ids.length;i++){var el=$(ids[i]);if(el&&!el.classList.contains("hidden")&&el.offsetParent!==null)return true}
 /* 其他彈窗（升級、連續天數、加入主畫面、寵物面板…）開著也先等 */
 var dl=document.querySelectorAll('[aria-modal="true"],#a2hsPanel,#cloudGuideBox');
 for(var j=0;j<dl.length;j++){var d=dl[j];if(d===modal||d.classList.contains("hidden")||d.hidden)continue;
  if(d.getClientRects().length&&getComputedStyle(d).visibility!=="hidden")return true}
 if(!modal.classList.contains("hidden"))return true;
 return false;
}
var sessionStart=Date.now(),dismissedAt=0,hiddenAt=0;
function pending(){
 /* 只通知「這次打開之前」寫好的信：家長剛寫完不會立刻跳給自己看 */
 /* 怪獸學院自動寄的信：不限開頁前，但只在首頁、不在作答中時通知 */
 return unread().filter(function(l){return l.kind?onHome():l.t<sessionStart});
}
function onHome(){var pg=document.documentElement.dataset.page;return !pg||pg==="home"}
function showNote(){
 var list=pending();
 if(!list.length||busy()||dismissedAt>=sessionStart||note.classList.contains("show"))return;
 var first=list[list.length-1];
 note.innerHTML='<div class="ln-art" aria-hidden="true">'+petArt("happy")+'<span class="ln-env">'+envelopeSVG()+'</span></div>'+
  '<p>'+h(petName())+'：叮咚！'+h(childName())+'，有'+(list.length>1?" "+list.length+" 封":"一封")+'來自<b>'+h(first.from)+'</b>的信！</p>'+
  '<div class="ln-btns"><button class="btn solid" type="button" id="letterNoteOpen">打開信</button><button class="btn ghost" type="button" id="letterNoteLater">等一下再看</button></div>';
 note.hidden=false;
 requestAnimationFrame(function(){note.classList.add("show")});
 try{if(typeof window.setPetMood==="function")window.setPetMood("happy",2200)}catch(e){}
 $("letterNoteOpen").onclick=function(){hideNote();openLetters(true)};
 $("letterNoteLater").onclick=function(){dismissedAt=Date.now();hideNote()};
}
function hideNote(){note.classList.remove("show");setTimeout(function(){if(!note.classList.contains("show"))note.hidden=true},500)}
function openLetters(unreadFirst){
 if(!letters.length){
  modal.innerHTML='<div class="ltr-paper"><div class="lp-top"><span class="lp-ic">'+envelopeSVG()+'</span><div><h3 id="letterTitle">敲敲話信箱</h3></div></div><p class="lp-body">還沒有信喔。請家長到家長專區「敲敲話」寫一封信給你，信會出現在這裡。</p><div class="lp-nav"><button class="btn solid lp-close" type="button">知道了</button></div></div>';
  modal.classList.remove("hidden");return;
 }
 viewIdx=0;
 if(unreadFirst){
  /* 先看最早的一封未讀 */
  for(var i=letters.length-1;i>=0;i--)if(!letters[i].read){viewIdx=i;break}
 }
 lastFocus=document.activeElement;
 modal.classList.remove("hidden");
 renderModal();
 var c=modal.querySelector(".lp-close");if(c)try{c.focus({preventScroll:true})}catch(e){}
 var pp=modal.querySelector(".ltr-paper");if(pp)pp.scrollTop=0; /* 長信從開頭讀，不要因為焦點跳到最下面 */
}
function closeModal(){
 modal.classList.add("hidden");
 renderAll();
 if(lastFocus&&lastFocus.focus)try{lastFocus.focus()}catch(e){}
 if(pending().length)setTimeout(showNote,900);
}
function renderModal(){
 var l=letters[viewIdx];if(!l){closeModal();return}
 if(!l.read&&!window.__previewMode){l.read=Date.now();saveSoon()}
 var r=l.react;
 modal.classList.toggle("lp-welcome-on",l.kind==="welcome");
 modal.innerHTML='<div class="ltr-paper'+(l.kind==="welcome"?" is-welcome":"")+'">'+
  '<div class="lp-top"><span class="lp-ic">'+envelopeSVG()+'</span><div><h3 id="letterTitle">'+(l.kind&&l.title?h(l.title):'敲敲話・'+h(l.from)+'寫給你的信')+'</h3><div class="lp-meta">'+(l.kind&&l.meta?h(l.meta):fmtDate(l.t))+'</div></div></div>'+
  '<p class="lp-to">'+(l.kind&&l.to?h(l.to):'給 '+h(childName())+'：')+'</p>'+
  '<p class="lp-body">'+h(l.text)+'</p>'+
  '<p class="lp-sign">—— '+h(l.kind&&l.sign?l.sign:l.from)+'</p>'+
  (l.kind==="welcome"?'<div class="lp-go"><button class="btn solid lp-start" type="button">開始練習</button></div>':'')+
  '<div class="lp-react-q">想回'+h(l.from)+'什麼心情？</div>'+
  '<div class="ltr-reacts">'+REACTS.map(function(x){
   return '<button type="button" data-react="'+x.k+'" style="--rc:'+x.c+'" class="'+(r===x.k?"on":"")+'" aria-pressed="'+(r===x.k)+'"><i style="background:'+x.c+'"></i>'+x.t+'</button>';
  }).join("")+'</div>'+
  '<p class="lp-thanks" role="status">'+(r?"已經告訴"+h(l.from)+"了！":"")+'</p>'+
  '<div class="lp-nav">'+
   (letters.length>1?'<button class="btn ghost" type="button" data-nav="1"'+(viewIdx>=letters.length-1?" disabled":"")+'>← 前一封</button>'+
    '<button class="btn ghost" type="button" data-nav="-1"'+(viewIdx<=0?" disabled":"")+'>下一封 →</button>':"")+
   (l.kind==="welcome"?'<button class="btn ghost lp-close" type="button">收好信</button>':'<button class="btn solid lp-close" type="button">收好信</button>')+'</div></div>';
}
modal.addEventListener("click",function(e){
 if(e.target===modal){closeModal();return}
 var t=e.target.closest?e.target:null;if(!t)return;
 if(t.closest(".lp-close")){closeModal();return}
 if(t.closest(".lp-start")){ /* 歡迎信：讀完直接去練習 */
  closeModal();
  var go=document.querySelector('.nav-in a[href="#quiz"]');if(go)go.click();
  setTimeout(function(){var s=document.getElementById("startQuiz");if(s&&s.getClientRects().length)try{s.scrollIntoView({block:"center",behavior:"smooth"})}catch(e){}},350);
  return;
 }
 var nb=t.closest("[data-nav]");
 if(nb&&!nb.disabled){viewIdx=Math.max(0,Math.min(letters.length-1,viewIdx+Number(nb.getAttribute("data-nav"))));renderModal();return}
 var rb=t.closest("[data-react]");
 if(rb){
  var l=letters[viewIdx];if(!l)return;
  l.react=rb.getAttribute("data-react");saveSoon();renderModal();
  try{if(typeof window.setPetMood==="function")window.setPetMood("happy",1500)}catch(e2){}
 }
});
document.addEventListener("keydown",function(e){
 if(e.key==="Escape"&&!modal.classList.contains("hidden"))closeModal();
});

/* 小怪獸面板：信箱按鈕；頭像：未讀信封 */
var panel=$("petPanel"),mailBtn=null;
if(panel){
 mailBtn=document.createElement("button");mailBtn.className="btn ghost";mailBtn.id="ppLetters";mailBtn.type="button";
 var chg=$("ppChange");
 if(chg&&chg.parentNode===panel)panel.insertBefore(mailBtn,chg);else panel.appendChild(mailBtn);
 mailBtn.addEventListener("click",function(){panel.classList.add("hidden");openLetters(true)});
}
function renderChild(){
 var u=unread().length;
 if(mailBtn){
  mailBtn.hidden=false;
  mailBtn.innerHTML='<span class="btn-ic" aria-hidden="true">'+envelopeSVG()+'</span><span>敲敲話信箱<br><small>'+(u?u+' 封未讀':'重看收到的信')+'</small></span>';
 }
 var pill=$("petPill");
 if(pill){
  var dot=pill.querySelector(".ltr-dot");
  if(u&&!dot){dot=document.createElement("span");dot.className="ltr-dot";dot.setAttribute("aria-hidden","true");dot.innerHTML=envelopeSVG();pill.appendChild(dot)}
  if(!u&&dot)dot.remove();
  var base=pill.getAttribute("data-base-label")||pill.getAttribute("aria-label")||"";
  pill.setAttribute("data-base-label",base);
  pill.setAttribute("aria-label",base+(u?"（有 "+u+" 封新信）":""));
 }
}
function renderAll(){renderParent();renderChild()}
renderAll();

/* 何時通知：開頁後、離開超過 5 分鐘再回來時；忙碌中（家長頁、休息、彈窗）先等 */
document.addEventListener("visibilitychange",function(){
 if(document.hidden){hiddenAt=Date.now();return}
 if(hiddenAt&&Date.now()-hiddenAt>5*60*1000){sessionStart=Date.now();dismissedAt=0}
 setTimeout(showNote,1500);
});
/* 家長離開家長專區 30 秒後，把孩子當成「重新上線」，之前寫的信就會通知 */
var wasParent=document.body.classList.contains("parent-page"),armTimer=0;
if(window.MutationObserver)new MutationObserver(function(){
 var now=document.body.classList.contains("parent-page");
 if(wasParent&&!now){clearTimeout(armTimer);armTimer=setTimeout(function(){sessionStart=Date.now();dismissedAt=0;showNote()},30000)}
 if(now)clearTimeout(armTimer);
 wasParent=now;
}).observe(document.body,{attributes:true,attributeFilter:["class"]});
/* 離開首頁時，只剩自動寄的信要通知就先收起提示條（回首頁再跳），不蓋住作答按鈕 */
window.addEventListener("ma-page",function(){
 if(note.classList.contains("show")&&!onHome()&&!pending().length)hideNote();
});
setTimeout(showNote,2500);
setInterval(showNote,4000);
/* 75 號檔用：寄一封怪獸學院的信（同 id 不重寄）；每週悄悄話只留最近 6 封，總數超過時先刪最舊的自動信 */
function addSystem(l){
 if(window.__previewMode||window.__loadFailed)return false;
 var n=norm([l])[0];if(!n||!n.kind)return false;
 if(letters.some(function(x){return x.id===n.id}))return false;
 letters.unshift(n);
 var wk=0;letters=letters.filter(function(x){if(x.kind!=="weekly")return true;wk++;return wk<=6});
 while(letters.length>MAX_LETTERS){
  var k=-1;for(var i=letters.length-1;i>=0;i--)if(letters[i].kind){k=i;break}
  letters.splice(k>=0?k:letters.length-1,1);
 }
 saveSoon();renderAll();setTimeout(showNote,1200);
 return true;
}
window.__letters={list:function(){return letters.slice()},show:showNote,open:openLetters,addSystem:addSystem};
})();
