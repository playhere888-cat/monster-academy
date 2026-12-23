"use strict";
/* ═══════════ 小寵物養成：選年級＋小名＋自選寵物 ═══════════ */
var PET_PLANETS=[{id:"gulu",name:"咕嚕星球"},{id:"bobo",name:"啵啵星球",launch:"2027-01-01"}];
var PETS=[
 {id:"coral",planet:"gulu",name:"姊姊",trait:"學院原型・姊姊親手畫的",alt:"珊瑚紅條紋觸角、奶油粉圓胖身體、大眼睛小尖牙的怪獸姊姊插畫",
  desc:"姊姊是怪獸學院的原型，是姊姊親手畫的。珊瑚紅觸角會輕輕晃，她最喜歡陪小朋友讀課文、背單字、算數學，累了就點點她，她會張開小尖牙幫你加油。"},
 {id:"tri",planet:"gulu",name:"三三",trait:"三隻眼睛看得清",alt:"矮胖圓身、三隻大眼睛、雙觸角圓球的怪獸三三插畫",
  desc:"三三矮矮胖胖，頭上兩根觸角、三隻眼睛一起看，題目再小字都看得清清楚楚。牠個性穩重，最會陪你檢查答案、找錯字。"},
 {id:"quad",planet:"gulu",name:"阿手",trait:"四隻手超忙碌",alt:"瘦高身體、四隻手臂、頭頂綠色小尖髮的怪獸阿手插畫",
  desc:"阿手瘦瘦高高，長了四隻手，一次可以翻字卡、寫算式、指重點。牠動作快又熱心，速算和計時挑戰找牠準沒錯。"},
 {id:"mouth",planet:"gulu",name:"圓嘴",trait:"大嘴巴愛朗讀",alt:"圓滾滾身體、超大嘴巴滿口小牙、眼睛長在眼柄上的怪獸圓嘴插畫",
  desc:"圓嘴圓滾滾的，嘴巴大得可以一口唸完一整課課文。牠最愛大聲朗讀和背單字，跟著牠唸，記得特別牢。"},
 {id:"cyclops",planet:"gulu",name:"阿獨",trait:"一隻大眼最專心",alt:"長長身體、只有一隻超大眼睛、頭頂捲捲觸角的怪獸阿獨插畫",
  desc:"阿獨身體長長的，只有一隻超大的眼睛，專心起來誰都比不上。牠會陪你盯著一題慢慢想，想通了再往下一題。"},
 {id:"dotty",planet:"gulu",name:"點點",trait:"小隻長尾巴",alt:"小小身體、滿身彩色圓斑點、雙觸角加長長捲尾巴的怪獸點點插畫",
  desc:"點點是家族裡最小隻的，滿身彩色斑點，還有一條長長的捲尾巴。牠好奇又活潑，最喜歡陪你探索自然和社會的新知識。"},
 {id:"bobo",planet:"bobo",name:"泡泡",trait:"泡泡耳朵咕嚕咕嚕",alt:"圓圓身體、泡泡耳朵的怪獸泡泡插畫",
  desc:"泡泡來自啵啵星球，耳朵像兩顆大泡泡，開心時會啵啵響。牠最會陪你把難題拆成小泡泡，一顆一顆慢慢解。"},
 {id:"sprout",planet:"bobo",name:"芽芽",trait:"頭頂小芽天天長大",alt:"梨形身體、頭頂綠色小芽的怪獸芽芽插畫",
  desc:"芽芽頭頂長著小芽，每天學一點就長大一點。牠最喜歡自然和生活課，陪你觀察植物、天氣和身邊的小變化。"},
 {id:"cloudy",planet:"bobo",name:"雲雲",trait:"軟綿綿雲朵身體",alt:"雲朵形身體、小翅膀的怪獸雲雲插畫",
  desc:"雲雲身體像一朵雲，軟軟的、慢慢的。牠陪你讀課文和造句，想法像雲一樣越飄越豐富。"},
 {id:"glint",planet:"bobo",name:"亮亮",trait:"星星觸角會發亮",alt:"星星觸角、深藍身體的怪獸亮亮插畫",
  desc:"亮亮的觸角是小星星，想通題目時會亮起來。牠最愛數學和挑戰，陪你在黑夜裡找到答案的光。"},
 {id:"wavy",planet:"bobo",name:"波波",trait:"波浪尾巴游來游去",alt:"波浪身體、魚尾巴的怪獸波波插畫",
  desc:"波波有波浪花紋和魚尾巴，像在知識海裡游泳。牠陪你背英文單字，一波一波記得牢。"},
 {id:"candy",planet:"bobo",name:"糖糖",trait:"糖果角甜甜的",alt:"糖果螺旋角、粉紅身體的怪獸糖糖插畫",
  desc:"糖糖頭上有糖果螺旋角，個性甜甜的。牠最會陪你練國語生字和造詞，寫對了就給你大大的鼓勵。"}
];

/* ── 怪獸家族：依兒童手繪原型重繪的 SVG（側面站姿、條紋觸角、背鱗、
   大圓眼、小尖牙紅舌、圓斑點、綠色小手臂與長尾），6 款觸角配色 ──
   mood: idle 待機眨眼輕跳 · happy 答對開心 · cheer 挑戰加油揮手
         eat 餵點心吃東西 · celebrate 升級慶祝 · oops 答錯溫柔鼓勵 */
var PET_ART={
 coral:{horn:"#d98a76",body:"#f7e6d6",spotA:"#5d8a96",spotB:"#8fb08a",spotC:"#d8c9a8",scale:"#b9c97e",scale2:"#cdd894",limb:"#7fae7d"},
 lake:{horn:"#6d9db0",body:"#e8efe9",spotA:"#d98a76",spotB:"#cdb26a",spotC:"#a8c3b8",scale:"#a9c48a",scale2:"#bfd2a0",limb:"#7fae8f"},
 mustard:{horn:"#d3ac5c",body:"#f7ecd4",spotA:"#6d9db0",spotB:"#d98a76",spotC:"#b9c97e",scale:"#9fb873",scale2:"#b5cc8d",limb:"#86ac72"},
 lavender:{horn:"#a79ac4",body:"#f0e9ef",spotA:"#7fb0a5",spotB:"#d9a0a8",spotC:"#d8c9a8",scale:"#b3c48e",scale2:"#c7d6a6",limb:"#84ad84"},
 mint:{horn:"#84bfa5",body:"#e9f2e2",spotA:"#d98a76",spotB:"#6d9db0",spotC:"#e0cf9f",scale:"#c4cf7f",scale2:"#d6de9c",limb:"#74a87e"},
 sky:{horn:"#8fb6cf",body:"#e9f0f2",spotA:"#a79ac4",spotB:"#8fb08a",spotC:"#e3cdb2",scale:"#aec98d",scale2:"#c2d8a4",limb:"#7fae8f"}
};
function petSVG(id,mood){
  if(id!=="coral")return petSVGAlt(id,mood);
  var __uid=++__petUid;
  var c=PET_ART[id]||PET_ART.coral;
  var INK="#3a3630";
  var O=' stroke="'+INK+'" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round"';
  var o2=' stroke="'+INK+'" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"';
  var scales=[[84,42,14],[108,36,15],[132,38,15],[153,48,14],[168,66,13],[177,90,13],[179,114,12],[175,137,11]]
    .map(function(sc,i){
      return '<circle cx="'+sc[0]+'" cy="'+sc[1]+'" r="'+sc[2]+'" fill="'+(i%2?c.scale2:c.scale)+'"'+O+'/>';
    }).join("");
  var spots='<ellipse cx="147" cy="72" rx="14" ry="19" transform="rotate(18 147 72)" fill="'+c.spotA+'"'+o2+'/>'
    +'<circle cx="106" cy="66" r="8" fill="'+c.spotA+'"'+o2+'/>'
    +'<circle cx="118" cy="94" r="12" fill="'+c.spotB+'"'+o2+'/>'
    +'<circle cx="146" cy="122" r="19" fill="'+c.spotC+'"'+o2+'/>'
    +'<circle cx="92" cy="132" r="13" fill="'+c.spotA+'"'+o2+'/>'
    +'<circle cx="134" cy="164" r="16" fill="'+c.spotB+'"'+o2+'/>'
    +'<circle cx="66" cy="164" r="11" fill="'+c.spotA+'"'+o2+'/>'
    +'<circle cx="160" cy="150" r="6" fill="'+c.spotA+'"'+o2+'/>'
    +'<circle cx="84" cy="112" r="5" fill="'+c.spotB+'"'+o2+'/>'
    +'<circle cx="124" cy="146" r="5" fill="'+c.spotC+'"'+o2+'/>';
  var face='<g class="eyes-open"><circle cx="84" cy="86" r="17.5" fill="#fffaf0"'+O+'/>'
    +'<circle cx="88" cy="88" r="7.5" fill="'+INK+'"/><circle cx="91" cy="84" r="2.4" fill="#fffaf0"/></g>'
    +'<path class="eyes-happy" d="M67 90 Q84 73 101 90" stroke="'+INK+'" stroke-width="5.5" fill="none" stroke-linecap="round"/>'
    +'<path class="brows-cheer" d="M65 63 L101 71" stroke="'+INK+'" stroke-width="5" fill="none" stroke-linecap="round"/>'
    +'<path class="brows-oops" d="M65 71 L101 61" stroke="'+INK+'" stroke-width="5" fill="none" stroke-linecap="round"/>'
    +'<ellipse cx="60" cy="104" rx="8" ry="5" fill="#e8a294" opacity=".55"/>'
    +'<g class="mouth-idle"><path d="M42 106 Q68 100 84 113 Q80 133 58 138 Q42 134 40 120 Z" fill="#8a5a4a"'+O+'/>'
    +'<path d="M50 107 L58 108 L54 118 Z M64 106 L72 108 L68 118 Z" fill="#fffaf0" stroke="'+INK+'" stroke-width="2.5" stroke-linejoin="round"/>'
    +'<path d="M46 132 Q62 126 76 130 Q68 140 54 139 Q46 138 46 132 Z" fill="#d97b6c"/></g>'
    +'<g class="mouth-open"><path d="M38 102 Q70 94 88 110 Q86 138 60 144 Q40 140 37 122 Z" fill="#8a5a4a"'+O+'/>'
    +'<path d="M46 104 L55 104 L50 115 Z M61 102 L70 103 L65 114 Z M75 105 L83 108 L77 117 Z" fill="#fffaf0" stroke="'+INK+'" stroke-width="2.5" stroke-linejoin="round"/>'
    +'<ellipse cx="60" cy="136" rx="15" ry="7" transform="rotate(-8 60 136)" fill="#d97b6c" stroke="'+INK+'" stroke-width="3"/></g>'
    +'<g class="mouth-eat"><ellipse cx="52" cy="120" rx="9" ry="11" fill="#8a5a4a"'+o2+'/>'
    +'<ellipse cx="52" cy="125" rx="5" ry="3.4" fill="#d97b6c"/></g>'
    +'<ellipse class="mouth-oops" cx="54" cy="122" rx="7" ry="9" fill="none" stroke="'+INK+'" stroke-width="4.5"/>';
  var snack='<g class="snack"><circle cx="29" cy="122" r="15" fill="#d9a86c" stroke="'+INK+'" stroke-width="4"/>'
    +'<circle cx="24" cy="117" r="2.8" fill="#8a5a3b"/><circle cx="34" cy="114" r="2.4" fill="#8a5a3b"/>'
    +'<circle cx="35" cy="128" r="2.8" fill="#8a5a3b"/><circle cx="25" cy="130" r="2.4" fill="#8a5a3b"/>'
    +'<circle cx="20" cy="144" r="2.8" fill="#c79a52"/><circle cx="44" cy="146" r="2.4" fill="#c79a52"/></g>';
  var sparkles='<g class="sparkles" fill="#d9b06c">'
    +'<path d="M24 52 L27 62 L37 65 L27 68 L24 78 L21 68 L11 65 L21 62 Z"/>'
    +'<path d="M192 34 L195 43 L204 46 L195 49 L192 58 L189 49 L180 46 L189 43 Z"/>'
    +'<path d="M198 98 L200 106 L208 108 L200 110 L198 118 L196 110 L188 108 L196 106 Z"/>'
    +'<circle cx="36" cy="92" r="3.2"/><circle cx="186" cy="76" r="2.8"/></g>';
  return '<span class="pet-art" data-mood="'+(mood||"idle")+'" aria-hidden="true">'
    +'<svg viewBox="0 0 214 226" focusable="false">'
    +'<defs><filter id="crayonWobble'+__uid+'" x="-6%" y="-6%" width="112%" height="112%">'
    +'<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="7" result="n"/>'
    +'<feDisplacementMap in="SourceGraphic" in2="n" scale="3"/></filter></defs>'
    +'<ellipse cx="106" cy="219" rx="62" ry="8" fill="#d9dcc4" opacity=".75"/>'
    +'<g filter="url(#crayonWobble'+__uid+')">'
    +'<g class="tail"><path d="M160 148 C188 156 198 188 190 210 Q186 219 177 212 C164 198 157 174 152 158 Z" fill="'+c.limb+'"'+O+'/></g>'
    +scales
    +'<path d="M68 182 L66 200 Q52 200 49 209 Q48 216 58 216 L88 216 Q94 216 92 207 L90 184 Z" fill="'+c.limb+'"'+O+'/>'
    +'<path d="M126 186 L124 202 Q110 202 107 211 Q106 218 116 218 L146 218 Q152 218 150 209 L148 186 Z" fill="'+c.limb+'"'+O+'/>'
    +'<path d="M56 209 L64 209 M114 211 L122 211" stroke="'+INK+'" stroke-width="3.5" stroke-linecap="round"/>'
    +'<path d="M54 80 Q50 54 84 45 Q138 35 161 65 Q178 90 173 130 Q169 171 139 186 Q97 199 67 185 Q40 172 41 140 Q42 120 55 109 Q42 97 54 80 Z" fill="'+c.body+'"'+O+'/>'
    +spots
    +'<g class="ear"><path d="M66 60 L36 15 Q32 7 41 10 L80 38 Q87 53 74 61 Z" fill="'+c.horn+'"'+O+'/>'
    +'<path d="M50 22 L64 32 M44 35 L60 46" stroke="'+INK+'" stroke-width="5" stroke-linecap="round"/></g>'
    +face
    +'<g class="arm arm-l"><path d="M128 128 Q104 122 84 134 Q76 140 82 148 Q104 156 128 146 Q136 136 128 128 Z" fill="'+c.limb+'"'+O+'/>'
    +'<path d="M84 140 L74 146 M88 147 L80 154" stroke="'+INK+'" stroke-width="4" stroke-linecap="round"/></g>'
    +snack
    +'</g>'+sparkles
    +'</svg></span>';
}

/* ── 怪獸家族新成員：五隻不同體型（矮胖三眼／瘦高四手／圓滾大嘴／
   長身獨眼／小隻長尾），與原型同一手繪蠟筆風、護眼低飽和配色 ── */
function petSVGAlt(id,mood){
  var INK="#3a3630";
  var O=' stroke="'+INK+'" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round"';
  var o2=' stroke="'+INK+'" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"';
  function eyes(list){
    var open=list.map(function(e){
      return '<circle cx="'+e[0]+'" cy="'+e[1]+'" r="'+e[2]+'" fill="#fffaf0"'+O+'/>'
        +'<circle cx="'+(e[0]+(e[3]||0))+'" cy="'+(e[1]+(e[4]||0))+'" r="'+Math.max(3.5,e[2]*0.42)+'" fill="'+INK+'"/>'
        +'<circle cx="'+(e[0]+(e[3]||0)+e[2]*0.16)+'" cy="'+(e[1]+(e[4]||0)-e[2]*0.18)+'" r="'+Math.max(1.6,e[2]*0.15)+'" fill="#fffaf0"/>';
    }).join("");
    var happy=list.map(function(e){
      return '<path d="M'+(e[0]-e[2]*0.85)+' '+(e[1]+e[2]*0.25)+' Q'+e[0]+' '+(e[1]-e[2]*0.95)+' '+(e[0]+e[2]*0.85)+' '+(e[1]+e[2]*0.25)+'" stroke="'+INK+'" stroke-width="5" fill="none" stroke-linecap="round"/>';
    }).join("");
    return '<g class="eyes-open">'+open+'</g><g class="eyes-happy">'+happy+'</g>';
  }
  function brows(x1,y1,x2,y2){
    return '<path class="brows-cheer" d="M'+x1+' '+y1+' L'+x2+' '+(y1+7)+'" stroke="'+INK+'" stroke-width="5" fill="none" stroke-linecap="round"/>'
      +'<path class="brows-oops" d="M'+x1+' '+(y1+7)+' L'+x2+' '+y1+'" stroke="'+INK+'" stroke-width="5" fill="none" stroke-linecap="round"/>';
  }
  function mouth(cx,cy,w){
    var h=w*0.62;
    return '<g class="mouth-idle"><path d="M'+(cx-w/2)+' '+cy+' Q'+cx+' '+(cy+h*0.35)+' '+(cx+w/2)+' '+cy
      +' Q'+(cx+w*0.34)+' '+(cy+h)+' '+cx+' '+(cy+h)+' Q'+(cx-w*0.34)+' '+(cy+h)+' '+(cx-w/2)+' '+cy+' Z" fill="#8a5a4a"'+O+'/>'
      +'<g class="teeth"><path d="M'+(cx-w*0.26)+' '+(cy+h*0.14)+' L'+(cx-w*0.08)+' '+(cy+h*0.2)+' L'+(cx-w*0.18)+' '+(cy+h*0.52)+' Z'
      +' M'+(cx+w*0.08)+' '+(cy+h*0.2)+' L'+(cx+w*0.26)+' '+(cy+h*0.14)+' L'+(cx+w*0.18)+' '+(cy+h*0.52)+' Z" fill="#fffaf0" stroke="'+INK+'" stroke-width="2.5" stroke-linejoin="round"/></g>'
      +'<ellipse cx="'+cx+'" cy="'+(cy+h*0.8)+'" rx="'+(w*0.24)+'" ry="'+(h*0.2)+'" fill="#d97b6c"/></g>'
      +'<g class="mouth-open"><path d="M'+(cx-w*0.58)+' '+(cy-3)+' Q'+cx+' '+(cy+h*0.4)+' '+(cx+w*0.58)+' '+(cy-3)
      +' Q'+(cx+w*0.42)+' '+(cy+h*1.35)+' '+cx+' '+(cy+h*1.35)+' Q'+(cx-w*0.42)+' '+(cy+h*1.35)+' '+(cx-w*0.58)+' '+(cy-3)+' Z" fill="#8a5a4a"'+O+'/>'
      +'<g class="teeth"><path d="M'+(cx-w*0.34)+' '+(cy+h*0.12)+' L'+(cx-w*0.16)+' '+(cy+h*0.2)+' L'+(cx-w*0.26)+' '+(cy+h*0.56)+' Z'
      +' M'+(cx-w*0.08)+' '+(cy+h*0.22)+' L'+(cx+w*0.1)+' '+(cy+h*0.22)+' L'+(cx+w*0.01)+' '+(cy+h*0.6)+' Z'
      +' M'+(cx+w*0.18)+' '+(cy+h*0.18)+' L'+(cx+w*0.36)+' '+(cy+h*0.1)+' L'+(cx+w*0.28)+' '+(cy+h*0.52)+' Z" fill="#fffaf0" stroke="'+INK+'" stroke-width="2.5" stroke-linejoin="round"/></g>'
      +'<ellipse cx="'+cx+'" cy="'+(cy+h*1.08)+'" rx="'+(w*0.28)+'" ry="'+(h*0.26)+'" fill="#d97b6c" stroke="'+INK+'" stroke-width="3"/></g>'
      +'<g class="mouth-eat"><ellipse cx="'+cx+'" cy="'+(cy+h*0.4)+'" rx="'+(w*0.2)+'" ry="'+(h*0.42)+'" fill="#8a5a4a"'+o2+'/>'
      +'<ellipse cx="'+cx+'" cy="'+(cy+h*0.58)+'" rx="'+(w*0.11)+'" ry="'+(h*0.16)+'" fill="#d97b6c"/></g>'
      +'<path class="mouth-oops" d="M'+(cx-w*0.3)+' '+(cy+h*0.75)+' Q'+cx+' '+(cy+h*0.3)+' '+(cx+w*0.3)+' '+(cy+h*0.75)+'" stroke="'+INK+'" stroke-width="4.5" fill="none" stroke-linecap="round"/>';
  }
  function arm(cls,x1,y1,x2,y2,wd,fill){
    var mx=(x1+x2)/2,my=(y1+y2)/2-6;
    return '<g class="arm '+cls+'"><path d="M'+x1+' '+(y1-wd/2)+' Q'+mx+' '+(my-wd/2)+' '+x2+' '+(y2-wd/2)
      +' Q'+(x2+(x2>x1?9:-9))+' '+y2+' '+x2+' '+(y2+wd/2)+' Q'+mx+' '+(my+wd/2)+' '+x1+' '+(y1+wd/2)+' Z" fill="'+fill+'"'+O+'/>'
      +'<path d="M'+x2+' '+(y2-4)+' l'+(x2>x1?8:-8)+' -5 M'+x2+' '+(y2+4)+' l'+(x2>x1?8:-8)+' 5" stroke="'+INK+'" stroke-width="3.6" fill="none" stroke-linecap="round"/></g>';
  }
  function antenna(x,y,tx,ty,ball,fill,cls){
    return '<g class="ear '+(cls||"")+'"><path d="M'+x+' '+y+' Q'+((x+tx)/2)+' '+((y+ty)/2-4)+' '+tx+' '+ty+'" stroke="'+INK+'" stroke-width="6" fill="none" stroke-linecap="round"/>'
      +'<circle cx="'+tx+'" cy="'+(ty-ball*0.55)+'" r="'+ball+'" fill="'+fill+'"'+o2+'/>'
      +'<circle cx="'+(tx-ball*0.3)+'" cy="'+(ty-ball*0.85)+'" r="'+(ball*0.26)+'" fill="#fffaf0" opacity=".7"/></g>';
  }
  function feet(list,fill){
    return list.map(function(f){
      return '<path d="M'+(f[0]-13)+' '+f[1]+' L'+(f[0]-13)+' '+(f[1]+13)+' Q'+(f[0]-24)+' '+(f[1]+14)+' '+(f[0]-23)+' '+(f[1]+21)
        +' Q'+(f[0]-22)+' '+(f[1]+26)+' '+(f[0]-13)+' '+(f[1]+26)+' L'+(f[0]+16)+' '+(f[1]+26)+' Q'+(f[0]+22)+' '+(f[1]+26)+' '+(f[0]+20)+' '+(f[1]+18)
        +' L'+(f[0]+14)+' '+f[1]+' Z" fill="'+fill+'"'+O+'/>';
    }).join("");
  }
  function spots(list){
    return list.map(function(sp){
      return '<circle cx="'+sp[0]+'" cy="'+sp[1]+'" r="'+sp[2]+'" fill="'+sp[3]+'"'+o2+'/>';
    }).join("");
  }
  function wrap(inner,sx,sy,shadowRx){
    var __uid=++__petUid;
    var snack='<g class="snack"><circle cx="'+sx+'" cy="'+sy+'" r="15" fill="#d9a86c" stroke="'+INK+'" stroke-width="4"/>'
      +'<circle cx="'+(sx-5)+'" cy="'+(sy-5)+'" r="2.8" fill="#8a5a3b"/><circle cx="'+(sx+5)+'" cy="'+(sy-8)+'" r="2.4" fill="#8a5a3b"/>'
      +'<circle cx="'+(sx+6)+'" cy="'+(sy+6)+'" r="2.8" fill="#8a5a3b"/><circle cx="'+(sx-4)+'" cy="'+(sy+8)+'" r="2.4" fill="#8a5a3b"/></g>';
    var sparkles='<g class="sparkles" fill="#d9b06c">'
      +'<path d="M24 52 L27 62 L37 65 L27 68 L24 78 L21 68 L11 65 L21 62 Z"/>'
      +'<path d="M192 34 L195 43 L204 46 L195 49 L192 58 L189 49 L180 46 L189 43 Z"/>'
      +'<path d="M198 98 L200 106 L208 108 L200 110 L198 118 L196 110 L188 108 L196 106 Z"/>'
      +'<circle cx="36" cy="92" r="3.2"/><circle cx="186" cy="76" r="2.8"/></g>';
    return '<span class="pet-art" data-mood="'+(mood||"idle")+'" aria-hidden="true">'
      +'<svg viewBox="0 0 214 226" focusable="false">'
      +'<defs><filter id="crayonWobble'+__uid+'" x="-6%" y="-6%" width="112%" height="112%">'
      +'<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="7" result="n"/>'
      +'<feDisplacementMap in="SourceGraphic" in2="n" scale="3"/></filter></defs>'
      +'<ellipse cx="107" cy="219" rx="'+(shadowRx||62)+'" ry="8" fill="#d9dcc4" opacity=".75"/>'
      +'<g filter="url(#crayonWobble'+__uid+')">'+inner+snack+'</g>'+sparkles
      +'</svg></span>';
  }

  if(id==="tri"){ /* 矮胖 · 三眼 · 雙觸角 */
    var body='<path d="M38 122 Q32 76 78 63 Q140 50 176 78 Q196 104 186 148 Q176 188 130 196 Q70 204 46 178 Q30 154 38 122 Z" fill="#e6ecd9"'+O+'/>'
      +'<ellipse cx="108" cy="168" rx="42" ry="24" fill="#f4efdb" opacity=".85"/>'
      +spots([[52,96,9,"#a79ac4"],[168,112,11,"#d98a76"],[58,150,7,"#6d9db0"],[160,158,7,"#cdb26a"]])
      +'<ellipse cx="56" cy="128" rx="9" ry="5.5" fill="#e8a294" opacity=".55"/><ellipse cx="160" cy="128" rx="9" ry="5.5" fill="#e8a294" opacity=".55"/>';
    return wrap(
      antenna(80,60,60,34,13,"#d3ac5c")+antenna(136,56,156,30,13,"#d98a76","ear-r")
      +feet([[72,190],[142,190]],"#7fae8f")
      +body
      +brows(56,72,160,72)
      +eyes([[70,104,15,-3,1],[108,90,17,0,2],[146,104,15,3,1]])
      +mouth(108,136,44)
      +arm("armL",44,142,20,128,19,"#7fae8f")+arm("armR",174,142,198,128,19,"#7fae8f"),
      108,158,74);
  }
  if(id==="quad"){ /* 瘦高 · 四隻手 */
    var stripes=[128,146,164].map(function(y,i){
      return '<path d="M76 '+y+' Q107 '+(y+9)+' 138 '+y+'" stroke="'+["#6d9db0","#d98a76","#8fb08a"][i]+'" stroke-width="9" fill="none" stroke-linecap="round" opacity=".75"/>';
    }).join("");
    var body2='<path d="M74 78 Q72 46 107 44 Q142 46 140 78 L144 168 Q144 194 118 196 L96 196 Q70 194 70 168 Z" fill="#f2e3cf"'+O+'/>'
      +stripes
      +spots([[84,182,6,"#a79ac4"],[130,182,6,"#6d9db0"]])
      +'<ellipse cx="80" cy="108" rx="8" ry="5" fill="#e8a294" opacity=".55"/><ellipse cx="134" cy="108" rx="8" ry="5" fill="#e8a294" opacity=".55"/>';
    var hair='<path d="M84 50 Q78 26 92 18 Q94 34 102 42 Q104 20 116 14 Q118 32 124 42 Q134 24 142 30 Q136 46 130 52 Q107 42 84 50 Z" fill="#8fb08a"'+O+'/>';
    return wrap(
      arm("armL",76,104,34,84,17,"#c98a6b")+arm("armR",138,104,180,84,17,"#c98a6b")
      +arm("armL arm-low",74,146,36,164,17,"#c98a6b")+arm("armR arm-low",140,146,178,164,17,"#c98a6b")
      +feet([[88,190],[126,190]],"#7fae7d")
      +body2+hair
      +brows(78,62,136,62)
      +eyes([[92,86,12.5,-2,1],[122,86,12.5,2,1]])
      +mouth(107,112,38),
      107,140,50);
  }
  if(id==="mouth"){ /* 圓滾 · 大嘴巴 · 眼柄 */
    function bigMouth(cls,top,bot,teethN){
      var teeth="";
      for(var i=0;i<teethN;i++){
        var x=62+i*(90/(teethN-1));
        teeth+='<path d="M'+(x-8)+' '+(top+8)+' L'+(x+8)+' '+(top+8)+' L'+x+' '+(top+26)+' Z" fill="#fffaf0" stroke="'+INK+'" stroke-width="2.5" stroke-linejoin="round"/>';
      }
      for(var j=0;j<3;j++){
        var bx=82+j*25;
        teeth+='<path d="M'+(bx-7)+' '+(bot-6)+' L'+(bx+7)+' '+(bot-6)+' L'+bx+' '+(bot-20)+' Z" fill="#fffaf0" stroke="'+INK+'" stroke-width="2.5" stroke-linejoin="round"/>';
      }
      return '<g class="'+cls+'"><path d="M46 '+top+' Q107 '+(top-16)+' 168 '+top+' Q164 '+bot+' 107 '+(bot+6)+' Q50 '+bot+' 46 '+top+' Z" fill="#8a5a4a"'+O+'/>'
        +'<g class="teeth">'+teeth+'</g>'
        +'<ellipse cx="107" cy="'+(bot-12)+'" rx="30" ry="11" fill="#d97b6c" stroke="'+INK+'" stroke-width="3"/></g>';
    }
    var stalks='<g class="stalk"><path d="M84 66 Q76 48 72 40" stroke="'+INK+'" stroke-width="7" fill="none" stroke-linecap="round"/></g>'
      +'<g class="stalk stalk-r"><path d="M130 66 Q138 48 144 38" stroke="'+INK+'" stroke-width="7" fill="none" stroke-linecap="round"/></g>';
    var body3='<ellipse cx="107" cy="130" rx="74" ry="68" fill="#e9e2ef"'+O+'/>'
      +spots([[52,92,8,"#84bfa5"],[164,96,9,"#d3ac5c"],[48,160,7,"#d98a76"],[168,158,7,"#6d9db0"],[107,74,6,"#d9a0a8"]])
      +'<path d="M107 64 Q100 48 88 46 Q96 60 107 64 Q118 58 124 44 Q112 46 107 64 Z" fill="#8fb08a"'+o2+'/>';
    return wrap(
      stalks
      +feet([[76,190],[138,190]],"#d98a76")
      +body3
      +eyes([[71,34,13.5,-2,1],[145,32,13.5,2,1]])
      +bigMouth("mouth-idle",112,172,5)
      +bigMouth("mouth-open",104,182,5)
      +'<g class="mouth-eat"><ellipse cx="107" cy="142" rx="20" ry="24" fill="#8a5a4a"'+O+'/><ellipse cx="107" cy="154" rx="11" ry="7" fill="#d97b6c"/></g>'
      +'<path class="mouth-oops" d="M62 156 Q107 128 152 156" stroke="'+INK+'" stroke-width="6" fill="none" stroke-linecap="round"/>'
      +arm("armL",40,140,18,128,16,"#a79ac4")+arm("armR",174,140,196,128,16,"#a79ac4"),
      107,140,72);
  }
  if(id==="cyclops"){ /* 長身 · 獨眼大眼 */
    var scales=[[152,84],[156,112],[155,140],[150,166]].map(function(sc,i){
      return '<circle cx="'+sc[0]+'" cy="'+sc[1]+'" r="11" fill="'+(i%2?"#c2d8a4":"#aec98d")+'"'+o2+'/>';
    }).join("");
    var body4='<path d="M70 74 Q66 38 107 36 Q148 38 144 74 L150 162 Q150 194 120 198 L94 198 Q64 194 64 162 Z" fill="#dde8ec"'+O+'/>'
      +'<ellipse cx="107" cy="176" rx="27" ry="18" fill="#f2efe2" opacity=".85"/>'
      +spots([[78,140,8,"#d98a76"],[136,132,7,"#d3ac5c"],[80,168,6,"#a79ac4"]])
      +'<ellipse cx="72" cy="122" rx="8" ry="5" fill="#e8a294" opacity=".55"/><ellipse cx="142" cy="122" rx="8" ry="5" fill="#e8a294" opacity=".55"/>';
    var curl='<g class="ear"><path d="M107 38 Q104 18 120 14 Q134 12 132 24 Q130 33 122 30" stroke="'+INK+'" stroke-width="6" fill="none" stroke-linecap="round"/>'
      +'<circle cx="121" cy="13" r="9" fill="#a79ac4"'+o2+'/></g>';
    return wrap(
      scales
      +arm("armL",68,124,40,152,16,"#7fae8f")+arm("armR",146,124,174,152,16,"#7fae8f")
      +feet([[88,192],[126,192]],"#7fae8f")
      +body4+curl
      +brows(76,48,138,48)
      +eyes([[107,92,33,3,2]])
      +mouth(107,140,40),
      107,166,54);
  }

  if(id==="bobo"){
    return wrap(antenna(72,74,52,44,17,"#a8d8e8")+antenna(142,74,162,44,17,"#f2c4d4","ear-r")
      +feet([[76,190],[138,190]],"#6db3c9")
      +'<ellipse cx="107" cy="134" rx="66" ry="62" fill="#e3f2f7"'+O+'/>'
      +spots([[56,104,9,"#a8d8e8"],[160,110,8,"#f2c4d4"],[64,166,7,"#bfe3d0"],[152,164,7,"#f6e3a8"]])
      +'<circle cx="76" cy="92" r="10" fill="#ffffff" opacity=".65"/><circle cx="140" cy="84" r="7" fill="#ffffff" opacity=".6"/>'
      +brows(66,92,148,92)+eyes([[86,118,14,-2,1],[128,118,14,2,1]])+mouth(107,146,40)
      +arm("armL",46,142,22,130,16,"#6db3c9")+arm("armR",168,142,192,130,16,"#6db3c9"),107,168,66);
  }
  if(id==="sprout"){
    return wrap(feet([[80,190],[134,190]],"#7fae7d")
      +'<path d="M107 52 Q150 78 156 132 Q160 188 107 196 Q54 188 58 132 Q64 78 107 52Z" fill="#e8f2dc"'+O+'/>'
      +'<path d="M107 54 Q104 34 88 28 Q102 18 112 34 Q124 16 138 26 Q126 44 107 54Z" fill="#7fb069"'+O+'/>'
      +spots([[72,120,8,"#b9d99a"],[144,128,9,"#f2c4d4"],[80,168,7,"#a8d8e8"]])
      +brows(70,96,144,96)+eyes([[88,120,13.5,-2,1],[126,120,13.5,2,1]])+mouth(107,148,38)
      +arm("armL",60,146,36,134,16,"#7fae7d")+arm("armR",154,146,178,134,16,"#7fae7d"),107,170,60);
  }
  if(id==="cloudy"){
    return wrap(feet([[80,188],[134,188]],"#9db8d2")
      +'<path d="M52 150 Q30 150 32 126 Q34 104 56 102 Q58 76 86 72 Q96 50 122 58 Q146 50 156 74 Q182 78 180 104 Q196 112 190 134 Q184 154 160 152 L64 154 Q54 154 52 150Z" fill="#f4f7fb"'+O+'/>'
      +spots([[62,128,7,"#cfe3f2"],[156,124,8,"#f2d7e4"],[107,84,6,"#f6e3a8"]])
      +brows(70,96,144,96)+eyes([[88,118,13,-2,1],[126,118,13,2,1]])+mouth(107,140,36)
      +arm("armL",48,140,26,128,15,"#9db8d2")+arm("armR",168,140,190,128,15,"#9db8d2"),107,162,68);
  }
  if(id==="glint"){
    var star='<g class="ear"><path d="M107 12 L114 30 L133 31 L118 42 L123 60 L107 49 L91 60 L96 42 L81 31 L100 30Z" fill="#f6c453"'+O+'/></g>';
    return wrap(star+feet([[80,190],[134,190]],"#5d7fa8")
      +'<path d="M62 96 Q62 58 107 56 Q152 58 152 96 L156 158 Q156 194 107 196 Q58 194 58 158Z" fill="#dfe8f5"'+O+'/>'
      +spots([[74,112,7,"#f6c453"],[142,120,8,"#a79ac4"],[84,170,7,"#84bfa5"],[134,168,6,"#f2c4d4"]])
      +brows(70,88,144,88)+eyes([[88,112,14,-2,1],[126,112,14,2,1]])+mouth(107,140,40)
      +arm("armL",60,146,36,134,16,"#5d7fa8")+arm("armR",154,146,178,134,16,"#5d7fa8"),107,166,60);
  }
  if(id==="wavy"){
    return wrap(feet([[82,192],[126,192]],"#4a9e9e")
      +'<path d="M140 156 Q182 140 190 108 Q168 104 158 122 Q150 96 128 92 L132 150Z" fill="#7fc8bc"'+O+'/>'
      +'<path d="M58 92 Q58 54 104 52 Q150 54 150 96 L148 160 Q146 196 104 196 Q62 196 60 160Z" fill="#e0f2ee"'+O+'/>'
      +'<path d="M62 118 Q84 106 104 118 Q126 130 148 118 M62 146 Q84 134 104 146 Q126 158 148 146" stroke="#4a9e9e" stroke-width="8" fill="none" stroke-linecap="round" opacity=".7"/>'
      +antenna(104,54,104,30,11,"#f2a65a")
      +brows(66,82,142,82)+eyes([[84,104,13.5,-2,1],[124,104,13.5,2,1]])+mouth(104,128,38)
      +arm("armL",60,140,36,128,16,"#4a9e9e")+arm("armR",148,140,172,152,16,"#4a9e9e"),104,162,62);
  }
  if(id==="candy"){
    return wrap(antenna(74,72,54,40,15,"#f2a0b5")+antenna(140,72,160,40,15,"#a8d8e8","ear-r")
      +feet([[80,190],[134,190]],"#d97b9c")
      +'<ellipse cx="107" cy="134" rx="62" ry="62" fill="#fdeef2"'+O+'/>'
      +'<path d="M62 104 Q107 88 152 104 M58 140 Q107 124 156 140" stroke="#f2a0b5" stroke-width="10" fill="none" stroke-linecap="round" opacity=".65"/>'
      +spots([[70,166,7,"#a8d8e8"],[146,164,7,"#f6e3a8"]])
      +brows(70,94,144,94)+eyes([[88,118,14,-2,1],[126,118,14,2,1]])+mouth(107,146,40)
      +arm("armL",48,144,24,132,16,"#d97b9c")+arm("armR",166,144,190,132,16,"#d97b9c"),107,168,62);
  }
  /* dotty：小隻 · 滿身斑點 · 長捲尾 */
  var tail='<g class="tail"><path d="M138 158 C176 168 200 150 196 122 C193 102 174 98 168 112 C163 124 174 132 182 126" stroke="'+INK+'" stroke-width="21" fill="none" stroke-linecap="round"/>'
    +'<path d="M138 158 C176 168 200 150 196 122 C193 102 174 98 168 112 C163 124 174 132 182 126" stroke="#6d9db0" stroke-width="13" fill="none" stroke-linecap="round"/>'
    +'<path d="M162 164 l4 -12 M186 152 l-6 -11 M196 128 l-13 -3" stroke="#f4efdb" stroke-width="5" stroke-linecap="round"/></g>';
  var body5='<ellipse cx="92" cy="142" rx="54" ry="52" fill="#f6e8d8"'+O+'/>'
    +'<path d="M42 118 L20 104 L34 134 Z" fill="#84bfa5"'+o2+'/><path d="M142 118 L162 102 L150 134 Z" fill="#84bfa5"'+o2+'/>'
    +spots([[56,108,8,"#d98a76"],[128,104,7,"#6d9db0"],[92,98,6,"#d3ac5c"],[48,146,7,"#a79ac4"],[136,148,8,"#8fb08a"],[64,176,7,"#6d9db0"],[118,178,6,"#d98a76"],[92,186,5,"#84bfa5"],[44,168,5,"#d3ac5c"],[140,124,5,"#d9a0a8"]])
    +'<ellipse cx="56" cy="150" rx="8" ry="5" fill="#e8a294" opacity=".55"/><ellipse cx="128" cy="150" rx="8" ry="5" fill="#e8a294" opacity=".55"/>';
  return wrap(
    tail
    +antenna(72,96,54,66,11,"#d98a76")+antenna(112,96,132,64,11,"#6d9db0","ear-r")
    +feet([[70,186],[114,186]],"#84bfa5")
    +body5
    +brows(60,112,124,112)
    +eyes([[74,134,13,-2,1],[110,134,13,2,1]])
    +mouth(92,156,36)
    +arm("armL",44,158,24,146,15,"#84bfa5")+arm("armR",140,158,158,144,15,"#84bfa5"),
    92,176,56);
}

/* ═══════════ 怪獸進化階段 ═══════════
   本體永遠不變（姊姊保留手繪原型），只疊加體型縮放、光圈與配件 */
var EVO_STAGES=[
 {lv:1,name:"幼年期",gain:"剛來到怪獸學院，小小隻的"},
 {lv:6,name:"成長期",gain:"長大一點，得到星星徽章"},
 {lv:12,name:"進化期",gain:"圍上小圍巾，斑點和觸角發亮"},
 {lv:20,name:"閃亮期",gain:"長出小翅膀，星星光圈圍繞"},
 {lv:30,name:"學院守護者",gain:"戴上皇冠、拿起魔法棒，守護學院"}
];
function stageOf(level){
  var st=0;
  EVO_STAGES.forEach(function(e,i){if(level>=e.lv)st=i});
  return st;
}
function xpForLevel(level){ /* 累積到該等級所需的總經驗 */
  var total=0,need=80;
  for(var l=1;l<level;l++){total+=need;need=80+l*30}
  return total;
}
/* ── 穿搭自動對位（2026-12-19）──
   配件是照標準位置畫的（帽子壓在頭頂約 (107,62)、眼鏡在雙眼中心 (107,94)、
   鼻子／嘴上方 (107,118)、脖子 (107,150)）。每隻怪獸的頭頂、眼睛、脖子位置不同，
   這裡記錄各自的 [x, y, 縮放]，畫配件時把整組移過去並縮放，帽子、眼鏡、圍巾才會剛好戴在身上。
   自訂怪獸沒有資料時照原位置。 */
/* ── 節慶套裝的衣服（2026-12-19）：每個節慶一件衣服，搭配原本的帽子與配件 ──
   畫在脖子到肚子（標準位置），用 data-fit="neck" 跟著各隻怪獸對位。 */
var FEST_SUIT_KEYS=["newyear","cny","lantern","children","qingming","mothers","dragonboat","fathers",
  "zhongyuan","midautumn","teachers","national","halloween","dongzhi","xmas","eve"];
function festGarment(k){
  var I="#3a3630",so=' stroke="'+I+'" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"';
  function torso(fill){return '<path d="M60 148 Q107 164 154 148 Q168 172 163 204 Q107 219 51 204 Q46 172 60 148Z" fill="'+fill+'"'+so+'/>'}
  function line(d,col,w){return '<path d="'+d+'" stroke="'+col+'" stroke-width="'+(w||5)+'" fill="none" stroke-linecap="round"/>'}
  function hem(col){return line("M56 199 Q107 213 158 199",col,6)}
  function round(col){return line("M80 152 Q107 168 134 152",col,6)}
  function mandarin(col){return '<path d="M86 150 Q107 160 128 150 L127 160 Q107 169 87 160Z" fill="'+col+'" stroke="'+I+'" stroke-width="3.5" stroke-linejoin="round"/>'
    +line("M107 166 V210",I,3.5)
    +[176,190].map(function(y){return line("M99 "+y+" H115",col,4.5)+'<circle cx="107" cy="'+y+'" r="3.2" fill="'+col+'" stroke="'+I+'" stroke-width="2"/>'}).join("")}
  function vneck(col){return '<path d="M84 152 L107 184 L130 152" fill="'+col+'" stroke="'+I+'" stroke-width="3.5" stroke-linejoin="round"/>'}
  function buttons(col,ys){return (ys||[176,190]).map(function(y){return '<circle cx="107" cy="'+y+'" r="4" fill="'+col+'" stroke="'+I+'" stroke-width="2.5"/>'}).join("")}
  function star(cx,cy,r,col){var p=[];for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*0.45:r;p.push((cx+Math.cos(a)*rr).toFixed(1)+" "+(cy+Math.sin(a)*rr).toFixed(1))}
    return '<path d="M'+p.join(" L")+'Z" fill="'+col+'" stroke="'+I+'" stroke-width="2" stroke-linejoin="round"/>'}
  var g="";
  switch(k){
  case "newyear":g=torso("#e07a4f")+round("#f3d9a4")+hem("#f3d9a4")+star(107,178,7,"#f6c453")+star(84,192,5,"#f6c453")+star(130,192,5,"#f6c453");break;
  case "cny":g=torso("#c0392b")+mandarin("#f0c060")+hem("#f0c060")
    +'<rect x="125" y="170" width="18" height="18" rx="2" transform="rotate(45 134 179)" fill="#f0c060" stroke="'+I+'" stroke-width="2.5"/>'
    +'<text x="134" y="185" font-size="14" font-weight="900" fill="#b03a30" text-anchor="middle" font-family="\'Noto Sans TC\',sans-serif">福</text>';break;
  case "lantern":g=torso("#f2c4d4")+mandarin("#b04a6b")+hem("#b04a6b")
    +'<ellipse cx="134" cy="184" rx="9" ry="10" fill="#e0504a" stroke="'+I+'" stroke-width="2.5"/>'+line("M134 172 V174 M134 194 V199","#e0a83c",3);break;
  case "children":g=torso("#fffaf0")+'<path d="M66 150 Q107 166 148 150 L140 176 L107 168 L74 176Z" fill="#5d9db8" stroke="'+I+'" stroke-width="3.5" stroke-linejoin="round"/>'
    +line("M76 156 Q107 170 138 156","#fffaf0",3)+'<path d="M100 170 L114 170 L111 186 L107 190 L103 186Z" fill="#e0504a" stroke="'+I+'" stroke-width="2.5" stroke-linejoin="round"/>'+hem("#5d9db8");break;
  case "qingming":g=torso("#a8c79f")+vneck("#4a7c59")+hem("#4a7c59")
    +'<path d="M128 186 Q134 172 146 172 Q144 186 130 190Z" fill="#4a7c59" stroke="'+I+'" stroke-width="2.5" stroke-linejoin="round"/>';break;
  case "mothers":g=torso("#f2c4d4")+round("#fffaf0")
    +'<path d="M54 198 Q62 208 70 200 Q78 210 86 202 Q94 212 102 203 Q110 212 118 203 Q126 212 134 202 Q142 210 150 200 Q156 206 160 198" stroke="#b85c7e" stroke-width="4" fill="none" stroke-linecap="round"/>'
    +'<path d="M107 192 C96 184 99 175 107 180 C115 175 118 184 107 192Z" fill="#e05a7e" stroke="'+I+'" stroke-width="2.5"/>';break;
  case "dragonboat":g=torso("#7fb6d9")+round("#2e7d64")
    +'<path d="M54 196 Q62 188 70 196 Q78 204 86 196 Q94 188 102 196 Q110 204 118 196 Q126 188 134 196 Q142 204 150 196 Q156 190 160 196" stroke="#2e7d64" stroke-width="5" fill="none" stroke-linecap="round"/>';break;
  case "fathers":g=torso("#cfe3f0")+'<path d="M88 150 L100 164 L107 152 L114 164 L126 150" fill="#fffaf0" stroke="'+I+'" stroke-width="3.5" stroke-linejoin="round"/>'
    +'<path d="M128 176 H146 V188 H128Z" fill="none" stroke="#3d6b8a" stroke-width="3" stroke-linejoin="round"/>'+hem("#3d6b8a");break;
  case "zhongyuan":g=torso("#c9bfe0")+mandarin("#7a6a9c")+hem("#7a6a9c")
    +[0,72,144,216,288].map(function(d){var a=d*Math.PI/180;return '<circle cx="'+(134+Math.cos(a)*5).toFixed(1)+'" cy="'+(182+Math.sin(a)*5).toFixed(1)+'" r="4" fill="#f2d7dc" stroke="'+I+'" stroke-width="1.8"/>'}).join("")
    +'<circle cx="134" cy="182" r="2.5" fill="#e0b45c"/>';break;
  case "midautumn":g=torso("#3d5a80")+mandarin("#f0b84a")+hem("#f0b84a")
    +'<path d="M140 172 A10 10 0 1 0 140 192 A8 8 0 1 1 140 172Z" fill="#f0b84a" stroke="'+I+'" stroke-width="2.5"/>';break;
  case "teachers":g=torso("#a77a55")+vneck("#f3d9a4")+hem("#f3d9a4")
    +'<path d="M124 178 L134 182 L144 178 V194 L134 198 L124 194Z" fill="#fffaf0" stroke="'+I+'" stroke-width="2.5" stroke-linejoin="round"/>'+line("M134 182 V198",I,2);break;
  case "national":g=torso("#2e5a8a")+round("#fffaf0")+hem("#fffaf0")
    +'<path d="M66 156 L150 200" stroke="'+I+'" stroke-width="13" stroke-linecap="round"/><path d="M66 156 L150 200" stroke="#c2514a" stroke-width="8" stroke-linecap="round"/>'
    +[0,72,144,216,288].map(function(d){var a=(d-90)*Math.PI/180;return '<circle cx="'+(84+Math.cos(a)*5).toFixed(1)+'" cy="'+(190+Math.sin(a)*5).toFixed(1)+'" r="4" fill="#f6dbe4" stroke="'+I+'" stroke-width="1.8"/>'}).join("")
    +'<circle cx="84" cy="190" r="2.4" fill="#e0b45c"/>';break;
  case "halloween":g=torso("#6b4a8a")+vneck("#e07a2e")+hem("#e07a2e")
    +[174,190].map(function(y){return '<circle cx="107" cy="'+y+'" r="5" fill="#e07a2e" stroke="'+I+'" stroke-width="2.5"/>'+line("M107 "+(y-5)+" V"+(y-8),"#4a7c59",2.5)}).join("");break;
  case "dongzhi":g=torso("#7fb6d9")+round("#fffaf0")
    +line("M54 178 Q107 192 160 178","#fffaf0",4)+line("M54 190 Q107 204 160 190","#fffaf0",4)
    +'<path d="M54 200 Q107 214 160 200" stroke="#fffaf0" stroke-width="7" stroke-dasharray="2 7" fill="none" stroke-linecap="round"/>';break;
  case "xmas":g=torso("#c2514a")
    +'<path d="M78 151 Q107 170 136 151" stroke="'+I+'" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M78 151 Q107 170 136 151" stroke="#fffaf0" stroke-width="9" fill="none" stroke-linecap="round"/>'
    +'<path d="M55 186 Q107 199 159 186" stroke="'+I+'" stroke-width="11" fill="none"/>'
    +'<rect x="98" y="185" width="18" height="13" rx="2" fill="#f0b84a" stroke="'+I+'" stroke-width="2.5"/><rect x="104" y="189" width="6" height="5" fill="#3a3630"/>'
    +'<path d="M54 202 Q107 217 160 202" stroke="'+I+'" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M54 202 Q107 217 160 202" stroke="#fffaf0" stroke-width="8" fill="none" stroke-linecap="round"/>'
    +buttons("#fffaf0",[172]);break;
  case "eve":g=torso("#2e3a6b")+vneck("#e8b13c")+hem("#e8b13c")+buttons("#e8b13c",[190])
    +star(80,180,4.5,"#e8b13c")+star(140,176,4.5,"#e8b13c")+star(128,196,3.5,"#fffaf0")+star(88,198,3.5,"#fffaf0");break;
  default:return "";
  }
  return '<g data-fit="neck">'+g+"</g>";
}
/* 原本沒有帽子的節慶，套裝補一頂（戴了商店帽子或皇冠階段不畫） */
function festExtraHat(k){
  var I="#3a3630",so=' stroke="'+I+'" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"';
  function plum(cx,cy,col){return [0,72,144,216,288].map(function(d){var a=(d-90)*Math.PI/180;
    return '<circle cx="'+(cx+Math.cos(a)*5).toFixed(1)+'" cy="'+(cy+Math.sin(a)*5).toFixed(1)+'" r="4" fill="'+col+'" stroke="'+I+'" stroke-width="1.8"/>'}).join("")
    +'<circle cx="'+cx+'" cy="'+cy+'" r="2.4" fill="#e0b45c"/>'}
  var g="";
  switch(k){
  case "lantern":g='<path d="M76 52 Q107 30 138 52" stroke="'+I+'" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M76 52 Q107 30 138 52" stroke="#b04a6b" stroke-width="6" fill="none" stroke-linecap="round"/>'
    +'<ellipse cx="124" cy="34" rx="9" ry="10" fill="#e0504a"'+so+'/><path d="M124 46 V54" stroke="#e0a83c" stroke-width="3" stroke-linecap="round"/>';break;
  case "fathers":g='<path d="M78 52 Q78 24 108 22 Q136 24 140 46 Q154 48 158 56 Q128 60 78 52Z" fill="#3d6b8a"'+so+'/>'
    +'<path d="M84 46 Q110 52 138 46" stroke="#2e526b" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="108" cy="24" r="4" fill="#2e526b"/>';break;
  case "zhongyuan":g='<ellipse cx="104" cy="40" rx="34" ry="15" fill="#9d8fc4"'+so+'/><path d="M78 50 Q107 58 134 50" stroke="'+I+'" stroke-width="4" fill="none" stroke-linecap="round"/>'+plum(122,36,"#f2d7dc");break;
  case "teachers":g='<path d="M80 52 Q78 22 107 20 Q136 22 134 52 Q107 58 80 52Z" fill="#7c5a36"'+so+'/>'
    +'<path d="M81 44 Q107 50 133 44" stroke="#f3d9a4" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="107" cy="18" r="6" fill="#7c5a36"'+so+'/>';break;
  case "national":g='<ellipse cx="104" cy="40" rx="34" ry="15" fill="#2e5a8a"'+so+'/><path d="M78 50 Q107 58 134 50" stroke="'+I+'" stroke-width="4" fill="none" stroke-linecap="round"/>'
    +'<path d="M104 25 V18" stroke="'+I+'" stroke-width="4" stroke-linecap="round"/>'+plum(124,38,"#f6dbe4");break;
  case "dongzhi":g='<path d="M78 52 Q78 18 107 16 Q136 18 136 52Z" fill="#7fb6d9"'+so+'/>'
    +'<rect x="74" y="42" width="66" height="14" rx="6" fill="#fffaf0"'+so+'/><path d="M86 44 V54 M98 44 V54 M110 44 V54 M122 44 V54" stroke="#c9dfe8" stroke-width="3"/>'
    +'<circle cx="107" cy="14" r="9" fill="#fffaf0"'+so+'/>';break;
  default:return "";
  }
  return '<g data-fit="head">'+g+"</g>";
}
var PET_FIT_REF={head:[107,62],eyes:[107,94],nose:[107,118],neck:[107,150]};
var PET_FIT={
 coral:{head:[106,56,.9],eyes:[104,90,.78],nose:[78,114,.7],neck:[110,150,1]},
 tri:{head:[102,64,1],eyes:[102,98,.95],nose:[102,128,.8],neck:[102,170,.95]},
 quad:{head:[101,48,.72],eyes:[101,86,.56],nose:[101,113,.6],neck:[101,142,.64]},
 mouth:{head:[107,66,.85],eyes:[108,28,.95],cheek:[107,74,1],nose:[107,102,.9],neck:[107,176,.95]},
 cyclops:{head:[100,38,.75],eyes:[104,86,.72],nose:[101,128,.6],neck:[100,170,.72]},
 dotty:{head:[86,88,.7],eyes:[84,127,.55],nose:[85,150,.5],neck:[88,183,.6]},
 bobo:{head:[107,72,.95],eyes:[107,118,.8],nose:[107,140,.7],neck:[107,178,.95]},
 sprout:{head:[107,52,.8],eyes:[107,120,.75],nose:[107,142,.65],neck:[107,178,.85]},
 cloudy:{head:[107,58,.9],eyes:[107,118,.75],nose:[107,136,.65],neck:[107,168,.9]},
 glint:{head:[107,56,.85],eyes:[107,112,.8],nose:[107,134,.7],neck:[107,176,.85]},
 wavy:{head:[104,52,.85],eyes:[104,104,.75],nose:[104,124,.65],neck:[104,172,.85]},
 candy:{head:[107,72,.9],eyes:[107,118,.8],nose:[107,140,.7],neck:[107,178,.9]}
};
/* 各隻怪獸眼睛的位置與大小 [x, y, 半徑]（與 petSVG／petSVGAlt 的 eyes() 相同）；
   眼鏡類配件照這裡一隻眼睛畫一片。stalk：眼睛長在眼柄上，不畫鏡腳。 */
var PET_EYES={
 coral:{eyes:[[84,86,17.5]]},
 tri:{eyes:[[70,104,15],[108,90,17],[146,104,15]]},
 quad:{eyes:[[92,86,12.5],[122,86,12.5]]},
 mouth:{eyes:[[71,34,13.5],[145,32,13.5]],stalk:true},
 cyclops:{eyes:[[107,92,33]]},
 dotty:{eyes:[[74,134,13],[110,134,13]]},
 bobo:{eyes:[[86,118,14],[128,118,14]]},
 sprout:{eyes:[[88,120,13.5],[126,120,13.5]]},
 cloudy:{eyes:[[88,118,13],[126,118,13]]},
 glint:{eyes:[[88,112,14],[126,112,14]]},
 wavy:{eyes:[[84,104,13.5],[124,104,13.5]]},
 candy:{eyes:[[88,118,14],[126,118,14]]}
};
function petFitT(id,kind){
  var p=PET_FIT[id];
  if(kind==="cheek"){if(p&&!p.cheek)kind="eyes";else if(!p)return "";}
  var f=p&&p[kind],r=PET_FIT_REF[kind]||(kind==="cheek"?PET_FIT_REF.eyes:null);
  if(!f||!r)return "";
  return "translate("+f[0]+" "+f[1]+") scale("+f[2]+") translate("+(-r[0])+" "+(-r[1])+")";
}
function petFitWrap(id,kind,svg){
  var t=petFitT(id,kind);
  return t&&svg?'<g transform="'+t+'">'+svg+"</g>":svg;
}
window.petFitWrap=petFitWrap;
function evoLayer(stage,petId,festOnly){
  /* 節慶套裝不再自動穿：節慶期間在衣櫥免費點選，過節收回商店販售，買過的永久保留。
     festOnly：只畫某個節慶套裝（商店圖示用） */
  var worn=typeof window.__petFestOutfit==="function"?window.__petFestOutfit():null;
  var fest=festOnly||worn||null;
  var xmas=fest==="xmas";
  if(stage<=0&&!xmas&&!fest)return "";
  if(festOnly)stage=0;
  var parts="";
  /* 已經戴上商店買的帽子：節慶帽、皇冠就不再疊上去 */
  var headTaken=!festOnly&&typeof window.__petHeadTaken==="function"&&window.__petHeadTaken();
  var hatOK=stage<4&&!headTaken;
  var suitOn=xmas||(fest&&FEST_SUIT_KEYS.indexOf(fest)>=0);
  if(stage>=2&&!suitOn){ /* 圍巾（穿節慶套裝時由衣服取代） */
    parts+='<g data-fit="neck"><path d="M58 148 Q107 166 156 148 L152 166 Q107 182 62 166 Z" fill="#e07a4f" stroke="#3a3630" stroke-width="4.5" stroke-linejoin="round"/>'
      +'<path d="M138 160 L146 188 L132 192 L126 166 Z" fill="#d96a3f" stroke="#3a3630" stroke-width="4" stroke-linejoin="round"/>'
      +'<path d="M66 156 Q107 170 148 156" stroke="#ffd9a8" stroke-width="4" fill="none" stroke-linecap="round"/></g>';
  }
  if(stage>=3){ /* 小翅膀 */
    parts+='<g class="evo-wing wl"><path d="M34 104 Q2 84 8 58 Q30 66 40 88 Q52 74 54 96 Q44 112 34 104 Z" fill="#bfe3f2" stroke="#3a3630" stroke-width="4.5" stroke-linejoin="round"/></g>'
      +'<g class="evo-wing wr"><path d="M180 104 Q212 84 206 58 Q184 66 174 88 Q162 74 160 96 Q170 112 180 104 Z" fill="#bfe3f2" stroke="#3a3630" stroke-width="4.5" stroke-linejoin="round"/></g>';
  }
  if(stage>=1){ /* 星星徽章 */
    parts+='<g class="evo-spark"><path d="M168 158 l5.5 11 12 1.8 -8.7 8.4 2.1 11.9 -10.9 -5.7 -10.8 5.7 2 -11.9 -8.7 -8.4 12 -1.8 Z" fill="#f0b84a" stroke="#3a3630" stroke-width="3.5" stroke-linejoin="round"/></g>';
  }
  if(stage>=4){ /* 皇冠 + 魔法棒 */
    if(!headTaken)parts+='<g data-fit="head"><path d="M78 34 L84 12 L98 28 L107 8 L116 28 L130 12 L136 34 Q107 44 78 34 Z" fill="#f6c453" stroke="#3a3630" stroke-width="4.5" stroke-linejoin="round"/>'
      +'<circle cx="107" cy="30" r="5" fill="#e07a4f" stroke="#3a3630" stroke-width="3"/></g>';
    parts+='<g><path d="M178 150 L200 96" stroke="#8a5a3b" stroke-width="7" stroke-linecap="round"/>'
      +'<path class="evo-spark" d="M202 66 l6 13 14 2 -10 10 2.4 14 -12.4 -6.6 -12.4 6.6 2.4 -14 -10 -10 14 -2 Z" fill="#f0b84a" stroke="#3a3630" stroke-width="3.5" stroke-linejoin="round"/></g>';
  }
  if(xmas){ /* 聖誕季：聖誕大衣＋聖誕帽；戴了別的帽子或皇冠階段就不疊帽 */
    parts+=festGarment("xmas");
    if(hatOK){
      parts+='<g data-fit="head"><path d="M74 48 Q80 14 116 9 Q144 6 154 28 Q138 31 134 46 Q102 56 74 48 Z" fill="#c2514a" stroke="#3a3630" stroke-width="4.5" stroke-linejoin="round"/>'
        +'<rect x="70" y="41" width="68" height="15" rx="7.5" transform="rotate(-4 104 48)" fill="#fffaf0" stroke="#3a3630" stroke-width="4"/>'
        +'<circle cx="155" cy="29" r="10" fill="#fffaf0" stroke="#3a3630" stroke-width="4"/></g>';
    }
  }
  if(fest&&fest!=="xmas"){ /* 節慶套裝：衣服＋帽子＋配件；皇冠階段不疊帽子 */
    var INK2="#3a3630";
    parts+=festGarment(fest);
    if(hatOK)parts+=festExtraHat(fest);
    function festScarf(main,trim){
      return '<g data-fit="neck"><path d="M58 148 Q107 166 156 148 L152 166 Q107 182 62 166 Z" fill="'+main+'" stroke="'+INK2+'" stroke-width="4.5" stroke-linejoin="round"/>'
        +'<path d="M138 160 L146 190 L131 194 L126 166 Z" fill="'+main+'" stroke="'+INK2+'" stroke-width="4" stroke-linejoin="round"/>'
        +'<path d="M66 155 Q107 169 148 155 M64 162 Q107 176 150 162" stroke="'+trim+'" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>';
    }
    function festPin(inner){
      return '<g data-fit="neck"><g transform="translate(50,170)">'+inner+'</g></g>';
    }
    function festFlower(petal,center){
      var s="";
      for(var fi=0;fi<5;fi++){
        var ang=fi*72*Math.PI/180;
        s+='<circle cx="'+(Math.cos(ang)*9).toFixed(1)+'" cy="'+(Math.sin(ang)*9).toFixed(1)
          +'" r="8" fill="'+petal+'" stroke="'+INK2+'" stroke-width="3"/>';
      }
      return s+'<circle cx="0" cy="0" r="5.5" fill="'+center+'" stroke="'+INK2+'" stroke-width="3"/>';
    }
    if(fest==="newyear"){
      if(hatOK)parts+='<g data-fit="head"><path d="M86 44 L107 4 L128 44 Q107 52 86 44 Z" fill="#c25e3a" stroke="'+INK2+'" stroke-width="4.5" stroke-linejoin="round"/>'
        +'<path d="M94 30 Q107 36 120 30" stroke="#f3d9a4" stroke-width="4" fill="none" stroke-linecap="round"/>'
        +'<circle cx="107" cy="6" r="7" fill="#d99a2b" stroke="'+INK2+'" stroke-width="3.5"/></g>';
      parts+=festPin('<path d="M0 -13 l3.4 7 7.6 1 -5.5 5.3 1.3 7.5 -6.8 -3.6 -6.7 3.6 1.3 -7.5 -5.5 -5.3 7.6 -1Z" fill="#d99a2b" stroke="'+INK2+'" stroke-width="3" stroke-linejoin="round"/>');
    }else if(fest==="cny"){
      if(hatOK)parts+='<g data-fit="head"><path d="M78 40 Q84 22 107 22 Q130 22 136 40 Q122 48 107 44 Q92 48 78 40 Z" fill="#f0b84a" stroke="'+INK2+'" stroke-width="4.5" stroke-linejoin="round"/>'
        +'<ellipse cx="107" cy="26" rx="13" ry="7" fill="#f7d9a0" stroke="'+INK2+'" stroke-width="3.5"/></g>';
    }else if(fest==="lantern"){
      parts+='<g><path d="M184 6 V34" stroke="'+INK2+'" stroke-width="3.5" stroke-linecap="round"/>'
        +'<ellipse cx="184" cy="56" rx="19" ry="22" fill="#e8a2b8" stroke="'+INK2+'" stroke-width="4"/>'
        +'<path d="M172 40 Q184 48 196 40 M170 56 H198 M172 72 Q184 64 196 72" stroke="#b04a6b" stroke-width="3" fill="none"/>'
        +'<rect x="176" y="30" width="16" height="7" rx="3" fill="#e0a83c" stroke="'+INK2+'" stroke-width="3"/>'
        +'<path d="M184 78 V94 M178 80 L176 94 M190 80 L192 94" stroke="#e0a83c" stroke-width="3.5" stroke-linecap="round"/></g>';
      parts+=festPin(festFlower("#f2c4d4","#e0a83c"));
    }else if(fest==="solemn228"){
      parts+=festPin(festFlower("#ffffff","#c9d6dc"));
    }else if(fest==="children"){
      parts+='<g><path d="M178 118 L188 62" stroke="'+INK2+'" stroke-width="4" stroke-linecap="round"/>'
        +'<path d="M188 62 L188 34 L202 48 Z" fill="#e07a4f" stroke="'+INK2+'" stroke-width="3.5" stroke-linejoin="round"/>'
        +'<path d="M188 62 L202 48 L216 62 Z" fill="#5d9db8" stroke="'+INK2+'" stroke-width="3.5" stroke-linejoin="round"/>'
        +'<path d="M188 62 L216 62 L202 76 Z" fill="#f0b84a" stroke="'+INK2+'" stroke-width="3.5" stroke-linejoin="round"/>'
        +'<path d="M188 62 L202 76 L188 90 Z" fill="#2e8b74" stroke="'+INK2+'" stroke-width="3.5" stroke-linejoin="round"/>'
        +'<circle cx="202" cy="62" r="5" fill="#fffaf0" stroke="'+INK2+'" stroke-width="3"/></g>';
      if(hatOK)parts+='<g data-fit="head"><path d="M88 42 L104 10 L124 40 Q106 48 88 42 Z" fill="#5d9db8" stroke="'+INK2+'" stroke-width="4.5" stroke-linejoin="round"/>'
        +'<circle cx="104" cy="11" r="6.5" fill="#e07a4f" stroke="'+INK2+'" stroke-width="3.5"/></g>';
    }else if(fest==="qingming"){
      if(hatOK)parts+='<g data-fit="head"><path d="M107 42 Q106 26 98 18" stroke="#4a7c59" stroke-width="5" fill="none" stroke-linecap="round"/>'
        +'<path d="M100 24 Q84 24 80 8 Q97 7 101 20 M106 20 Q110 4 126 3 Q125 20 109 22" fill="#8fb08a" stroke="'+INK2+'" stroke-width="3.5" stroke-linejoin="round"/></g>';
      parts+=festPin(festFlower("#f2d7dc","#d9a0a8"));
    }else if(fest==="mothers"){
      parts+=festPin(festFlower("#e8a2b8","#b85c7e"));
      if(hatOK)parts+='<g data-fit="head"><g transform="translate(148,40)">'+festFlower("#f2c4d4","#e0a83c")+'</g></g>';
    }else if(fest==="dragonboat"){
      parts+=festPin('<path d="M0 -15 L15 10 Q0 17 -15 10 Z" fill="#4a7c59" stroke="'+INK2+'" stroke-width="3.5" stroke-linejoin="round"/>'
        +'<path d="M0 -15 V12 M-15 10 Q0 2 15 10" stroke="#2e5c42" stroke-width="3" fill="none"/>'
        +'<path d="M-6 -6 Q0 -2 6 -6" stroke="#f3d9a4" stroke-width="3.5" fill="none" stroke-linecap="round"/>');
      if(hatOK)parts+='<g data-fit="head"><path d="M76 44 Q107 28 138 44 L132 54 Q107 44 82 54 Z" fill="#5d9db8" stroke="'+INK2+'" stroke-width="4" stroke-linejoin="round"/>'
        +'<circle cx="140" cy="40" r="7" fill="#2e7d64" stroke="'+INK2+'" stroke-width="3.5"/>'
        +'<circle cx="142" cy="38" r="2" fill="#fffaf0"/></g>';
    }else if(fest==="fathers"){
      parts+='<g data-fit="neck"><path d="M98 146 L116 146 L112 160 L102 160 Z" fill="#3d6b8a" stroke="'+INK2+'" stroke-width="3.5" stroke-linejoin="round"/>'
        +'<path d="M102 160 L112 160 L116 192 L107 202 L98 192 Z" fill="#2e526b" stroke="'+INK2+'" stroke-width="3.5" stroke-linejoin="round"/>'
        +'<path d="M101 172 L113 168 M102 184 L114 180" stroke="#d99a2b" stroke-width="3.5" stroke-linecap="round"/></g>';
    }else if(fest==="zhongyuan"){
      parts+='<g><path d="M184 8 V30" stroke="'+INK2+'" stroke-width="3.5" stroke-linecap="round"/>'
        +'<circle cx="184" cy="50" r="19" fill="#f7e3b8" stroke="'+INK2+'" stroke-width="4"/>'
        +'<path d="M168 40 Q184 48 200 40 M166 50 H202 M168 60 Q184 52 200 60" stroke="#e0b45c" stroke-width="3" fill="none"/>'
        +'<circle cx="184" cy="50" r="5" fill="#e0b45c"/></g>';
      parts+=festPin(festFlower("#c9bfe0","#e0b45c"));
    }else if(fest==="midautumn"){
      if(hatOK)parts+='<g data-fit="head"><ellipse cx="82" cy="18" rx="10" ry="24" transform="rotate(-14 82 18)" fill="#fffaf0" stroke="'+INK2+'" stroke-width="4"/>'
        +'<ellipse cx="132" cy="18" rx="10" ry="24" transform="rotate(14 132 18)" fill="#fffaf0" stroke="'+INK2+'" stroke-width="4"/>'
        +'<ellipse cx="82" cy="20" rx="4.5" ry="15" transform="rotate(-14 82 20)" fill="#f2c4d4"/>'
        +'<ellipse cx="132" cy="20" rx="4.5" ry="15" transform="rotate(14 132 20)" fill="#f2c4d4"/></g>';
      parts+='<g><path d="M186 22 A17 17 0 1 0 186 56 A13.5 13.5 0 1 1 186 22 Z" fill="#f0b84a" stroke="'+INK2+'" stroke-width="3.5" stroke-linejoin="round"/></g>';
      parts+=festPin('<circle cx="0" cy="0" r="14" fill="#d98a4a" stroke="'+INK2+'" stroke-width="3.5"/>'
        +'<circle cx="0" cy="0" r="8" fill="none" stroke="#a85a28" stroke-width="3"/>'
        +'<circle cx="0" cy="0" r="3" fill="#a85a28"/>');
    }else if(fest==="teachers"){
      parts+=festPin('<path d="M0 -6 Q-14 -14 -15 0 Q-16 13 -6 16 Q0 18 6 16 Q16 13 15 0 Q14 -14 0 -6 Z" fill="#c2514a" stroke="'+INK2+'" stroke-width="3.5" stroke-linejoin="round"/>'
        +'<path d="M0 -6 Q1 -14 7 -17" stroke="#7c5a36" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
        +'<path d="M2 -13 Q12 -18 16 -10 Q8 -6 2 -13 Z" fill="#8fb08a" stroke="'+INK2+'" stroke-width="3" stroke-linejoin="round"/>');
    }else if(fest==="national"){
      parts+=festPin('<path d="M-7 8 L-12 20 L-3 16 L2 21 L3 9" fill="#c2514a" stroke="'+INK2+'" stroke-width="3" stroke-linejoin="round"/>'
        +'<circle cx="0" cy="0" r="13" fill="#2e5a8a" stroke="'+INK2+'" stroke-width="3.5"/>'
        +'<circle cx="0" cy="0" r="6.5" fill="#ffffff" stroke="'+INK2+'" stroke-width="2.5"/>');
    }else if(fest==="halloween"){
      if(hatOK)parts+='<g data-fit="head"><path d="M72 50 Q74 20 107 18 Q140 20 142 50 Q107 60 72 50 Z" fill="#e07a2e" stroke="'+INK2+'" stroke-width="4.5" stroke-linejoin="round"/>'
        +'<path d="M92 24 Q90 40 92 54 M122 24 Q124 40 122 54" stroke="#b85a1e" stroke-width="3.5" fill="none"/>'
        +'<path d="M107 18 Q108 8 118 6" stroke="#4a7c59" stroke-width="6" fill="none" stroke-linecap="round"/>'
        +'<circle cx="94" cy="38" r="3.5" fill="'+INK2+'"/><circle cx="120" cy="38" r="3.5" fill="'+INK2+'"/>'
        +'<path d="M96 47 Q107 54 118 47" stroke="'+INK2+'" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>';
      parts+=festPin('<circle cx="0" cy="2" r="13" fill="#e07a2e" stroke="'+INK2+'" stroke-width="3.5"/>'
        +'<path d="M0 -11 Q1 -17 7 -18" stroke="#4a7c59" stroke-width="4" fill="none" stroke-linecap="round"/>'
        +'<circle cx="-5" cy="0" r="2.4" fill="'+INK2+'"/><circle cx="5" cy="0" r="2.4" fill="'+INK2+'"/>'
        +'<path d="M-6 7 Q0 11 6 7" stroke="'+INK2+'" stroke-width="3" fill="none" stroke-linecap="round"/>');
    }else if(fest==="dongzhi"){
      parts+=festPin('<path d="M-16 -2 H16 Q14 13 0 14 Q-14 13 -16 -2 Z" fill="#5d9db8" stroke="'+INK2+'" stroke-width="3.5" stroke-linejoin="round"/>'
        +'<circle cx="-8" cy="-6" r="6.5" fill="#ffffff" stroke="'+INK2+'" stroke-width="3"/>'
        +'<circle cx="3" cy="-8" r="7" fill="#f2c4d4" stroke="'+INK2+'" stroke-width="3"/>'
        +'<circle cx="11" cy="-4" r="5.5" fill="#ffffff" stroke="'+INK2+'" stroke-width="3"/>');
    }else if(fest==="eve"){
      if(hatOK)parts+='<g data-fit="head"><path d="M86 44 L107 4 L128 44 Q107 52 86 44 Z" fill="#2e3a6b" stroke="'+INK2+'" stroke-width="4.5" stroke-linejoin="round"/>'
        +'<path d="M107 16 l2.6 5.4 5.9.8 -4.3 4.1 1 5.8 -5.2 -2.8 -5.2 2.8 1 -5.8 -4.3 -4.1 5.9 -.8Z" fill="#e8b13c"/>'
        +'<circle cx="107" cy="6" r="7" fill="#e8b13c" stroke="'+INK2+'" stroke-width="3.5"/></g>';
    }
  }
  var aura="";
  if(stage>=2){
    var r=stage>=4?100:stage===3?97:93,op=stage>=4?.95:stage===3?.8:.5;
    aura='<g class="evo-aura" opacity="'+op+'"><circle cx="107" cy="114" r="'+r+'" fill="none" stroke="#f0b84a" stroke-width="3.5" stroke-dasharray="3 14" stroke-linecap="round"/>'
      +'<circle cx="107" cy="'+(114-r)+'" r="5" fill="#f0b84a"/><circle cx="'+(107+r*0.72)+'" cy="'+(114+r*0.72)+'" r="4" fill="#e07a4f"/>'
      +'<circle cx="'+(107-r*0.72)+'" cy="'+(114+r*0.72)+'" r="4" fill="#7fb6d9"/></g>';
  }
  parts=parts.replace(/<g data-fit="(head|neck)">/g,function(m,k){
    if(festOnly)return k==="head"?'<g transform="translate(0 92)">':"<g>"; /* 商店圖示：帽子疊在衣服正上方 */
    var t=petFitT(petId,k);return t?'<g transform="'+t+'">':"<g>";
  });
  return '<svg class="evo-layer" viewBox="0 0 214 226" aria-hidden="true" focusable="false">'
    +aura+parts+"</svg>";
}
var __petUid=0;
function petStageHTML(id,mood,level){
  var stage=stageOf(level||1);
  var html=petSVG(id,mood);
  /* 在 .pet-art 內疊加配件層，並標記階段供 CSS 縮放/發亮 */
  html=html.replace('data-mood="'+(mood||"idle")+'"',
    'data-mood="'+(mood||"idle")+'" data-stage="'+stage+'"');
  html=html.replace(/<\/span>$/,evoLayer(stage,id)+"</span>");
  return html;
}

window.petArtHTML=petStageHTML;
/* 全站同一隻寵物：所有 data-pet-live 容器同步換裝與表情 */
var petMood="idle",petBaseMood="idle",petMoodTimer=null;
function currentPetLevel(){return levelInfo(petState.xp).level}
function syncLivePets(){
  if(!profile.pet)return;
  var lv=currentPetLevel();
  document.querySelectorAll("[data-pet-live]").forEach(function(el){
    if(el.dataset.petId!==profile.pet.id||+el.dataset.petLevel!==lv){
      el.innerHTML=petStageHTML(profile.pet.id,petMood,lv);
      el.dataset.petId=profile.pet.id;
      el.dataset.petLevel=lv;
    }
    if(el.getAttribute("role")==="img")el.setAttribute("aria-label",profile.pet.alt);
  });
}
window.setPetMood=function(mood,ms){
  petMood=mood;
  document.querySelectorAll("[data-pet-live] .pet-art").forEach(function(el){el.dataset.mood=mood});
  clearTimeout(petMoodTimer);
  if(ms)petMoodTimer=setTimeout(function(){window.setPetMood(petBaseMood)},ms);
};
window.petSetBase=function(mood){petBaseMood=mood;window.setPetMood(mood)};
window.petReact=function(right){
  if(!profile.pet)return;
  window.setPetMood(right?"happy":"oops",right?1150:1350);
};
window.petResultHTML=function(){
  if(!profile.pet)return "";
  var lv=currentPetLevel();
  return '<div class="result-pet" role="img" aria-label="'+esc(profile.pet.alt)+'">'
    +petStageHTML(profile.pet.id,"celebrate",lv)+'</div>'
    +'<p class="result-pet-cap">'+esc(profile.pet.name)+"（Lv."+lv+" "+EVO_STAGES[stageOf(lv)].name+"）為你慶祝，一起繼續加油！</p>";
};
var profile={grade:0,name:"",pet:null,county:"",school:"",year:"",versions:{}};
var petState={xp:0,coins:0,stars:0,fed:0,welcomed:false};
var gateSel={grade:0,pet:null,versions:{}};
var PUBLISHERS=["課綱通用","康軒","南一","翰林","何嘉仁","其他"];
function versionSubjects(g){
  return g<=2?["國語","數學","生活","英文啟蒙"]:["國語","數學","英語","自然科學","社會"];
}
function buildVersionSelects(){
  var box=$("gateVersions");box.innerHTML="";
  if(!gateSel.grade){
    box.innerHTML='<p class="ver-note" style="margin:0">先選年級，這裡會出現每一科的版本選單。</p>';
    return;
  }
  versionSubjects(gateSel.grade).forEach(function(subj){
    var lab=document.createElement("label");
    lab.style.cssText="font-size:14px;font-weight:900;color:var(--green);display:block";
    lab.innerHTML=iconSVG(subjIconName(subj),"link-ic")+esc(subj)+"版本";
    var sel=document.createElement("select");
    sel.style.cssText="width:100%;margin-top:5px;font-family:inherit;font-size:16px;font-weight:700;color:var(--ink);border:2px solid var(--line);border-radius:16px;padding:11px 14px;background:var(--paper);min-height:48px";
    PUBLISHERS.forEach(function(p){
      var o=document.createElement("option");o.value=p;o.textContent=p==="課綱通用"?"課綱通用（預設）":p;
      sel.appendChild(o);
    });
    sel.value=gateSel.versions[subj]||"課綱通用";
    sel.onchange=function(){gateSel.versions[subj]=sel.value};
    lab.appendChild(sel);box.appendChild(lab);
  });
}
function renderVersionSummary(){
  var el=$("versionSummary");
  var subs=versionSubjects(profile.grade);
  var tags=subs.map(function(s){
    return '<span class="vt">'+esc(s)+"："+esc(profile.versions[s]||"課綱通用")+"</span>";
  }).join("");
  var where=(profile.county||profile.school)
    ?esc(profile.county+(profile.county&&profile.school?" · ":"")+profile.school)
    :"尚未設定學校";
  el.innerHTML=iconSVG("school","link-ic")+"<b>我的課本版本：</b>"+where+" · "+esc(profile.year)+"學年度 · "+profile.grade+"年級<br>"+tags+
    '<br><span style="font-size:13px">版本以學校公告為準；未標示的科目使用課綱通用單元複習。</span>';
  window.__versions=profile.versions;
}
(function initSchoolFields(){
  var counties=["臺北市","新北市","桃園市","臺中市","臺南市","高雄市","基隆市","新竹市","嘉義市","新竹縣","苗栗縣","彰化縣","南投縣","雲林縣","嘉義縣","屏東縣","宜蘭縣","花蓮縣","臺東縣","澎湖縣","金門縣","連江縣"];
  counties.forEach(function(c){
    var o=document.createElement("option");o.value=c;o.textContent=c;$("gateCounty").appendChild(o);
  });
  var now=new Date(),roc=now.getFullYear()-1911-(now.getMonth()<7?1:0);
  [roc-1,roc,roc+1].forEach(function(y){
    var o=document.createElement("option");o.value=y;o.textContent=y+" 學年度";
    if(y===roc)o.selected=true;
    $("gateYear").appendChild(o);
  });
  /* 康軒查詢深連結：Year=11511 為國小115學年度上學期（已驗證），City 為康軒縣市代碼 */
  var CITY_CODE={"基隆市":"C","臺北市":"A","新北市":"E","桃園市":"F","新竹市":"H","新竹縣":"G","苗栗縣":"I","臺中市":"K","彰化縣":"M","南投縣":"L","雲林縣":"N","嘉義市":"P","嘉義縣":"O","臺南市":"R","高雄市":"B","屏東縣":"T","臺東縣":"V","花蓮縣":"U","宜蘭縣":"D","澎湖縣":"W","金門縣":"X","連江縣":"Y"};
  function updateKnshLink(){
    var code=CITY_CODE[$("gateCounty").value]||"";
    var zip=$("gateZip").value.replace(/\D/g,"").slice(0,3);
    var yr=$("gateYear").value||"115";
    var url="https://www.knsh.com.tw/service/version?Year="+yr+"11";
    if(code)url+="&City="+code;
    if(code&&zip.length===3)url+="&Zip="+zip;
    url+="#ver";
    $("knshLink").href=url;
    $("knshLink").innerHTML=iconSVG("compass")+"開啟康軒各校版本查詢（國小 "+yr+" 學年度上學期"+
      ($("gateCounty").value?" · "+$("gateCounty").value:"")+(zip.length===3?" · 郵遞區號 "+zip:"")+"）";
  }
  $("gateCounty").addEventListener("change",updateKnshLink);
  $("gateYear").addEventListener("change",updateKnshLink);
  $("gateZip").addEventListener("input",updateKnshLink);
  updateKnshLink();
})();

function levelInfo(xp){
  var level=1,need=80,remain=xp;
  while(remain>=need){remain-=need;level++;need=80+(level-1)*30}
  return{level:level,into:remain,need:need,
    title:EVO_STAGES[stageOf(level)].name,stage:stageOf(level)};
}
function toast(msg){
  var wrap=$("toastWrap");
  while(wrap.children.length>=2)wrap.firstChild.remove();
  var t=document.createElement("div");t.className="toast";t.textContent=msg;
  wrap.appendChild(t);
  setTimeout(function(){t.remove()},2600);
}
function confetti(){
  var colors=["#dd9a2e","#e07a4f","#5fbfa5","#7fb6d9","#c9a8e0"];
  for(var i=0;i<42;i++){
    var s=document.createElement("span");s.className="confetti-star";s.textContent="★";
    s.style.left=Math.random()*100+"vw";
    s.style.fontSize=(14+Math.random()*22)+"px";
    s.style.color=colors[i%colors.length];
    s.style.animationDuration=(1.6+Math.random()*1.6)+"s";
    s.style.animationDelay=(Math.random()*0.5)+"s";
    document.body.appendChild(s);
    (function(el){setTimeout(function(){el.remove()},3800)})(s);
  }
}
function renderPet(){
  if(!profile.pet)return;
  var info=levelInfo(petState.xp),pct=Math.round(info.into/info.need*100);
  syncLivePets();
  $("pillName").textContent=profile.pet.name+" · "+profile.name;
  $("pillLevel").textContent="Lv."+info.level+" "+info.title;
  $("pillBar").style.width=pct+"%";
  $("ppName").textContent=profile.pet.name;
  $("ppTitle").textContent="Lv."+info.level+" "+info.title;
  $("ppBar").style.width=pct+"%";
  $("ppXp").textContent=petState.xp;
  $("ppCoins").textContent=petState.coins;
  $("ppStars").textContent=petState.stars;
  var nextStage=EVO_STAGES[info.stage+1];
  var toNextStage=nextStage?xpForLevel(nextStage.lv)-petState.xp:0;
  $("ppXpText").textContent="距離 Lv."+(info.level+1)+" 還差 "+(info.need-info.into)+" 經驗值（"+info.into+" / "+info.need+"）"+
    (nextStage?" · 距離進化成「"+nextStage.name+"」還差 "+toNextStage+" 經驗值":" · 已經是最終型態！")+
    (petState.fed?" · 已餵點心 "+petState.fed+" 次":"");
  /* 階段介紹隱藏式：點等級階段才跳出該階段完整介紹，再點一次收起 */
  var openStage=(typeof window.__evoOpen==="number")?window.__evoOpen:-1;
  $("evoTrack").innerHTML=EVO_STAGES.map(function(e,i){
    var evoIc=["evo-seed","evo-sprout","evo-badge","evo-wings","evo-crown"][i]||"star";
    return '<button type="button" class="evo-step'+(i===info.stage?" now":i<info.stage?" done":"")+(i===openStage?" open":"")+
      '" data-evo-stage="'+i+'" aria-expanded="'+(i===openStage)+'" aria-label="看 Lv.'+e.lv+" "+e.name+'介紹">'+
      iconSVG(evoIc,"evo-ic")+'<b>Lv.'+e.lv+"</b>"+e.name.replace("學院","學院<wbr>")+"</button>";
  }).join("");
  var evoBox=$("evoNext");
  if(openStage>=0&&EVO_STAGES[openStage]){
    var es=EVO_STAGES[openStage],needEs=xpForLevel(es.lv)-petState.xp;
    var status=openStage<info.stage?"已經達成這個階段了，好厲害！"
      :openStage===info.stage?(nextStage?"這是目前的階段。還差 "+toNextStage+" 經驗值，就能進化成「"+nextStage.name+"」，繼續答題就能變身！"
        :profile.pet.name+"會一直守護你學習！")
      :openStage===info.stage+1?"下一階段預覽：還差 "+needEs+" 經驗值，繼續答題就能變身！"
      :"還差 "+needEs+" 經驗值，慢慢練就會到達這個階段。";
    evoBox.hidden=false;
    evoBox.innerHTML='<div class="evo-next-art">'+petStageHTML(profile.pet.id,openStage<=info.stage?"celebrate":"idle",es.lv)+"</div>"+
      "<p><b>Lv."+es.lv+" "+es.name+"</b><br>"+es.gain+"。"+status+"</p>";
  }else{
    evoBox.hidden=true;evoBox.innerHTML="";
  }
}
function bouncePet(){
  ["pillImg","foxImg"].forEach(function(id){
    var el=$(id);if(!el)return;
    el.classList.remove("pet-bounce");void el.offsetWidth;el.classList.add("pet-bounce");
  });
}
window.award=function(xp,coins,stars,label,quiet){
  if(!profile.pet)return;
  var before=levelInfo(petState.xp).level;
  petState.xp+=xp;petState.coins+=coins;petState.stars+=stars;
  renderPet();bouncePet();
  if(!quiet)window.setPetMood("happy",1500);
  if(!quiet&&label){
    var parts=[];
    if(xp)parts.push("+"+xp+" 經驗");
    if(coins)parts.push("+"+coins+" 金幣");
    if(stars)parts.push("+"+stars+" ★");
    toast(label+"！"+profile.pet.name+" 得到 "+parts.join("、"));
    var f=document.createElement("div");f.className="reward-float";
    f.textContent="+"+xp+" 經驗 ★";
    var r=$("petPill").getBoundingClientRect();
    f.style.right=Math.max(16,window.innerWidth-r.right+20)+"px";
    f.style.bottom=(window.innerHeight-r.top+8)+"px";
    document.body.appendChild(f);
    setTimeout(function(){f.remove()},1600);
  }
  var after=levelInfo(petState.xp);
  if(after.level>before){
    var transformed=stageOf(after.level)>stageOf(before);
    var showLevelup=function(){
      $("levelupImg").innerHTML=petStageHTML(profile.pet.id,"celebrate",after.level);
      $("levelupImg").setAttribute("aria-label",profile.pet.alt);
      window.setPetMood("celebrate");
      $("levelupBadge").classList.toggle("hidden",!transformed);
      document.querySelector(".levelup-card").classList.toggle("transforming",transformed);
      $("levelupTitle").textContent=transformed
        ?profile.pet.name+" 變身了！"+after.title
        :profile.pet.name+" 升級了！Lv."+after.level;
      var ns=EVO_STAGES[after.stage+1];
      $("levelupText").textContent=profile.name+"，"+profile.pet.name+"現在是 Lv."+after.level+"「"+after.title+"」："+
        EVO_STAGES[after.stage].gain+"。"+
        (ns?"再 "+(xpForLevel(ns.lv)-petState.xp)+" 經驗值，就能進化成「"+ns.name+"」！"
          :after.level>=30?"滿級了！到小怪獸面板的「我的怪獸們」，可以用 500 顆星星領養新怪獸，重新培養。"
          :"已經是最終型態了！繼續練到 Lv.30 滿級，就能領養新怪獸。");
      $("levelup").classList.remove("hidden");
      confetti();
    };
    /* 計時挑戰/速算進行中先不打斷，結束後再顯示 */
    var busy=(typeof speedTimer!=="undefined"&&speedTimer)||window.__timedPlaying;
    if(busy)window.__pendingLevelup=showLevelup;else showLevelup();
  }
};
window.flushPendingLevelup=function(){
  if(window.__pendingLevelup){var f=window.__pendingLevelup;window.__pendingLevelup=null;f()}
};
$("levelupOk").addEventListener("click",function(){
  $("levelup").classList.add("hidden");window.setPetMood(petBaseMood);
});
$("petPill").addEventListener("click",function(){$("petPanel").classList.toggle("hidden")});
$("evoTrack").addEventListener("click",function(e){
  var b=e.target.closest("[data-evo-stage]");if(!b)return;
  var i=+b.getAttribute("data-evo-stage");
  window.__evoOpen=(window.__evoOpen===i)?-1:i;
  renderPet();
});
var petPanelClose=$("petPanelClose");
if(petPanelClose)petPanelClose.addEventListener("click",function(){$("petPanel").classList.add("hidden")});
$("ppFeed").addEventListener("click",function(){
  if(petState.coins<10){toast("金幣不夠餵點心，先答對幾題賺金幣吧！");window.setPetMood("oops",1000);return}
  petState.coins-=10;petState.fed++;
  renderPet();
  award(15,0,0,"餵"+profile.pet.name+"吃點心");
  window.setPetMood("eat",2600);
  $("foxBubble").textContent="點心好好吃，謝謝"+profile.name+"！我們繼續學習吧！";
});
$("ppChange").addEventListener("click",function(){
  $("petPanel").classList.add("hidden");
  openGate();
});

/* ── 進站流程 ── */
function gateCheck(){
  var name=$("gateName").value.trim(),missing=[];
  if(!gateSel.grade)missing.push("選年級");
  if(!gateSel.pet)missing.push("選小怪獸");
  $("gateStart").disabled=missing.length>0;
  $("gateHint").textContent=missing.length?("還差："+missing.join("、")+"（名字可後填）")
    :("準備好了"+(name?"，"+name:"")+"！"+gateSel.pet.name+"會陪你複習 "+gateSel.grade+" 年級的功課。"+(name?"":"名字之後再補填也可以。"));
  $("gateStart").innerHTML=iconSVG("rocket")+(missing.length?'<span>開始學習</span><span class="start-zhu" aria-hidden="true">ㄎㄞ ㄕˇ ㄒㄩㄝˊ ㄒㄧˊ</span>':
    ("和"+gateSel.pet.name+"一起開始學習"));
}
function adoptPendingGate(){
  var p=window.__pendingGate;if(!p)return;
  if(p.grade&&!gateSel.grade){gateSel.grade=p.grade;
    if(window.updateDiffLines)updateDiffLines(p.grade)}
  if(p.petId&&!gateSel.pet){
    for(var i=0;i<PETS.length;i++)if(PETS[i].id===p.petId){gateSel.pet=PETS[i];break}
  }
  /* 第 7 隻自訂怪獸稍後才加入 PETS，還沒找到就留著，等它出現的 buildGate 再接手 */
  window.__pendingGate=(!p.petId||gateSel.pet)?null:{petId:p.petId};
}
function buildGate(){
  adoptPendingGate();
  var gg=$("gateGrades");gg.innerHTML="";
  GRADE_ITEMS.forEach(function(it){
    var b=document.createElement("button");b.type="button";b.textContent=it.t;
    if(gateSel.grade===it.v)b.className="on";
    b.onclick=function(){gateSel.grade=it.v;buildGate();buildVersionSelects();gateCheck();
      if(window.updateDiffLines)updateDiffLines(it.v)};
    gg.appendChild(b);
  });
  var gp=$("gatePets");gp.innerHTML="";
  var dg=$("designOpenGate");if(dg)dg.parentNode.style.display=profile.pet?"none":"";
  PETS.filter(function(p){return p.planet!=="custom"||!profile.pet||profile.pet.id===p.id||(typeof petState!=="undefined"&&petState.roster&&p.id in petState.roster)}).filter(function(p){return p.planet!=="bobo"||(typeof petState!=="undefined"&&petState.roster&&p.id in petState.roster)||(profile.pet&&profile.pet.id===p.id)}).forEach(function(p){
    var b=document.createElement("button");b.type="button";
    b.dataset.pet=p.id;b.className="pet-opt"+(gateSel.pet&&gateSel.pet.id===p.id?" on":"");
    b.setAttribute("aria-pressed",gateSel.pet&&gateSel.pet.id===p.id?"true":"false");
    var locked=!!profile.pet;
    b.innerHTML=petStageHTML(p.id,gateSel.pet&&gateSel.pet.id===p.id?"happy":"idle",
        profile.pet&&profile.pet.id===p.id?currentPetLevel():1)
      +"<b>"+p.name+"</b><span>"+(locked?(profile.pet.id===p.id?"我的小怪獸":"滿級領養新怪獸"):p.trait)+"</span>";
    if(locked&&profile.pet.id!==p.id){b.disabled=true;b.style.opacity=".45"}
    b.onclick=function(){if(profile.pet)return;gateSel.pet=p;buildGate();gateCheck()};
    gp.appendChild(b);
  });
}
var RANDOM_NAMES=["小星星","阿哲","咪咪","小太陽","樂樂","小樹苗","朵朵","阿亮","小月亮","可可","小勇士","糖糖"];
$("gateRandomName").addEventListener("click",function(){
  $("gateName").value=pick(RANDOM_NAMES);gateCheck();
});
$("gateName").addEventListener("input",gateCheck);
$("gateName").addEventListener("keydown",function(e){
  if(e.key==="Enter"&&!$("gateStart").disabled)$("gateStart").click();
});
function openGate(){
  gateSel.grade=profile.grade||0;
  gateSel.pet=profile.pet;
  gateSel.versions=Object.assign({},profile.versions);
  $("gateName").value=(profile.name&&profile.name!=="小朋友")?profile.name:"";
  $("gateCounty").value=profile.county||"";
  $("gateSchool").value=profile.school||"";
  if(profile.year)$("gateYear").value=profile.year;
  buildGate();buildVersionSelects();gateCheck();
  $("gate").classList.remove("hidden");
  document.body.classList.add("gate-open");
}
$("gateStart").addEventListener("click",function(){
  profile.grade=gateSel.grade;
  profile.name=$("gateName").value.trim()||"小朋友";
  /* 「我的資料」不換怪獸；還原進度與「我的怪獸們」切換（29 號檔核准）才換 */
  if(!profile.pet||window.__allowPetChange)profile.pet=gateSel.pet;
  profile.county=$("gateCounty").value;
  profile.school=$("gateSchool").value.trim();
  profile.year=$("gateYear").value;
  profile.versions=Object.assign({},gateSel.versions);
  renderVersionSummary();
  document.body.classList.remove("grade-low","grade-mid","grade-high");
  document.body.classList.add(profile.grade<=2?"grade-low":profile.grade<=4?"grade-mid":"grade-high");
  $("gate").classList.add("hidden");
  document.body.classList.remove("gate-open");
  /* 套用到全站 */
  $("heroSmall").textContent="嗨，"+profile.name+"！"+profile.grade+" 年級 · 課後複習";
  $("foxBubble").textContent="嗨，"+profile.name+"！我是"+profile.pet.name+"，今天一起複習 "+profile.grade+" 年級的功課吧！";
  var heroPet=$("foxImg");heroPet.title="點"+profile.pet.name+"說話";
  heroPet.setAttribute("aria-label","陪學小怪獸"+profile.pet.name+"，點一下聽打氣話");
  $("petTag").innerHTML="陪學小怪獸 <b>"+esc(profile.pet.name)+"</b> · 點我聽打氣話";
  $("petDesc").textContent=profile.pet.desc;
  syncAllGrades(profile.grade);
  $("petWidget").classList.remove("hidden");
  renderPet();
  window.scrollTo({top:0,behavior:"smooth"});
  if(!petState.welcomed){
    petState.welcomed=true;
    setTimeout(function(){award(20,10,1,"歡迎禮物")},450);
  }else{
    toast("歡迎回來，"+profile.name+"！"+profile.pet.name+"在等你喔。");
  }
});
/* 寵物打氣話（依小名與寵物） */
$("foxImg").addEventListener("click",function(){
  if(!profile.pet)return;
  var lines=[
    profile.name+"，每天 15 分鐘，比一次寫很久更有效喔！",
    "答錯沒關係，看懂解析就是進步！",
    "你答對題目，我就能得到經驗值升級喔！",
    "寫完一回合，記得休息眼睛 5 分鐘。",
    profile.name+"今天的努力，明天的你會謝謝你！",
    "金幣存到 10 個，就可以餵我吃點心！",
    (function(){var info=levelInfo(petState.xp),ns=EVO_STAGES[info.stage+1];
      return ns?"再 "+(xpForLevel(ns.lv)-petState.xp)+" 經驗值，我就能進化成「"+ns.name+"」了！"
               :"我是學院守護者，會一直陪你學習！";})()
  ];
  $("foxBubble").textContent=pick(lines);
  window.setPetMood("happy",1250);
});
buildGate();buildVersionSelects();gateCheck();
