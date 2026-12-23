"use strict";
/* ═══════════ 怪獸星球大冒險 ═══════════
   教怪獸（孩子當老師）／世界地圖闖關（修復飛船）／星星商店裝扮／
   成就證書＋怪獸的信／家長指定弱點專練。全部原創玩法，狀態併入進度碼。 */
function plusDefault(){
  return{shop:{owned:[],equipped:{head:"",face:"",body:"",fun:"",pal:"",fest:""}},
    teach:{plays:0,points:0,total:0,full:0,best:0},
    certs:{read:[]},weak:null};
}
function plusState(){
  if(!LS.plus||typeof LS.plus!=="object")LS.plus=plusDefault();
  var p=LS.plus,d=plusDefault();
  if(!p.shop||typeof p.shop!=="object")p.shop=d.shop;
  if(!Array.isArray(p.shop.owned))p.shop.owned=[];
  if(!p.shop.equipped||typeof p.shop.equipped!=="object")p.shop.equipped=d.shop.equipped;
  ["head","face","body","fun","pal","fest"].forEach(function(k){
    if(typeof p.shop.equipped[k]!=="string")p.shop.equipped[k]="";
  });
  if(!p.teach||typeof p.teach!=="object")p.teach=d.teach;
  ["plays","points","total","full","best"].forEach(function(k){
    p.teach[k]=Math.max(0,Math.round(Number(p.teach[k])||0));
  });
  if(!p.certs||typeof p.certs!=="object"||!Array.isArray(p.certs.read))p.certs={read:[]};
  if(p.weak&&typeof p.weak!=="object")p.weak=null;
  return p;
}
function plusPet(){return (typeof profile!=="undefined"&&profile.pet)?profile.pet:PETS[0]}
function plusChildName(){return (typeof profile!=="undefined"&&profile.name)?profile.name:"小小學習家"}
function plusGrade(){return Math.min(6,Math.max(1,currentGrade||3))}

/* ── 分頁切換 ── */
function openPlusTab(name,scroll){
  document.querySelectorAll("[data-plus-tab]").forEach(function(b){
    var on=b.dataset.plusTab===name;
    b.classList.toggle("on",on);b.setAttribute("aria-selected",on?"true":"false");
  });
  document.querySelectorAll("[data-plus-panel]").forEach(function(p){
    p.classList.toggle("hidden",p.dataset.plusPanel!==name);
  });
  if(scroll)$("monsterPlus").scrollIntoView({behavior:"smooth",block:"start"});
}
document.querySelectorAll("[data-plus-tab]").forEach(function(b){
  b.onclick=function(){openPlusTab(b.dataset.plusTab,false)};
});
/* 錯題本搬到大冒險後，舊連結 #wrongbook 自動切到錯題大冒險 */
function openWrongFromHash(){if(location.hash==="#wrongbook")openPlusTab("wrong",false)}
window.addEventListener("hashchange",openWrongFromHash);openWrongFromHash();
document.addEventListener("click",function(e){
  var a=e.target.closest&&e.target.closest('a[href="#wrongbook"]');
  if(a)setTimeout(function(){openPlusTab("wrong",false)},0);
},true);
function openShop(){
  renderShop();
  if(window.__showPage)window.__showPage("shop");
  window.scrollTo(0,0);
  try{history.replaceState(null,"",location.pathname+location.search+"#starShop")}catch(e){}
}
window.openShop=openShop;
var shopPanelBtn=$("ppShop");
if(shopPanelBtn)shopPanelBtn.onclick=function(){
  $("petPanel").classList.add("hidden");openShop();
};
var shopBackBtn=$("shopBack");
if(shopBackBtn)shopBackBtn.onclick=function(){
  if(window.__showPage)window.__showPage("adventure");
  openPlusTab("world",true);
};

/* ═══ 星星商店 ═══ */
var SHOP_ITEMS=[
 {id:"star-cap",name:"星星棒球帽",slot:"head",slotName:"頭上",price:8,desc:"帽子上有閃亮星星",color:"#4a86b8"},
 {id:"party-hat",name:"派對尖帽",slot:"head",slotName:"頭上",price:10,desc:"慶祝時戴最適合",color:"#c25e7e"},
 {id:"explorer-hat",name:"探險家帽",slot:"head",slotName:"頭上",price:14,desc:"去世界地圖探險用",color:"#b0894a"},
 {id:"crown",name:"小皇冠",slot:"head",slotName:"頭上",price:24,desc:"閃閃發亮的皇冠",color:"#f0b84a"},
 {id:"flower",name:"幸運小花",slot:"head",slotName:"頭上",price:6,desc:"別在頭邊的小花",color:"#f2a7bb"},
 {id:"glasses",name:"圓框眼鏡",slot:"face",slotName:"臉上",price:9,desc:"看起來像小博士",color:"#3a3630"},
 {id:"hero-mask",name:"英雄眼罩",slot:"face",slotName:"臉上",price:12,desc:"怪獸小英雄出動",color:"#2e8b74"},
 {id:"star-shades",name:"星星墨鏡",slot:"face",slotName:"臉上",price:16,desc:"超級酷的星星眼鏡",color:"#7c6bb3"},
 {id:"scarf",name:"薄荷圍巾",slot:"body",slotName:"身上",price:8,desc:"軟綿綿的圍巾",color:"#5fbfa5"},
 {id:"gem-badge",name:"寶石徽章",slot:"body",slotName:"身上",price:12,desc:"胸前閃亮的寶石",color:"#5d9db8"},
 {id:"cape",name:"英雄披風",slot:"body",slotName:"身上",price:18,desc:"跑起來會飄起來",color:"#c2514a"},
 {id:"balloon",name:"星星氣球",slot:"fun",slotName:"搞怪零件",price:10,desc:"牽著一顆星星氣球",color:"#e07a4f"},
 {id:"wand",name:"魔法棒",slot:"fun",slotName:"搞怪零件",price:15,desc:"揮一下就有星星",color:"#f0b84a"},
 {id:"rocket",name:"迷你火箭",slot:"fun",slotName:"搞怪零件",price:22,desc:"背著小火箭出發",color:"#7fb6d9"},
 /* 每月新品：month 是上架月份，到了那個月 1 號才會出現在商店（依裝置日期）*/
 /* 2026 年 12 月 */
 {id:"big-bow",month:"2026-12",name:"大蝴蝶結",slot:"head",slotName:"頭上",price:6,desc:"可愛的粉紅蝴蝶結",color:"#e0607a"},
 {id:"straw-hat",month:"2026-12",name:"夏日草帽",slot:"head",slotName:"頭上",price:9,desc:"出去玩防曬剛好",color:"#e8c77a"},
 {id:"bunny-ears",month:"2026-12",name:"兔耳髮箍",slot:"head",slotName:"頭上",price:11,desc:"長長的兔子耳朵",color:"#f2a7bb"},
 {id:"chef-hat",month:"2026-12",name:"小廚師帽",slot:"head",slotName:"頭上",price:12,desc:"今天換我當大廚",color:"#fffaf0"},
 {id:"halo",month:"2026-12",name:"天使光環",slot:"head",slotName:"頭上",price:18,desc:"頭上一圈金光",color:"#f6c453"},
 {id:"grad-cap",month:"2026-12",name:"博士帽",slot:"head",slotName:"頭上",price:20,desc:"學習達人才戴的帽子",color:"#3a3630"},
 {id:"blush",month:"2026-12",name:"腮紅貼紙",slot:"face",slotName:"臉上",price:5,desc:"臉頰紅通通",color:"#f29bb0"},
 {id:"mustache",month:"2026-12",name:"紳士鬍子",slot:"face",slotName:"臉上",price:7,desc:"搞笑的翹鬍子",color:"#3a3630"},
 {id:"heart-glasses",month:"2026-12",name:"愛心眼鏡",slot:"face",slotName:"臉上",price:11,desc:"看什麼都是愛心",color:"#e0607a"},
 {id:"goggles",month:"2026-12",name:"潛水蛙鏡",slot:"face",slotName:"臉上",price:13,desc:"準備去海底探險",color:"#7fc8e6"},
 {id:"bowtie",month:"2026-12",name:"小領結",slot:"body",slotName:"身上",price:7,desc:"正式場合必備",color:"#c25e7e"},
 {id:"lei",month:"2026-12",name:"花圈項鍊",slot:"body",slotName:"身上",price:10,desc:"五顏六色的小花",color:"#f2a7bb"},
 {id:"star-necklace",month:"2026-12",name:"星星項鍊",slot:"body",slotName:"身上",price:12,desc:"掛著一顆金星星",color:"#f6c453"},
 {id:"medal",month:"2026-12",name:"冠軍獎牌",slot:"body",slotName:"身上",price:20,desc:"努力練習的證明",color:"#f6c453"},
 {id:"lollipop",month:"2026-12",name:"彩虹棒棒糖",slot:"fun",slotName:"搞怪零件",price:8,desc:"甜甜的大棒棒糖",color:"#f2a7bb"},
 {id:"book",month:"2026-12",name:"故事書",slot:"fun",slotName:"搞怪零件",price:9,desc:"隨身帶一本書",color:"#5d9db8"},
 {id:"heart-balloon",month:"2026-12",name:"愛心氣球",slot:"fun",slotName:"搞怪零件",price:10,desc:"飄在旁邊的愛心",color:"#e0607a"},
 {id:"pinwheel",month:"2026-12",name:"彩色風車",slot:"fun",slotName:"搞怪零件",price:12,desc:"風一吹就轉",color:"#f6c453"},
 {id:"umbrella",month:"2026-12",name:"紫色小傘",slot:"fun",slotName:"搞怪零件",price:14,desc:"下雨天也不怕",color:"#7c6bb3"},
 {id:"chick",month:"2026-12",name:"小雞夥伴",slot:"pal",slotName:"小夥伴",price:15,desc:"跟在旁邊的小黃雞",color:"#f6d25a"},
 {id:"kitty",month:"2026-12",name:"小貓夥伴",slot:"pal",slotName:"小夥伴",price:16,desc:"愛撒嬌的橘貓",color:"#f0b84a"},
 {id:"ghost",month:"2026-12",name:"小幽靈夥伴",slot:"pal",slotName:"小夥伴",price:18,desc:"一點都不可怕的小幽靈",color:"#fffaf0"},
 {id:"mini-planet",month:"2026-12",name:"小星球夥伴",slot:"pal",slotName:"小夥伴",price:25,desc:"繞著你轉的小星球",color:"#7fb6d9"},
 {id:"cat-ears",month:"2026-12",name:"貓耳髮箍",slot:"head",slotName:"頭上",price:9,desc:"喵～變身小貓咪",color:"#4a4540"},
 {id:"flower-crown",month:"2026-12",name:"花朵花冠",slot:"head",slotName:"頭上",price:12,desc:"一圈彩色小花",color:"#f2a7bb"},
 {id:"bandana",month:"2026-12",name:"海盜頭巾",slot:"head",slotName:"頭上",price:10,desc:"紅底白點的冒險頭巾",color:"#c2514a"},
 {id:"propeller-cap",month:"2026-12",name:"竹蜻蜓帽",slot:"head",slotName:"頭上",price:16,desc:"頭上螺旋槳轉呀轉",color:"#7fb6d9"},
 {id:"star-sticker",month:"2026-12",name:"星星貼紙",slot:"face",slotName:"臉上",price:5,desc:"臉頰貼上閃亮星星",color:"#f6c453"},
 {id:"monocle",month:"2026-12",name:"單片眼鏡",slot:"face",slotName:"臉上",price:10,desc:"像個小偵探",color:"#f0b84a"},
 {id:"clown-nose",month:"2026-12",name:"小丑紅鼻子",slot:"face",slotName:"臉上",price:6,desc:"圓滾滾的紅鼻子",color:"#e0504a"},
 {id:"tie",month:"2026-12",name:"條紋領帶",slot:"body",slotName:"身上",price:8,desc:"上學也要很帥氣",color:"#4a86b8"},
 {id:"bell-collar",month:"2026-12",name:"鈴鐺項圈",slot:"body",slotName:"身上",price:9,desc:"走路叮叮噹噹",color:"#f6c453"},
 {id:"ice-cream",month:"2026-12",name:"雙球冰淇淋",slot:"fun",slotName:"搞怪零件",price:9,desc:"草莓加薄荷口味",color:"#f2a7bb"},
 {id:"magnifier",month:"2026-12",name:"偵探放大鏡",slot:"fun",slotName:"搞怪零件",price:11,desc:"仔細找出答案",color:"#7fc8e6"},
 {id:"flag",month:"2026-12",name:"加油小旗",slot:"fun",slotName:"搞怪零件",price:8,desc:"幫自己加油打氣",color:"#e07a4f"},
 {id:"puppy",month:"2026-12",name:"小狗夥伴",slot:"pal",slotName:"小夥伴",price:16,desc:"耳朵垂垂的小狗",color:"#e8c77a"},
 {id:"butterfly",month:"2026-12",name:"蝴蝶夥伴",slot:"pal",slotName:"小夥伴",price:14,desc:"飛來飛去的小蝴蝶",color:"#b48ad6"},
 {id:"sprout",month:"2026-12",name:"頭頂小芽",slot:"head",slotName:"頭上",price:6,desc:"每天學習就會長大",color:"#5fae7a"},
 {id:"headphones",month:"2026-12",name:"音樂耳機",slot:"head",slotName:"頭上",price:13,desc:"邊聽英文邊學習",color:"#5d9db8"},
 {id:"tiara",month:"2026-12",name:"銀色后冠",slot:"head",slotName:"頭上",price:19,desc:"鑲著小寶石的后冠",color:"#c9d6e8"},
 {id:"unicorn-horn",month:"2026-12",name:"獨角獸角",slot:"head",slotName:"頭上",price:17,desc:"金光閃閃的魔法角",color:"#f6c453"},
 {id:"freckles",month:"2026-12",name:"可愛雀斑",slot:"face",slotName:"臉上",price:4,desc:"臉頰上的小點點",color:"#b07a4f"},
 {id:"band-aid",month:"2026-12",name:"OK 繃",slot:"face",slotName:"臉上",price:5,desc:"勇敢的小怪獸",color:"#f0c79a"},
 {id:"eye-patch",month:"2026-12",name:"海盜眼罩",slot:"face",slotName:"臉上",price:9,desc:"搭配海盜頭巾更有型",color:"#3a3630"},
 {id:"suspenders",month:"2026-12",name:"紅色吊帶",slot:"body",slotName:"身上",price:8,desc:"復古小紳士",color:"#c2514a"},
 {id:"heart-locket",month:"2026-12",name:"愛心墜子",slot:"body",slotName:"身上",price:11,desc:"把愛掛在胸前",color:"#e0607a"},
 {id:"paintbrush",month:"2026-12",name:"小畫筆",slot:"fun",slotName:"搞怪零件",price:9,desc:"畫出你的想像",color:"#5d9db8"},
 {id:"telescope",month:"2026-12",name:"天文望遠鏡",slot:"fun",slotName:"搞怪零件",price:15,desc:"晚上一起看星星",color:"#7c6bb3"},
 {id:"bubbles",month:"2026-12",name:"泡泡棒",slot:"fun",slotName:"搞怪零件",price:7,desc:"吹出一串泡泡",color:"#7fc8e6"},
 {id:"fish-bowl",month:"2026-12",name:"金魚夥伴",slot:"pal",slotName:"小夥伴",price:15,desc:"魚缸裡的小金魚",color:"#f0a04a"},
 {id:"bee",month:"2026-12",name:"蜜蜂夥伴",slot:"pal",slotName:"小夥伴",price:13,desc:"嗡嗡嗡的勤勞小蜜蜂",color:"#f6d25a"},
 {id:"snail",month:"2026-12",name:"蝸牛夥伴",slot:"pal",slotName:"小夥伴",price:12,desc:"慢慢來也沒關係",color:"#c98a5a"},
 /* 2027 年 1 月：冬季新品 */
 {id:"beanie",month:"2027-01",name:"毛線毛帽",slot:"head",slotName:"頭上",price:10,desc:"冬天戴最暖和",color:"#4a86b8"},
 {id:"earmuffs",month:"2027-01",name:"毛絨耳罩",slot:"head",slotName:"頭上",price:9,desc:"耳朵不怕冷風",color:"#f2a7bb"},
 {id:"snowflake-badge",month:"2027-01",name:"雪花徽章",slot:"body",slotName:"身上",price:8,desc:"胸前一朵小雪花",color:"#7fb6d9"},
 {id:"cocoa",month:"2027-01",name:"熱可可杯",slot:"fun",slotName:"搞怪零件",price:9,desc:"冒著熱氣的熱可可",color:"#8a5a3b"},
 {id:"penguin",month:"2027-01",name:"企鵝夥伴",slot:"pal",slotName:"小夥伴",price:18,desc:"搖搖擺擺的小企鵝",color:"#3a3630"}
];
/* 節慶造型：節慶期間在衣櫥免費點選穿戴（不自動穿）；節慶結束收回，改在商店販售，買過永久保留 */
var FEST_OUTFIT_IDS=["newyear","cny","lantern","children","qingming","mothers","dragonboat","fathers",
  "zhongyuan","midautumn","teachers","national","halloween","dongzhi","xmas","eve"];
if(typeof FEST==="object")FEST_OUTFIT_IDS.forEach(function(k){
  if(!FEST[k])return;
  SHOP_ITEMS.push({id:"fest-"+k,fest:k,name:FEST[k].name+"套裝",slot:"fest",slotName:"節慶套裝",price:15,
    desc:"衣服＋帽子＋小配件一整套，節慶期間衣櫥免費穿",color:FEST[k].a||"#c2514a"});
});
function shopMonthNow(){var d=new Date();return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)}
function shopReleased(it){return !it.month||it.month<=shopMonthNow()}
function shopIsNew(it){return !!it.month&&it.month===shopMonthNow()}
function festOutfitActive(it){return !!(it&&it.fest&&window.__festAccessory===it.fest)}
window.__petFestOutfit=function(){
  var shop=plusState().shop,id=shop.equipped.fest,it=shopItem(id);
  if(!it||!it.fest)return null;
  if(shop.owned.indexOf(id)>=0)return it.fest; /* 買過的永久保留 */
  if(window.__festAccessory===it.fest)return it.fest; /* 節慶期間免費穿 */
  shop.equipped.fest=""; /* 節慶結束未購買：收回商店 */
  return null;
};
window.__festFreeItem=function(){
  var k=window.__festAccessory;
  return k?shopItem("fest-"+k):null;
};
function shopItem(id){
  for(var i=0;i<SHOP_ITEMS.length;i++)if(SHOP_ITEMS[i].id===id)return SHOP_ITEMS[i];
  return null;
}
/* ── 星星商店 2026-12-19 新增商品（原創圖案）── */
function shopHeart(cx,cy,s,fill,o){
  return '<path d="M'+cx+' '+(cy+s*0.9)+' C'+(cx-s*1.6)+' '+(cy-s*0.1)+' '+(cx-s*0.6)+' '+(cy-s*1.1)+' '+cx+' '+(cy-s*0.35)
    +' C'+(cx+s*0.6)+' '+(cy-s*1.1)+' '+(cx+s*1.6)+' '+(cy-s*0.1)+' '+cx+' '+(cy+s*0.9)+'Z" fill="'+fill+'"'+o+'/>';
}
function shopStar(cx,cy,r,fill,o){
  var pts=[];for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*0.45:r;
    pts.push((cx+Math.cos(a)*rr).toFixed(1)+" "+(cy+Math.sin(a)*rr).toFixed(1));}
  return '<path d="M'+pts.join(" L")+'Z" fill="'+fill+'"'+o+'/>';
}
function shopOverlayArtMore(id){
  var ink="#3a3630";
  var o=' stroke="'+ink+'" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"';
  var o3=' stroke="'+ink+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  switch(id){
    case "bunny-ears":return '<g><ellipse cx="88" cy="14" rx="12" ry="30" transform="rotate(-14 88 14)" fill="#fffaf0"'+o+'/>'
      +'<ellipse cx="88" cy="16" rx="5" ry="18" transform="rotate(-14 88 16)" fill="#f2a7bb"/>'
      +'<ellipse cx="126" cy="14" rx="12" ry="30" transform="rotate(14 126 14)" fill="#fffaf0"'+o+'/>'
      +'<ellipse cx="126" cy="16" rx="5" ry="18" transform="rotate(14 126 16)" fill="#f2a7bb"/>'
      +'<path d="M70 54 Q107 32 144 54" stroke="'+ink+'" stroke-width="11" fill="none" stroke-linecap="round"/>'
      +'<path d="M70 54 Q107 32 144 54" stroke="#c25e7e" stroke-width="6" fill="none" stroke-linecap="round"/></g>';
    case "chef-hat":return '<g><circle cx="88" cy="24" r="16" fill="#fffaf0"'+o+'/><circle cx="126" cy="24" r="16" fill="#fffaf0"'+o+'/>'
      +'<circle cx="107" cy="14" r="19" fill="#fffaf0"'+o+'/>'
      +'<path d="M82 30 L82 54 Q107 60 132 54 L132 30Z" fill="#fffaf0"'+o+'/>'
      +'<path d="M84 46 Q107 51 130 46" stroke="#e0d6c4" stroke-width="4" fill="none"/></g>';
    case "grad-cap":return '<g><path d="M80 40 L80 56 Q107 66 134 56 L134 40Z" fill="#3a3630"'+o+'/>'
      +'<path d="M58 34 L107 16 L156 34 L107 52Z" fill="#4a4540"'+o+'/>'
      +'<path d="M107 34 L148 40 L148 60" stroke="#f0b84a" stroke-width="4" fill="none" stroke-linecap="round"/>'
      +'<circle cx="148" cy="63" r="5" fill="#f0b84a"'+o3+'/><circle cx="107" cy="34" r="4" fill="#f0b84a"/></g>';
    case "halo":return '<g><ellipse cx="107" cy="12" rx="34" ry="9" fill="none" stroke="'+ink+'" stroke-width="11"/>'
      +'<ellipse cx="107" cy="12" rx="34" ry="9" fill="none" stroke="#f6c453" stroke-width="6"/>'
      +'<path d="M70 4 l2 4 4 1 -4 1 -2 4 -2 -4 -4 -1 4 -1Z M146 2 l2 4 4 1 -4 1 -2 4 -2 -4 -4 -1 4 -1Z" fill="#f6c453"/></g>';
    case "straw-hat":return '<g><ellipse cx="107" cy="56" rx="60" ry="13" fill="#e8c77a"'+o+'/>'
      +'<path d="M78 54 Q80 26 107 25 Q134 26 136 54 Q107 60 78 54Z" fill="#f0d48f"'+o+'/>'
      +'<path d="M80 47 Q107 55 134 47" stroke="#c2514a" stroke-width="7" fill="none"/>'
      +'<path d="M60 58 Q107 70 154 58" stroke="#c9a35f" stroke-width="2.5" fill="none" stroke-dasharray="5 6"/></g>';
    case "big-bow":return '<g><path d="M150 40 L126 24 Q118 40 126 56Z" fill="#e0607a"'+o+'/>'
      +'<path d="M150 40 L174 24 Q182 40 174 56Z" fill="#e0607a"'+o+'/>'
      +'<circle cx="150" cy="40" r="7" fill="#f2a7bb"'+o+'/></g>';
    case "heart-glasses":return '<g>'+shopHeart(76,94,20,"rgba(224,96,122,.82)",o)+shopHeart(138,94,20,"rgba(224,96,122,.82)",o)
      +'<path d="M98 86 Q107 80 116 86 M44 86 L34 78 M170 86 L180 78" stroke="'+ink+'" stroke-width="4.5" fill="none" stroke-linecap="round"/></g>';
    case "mustache":return '<path d="M107 118 Q92 106 80 114 Q72 122 62 114 Q66 132 88 128 Q100 126 107 121 Q114 126 126 128 Q148 132 152 114 Q142 122 134 114 Q122 106 107 118Z" fill="#3a3630"'+o3+'/>';
    case "blush":return '<g><ellipse cx="58" cy="118" rx="14" ry="8" fill="#f29bb0" opacity=".85"/><ellipse cx="156" cy="118" rx="14" ry="8" fill="#f29bb0" opacity=".85"/>'
      +'<path d="M52 116 L56 120 M60 116 L64 120 M150 116 L154 120 M158 116 L162 120" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></g>';
    case "goggles":return '<g><path d="M36 94 L50 94 M164 94 L178 94" stroke="'+ink+'" stroke-width="13" stroke-linecap="round"/>'
      +'<path d="M36 94 L50 94 M164 94 L178 94" stroke="#2e8b74" stroke-width="8" stroke-linecap="round"/>'
      +'<rect x="50" y="72" width="52" height="44" rx="18" fill="rgba(127,200,230,.45)"'+o+'/>'
      +'<rect x="112" y="72" width="52" height="44" rx="18" fill="rgba(127,200,230,.45)"'+o+'/>'
      +'<path d="M102 92 L112 92" stroke="'+ink+'" stroke-width="5"/>'
      +'<path d="M60 82 Q66 78 72 80 M122 82 Q128 78 134 80" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></g>';
    case "bowtie":return '<g><path d="M107 152 L84 140 L84 164Z" fill="#c25e7e"'+o+'/><path d="M107 152 L130 140 L130 164Z" fill="#c25e7e"'+o+'/>'
      +'<rect x="100" y="145" width="14" height="14" rx="4" fill="#e0607a"'+o+'/></g>';
    case "star-necklace":return '<g><path d="M64 138 Q107 172 150 138" stroke="#f0b84a" stroke-width="4" fill="none" stroke-dasharray="2 5" stroke-linecap="round"/>'
      +shopStar(107,166,13,"#f6c453",o3)+'</g>';
    case "medal":return '<g><path d="M90 138 L107 166 L124 138 L114 138 L107 152 L100 138Z" fill="#4a86b8"'+o3+'/>'
      +'<circle cx="107" cy="178" r="15" fill="#f6c453"'+o+'/>'+shopStar(107,178,8,"#fff3da","")+'</g>';
    case "lei":return '<g>'+[[62,142],[73,152],[85,159],[97,163],[109,164],[121,162],[133,157],[144,150],[153,141]].map(function(p,i){
        return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="8" fill="'+["#f2a7bb","#f6c453","#7fcbb3"][i%3]+'"'+o3+'/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="2.5" fill="#fff"/>';
      }).join("")+'</g>';
    case "heart-balloon":return '<g><path d="M178 118 Q168 96 184 80" stroke="'+ink+'" stroke-width="4" fill="none" stroke-linecap="round"/>'
      +shopHeart(185,48,24,"#e0607a",o)+'<ellipse cx="176" cy="40" rx="4" ry="6" fill="#fff" opacity=".7"/></g>';
    case "lollipop":return '<g><path d="M176 172 L190 112" stroke="'+ink+'" stroke-width="10" stroke-linecap="round"/>'
      +'<path d="M176 172 L190 112" stroke="#fffaf0" stroke-width="5" stroke-linecap="round"/>'
      +'<circle cx="192" cy="94" r="20" fill="#f2a7bb"'+o+'/>'
      +'<path d="M192 94 m-12 0 a12 12 0 1 0 12 -12 a8 8 0 1 0 -8 8" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></g>';
    case "pinwheel":return '<g><path d="M184 174 L184 92" stroke="#8a5a3b" stroke-width="6" stroke-linecap="round"/>'
      +'<path d="M184 86 L184 58 L204 70Z" fill="#e07a4f"'+o3+'/><path d="M184 86 L212 86 L200 106Z" fill="#f6c453"'+o3+'/>'
      +'<path d="M184 86 L184 114 L164 102Z" fill="#5fbfa5"'+o3+'/><path d="M184 86 L156 86 L168 66Z" fill="#7fb6d9"'+o3+'/>'
      +'<circle cx="184" cy="86" r="4.5" fill="#fffaf0"'+o3+'/></g>';
    case "book":return '<g><path d="M156 142 L182 150 L208 142 L208 174 L182 182 L156 174Z" fill="#5d9db8"'+o+'/>'
      +'<path d="M160 142 L182 148 L204 142 L204 170 L182 176 L160 170Z" fill="#fffaf0"/>'
      +'<path d="M182 148 L182 178 M165 152 L176 155 M165 159 L176 162 M188 155 L199 152 M188 162 L199 159" stroke="'+ink+'" stroke-width="2.5" stroke-linecap="round"/></g>';
    case "umbrella":return '<g><path d="M180 70 L180 140 Q180 150 171 148" stroke="'+ink+'" stroke-width="5" fill="none" stroke-linecap="round"/>'
      +'<path d="M148 70 Q150 34 180 30 Q210 34 212 70 Q204 62 196 70 Q188 62 180 70 Q172 62 164 70 Q156 62 148 70Z" fill="#7c6bb3"'+o+'/>'
      +'<path d="M180 30 L180 24" stroke="'+ink+'" stroke-width="4.5" stroke-linecap="round"/>'
      +'<path d="M164 68 Q166 44 180 32 M196 68 Q194 44 180 32" stroke="#a99ad8" stroke-width="3" fill="none"/></g>';
    case "chick":return '<g><circle cx="30" cy="202" r="17" fill="#f6d25a"'+o+'/>'
      +'<path d="M22 204 Q16 196 24 194" stroke="'+ink+'" stroke-width="3" fill="#f0c040" stroke-linecap="round"/>'
      +'<circle cx="36" cy="197" r="2.8" fill="'+ink+'"/><path d="M45 200 L54 203 L45 207Z" fill="#e07a4f"'+o3+'/>'
      +'<path d="M30 186 Q28 178 34 180" stroke="'+ink+'" stroke-width="3" fill="none" stroke-linecap="round"/>'
      +'<path d="M24 219 L22 225 M34 219 L36 225" stroke="#e07a4f" stroke-width="3.5" stroke-linecap="round"/></g>';
    case "mini-planet":return '<g><circle cx="36" cy="194" r="15" fill="#7fb6d9"'+o+'/>'
      +'<path d="M28 190 Q32 186 36 190 M34 200 Q40 198 42 202" stroke="#5d9db8" stroke-width="3" fill="none" stroke-linecap="round"/>'
      +'<ellipse cx="36" cy="196" rx="27" ry="7" transform="rotate(-14 36 196)" fill="none" stroke="'+ink+'" stroke-width="8"/>'
      +'<ellipse cx="36" cy="196" rx="27" ry="7" transform="rotate(-14 36 196)" fill="none" stroke="#f0b84a" stroke-width="4"/>'
      +shopStar(58,176,5,"#f6c453","")+'</g>';
    case "ghost":return '<g><path d="M14 222 L14 196 Q14 174 32 174 Q50 174 50 196 L50 222 L44 216 L38 222 L32 216 L26 222 L20 216Z" fill="#fffaf0"'+o+'/>'
      +'<circle cx="26" cy="194" r="3" fill="'+ink+'"/><circle cx="38" cy="194" r="3" fill="'+ink+'"/>'
      +'<ellipse cx="22" cy="202" rx="4" ry="2.5" fill="#f2a7bb"/><ellipse cx="42" cy="202" rx="4" ry="2.5" fill="#f2a7bb"/>'
      +'<path d="M29 202 Q32 205 35 202" stroke="'+ink+'" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>';
    case "kitty":return '<g><path d="M17 196 L16 180 L28 190Z M43 196 L44 180 L32 190Z" fill="#f0b84a"'+o3+'/>'
      +'<circle cx="30" cy="204" r="16" fill="#f0b84a"'+o+'/>'
      +'<path d="M22 202 Q24 199 26 202 M34 202 Q36 199 38 202" stroke="'+ink+'" stroke-width="2.8" fill="none" stroke-linecap="round"/>'
      +'<path d="M28 207 L32 207 L30 209.5Z" fill="#e0607a"/>'
      +'<path d="M12 206 L21 207 M12 211 L21 209 M48 206 L39 207 M48 211 L39 209" stroke="'+ink+'" stroke-width="2" stroke-linecap="round"/>'
      +'<path d="M24 196 Q30 192 36 196" stroke="#d99a2b" stroke-width="3" fill="none" stroke-linecap="round"/></g>';
    case "cat-ears":return '<g><path d="M70 54 Q107 32 144 54" stroke="'+ink+'" stroke-width="11" fill="none" stroke-linecap="round"/>'
      +'<path d="M70 54 Q107 32 144 54" stroke="#4a4540" stroke-width="6" fill="none" stroke-linecap="round"/>'
      +'<path d="M72 48 L78 10 L102 38Z" fill="#4a4540"'+o+'/><path d="M81 38 L82 21 L94 35Z" fill="#f2a7bb"/>'
      +'<path d="M142 48 L136 10 L112 38Z" fill="#4a4540"'+o+'/><path d="M133 38 L132 21 L120 35Z" fill="#f2a7bb"/></g>';
    case "flower-crown":return '<g><path d="M64 50 Q107 30 150 50" stroke="#5fae7a" stroke-width="5" fill="none" stroke-linecap="round"/>'
      +[[68,47],[84,40],[100,36],[114,36],[130,40],[146,47]].map(function(p,i){
        return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="8" fill="'+["#f2a7bb","#f6c453","#b48ad6","#7fc8e6"][i%4]+'"'+o3+'/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="3" fill="#fff3da"/>';
      }).join("")+'</g>';
    case "bandana":return '<g><path d="M144 46 L164 36 L160 56Z M144 50 L166 60 L152 66Z" fill="#c2514a"'+o3+'/>'
      +'<path d="M70 54 Q70 22 107 20 Q144 22 144 54 Q107 44 70 54Z" fill="#c2514a"'+o+'/>'
      +'<circle cx="90" cy="34" r="3" fill="#fff"/><circle cx="107" cy="28" r="3" fill="#fff"/><circle cx="124" cy="34" r="3" fill="#fff"/>'
      +'<circle cx="98" cy="44" r="3" fill="#fff"/><circle cx="118" cy="44" r="3" fill="#fff"/></g>';
    case "propeller-cap":return '<g><path d="M107 26 L107 12" stroke="'+ink+'" stroke-width="4.5" stroke-linecap="round"/>'
      +'<path d="M78 56 Q78 24 107 24 Q136 24 136 56Z" fill="#7fb6d9"'+o+'/>'
      +'<path d="M107 24 Q98 36 96 56 L118 56 Q116 36 107 24Z" fill="#f6c453"/>'
      +'<path d="M78 56 Q78 24 107 24 Q136 24 136 56Z" fill="none"'+o+'/>'
      +'<ellipse cx="91" cy="10" rx="16" ry="5" fill="#e0607a"'+o3+'/><ellipse cx="123" cy="10" rx="16" ry="5" fill="#5fbfa5"'+o3+'/>'
      +'<circle cx="107" cy="10" r="4.5" fill="#f6c453"'+o3+'/></g>';
    case "star-sticker":return '<g>'+shopStar(156,118,11,"#f6c453",o3)+shopStar(58,120,8,"#f2a7bb",o3)+'</g>';
    case "monocle":return '<g><path d="M140 115 Q156 138 142 160" stroke="#f0b84a" stroke-width="3" fill="none" stroke-dasharray="3 4" stroke-linecap="round"/>'
      +'<circle cx="138" cy="94" r="21" fill="rgba(255,255,255,.3)" stroke="'+ink+'" stroke-width="6"/>'
      +'<circle cx="138" cy="94" r="21" fill="none" stroke="#f0b84a" stroke-width="3"/>'
      +'<path d="M126 86 Q130 80 136 80" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>';
    case "clown-nose":return '<g><circle cx="107" cy="108" r="10" fill="#e0504a"'+o3+'/><circle cx="103.5" cy="104.5" r="3" fill="#fff" opacity=".8"/></g>';
    case "tie":return '<g><path d="M103 152 L111 152 L117 182 L107 194 L97 182Z" fill="#4a86b8"'+o3+'/>'
      +'<path d="M101 162 L113 158 M99 172 L115 166 M98 182 L116 175" stroke="#f6c453" stroke-width="3"/>'
      +'<path d="M99 140 L115 140 L112 153 L102 153Z" fill="#3a6f99"'+o3+'/></g>';
    case "bell-collar":return '<g><path d="M62 140 Q107 166 152 140" stroke="'+ink+'" stroke-width="11" fill="none" stroke-linecap="round"/>'
      +'<path d="M62 140 Q107 166 152 140" stroke="#c2514a" stroke-width="6" fill="none" stroke-linecap="round"/>'
      +'<circle cx="107" cy="164" r="10" fill="#f6c453"'+o3+'/>'
      +'<path d="M99 162 L115 162 M107 166 L107 172" stroke="'+ink+'" stroke-width="2.5" stroke-linecap="round"/></g>';
    case "ice-cream":return '<g><path d="M168 118 L196 118 L182 160Z" fill="#e8c77a"'+o+'/>'
      +'<path d="M173 126 L188 148 M180 120 L192 136 M191 126 L177 148 M184 120 L172 136" stroke="#c9a35f" stroke-width="2"/>'
      +'<circle cx="182" cy="110" r="14" fill="#f2a7bb"'+o+'/><circle cx="182" cy="92" r="12" fill="#9bd8c0"'+o+'/>'
      +'<circle cx="182" cy="78" r="4.5" fill="#e0504a"'+o3+'/></g>';
    case "magnifier":return '<g><path d="M168 172 L182 148" stroke="'+ink+'" stroke-width="11" stroke-linecap="round"/>'
      +'<path d="M168 172 L182 148" stroke="#8a5a3b" stroke-width="6" stroke-linecap="round"/>'
      +'<circle cx="192" cy="128" r="19" fill="rgba(127,200,230,.4)"'+o+'/>'
      +'<path d="M182 120 Q186 113 194 112" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></g>';
    case "flag":return '<g><path d="M178 176 L178 70" stroke="'+ink+'" stroke-width="5" stroke-linecap="round"/>'
      +'<path d="M180 72 L210 82 L180 96Z" fill="#e07a4f"'+o3+'/>'+shopStar(190,84,5,"#fff3da","")
      +'<circle cx="178" cy="67" r="4.5" fill="#f6c453"'+o3+'/></g>';
    case "puppy":return '<g><circle cx="30" cy="206" r="16" fill="#e8c77a"'+o+'/>'
      +'<ellipse cx="15" cy="202" rx="6" ry="12" transform="rotate(18 15 202)" fill="#8a5a3b"'+o3+'/>'
      +'<ellipse cx="45" cy="202" rx="6" ry="12" transform="rotate(-18 45 202)" fill="#8a5a3b"'+o3+'/>'
      +'<circle cx="25" cy="203" r="2.6" fill="'+ink+'"/><circle cx="35" cy="203" r="2.6" fill="'+ink+'"/>'
      +'<ellipse cx="30" cy="210" rx="3.6" ry="2.6" fill="'+ink+'"/>'
      +'<path d="M28 214 Q30 219 32 214" stroke="#e0607a" stroke-width="2.5" fill="#f29bb0" stroke-linecap="round"/></g>';
    case "butterfly":return '<g><ellipse cx="22" cy="192" rx="12" ry="10" transform="rotate(-25 22 192)" fill="#b48ad6"'+o3+'/>'
      +'<ellipse cx="42" cy="192" rx="12" ry="10" transform="rotate(25 42 192)" fill="#b48ad6"'+o3+'/>'
      +'<ellipse cx="24" cy="207" rx="8" ry="7" fill="#f2a7bb"'+o3+'/><ellipse cx="40" cy="207" rx="8" ry="7" fill="#f2a7bb"'+o3+'/>'
      +'<circle cx="21" cy="191" r="3" fill="#fff" opacity=".7"/><circle cx="43" cy="191" r="3" fill="#fff" opacity=".7"/>'
      +'<ellipse cx="32" cy="199" rx="3.2" ry="12" fill="'+ink+'"/>'
      +'<path d="M30 188 Q27 180 22 180 M34 188 Q37 180 42 180" stroke="'+ink+'" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>';
    case "sprout":return '<g><path d="M107 36 Q105 22 108 12" stroke="'+ink+'" stroke-width="8" fill="none" stroke-linecap="round"/>'
      +'<path d="M107 36 Q105 22 108 12" stroke="#5fae7a" stroke-width="4" fill="none" stroke-linecap="round"/>'
      +'<path d="M107 16 Q92 2 84 12 Q96 22 107 16Z" fill="#7fcb8f"'+o3+'/><path d="M108 12 Q124 -2 132 8 Q120 18 108 12Z" fill="#7fcb8f"'+o3+'/></g>';
    case "headphones":return '<g><path d="M54 84 Q56 22 107 20 Q158 22 160 84" stroke="'+ink+'" stroke-width="11" fill="none" stroke-linecap="round"/>'
      +'<path d="M54 84 Q56 22 107 20 Q158 22 160 84" stroke="#5d9db8" stroke-width="6" fill="none" stroke-linecap="round"/>'
      +'<rect x="38" y="74" width="22" height="32" rx="9" fill="#f6c453"'+o+'/><rect x="154" y="74" width="22" height="32" rx="9" fill="#f6c453"'+o+'/>'
      +'<path d="M168 72 l3 -8 M174 76 l6 -5" stroke="'+ink+'" stroke-width="3" stroke-linecap="round"/></g>';
    case "tiara":return '<g><path d="M78 48 L84 30 L95 40 L107 18 L119 40 L130 30 L136 48 Q107 40 78 48Z" fill="#dfe7f2"'+o+'/>'
      +'<circle cx="107" cy="32" r="4.5" fill="#e0607a"'+o3+'/><circle cx="86" cy="38" r="3" fill="#7fc8e6"/><circle cx="128" cy="38" r="3" fill="#7fc8e6"/></g>';
    case "unicorn-horn":return '<g><path d="M97 42 L107 2 L117 42Z" fill="#f6c453"'+o+'/>'
      +'<path d="M100 32 L114 27 M102 21 L111 17 M104 11 L109 9" stroke="#d99a2b" stroke-width="3" stroke-linecap="round"/>'
      +'<circle cx="94" cy="42" r="5" fill="#f2a7bb"'+o3+'/><circle cx="120" cy="42" r="5" fill="#b48ad6"'+o3+'/></g>';
    case "freckles":return '<g fill="#b07a4f"><circle cx="50" cy="112" r="2.6"/><circle cx="59" cy="116" r="2.6"/><circle cx="52" cy="121" r="2.6"/>'
      +'<circle cx="164" cy="112" r="2.6"/><circle cx="155" cy="116" r="2.6"/><circle cx="162" cy="121" r="2.6"/></g>';
    case "band-aid":return '<g transform="rotate(-25 156 118)"><rect x="140" y="111" width="32" height="14" rx="7" fill="#f0c79a"'+o3+'/>'
      +'<rect x="151" y="113" width="10" height="10" rx="2" fill="#e3ab7c"/>'
      +'<circle cx="145" cy="116" r="1.2" fill="#c98a5a"/><circle cx="145" cy="120" r="1.2" fill="#c98a5a"/><circle cx="167" cy="116" r="1.2" fill="#c98a5a"/><circle cx="167" cy="120" r="1.2" fill="#c98a5a"/></g>';
    case "eye-patch":return '<g><path d="M40 80 Q107 62 178 84" stroke="'+ink+'" stroke-width="4" fill="none" stroke-linecap="round"/>'
      +'<ellipse cx="138" cy="95" rx="21" ry="18" fill="#3a3630"'+o3+'/>'+shopStar(138,95,7,"#fffaf0","")+'</g>';
    case "suspenders":return '<g><path d="M82 136 L90 198 M132 136 L124 198" stroke="'+ink+'" stroke-width="11" stroke-linecap="round"/>'
      +'<path d="M82 136 L90 198 M132 136 L124 198" stroke="#c2514a" stroke-width="6" stroke-linecap="round"/>'
      +'<circle cx="89" cy="190" r="4.5" fill="#f6c453"'+o3+'/><circle cx="125" cy="190" r="4.5" fill="#f6c453"'+o3+'/></g>';
    case "heart-locket":return '<g><path d="M68 138 Q107 168 146 138" stroke="#f0b84a" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
      +shopHeart(107,166,13,"#e0607a",o3)+'<ellipse cx="102" cy="160" rx="3" ry="2" fill="#fff" opacity=".7"/></g>';
    case "paintbrush":return '<g><path d="M166 174 L188 116" stroke="'+ink+'" stroke-width="10" stroke-linecap="round"/>'
      +'<path d="M166 174 L188 116" stroke="#e8c77a" stroke-width="5" stroke-linecap="round"/>'
      +'<path d="M187 118 L193 104" stroke="'+ink+'" stroke-width="11" stroke-linecap="round"/><path d="M187 118 L193 104" stroke="#c9c2b5" stroke-width="6" stroke-linecap="round"/>'
      +'<path d="M191 106 Q196 88 206 80 Q206 96 197 108Z" fill="#5d9db8"'+o3+'/>'
      +'<circle cx="200" cy="130" r="4" fill="#e0607a"/><circle cx="208" cy="116" r="3" fill="#f6c453"/></g>';
    case "telescope":return '<g><path d="M180 152 L168 186 M180 152 L194 186" stroke="'+ink+'" stroke-width="4" stroke-linecap="round"/>'
      +'<path d="M160 148 L196 106 L210 118 L174 160Z" fill="#7c6bb3"'+o+'/>'
      +'<path d="M184 120 L198 132" stroke="#f6c453" stroke-width="4"/>'
      +'<ellipse cx="203" cy="112" rx="5" ry="9" transform="rotate(40 203 112)" fill="#7fc8e6"'+o3+'/>'+shopStar(196,82,6,"#f6c453","")+'</g>';
    case "bubbles":return '<g><path d="M170 178 L186 130" stroke="'+ink+'" stroke-width="5" stroke-linecap="round"/>'
      +'<circle cx="189" cy="120" r="10" fill="none" stroke="'+ink+'" stroke-width="4"/>'
      +'<circle cx="200" cy="92" r="10" fill="rgba(127,200,230,.3)" stroke="#7fc8e6" stroke-width="3"/><circle cx="184" cy="72" r="7" fill="rgba(127,200,230,.3)" stroke="#7fc8e6" stroke-width="3"/>'
      +'<circle cx="205" cy="62" r="5" fill="rgba(127,200,230,.3)" stroke="#7fc8e6" stroke-width="3"/>'
      +'<path d="M195 87 Q197 84 200 84 M181 69 Q182 67 184 67" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>';
    case "fish-bowl":return '<g><circle cx="30" cy="205" r="18" fill="rgba(127,200,230,.45)"'+o+'/>'
      +'<path d="M14 200 Q30 196 46 200" stroke="#5d9db8" stroke-width="2.5" fill="none"/>'
      +'<ellipse cx="30" cy="188" rx="11" ry="3.5" fill="#eaf6fb"'+o3+'/>'
      +'<path d="M35 209 L42 203 L42 215Z" fill="#f0a04a"'+o3+'/><ellipse cx="28" cy="209" rx="8" ry="5.5" fill="#f0a04a"'+o3+'/>'
      +'<circle cx="24.5" cy="208" r="1.6" fill="'+ink+'"/><circle cx="22" cy="198" r="2" fill="#fff" opacity=".8"/></g>';
    case "bee":return '<g><ellipse cx="25" cy="190" rx="7" ry="10" transform="rotate(-20 25 190)" fill="rgba(255,255,255,.85)"'+o3+'/>'
      +'<ellipse cx="36" cy="189" rx="7" ry="10" transform="rotate(20 36 189)" fill="rgba(255,255,255,.85)"'+o3+'/>'
      +'<ellipse cx="30" cy="204" rx="14" ry="10" fill="#f6d25a"'+o3+'/>'
      +'<path d="M25 195.5 L25 212.5 M33 195 L33 213" stroke="'+ink+'" stroke-width="4"/>'
      +'<circle cx="40" cy="201" r="2" fill="'+ink+'"/><path d="M16 204 L11 204" stroke="'+ink+'" stroke-width="3" stroke-linecap="round"/></g>';
    case "snail":return '<g><path d="M8 221 L46 221 Q54 216 50 208 L44 206 L42 216 L12 216Z" fill="#9bd8c0"'+o3+'/>'
      +'<path d="M46 207 L44 195 M50 208 L53 197" stroke="'+ink+'" stroke-width="3" stroke-linecap="round"/>'
      +'<circle cx="44" cy="193" r="2.6" fill="'+ink+'"/><circle cx="53" cy="195" r="2.6" fill="'+ink+'"/>'
      +'<circle cx="26" cy="204" r="14" fill="#c98a5a"'+o+'/>'
      +'<path d="M26 197 a7 7 0 1 1 -7 7 a4.5 4.5 0 1 1 4.5 -4.5" stroke="'+ink+'" stroke-width="3" fill="none" stroke-linecap="round"/></g>';
    case "beanie":return '<g><path d="M74 56 Q76 20 107 18 Q138 20 140 56Z" fill="#4a86b8"'+o+'/>'
      +'<path d="M84 30 L84 52 M96 22 L96 54 M107 20 L107 55 M118 22 L118 54 M130 30 L130 52" stroke="#3a6f99" stroke-width="3"/>'
      +'<path d="M70 52 Q107 62 144 52 L144 64 Q107 76 70 64Z" fill="#fffaf0"'+o+'/>'
      +'<circle cx="107" cy="14" r="10" fill="#fffaf0"'+o+'/></g>';
    case "earmuffs":return '<g><path d="M58 82 Q60 22 107 20 Q154 22 156 82" stroke="'+ink+'" stroke-width="11" fill="none" stroke-linecap="round"/>'
      +'<path d="M58 82 Q60 22 107 20 Q154 22 156 82" stroke="#c2514a" stroke-width="6" fill="none" stroke-linecap="round"/>'
      +'<circle cx="54" cy="88" r="16" fill="#f2a7bb"'+o+'/><circle cx="160" cy="88" r="16" fill="#f2a7bb"'+o+'/>'
      +'<circle cx="50" cy="84" r="4" fill="#fff" opacity=".7"/><circle cx="156" cy="84" r="4" fill="#fff" opacity=".7"/></g>';
    case "snowflake-badge":return '<g><circle cx="107" cy="160" r="17" fill="#eaf6fb"'+o3+'/>'
      +'<path d="M107 148 L107 172 M96.6 154 L117.4 166 M96.6 166 L117.4 154" stroke="#5d9db8" stroke-width="4" stroke-linecap="round"/>'
      +'<path d="M103 150 L107 153 L111 150 M103 170 L107 167 L111 170" stroke="#5d9db8" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>';
    case "cocoa":return '<g><path d="M196 130 Q210 130 208 142 Q206 154 196 150" stroke="'+ink+'" stroke-width="5" fill="none"/>'
      +'<rect x="160" y="120" width="36" height="40" rx="7" fill="#fffaf0"'+o+'/>'
      +'<ellipse cx="178" cy="122" rx="15" ry="4" fill="#8a5a3b"/>'
      +shopHeart(178,140,7,"#e0607a","")
      +'<path d="M170 112 Q166 104 172 98 M184 112 Q180 102 186 94" stroke="#c9c2b5" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>';
    case "penguin":return '<g><ellipse cx="30" cy="202" rx="16" ry="20" fill="#3a3630" stroke="'+ink+'" stroke-width="3"/>'
      +'<ellipse cx="30" cy="207" rx="10" ry="14" fill="#fffaf0"/>'
      +'<circle cx="25" cy="194" r="3.2" fill="#fff"/><circle cx="35" cy="194" r="3.2" fill="#fff"/>'
      +'<circle cx="25.6" cy="194.4" r="1.6" fill="'+ink+'"/><circle cx="35.6" cy="194.4" r="1.6" fill="'+ink+'"/>'
      +'<path d="M26 199 L30 204 L34 199Z" fill="#f0b84a"/>'
      +'<path d="M22 221 L18 225 L28 225Z M38 221 L42 225 L32 225Z" fill="#f0b84a"/></g>';
  }
  return "";
}
/* 商店卡片圖示：直接用畫在怪獸身上的圖，依商品裁切 */
var SHOP_VB={"star-cap":"52 14 110 72","party-hat":"74 -10 66 76","explorer-hat":"44 18 126 56","crown":"66 2 82 60",
  "flower":"128 14 56 56","glasses":"28 62 158 64","hero-mask":"36 56 142 62","star-shades":"40 60 134 62",
  "scarf":"48 138 118 66","gem-badge":"72 130 70 74","cape":"18 106 178 114","balloon":"156 8 62 116",
  "wand":"160 48 68 128","rocket":"134 56 84 100",
  "bunny-ears":"60 -22 94 84","chef-hat":"64 -10 86 74","grad-cap":"52 8 110 68","halo":"64 -6 86 34",
  "straw-hat":"42 18 130 58","big-bow":"116 14 68 52","heart-glasses":"30 62 154 60","mustache":"56 100 102 38",
  "blush":"40 104 134 28","goggles":"28 66 158 56","bowtie":"78 134 58 36","star-necklace":"58 132 98 52",
  "medal":"82 132 50 66","lei":"50 130 114 46","heart-balloon":"152 14 66 110","lollipop":"164 66 56 112",
  "pinwheel":"150 52 66 126","book":"150 136 64 52","umbrella":"144 18 72 136",
  "chick":"6 176 54 52","beanie":"62 -2 90 80","earmuffs":"34 12 146 96","snowflake-badge":"86 138 42 44","cocoa":"150 88 66 76","penguin":"8 176 46 52","mini-planet":"6 166 62 50","ghost":"8 168 48 60","kitty":"8 176 46 48",
  "cat-ears":"62 2 90 62","flower-crown":"56 24 102 36","bandana":"62 12 112 60","propeller-cap":"70 -2 74 64",
  "star-sticker":"44 104 126 30","monocle":"112 68 54 96","clown-nose":"92 93 30 30","tie":"88 134 38 64",
  "bell-collar":"54 132 106 46","ice-cream":"160 62 44 104","magnifier":"160 104 58 76","flag":"166 58 50 122",
  "puppy":"4 186 52 40","butterfly":"6 174 52 46",
  "sprout":"80 -2 56 42","headphones":"32 12 150 98","tiara":"72 14 70 38","unicorn-horn":"86 -4 42 52",
  "freckles":"44 104 126 24","band-aid":"136 100 40 36","eye-patch":"34 62 148 56","suspenders":"72 128 70 76",
  "heart-locket":"62 132 90 52","paintbrush":"158 74 56 106","telescope":"154 72 62 118","bubbles":"162 50 54 132",
  "fish-bowl":"6 180 50 46","bee":"6 176 46 40","snail":"4 186 54 40"};
function shopIcon(item){
  /* 節慶套裝：畫出整套衣服、帽子和配件 */
  if(item.fest&&typeof evoLayer==="function"){
    var suit=evoLayer(0,"",item.fest).replace(/^<svg[^>]*>/,"").replace(/<\/svg>$/,"");
    if(suit)return '<svg viewBox="40 92 134 130" aria-hidden="true" focusable="false">'+suit+"</svg>";
  }
  if(!item.fest){
    var real=shopOverlayArt(item.id==="cape"?"cape-back":item.id);
    if(real)return '<svg viewBox="'+(SHOP_VB[item.id]||"0 0 214 226")+'" aria-hidden="true" focusable="false">'+real+"</svg>";
  }
  var c=item.color,ink="#3a3630";
  var art="";
  if(item.slot==="head")art='<path d="M14 42 Q16 18 32 17 Q48 18 50 42 Q32 48 14 42Z" fill="'+c+'" stroke="'+ink+'" stroke-width="3.5" stroke-linejoin="round"/><path d="M8 44 Q32 52 56 44 L54 52 Q32 58 10 52Z" fill="'+c+'" stroke="'+ink+'" stroke-width="3.5" stroke-linejoin="round"/><path d="M32 24 l2.4 5 5.5.7 -4 3.8 1 5.4 -4.9 -2.7 -4.9 2.7 1 -5.4 -4 -3.8 5.5 -.7Z" fill="#fff3da"/>';
  else if(item.slot==="face")art='<circle cx="20" cy="32" r="12" fill="rgba(255,255,255,.45)" stroke="'+ink+'" stroke-width="4"/><circle cx="44" cy="32" r="12" fill="rgba(255,255,255,.45)" stroke="'+ink+'" stroke-width="4"/><path d="M32 30 Q32 25 32 30 M8 28 L3 22 M56 28 L61 22" stroke="'+ink+'" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="20" cy="32" r="3.5" fill="'+c+'"/><circle cx="44" cy="32" r="3.5" fill="'+c+'"/>';
  else if(item.slot==="body")art='<path d="M14 14 Q32 26 50 14 L54 34 Q32 46 10 34Z" fill="'+c+'" stroke="'+ink+'" stroke-width="3.5" stroke-linejoin="round"/><path d="M40 34 L46 56 L34 58 L30 38Z" fill="'+c+'" stroke="'+ink+'" stroke-width="3.5" stroke-linejoin="round"/><path d="M32 24 l2.4 5 5.5.7 -4 3.8 1 5.4 -4.9 -2.7 -4.9 2.7 1 -5.4 -4 -3.8 5.5 -.7Z" fill="#fff3da"/>';
  else art='<path d="M32 8 l5 10.5 11.5 1.5 -8.4 8 2.1 11.4 -10.2 -5.5 -10.2 5.5 2.1 -11.4 -8.4 -8 11.5 -1.5Z" fill="'+c+'" stroke="'+ink+'" stroke-width="3.5" stroke-linejoin="round"/><path d="M32 42 Q26 50 32 58" stroke="'+ink+'" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
  return '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">'+art+"</svg>";
}
function shopOverlayArt(id){
  var ink="#3a3630";
  var o=' stroke="'+ink+'" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"';
  switch(id){
    case "star-cap":return '<g><path d="M68 52 Q74 22 107 20 Q140 22 146 52 Q107 64 68 52Z" fill="#4a86b8"'+o+'/>'
      +'<path d="M58 54 Q107 70 156 54 L150 68 Q107 80 64 68Z" fill="#3a6f99"'+o+'/>'
      +'<path d="M107 28 l4 8.4 9.2 1.2 -6.7 6.4 1.7 9.1 -8.2 -4.4 -8.2 4.4 1.7 -9.1 -6.7 -6.4 9.2 -1.2Z" fill="#f0b84a"'+o+'/></g>';
    case "party-hat":return '<g><path d="M84 52 L107 2 L130 52 Q107 62 84 52Z" fill="#c25e7e"'+o+'/>'
      +'<path d="M94 32 Q107 38 120 32 M89 44 Q107 51 125 44" stroke="#fff3da" stroke-width="5" fill="none" stroke-linecap="round"/>'
      +'<circle cx="107" cy="5" r="9" fill="#f0b84a"'+o+'/></g>';
    case "explorer-hat":return '<g><ellipse cx="107" cy="56" rx="58" ry="13" fill="#b0894a"'+o+'/>'
      +'<path d="M76 54 Q80 24 107 23 Q134 24 138 54 Q107 63 76 54Z" fill="#c9a35f"'+o+'/>'
      +'<path d="M78 46 Q107 55 136 46" stroke="#7c5a36" stroke-width="7" fill="none"/></g>';
    case "crown":return '<g><path d="M74 46 L80 14 L97 32 L107 8 L117 32 L134 14 L140 46 Q107 56 74 46Z" fill="#f6c453"'+o+'/>'
      +'<circle cx="107" cy="38" r="6" fill="#c25e7e"'+o+'/><circle cx="88" cy="40" r="4" fill="#5d9db8"/><circle cx="126" cy="40" r="4" fill="#5fbfa5"/></g>';
    case "flower":return '<g transform="translate(156,42)">'
      +[0,72,144,216,288].map(function(a){var r=a*Math.PI/180;
        return '<circle cx="'+(Math.cos(r)*13).toFixed(1)+'" cy="'+(Math.sin(r)*13).toFixed(1)+'" r="11" fill="#f2a7bb"'+o+'/>';}).join("")
      +'<circle cx="0" cy="0" r="8" fill="#f0b84a"'+o+'/></g>';
    case "glasses":return '<g fill="none" stroke="'+ink+'" stroke-width="5">'
      +'<circle cx="76" cy="94" r="25"/><circle cx="138" cy="94" r="25"/>'
      +'<path d="M101 90 Q107 83 113 90 M51 88 L34 76 M163 88 L180 76"/></g>';
    case "hero-mask":return '<g><path d="M42 78 Q107 60 172 78 Q168 112 138 110 Q116 108 107 94 Q98 108 76 110 Q46 112 42 78Z" fill="#2e8b74"'+o+'/>'
      +'<ellipse cx="76" cy="90" rx="15" ry="10" fill="#fffaf0"'+o+'/><ellipse cx="138" cy="90" rx="15" ry="10" fill="#fffaf0"'+o+'/>'
      +'<path d="M107 70 l3 6.4 7 .9 -5.1 4.8 1.3 6.9 -6.2 -3.4 -6.2 3.4 1.3 -6.9 -5.1 -4.8 7 -.9Z" fill="#f0b84a"/></g>';
    case "star-shades":return '<g><path d="M76 68 l7.5 15.5 17 2.3 -12.4 11.8 3.1 16.8 -15.2 -8.1 -15.2 8.1 3.1 -16.8 -12.4 -11.8 17 -2.3Z" fill="#7c6bb3"'+o+'/>'
      +'<path d="M138 68 l7.5 15.5 17 2.3 -12.4 11.8 3.1 16.8 -15.2 -8.1 -15.2 8.1 3.1 -16.8 -12.4 -11.8 17 -2.3Z" fill="#7c6bb3"'+o+'/>'
      +'<path d="M96 88 Q107 82 118 88" stroke="'+ink+'" stroke-width="5" fill="none" stroke-linecap="round"/></g>';
    case "scarf":return '<g><path d="M54 146 Q107 166 160 146 L156 166 Q107 184 58 166Z" fill="#5fbfa5"'+o+'/>'
      +'<path d="M136 160 L146 194 L130 198 L122 166Z" fill="#4aa88d"'+o+'/>'
      +'<path d="M64 154 Q107 169 150 154" stroke="#dff3e8" stroke-width="5" fill="none" stroke-linecap="round"/></g>';
    case "gem-badge":return '<g><path d="M107 142 L132 164 L107 198 L82 164Z" fill="#5d9db8"'+o+'/>'
      +'<path d="M82 164 H132 M107 142 L96 164 L107 198 L118 164Z" fill="none" stroke="#dff3f7" stroke-width="4"/>'
      +'<circle cx="107" cy="142" r="7" fill="#f0b84a"'+o+'/></g>';
    case "cape":return "";
    case "cape-back":return '<g><path d="M70 124 Q107 112 144 124 Q176 160 190 214 Q160 204 138 212 Q107 202 76 212 Q54 204 24 214 Q38 160 70 124Z" fill="#c2514a"'+o+'/>'
      +'<path d="M76 212 Q86 176 82 140 M138 212 Q128 176 132 140" stroke="#9e3f39" stroke-width="4" fill="none" stroke-linecap="round"/></g>';
    case "balloon":return '<g><path d="M178 118 Q168 96 182 76" stroke="'+ink+'" stroke-width="4" fill="none" stroke-linecap="round"/>'
      +'<path d="M184 18 l8.5 17.5 19.2 2.6 -14 13.4 3.5 19 -17.2 -9.2 -17.2 9.2 3.5 -19 -14 -13.4 19.2 -2.6Z" fill="#e07a4f"'+o+'/>'
      +'<circle cx="176" cy="42" r="4" fill="#fff3da"/></g>';
    case "wand":return '<g><path d="M172 168 L196 100" stroke="#8a5a3b" stroke-width="8" stroke-linecap="round"/>'
      +'<path d="M198 58 l7 14.6 16 2.2 -11.7 11.1 2.9 15.9 -14.2 -7.6 -14.2 7.6 2.9 -15.9 -11.7 -11.1 16 -2.2Z" fill="#f0b84a"'+o+'/></g>';
    case "rocket":return '<g><path d="M176 62 Q198 84 194 122 L158 122 Q154 84 176 62Z" fill="#7fb6d9"'+o+'/>'
      +'<circle cx="176" cy="94" r="11" fill="#fffaf0"'+o+'/>'
      +'<path d="M158 112 L140 140 L160 136 M194 112 L212 140 L192 136" fill="#c2514a"'+o+'/>'
      +'<path d="M166 124 Q176 150 186 124 Q176 134 166 124Z" fill="#f0b84a"'+o+'/></g>';
  }
  return shopOverlayArtMore(id);
}
/* 臉上配件分兩種位置：戴在眼睛上的、鼻子嘴巴附近的；其他臉上小物跟著眼睛 */
var SHOP_FACE_NOSE=["clown-nose","mustache"],SHOP_FACE_CHEEK=["blush","freckles","band-aid","star-sticker"];
function shopFitKind(it){
  if(!it)return "";
  if(it.slot==="head")return "head";
  if(it.slot==="face")return SHOP_FACE_NOSE.indexOf(it.id)>=0?"nose":SHOP_FACE_CHEEK.indexOf(it.id)>=0?"cheek":"eyes";
  if(it.slot==="body")return "neck";
  return ""; /* 搞怪零件拿在手邊、小夥伴在腳邊，不跟著身體移動 */
}
/* 眼鏡類：照怪獸實際的眼睛數量與位置畫（三隻眼三片、一隻眼一片、眼柄上的眼睛也套得到） */
var shopMaskSeq=0,SHOP_EYEWEAR=["glasses","goggles","heart-glasses","star-shades","hero-mask","monocle","eye-patch"];
function shopEyewear(petId,id){
  var info=typeof PET_EYES==="object"&&PET_EYES[petId];
  if(!info||SHOP_EYEWEAR.indexOf(id)<0)return null;
  var ink="#3a3630",o=' stroke="'+ink+'" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"';
  var E=info.eyes.slice().sort(function(a,b){return a[0]-b[0]});
  /* 鏡片半徑：比眼睛大一圈，但相鄰兩片不要疊太多 */
  var L=E.map(function(e,i){
    var want=Math.min(e[2]*1.45,e[2]+12),lim=99;
    [E[i-1],E[i+1]].forEach(function(n){if(n)lim=Math.min(lim,Math.hypot(n[0]-e[0],n[1]-e[1])/2+1)});
    return Math.max(e[2]+4,Math.min(want,lim));
  });
  function f(n){return Math.round(n*10)/10}
  function bridges(w,col){
    var out="";
    for(var i=0;i<E.length-1;i++){
      var a=E[i],b=E[i+1],x1=a[0]+L[i]*0.92,x2=b[0]-L[i+1]*0.92;
      if(x2-x1<2)continue;
      var y1=a[1]-L[i]*0.3,y2=b[1]-L[i+1]*0.3;
      out+='<path d="M'+f(x1)+" "+f(y1)+" Q"+f((x1+x2)/2)+" "+f(Math.min(y1,y2)-8)+" "+f(x2)+" "+f(y2)+'" stroke="'+(col||ink)+'" stroke-width="'+w+'" fill="none" stroke-linecap="round"/>';
    }
    return out;
  }
  function temples(w,col,len){
    if(info.stalk)return "";
    var a=E[0],b=E[E.length-1],la=L[0],lb=L[L.length-1];len=len||16;
    return '<path d="M'+f(a[0]-la*0.95)+" "+f(a[1]-la*0.25)+" L"+f(a[0]-la-len)+" "+f(a[1]-la*0.25-10)
      +" M"+f(b[0]+lb*0.95)+" "+f(b[1]-lb*0.25)+" L"+f(b[0]+lb+len)+" "+f(b[1]-lb*0.25-10)
      +'" stroke="'+(col||ink)+'" stroke-width="'+w+'" fill="none" stroke-linecap="round"/>';
  }
  function star(cx,cy,R,fill,extra){
    var pts=[];
    for(var k=0;k<10;k++){var ang=-Math.PI/2+k*Math.PI/5,rr=k%2?R*0.47:R;pts.push(f(cx+Math.cos(ang)*rr)+" "+f(cy+Math.sin(ang)*rr))}
    return '<path d="M'+pts.join(" L")+'Z" fill="'+fill+'"'+(extra||"")+"/>";
  }
  var parts="";
  if(id==="glasses"){
    parts=E.map(function(e,i){return '<circle cx="'+e[0]+'" cy="'+e[1]+'" r="'+f(L[i])+'" fill="rgba(255,255,255,.18)" stroke="'+ink+'" stroke-width="5"/>'}).join("")
      +bridges(5)+temples(5);
  }else if(id==="goggles"){
    parts=temples(13,ink,12)+temples(8,"#2e8b74",12)
      +E.map(function(e,i){var w=L[i]*2.05,h=L[i]*1.75;
        return '<rect x="'+f(e[0]-w/2)+'" y="'+f(e[1]-h/2)+'" width="'+f(w)+'" height="'+f(h)+'" rx="'+f(L[i]*0.72)+'" fill="rgba(127,200,230,.45)"'+o+'/>'
          +'<path d="M'+f(e[0]-w*0.3)+" "+f(e[1]-h*0.25)+" Q"+f(e[0]-w*0.18)+" "+f(e[1]-h*0.36)+" "+f(e[0]-w*0.05)+" "+f(e[1]-h*0.32)+'" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>';
      }).join("")+bridges(5);
  }else if(id==="heart-glasses"){
    parts=E.map(function(e,i){return shopHeart(e[0],e[1]+L[i]*0.1,L[i]*0.82,"rgba(224,96,122,.82)",o)}).join("")+bridges(4.5)+temples(4.5);
  }else if(id==="star-shades"){
    parts=E.map(function(e,i){return star(e[0],e[1]+L[i]*0.08,Math.min(L[i]*1.18,e[2]*1.1+10),"#7c6bb3",o)}).join("")+bridges(5);
  }else if(id==="hero-mask"){
    /* 一整片面罩，眼睛的地方挖空（用 mask），眼珠看得到 */
    var top=Math.min.apply(null,E.map(function(e,i){return e[1]-L[i]}));
    var band="",holes="",rim="";
    E.forEach(function(e,i){band+='<ellipse cx="'+e[0]+'" cy="'+e[1]+'" rx="'+f(Math.min(L[i]*1.25,e[2]+20))+'" ry="'+f(Math.min(L[i]*0.95,e[2]+13))+'"/>'});
    for(var i=0;i<E.length-1;i++){var a=E[i],b=E[i+1];
      band+='<path d="M'+a[0]+" "+f(a[1]-L[i]*0.6)+" L"+b[0]+" "+f(b[1]-L[i+1]*0.6)+" L"+b[0]+" "+f(b[1]+L[i+1]*0.3)+" L"+a[0]+" "+f(a[1]+L[i]*0.3)+'Z"/>';}
    E.forEach(function(e){
      var hx=f(e[2]*1.1),hy=f(e[2]*0.85);
      holes+='<ellipse cx="'+e[0]+'" cy="'+e[1]+'" rx="'+hx+'" ry="'+hy+'" fill="#000"/>';
      rim+='<ellipse cx="'+e[0]+'" cy="'+e[1]+'" rx="'+hx+'" ry="'+hy+'" fill="none" stroke="'+ink+'" stroke-width="4.5"/>';
    });
    var mid="shopMask"+(++shopMaskSeq);
    parts='<defs><mask id="'+mid+'" maskUnits="userSpaceOnUse" x="-20" y="-20" width="254" height="266"><rect x="-20" y="-20" width="254" height="266" fill="#fff"/>'+holes+"</mask></defs>"
      +'<g mask="url(#'+mid+')"><g fill="'+ink+'" stroke="'+ink+'" stroke-width="9" stroke-linejoin="round">'+band+'</g><g fill="#2e8b74">'+band+"</g></g>"
      +rim+star((E[0][0]+E[E.length-1][0])/2,f(top+2),8,"#f0b84a",' stroke="'+ink+'" stroke-width="2.5" stroke-linejoin="round"');
  }else if(id==="monocle"){
    var m=E[E.length-1],lm=L[L.length-1]*0.95,ch=Math.min(lm,22);
    parts='<path d="M'+f(m[0]+lm*0.15)+" "+f(m[1]+lm)+" Q"+f(m[0]+lm*0.15+ch*0.75)+" "+f(m[1]+lm+ch*0.9)+" "+f(m[0]+lm*0.15+ch*0.15)+" "+f(m[1]+lm+ch*1.8)+'" stroke="#f0b84a" stroke-width="3" fill="none" stroke-dasharray="3 4" stroke-linecap="round"/>'
      +'<circle cx="'+m[0]+'" cy="'+m[1]+'" r="'+f(lm)+'" fill="rgba(255,255,255,.3)" stroke="'+ink+'" stroke-width="6"/>'
      +'<circle cx="'+m[0]+'" cy="'+m[1]+'" r="'+f(lm)+'" fill="none" stroke="#f0b84a" stroke-width="3"/>'
      +'<path d="M'+f(m[0]-lm*0.55)+" "+f(m[1]-lm*0.35)+" Q"+f(m[0]-lm*0.38)+" "+f(m[1]-lm*0.65)+" "+f(m[0]-lm*0.1)+" "+f(m[1]-lm*0.65)+'" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
  }else if(id==="eye-patch"){
    var q=E[E.length-1],rx=q[2]*1.25,ry=q[2]*1.1,lft=E[0];
    var sx=(E.length>1?lft[0]-L[0]:q[0]-rx)-12;
    parts='<path d="M'+f(sx)+" "+f(lft[1]-L[0]*0.7)+" Q"+f((sx+q[0]+rx)/2)+" "+f(Math.min(lft[1],q[1])-q[2]*1.6)+" "+f(q[0]+rx+10)+" "+f(q[1]-ry*0.6)+'" stroke="'+ink+'" stroke-width="4" fill="none" stroke-linecap="round"/>'
      +'<ellipse cx="'+q[0]+'" cy="'+q[1]+'" rx="'+f(rx)+'" ry="'+f(ry)+'" fill="#3a3630"'+o+'/>'+shopStar(q[0],q[1],Math.max(6,q[2]*0.4),"#fffaf0","");
  }
  return "<g>"+parts+"</g>";
}
function shopFitArt(petId,id,art){
  var it=shopItem(id),k=shopFitKind(it);
  if(k==="eyes"){var ew=shopEyewear(petId,id);if(ew)return ew}
  return k&&window.petFitWrap?petFitWrap(petId,k,art):art;
}
function shopLayer(petId){
  var eq=plusState().shop.equipped,parts="";
  ["cape","scarf","gem-badge"].forEach(function(id){
    if(Object.keys(eq).some(function(k){return eq[k]===id}))parts+=shopFitArt(petId,id,shopOverlayArt(id));
  });
  Object.keys(eq).forEach(function(slot){
    var id=eq[slot];
    if(id&&["cape","scarf","gem-badge"].indexOf(id)<0)parts+=shopFitArt(petId,id,shopOverlayArt(id));
  });
  return parts?'<svg class="evo-layer shop-layer" viewBox="0 0 214 226" aria-hidden="true" focusable="false">'+parts+"</svg>":"";
}
/* 披風畫在怪獸身體後面，前面只留扣子 */
function shopBackLayer(petId){
  var eq=plusState().shop.equipped;
  var on=Object.keys(eq).some(function(k){return eq[k]==="cape"});
  if(!on)return "";
  /* 披風跟著脖子移動，但下襬不能超出畫面 */
  var f=typeof PET_FIT==="object"&&PET_FIT[petId]&&PET_FIT[petId].neck,art=shopOverlayArt("cape-back");
  if(f)art='<g transform="translate('+f[0]+" "+Math.min(f[1],222-64*f[2])+") scale("+f[2]+') translate(-107 -150)">'+art+"</g>";
  return '<svg class="evo-layer shop-back" viewBox="0 0 214 226" aria-hidden="true" focusable="false">'+art+"</svg>";
}
/* 戴了商店帽子時，節慶帽和皇冠不再疊上去（03 號檔 evoLayer 讀這個） */
window.__petHeadTaken=function(){
  var it=shopItem(plusState().shop.equipped.head);
  return !!(it&&it.slot==="head");
};
/* 商店配件疊到全站每一隻怪獸身上 */
var _plusPetStageHTML=petStageHTML;
petStageHTML=function(id,mood,level){
  var html=_plusPetStageHTML(id,mood,level),layer=shopLayer(id),back=shopBackLayer(id);
  if(layer)html=html.replace(/<\/span>$/,layer+"</span>");
  if(back)html=html.replace(/^(<span class="pet-art"[^>]*>)/,"$1"+back);
  return html;
};
window.petArtHTML=petStageHTML;
function refreshPetArt(){
  document.querySelectorAll("[data-pet-live]").forEach(function(el){
    el.dataset.petId="";el.dataset.petLevel="";
  });
  if(typeof profile!=="undefined"&&profile.pet)renderPet();
}
var shopFilter="new",shopTry="";
/* 暫時換上某些配件再畫怪獸（試穿、衣櫥預覽用），畫完還原 */
function petWithEquip(eq,mood){
  var p=plusState(),pet=plusPet(),old=p.shop.equipped,html;
  p.shop.equipped=eq;
  try{html=petStageHTML(pet.id,mood||"idle",currentPetLevel())}finally{p.shop.equipped=old}
  return html;
}
function shopEquippedNames(eq){
  return Object.keys(eq).map(function(k){var it=shopItem(eq[k]);return it?it.name:""}).filter(Boolean);
}
function renderShop(){
  var box=$("shopBox");if(!box)return;
  var p=plusState(),pet=plusPet();
  var tryIt=shopItem(shopTry);
  if(tryIt&&p.shop.owned.indexOf(tryIt.id)>=0)tryIt=null;
  if(!tryIt)shopTry="";
  var eq={};Object.keys(p.shop.equipped).forEach(function(k){eq[k]=p.shop.equipped[k]});
  if(tryIt)eq[tryIt.slot]=tryIt.id;
  var equippedNames=shopEquippedNames(p.shop.equipped);
  /* 已經買過的不再出現在商店，去衣櫥換裝 */
  var forSale=SHOP_ITEMS.filter(function(it){return shopReleased(it)&&p.shop.owned.indexOf(it.id)<0});
  var newCount=forSale.filter(shopIsNew).length;
  if(shopFilter==="new"&&!newCount)shopFilter="head";
  var filters=(newCount?[["new","本月新品"]]:[]).concat([["all","全部"],["head","帽子"],["face","臉上"],["body","身上"],["fun","搞怪零件"],["pal","小夥伴"],["fest","節慶套裝"]]);
  var items=forSale.filter(function(it){
    return shopFilter==="all"||(shopFilter==="new"?shopIsNew(it):it.slot===shopFilter);
  });
  if(shopFilter==="all")items=items.filter(shopIsNew).concat(items.filter(function(it){return !shopIsNew(it)}));
  var side=tryIt
    ?'<span class="shop-trying">試穿中：<b>'+esc(tryIt.name)+'</b>（★ '+tryIt.price+'）</span>'
      +'<div class="shop-try-acts"><button class="btn solid-o" type="button" data-shop-buy="'+tryIt.id+'"'+(petState.stars<tryIt.price?" disabled":"")+'>買下來</button>'
      +'<button class="btn ghost" type="button" id="shopTryOff">不試了</button></div>'
      +(petState.stars<tryIt.price?'<span class="shop-short">還差 '+(tryIt.price-petState.stars)+' 顆星星</span>':"")
    :"<span>目前裝扮："+(equippedNames.length?esc(equippedNames.join("、")):"還沒有配件")+"</span>"
      +(p.shop.owned.length?'<div style="margin-top:10px"><button class="btn ghost" type="button" id="shopToWardrobe">到怪獸衣櫥換裝</button></div>':"");
  box.innerHTML='<div class="shop-top"><div class="shop-preview'+(tryIt?" is-trying":"")+'" id="shopPreview">'
    +petWithEquip(eq,tryIt?"happy":"idle")
    +"<b>"+esc(pet.name)+"</b>"+side
    +'</div><div class="shop-info"><div class="shop-balance"><span>我的星星</span><b>★ '+petState.stars+'</b></div>'
    +'<p class="shop-bubble">喜歡就先<b>「試穿」</b>！<br>買了收進<b>怪獸衣櫥</b></p>'
    +'<span class="shop-monthly">✨ 每月 1 號上新品</span>'
    +"</div></div>"
    +'<div class="shop-filters shop-cats" role="group" aria-label="商店分類">'
    +filters.map(function(f){
      var n=f[0]==="all"?forSale.length:f[0]==="new"?newCount:forSale.filter(function(it){return it.slot===f[0]}).length;
      return '<button type="button" class="shop-filter'+(shopFilter===f[0]?" on":"")+'" data-shop-filter="'+f[0]+'"'+(n?"":" disabled")+'>'+f[1]+"<small>"+n+"</small></button>";
    }).join("")+"</div>"
    +(items.length?'<div class="shop-grid">'
    +items.map(function(it){
      var freeNow=festOutfitActive(it);
      if(freeNow)return '<div class="shop-card equipped"><span class="shop-ic">'+shopIcon(it)+"</span>"
        +"<h4>"+esc(it.name)+"</h4><p>"+esc(it.slotName)+"・現在是"+esc(FEST[it.fest].name)+"，到怪獸衣櫥免費點選穿戴</p>"
        +'<div class="shop-price">節慶期間衣櫥免費</div><button class="btn ghost" type="button" disabled>節慶結束後開賣</button></div>';
      var trying=tryIt&&tryIt.id===it.id;
      return '<div class="shop-card'+(trying?" trying":"")+(shopIsNew(it)?" is-new":"")+'">'+(shopIsNew(it)?'<span class="shop-new">本月新品</span>':"")+'<span class="shop-ic">'+shopIcon(it)+"</span>"
        +"<h4>"+esc(it.name)+"</h4><p>"+esc(it.slotName)+"・"+esc(it.desc)+"</p>"
        +'<div class="shop-price">★ '+it.price+" 顆星星</div>"
        +'<div class="shop-btns"><button class="btn ghost" type="button" data-shop-try="'+it.id+'">'+(trying?"試穿中":"試穿")+"</button>"
        +'<button class="btn solid-o" type="button" data-shop-buy="'+it.id+'"'+(petState.stars<it.price?" disabled":"")+">買</button></div></div>";
    }).join("")+"</div>"
    :'<p class="shop-empty">'+(forSale.length?"這一類都買齊了！看看別的分類吧。":"商店的東西全部買齊了！下個月 1 號會有新商品。")+"</p>");
  box.querySelectorAll("[data-shop-filter]").forEach(function(b){
    b.onclick=function(){shopFilter=b.dataset.shopFilter;renderShop()};
  });
  box.querySelectorAll("[data-shop-try]").forEach(function(b){
    b.onclick=function(){
      shopTry=shopTry===b.dataset.shopTry?"":b.dataset.shopTry;renderShop();
      var pv=$("shopPreview");
      if(shopTry&&pv){var r=pv.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)pv.scrollIntoView({behavior:"smooth",block:"center"})}
    };
  });
  box.querySelectorAll("[data-shop-buy]").forEach(function(b){
    b.onclick=function(){
      var it=shopItem(b.dataset.shopBuy);
      if(!it||p.shop.owned.indexOf(it.id)>=0)return;
      if(petState.stars<it.price){toast("星星還不夠，先完成一回合練習賺星星吧！");return}
      petState.stars-=it.price;
      p.shop.owned.push(it.id);
      p.shop.equipped[it.slot]=it.id;
      shopTry="";
      refreshPetArt();renderShop();renderCerts();
      if(window.confetti)confetti();
      toast("買到「"+it.name+"」，"+pet.name+"已經穿上了！收在怪獸衣櫥裡");
    };
  });
  var off=$("shopTryOff");
  if(off)off.onclick=function(){shopTry="";renderShop()};
  var wd=$("shopToWardrobe");
  if(wd)wd.onclick=function(){if(window.openWardrobe)window.openWardrobe()};
}

/* ═══ 教怪獸：孩子當老師 ═══ */
var teachSubject="綜合",teachRun=null;
function renderTeachSetup(){
  var box=$("teachSubjects");if(!box)return;
  var subs=["綜合"].concat(subjectsOf(plusGrade()));
  if(subs.indexOf(teachSubject)<0)teachSubject="綜合";
  buildSubjectGrid(box,subs,teachSubject,plusGrade(),function(s){
    teachSubject=s;renderTeachSetup();
  });
  var t=plusState().teach;
  $("teachStats").innerHTML='<span class="plus-stat">教過 '+t.plays+' 回合</span>'
    +'<span class="plus-stat">小老師得分 '+t.points+' / '+t.total+'</span>'
    +'<span class="plus-stat">完全教對 '+t.full+' 題</span>'
    +'<span class="plus-stat">最佳一回合 '+t.best+' 分</span>';
}
function teachPetHTML(mood){
  var pet=plusPet();
  return '<div class="teach-pet">'+petStageHTML(pet.id,mood||"idle",currentPetLevel())
    +"<b>"+esc(pet.name)+"學生</b><span>老師，請你教我！</span></div>";
}
function startTeach(){
  var g=plusGrade();
  var qs=drawQuestions(g,teachSubject,8,3).filter(function(q){
    return q&&q.opts&&q.opts.length>=2;
  });
  if(qs.length<4){toast("這一科題目準備中，換一科教怪獸吧");return}
  var wrongCount=g<=2?2:3;
  var wrongIdx=shuffle(qs.map(function(_,i){return i})).slice(0,wrongCount);
  teachRun={qs:qs,idx:0,points:0,full:0,grade:g,subject:teachSubject,
    monster:qs.map(function(q,i){
      if(wrongIdx.indexOf(i)<0)return q.ans;
      var wrong=q.opts.map(function(_,j){return j}).filter(function(j){return j!==q.ans});
      return pick(wrong);
    }),phase:"judge",judgedRight:false};
  $("teachSetup").classList.add("hidden");
  $("teachPlay").classList.remove("hidden");
  showTeachQuestion();
  $("teachPlay").scrollIntoView({behavior:"smooth",block:"start"});
}
function showTeachQuestion(){
  var run=teachRun,q=run.qs[run.idx],pet=plusPet();
  run.phase="judge";run.judgedRight=false;
  $("teachPlay").innerHTML='<p class="type-note">教怪獸・'+run.grade+" 年級・"+esc(subjLabel(run.subject,run.grade))
    +"・第 "+(run.idx+1)+" / "+run.qs.length+" 題・小老師得分 "+run.points+"</p>"
    +'<div class="bar"><i id="teachBar"></i></div>'
    +'<div class="qtext">'+esc(q.q)+"</div>"
    +'<div class="teach-stage">'+teachPetHTML("idle")
    +'<div><div class="teach-speech">'+esc(pet.name)+'想了想說：「老師，我選 <span class="teach-answer">'
    +esc(q.opts[run.monster[run.idx]])+'</span>，我答對了嗎？」</div>'
    +'<div class="teach-judge">'
    +'<button class="btn solid" type="button" id="teachJudgeRight">牠答對了</button>'
    +'<button class="btn solid-o" type="button" id="teachJudgeWrong">牠答錯了，我來糾正</button>'
    +'</div><div class="feedback" id="teachFeedback" role="status"></div>'
    +'<div id="teachCorrectBox"></div>'
    +'<div class="qactions"><button class="btn solid hidden" type="button" id="teachNext">下一題</button>'
    +'<button class="btn ghost" type="button" id="teachQuit">離開教怪獸</button></div>'
    +"</div></div>";
  setBar("teachBar",run.idx/run.qs.length);
  $("teachJudgeRight").onclick=function(){judgeTeach(true)};
  $("teachJudgeWrong").onclick=function(){judgeTeach(false)};
  $("teachQuit").onclick=function(){
    teachRun=null;
    $("teachPlay").classList.add("hidden");
    $("teachSetup").classList.remove("hidden");
    renderTeachSetup();
  };
}
function teachFeedback(good,html){
  var fb=$("teachFeedback");
  fb.className="feedback show "+(good?"good":"bad");
  fb.innerHTML="<span>"+html+"</span>";
}
function finishTeachQuestion(full,points,givenText){
  var run=teachRun,q=run.qs[run.idx];
  run.points+=points;
  if(full)run.full++;
  var t=plusState().teach;
  t.points+=points;t.total+=10;if(full)t.full++;
  recordAnswer(q,full,"教怪獸",run.grade,{
    given:givenText||"",correct:q.opts[q.ans],unit:"小老師糾正"});
  setBar("teachBar",(run.idx+1)/run.qs.length);
  var next=$("teachNext");
  next.textContent=run.idx===run.qs.length-1?"看小老師成績":"下一題";
  next.classList.remove("hidden");
  next.onclick=function(){
    if(run.idx<run.qs.length-1){run.idx++;showTeachQuestion()}
    else finishTeach();
  };
  next.focus();
}
function judgeTeach(saysRight){
  var run=teachRun;if(!run||run.phase!=="judge")return;
  var q=run.qs[run.idx],pet=plusPet();
  var monsterRight=run.monster[run.idx]===q.ans;
  run.judgedRight=saysRight===monsterRight;
  $("teachJudgeRight").disabled=true;
  $("teachJudgeWrong").disabled=true;
  if(!run.judgedRight){
    run.phase="done";
    if(window.petReact)petReact(false);
    teachFeedback(false,"<b>小老師再想想：</b>"+esc(pet.name)
      +(monsterRight?"其實答對了，正確答案就是「":"答錯了，正確答案是「")
      +esc(q.opts[q.ans])+"」。"+esc(q.ex));
    finishTeachQuestion(false,0,saysRight?"判斷怪獸答對":"判斷怪獸答錯");
    return;
  }
  if(monsterRight){
    run.phase="done";
    if(window.petReact)petReact(true);
    teachFeedback(true,"<b>判斷正確！</b>"+esc(pet.name)+"答對了，老師也看得很準。"+esc(q.ex)
      +" <b>小老師 +10 分</b>");
    finishTeachQuestion(true,10,"判斷怪獸答對");
    return;
  }
  run.phase="correct";
  if(window.petReact)petReact(true);
  teachFeedback(true,"<b>抓到錯誤了！</b>"+esc(pet.name)
    +"選的「"+esc(q.opts[run.monster[run.idx]])+"」不對。老師，請選出正確答案教牠：<b>+5 分</b>");
  var box=$("teachCorrectBox");
  box.innerHTML='<div class="opts" style="margin-top:14px">'
    +q.opts.map(function(opt,i){
      return '<button type="button" class="opt" data-teach-opt="'+i+'"><span class="k">'
        +"ABCD"[i]+"</span><span>"+esc(opt)+"</span></button>";
    }).join("")+"</div>";
  box.querySelectorAll("[data-teach-opt]").forEach(function(b){
    b.onclick=function(){correctTeach(Number(b.dataset.teachOpt),b)};
  });
}
function correctTeach(i,btn){
  var run=teachRun;if(!run||run.phase!=="correct")return;
  run.phase="done";
  var q=run.qs[run.idx],right=i===q.ans,pet=plusPet();
  var opts=$("teachCorrectBox").querySelectorAll(".opt");
  opts.forEach(function(o){o.disabled=true});
  opts[q.ans].classList.add("right");
  if(!right)btn.classList.add("wrong");
  if(window.petReact)petReact(right);
  teachFeedback(right,right
    ?"<b>糾正成功！</b>"+esc(pet.name)+"學會了：「"+esc(q.opts[q.ans])+"」。"+esc(q.ex)+" <b>再 +5 分</b>"
    :"<b>差一點。</b>正確答案是「"+esc(q.opts[q.ans])+"」。"+esc(q.ex));
  finishTeachQuestion(right,right?10:5,"糾正為「"+q.opts[i]+"」");
}
function finishTeach(){
  var run=teachRun,t=plusState().teach;
  t.plays++;t.best=Math.max(t.best,run.points);
  var stars=run.points>=70?2:run.points>=50?1:0;
  if(window.award)award(15,5,stars,"教怪獸完成");
  var pet=plusPet();
  $("teachPlay").innerHTML='<div class="result">'+teachPetHTML("celebrate")
    +"<h3>小老師成績："+run.points+" / "+(run.qs.length*10)+" 分</h3>"
    +"<p>你完全教對了 "+run.full+" / "+run.qs.length+" 題，"+esc(pet.name)
    +"說：「謝謝老師，我又學會了好多！」</p>"
    +'<div class="qactions" style="justify-content:center">'
    +'<button class="btn solid" type="button" id="teachAgain">再教一回合</button>'
    +'<button class="btn ghost" type="button" id="teachBack">回教怪獸選單</button>'
    +'<button class="btn ghost" type="button" id="teachToShop">去星星商店</button></div></div>';
  teachRun=null;
  renderTeachSetup();renderShop();renderCerts();
  $("teachAgain").onclick=startTeach;
  $("teachBack").onclick=function(){
    $("teachPlay").classList.add("hidden");
    $("teachSetup").classList.remove("hidden");
  };
  $("teachToShop").onclick=function(){openShop()};
}
$("teachStart").onclick=startTeach;

/* ═══ 怪獸世界地圖：故事冒險，進度和「闖關」分開算 ═══
   每個地點 3 段冒險（1–2 年級每段 3 題、3–6 年級每段 5 題；2026-12-23 起都不扣愛心，答錯繞路多答一題），
   第 3 段最後一題是守護者大題。首次完成第 1、2 段各得 1 塊碎片，第 3 段得 2 塊＋地點徽章。
   進度存在 plusState().world[年級]={done:{科目:已完成段數}}；第一次打開某年級時，
   依舊的闖關進度換算一次（通過幾關＝完成幾段，最多 3），之後各算各的。 */
var WORLD_META={
 "國語":{place:"故事森林",ch:"字",color:"#4f9d6b",guard:"貓頭鷹爺爺",
   story:"森林的路牌被落葉蓋住了，我們一起讀懂文字，找出藏在樹洞裡的星星碎片！",
   segs:[["撥開路牌上的落葉","答對一題，就有一片落葉飛走。"],["穿過會說話的樹洞","樹洞會問你問題，答對才會讓路。"],["貓頭鷹爺爺的考驗","守護者貓頭鷹爺爺守著碎片。"]],
   say:["路牌上好像寫著字……","樹洞在說話耶！","貓頭鷹爺爺睜開眼睛了！"]},
 "數學":{place:"數字山谷",ch:"數",color:"#3f7bab",guard:"石頭巨人",
   story:"山谷的吊橋少了好幾塊木板，算對題目就能把木板一塊一塊補回去！",
   segs:[["補好吊橋的木板","每答對一題，就補上一塊木板。"],["解開寶箱的密碼鎖","密碼藏在算式裡。"],["石頭巨人的考驗","守護者石頭巨人出了一道大題。"]],
   say:["小心腳下，木板不夠喔！","寶箱的鎖在發光……","石頭巨人站起來了！"]},
 "英文":{place:"字母港",ch:"A",color:"#c9653d",guard:"燈塔船長",
   story:"港口的船帆寫滿英文，讀對單字，船就會帶我們出海找碎片！",
   segs:[["讀懂船帆上的單字","船帆上的字母亮起來了。"],["和海鷗交換暗號","海鷗只聽得懂英文。"],["燈塔船長的考驗","守護者燈塔船長要考你。"]],
   say:["船帆在風裡飄……","海鷗飛過來了！","燈塔船長在等我們！"]},
 "生活":{place:"陽光花園",ch:"花",color:"#c4861f",guard:"向日葵阿姨",
   story:"花園裡的小花需要照顧，懂得生活常識，就能走到花園最深處！",
   segs:[["幫小花澆水","答對一題，小花就長高一點。"],["找回迷路的蝴蝶","蝴蝶躲在花叢裡。"],["向日葵阿姨的考驗","守護者向日葵阿姨笑咪咪地出題。"]],
   say:["小花渴了……","蝴蝶飛到哪裡去了？","向日葵阿姨轉過頭來了！"]},
 "自然":{place:"實驗花園",ch:"實",color:"#6d5ca8",guard:"機器人博士",
   story:"實驗花園的觀測儀沒電了，觀察和實驗能喚醒裡面的星星碎片！",
   segs:[["啟動觀測儀","每答對一題，儀器就亮一盞燈。"],["調配神奇藥水","配方要正確才不會冒煙。"],["機器人博士的考驗","守護者機器人博士開機了。"]],
   say:["觀測儀在閃燈……","藥水在冒泡泡！","機器人博士嗶嗶叫！"]},
 "社會":{place:"地圖小鎮",ch:"鎮",color:"#b0506f",guard:"鎮長貓",
   story:"小鎮的鐘樓指向碎片的方向，認識家鄉和台灣，就能找到路！",
   segs:[["找到小鎮的鐘樓","答對一題，就往鐘樓前進一條街。"],["幫郵差送信","每封信都要送到正確的地方。"],["鎮長貓的考驗","守護者鎮長貓要考考你。"]],
   say:["鐘樓在哪一邊呢？","郵差的信好多！","鎮長貓戴上眼鏡了！"]},
 "綜合":{place:"飛船核心",ch:"核",color:"#2f6690",guard:"飛船 AI",
   story:"最後的碎片在飛船核心，要把所有科目的本領一起用上，才能讓飛船起飛！",
   segs:[["接上能源線","每一題都可能是不同科目。"],["校正導航系統","導航需要各科知識。"],["飛船 AI 的終極考驗","守護者飛船 AI 出了最後一題。"]],
   say:["能源線在冒火花！","導航螢幕亮起來了！","飛船 AI 開始倒數！"]}
};
var worldView={screen:"map",place:""},worldPlay=null;
function worldSubs(g){return subjectsOf(g||plusGrade()).concat(["綜合"])}
function worldQPer(g){return (g||plusGrade())<=2?3:5}
/* 2026-12-23 拉開闖關和世界地圖：闖關有愛心、會失敗、每天重來；世界地圖是故事冒險，不扣愛心、不會失敗，
   答錯就「繞路」多答一題（每段最多繞 worldQPer 次），答對的題數湊滿才抵達。 */
function worldHearts(g){return 0}
function worldDetourQ(r){
  var isBoss=r.boss&&r.idx===r.qs.length-1;
  var cand=(drawQuestions(r.g,r.s,6,[2,4,6][r.k])||[]).filter(function(q){
    return q&&q.opts&&q.opts.length>=2&&!r.qs.some(function(x){return x.q===q.q})});
  if(!cand.length)return null;
  if(!isBoss)return cand[0];
  var hi=0;cand.forEach(function(q,i){if((q.diff||2)>(cand[hi].diff||2))hi=i});
  return cand[hi];
}
function worldGradeState(g){
  g=g||plusGrade();
  var p=plusState();
  if(!p.world||typeof p.world!=="object")p.world={};
  if(!p.world[g]){
    /* 第一次打開：用闖關進度換算一次，不讓孩子歸零 */
    var done={};
    worldSubs(g).forEach(function(s){
      var st=stageProgress[g+"-"+s],passed=0;
      if(st){var mm={};[st.best||{},st.stars||{}].forEach(function(o){Object.keys(o).forEach(function(k){if(o[k]>0)mm[k]=1})});passed=Object.keys(mm).length}
      if(passed)done[s]=Math.min(3,passed);
    });
    p.world[g]={done:done};
  }
  if(!p.world[g].done||typeof p.world[g].done!=="object")p.world[g].done={};
  return p.world[g];
}
function worldSegDone(s,g){return Math.min(3,Math.max(0,Math.round(Number(worldGradeState(g).done[s])||0)))}
function worldFragOf(d){return d>=3?4:d}
function worldFragments(g){
  return worldSubs(g).reduce(function(n,s){return n+worldFragOf(worldSegDone(s,g))},0);
}
function worldBadges(g){return worldSubs(g).filter(function(s){return worldSegDone(s,g)>=3}).length}
function worldUnlocked(s,g){
  var list=worldSubs(g),i=list.indexOf(s);
  if(i<=0)return true;
  if(s==="綜合")return list.slice(0,-1).filter(function(x){return worldSegDone(x,g)>=3}).length>=3;
  /* 前一個地點完成第 1 段就開放，不會卡在單一弱科 */
  return worldSegDone(list[i-1],g)>=1;
}
/* 舊版成就「收集碎片」沿用：回傳 stars 欄位給 plusMetrics */
function worldProgress(subject){
  var d=worldSegDone(subject);
  return{stars:worldFragOf(d),passed:d,unlockedStage:Math.min(3,d+1)};
}
function worldScrollTop(){
  var box=$("worldBox");
  if(box&&box.getBoundingClientRect().top<0)box.scrollIntoView({behavior:"smooth",block:"start"});
}
/* 下一個未完成且已開放的地點（從目前地點往後找，繞回開頭）；全完成回 "" */
function worldNextPlace(fromS,g){
  var list=worldSubs(g),i=list.indexOf(fromS);
  for(var k=1;k<=list.length;k++){
    var s=list[(i+k)%list.length];
    if(s!==fromS&&worldUnlocked(s,g)&&worldSegDone(s,g)<3)return s;
  }
  return "";
}
/* 「到下一階段」：帶去下一個未完成地點；全部完成就回地圖挑戰錯題魔王 */
function goWorldNext(fromS){
  var g=plusGrade(),next=worldNextPlace(fromS,g);
  if(next){worldView={screen:"place",place:next};renderWorldPlace(next);worldScrollTop();return}
  worldView={screen:"map",place:""};renderWorld();
  setTimeout(function(){
    var card=document.getElementById("bossMapCard");
    if(card)card.scrollIntoView({behavior:"smooth",block:"center"});
    else worldScrollTop();
  },80);
}
function worldNextBtnHTML(fromS,g){
  var next=worldNextPlace(fromS,g);
  if(!next)return '<button class="btn solid wd-go-btn" type="button" id="wdNextStage">👹 到下一階段：挑戰錯題魔王</button>';
  var M=WORLD_META[next],d=worldSegDone(next,g);
  return '<button class="btn solid wd-go-btn" type="button" id="wdNextStage">▶ 到下一階段：'
    +esc(M.place)+"・第 "+(d+1)+" 段</button>";
}
function worldPetHTML(mood){
  var pet=plusPet();
  return '<span class="wd-pet">'+petStageHTML(pet.id,mood||"idle",currentPetLevel())+"</span>";
}

/* 大富翁棋盤：起點→地點格（中間穿插碎片/休息格）→飛船終點，中央放飛船 */
function worldBoardHTML(list,g,next,frag,total,pct){
  var cells=[{kind:"start",label:"起點",sub:"出發！"}];
  list.forEach(function(s,i){
    cells.push({kind:"place",s:s});
    if(i<list.length-2)cells.push(i%2?{kind:"rest",label:"休息站",sub:"喘口氣"}:{kind:"frag",label:"碎片格",sub:"★ 收集"});
  });
  cells.push({kind:"goal",label:"飛船起飛",sub:frag>=total?"修好了！":"碎片 "+frag+" / "+total});
  /* 棋盤外圈位置（4x4 外圈共 12 格，超過就往內圈排） */
  var ring=[[1,1],[1,2],[1,3],[1,4],[2,4],[3,4],[4,4],[4,3],[4,2],[4,1],[3,1],[2,1],[2,2],[2,3],[3,3],[3,2]];
  var pet=plusPet();
  var html='<div class="wd-board" role="group" aria-label="大富翁世界地圖棋盤">'
    +'<div class="wd-center"><b>🚀 學院飛船</b><span>修復 '+pct+'%</span>'
    +'<div class="ship-meter"><i style="width:'+pct+'%"></i></div>'
    +'<span>★ 碎片 '+frag+' / '+total+'</span></div>';
  cells.forEach(function(c,i){
    var pos=ring[i%ring.length],style='grid-row:'+pos[0]+';grid-column:'+pos[1];
    if(c.kind!=="place"){
      html+='<div class="wd-cell '+c.kind+'" style="'+style+'"><span class="wd-cell-ic">'
        +(c.kind==="start"?"🏁":c.kind==="goal"?"🚀":c.kind==="frag"?"★":"☕")+'</span><b>'+esc(c.label)+'</b><small>'+esc(c.sub)+'</small>'
        +'<span class="wd-step">'+(i+1)+'</span></div>';
      return;
    }
    var s=c.s,M=WORLD_META[s],d=worldSegDone(s,g),u=worldUnlocked(s,g),idx=list.indexOf(s);
    var cls=d>=3?"done":!u?"locked":s===next?"next":"";
    var status=d>=3?"完成 ✓":!u?"🔒 未開放":d?"第 "+(d+1)+" 段":"出發 ▶";
    html+='<button type="button" class="wd-cell place '+cls+'" style="'+style+';--cell:'+M.color+'" data-world="'+esc(s)+'" aria-label="'+esc(M.place)+'，'+esc(status)+'">'
      +(s===next?'<span class="wd-token" aria-hidden="true">'+petStageHTML(pet.id,"happy",currentPetLevel())+'</span><span class="wd-tag">下一站</span>':"")
      +'<span class="wd-cell-ic" style="background:'+M.color+'">'+esc(M.ch)+'</span>'
      +'<b>'+esc(M.place)+'</b><small>'+esc(s==="綜合"?"各科混合":subjLabel(s,g))+'</small>'
      +'<span class="wd-segs">'+[0,1,2].map(function(k){return '<i class="'+(k<d?"done":"")+'"></i>'}).join("")+'</span>'
      +'<span class="wd-cell-status">'+esc(status)+'</span>'
      +'<span class="wd-step">'+(i+1)+'</span></button>';
  });
  return html+'</div>';
}
function renderWorld(){
  var box=$("worldBox");if(!box)return;
  /* 作答中或看結果時，別的地方要求重畫（例如報告更新）就先不動畫面 */
  if(worldView.screen==="play"||worldView.screen==="result")return;
  if(worldView.screen==="place"&&WORLD_META[worldView.place]&&worldSubs().indexOf(worldView.place)>=0){
    renderWorldPlace(worldView.place);return;
  }
  worldView={screen:"map",place:""};
  var g=plusGrade(),list=worldSubs(g),next="";
  list.forEach(function(s){if(!next&&worldUnlocked(s,g)&&worldSegDone(s,g)<3)next=s});
  var frag=worldFragments(g),total=list.length*4,badges=worldBadges(g);
  var pct=Math.min(100,Math.round(frag/total*100));
  var msg=frag>=total?"飛船修好了！每個地點都可以再去玩。"
    :pct>=60?"引擎亮起來了，再幾塊碎片就能起飛！"
    :pct>=30?"船身補好一部分，燈光恢復了。"
    :frag?"第一塊碎片裝上了，飛船有反應了！":"飛船還在等第一塊星星碎片。";
  box.innerHTML='<div class="world-ship"><div><h3>學院飛船修復 '+pct+'%</h3>'
    +"<p>"+esc(msg)+"</p>"
    +'<div class="ship-meter" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="學院飛船修復進度"><i style="width:'+pct+'%"></i></div></div>'
    +'<div class="ship-frag"><b>★ '+frag+'</b><span>碎片 / '+total+(badges?"・徽章 "+badges:"")+'</span></div></div>'
    +'<p class="world-tip">像大富翁一樣沿著棋盤格前進：怪獸棋子站在下一站，點地點格子進挑戰，每個地點 3 段故事冒險，最後一段有守護者大題。這裡不扣愛心、不會失敗，答錯只是要繞路多答一題；碎片收好就永久保存。</p>'
    +worldBoardHTML(list,g,next,frag,total,pct);
  box.querySelectorAll("[data-world]").forEach(function(b){
    b.onclick=function(){
      var s=b.dataset.world,i=list.indexOf(s);
      if(!worldUnlocked(s,g)){
        b.classList.remove("wd-shake");void b.offsetWidth;b.classList.add("wd-shake");
        toast(s==="綜合"?"再完成 3 個地點的 3 段冒險，飛船核心就會打開！"
          :"先完成「"+WORLD_META[list[i-1]].place+"」的第 1 段冒險就能來這裡！");
        return;
      }
      worldView={screen:"place",place:s};renderWorldPlace(s);worldScrollTop();
    };
  });
}
function renderWorldPlace(s){
  var box=$("worldBox"),M=WORLD_META[s],g=plusGrade(),d=worldSegDone(s,g),n=worldQPer(g),h=worldHearts(g);
  box.innerHTML='<button class="wd-back" type="button" id="wdBack">← 回地圖</button>'
    +'<h3 class="wd-title">'+esc(M.place)+'<small>'+esc(s==="綜合"?"各科混合":subjLabel(s,g))+"</small></h3>"
    +'<div class="wd-story">'+worldPetHTML(d>=3?"happy":"idle")+'<div class="wd-bubble">'
    +(d>=3?"<b>"+esc(M.place)+"的碎片都找到了！</b>想再玩一次也可以，重玩不會再給碎片。":esc(M.story))+"</div></div>"
    +'<div class="wd-trail">'+M.segs.map(function(sg,k){
      var cls=k<d?"done":k===d?"next":"locked";if(k===2)cls+=" boss";
      return '<div class="wd-seg '+cls+'"><span class="wd-n">'+(k<d?"✓":k+1)+"</span><span><b>"+esc(sg[0])+"</b><span>"
        +esc(sg[1])+(k===2?"最後一題是守護者大題。":"")+"・"+(k===2?"★ 碎片 ×2 ＋徽章":"★ 碎片 ×1")+"</span></span></div>";
    }).join("")+"</div>"
    +'<p class="wd-rule">每段 '+n+" 題"+(h?"，有 "+h+" 顆愛心，答錯扣一顆，用完就換一批題目重來":"，答錯不扣愛心，只要繞路多答一題（最多繞 "+n+" 次），看懂解析再繼續")+"。</p>"
    +(d>=3?worldNextBtnHTML(s,g):"")
    +'<button class="btn '+(d>=3?"ghost":"solid")+' wd-go-btn" type="button" id="wdGo"'+(d>=3?' style="margin-top:10px"':"")+'>'
    +esc(d>=3?"再玩一次第 3 段":"出發：第 "+(d+1)+" 段・"+M.segs[d][0])+"</button>";
  $("wdBack").onclick=function(){worldView={screen:"map",place:""};renderWorld();worldScrollTop()};
  if(d>=3)$("wdNextStage").onclick=function(){goWorldNext(s)};
  $("wdGo").onclick=function(){startWorldSeg(s,Math.min(d,2))};
}
function worldDraw(g,s,n,k){
  var stageNo=[2,4,6][k];
  var qs=(drawQuestions(g,s,n+(k===2?3:0),stageNo)||[]).filter(function(q){return q&&q.opts&&q.opts.length>=2});
  if(k===2&&qs.length>n){
    /* 守護者大題：挑最難的一題放最後 */
    var hi=0;qs.forEach(function(q,i){if((q.diff||2)>(qs[hi].diff||2))hi=i});
    var boss=qs.splice(hi,1)[0];qs=qs.slice(0,n-1);qs.push(boss);
  }
  return qs.slice(0,n);
}
function startWorldSeg(s,k){
  var g=plusGrade(),n=worldQPer(g);
  var qs=worldDraw(g,s,n,k);
  if(qs.length<n){toast("這個地點的題目準備中，先去別的地點吧");return}
  worldPlay={s:s,k:k,g:g,qs:qs,idx:0,hearts:worldHearts(g),maxHearts:worldHearts(g),marks:[],boss:k===2,timer:0};
  worldView={screen:"play",place:s};
  showWorldQ();worldScrollTop();
}
function worldHud(){
  var r=worldPlay;
  var hearts=r.maxHearts?'<span class="wd-hearts" aria-label="剩下 '+r.hearts+' 顆愛心">'
    +Array.apply(null,Array(r.maxHearts)).map(function(_,i){return '<span class="'+(i<r.hearts?"":"lost")+'">♥</span>'}).join("")+"</span>":"";
  var steps='<span class="wd-steps">'+r.qs.map(function(q,i){
    var c=r.marks[i]===true?"ok":r.marks[i]===false?"bad":i===r.idx?"cur":"";
    if(r.boss&&i===r.qs.length-1)c+=" bossdot";
    return '<i class="'+c+'">'+(r.marks[i]===true?"✓":"")+"</i>";
  }).join("")+"</span>";
  return {hearts:hearts,steps:steps};
}
function showWorldQ(){
  var r=worldPlay,q=r.qs[r.idx],M=WORLD_META[r.s],isBoss=r.boss&&r.idx===r.qs.length-1,hud=worldHud();
  var say=isBoss?"<b>"+esc(M.guard)+"：</b>「最後一題，答對我就把碎片交給你！」"
    :r.idx===0?esc(M.say[r.k]):esc(["我們走到一半了，加油！","再一點點就到了！","你好厲害，繼續前進！","前面有亮光！"][r.idx%4]);
  $("worldBox").innerHTML='<div class="wd-hud"><button class="wd-back" type="button" id="wdQuit">← 離開冒險</button>'+hud.hearts+"</div>"
    +'<div class="wd-hud"><b class="wd-ptitle">'+esc(M.place)+"・"+esc(M.segs[r.k][0])+"</b>"+hud.steps+"</div>"
    +'<div class="wd-story">'+worldPetHTML("idle")+'<div class="wd-bubble" id="wdSay">'+say+"</div></div>"
    +'<div class="wd-qcard'+(isBoss?" boss":"")+'"><span class="wd-qtag">'
    +esc(isBoss?"守護者大題":"第 "+(r.idx+1)+" / "+r.qs.length+" 題"+(r.s==="綜合"?"・"+subjLabel(normSubj(q.subj),r.g):""))+"</span>"
    +'<div class="qtext">'+esc(q.q)+"</div>"
    +'<div class="opts wd-opts">'+q.opts.map(function(o,i){
      return '<button type="button" class="opt" data-wopt="'+i+'"><span class="k">'+"ABCD"[i]+"</span><span>"+esc(o)+"</span></button>";
    }).join("")+"</div>"
    +'<div class="feedback" id="wdFb" role="status"></div>'
    +'<div class="qactions"><button class="btn solid hidden" type="button" id="wdCont">看懂了，繼續冒險</button></div></div>';
  $("wdQuit").onclick=function(){
    clearTimeout(r.timer);
    if(r.marks.length&&!confirm("現在離開，這一段要重新開始喔。確定離開嗎？"))return;
    worldPlay=null;worldView={screen:"place",place:r.s};renderWorld();worldScrollTop();
  };
  $("worldBox").querySelectorAll("[data-wopt]").forEach(function(b){
    b.onclick=function(){answerWorld(Number(b.dataset.wopt),b)};
  });
}
function answerWorld(i,btn){
  var r=worldPlay;if(!r||r.marks[r.idx]!==undefined)return;
  var q=r.qs[r.idx],right=i===q.ans;
  var bs=$("worldBox").querySelectorAll("[data-wopt]");
  bs.forEach(function(b){b.disabled=true});
  if(bs[q.ans])bs[q.ans].classList.add("right");
  r.marks[r.idx]=right;
  recordAnswer(q,right,"世界地圖",r.g);
  if(window.petReact)petReact(right);
  var fb=$("wdFb"),hud=worldHud();
  var hs=$("worldBox").querySelector(".wd-hearts"),st=$("worldBox").querySelector(".wd-steps");
  if(right){
    fb.className="feedback show good";
    fb.innerHTML="<span><b>答對了！</b>"+esc(q.ex||"")+"</span>";
    $("wdSay").textContent=["太棒了，前進一步！","答對了，路變亮了！","好厲害，繼續走！"][r.idx%3];
    if(st)st.outerHTML=hud.steps;
    r.timer=setTimeout(nextWorldQ,1100);
    return;
  }
  btn.classList.add("wrong");
  if(r.maxHearts)r.hearts--;
  var detour=false;
  if((r.detours||0)<worldQPer(r.g)){
    var extra=null;try{extra=worldDetourQ(r)}catch(e){}
    if(extra){r.qs.splice(r.idx+1,0,extra);r.detours=(r.detours||0)+1;detour=true}
  }
  hud=worldHud();
  if(hs)hs.outerHTML=hud.hearts;if(st)st.outerHTML=hud.steps;
  fb.className="feedback show bad";
  fb.innerHTML="<span><b>"+(r.maxHearts?"扣一顆愛心！":detour?"走錯路了，要繞一段路：多答一題！":"再想想！")+"正確答案是「"+esc(q.opts[q.ans])+"」。</b>"+esc(q.ex||"")+"</span>";
  var out=r.maxHearts&&r.hearts<=0;
  $("wdSay").textContent=out?"愛心用完了……我們換一批題目再試一次吧！"
    :r.maxHearts?"沒關係，看懂答案再繼續，還有 "+r.hearts+" 顆愛心！":detour?"沒關係，我們繞一小段路，多答一題就回到原路！":"沒關係，看懂答案再繼續！";
  var c=$("wdCont");
  c.textContent=out?"看結果":"看懂了，繼續冒險";
  c.classList.remove("hidden");
  c.onclick=function(){if(out)failWorld();else nextWorldQ()};
  c.focus();
}
function nextWorldQ(){
  var r=worldPlay;if(!r||worldView.screen!=="play")return;
  if(r.idx<r.qs.length-1){r.idx++;showWorldQ()}else winWorld();
}
function winWorld(){
  var r=worldPlay,M=WORLD_META[r.s],ws=worldGradeState(r.g);
  var first=worldSegDone(r.s,r.g)===r.k,gain=0,badge=false;
  var ok=r.marks.filter(function(x){return x}).length;
  if(first){
    ws.done[r.s]=r.k+1;gain=r.k===2?2:1;badge=r.k===2;
  }
  recordSession("世界地圖・"+M.place+"第 "+(r.k+1)+" 段",ok,r.qs.length);
  worldView={screen:"result",place:r.s};
  var box=$("worldBox");
  box.innerHTML='<div class="result wd-result">'+worldPetHTML("celebrate")
    +"<h3>"+esc(r.k===2?M.guard+"把碎片交給你了！":"第 "+(r.k+1)+" 段冒險完成！")+"</h3>"
    +"<p>答對 "+ok+" / "+r.qs.length+" 題"+(r.maxHearts?"，剩下 "+r.hearts+" 顆愛心":"")+(r.detours?"，繞了 "+r.detours+" 段路":"，一步都沒繞路")+"。</p>"
    +(gain?'<span class="wd-gain">★ 星星碎片 +'+gain+"</span>":'<span class="wd-gain">重玩不再給碎片，但一樣很棒！</span>')
    +(badge?'<div class="wd-badge-wrap"><span class="wd-badge" style="background:'+M.color+'">'+esc(M.ch)+"</span><b>得到「"+esc(M.place)+"徽章」</b></div>":"")
    +'<div class="qactions" style="justify-content:center">'
    +(worldSegDone(r.s,r.g)>=3
      ?'<button class="btn solid" type="button" id="wdNext">'+(worldNextPlace(r.s,r.g)
          ?"▶ 到下一階段："+esc(WORLD_META[worldNextPlace(r.s,r.g)].place)
          :"👹 到下一階段：挑戰錯題魔王")+"</button>"
      :'<button class="btn solid" type="button" id="wdNext">'+(r.k<2&&first?"繼續第 "+(r.k+2)+" 段":"回地圖看飛船")+"</button>")
    +'<button class="btn ghost" type="button" id="wdBackPlace">回'+esc(M.place)+"</button></div></div>";
  var s=r.s,k=r.k,placeDone=worldSegDone(s,r.g)>=3;
  $("wdNext").onclick=function(){
    if(placeDone)goWorldNext(s);
    else if(k<2&&first)startWorldSeg(s,k+1);
    else{worldView={screen:"map",place:""};renderWorld();worldScrollTop()}
  };
  $("wdBackPlace").onclick=function(){worldView={screen:"place",place:s};renderWorld();worldScrollTop()};
  worldPlay=null;
  /* 首次完成才給星星、金幣；重玩只給一點經驗 */
  if(window.award){
    if(first)award(r.k===2?20:10,r.k===2?10:5,r.k===2?3:1,"世界地圖・"+M.place);
    else award(5,0,0,"",true);
  }
  renderCerts();
}
function failWorld(){
  var r=worldPlay,M=WORLD_META[r.s],s=r.s,k=r.k;
  recordSession("世界地圖・"+M.place+"第 "+(k+1)+" 段（愛心用完）",r.marks.filter(function(x){return x}).length,r.qs.length);
  worldView={screen:"result",place:s};worldPlay=null;
  $("worldBox").innerHTML='<div class="result wd-result">'+worldPetHTML("idle")
    +"<h3>愛心用完了</h3><p>沒關係！剛剛看過的答案記起來，再挑戰一次會更順利。這一段會換一批題目。</p>"
    +'<div class="qactions" style="justify-content:center">'
    +'<button class="btn solid" type="button" id="wdRetry">再挑戰一次</button>'
    +'<button class="btn ghost" type="button" id="wdBackPlace">回'+esc(M.place)+"</button></div></div>";
  $("wdRetry").onclick=function(){startWorldSeg(s,k)};
  $("wdBackPlace").onclick=function(){worldView={screen:"place",place:s};renderWorld();worldScrollTop()};
}
function worldReset(){
  if(worldPlay)clearTimeout(worldPlay.timer);
  worldPlay=null;worldView={screen:"map",place:""};
}

/* ═══ 成就證書＋怪獸的信 ═══ */
function plusMetrics(){
  var r=reportData();
  var bestContest=0;
  (LS.contests||[]).forEach(function(c){bestContest=Math.max(bestContest,Number(c.pct)||0)});
  var fragments=worldFragments();
  return{streak:streakDays(),correct:r.correct,total:r.total,
    level:currentPetLevel(),stage:stageOf(currentPetLevel()),
    contests:(LS.contests||[]).length,bestContest:bestContest,
    teachFull:plusState().teach.full,fragments:fragments,
    shopOwned:plusState().shop.owned.length,
    subj:function(k){var st=LS.stats&&LS.stats[k];return st?st.correct:0},
    stageStars:typeof stageStarsTotal==="function"?stageStarsTotal():0,
    badges:typeof worldAllGrades==="function"?worldAllGrades("badge"):0,
    pets:(typeof petState!=="undefined"&&petState.roster)?Object.keys(petState.roster).length:1,
    acc:r.total>=100?Math.round(r.correct/r.total*100):0};
}
function milestones(){
  var m=plusMetrics(),pet=plusPet().name;
  return[
   {id:"streak3",title:"三天小勇士",desc:"連續練習 3 天",cur:m.streak,target:3,unit:"天",
    letter:"你連續三天都來陪我練習，我的觸角開心得一直晃。每天一點點，真的會變厲害！"},
   {id:"streak7",title:"一週學習王",desc:"連續練習 7 天",cur:m.streak,target:7,unit:"天",
    letter:"一整個星期都沒有放棄，你是我的學習王。下次累的時候，我會陪你慢慢來。"},
   {id:"correct50",title:"答對 50 題",desc:"累計答對 50 題",cur:m.correct,target:50,unit:"題",
    letter:"五十題答對了！我把每一題都記在星星口袋裡，口袋現在閃閃發亮。"},
   {id:"correct100",title:"百題小達人",desc:"累計答對 100 題",cur:m.correct,target:100,unit:"題",
    letter:"一百題！你解題的樣子像小小探險家，遇到難題也不怕，我要跟你學。"},
   {id:"correct300",title:"三百題大師",desc:"累計答對 300 題",cur:m.correct,target:300,unit:"題",
    letter:"三百題答對，這不是運氣，是你一天一天練出來的本事。學院的星星都為你亮起來。"},
   {id:"evo1",title:"怪獸第一次進化",desc:"讓怪獸進化到成長期",cur:m.stage,target:1,unit:"階段",
    letter:"我長大了！謝謝你陪我答題、餵我點心。新的星星徽章，是我們一起得到的。"},
   {id:"evo3",title:"閃亮進化",desc:"讓怪獸進化到閃亮期",cur:m.stage,target:3,unit:"階段",
    letter:"我長出小翅膀了！以後你飛向夢想的時候，我會在旁邊陪你飛。"},
   {id:"contest1",title:"競賽初體驗",desc:"完成 1 次競賽模擬",cur:m.contests,target:1,unit:"次",
    letter:"競賽題目很難，但你勇敢完成了。敢挑戰，就是很了不起的第一步。"},
   {id:"contest80",title:"競賽小高手",desc:"競賽模擬達到 80 分",cur:m.bestContest,target:80,unit:"分",
    letter:"八十分！你的腦袋轉得像飛船引擎一樣快。記得休息眼睛，我們還要一起走很遠。"},
   {id:"teach10",title:"小老師證書",desc:"在教怪獸完全教對 10 題",cur:m.teachFull,target:10,unit:"題",
    letter:"老師，你教我的時候好有耐心。能把答案講清楚，代表你真的懂了，我最喜歡上你的課。"},
   {id:"world10",title:"飛船修理員",desc:"收集 10 塊星星碎片",cur:m.fragments,target:10,unit:"塊",
    letter:"飛船的燈亮起來了！你收集的星星碎片，讓整個怪獸星球都暖暖的。"},
   {id:"shop3",title:"裝扮設計師",desc:"在星星商店買下 3 件配件",cur:m.shopOwned,target:3,unit:"件",
    letter:"你幫我挑的配件好好看。穿上它們，我覺得自己是全學院最有型的怪獸！"},
   {id:"streak14",title:"兩週不放棄",desc:"連續練習 14 天",cur:m.streak,target:14,unit:"天",
    letter:"兩個星期每天都見到你，這是我最期待的時光。你的堅持比任何魔法都厲害！"},
   {id:"streak30",title:"一個月的約定",desc:"連續練習 30 天",cur:m.streak,target:30,unit:"天",
    letter:"整整一個月！我們每天的小約定，變成了你的超能力。"},
   {id:"streak60",title:"六十天毅力星",desc:"連續練習 60 天",cur:m.streak,target:60,unit:"天",
    letter:"六十天了，你的毅力讓整個怪獸星球都在鼓掌。"},
   {id:"streak100",title:"百日傳說",desc:"連續練習 100 天",cur:m.streak,target:100,unit:"天",
    letter:"一百天！你已經是學院裡的傳說了，我好驕傲能當你的夥伴。"},
   {id:"correct10",title:"第一個十題",desc:"累計答對 10 題",cur:m.correct,target:10,unit:"題",
    letter:"十題答對了！這是我們冒險的第一步，接下來還有好多驚喜。"},
   {id:"correct20",title:"二十題起步",desc:"累計答對 20 題",cur:m.correct,target:20,unit:"題",
    letter:"二十題！你越答越順手，我也越來越有精神了。"},
   {id:"correct200",title:"兩百題探險家",desc:"累計答對 200 題",cur:m.correct,target:200,unit:"題",
    letter:"兩百題答對，你的知識背包越來越滿，走到哪裡都不怕。"},
   {id:"correct500",title:"五百題學者",desc:"累計答對 500 題",cur:m.correct,target:500,unit:"題",
    letter:"五百題！你像一本會走路的小百科，我每天都在跟你學。"},
   {id:"correct800",title:"八百題勇者",desc:"累計答對 800 題",cur:m.correct,target:800,unit:"題",
    letter:"八百題答對，難題遇到你都要投降了！"},
   {id:"correct1000",title:"千題英雄",desc:"累計答對 1000 題",cur:m.correct,target:1000,unit:"題",
    letter:"一千題！你是怪獸學院的千題英雄，名字要刻在星星牆上。"},
   {id:"correct1500",title:"一千五百題",desc:"累計答對 1500 題",cur:m.correct,target:1500,unit:"題",
    letter:"一千五百題，每一題都是你努力的腳印，排起來比銀河還長。"},
   {id:"correct2000",title:"兩千題博士",desc:"累計答對 2000 題",cur:m.correct,target:2000,unit:"題",
    letter:"兩千題！我要幫你戴上博士帽，你真的太厲害了。"},
   {id:"correct3000",title:"三千題宗師",desc:"累計答對 3000 題",cur:m.correct,target:3000,unit:"題",
    letter:"三千題答對，你已經是學院宗師，連守護者都來向你請教。"},
   {id:"total100",title:"練習一百次",desc:"累計作答 100 題",cur:m.total,target:100,unit:"題",
    letter:"不管答對答錯，你都認真想過一百次。認真本身就很了不起！"},
   {id:"total500",title:"練習五百次",desc:"累計作答 500 題",cur:m.total,target:500,unit:"題",
    letter:"五百次練習，你的大腦已經長出好多新的小路了。"},
   {id:"total1000",title:"練習一千次",desc:"累計作答 1000 題",cur:m.total,target:1000,unit:"題",
    letter:"一千次挑戰！錯了再試、試了又會，這就是學習的魔法。"},
   {id:"acc80",title:"神準小射手",desc:"作答滿 100 題，答對率達 80%",cur:m.acc,target:80,unit:"%",
    letter:"答得又多又準，你像神射手一樣，一箭一箭射中答案！"},
   {id:"lv5",title:"Lv.5 小夥伴",desc:"讓怪獸升到 Lv.5",cur:m.level,target:5,unit:"級",
    letter:"我升到 Lv.5 了！謝謝你每天陪我練功。"},
   {id:"lv10",title:"Lv.10 好搭檔",desc:"讓怪獸升到 Lv.10",cur:m.level,target:10,unit:"級",
    letter:"Lv.10！我們是最有默契的好搭檔。"},
   {id:"lv20",title:"Lv.20 強力組合",desc:"讓怪獸升到 Lv.20",cur:m.level,target:20,unit:"級",
    letter:"Lv.20，我感覺自己充滿力量，都是你給我的！"},
   {id:"lv30",title:"滿級守護者",desc:"讓怪獸升到 Lv.30 滿級",cur:m.level,target:30,unit:"級",
    letter:"我滿級了！從今以後我會一直守護你，也歡迎新夥伴加入我們。"},
   {id:"evo2",title:"第二次進化",desc:"讓怪獸進化到進化期",cur:m.stage,target:2,unit:"階段",
    letter:"我又進化了！身體變得更強壯，可以陪你去更遠的地方。"},
   {id:"evo4",title:"學院守護者",desc:"讓怪獸進化成學院守護者",cur:m.stage,target:4,unit:"階段",
    letter:"我戴上皇冠成為學院守護者了，這頂皇冠一半是你的。"},
   {id:"zh100",title:"國語小作家",desc:"國語累計答對 100 題",cur:m.subj('國語'),target:100,unit:"題",
    letter:"你認識好多字和詞，以後一定能寫出很棒的故事給我聽。"},
   {id:"math100",title:"數學小神算",desc:"數學累計答對 100 題",cur:m.subj('數學'),target:100,unit:"題",
    letter:"數字到了你手上就乖乖聽話，你是數學小神算！"},
   {id:"en100",title:"英文小達人",desc:"英文累計答對 100 題",cur:m.subj('英文'),target:100,unit:"題",
    letter:"Great job! 你的英文讓我也學會好多單字了。"},
   {id:"sci50",title:"自然小博士",desc:"自然累計答對 50 題",cur:m.subj('自然'),target:50,unit:"題",
    letter:"你對大自然好好奇，下次帶我去看看星星和小昆蟲吧！"},
   {id:"soc50",title:"社會小達人",desc:"社會累計答對 50 題",cur:m.subj('社會'),target:50,unit:"題",
    letter:"你知道好多地方和故事，跟你在一起像去環遊世界。"},
   {id:"life50",title:"生活觀察家",desc:"生活累計答對 50 題",cur:m.subj('生活'),target:50,unit:"題",
    letter:"你很會觀察身邊的小事，生活裡處處都是學問呢。"},
   {id:"stars9",title:"闖關九顆星",desc:"闖關收集 9 顆星",cur:m.stageStars,target:9,unit:"顆",
    letter:"九顆星星亮晶晶，闖關之路你越走越穩了。"},
   {id:"stars18",title:"闖關全星",desc:"闖關收集 18 顆星",cur:m.stageStars,target:18,unit:"顆",
    letter:"十八顆星全部收集！你是闖關大師。"},
   {id:"contest5",title:"競賽常客",desc:"完成 5 次競賽模擬",cur:m.contests,target:5,unit:"次",
    letter:"五次競賽，你越來越不怕大考場，真勇敢。"},
   {id:"contest100",title:"競賽滿分",desc:"競賽模擬拿到 100 分",cur:m.bestContest,target:100,unit:"分",
    letter:"滿分！我在旁邊跳了一百下慶祝！"},
   {id:"teach30",title:"金牌小老師",desc:"在教怪獸完全教對 30 題",cur:m.teachFull,target:30,unit:"題",
    letter:"金牌小老師，你教得好清楚，我全部都學會了。"},
   {id:"world3",title:"碎片收集者",desc:"收集 3 塊星星碎片",cur:m.fragments,target:3,unit:"塊",
    letter:"第一批星星碎片到手，飛船發出小小的嗡嗡聲。"},
   {id:"badge3",title:"地圖徽章三枚",desc:"在世界地圖得到 3 枚徽章",cur:m.badges,target:3,unit:"枚",
    letter:"三枚地圖徽章！你走過好多地方，故事越來越精彩。"},
   {id:"shop10",title:"時尚收藏家",desc:"在星星商店買下 10 件配件",cur:m.shopOwned,target:10,unit:"件",
    letter:"十件配件，我的衣櫥滿滿的，每天都能換新造型！"},
   {id:"pets2",title:"怪獸大家庭",desc:"領養第 2 隻怪獸",cur:m.pets,target:2,unit:"隻",
    letter:"我們有新家人了！我會好好照顧新來的小夥伴。"}
  ].map(function(x){
    x.unlocked=x.cur>=x.target;
    x.pet=pet;
    return x;
  });
}
function letterText(ms){
  var today=new Date();
  return "親愛的"+plusChildName()+"：\n\n"+ms.letter
    +"\n\n恭喜你達成「"+ms.title+"」："+ms.desc+"。我會一直陪你快樂學習，學習好快樂！\n\n愛你的"+ms.pet
    +"\n"+today.getFullYear()+" 年 "+(today.getMonth()+1)+" 月 "+today.getDate()+" 日";
}
function downloadBlob(blob,filename){
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download=filename;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href)},2000);
}
function downloadCertPNG(ms){
  var canvas=document.createElement("canvas");
  canvas.width=1600;canvas.height=1131;
  var x=canvas.getContext("2d");
  x.fillStyle="#fffdf4";x.fillRect(0,0,1600,1131);
  x.strokeStyle="#1f6f5f";x.lineWidth=18;x.strokeRect(48,48,1504,1035);
  x.strokeStyle="#f0b84a";x.lineWidth=6;x.strokeRect(86,86,1428,959);
  x.textAlign="center";x.fillStyle="#dd9a2e";
  x.font="900 72px 'Noto Sans TC',sans-serif";
  x.fillText("★ ★ ★",800,190);
  x.fillStyle="#1f6f5f";x.font="900 92px 'Noto Sans TC',sans-serif";
  x.fillText("怪獸學院成就證書",800,320);
  x.fillStyle="#24424a";x.font="700 54px 'Noto Sans TC',sans-serif";
  x.fillText("頒給 "+plusChildName(),800,455);
  x.fillStyle="#c85a32";x.font="900 84px 'Noto Sans TC',sans-serif";
  x.fillText(ms.title,800,600);
  x.fillStyle="#24424a";x.font="700 48px 'Noto Sans TC',sans-serif";
  x.fillText(ms.desc,800,700);
  x.font="500 42px 'Noto Sans TC',sans-serif";x.fillStyle="#3f626b";
  x.fillText("快樂學習，學習好快樂",800,810);
  var today=new Date();
  x.font="700 40px 'Noto Sans TC',sans-serif";x.fillStyle="#1f6f5f";
  x.fillText(ms.pet+" 與怪獸學院　"+today.getFullYear()+" 年 "+(today.getMonth()+1)+" 月 "+today.getDate()+" 日",800,945);
  if(canvas.toBlob){
    canvas.toBlob(function(blob){
      if(blob)downloadBlob(blob,"怪獸學院證書-"+ms.title+".png");
    },"image/png");
  }else{
    var a=document.createElement("a");
    a.href=canvas.toDataURL("image/png");
    a.download="怪獸學院證書-"+ms.title+".png";
    document.body.appendChild(a);a.click();a.remove();
  }
  toast("證書圖片已下載，可以傳給家人看！");
}
function downloadCertPrint(ms){
  var html="<!doctype html><html lang=\"zh-Hant\"><head><meta charset=\"utf-8\">"
    +"<title>怪獸學院成就證書</title><style>"
    +"@page{size:A4 landscape;margin:12mm}body{font-family:'Noto Sans TC',sans-serif;color:#24424a;margin:0}"
    +".cert{border:8px solid #1f6f5f;outline:3px solid #f0b84a;outline-offset:-22px;text-align:center;padding:64px 40px}"
    +"h1{color:#1f6f5f;font-size:44px}.stars{color:#dd9a2e;font-size:34px;letter-spacing:12px}"
    +".name{font-size:30px;font-weight:700}.title{color:#c85a32;font-size:42px;font-weight:900}"
    +".desc{font-size:24px}.letter{page-break-before:always;max-width:720px;margin:40px auto;font-size:20px;line-height:2;white-space:pre-wrap}"
    +"</style></head><body><div class=\"cert\"><div class=\"stars\">★★★</div>"
    +"<h1>怪獸學院成就證書</h1><p class=\"name\">頒給 "+esc(plusChildName())+"</p>"
    +"<p class=\"title\">"+esc(ms.title)+"</p><p class=\"desc\">"+esc(ms.desc)+"</p>"
    +"<p>快樂學習，學習好快樂</p><p>"+esc(ms.pet)+" 與怪獸學院</p></div>"
    +"<div class=\"letter\">"+esc(letterText(ms))+"</div><\/body><\/html>";
  downloadBlob(new Blob(["\ufeff"+html],{type:"text/html;charset=utf-8"}),
    "怪獸學院證書列印版-"+ms.title+".html");
  toast("列印版已下載，打開檔案就能用瀏覽器列印");
}
function renderCerts(){
  var box=$("certBox");if(!box)return;
  var list=milestones(),read=plusState().certs.read;
  var unlocked=list.filter(function(m){return m.unlocked}).length;
  box.innerHTML='<div class="plus-stats"><span class="plus-stat">已解鎖 '+unlocked+" / "+list.length
    +' 張證書</span><span class="plus-stat">怪獸的信 '+(list.filter(function(m){
      return m.unlocked&&read.indexOf(m.id)<0;
    }).length)+' 封未讀</span></div>'
    +(function(){
      /* 完成的成就收進「已完成」摺疊（新信排前面）；未完成依進度排前面 */
      var todo=list.filter(function(m){return !m.unlocked}).sort(function(a,b){return b.cur/b.target-a.cur/a.target});
      var fresh=list.filter(function(m){return m.unlocked&&read.indexOf(m.id)<0});
      var done=fresh.concat(list.filter(function(m){return m.unlocked&&read.indexOf(m.id)>=0}));
      return (done.length?'<details class="cert-done"'+(renderCerts.open?" open":"")+'><summary>已完成 '+done.length+' 個成就'+(fresh.length?'・<span class="cert-new">'+fresh.length+' 封新信</span>':"")+'（點開看證書和信）</summary><div class="cert-grid">'+done.map(card).join("")+"</div></details>":"")
        +(todo.length?'<div class="cert-grid">'+todo.map(card).join("")+"</div>":'<p class="plus-lead">全部成就都完成了，太厲害了！</p>');
    })();
  function card(m){
      var pct=Math.min(100,Math.round(m.cur/m.target*100));
      return '<div class="cert-card'+(m.unlocked?" unlocked":"")+'"><h4>'
        +(m.unlocked?"★ ":"")+esc(m.title)+"</h4><p>"+esc(m.desc)+"</p>"
        +'<div class="cert-progress" role="progressbar" aria-valuenow="'+pct
        +'" aria-valuemin="0" aria-valuemax="100" aria-label="'+esc(m.title)+'進度"><i style="width:'+pct+'%"></i></div>'
        +"<p>目前 "+Math.min(m.cur,m.target)+" / "+m.target+" "+esc(m.unit)
        +(m.unlocked?"・已解鎖":"")+"</p>"
        +(m.unlocked?'<div class="cert-actions">'
          +'<button class="btn solid" type="button" data-cert-png="'+m.id+'">下載證書圖片</button>'
          +'<button class="btn ghost" type="button" data-cert-print="'+m.id+'">下載列印版</button>'
          +'<button class="btn solid-o" type="button" data-letter-open="'+m.id+'">'
          +(read.indexOf(m.id)>=0?"再看怪獸的信":"打開怪獸的信")+"</button></div>"
          :"")
        +"</div>";
  }
  var dt=box.querySelector(".cert-done");if(dt)dt.addEventListener("toggle",function(){renderCerts.open=dt.open});
  function find(id){return list.filter(function(m){return m.id===id})[0]}
  box.querySelectorAll("[data-cert-png]").forEach(function(b){
    b.onclick=function(){downloadCertPNG(find(b.dataset.certPng))};
  });
  box.querySelectorAll("[data-cert-print]").forEach(function(b){
    b.onclick=function(){downloadCertPrint(find(b.dataset.certPrint))};
  });
  box.querySelectorAll("[data-letter-open]").forEach(function(b){
    b.onclick=function(){
      var ms=find(b.dataset.letterOpen);
      if(read.indexOf(ms.id)<0)read.push(ms.id);
      $("letterBox").innerHTML='<div class="letter-box"><h3>'+esc(ms.pet)+"寫給你的信</h3>"
        +'<div class="letter-body">'+esc(letterText(ms))+"</div>"
        +'<div class="qactions" style="margin-top:16px">'
        +'<button class="btn ghost" type="button" id="letterDownload">下載這封信</button></div></div>';
      $("letterDownload").onclick=function(){
        downloadBlob(new Blob(["\ufeff"+letterText(ms)],{type:"text/plain;charset=utf-8"}),
          "怪獸的信-"+ms.title+".txt");
      };
      renderCerts();
      $("letterBox").scrollIntoView({behavior:"smooth",block:"start"});
    };
  });
}

/* ═══ 弱點專練：家長指定科目單元，孩子端專練入口 ═══ */
function weakUnitKey(grade,subject){
  if(subject==="英文")return grade<=2?"英文啟蒙（校訂課程）":"英語";
  if(subject==="自然")return "自然科學";
  return subject;
}
function weakUnits(grade,subject){
  var units=GRADES[grade]&&GRADES[grade].units[weakUnitKey(grade,subject)];
  return units&&units.length?units:[subjLabel(subject,grade)+"複習"];
}
function fillWeakParentForm(force){
  var gradeSel=$("weakGrade");if(!gradeSel)return;
  if(!gradeSel.options.length){
    for(var g=1;g<=6;g++){
      var o=document.createElement("option");o.value=g;o.textContent=g+" 年級";
      gradeSel.appendChild(o);
    }
    gradeSel.value=plusGrade();
  }
  function fillSubjects(){
    var g=Number(gradeSel.value)||plusGrade(),sel=$("weakSubject"),old=sel.value;
    sel.innerHTML="";
    subjectsOf(g).forEach(function(s){
      var o=document.createElement("option");o.value=s;o.textContent=subjLabel(s,g);
      sel.appendChild(o);
    });
    if(subjectsOf(g).indexOf(old)>=0)sel.value=old;
    fillUnits();
  }
  function fillUnits(){
    var g=Number(gradeSel.value)||plusGrade(),sel=$("weakUnit"),old=sel.value;
    sel.innerHTML="";
    weakUnits(g,$("weakSubject").value).forEach(function(u){
      var o=document.createElement("option");o.value=u;o.textContent=u;
      sel.appendChild(o);
    });
    if(weakUnits(g,$("weakSubject").value).indexOf(old)>=0)sel.value=old;
  }
  if(!gradeSel.dataset.bound){
    gradeSel.dataset.bound="1";
    gradeSel.onchange=fillSubjects;
    $("weakSubject").onchange=fillUnits;
    $("weakAssignSave").onclick=function(){
      var assign={grade:Number(gradeSel.value)||plusGrade(),
        subject:$("weakSubject").value,unit:$("weakUnit").value,
        count:Number($("weakCount").value)||8,
        note:$("weakNote").value.trim().slice(0,60),
        active:true,assignedAt:Date.now(),done:0,correct:0,completedAt:0};
      plusState().weak=assign;
      renderWeakChild();renderWeakParentStatus();
      toast("已指定弱點專練，孩子端首頁會出現入口");
    };
    $("weakAssignClear").onclick=function(){
      plusState().weak=null;weakRun=null;
      $("weakPlay").classList.add("hidden");
      renderWeakChild();renderWeakParentStatus();
      toast("已取消弱點專練指定");
    };
  }
  var assign=plusState().weak;
  if(force&&assign){
    gradeSel.value=assign.grade;
    fillSubjects();
    $("weakSubject").value=assign.subject;fillUnits();
    $("weakUnit").value=assign.unit;
    $("weakCount").value=String(assign.count||8);
    $("weakNote").value=assign.note||"";
  }else if(force||!$("weakSubject").options.length){
    fillSubjects();
  }
  renderWeakParentStatus();
}
function renderWeakParentStatus(){
  var el=$("weakAssignStatus");if(!el)return;
  var a=plusState().weak;
  el.textContent=!a?"目前沒有指定弱點專練。"
    :a.active?"進行中："+a.grade+" 年級・"+subjLabel(a.subject,a.grade)+"・"+a.unit
      +"・"+a.count+" 題。孩子端已出現專練入口。"
    :"已完成："+a.grade+" 年級・"+subjLabel(a.subject,a.grade)+"・"+a.unit
      +"，答對 "+a.correct+" / "+a.count+" 題。可以再指定新的單元。";
}
var weakRun=null;
function renderWeakChild(){
  var panel=$("weakAssignPanel"),box=$("weakAssignSummary");
  if(!panel||!box)return;
  var a=plusState().weak;
  if(!a){panel.classList.add("hidden");box.innerHTML="";return}
  panel.classList.remove("hidden");
  box.innerHTML='<div class="weak-banner"><div>'
    +'<span class="weak-note-chip">家長指定</span><span class="weak-note-chip">弱點專練</span>'
    +"<h3>"+a.grade+" 年級・"+esc(subjLabel(a.subject,a.grade))+"・"+esc(a.unit)+"</h3>"
    +"<p>"+(a.active
      ?"這一單元專練 "+a.count+" 題，題目會優先挑和單元相關的內容。慢慢想，答錯有解析，錯題也會進錯題本。"
      :"這一單元專練完成了，答對 "+a.correct+" / "+a.count+" 題。可以再練一次，或等家長指定下一個單元。")
    +(a.note?"<br>家長的話：「"+esc(a.note)+"」":"")+"</p></div>"
    +'<button class="btn solid-o" type="button" id="weakStart">'
    +(a.active?"開始弱點專練":"再練一次")+"</button></div>";
  $("weakStart").onclick=startWeakAssign;
}
function weakQuestionScore(q,assign){
  var text=(q.q||"")+" "+(q.ex||"");
  var score=0;
  if(assign.subject==="數學"&&typeof unitOfMathText==="function"){
    try{
      var unit=unitOfMathText(q.q);
      if(unit&&assign.unit.indexOf(unit)>=0)score+=5;
    }catch(e){}
  }
  assign.unit.split(/[、，,與和及／/・：:（）()\s]+/).forEach(function(token){
    token=token.trim();
    if(token.length>=2&&text.indexOf(token)>=0)score+=2;
  });
  ["分數","小數","乘法","除法","面積","周長","注音","成語","閱讀","電路","月亮","磁鐵",
   "單字","句型","地圖","歷史","地理","時間","金錢","形狀"].forEach(function(k){
    if(assign.unit.indexOf(k)>=0&&text.indexOf(k)>=0)score+=3;
  });
  return score;
}
function startWeakAssign(){
  var a=plusState().weak;if(!a)return;
  if(a.grade!==plusGrade())syncAllGrades(a.grade);
  var pool=drawQuestions(a.grade,a.subject,Math.max(a.count*3,a.count),3)
    .filter(function(q){return q&&q.opts&&q.opts.length>=2});
  pool.sort(function(x,y){return weakQuestionScore(y,a)-weakQuestionScore(x,a)});
  var qs=pool.slice(0,a.count);
  if(qs.length<a.count){
    qs=qs.concat(drawQuestions(a.grade,a.subject,a.count-qs.length,2));
  }
  weakRun={qs:qs.slice(0,a.count),idx:0,correct:0,answered:false,assign:a};
  $("weakPlay").classList.remove("hidden");
  showWeakQuestion();
  $("weakPlay").scrollIntoView({behavior:"smooth",block:"start"});
}
function showWeakQuestion(){
  var run=weakRun,a=run.assign,q=run.qs[run.idx];
  run.answered=false;
  $("weakPlay").innerHTML='<p class="type-note">弱點專練・'+a.grade+" 年級・"
    +esc(subjLabel(a.subject,a.grade))+"・"+esc(a.unit)
    +"・第 "+(run.idx+1)+" / "+run.qs.length+" 題・已答對 "+run.correct+" 題</p>"
    +'<div class="bar"><i id="weakBar"></i></div>'
    +'<div class="qtext">'+esc(q.q)+"</div>"
    +'<div class="opts" id="weakOpts">'
    +q.opts.map(function(opt,i){
      return '<button type="button" class="opt" data-weak-opt="'+i+'"><span class="k">'
        +"ABCD"[i]+"</span><span>"+esc(opt)+"</span></button>";
    }).join("")+"</div>"
    +'<div class="feedback" id="weakFeedback" role="status"></div>'
    +'<div class="qactions"><button class="btn solid hidden" type="button" id="weakNext">下一題</button>'
    +'<button class="btn ghost" type="button" id="weakQuit">先離開專練</button></div>';
  setBar("weakBar",run.idx/run.qs.length);
  $("weakPlay").querySelectorAll("[data-weak-opt]").forEach(function(b){
    b.onclick=function(){answerWeak(Number(b.dataset.weakOpt),b)};
  });
  $("weakQuit").onclick=function(){
    weakRun=null;$("weakPlay").classList.add("hidden");
    toast("弱點專練先停在這裡，隨時可以回來");
  };
}
function answerWeak(i,btn){
  var run=weakRun;if(!run||run.answered)return;
  run.answered=true;
  var a=run.assign,q=run.qs[run.idx],right=i===q.ans;
  if(right)run.correct++;
  var opts=$("weakPlay").querySelectorAll(".opt");
  opts.forEach(function(o){o.disabled=true});
  opts[q.ans].classList.add("right");
  if(!right)btn.classList.add("wrong");
  if(window.petReact)petReact(right);
  var fb=$("weakFeedback");
  fb.className="feedback show "+(right?"good":"bad");
  fb.innerHTML="<span>"+(right?"<b>答對了，這一單元越來越熟了！</b> "
    :"<b>差一點！正確答案是「"+esc(q.opts[q.ans])+"」。</b> ")+esc(q.ex)+"</span>";
  recordAnswer(q,right,"弱點專練",a.grade,{
    given:q.opts[i],correct:q.opts[q.ans],unit:a.unit});
  setBar("weakBar",(run.idx+1)/run.qs.length);
  var next=$("weakNext");
  next.textContent=run.idx===run.qs.length-1?"看專練成績":"下一題";
  next.classList.remove("hidden");
  next.onclick=function(){
    if(run.idx<run.qs.length-1){run.idx++;showWeakQuestion()}
    else finishWeakAssign();
  };
  next.focus();
}
function finishWeakAssign(){
  var run=weakRun,a=plusState().weak;
  if(a){
    a.done=run.qs.length;a.correct=run.correct;
    a.active=false;a.completedAt=Date.now();
  }
  var ratio=run.qs.length?run.correct/run.qs.length:0;
  var stars=ratio>=0.9?2:ratio>=0.6?1:0;
  if(window.award)award(15,5,stars,"弱點專練完成");
  $("weakPlay").innerHTML='<div class="result"><h3>弱點專練完成！</h3>'
    +"<p>"+esc(a?a.unit:"")+"：答對 "+run.correct+" / "+run.qs.length+" 題。</p>"
    +"<p>"+(ratio>=0.9?"這一單元已經很熟了，太厲害！"
      :ratio>=0.6?"進步很多，錯題隔天再複習一次會更牢。"
      :"沒關係，錯題已經收進錯題本，慢慢練就會進步。")+"</p>"
    +'<div class="qactions" style="justify-content:center">'
    +'<button class="btn solid" type="button" id="weakAgain">再練一次</button>'
    +'<a class="btn ghost" href="#wrongbook">看錯題本</a></div></div>';
  weakRun=null;
  renderWeakChild();renderWeakParentStatus();renderCerts();renderShop();
  $("weakAgain").onclick=startWeakAssign;
}

/* ═══ 併入既有流程：年級同步／獎勵／報告／進度碼 ═══ */
function plusRender(){
  renderTeachSetup();renderWorld();renderShop();renderCerts();
  renderWeakChild();renderWeakParentStatus();
}
var _plusSyncAllGrades=syncAllGrades;
syncAllGrades=function(g){
  _plusSyncAllGrades(g);
  teachRun=null;worldReset();
  var tp=$("teachPlay");
  if(tp&&!tp.classList.contains("hidden")){
    tp.classList.add("hidden");$("teachSetup").classList.remove("hidden");
  }
  plusRender();
};
var _plusAward=window.award;
window.award=function(xp,coins,stars,label,quiet){
  _plusAward(xp,coins,stars,label,quiet);
  renderShop();renderCerts();
};
var _plusRenderParentReport=renderParentReport;
renderParentReport=function(){
  _plusRenderParentReport();
  renderWorld();renderCerts();renderWeakParentStatus();
};
function sanitizePlus(data){
  var p=plusDefault(),src=(data&&data.plus)||{};
  if(src.shop){
    p.shop.owned=(Array.isArray(src.shop.owned)?src.shop.owned:[])
      .filter(function(id){return !!shopItem(id)});
    ["head","face","body","fun","pal","fest"].forEach(function(slot){
      var id=src.shop.equipped&&src.shop.equipped[slot];
      var it=shopItem(id);
      p.shop.equipped[slot]=(it&&it.slot===slot&&p.shop.owned.indexOf(id)>=0)?id:"";
    });
  }
  if(src.teach){
    ["plays","points","total","full","best"].forEach(function(k){
      p.teach[k]=Math.max(0,Math.round(Number(src.teach[k])||0));
    });
  }
  if(src.certs&&Array.isArray(src.certs.read)){
    p.certs.read=src.certs.read.filter(function(id){
      return milestones().some(function(m){return m.id===id});
    }).slice(0,80);
  }
  if(src.weak&&typeof src.weak==="object"){
    var g=Math.min(6,Math.max(1,Math.round(Number(src.weak.grade)||3)));
    var subj=subjectsOf(g).indexOf(src.weak.subject)>=0?src.weak.subject:subjectsOf(g)[0];
    var units=weakUnits(g,subj);
    p.weak={grade:g,subject:subj,
      unit:units.indexOf(src.weak.unit)>=0?src.weak.unit:units[0],
      count:[5,8,10,12].indexOf(Number(src.weak.count))>=0?Number(src.weak.count):8,
      note:String(src.weak.note||"").slice(0,60),
      active:src.weak.active!==false,
      assignedAt:Math.max(0,Number(src.weak.assignedAt)||0),
      done:Math.max(0,Math.round(Number(src.weak.done)||0)),
      correct:Math.max(0,Math.round(Number(src.weak.correct)||0)),
      completedAt:Math.max(0,Number(src.weak.completedAt)||0)};
  }
  if(src.world&&typeof src.world==="object"){
    p.world={};
    Object.keys(src.world).forEach(function(g){
      var gi=Math.round(Number(g));
      if(!(gi>=1&&gi<=6)||!src.world[g]||typeof src.world[g].done!=="object"||!src.world[g].done)return;
      var done={};
      subjectsOf(gi).concat(["綜合"]).forEach(function(s){
        var d=Math.min(3,Math.max(0,Math.round(Number(src.world[g].done[s])||0)));
        if(d)done[s]=d;
      });
      p.world[gi]={done:done};
    });
  }
  LS.plus=p;
}
var _plusEncodeProgress=encodeProgress;
encodeProgress=function(){
  var data=decodeProgress(_plusEncodeProgress());
  data.plus=plusState();
  return encodeRawProgress(data);
};
var _plusRestoreProgress=restoreProgress;
restoreProgress=function(code){
  var data=null;
  try{data=decodeProgress(code)}catch(e){}
  _plusRestoreProgress(code);
  sanitizePlus(data);
  teachRun=null;weakRun=null;worldReset();
  $("teachPlay").classList.add("hidden");
  $("teachSetup").classList.remove("hidden");
  $("weakPlay").classList.add("hidden");
  fillWeakParentForm(true);
  refreshPetArt();
  plusRender();
};
$("gateStart").addEventListener("click",function(){plusRender()});
fillWeakParentForm(true);
plusRender();
