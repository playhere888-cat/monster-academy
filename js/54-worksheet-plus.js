"use strict";
/* ═══ 學習單修正＋依單元出卷優化（2026-12-20）═══
   1) 成語練習學習單：02 號檔加了「成語練習」種類按鈕，但出題走 FLASH[年級].idiom（不存在）
      會出錯、預覽停在上一張（選成語卻看到數學單元卷）。本檔接管成語出卷：
      依年級＋學期進度（只出到本月教過的）從 IDIOM_TERM 抽題，例句填空／看意思寫成語交替。
   2) 依單元出卷優化：難度（基礎／標準／挑戰，多抽幾組挑最符合的）、答案解析開關
      （題庫題帶原解析、成語帶意思、數學給檢查提示）、列印按鈕＋A4 列印版面。
   3) 成語卷題數可選（10／15／20）。 */
(function(){
if(typeof genWorksheet!=="function"||!document.getElementById("wsPreview"))return;
function $(id){return document.getElementById(id)}
var SEQ=[9,10,11,12,1,2,3,4,5,6];
var state={idiomCount:15,diff:"std",explain:true}; /* explain 固定開：解析跟著「答案與解析」一起顯示 */

/* ── 成語池：到本月為止教過的 ── */
function idiomPool(g){
  var m=new Date().getMonth()+1,idx=SEQ.indexOf(m);if(idx<0)idx=SEQ.length-1;
  var byMon=(window.IDIOM_TERM&&IDIOM_TERM[g])||{},out=[],seen={};
  SEQ.slice(0,idx+1).forEach(function(mon){
    String(byMon[mon]||"").split(";").forEach(function(x){
      var p=x.split("|"),w=(p[0]||"").trim(),mean=(p[1]||"").trim(),sent=(p[2]||"").trim();
      if(!w||!mean||!sent||seen[w])return;seen[w]=1;
      out.push({word:w,mean:mean,sent:sent,mon:mon});
    });
  });
  return out;
}
function genIdiom(){
  wsShowAns=false;
  var all=idiomPool(wsGrade),nowM=new Date().getMonth()+1;
  var cur=shuffle(all.filter(function(it){return it.mon===nowM}));
  var back=shuffle(all.filter(function(it){return it.mon!==nowM}));
  var target=Math.min(state.idiomCount,all.length);
  var takeCur=Math.min(cur.length,Math.ceil(target/2));
  var pool=shuffle(cur.slice(0,takeCur).concat(back.slice(0,target-takeCur)));
  if(pool.length<target)pool=pool.concat(cur.slice(takeCur,takeCur+(target-pool.length)));
  wsItems=pool.slice(0,target).map(function(it,i){
    var fill=i%2===0;
    var kw=/^(.)\1(.)\2$/.test(it.word)&&it.word!=="堂堂正正"&&it.word!=="三三兩兩"?"四字語詞":"成語"; /* 疊字詞不是成語（2026-12-23） */
    return{q:fill?it.sent:("「"+it.mean+"」是哪一個"+kw+"？____"),a:it.word,
      mean:it.mean,sent:it.sent,fill:fill,idiom:true};
  });
}
function idiomTitle(){return wsGrade+" 年級 · 成語練習學習單"}
function idiomNote(){
  var m=new Date().getMonth()+1;
  return "依學期進度出題（到 "+m+" 月為止教過的成語）・共 "+wsItems.length+" 題，先想意思再填";
}
function renderIdiom(){
  var html="<h3>"+iconSVG("subj-chinese","ws-ic")+esc(idiomTitle())+"</h3>"
    +'<div class="ws-meta"><span class="nb">姓名：＿＿＿＿＿＿</span>　<span class="nb">日期：＿＿月＿＿日</span>　<span class="nb">得分：＿＿＿＿</span></div>'
    +'<div class="ws-meta" style="margin-top:-10px">'+esc(idiomNote())+"</div>";
  if(!wsItems.length)html+='<p class="ws-unit-note">這個年級目前還沒有成語可以出卷，換個年級試試。</p>';
  html+='<div class="ws-unit-items ws-idiom-items">'+wsItems.map(function(it,i){
    var qh=esc(it.q);
    if(wsShowAns)qh=qh.replace(/_{3,}([。，？！、）]?)/,function(mm,pu){
      return '<span class="ws-ans-keep"><span class="ws-ans">'+esc(it.a)+"</span>"+pu+"</span>"});
    return "<div>"+(i+1)+". "+qh
      +(wsShowAns?'<div class="ws-idiom-mean">意思：'+esc(it.mean)+"</div>":"")+"</div>";
  }).join("")+"</div>";
  if(wsShowAns)html+='<div class="ws-answer-box"><h4>答案</h4><p>'
    +wsItems.map(function(it,i){return (i+1)+". "+esc(it.a)}).join("　")+"</p></div>";
  html+='<p class="ws-source">出處：怪獸團長與 AI 協同製作・玩學教育天地｜成語意思與例句為原創整理｜可供個人、親子共學與學校課堂免費列印，未經授權不得營利使用</p>';
  $("wsPreview").innerHTML=html;
  $("wsAnswers").innerHTML=iconSVG("eye")+(wsShowAns?"隱藏答案":"顯示答案");
  $("wsAnswers").setAttribute("aria-pressed",wsShowAns?"true":"false");
}

/* ── 解析：題庫題查原解析，成語用意思，數學寫出算式（2026-12-20 改：答案與解析合成一框） ── */
var ABC=["A","B","C","D"];
function ansLabel(it){
  if(it.idiom)return it.a;
  if(it.choice&&it.opts){var j=it.opts.indexOf(it.a);return (j>=0?"("+ABC[j]+") ":"")+it.a}
  return String(it.a);
}
function fmtN(n){return String(Math.round(n*10000)/10000)}
var OPS=[["+",function(x,y){return x+y}],["−",function(x,y){return x-y}],["×",function(x,y){return x*y}],["÷",function(x,y){return y?x/y:NaN}]];
/* 題目關鍵字暗示的運算，同分時優先 */
function opHint(q){
  var h=[];
  if(/又|再|一共|共有|總共|合起來|加起來|和是|多\s*\d/.test(q))h.push("+");
  if(/少|剩|用掉|吃掉|走了|飛走|送給|送出|賣掉|相差|差/.test(q))h.push("−");
  if(/每|倍|排|盒|包|袋|組/.test(q))h.push("×");
  if(/平分|分給|分成|每人分|平均|幾組|幾盒|幾包|幾袋/.test(q))h.push("÷");
  return h;
}
/* 常見題型直接寫算法（通用搜尋找不到或容易湊錯的） */
function specialSteps(q,ans,nums){
  var n=nums,A=String(ans).trim(),f=fmtN,AV=parseFloat(A.replace(/[,，]/g,""));
  /* 驗算：算出來的數要等於標準答案才顯示 */
  function chk(v,str){return Math.abs(v-AV)<1e-6?str:""}
  var sum=function(a){return a.reduce(function(t,v){return t+v},0)};
  var fr=q.match(/(\d+(?:\.\d+)?)\s*的\s*(\d+)\/(\d+)/);
  if(fr&&splitSteps()&&+fr[2]!==1){var N1=+fr[1],a1=+fr[2],b1=+fr[3];return chk(N1/b1*a1,"算式："+N1+" ÷ "+b1+" = "+f(N1/b1)+"，"+f(N1/b1)+" × "+a1+" = "+f(N1/b1*a1)+"（先平分成 "+b1+" 份，取 "+a1+" 份）");}
  if(fr){var N=+fr[1],a=+fr[2],b=+fr[3];return chk(N/b*a,"算式："+N+" ÷ "+b+(a!==1?" × "+a:"")+" = "+f(N/b*a)+"（先平分成 "+b+" 份，取 "+a+" 份）");}
  /* 題目有分數時不用通用湊數（分子分母會被拆開） */
  if(/\d+\/\d+/.test(q))return "-";
  if(/[、,，]\s*(□|_{2,})/.test(q)&&n.length>=3&&n.every(function(v,i){return Math.abs(v-(i+1)*(i+1))<1e-9}))return chk((n.length+1)*(n.length+1),"規律：1×1、2×2、3×3…，下一個是 "+(n.length+1)+" × "+(n.length+1)+" = "+((n.length+1)*(n.length+1)));
  if(/[、,，]\s*(□|_{2,})/.test(q)&&n.length>=3){var d=n[1]-n[0];if(n.every(function(v,i){return !i||Math.abs(v-n[i-1]-d)<1e-9}))return chk(n[n.length-1]+d,"規律：每次"+(d>=0?"多 "+d:"少 "+(-d))+"，"+f(n[n.length-1])+(d>=0?" + ":" − ")+Math.abs(d)+" = "+A);return "-";}
  if(/幾個十和幾個一|由幾個十/.test(q)){var m0=q.match(/(\d+)是由/)||q.match(/(\d{2})/);if(m0){var v0=+m0[1];return v0+" = "+Math.floor(v0/10)+" 個十 + "+(v0%10)+" 個一";}}
  if(/個半小時/.test(q)&&n.length===1)return chk(n[0]*30,"算式："+n[0]+" × 30 = "+(n[0]*30)+"（半小時＝30 分鐘）")||chk(n[0]*60+30,splitSteps()?n[0]+" 小時＝"+(n[0]*60)+" 分鐘，算式："+(n[0]*60)+" + 30 = "+(n[0]*60+30):"算式："+n[0]+" × 60 + 30 = "+(n[0]*60+30)+"（1 小時＝60 分鐘，半小時＝30 分鐘）");
  if(/小時\s*\d+\s*分鐘/.test(q)&&n.length===2&&splitSteps())return chk(n[0]*60+n[1],n[0]+" 小時＝"+(n[0]*60)+" 分鐘，算式："+(n[0]*60)+" + "+n[1]+" = "+(n[0]*60+n[1]));
  if(/小時\s*\d+\s*分鐘/.test(q)&&/分鐘/.test(q)&&n.length===2)return chk(n[0]*60+n[1],"算式："+n[0]+" × 60 + "+n[1]+" = "+(n[0]*60+n[1])+"（1 小時＝60 分鐘）");
  if(/打\s*\d+\s*折/.test(q)&&n.length===2)return chk(n[0]*n[1]/10,"算式："+n[0]+" × "+(n[1]/10)+" = "+f(n[0]*n[1]/10)+"（打 "+n[1]+" 折＝原價的 "+(n[1]*10)+"%）");
  if(/坐得下|裝得下|才夠/.test(q)&&n.length===2){var big=Math.max(n[0],n[1]),sm=Math.min(n[0],n[1]),qq=Math.floor(big/sm),rr=big%sm;return chk(qq+(rr?1:0),"算式："+big+" ÷ "+sm+" = "+qq+(rr?" … "+rr+"，剩下的也要 1 排，"+qq+" + 1 = "+(qq+1):""));}
  if(/最小公倍數/.test(q)&&n.length===2){var l=n[0];while(l%n[1])l+=n[0];return chk(l,n[0]+" 的倍數："+[1,2,3,4,5,6].map(function(i){return n[0]*i}).filter(function(v){return v<=l}).join("、")+"，最先也是 "+n[1]+" 的倍數的是 "+l);}
  if(/最大公因數/.test(q)&&n.length===2){var g1=n[0],g2=n[1];while(g2){var tt=g1%g2;g1=g2;g2=tt}return chk(g1,n[0]+" 和 "+n[1]+" 共同的因數裡最大的是 "+g1);}
  if(/直角/.test(q)&&/度/.test(q)&&n.length===1)return chk(90-n[0],"算式：90 − "+n[0]+" = "+(90-n[0])+"（直角是 90 度）");
  if(/平角|一直線/.test(q)&&/度/.test(q)&&n.length===1)return chk(180-n[0],"算式：180 − "+n[0]+" = "+(180-n[0])+"（平角是 180 度）");
  if(/中間的數/.test(q)&&n.length===2)return chk((n[0]+n[1])/2,"算式：("+n[0]+" + "+n[1]+") ÷ 2 = "+f((n[0]+n[1])/2));
  if(/小時\s*=?\s*_*\s*分鐘|小時是.*分鐘/.test(q)&&n.length===1)return chk(n[0]*60,"算式："+n[0]+" × 60 = "+(n[0]*60)+"（1 小時＝60 分鐘）");
  if(/分鐘\s*=?\s*_*\s*秒/.test(q)&&n.length===1)return chk(n[0]*60,"算式："+n[0]+" × 60 = "+(n[0]*60)+"（1 分鐘＝60 秒）");
  var cv=q.match(/(\d+)\s*(公里|公斤|公升)\s*(\d+)\s*(公尺|公克|毫升)/);
  if(cv&&splitSteps())return chk(+cv[1]*1000+(+cv[3]),cv[1]+" "+cv[2]+"＝"+(+cv[1]*1000)+" "+cv[4]+"，算式："+(+cv[1]*1000)+" + "+cv[3]+" = "+(+cv[1]*1000+(+cv[3])));
  if(cv)return chk(+cv[1]*1000+(+cv[3]),"算式："+cv[1]+" × 1000 + "+cv[3]+" = "+(+cv[1]*1000+(+cv[3]))+"（1 "+cv[2]+"＝1000 "+cv[4]+"）");
  var cm=q.match(/(\d+)\s*公尺\s*(\d+)\s*公分/);
  if(cm&&splitSteps())return chk(+cm[1]*100+(+cm[2]),cm[1]+" 公尺＝"+(+cm[1]*100)+" 公分，算式："+(+cm[1]*100)+" + "+cm[2]+" = "+(+cm[1]*100+(+cm[2])));
  if(cm)return chk(+cm[1]*100+(+cm[2]),"算式："+cm[1]+" × 100 + "+cm[2]+" = "+(+cm[1]*100+(+cm[2]))+"（1 公尺＝100 公分）");
  if(/周長/.test(q)&&/長方形/.test(q)&&n.length>=2&&splitSteps())return chk((n[0]+n[1])*2,"算式："+n[0]+" + "+n[1]+" + "+n[0]+" + "+n[1]+" = "+((n[0]+n[1])*2)+"（四條邊加起來）");
  if(/周長/.test(q)&&/正方形/.test(q)&&n.length>=1&&splitSteps())return chk(n[0]*4,"算式："+n[0]+" + "+n[0]+" + "+n[0]+" + "+n[0]+" = "+(n[0]*4)+"（四條邊一樣長）");
  if(/周長/.test(q)&&/長方形/.test(q)&&n.length>=2)return chk((n[0]+n[1])*2,"算式：("+n[0]+" + "+n[1]+") × 2 = "+((n[0]+n[1])*2)+"（長方形周長＝(長＋寬)×2）");
  if(/周長/.test(q)&&/正方形/.test(q)&&n.length>=1)return chk(n[0]*4,"算式："+n[0]+" × 4 = "+(n[0]*4)+"（正方形周長＝邊長×4）");
  if(/面積/.test(q)&&/梯形/.test(q)&&n.length>=3)return chk((n[0]+n[1])*n[2]/2,"算式：("+n[0]+" + "+n[1]+") × "+n[2]+" ÷ 2 = "+f((n[0]+n[1])*n[2]/2)+"（梯形面積＝(上底＋下底)×高÷2）");
  if(/面積/.test(q)&&/三角形/.test(q)&&n.length>=2)return chk(n[0]*n[1]/2,"算式："+n[0]+" × "+n[1]+" ÷ 2 = "+f(n[0]*n[1]/2)+"（三角形面積＝底×高÷2）");
  if(/面積/.test(q)&&/正方形/.test(q)&&n.length>=1)return chk(n[0]*n[0],"算式："+n[0]+" × "+n[0]+" = "+f(n[0]*n[0])+"（正方形面積＝邊長×邊長）");
  if(/平均/.test(q)&&n.length>=2&&Math.abs(sum(n)/n.length-parseFloat(A))<1e-6)return "算式：("+n.join(" + ")+") ÷ "+n.length+" = "+f(sum(n))+" ÷ "+n.length+" = "+A+"（平均＝總和÷個數）";
  if(/三角形/.test(q)&&/度/.test(q)&&n.length===2&&180-sum(n)==parseFloat(A))return "算式：180 − "+n[0]+" − "+n[1]+" = "+A+"（三角形三個角加起來 180 度）";
  if(/四邊形/.test(q)&&/度/.test(q)&&n.length===3&&360-sum(n)==parseFloat(A))return "算式：360 − "+n.join(" − ")+" = "+A+"（四邊形四個角加起來 360 度）";
  if(/餘數是/.test(q)&&n.length>=2&&n[1])return chk(n[0]%n[1],"算式："+n[0]+" ÷ "+n[1]+" = "+Math.floor(n[0]/n[1])+" … "+(n[0]%n[1])+"，餘數是 "+(n[0]%n[1]));
  if(/因數共有/.test(q)&&n.length===1){var fs=[];for(var i=1;i<=n[0];i++)if(n[0]%i===0)fs.push(i);return chk(fs.length,n[0]+" 的因數："+fs.join("、")+"，共 "+fs.length+" 個");}
  if(/下一個數/.test(q)&&n.length===1)return chk(n[0]+1,"算式："+n[0]+" + 1 = "+(n[0]+1));
  if(/上一個數|前一個數/.test(q)&&n.length===1)return chk(n[0]-1,"算式："+n[0]+" − 1 = "+(n[0]-1));
  if(/奇數還是偶數/.test(q))return "看個位數字 "+String(n[0]).slice(-1)+"："+(n[0]%2?"1、3、5、7、9 結尾是奇數":"0、2、4、6、8 結尾是偶數");
  if(/四捨五入到(十|百|千)位/.test(q)){var u={"十":10,"百":100,"千":1000}[q.match(/四捨五入到(十|百|千)位/)[1]],r=n[0]%u,half=u/2;return "看"+({10:"個",100:"十",1000:"百"}[u])+"位："+(r>=half?"大於或等於 5，進位":"小於 5，捨去")+"，"+n[0]+" ≈ "+A;}
  if(/比較大|哪一個比較大/.test(q)&&n.length>=2)return f(Math.max.apply(null,n))+" > "+f(Math.min.apply(null,n))+"，比較大的是 "+A;
  if(/萬等於/.test(q)&&n.length===1)return chk(n[0]*10000,"算式："+n[0]+" × 10000 = "+(n[0]*10000)+"（1 萬＝10000）");
  if(/：/.test(q)&&/甲/.test(q)&&n.length>=3){var a=n[0],b=n[1],k=n[2],t=parseFloat(A);if(Math.abs(k/a*b-t)<1e-6)return "算式："+k+" ÷ "+a+" × "+b+" = "+A+"（甲是 "+a+" 份的 "+k+"，1 份是 "+f(k/a)+"）";if(Math.abs(k/b*a-t)<1e-6)return "算式："+k+" ÷ "+b+" × "+a+" = "+A;}
  if(/前面有.*人/.test(q)&&n.length===1)return chk(n[0]-1,"算式："+n[0]+" − 1 = "+(n[0]-1)+"（自己不算）");
  if(/後面有.*人/.test(q)&&n.length===2)return chk(n[0]-n[1],"算式："+n[0]+" − "+n[1]+" = "+(n[0]-n[1]));
  return "";
}
/* 從題目的數字找出能得到答案的算式（最多三個數、兩步） */
/* 算式寫法依 108 課綱：三年級以下兩步驟題分步寫、不用併式；四年級起（R-4-1）才寫併式與括號 */
function splitSteps(){return (+wsGrade||3)<=3}
function mathSteps(q,a){
  q=String(q||"");var ans=String(a==null?"":a).trim();
  var UN="(億|千萬|百萬|十萬|萬|千|百|十|一)";
  var pv=q.match(new RegExp("\\d+\\s*個\\s*"+UN,"g"));
  if(pv&&pv.length>=2){
    var V={"億":100000000,"千萬":10000000,"百萬":1000000,"十萬":100000,"萬":10000,"千":1000,"百":100,"十":10,"一":1},sum=0;
    var says=[],vals=[];
    pv.forEach(function(t){var m=t.match(new RegExp("(\\d+)\\s*個\\s*"+UN));var v=(+m[1])*V[m[2]];sum+=v;says.push(m[1]+" 個"+m[2]+"是 "+v);if(v)vals.push(v)});
    var av=parseFloat(ans.replace(/[,，]/g,""));
    return Math.abs(sum-av)<1e-6?says.join("、")+"，"+vals.join(" + ")+" = "+sum:"";
  }
  var pm=q.match(/(\d{2,})\s*的「(\d)」在/);
  if(pm){var s=pm[1],names=["個","十","百","千","萬","十萬","百萬","千萬"];
    return s+" 由左到右："+s.split("").map(function(d,i){return names[s.length-1-i]+"位 "+d}).join("、")+"，所以「"+pm[2]+"」在"+ans+"位。"}
  var nums=(q.replace(/(\d),(\d{3})/g,"$1$2").match(/\d+(\.\d+)?/g)||[]).map(Number).slice(0,5);
  if(!nums.length)return "";
  var sp=specialSteps(q,ans,nums);if(sp==="-")return "";if(sp)return sp;
  var rm=ans.match(/^(\d+)\s*餘\s*(\d+)/);
  if(rm){
    for(var i=0;i<nums.length;i++)for(var j=0;j<nums.length;j++){if(i===j||!nums[j])continue;
      if(Math.floor(nums[i]/nums[j])===+rm[1]&&nums[i]%nums[j]===+rm[2])return "算式："+nums[i]+" ÷ "+nums[j]+" = "+rm[1]+" … "+rm[2]+"（驗算："+nums[j]+"×"+rm[1]+"+"+rm[2]+"="+nums[i]+"）"}
    return "";
  }
  var clean=ans.replace(/[,，\s]/g,"");
  if(!/^-?\d+(\.\d+)?$/.test(clean))return "";
  var target=parseFloat(clean);if(isNaN(target))return "";
  var pref=opHint(q),best="",bestScore=-1;
  function hit(v){return Math.abs(v-target)<1e-6}
  function sc(ops,used){return used+0.5*ops.filter(function(o){return pref.indexOf(o)>=0}).length}
  for(var i2=0;i2<nums.length;i2++)for(var j2=0;j2<nums.length;j2++){
    if(i2===j2)continue;
    OPS.forEach(function(o){
      var v=o[1](nums[i2],nums[j2]);
      if(hit(v)){var s1=sc([o[0]],2);if(s1>bestScore){bestScore=s1;best=fmtN(nums[i2])+" "+o[0]+" "+fmtN(nums[j2])+" = "+fmtN(target)}}
    });
    for(var k=0;k<nums.length;k++){
      if(k===i2||k===j2)continue;
      OPS.forEach(function(o1){
        var v1=o1[1](nums[i2],nums[j2]);if(isNaN(v1)||v1<0)return;
        OPS.forEach(function(o2){
          if(!hit(o2[1](v1,nums[k])))return;
          var s2=sc([o1[0],o2[0]],3)-(v1%1?1.5:0);if(s2<=bestScore)return;bestScore=s2;
          var paren=/[×÷]/.test(o2[0])&&/[+−]/.test(o1[0]);
          if(splitSteps()){best=fmtN(nums[i2])+" "+o1[0]+" "+fmtN(nums[j2])+" = "+fmtN(v1)+"，"+fmtN(v1)+" "+o2[0]+" "+fmtN(nums[k])+" = "+fmtN(target);return}
          best=(paren?"(":"")+fmtN(nums[i2])+" "+o1[0]+" "+fmtN(nums[j2])+(paren?")":"")+" "+o2[0]+" "+fmtN(nums[k])+" = "+fmtN(target)
            +(paren?"":"（先算 "+fmtN(nums[i2])+" "+o1[0]+" "+fmtN(nums[j2])+" = "+fmtN(v1)+"）");
        });
      });
    }
  }
  /* 第二種形狀：a − b × c、a − b ÷ c 這類（後面先算） */
  for(var x=0;x<nums.length;x++)for(var y=0;y<nums.length;y++)for(var z=0;z<nums.length;z++){
    if(x===y||y===z||x===z)continue;
    OPS.slice(2).forEach(function(o1){
      var v1=o1[1](nums[y],nums[z]);if(isNaN(v1)||v1%1)return;
      OPS.slice(0,2).forEach(function(o2){
        if(!hit(o2[1](nums[x],v1)))return;
        var s3=sc([o1[0],o2[0]],3)-0.2;if(s3<=bestScore)return;bestScore=s3;
        if(splitSteps()){best=fmtN(nums[y])+" "+o1[0]+" "+fmtN(nums[z])+" = "+fmtN(v1)+"，"+fmtN(nums[x])+" "+o2[0]+" "+fmtN(v1)+" = "+fmtN(target);return}
        best=fmtN(nums[x])+" "+o2[0]+" "+fmtN(nums[y])+" "+o1[0]+" "+fmtN(nums[z])+" = "+fmtN(target)+"（先算 "+fmtN(nums[y])+" "+o1[0]+" "+fmtN(nums[z])+" = "+fmtN(v1)+"）";
      });
    });
  }
  /* 只用一個數字或湊不出算式：不硬給 */
  return best?"算式："+best:"";
}
function explainOf(it){
  if(it.idiom)return "意思："+it.mean+"。例句："+it.sent.replace("____",it.a);
  if(typeof BANK!=="undefined"&&BANK[wsGrade]){
    var subs=Object.keys(BANK[wsGrade]);
    for(var s=0;s<subs.length;s++){
      var arr=BANK[wsGrade][subs[s]]||[];
      for(var i=0;i<arr.length;i++)if(arr[i][0]===it.q&&arr[i][3])return arr[i][3];
    }
  }
  var q=it.q||"";
  var steps=mathSteps(q,it.a);if(steps)return steps;
  if(/分數|\d+\/\d+/.test(q))return "先通分或約分再計算，答案記得化成最簡分數。";
  if(/%|百分率|折/.test(q))return "先找出「全部是多少」，再用百分率換算。";
  if(/面積|周長|體積|表面積/.test(q))return "先寫公式再代入數字，單位不要忘記（面積用平方、體積用立方）。";
  if(/小時|分鐘|星期|幾點/.test(q))return "注意單位換算：1 小時＝60 分鐘、1 星期＝7 天。";
  if(/公尺|公分|公里|公斤|公克|公升|毫升/.test(q))return "先把單位換成一樣再計算。";
  if(/平均/.test(q))return "平均＝總和 ÷ 個數，先加起來再除。";
  return "";
}
/* 答案與解析合成一個框：每題一行「題號. 答案　解析」 */
function injectExplain(){
  if(!wsShowAns||!wsItems.length)return;
  var pv=$("wsPreview");if(!pv)return;
  var old=pv.querySelectorAll(".ws-answer-box,.ws-explain-box");
  var div=document.createElement("div");div.className="ws-answer-box ws-ae-box";
  div.innerHTML="<h4>答案與解析</h4>"+wsItems.map(function(it,i){
    var ex=state.explain?explainOf(it):"";
    return "<p><b>"+(i+1)+". "+esc(ansLabel(it))+"</b>"+(ex?'<span class="ws-ae-ex">'+esc(ex)+"</span>":"")+"</p>";
  }).join("");
  var anchor=old.length?old[0]:pv.querySelector(".ws-source");
  if(anchor)anchor.parentNode.insertBefore(div,anchor);else pv.appendChild(div);
  for(var k=0;k<old.length;k++)old[k].remove();
}
window.__wsMathSteps=mathSteps;

/* ── 依單元出卷難度：多抽幾組，挑平均複雜度最符合的一組 ── */
function itemScore(it){
  var q=it.q||"",digits=(q.match(/\d/g)||[]).length;
  return q.length+digits*3+(it.choice?6:0)+(/分數|\/|%|面積|體積|速率|比例/.test(q)?10:0);
}
function genUnitWithDiff(origGen){
  if(state.diff==="std"){origGen();return}
  var best=null,bestScore=state.diff==="easy"?Infinity:-Infinity;
  for(var t=0;t<6;t++){
    origGen();
    if(!wsItems.length)continue;
    var avg=wsItems.reduce(function(s,it){return s+itemScore(it)},0)/wsItems.length;
    if(state.diff==="easy"?avg<bestScore:avg>bestScore){bestScore=avg;best=wsItems.slice()}
  }
  if(best){wsItems=best;wsShowAns=false;renderWorksheet()}
}

/* ── 包裝出題／標題／說明／預覽 ── */
var _gen=genWorksheet,_title=worksheetTitle,_note=worksheetNote,_render=renderWorksheet;
genWorksheet=function(){
  if(wsKind==="idiom"){genIdiom();renderWorksheet();syncPanel();return}
  if(wsKind==="unit")genUnitWithDiff(function(){_gen()});
  else _gen();
  syncPanel();
};
worksheetTitle=function(){return wsKind==="idiom"?idiomTitle():_title()};
worksheetNote=function(){return wsKind==="idiom"?idiomNote():_note()};
renderWorksheet=function(){
  if(wsKind==="idiom")renderIdiom();else _render();
  injectExplain();
  syncAnsBtn();
};
/* 答案與解析：同一顆按鈕，打開時反色（實心），關閉時空心 */
function syncAnsBtn(){
  var b=$("wsAnswers");if(!b)return;
  b.innerHTML=iconSVG("eye")+"答案與解析";
  b.classList.toggle("is-on",!!wsShowAns);
  b.setAttribute("aria-pressed",wsShowAns?"true":"false");
}
if($("wsPrint"))$("wsPrint").onclick=function(){window.print()};
$("wsGen").onclick=function(){genWorksheet()};

/* ── 成語卷下載（02 號檔的下載不認識成語種類）── */
$("wsDownload").addEventListener("click",function(e){
  if(wsKind!=="idiom")return;
  e.stopImmediatePropagation();e.preventDefault();
  var body=wsItems.map(function(it,i){return "<p>"+(i+1)+". "+esc(it.q)+"</p>"}).join("")
    +"<hr><h3>答案與解析</h3>"+wsItems.map(function(it,i){
      return "<p>"+(i+1)+". <b>"+esc(it.a)+"</b>　"+esc(explainOf(it))+"</p>"}).join("");
  var doc="<!doctype html><html lang='zh-Hant'><head><meta charset='utf-8'><title>"+esc(idiomTitle())
    +"</title><style>body{font-family:sans-serif;max-width:760px;margin:40px auto;padding:0 24px;line-height:2}h1{text-align:center}p{page-break-inside:avoid}</style></head><body>"
    +"<h1>"+esc(idiomTitle())+"</h1><p>姓名：＿＿＿＿＿＿　日期：＿＿月＿＿日　得分：＿＿＿＿</p><p>"+esc(idiomNote())+"</p>"+body
    +"<p style='margin-top:32px;border-top:1px solid #ccc;padding-top:8px;font-size:13px;color:#666;line-height:1.6'>出處：怪獸團長與 AI 協同製作・玩學教育天地。成語意思與例句為原創整理。學習單可供個人、親子共學與學校課堂免費列印使用，請註明出處「怪獸團長與 AI 協同製作」；未經授權不得用於商業販售、收費課程等營利用途。</p></body></html>";
  var blob=new Blob([doc],{type:"text/html;charset=utf-8"}),a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download="學習單-"+idiomTitle().replace(/\s/g,"")+".html";
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href)},2000);
},true);

/* ── 優化面板：成語題數／單元難度＋解析＋列印 ── */
var panel=document.createElement("div");
panel.className="ws-plus no-print";panel.id="wsPlusPanel";
var unitPanel=$("wsUnitPanel"),kindsBox=$("wsKinds");
if(unitPanel)unitPanel.parentNode.insertBefore(panel,unitPanel.nextSibling);
else kindsBox.parentNode.insertBefore(panel,kindsBox.nextSibling);
function chip(label,on,attr){return '<button type="button" class="pill'+(on?" on":"")+'" '+attr+">"+esc(label)+"</button>"}
function syncPanel(){
  var show=wsKind==="idiom"||wsKind==="unit";
  panel.style.display=show?"":"none";
  if(!show)return;
  var h="";
  if(wsKind==="idiom"){
    h+='<div class="sel-row"><span class="lab">題數</span>'
      +[10,15,20].map(function(n){return chip(n+" 題",state.idiomCount===n,'data-wp-count="'+n+'"')}).join("")+"</div>";
  }else{
    h+='<div class="sel-row"><span class="lab">難度</span>'
      +[["easy","基礎"],["std","標準"],["hard","挑戰"]].map(function(t){
        return chip(t[1],state.diff===t[0],'data-wp-diff="'+t[0]+'"')}).join("")+"</div>";
  }
  /* 解析與答案合併成下方「答案與解析」一顆開關；列印移到下方按鈕列（2026-12-20 使用者要求） */
  panel.innerHTML=h;
}
panel.addEventListener("click",function(e){
  var b=e.target.closest("button");if(!b)return;var d=b.dataset;
  if(d.wpCount){state.idiomCount=+d.wpCount;genWorksheet()}
  else if(d.wpDiff){state.diff=d.wpDiff;genWorksheet()}
  else if(d.wpExplain){state.explain=!state.explain;renderWorksheet();syncPanel()}
  else if(d.wpPrint){window.print()}
});
/* 種類／年級切換後同步面板（02、33 號檔重建按鈕列時） */
var _setWsGrade=setWsGrade;
setWsGrade=function(g){_setWsGrade.apply(this,arguments);syncPanel()};
syncPanel();

/* ── 樣式：面板、成語意思、解析框、A4 列印 ── */
var st=document.createElement("style");
st.textContent=
".ws-plus{background:#f4faf7;border:2px solid var(--line);border-radius:20px;padding:12px 12px 2px;margin:0 0 14px}"
+"#worksheet .ws-plus .pill{min-height:46px;padding:8px 14px;font-size:15.5px;border-radius:14px;white-space:nowrap}"
+"#worksheet .ws-plus .sel-row{margin-bottom:12px}"
+".ws-idiom-mean{font-size:14.5px;font-weight:700;color:#7c5310;margin-top:2px}"
+".ws-ae-box p{margin:6px 0;line-height:1.6;text-align:left}.ws-ae-box b{color:#1c5a50;margin-right:8px}.ws-ae-ex{color:#5b4a2a;font-size:15px}"
+".ws-explain-box{background:#fffaf0;border:2px solid #f0dfba;border-radius:16px;padding:12px 16px;margin-top:12px;text-align:left}"
+".ws-explain-box h4{margin:0 0 6px;color:#7c5310}"
+".ws-explain-box p{margin:4px 0;font-size:15.5px;line-height:1.6}"
+"@media print{@page{size:A4 portrait;margin:12mm}"
+"#worksheet .panel{border:none;box-shadow:none;padding:0}"
+".ws-unit-items>div,.ws-grid>div,.ws-words .w{page-break-inside:avoid}"
+".ws-answer-box,.ws-explain-box{page-break-inside:avoid}}";
document.head.appendChild(st);
})();
