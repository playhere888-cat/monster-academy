"use strict";
/* 版本對應標示深化：非數學題標108課綱單元主題（關鍵字對應，不冒充出版社單元編號） */
(function(){
var TOPICS={
"國語":[["成語","成語運用"],["修辭","修辭辨識"],["標點","標點符號"],["注音","注音拼讀"],["部首","部首與造詞"],["閱讀","閱讀理解"],["文言","文言文理解"],["詩","詩歌欣賞"]],
"英文":[["yesterday","過去式"],["tomorrow","未來式"],["than","比較級"],["What","疑問句"],["How","疑問句"],["閱讀","英文閱讀"]],
"自然":[["磁鐵","磁力"],["電路","電與電路"],["酸","酸鹼"],["槓桿","簡單機械"],["植物","植物生長"],["動物","動物生態"],["天氣","天氣與氣候"],["月亮","月相與天文"]],
"社會":[["地圖","地圖判讀"],["台灣","台灣史地"],["投票","民主與公民"],["稅","政府與公共服務"],["產業","產業與經濟"]],
"生活":[["安全","生活安全"],["健康","健康習慣"],["環保","環境保護"],["禮貌","品格與禮貌"]]};
function tag(q){
 if(!q||q.subj==="數學")return "";
 /* 77 號檔：題庫題目有主題標記；屬於目前單元（且選了課本版本）時顯示單元 */
 var ti=typeof window.__qTopicInfo==="function"?window.__qTopicInfo(q.q):null;
 if(ti&&ti.unit)return "目前單元・"+ti.unit;
 if(ti&&ti.name)return "108課綱・"+q.subj+"・"+ti.name;
 var list=TOPICS[q.subj]||[];
 for(var i=0;i<list.length;i++)if(String(q.q).indexOf(list[i][0])>=0)return "108課綱・"+q.subj+"・"+list[i][1];
 return "108課綱・"+q.subj+"・綜合複習";
}
function put(el,q){if(!el||!q)return;var t=tag(q);if(!t)return;
 var d=el.nextElementSibling;
 if(d&&d.classList.contains("ver-tag")&&!d.textContent){d.textContent=t;d.classList.remove("hidden");return;}
 if(d&&d.classList.contains("unit-tag")){d.textContent=t;return;}
 d=document.createElement("div");d.className="ver-tag unit-tag";d.textContent=t;el.parentNode.insertBefore(d,el.nextSibling);}
if(typeof showQuestion==="function"){var a=showQuestion;showQuestion=function(){var r=a.apply(this,arguments);try{put(document.getElementById("qText"),quizQs[quizIdx])}catch(e){}return r};}
if(typeof showChQuestion==="function"){var b=showChQuestion;showChQuestion=function(){var r=b.apply(this,arguments);try{put(document.getElementById("chQ"),ch.qs[ch.idx])}catch(e){}return r};}
window.unitTagText=tag;
})();
