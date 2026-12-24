"use strict";
/* 功能圖示小工具：每個標題／按鈕用自己的圖示本體 */
function iconSVG(name,cls){return '<span class="'+(cls||"btn-ic")+'" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false"><use href="#ic-'+name+'"/></svg></span>'}
function subjIconName(s){
  if(s.indexOf("國語")===0)return "subj-chinese";
  if(s.indexOf("數學")===0)return "subj-math";
  if(s.indexOf("英文")===0||s.indexOf("英語")===0)return "subj-english";
  if(s.indexOf("生活")===0)return "subj-life";
  if(s.indexOf("自然")===0)return "subj-science";
  if(s.indexOf("社會")===0)return "subj-social";
  return "subj-mix";
}
/* ═══════════ 資料：年級重點 ═══════════ */
var GRADES = {
1:{stage:"低年級 · 打基礎",color:"#c85a32",
  points:["注音拼讀與簡單國字","10–20 以內加減法","認識形狀、長短與整點半點","生活常識與身體保健"],
  units:{"國語":["注音符號與四聲、輕聲","拼讀練習與短句朗讀","基本筆順與常用字"],"數學":["數到 100、位值概念","20 以內加減法","認識形狀與長短比較","整點與半點"],"英文啟蒙（校訂課程）":["字母 A–Z 認讀","顏色、數字 1–10","打招呼用語"],"生活":["我的身體與健康習慣","校園安全與禮貌","四季、天氣與校園植物觀察"]}},
2:{stage:"低年級 · 打基礎",color:"#2e8b74",
  points:["國字詞語與短文閱讀","100 以內加減、乘法初步","時間、金錢與長度（公分）","植物生長與社區生活"],
  units:{"國語":["常用字詞與部首初步","短文閱讀理解","造句與標點符號"],"數學":["100 以內加減法","九九乘法表（乘法初步）","認識錢幣與購物","時間與長度測量（公分）"],"英文啟蒙（校訂課程）":["數字 11–20、家人稱謂","動物與食物單字","This is… 句型"],"生活":["植物的生長","社區與鄰里","垃圾分類與回收"]}},
3:{stage:"中年級 · 開始分科",color:"#7c6bb3",
  points:["閱讀理解與段落大意","乘除法與分數初步","自然社會入門：植物、磁鐵、家鄉地圖","英語基礎單字與句型"],
  units:{"國語":["段落大意與閱讀理解","成語與修辭初步","作文：記敘文練習"],"數學":["一萬以內的數與加減","乘法與除法","分數的初步認識","角、周界、時間與重量"],"英語":["教室用品、身體部位","I like… / I can… 句型","星期與天氣"],"自然科學":["植物的身體","動物的生活","磁鐵的特性"],"社會":["家鄉的地圖與方位","家鄉的產業","節慶與習俗"]}},
4:{stage:"中年級 · 開始分科",color:"#4a86b8",
  points:["段落理解與記敘、說明寫作","兩位數乘除、面積周長與小數","自然社會概念：電路、月亮、台灣地理","英語日常對話"],
  units:{"國語":["記敘文與說明文寫作","修辭：比喻、擬人","查字典與詞語運用"],"數學":["兩位數乘除與四則運算","面積、周長與角度","小數與同分母分數加減","統計圖表"],"英語":["時間、日常作息","現在進行式初步","地點與方位介系詞"],"自然科學":["電路與燈泡","月亮的變化","昆蟲的一生"],"社會":["台灣的位置與地形","家鄉的人口與交通","傳統節慶與文化"]}},
5:{stage:"高年級 · 銜接國中",color:"#3d8a5f",
  points:["成語修辭與長文閱讀推論","異分母分數、小數乘除與體積","自然實驗概念：太陽、溶液、力","社會地理歷史與英語文法句型"],
  units:{"國語":["閱讀推論與主旨判斷","議論文與應用文","成語典故與文言小品"],"數學":["因數、倍數與質數","異分母分數加減","小數乘除與百分率","面積、體積與容積"],"英語":["過去式動詞","比較級","職業與未來計畫"],"自然科學":["太陽、星星與影子","水溶液的酸鹼","力與運動、聲音的傳播"],"社會":["台灣的歷史發展","原住民族文化","民主與法治初步"]}},
6:{stage:"高年級 · 銜接國中",color:"#c25e7e",
  points:["綜合閱讀、寫作與邏輯推理","比與比例、速率與圓","自然社會綜合應用：電磁、地球、公民","英語閱讀理解"],
  units:{"國語":["文言文閱讀","閱讀素養：多文本比較","畢業作文與書信"],"數學":["比、比值與正比","圓周長與圓面積","速率、距離與時間","未知數與等量公理初步"],"英語":["未來式、疑問句型","旅遊與方向","國中銜接單字"],"自然科學":["天氣變化與地球運動","電磁鐵與發電","生物與環境、遺傳概念"],"社會":["世界地理與文化","公民權利與義務","經濟與消費"]}}
};
function subjectsOf(g){ return g<=2 ? ["國語","數學","英文","生活"] : ["國語","數學","英文","自然","社會"]; }
/* 混科出題用（綜合、今日任務、加分回合、試玩、微課程）：1–2 年級不混英文，想練英文再自己選科目（2026-12-25；課綱英語文從 3 年級開始） */
function mixSubjects(g){ return g<=2 ? subjectsOf(g).filter(function(s){return s!=="英文"}) : subjectsOf(g); }


/* ═══════════ 逐年級難度設定（108 課綱通用進度）═══════════
   opts 選項數 · quiz 科目練習題數 · stage 闖關每關題數 · daily 每日題數
   timed 計時挑戰秒數 · speed 速算秒數 · hint 提示方式 auto自動/button按鈕/none無
   ws 學習單數學題數 · stars 計時/速算三星與二星門檻 */
var GRADE_DIFF={
1:{focus:"注音拼讀・簡單國字・20 以內加減・生活常識",opts:3,quizMath:8,quizMixed:8,quizSubj:8,
   stage:4,daily:5,timed:90,speed:90,hint:"auto",ws:12,timedStars:[10,6],speedStars:[12,7]},
2:{focus:"國字詞語・100 以內加減・乘法初步・時間金錢",opts:3,quizMath:9,quizMixed:9,quizSubj:9,
   stage:5,daily:6,timed:80,speed:75,hint:"button",ws:15,timedStars:[12,7],speedStars:[14,8]},
3:{focus:"閱讀理解・乘除與分數初步・自然社會入門・英語基礎句型",opts:4,quizMath:10,quizMixed:10,quizSubj:10,
   stage:5,daily:8,timed:70,speed:70,hint:"button",ws:20,timedStars:[13,8],speedStars:[16,10]},
4:{focus:"段落理解・兩位數乘除／面積周長／小數・英語日常對話",opts:4,quizMath:12,quizMixed:12,quizSubj:12,
   stage:6,daily:8,timed:60,speed:60,hint:"button",ws:20,timedStars:[13,8],speedStars:[14,8]},
5:{focus:"成語修辭與長文・異分母分數／小數乘除／體積・自然實驗・英語文法",opts:4,quizMath:13,quizMixed:13,quizSubj:13,
   stage:6,daily:10,timed:55,speed:55,hint:"none",ws:20,timedStars:[12,7],speedStars:[13,8]},
6:{focus:"綜合閱讀寫作邏輯・比與比例／速率／圓・綜合應用・英語閱讀",opts:4,quizMath:15,quizMixed:15,quizSubj:15,
   stage:8,daily:10,timed:50,speed:50,hint:"none",ws:24,timedStars:[11,6],speedStars:[11,7]}
};
function diffOf(g){return GRADE_DIFF[g]||GRADE_DIFF[3]}

window.__recentQ=[];
try{var __rq=JSON.parse(localStorage.getItem("ma-recent-q")||"[]");
if(Array.isArray(__rq))window.__recentQ=__rq.slice(-120);}catch(e){}
/* 自適應難度：1 易／2 中／3 難；連對 3 題升一級、答錯降一級（recordAnswer 更新） */
window.__adapt={level:2,streak:0};
try{var __ad=JSON.parse(localStorage.getItem("ma-adapt")||"null");
if(__ad&&__ad.level>=1&&__ad.level<=3)window.__adapt.level=__ad.level;}catch(e){}
function adaptSave(){try{localStorage.setItem("ma-adapt",
JSON.stringify({level:window.__adapt.level}))}catch(e){}}
function qDiffOf(q){var d=Array.isArray(q)?q[4]:q&&q.diff;
return d>=1&&d<=3?d:2}
function recentQHas(text){return window.__recentQ.indexOf(text)>=0}
function recentRightPenalty(text){
var list=window.__recentRightQ||[],now=Date.now();
for(var i=list.length-1;i>=0;i--){
if(list[i]&&list[i].q===text){
var age=now-(list[i].t||0);
return age<3*86400000?100:age<7*86400000?40:age<14*86400000?15:0;}}
return 0;}
function preferFresh(list){
var lv=window.__adapt?window.__adapt.level:2;
return list.slice().sort(function(a,b){
var sa=recentRightPenalty(a.q||a[0])+(recentQHas(a.q||a[0])?10:0)+Math.abs(qDiffOf(a)-lv)*3;
var sb=recentRightPenalty(b.q||b[0])+(recentQHas(b.q||b[0])?10:0)+Math.abs(qDiffOf(b)-lv)*3;
return sa-sb;});
}


/* ═══════════ 題庫依年級分檔（2026-12-21）═══════════
   全題庫 50,000 題拆成 js/bank-g1.js … bank-g6.js，開站只載孩子年級那一檔，
   換年級才動態載入該年級（載過就留在記憶體）。題數 manifest 在下方，
   家長後台題數表與總題數不需載入全部年級也正確。
   新增題目：直接把題目加進對應年級檔的科目陣列（格式 [題目,[選項],正解索引,解析,難度]），
   再跑 node tools/split-bank.mjs 更新 manifest 與版號。 */
/*BANK_MANIFEST_START*/
window.BANK_COUNTS={"1":{"國語":1837,"英文":1833,"生活":1835,"數學":1816},"2":{"國語":1839,"英文":1832,"生活":1835,"數學":1824},"3":{"國語":1775,"英文":1765,"自然":1756,"社會":1767,"數學":1763},"4":{"國語":1775,"英文":1763,"自然":1767,"社會":1755,"數學":1758},"5":{"國語":1781,"英文":1761,"自然":1762,"社會":1762,"數學":1743},"6":{"國語":1777,"英文":1767,"自然":1764,"社會":1760,"數學":1760}};
window.__bankTotal=49932;
window.__bankByDiff={"1":14617,"2":22202,"3":13113};
/*BANK_MANIFEST_END*/
var BANK={};
for(var __bg=1;__bg<=6;__bg++){BANK[__bg]={};subjectsOf(__bg).forEach(function(s){BANK[__bg][s]=[]})}
window.__bankLoadedGrades={};
window.__bankLoadingGrades={};
window.__bankVer=(function(){try{var cs=document.currentScript;var m=cs&&cs.src&&cs.src.match(/[?&]v=([^&]+)/);return m?m[1]:""}catch(e){return ""}})();
window.__registerBankGrade=function(g,data){
  g=+g;if(!(g>=1&&g<=6)||!data)return;
  BANK[g]=data;
  subjectsOf(g).forEach(function(s){if(!Array.isArray(BANK[g][s]))BANK[g][s]=[]});
  window.__bankLoadedGrades[g]=true;
  delete window.__bankLoadingGrades[g];
  if(g===window.__bankInitialGrade)window.__bankExtraLoaded=true;
  try{if(typeof renderBankMatrix==="function")renderBankMatrix()}catch(e){}
  try{window.dispatchEvent(new CustomEvent("ma-bank-grade",{detail:{grade:g}}))}catch(e){}
  try{window.dispatchEvent(new Event("ma-bank-ready"))}catch(e){}
};
window.bankGradeReady=function(g){return !!window.__bankLoadedGrades[+g]};
window.ensureBankGrade=function(g){
  g=+g;if(!(g>=1&&g<=6))g=3;
  if(window.__bankLoadedGrades[g])return Promise.resolve(g);
  if(window.__bankLoadingGrades[g])return window.__bankLoadingGrades[g];
  window.__bankLoadingGrades[g]=new Promise(function(resolve,reject){
    var s=document.createElement("script");
    s.src="js/bank-g"+g+".js"+(window.__bankVer?"?v="+window.__bankVer:"");
    s.onload=function(){
      if(window.__bankLoadedGrades[g])resolve(g);
      else{delete window.__bankLoadingGrades[g];reject(new Error("bank-g"+g+" 沒有註冊"))}
    };
    s.onerror=function(){delete window.__bankLoadingGrades[g];s.remove();reject(new Error("bank-g"+g+" 載入失敗"))};
    document.head.appendChild(s);
  });
  return window.__bankLoadingGrades[g];
};
/* 數學題型辨識：去掉數字與空白（換情境題目在分檔產生時已是成品題幹） */
window.__mathKind={};
function mathPattern(t){return String(t||"").replace(/(★\s*)+/g,"★").replace(/[0-9.]+/g,"#").replace(/\s+/g,"")}
function mathKindOf(t){return window.__mathKind[t]||mathPattern(t)}
function _gcd(x,y){while(y){var t=x%y;x=y;y=t}return x} /* 02 號檔 makeMath 用，舊題庫檔搬移時漏掉（2026-12-21 sweep 抓到） */

/* 聽力詞彙庫資料（原題庫詞語表，保留給聽力出題用） */
var BANK_PLUS_ZH={"1": "朋友|一起玩、互相幫助的人;學校|學習和上課的地方;勇敢|不害怕、敢去做;快樂|心裡很高興;乾淨|沒有灰塵和垃圾;漂亮|看起來很好看;仔細|很小心、不馬虎;幫助|替別人出力;分享|把東西分給別人一起用;禮貌|對人有禮、懂規矩;排隊|一個接一個站好等候;洗手|用水和肥皂清潔雙手;閱讀|看書、讀文章;畫畫|用筆畫出圖案;唱歌|用聲音唱出歌曲;跑步|快速地向前跑;睡覺|閉上眼睛休息;吃飯|吃食物填飽肚子;回家|回到自己住的地方;早安|早上見面打招呼的話", "2": "專心|注意力集中不分心;努力|用心去做、不偷懶;誠實|說真話、不騙人;合作|大家一起完成事情;觀察|仔細看並注意變化;整理|把東西收好放整齊;保護|照顧不讓受傷害;節約|不浪費、省著用;健康|身體強壯沒有生病;安全|沒有危險;溫暖|讓人覺得暖和舒服;明亮|光線充足、看得清楚;安靜|沒有吵鬧聲音;熱鬧|人多又充滿聲音;慢慢|速度不快;飛快|速度非常快;故事|講述事情的內容;問題|需要回答或解決的事;答案|對問題的回覆;方法|做事情的辦法", "3": "堅持|不放棄一直做下去;勇氣|面對困難不退縮的力量;智慧|聰明判斷事情的能力;好奇|想知道新事物;探索|去尋找和研究;發現|找到以前不知道的事;解釋|說明讓人明白;比較|看兩樣東西相同和不同;分類|依種類分開整理;順序|事情先後的次序;原因|事情發生的理由;結果|事情最後的情形;計畫|事先安排要做的事;目標|想要達到的目的;練習|反覆做讓自己更熟練;進步|比以前更好;失敗|沒有成功;成功|達成目標;耐心|不急躁慢慢等待;負責|把自己該做的事做好", "4": "迫不及待|急著想做、等不及;井然有序|整齊有秩序;全神貫注|精神完全集中;興高采烈|非常高興興奮;小心翼翼|非常謹慎小心;津津有味|吃得或看得很有興趣;恍然大悟|忽然完全明白;垂頭喪氣|失望、沒有精神;得意洋洋|非常得意自滿;依依不捨|捨不得離開;千方百計|想盡各種方法;日積月累|長時間慢慢累積;循序漸進|按照步驟慢慢前進;一絲不苟|做事非常認真仔細;廢寢忘食|專心到忘記吃飯睡覺;堅持不懈|一直努力不放鬆;寬容|能原諒和包容別人;謙虛|不自誇、願意學習;勤奮|努力不懶惰;創造|做出新的東西或想法", "5": "鍥而不捨|堅持到底不放棄;三心二意|不專心、拿不定主意;半途而廢|事情做一半就放棄;畫蛇添足|多做不必要的事;亡羊補牢|出錯後及時補救;守株待兔|不努力只等好運;掩耳盜鈴|自己騙自己;自相矛盾|說法前後不一致;井底之蛙|見識狹小的人;對牛彈琴|對不懂的人講道理是白費;雪中送炭|在別人困難時幫助他;錦上添花|好上加好;雪上加霜|困難上再加困難;雨後春筍|新事物大量出現;蒸蒸日上|一天比一天興旺;川流不息|來往不斷像流水;滔滔不絕|話說個不停;目不轉睛|眼睛盯著不移開;聚精會神|精神高度集中;深思熟慮|仔細深入思考", "6": "溫故知新|複習舊知識得到新體會;不亦樂乎|不也是很快樂嗎;三人行必有我師|別人身上有值得學習之處;己所不欲勿施於人|自己不想要的不要加給別人;見賢思齊|看到好榜樣想向他學習;學海無涯|知識像海一樣沒有邊際;逆水行舟|不努力就會退步;破釜沉舟|下定決心不退縮;胸有成竹|做事前已有把握;運籌帷幄|在後方策劃指揮;捨本逐末|忽略根本、追求枝節;本末倒置|把主要和次要弄反;標新立異|故意提出新奇主張引人注意;推陳出新|去掉舊的、創造新的;日新月異|進步變化很快;突飛猛進|進步非常快速;承先啟後|繼承前人、開啟後來;發揚光大|使好的傳統更興盛;任重道遠|責任重大、路途遙遠;刻舟求劍|不懂變通、死守舊方法"};
var BANK_PLUS_EN={"1": "cat|貓;dog|狗;bird|鳥;fish|魚;sun|太陽;moon|月亮;star|星星;water|水;milk|牛奶;egg|蛋;cake|蛋糕;ball|球;car|車子;bus|公車;tree|樹;flower|花;book|書;pen|筆;bag|書包;school|學校", "2": "mother|媽媽;father|爸爸;sister|姊妹;brother|兄弟;friend|朋友;teacher|老師;student|學生;pencil|鉛筆;ruler|尺;eraser|橡皮擦;desk|桌子;chair|椅子;apple|蘋果;banana|香蕉;orange|柳橙;grape|葡萄;elephant|大象;monkey|猴子;tiger|老虎;lion|獅子", "3": "library|圖書館;breakfast|早餐;lunch|午餐;dinner|晚餐;weather|天氣;sunny|晴朗的;rainy|下雨的;cloudy|多雲的;windy|有風的;Monday|星期一;Tuesday|星期二;Wednesday|星期三;Thursday|星期四;Friday|星期五;Saturday|星期六;Sunday|星期日;happy|快樂的;hungry|肚子餓的;thirsty|口渴的;tired|疲倦的", "4": "subject|科目;Chinese|國語;math|數學;English|英文;science|自然科學;music|音樂;art|美術;usually|通常;always|總是;sometimes|有時;never|從不;because|因為;together|一起;delicious|美味的;homework|家庭作業;classroom|教室;playground|操場;hospital|醫院;station|車站;market|市場", "5": "yesterday|昨天;tomorrow|明天;future|未來;doctor|醫生;nurse|護理師;farmer|農夫;singer|歌手;dancer|舞者;writer|作家;famous|有名的;important|重要的;exercise|運動;visit|拜訪;travel|旅行;country|國家;city|城市;village|鄉村;mountain|山;river|河流;ocean|海洋", "6": "airport|機場;passport|護照;ticket|票;luggage|行李;hotel|旅館;museum|博物館;theater|劇院;expensive|昂貴的;cheap|便宜的;healthy|健康的;graduate|畢業;remember|記得;forget|忘記;different|不同的;same|相同的;culture|文化;language|語言;direction|方向;straight|直的;turn|轉彎"};
var BANK_V2_ZH={
"1":"太陽|白天在天空發光發熱的天體;月亮|夜晚在天空出現的天體;雨傘|下雨時遮雨的工具;書包|上學裝書本的袋子;鉛筆|用來寫字畫畫的筆;整齊|東西排得有秩序不凌亂;認真|專心用心做事情;溫暖|天氣不冷、暖暖的感覺;節省|不浪費東西;好奇|想知道新奇的事",
"2":"幸福|心裡感到快樂滿足;善良|心地好、願意幫助別人;禮讓|把機會先讓給別人;守時|準時不遲到;負責|把該做的事做好;環保|保護環境不污染;專注|精神集中在一件事上;思考|動腦筋想事情;表達|把想法說出來或寫出來;欣賞|喜歡並讚美美好的事物",
"3":"探險|到不熟悉的地方探索;發明|創造出新的東西;想像|在腦中想出畫面;判斷|分辨對錯好壞;推測|根據線索猜想;證據|證明事情的資料或線索;影響|對別人或事情產生作用;習慣|常常這樣做而變成自然;態度|對事情的想法和做法;成就|努力完成後得到的成果",
"4":"眉開眼笑|非常高興的樣子;和藹可親|態度溫和容易親近;栩栩如生|形容畫得像真的一樣;無微不至|照顧非常周到細心;專心致志|精神完全集中;臨危不亂|遇到危險仍很鎮定;精益求精|好還要更好;持之以恆|長久堅持下去;見義勇為|看到正義的事勇敢去做;飲水思源|不忘記恩惠的來源",
"5":"一目十行|看書速度非常快;出口成章|說話或寫文章很有條理;博學多聞|知識豐富見識廣;融會貫通|把知識完全理解並活用;舉一反三|從一件事推知其他事;觸類旁通|掌握一類知識推知其他;學以致用|把學到的用在生活中;實事求是|依照事實求真理;集思廣益|集中大家智慧得到更好方法;夜以繼日|日夜不停地努力",
"6":"高瞻遠矚|眼光遠大看得長遠;深謀遠慮|計畫周密考慮長遠;未雨綢繆|事先做好準備;防微杜漸|在小問題時就防止擴大;居安思危|平安時想到可能的危險;物極必反|事物發展到極點會反轉;相輔相成|互相配合互相幫助;截長補短|取長處補短處;推己及人|用自己的心推想別人;革故鼎新|去掉舊的、建立新的"};
var BANK_V2_EN={
"1":"red|紅色;blue|藍色;one|一;two|二;hand|手;eye|眼睛;nose|鼻子;mouth|嘴巴;run|跑;jump|跳",
"2":"morning|早晨;night|夜晚;rain|雨;snow|雪;house|房子;door|門;window|窗戶;table|桌子;garden|花園;park|公園",
"3":"season|季節;spring|春天;summer|夏天;autumn|秋天;winter|冬天;animal|動物;rabbit|兔子;turtle|烏龜;butterfly|蝴蝶;rainbow|彩虹",
"4":"bridge|橋;beach|海邊;forest|森林;island|島嶼;cook|廚師;driver|司機;police|警察;firefighter|消防員;picnic|野餐;camping|露營",
"5":"history|歷史;geography|地理;festival|節慶;holiday|假日;birthday|生日;present|禮物;surprise|驚喜;practice|練習;challenge|挑戰;brave|勇敢的",
"6":"environment|環境;pollution|污染;recycle|回收;energy|能源;technology|科技;computer|電腦;internet|網路;experiment|實驗;discover|發現;protect|保護"};
var BANK_V3_ZH={
"1":"花朵|植物開的花;樹木|高大的植物;河水|河流裡的水;山坡|山傾斜的地方;雲朵|天空中的雲;風車|靠風轉動的玩具或裝置;玩具|小朋友玩的東西;餅乾|烤製的小點心;牛奶|牛產的白色飲品;雞蛋|母雞生的蛋",
"2":"禮物|送給別人的東西;季節|一年分成的春夏秋冬;春天|天氣變暖、百花開的季節;夏天|天氣炎熱的季節;秋天|天氣轉涼、樹葉變黃的季節;冬天|天氣寒冷的季節;鄰居|住在附近的人;市場|買賣東西的地方;公園|大家散步玩耍的公共場所;教室|上課學習的房間",
"3":"資料|用來參考的資訊;訊息|傳達的消息;環境|周圍的自然與生活條件;資源|可以利用的物資或條件;文化|一個地方的生活方式與習俗;歷史|過去發生的事情;地理|研究地形與地方位置的學問;實驗|動手操作來驗證想法;紀錄|把事情寫下來保存;討論|大家一起交換意見",
"4":"井井有條|整齊有秩序;欣欣向榮|生機蓬勃、發展很好;鳥語花香|形容春天景色美好;山明水秀|山水景色優美;風和日麗|天氣晴朗溫和;雨過天晴|雨停了天氣放晴;七上八下|心裡慌亂不安;左顧右盼|向左右兩邊看;東張西望|到處張望;歡天喜地|非常高興",
"5":"孜孜不倦|勤奮努力不疲倦;按部就班|依照步驟順序進行;腳踏實地|做事踏實不浮誇;力爭上游|努力爭取進步;奮發圖強|振作精神努力向上;自強不息|自己努力不停歇;厚積薄發|累積深厚才發揮出來;滴水穿石|堅持不懈終能成功;繩鋸木斷|力量雖小堅持也能成功;愚公移山|比喻堅持不懈完成難事",
"6":"審時度勢|觀察時機衡量情勢;量力而行|依自己的能力做事;見機行事|看準時機採取行動;當機立斷|把握時機果斷決定;遠見卓識|眼光遠大見識高明;博古通今|通曉古今知識;學貫中西|學問貫通中國與西方;洞若觀火|看得非常清楚明白;明察秋毫|觀察細微非常敏銳;一目了然|一眼就看得很清楚"};
var BANK_V3_EN={
"1":"pig|豬;cow|牛;duck|鴨子;frog|青蛙;bear|熊;hen|母雞;bee|蜜蜂;ant|螞蟻;fox|狐狸;owl|貓頭鷹",
"2":"kitchen|廚房;bedroom|臥室;bathroom|浴室;sofa|沙發;clock|時鐘;phone|電話;key|鑰匙;box|盒子;cup|杯子;hat|帽子",
"3":"giraffe|長頸鹿;zebra|斑馬;panda|熊貓;koala|無尾熊;shark|鯊魚;whale|鯨魚;snake|蛇;horse|馬;sheep|綿羊;goat|山羊",
"4":"baker|麵包師傅;pilot|飛行員;sailor|水手;actor|演員;artist|藝術家;player|選手;runner|跑者;swimmer|游泳選手;reader|讀者;leader|領導者",
"5":"careful|小心的;quiet|安靜的;loud|大聲的;quick|快速的;slow|緩慢的;strong|強壯的;weak|虛弱的;bright|明亮的;dark|黑暗的;clean|乾淨的",
"6":"decision|決定;opinion|意見;advantage|優點、優勢;disadvantage|缺點、劣勢;opportunity|機會;experience|經驗;knowledge|知識;education|教育;communication|溝通;cooperation|合作"};
var BANK_V4_ZH={
"1":"蝴蝶|有美麗翅膀會飛的昆蟲;小貓|會喵喵叫的小動物;毛巾|擦乾身體用的布;牙刷|刷牙用的工具;椅子|用來坐的家具;窗戶|讓光線和空氣進來的開口;草地|長滿小草的地方;星星|夜空中一閃一閃的光點;彩虹|雨後天空出現的彩色圓弧;手套|戴在手上保暖的東西",
"2":"圖書館|借書看書的地方;郵局|寄信寄包裹的地方;醫院|看病治療的地方;車站|上車和下車的地方;森林|長滿許多樹木的地方;沙灘|海邊鋪滿沙子的地方;農夫|種田種菜的人;廚師|在廚房做菜的人;微笑|嘴角上揚的開心表情;感謝|對別人的幫忙表達謝意",
"3":"細心|做事仔細不馬虎;粗心|做事不仔細容易出錯;堅強|遇到困難不輕易倒下;誠懇|真心實意;珍惜|愛護不浪費;尊重|重視並有禮貌地對待別人;體貼|細心照顧別人的感受;謙讓|謙虛地讓給別人;樂觀|凡事往好的方面想;熱心|樂意幫助別人",
"4":"一心一意|專心只想著一件事;三言兩語|很少的幾句話;五顏六色|顏色很多很豐富;手忙腳亂|做事慌張沒有條理;半信半疑|有點相信又有點懷疑;自言自語|自己對自己說話;有說有笑|又說話又笑，很開心;一模一樣|完全相同;不知不覺|沒有察覺到;大同小異|大部分相同，小部分不同",
"5":"一鳴驚人|平時不出聲，一做就有驚人成績;不恥下問|不以向別人請教為羞恥;有條不紊|做事有條理不混亂;精打細算|仔細計算不浪費;迎刃而解|問題順利解決;名列前茅|名次排在前面;青出於藍|學生勝過老師;同舟共濟|同心協力度過困難;再接再厲|繼續努力更加奮發;異口同聲|大家說的話都一樣",
"6":"開源節流|增加收入、節省支出;因材施教|依學生的特點來教導;實至名歸|有真實成就，名聲自然跟著來;從善如流|樂意接受好的意見;循循善誘|有步驟地耐心引導;觸景生情|看到景物引起感情;相得益彰|互相配合使優點更突出;鑑往知來|參考過去推知未來;不屈不撓|意志堅強，不向困難屈服;精誠團結|真心誠意地團結在一起"};
var BANK_V4_EN={
"1":"green|綠色;yellow|黃色;black|黑色;white|白色;three|三;four|四;five|五;ear|耳朵;foot|腳;arm|手臂",
"2":"grandma|奶奶;grandpa|爺爺;baby|嬰兒;bread|麵包;rice|米飯;juice|果汁;candy|糖果;bed|床;lamp|檯燈;mouse|老鼠",
"3":"head|頭;shoulder|肩膀;knee|膝蓋;finger|手指;notebook|筆記本;crayon|蠟筆;scissors|剪刀;glue|膠水;snowy|下雪的;hot|熱的",
"4":"bakery|麵包店;bookstore|書店;post office|郵局;zoo|動物園;supermarket|超級市場;restaurant|餐廳;often|經常;brush|刷;wash|洗;sleep|睡覺",
"5":"engineer|工程師;scientist|科學家;dentist|牙醫;desert|沙漠;lake|湖;valley|山谷;weekend|週末;vacation|假期;dangerous|危險的;interesting|有趣的",
"6":"volunteer|志工;habit|習慣;goal|目標;success|成功;failure|失敗;responsibility|責任;solution|解決方法;government|政府;population|人口;electricity|電"};

/* ═══════════ 字卡資料 [正面, 正面小字, 背面, 背面小字] ═══════════ */
var FLASH = {
1:{chinese:[["日","ㄖˋ","太陽","日出、日光"],["月","ㄩㄝˋ","月亮","月亮、月餅"],["山","ㄕㄢ","高山","大山、山坡"],["水","ㄕㄨㄟˇ","喝水","水果、河水"],["火","ㄏㄨㄛˇ","火車","大火、火山"],["木","ㄇㄨˋ","樹木","木頭、木瓜"],["人","ㄖㄣˊ","人們","大人、好人"],["口","ㄎㄡˇ","口渴","人口、門口"]],
   english:[["cat","/kæt/","貓","a cat 一隻貓"],["dog","/dɔɡ/","狗","a dog 一隻狗"],["apple","/ˈæp.əl/","蘋果","an apple 一顆蘋果"],["red","/red/","紅色","a red pen 紅筆"],["one","/wʌn/","一","one, two, three"],["book","/bʊk/","書","a book 一本書"],["sun","/sʌn/","太陽","the sun 太陽"],["egg","/eɡ/","蛋","an egg 一顆蛋"]]},
2:{chinese:[["春","ㄔㄨㄣ","春天","春風、春雨"],["秋","ㄑㄧㄡ","秋天","秋風、秋葉"],["朋","ㄆㄥˊ","朋友","朋 友 友"],["學","ㄒㄩㄝˊ","學習","學校、學生"],["校","ㄒㄧㄠˋ","學校","校園、校長"],["快","ㄎㄨㄞˋ","快樂","快速、快跑"],["樂","ㄌㄜˋ","快樂","音樂（ㄩㄝˋ）"],["園","ㄩㄢˊ","花園","公園、校園"]],
   english:[["mother","/ˈmʌð.ər/","媽媽","my mother 我的媽媽"],["father","/ˈfɑː.ðər/","爸爸","my father 我的爸爸"],["banana","/bəˈnɑː.nə/","香蕉","a banana 一根香蕉"],["fifteen","/ˌfɪfˈtiːn/","十五","fifteen books"],["elephant","/ˈel.ɪ.fənt/","大象","a big elephant"],["blue","/bluː/","藍色","the blue sky"],["fish","/fɪʃ/","魚","a fish 一條魚"],["milk","/mɪlk/","牛奶","drink milk 喝牛奶"]]},
3:{chinese:[["專","ㄓㄨㄢ","專心","專心致志"],["注","ㄓㄨˋ","注意","專注、注音"],["植","ㄓˊ","植物","植樹、種植"],["磁","ㄘˊ","磁鐵","磁力、磁場"],["鄉","ㄒㄧㄤ","家鄉","故鄉、鄉村"],["圖","ㄊㄨˊ","地圖","圖書、圖片"],["成","ㄔㄥˊ","成語","成功、完成"],["語","ㄩˇ","語文","語言、成語"]],
   english:[["pencil","/ˈpen.səl/","鉛筆","a pencil 一枝鉛筆"],["Wednesday","/ˈwenz.deɪ/","星期三","on Wednesday"],["weather","/ˈweð.ər/","天氣","How's the weather?"],["rainy","/ˈreɪ.ni/","下雨的","a rainy day"],["library","/ˈlaɪ.brer.i/","圖書館","go to the library"],["happy","/ˈhæp.i/","快樂的","I am happy."],["animal","/ˈæn.ɪ.məl/","動物","a cute animal"],["breakfast","/ˈbrek.fəst/","早餐","eat breakfast"]]},
4:{chinese:[["擬","ㄋㄧˇ","擬人","模擬、擬定"],["迫","ㄆㄛˋ","迫不及待","急迫、壓迫"],["電","ㄉㄧㄢˋ","電路","電池、電燈"],["昆","ㄎㄨㄣ","昆蟲","昆蟲的一生"],["灣","ㄨㄢ","台灣","海灣、港灣"],["島","ㄉㄠˇ","島嶼","寶島、小島"],["修","ㄒㄧㄡ","修辭","修改、修理"],["辭","ㄘˊ","修辭","辭典、言辭"]],
   english:[["o'clock","/əˈklɑːk/","…點鐘","seven o'clock 七點"],["under","/ˈʌn.dər/","在…下面","under the desk"],["usually","/ˈjuː.ʒu.ə.li/","通常","I usually get up at six."],["homework","/ˈhoʊm.wɝːk/","家庭作業","do homework"],["subject","/ˈsʌb.dʒekt/","科目","my favorite subject"],["because","/bɪˈkʌz/","因為","because I like it"],["together","/təˈɡeð.ər/","一起","play together"],["delicious","/dɪˈlɪʃ.əs/","美味的","delicious food"]]},
5:{chinese:[["議","ㄧˋ","議論文","會議、建議"],["論","ㄌㄨㄣˋ","議論文","討論、理論"],["鍥","ㄑㄧㄝˋ","鍥而不捨","刻的工具"],["捨","ㄕㄜˇ","鍥而不捨","捨不得"],["影","ㄧㄥˇ","影子","電影、影響"],["酸","ㄙㄨㄢ","酸性","酸梅、酸雨"],["鹼","ㄐㄧㄢˇ","鹼性","小蘇打是鹼性"],["史","ㄕˇ","歷史","史書、歷史課"]],
   english:[["yesterday","/ˈjes.tɚ.deɪ/","昨天","yesterday morning"],["taller","/ˈtɔː.lɚ/","比較高","taller than me"],["future","/ˈfjuː.tʃɚ/","未來","in the future"],["doctor","/ˈdɑːk.tɚ/","醫生","see a doctor"],["famous","/ˈfeɪ.məs/","有名的","a famous singer"],["exercise","/ˈek.sɚ.saɪz/","運動","do exercise"],["important","/ɪmˈpɔːr.tənt/","重要的","very important"],["visit","/ˈvɪz.ɪt/","拜訪","visit grandma"]]},
6:{chinese:[["悅","ㄩㄝˋ","喜悅","不亦說乎"],["故","ㄍㄨˋ","溫故知新","故鄉、故事"],["劍","ㄐㄧㄢˋ","刻舟求劍","寶劍、劍客"],["遺","ㄧˊ","遺傳","遺失、遺跡"],["傳","ㄔㄨㄢˊ","遺傳","傳說、傳遞"],["權","ㄑㄩㄢˊ","權利","權力、授權"],["義務","ㄧˋ ㄨˋ","公民義務","納稅是義務"],["暖","ㄋㄨㄢˇ","暖化","溫暖、暖氣"]],
   english:[["tomorrow","/təˈmɑːr.oʊ/","明天","see you tomorrow"],["airport","/ˈer.pɔːrt/","機場","at the airport"],["straight","/streɪt/","直的","go straight 直走"],["expensive","/ɪkˈspen.sɪv/","昂貴的","too expensive"],["healthy","/ˈhel.θi/","健康的","healthy food"],["graduate","/ˈɡrædʒ.u.eɪt/","畢業","graduate from school"],["remember","/rɪˈmem.bɚ/","記得","remember to smile"],["different","/ˈdɪf.rənt/","不同的","different cultures"]]}
};
