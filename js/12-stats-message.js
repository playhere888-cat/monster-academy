"use strict";
/* ═══════════ 全站訪客統計（hits.sh）／本機統計／家長留言 ═══════════
全站計數：進站計總訪客＋每日，選年級計各年級；同裝置同日只計一次。
只送出計數請求，不收集姓名、學校等個人資料。留言預設端點已啟用，
家長可在後台改端點；雲端家長後台仍為預留。 */
var VISIT_KEY="ma-visit-stats",CLOUD_KEY="ma-cloud-settings";
function visitLoad(){
var v={visits:0,first:0,last:0,days:{},grades:{},subjects:{}};
try{var raw=JSON.parse(localStorage.getItem(VISIT_KEY)||"null");
if(raw&&typeof raw==="object"){
v.visits=Math.max(0,Number(raw.visits)||0);
v.first=Number(raw.first)||0;v.last=Number(raw.last)||0;
["days","grades","subjects"].forEach(function(k){
if(raw[k]&&typeof raw[k]==="object")v[k]=raw[k];});
}}catch(e){}
return v;
}
var visitStats=visitLoad();
function visitSave(){
try{localStorage.setItem(VISIT_KEY,JSON.stringify(visitStats))}catch(e){}
}
(function countVisit(){
visitStats.visits++;
if(!visitStats.first)visitStats.first=Date.now();
visitStats.last=Date.now();
visitStats.days[dayKeyOf(new Date())]=1;
visitSave();
})();
function cloudLoad(){
var c={counter:"",parentCode:"",msgEndpoint:""};
try{var raw=JSON.parse(localStorage.getItem(CLOUD_KEY)||"null");
if(raw&&typeof raw==="object"){
c.counter=String(raw.counter||"").slice(0,120);
c.parentCode=String(raw.parentCode||"").slice(0,24);
c.msgEndpoint=String(raw.msgEndpoint||"").slice(0,200);
}}catch(e){}
return c;
}
var cloudSettings=cloudLoad();
function cloudSave(){
try{localStorage.setItem(CLOUD_KEY,JSON.stringify(cloudSettings))}catch(e){}
}
function visitBars(rows){
var max=1;rows.forEach(function(r){if(r[1]>max)max=r[1]});
return rows.map(function(r){
var pct=Math.round(r[1]/max*100);
return '<div class="subj-bar"><span>'+esc(r[0])+'</span>'+
'<span class="track"><span class="fill" style="display:block;width:'+pct+'%"></span></span>'+
'<span class="val">'+r[1]+' 次</span></div>';
}).join("");
}
function renderVisitStats(){
var el=$("visitStats");if(!el)return;
var practiceDays={};
Object.keys(LS.days||{}).forEach(function(k){practiceDays[k]=1});
Object.keys(visitStats.days||{}).forEach(function(k){practiceDays[k]=1});
var totalAnswers=0;
Object.keys(LS.stats||{}).forEach(function(s){totalAnswers+=LS.stats[s].total||0});
var html='<div class="report-grid">'+
'<div class="report-stat"><b>'+visitStats.visits+'</b><span>本機造訪次數</span></div>'+
'<div class="report-stat"><b>'+Object.keys(practiceDays).length+' 天</b><span>練習／造訪天數</span></div>'+
'<div class="report-stat"><b>'+totalAnswers+'</b><span>累計答題數</span></div>'+
'<div class="report-stat"><b>'+(visitStats.last?fmtTime(visitStats.last):"—")+'</b><span>最近造訪</span></div>'+
'<div class="report-stat"><b>'+(window.__bankTotal||0)+' 題</b><span>題庫總題數<br>易 '+(window.__bankByDiff?window.__bankByDiff[1]:0)+'／中 '+(window.__bankByDiff?window.__bankByDiff[2]:0)+'／難 '+(window.__bankByDiff?window.__bankByDiff[3]:0)+'<br>另有數學即時出題</span></div></div>';
var gradeRows=[];
for(var g=1;g<=6;g++)gradeRows.push([g+" 年級",Number(visitStats.grades[g])||0]);
html+='<h5 style="color:var(--green);font-size:16px;margin:6px 0 4px">各年級使用分布（答題次數）</h5>'+
(gradeRows.some(function(r){return r[1]>0})?visitBars(gradeRows)
:'<div class="empty-note">還沒有答題紀錄，孩子練習後這裡會出現年級分布。</div>');
var subjRows=["國語","數學","英文","生活","自然","社會"].map(function(s){
return[s,Math.max(Number(visitStats.subjects[s])||0,
(LS.stats[s]&&LS.stats[s].total)||0)];
});
html+='<h5 style="color:var(--green);font-size:16px;margin:14px 0 4px">各科目使用分布（答題次數）</h5>'+
(subjRows.some(function(r){return r[1]>0})?visitBars(subjRows)
:'<div class="empty-note">還沒有答題紀錄，孩子練習後這裡會出現科目分布。</div>');
el.innerHTML=html;
}
function renderCloudSettings(){
var pc=$("cloudParentCode"),me=$("msgEndpoint");
if(pc&&document.activeElement!==pc)pc.value=cloudSettings.parentCode;
if(me&&document.activeElement!==me)me.value=cloudSettings.msgEndpoint;
var cs=$("cloudCounterStatus");
if(cs)cs.textContent="全站計數已啟用（hits.sh）・留言接收已啟用（"+
(cloudSettings.msgEndpoint?"自訂端點":"預設端點")+"）。";
var ps=$("cloudParentStatus");
if(ps)ps.textContent=cloudSettings.parentCode
?"串接代碼已保存（雲端尚未連線，紀錄仍只存在這台裝置）。"
:"尚未產生串接代碼，目前使用同台裝置家長後台。";
}
/* 答題時累積年級／科目分布，並記住最近題目避免短期重複 */
var _visitRecordAnswer=recordAnswer;
recordAnswer=function(q,right,source,grade,detail){
_visitRecordAnswer(q,right,source,grade,detail);
var g=Math.min(6,Math.max(1,Number(grade)||currentGrade||3));
visitStats.grades[g]=(Number(visitStats.grades[g])||0)+1;
var s=normSubj(q&&q.subj);
if(s&&s!=="綜合")visitStats.subjects[s]=(Number(visitStats.subjects[s])||0)+1;
visitStats.days[dayKeyOf(new Date())]=1;
visitSave();
/* 自適應難度：連對 3 題升一級、答錯降一級；同回合剩餘題目即時重排 */
if(window.__adapt){
var ad=window.__adapt,changed=false;
if(right){ad.streak++;if(ad.streak>=3&&ad.level<3){ad.level++;ad.streak=0;changed=true;
toast("連對 3 題，難度升到「"+["","易","中","難"][ad.level]+"」，挑戰看看！");}}
else{ad.streak=0;if(ad.level>1){ad.level--;changed=true}}
if(changed){adaptSave();
try{if(typeof quizQs!=="undefined"&&quizQs.length&&
!$("quizPlay").classList.contains("hidden")){
var rest=quizQs.slice(quizIdx+1).sort(function(a,b){
return Math.abs((a.diff||2)-ad.level)-Math.abs((b.diff||2)-ad.level)});
quizQs=quizQs.slice(0,quizIdx+1).concat(rest);}}catch(e){}
}
}
if(q&&q.q){
window.__recentQ=window.__recentQ.filter(function(x){return x!==q.q});
window.__recentQ.push(q.q);
if(window.__recentQ.length>120)window.__recentQ=window.__recentQ.slice(-120);
try{localStorage.setItem("ma-recent-q",JSON.stringify(window.__recentQ))}catch(e){}
}
if(!LS.parentCodeHash||parentUnlocked)renderVisitStats();
};
if(typeof renderAdminLock==="function"){
var _visitRenderAdminLock=renderAdminLock;
renderAdminLock=function(){
_visitRenderAdminLock();
renderVisitStats();renderCloudSettings();
};
}
/* 進度碼併入本機統計、預留設定與最近題目 */
if(typeof encodeProgress==="function"&&typeof decodeProgress==="function"
&&typeof encodeRawProgress==="function"){
var _visitEncodeProgress=encodeProgress;
encodeProgress=function(){
var data=decodeProgress(_visitEncodeProgress());
data.visitStats=visitStats;
data.cloudSettings=cloudSettings;
data.recentQ=window.__recentQ.slice(-120);
return encodeRawProgress(data);
};
var _visitRestoreProgress=restoreProgress;
restoreProgress=function(code){
var data=null;
try{data=decodeProgress(code)}catch(e){}
_visitRestoreProgress(code);
if(data){
if(data.visitStats&&typeof data.visitStats==="object"){
var incoming=data.visitStats;
visitStats.visits=Math.max(visitStats.visits,Number(incoming.visits)||0);
["grades","subjects"].forEach(function(k){
if(incoming[k]&&typeof incoming[k]==="object")
Object.keys(incoming[k]).slice(0,12).forEach(function(key){
visitStats[k][key]=Math.max(Number(visitStats[k][key])||0,
Number(incoming[k][key])||0);});
});
if(incoming.days&&typeof incoming.days==="object")
Object.keys(incoming.days).slice(-366).forEach(function(key){
if(/^\d{4}-\d{1,2}-\d{1,2}$/.test(key))visitStats.days[key]=1;});
visitSave();
}
if(data.cloudSettings&&typeof data.cloudSettings==="object"){
cloudSettings.counter=String(data.cloudSettings.counter||"").slice(0,120);
cloudSettings.parentCode=String(data.cloudSettings.parentCode||"").slice(0,24);
cloudSettings.msgEndpoint=String(data.cloudSettings.msgEndpoint||"").slice(0,200);
cloudSave();
}
if(Array.isArray(data.recentQ)){
window.__recentQ=data.recentQ.filter(function(x){return typeof x==="string"})
.slice(-120);
try{localStorage.setItem("ma-recent-q",JSON.stringify(window.__recentQ))}catch(e){}
}
renderVisitStats();renderCloudSettings();
}
};
}
/* 預留設定與留言事件 */
$("cloudCodeGen").onclick=function(){
var chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",code="MA-";
for(var i=0;i<8;i++)code+=chars[Math.floor(Math.random()*chars.length)];
$("cloudParentCode").value=code;
cloudSettings.parentCode=code;cloudSave();renderCloudSettings();
toast("串接代碼已產生並保存，請妥善保管");
};
$("cloudCodeSave").onclick=function(){
var code=$("cloudParentCode").value.trim().toUpperCase().slice(0,24);
if(code&&!/^[A-Z0-9-]{4,24}$/.test(code)){
$("cloudParentStatus").textContent="代碼請用英文字母、數字和「-」，長度 4–24。";
return;
}
cloudSettings.parentCode=code;$("cloudParentCode").value=code;
cloudSave();renderCloudSettings();
toast(code?"串接代碼已保存":"串接代碼已清除");
};
$("cloudCodeCopy").onclick=function(){
var code=$("cloudParentCode").value.trim()||cloudSettings.parentCode;
if(!code){toast("先產生串接代碼再複製");return}
if(navigator.clipboard)navigator.clipboard.writeText(code).then(
function(){toast("串接代碼已複製")},
function(){$("cloudParentCode").select();toast("請長按代碼手動複製")});
else{$("cloudParentCode").select();toast("請長按代碼手動複製")}
};
function buildParentMessage(){
var name=$("msgName").value.trim().slice(0,20);
var kind=$("msgKind").value;
var body=$("msgBody").value.trim().slice(0,600);
if(!body){
$("msgStatus").textContent="請先填留言內容，再產生訊息。";
$("msgBody").focus();return "";
}
var gradeLine=(typeof profile!=="undefined"&&profile.grade)
?"孩子年級："+profile.grade+" 年級\n":"";
var text="怪獸學院留言・"+kind+"\n"+
"姓名／暱稱："+(name||"（未填）")+"\n"+gradeLine+
"留言內容：\n"+body;
$("msgOutput").value=text;
$("msgMail").href="mailto:?subject="+encodeURIComponent("怪獸學院留言・"+kind)+
"&body="+encodeURIComponent(text);
$("msgStatus").className="type-note";
$("msgStatus").textContent="訊息已產生：可以按「送出留言」直接送出，也可以複製貼到 LINE。";
return text;
}
$("msgMake").onclick=buildParentMessage;
$("msgBody").addEventListener("input",function(){
if($("msgOutput").value)buildParentMessage();
});
$("msgCopy").onclick=function(){
var text=$("msgOutput").value.trim()||buildParentMessage();
if(!text)return;
if(navigator.clipboard)navigator.clipboard.writeText(text).then(
function(){toast("留言訊息已複製")},
function(){$("msgOutput").select();toast("請長按訊息手動複製")});
else{$("msgOutput").select();toast("請長按訊息手動複製")}
};
/* ── 全站訪客計數（hits.sh）── */
var HITS_BASE="https://hits.sh/playhere888-cat.github.io/monster-academy";
function hitsTodayKey(){var d=new Date();
return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function hitsPing(path){try{var im=new Image();im.alt="";im.src=HITS_BASE+path}catch(e){}}
var hitsCounted={date:"",grades:{}};
try{var __hc=JSON.parse(localStorage.getItem("ma-hits-counted")||"null");
if(__hc&&typeof __hc==="object"){hitsCounted.date=String(__hc.date||"");
if(__hc.grades&&typeof __hc.grades==="object")hitsCounted.grades=__hc.grades;}}catch(e){}
function hitsCountedSave(){try{localStorage.setItem("ma-hits-counted",
JSON.stringify(hitsCounted))}catch(e){}}
function hitsRollDay(){var t=hitsTodayKey();
if(hitsCounted.date!==t){hitsCounted={date:t,grades:{}};hitsCountedSave();return true}
return false}
(function hitsCountVisit(){
if(hitsRollDay()){
hitsPing(".svg?view=today-total");
hitsPing("/day-"+hitsTodayKey()+".svg");
}
})();
function hitsCountGrade(g){
g=Math.min(6,Math.max(1,Number(g)||0));if(!g)return;
hitsRollDay();
if(!hitsCounted.grades[g]){hitsCounted.grades[g]=1;hitsCountedSave();
hitsPing("/grade-"+g+".svg");}
}
if(typeof syncAllGrades==="function"){
var _hitsSyncAllGrades=syncAllGrades;
syncAllGrades=function(g){_hitsSyncAllGrades(g);hitsCountGrade(g)};
}
try{if(typeof profile!=="undefined"&&profile.grade)hitsCountGrade(profile.grade)}catch(e){}
/* 家長後台讀全站數字：先 fetch svg 解析，失敗（跨域限制等）改顯示計數徽章圖片 */
function hitsParse(svg){
var m=String(svg).match(/hits:\s*([\d,]+)\s*\/\s*([\d,]+)/);
if(m)return{today:m[1],total:m[2]};
var m2=String(svg).match(/hits:\s*([\d,]+)/);
return m2?{total:m2[1]}:null;
}
function hitsFetch(path){
return fetch(HITS_BASE+path,{cache:"no-store"}).then(function(r){
if(!r.ok)throw new Error("hits "+r.status);return r.text();
}).then(function(t){var v=hitsParse(t);if(!v)throw new Error("parse");return v});
}
function hitsCell(title,inner){
return '<div class="hits-cell"><b>'+esc(title)+'</b>'+inner+'</div>';
}
$("hitsLoad").onclick=function(){
var box=$("hitsBox"),btn=$("hitsLoad");
btn.disabled=true;box.innerHTML='<p class="type-note">全站數字讀取中…</p>';
var today=hitsTodayKey();
hitsFetch(".svg?view=today-total").then(function(main){
var jobs=[hitsFetch("/day-"+today+".svg")];
for(var g=1;g<=6;g++)jobs.push(hitsFetch("/grade-"+g+".svg"));
return Promise.all(jobs).then(function(rest){
var html='<div class="hits-grid">'+
hitsCell("總訪客",'<span class="hits-num">'+esc(main.total)+'</span>')+
hitsCell("今日訪客",'<span class="hits-num">'+esc(main.today||rest[0].total)+'</span>');
for(var i=1;i<=6;i++)html+=hitsCell(i+" 年級",
'<span class="hits-num">'+esc(rest[i].total)+'</span>');
box.innerHTML=html+"</div>";
});
}).catch(function(){
/* fetch 讀不到時用徽章圖片顯示（數字在圖片裡：今日／總計） */
var html='<div class="hits-grid">'+
hitsCell("今日／總訪客",'<img alt="今日與總訪客計數徽章" src="'+HITS_BASE+'.svg?view=today-total">')+
hitsCell("今日（"+today+"）",'<img alt="今日訪客計數徽章" src="'+HITS_BASE+"/day-"+today+'.svg">');
for(var g=1;g<=6;g++)html+=hitsCell(g+" 年級",
'<img alt="'+g+' 年級訪客計數徽章" src="'+HITS_BASE+"/grade-"+g+'.svg">');
box.innerHTML=html+"</div>"+
'<p class="type-note">徽章左邊是標籤、右邊是次數；總訪客徽章顯示「今日／總計」。若徽章也載入失敗，請看下方本機統計。</p>';
}).then(function(){btn.disabled=false;renderCloudSettings();});
};
/* ── 留言送出（預設端點已啟用，家長可改）── */
var DEFAULT_MSG_ENDPOINT="https://sendm8.com/f/fdqybg6fjj";
function msgEndpoint(){return cloudSettings.msgEndpoint||DEFAULT_MSG_ENDPOINT}
$("msgEndpointSave").onclick=function(){
var v=$("msgEndpoint").value.trim().slice(0,200);
if(v&&!/^https:\/\//.test(v)){
$("msgStatus").className="type-note";
$("msgStatus").textContent="端點請填 https:// 開頭的表單網址，或留空使用預設端點。";
return;
}
cloudSettings.msgEndpoint=v;cloudSave();renderCloudSettings();
toast(v?"留言端點已儲存，之後留言會送到這個端點":"已改回預設留言端點（已啟用）");
};
$("msgSend").onclick=function(){
var text=buildParentMessage();
if(!text)return;
var btn=$("msgSend"),st=$("msgStatus");
btn.disabled=true;st.className="type-note";st.textContent="留言送出中…";
var fd=new FormData();
fd.append("name",$("msgName").value.trim().slice(0,20)||"怪獸學院家長");
fd.append("message",text);
fd.append("_subject","怪獸學院留言・"+$("msgKind").value);
fetch(msgEndpoint(),{method:"POST",headers:{Accept:"application/json"},body:fd})
.then(function(r){
return r.text().then(function(t){
var j=null;try{j=JSON.parse(t)}catch(e){}
var ok=r.ok&&(!j||j.ok===true||j.success===true||j.success==="true");
if(!ok)throw new Error("send "+r.status);
});
}).then(function(){
st.className="type-note msg-ok";
st.textContent="已送出！謝謝你的留言，站長收到後會再處理。";
toast("留言已送出，謝謝你！");
$("msgBody").value="";
}).catch(function(){
st.className="type-note";
st.textContent="送出失敗（可能是網路問題）：訊息已產生在下方，可以複製貼到 LINE，或稍後再按一次「送出留言」。";
}).then(function(){btn.disabled=false});
};
/* ── 動畫省電：小怪獸不在畫面內或分頁隱藏時暫停動畫 ── */
(function animPause(){
function setPaused(p){document.body.classList.toggle("anim-paused",!!p)}
document.addEventListener("visibilitychange",function(){
setPaused(document.hidden);});
var hero=document.querySelector(".mascot");
if(hero&&"IntersectionObserver" in window){
new IntersectionObserver(function(es){
if(!document.hidden)setPaused(!es[0].isIntersecting);
},{rootMargin:"120px"}).observe(hero);
}
})();
renderVisitStats();renderCloudSettings();
