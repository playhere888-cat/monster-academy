"use strict";
/* ═══ 5 分鐘微課程（2026-12-21）═══
   不另開入口、不改首頁版面：把現有觀念卡升級成微課程。
   一畫面一件事：看觀念卡（圖＋一句重點＋三步驟）→ 馬上答 3 題同單元題
   （從 50,000 題題庫依單元關鍵字抽、附解析）→ 完成給星星、記入精熟度，
   答錯由 recordAnswer 自動進錯題本排間隔複習。
   入口：每日任務對話泡泡、練習區觀念卡、各科複習重點（單元頁）每科卡片。
   範圍：1–6 年級各科上學期單元（108 課綱通用單元，題目原創）。
   完成紀錄存 LS.micro，跟著進度碼／雲端同步；同一單元一天只給一次星星，防刷。 */
(function(){
if(typeof BANK==="undefined"||typeof recordAnswer!=="function")return;

/* ── 上學期單元：[單元名, 一句重點, 抽題關鍵字] ── */
var MICRO={
1:{
"國語":[["注音符號與四聲、輕聲","聲母＋韻母＋聲調，慢慢拼就唸得出來","ㄅ ㄆ ㄇ 聲調 拼 ㄚ ㄛ"],
["拼讀練習與短句朗讀","一個字一個字拼，整句再順順唸一次","拼讀 朗讀 短句 ㄅㄚ"],
["基本筆順與常用字","筆順由上而下、由左而右，字就寫得正","筆順 部首 國字 寫"]],
"數學":[["10 以內的數與比多少","先數清楚有幾個，再比誰多誰少","幾個 比較大 比較多 數"],
["分與合","一個數可以分成兩份，兩份合起來還是原來的數","分 合 一共 共有"],
["20 以內的加減法","加法合起來、減法拿走，先把大數放心中","加 減 一共 剩下"],
["認識形狀與整點","方盒圓罐球不一樣；短針指幾就是幾點","形狀 方盒 圓罐 幾點 時鐘"]],
"英文":[["字母 A–Z 認讀","大寫小寫是好朋友，唸出字母的聲音","letter A B C alphabet"],
["顏色與數字 1–10","顏色和數字一起唸，看到就說出來","red blue green one two color"],
["打招呼用語","Hello、Thank you，禮貌的話大聲說","hello thank you hi bye"]],
"生活":[["我上一年級","認識新學校、新朋友，東西放定位","學校 同學 書包 教室"],
["校園安全與禮貌","走廊不奔跑，見到老師說聲好","安全 禮貌 走廊 老師"],
["風、聲音與天氣","用眼睛看、用耳朵聽，觀察身邊的變化","風 聲音 天氣 雨 太陽"]]},
2:{
"國語":[["常用字詞與部首","同部首的字意思常常有關聯","部首 造詞 詞語 字"],
["短文閱讀理解","先讀題目，再回短文找答案的線索","短文 閱讀 主要 因為"],
["造句與標點符號","句子要有誰、做什麼，句尾加標點","造句 標點 句號 問號"]],
"數學":[["200 以內的數","百位、十位、個位，位值看清楚","百 十 個位 比較大"],
["二位數加減法","個位對個位、十位對十位，滿十進位","加 減 進位 退位"],
["量長度與比大小","用公分量長度，數字大就比較長","公分 長度 比較長"],
["乘法初步","幾盒、每盒幾個，用乘法最快","乘法 × 盒 每"],
["幾時幾分","長針走一小格是 1 分鐘，一圈 60 分鐘","時 分 鐘 半小時"]],
"英文":[["數字 11–20 與家人","eleven 到 twenty，家人稱謂一起記","eleven twelve mother father family"],
["動物與食物單字","看到圖先唸英文，再想中文意思","cat dog apple banana animal"],
["This is… 句型","介紹東西用 This is a …","This is It is"]],
"生活":[["防震與安全","地震來時趴下、掩護、穩住","地震 安全 防震"],
["光影與泡泡","影子跟著光走，光在哪影子就在反邊","影子 光 泡泡"],
["學校附近與社區","認識學校附近的地方和幫我們的人","社區 附近 鄰里 學校"],
["歲末與節慶","節慶有故事，感謝身邊的人","節慶 過年 感謝 冬天"]]},
3:{
"國語":[["段落大意與閱讀理解","每段找一句重點，合起來就是大意","段落 大意 閱讀 主要"],
["成語與修辭初步","成語想畫面，修辭讓句子更生動","成語 比喻 修辭"],
["記敘文寫作","時間、地點、人物、事情，順序寫清楚","記敘 作文 寫作 順序"]],
"數學":[["一萬以內的數與加減","位值對齊再加減，千位百位看清楚","萬 千 加 減 位"],
["乘法與除法","乘法是連加，除法是平分","乘法 除法 × ÷ 平分"],
["角與面積初步","角看張開大小，面積用方格數","角 直角 面積 方格"],
["分數初步認識","平分成幾份，取其中幾份就是分數","分數 平分 幾分之"]],
"英文":[["教室用品與身體部位","單字配圖像，唸出聲記得牢","book pencil head hand classroom"],
["I like… / I can… 句型","喜歡用 like，會做用 can","I like I can"],
["星期與天氣","星期和天氣是每天都會用的話","Monday sunny rainy weather day"]],
"自然":[["植物的身體","根吸收水、葉子做食物，各有工作","植物 葉 根 莖 花"],
["生活中的力與磁鐵","磁鐵同極相斥、異極相吸","磁鐵 力 推 拉"],
["空氣與水","空氣占空間，水有三種樣子","空氣 水 冰 蒸發"]],
"社會":[["我的家庭與學校","家人互相照顧，班級有共同的約定","家庭 學校 班級 家人"],
["地圖與方位","地圖上北下南，先找圖例再看位置","地圖 方位 北 圖例"],
["家鄉的產業與節慶","家鄉的人做什麼工作、過什麼節","家鄉 產業 節慶"]]},
4:{
"國語":[["記敘文與說明文","記敘寫事情，說明講道理，先分清楚","記敘 說明 段落 主旨"],
["修辭：比喻、擬人","把東西比成別的，或讓它像人一樣","比喻 擬人 修辭 像"],
["查字典與詞語運用","先找部首，再數筆畫，意思就找到","字典 部首 詞語 意思"]],
"數學":[["一億以內的數","萬、億是位值的單位，讀數分段讀","億 萬 位值 讀作"],
["整數乘除與四則運算","先乘除後加減，括號裡面先算","乘法 除法 四則 括號"],
["角度與三角形","三角形三個角加起來是 180 度","角度 三角形 度 直角"],
["小數與分數","小數點對齊，分數分母相同只加分子","小數 分數 小數點"],
["統計圖表","先看圖表標題，再比長條高低","統計 圖表 長條 表"]],
"英文":[["時間與日常作息","幾點做什麼，動詞記得加 s","o'clock gets up goes time"],
["現在進行式初步","正在做的事：be 動詞＋動詞 ing","is playing are reading ing"],
["地點與方位","in、on、under，位置說清楚","in on under next to where"]],
"自然":[["地表與水生生物","地形會慢慢變，水裡的生物適應環境","地表 水生 生物 環境"],
["聲光現象","光直線前進，聲音靠振動傳播","光 聲音 影子 反射"],
["電路與燈泡","電路要通路，燈泡才會亮","電路 燈泡 電池 開關"],
["月亮的變化","月亮形狀每天變一點，約一個月一輪","月亮 月相 農曆"]],
"社會":[["家鄉的自然環境","地形和氣候影響我們的生活","家鄉 地形 氣候 河流"],
["家鄉的住屋與信仰","老房子和廟宇藏著家鄉的故事","住屋 信仰 老街 廟"],
["家鄉的節慶與作息","節慶跟著季節和農作走","節慶 習俗 農曆"]]},
5:{
"國語":[["閱讀推論與主旨判斷","答案要在文中找到證據，不亂猜","推論 主旨 閱讀 證據"],
["議論文與應用文","先講主張，再給理由；格式要正確","議論 主張 理由 應用"],
["成語典故與文言小品","成語有故事，文言先抓關鍵字","成語 文言 典故"]],
"數學":[["因數、倍數與公因數","一對一對找因數，不漏掉","因數 倍數 公因數 公倍數"],
["擴分、約分與通分","分子分母同乘同除，分數大小不變","擴分 約分 通分 分數"],
["異分母分數加減","先通分成分母相同，再加減分子","異分母 分數 通分 加"],
["多邊形、扇形與面積","面積公式先想圖形怎麼剪拼","面積 多邊形 扇形 平行四邊形"],
["整數四則運算","先乘除後加減，分配律讓計算變快","四則 運算 分配 括號"]],
"英文":[["過去式動詞","昨天做的事，動詞變過去式","yesterday went played was"],
["比較級","兩個人比一比，形容詞加 er 再加 than","than taller bigger more"],
["職業與未來計畫","想做的事用 want to be","want to be doctor teacher job"]],
"自然":[["動物世界","動物靠外形和行為適應環境","動物 適應 環境 繁殖"],
["太陽、星星與影子","影子長短和太陽高度有關","太陽 影子 星星 星座"],
["水溶液的酸鹼","用指示劑分酸鹼，溶解有快慢","水溶液 酸 鹼 溶解"],
["燃燒與生鏽","燃燒要空氣，鐵生鏽要水和空氣","燃燒 生鏽 空氣 火"]],
"社會":[["台灣的位置與自然環境","台灣在亞洲東邊，四面環海","台灣 位置 地形 氣候"],
["尋根探源話台灣","原住民族是台灣最早的居民","原住民 歷史 台灣 族群"],
["大航海時代的台灣","荷蘭、西班牙曾來到台灣貿易","荷蘭 大航海 貿易 歷史"]]},
6:{
"國語":[["文言文閱讀","抓關鍵字、對照注釋，意思慢慢通","文言 注釋 意思"],
["閱讀素養：多文本比較","兩篇文章比一比，找相同和不同","比較 文本 閱讀 主旨"],
["書信與畢業作文","格式正確、感情真誠，就是好文章","書信 作文 格式"]],
"數學":[["最大公因數與最小公倍數","短除法一次找齊，不漏不重","最大公因數 最小公倍數 短除"],
["分數與小數除法","除以分數等於乘倒數","分數除法 小數除法 倒數 ÷"],
["比、比值與正比","比值＝前項÷後項，兩量同倍增減","比 比值 比例 前項"],
["圓周長與圓面積","圓周長＝直徑×3.14，面積＝半徑×半徑×3.14","圓周長 圓面積 半徑 直徑"],
["速率、距離與時間","速率＝距離÷時間，單位要一致","速率 距離 時間 時速"]],
"英文":[["未來式與疑問句","將要做的事用 will，問句先想疑問詞","will tomorrow What How"],
["旅遊與方向","問路和指路，左右轉說清楚","turn left right go straight"],
["閱讀理解","先看問題，再回文章找答案","read passage question answer"]],
"自然":[["天氣變化","看雲、風向和氣壓，預測天氣","天氣 颱風 氣壓 雲"],
["水溶液與酸鹼","酸鹼中和，指示劑顏色會變","水溶液 酸 鹼 中和"],
["電磁作用","電流生磁，線圈越多磁力越強","電磁 電磁鐵 線圈 磁"],
["生物與環境","生物互相依存，環境要保護","生物 環境 生態 食物鏈"]],
"社會":[["民主政治的發展","投票、法治、自由，是民主的柱子","民主 投票 法治 憲法"],
["族群文化與社會變遷","尊重不同文化，社會一起進步","族群 文化 社會 變遷"],
["經濟發展與城鄉","產業升級，城鄉互相支援","經濟 產業 城鄉 發展"]]}
};

function unitsOf(g,s){return (MICRO[g]&&MICRO[g][s])||[]}
function gradeNow(){
  var g=(typeof profile!=="undefined"&&profile.grade)||
    (typeof currentGrade!=="undefined"&&currentGrade)||3;
  return Math.min(6,Math.max(1,+g||3));
}
function subjLabel2(s,g){
  return s==="英文"?(g<=2?"英文啟蒙":"英語"):s==="自然"?"自然科學":s;
}
function todayK(){return dayKeyOf(new Date())}

/* ── 完成紀錄與進度碼 ── */
if(!LS.micro||typeof LS.micro!=="object")LS.micro={};
try{
  if(!Object.keys(LS.micro).length&&typeof decodeProgress==="function"){
    var _saved=localStorage.getItem("monster-academy-progress-v1");
    var _d=_saved?decodeProgress(_saved):null;
    if(_d&&_d.micro&&typeof _d.micro==="object")LS.micro=_d.micro;
  }
}catch(e){}
if(typeof encodeProgress==="function"&&typeof decodeProgress==="function"&&
   typeof encodeRawProgress==="function"){
  var _enc=encodeProgress;
  encodeProgress=function(){
    var data=decodeProgress(_enc());
    data.micro=LS.micro;
    return encodeRawProgress(data);
  };
  var _res=restoreProgress;
  restoreProgress=function(code){
    var data=null;try{data=decodeProgress(code)}catch(e){}
    _res(code);
    LS.micro={};
    var m=data&&data.micro;
    if(m&&typeof m==="object"){
      Object.keys(m).slice(0,120).forEach(function(k){
        if(!/^[1-6]\|(國語|數學|英文|生活|自然|社會)\|\d+$/.test(k))return;
        var r=m[k]||{};
        function num(v){var n=Number(v);return isFinite(n)?Math.max(0,Math.round(n)):0}
        LS.micro[k]={day:typeof r.day==="string"?r.day.slice(0,12):"",
          best:Math.min(3,num(r.best)),count:num(r.count)};
      });
    }
    refreshEntries();
  };
}

/* ── 抽題：同單元關鍵字優先，不足用同科題補（難度易→中→難） ── */
function pickQuestions(g,s,unit){
  var rows=(BANK[g]&&BANK[g][s])||[];
  var kws=unit[2].split(/\s+/).filter(Boolean);
  var scored=rows.map(function(r){
    var text=r[0]+" "+(r[3]||""),score=0;
    kws.forEach(function(k){if(k&&text.indexOf(k)>=0)score++});
    return{r:r,score:score};
  });
  var pool=scored.filter(function(x){return x.score>0});
  pool.sort(function(a,b){return b.score-a.score});
  var top=pool.slice(0,Math.max(30,pool.length>>2));
  var seen={},out=[];
  function take(list,wantDiff){
    var cand=shuffle(list.filter(function(x){
      return !seen[x.r[0]]&&(wantDiff==null||(x.r[4]||2)===wantDiff);
    }));
    if(cand.length){seen[cand[0].r[0]]=1;out.push(cand[0].r);return true}
    return false;
  }
  [1,2,3].forEach(function(d){ if(out.length<3) take(top,d); });
  [1,2,3].forEach(function(d){ if(out.length<3) take(pool,d); });
  while(out.length<3&&take(pool,null)){}
  var all=scored.slice();
  [1,2,3].forEach(function(d){ if(out.length<3) take(all,d); });
  while(out.length<3&&take(all,null)){}
  return out.slice(0,3).map(function(r){
    return finalizeBankQ({q:r[0],opts:r[1],ans:r[2],ex:r[3],subj:s,diff:r[4]||2},g);
  });
}

/* ── 彈窗 ── */
var modal=null,body=null,run=null;
function ensureModal(){
  if(modal)return;
  var st=document.createElement("style");
  st.textContent=
    ".micro-hero{text-align:center;padding:6px 0 2px}"+
    ".micro-hero .mh-ic{display:inline-grid;place-items:center;width:84px;height:84px;border-radius:28px;background:#eef7f2}"+
    ".micro-hero .mh-ic svg{width:56px;height:56px}"+
    ".micro-point{font-size:21px;font-weight:900;color:var(--green,#2e8b74);line-height:1.5;margin:12px auto 4px;max-width:22em}"+
    ".micro-steps{text-align:left;max-width:26em;margin:12px auto;padding-left:1.4em;line-height:1.9;font-weight:700}"+
    ".micro-dots{display:flex;gap:8px;justify-content:center;margin:10px 0}"+
    ".micro-dots i{width:12px;height:12px;border-radius:50%;background:#dfe9e4}"+
    ".micro-dots i.on{background:var(--orange,#e8912d)}"+
    ".micro-unit{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:12px 14px;margin:8px 0;"+
    "border:2px solid var(--line,#e5e0d5);border-radius:18px;background:#fff;font-weight:800;font-size:17px;cursor:pointer}"+
    ".micro-unit small{display:block;color:var(--muted,#7a7568);font-weight:700;font-size:14px;margin-top:2px}"+
    ".micro-unit .mu-done{margin-left:auto;color:#2e8b74;font-weight:900;white-space:nowrap}"+
    ".micro-entry{margin-top:10px}"+
    "@media(max-width:560px){.micro-point{font-size:19px}.micro-unit{font-size:16px}}";
  document.head.appendChild(st);
  modal=document.createElement("div");
  modal.className="trial-modal hidden";modal.id="microModal";
  modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");
  modal.setAttribute("aria-label","5 分鐘微課程");
  modal.innerHTML='<div class="trial-card"><div id="microBody"></div></div>';
  document.body.appendChild(modal);
  body=modal.querySelector("#microBody");
  modal.addEventListener("click",function(e){if(e.target===modal)closeModal()});
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&modal&&!modal.classList.contains("hidden"))closeModal();
  });
}
function closeModal(){if(modal)modal.classList.add("hidden");run=null;refreshEntries()}
function dots(step){
  return '<div class="micro-dots" aria-hidden="true">'+
    [0,1,2,3].map(function(i){return '<i class="'+(i<=step?"on":"")+'"></i>'}).join("")+"</div>";
}
function openHome(g,s){
  ensureModal();modal.classList.remove("hidden");
  var units=unitsOf(g,s);
  body.innerHTML='<h3 style="margin-top:0">📚 5 分鐘微課程</h3>'+
    '<p>'+g+' 年級・'+esc(subjLabel2(s,g))+'上學期單元：先看觀念卡，再答 3 題，'+
    '完成拿星星，答錯自動進錯題本。</p>'+
    units.map(function(u,i){
      var rec=LS.micro[g+"|"+s+"|"+i];
      return '<button type="button" class="micro-unit" data-micro-unit="'+i+'">'+
        '<span>'+esc(u[0])+'<small>'+esc(u[1])+'</small></span>'+
        (rec&&rec.count?'<span class="mu-done">✓ 最佳 '+rec.best+'/3</span>':"")+"</button>";
    }).join("")+
    '<div class="trial-actions" style="margin-top:14px">'+
    '<button type="button" class="btn ghost" id="microClose">關閉</button></div>';
  body.querySelectorAll("[data-micro-unit]").forEach(function(b){
    b.onclick=function(){startLesson(g,s,+b.getAttribute("data-micro-unit"))};
  });
  body.querySelector("#microClose").onclick=closeModal;
}
function startLesson(g,s,idx){
  ensureModal();modal.classList.remove("hidden");
  var unit=unitsOf(g,s)[idx];if(!unit)return;
  run={g:g,s:s,idx:idx,unit:unit,qs:pickQuestions(g,s,unit),qi:0,score:0,answered:false};
  var c=(typeof conceptFor==="function")?conceptFor(s,g):null;
  body.innerHTML=dots(0)+
    '<div class="trial-meta">'+g+' 年級・'+esc(subjLabel2(s,g))+'・'+esc(unit[0])+'</div>'+
    '<div class="micro-hero"><span class="mh-ic" aria-hidden="true">'+
    '<svg viewBox="0 0 64 64" focusable="false"><use href="#ic-'+subjIconName(s)+'"/></svg></span>'+
    '<p class="micro-point">'+esc(unit[1])+'</p></div>'+
    (c?'<ol class="micro-steps">'+c.s.map(function(x){return "<li>"+esc(x)+"</li>"}).join("")+"</ol>"+
       '<p>主動回想：遮住上面的重點，在心裡唸一次，再開始答題。</p>':"")+
    '<p style="font-weight:900">看懂了嗎？馬上來答 3 題同單元的題目！</p>'+
    '<div class="trial-actions">'+
    '<button type="button" class="btn solid" id="microGo">開始答 3 題</button>'+
    '<button type="button" class="btn ghost" id="microBack">回單元清單</button></div>';
  body.querySelector("#microGo").onclick=showQ;
  body.querySelector("#microBack").onclick=function(){openHome(g,s)};
  var go=body.querySelector("#microGo");if(go)go.focus();
}
function showQ(){
  if(!run)return;
  if(run.qi>=run.qs.length)return finishLesson();
  run.answered=false;
  var q=run.qs[run.qi];
  body.innerHTML=dots(run.qi+1)+
    '<div class="trial-meta">'+run.g+' 年級・'+esc(subjLabel2(run.s,run.g))+'・'+
    esc(run.unit[0])+'・第 '+(run.qi+1)+' / '+run.qs.length+' 題</div>'+
    '<div class="trial-q">'+esc(q.q)+'</div>'+
    '<div class="trial-opts">'+q.opts.map(function(opt,i){
      return '<button type="button" class="opt" data-micro-opt="'+i+'"><span class="k">'+
        "ABCD"[i]+'</span><span>'+esc(opt)+'</span></button>';
    }).join("")+'</div>'+
    '<div class="trial-fb" id="microFb" role="status"></div>'+
    '<div class="trial-actions"><button type="button" class="btn solid hidden" id="microNext">'+
    (run.qi===run.qs.length-1?"看完成結果":"下一題")+'</button>'+
    '<button type="button" class="btn ghost" id="microQuit">先離開</button></div>';
  body.querySelector("#microQuit").onclick=function(){openHome(run.g,run.s)};
  body.querySelectorAll("[data-micro-opt]").forEach(function(b){
    b.onclick=function(){
      if(run.answered)return;run.answered=true;
      var i=+b.getAttribute("data-micro-opt"),right=i===q.ans;
      if(right)run.score++;
      body.querySelectorAll("[data-micro-opt]").forEach(function(o,j){
        o.disabled=true;
        if(j===q.ans)o.classList.add("right");
        else if(j===i)o.classList.add("wrong");
      });
      if(window.petReact)petReact(right);
      recordAnswer(q,right,"微課程",run.g);
      var fb=body.querySelector("#microFb");
      fb.className="trial-fb show "+(right?"good":"bad");
      fb.innerHTML="<b>"+(right?"答對了，好棒！":"差一點，正確答案是「"+
        esc(q.opts[q.ans])+"」，已收進錯題本。")+"</b> "+esc(q.ex||"");
      var next=body.querySelector("#microNext");
      next.classList.remove("hidden");next.focus();
      next.onclick=function(){run.qi++;showQ()};
    };
  });
}
function finishLesson(){
  var g=run.g,s=run.s,idx=run.idx,score=run.score,total=run.qs.length;
  var key=g+"|"+s+"|"+idx,rec=LS.micro[key]||{day:"",best:0,count:0};
  var firstToday=rec.day!==todayK();
  LS.micro[key]={day:todayK(),best:Math.max(rec.best,score),count:rec.count+1};
  /* 記入精熟度：累計答對／總題數；全對且今天第一次完成該單元才升一級（防刷） */
  if(!LS.mastery||typeof LS.mastery!=="object")LS.mastery={};
  var mk=g+"|"+s,mr=LS.mastery[mk]||{lv:0,due:0,last:0,right:0,total:0};
  mr.right=(mr.right||0)+score;mr.total=(mr.total||0)+total;mr.last=Date.now();
  mr.lv=Math.max(mr.lv||0,1);
  if(score===total&&firstToday)mr.lv=Math.min(3,mr.lv+1);
  LS.mastery[mk]=mr;
  if(typeof recordSession==="function")
    recordSession(g+" 年級"+subjLabel2(s,g)+"微課程・"+run.unit[0],score,total);
  if(window.award){
    if(firstToday)award(15,5,1,"微課程完成");
    else award(5,1,0,"微課程複習");
  }
  if(typeof saveProgressNow==="function")saveProgressNow();
  var lvName=["未學","學習中","熟練","精通"][mr.lv];
  body.innerHTML=dots(3)+
    '<h3 style="margin-top:0">🎉 微課程完成！</h3>'+
    '<p style="font-size:19px;font-weight:900">'+esc(run.unit[0])+'：答對 '+score+' / '+total+' 題</p>'+
    '<p>'+(firstToday?"拿到 15 經驗、5 金幣和 1 顆星 ★":"今天這個單元已經拿過星星了，複習也給經驗值！")+
    '<br>'+esc(subjLabel2(s,g))+'精熟度：'+lvName+'（累計答對 '+mr.right+' / '+mr.total+'）'+
    (score<total?"<br>答錯的題目已進錯題本，明天會再出現複習。":"<br>全部答對，太厲害了！")+"</p>"+
    '<div class="trial-actions">'+
    '<button type="button" class="btn solid" id="microAgain">再選一個單元</button>'+
    '<button type="button" class="btn ghost" id="microDone">完成</button></div>';
  body.querySelector("#microAgain").onclick=function(){openHome(g,s)};
  body.querySelector("#microDone").onclick=closeModal;
  run=null;refreshEntries();
}
window.openMicroLesson=openHome;
window.startMicroLesson=startLesson;
window.todayMicroPick=function(){return todayPick()};
window.microUnits=MICRO;
window.microPickQuestions=pickQuestions;

/* 今天的微課程：依日期輪替科目與單元（每日任務入口用） */
function todayPick(){
  var g=gradeNow(),subs=mixSubjects(g);
  var d=new Date(),dayNum=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
  var s=subs[dayNum%subs.length],units=unitsOf(g,s);
  var idx=units.length?Math.floor(dayNum/subs.length)%units.length:0;
  return{g:g,s:s,idx:idx,unit:units[idx]};
}

/* ── 入口 1：練習區觀念卡下方 ── */
function injectConceptEntry(){
  var card=document.getElementById("conceptCard");if(!card)return;
  if(card.querySelector("[data-micro-entry]"))return;
  var g=(typeof quizGrade!=="undefined"&&quizGrade)||gradeNow();
  var s=(typeof quizSubject!=="undefined"&&quizSubject!=="綜合")?quizSubject:todayPick().s;
  var row=document.createElement("div");row.className="qactions micro-entry";
  var b=document.createElement("button");b.type="button";b.className="btn solid-o";
  b.setAttribute("data-micro-entry","1");
  b.textContent="📚 5 分鐘微課程："+subjLabel2(s,g)+"單元先看再答 3 題";
  b.onclick=function(){openHome(g,s)};
  row.appendChild(b);card.appendChild(row);
}
if(typeof renderConceptCard==="function"){
  var _rcc=renderConceptCard;
  renderConceptCard=function(){var r=_rcc.apply(this,arguments);try{injectConceptEntry()}catch(e){}return r};
}

/* ── 入口 2：各科複習重點（單元頁）每科卡片 ── */
function injectUnitEntries(){
  var grid=document.getElementById("unitGrid");if(!grid)return;
  var g=(typeof unitGrade!=="undefined"&&unitGrade)||gradeNow();
  grid.querySelectorAll(".unit").forEach(function(card){
    if(card.querySelector("[data-micro-unit-entry]"))return;
    var h=card.querySelector("h4");if(!h)return;
    var label=h.textContent.trim();
    var s=label.indexOf("英文")===0||label.indexOf("英語")===0?"英文":
          label.indexOf("自然")===0?"自然":label;
    if(!unitsOf(g,s).length)return;
    var b=document.createElement("button");b.type="button";b.className="btn solid-o micro-entry";
    b.setAttribute("data-micro-unit-entry",s);
    b.textContent="📚 微課程（看觀念＋答 3 題）";
    b.onclick=function(){openHome(g,s)};
    card.appendChild(b);
  });
}
if(typeof setUnitGrade==="function"){
  var _sug=setUnitGrade;
  setUnitGrade=function(){var r=_sug.apply(this,arguments);try{injectUnitEntries()}catch(e){}return r};
}

/* ── 入口 3：每日任務對話泡泡（39 號檔會重繪，用 MutationObserver 補按鈕） ── */
function injectMissionEntry(){return; /* 對話泡泡已移除，入口在右下怪獸選單（69 號檔） */
  var sec=document.getElementById("todayMission");if(!sec||sec.hidden)return;
  if(sec.querySelector("[data-micro-mission]"))return;
  var go=sec.querySelector("[data-mission]");if(!go)return;
  var pick=todayPick();if(!pick.unit)return;
  var b=document.createElement("button");b.type="button";
  b.className="mp-go";b.setAttribute("data-micro-mission","1");
  b.style.marginTop="8px";
  b.textContent="📚 今日微課程："+subjLabel2(pick.s,pick.g)+"・"+pick.unit[0];
  b.onclick=function(){startLesson(pick.g,pick.s,pick.idx)};
  go.parentNode.insertBefore(b,go.nextSibling);
}
function refreshEntries(){
  try{injectConceptEntry()}catch(e){}
  try{injectUnitEntries()}catch(e){}
  try{injectMissionEntry()}catch(e){}
}
var missionSec=document.getElementById("todayMission");
if(missionSec&&typeof MutationObserver!=="undefined"){
  new MutationObserver(function(){injectMissionEntry()})
    .observe(missionSec,{childList:true,attributes:true,attributeFilter:["hidden"]});
}
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",refreshEntries);
else refreshEntries();
})();
