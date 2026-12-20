/* 55：語音優化（2026-12-20）
   中文朗讀優先台灣腔（避開 zh-CN）、語音清單預載（iPhone 第一次常是空的）、
   語速三段（慢／正常／快）＋英文／中文聲音選擇＋停止朗讀，設定存裝置 ma-voice-v1；
   英文示範逐字高亮（boundary 事件＋語速估時雙軌，iOS 不送 boundary 也能跟）；
   長中文分句朗讀＋keepalive 防 Chrome 唸到一半停；
   辨識容錯：孩子常見混淆音（th→s、v→b、字尾 -ed/-s 漏唸）正規化後再評一次取高分。
   全部用瀏覽器內建語音、免費，錄音不進本站。 */
(function(){
"use strict";
function el(id){return document.getElementById(id)}
var synth=("speechSynthesis" in window)?window.speechSynthesis:null;

/* ── 設定 ── */
var KEY="ma-voice-v1",cfg={rate:"normal",enVoice:"",zhVoice:""};
try{var saved=JSON.parse(localStorage.getItem(KEY)||"{}");
  if(saved&&typeof saved==="object"){cfg.rate=saved.rate||"normal";
    cfg.enVoice=saved.enVoice||"";cfg.zhVoice=saved.zhVoice||""}}catch(e){}
function saveCfg(){try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(e){}}
function rateFactor(){return cfg.rate==="slow"?0.75:cfg.rate==="fast"?1.2:1}

/* ── 語音清單預載 ── */
var voices=[];
function loadVoices(){if(synth)voices=synth.getVoices()||[];return voices}
loadVoices();
if(synth&&synth.addEventListener)synth.addEventListener("voiceschanged",function(){
  loadVoices();buildVoiceSelects();
});

/* ── 挑聲音：使用者選的優先；中文優先台灣腔、英文優先自然女聲 ── */
var ZH_PREF=["Mei-Jia","美佳","Yating","雅婷","Google 國語（臺灣）","Google 國語 (臺灣)",
  "Microsoft HsiaoChen","Microsoft Yating","Microsoft HanHan"];
var EN_PREF=["Google US English","Samantha","Microsoft Aria","Microsoft Jenny",
  "Karen","Daniel","Google UK English Female"];
function byName(name){for(var i=0;i<voices.length;i++)if(voices[i].name===name)return voices[i];return null}
function pickVoice(lang){
  loadVoices();if(!voices.length)return null;
  var en=/^en/i.test(lang||"");
  var chosen=byName(en?cfg.enVoice:cfg.zhVoice);
  if(chosen)return chosen;
  var pref=en?EN_PREF:ZH_PREF,i,j;
  for(i=0;i<pref.length;i++)for(j=0;j<voices.length;j++)
    if(voices[j].name.indexOf(pref[i])>=0)return voices[j];
  if(en){
    var ens=voices.filter(function(v){return /^en[-_]/i.test(v.lang||"")});
    return ens.filter(function(v){return /en[-_]US/i.test(v.lang)})[0]||ens[0]||null;
  }
  var tw=voices.filter(function(v){return /zh[-_](TW|Hant)/i.test(v.lang||"")});
  if(tw.length)return tw[0];
  var zh=voices.filter(function(v){return /^zh/i.test(v.lang||"")});
  var notCN=zh.filter(function(v){return !/zh[-_]CN/i.test(v.lang||"")});
  return notCN[0]||zh[0]||null;
}
window.__pickVoice=pickVoice;

/* ── 長中文分句：照標點切、合併成不超過約 50 字的段落 ── */
function splitZh(text){
  var parts=String(text).match(/[^。！？；：，、…]+[。！？；：，、…]?/g)||[String(text)];
  var out=[],cur="";
  parts.forEach(function(p){
    if(cur&&cur.length+p.length>50){out.push(cur);cur=p}else cur+=p;
  });
  if(cur)out.push(cur);
  return out.length?out:[String(text)];
}

/* ── 逐字高亮（英文示範）── */
var hlTimers=[];
function clearHighlight(){
  hlTimers.forEach(clearTimeout);hlTimers=[];
  var w=el("speakWord");if(!w)return;
  w.querySelectorAll(".vw.on").forEach(function(s){s.classList.remove("on")});
}
function setupHighlight(text){
  var w=el("speakWord");
  if(!w||w.textContent.trim()!==String(text).trim())return null;
  var words=String(text).trim().split(/\s+/);
  w.innerHTML=words.map(function(word){
    return '<span class="vw">'+word.replace(/[&<>"]/g,function(c){
      return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})+"</span>";
  }).join(" ");
  return w.querySelectorAll(".vw");
}
function highlightAt(spans,idx){
  if(!spans)return;
  spans.forEach(function(s,i){s.classList.toggle("on",i===idx)});
}
function scheduleHighlight(spans,rate){
  if(!spans||spans.length<2)return;
  var t=0;
  spans.forEach(function(s,i){
    var word=s.textContent;
    hlTimers.push(setTimeout(function(){highlightAt(spans,i)},t));
    t+=(340+word.length*55)/Math.max(rate,0.3);
  });
  hlTimers.push(setTimeout(clearHighlight,t+400));
}

/* ── keepalive：Chrome 長句唸到一半會停，定期 pause/resume（iOS 不用）── */
var keepTimer=0;
var isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||
  (navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
function startKeepalive(){
  stopKeepalive();
  if(isIOS||!synth)return;
  keepTimer=setInterval(function(){
    if(!synth.speaking&&!synth.pending){stopKeepalive();return}
    if(!synth.paused){synth.pause();synth.resume()}
  },8000);
}
function stopKeepalive(){if(keepTimer){clearInterval(keepTimer);keepTimer=0}}
window.stopSpeaking=function(){
  clearHighlight();stopKeepalive();
  if(synth)try{synth.cancel()}catch(e){}
};

/* ── 朗讀主函式（包裝 05/43 的 speakText）── */
function speakPlus(text,lang,slow){
  if(!synth)return false;
  text=String(text||"").trim();if(!text)return false;
  lang=lang||"zh-TW";
  var en=/^en/i.test(lang);
  try{
    window.stopSpeaking();
    var low=(typeof currentGrade==="number"&&currentGrade<=2);
    var base=en?(slow?0.62:(low?0.8:0.88)):(low?0.9:0.95);
    var rate=Math.min(1.6,Math.max(0.4,base*rateFactor()));
    var voice=pickVoice(lang);
    var chunks=en?[text]:splitZh(text);
    var spans=en?setupHighlight(text):null;
    var scheduled=false;
    chunks.forEach(function(chunk,ci){
      var u=new SpeechSynthesisUtterance(chunk);
      u.lang=en?"en-US":"zh-TW";u.rate=rate;u.pitch=en?1.05:1;
      if(voice)try{u.voice=voice}catch(e){}
      if(en&&spans){
        u.onboundary=function(e){
          if(typeof e.charIndex!=="number")return;
          var upto=text.slice(0,e.charIndex).trim();
          var idx=upto?upto.split(/\s+/).length-1:0;
          /* boundary 有送就以它為準，取消估時 */
          hlTimers.forEach(clearTimeout);hlTimers=[];
          highlightAt(spans,Math.min(idx,spans.length-1));
        };
        u.onstart=function(){if(!scheduled){scheduled=true;scheduleHighlight(spans,rate)}};
        u.onend=function(){hlTimers.push(setTimeout(clearHighlight,350))};
      }
      if(ci===chunks.length-1){
        var prevEnd=u.onend;
        u.onend=function(e){stopKeepalive();if(prevEnd)prevEnd(e)};
      }
      synth.speak(u);
    });
    if(!en&&text.length>60)startKeepalive();
    return true;
  }catch(e){return false}
}
if(typeof speakText==="function"){
  speakText=function(text,lang){return speakPlus(text,lang,false)};
}
window.speakEnSlow=function(text){return speakPlus(text,"en-US",true)};

/* ── 辨識容錯：混淆音正規化後再評一次 ── */
function confuseNorm(s){
  return String(s||"").toLowerCase().replace(/[^a-z0-9 ]/g," ")
    .split(/\s+/).filter(Boolean).map(function(w){
      w=w.replace(/th/g,"s").replace(/v/g,"b");
      if(w.length>3)w=w.replace(/(ed|es|s)$/,"");
      return w;
    }).join(" ");
}
window.__confuseNorm=confuseNorm;
if(typeof scoreSpeak==="function"&&typeof window.__scoreSpeak2==="function"){
  var _score=scoreSpeak;
  scoreSpeak=function(target,heardList){
    var best=_score(target,heardList);
    try{
      var r=window.__scoreSpeak2(confuseNorm(target),
        (heardList||[]).map(confuseNorm));
      if(r.stars>best){best=r.stars;window.__lastSpeakMiss=r.miss}
    }catch(e){}
    return best;
  };
}

/* ── 設定列 UI（跟讀區）── */
function buildVoiceSelects(){
  [["voiceEnSel","en"],["voiceZhSel","zh"]].forEach(function(pair){
    var sel=el(pair[0]);if(!sel)return;
    loadVoices();
    var list=voices.filter(function(v){
      return pair[1]==="en"?/^en[-_]/i.test(v.lang||""):/^zh/i.test(v.lang||"");
    });
    var wrap=sel.parentNode;
    if(list.length<2){if(wrap)wrap.style.display="none";return}
    if(wrap)wrap.style.display="";
    var cur=pair[1]==="en"?cfg.enVoice:cfg.zhVoice;
    sel.innerHTML='<option value="">自動挑最好的</option>'+list.map(function(v){
      return '<option value="'+v.name.replace(/"/g,"&quot;")+'"'+
        (v.name===cur?" selected":"")+">"+v.name+"（"+v.lang+"）</option>";
    }).join("");
  });
}
function buildUI(){
  var listen=el("speakListen");
  if(!listen||el("voiceBar"))return;
  var bar=document.createElement("div");
  bar.id="voiceBar";bar.className="voice-bar";
  bar.innerHTML=
    '<span class="voice-label">語速</span>'+
    '<span class="voice-rates" role="group" aria-label="朗讀語速">'+
    [["slow","慢"],["normal","正常"],["fast","快"]].map(function(r){
      return '<button type="button" class="voice-rate'+(cfg.rate===r[0]?" on":"")+
        '" data-rate="'+r[0]+'">'+r[1]+"</button>";
    }).join("")+"</span>"+
    '<button type="button" class="voice-stop" id="voiceStop">⏹ 停止朗讀</button>'+
    '<label class="voice-sel-wrap">英文聲音 <select id="voiceEnSel" aria-label="英文聲音"></select></label>'+
    '<label class="voice-sel-wrap">中文聲音 <select id="voiceZhSel" aria-label="中文聲音"></select></label>';
  var actions=listen.closest(".qactions")||listen.parentNode;
  actions.parentNode.insertBefore(bar,actions.nextSibling);
  bar.querySelectorAll(".voice-rate").forEach(function(b){
    b.onclick=function(){
      cfg.rate=b.dataset.rate;saveCfg();
      bar.querySelectorAll(".voice-rate").forEach(function(x){
        x.classList.toggle("on",x===b)});
    };
  });
  el("voiceStop").onclick=function(){window.stopSpeaking()};
  el("voiceEnSel").onchange=function(){cfg.enVoice=this.value;saveCfg()};
  el("voiceZhSel").onchange=function(){cfg.zhVoice=this.value;saveCfg()};
  buildVoiceSelects();
}
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",buildUI);
else buildUI();
})();
