"use strict";
/* ═══════════ 課外競賽模擬專區：競賽模擬（卓越盃型）／（超越盃型）／（OMC型）非官方原創模擬 ═══════════
   題目全部原創（數學由既有出題器依年級產生＋原創邏輯/閱讀/自然素養題），
   不抄歷屆試題、不使用主辦單位商標圖。計時分階段、考後單元分析、
   錯題進錯題本、與上次成績比較，紀錄併入家長報告與進度碼。 */
if(!Array.isArray(LS.contests))LS.contests=[];
var contestFull=false,contestAddReading=true,contestAddScience=true;
var contestRun=null,contestTimerInt=null;
var CONTEST_NAMES={excellence:"競賽模擬（卓越盃型）",transcend:"競賽模擬（超越盃型）",omc:"競賽模擬（OMC型）"};
/* 舊紀錄（改名前存的名稱）顯示時對照成新寫法 */
function contestDisplayName(c){if(c&&CONTEST_NAMES[c.id])return CONTEST_NAMES[c.id];
  var n=String((c&&c.name)||"競賽模擬");
  if(n==="卓越盃模擬")return CONTEST_NAMES.excellence;
  if(n==="超越盃模擬")return CONTEST_NAMES.transcend;
  if(n==="OMC 奧林匹亞模擬"||n==="OMC 模擬")return CONTEST_NAMES.omc;
  return n}
function renameOldContestText(t){return String(t||"").replace(/【卓越盃模擬】/g,"【競賽模擬（卓越盃型）】").replace(/【超越盃模擬】/g,"【競賽模擬（超越盃型）】").replace(/【OMC 奧林匹亞模擬】/g,"【競賽模擬（OMC型）】").replace(/^卓越盃模擬$/,"競賽模擬（卓越盃型）").replace(/^超越盃模擬$/,"競賽模擬（超越盃型）").replace(/^OMC 奧林匹亞模擬$/,"競賽模擬（OMC型）").replace(/(\d) 年級卓越盃模擬/,"$1 年級競賽模擬（卓越盃型）").replace(/(\d) 年級超越盃模擬/,"$1 年級競賽模擬（超越盃型）").replace(/(\d) 年級OMC 奧林匹亞模擬/,"$1 年級競賽模擬（OMC型）")}
function migrateContestNames(){
  LS.contests.forEach(function(c){if(c)c.name=contestDisplayName(c)});
  ["wrong","review"].forEach(function(k){(LS[k]||[]).forEach(function(w){if(w&&w.q)w.q=renameOldContestText(w.q)})});
  (LS.history||[]).forEach(function(h){if(h)h.source=renameOldContestText(h.source)});
  (LS.sessions||[]).forEach(function(x){if(x)x.label=renameOldContestText(x.label)});
}
migrateContestNames();

function contestBand(g){return g<=2?"low":g<=4?"mid":"high"}
function unitOfMathText(t){
  if(/圓|面積|周長|體積|長方形|長方體|三角形|角度|幾度|正方形/.test(t))return "幾何圖形";
  if(/\d+\/\d+|分數|小數|百分|%|折/.test(t))return "分數與小數";
  if(/比|速率|時速|距離|平均/.test(t))return "比與應用";
  if(/小時|分鐘|幾點|公分|公尺|公斤|公克|公升|毫升/.test(t))return "時間與測量";
  if(/元|買|賣|付|找回|顆|片|盒|箱|包|杯|個蛋糕/.test(t))return "生活應用";
  return "數與計算";
}
function contestChoice(qtext,opts,ansIdx,ex,subj,unit,passage){
  var pairs=opts.map(function(o,i){return{o:o,right:i===ansIdx}});
  pairs=shuffle(pairs);
  return{kind:"choice",q:qtext,opts:pairs.map(function(x){return x.o}),
    ans:pairs.map(function(x){return x.right}).indexOf(true),answerText:String(opts[ansIdx]),
    ex:ex,subj:subj||"數學",unit:unit||"數與計算",passage:passage||""};
}
function contestFill(qtext,answerText,ex,subj,unit,calc){
  return{kind:calc?"calc":"fill",q:qtext,opts:[],ans:0,answerText:String(answerText),
    ex:ex,subj:subj||"數學",unit:unit||"數與計算",passage:""};
}
function mathChoiceQ(g,diff){
  var q=mathQuestion(g,diff);
  return contestChoice(q.q,q.opts,q.ans,q.ex,"數學",unitOfMathText(q.q));
}
function mathFillQ(g,diff,calc){
  var m=null;
  for(var i=0;i<16;i++){m=makeMath(g,diff);if(!m.opts)break}
  var ansText=m.ansText||fmt(m.ans);
  return contestFill(m.q.replace(/，?□ 是多少？/,"，□ 是多少？"),ansText,m.ex,"數學",unitOfMathText(m.q),calc);
}
/* 原創邏輯推理題（依年級帶），choice 或 fill */
function logicQ(g,asFill,calc){
  var band=contestBand(g),t,a,b,c,d,ans,ex,qtext,unit="邏輯推理";
  function done(){
    if(!asFill){
      if(typeof ans==="number"){
        var opts=mathOptions(ans,g);
        return contestChoice(qtext,opts,opts.indexOf(fmt(ans)),ex,"數學",unit);
      }
      return contestChoice(qtext,shuffle(ans.opts),ans.opts.indexOf(ans.right),ex,"數學",unit);
    }
    return contestFill(qtext,typeof ans==="number"?fmt(ans):ans.right,ex,"數學",unit,calc);
  }
  if(band==="low"){
    t=ri(0,5);
    if(t===0){a=ri(2,6);b=ri(2,4);var seq=[a,a+b,a+2*b,a+3*b];ans=a+4*b;
      qtext="找規律："+seq.join("、")+"、□，□ 是多少？";
      ex="每次都加 "+b+"，所以下一個是 "+seq[3]+" + "+b+" = "+ans+"。";}
    else if(t===1){a=ri(3,7);b=ri(2,5);ans=a+b+1;
      qtext="小怪獸排隊，牠前面有 "+a+" 隻，後面有 "+b+" 隻，這一排共有幾隻怪獸？";
      ex="前面 "+a+" 隻＋自己 1 隻＋後面 "+b+" 隻 = "+(a+1+b)+" 隻。";}
    else if(t===2){a=pick([6,8,10,12]);ans=a/2;
      qtext="一串珠子照「紅、白、紅、白……」排下去，共 "+a+" 顆，紅色珠子有幾顆？";
      ex="紅白交替，"+a+" 顆裡一半是紅色，"+a+" ÷ 2 = "+ans+" 顆。";}
    else if(t===3){b=ri(2,4);ans=ri(2,6);a=ans+2*b;
      qtext="姊姊有 "+a+" 顆星星，送給弟弟 "+b+" 顆後，兩人的星星一樣多。弟弟原來有幾顆？";
      ex="姊姊剩下 "+a+" − "+b+" = "+(a-b)+" 顆，弟弟收到 "+b+" 顆後也是 "+(a-b)+" 顆，所以弟弟原來有 "+(a-b)+" − "+b+" = "+ans+" 顆。";}
    else if(t===4){var shapes=pick([["●","○"],["★","☆"],["▲","△"]]);
      ans={right:shapes[0],opts:[shapes[0],shapes[1],shapes[1]+shapes[1]]};
      if(asFill)ans={right:shapes[0]};
      qtext="找規律："+shapes[0]+" "+shapes[1]+" "+shapes[1]+" "+shapes[0]+" "+shapes[1]+" "+shapes[1]+" □，□ 是哪一個圖形？";
      ex="規律是「"+shapes[0]+" "+shapes[1]+" "+shapes[1]+"」一直重複，所以下一個是 "+shapes[0]+"。";}
    else{a=ri(2,5);b=a+ri(2,4);c=b+ri(2,4);ans={right:"小花",opts:["小明","小花","小強"]};
      qtext="小明有 "+a+" 顆糖，小花比小明多，小強比小花多。誰的糖最少？（填名字）";
      if(!asFill)qtext="小明有 "+a+" 顆糖，小花比小明多，小強比小花多。誰的糖最少？";
      ans={right:"小明",opts:["小明","小花","小強"]};
      ex="小強最多、小花第二、小明最少。";}
    return done();
  }
  if(band==="mid"){
    t=ri(0,6);
    if(t===0){a=ri(2,5);b=ri(2,4);var s2=[a,a+b,a+2*b+1,a+3*b+3];ans=a+4*b+6;
      qtext="找規律："+s2.join("、")+"、□，□ 是多少？";
      ex="相鄰兩數的差依序是 "+b+"、"+(b+1)+"、"+(b+2)+"，下一個差是 "+(b+3)+"，所以 □ = "+s2[3]+" + "+(b+3)+" = "+ans+"。";}
    else if(t===1){a=ri(3,6);b=ri(2,4);c=a*b;ans=c;
      qtext="每 "+a+" 顆糖裝一袋，裝了 "+b+" 袋還剩 0 顆；如果每袋多裝 1 顆，同樣的糖可以裝滿幾袋？";
      ans=Math.floor(c/(a+1));
      ex="糖共有 "+a+" × "+b+" = "+c+" 顆，每袋 "+(a+1)+" 顆，"+c+" ÷ "+(a+1)+" = "+ans+" 袋"+(c%(a+1)?"（還剩 "+(c%(a+1))+" 顆）":"（剛好裝完）")+"。";}
    else if(t===2){a=ri(6,12);b=ri(2,5);ans=a+b;
      qtext="今年姊姊 "+a+" 歲，妹妹比姊姊小 "+b+" 歲。"+b+" 年後，姊姊和妹妹相差幾歲？";
      ans=b;ex="年齡差不會隨時間改變，永遠相差 "+b+" 歲。";}
    else if(t===3){b=pick([3,4,6]);ans=ri(3,8);a=b*ans;
      qtext="把 "+a+" 顆彈珠平分給小朋友，每人分到 "+b+" 顆，共有幾個小朋友？";
      ex=a+" ÷ "+b+" = "+ans+" 個小朋友。";}
    else if(t===4){a=ri(2,9);ans=a*9;
      qtext="一個兩位數，十位數字是 "+a+"，個位數字是 0。把十位和個位交換後，新數比原數小多少？";
      ex="原數是 "+(a*10)+"，交換後是 "+a+"，相差 "+(a*10)+" − "+a+" = "+ans+"。";}
    else if(t===5){a=ri(3,8);b=ri(2,6);ans=a*b;
      qtext="長方形花圃長 "+a+" 公尺、寬 "+b+" 公尺。如果長和寬都變成原來的 2 倍，面積變成原來的幾倍？";
      ans=4;ex="面積 = 長 × 寬，長寬各變 2 倍，面積變 2 × 2 = 4 倍。";}
    else{a=pick([15,21,27,33]);ans=a;
      qtext="三個連續奇數的和是 "+a+"，中間那個數是多少？";
      ans=a/3;ex="連續三數的和 ÷ 3 就是中間的數，"+a+" ÷ 3 = "+ans+"。";}
    return done();
  }
  t=ri(0,6);
  if(t===0){a=ri(1,4);var s3=[a,a+2,a+6,a+12];ans=a+20;
    qtext="找規律："+s3.join("、")+"、□，□ 是多少？";
    ex="相鄰差依序是 2、4、6，下一個差是 8，□ = "+s3[3]+" + 8 = "+ans+"。";}
  else if(t===1){a=pick([24,36,48,60]);b=pick([4,6,8]);ans=a/b;
    qtext="一條繩子剪成 "+b+" 段一樣長，每段長 "+ans+" 公分。這條繩子原來長幾公分？";
    ans=a;ex="每段 "+(a/b)+" 公分 × "+b+" 段 = "+a+" 公分。";}
  else if(t===2){a=ri(3,6);b=ri(2,5);ans=a*b/(a+b);
    qtext="甲每分鐘走 "+(a*10)+" 公尺，乙每分鐘走 "+(b*10)+" 公尺，兩人從相距 "+((a+b)*10*ri(2,4))+" 公尺的兩端相向而行。幾分鐘後相遇？";
    var dist=parseInt(qtext.match(/相距 (\d+)/)[1],10);ans=dist/((a+b)*10);
    ex="兩人每分鐘共走 "+((a+b)*10)+" 公尺，"+dist+" ÷ "+((a+b)*10)+" = "+ans+" 分鐘。";}
  else if(t===3){a=ri(4,9);ans=a*(a-1)/2;
    qtext=a+" 位小朋友見面，每兩個人握手一次，總共握手幾次？";
    ex="每人和其他 "+(a-1)+" 人握手，"+a+" × "+(a-1)+" ÷ 2 = "+ans+" 次（每一次被算了兩遍）。";}
  else if(t===4){a=pick([20,25,30,40]);b=pick([10,20,25]);ans=a*(100-b)/100;
    qtext="一件外套定價 "+a*10+" 元，先打 "+(10-b/10)+" 折，售價是多少元？";
    ans=a*10*(100-b)/100;ex=a*10+" × "+((100-b)/100)+" = "+ans+" 元。";}
  else if(t===5){a=ri(2,6);b=ri(3,8);ans=a+b;
    qtext="一個分數的分子是 "+a+"，分母比分子大 "+b+"。這個分數的分母是多少？";
    ex="分母 = "+a+" + "+b+" = "+ans+"。";}
  else{a=pick([3,4,5]);ans=Math.pow(2,a);
    qtext="一張紙對折 "+a+" 次後，攤開來有幾層（被分成幾等分）？";
    ex="每對折一次層數變 2 倍，對折 "+a+" 次是 2 的 "+a+" 次方 = "+ans+" 層。";}
  return done();
}
/* 原創閱讀題組（短文＋3 題），依年級帶 */
var CONTEST_READING={
low:[
 {title:"小種子的旅行",text:"小種子住在媽媽的懷裡。秋天到了，風兒輕輕一吹，小種子飛呀飛，落在軟軟的泥土上。雨水來了，太陽也來了，小種子伸出小小的根，慢慢長出兩片嫩葉。",
  qs:[["小種子是怎麼離開媽媽的？",["被風吹走","自己走路","被雨沖走"],0,"短文說風兒一吹，小種子飛呀飛，是被風吹走的。"],
      ["小種子落在哪裡？",["水裡","泥土上","屋頂上"],1,"小種子落在軟軟的泥土上。"],
      ["小種子長大需要什麼？",["糖果和玩具","雨水和太陽","書和鉛筆"],1,"雨水和太陽幫助小種子發芽長大。"]]},
 {title:"借傘",text:"放學時下起大雨，小安沒有帶傘。阿哲把傘撐開，說：「我們一起走吧！」兩個人靠得很近，慢慢走回家。阿哲的肩膀濕了一半，小安說：「謝謝你，明天我請你吃餅乾。」",
  qs:[["放學時天氣怎麼樣？",["出大太陽","下大雨","下雪"],1,"放學時下起大雨。"],
      ["阿哲做了什麼？",["自己跑回家","和小安共撐一把傘","把傘借給老師"],1,"阿哲撐開傘，和小安一起走回家。"],
      ["阿哲的肩膀為什麼濕了一半？",["他跌倒了","他把傘多讓給小安","傘破了"],1,"兩人共撐一把傘，阿哲把傘多讓給小安，自己的肩膀濕了一半。"]]}],
mid:[
 {title:"社區圖書角",text:"社區活動中心的一角，有一個小小的圖書角。書架上的書都是鄰居捐出來的，牆上貼著一張紙：「借書請登記，兩週內歸還。」志工阿姨每週三下午來整理書架，把破損的書修好。她說：「書被很多人讀，才有價值。」",
  qs:[["圖書角的書是從哪裡來的？",["書店買的","鄰居捐的","學校送的","志工寫的"],1,"書架上的書都是鄰居捐出來的。"],
      ["借書的規則是什麼？",["不用登記","登記後兩週內歸還","只能看不能借","要付押金"],1,"牆上寫著借書請登記，兩週內歸還。"],
      ["志工阿姨的話是什麼意思？",["書很貴要小心","書要分享給更多人讀","破書不要修","借書的人太多了"],1,"「書被很多人讀，才有價值」是說書要分享。"]]},
 {title:"夜市的燈",text:"夜市裡有一攤賣燈籠的老爺爺。他的燈籠不用電，裡面放一根小蠟燭，紙糊的燈面畫著兔子、月亮和星星。老爺爺說，年輕時他跟父親學做燈籠，一做就是五十年。現在買的人少了，但他還是每天來擺攤，「有人看見燈亮，心裡就暖了。」",
  qs:[["老爺爺的燈籠靠什麼發亮？",["電池","蠟燭","太陽能","電燈泡"],1,"燈籠裡面放一根小蠟燭。"],
      ["老爺爺做燈籠做了多久？",["十年","三十年","五十年","一百年"],2,"他跟父親學做燈籠，一做就是五十年。"],
      ["老爺爺堅持擺攤的原因是什麼？",["想賺很多錢","希望有人看見燈亮、心裡溫暖","家裡沒地方放","兒子叫他來"],1,"他說有人看見燈亮，心裡就暖了。"]]}],
high:[
 {title:"消失的蜜蜂",text:"近年來，許多地方的蜜蜂數量明顯減少。科學家指出，農藥使用、棲地消失與氣候變化都是原因。蜜蜂不只生產蜂蜜，更負責為許多農作物授粉；若蜜蜂持續減少，蔬果產量可能下降，價格也會上升。有些城市開始在公園種野花、減少噴藥，為蜜蜂留一條生路。",
  qs:[["蜜蜂減少的原因不包括下列哪一項？",["農藥使用","棲地消失","氣候變化","蜂蜜太甜"],3,"文中提到農藥、棲地消失與氣候變化，沒有提到蜂蜜太甜。"],
      ["蜜蜂對農業最重要的貢獻是什麼？",["生產蜂蜜","為農作物授粉","吃掉害蟲","製造肥料"],1,"蜜蜂負責為許多農作物授粉，這是它最重要的貢獻。"],
      ["城市為蜜蜂做了什麼？",["蓋大樓","種野花、減少噴藥","養更多蜜蜂賣蜂蜜","把公園關閉"],1,"有些城市在公園種野花、減少噴藥，為蜜蜂留生路。"]]},
 {title:"橋的設計",text:"工程師設計橋樑時，除了考慮車輛的重量，還必須計算風力與地震的影響。吊橋的鋼纜把橋面的重量分散到兩座高塔上，因此能跨越很寬的河面。有些橋還裝了感測器，隨時監測鋼纜的張力，一旦異常就通知維修人員。一座安全的橋，是力學與細心的結合。",
  qs:[["吊橋能跨越寬河面的關鍵是什麼？",["橋面很厚","鋼纜把重量分散到高塔","車輛很少","河水很淺"],1,"鋼纜把橋面重量分散到兩座高塔，所以能跨越寬河面。"],
      ["感測器的作用是什麼？",["測量水溫","監測鋼纜張力並通知維修","計算車流量","控制紅綠燈"],1,"感測器監測鋼纜張力，異常時通知維修人員。"],
      ["作者認為一座安全的橋需要什麼？",["很多錢","力學與細心","很長的工期","漂亮的外觀"],1,"文末說安全的橋是力學與細心的結合。"]]}]
};
function readingQuestions(g,count){
  var sets=shuffle(CONTEST_READING[contestBand(g)]),out=[];
  sets.forEach(function(s){
    s.qs.forEach(function(q){
      out.push(contestChoice(q[0],q[1].slice(0,diffOf(g).opts===3?3:q[1].length),
        Math.min(q[2],diffOf(g).opts===3?2:q[2]),q[3],"國語","閱讀理解","【"+s.title+"】"+s.text));
    });
  });
  /* 低年級 3 選項時正確答案索引需在範圍內：上面題目正解皆在前 3 個選項 */
  return out.slice(0,count);
}
/* 原創自然素養情境題（5–6 年級） */
var CONTEST_SCIENCE=[
["早上八點和中午十二點，操場旗杆的影子哪個比較長？",["早上八點","中午十二點","一樣長","沒有影子"],0,"太陽高度越低影子越長，早上太陽較低，影子較長。"],
["把一小匙鹽加入水中攪拌，鹽不見了。這杯鹽水是？",["酸性","鹼性","中性","無法判斷"],2,"食鹽水是中性；醋是酸性、小蘇打水是鹼性。"],
["電磁鐵吸起的迴紋針變少了，最可能的原因是？",["電池電力變弱","天氣變冷","迴紋針變重","線圈顏色褪色"],0,"電流變弱，電磁鐵磁力就變弱。"],
["颱風來臨前，氣象預報說氣壓正在下降。這通常表示？",["天氣會變好","風雨可能增強","會下雪","氣溫會升高很多"],1,"氣壓下降常伴隨風雨增強，要做好防颱準備。"],
["用力推一輛靜止的推車，推車開始移動。這說明力可以？",["改變物體的運動狀態","讓物體消失","改變物體的顏色","讓時間變慢"],0,"力可以改變物體的運動狀態，也能改變形狀。"],
["校園裡想減少垃圾，下列做法哪一項最有效？",["把垃圾藏起來","自備餐具、做好回收分類","多買包裝食品","把垃圾丟到校外"],1,"源頭減量與回收分類最能減少垃圾。"],
["月亮在農曆初一幾乎看不見，十五變成滿月。造成月相變化的原因是？",["月亮自己發光變化","太陽照亮月亮的角度改變","雲把月亮遮住","地球的影子每天遮住月亮"],1,"月相是太陽照亮月亮的部分隨位置改變而不同。"],
["把冰塊放在金屬盤和塑膠盤上，哪一盤的冰塊融化較快？",["塑膠盤","金屬盤","一樣快","都不融化"],1,"金屬導熱較快，冰塊在金屬盤上融化較快。"]];
function scienceQuestions(g,count){
  var pool=CONTEST_SCIENCE.map(function(q){
    return contestChoice(q[0],q[1],q[2],q[3],"自然","自然素養");
  });
  var bank=(BANK[g]&&BANK[g]["自然"]||[]).map(function(q){
    return contestChoice(q[0],q[1],q[2],q[3],"自然","自然素養");
  });
  var seenSci={};
  return shuffle(pool.concat(bank).filter(function(q){
    if(seenSci[q.q])return false;seenSci[q.q]=1;return true})).slice(0,count);
}
function dedupeQuestions(count,maker){
  var out=[],seen={},tries=0;
  while(out.length<count&&tries<count*30){
    tries++;var q=maker(out.length);
    if(!q||seen[q.q])continue;
    seen[q.q]=1;out.push(q);
  }
  while(out.length<count)out.push(maker(out.length));
  return out;
}
function diffProgression(i,count){return i<count/3?1:i<count*2/3?2:3}
function buildContestRun(id){
  var g=currentGrade,full=contestFull,phases=[],total=100;
  if(id==="excellence"){
    var spec=g<=2?{c:[20,10],p:[6,8]}:g<=4?{c:[24,10],p:[5,8]}:{c:[26,12],p:[4,8]};
    var c1=full?spec.c[0]:Math.ceil(spec.c[0]/2),c2=full?spec.c[1]:Math.ceil(spec.c[1]/2);
    var p1=full?spec.p[0]:spec.p[0]*2,p2=full?spec.p[1]:spec.p[1]*2;
    phases.push({name:"第一試・基礎選擇",minutes:full?40:20,total:c1*p1,pointsPer:p1,
      desc:"基礎選擇題，每題 "+p1+" 分。先想好再選，不會的先跳過，最後回來想。",
      questions:dedupeQuestions(c1,function(i){
        return i%10<7?mathChoiceQ(g,diffProgression(i,c1)):logicQ(g,false);
      })});
    phases.push({name:"第二試・素養填答",minutes:full?25:13,total:c2*p2,pointsPer:p2,
      desc:"素養填答題，每題 "+p2+" 分。自己算出答案填進去，分數可以打 3/4。",
      questions:dedupeQuestions(c2,function(i){
        return i%5<3?mathFillQ(g,3,false):logicQ(g,true,false);
      })});
    total=200;
    if(contestAddReading){
      var rc=full?6:3;
      phases.push({name:"加練・閱讀理解題組",minutes:full?20:10,total:rc*5,pointsPer:5,addon:true,
        desc:"閱讀題組加練（不計入數學 200 分）：先讀短文，再回答問題。",
        questions:readingQuestions(g,rc)});
    }
    if(contestAddScience&&g>=5){
      var sc=full?8:4;
      phases.push({name:"加練・自然素養",minutes:full?20:10,total:sc*5,pointsPer:5,addon:true,
        desc:"自然素養加練（不計入數學 200 分）：把課本概念用到生活情境裡。",
        questions:scienceQuestions(g,sc)});
    }
  }else if(id==="transcend"){
    var t1=full?23:12,t2=full?(g<=3?16:17):8;
    phases.push({name:"第一階段・選擇題",minutes:full?40:20,total:46,
      desc:"選擇題 "+t1+" 題，素養與邏輯題比較多。模擬總分 100 分，本階段佔 46 分。",
      questions:dedupeQuestions(t1,function(i){
        return i%2===0?logicQ(g,false):mathChoiceQ(g,diffProgression(i,t1));
      })});
    phases.push({name:"第二階段・填充與計算",minutes:full?45:23,total:54,
      desc:(g<=3?"填充題":"填充題＋計算題（最後 "+(full?2:1)+" 題有草稿區）")+"，本階段佔 54 分。自己算出答案填進去。",
      questions:dedupeQuestions(t2,function(i){
        var calc=g>=4&&i>=t2-(full?2:1);
        return i%2===0?logicQ(g,true,calc):mathFillQ(g,3,calc);
      })});
  }else{ /* omc */
    var o1=full?20:10,o2=full?10:5;
    phases.push({name:"初賽・選擇題",minutes:full?40:20,total:40,
      desc:"初賽選擇題，佔總分 40%。邏輯推理題比較多，跳脫課本想一想。",
      questions:dedupeQuestions(o1,function(i){
        return i%10<7?logicQ(g,false):mathChoiceQ(g,diffProgression(i,o1));
      })});
    phases.push({name:"複賽・手寫填答",minutes:full?60:30,total:60,
      desc:"複賽手寫填答，佔總分 60%。在草稿區寫下你的想法，再填最後答案。",
      questions:dedupeQuestions(o2,function(i){
        return i%10<7?logicQ(g,true,true):mathFillQ(g,3,true);
      })});
  }
  return{id:id,name:CONTEST_NAMES[id],grade:g,full:full,phases:phases,totalPoints:total,home:"contest"};
}
function fmtScore(n){return (Math.round(n*10)/10).toString().replace(/\.0$/,"")}
function lastContest(id,g){
  for(var i=LS.contests.length-1;i>=0;i--)
    if(LS.contests[i].id===id&&LS.contests[i].grade===g)return LS.contests[i];
  return null;
}
function renderContestSetup(){
  var g=currentGrade,line=$("contestGradeLine");
  if(line)line.innerHTML=iconSVG("gauge","chip-ic")+"目前以 <b>"+g+" 年級</b>出題（換年級，競賽題目也會跟著變）・"+
    (contestFull?"完整模擬":"精簡練習：題數減半、配分比例不變");
  var fmtEl=$("contestExFormat");
  if(fmtEl)fmtEl.textContent=g<=2?"1–2 年級：第一試 20 題×6 分＋第二試 10 題×8 分＝200 分"
    :g<=4?"3–4 年級：第一試 24 題×5 分＋第二試 10 題×8 分＝200 分"
    :"5–6 年級：第一試 26 題×4 分＋第二試 12 題×8 分＝200 分";
  ["excellence","transcend","omc"].forEach(function(id){
    var el=$("contestLast-"+id);if(!el)return;
    var last=lastContest(id,g);
    el.textContent=last?("上次成績："+fmtScore(last.score)+" / "+last.total+" 分（"+last.pct+"%）・"+fmtTime(last.t))
      :"還沒有考過這一項，來試試看！";
  });
  $("contestLite").classList.toggle("on",!contestFull);
  $("contestFull").classList.toggle("on",contestFull);
  $("contestReading").classList.toggle("on",contestAddReading);
  $("contestReading").setAttribute("aria-pressed",contestAddReading?"true":"false");
  var sci=$("contestScience");
  sci.classList.toggle("on",contestAddScience&&g>=5);
  sci.setAttribute("aria-pressed",contestAddScience&&g>=5?"true":"false");
  sci.textContent=g>=5?"自然素養（5–6 年級）":"自然素養（5–6 年級才有）";
  sci.disabled=g<5;
}
/* 作答引擎（競賽模擬與考前模擬考共用） */
function ensurePlayLocation(home){
  var slot=$(home==="sprint"?"sprintPlaySlot":"contestPlaySlot");
  if(!slot)return;
  slot.appendChild($("contestPlay"));slot.appendChild($("contestResult"));
}
function startRun(run){
  contestRun=run;run.phaseIdx=0;run.idx=0;run.answers={};run.scratch={};
  ensurePlayLocation(run.home);
  $("contestSetup").classList.add("hidden");
  var ss=$("sprintSetup");if(ss)ss.classList.add("hidden");
  $("contestResult").classList.add("hidden");
  $("contestPlay").classList.remove("hidden");
  window.__timedPlaying=true;
  if(window.petSetBase)petSetBase("run");
  $("contestPetSay").textContent="深呼吸，一題一題慢慢想，我陪你！";
  startPhase();
  $("contestPlay").scrollIntoView({behavior:"smooth",block:"start"});
}
function startContest(id){startRun(buildContestRun(id))}
function currentPhase(){return contestRun.phases[contestRun.phaseIdx]}
function currentQuestion(){return currentPhase().questions[contestRun.idx]}
function answerKey(){return contestRun.phaseIdx+"-"+contestRun.idx}
function startPhase(){
  contestRun.submitting=false;
  var ph=currentPhase();
  contestRun.idx=0;contestRun.pausedLeft=null;contestRun.deadline=Date.now()+ph.minutes*60000;
  clearInterval(contestTimerInt);
  contestTimerInt=setInterval(tickContestTimer,250);
  tickContestTimer();
  showContestQuestion();
}
function tickContestTimer(){
  if(!contestRun)return;
  var left=Math.max(0,contestRun.deadline-Date.now());
  var sec=Math.ceil(left/1000),mm=Math.floor(sec/60),ss=("0"+(sec%60)).slice(-2);
  $("contestTimer").textContent=mm+":"+ss;
  $("contestTimerWrap").classList.toggle("warn",sec<=60);
  var ph=currentPhase();
  setBar("contestBar",left/(ph.minutes*60000));
  if(left<=0){
    clearInterval(contestTimerInt);
    toast("時間到！自動交卷，進入下一階段");
    submitPhase(true);
  }
}
function showContestQuestion(){
  var run=contestRun,ph=currentPhase(),q=currentQuestion(),key=answerKey();
  $("contestMeta").textContent=run.name+"・"+run.grade+" 年級"+(run.full?"・完整模擬":"・精簡練習");
  var answered=ph.questions.filter(function(_,i){return run.answers[run.phaseIdx+"-"+i]!==undefined&&run.answers[run.phaseIdx+"-"+i]!==""}).length;
  $("contestPhaseLine").textContent=ph.name+"（"+(run.phaseIdx+1)+" / "+run.phases.length+" 階段）・第 "+
    (run.idx+1)+" / "+ph.questions.length+" 題・已答 "+answered+" 題・"+ph.desc;
  $("contestPassage").innerHTML=q.passage?'<div class="contest-passage">'+esc(q.passage)+"</div>":"";
  $("contestQ").textContent=q.q;
  $("contestConfirm").innerHTML="";
  var zone=$("contestAnswerZone");zone.innerHTML="";
  if(q.kind==="choice"){
    var opts=document.createElement("div");opts.className="opts";
    q.opts.forEach(function(o,i){
      var b=document.createElement("button");b.type="button";
      b.className="opt"+(run.answers[key]===i?" picked":"");
      b.innerHTML='<span class="k">'+"ABCD"[i]+'</span><span>'+esc(o)+"</span>";
      b.setAttribute("aria-pressed",run.answers[key]===i?"true":"false");
      b.onclick=function(){
        run.answers[key]=i;
        opts.querySelectorAll(".opt").forEach(function(x,j){
          x.classList.toggle("picked",j===i);x.setAttribute("aria-pressed",j===i?"true":"false");
        });
        renderContestPalette();
      };
      opts.appendChild(b);
    });
    zone.appendChild(opts);
  }else{
    if(q.kind==="calc"){
      var lab=document.createElement("p");
      lab.style.cssText="font-weight:900;color:var(--green);margin:0 0 8px";
      lab.textContent="手寫計算區（草稿，不計分）：把你的想法寫下來";
      var scratch=document.createElement("textarea");
      scratch.className="contest-scratch";scratch.placeholder="在這裡列式、畫圖、寫推理過程…";
      scratch.value=run.scratch[key]||"";
      scratch.oninput=function(){run.scratch[key]=scratch.value};
      zone.appendChild(lab);zone.appendChild(scratch);
    }
    var row=document.createElement("div");row.className="fill-row";
    var input=document.createElement("input");
    input.className="fill-input";input.type="text";input.inputMode="decimal";
    input.placeholder="填入答案";input.setAttribute("aria-label","填入答案");
    input.value=run.answers[key]||"";
    input.oninput=function(){run.answers[key]=input.value.trim();renderContestPalette()};
    input.onkeydown=function(e){if(e.key==="Enter"){e.preventDefault();contestGo(1)}};
    row.appendChild(input);zone.appendChild(row);
    setTimeout(function(){if(window.innerWidth>640)input.focus()},60);
  }
  $("contestPrev").disabled=run.idx===0;
  $("contestNext").innerHTML=(run.idx>=ph.questions.length-1?"檢查題號":"下一題")+iconSVG("arrow-right");
  $("contestSubmit").innerHTML=iconSVG("check")+(run.phaseIdx>=run.phases.length-1?"交卷看成績":"交卷，下一階段");
  renderContestPalette();
}
function renderContestPalette(){
  var run=contestRun,ph=currentPhase(),box=$("contestPalette");
  box.innerHTML="";
  ph.questions.forEach(function(_,i){
    var b=document.createElement("button");b.type="button";b.textContent=i+1;
    var v=run.answers[run.phaseIdx+"-"+i];
    b.className=(v!==undefined&&v!==""?"done ":"")+(i===run.idx?"now":"");
    b.setAttribute("aria-label","第 "+(i+1)+" 題"+(v!==undefined&&v!==""?"，已作答":"，未作答"));
    b.onclick=function(){run.idx=i;showContestQuestion()};
    box.appendChild(b);
  });
}
function contestGo(delta){
  var ph=currentPhase(),next=contestRun.idx+delta;
  if(next<0)return;
  if(next>=ph.questions.length){toast("這是最後一題了，檢查題號都答完再交卷");return}
  contestRun.idx=next;showContestQuestion();
}
function submitPhase(force){
  if(!contestRun||contestRun.submitting)return;
  var run=contestRun,ph=currentPhase();
  var unanswered=ph.questions.filter(function(_,i){
    var v=run.answers[run.phaseIdx+"-"+i];return v===undefined||v==="";
  }).length;
  if(unanswered&&!force){
    $("contestConfirm").innerHTML='<div class="contest-confirm">還有 '+unanswered+
      ' 題沒有作答，確定要交卷嗎？交卷後不能回來改這一階段喔。'+
      '<div class="qactions"><button class="btn solid-o" type="button" id="contestConfirmYes">確定交卷</button>'+
      '<button class="btn ghost" type="button" id="contestConfirmNo">回去檢查</button></div></div>';
    $("contestConfirmYes").onclick=function(){submitPhase(true)};
    $("contestConfirmNo").onclick=function(){$("contestConfirm").innerHTML=""};
    $("contestConfirm").scrollIntoView({behavior:"smooth",block:"nearest"});
    return;
  }
  run.submitting=true;
  clearInterval(contestTimerInt);
  if(run.phaseIdx<run.phases.length-1){
    run.phaseIdx++;
    toast("進入"+currentPhase().name+"，加油！");
    $("contestPetSay").textContent="上一階段完成，下一階段繼續加油！";
    startPhase();
    $("contestPlay").scrollIntoView({behavior:"smooth",block:"start"});
  }else finishRun();
}
function normalizeAnswer(s){
  return String(s==null?"":s).trim().replace(/[０-９]/g,function(ch){
    return String.fromCharCode(ch.charCodeAt(0)-65248);
  }).replace(/[,，\s]/g,"").replace(/。$/,"")
    .replace(/^(-?\d+(?:\.\d+)?(?:\/-?\d+(?:\.\d+)?)?)(平方公分|立方公分|公分|公尺|公里|分鐘|小時|隻|顆|個|元|歲|袋|人|次|層|倍|片|杯|盒|箱|點|度|分)$/,"$1");
}
function answerValue(s){
  s=normalizeAnswer(s);
  var m=s.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);
  if(m)return parseFloat(m[1])/parseFloat(m[2]);
  if(/^-?\d+(?:\.\d+)?$/.test(s))return parseFloat(s);
  return null;
}
function isCorrect(q,given){
  if(given===undefined||given==="")return false;
  if(q.kind==="choice")return given===q.ans;
  var gv=answerValue(given),av=answerValue(q.answerText);
  if(gv!==null&&av!==null)return Math.abs(gv-av)<0.0051;
  return normalizeAnswer(given)===normalizeAnswer(q.answerText);
}
function givenText(q,given){
  if(given===undefined||given==="")return "（未作答）";
  return q.kind==="choice"?String(q.opts[given]):String(given);
}
function finishRun(){
  var run=contestRun;
  clearInterval(contestTimerInt);window.__timedPlaying=false;
  if(window.flushPendingLevelup)flushPendingLevelup();
  var score=0,addonScore=0,addonTotal=0,correct=0,count=0,mainCorrect=0,mainCount=0,units={},phaseRows=[],wrong=[];
  run.phases.forEach(function(ph,pi){
    var phScore=0,phCorrect=0,per=ph.pointsPer||ph.total/ph.questions.length;
    ph.questions.forEach(function(q,qi){
      var given=run.answers[pi+"-"+qi],right=isCorrect(q,given);
      count++;if(right){correct++;phCorrect++;phScore+=per}
      if(!ph.addon){mainCount++;if(right)mainCorrect++}
      if(!units[q.unit])units[q.unit]={correct:0,total:0};
      units[q.unit].total++;if(right)units[q.unit].correct++;
      if(!right)wrong.push({q:q,given:given,phase:ph.name});
      /* 錯題進錯題本：填答題轉成選擇形式方便重練 */
      var recordText="【"+run.name+"】"+(q.passage?q.passage+" ":"")+q.q;
      var recordQ=q.kind==="choice"
        ?{q:recordText,opts:q.opts.slice(),ans:q.ans,ex:q.ex,subj:q.subj}
        :{q:recordText,opts:[q.answerText,givenText(q,given)===q.answerText?"（其他答案）":givenText(q,given)],
          ans:0,ex:q.ex,subj:q.subj};
      recordAnswer(recordQ,right,run.name,run.grade,{given:givenText(q,given),correct:q.kind==="choice"?q.opts[q.ans]:q.answerText,unit:q.unit,qtext:(q.passage?q.passage+" ":"")+q.q});
    });
    if(ph.addon){addonScore+=phScore;addonTotal+=ph.total}
    else score+=phScore;
    phaseRows.push({name:ph.name,score:phScore,total:ph.total,correct:phCorrect,count:ph.questions.length,addon:!!ph.addon});
  });
  var pct=run.totalPoints?Math.round(score/run.totalPoints*100):0;
  var prev=lastContest(run.id,run.grade);
  var entry={id:run.id,name:run.name,grade:run.grade,full:!!run.full,score:Math.round(score*10)/10,
    total:run.totalPoints,pct:pct,correct:mainCorrect,count:mainCount,t:Date.now()};
  LS.contests.push(entry);if(LS.contests.length>40)LS.contests=LS.contests.slice(-40);
  recordSession(run.grade+" 年級"+run.name,mainCorrect,mainCount);
  var stars=pct>=90?3:pct>=70?2:pct>=50?1:0;
  if(window.award)award(15+mainCorrect,5+stars*5,stars,run.name+"完成");
  if(window.petSetBase)petSetBase("idle");
  if(window.setPetMood)setPetMood(pct>=70?"celebrate":pct>=40?"happy":"oops",2600);
  var unitRows=Object.keys(units).map(function(u){
    return{unit:u,correct:units[u].correct,total:units[u].total,
      rate:units[u].total?units[u].correct/units[u].total:0};
  }).sort(function(a,b){return a.rate-b.rate});
  var weak=unitRows.filter(function(u){return u.total>=2&&u.rate<0.6});
  var compareHtml=prev
    ?'<div class="contest-compare">和上次比較：上次 '+fmtScore(prev.score)+" / "+prev.total+" 分（"+prev.pct+"%），這次 "+pct+"%，"+
      (pct>prev.pct?"進步了 "+(pct-prev.pct)+" 個百分點，太棒了！":pct<prev.pct?"比上次少了 "+(prev.pct-pct)+" 個百分點，把錯題練回來就好。":"和上次一樣，穩扎穩打！")+"</div>"
    :'<div class="contest-compare">這是第一次考這一項，成績已經記下來，下次就能和自己比較了。</div>';
  var starHtml=[0,1,2].map(function(i){return '<span class="'+(i<stars?"":"off")+'">★</span>'}).join("");
  $("contestPlay").classList.add("hidden");
  var result=$("contestResult");result.classList.remove("hidden");
  result.innerHTML='<div class="result"><div class="result-pet" data-pet-live aria-hidden="true"></div>'+
    '<p class="result-pet-cap">'+esc(run.name)+"成績單</p>"+
    '<div class="stars">'+starHtml+"</div>"+
    '<div class="contest-score">'+fmtScore(score)+" / "+run.totalPoints+" 分</div>"+
    "<p>"+run.grade+" 年級・答對 "+mainCorrect+" / "+mainCount+" 題（得分率 "+pct+"%）"+
    (addonTotal?"・加練 "+fmtScore(addonScore)+" / "+addonTotal+" 分":"")+"</p>"+
    '<div class="contest-analysis">'+compareHtml+
    "<h4>各階段成績</h4>"+phaseRows.map(function(r){
      return '<div class="unit-bar"><span>'+esc(r.name.replace("・"," "))+'</span>'+
        '<span class="track"><span class="fill" style="display:block;width:'+Math.round(r.score/r.total*100)+'%"></span></span>'+
        '<span class="val">'+fmtScore(r.score)+" / "+r.total+" 分</span></div>";
    }).join("")+
    "<h4>各單元強弱（弱的排前面）</h4>"+unitRows.map(function(u){
      return '<div class="unit-bar"><span>'+esc(u.unit)+'</span>'+
        '<span class="track"><span class="fill'+(u.rate<0.6?" weak":"")+'" style="display:block;width:'+Math.round(u.rate*100)+'%"></span></span>'+
        '<span class="val">'+u.correct+" / "+u.total+" 題</span></div>";
    }).join("")+
    (weak.length?'<div class="weak-note">最需要加強：'+weak.map(function(u){return esc(u.unit)}).join("、")+
      "。錯題已經收進錯題本，隔天重練一次記得最牢。</div>"
      :'<div class="weak-note">每個單元都表現不錯，繼續保持！</div>')+
    (wrong.length?"<h4>錯題解析（"+wrong.length+" 題）</h4>"+wrong.map(function(w){
      return '<div class="contest-wrong"><div class="wi-head"><span class="wi-subj">'+esc(w.phase)+"・"+esc(w.q.unit)+'</span></div>'+
        '<p class="wi-q">'+esc((w.q.passage?w.q.passage+" ":"")+w.q.q)+"</p>"+
        "<p>你的答案："+esc(givenText(w.q,w.given))+"・正確答案：<b>"+esc(w.q.answerText)+"</b></p>"+
        "<p>解析："+esc(w.q.ex)+"</p></div>";
    }).join(""):'<div class="empty-note">全部答對，太厲害了！</div>')+
    "</div>"+
    '<div class="qactions" style="justify-content:center">'+
    '<button class="btn solid-o" type="button" id="contestAgain">'+iconSVG("retry")+"再考一次</button>"+
    (wrong.length?'<a class="btn ghost" href="#wrongbook">'+iconSVG("notebook")+"去錯題本重練</a>":"")+
    '<button class="btn ghost" type="button" id="contestBack">'+iconSVG("exit")+
    (run.home==="sprint"?"回考前衝刺":"回競賽模擬專區")+"</button></div></div>";
  if(window.syncLivePets)syncLivePets();
  var finishedRun=run;contestRun=null;
  $("contestAgain").onclick=function(){
    if(finishedRun.restart)finishedRun.restart();
    else startContest(finishedRun.id);
  };
  $("contestBack").onclick=function(){backToSetup(finishedRun.home)};
  renderContestSetup();if(window.renderSprint)renderSprint();
  result.scrollIntoView({behavior:"smooth",block:"start"});
}
function backToSetup(home){
  clearInterval(contestTimerInt);window.__timedPlaying=false;contestRun=null;
  if(window.petSetBase)petSetBase("idle");
  $("contestPlay").classList.add("hidden");
  $("contestResult").classList.add("hidden");
  $("contestSetup").classList.remove("hidden");
  var ss0=$("sprintSetup");if(ss0)ss0.classList.remove("hidden");
  if(home==="sprint"){
    ensurePlayLocation("sprint");
    if(window.renderSprint)renderSprint();
    document.getElementById("sprint").scrollIntoView({behavior:"smooth"});
  }else{
    ensurePlayLocation("contest");
    renderContestSetup();
    document.getElementById("contest").scrollIntoView({behavior:"smooth"});
  }
}
/* ── 考前衝刺：依常見時程自動判斷，家長可手動覆寫 ── */
if(!LS.examOverride)LS.examOverride=null;
var sprintSubject="數學";
function dateOnly(d){return new Date(d.getFullYear(),d.getMonth(),d.getDate())}
function autoExams(){
  var out=[],y=new Date().getFullYear();
  for(var base=y-1;base<=y+1;base++){
    out.push({date:new Date(base,10,6),type:"期中考",term:"上學期"});
    out.push({date:new Date(base+1,0,15),type:"期末考",term:"上學期"});
    out.push({date:new Date(base+1,3,15),type:"期中考",term:"下學期"});
    out.push({date:new Date(base+1,5,25),type:"期末考",term:"下學期"});
  }
  return out.sort(function(a,b){return a.date-b.date});
}
function nextExam(){
  var today=dateOnly(new Date());
  if(LS.examOverride&&LS.examOverride.date){
    var parts=LS.examOverride.date.split("-").map(Number);
    var d=new Date(parts[0],parts[1]-1,parts[2]);
    if(d>=today){
      var m=d.getMonth()+1;
      return{date:d,type:LS.examOverride.type==="期末考"?"期末考":"期中考",
        term:(m>=8||m===1)?"上學期":"下學期",manual:true};
    }
  }
  var list=autoExams();
  for(var i=0;i<list.length;i++)if(list[i].date>=today)return list[i];
  return list[list.length-1];
}
function daysUntil(date){
  return Math.round((dateOnly(date)-dateOnly(new Date()))/86400000);
}
function examDateText(d){
  var names=["日","一","二","三","四","五","六"];
  return (d.getMonth()+1)+" 月 "+d.getDate()+" 日（星期"+names[d.getDay()]+"）";
}
function scopeUnits(g,subject,exam){
  var units=(GRADES[g].units[subject==="英文"?(g<=2?"英文啟蒙（校訂課程）":"英語")
    :subject==="自然"?"自然科學":subject]||[]).slice();
  if(!units.length)return units;
  var frac=exam.term==="上學期"?(exam.type==="期中考"?[0,0.5]:[0,0.75])
    :(exam.type==="期中考"?[0.4,0.85]:[0.5,1]);
  var start=Math.floor(units.length*frac[0]);
  var end=Math.max(start+1,Math.ceil(units.length*frac[1]));
  return units.slice(start,end);
}
function mockSpec(g,subject){
  var count=g<=2?15:g<=4?20:20,minutes=g<=2?30:40;
  if(subject!=="數學"){
    var seenP={},pool=poolFor(g,subject).filter(function(q){
      if(seenP[q.q])return false;seenP[q.q]=1;return true});
    count=Math.min(count,pool.length);
  }
  return{count:count,minutes:minutes};
}
function renderSprint(){
  var exam=nextExam(),days=daysUntil(exam.date),g=currentGrade;
  var banner=$("sprintBanner");
  if(banner){
    banner.classList.toggle("hidden",days>21);
    $("sprintBannerTitle").textContent=exam.term+exam.type+"衝刺";
    $("sprintBannerText").textContent=g+" 年級・考試約在 "+examDateText(exam.date)+
      (exam.manual?"（家長設定的日期）":"（依常見時程估計，以學校公告為準）")+
      "。範圍總複習、模擬考卷、錯題加強都在考前衝刺專區。";
    $("sprintBannerDays").textContent=days;
  }
  var countEl=$("sprintCount");if(!countEl)return;
  countEl.innerHTML=iconSVG("calendar-star","hud-ic")+"下一次考試：<b>"+exam.term+exam.type+"</b>・"+
    examDateText(exam.date)+"・倒數 <b>"+days+" 天</b>"+
    (exam.manual?"（家長設定的日期）":"（依常見時程估計，以學校公告為準）")+
    (days<=21?"・考前衝刺進行中，加油！":"・考前 3 週首頁會自動出現衝刺入口");
  $("sprintScopeTitle").textContent=g+" 年級"+exam.term+exam.type+"範圍總複習";
  var subs=subjectsOf(g);
  if(subs.indexOf(sprintSubject)<0)sprintSubject="數學";
  $("sprintScope").innerHTML=subs.map(function(s){
    var label=subjLabel(s,g);
    return '<div class="scope-card"><h4><span class="unit-ic" aria-hidden="true">'+
      '<svg viewBox="0 0 64 64" focusable="false"><use href="#ic-'+subjIconName(s)+'"/></svg></span>'+
      esc(label)+"</h4><ul>"+scopeUnits(g,s,exam).map(function(u){
        return "<li>"+esc(u)+"</li>"}).join("")+"</ul>"+
      '<button class="btn ghost" type="button" data-scope-practice="'+esc(s)+'">'+
      iconSVG("play")+"練"+esc(label)+"</button></div>";
  }).join("");
  $("sprintScope").querySelectorAll("[data-scope-practice]").forEach(function(b){
    b.onclick=function(){
      quizSubject=b.dataset.scopePractice;setQuizGrade(currentGrade);
      document.getElementById("quiz").scrollIntoView({behavior:"smooth"});
      setTimeout(startQuiz,450);
      toast("開始"+subjLabel(quizSubject,currentGrade)+"總複習練習");
    };
  });
  var subjBox=$("sprintSubjects");
  subjBox.querySelectorAll(".pill").forEach(function(n){n.remove()});
  subs.forEach(function(s){
    var b=document.createElement("button");b.type="button";
    b.className="pill"+(s===sprintSubject?" on":"");
    b.innerHTML=iconSVG(subjIconName(s),"pill-ic")+esc(subjLabel(s,g));
    b.onclick=function(){sprintSubject=s;renderSprint()};
    subjBox.appendChild(b);
  });
  var spec=mockSpec(g,sprintSubject);
  $("sprintMockInfo").textContent=g+" 年級"+subjLabel(sprintSubject,g)+"模擬考："+spec.count+
    " 題、"+spec.minutes+" 分鐘、100 分制。考試中不公布答案，交卷後看成績分析與錯題解析。";
  var due=dueReviews().length;
  $("sprintWrongLabel").textContent="錯題加強（錯題本 "+LS.wrong.length+" 題"+
    (due?"・今天到期複習 "+due+" 題":"")+"）";
  var plan=[
    {d:7,t:"範圍總複習（一）",x:"複習"+subjLabel(subs[0],g)+"與"+subjLabel(subs[1]||subs[0],g)+"的考試範圍，各練一回合。"},
    {d:6,t:"範圍總複習（二）",x:"複習"+subjLabel(subs[2]||subs[0],g)+(subs[3]?"與"+subjLabel(subs[3],g):"")+"，把不會的做記號。"},
    {d:5,t:"錯題加強",x:"重練錯題本裡的題目，答對的隔天還會再出現確認。"},
    {d:4,t:"字卡與速算",x:"翻字卡記生字單字，再玩一回合速算挑戰保持手感。"},
    {d:3,t:"模擬考",x:"計時寫一科模擬考卷，交卷後仔細看錯題解析。"},
    {d:2,t:"弱點補強",x:"看家長報告與模擬考分析，只練最弱的單元。"},
    {d:1,t:"輕鬆複習",x:"快速看一遍講解卡和錯題，早點睡覺，準備好文具。"},
    {d:0,t:"考試日",x:"吃飽早餐、帶齊文具，深呼吸，會的先寫、不會的先跳過。"}
  ];
  var today=dateOnly(new Date());
  $("sprintPlan").innerHTML=plan.map(function(p){
    var d=new Date(exam.date);d.setDate(d.getDate()-p.d);
    var isToday=dateOnly(d).getTime()===today.getTime();
    return '<li class="'+(isToday?"today":"")+'"><span class="sp-day">'+
      (p.d===0?"考試日":"考前 "+p.d+" 天")+"・"+(d.getMonth()+1)+"/"+d.getDate()+"</span>"+
      "<span><b>"+p.t+"</b>："+esc(p.x)+(isToday?"（就是今天）":"")+"</span></li>";
  }).join("");
  var dateInput=$("examDateInput");
  if(dateInput&&LS.examOverride)dateInput.value=LS.examOverride.date;
  var typeInput=$("examTypeInput");
  if(typeInput&&LS.examOverride)typeInput.value=LS.examOverride.type;
}
window.renderSprint=renderSprint;
function startExamMock(){
  var g=currentGrade,subject=sprintSubject,spec=mockSpec(g,subject),exam=nextExam();
  var questions;
  if(subject==="數學"){
    questions=dedupeQuestions(spec.count,function(i){
      return i%10<7?mathChoiceQ(g,diffProgression(i,spec.count)):mathFillQ(g,3,false);
    });
  }else{
    var seenQ={};
    questions=shuffle(poolFor(g,subject).filter(function(q){
      if(seenQ[q.q])return false;seenQ[q.q]=1;return true})).slice(0,spec.count).map(function(q){
      var f=finalizeBankQ(q,g);
      var unit=subject==="國語"?( /短文|這段|推論|主要/.test(q.q)?"閱讀理解":"語文知識")
        :subject==="英文"?"英文單字與句型":subjLabel(subject,g)+"知識";
      return contestChoice(f.q,f.opts,f.ans,f.ex,subject,unit);
    });
  }
  var run={id:"exam-"+subject,name:subjLabel(subject,g)+"模擬考（"+exam.term+exam.type+"）",
    grade:g,full:true,totalPoints:100,home:"sprint",
    phases:[{name:subjLabel(subject,g)+"模擬考",minutes:spec.minutes,total:100,
      desc:spec.count+" 題、100 分制、計時 "+spec.minutes+" 分鐘。會的先寫，不會的先跳過。",
      questions:questions}]};
  run.restart=function(){startExamMock()};
  startRun(run);
}
document.addEventListener("visibilitychange",function(){
  if(!contestRun)return;
  if(document.hidden){
    contestRun.pausedLeft=Math.max(0,contestRun.deadline-Date.now());
    clearInterval(contestTimerInt);
  }else if(contestRun.pausedLeft!=null){
    contestRun.deadline=Date.now()+contestRun.pausedLeft;
    contestRun.pausedLeft=null;
    clearInterval(contestTimerInt);
    contestTimerInt=setInterval(tickContestTimer,250);
    tickContestTimer();
  }
});
/* ── 綁定競賽與衝刺控制 ── */
$("contestLite").onclick=function(){contestFull=false;renderContestSetup()};
$("contestFull").onclick=function(){contestFull=true;renderContestSetup()};
$("contestReading").onclick=function(){contestAddReading=!contestAddReading;renderContestSetup()};
$("contestScience").onclick=function(){contestAddScience=!contestAddScience;renderContestSetup()};
document.querySelectorAll("[data-contest-start]").forEach(function(b){
  b.onclick=function(){startContest(b.dataset.contestStart)};
});
$("contestPrev").onclick=function(){contestGo(-1)};
$("contestNext").onclick=function(){contestGo(1)};
$("contestSubmit").onclick=function(){submitPhase(false)};
$("contestQuit").onclick=function(){
  var home=contestRun?contestRun.home:"contest";
  backToSetup(home);toast("已離開模擬，隨時可以再挑戰");
};
$("examDateSave").onclick=function(){
  var v=$("examDateInput").value;
  if(!v){toast("先選一個考試日期喔");return}
  var parts=v.split("-").map(Number),d=new Date(parts[0],parts[1]-1,parts[2]);
  if(d<dateOnly(new Date())){toast("這個日期已經過了，請選未來的考試日期");return}
  LS.examOverride={date:v,type:$("examTypeInput").value};
  renderSprint();
  toast("已保存學校考試日期，衝刺倒數更新了");
};
$("examDateClear").onclick=function(){
  LS.examOverride=null;$("examDateInput").value="";
  renderSprint();toast("已改回依常見時程自動判斷");
};
$("sprintMockStart").onclick=startExamMock;
$("sprintWrong").onclick=function(){
  var due=dueReviews().map(function(r){var c=Object.assign({},r);c._review=true;return c});
  if(!LS.wrong.length&&!due.length){toast("錯題本是空的，先做一科模擬考找弱點吧");return}
  startWrongRetry(due.concat(LS.wrong.slice()));
  document.getElementById("wrongbook").scrollIntoView({behavior:"smooth"});
};
/* ── 併入年級同步、家長報告與進度碼 ── */
var _contestSyncAllGrades=syncAllGrades;
syncAllGrades=function(g){
  var changed=g!==currentGrade;
  _contestSyncAllGrades(g);
  if(changed&&contestRun){
    clearInterval(contestTimerInt);window.__timedPlaying=false;contestRun=null;
    $("contestPlay").classList.add("hidden");$("contestResult").classList.add("hidden");
    $("contestSetup").classList.remove("hidden");
    var ss=$("sprintSetup");if(ss)ss.classList.remove("hidden");
    ensurePlayLocation("contest");
    toast("換年級了，競賽模擬先回到設定畫面");
  }
  renderContestSetup();renderSprint();
};
var _contestRenderParentReport=renderParentReport;
renderParentReport=function(){
  _contestRenderParentReport();
  var el=$("parentReport");if(!el)return;
  var exam=nextExam(),days=daysUntil(exam.date);
  var html='<div class="weak-note">考前衝刺：'+exam.term+exam.type+"約在 "+examDateText(exam.date)+
    "，倒數 "+days+" 天"+(exam.manual?"（家長設定日期）":"（常見時程估計）")+"。";
  if(LS.contests.length){
    var recent=LS.contests.slice(-3).reverse();
    html+="<br>競賽與模擬考紀錄："+recent.map(function(c){
      return esc(contestDisplayName(c))+" "+fmtScore(c.score)+"/"+c.total+" 分（"+c.pct+"%）";
    }).join("・");
  }else html+="<br>競賽模擬還沒有紀錄，可以從競賽模擬（卓越盃型）精簡練習開始。";
  html+="</div>";
  el.insertAdjacentHTML("beforeend",html);
};
var _contestParentReportText=parentReportText;
parentReportText=function(){
  var text=_contestParentReportText();
  var exam=nextExam();
  text+="\n考前衝刺："+exam.term+exam.type+"約 "+examDateText(exam.date)+"，倒數 "+daysUntil(exam.date)+" 天";
  LS.contests.slice(-3).forEach(function(c){
    text+="\n"+contestDisplayName(c)+"："+fmtScore(c.score)+"/"+c.total+" 分（"+c.pct+"%）";
  });
  return text;
};
function encodeRawProgress(data){
  var bytes=new TextEncoder().encode(JSON.stringify(data)),bin="";
  for(var i=0;i<bytes.length;i+=8192)
    bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));
  return "MA1."+btoa(bin);
}
var _contestEncodeProgress=encodeProgress;
encodeProgress=function(){
  var data=decodeProgress(_contestEncodeProgress());
  data.contests=LS.contests;data.examOverride=LS.examOverride;
  return encodeRawProgress(data);
};
var _contestRestoreProgress=restoreProgress;
restoreProgress=function(code){
  var data=null;
  try{data=decodeProgress(code)}catch(e){}
  _contestRestoreProgress(code);
  migrateContestNames();
  LS.contests=(data&&Array.isArray(data.contests)?data.contests:[]).slice(-40)
    .filter(function(c){return c&&typeof c.id==="string"})
    .map(function(c){
      return{id:String(c.id).slice(0,30),name:contestDisplayName(c).slice(0,40),
        grade:Math.min(6,Math.max(1,Math.round(Number(c.grade)||3))),full:!!c.full,
        score:Math.max(0,Number(c.score)||0),total:Math.max(1,Number(c.total)||100),
        pct:Math.min(100,Math.max(0,Math.round(Number(c.pct)||0))),
        correct:Math.max(0,Math.round(Number(c.correct)||0)),
        count:Math.max(0,Math.round(Number(c.count)||0)),t:Number(c.t)||Date.now()};
    });
  LS.examOverride=null;
  if(data&&data.examOverride&&/^\d{4}-\d{2}-\d{2}$/.test(data.examOverride.date||""))
    LS.examOverride={date:data.examOverride.date,
      type:data.examOverride.type==="期末考"?"期末考":"期中考"};
  renderContestSetup();renderSprint();renderParentReport();
};
$("gateStart").addEventListener("click",function(){
  renderContestSetup();renderSprint();
});
renderContestSetup();renderSprint();
