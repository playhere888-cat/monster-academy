"use strict";
/* ═══ 依單元出卷（學習單）═══
   家長選版本（康軒／南一／翰林）、學期、單元（可多選）、題數、題型（填空／選擇／混合），直接出一張卷子列印。
   數學單元來自 22 號檔 TEXTBOOK_UNITS（每個單元有課綱學習內容代碼）；
   出題 = 這些代碼的出題器（UNIT_GEN，補足原出題器沒有的代碼）＋原有出題器／題庫裡 mathCodeOf 對得上的題目。
   其他科目還沒有單元資料，依年級從題庫出選擇題卷。 */
(function(){
if(typeof TEXTBOOK_UNITS==="undefined"||typeof genWorksheet!=="function")return;
function R(a,b){return a+Math.floor(Math.random()*(b-a+1))}
function P(arr){return arr[Math.floor(Math.random()*arr.length)]}
function gcd(a,b){return b?gcd(b,a%b):a}
function Q(q,a,opts){return{q:q,a:String(a),opts:opts||null}}
/* opts：第一個是正解 */
function pick(q,right,wrong){return Q(q,right,[right].concat(wrong))}

/* ── 各課綱代碼的出題器 ── */
var UNIT_GEN={
"D-1-1":function(){var f=["蘋果","香蕉","葡萄","橘子"],t=["鉛筆","橡皮擦","尺"],a=R(2,4),b=R(1,3),items=[];
  for(var i=0;i<a;i++)items.push(P(f));for(i=0;i<b;i++)items.push(P(t));items=shuffleArr(items);
  return Q("桌上有："+items.join("、")+"。水果有 ____ 個。",a)},
"D-2-1":function(){var s=["球","方盒","圓罐"],k=P(s),list=[],n=0;for(var i=0;i<7;i++){var x=P(s);list.push(x);if(x===k)n++}
  if(!n){list[0]=k;n=1}return Q("把這些東西分類："+list.join("、")+"。「"+k+"」有 ____ 個。",n)},
"D-3-1":function(){var a=R(5,12),b=R(5,12),c=R(5,12);if(a===b)a++;
  return P([Q("全班最喜歡的水果統計表：蘋果 "+a+" 人、香蕉 "+b+" 人、芒果 "+c+" 人。全班共有 ____ 人。",a+b+c),
    Q("全班最喜歡的水果統計表：蘋果 "+a+" 人、香蕉 "+b+" 人。喜歡蘋果的比喜歡香蕉的"+(a>b?"多":"少")+" ____ 人。",Math.abs(a-b))])},
"D-4-1":function(){var k=P([2,5,10]),m=R(3,9);return Q("長條圖上一格代表 "+k+" 本書，小明的長條有 "+m+" 格，小明看了 ____ 本書。",k*m)},
"D-5-1":function(){var a=R(16,22),b=a+R(2,8),c=b-R(1,4);
  return P([Q("折線圖記錄一天的氣溫：上午 9 時 "+a+" 度、中午 12 時 "+b+" 度、下午 3 時 "+c+" 度。9 時到 12 時上升了 ____ 度。",b-a),
    Q("折線圖記錄一天的氣溫：上午 9 時 "+a+" 度、中午 12 時 "+b+" 度、下午 3 時 "+c+" 度。12 時到下午 3 時下降了 ____ 度。",b-c)])},
"D-6-1":function(){var n=P([20,40,50]),p=P([10,20,25,30,50]);return Q("全班 "+n+" 人，圓形圖中喜歡籃球的占 "+p+"%，喜歡籃球的有 ____ 人。",n*p/100)},
"D-6-2":function(){var a=R(2,8),b=R(2,8);if(a===b)b++;
  return pick("袋子裡有紅球 "+a+" 顆、藍球 "+b+" 顆，隨便摸一顆，比較容易摸到 ____ 球。",a>b?"紅":"藍",[a>b?"藍":"紅","一樣","不知道"])},
"N-1-3":function(){var t=R(5,10),a=R(1,t-1);return Q(t+" 可以分成 "+a+" 和 ____。",t-a)},
"N-1-5":function(){var a=R(3,9),b=R(3,9);if(a===b)b++;var x=P(["鉛筆","彩色筆","吸管"]),y=P(["橡皮擦","湯匙","牙刷"]);
  return P([pick(x+"長 "+a+" 個迴紋針，"+y+"長 "+b+" 個迴紋針，____ 比較長。",a>b?x:y,[a>b?y:x,"一樣長"]),
    Q(x+"長 "+a+" 格，"+y+"長 "+b+" 格，兩個差 ____ 格。",Math.abs(a-b))])},
"N-2-10":function(){var n=R(2,8);return P([Q("一個披薩平分成 "+n+" 片，1 片是 ____ 個披薩。","1/"+n),
    pick("1/"+n+" 和 1/"+(n+2)+"，____ 比較大。","1/"+n,["1/"+(n+2),"一樣大"])])},
"N-2-12":function(){var a=R(3,9),b=R(3,9);if(a===b)b++;
  return P([pick("甲水壺可以倒滿 "+a+" 杯水，乙水壺可以倒滿 "+b+" 杯，____ 水壺裝得比較多。",a>b?"甲":"乙",[a>b?"乙":"甲","一樣多"]),
    pick("天平上，書比 "+a+" 個積木重，鉛筆盒和 "+b+" 個積木一樣重，比較重的是 ____。",a>b?"書":"不一定",[a>b?"鉛筆盒":"書","一樣重"])])},
"N-2-14":function(){var w=R(2,5),m=P([[1,31],[3,31],[4,30],[6,30],[8,31],[9,30],[11,30],[12,31]]);
  return P([Q("1 星期有 7 天，"+w+" 星期有 ____ 天。",w*7),Q(m[0]+" 月有 ____ 天。",m[1]),Q("1 年有 ____ 個月。",12)])},
"N-2-3":function(){var a=R(12,48),b=a+R(10,40);return Q("□ + "+a+" = "+b+"，□ = ____",b-a)},
"N-2-4":function(){var a=R(20,60),b=R(10,30),c=R(5,a+b-5);return Q(a+" + "+b+" − "+c+" = ____",a+b-c)},
"N-2-5":function(){var h=R(1,9),t=R(0,9),o=R(0,9),x=R(100,989);
  return P([Q(h+" 個百、"+t+" 個十、"+o+" 個一合起來是 ____。",h*100+t*10+o),Q("比 "+x+" 多 10 的數是 ____。",x+10)])},
"N-2-7":function(){var a=P([3,6,9,7]),b=R(2,9);return P([Q(a+" × "+b+" = ____",a*b),Q("一盒有 "+a+" 個，"+b+" 盒共有 ____ 個。",a*b)])},
"N-2-8":function(){var m=R(60,100),b=R(10,30),c=R(5,20);return Q("小美有 "+m+" 元，買了 "+b+" 元的書，又買了 "+c+" 元的筆，還剩 ____ 元。",m-b-c)},
"N-2-9":function(){var k=R(2,5),e=R(2,6);return Q(k*e+" 顆糖平分給 "+k+" 個人，每人分到 ____ 顆。",e)},
"N-3-1":function(){var a=R(1,9),b=R(0,9),c=R(0,9),d=R(0,9);return Q(a+" 個千、"+b+" 個百、"+c+" 個十、"+d+" 個一是 ____。",a*1000+b*100+c*10+d)},
"N-3-11":function(){var n,s,pos;do{n=R(1000,9999);s=String(n);pos=R(0,3)}while(s.split(s[pos]).length>2);var names=["千","百","十","個"];
  return pick(n+" 的「"+s[pos]+"」在 ____ 位。",names[pos],names.filter(function(x,i){return i!==pos}))},
"N-3-10":function(){var a=R(1,9),b=R(1,9),c=R(1,9),d=R(1,9);
  return P([Q("0.1 有 "+(a*10+b)+" 個是 ____。",(a+b/10).toFixed(1)),Q(a+"."+b+" + "+c+"."+d+" = ____",fmt(a+b/10+c+d/10))])},
"N-3-14":function(){var a=R(3,9),b=R(2,6),c=R(5,20);return Q("每盒有 "+a+" 個，買了 "+b+" 盒，又多拿 "+c+" 個，共 ____ 個。",a*b+c)},
"N-3-15":function(){var a=R(1,5),b=R(1,9)*100;return P([Q(a+" 公升 "+b+" 毫升 = ____ 毫升",a*1000+b),Q((a*1000+b)+" 毫升 = "+a+" 公升 ____ 毫升",b)])},
"N-3-6":function(){var a=R(3,9),b=R(3,9);return P([Q("每盒 "+a+" 顆，"+b+" 盒共 ____ 顆。",a*b),Q(a*b+" 顆蛋，每 "+a+" 顆裝一盒，可以裝 ____ 盒。",b)])},
"N-4-12":function(){var a=R(2,6),b=R(2,5),c=R(2,4);return Q("用 1 立方公分的積木堆成長 "+a+"、寬 "+b+"、高 "+c+" 公分的長方體，要 ____ 個。",a*b*c)},
"N-4-13":function(){var h=R(8,10),m=P([10,15,20,30,40]),x=P([25,35,45,50,70]),t=h*60+m+x;
  return Q("上午 "+h+" 時 "+m+" 分出發，經過 "+x+" 分鐘到達，到達時是上午 ____。",Math.floor(t/60)+" 時 "+(t%60)+" 分")},
"N-4-4":function(){var n=R(12000,98000),k=P([1000,10000]);return Q(n+" 用四捨五入法取到"+(k===1000?"千":"萬")+"位，約是 ____。",Math.round(n/k)*k)},
"N-4-6":function(){var b=R(2,6),a=R(1,b-1),k=R(2,5);return Q(a+"/"+b+" = ____/"+(b*k),a*k)},
"N-4-8":function(){var b=R(3,8),a=R(1,b-1),k=R(2,4);var g=gcd(a,b);a/=g;b/=g;return Q((a*k)+"/"+(b*k)+" 約分成最簡分數是 ____。",a+"/"+b)},
"N-4-9":function(){var a=R(1,9),b=R(1,9)*100;return P([Q(a+" 公里 "+b+" 公尺 = ____ 公尺",a*1000+b),Q((a*1000+b)+" 公尺 = "+a+" 公里 ____ 公尺",b)])},
"N-5-1":function(){var a=R(1,9)+R(100,999)/1000,b=R(1,9)+R(10,99)/100;
  return P([Q(a.toFixed(3)+" + "+b.toFixed(2)+" = ____",+(a+b).toFixed(3)),Q("0.001 有 "+R(12,98)+" 個是 ____。",null)])},
"N-5-12":function(){var a=R(2,9);return P([Q(a+" 公噸 = ____ 公斤",a*1000),Q(a+" 公頃 = ____ 平方公尺",a*10000)])},
"N-5-13":function(){var a=R(2,9);return P([Q(a+" 平方公里 = ____ 公頃",a*100),Q(a*1000+" 公斤 = ____ 公噸",a)])},
"N-5-15":function(){var a=P([10,20,25]),b=P([10,20]),c=P([10,20,30]);return Q("水箱裡面長 "+a+"、寬 "+b+"、高 "+c+" 公分，容積是 ____ 公升。",a*b*c/1000)},
"N-5-16":function(){var m=P([15,20,25,30,40,45]),d=R(2,6),t=m*d;return Q("每天練琴 "+m+" 分鐘，"+d+" 天共 ____ 分鐘，也就是 "+Math.floor(t/60)+" 小時 "+(t%60)+" 分。",t)},
"N-5-2":function(){var a=R(10,50),b=R(2,9),c=R(2,9);return P([Q(a+" + "+b+" × "+c+" = ____",a+b*c),Q("("+a+" + "+b+") × "+c+" = ____",(a+b)*c)])},
"N-5-7":function(){var b=R(3,8),w=R(1,3),a=R(1,b-1);return Q((w*b+a)+"/"+b+" 化成帶分數是 ____。",w+" 又 "+a+"/"+b)},
"N-6-12":function(){var p=P([[12,18,6],[16,24,8],[20,30,10],[18,27,9],[15,25,5],[24,36,12]]);
  return P([Q(p[0]+" 和 "+p[1]+" 的最大公因數是 ____。",p[2]),Q(p[0]+" 和 "+p[1]+" 的最小公倍數是 ____。",p[0]*p[1]/p[2])])},
"N-6-2":function(){var p=P([[12,"2 × 2 × 3"],[18,"2 × 3 × 3"],[20,"2 × 2 × 5"],[30,"2 × 3 × 5"],[28,"2 × 2 × 7"],[45,"3 × 3 × 5"]]);
  return Q(p[0]+" 的質因數分解是 ____。",p[1])},
"N-6-4":function(){var c=R(2,8),q=R(11,99)/10;return Q(fmt(+(q*c).toFixed(1))+" ÷ "+c+" = ____",fmt(q))},
"N-6-5":function(){var p=P([["1/2 + 0.25","0.75"],["0.5 × 1/4","0.125"],["3/4 − 0.5","0.25"],["1/5 + 0.3","0.5"],["2.4 ÷ 3/4","3.2"],["1.5 × 2/3","1"]]);
  return Q(p[0]+" = ____（用小數表示）",p[1])},
"N-6-8":function(){var b=P([20,40,60,80,120]),f=P([[1,4],[3,4],[2,5],[3,5]]);return Q("基準量是 "+b+"，比較量是基準量的 "+f[0]+"/"+f[1]+"，比較量是 ____。",b*f[0]/f[1])},
"N-6-9":function(){var k=R(2,6),x=R(3,12);return Q("y 和 x 的關係是 y = x × "+k+"，當 x = "+x+" 時，y = ____",x*k)},
"R-2-1":function(){var a=R(20,80),b=R(10,50);return Q(a+" + "+b+" = "+b+" + ____",a)},
"R-2-2":function(){var a=R(30,80),b=R(5,25),c=R(5,25);return Q(a+" − "+b+" + "+c+" = ____",a-b+c)},
"R-2-3":function(){var a=R(2,9);return P([Q(a+" × 0 = ____",0),Q(a+" × 1 = ____",a),Q(a+" × 10 = ____",a*10)])},
"R-2-4":function(){var a=R(40,90),b=R(10,a-10);return Q(a+" − □ = "+b+"，□ = ____",a-b)},
"R-3-1":function(){var a=R(3,9),b=R(3,9);return Q("□ × "+a+" = "+(a*b)+"，□ = ____",b)},
"R-3-2":function(){var s=R(1,9),d=R(2,6);return Q([s,s+d,s+2*d,s+3*d].join("、")+"、____（找規律）",s+4*d)},
"R-4-1":function(){var a=R(3,9);return P([Q("25 × "+a+" × 4 = ____（想一想怎麼算比較快）",100*a),Q(a+" × 99 + "+a+" = ____",a*100)])},
"R-4-2":function(){var c=R(2,9),q=R(2,9),a=R(c*q+5,c*q+60);return Q(a+" − "+(c*q)+" ÷ "+c+" = ____",a-q)},
"R-4-4":function(){var n=R(3,9);return Q("一張方桌坐 4 人，2 張併排坐 6 人，"+n+" 張併排可以坐 ____ 人。",2*n+2)},
"R-5-1":function(){var a=R(2,9),b=R(10,40),c=R(10,40);return Q(a+" × "+b+" + "+a+" × "+c+" = "+a+" × ( ____ )",b+" + "+c)},
"R-5-2":function(){var a=R(5,20),b=R(2,6),c=R(2,6);return Q("("+a+" + "+b+") × "+c+" − "+a+" = ____",(a+b)*c-a)},
"R-6-1":function(){var p=P([["(1/2 + 1/4) × 4","3"],["1.2 + 0.8 × 5","5.2"],["(3 − 1/2) × 2","5"],["0.6 ÷ 3 + 1/5","0.4"]]);return Q(p[0]+" = ____",p[1])},
"R-6-4":function(){var k=R(2,5),b=R(1,6),x=R(2,9);return Q("一個數乘以 "+k+" 再加 "+b+" 等於 "+(x*k+b)+"，這個數是 ____",x)},
"S-1-1":function(){var a=R(3,8),b=a+R(1,4);return pick("紅緞帶長 "+a+" 格，藍緞帶長 "+b+" 格，____ 緞帶比較長。","藍",["紅","一樣長"])},
"S-1-2":function(){var p=P([["籃球","球"],["面紙盒","方盒"],["奶粉罐","圓罐"],["骰子","方盒"],["彈珠","球"]]);
  return pick(p[0]+"的形狀像 ____。",p[1],["球","方盒","圓罐"].filter(function(x){return x!==p[1]}))},
"S-2-1":function(){var p=P([["三角形",3],["正方形",4],["長方形",4],["五邊形",5]]);return Q(p[0]+"有 ____ 條邊。",p[1])},
"S-2-2":function(){var p=P([["三角形",3],["正方形",4],["六邊形",6]]);return Q(p[0]+"有 ____ 個角。",p[1])},
"S-2-4":function(){var p=P([["三角形",3],["四邊形",4],["五邊形",5]]);return Q(p[0]+"有 ____ 個頂點。",p[1])},
"S-2-5":function(){var a=R(6,15),b=R(6,15);if(a===b)b++;return pick("甲面鋪了 "+a+" 張貼紙，乙面鋪了 "+b+" 張一樣大的貼紙，____ 面比較大。",a>b?"甲":"乙",[a>b?"乙":"甲","一樣大"])},
"S-3-3":function(){var r=R(2,12);return P([Q("圓的半徑是 "+r+" 公分，直徑是 ____ 公分。",r*2),Q("圓的直徑是 "+r*2+" 公分，半徑是 ____ 公分。",r)])},
"S-3-4":function(){var a=R(3,9),b=R(2,6);return Q("長方形長 "+a+" 公分、寬 "+b+" 公分，用 1 平方公分的方格鋪滿，要 ____ 格。",a*b)},
"S-4-5":function(){return P([Q("正方形的 4 個角都是 ____ 度。",90),pick("平行四邊形的兩組對邊 ____。","互相平行",["互相垂直","都不一樣長"])])},
"S-4-8":function(){return P([pick("長方形的兩條對角線 ____。","一樣長",["互相垂直","不一樣長"]),pick("菱形的四條邊 ____。","一樣長",["只有兩條一樣長","都不一樣長"])])},
"S-5-1":function(){var n=R(4,8);return Q(n+" 邊形的內角和是 ____ 度。",(n-2)*180)},
"S-5-3":function(){var p=P([[90,"1/4"],[180,"1/2"],[120,"1/3"],[60,"1/6"],[45,"1/8"]]);return Q("圓心角 "+p[0]+" 度的扇形是整個圓的 ____。",p[1])},
"S-5-4":function(){var p=P([["正方形",4],["長方形",2],["正三角形",3],["正五邊形",5]]);return Q(p[0]+"有 ____ 條對稱軸。",p[1])},
"S-5-6":function(){var p=P([["三角柱","面",5],["四角柱","面",6],["三角錐","面",4],["四角錐","面",5],["三角柱","頂點",6],["四角錐","頂點",5]]);return Q(p[0]+"有 ____ 個"+p[1]+"。",p[2])},
"S-5-7":function(){var p=P([["五角柱","面",7],["五角錐","面",6],["四角柱","邊",12],["三角錐","邊",6],["圓柱","底面",2]]);return Q(p[0]+"有 ____ "+(p[1]==="邊"?"條":"個")+p[1]+"。",p[2])},
"S-6-1":function(){var a=R(2,9),k=R(2,4);return P([Q("邊長 "+a+" 公分的正方形放大 "+k+" 倍，邊長變成 ____ 公分。",a*k),Q("比例尺 1：1000 的地圖上 "+a+" 公分，實際是 ____ 公尺。",a*10)])}
};
function shuffleArr(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
/* 修正 N-5-1 第二型（需要答案） */
UNIT_GEN["N-5-1"]=(function(f){return function(){var n=R(12,98);return Math.random()<.5?f():Q("0.001 有 "+n+" 個是 ____。",(n/1000).toFixed(3))}})(function(){var a=R(1,9)+R(100,999)/1000,b=R(1,9)+R(10,99)/100;return Q(a.toFixed(3)+" + "+b.toFixed(2)+" = ____",+(a+b).toFixed(3))});
/* ── 第二批：原出題器很少出、或沒有的代碼 ── */
function addGen(c,f){var old=UNIT_GEN[c];UNIT_GEN[c]=old?function(){return Math.random()<.5?old():f()}:f}
function hm(t){return Math.floor(t/60)+" 時 "+(t%60<10?"0":"")+(t%60)+" 分"}
var G2={
"N-1-1":function(){var a=R(1,29),b=R(1,29);if(a===b)b++;return P([pick(a+" 和 "+b+"，____ 比較大。",String(Math.max(a,b)),[String(Math.min(a,b)),"一樣大"]),Q("比 "+a+" 多 1 的數是 ____。",a+1),Q("比 "+(a+1)+" 少 1 的數是 ____。",a),Q(Math.min(a,b)+"、____、"+(Math.min(a,b)+2)+"（中間的數）",Math.min(a,b)+1)])},
"N-1-2":function(){var a=R(1,9),b=R(1,9);return P([Q(a+" + "+b+" = ____",a+b),Q((a+b)+" − "+b+" = ____",a),Q("樹上有 "+a+" 隻鳥，又飛來 "+b+" 隻，共 ____ 隻。",a+b)])},
"N-1-4":function(){var t=R(0,3),f=R(0,3),o=R(1,6);return P([Q(t+" 個 10 元、"+f+" 個 5 元、"+o+" 個 1 元，共 ____ 元。",t*10+f*5+o),Q("1 個 10 元可以換 ____ 個 1 元。",10),Q("1 個 50 元可以換 ____ 個 10 元。",5),Q("2 個 5 元合起來是 ____ 元。",10)])},
"N-1-6":function(){var h=R(1,12),d=R(1,28),w=["一","二","三","四","五","六","日"],k=R(0,5);return P([Q("短針指著 "+h+"、長針指著 12，是 ____ 點。",h),Q("短針在 "+h+" 和 "+(h%12+1)+" 中間、長針指著 6，是 "+h+" 點 ____。","半"),Q("今天是星期"+w[k]+"，明天是星期 ____。",w[k+1]),Q("今天是 5 月 "+d+" 日，明天是 5 月 ____ 日。",d+1)])},
"N-2-1":function(){var n=R(101,999),h=R(1,9),t=R(0,9);return P([Q(n+" 的百位數字是 ____。",String(n)[0]),Q(h+" 個百和 "+t+" 個十是 ____。",h*100+t*10),pick(n+" 和 "+(n+R(1,9)*10)+"，____ 比較小。",String(n),[String(n+10),"一樣"]),Q("由小到大：____、"+(n+1)+"、"+(n+2),n)])},
"N-2-11":function(){var a=R(1,9),b=R(10,90);return P([Q("1 公尺 = ____ 公分",100),Q(a+" 公尺 "+b+" 公分 = ____ 公分",a*100+b),Q((a*100+b)+" 公分 = "+a+" 公尺 ____ 公分",b),Q("鉛筆長 "+R(8,15)+" 公分，鉛筆盒比鉛筆長 "+a+" 公分，____（只寫算式）","鉛筆長度 + "+a)].slice(0,3))},
"N-2-13":function(){var h=R(1,11),m=P([5,10,15,20,25,35,40,45,50,55]),x=P([1,2,3]);return P([Q("長針指著 "+m/5+"，是 "+h+" 時 ____ 分。",m),Q(h+" 時 "+m+" 分再過 "+x+" 小時是 ____。",(h+x)+" 時 "+m+" 分"),Q("1 小時 = ____ 分鐘",60),Q("半小時 = ____ 分鐘",30)])},
"N-2-2":function(){var a=R(120,580),b=R(110,390);return P([Q(a+" + "+b+" = ____",a+b),Q((a+b)+" − "+b+" = ____",a),Q("學校有男生 "+a+" 人、女生 "+b+" 人，共 ____ 人。",a+b)])},
"N-2-6":function(){var a=P([2,5,4,8,3,6,7,9]),b=R(2,9);return P([Q(a+" × "+b+" = ____",a*b),Q("一隻手有 5 根手指，"+b+" 隻手有 ____ 根。",5*b),Q(b+" 個 "+a+" 是 ____。",a*b)])},
"N-3-12":function(){var a=R(1,9),b=R(1,9);return P([Q("1 公分 = ____ 毫米",10),Q(a+" 公分 "+b+" 毫米 = ____ 毫米",a*10+b),Q((a*10+b)+" 毫米 = "+a+" 公分 ____ 毫米",b)])},
"N-3-13":function(){return P([pick("直角和銳角，____ 比較大。","直角",["銳角","一樣大"]),pick("正方形的角都是 ____。","直角",["銳角","鈍角"]),Q("長方形有 ____ 個直角。",4),pick("比直角大的角叫做 ____。","鈍角",["銳角","平角"])])},
"N-3-16":function(){var a=R(1,6),b=R(1,9)*100;return P([Q("1 公斤 = ____ 公克",1000),Q(a+" 公斤 "+b+" 公克 = ____ 公克",a*1000+b),Q((a*1000+b)+" 公克 = "+a+" 公斤 ____ 公克",b),Q("西瓜重 "+a+" 公斤，蘋果重 "+b+" 公克，西瓜比蘋果重 ____ 公克。",a*1000-b)])},
"N-3-17":function(){var h=R(8,10),m=P([0,10,20,30]),x=P([20,30,40,50]);return P([Q("上午 "+h+" 時 "+m+" 分開始，"+x+" 分鐘後是 ____。",hm(h*60+m+x)),Q("1 分鐘 = ____ 秒",60),Q(R(2,4)+" 分鐘 = ____ 秒",null)].slice(0,2))},
"N-3-2":function(){var a=R(1200,5800),b=R(1100,3900);return P([Q(a+" + "+b+" = ____",a+b),Q((a+b)+" − "+b+" = ____",a)])},
"N-3-8":function(){var a=R(2000,8000),b=R(500,a-200);return P([Q(a+" − "+b+" = ____",a-b),Q("圖書館有 "+a+" 本書，借出 "+b+" 本，還有 ____ 本。",a-b)])},
"N-3-3":function(){var a=R(12,98),b=R(2,9);return P([Q(a+" × "+b+" = ____",a*b),Q("一張票 "+a+" 元，買 "+b+" 張要 ____ 元。",a*b)])},
"N-3-4":function(){var b=R(3,9),q=R(3,12),r=R(1,b-1);return Q((b*q+r)+" ÷ "+b+" = ____ 餘 "+r,q)},
"N-3-5":function(){var b=R(2,9),q=R(3,12);return P([Q((b*q)+" ÷ "+b+" = ____",q),Q((b*q)+" 公分的緞帶剪成每段 "+b+" 公分，可以剪 ____ 段。",q)])},
"N-3-7":function(){var a=R(3,9),b=R(2,6),c=R(2,9);return Q("一盒鉛筆 "+a+" 枝，"+b+" 盒又送出 "+c+" 枝，還剩 ____ 枝。",a*b-c)},
"N-3-9":function(){var b=R(3,9),a=R(1,b-2),c=R(1,b-a-1);return P([Q(a+"/"+b+" + "+c+"/"+b+" = ____",(a+c)+"/"+b),Q((a+c)+"/"+b+" − "+c+"/"+b+" = ____",a+"/"+b),pick(a+"/"+b+" 和 "+(a+c)+"/"+b+"，____ 比較大。",(a+c)+"/"+b,[a+"/"+b,"一樣大"])])},
"N-4-1":function(){var w=R(1,9999),q=R(1,9);return P([Q(q+" 個千萬和 "+w+" 個一是 ____。",q*10000000+w),Q(w+" 萬 = ____",w*10000),Q("10 個一千萬是 ____。","一億")])},
"N-4-10":function(){var a=R(20,160);return P([Q("直角是 ____ 度。",90),Q("平角是 ____ 度。",180),Q("一個角 "+a+" 度，再加 ____ 度就是平角。",180-a),Q("一圈是 ____ 度。",360)])},
"N-4-11":function(){var a=R(3,12),b=R(2,9);return P([Q("長方形長 "+a+" 公分、寬 "+b+" 公分，面積是 ____ 平方公分。",a*b),Q("正方形邊長 "+a+" 公分，面積是 ____ 平方公分。",a*a),Q("長方形長 "+a+" 公分、寬 "+b+" 公分，周長是 ____ 公分。",2*(a+b))])},
"N-4-2":function(){var a=R(120,890),b=R(12,48),c=R(3,9),q=R(21,99);return P([Q(a+" × "+b+" = ____",a*b),Q((c*q)+" ÷ "+c+" = ____",q),Q("每箱 "+b+" 瓶，"+c+" 箱共 ____ 瓶。",b*c)])},
"N-4-3":function(){var a=R(10,60),b=R(2,9),c=R(2,9);return P([Q(a+" + "+b+" × "+c+" = ____",a+b*c),Q("("+a+" − "+b+") × "+c+" = ____",(a-b)*c),Q("買 "+c+" 枝 "+b+" 元的筆和一本 "+a+" 元的書，共 ____ 元。",b*c+a)])},
"N-4-5":function(){var b=R(3,8),w=R(1,3),a=R(1,b-1);return P([Q(w+" 又 "+a+"/"+b+" 化成假分數是 ____。",(w*b+a)+"/"+b),Q((w*b+a)+"/"+b+" 化成帶分數是 ____。",w+" 又 "+a+"/"+b),Q(a+"/"+b+" × "+w+" = ____",(a*w)+"/"+b)])},
"N-4-7":function(){var a=(R(1,9)*10+R(1,9))/10,b=R(2,9);return P([Q(a.toFixed(1)+" × "+b+" = ____",fmt(a*b)),Q(a.toFixed(1)+" + "+(b/10).toFixed(1)+" = ____",fmt(a+b/10)),pick(a.toFixed(1)+" 和 "+(a+0.1).toFixed(1)+"，____ 比較大。",(a+0.1).toFixed(1),[a.toFixed(1),"一樣大"])])},
"N-5-10":function(){var n=P([20,25,40,50,80]),k=R(1,n/5)*5;return P([Q("全班 "+n+" 人，有 "+k+" 人戴眼鏡，戴眼鏡的占全班的 ____%。",k/n*100),Q("0.35 = ____%",35),Q("原價 "+n*10+" 元打 8 折，要付 ____ 元。",n*8)])},
"N-5-11":function(){var n=P([200,400,500,800]),p=P([10,20,25,50]);return P([Q(n+" 元的 "+p+"% 是 ____ 元。",n*p/100),Q(p+"% 寫成分數（最簡）是 ____。",p===10?"1/10":p===20?"1/5":p===25?"1/4":"1/2")])},
"N-5-14":function(){var a=R(2,9),b=R(2,9),c=R(2,9);return P([Q("長方體長 "+a+"、寬 "+b+"、高 "+c+" 公分，體積是 ____ 立方公分。",a*b*c),Q("正方體邊長 "+a+" 公分，體積是 ____ 立方公分。",a*a*a)])},
"N-5-3":function(){var p=P([[12,"1、2、3、4、6、12"],[18,"1、2、3、6、9、18"],[20,"1、2、4、5、10、20"],[16,"1、2、4、8、16"]]),a=R(3,9),b=R(2,6);return P([Q(p[0]+" 的因數有 ____。",p[1]),Q(a+" 的倍數中，最小的三個是 ____。",a+"、"+(2*a)+"、"+(3*a)),Q(a+" 和 "+a*b+" 的最大公因數是 ____。",a)])},
"N-5-4":function(){var b=P([4,6,8,10,12]),c=b/2,a=R(1,c-1)||1;return P([Q("1/"+c+" + "+a+"/"+b+" = ____（最簡分數）",(function(){var n=2+a,d=b,g=gcd(n,d);return (n/g)+"/"+(d/g)})()),Q("1/2 和 1/3 通分，分母用 ____。",6),Q(a*2+"/"+b*2+" 約成最簡分數是 ____。",(function(){var g=gcd(a,b);return (a/g)+"/"+(b/g)})())])},
"N-5-5":function(){var a=R(1,4),b=R(5,9),k=R(2,5);return Q(a+"/"+b+" × "+k+" = ____",(function(){var n=a*k,g=gcd(n,b);return g===b?String(n/b):(n/g)+"/"+(b/g)})())},
"N-5-6":function(){var a=R(1,4),b=R(5,9);return Q(a+"/"+b+" × 1/"+(a+1)+" = ____（最簡分數）",(function(){var n=a,d=b*(a+1),g=gcd(n,d);return (n/g)+"/"+(d/g)})())},
"N-5-8":function(){var a=(R(1,9)*10+R(1,9))/10,b=(R(1,4)*10+R(1,9))/10;return P([Q(a.toFixed(1)+" × "+b.toFixed(1)+" = ____",fmt(+(a*b).toFixed(2))),Q(a.toFixed(1)+" × 10 = ____",fmt(a*10)),Q(a.toFixed(1)+" × 100 = ____",fmt(a*100))])},
"N-5-9":function(){var c=R(2,9),q=R(11,99)/10;return P([Q(fmt(+(q*c).toFixed(1))+" ÷ "+c+" = ____",fmt(q)),Q(c*3+" ÷ "+c*2+" = ____（用小數表示）","1.5")])},
"N-6-3":function(){var a=R(1,5),b=R(2,9),c=R(2,5);return P([Q(a+"/"+b+" ÷ 1/"+c+" = ____（最簡分數）",(function(){var n=a*c,g=gcd(n,b);return g===b?String(n/b):(n/g)+"/"+(b/g)})()),Q(c+" ÷ 1/"+b+" = ____",c*b)])},
"N-6-6":function(){var a=R(2,9),b=R(2,9),k=R(2,5);if(a===b)b++;return P([Q(a+"："+b+" = "+a*k+"：____",b*k),Q((a*k)+"："+(b*k)+" 化成最簡整數比是 ____。",(a/gcd(a,b))+"："+(b/gcd(a,b))),Q("甲：乙 = 1：2，甲是 "+a+"，乙是 ____。",2*a)])},
"N-6-7":function(){var v=P([40,50,60,80]),t=R(2,5);return P([Q("汽車時速 "+v+" 公里，"+t+" 小時可以走 ____ 公里。",v*t),Q((v*t)+" 公里開了 "+t+" 小時，時速是 ____ 公里。",v),Q("時速 "+v+" 公里，走 "+(v*t)+" 公里要 ____ 小時。",t)])},
"R-1-1":function(){var a=R(2,9),b=R(1,9);return P([Q(a+" + □ = "+(a+b)+"，□ = ____",b),Q("□ − "+b+" = "+a+"，□ = ____",a+b)])},
"R-1-2":function(){var a=R(2,9),b=R(1,9);return Q(a+" + "+b+" = "+b+" + ____",a)},
"R-5-3":function(){var a=R(3,12),h=R(2,9);return P([Q("平行四邊形的底 "+a+" 公分、高 "+h+" 公分，面積 = 底 × 高 = ____ 平方公分。",a*h),Q("三角形的底 "+a*2+" 公分、高 "+h+" 公分，面積 = 底 × 高 ÷ 2 = ____ 平方公分。",a*h)])},
"R-6-2":function(){var k=R(2,5),x=R(2,9);return Q("做 1 個蛋糕要 "+k+" 顆蛋，"+x+" 個蛋糕要 ____ 顆蛋（蛋的數量 = "+k+" × 蛋糕數）。",k*x)},
"R-6-3":function(){var t=R(20,60),s=R(5,t-5);return Q("原本有 □ 元，花了 "+s+" 元剩 "+(t-s)+" 元，□ = ____",t)},
"S-2-3":function(){var a=R(3,15),b=R(2,9);return P([Q("用尺量，從 0 量到 "+a+"，長 ____ 公分。",a),Q("從 "+b+" 量到 "+(a+b)+"，長 ____ 公分。",a)])},
"S-3-1":function(){return P([pick("角的大小和 ____ 有關。","兩邊張開的大小",["邊的長短","畫的粗細"]),Q("三角形有 ____ 個角。",3),Q("一個角有 ____ 個頂點。",1)])},
"S-3-2":function(){var a=R(3,12),b=R(2,9);return P([Q("長方形長 "+a+" 公分、寬 "+b+" 公分，周長是 ____ 公分。",2*(a+b)),Q("正方形邊長 "+a+" 公分，周長是 ____ 公分。",4*a)])},
"S-4-1":function(){var a=R(20,80);return P([pick(a+" 度的角是 ____。","銳角",["直角","鈍角"]),pick((a+100)+" 度的角是 ____。","鈍角",["銳角","直角"]),Q("量角器量出來一個角是直角，它是 ____ 度。",90)])},
"S-4-2":function(){var a=R(20,70);return Q("三角形兩個角是 "+a+" 度和 "+(90-a+R(5,30))+" 度，第三個角是 ____ 度。",null)},
"S-4-3":function(){var a=R(3,15),b=R(2,9);return P([Q("長方形長 "+a+"、寬 "+b+" 公分，周長是 ____ 公分。",2*(a+b)),Q("正方形周長 "+4*a+" 公分，邊長是 ____ 公分。",a)])},
"S-4-6":function(){return P([pick("三個角都是銳角的三角形叫 ____ 三角形。","銳角",["直角","鈍角"]),pick("有一個角是直角的三角形叫 ____ 三角形。","直角",["銳角","鈍角"]),pick("三條邊一樣長的三角形叫 ____ 三角形。","正",["等腰","直角"])])},
"S-4-7":function(){var a=R(30,80),b=R(20,150-a);return Q("三角形的兩個角是 "+a+" 度和 "+b+" 度，第三個角是 ____ 度。",180-a-b)},
"S-5-2":function(){var a=R(3,12),h=R(2,9),c=R(2,8);return P([Q("梯形上底 "+c+"、下底 "+(c+a)+"、高 "+h*2+" 公分，面積是 ____ 平方公分。",(2*c+a)*h),Q("三角形底 "+a+"、高 "+h*2+" 公分，面積是 ____ 平方公分。",a*h)])},
"S-5-5":function(){var a=R(2,6);return P([Q("正方體邊長 "+a+" 公分，表面積是 ____ 平方公分。",6*a*a),Q("正方體邊長 "+a+" 公分，體積是 ____ 立方公分。",a*a*a)])},
"S-6-3":function(){var r=R(2,10);return P([Q("半徑 "+r+" 公分的圓，圓周長是 ____ 公分（圓周率用 3.14）。",fmt(+(2*r*3.14).toFixed(2))),Q("半徑 "+r+" 公分的圓，面積是 ____ 平方公分（圓周率用 3.14）。",fmt(+(r*r*3.14).toFixed(2)))])},
"S-6-4":function(){var a=R(2,8),b=R(2,8),h=R(2,10);return P([Q("四角柱底面是長 "+a+"、寬 "+b+" 公分的長方形，高 "+h+" 公分，體積是 ____ 立方公分。",a*b*h),Q("三角柱底面積 "+a*b+" 平方公分、高 "+h+" 公分，體積是 ____ 立方公分。",a*b*h)])}
};
Object.keys(G2).forEach(function(c){addGen(c,G2[c])});
/* S-4-2、N-3-17 第三型沒答案的變體換掉 */
UNIT_GEN["S-4-2"]=function(){var a=R(30,80),b=R(20,150-a);return P([Q("三角形三個角加起來是 ____ 度。",180),Q("三角形兩個角是 "+a+" 度和 "+b+" 度，第三個角是 ____ 度。",180-a-b),Q("四邊形四個角加起來是 ____ 度。",360)])};
/* 題型太少的代碼補幾種 */
addGen("S-2-1",function(){var n=R(3,6);return Q("有 "+n+" 條邊的平面圖形叫 ____ 邊形。",["","","","三","四","五","六"][n])});
addGen("S-2-2",function(){var k=R(2,5);return Q(k+" 個三角形共有 ____ 個角。",k*3)});
addGen("S-2-4",function(){var k=R(2,5);return Q(k+" 個正方形共有 ____ 個頂點。",k*4)});
addGen("S-4-5",function(){var a=R(3,12);return Q("正方形邊長 "+a+" 公分，四條邊加起來 ____ 公分。",4*a)});
addGen("S-4-8",function(){var a=R(3,12),b=R(2,9);return Q("平行四邊形相鄰兩邊是 "+a+" 和 "+b+" 公分，周長是 ____ 公分。",2*(a+b))});
addGen("S-5-1",function(){var n=R(5,8);return Q("正 "+n+" 邊形有 ____ 條邊一樣長。",n)});
addGen("S-5-3",function(){var r=R(2,9);return Q("半徑 "+r+" 公分的扇形，兩條半徑合起來長 ____ 公分。",2*r)});
addGen("S-5-4",function(){return pick("下面哪一個一定是線對稱圖形？____","圓",["平行四邊形","不規則四邊形"])});
addGen("S-1-2",function(){var k=R(2,6);return Q("桌上有 "+k+" 顆球和 "+(k+1)+" 個方盒，共 ____ 個。",2*k+1)});
addGen("R-6-1",function(){var a=R(2,9),b=R(1,4);return Q("("+a+" + 0.5) × "+(b*2)+" = ____",fmt((a+0.5)*b*2))});
addGen("N-6-5",function(){var a=R(1,9);return Q(a+" × 0.5 + 1/2 = ____（用小數表示）",fmt(a*0.5+0.5))});
addGen("N-6-2",function(){var p=P([[8,"2 × 2 × 2"],[27,"3 × 3 × 3"],[42,"2 × 3 × 7"],[50,"2 × 5 × 5"],[36,"2 × 2 × 3 × 3"],[60,"2 × 2 × 3 × 5"]]);return Q(p[0]+" 的質因數分解是 ____。",p[1])});
addGen("R-4-4",function(){var a=R(2,6),n=R(4,9);return Q("第 1 個圖有 "+a+" 個點，之後每個多 3 個，第 "+n+" 個圖有 ____ 個點。",a+3*(n-1))});

addGen("S-5-4",function(){var p=P([["正六邊形",6],["正八邊形",8],["菱形",2],["等腰三角形",1],["等腰梯形",1]]);return Q(p[0]+"有 ____ 條對稱軸。",p[1])});
addGen("S-5-4",function(){var d=R(2,9);return Q("線對稱圖形上一點到對稱軸 "+d+" 公分，對稱點到對稱軸也是 ____ 公分。",d)});
addGen("S-5-6",function(){var n=R(3,8);return P([Q(n+" 角柱有 ____ 個面。",n+2),Q(n+" 角錐有 ____ 個頂點。",n+1),Q(n+" 角柱有 ____ 條邊。",3*n)])});
addGen("S-5-7",function(){var n=R(3,8);return P([Q(n+" 角錐有 ____ 條邊。",2*n),Q(n+" 角柱有 ____ 個頂點。",2*n)])});
addGen("N-3-13",function(){var k=R(2,6);return P([Q(k+" 個長方形共有 ____ 個直角。",4*k),Q(k+" 個三角形板共有 ____ 個角。",3*k)])});
addGen("S-3-1",function(){var k=R(2,5);return Q("一張正方形紙有 4 個角，剪掉一個角（直直剪）後剩 ____ 個角。",5)});
addGen("S-2-2",function(){var k=R(2,4);return Q(k+" 個長方形共有 ____ 個角。",4*k)});
window.UNIT_GEN=UNIT_GEN;

/* 原出題器的題目轉成填空 */
function blankify(q){
  var s=q.replace(/= \?$/,"= ____").replace(/是多少元？$/,"是 ____ 元").replace(/是多少？$/,"是 ____")
    .replace(/多少元？$/,"____ 元").replace(/多少？$/,"____").replace(/幾/g,"____");
  if(s.indexOf("____")<0)s=s.replace(/？$/,"")+"：____";
  return s;
}
function tplKey(q){return typeof wsTemplateKey==="function"?wsTemplateKey(q):q.replace(/\d+/g,"#")}
/* 數字答案自動產生選項 */
function numOpts(a){
  var n=Number(a);if(!isFinite(n)||a==="")return null;
  var dec=(String(a).split(".")[1]||"").length,step=dec?Math.pow(10,-dec):(Math.abs(n)>=100?10:1),set={},out=[String(a)];set[a]=1;
  var cands=[n+step,n-step,n+2*step,n*2,n+10*step,n-2*step].map(function(x){return dec?(+x.toFixed(dec)).toString():String(Math.round(x))});
  for(var i=0;i<cands.length&&out.length<4;i++){var c=cands[i];if(!set[c]&&Number(c)>=0){set[c]=1;out.push(c)}}
  return out.length>=3?out:null;
}

/* 某年級、一組代碼可出的題目（每個代碼多抽幾次，數字不同也算不同題） */
function unitPool(g,codes){
  var items=[],seen={};
  function add(it,code){if(!it||it.a==null||it.a==="null"||seen[it.q])return;seen[it.q]=1;it.code=code;items.push(it)}
  codes.forEach(function(c){var f=UNIT_GEN[c];if(f)for(var i=0;i<60;i++){try{add(f(),c)}catch(e){}}});
  for(var i=0;i<900;i++){var m=makeMath(g,1+i%3),c=mathCodeOf(g,m.q);if(codes.indexOf(c)>=0)add({q:blankify(m.q),a:m.ansText||fmt(m.ans),opts:m.opts||null},c)}
  ((BANK[g]||{})["數學"]||[]).forEach(function(r){var c=mathCodeOf(g,r[0]);if(codes.indexOf(c)>=0)add({q:r[0].replace(/=\s*\?$/,"= ____"),a:r[1][r[2]],opts:[r[1][r[2]]].concat(r[1].filter(function(o,j){return j!==r[2]}))},c)});
  return items;
}
/* 從候選題挑 n 題：代碼、題型輪流挑，題型盡量不重複 */
function choose(items,n){
  var by={};items.forEach(function(it){var k=it.code+"|"+tplKey(it.q);(by[k]=by[k]||[]).push(it)});
  var keys=shuffleArr(Object.keys(by)),out=[];
  while(out.length<n){var moved=false;
    for(var i=0;i<keys.length&&out.length<n;i++){var l=by[keys[i]];if(l.length){out.push(l.splice(Math.floor(Math.random()*l.length),1)[0]);moved=true}}
    if(!moved)break;}
  return out;
}

/* ── 狀態 ── */
var U={subj:"數學",pub:"",sem:1,units:[],count:15,type:"mix"};
function pubs(){return Object.keys(TEXTBOOK_UNITS)}
function defPub(){var p=(typeof tbPublisher==="function"&&tbPublisher())||"";return p||pubs()[0]}
function unitList(){var t=TEXTBOOK_UNITS[U.pub]&&TEXTBOOK_UNITS[U.pub][wsGrade];return t&&t[U.sem]||[]}
function resetUnits(){
  if(!U.pub)U.pub=defPub();
  var pr=null;try{pr=typeof tbProgress==="function"?tbProgress(wsGrade):null}catch(e){}
  if(pr&&pr.pub===U.pub){U.sem=pr.sem;U.units=[pr.idx]}else{U.units=[0]}
}
function subjects(){var s=typeof subjectsOf==="function"?subjectsOf(wsGrade):["數學"];return ["數學"].concat(s.filter(function(x){return x!=="數學"&&x!=="綜合"}))}

/* ── 介面 ── */
var kindsBox=$("wsKinds"),panel=document.createElement("div");panel.className="ws-unit no-print hidden";panel.id="wsUnitPanel";
kindsBox.parentNode.insertBefore(panel,kindsBox.nextSibling);
var _setWsGrade=setWsGrade;
setWsGrade=function(g){
  var gradeChanged=g!==wsGrade;
  _setWsGrade.apply(this,arguments);
  var kb=kindsBox.querySelectorAll(".pill");
  var b=document.createElement("button");b.type="button";b.className="pill"+(wsKind==="unit"?" on-o":"");
  b.innerHTML=iconSVG("target","pill-ic")+"依單元出卷";
  b.onclick=function(){wsKind="unit";setWsGrade(wsGrade);genWorksheet()};
  kindsBox.appendChild(b);
  if(wsKind==="unit")kb.forEach(function(x){x.classList.remove("on","on-o")});
  if(gradeChanged||!U.units.length)resetUnits();
  if(subjects().indexOf(U.subj)<0)U.subj="數學";
  renderPanel();
};
function chip(label,on,attr){return '<button type="button" class="pill'+(on?" on":"")+'" '+attr+'>'+esc(label)+"</button>"}
function renderPanel(){
  panel.classList.toggle("hidden",wsKind!=="unit");
  if(wsKind!=="unit")return;
  var h='<div class="sel-row"><span class="lab">科目</span>'+subjects().map(function(s){return chip(s,U.subj===s,'data-u-subj="'+esc(s)+'"')}).join("")+"</div>";
  if(U.subj==="數學"){
    h+='<div class="sel-row"><span class="lab">版本</span>'+pubs().map(function(p){return chip(p,U.pub===p,'data-u-pub="'+esc(p)+'"')}).join("")+"</div>"
      +'<div class="sel-row"><span class="lab">學期</span>'+chip(wsGrade+" 上",U.sem===1,'data-u-sem="1"')+chip(wsGrade+" 下",U.sem===2,'data-u-sem="2"')+"</div>"
      +'<div class="sel-row ws-unit-list"><span class="lab">單元<small>可多選</small></span>'+unitList().map(function(u,i){
        return '<button type="button" class="pill'+(U.units.indexOf(i)>=0?" on":"")+'" data-u-unit="'+i+'"><small>第 '+esc(String(u.n))+' 單元</small>'+esc(u.name)+"</button>"}).join("")+"</div>";
  }else h+='<p class="ws-unit-note">'+esc(U.subj)+"還沒有單元資料，先依 "+wsGrade+" 年級從題庫出選擇題卷。</p>";
  h+='<div class="sel-row ws-count"><span class="lab">題數</span>'+[10,15,20,30].map(function(n){return chip(n+" 題",U.count===n,'data-u-count="'+n+'"')}).join("")+"</div>";
  if(U.subj==="數學")h+='<div class="sel-row"><span class="lab">題型</span>'+[["fill","填空題"],["choice","選擇題"],["mix","混合"]].map(function(t){return chip(t[1],U.type===t[0],'data-u-type="'+t[0]+'"')}).join("")+"</div>";
  panel.innerHTML=h;
}
panel.addEventListener("click",function(e){
  var b=e.target.closest("button");if(!b)return;var d=b.dataset;
  if(d.uSubj){U.subj=d.uSubj}
  else if(d.uPub){U.pub=d.uPub;U.units=[0]}
  else if(d.uSem){U.sem=+d.uSem;U.units=[0]}
  else if(d.uUnit!=null){var i=+d.uUnit,k=U.units.indexOf(i);if(k>=0){if(U.units.length>1)U.units.splice(k,1)}else U.units.push(i);U.units.sort(function(a,b){return a-b})}
  else if(d.uCount){U.count=+d.uCount}
  else if(d.uType){U.type=d.uType}
  else return;
  renderPanel();genWorksheet();
});

/* ── 出題 ── */
var uInfo="";
function genUnit(){
  wsShowAns=false;wsItems=[];
  if(U.subj!=="數學"){
    var bank=shuffleArr(((BANK[wsGrade]||{})[U.subj]||[]).slice());var seen={};
    for(var i=0;i<bank.length&&wsItems.length<U.count;i++){var r=bank[i];if(seen[r[0]])continue;seen[r[0]]=1;
      wsItems.push({q:r[0],a:r[1][r[2]],opts:shuffleArr(r[1].slice()),choice:true})}
    uInfo=U.subj+" 選擇題";return;
  }
  var list=unitList(),codes=[],names=[];
  U.units.forEach(function(i){var u=list[i];if(!u)return;names.push("第 "+u.n+" 單元 "+u.name);u.c.forEach(function(c){if(codes.indexOf(c)<0)codes.push(c)})});
  var picked=choose(unitPool(wsGrade,codes),U.count);
  picked.forEach(function(it,i){
    var noBlank=it.q.indexOf("____")<0;
    var wantChoice=U.type==="choice"||(U.type==="mix"&&i%2===1)||(noBlank&&!!it.opts);
    var opts=it.opts||(wantChoice?numOpts(it.a):null);
    if(wantChoice&&opts){wsItems.push({q:it.q,a:it.a,opts:shuffleArr(opts),choice:true})}
    else wsItems.push({q:noBlank?it.q+"　答：____":it.q,a:it.a,choice:false});
  });
  wsItems=shuffleArr(wsItems);
  uInfo=U.pub+" "+wsGrade+(U.sem===1?" 上":" 下")+" "+names.join("、");
}
var _gen=genWorksheet;
genWorksheet=function(){if(wsKind!=="unit")return _gen.apply(this,arguments);genUnit();renderWorksheet()};
$("wsGen").onclick=function(){genWorksheet()};

var ABCD="ABCD";
function itemHTML(it,i){
  if(!it.choice){var qh=esc(it.q);if(wsShowAns)qh=qh.replace(/_{3,}([。，？！、）]?)/,function(m,pu){return '<span class="ws-ans-keep"><span class="ws-ans">'+esc(it.a)+"</span>"+pu+"</span>"});return "<div>"+(i+1)+". "+qh+"</div>"}
  return '<div class="ws-choice">'+(i+1)+". "+esc(it.q.replace(/____/g,"（　　）"))+'<div class="ws-opts">'+it.opts.map(function(o,j){return '<span'+(wsShowAns&&o===it.a?' class="ws-ans-opt"':"")+">("+ABCD[j]+") "+esc(o)+"</span>"}).join("")+"</div></div>";
}
function ansText(it,i){if(!it.choice)return (i+1)+". "+it.a;var j=it.opts.indexOf(it.a);return (i+1)+". ("+ABCD[j]+") "+it.a}
var _title=worksheetTitle;
worksheetTitle=function(){if(wsKind!=="unit")return _title.apply(this,arguments);return wsGrade+" 年級 · "+U.subj+"單元卷"};
var _note=worksheetNote;
worksheetNote=function(){if(wsKind!=="unit")return _note.apply(this,arguments);return uInfo+"・共 "+wsItems.length+" 題"};
var _render=renderWorksheet;
renderWorksheet=function(){
  if(wsKind!=="unit")return _render.apply(this,arguments);
  var html="<h3>"+iconSVG("target","ws-ic")+esc(worksheetTitle())+"</h3>"
    +'<div class="ws-meta"><span class="nb">姓名：＿＿＿＿＿＿</span>　<span class="nb">日期：＿＿月＿＿日</span>　<span class="nb">得分：＿＿＿＿</span></div>'
    +'<div class="ws-meta" style="margin-top:-10px">'+esc(worksheetNote())+"</div>";
  if(!wsItems.length)html+='<p class="ws-unit-note">這個單元目前還出不了題，換一個單元或加選其他單元試試。</p>';
  html+='<div class="ws-unit-items">'+wsItems.map(itemHTML).join("")+"</div>";
  if(wsItems.length&&U.subj==="數學"&&wsItems.length<U.count)html+='<p class="ws-unit-note">這些單元目前能出 '+wsItems.length+" 題不重複的題目，想要更多題可以多選幾個單元。</p>";
  if(wsShowAns)html+='<div class="ws-answer-box"><h4>答案</h4><p>'+wsItems.map(function(it,i){return esc(ansText(it,i))}).join("　")+"</p></div>";
  html+='<p class="ws-source">出處：怪獸團長與 AI 協同製作・玩學教育天地｜單元順序整理自各校公開課程計畫，題目為自編，不使用出版社內容｜可供個人、親子共學與學校課堂免費列印，未經授權不得營利使用</p>';
  $("wsPreview").innerHTML=html;
  $("wsAnswers").innerHTML=iconSVG("eye")+(wsShowAns?"隱藏答案":"顯示答案");
  $("wsAnswers").setAttribute("aria-pressed",wsShowAns?"true":"false");
};
/* 下載：單元卷自己組檔案（原本的下載只認識三種學習單） */
$("wsDownload").addEventListener("click",function(e){
  if(wsKind!=="unit")return;
  e.stopImmediatePropagation();e.preventDefault();
  var body=wsItems.map(function(it,i){
    if(!it.choice)return "<p>"+(i+1)+". "+esc(it.q)+"</p>";
    return "<p>"+(i+1)+". "+esc(it.q.replace(/____/g,"（　　）"))+"<br>"+it.opts.map(function(o,j){return "("+ABCD[j]+") "+esc(o)}).join("　　")+"</p>";
  }).join("")+"<hr><h3>答案</h3><p>"+wsItems.map(function(it,i){return esc(ansText(it,i))}).join("　")+"</p>";
  var doc="<!doctype html><html lang='zh-Hant'><head><meta charset='utf-8'><title>"+esc(worksheetTitle())+"</title><style>body{font-family:sans-serif;max-width:760px;margin:40px auto;padding:0 24px;line-height:2}h1{text-align:center}</style></head><body>"
    +"<h1>"+esc(worksheetTitle())+"</h1><p>姓名：＿＿＿＿＿＿　日期：＿＿月＿＿日　得分：＿＿＿＿</p><p>"+esc(worksheetNote())+"</p>"+body
    +"<p style='margin-top:32px;border-top:1px solid #ccc;padding-top:8px;font-size:13px;color:#666;line-height:1.6'>出處：怪獸團長與 AI 協同製作・玩學教育天地。單元順序整理自各校公開課程計畫，題目為自編。可供個人、親子共學與學校課堂免費列印使用；未經授權不得營利使用。</p></body></html>";
  var blob=new Blob([doc],{type:"text/html;charset=utf-8"}),a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download="學習單-"+worksheetTitle().replace(/\s/g,"")+".html";
  document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},2000);
},true);
setWsGrade(wsGrade);
})();
