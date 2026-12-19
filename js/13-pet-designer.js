"use strict";
/* 舊自訂怪獸相容顯示（自行設計功能已移除，僅保留舊存檔渲染） */
var CUSTOM_OPTS={
 shape:[["round","圓圓身體"],["tall","高高身體"],["wide","胖胖身體"],["drop","水滴身體"]],
 color:[["cream","奶油粉","#f7e6d6","#d98a76"],["mint","薄荷綠","#dff0dc","#4a9e7f"],
   ["sky","天空藍","#dceefb","#5d9db8"],["lavender","薰衣草紫","#ece4f5","#8a76b8"],
   ["lemon","檸檬黃","#fbf0c8","#d9a83c"],["peach","水蜜桃","#fde3d3","#e07a4f"],
   ["rose","玫瑰粉","#fbe0e6","#c25e7e"],["aqua","湖水綠","#d8f0ea","#2e8b74"]],
 eyes:[[1,"1 隻眼睛"],[2,"2 隻眼睛"],[3,"3 隻眼睛"],[4,"4 隻眼睛"]],
 antenna:[["none","沒有觸角"],["one","1 根觸角"],["two","2 根觸角"],["horn","小尖角"],["curl","捲捲觸角"]],
 mouth:[["smile","微笑嘴"],["fang","小尖牙"],["big","大嘴巴"],["cat","貓咪嘴"],["round","圓圓嘴"]],
 arms:[[0,"沒有手臂"],[2,"2 隻手臂"],[4,"4 隻手臂"]],
 tail:[["none","沒有尾巴"],["long","長尾巴"],["curl","捲尾巴"],["spike","尖尾巴"],["fluffy","毛球尾巴"]],
 pattern:[["none","乾淨沒花紋"],["spots","圓斑點"],["stripes","條紋"],["stars","小星星"],["hearts","小愛心"]],
 accessory:[["none","沒有配件"],["bow","蝴蝶結"],["hat","小帽子"],["glasses","眼鏡"],["flower","小花"],["necklace","星星項鍊"]]
};
var CUSTOM_DEFAULT={name:"我的怪獸",shape:"round",color:"mint",eyes:2,antenna:"two",
 mouth:"fang",arms:2,tail:"curl",pattern:"spots",accessory:"bow"};
function sanitizeCustom(d){
 d=(d&&typeof d==="object")?d:{};
 var out={name:String(d.name||CUSTOM_DEFAULT.name).slice(0,8)||CUSTOM_DEFAULT.name};
 ["shape","antenna","mouth","tail","pattern","accessory"].forEach(function(k){
   var ok=CUSTOM_OPTS[k].some(function(o){return o[0]===d[k]});
   out[k]=ok?d[k]:CUSTOM_DEFAULT[k];
 });
 out.color=CUSTOM_OPTS.color.some(function(o){return o[0]===d.color})?d.color:CUSTOM_DEFAULT.color;
 out.eyes=[1,2,3,4].indexOf(Number(d.eyes))>=0?Number(d.eyes):2;
 out.arms=[0,2,4].indexOf(Number(d.arms))>=0?Number(d.arms):2;
 return out;
}
var customDesign=sanitizeCustom(null);
try{customDesign=sanitizeCustom(JSON.parse(localStorage.getItem("ma-custom-pet")||"null"))}catch(e){}
var customDraft=Object.assign({},customDesign);
function customColor(d){
 for(var i=0;i<CUSTOM_OPTS.color.length;i++)
   if(CUSTOM_OPTS.color[i][0]===d.color)return CUSTOM_OPTS.color[i];
 return CUSTOM_OPTS.color[0];
}
function customPetObject(){
 var c=customColor(customDesign);
 return{id:"custom",name:customDesign.name,trait:"我自己設計的怪獸",
  alt:"孩子自己設計的"+c[1]+"怪獸"+customDesign.name+"插畫",
  desc:customDesign.name+"是孩子親手設計的怪獸："+c[1]+"的身體、"+customDesign.eyes+
   " 隻眼睛，是獨一無二的陪學夥伴。答對題目牠會開心跳舞，升級進化還會得到徽章、圍巾、翅膀和皇冠！"};
}
var customPetEntry=customPetObject();
/* 自行設計只在第一次建檔時開放（進站畫面「自己設計一隻怪獸」）；建檔後不能再設計，新怪獸要到「我的怪獸們」領養。
   自訂怪獸一律在 PETS 裡（planet:"custom"），進站畫面只在第一次建檔或已經有這隻時顯示。 */
customPetEntry.planet="custom";
PETS.push(customPetEntry);
/* 存檔是 encodeProgress 編碼過的，要用 decodeProgress 讀（2026-12-19 修正：原本用 JSON.parse 讀不到，
   自訂怪獸的舊存檔整份還原失敗、看起來進度全部遺失） */
function legacyCustomIn(data){
 return !!(data&&((data.profile&&data.profile.petId==="custom")||(data.petState&&data.petState.roster&&typeof data.petState.roster==="object"&&"custom" in data.petState.roster)));
}
function ensureCustomPet(){if(PETS.indexOf(customPetEntry)<0)PETS.push(customPetEntry)}
try{
 ["monster-academy-progress-v1","monster-academy-progress-v1-backup","monster-academy-progress-v1-moved"].some(function(k){
  var c=localStorage.getItem(k);if(!c)return false;
  var d=null;try{d=decodeProgress(c)}catch(e){}
  if(legacyCustomIn(d)){ensureCustomPet();return true}
  return false;
 });
}catch(e){}
if(typeof profile!=="undefined"&&profile.pet&&profile.pet.id==="custom")ensureCustomPet();
function refreshCustomPetEntry(){
 var fresh=customPetObject();
 ["name","trait","alt","desc"].forEach(function(k){customPetEntry[k]=fresh[k]});
 if(profile.pet&&profile.pet.id==="custom")profile.pet=customPetEntry;
 if(gateSel.pet&&gateSel.pet.id==="custom")gateSel.pet=customPetEntry;
}
function customBodyPath(shape){
 if(shape==="tall")return "M72 84 Q70 40 107 38 Q144 40 142 84 L146 166 Q146 196 118 198 L96 198 Q68 196 68 166 Z";
 if(shape==="wide")return "M30 128 Q26 76 80 62 Q140 50 178 76 Q198 104 188 150 Q178 190 128 197 Q66 202 42 176 Q28 156 30 128 Z";
 if(shape==="drop")return "M107 34 Q128 66 150 96 Q172 128 164 160 Q154 196 107 198 Q60 196 50 160 Q42 128 64 96 Q86 66 107 34 Z";
 return "M44 122 Q40 70 88 56 Q142 44 172 76 Q190 104 182 148 Q172 190 124 197 Q68 202 50 172 Q40 150 44 122 Z";
}
function customPetSVG(design,mood){
 var d=sanitizeCustom(design),col=customColor(d),body=col[2],accent=col[3];
 var INK="#3a3630";
 var O=' stroke="'+INK+'" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round"';
 var o2=' stroke="'+INK+'" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"';
 var uid=++__petUid;
 var topY=d.shape==="tall"||d.shape==="drop"?38:d.shape==="wide"?58:54;
 var wideF=d.shape==="tall"?0.72:d.shape==="wide"?1.12:1;
 function X(x){return Math.round(107+(x-107)*wideF)}
 /* 尾巴（身體後面） */
 var tail="";
 if(d.tail==="long")tail='<path d="M158 164 C196 172 206 140 196 116" stroke="'+INK+'" stroke-width="21" fill="none" stroke-linecap="round"/>'
   +'<path d="M158 164 C196 172 206 140 196 116" stroke="'+accent+'" stroke-width="13" fill="none" stroke-linecap="round"/>';
 else if(d.tail==="curl")tail='<path d="M156 162 C192 170 204 146 196 126 C190 110 172 110 170 124 C168 136 180 140 186 132" stroke="'+INK+'" stroke-width="19" fill="none" stroke-linecap="round"/>'
   +'<path d="M156 162 C192 170 204 146 196 126 C190 110 172 110 170 124 C168 136 180 140 186 132" stroke="'+accent+'" stroke-width="11" fill="none" stroke-linecap="round"/>';
 else if(d.tail==="spike")tail='<path d="M152 150 L204 128 L172 176 L196 186 L148 190 Z" fill="'+accent+'"'+O+'/>';
 else if(d.tail==="fluffy")tail='<path d="M156 166 Q188 172 194 150" stroke="'+INK+'" stroke-width="15" fill="none" stroke-linecap="round"/>'
   +'<circle cx="196" cy="142" r="17" fill="'+accent+'"'+O+'/><circle cx="186" cy="130" r="11" fill="'+accent+'"'+o2+'/><circle cx="206" cy="132" r="10" fill="'+accent+'"'+o2+'/>';
 /* 觸角 */
 function antennaAt(x,tx,ty){
   return '<g class="ear"><path d="M'+x+' '+(topY+8)+' Q'+((x+tx)/2)+' '+(ty+16)+' '+tx+' '+ty+'" stroke="'+INK+'" stroke-width="6" fill="none" stroke-linecap="round"/>'
     +'<circle cx="'+tx+'" cy="'+(ty-7)+'" r="12" fill="'+accent+'"'+o2+'/>'
     +'<circle cx="'+(tx-4)+'" cy="'+(ty-11)+'" r="3.2" fill="#fffaf0" opacity=".75"/></g>';
 }
 var antenna="";
 if(d.antenna==="one")antenna=antennaAt(107,107,topY-24);
 else if(d.antenna==="two")antenna=antennaAt(X(82),X(66),topY-20)+antennaAt(X(132),X(150),topY-20);
 else if(d.antenna==="horn")antenna='<path d="M'+X(84)+' '+(topY+10)+' L'+X(92)+' '+(topY-26)+' L'+X(106)+' '+(topY+6)+' Z" fill="'+accent+'"'+O+'/>'
   +'<path d="M'+X(108)+' '+(topY+6)+' L'+X(122)+' '+(topY-26)+' L'+X(130)+' '+(topY+10)+' Z" fill="'+accent+'"'+O+'/>';
 else if(d.antenna==="curl")antenna='<g class="ear"><path d="M107 '+(topY+8)+' Q102 '+(topY-16)+' 120 '+(topY-22)+' Q136 '+(topY-24)+' 134 '+(topY-10)+' Q132 '+(topY+1)+' 123 '+(topY-3)+'" stroke="'+INK+'" stroke-width="6" fill="none" stroke-linecap="round"/>'
   +'<circle cx="121" cy="'+(topY-24)+'" r="10" fill="'+accent+'"'+o2+'/></g>';
 /* 手臂 */
 function armAt(side,y){
   var x1=side<0?X(52):X(162),x2=side<0?X(52)-30:X(162)+30;
   return '<g class="arm '+(side<0?"armL":"armR")+'"><path d="M'+x1+' '+(y-9)+' Q'+((x1+x2)/2)+' '+(y-16)+' '+x2+' '+(y-8)
     +' Q'+(x2+side*9)+' '+y+' '+x2+' '+(y+9)+' Q'+((x1+x2)/2)+' '+(y+14)+' '+x1+' '+(y+9)+' Z" fill="'+accent+'"'+O+'/>'
     +'<path d="M'+x2+' '+(y-4)+' l'+(side*8)+' -5 M'+x2+' '+(y+4)+' l'+(side*8)+' 5" stroke="'+INK+'" stroke-width="3.6" fill="none" stroke-linecap="round"/></g>';
 }
 var arms="";
 if(d.arms>=2)arms+=armAt(-1,142)+armAt(1,142);
 if(d.arms>=4)arms+=armAt(-1,112)+armAt(1,112);
 /* 花紋（裁切在身體內） */
 var pattern="";
 if(d.pattern==="spots")pattern=[[64,92,9],[152,88,11],[70,164,12],[148,162,9],[107,182,8],[86,70,6],[132,70,7]]
   .map(function(s){return '<circle cx="'+X(s[0])+'" cy="'+s[1]+'" r="'+s[2]+'" fill="'+accent+'" opacity=".55"/>'}).join("");
 else if(d.pattern==="stripes")pattern=[86,112,138,164].map(function(y){
   return '<path d="M20 '+y+' Q107 '+(y+16)+' 194 '+y+'" stroke="'+accent+'" stroke-width="11" fill="none" opacity=".45"/>'}).join("");
 else if(d.pattern==="stars")pattern=[[66,96],[150,92],[76,166],[142,164],[107,76]].map(function(s){
   return '<path transform="translate('+X(s[0])+','+s[1]+')" d="M0 -13 l3.8 7.8 8.6 1.2 -6.2 6 1.5 8.5 -7.7 -4 -7.6 4 1.4 -8.5 -6.2 -6 8.6 -1.2Z" fill="'+accent+'" opacity=".6"/>'}).join("");
 else if(d.pattern==="hearts")pattern=[[66,98],[150,94],[78,166],[140,164],[107,78]].map(function(s){
   return '<path transform="translate('+X(s[0])+','+s[1]+')" d="M0 10 Q-16 -2 -11 -12 Q-6 -20 0 -12 Q6 -20 11 -12 Q16 -2 0 10Z" fill="'+accent+'" opacity=".6"/>'}).join("");
 /* 眼睛 */
 var eyeSets={1:[[107,98,30]],2:[[82,102,16],[132,102,16]],
   3:[[64,106,13],[107,90,15],[150,106,13]],
   4:[[58,98,11],[92,88,12],[124,88,12],[158,98,11]]};
 var eyeList=eyeSets[d.eyes].map(function(e){return[X(e[0]),e[1],e[2]]});
 var eyesOpen=eyeList.map(function(e){
   var pr=Math.max(4,e[2]*0.52);
   return '<circle cx="'+e[0]+'" cy="'+e[1]+'" r="'+e[2]+'" fill="#ffffff"'+O+'/>'
     +'<circle cx="'+e[0]+'" cy="'+(e[1]+e[2]*0.06)+'" r="'+pr+'" fill="#241f1a"/>'
     +'<circle cx="'+(e[0]-pr*0.34)+'" cy="'+(e[1]-pr*0.4)+'" r="'+Math.max(1.8,pr*0.34)+'" fill="#ffffff"/>'
     +'<circle cx="'+(e[0]+pr*0.36)+'" cy="'+(e[1]+pr*0.42)+'" r="'+Math.max(1,pr*0.16)+'" fill="#ffffff" opacity=".9"/>';
 }).join("");
 var eyesHappy=eyeList.map(function(e){
   return '<path d="M'+(e[0]-e[2]*0.85)+' '+(e[1]+e[2]*0.25)+' Q'+e[0]+' '+(e[1]-e[2]*0.95)+' '+(e[0]+e[2]*0.85)+' '+(e[1]+e[2]*0.25)+'" stroke="'+INK+'" stroke-width="5" fill="none" stroke-linecap="round"/>';
 }).join("");
 var brows='<path class="brows-cheer" d="M'+X(62)+' 72 L'+X(152)+' 79" stroke="'+INK+'" stroke-width="5" fill="none" stroke-linecap="round"/>'
   +'<path class="brows-oops" d="M'+X(62)+' 79 L'+X(152)+' 72" stroke="'+INK+'" stroke-width="5" fill="none" stroke-linecap="round"/>';
 /* 嘴巴 */
 var mouthIdle="",mouthOpen="";
 if(d.mouth==="smile"){
   mouthIdle='<path d="M84 138 Q107 156 130 138" stroke="'+INK+'" stroke-width="5.5" fill="none" stroke-linecap="round"/>';
   mouthOpen='<path d="M80 134 Q107 168 134 134 Q107 146 80 134Z" fill="#8a5a4a"'+O+'/><ellipse cx="107" cy="150" rx="13" ry="6" fill="#d97b6c"/>';
 }else if(d.mouth==="cat"){
   mouthIdle='<path d="M88 138 Q98 150 107 140 Q116 150 126 138" stroke="'+INK+'" stroke-width="5.5" fill="none" stroke-linecap="round"/>';
   mouthOpen='<path d="M84 134 Q96 154 107 144 Q118 154 130 134 Q118 142 107 138 Q96 142 84 134Z" fill="#8a5a4a"'+O+'/>';
 }else if(d.mouth==="round"){
   mouthIdle='<circle cx="107" cy="144" r="11" fill="#8a5a4a"'+O+'/>';
   mouthOpen='<circle cx="107" cy="146" r="16" fill="#8a5a4a"'+O+'/><ellipse cx="107" cy="154" rx="8" ry="5" fill="#d97b6c"/>';
 }else{
   var w=d.mouth==="big"?76:52,h=w*0.62,cx=107,cy=134;
   mouthIdle='<path d="M'+(cx-w/2)+' '+cy+' Q'+cx+' '+(cy+h*0.35)+' '+(cx+w/2)+' '+cy
     +' Q'+(cx+w*0.34)+' '+(cy+h)+' '+cx+' '+(cy+h)+' Q'+(cx-w*0.34)+' '+(cy+h)+' '+(cx-w/2)+' '+cy+' Z" fill="#8a5a4a"'+O+'/>'
     +'<path d="M'+(cx-w*0.26)+' '+(cy+h*0.14)+' L'+(cx-w*0.08)+' '+(cy+h*0.2)+' L'+(cx-w*0.18)+' '+(cy+h*0.52)+' Z'
     +' M'+(cx+w*0.08)+' '+(cy+h*0.2)+' L'+(cx+w*0.26)+' '+(cy+h*0.14)+' L'+(cx+w*0.18)+' '+(cy+h*0.52)+' Z" fill="#fffaf0" stroke="'+INK+'" stroke-width="2.5" stroke-linejoin="round"/>'
     +'<ellipse cx="'+cx+'" cy="'+(cy+h*0.8)+'" rx="'+(w*0.24)+'" ry="'+(h*0.2)+'" fill="#d97b6c"/>';
   mouthOpen='<path d="M'+(cx-w*0.58)+' '+(cy-3)+' Q'+cx+' '+(cy+h*0.4)+' '+(cx+w*0.58)+' '+(cy-3)
     +' Q'+(cx+w*0.42)+' '+(cy+h*1.35)+' '+cx+' '+(cy+h*1.35)+' Q'+(cx-w*0.42)+' '+(cy+h*1.35)+' '+(cx-w*0.58)+' '+(cy-3)+' Z" fill="#8a5a4a"'+O+'/>'
     +'<ellipse cx="'+cx+'" cy="'+(cy+h*1.05)+'" rx="'+(w*0.28)+'" ry="'+(h*0.26)+'" fill="#d97b6c" stroke="'+INK+'" stroke-width="3"/>';
 }
 var mouth='<g class="mouth-idle">'+mouthIdle+'</g><g class="mouth-open">'+mouthOpen+'</g>'
   +'<g class="mouth-eat"><ellipse cx="107" cy="146" rx="11" ry="15" fill="#8a5a4a"'+o2+'/>'
   +'<ellipse cx="107" cy="153" rx="6" ry="8" fill="#d97b6c"/></g>'
   +'<path class="mouth-oops" d="M90 152 Q107 138 124 152" stroke="'+INK+'" stroke-width="4.5" fill="none" stroke-linecap="round"/>';
 /* 配件 */
 var acc="";
 if(d.accessory==="bow")acc='<g transform="translate('+X(152)+','+(topY+2)+') rotate(14)">'
   +'<path d="M0 0 L-26 -14 Q-32 0 -26 14 Z M0 0 L26 -14 Q32 0 26 14 Z" fill="#e07a9a"'+O+'/>'
   +'<circle cx="0" cy="0" r="8" fill="#c25e7e"'+o2+'/></g>';
 else if(d.accessory==="hat")acc='<g><path d="M76 '+(topY+12)+' Q80 '+(topY-24)+' 107 '+(topY-26)+' Q134 '+(topY-24)+' 138 '+(topY+12)+' Q107 '+(topY+22)+' 76 '+(topY+12)+' Z" fill="'+accent+'"'+O+'/>'
   +'<ellipse cx="107" cy="'+(topY+14)+'" rx="46" ry="10" fill="'+accent+'"'+O+'/>'
   +'<path d="M80 '+(topY+2)+' Q107 '+(topY+12)+' 134 '+(topY+2)+'" stroke="#fffaf0" stroke-width="6" fill="none"/></g>';
 else if(d.accessory==="glasses")acc='<g fill="none" stroke="'+INK+'" stroke-width="5">'
   +'<circle cx="'+X(82)+'" cy="102" r="24"/><circle cx="'+X(132)+'" cy="102" r="24"/>'
   +'<path d="M'+(X(82)+24)+' 98 Q107 90 '+(X(132)-24)+' 98"/></g>';
 else if(d.accessory==="flower"){
   var petals="";
   for(var fi=0;fi<5;fi++){var ang=fi*72*Math.PI/180;
     petals+='<circle cx="'+(Math.cos(ang)*11).toFixed(1)+'" cy="'+(Math.sin(ang)*11).toFixed(1)+'" r="10" fill="#f2a7bb"'+o2+'/>';}
   acc='<g transform="translate('+X(158)+','+(topY+16)+')">'+petals
     +'<circle cx="0" cy="0" r="7" fill="#f0b84a"'+o2+'/></g>';
 }else if(d.accessory==="necklace")acc='<path d="M76 158 Q107 186 138 158" stroke="#d9a83c" stroke-width="5" fill="none" stroke-linecap="round"/>'
   +'<path transform="translate(107,182)" d="M0 -13 l3.8 7.8 8.6 1.2 -6.2 6 1.5 8.5 -7.7 -4 -7.6 4 1.4 -8.5 -6.2 -6 8.6 -1.2Z" fill="#f0b84a"'+o2+'/>';
 var feet='<path d="M62 192 L62 205 Q50 206 51 213 Q52 219 62 219 L92 219 Q98 219 96 211 L90 192 Z" fill="'+accent+'"'+O+'/>'
   +'<path d="M124 192 L118 211 Q116 219 122 219 L152 219 Q162 219 163 213 Q164 206 152 205 L152 192 Z" fill="'+accent+'"'+O+'/>';
 var snack='<g class="snack"><circle cx="107" cy="168" r="15" fill="#d9a86c" stroke="'+INK+'" stroke-width="4"/>'
   +'<circle cx="102" cy="163" r="2.8" fill="#8a5a3b"/><circle cx="112" cy="160" r="2.4" fill="#8a5a3b"/>'
   +'<circle cx="113" cy="174" r="2.8" fill="#8a5a3b"/><circle cx="103" cy="176" r="2.4" fill="#8a5a3b"/></g>';
 var sparkles='<g class="sparkles" fill="#d9b06c">'
   +'<path d="M24 52 L27 62 L37 65 L27 68 L24 78 L21 68 L11 65 L21 62 Z"/>'
   +'<path d="M192 34 L195 43 L204 46 L195 49 L192 58 L189 49 L180 46 L189 43 Z"/>'
   +'<circle cx="36" cy="92" r="3.2"/><circle cx="186" cy="76" r="2.8"/></g>';
 return '<span class="pet-art" data-mood="'+(mood||"idle")+'" aria-hidden="true">'
   +'<svg viewBox="0 0 214 226" focusable="false">'
   +'<defs><filter id="crayonWobble'+uid+'" x="-6%" y="-6%" width="112%" height="112%">'
   +'<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="11" result="n"/>'
   +'<feDisplacementMap in="SourceGraphic" in2="n" scale="3"/></filter>'
   +'<clipPath id="customBodyClip'+uid+'"><path d="'+customBodyPath(d.shape)+'"/></clipPath></defs>'
   +'<ellipse cx="107" cy="219" rx="66" ry="8" fill="#d9dcc4" opacity=".75"/>'
   +'<g filter="url(#crayonWobble'+uid+')">'
   +tail+antenna+feet
   +'<path d="'+customBodyPath(d.shape)+'" fill="'+body+'"'+O+'/>'
   +'<g clip-path="url(#customBodyClip'+uid+')">'+pattern
   +'<ellipse cx="107" cy="176" rx="34" ry="20" fill="#fffaf0" opacity=".55"/></g>'
   +'<ellipse cx="'+X(60)+'" cy="128" rx="9" ry="5.5" fill="#e8a294" opacity=".55"/>'
   +'<ellipse cx="'+X(154)+'" cy="128" rx="9" ry="5.5" fill="#e8a294" opacity=".55"/>'
   +brows+'<g class="eyes-open">'+eyesOpen+'</g><g class="eyes-happy">'+eyesHappy+'</g>'
   +mouth+arms+acc+snack
   +'</g>'+sparkles+'</svg></span>';
}
/* ── 設計器介面 ── */
function eyeOptIcon(n){
 var sets={1:[[26,17,15]],2:[[17,17,13],[43,17,13]],
   3:[[30,11,10],[15,27,10],[45,27,10]],
   4:[[11,17,9],[29,17,9],[47,17,9],[65,17,9]]};
 var w=n===4?76:n===1?52:60;
 return '<svg class="eye-opt-ic" viewBox="0 0 '+w+' 40" aria-hidden="true" focusable="false">'
  +sets[n].map(function(e){
    var pr=e[2]*0.52;
    return '<circle cx="'+e[0]+'" cy="'+e[1]+'" r="'+e[2]+'" fill="#ffffff" stroke="#3a3630" stroke-width="3"/>'
     +'<circle cx="'+e[0]+'" cy="'+e[1]+'" r="'+pr+'" fill="#241f1a"/>'
     +'<circle cx="'+(e[0]-pr*0.34)+'" cy="'+(e[1]-pr*0.4)+'" r="'+(pr*0.34)+'" fill="#ffffff"/>'
     +'<circle cx="'+(e[0]+pr*0.36)+'" cy="'+(e[1]+pr*0.42)+'" r="'+(pr*0.16)+'" fill="#ffffff"/>';
  }).join("")+'</svg>';
}
function customOptionGroup(key,label){
 return '<div class="design-group"><h4>'+label+'</h4><div class="design-opts" data-design-key="'+key+'">'
  +CUSTOM_OPTS[key].map(function(o){
    if(key==="color")return '<button type="button" class="design-opt color-opt" data-design-val="'+o[0]+'" aria-pressed="false">'
      +'<span class="color-dot" style="background:'+o[2]+';border-color:'+o[3]+'"></span>'+o[1]+'</button>';
    if(key==="eyes")return '<button type="button" class="design-opt eye-opt" data-design-val="'+o[0]+'" aria-pressed="false">'
      +eyeOptIcon(o[0])+'<span>'+o[1]+'</span></button>';
    return '<button type="button" class="design-opt" data-design-val="'+o[0]+'" aria-pressed="false">'+o[1]+'</button>';
  }).join("")+'</div></div>';
}
function buildDesigner(){
 var box=$("designGroups");if(!box||box.dataset.built)return;
 box.dataset.built="1";
 box.innerHTML=customOptionGroup("shape","身體形狀")+customOptionGroup("color","身體顏色")
  +customOptionGroup("eyes","眼睛")+customOptionGroup("antenna","觸角")
  +customOptionGroup("mouth","嘴巴")+customOptionGroup("arms","手臂")
  +customOptionGroup("tail","尾巴")+customOptionGroup("pattern","花紋")
  +customOptionGroup("accessory","配件");
 box.querySelectorAll("[data-design-key]").forEach(function(group){
   var key=group.dataset.designKey;
   group.querySelectorAll("[data-design-val]").forEach(function(btn){
     btn.onclick=function(){
       var v=btn.dataset.designVal;
       customDraft[key]=(key==="eyes"||key==="arms")?Number(v):v;
       renderDesigner();
     };
   });
 });
}
function renderDesigner(){
 buildDesigner();
 document.querySelectorAll("[data-design-key]").forEach(function(group){
   var key=group.dataset.designKey;
   group.querySelectorAll("[data-design-val]").forEach(function(btn){
     var on=String(customDraft[key])===btn.dataset.designVal;
     btn.classList.toggle("on",on);
     btn.setAttribute("aria-pressed",on?"true":"false");
   });
 });
 var nameInput=$("designName");
 if(nameInput&&document.activeElement!==nameInput)nameInput.value=customDraft.name;
 $("designPreview").innerHTML=customPetSVG(customDraft,"idle");
 $("designPreviewName").textContent=customDraft.name||"我的怪獸";
 /* 進化預覽：五階段都套用同一隻自訂怪獸 */
 var savedDesign=customDesign;
 customDesign=Object.assign({},customDraft);
 $("designEvo").innerHTML=EVO_STAGES.map(function(e){
   return '<div class="design-evo-step">'+petStageHTML("custom","idle",e.lv)
     +'<b>Lv.'+e.lv+'</b><span>'+e.name+'</span></div>';
 }).join("");
 customDesign=savedDesign;
}
function openDesigner(){
 if(typeof profile!=="undefined"&&profile.pet){toast("設計怪獸只有第一次建檔時可以。想要新怪獸，滿級後到「我的怪獸們」領養！");return}
 customDraft=Object.assign({},customDesign);
 $("designer").classList.remove("hidden");
 document.body.classList.add("gate-open");
 renderDesigner();
 $("designName").focus();
}
function closeDesigner(){
 $("designer").classList.add("hidden");
 if($("gate").classList.contains("hidden"))document.body.classList.remove("gate-open");
}
function saveCustomDesign(){
 customDraft.name=$("designName").value.trim().slice(0,8)||"我的怪獸";
 customDesign=sanitizeCustom(customDraft);
 try{localStorage.setItem("ma-custom-pet",JSON.stringify(customDesign))}catch(e){}
 refreshCustomPetEntry();
 gateSel.pet=customPetEntry;
 buildGate();gateCheck();
 closeDesigner();
 if(profile.pet){
   profile.pet=customPetEntry;
   document.querySelectorAll("[data-pet-live]").forEach(function(el){
     el.dataset.petId="";el.dataset.petLevel="";});
   $("petTag").innerHTML="陪學小怪獸 <b>"+esc(customDesign.name)+"</b> · 點我聽打氣話";
   $("petDesc").textContent=customPetEntry.desc;
   $("foxBubble").textContent="嗨，"+profile.name+"！我是"+customDesign.name+"，你親手設計的怪獸，今天一起複習吧！";
   var heroPet=$("foxImg");
   heroPet.title="點"+customDesign.name+"說話";
   heroPet.setAttribute("aria-label","陪學小怪獸"+customDesign.name+"，點一下聽打氣話");
   renderPet();
 }
 toast(customDesign.name+" 設計完成！已經選好牠陪你學習 ★");
}
var CUSTOM_RANDOM_NAMES=["小泡泡","阿捲","星星獸","小薄荷","咕嚕","小彩虹","阿圓","跳跳","小月亮","布丁獸","小旋風","糖糖獸"];
$("designOpenGate").onclick=openDesigner;
/* 小怪獸面板的「設計我的怪獸」已改成「怪獸衣櫥」（28 號檔）；設計怪獸從「換年級／名字／小怪獸」進入 */
$("designClose").onclick=closeDesigner;
$("designSave").onclick=saveCustomDesign;
$("designRandom").onclick=function(){
 var keys=["shape","color","eyes","antenna","mouth","arms","tail","pattern","accessory"];
 keys.forEach(function(k){
   var opts=CUSTOM_OPTS[k];
   customDraft[k]=opts[Math.floor(Math.random()*opts.length)][0];
 });
 renderDesigner();
};
$("designRandomName").onclick=function(){
 customDraft.name=CUSTOM_RANDOM_NAMES[Math.floor(Math.random()*CUSTOM_RANDOM_NAMES.length)];
 $("designName").value=customDraft.name;renderDesigner();
};
$("designName").addEventListener("input",function(){
 customDraft.name=this.value.slice(0,8);
 $("designPreviewName").textContent=customDraft.name||"我的怪獸";
});
$("designer").addEventListener("click",function(e){if(e.target===this)closeDesigner()});
document.addEventListener("keydown",function(e){
 if(e.key==="Escape"&&!$("designer").classList.contains("hidden"))closeDesigner();
});
/* ── 舊自訂怪獸：設計跟著進度碼；還原含自訂怪獸的進度碼時先補回這隻再還原 ── */
if(typeof encodeProgress==="function"&&typeof decodeProgress==="function"&&typeof encodeRawProgress==="function"){
 var _customEncodeProgress=encodeProgress;
 encodeProgress=function(){
   var code=_customEncodeProgress();
   var data=decodeProgress(code);
   if(!legacyCustomIn(data))return code;
   data.customPet=customDesign;
   return encodeRawProgress(data);
 };
 var _customRestoreProgress=restoreProgress;
 restoreProgress=function(code){
   var data=null;try{data=decodeProgress(code)}catch(e){}
   if(legacyCustomIn(data)){
     ensureCustomPet();
     if(data.customPet){
       customDesign=sanitizeCustom(data.customPet);
       try{localStorage.setItem("ma-custom-pet",JSON.stringify(customDesign))}catch(e){}
     }
     refreshCustomPetEntry();
   }
   _customRestoreProgress.apply(this,arguments);
   if(profile.pet&&profile.pet.id==="custom"){
     refreshCustomPetEntry();
     document.querySelectorAll("[data-pet-live]").forEach(function(el){el.dataset.petId="";el.dataset.petLevel=""});
     try{renderPet()}catch(e){}
   }
 };
}
refreshCustomPetEntry();
var _origPetSVG=petSVG;
petSVG=function(id,mood){
 if(id==="custom")return customPetSVG(customDesign,mood);
 return _origPetSVG(id,mood);
};
