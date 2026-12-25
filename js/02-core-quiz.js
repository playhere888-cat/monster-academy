"use strict";
/* ═══════════ 工具 ═══════════ */
function $(id){return document.getElementById(id)}
function ri(a,b){return a+Math.floor(Math.random()*(b-a+1))}
function pick(arr){return arr[Math.floor(Math.random()*arr.length)]}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function fmt(n){return (Math.round(n*100)/100).toString()}
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")}

/* ═══════════ 數學出題器（依年級難度） ═══════════ */
/* diff：1 暖身（數字小、直接算）2 標準 3 進階（數字大、應用題）
   全部在該年級範圍內，絕不跳考下一年級。rng 供每日挑戰固定題目用。 */
function _R(rng,a,b){return a+Math.floor((rng?rng():Math.random())*(b-a+1))}
function _P(rng,arr){return arr[Math.floor((rng?rng():Math.random())*arr.length)]}
function makeMath(g,diff,rng){
  diff=diff||2;
  var a,b,c,d,t;
  function Q(q,ans,ex,hint){return{q:q,ans:ans,ex:ex,hint:hint}}
  if(g===1){
    t=_R(rng,0,diff===1?3:6);
    if(t===0){var cap=diff===1?10:20;a=_R(rng,2,cap-2);b=_R(rng,1,cap-a);
      return Q(a+" + "+b+" = ?",a+b,a+" 加 "+b+"，合起來是 "+(a+b)+"。","先把大數放在心裡，再往上數 "+b+" 個。")}
    if(t===1){a=_R(rng,diff===1?5:8,diff===1?10:20);b=_R(rng,1,a-1);
      return Q(a+" − "+b+" = ?",a-b,"從 "+a+" 拿走 "+b+"，剩下 "+(a-b)+"。","用手指或畫圈圈，拿走 "+b+" 個再數剩下幾個。")}
    if(t===2){a=_R(rng,3,9);b=_R(rng,2,9);c=a+b;if(c>20){b=20-a;c=20}
      return Q("□ + "+b+" = "+c+"，□ 是多少？",a,c+" − "+b+" = "+a+"，所以 □ 是 "+a+"。","想一想："+c+" 減掉 "+b+"，剩下多少？")}
    if(t===3){a=_R(rng,4,12);b=_R(rng,2,Math.min(8,20-a));
      return Q("小怪獸有 "+a+" 顆星星，又得到 "+b+" 顆，現在有幾顆？",a+b,a+" + "+b+" = "+(a+b)+" 顆。","「又得到」就是合起來，用加法。")}
    if(t===4){a=_R(rng,3,9);var dots="";for(var i=0;i<a;i++)dots+="★ ";
      return Q(dots+"有幾顆星星？",a,"一個一個數，共有 "+a+" 顆。","用手指一顆一顆點著數。")}
    if(t===5){a=_R(rng,6,17);b=a+_P(rng,[-3,-2,2,3]);if(b<1||b>20)b=a-2;
      var big=Math.max(a,b);
      return {q:a+" 和 "+b+"，哪一個比較大？",ans:big,ansText:String(big),
        opts:[String(a),String(b),"一樣大"],
        ex:"數一數，"+big+" 比較大。",hint:big<10?"一個一個數，數到後面的數比較大。":Math.min(a,b)<10?"兩位數比一位數大。":"十位數先看，十位一樣再看個位。"}}
    a=_P(rng,[3,6,9,12]);
    return {q:"時鐘的短針指著 "+a+"，長針指著 12，現在是幾點？",ans:a,ansText:a+" 點",
      opts:[a+" 點",((a+2)%12||12)+" 點",((a+9)%12||12)+" 點"],
      ex:"長針指 12 是整點，短針指 "+a+"，就是 "+a+" 點。",hint:"短針指幾，就是幾點。"};
  }
  if(g===2){
    t=_R(rng,0,diff===1?3:6);
    if(t===0){a=_R(rng,diff===1?21:35,78);b=_R(rng,12,99-a);
      return Q(a+" + "+b+" = ?",a+b,"個位加個位、十位加十位，"+a+" + "+b+" = "+(a+b)+"。","先加個位，滿 10 要進位到十位。")}
    if(t===1){a=_R(rng,45,99);b=_R(rng,14,a-12);
      return Q(a+" − "+b+" = ?",a-b,a+" − "+b+" = "+(a-b)+"。","個位不夠減時，向十位借 1 個十。")}
    if(t===2){a=_R(rng,2,diff===3?9:7);b=_R(rng,2,9);
      return Q(a+" × "+b+" = ?",a*b,"九九乘法："+a+" × "+b+" = "+(a*b)+"。","背一背 "+a+" 的乘法口訣。")}
    if(t===3){a=_P(rng,[50,100]);b=_R(rng,15,a-12);
      return Q("買一枝筆 "+b+" 元，付 "+a+" 元，找回多少元？",a-b,a+" − "+b+" = "+(a-b)+" 元。","付的錢減掉價錢，就是找回的錢。")}
    if(t===4){a=_R(rng,2,6);b=_R(rng,3,9);
      return Q("一盒有 "+b+" 顆糖，"+a+" 盒共有幾顆？",a*b,a+" × "+b+" = "+(a*b)+" 顆。","幾盒、每盒幾顆，用乘法。")}
    if(t===5){a=_P(rng,[15,20,25,30,35,40]);
      var cmp=a>30?"比尺長":a<30?"比尺短":"和尺一樣長";
      return {q:"鉛筆長 "+a+" 公分，尺長 30 公分，鉛筆和尺比起來？",ans:a,ansText:cmp,
        opts:[cmp,"比尺長","比尺短","和尺一樣長"].filter(function(v,i,arr){return arr.indexOf(v)===i}),
        ex:a>30?"鉛筆 "+a+" 公分，比 30 公分長。":a<30?"鉛筆 "+a+" 公分，比 30 公分短。":"兩個都是 30 公分，一樣長。",
        hint:"把兩個數字比一比，誰比較大？"}}
    a=_R(rng,2,5);return Q(a+" 個半小時是幾分鐘？",a*30,
      "半小時是 30 分鐘，"+a+" 個半小時是 "+a+" × 30 = "+(a*30)+" 分鐘。","先想：半小時是幾分鐘？");
  }
  if(g===3){
    t=_R(rng,0,6);
    if(t===0){a=_R(rng,diff===1?12:25,diff===3?96:79);b=_R(rng,3,9);
      return Q(a+" × "+b+" = ?",a*b,a+" × "+b+"：先算個位再算十位，合起來是 "+(a*b)+"。","把 "+a+" 拆成十位和個位分別乘 "+b+"。")}
    if(t===1){b=_R(rng,3,9);c=_R(rng,4,diff===3?18:14);a=b*c;
      return Q(a+" ÷ "+b+" = ?",c,"想乘法："+b+" × "+c+" = "+a+"，所以商是 "+c+"。","想想看，"+b+" 乘多少會等於 "+a+"？")}
    if(t===2){a=_R(rng,2,6);b=_P(rng,[2,3,4,6]);c=a*b;
      return Q(c+" 的 1/"+b+" 是多少？",a,"把 "+c+" 平分成 "+b+" 份，每份是 "+c+" ÷ "+b+" = "+a+"。","1/"+b+" 就是平分成 "+b+" 份取 1 份。")}
    if(t===3){a=_R(rng,1200,6800);b=_R(rng,900,9900-a);
      return Q(a+" + "+b+" = ?",a+b,a+" + "+b+" = "+(a+b)+"，記得位值對齊。","個位對個位、十位對十位，慢慢加。")}
    if(t===4){a=_R(rng,4,15);b=_R(rng,3,12);
      return Q("長方形長 "+a+" 公分、寬 "+b+" 公分，周長是幾公分？",2*(a+b),
        "周長 = (長＋寬) × 2 = ("+a+"＋"+b+") × 2 = "+(2*(a+b))+" 公分。","周長是繞一圈的長度，四邊加起來。")}
    if(t===5){a=_R(rng,2,6);
      return Q(a+" 小時 = 幾分鐘？",a*60,"1 小時 = 60 分鐘，"+a+" × 60 = "+(a*60)+" 分鐘。","1 小時有 60 分鐘。")}
    a=_R(rng,3,9);b=_R(rng,4,9);c=_R(rng,2,Math.max(3,a*b-2));
    return Q("一包餅乾 "+a+" 片，買 "+b+" 包又吃掉 "+c+" 片，還剩幾片？",a*b-c,
      "先算 "+a+" × "+b+" = "+(a*b)+"，再減 "+c+"，剩 "+(a*b-c)+" 片。","先算總共有幾片，再減掉吃掉的。");
  }
  if(g===4){
    t=_R(rng,0,6);
    if(t===0){a=_R(rng,diff===1?13:24,diff===3?86:64);b=_R(rng,12,diff===3?58:42);
      return Q(a+" × "+b+" = ?",a*b,a+" × "+b+" = "+a+" × "+(b-b%10)+" + "+a+" × "+(b%10)+" = "+(a*b)+"。","把 "+b+" 拆成 "+(b-b%10)+" 和 "+(b%10)+" 分別乘。")}
    if(t===1){b=_R(rng,4,9);c=_R(rng,16,diff===3?96:68);a=b*c;
      return Q(a+" ÷ "+b+" = ?",c,b+" × "+c+" = "+a+"，所以商是 "+c+"。","用直式除法，從最高位開始除。")}
    if(t===2){a=_R(rng,12,85)/10;if(a%1===0)a+=0.3;b=_R(rng,11,68)/10;if(b%1===0)b+=0.4;
      if(diff===3&&_R(rng,0,1)){var hi=Math.max(a,b),lo=Math.min(a,b);
        return Q(fmt(hi)+" − "+fmt(lo)+" = ?",Math.round((hi-lo)*10)/10,
          "小數點對齊再相減："+fmt(hi)+" − "+fmt(lo)+" = "+fmt(hi-lo)+"。","小數點要對齊，位值才不會錯。")}
      return Q(fmt(a)+" + "+fmt(b)+" = ?",Math.round((a+b)*10)/10,
        "小數點對齊再相加："+fmt(a)+" + "+fmt(b)+" = "+fmt(a+b)+"。","小數點要對齊，位值才不會錯。")}
    if(t===3){a=_R(rng,5,18);b=_R(rng,4,15);
      return Q("長方形長 "+a+" 公分、寬 "+b+" 公分，面積是幾平方公分？",a*b,
        "面積 = 長 × 寬 = "+a+" × "+b+" = "+(a*b)+" 平方公分。","面積用乘法，周長用加法，別搞混。")}
    if(t===4){b=_P(rng,[5,6,7,8,9,10]);a=_R(rng,1,b-2);c=_R(rng,1,b-a-1);
      return {q:a+"/"+b+" + "+c+"/"+b+" = ?",ans:(a+c)/b,ansText:(a+c)+"/"+b,
        opts:[(a+c)+"/"+b,(a+c)+"/"+(2*b),Math.abs(a-c)+"/"+b,(a+c+1)+"/"+b],
        ex:"分母相同，分子相加："+a+"/"+b+" + "+c+"/"+b+" = "+(a+c)+"/"+b+"。",
        hint:"同分母分數相加，分母不變，只加分子。"}}
    if(t===5){a=_P(rng,[35,40,45,50,55,60,65,70]);
      return Q("三角形兩個角是 "+a+" 度和 60 度，第三個角是幾度？",120-a,
        "三角形內角和 180 度，180 − "+a+" − 60 = "+(120-a)+" 度。","三角形三個角加起來是 180 度。")}
    a=_R(rng,3,9);b=_R(rng,12,40);c=_R(rng,10,Math.max(11,a*b-5));
    return Q("每箱 "+b+" 顆蘋果，買 "+a+" 箱再送出 "+c+" 顆，還剩幾顆？",a*b-c,
      "先乘後減："+a+" × "+b+" − "+c+" = "+(a*b-c)+" 顆。","四則運算先乘除、後加減。");
  }
  if(g===5){
    t=_R(rng,0,6);
    if(t===0){var fr=_P(rng,[[1,2,1,3],[1,2,1,5],[2,3,1,4],[1,4,2,5],[3,4,1,3],[5,6,1,4],[2,5,1,3]]);
      var lcm=fr[1]*fr[3]/_gcd(fr[1],fr[3]),num=fr[0]*(lcm/fr[1])+fr[2]*(lcm/fr[3]);
      return {q:fr[0]+"/"+fr[1]+" + "+fr[2]+"/"+fr[3]+" = ?",ans:num/lcm,ansText:num+"/"+lcm,
        opts:[num+"/"+lcm,(fr[0]+fr[2])+"/"+(fr[1]+fr[3]),(num-1)+"/"+lcm,(num+1)+"/"+lcm],
        ex:"先通分成分母 "+lcm+"："+fr[0]+"/"+fr[1]+" + "+fr[2]+"/"+fr[3]+" = "+num+"/"+lcm+"。",
        hint:"異分母先通分，找到兩個分母的最小公倍數。"}}
    if(t===1){a=_R(rng,12,85)/10;if(a%1===0)a+=0.3;b=_R(rng,3,9);
      return Q(fmt(a)+" × "+b+" = ?",Math.round(a*b*10)/10,
        "先算 "+Math.round(a*10)+" × "+b+" = "+(Math.round(a*10)*b)+"，再把小數點移回一位，得 "+fmt(a*b)+"。",
        "先當整數乘，最後再點回小數點。")}
    if(t===2){b=_R(rng,2,9);c=_R(rng,12,68)/10;if(c%1===0)c+=0.2;a=Math.round(b*c*10)/10;
      return Q(fmt(a)+" ÷ "+b+" = ?",c,fmt(a)+" ÷ "+b+" = "+fmt(c)+"，可以用 "+fmt(c)+" × "+b+" 驗算。",
        "小數除法，小數點要對齊商的位置。")}
    if(t===3){a=_R(rng,3,12);b=_R(rng,3,10);c=_R(rng,2,9);
      return Q("長方體長 "+a+" 公分、寬 "+b+" 公分、高 "+c+" 公分，體積是幾立方公分？",a*b*c,
        "體積 = 長 × 寬 × 高 = "+a+" × "+b+" × "+c+" = "+(a*b*c)+" 立方公分。","體積是長、寬、高三個一起乘。")}
    if(t===4){a=_P(rng,[6,8,9,12]);b=_P(rng,[4,6,8,10]);var l=a*b/_gcd(a,b);
      return Q(a+" 和 "+b+" 的最小公倍數是多少？",l,
        "列出倍數找共同的最小的一個，"+a+" 和 "+b+" 的最小公倍數是 "+l+"。","先列 "+a+" 的倍數，再看哪個也是 "+b+" 的倍數。")}
    if(t===5){a=_P(rng,[10,20,25,40,50,75]);b=_R(rng,2,12)*20;
      return Q(b+" 的 "+a+"% 是多少？",b*a/100,b+" × "+a+"% = "+b+" × "+(a/100)+" = "+(b*a/100)+"。",
        "百分率就是除以 100，"+a+"% = "+(a/100)+"。")}
    a=_R(rng,60,95);b=_R(rng,60,95);c=_R(rng,60,95);var sm=a+b+c;
    if(sm%3!==0)c+=3-(sm%3);sm=a+b+c;
    return Q("三次小考成績是 "+a+"、"+b+"、"+c+" 分，平均是幾分？",sm/3,
      "總分 "+sm+" ÷ 3 = "+(sm/3)+" 分。","平均 = 總和 ÷ 個數。");
  }
  /* 6 年級 */
  t=_R(rng,0,6);
  if(t===0){a=_R(rng,2,9);b=_R(rng,2,9);if(b===a)b=a===9?8:a+1;c=_R(rng,3,14);
    return Q("甲：乙 = "+a+"："+b+"，甲是 "+(a*c)+"，乙是多少？",b*c,
      "甲從 "+a+" 變成 "+(a*c)+"，乘了 "+c+" 倍，乙也乘 "+c+"："+b+" × "+c+" = "+(b*c)+"。",
      "先看甲放大了幾倍，乙也要放大同樣的倍數。")}
  if(t===1){a=_R(rng,2,9)*200;b=_P(rng,[10,20,30,40,50]);
    return Q("定價 "+a+" 元，打 "+(10-b/10)+" 折後是多少元？",a*(100-b)/100,
      "打 "+(10-b/10)+" 折就是付 "+(100-b)+"%，"+a+" × "+((100-b)/100)+" = "+(a*(100-b)/100)+" 元。",
      "打幾折，就是付百分之幾十。")}
  if(t===2){a=_R(rng,3,15);
    if(diff===3)return Q("圓的半徑是 "+a+" 公分，圓面積大約是幾平方公分？（圓周率用 3.14）",
      Math.round(3.14*a*a*100)/100,"圓面積 = 半徑 × 半徑 × 3.14 = "+a+" × "+a+" × 3.14 = "+fmt(3.14*a*a)+" 平方公分。",
      "圓面積公式：半徑 × 半徑 × 圓周率。");
    return Q("圓的半徑是 "+a+" 公分，圓周長大約是幾公分？（圓周率用 3.14）",
      Math.round(2*3.14*a*100)/100,"圓周長 = 直徑 × 3.14 = "+(2*a)+" × 3.14 = "+fmt(2*3.14*a)+" 公分。",
      "先算直徑（半徑 × 2），再乘圓周率。")}
  if(t===3){a=_P(rng,[40,50,60,70,80,90]);b=_R(rng,2,7);
    return Q("汽車時速 "+a+" 公里，開 "+b+" 小時共行駛幾公里？",a*b,
      "距離 = 速率 × 時間 = "+a+" × "+b+" = "+(a*b)+" 公里。","距離 = 速率 × 時間。")}
  if(t===4){a=_P(rng,[120,150,180,200,240,300]);b=_P(rng,[2,3,4,5,6]);
    if(a%b!==0)a=b*_R(rng,30,60);
    return Q("騎車 "+b+" 小時共騎 "+a+" 公里，平均時速是幾公里？",a/b,
      "速率 = 距離 ÷ 時間 = "+a+" ÷ "+b+" = "+(a/b)+" 公里/小時。","速率 = 距離 ÷ 時間。")}
  if(t===5){a=_R(rng,15,80);c=_R(rng,20,90);
    if(diff===3){b=_R(rng,3,9);return Q(b+" × □ = "+(b*c)+"，□ 是多少？",c,
      "□ = "+(b*c)+" ÷ "+b+" = "+c+"，等號兩邊做相同的運算。","用除法把 □ 單獨留下來。")}
    return Q("□ + "+a+" = "+(a+c)+"，□ 是多少？",c,
      "□ = "+(a+c)+" − "+a+" = "+c+"，等號兩邊同減 "+a+"。","等號兩邊做相同的運算，□ 就出來了。")}
  a=_R(rng,2,6);b=_R(rng,3,9);c=_R(rng,4,10);
  return Q("做 "+a+" 個蛋糕要用 "+b+" 杯麵粉，做 "+(a*c)+" 個要用幾杯？",b*c,
    "蛋糕數量變成 "+c+" 倍，麵粉也變成 "+c+" 倍："+b+" × "+c+" = "+(b*c)+" 杯。",
    "這是正比關係，一邊放大幾倍，另一邊也放大幾倍。");
}
/* 干擾選項：低年級差距大、一眼能分辨；高年級差距小、接近常見錯誤 */
function mathOptions(ans,g){
  var count=diffOf(g||3).opts,set={},out=[ans];set[fmt(ans)]=1;
  var dec=(fmt(ans).split(".")[1]||"").length;
  var unit=dec?Math.pow(10,-dec):1;
  var steps;
  if(dec)steps=[1,2,10,-1,-2,-10,20,-20];
  else if(g<=1)steps=[2,5,10,-2,3,-3];
  else if(g===2)steps=[1,2,10,-1,-2,-10];
  else if(g<=4)steps=[1,2,5,10,-1,-2,-5];
  else steps=[1,2,5,-1,-2,10,-5,20];
  steps=shuffle(steps);
  var cap=g===1?20:g===2?100:Infinity;
  for(var i=0;i<steps.length&&out.length<count;i++){
    var v=Math.round((ans+steps[i]*unit*(ans>=200&&!dec?2:1))*100)/100;
    if(v<0||v>cap||set[fmt(v)])continue;
    set[fmt(v)]=1;out.push(v);
  }
  var k=1;while(out.length<count&&k<500){
    [ans+k*unit,ans-k*unit].forEach(function(raw){
      var v2=Math.round(raw*100)/100;
      if(out.length<count&&v2>=0&&v2<=cap&&!set[fmt(v2)]){set[fmt(v2)]=1;out.push(v2)}
    });k++;
  }
  return shuffle(out).map(fmt);
}
/* ═══════════ 數學新題型（2026-12-18）═══════════
   每年級 8–9 種結構不同的題型（數列、比大小、位值、單位換算、餘數、分數、角、四則、因數、面積、比例尺……），
   由 mathQuestion 與原本 7 種題型平均抽；mathQuestionUnique 讓同一輪不出現同一種題型。 */
function _pick3(rng,lo,hi){var s={},o=[];while(o.length<3){var v=_R(rng,lo,hi);if(!s[v]){s[v]=1;o.push(v)}}return o}
function _gcdM(x,y){while(y){var t=x%y;x=y;y=t}return x}
var MATH_MORE={
1:[
function(d,r){var k=_P(r,d===1?[1,2]:[2,5]),s=k===5?0:_R(r,0,20-4*k);
 return{q:[s,s+k,s+2*k,s+3*k].join("、")+"、□，□ 是多少？",ans:s+4*k,ex:"每次多 "+k+"，"+(s+3*k)+" + "+k+" = "+(s+4*k)+"。",hint:"看看每個數比前一個多多少。"}},
function(d,r){var o=_pick3(r,1,20),mid=o.slice().sort(function(x,y){return x-y})[1];
 return{q:o.join("、")+" 從小排到大，排在中間的是哪一個？",opts:[String(mid)].concat(o.filter(function(x){return x!==mid}).map(String)),ansText:String(mid),
 ex:"從小排到大是 "+o.slice().sort(function(x,y){return x-y}).join("、")+"，中間是 "+mid+"。",hint:"先找最小的，再找最大的，剩下的就在中間。"}},
function(d,r){var a=_R(r,0,9);return{q:"1 個十和 "+a+" 個一，合起來是多少？",ans:10+a,ex:"1 個十是 10，再加 "+a+" 個一，是 "+(10+a)+"。",hint:"十位寫 1，個位寫 "+a+"。"}},
function(d,r){var a=_R(r,1,9);return{q:a+" 再加多少就是 10？",ans:10-a,ex:a+" + "+(10-a)+" = 10。",hint:"想想 10 的好朋友數。"}},
function(d,r){var c=_R(r,1,12),b=_R(r,1,20-c);return{q:"□ − "+b+" = "+c+"，□ 是多少？",ans:b+c,ex:c+" + "+b+" = "+(b+c)+"，所以 □ 是 "+(b+c)+"。",hint:"拿走 "+b+" 後剩 "+c+"，原本有多少？"}},
function(d,r){var a=_R(r,1,4);return{q:a+" 個 5 元硬幣，共是幾元？",ans:5*a,ex:"5 元一個一個加："+Array(a+1).join("5 + ").replace(/ \+ $/,"")+" = "+(5*a)+" 元。",hint:"5、10、15、20，五個五個數。"}},
function(d,r){var a=_R(r,1,6),b=_R(r,1,6),c=_R(r,1,20-a-b);return{q:a+" + "+b+" + "+c+" = ?",ans:a+b+c,ex:"先算 "+a+" + "+b+" = "+(a+b)+"，再加 "+c+"，等於 "+(a+b+c)+"。",hint:"兩個兩個慢慢加。"}},
function(d,r){var a=_R(r,1,17);return{q:a+" 和 "+(a+2)+" 中間的數是多少？",ans:a+1,ex:a+"、"+(a+1)+"、"+(a+2)+"，中間是 "+(a+1)+"。",hint:"從 "+a+" 往後數一個。"}}],
2:[
function(d,r){var k=_P(r,[2,5,10]),s=k*_R(r,0,5);return{q:[s,s+k,s+2*k,s+3*k].join("、")+"、□，□ 是多少？",ans:s+4*k,ex:"每次多 "+k+"，所以 □ = "+(s+4*k)+"。",hint:"幾個幾個跳著數？"}},
function(d,r){var a=_R(r,1,9),b=_R(r,0,9);return{q:a+" 個十和 "+b+" 個一是多少？",ans:a*10+b,ex:a+" 個十是 "+(a*10)+"，再加 "+b+"，是 "+(a*10+b)+"。",hint:"十位寫 "+a+"，個位寫 "+b+"。"}},
function(d,r){var a=_R(r,1,6),b=_R(r,1,6);return{q:a+" 個 10 元和 "+b+" 個 5 元，共幾元？",ans:a*10+b*5,ex:a+" × 10 + "+b+" × 5 = "+(a*10)+" + "+(b*5)+" = "+(a*10+b*5)+" 元。",hint:"先算 10 元的，再算 5 元的。"}},
function(d,r){var a=_R(r,1,8),b=_R(r,1,12-a);return{q:"現在是 "+a+" 點，再過 "+b+" 小時是幾點？",ans:a+b,ex:a+" + "+b+" = "+(a+b)+"，是 "+(a+b)+" 點。",hint:"從 "+a+" 點往後數 "+b+" 個小時。"}},
function(d,r){var o=_pick3(r,10,99),big=(r?r():Math.random())<.5,ans=big?Math.max.apply(null,o):Math.min.apply(null,o);
 return{q:"下面哪一個數"+(big?"最大":"最小")+"？",opts:[String(ans)].concat(o.filter(function(x){return x!==ans}).map(String)),ansText:String(ans),ex:"先比十位，十位一樣再比個位，"+(big?"最大":"最小")+"的是 "+ans+"。",hint:"先比十位數字。"}},
function(d,r){var a=_R(r,2,9),b=_R(r,2,9);return{q:a+" × □ = "+(a*b)+"，□ 是多少？",ans:b,ex:"九九乘法："+a+" × "+b+" = "+(a*b)+"，所以 □ 是 "+b+"。",hint:"背 "+a+" 的乘法口訣，找到 "+(a*b)+"。"}},
function(d,r){var e=2*_R(r,5,49),o=[e,e+1,e+3].map(function(x){return x>99?x-10:x});
 return{q:"下面哪一個是雙數？",opts:[String(o[0]),String(o[1]),String(o[2])],ansText:String(o[0]),ex:o[0]+" 的個位是雙數（0、2、4、6、8），所以是雙數。",hint:"看個位數字是不是 0、2、4、6、8。"}},
function(d,r){var a=_R(r,20,60),b=_R(r,5,30),c=_R(r,5,a+b-5);return{q:a+" + "+b+" − "+c+" = ?",ans:a+b-c,ex:"由左往右算："+a+" + "+b+" = "+(a+b)+"，再減 "+c+" = "+(a+b-c)+"。",hint:"從左邊開始，一步一步算。"}},
function(d,r){var a=_R(r,3,9);return{q:"一隻兔子有 4 隻腳，"+a+" 隻兔子共有幾隻腳？",ans:4*a,ex:"4 × "+a+" = "+(4*a)+" 隻腳。",hint:"每隻 4 隻腳，有 "+a+" 隻。"}}],
3:[
function(d,r){var a=_R(r,1,9),b=_R(r,0,9),c=_R(r,0,9),e=_R(r,0,9);return{q:a+" 個千、"+b+" 個百、"+c+" 個十和 "+e+" 個一是多少？",ans:a*1000+b*100+c*10+e,ex:"千位 "+a+"、百位 "+b+"、十位 "+c+"、個位 "+e+"，是 "+(a*1000+b*100+c*10+e)+"。",hint:"照千、百、十、一的位置寫數字。"}},
function(d,r){var a=_R(r,2,9);return{q:a+" 公斤 = 幾公克？",ans:a*1000,ex:"1 公斤 = 1000 公克，"+a+" × 1000 = "+(a*1000)+" 公克。",hint:"1 公斤是 1000 公克。"}},
function(d,r){var a=_R(r,1,5),b=_R(r,1,99);return{q:a+" 公尺 "+b+" 公分 = 幾公分？",ans:a*100+b,ex:a+" 公尺 = "+(a*100)+" 公分，再加 "+b+"，是 "+(a*100+b)+" 公分。",hint:"1 公尺是 100 公分。"}},
function(d,r){var b=_R(r,3,9),c=_R(r,3,9),m=_R(r,1,b-1),a=b*c+m;return{q:a+" ÷ "+b+"，餘數是多少？",ans:m,ex:b+" × "+c+" = "+(b*c)+"，"+a+" − "+(b*c)+" = "+m+"，餘數是 "+m+"。",hint:"先找最接近又不超過的乘法。"}},
function(d,r){var a=_R(r,2,5),b=_R(r,a+1,9);return{q:"1/"+a+" 和 1/"+b+"，哪一個比較大？",opts:["1/"+a,"1/"+b,"一樣大"],ansText:"1/"+a,ex:"分子都是 1 時，分母越小，每一份越大，所以 1/"+a+" 比較大。",hint:"把披薩切成越多份，每份越小。"}},
function(d,r){var b=_P(r,[5,6,7,8,9]),a=_R(r,1,b-2),c=_R(r,1,b-1-a);return{q:a+"/"+b+" + "+c+"/"+b+" = ?",opts:[(a+c)+"/"+b,(a+c)+"/"+(2*b),(a*c)+"/"+b,(a+c+1)+"/"+b].filter(function(x,i,s){return s.indexOf(x)===i}),ansText:(a+c)+"/"+b,ex:"分母相同，分子相加："+a+" + "+c+" = "+(a+c)+"，答案是 "+(a+c)+"/"+b+"。",hint:"分母不變，只加分子。"}},
function(d,r){var h=_P(r,[1,2,3,4,5,6,9]),ans=h===3||h===9?"直角":h===6?"平角":h<3?"銳角":"鈍角";
 return{q:"鐘面 "+h+" 點整時，長針和短針形成什麼角？",opts:[ans].concat(["直角","銳角","鈍角","平角"].filter(function(x){return x!==ans})),ansText:ans,ex:h+" 點整，兩針相差 "+(Math.min(h,12-h)*30)+" 度，是"+ans+"。",hint:"每一大格是 30 度，直角是 90 度。"}},
function(d,r){var k=_R(r,3,9);return{q:[k,2*k,3*k,4*k].join("、")+"、□，□ 是多少？",ans:5*k,ex:"都是 "+k+" 的倍數，下一個是 "+k+" × 5 = "+(5*k)+"。",hint:"每次增加多少？"}},
function(d,r){var a=_R(r,30,90),b=_R(r,5,25);return{q:"一本書 "+a+" 元，一枝筆 "+b+" 元，買 1 本書和 2 枝筆共多少元？",ans:a+2*b,ex:a+" + "+b+" × 2 = "+a+" + "+(2*b)+" = "+(a+2*b)+" 元。",hint:"筆有 2 枝，要先乘 2。"}}],
4:[
function(d,r){var a=_R(r,1,9),b=_R(r,1,9);return{q:a+" 萬 "+b+" 千是多少？",ans:a*10000+b*1000,ex:a+" 萬 = "+(a*10000)+"，"+b+" 千 = "+(b*1000)+"，合起來 "+(a*10000+b*1000)+"。",hint:"1 萬有 4 個 0，1 千有 3 個 0。"}},
function(d,r){var a=_R(r,5,50),b=_R(r,2,9),c=_R(r,2,9);return{q:a+" + "+b+" × "+c+" = ?",ans:a+b*c,ex:"先乘除後加減："+b+" × "+c+" = "+(b*c)+"，再加 "+a+" = "+(a+b*c)+"。",hint:"先算乘法。"}},
function(d,r){var a=_R(r,3,20),b=_R(r,3,20),c=_R(r,2,9);return{q:"("+a+" + "+b+") × "+c+" = ?",ans:(a+b)*c,ex:"先算括號："+a+" + "+b+" = "+(a+b)+"，再乘 "+c+" = "+((a+b)*c)+"。",hint:"括號裡面要先算。"}},
function(d,r){var b=_R(r,3,9),w=_R(r,1,5),m=_R(r,1,b-1),a=w*b+m;return{q:"假分數 "+a+"/"+b+" 化成帶分數，整數部分是多少？",ans:w,ex:a+" ÷ "+b+" = "+w+" 餘 "+m+"，所以是 "+w+" 又 "+m+"/"+b+"。",hint:"分子除以分母，商就是整數部分。"}},
function(d,r){var m=_P(r,[5,10,15,20,30,45]);return{q:"鐘面上的長針走了 "+m+" 分鐘，轉了幾度？",ans:6*m,ex:"長針 60 分鐘轉一圈 360 度，每分鐘 6 度，"+m+" × 6 = "+(6*m)+" 度。",hint:"一圈 360 度，60 分鐘走一圈。"}},
function(d,r){var a=_R(r,3,25);return{q:"正方形的邊長是 "+a+" 公分，周長是幾公分？",ans:4*a,ex:"正方形四邊一樣長，"+a+" × 4 = "+(4*a)+" 公分。",hint:"正方形有 4 條一樣長的邊。"}},
function(d,r){var a=_R(r,3,25);return{q:"正方形的周長是 "+(4*a)+" 公分，邊長是幾公分？",ans:a,ex:(4*a)+" ÷ 4 = "+a+" 公分。",hint:"周長除以 4。"}},
function(d,r){var a=_R(r,1,9),b=_R(r,1,59);return{q:a+" 分 "+b+" 秒是幾秒？",ans:a*60+b,ex:"1 分 = 60 秒，"+a+" × 60 + "+b+" = "+(a*60+b)+" 秒。",hint:"1 分鐘是 60 秒。"}},
function(d,r){var b=_P(r,[4,5,6,8]),n=_R(r,3,9),a=b*n+_R(r,1,b-1);return{q:a+" 人去郊遊，每輛車最多坐 "+b+" 人，至少要幾輛車？",ans:n+1,ex:a+" ÷ "+b+" = "+n+" 餘 "+(a-b*n)+"，剩下的人也要坐車，所以要 "+(n+1)+" 輛。",hint:"有餘數時，剩下的人還要多一輛車。"}}],
5:[
function(d,r){var a=_P(r,[12,18,20,24,28,30,36]),n=0;for(var i=1;i<=a;i++)if(a%i===0)n++;return{q:a+" 有幾個因數？",ans:n,ex:"把能整除 "+a+" 的數都列出來，共有 "+n+" 個。",hint:"一對一對找：1 和 "+a+"、2 和 ……"}},
function(d,r){var g=_P(r,[2,3,4,6]),x=_P(r,[2,3,5]),y=_P(r,[7,5,4].filter(function(v){return _gcdM(v,x)===1}));return{q:(g*x)+" 和 "+(g*y)+" 的最大公因數是多少？",ans:g,ex:"兩數共同的因數中最大的是 "+g+"。",hint:"列出兩數的因數，找共同最大的。"}},
function(d,r){var k=_R(r,2,6),p=_P(r,[[1,2],[2,3],[3,4],[2,5],[3,5],[4,7]]),a=p[0]*k,b=p[1]*k;
 return{q:a+"/"+b+" 約成最簡分數是多少？",opts:[p[0]+"/"+p[1],p[1]+"/"+p[0],(p[0]+1)+"/"+p[1],p[0]+"/"+(p[1]+1),(p[0]+1)+"/"+(p[1]+1)].filter(function(x,i,s){var q=x.split("/");return s.indexOf(x)===i&&(i===0||q[0]*p[1]!==q[1]*p[0])}),ansText:p[0]+"/"+p[1],ex:"分子分母同除以 "+k+"，得 "+p[0]+"/"+p[1]+"。",hint:"找分子和分母的最大公因數。"}},
function(d,r){var a=_R(r,4,20),b=2*_R(r,2,10);return{q:"三角形的底是 "+a+" 公分、高是 "+b+" 公分，面積是幾平方公分？",ans:a*b/2,ex:"三角形面積 = 底 × 高 ÷ 2 = "+a+" × "+b+" ÷ 2 = "+(a*b/2)+"。",hint:"別忘了除以 2。"}},
function(d,r){var a=_R(r,3,10),b=_R(r,a+1,16),h=2*_R(r,2,6);return{q:"梯形上底 "+a+" 公分、下底 "+b+" 公分、高 "+h+" 公分，面積是幾平方公分？",ans:(a+b)*h/2,ex:"(上底 + 下底) × 高 ÷ 2 = ("+a+" + "+b+") × "+h+" ÷ 2 = "+((a+b)*h/2)+"。",hint:"上底加下底，乘高，再除以 2。"}},
function(d,r){var a=_R(r,4,20),b=_R(r,3,12);return{q:"平行四邊形的底是 "+a+" 公分、高是 "+b+" 公分，面積是幾平方公分？",ans:a*b,ex:"平行四邊形面積 = 底 × 高 = "+(a*b)+"。",hint:"可以剪拼成長方形來想。"}},
function(d,r){var a=_R(r,1,5),b=_R(r,1,9);return{q:a+"."+b+" 公升 = 幾毫升？",ans:a*1000+b*100,ex:"1 公升 = 1000 毫升，"+a+"."+b+" × 1000 = "+(a*1000+b*100)+" 毫升。",hint:"1 公升是 1000 毫升。"}},
function(d,r){var b=_P(r,[3,4,5,6]),a=_R(r,1,b-1),c=b*_R(r,2,6);return{q:a+"/"+b+" × "+c+" = ?",ans:a*c/b,ex:c+" ÷ "+b+" × "+a+" = "+(a*c/b)+"。",hint:"先把 "+c+" 平分成 "+b+" 份，再取 "+a+" 份。"}}],
6:[
function(d,r){var b=_P(r,[2,4,5]),a=_R(r,1,3*b);if(a%b===0)a++;return{q:a+"：" +b+" 的比值是多少？",ans:a/b,ex:"比值 = 前項 ÷ 後項 = "+a+" ÷ "+b+" = "+fmt(a/b)+"。",hint:"用前項除以後項。"}},
function(d,r){var m=_R(r,1,4),n=_R(r,m+1,6),k=_R(r,5,30),a=(m+n)*k;return{q:a+" 元按 "+m+"："+n+" 分給兩人，分得多的人拿幾元？",ans:n*k,ex:"共 "+(m+n)+" 份，每份 "+a+" ÷ "+(m+n)+" = "+k+" 元，多的拿 "+n+" 份："+(n*k)+" 元。",hint:"先算一份是多少。"}},
function(d,r){var a=_R(r,2,9);return{q:"邊長 "+a+" 公分的正方體，表面積是幾平方公分？",ans:6*a*a,ex:"正方體有 6 個一樣的正方形面："+a+" × "+a+" × 6 = "+(6*a*a)+"。",hint:"一個面的面積乘 6。"}},
function(d,r){var a=_P(r,[20,25,50]),b=_R(r,Math.ceil(a/2),a-1);return{q:"考試 "+a+" 題答對 "+b+" 題，答對率是百分之幾？",ans:b/a*100,ex:b+" ÷ "+a+" = "+fmt(b/a)+"，就是 "+fmt(b/a*100)+"%。",hint:"答對題數 ÷ 總題數，再乘 100。"}},
function(d,r){var s=_P(r,[100000,200000,500000]),a=_R(r,2,9);return{q:"比例尺 1："+s+" 的地圖上量得 "+a+" 公分，實際距離是幾公里？",ans:a*s/100000,ex:a+" × "+s+" = "+(a*s)+" 公分 = "+(a*s/100000)+" 公里。",hint:"1 公里 = 100000 公分。"}},
function(d,r){var b=_P(r,[40,50,60,80]),c=_R(r,2,6);return{q:"兩地相距 "+(b*c)+" 公里，汽車每小時行駛 "+b+" 公里，要幾小時才能到？",ans:c,ex:"時間 = 距離 ÷ 速率 = "+(b*c)+" ÷ "+b+" = "+c+" 小時。",hint:"時間 = 距離 ÷ 速率。"}},
function(d,r){var a=_R(r,2,9),b=_R(r,2,6);return{q:a+" ÷ 1/"+b+" = ?",ans:a*b,ex:"除以一個分數，等於乘它的倒數："+a+" × "+b+" = "+(a*b)+"。",hint:"除以 1/"+b+"，就是看 "+a+" 裡有幾個 1/"+b+"。"}},
function(d,r){var s=_R(r,1,5),k=_R(r,2,6);return{q:[s,s+k,s+2*k,s+3*k].join("、")+"……，第 8 個數是多少？",ans:s+7*k,ex:"每次加 "+k+"，第 8 個數 = "+s+" + "+k+" × 7 = "+(s+7*k)+"。",hint:"從第 1 個到第 8 個，加了幾次？"}},
function(d,r){var a=_R(r,10,40),b=_R(r,3,12);return{q:"圓柱的底面積是 "+a+" 平方公分、高 "+b+" 公分，體積是幾立方公分？",ans:a*b,ex:"柱體體積 = 底面積 × 高 = "+a+" × "+b+" = "+(a*b)+"。",hint:"底面積乘以高。"}}]
};
function mathQuestion(g,diff,rng){
  var more=MATH_MORE[g]||[],x=rng?rng():Math.random(),n=more.length;
  var m=x<n/(n+7)?more[Math.min(n-1,Math.floor(x*(n+7)))](diff||2,rng):makeMath(g,diff,rng);
  if(m.opts){
    var opts=shuffle(m.opts.slice(0,diffOf(g).opts));
    return{q:m.q,opts:opts,ans:opts.indexOf(m.ansText),ex:m.ex,hint:m.hint,subj:"數學",diff:diff};
  }
  var opts2=mathOptions(m.ans,g);
  return{q:m.q,opts:opts2,ans:opts2.indexOf(fmt(m.ans)),ex:m.ex,hint:m.hint,subj:"數學",diff:diff};
}
function mathQuestionUnique(g,diff,seen,rng){
  var q=null;
  var used={},i;
  Object.keys(seen).forEach(function(k){used[mathKindOf(k)]=1});
  for(i=0;i<40;i++){q=mathQuestion(g,diff,rng);if(!seen[q.q]&&!used[mathKindOf(q.q)])return(seen[q.q]=1,q)}
  for(i=0;i<24;i++){q=mathQuestion(g,diff,rng);if(!seen[q.q])break}
  seen[q.q]=1;return q;
}
/* 題庫題目依年級裁選項數（低年級 3 選項），並打亂順序 */
function finalizeBankQ(q,g,rng){
  var pairs=q.opts.map(function(o,i){return{o:o,right:i===q.ans}});
  var right=pairs[q.ans];
  var wrong=shuffle(pairs.filter(function(x){return !x.right})).slice(0,diffOf(g).opts-1);
  var all=shuffle(wrong.concat([right]));
  return{q:q.q,ex:q.ex,hint:q.hint,subj:q.subj,diff:q.diff||2,
    opts:all.map(function(x){return x.o}),
    ans:all.map(function(x){return x.right}).indexOf(true)};
}
function hintFor(q,g){
  if(q.hint)return q.hint;
  var t=q.q;
  if(/[ㄅ-ㄩ]/.test(t))return "慢慢拼：先唸聲母，再唸韻母，最後加上聲調。";
  if(/相反|近義|同義/.test(t))return "想一想這個詞的意思，再找意思相反或相近的。";
  if(/短文|這段|推論|主要/.test(t))return "回短文裡找線索，答案通常藏在句子裡。";
  if(/成語|比喻|擬人|修辭/.test(t))return "想想這個詞語的畫面，它在形容什麼？";
  if(/[A-Za-z]/.test(t)&&q.subj==="英文")return "先唸出聲，聽聽看哪個最順；注意時態和單複數。";
  if(q.subj==="自然")return "想想生活中看過的例子，或實驗時觀察到的現象。";
  if(q.subj==="社會")return "想想地圖、家鄉或課本裡提過的例子。";
  if(q.subj==="生活")return "想想平常在家裡、學校應該怎麼做最安全、最有禮貌。";
  return g<=2?"慢慢看題目，一個字一個字唸，你可以的！":"先圈出題目關鍵字，再逐一刪掉不合理的選項。";
}
function renderHint(row,q,g,allow){
  if(!row)return;
  row.innerHTML="";
  var mode=diffOf(g).hint;
  if(!allow||mode==="none")return;
  var text=(g<=2?"小提示：":"提示：")+hintFor(q,g);
  if(mode==="auto"){
    row.innerHTML='<div class="hint-box">'+iconSVG("hint","fb-ic")+"<span>"+esc(text)+"</span></div>";
  }else{
    var b=document.createElement("button");b.type="button";b.className="hint-btn";
    b.innerHTML=iconSVG("hint","btn-ic")+(g<=3?"我需要小提示":"提示");
    b.onclick=function(){row.innerHTML='<div class="hint-box">'+iconSVG("hint","fb-ic")+"<span>"+esc(text)+"</span></div>"};
    row.appendChild(b);
  }
}
function setBar(id,frac){
  var el=$(id);if(el)el.style.transform="scaleX("+Math.max(0,Math.min(1,frac))+")";
}
var currentGrade=3,__syncing=false;
function diffLineHTML(g){
  var d=diffOf(g);
  return '<span class="dl-tag">'+iconSVG("gauge","chip-ic")+'目前難度 '+g+' 年級</span><span>'+esc(d.focus)+
    "・"+d.opts+" 個選項・闖關每關 "+d.stage+" 題・每日 "+d.daily+" 題・計時與速算 "+d.timed+" 秒・連對 3 題自動升難度、答錯降難度</span>";
}
function updateDiffLines(g){
  document.querySelectorAll("[data-diff-line]").forEach(function(el){el.innerHTML=diffLineHTML(g)});
  var gd=$("gateDiff");
  if(gd&&typeof gateSel!=="undefined"&&gateSel.grade)gd.innerHTML=diffLineHTML(g);
  var sd=$("modeStageDesc");if(sd)sd.textContent="每關 "+diffOf(g).stage+" 題，一關一關往前衝";
  var td=$("modeTimedDesc");if(td)td.textContent=diffOf(g).timed+" 秒答越多越好";
  var dd=$("modeDailyDesc");if(dd)dd.textContent="每天 "+diffOf(g).daily+" 題新挑戰";
  var st=$("speedTitleText");if(st)st.textContent=diffOf(g).speed+" 秒速算挑戰";
  var sdesc=$("speedDesc");if(sdesc)sdesc.textContent=diffOf(g).speed+
    " 秒能答對幾題？題目是 "+g+" 年級難度，答對加分、答錯不扣分，衝就對了。";
}
/* 切換年級：全站難度即時同步，進行中的作答先回到設定畫面 */
function syncAllGrades(g){
  if(__syncing)return;
  __syncing=true;
  var changed=g!==currentGrade;
  currentGrade=g;
  document.body.classList.remove("grade-low","grade-mid","grade-high");
  document.body.classList.add(g<=2?"grade-low":g<=4?"grade-mid":"grade-high");
  if(changed){
    if(!$("quizPlay").classList.contains("hidden")){
      $("quizPlay").classList.add("hidden");$("quizSetup").classList.remove("hidden");
    }
    if(typeof speedTimer!=="undefined"&&speedTimer){clearInterval(speedTimer);speedTimer=null}
    var sp=$("speedPlay");if(sp&&!sp.classList.contains("hidden")){
      sp.classList.add("hidden");$("speedIdle").classList.remove("hidden");
      if(window.petSetBase)petSetBase("idle");
    }
    if(window.resetChallengePlay)window.resetChallengePlay();
  }
  setUnitGrade(g);setQuizGrade(g);setFlashGrade(g);setSpeedGrade(g);
  setWsGrade(g);genWorksheet();
  if(window.setChallengeGrade)setChallengeGrade(g);
  updateDiffLines(g);
  if(typeof profile!=="undefined"&&profile.name){
    profile.grade=g;
    $("heroSmall").textContent="嗨，"+profile.name+"！"+g+" 年級 · 課後複習";
  }
  __syncing=false;
}

/* ═══════════ 通用選擇列 ═══════════ */
function buildPills(el,items,current,cb,orange){
  el.querySelectorAll(".pill").forEach(function(n){n.remove()});
  items.forEach(function(it){
    var b=document.createElement("button");
    b.className="pill"+(it.v===current?(orange?" on-o":" on"):"");
    b.innerHTML=(it.ic?iconSVG(it.ic,"pill-ic"):"")+esc(it.t);b.type="button";
    b.onclick=function(){cb(it.v)};
    el.appendChild(b);
  });
}
var GRADE_ITEMS=[1,2,3,4,5,6].map(function(g){return{v:g,t:g+" 年級"}});
var SUBJ_META={
 "綜合":{ic:"subj-mix",c:"#dd9a2e",z:"ㄗㄨㄥ ㄏㄜˊ"},"國語":{ic:"subj-chinese",c:"#c85a32",z:"ㄍㄨㄛˊ ㄩˇ"},
 "數學":{ic:"subj-math",c:"#4a86b8",z:"ㄕㄨˋ ㄒㄩㄝˊ"},"英文":{ic:"subj-english",c:"#7c6bb3",z:"ㄧㄥ ㄨㄣˊ"},
 "生活":{ic:"subj-life",c:"#3d9a6c",z:"ㄕㄥ ㄏㄨㄛˊ"},"自然":{ic:"subj-science",c:"#2e9a8b",z:"ㄗˋ ㄖㄢˊ"},
 "社會":{ic:"subj-social",c:"#c25e7e",z:"ㄕㄜˋ ㄏㄨㄟˋ"}};
function buildSubjectGrid(el,subs,current,grade,cb){
  el.querySelectorAll(".subj-tile").forEach(function(n){n.remove()});
  subs.forEach(function(s){
    var m=SUBJ_META[s]||{ic:subjIconName(s),c:"#2e8b74",z:""};
    var label=s==="綜合"?"綜合挑戰":s==="英文"?(grade<=2?"英文啟蒙":"英語"):s==="自然"?"自然科學":s;
    var b=document.createElement("button");b.type="button";
    b.className="subj-tile"+(s===current?" on":"");
    b.style.setProperty("--sc",m.c);
    b.setAttribute("aria-pressed",s===current?"true":"false");
    b.innerHTML='<span class="subj-glyph" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false"><use href="#ic-'+m.ic+'"/></svg></span><b>'+label+'</b>'+(grade<=2?'<span class="zhu">'+m.z+'</span>':"");
    b.onclick=function(){cb(s)};
    el.appendChild(b);
  });
}

/* ═══════════ Hero ═══════════ */
var PHRASES=["嗨！我是姊姊，今天想複習哪一科？","每天 15 分鐘，比一次寫很久更有效喔！","答錯沒關係，看懂解析就是進步！","先選年級，再挑科目，我們開始吧！","寫完一回合，記得休息眼睛 5 分鐘。","你今天的努力，明天的你會謝謝你！"];
var phraseIdx=0;
$("foxImg").addEventListener("click",function(){
  phraseIdx=(phraseIdx+1)%PHRASES.length;
  $("foxBubble").textContent=PHRASES[phraseIdx];
});

/* 年級階梯圖：爬到第幾年級就點亮幾階 */
function gradeStepsSVG(g,color){
  var cols=["#e88a76","#f0b84a","#7fc8a9","#7fb6d9","#b39ddb","#e88a76"],out="";
  for(var i=0;i<6;i++){
    var x=6+i*9,y=50-(i+1)*7;
    out+='<rect x="'+x+'" y="'+y+'" width="9" height="'+(56-y)+'" fill="'+(i<g?cols[i]:"#eef6f4")+'" stroke="#3a3630" stroke-width="2.4" stroke-linejoin="round"/>';
  }
  var sx=6+(g-1)*9+4.5,sy=50-g*7-7;
  out+='<path d="M'+sx+' '+(sy-8)+' l2.4 5 5.5.7 -4 3.8 1 5.4 -4.9 -2.7 -4.9 2.7 1 -5.4 -4 -3.8 5.5 -.7Z" fill="#f0b84a" stroke="#3a3630" stroke-width="1.9" stroke-linejoin="round"/>';
  return '<svg viewBox="0 0 64 64" focusable="false"><g stroke-linecap="round">'+out+'</g></svg>';
}
/* ═══════════ 年級卡片 ═══════════ */
Object.keys(GRADES).forEach(function(gk){
  var g=+gk,d=GRADES[g],card=document.createElement("article");
  card.className="gcard";card.style.setProperty("--gc",d.color);
  card.innerHTML='<span class="gcard-ic" aria-hidden="true">'+gradeStepsSVG(g,d.color)+'</span><div class="gnum">'+g+'</div><h3>'+g+' 年級</h3><div class="stage">'+d.stage+'</div>'+
    "<ul>"+d.points.map(function(p){return "<li>"+esc(p)+"</li>"}).join("")+"</ul>";
  var b=document.createElement("button");b.type="button";b.innerHTML=iconSVG("play","btn-ic")+"開始複習 "+g+" 年級";
  b.onclick=function(){syncAllGrades(g);document.getElementById("quiz").scrollIntoView({behavior:"smooth"})};
  card.appendChild(b);
  $("gradeCards").appendChild(card);
});

/* ═══════════ 複習重點 ═══════════ */
var unitGrade=3;
function setUnitGrade(g){
  unitGrade=g;
  buildPills($("unitGrades"),GRADE_ITEMS,g,function(v){syncAllGrades(v)});
  var units=GRADES[g].units;
  $("unitGrid").innerHTML=Object.keys(units).map(function(s){
    return '<div class="unit"><h4><span class="unit-ic" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false"><use href="#ic-'+subjIconName(s)+'"/></svg></span>'+esc(s)+"</h4><ul>"+
      units[s].map(function(u){return "<li>"+esc(u)+"</li>"}).join("")+"</ul></div>";
  }).join("");
}

/* ═══════════ 練習挑戰 ═══════════ */
var quizGrade=3,quizSubject="綜合",quizQs=[],quizIdx=0,quizScore=0,quizWrong=[],quizAnswered=false;
function setQuizGrade(g){
  quizGrade=g;
  buildPills($("quizGrades"),GRADE_ITEMS,g,function(v){syncAllGrades(v)});
  var subs=["綜合"].concat(subjectsOf(g));
  if(subs.indexOf(quizSubject)<0)quizSubject="綜合";
  var label=function(s){return s==="綜合"?"綜合挑戰":s==="英文"?(g<=2?"英文啟蒙":"英語"):s==="自然"?"自然科學":s};
  buildSubjectGrid($("quizSubjects"),subs,quizSubject,g,function(s){quizSubject=s;setQuizGrade(quizGrade)});
  var ver=(window.__versions&&quizSubject!=="綜合")?(" · 版本："+(window.__versions[label(quizSubject)]||"課綱通用")):"";
  var d=diffOf(g);
  $("quizInfo").textContent=g+" 年級難度 · "+(quizSubject==="綜合"?"綜合挑戰 "+d.quizMixed+" 題"+(g<=2?"（國語、數學、生活）":"")
    :label(quizSubject)+" "+(quizSubject==="數學"?d.quizMath+" 題（每次新題目）":d.quizSubj+" 題"))
    +" · "+d.opts+" 個選項"+ver;
}
function buildQuiz(){
  var d=diffOf(quizGrade),qs=[],i;
  /* 難度在回合內漸進：前段暖身、中段標準、後段進階（不超綱） */
  function diffAt(idx,total){var base=window.__adapt?window.__adapt.level:2;
var step=idx<total/3?-1:idx<total*2/3?0:1;
return Math.min(3,Math.max(1,base+step))}
 if(quizSubject==="數學"){
var seenM={},fixedQuizN=Math.ceil(d.quizMath/2);
var kindsM={};
preferFresh(shuffle(poolFor(quizGrade,"數學"))).forEach(function(q){
if(qs.length>=fixedQuizN||kindsM[mathKindOf(q.q)])return;
kindsM[mathKindOf(q.q)]=1;seenM[q.q]=1;qs.push(finalizeBankQ(q,quizGrade))});
while(qs.length<d.quizMath)
qs.push(mathQuestionUnique(quizGrade,diffAt(qs.length,d.quizMath),seenM));
return shuffle(qs);
}
  if(quizSubject==="綜合"){
    var mathN=Math.max(2,Math.round(d.quizMixed/3)),bankN=d.quizMixed-mathN;
 mixSubjects(quizGrade).forEach(function(s){
preferFresh(shuffle(BANK[quizGrade][s])).slice(0,6).forEach(function(q){
        qs.push({q:q[0],opts:q[1],ans:q[2],ex:q[3],subj:s,diff:q[4]||2});
      });
    });
    qs=shuffle(qs).slice(0,bankN).map(function(q){return finalizeBankQ(q,quizGrade)});
    var seenX={};qs.forEach(function(q){seenX[q.q]=1});
    for(i=0;i<mathN;i++)qs.push(mathQuestionUnique(quizGrade,diffAt(i,mathN),seenX));
    return shuffle(qs);
  }
  return preferFresh(shuffle(BANK[quizGrade][quizSubject])).slice(0,d.quizSubj).map(function(q){
    return finalizeBankQ({q:q[0],opts:q[1],ans:q[2],ex:q[3],subj:quizSubject,diff:q[4]||2},quizGrade);
  });
}
function startQuiz(){
  quizQs=buildQuiz();quizIdx=0;quizScore=0;quizWrong=[];
  $("quizSetup").classList.add("hidden");
  $("quizResult").classList.add("hidden");
  $("quizPlay").classList.remove("hidden");
  showQuestion();
}
function showQuestion(){
  quizAnswered=false;
  var q=quizQs[quizIdx];
  $("qMeta").textContent=quizGrade+" 年級 · "+q.subj+" · 難度"+["","易","中","難"][q.diff||2]+" · 第 "+(quizIdx+1)+" / "+quizQs.length+" 題";
  $("qScore").textContent="答對 "+quizScore+" 題 ★";
  setBar("qBar",quizIdx/quizQs.length);
  renderHint($("qHintRow"),q,quizGrade,true);
  $("qText").textContent=q.q;
  $("qFeedback").className="feedback";$("qFeedback").innerHTML="";
  $("qNext").classList.add("hidden");
  var box=$("qOpts");box.innerHTML="";
  q.opts.forEach(function(opt,i){
    var b=document.createElement("button");b.type="button";b.className="opt";
    b.innerHTML='<span class="k">'+"ABCD"[i]+"</span><span>"+esc(opt)+"</span>";
    b.onclick=function(){answer(i,b)};
    box.appendChild(b);
  });
}
function answer(i,btn){
  if(quizAnswered)return;quizAnswered=true;
  var q=quizQs[quizIdx],fb=$("qFeedback");
  var opts=$("qOpts").querySelectorAll(".opt");
  opts.forEach(function(o){o.disabled=true});
  opts[q.ans].classList.add("right");
  if(i===q.ans){
    quizScore++;
    if(window.petReact)petReact(true);
    if(window.award)award(10,2,0,"答對一題");
    fb.className="feedback show good";
    fb.innerHTML=iconSVG("check","fb-ic")+"<span><b>答對了，好棒！</b> "+esc(q.ex)+"</span>";
  }else{
    btn.classList.add("wrong");
    if(window.petReact)petReact(false);
    quizWrong.push({q:q.q,right:q.opts[q.ans],mine:q.opts[i],ex:q.ex,subj:q.subj});
    fb.className="feedback show bad";
    fb.innerHTML=iconSVG("sprout-check","fb-ic")+"<span><b>差一點！正確答案是「"+esc(q.opts[q.ans])+"」。</b> "+esc(q.ex)+"</span>";
  }
  $("qScore").textContent="答對 "+quizScore+" 題 ★";
  setBar("qBar",(quizIdx+1)/quizQs.length);
  var next=$("qNext");
  next.innerHTML=(quizIdx===quizQs.length-1?"看成績":"下一題")+iconSVG("arrow-right");
  next.classList.remove("hidden");next.focus();
}
$("qNext").addEventListener("click",function(){
  if(quizIdx>=quizQs.length)return; /* 已經看過成績：同一回合不重複結算 */
  if(quizIdx<quizQs.length-1){quizIdx++;showQuestion()}else{quizIdx=quizQs.length;showResult()}
});
$("qQuit").addEventListener("click",function(){
  $("quizPlay").classList.add("hidden");
  $("quizSetup").classList.remove("hidden");
});
$("startQuiz").addEventListener("click",startQuiz);
function showResult(){
  $("quizPlay").classList.add("hidden");
  var total=quizQs.length,ratio=quizScore/total;
  var stars=ratio>=0.9?3:ratio>=0.6?2:ratio>=0.35?1:0;
  if(window.award)award(20,5,stars,"完成一回合練習");
  var title=ratio>=0.9?"太厲害了，幾乎全對！":ratio>=0.6?"做得很好，繼續保持！":ratio>=0.35?"有進步，再練一回合吧！":"沒關係，看完解析再挑戰一次！";
  var starHtml="";
  for(var i=0;i<3;i++)starHtml+='<span class="'+(i<stars?"":"off")+'">★</span>';
  var wrongHtml="";
  if(quizWrong.length){
    wrongHtml='<div class="wronglist"><h4>'+iconSVG("notebook","foot-ic")+'錯題整理（隔天再看一次最有效）</h4><ul>'+
      quizWrong.map(function(w){
        return "<li><b>["+esc(w.subj)+"]</b> "+esc(w.q)+"<br>你選「"+esc(w.mine)+"」，正解「<b>"+esc(w.right)+"</b>」——"+esc(w.ex)+"</li>";
      }).join("")+"</ul></div>";
  }else{
    wrongHtml='<p style="font-weight:900;color:var(--green2)">全部答對，沒有錯題！</p>';
  }
  var box=$("quizResult");
  box.innerHTML='<div class="result">'+(window.petResultHTML?petResultHTML():"")
    +'<div class="stars">'+starHtml+"</div><h3>"+title+"</h3>"+
    "<p>"+quizGrade+" 年級"+(quizSubject==="綜合"?"綜合挑戰":quizSubject)+"：答對 "+quizScore+" / "+total+" 題</p>"+
    wrongHtml+
    '<div class="qactions" style="justify-content:center;margin-top:24px">'+
    '<button class="btn solid" id="quizAgain">'+iconSVG("retry")+'再來一回合</button>'+
    '<button class="btn ghost" id="quizBack">'+iconSVG("swap")+'換年級／科目</button></div></div>';
  box.classList.remove("hidden");
  box.scrollIntoView({behavior:"smooth",block:"start"});
  $("quizAgain").onclick=startQuiz;
  $("quizBack").onclick=function(){
    box.classList.add("hidden");
    $("quizSetup").classList.remove("hidden");
  };
}

/* ═══════════ 字卡 ═══════════ */
var flashGrade=1,flashKind="chinese",flashOrder=[],flashPos=0,flashKnown={};
function flashDeck(){return FLASH[flashGrade][flashKind]}
function resetFlash(shuffleIt){
  var n=flashDeck().length;
  flashOrder=shuffleIt?shuffle(Array.from({length:n},function(_,i){return i}))
                      :Array.from({length:n},function(_,i){return i});
  flashPos=0;flashKnown={};
  showFlash();
}
function setFlashGrade(g){
  flashGrade=g;
  buildPills($("flashGrades"),GRADE_ITEMS,g,function(v){syncAllGrades(v)});
  buildPills($("flashKinds"),[{v:"chinese",t:"國語生字",ic:"subj-chinese"},{v:"english",t:"英文單字",ic:"subj-english"},{v:"idiom",t:"成語練習",ic:"subj-chinese"}],flashKind,function(k){flashKind=k;setFlashGrade(flashGrade)},true);
  resetFlash(false);
}
var flashSeq=0;
function showFlash(){
  var card=flashDeck()[flashOrder[flashPos]];
  var wasFlipped=$("flashCard").classList.contains("flipped");
  $("flashCard").classList.remove("flipped");
  var mySeq=++flashSeq;
  setTimeout(function(){
    if(mySeq!==flashSeq)return;
    /* 先問後答（2026-12-20）：國語、英文正面是意思（題目），翻過來是詞語／單字（答案）；成語卡本來就是正面出題 */
    if(flashKind==="idiom"){
      $("flashFront").textContent=card[0];$("flashFrontSub").textContent="";
      $("flashBack").textContent=card[2];$("flashBackSub").textContent="";
    }else{
      $("flashFront").textContent=card[2];
      $("flashFrontSub").textContent=flashKind==="chinese"?"想一想：這是哪個詞語？":"想一想：英文怎麼說？";
      $("flashBack").textContent=card[0];
      $("flashBackSub").textContent=[card[1],card[3]].filter(Boolean).join(" · ");
    }
  },wasFlipped?200:0);
  var known=Object.keys(flashKnown).length;
  $("flashCount").textContent=flashGrade+" 年級字卡 · 第 "+(flashPos+1)+" / "+flashOrder.length+" 張 · 已記住 "+known+" 張"+
    (known===flashOrder.length?" — 全部記住了，太棒了！":"");
}
$("flashCard").addEventListener("click",function(){this.classList.toggle("flipped")});
$("flashCard").addEventListener("keydown",function(e){
  if(e.key==="Enter"||e.key===" "){e.preventDefault();this.classList.toggle("flipped")}
});
$("flashNext").addEventListener("click",function(){flashPos=(flashPos+1)%flashOrder.length;showFlash()});
$("flashPrev").addEventListener("click",function(){flashPos=(flashPos-1+flashOrder.length)%flashOrder.length;showFlash()});
$("flashShuffle").addEventListener("click",function(){resetFlash(true)});
$("flashKnow").addEventListener("click",function(){
  if(!flashKnown[flashOrder[flashPos]]&&window.award)award(5,1,0,"記住一張字卡");
  flashKnown[flashOrder[flashPos]]=1;
  if(flashPos<flashOrder.length-1)flashPos++;
  showFlash();
});

/* ═══════════ 60 秒速算 ═══════════ */
var speedGrade=3,speedScore=0,speedTimer=null,speedLeft=60,speedBest={};
function setSpeedGrade(g){
  speedGrade=g;
  buildPills($("speedGrades"),GRADE_ITEMS,g,function(v){syncAllGrades(v)},true);
  $("speedBest").textContent=speedBest[g]?"你在 "+g+" 年級（"+diffOf(g).speed+" 秒）的最佳紀錄：答對 "+speedBest[g]+" 題":"";
}
function speedQuestion(){
  var m=makeMath(speedGrade,2);
  var opts=m.opts?shuffle(m.opts.slice(0,diffOf(speedGrade).opts)):mathOptions(m.ans,speedGrade);
  var right=m.ansText||fmt(m.ans);
  $("speedQ").textContent=m.q;
  $("speedQ").style.fontSize=m.q.length>18?"clamp(20px,4.4vw,28px)":"";
  var box=$("speedOpts");box.innerHTML="";
  opts.forEach(function(opt){
    var b=document.createElement("button");b.type="button";b.className="opt";
    b.innerHTML='<span class="k num">'+esc(opt)+"</span>";
    b.style.justifyContent="center";b.style.fontSize="21px";
    b.onclick=function(){
      if(opt===right){speedScore++;$("speedScore").textContent=speedScore;if(window.award)award(2,0,0,null,true)}
      speedQuestion();
    };
    box.appendChild(b);
  });
}
function startSpeed(){
  if(window.petSetBase)petSetBase("run");
  speedScore=0;speedLeft=diffOf(speedGrade).speed;
  $("speedIdle").classList.add("hidden");
  $("speedDone").classList.add("hidden");
  $("speedPlay").classList.remove("hidden");
  $("speedScore").textContent="0";$("speedTime").textContent=diffOf(speedGrade).speed;
  setBar("speedBar",1);
  speedQuestion();
  clearInterval(speedTimer);
  var start=Date.now();
  speedTimer=setInterval(function(){
    var total=diffOf(speedGrade).speed;
    speedLeft=total-(Date.now()-start)/1000;
    if(speedLeft<=0){endSpeed();return}
    $("speedTime").textContent=Math.ceil(speedLeft);
    setBar("speedBar",speedLeft/total);
  },100);
}
function endSpeed(){
  clearInterval(speedTimer);speedTimer=null;
  if(window.flushPendingLevelup)setTimeout(window.flushPendingLevelup,600);
  if(window.petSetBase){petSetBase("idle");setPetMood("happy",2000)}
  $("speedPet").innerHTML=window.petResultHTML?petResultHTML():"";
  $("speedPlay").classList.add("hidden");
  $("speedDone").classList.remove("hidden");
  if(!speedBest[speedGrade]||speedScore>speedBest[speedGrade])speedBest[speedGrade]=speedScore;
  var th=diffOf(speedGrade).speedStars;
  var stars=speedScore>=th[0]?3:speedScore>=th[1]?2:speedScore>=Math.max(2,Math.round(th[1]/2))?1:0;
  var html="";for(var i=0;i<3;i++)html+='<span class="'+(i<stars?"":"off")+'">★</span>';
  $("speedStars").innerHTML=html;
  $("speedTitle").textContent=diffOf(speedGrade).speed+" 秒答對 "+speedScore+" 題！";
  $("speedMsg").textContent=(stars===3?"速度超快，心算高手就是你！":stars===2?"很穩的速度，再挑戰看看能不能更快。":"慢慢來，答對比答快更重要，多練幾次就會變快。")+
    "（"+speedGrade+" 年級最佳紀錄："+speedBest[speedGrade]+" 題）";
}
$("speedStart").addEventListener("click",startSpeed);
$("speedAgain").addEventListener("click",startSpeed);

/* ═══════════ 學習單 ═══════════ */
var wsGrade=3,wsKind="math",wsItems=[],wsShowAns=false;
function setWsGrade(g){
  wsGrade=g;
  buildPills($("wsGrades"),GRADE_ITEMS,g,function(v){syncAllGrades(v)});
  buildPills($("wsKinds"),[{v:"math",t:"數學計算",ic:"subj-math"},{v:"idiom",t:"成語練習",ic:"subj-chinese"}] /* 國語生字、英文單字學習單已移除（2026-12-20 使用者要求） */,wsKind,
    function(k){wsKind=k;setWsGrade(wsGrade);genWorksheet()},true);
}
/* 學習單應用題情境池：每個情境模板在一張學習單最多出現一次 */
function wsScenarios(g){
  function R(a,b){return a+Math.floor(Math.random()*(b-a+1))}
  function P(arr){return arr[Math.floor(Math.random()*arr.length)]}
  var a,b,c,d;
  var pool=[];
  function add(q,ans){pool.push({q:q,a:String(ans)})}
  if(g===1){
    a=R(4,12);b=R(2,Math.min(8,20-a));add("籃子裡有 "+a+" 顆蘋果，媽媽又放進 "+b+" 顆，籃子裡現在有 ____ 顆蘋果。",a+b);
    a=R(8,18);b=R(2,a-3);add("小華有 "+a+" 顆氣球，飛走了 "+b+" 顆，還剩下 ____ 顆。",a-b);
    a=R(5,15);b=R(3,9);if(b===a)b++;add("排隊買票，前面有 "+a+" 人，後面有 "+b+" 人，加上自己，這一排共有 ____ 人。",a+b+1);
    a=R(6,16);b=R(2,a-2);add("書架上層有 "+a+" 本書，下層比上層少 "+b+" 本，下層有 ____ 本書。",a-b);
    b=P([10,20]);a=R(3,b-2);add("買一枝鉛筆 "+a+" 元，付了 "+b+" 元，老闆要找回 ____ 元。",b-a);
    a=R(3,9);add("一盤有 "+a+" 顆草莓，兩盤合起來有 ____ 顆草莓。",a*2);
    a=R(7,18);b=R(2,6);add("彩色筆一盒 "+a+" 支，借給同學 "+b+" 支，還剩 ____ 支。",a-b);
    a=R(4,9);add("小明今年 "+a+" 歲，哥哥比他大 3 歲，哥哥今年 ____ 歲。",a+3);
    a=P([10,20]);b=R(3,a-3);add("已經集了 "+b+" 張貼紙，還差 ____ 張就可以集滿 "+a+" 張。",a-b);
    a=R(2,9);add("數數看："+a+"、"+(a+2)+"、"+(a+4)+"、____，空格應該填幾？",a+6);
    a=R(9,18);b=R(3,8);add("一條繩子長 "+a+" 公分，剪掉 "+b+" 公分，還剩 ____ 公分。",a-b);
    a=R(5,14);b=R(2,7);add("公園裡有 "+a+" 隻鴿子，又飛來 "+b+" 隻，現在有 ____ 隻鴿子。",a+b);
    a=R(11,19);b=R(4,9);add("媽媽買了 "+a+" 顆橘子，全家吃掉 "+b+" 顆，還剩 ____ 顆。",a-b);
    a=P([3,6,9,12]);add("時鐘的短針指著 "+a+"，長針指著 12，現在是 ____ 點。",a);
  }else if(g===2){
    a=R(24,68);b=R(15,90-a);add("圖書館上午借出 "+a+" 本書，下午借出 "+b+" 本，今天共借出 ____ 本書。",a+b);
    a=R(45,95);b=R(18,a-15);add("一包貼紙有 "+a+" 張，用掉 "+b+" 張，還剩 ____ 張。",a-b);
    a=R(3,8);b=R(3,9);add("一盒有 "+b+" 顆巧克力，買 "+a+" 盒共有 ____ 顆。",a*b);
    a=P([50,100]);b=R(18,a-12);add("買一本筆記本 "+b+" 元，付 "+a+" 元，找回 ____ 元。",a-b);
    a=R(2,6);b=R(4,9);add("每排坐 "+b+" 位小朋友，"+a+" 排共坐 ____ 位。",a*b);
    a=R(15,45);b=R(12,40);add("一條緞帶長 "+a+" 公分，另一條長 "+b+" 公分，兩條接起來共 ____ 公分。",a+b);
    a=R(2,5);add(a+" 個半小時等於 ____ 分鐘。",a*30);
    a=R(3,9);b=R(4,9);c=R(2,9);add("一包餅乾 "+a+" 片，買 "+b+" 包再吃掉 "+c+" 片，還剩 ____ 片。",a*b-c);
    a=R(28,86);b=R(12,40);if(b>=a)b=12;add("小安有 "+a+" 元，小玲有 "+b+" 元，小安比小玲多 ____ 元。",a-b);
    a=R(2,9);b=R(3,9);add("把 "+(a*b)+" 顆糖平分給 "+a+" 位小朋友，每人分到 ____ 顆。",b);
    a=R(12,38);b=R(11,35);add("買橡皮擦 "+a+" 元、尺 "+b+" 元，一共要付 ____ 元。",a+b);
    a=P([100,200]);b=R(35,85);c=R(15,60);if(b+c>=a)c=15;add("帶 "+a+" 元買點心花了 "+b+" 元、飲料 "+c+" 元，還剩 ____ 元。",a-b-c);
    a=R(3,8);add("一星期有 7 天，"+a+" 星期共有 ____ 天。",a*7);
    a=R(14,60);b=R(5,25);add("鉛筆長 "+a+" 公分，剪短 "+b+" 公分後，剩下 ____ 公分。",a-b);
    a=R(4,9);b=R(3,8);add("教室有 "+a+" 排桌子，每排 "+b+" 張，教室共有 ____ 張桌子。",a*b);
    a=R(36,88);b=R(15,50);if(b>=a)b=15;add("操場跑一圈 "+a+" 公尺，已經跑了 "+b+" 公尺，還剩 ____ 公尺跑完一圈。",a-b);
  }else if(g===3){
    a=R(4,9);b=R(6,15);add("每箱裝 "+b+" 瓶果汁，"+a+" 箱共有 ____ 瓶。",a*b);
    b=R(3,9);c=R(4,15);add("把 "+(b*c)+" 顆彈珠平分給 "+b+" 人，每人分到 ____ 顆。",c);
    b=P([2,3,4,6]);a=R(2,9);add("一條繩子長 "+(a*b)+" 公分，它的 1/"+b+" 是 ____ 公分。",a);
    a=R(6,18);b=R(4,14);add("長方形花圃長 "+a+" 公尺、寬 "+b+" 公尺，圍一圈籬笆需要 ____ 公尺。",2*(a+b));
    a=R(2,6);b=R(10,50);add("看電影花了 "+a+" 小時 "+b+" 分鐘，一共是 ____ 分鐘。",a*60+b);
    a=R(3,9);b=R(25,60);c=R(20,90);add("買 "+a+" 本練習本，每本 "+b+" 元，又買一枝筆 "+c+" 元，共付 ____ 元。",a*b+c);
    a=R(2,8);b=R(100,900);add("從家裡到學校 "+a+" 公里 "+b+" 公尺，換算成公尺是 ____ 公尺。",a*1000+b);
    a=R(2,9);b=R(100,800);add("一袋米重 "+a+" 公斤 "+b+" 公克，換算成公克是 ____ 公克。",a*1000+b);
    a=R(2,6);b=R(100,900);add("水壺裝了 "+a+" 公升 "+b+" 毫升的水，換算成毫升是 ____ 毫升。",a*1000+b);
    b=R(4,9);c=R(3,7);a=R(Math.max(60,b*c+8),120);add("一本故事書有 "+a+" 頁，每天讀 "+b+" 頁，讀了 "+c+" 天，還剩 ____ 頁沒讀。",a-b*c);
    a=R(1200,6800);b=R(900,4000);add("圖書館有 "+a+" 本書，又新進 "+b+" 本，現在共有 ____ 本。",a+b);
    a=R(3000,9000);b=R(800,2500);add("操場一圈 "+a+" 公尺，已經跑了 "+b+" 公尺，還剩 ____ 公尺。",a-b);
    a=R(3,9);add("一打鉛筆有 12 枝，"+a+" 打共有 ____ 枝。",a*12);
    a=R(2,7);add(a+" 星期又 3 天，一共是 ____ 天。",a*7+3);
    a=R(15,85);add("把 "+a+" 四捨五入到十位，大約是 ____。",Math.round(a/10)*10);
    b=R(3,9);c=R(6,18);add("每排種 "+b+" 棵樹，種了 "+(b*c)+" 棵，一共種了 ____ 排。",c);
    a=R(4,12);b=R(3,9);add("長方形地毯長 "+a+" 公分、寬 "+b+" 公分，面積是 ____ 平方公分。",a*b);
    a=R(6,24);b=R(3,9);add("一盒有 "+a+" 顆糖，買 "+b+" 盒共有 ____ 顆。",a*b);
  }else if(g===4){
    a=R(6,20);b=R(5,16);add("長方形菜園長 "+a+" 公尺、寬 "+b+" 公尺，面積是 ____ 平方公尺。",a*b);
    a=R(8,24);b=R(6,18);add("長方形操場長 "+a+" 公尺、寬 "+b+" 公尺，跑一圈是 ____ 公尺。",2*(a+b));
    a=R(12,60);b=R(3,9);add("每箱蘋果 "+a+" 顆，買 "+b+" 箱共有 ____ 顆。",a*b);
    b=R(4,9);c=R(16,80);add("把 "+(b*c)+" 張色紙平分給 "+b+" 個小組，每組分到 ____ 張。",c);
    a=R(3,12);b=R(25,80);c=R(30,120);add("買 "+a+" 個麵包，每個 "+b+" 元，付了 "+(a*b+c)+" 元，找回 ____ 元。",c);
    a=P([35,40,45,50,55,60,65,70]);add("三角形兩個角分別是 "+a+" 度和 60 度，第三個角是 ____ 度。",120-a);
    a=R(2,9);b=R(3,8);add("一條緞帶長 "+a+" 公尺 "+(b*10)+" 公分，換算成公分是 ____ 公分。",a*100+b*10);
    a=R(15,90);b=R(2,9);add("每瓶水 "+a+" 毫升，"+b+" 瓶共有 ____ 毫升。",a*b);
    b=R(5,9);a=R(1,b-2);c=R(1,b-a-1);add("一條蛋糕吃了 "+a+"/"+b+"，又吃了 "+c+"/"+b+"，共吃了 ____（填分數）。",(a+c)+"/"+b);
    a=R(120,480);b=R(3,9);add("汽車 "+b+" 小時行駛 "+(a*b)+" 公里，平均每小時行駛 ____ 公里。",a);
    a=R(6,15);b=R(4,12);c=R(10,Math.min(60,a*b-6));add("圖書館每層書架放 "+b+" 本書，"+a+" 層書架借出 "+c+" 本後，架上還剩 ____ 本。",a*b-c);
    a=R(25,95);b=R(12,60);add("兩地相距 "+(a+b)+" 公里，已經走了 "+a+" 公里，還剩 ____ 公里。",b);
    a=R(4,12);b=R(3,9);add("正方形邊長 "+a+" 公分，周長是 ____ 公分。",a*4);
    a=R(3,9);b=R(12,40);add("每班 "+b+" 位學生，"+a+" 班共有 ____ 位學生。",a*b);
    a=R(4,6);b=R(15,55);add("從上午 9 點開始上課，經過 "+a+" 小時 "+b+" 分鐘，是下午 ____ 點 "+b+" 分（只填幾點）。",9+a-12);
    a=R(18,75);add("把 "+a*10+" 四捨五入到百位，大約是 ____。",Math.round(a*10/100)*100);
    b=R(6,12);a=R(2,b-1);add("把 "+a+"/"+b+" 化成最簡分數是 ____（填分數）。",(function(x,y){var m=x,n=y;while(n){var t=m%n;m=n;n=t}return (x/m)+"/"+(y/m)})(a,b));
    a=R(5,18);b=R(4,15);add("正方形地墊邊長 "+a+" 公分，面積是 ____ 平方公分。",a*a);
  }else if(g===5){
    a=R(3,12);b=R(3,10);c=R(2,9);add("長方體水箱長 "+a+" 公分、寬 "+b+" 公分、高 "+c+" 公分，體積是 ____ 立方公分。",a*b*c);
    a=P([10,20,25,40,50,75]);b=R(2,12)*20;add("全校 "+b+" 人，參加社團的占 "+a+"%，參加社團有 ____ 人。",b*a/100);
    a=R(60,95);b=R(60,95);c=R(60,95);if((a+b+c)%3)c+=3-(a+b+c)%3;add("三次測驗成績是 "+a+"、"+b+"、"+c+" 分，平均是 ____ 分。",(a+b+c)/3);
    a=P([6,8,9,12]);b=P([4,6,8,10]);add("公車每 "+a+" 分鐘一班、另一線每 "+b+" 分鐘一班，兩線同時發車後，____ 分鐘後會再次同時發車。",(function(x,y){var m=x,n=y;while(n){var t=m%n;m=n;n=t}return x*y/m})(a,b));
    a=R(4,15);b=R(3,12);add("三角形底 "+a+" 公分、高 "+b+" 公分，面積是 ____ 平方公分。",a*b/2);
    a=R(6,16);b=R(4,12);c=R(3,9);add("梯形上底 "+a+" 公分、下底 "+(a+b)+" 公分、高 "+c+" 公分，面積是 ____ 平方公分。",(2*a+b)*c/2);
    a=R(12,85)/10;if(a%1===0)a+=0.3;b=R(3,9);add("每公尺布料 "+fmt(a)+" 元，買 "+b+" 公尺要付 ____ 元。",fmt(a*b));
    b=R(2,9);c=R(12,68)/10;if(c%1===0)c+=0.2;add("把 "+fmt(b*c)+" 公升果汁平分裝進 "+b+" 瓶，每瓶裝 ____ 公升。",fmt(c));
    a=P([[1,2,1,3],[1,2,1,5],[2,3,1,4],[1,4,2,5],[3,4,1,3]]);add("一條繩子先用掉 "+a[0]+"/"+a[1]+" 公尺，又用掉 "+a[2]+"/"+a[3]+" 公尺，共用掉 ____ 公尺（填分數）。",(function(f){var l=f[1]*f[3];var m=l,n=0;var num=f[0]*f[3]+f[2]*f[1];var x=num,y=l;while(y){var t=x%y;x=y;y=t}return (num/x)+"/"+(l/x)})(a));
    a=R(15,80);b=R(3,9);add("每箱重 "+a+" 公斤，"+b+" 箱共重 ____ 公斤。",a*b);
    a=R(120,900);b=R(2,8);add("一桶水 "+a+" 毫升，"+b+" 桶共有 ____ 毫升。",a*b);
    a=R(3,9);b=R(24,90);add("每班 "+b+" 人，"+a+" 班共有 ____ 人。",a*b);
    a=P([12,18,24,30,36]);b=P([8,12,16,20]);add("把 "+a+" 顆糖和 "+b+" 顆巧克力平分裝袋、每袋一樣多，最多可裝 ____ 袋。",(function(x,y){while(y){var t=x%y;x=y;y=t}return x})(a,b));
    a=R(2,6);b=R(20,55);add("跑步 "+a+" 小時 "+b+" 分鐘，一共跑了 ____ 分鐘。",a*60+b);
    a=R(45,180);b=R(3,9);add("把 "+(a*b)+" 元平分給 "+b+" 人，每人分到 ____ 元。",a);
    a=R(6,20);add("正方體邊長 "+a+" 公分，體積是 ____ 立方公分。",a*a*a);
    a=R(25,95);b=R(2,9);add("每本書 "+a+" 元，買 "+b+" 本共 ____ 元。",a*b);
    a=P([20,25,40,50]);b=R(4,20)*25;add("定價 "+b+" 元的文具打折後便宜了 "+a+"%，便宜了 ____ 元。",b*a/100);
  }else{
    a=R(2,9);b=R(2,9);if(b===a)b=a===9?8:a+1;c=R(3,14);add("甲、乙兩數的比是 "+a+"："+b+"，甲是 "+(a*c)+"，乙是 ____。",b*c);
    a=R(2,9)*200;b=P([10,20,30,40,50]);add("定價 "+a+" 元的書打 "+(10-b/10)+" 折，售價是 ____ 元。",a*(100-b)/100);
    a=R(3,15);add("圓形花圃半徑 "+a+" 公尺，繞一圈大約 ____ 公尺（圓周率用 3.14）。",fmt(2*3.14*a));
    a=R(3,12);add("圓形池塘半徑 "+a+" 公尺，面積大約 ____ 平方公尺（圓周率用 3.14）。",fmt(3.14*a*a));
    a=P([40,50,60,70,80,90]);b=R(2,7);add("汽車時速 "+a+" 公里，開 "+b+" 小時共行駛 ____ 公里。",a*b);
    b=P([2,3,4,5,6]);a=b*R(30,60);add("騎車 "+b+" 小時共騎 "+a+" 公里，平均時速是 ____ 公里。",a/b);
    a=R(2,6);b=R(3,9);c=R(4,10);add("做 "+a+" 個蛋糕要用 "+b+" 杯麵粉，做 "+(a*c)+" 個要用 ____ 杯。",b*c);
    a=R(15,80);c=R(20,90);add("□ + "+a+" = "+(a+c)+"，□ 是 ____。",c);
    b=R(3,9);c=R(20,90);add(b+" × □ = "+(b*c)+"，□ 是 ____。",c);
    a=P([1000,2000,5000,10000,25000]);add("地圖比例尺 1："+a+"，地圖上 1 公分代表實際 ____ 公尺。",a/100);
    a=R(60,98);b=R(60,98);c=R(60,98);if((a+b+c)%3)c+=3-(a+b+c)%3;add("三科成績 "+a+"、"+b+"、"+c+" 分，平均是 ____ 分。",(a+b+c)/3);
    a=P([10,20,25,40,50]);b=R(4,20)*50;add("原價 "+b+" 元，漲價 "+a+"% 後是 ____ 元。",b*(100+a)/100);
    a=R(3,12);b=R(4,15);add("長方形長 "+a+" 公尺、寬 "+b+" 公尺，面積是 ____ 平方公尺。",a*b);
    a=R(2,9);b=R(15,60);add("每箱 "+b+" 瓶飲料，買 "+a+" 箱共有 ____ 瓶。",a*b);
    b=R(4,12);c=R(25,90);add("把 "+(b*c)+" 元平分給 "+b+" 人，每人分到 ____ 元。",c);
    a=P([2,3,4]);b=R(4,16)*5;add("一袋米的 "+a+"/5 是 "+(b*a/5)+" 公斤，這袋米原來有 ____ 公斤。",b);
    a=R(3,10);b=R(3,9);c=R(2,8);add("長方體長 "+a+" 公分、寬 "+b+" 公分、高 "+c+" 公分，體積是 ____ 立方公分。",a*b*c);
    a=R(120,600);b=R(15,90);add("全長 "+a+" 公里的路程已經走了 "+b+" 公里，還剩 ____ 公里。",a-b);
  }
  /* 擴充情境：讓題型類別去重後仍能補滿一張學習單 */
  if(g===1){
    a=P([6,8,10,12,14,16]);add(a+" 顆糖平分給 2 位小朋友，每人分到 ____ 顆。",a/2);
    a=R(4,12);add("小明排隊排在第 "+a+" 個，他前面有 ____ 人。",a-1);
    a=R(3,9);b=R(3,9);add("買貼紙 "+a+" 元、橡皮擦 "+b+" 元，一共要付 ____ 元。",a+b);
    add("正方形有 ____ 個邊。",4);
    a=R(6,15);b=R(2,6);add("樹上有 "+a+" 隻鳥，飛走 "+b+" 隻，樹上還剩 ____ 隻。",a-b);
    a=R(4,11);b=R(3,8);add("書包裡有 "+a+" 枝筆，再放進 "+b+" 枝，書包裡有 ____ 枝筆。",a+b);
    add("今天是星期三，再過 2 天是星期____。","五");
    a=R(11,19);b=R(3,8);add("媽媽買了 "+a+" 顆蛋，打破 "+b+" 顆，還剩 ____ 顆。",a-b);
  }else if(g===2){
    a=R(3,9);b=R(3,9);add("□ × "+b+" = "+(a*b)+"，□ 是 ____。",a);
    a=R(2,8);add(a+" 公尺等於 ____ 公分。",a*100);
    a=R(3,8);add("一打鉛筆有 12 枝，"+a+" 打共有 ____ 枝。",a*12);
    a=R(30,90);b=R(5,25);add("一本故事書有 "+a+" 頁，已經讀了 "+b+" 頁，還剩 ____ 頁。",a-b);
    a=P([1,2,3]);add("下午 "+a+" 點再過 2 小時，是下午 ____ 點。",a+2);
    add("面向東方站好，右手邊是____方。","南");
    add("長方形有 ____ 個直角。",4);
    a=R(35,85);b=R(20,60);if(b===a)b+=5;
    add("小安有 "+a+" 張卡片，小玲有 "+b+" 張，卡片比較多的是____。",a>b?"小安":"小玲");
  }else if(g===3){
    a=R(21,99);add(a+" 是奇數還是偶數？____。",a%2?"奇數":"偶數");
    a=R(11,59)/10;b=R(11,49)/10;add(fmt(a)+" + "+fmt(b)+" = ____。",fmt(a+b));
    b=R(3,9);c=R(3,12);d=R(1,b-1);add((b*c+d)+" ÷ "+b+"，餘數是 ____。",d);
    add("面向北方站好，右手邊是____方。","東");
    a=R(100,900);add(a+" 的下一個數是 ____。",a+1);
    a=R(2,6);add(a+" 公升的果汁裝進每瓶 500 毫升的瓶子，可以裝 ____ 瓶。",a*2);
    add("三角形有 ____ 個角。",3);
    a=R(12,48);b=R(3,9);add("每排坐 "+b+" 位，"+a+" 位小朋友大約需要 ____ 排才坐得下。",Math.ceil(a/b));
  }else if(g===4){
    var fc=P([[12,6],[18,6],[24,8],[30,8],[36,9]]);
    add(fc[0]+" 的因數共有 ____ 個。",fc[1]);
    a=R(3,9);add(a+" 的倍數中，最小的三位數是 ____。",Math.ceil(100/a)*a);
    a=R(35,95)/10;b=R(11,34)/10;add(fmt(a)+" − "+fmt(b)+" = ____。",fmt(a-b));
    a=R(20,80);add("兩個角合起來是直角，其中一個是 "+a+" 度，另一個是 ____ 度。",90-a);
    a=R(2,9);add(a+" 萬等於 ____。",a*10000);
    add("長方形的對邊互相____。","平行");
    a=R(3,9);b=R(12,40);add("每班 "+b+" 位學生，"+a+" 班共有 ____ 位學生。",a*b);
    a=R(120,480);b=R(3,9);add("把 "+(a*b)+" 張色紙平分給 "+b+" 個小組，每組分到 ____ 張。",a);
  }else if(g===5){
    a=R(4,15);b=R(3,12);add("平行四邊形底 "+a+" 公分、高 "+b+" 公分，面積是 ____ 平方公分。",a*b);
    a=R(6,16);b=R(4,12);add("菱形兩條對角線長 "+a+" 公分和 "+b+" 公分，面積是 ____ 平方公分。",a*b/2);
    add("正方形有 ____ 條對稱軸。",4);
    a=R(18,32);b=R(2,8);add("早上氣溫 "+a+" 度，中午升高 "+b+" 度，中午氣溫是 ____ 度。",a+b);
    a=R(2,9);b=R(2,9);add("座標點（"+a+"，"+b+"）的橫座標是 ____。",a);
    a=R(50,90);b=R(30,70);c=R(20,60);add("四邊形三個角是 "+a+" 度、"+b+" 度、"+c+" 度，第四個角是 ____ 度。",360-a-b-c);
    a=R(3,9);b=R(2,8);add("每箱重 "+a+" 公斤，"+b+" 箱共重 ____ 公斤。",a*b);
    a=R(120,900);b=R(2,8);add("一桶水 "+a+" 毫升，"+b+" 桶共有 ____ 毫升。",a*b);
  }else{
    a=R(3,12);add("正方體邊長 "+a+" 公分，表面積是 ____ 平方公分。",6*a*a);
    add("最小的質數是 ____。",2);
    a=P([12,18,24,30]);b=P([8,12,16,20]);
    add(a+" 和 "+b+" 的最大公因數是 ____。",(function(x,y){while(y){var t=x%y;x=y;y=t}return x})(a,b));
    a=P([35,40,45,50,55,60]);add("三角形兩個角是 "+a+" 度和 70 度，第三個角是 ____ 度。",110-a);
    add("等腰三角形有 ____ 條對稱軸。",1);
    a=R(2,9);add(a+" 公升等於 ____ 毫升。",a*1000);
    a=R(2,6);b=R(15,50);add(a+" 小時 "+b+" 分鐘等於 ____ 分鐘。",a*60+b);
    a=R(1000,9000);add("本金 "+a+" 元，年利率 2%，存一年利息是 ____ 元。",a*2/100);
  }
  /* 擴充情境二：高年級題數多，確保類別去重後仍補滿 */
  if(g===4){
    add("面向南方站好，左手邊是____方。","東");
    a=P([4,6,9,11]);add(a+" 月有 ____ 天。",30);
    a=R(101,999);add(a+" 是奇數還是偶數？____。",a%2?"奇數":"偶數");
    a=R(1000,9000);add(a+" 的下一個數是 ____。",a+1);
    a=R(35,95)/10;b=R(15,90)/10;if(b===a)b+=0.5;
    add(fmt(a)+" 和 "+fmt(b)+"，比較大的是 ____。",fmt(Math.max(a,b)));
    b=R(4,9);c=R(6,15);d=R(1,b-1);add((b*c+d)+" ÷ "+b+"，餘數是 ____。",d);
    add("等腰三角形有 ____ 條對稱軸。",1);
    a=R(2,9);b=R(1,9);add("數字 "+(a*1000+b*100)+" 的千位數字是 ____。",a);
    b=R(3,9);a=R(Math.max(500,b*b*10+40),900);add("一本書 "+a+" 頁，每天讀 "+b*10+" 頁，讀了 "+b+" 天，還剩 ____ 頁。",a-b*b*10);
    a=R(25,80);b=R(15,60);add("買文具花了 "+a+" 元、書花了 "+b+" 元，一共花了 ____ 元。",a+b);
  }else if(g===5){
    add("面向西方站好，右手邊是____方。","北");
    a=R(1001,9999);add(a+" 是奇數還是偶數？____。",a%2?"奇數":"偶數");
    a=R(10000,90000);add(a+" 的下一個數是 ____。",a+1);
    b=R(4,9);c=R(12,25);d=R(1,b-1);add((b*c+d)+" ÷ "+b+"，餘數是 ____。",d);
    a=R(2,9);b=R(1,9);add("數字 "+(a*10000+b*1000)+" 的萬位數字是 ____。",a);
    b=R(4,9);a=R(Math.max(500,b*b*10+40),900);add("一本書 "+a+" 頁，每天讀 "+b*10+" 頁，讀了 "+b+" 天，還剩 ____ 頁。",a-b*b*10);
    a=R(120,480);b=R(80,360);add("買書花了 "+a+" 元、文具花了 "+b+" 元，一共花了 ____ 元。",a+b);
    a=R(35,95);b=R(15,Math.min(60,a-5));add("小安收集了 "+a+" 張卡片，送給同學 "+b+" 張，還剩 ____ 張。",a-b);
    a=R(4,12);b=R(15,40);add("每排種 "+b+" 棵樹苗，種了 "+a+" 排，共種了 ____ 棵。",a*b);
    a=R(6,15);b=R(3,9);add("做一個手工要 "+b+" 分鐘，做 "+a+" 個手工共要 ____ 分鐘。",a*b);
  }else if(g===6){
    add("面向東方站好，左手邊是____方。","北");
    a=R(10001,99999);add(a+" 是奇數還是偶數？____。",a%2?"奇數":"偶數");
    a=R(100000,900000);add(a+" 的下一個數是 ____。",a+1);
    b=R(6,12);c=R(15,40);d=R(1,b-1);add((b*c+d)+" ÷ "+b+"，餘數是 ____。",d);
    a=R(2,9);b=R(1,9);add("數字 "+(a*100000+b*10000)+" 的十萬位數字是 ____。",a);
    a=R(800,1400);b=R(5,12);add("一本書 "+a+" 頁，每天讀 "+b*5+" 頁，讀了 "+b+" 天，還剩 ____ 頁。",a-b*b*5);
    a=R(320,980);b=R(150,760);add("買書花了 "+a+" 元、文具花了 "+b+" 元，一共花了 ____ 元。",a+b);
    a=R(85,240);b=R(30,Math.min(120,a-10));add("小安收集了 "+a+" 張卡片，送給同學 "+b+" 張，還剩 ____ 張。",a-b);
    a=R(6,18);b=R(24,60);add("每排種 "+b+" 棵樹苗，種了 "+a+" 排，共種了 ____ 棵。",a*b);
    a=R(8,20);b=R(4,12);add("做一個手工要 "+b+" 分鐘，做 "+a+" 個手工共要 ____ 分鐘。",a*b);
    a=R(18,32);b=R(3,9);add("早上氣溫 "+a+" 度，晚上下降 "+b+" 度，晚上氣溫是 ____ 度。",a-b);
    a=R(3,12);b=R(3,12);add("座標點（"+a+"，"+b+"）的縱座標是 ____。",b);
  }
  return shuffle(pool);
}
function wsCategory(q){
  if(/表面積/.test(q))return "surface-area";
  if(/菱形/.test(q))return "rhombus";
  if(/三角形/.test(q))return "triangle";
  if(/梯形/.test(q))return "trapezoid";
  if(/圓/.test(q))return "circle";
  if(/長方形|正方形|平行四邊形|周長|面積/.test(q))return "rect-geometry";
  if(/長方體|正方體|體積/.test(q))return "volume";
  if(/\d+\/\d+|分數|最簡/.test(q))return "fraction";
  if(/小時|分鐘|星期|時鐘|幾點/.test(q))return "time";
  if(/公尺|公分|公里|公斤|公克|公升|毫升|平方公尺|公頃/.test(q))return "unit";
  if(/找回|售價|定價|打.*折|%|利息/.test(q))return "money-percent";
  if(/平分|每人分到|每組分到|每瓶裝/.test(q))return "sharing";
  if(/平均/.test(q))return "average";
  if(/最小公倍數|最大公因數|因數|倍數/.test(q))return "factor-multiple";
  if(/比是|比例|比值|甲：乙|做.*個蛋糕/.test(q))return "ratio";
  if(/時速|速率|行駛|騎車/.test(q))return "speed";
  if(/四捨五入|大約是幾/.test(q))return "rounding";
  if(/餘數/.test(q))return "remainder";
  if(/□/.test(q))return "missing";
  return null;
}
function wsTemplateKey(q){
  return q.replace(/★/g,"").replace(/____/g,"#").replace(/幾/g,"#")
    .replace(/\d+(\.\d+)?(\/\d+)?/g,"#").replace(/[？?]/g,"#")
    .replace(/[，。：、\s]/g,"").replace(/#+$/,"");
}
function genWorksheet(){
  wsShowAns=false; /* 新學習單先藏答案，避免上一張的答案狀態帶過來重複出現 */
  wsItems=[];
  if(wsKind==="math"){
    /* 同一模板（數字正規化後相同）每張最多 1 次：計算題與應用情境各取一部分 */
    var seen={},seenTpl={},seenCat={},tries=0,target=diffOf(wsGrade).ws;
    var calcTarget=Math.ceil(target/2);
    while(wsItems.length<calcTarget&&tries<target*60){
      tries++;
      var m=makeMath(wsGrade,wsItems.length<calcTarget/3?1:wsItems.length<calcTarget*2/3?2:3);
      var tpl=wsTemplateKey(m.q),cat=wsCategory(m.q);
      if(seen[m.q]||seenTpl[tpl]||(cat&&seenCat[cat]))continue;
      seen[m.q]=1;seenTpl[tpl]=1;if(cat)seenCat[cat]=1;
      var qq=m.q.replace(/= \?$/,"= ____").replace(/是多少元？$/,"是 ____ 元")
        .replace(/是多少？$/,"是 ____").replace(/多少元？$/,"____ 元")
        .replace(/多少？$/,"____").replace(/幾/g,"____");
      if(qq.indexOf("____")<0)qq=qq.replace(/？$/,"")+"：____";
      wsItems.push({q:qq,a:m.ansText||fmt(m.ans)});
    }
    var scenarios=wsScenarios(wsGrade);
    for(var si=0;si<scenarios.length&&wsItems.length<target;si++){
      var stpl=wsTemplateKey(scenarios[si].q),scat=wsCategory(scenarios[si].q);
      if(seen[scenarios[si].q]||seenTpl[stpl]||(scat&&seenCat[scat]))continue;
      seen[scenarios[si].q]=1;seenTpl[stpl]=1;if(scat)seenCat[scat]=1;
      wsItems.push(scenarios[si]);
    }
    /* 情境池若仍不足（理論上不會），再以未用過模板的計算題補滿 */
    tries=0;
    while(wsItems.length<target&&tries<target*60){
      tries++;
      var m2=makeMath(wsGrade,2),tpl2=wsTemplateKey(m2.q),cat2=wsCategory(m2.q);
      if(seen[m2.q]||seenTpl[tpl2]||(cat2&&seenCat[cat2]))continue;
      seen[m2.q]=1;seenTpl[tpl2]=1;if(cat2)seenCat[cat2]=1;
      wsItems.push({q:m2.q.replace(/= \?$/,"= ____"),a:m2.ansText||fmt(m2.ans)});
    }
    wsItems=shuffle(wsItems);
  }else if(wsKind==="idiom"){
    /* 成語學習單：用 44b 號檔 500 個成語，依年級＋學期進度只出到本月教過的，
       本月新成語約占一半；例句填空與看意思猜成語交替。 */
    var SEQ=[9,10,11,12,1,2,3,4,5,6],nowM=new Date().getMonth()+1,nowI=SEQ.indexOf(nowM);
    if(nowI<0)nowI=SEQ.length; /* 7、8 月暑假＝全學年複習 */
    var byMon=(window.IDIOM_TERM&&IDIOM_TERM[wsGrade])||{},pool=[],seenW={};
    SEQ.forEach(function(m,mi){
      if(mi>nowI)return;
      String(byMon[m]||"").split(";").forEach(function(x){
        var pt=x.split("|"),w=(pt[0]||"").trim(),mean=(pt[1]||"").trim(),sent=(pt[2]||"").trim();
        if(!w||!mean||!sent||seenW[w])return;seenW[w]=1;
        pool.push({front:w,sub:mean,back:w,extra:mean,sent:sent,mon:m});
      });
    });
    var target2=Math.min(diffOf(wsGrade).ws,pool.length);
    var curP=shuffle(pool.filter(function(it){return it.mon===nowM}));
    var backP=shuffle(pool.filter(function(it){return it.mon!==nowM}));
    var takeCur=Math.min(curP.length,Math.ceil(target2/2));
    wsItems=shuffle(curP.slice(0,takeCur).concat(backP.slice(0,target2-takeCur)));
    if(wsItems.length<target2)wsItems=wsItems.concat(curP.slice(takeCur,takeCur+(target2-wsItems.length)));
    wsItems.forEach(function(it,i){
      it.fill=i%2===0;
      it.q=it.fill?it.sent:("「"+it.extra+"」是哪個成語？____");
      it.a=it.front;
    });
  }else{
    var base=((FLASH[wsGrade]||{})[wsKind]||[]).map(function(c){
      return{front:c[0],sub:c[1],back:c[2],extra:c[3]};
    });
    var term=(window.FLASH_TERM&&FLASH_TERM[wsKind==="chinese"?"zh":"en"]&&FLASH_TERM[wsKind==="chinese"?"zh":"en"][wsGrade])||{};
    var SEQ2=[9,10,11,12,1,2,3,4,5,6],nowM2=new Date().getMonth()+1,nowI2=SEQ2.indexOf(nowM2);
    if(nowI2<0)nowI2=SEQ2.length-1;
    var seenF={};base.forEach(function(it){seenF[it.front]=1});
    SEQ2.slice(0,nowI2+1).forEach(function(m){
      String(term[m]||"").split(";").forEach(function(x){
        var p=x.split("|"),w=(p[0]||"").trim(),mean=(p[1]||"").trim();
        if(!w||!mean||seenF[w])return;seenF[w]=1;
        base.push({front:w,sub:"",back:mean,extra:""});
      });
    });
    wsItems=shuffle(base).slice(0,Math.min(12,base.length));
  }
  /* 同一題/同一字在一張學習單只出現一次，答案也就不會重複 */
  var seenItem={};
  wsItems=wsItems.filter(function(it){
    var k=wsKind==="math"?it.q:it.front;
    if(seenItem[k])return false;seenItem[k]=1;return true;
  });
  renderWorksheet();
}
function worksheetTitle(){
  return wsGrade+" 年級 · "+(wsKind==="math"?"數學計算學習單":wsKind==="chinese"?"國語生字描寫學習單":wsKind==="idiom"?"成語練習學習單":"英文單字學習單");
}
function worksheetNote(){
  if(wsKind==="idiom"){var m=new Date().getMonth()+1;return (m===7||m===8)?"暑假複習全學年成語：例句填空、看意思猜成語。":"依學期進度出題：到 "+m+" 月為止教過的成語，例句填空、看意思猜成語。"}
  if(wsKind!=="math")return wsGrade<=2?"大聲唸出來，再描寫一次。":"先自己想意思，再描寫並造句。";
  return wsGrade===1?"可以畫圈圈、用手指數一數，慢慢算。":
    wsGrade===2?"記得進位和借位，算完檢查一次。":
    wsGrade<=4?"寫出計算過程，單位不要忘記。":
    "寫出完整算式，檢查小數點和單位。";
}
var WS_RADICAL={"日":"日部|日出、日光、日子","月":"月部|月亮、月餅、月光","山":"山部|大山、山坡、山頂","水":"水部|水果、河水、喝水","火":"火部|火車、大火、火山","木":"木部|木頭、木瓜、樹木","人":"人部|人們、大人、好人","口":"口部|口渴、人口、門口","春":"日部|春天、春風、春雨","秋":"禾部|秋天、秋風、秋葉","朋":"月部|朋友、親朋、朋輩","學":"子部|學習、學校、學生","校":"木部|學校、校園、校長","快":"心部（忄）|快樂、快速、快跑","樂":"木部|快樂、音樂、樂器","園":"囗部|花園、公園、校園","專":"寸部|專心、專門、專家","注":"水部（氵）|注意、專注、注音","植":"木部|植物、植樹、種植","磁":"石部|磁鐵、磁力、磁場","鄉":"邑部（阝）|家鄉、故鄉、鄉村","圖":"囗部|地圖、圖書、圖片","成":"戈部|成語、成功、完成","語":"言部|語文、語言、成語","擬":"手部（扌）|擬人、模擬、擬定","迫":"辵部（辶）|迫不及待、急迫、壓迫","電":"雨部|電路、電池、電燈","昆":"日部|昆蟲、昆蟲的一生","灣":"水部（氵）|台灣、海灣、港灣","島":"山部|島嶼、寶島、小島","修":"人部（亻）|修辭、修改、修理","辭":"辛部|修辭、辭典、言辭","議":"言部|議論文、會議、建議","論":"言部|議論文、討論、理論","鍥":"金部（釒）|鍥而不捨、鍥刻","捨":"手部（扌）|鍥而不捨、捨不得、捨棄","影":"彡部|影子、電影、影響","酸":"酉部|酸性、酸梅、酸雨","鹼":"鹵部|鹼性、鹼水","史":"口部|歷史、史書、歷史課","悅":"心部（忄）|喜悅、悅耳、愉悅","故":"攴部（攵）|溫故知新、故鄉、故事","劍":"刀部（刂）|刻舟求劍、寶劍、劍客","遺":"辵部（辶）|遺傳、遺失、遺跡","傳":"人部（亻）|遺傳、傳說、傳遞","權":"木部|權利、權力、授權","義務":"羊部（義）|公民義務、義務教育","暖":"日部|暖化、溫暖、暖氣"};
function wsWords(it){var r=WS_RADICAL[it.front];if(!r)return"";var ex=(it.sub||"").split(/[・·]/).pop().trim();return r.split("|")[1].split("、").filter(function(w){return w.trim()&&w.trim()!==ex}).join("、")}
function wsRadical(it){var r=WS_RADICAL[it.front];if(!r)return"";var a=r.split("|"),w=wsWords(it);return '<span class="ws-rad-pill">部首：'+esc(a[0])+'</span>'+(w?'<div class="ws-wordline">造詞：'+w.split("、").map(function(x){return '<span class="ws-word">'+esc(x)+'</span>'}).join("、")+'</div>':"")}
function wsCells(it,print){var st=print?"display:inline-block;width:64px;height:64px;border:2px solid #999;vertical-align:middle;text-align:center;line-height:64px;font-size:51px;font-family:'DFKai-SB','BiauKai','KaiTi','標楷體',serif;background:linear-gradient(to right,transparent 49%,#ddd 49%,#ddd 51%,transparent 51%),linear-gradient(to bottom,transparent 49%,#ddd 49%,#ddd 51%,transparent 51%)":"";
 return '<div class="ws-cells"'+(print?' style="display:inline-block;vertical-align:middle;margin-left:12px"':'')+'><span class="ws-cell"'+(print?' style="'+st+'"':'')+'></span><span class="ws-cell"'+(print?' style="'+st+'"':'')+'></span><span class="ws-cell"'+(print?' style="'+st+'"':'')+'></span></div>'}
/* 範例字：大田字格＋虛線空心字，讓孩子照著描（SVG 才能畫虛線字） */
function wsTrace(it,print){
  var f="DFKai-SB,BiauKai,KaiTi,標楷體,TW-Kai,serif",sz=print?120:"100%";
  return '<svg class="ws-trace" viewBox="0 0 100 100" width="'+(print?120:"")+'" height="'+(print?120:"")+'" role="img" aria-label="照著虛線描「'+esc(it.front)+'」"'+(print?' style="vertical-align:middle"':'')+'>'
    +'<rect x="1.5" y="1.5" width="97" height="97" rx="4" fill="#fff" stroke="#9db8b0" stroke-width="2.4"/>'
    +'<path d="M50 3V97M3 50H97" stroke="#c9d8d3" stroke-width="1.2" stroke-dasharray="4 3"/>'
    +'<text x="50" y="53" text-anchor="middle" dominant-baseline="middle" font-family="'+f+'" font-size="80" fill="none" stroke="#7d8f8a" stroke-width="1.3" stroke-dasharray="3.2 2.4" stroke-linejoin="round">'+esc(it.front)+'</text></svg>';
}
/* 英文描寫：四線格（中線虛線）＋虛線空心字，一個單字一格，不會從字中間斷行；trace=false 是空白格自己寫 */
function wsEnLine(word,print,trace){
  var w=Math.max(120,Math.round(String(word).length*23+24)),h=64;
  var t=trace?'<text x="12" y="46" font-family="Arial,Helvetica,sans-serif" font-size="40" textLength="'+(w-24)+'" lengthAdjust="spacingAndGlyphs" fill="none" stroke="#7d8f8a" stroke-width="1.1" stroke-dasharray="2.6 2">'+esc(word)+"</text>":"";
  return '<svg class="ws-en-line" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'"'+(print?' style="vertical-align:middle;margin:4px 6px 4px 0"':'')+' role="img" aria-label="'+(trace?"照虛線描 "+esc(word):"空白格，自己寫一次")+'">'
    +'<path d="M2 16H'+(w-2)+'M2 46H'+(w-2)+'" stroke="#9db8b0" stroke-width="1.4"/>'
    +'<path d="M2 31H'+(w-2)+'" stroke="#c9d8d3" stroke-width="1.2" stroke-dasharray="5 4"/>'
    +'<path d="M2 58H'+(w-2)+'" stroke="#dde7e3" stroke-width="1.2"/>'+t+"</svg>";
}
function renderWorksheet(){
  var wsIc=wsKind==="math"?"subj-math":wsKind==="chinese"?"brush":wsKind==="idiom"?"subj-chinese":"subj-english";
  var html="<h3>"+iconSVG(wsIc,"ws-ic")+worksheetTitle()+"</h3>"+
    '<div class="ws-meta"><span class="nb">姓名：＿＿＿＿＿＿</span>　<span class="nb">日期：＿＿月＿＿日</span>　<span class="nb">得分：＿＿＿＿</span></div>'+
    '<div class="ws-meta" style="margin-top:-10px">'+esc(worksheetNote())+"（"+wsGrade+" 年級難度）</div>";
  if(wsKind==="math"||wsKind==="idiom"){
    html+='<div class="ws-grid"'+(wsKind==="idiom"?' style="grid-template-columns:1fr"':"")+'>'+wsItems.map(function(it,i){
      var qh=esc(it.q);
      /* 顯示答案時直接填進空格（紅字），不用捲到最下面找 */
      if(wsShowAns){var an='<span class="ws-ans">'+esc(it.a)+"</span>";qh=/_{3,}/.test(qh)?qh.replace(/_{3,}([。，？！、）]?)/,function(m,pu){return '<span class="ws-ans-keep">'+an+pu+"</span>"}):qh+" "+an}
      return "<div>"+(i+1)+". "+qh+"</div>";
    }).join("")+"</div>";
  }else{
    html+='<div class="ws-words'+(wsKind==="chinese"?" ws-zh":"")+'">'+wsItems.map(function(it){
      if(wsKind==="chinese"){var rad=wsRadical(it),pill=rad.indexOf('ws-wordline')>0?rad.split('<div class="ws-wordline">')[0]:rad,line=rad.indexOf('ws-wordline')>0?'<div class="ws-wordline">'+rad.split('<div class="ws-wordline">')[1]:"";
        return '<div class="w"><div class="ws-head"><b>'+esc(it.front)+'</b><span class="ws-sub">'+esc(it.sub)+"</span>"+pill+"</div>"+'<div class="ws-zh-body">'+(line||'<div class="ws-wordline"></div>')+'<div class="ws-trace-box">'+wsTrace(it)+'<span class="ws-trace-tip">照虛線描</span></div></div>'+wsCells(it)+"</div>"}
      return '<div class="w ws-en"><b>'+esc(it.front)+"</b><span>"+esc(it.sub)+
        '</span><div class="ws-en-row">'+wsEnLine(it.front,false,true)+wsEnLine(it.front,false,true)+"</div>"+
        '<span class="ws-en-lab">自己寫一次：</span><div class="ws-en-row">'+wsEnLine(it.front,false,false)+"</div></div>";
    }).join("")+"</div>";
  }
  if(wsShowAns){
    /* 答案集中在底部只出現一次；隱藏時整區不產生，切換乾淨不殘留 */
    html+='<div class="ws-answer-box"><h4>答案</h4><p>'+
      wsItems.map(function(it,i){
        return wsKind==="math"?(i+1)+". "+esc(it.a)
          :wsKind==="idiom"?(i+1)+". "+esc(it.front)+"（"+esc(it.extra)+"）"
          :esc(it.front)+"："+esc(it.back)+(it.extra?"（"+esc(it.extra)+"）":"");
      }).join("　")+"</p></div>";
  }
  html+='<p class="ws-source">出處：怪獸團長與 AI 協同製作・玩學教育天地｜可供個人、親子共學與學校課堂免費列印，未經授權不得營利使用</p>';
  $("wsPreview").innerHTML=html;
  $("wsAnswers").innerHTML=iconSVG("eye")+(wsShowAns?"隱藏答案":"顯示答案");
  $("wsAnswers").setAttribute("aria-pressed",wsShowAns?"true":"false");
}
$("wsGen").onclick=genWorksheet;
$("wsAnswers").onclick=function(){
  wsShowAns=!wsShowAns;renderWorksheet();
  /* 生字、單字沒有空格可填答案：打開時捲到下方答案區 */
  if(wsShowAns&&wsKind!=="math"&&wsKind!=="idiom"&&wsKind!=="unit"){var box=document.querySelector("#wsPreview .ws-answer-box");if(box)box.scrollIntoView({behavior:"smooth",block:"center"})}
};
$("wsDownload").addEventListener("click",function(){
  var body;
  if(wsKind==="math"){
    body=wsItems.map(function(it,i){return "<p>"+(i+1)+". "+esc(it.q)+"</p>"}).join("")+
      "<hr><h3>答案</h3><p>"+wsItems.map(function(it,i){return (i+1)+". "+esc(it.a)}).join("　")+"</p>";
  }else if(wsKind==="idiom"){
    body=wsItems.map(function(it,i){return "<p>"+(i+1)+". "+esc(it.q)+"</p>"}).join("")+
      "<hr><h3>答案</h3>"+wsItems.map(function(it,i){
        return "<p>"+(i+1)+". <b>"+esc(it.front)+"</b>："+esc(it.extra)+"。例句："+esc(it.sent.replace("____",it.front))+"</p>";
      }).join("");
  }else{
    body=wsItems.map(function(it){
      if(wsKind==="chinese"){var r=(WS_RADICAL[it.front]||"").split("|");
        return "<div style='border:1.5px dashed #bbb;border-radius:12px;padding:12px 16px;margin:12px 0'><div style='white-space:nowrap'><b style='font-size:30px;vertical-align:middle'>"+esc(it.front)+"</b> <span style='vertical-align:middle'>"+esc(it.sub)+"</span> <span style='vertical-align:middle;background:#eef6f2;border-radius:999px;padding:2px 10px;white-space:nowrap'>部首："+esc(r[0]||"")+"</span></div>"+(wsWords(it)?"<div style='margin-top:4px'>造詞："+wsWords(it).split("、").map(function(x){return "<span style='white-space:nowrap'>"+esc(x)+"</span>"}).join("、")+"</div>":"")+"<div style='margin-top:8px;white-space:nowrap'>"+wsTrace(it,true)+wsCells(it,true)+"</div></div>"}
      return "<div style='margin:14px 0;page-break-inside:avoid'><p style='font-size:22px;margin:0 0 6px'><b>"+esc(it.front)+"</b>（"+esc(it.sub)+"）</p>"+wsEnLine(it.front,true,true)+" "+wsEnLine(it.front,true,true)+" "+wsEnLine(it.front,true,false)+"</div>";
    }).join("")+"<hr><h3>答案</h3>"+wsItems.map(function(it){
      return "<p>"+esc(it.front)+"："+esc(it.back)+"（"+esc(it.extra)+"）</p>";
    }).join("");
  }
  var doc="<!doctype html><html lang='zh-Hant'><head><meta charset='utf-8'><title>"+worksheetTitle()+
    "</title><style>body{font-family:sans-serif;max-width:760px;margin:40px auto;padding:0 24px;line-height:2}h1{text-align:center}</style></head><body>"+
    "<h1>"+worksheetTitle()+"</h1><p>姓名：＿＿＿＿＿＿　日期：＿＿月＿＿日　得分：＿＿＿＿</p><p>"+esc(worksheetNote())+"</p>"+body+
    "<p style='margin-top:32px;border-top:1px solid #ccc;padding-top:8px;font-size:13px;color:#666;line-height:1.6'>出處：怪獸團長與 AI 協同製作・玩學教育天地。"+'學習單可供個人、親子共學與學校課堂免費列印使用，請註明出處「怪獸團長與 AI 協同製作」；未經授權不得用於商業販售、收費課程等營利用途。'+"</p><\/body><\/html>";
  var blob=new Blob([doc],{type:"text/html;charset=utf-8"});
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="學習單-"+worksheetTitle().replace(/\s/g,"")+".html";
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href)},2000);
});

/* ═══════════ 導覽列目前位置 ═══════════ */
/* 主選單平常只顯示 5 項；按「更多」展開，選完或點到別處就收回 */
(function(){
  var box=$("navIn"),nav=box.parentNode,toggle=$("navToggle"),text=$("navToggleText");
  function setOpen(open){
    var before;
    if(open)before=nav.offsetHeight;
    box.classList.toggle("nav-collapsed",!open);
    /* 展開的部分蓋在內容上，不把頁面往下推 */
    nav.style.marginBottom=open?(before-nav.offsetHeight)+"px":"";
    toggle.setAttribute("aria-expanded",open?"true":"false");
    var current=box.querySelector("a.nav-more.on");
    text.textContent=current?"更多・目前在"+current.textContent.trim():"更多";
  }
  function isOpen(){return !box.classList.contains("nav-collapsed")}
  toggle.addEventListener("click",function(){setOpen(!isOpen())});
  box.querySelectorAll("a").forEach(function(a){
    a.addEventListener("click",function(){
      /* 家長專區另開一頁，回來時仍停在原本的位置 */
      if(!a.hasAttribute("data-parent-nav")){
        box.querySelectorAll("a").forEach(function(x){x.classList.remove("on")});
        a.classList.add("on");
      }
      setOpen(false);
    });
  });
  document.addEventListener("click",function(e){if(isOpen()&&!box.contains(e.target))setOpen(false)});
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&isOpen()){setOpen(false);toggle.focus()}});
  window.addEventListener("resize",function(){if(isOpen())setOpen(false)});
})();

/* 競賽模擬／考前衝刺平常收合；點按鈕或從選單、首頁連結進來就自動打開 */
(function(){
  function setFold(id,open){
    var sec=$(id),btn=sec&&sec.querySelector(".fold-toggle");
    if(!btn)return;
    sec.classList.toggle("folded",!open);
    btn.classList.toggle("solid",!open);btn.classList.toggle("ghost",open);
    btn.setAttribute("aria-expanded",open?"true":"false");
    btn.querySelector(".fold-text").textContent=btn.dataset.openText;
  }
  function openFromHash(hash){
    var id=String(hash||"").slice(1);
    if((id==="contest"||id==="sprint"||id==="training")&&$(id).classList.contains("folded"))setFold(id,true);
  }
  document.querySelectorAll(".fold-toggle").forEach(function(btn){
    btn.addEventListener("click",function(){setFold(btn.dataset.fold,$(btn.dataset.fold).classList.contains("folded"))});
  });
  /* 用 capture：先展開，瀏覽器再捲到正確位置 */
  document.addEventListener("click",function(e){
    var a=e.target.closest&&e.target.closest('a[href="#contest"],a[href="#sprint"],a[href="#training"]');
    if(a)openFromHash(a.getAttribute("href"));
  },true);
  window.addEventListener("hashchange",function(){openFromHash(location.hash)});
  openFromHash(location.hash);
})();

/* ═══════════ 初始化 ═══════════ */
syncAllGrades(3);
