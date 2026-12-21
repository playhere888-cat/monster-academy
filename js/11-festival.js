"use strict";
/* ═══════════ 台灣行事曆節慶主題：主題色／裝飾／怪獸配件／小知識卡／限定題 ═══════════
   曆法判斷在頁首引擎（window.__festCal）；這裡負責把主題套到版面。
   內容以民俗文化介紹為主，不含宗教儀式；228 莊重簡潔、中元溫和不恐怖、萬聖節可愛不恐怖。 */
var FEST={
newyear:{name:"元旦",badge:"★ 新年快樂・元旦主題 ★",greet:"新年快樂！一起許下新年願望",
 a:"#c25e3a",b:"#d99a2b",c:"#2e7d64",bg1:"#fdf3e3",bg2:"#e8f3ee",soft:"#fbe9d9",footer:"#7a4a2e",
 decor:"confetti",decorColors:["#c25e3a","#d99a2b","#2e7d64","#e8a294"],
 know:{t:"元旦小知識",body:"1 月 1 日是元旦，是一年的第一天。台灣許多地方會舉辦升旗典禮，大家一起迎接新的一年；很多人也會在這天寫下新年願望，提醒自己今年想完成的事。",
  fact:"「元」有開始的意思，「旦」是太陽升起的樣子，元旦就是新年第一個早晨。"},
 quiz:[["元旦是每年的哪一天？",["1 月 1 日","2 月 28 日","10 月 10 日","12 月 25 日"],0,"元旦是 1 月 1 日，是一年的第一天。"],
       ["元旦早上，台灣許多地方會舉辦什麼活動迎接新年？",["升旗典禮","划龍舟","提燈籠","吃月餅"],0,"元旦升旗是台灣迎接新年的常見活動。"],
       ["「元旦」的「元」是什麼意思？",["開始、第一","圓圓的","很遠","開心"],0,"「元」有開始、第一的意思。"]]},
cny:{name:"農曆春節",badge:"★ 恭喜發財・春節主題 ★",greet:"新年恭喜！一起來複習功課",
 a:"#b03a30",b:"#d99a2b",c:"#c2514a",bg1:"#fdf0e2",bg2:"#fbe7e0",soft:"#fbe3d3",footer:"#7c2d26",
 decor:"round",decorColors:["#c2514a","#d99a2b","#e8a294","#f3d9a4"],
 know:{t:"春節小知識",body:"農曆正月初一是春節，除夕夜全家人會圍爐吃年夜飯，初一穿新衣、說吉祥話，長輩會給晚輩紅包，祝福平安健康。門上貼春聯，紅色代表喜氣和好運。",
  fact:"傳說中的「年獸」怕紅色和鞭炮聲，所以過年要貼紅春聯、放鞭炮——這是流傳很久的民俗故事。"},
 quiz:[["春節是農曆的哪一天？",["正月初一","正月十五","五月初五","八月十五"],0,"春節是農曆正月初一，除夕是前一天晚上。"],
       ["除夕夜全家人一起吃年夜飯，叫做什麼？",["圍爐","賞月","踏青","猜燈謎"],0,"除夕圍爐是全家人團聚吃年夜飯的習俗。"],
       ["過年貼春聯、穿紅衣，紅色代表什麼？",["喜氣和好運","下雨","秋天","睡覺"],0,"紅色在春節代表喜氣、吉祥和好運。"]]},
lantern:{name:"元宵節",badge:"★ 元宵提燈・燈節主題 ★",greet:"元宵快樂！提燈籠、猜燈謎",
 a:"#b04a6b",b:"#e0a83c",c:"#7a5aa0",bg1:"#fbf0f4",bg2:"#fdf6e3",soft:"#f7e3ec",footer:"#6e3550",
 decor:"round",decorColors:["#e8a2b8","#e0a83c","#a79ac4","#f3d9a4"],
 know:{t:"元宵小知識",body:"農曆正月十五是元宵節，也是春節的最後一天。大家會提燈籠、看花燈、猜燈謎，還會吃圓圓的湯圓，代表全家人團團圓圓。平溪放天燈，把願望寫在燈上飛上天空。",
  fact:"湯圓是「包」出來的，元宵是「搖」出來的，做法不一樣喔！"},
 quiz:[["元宵節是農曆的哪一天？",["正月十五","正月初一","七月十五","八月十五"],0,"元宵節是農曆正月十五。"],
       ["元宵節大家會提著什麼逛街看花燈？",["燈籠","雨傘","風箏","書包"],0,"提燈籠、看花燈是元宵節的習俗。"],
       ["元宵節吃圓圓的湯圓，代表什麼意思？",["團團圓圓","考試第一名","長高","下雨"],0,"圓圓的湯圓代表全家人團圓。"]]},
solemn228:{name:"228 和平紀念日",badge:"和平紀念日・珍惜和平",greet:"今天是和平紀念日，一起珍惜和平",
 a:"#4a6b7c",b:"#7d99a8",c:"#c9d6dc",bg1:"#eef3f5",bg2:"#f4f6f5",soft:"#e3ecef",footer:"#3d5563",
 decor:"none",decorColors:[],
 know:{t:"和平紀念日小知識",body:"2 月 28 日是和平紀念日。很多年前，台灣發生了讓人難過的事件，許多人因此受傷、失去家人。為了記得這段歷史、提醒大家珍惜和平與互相尊重，政府把這一天訂為和平紀念日。",
  fact:"白色百合花是和平與純潔的象徵，紀念活動中常常看得到。"},
 quiz:[["2 月 28 日和平紀念日提醒我們什麼事？",["珍惜和平、互相尊重","吃湯圓","放煙火慶祝","提燈籠"],0,"和平紀念日提醒我們珍惜和平、尊重每一個人。"],
       ["哪一種花常被用來象徵和平與純潔？",["白色百合花","向日葵","玫瑰花","牽牛花"],0,"白色百合花象徵和平與純潔。"],
       ["和平紀念日這一天，適合用什麼心情來紀念？",["安靜、尊重地記得歷史","大聲吵鬧","開派對慶祝","放鞭炮"],0,"這一天適合安靜、莊重地記得歷史，珍惜現在的和平。"]]},
children:{name:"兒童節",badge:"★ 兒童節快樂 ★",greet:"兒童節快樂！今天也要開心學習",
 a:"#2e8b74",b:"#e07a4f",c:"#5d9db8",bg1:"#e8f6f0",bg2:"#fdf3e3",soft:"#dcf0e4",footer:"#1f6f5f",
 decor:"confetti",decorColors:["#2e8b74","#e07a4f","#5d9db8","#f0b84a"],
 know:{t:"兒童節小知識",body:"4 月 4 日是兒童節，是專屬於小朋友的日子。兒童節提醒大人：每個孩子都有被照顧、受教育、安心長大的權利。學校常在這天辦活動，讓大家開心玩、快樂學。",
  fact:"台灣的兒童節在 4 月 4 日，剛好和清明節接近，常常連成假期，全家人一起出遊。"},
 quiz:[["兒童節是每年的哪一天？",["4 月 4 日","5 月 1 日","6 月 1 日","9 月 28 日"],0,"台灣的兒童節是 4 月 4 日。"],
       ["兒童節提醒大人什麼事？",["照顧孩子、讓孩子安心長大","多加班","少睡覺","不要上學"],0,"每個孩子都有被照顧和受教育的權利。"],
       ["下面哪一個是小朋友的權利？",["受教育、安心學習","不用刷牙","整天打電動","不用睡覺"],0,"受教育是每個孩子重要的權利。"]]},
qingming:{name:"清明節",badge:"★ 清明春遊・踏青主題 ★",greet:"清明時節，一起認識春天",
 a:"#4a7c59",b:"#8fb08a",c:"#d9a0a8",bg1:"#eef6ec",bg2:"#f7f3e8",soft:"#e2efe0",footer:"#3c6449",
 decor:"petal",decorColors:["#a8c69a","#d9a0a8","#cfe0c0","#f2d7dc"],
 know:{t:"清明小知識",body:"清明是春天的節氣，天氣變暖、草木長出新芽。清明節大家會掃墓、懷念家人，也會趁著好天氣出門踏青、放風箏。有些地方會吃潤餅，把春天的蔬菜捲起來吃。",
  fact:"「清明時節雨紛紛」是唐朝詩人杜牧的詩句，描寫清明常下毛毛雨。"},
 quiz:[["清明節大家會做什麼懷念家人？",["掃墓","划龍舟","賞月","提燈籠"],0,"清明掃墓是懷念家人的習俗。"],
       ["清明是哪一個季節的節氣？",["春天","夏天","秋天","冬天"],0,"清明是春天的節氣，草木開始長新芽。"],
       ["「清明時節雨紛紛」是誰的詩句？",["杜牧","李白","蘇軾","王維"],0,"這是唐朝詩人杜牧《清明》裡的句子。"]]},
mothers:{name:"母親節",badge:"★ 母親節快樂 ★",greet:"母親節快樂！記得跟媽媽說謝謝",
 a:"#b85c7e",b:"#e8a2b8",c:"#8fb08a",bg1:"#fdf0f4",bg2:"#f3f7ec",soft:"#f9e2ea",footer:"#8a4460",
 decor:"petal",decorColors:["#e8a2b8","#f2c4d4","#a8c69a","#f9e2ea"],
 know:{t:"母親節小知識",body:"五月的第二個星期日是母親節。大家會送媽媽康乃馨、做卡片，或幫忙做家事，謝謝媽媽每天的照顧。說一句「謝謝你」和給媽媽一個擁抱，就是最好的禮物。",
  fact:"康乃馨是母親節的代表花，粉紅色的康乃馨代表感謝與愛。"},
 quiz:[["母親節是五月的哪一天？",["第二個星期日","第一個星期日","最後一天","5 月 1 日"],0,"母親節是五月的第二個星期日。"],
       ["母親節最常送媽媽什麼花？",["康乃馨","向日葵","荷花","梅花"],0,"康乃馨是母親節的代表花。"],
       ["母親節可以怎麼謝謝媽媽？",["做卡片、幫忙做家事","把房間弄亂","大聲吵架","不理媽媽"],0,"做卡片、幫忙做家事，都是謝謝媽媽的好方法。"]]},
dragonboat:{name:"端午節",badge:"★ 端午安康・龍舟主題 ★",greet:"端午安康！一起吃粽子、看龍舟",
 a:"#2e7d64",b:"#d98a4a",c:"#5d9db8",bg1:"#e6f4ee",bg2:"#fdf3e3",soft:"#d8eee2",footer:"#1e5c4a",
 decor:"round",decorColors:["#2e7d64","#d98a4a","#5d9db8","#f0d9a8"],
 know:{t:"端午小知識",body:"農曆五月初五是端午節。大家會吃粽子、看龍舟比賽，還會立蛋、戴香包。傳說端午節和古代詩人屈原有關，大家划龍舟、投粽子來紀念他，慢慢變成今天的習俗。",
  fact:"端午節中午把雞蛋立起來，據說可以帶來一整年的好運，試試看你能不能立成功！"},
 quiz:[["端午節是農曆的哪一天？",["五月初五","正月十五","七月十五","八月十五"],0,"端午節是農曆五月初五。"],
       ["端午節大家會吃什麼食物？",["粽子","月餅","湯圓","年糕"],0,"吃粽子是端午節的習俗。"],
       ["端午節河邊常舉辦什麼比賽？",["龍舟比賽","游泳比賽","釣魚比賽","跑步比賽"],0,"划龍舟比賽是端午節最熱鬧的活動。"]]},
fathers:{name:"父親節",badge:"★ 父親節快樂 ★",greet:"父親節快樂！記得跟爸爸說謝謝",
 a:"#3d6b8a",b:"#d99a2b",c:"#7fa8c4",bg1:"#eaf2f8",bg2:"#f7f3e8",soft:"#dcebf5",footer:"#2e526b",
 decor:"round",decorColors:["#3d6b8a","#d99a2b","#7fa8c4","#f0d9a8"],
 know:{t:"父親節小知識",body:"8 月 8 日是台灣的父親節，因為「八八」聽起來像「爸爸」，所以又叫八八節。這天可以做卡片給爸爸、陪爸爸散步聊天，謝謝爸爸每天辛苦工作、照顧家人。",
  fact:"很多國家的父親節在六月，台灣因為「八八」諧音，選在 8 月 8 日，很特別喔！"},
 quiz:[["台灣的父親節是每年的哪一天？",["8 月 8 日","6 月 8 日","5 月 8 日","9 月 8 日"],0,"台灣父親節是 8 月 8 日，又叫八八節。"],
       ["為什麼台灣選 8 月 8 日當父親節？",["「八八」聽起來像「爸爸」","天氣最涼","學校放假","爸爸生日"],0,"「八八」和「爸爸」諧音，所以選這天。"],
       ["父親節可以怎麼謝謝爸爸？",["做卡片、陪爸爸聊天","把玩具弄壞","不跟爸爸說話","大聲吵架"],0,"做卡片、陪爸爸聊天，都是很好的感謝方式。"]]},
zhongyuan:{name:"中元節",badge:"★ 中元感恩・分享主題 ★",greet:"中元節，一起練習分享與感恩",
 a:"#7a6a9c",b:"#e0b45c",c:"#a79ac4",bg1:"#f1eef8",bg2:"#fdf6e3",soft:"#e6e0f2",footer:"#574a75",
 decor:"round",decorColors:["#a79ac4","#e0b45c","#c9bfe0","#f3d9a4"],
 know:{t:"中元小知識",body:"農曆七月十五是中元節。台灣許多社區會準備食物，分享給需要的人，也感謝過去幫助過我們的人。中元節最重要的精神是分享與感恩：把好吃的、好用的分給別人，大家一起平安。",
  fact:"基隆中元祭是台灣很有名的民俗活動，有放水燈的傳統，燈在海上漂著，祈求平安。"},
 quiz:[["中元節是農曆的哪一天？",["七月十五","正月十五","五月初五","八月十五"],0,"中元節是農曆七月十五。"],
       ["中元節最重要的精神是什麼？",["分享與感恩","比賽跑步","吃月餅","提燈籠猜謎"],0,"中元節的精神是把食物和好意分享給別人。"],
       ["分享可以怎麼做？",["把點心分給同學一起吃","把玩具藏起來","不理朋友","搶別人的東西"],0,"把東西分給別人一起享用，就是分享。"]]},
midautumn:{name:"中秋節",badge:"★ 中秋快樂・月亮主題 ★",greet:"中秋快樂！一起賞月吃月餅",
 a:"#3d5a80",b:"#e8b13c",c:"#8fb0d9",bg1:"#eaf0f8",bg2:"#fdf6e3",soft:"#dce8f5",footer:"#2e4460",
 decor:"round",decorColors:["#e8b13c","#8fb0d9","#f3d9a4","#c9d9ee"],
 know:{t:"中秋小知識",body:"農曆八月十五是中秋節，這天的月亮又圓又亮。大家會全家一起賞月、吃月餅和柚子，台灣還流行中秋烤肉。傳說月亮上有玉兔在搗藥，是流傳很久的民俗故事。",
  fact:"月餅圓圓的，代表全家人團圓；柚子的「柚」和「佑」同音，代表保佑平安。"},
 quiz:[["中秋節是農曆的哪一天？",["八月十五","正月十五","五月初五","七月十五"],0,"中秋節是農曆八月十五。"],
       ["中秋節大家會一起看什麼？",["又圓又亮的月亮","流星雨","彩虹","日出"],0,"中秋賞月，看又圓又亮的月亮。"],
       ["中秋節常吃圓圓的月餅，代表什麼？",["全家人團圓","考試滿分","長高","下雨"],0,"圓圓的月餅代表團圓。"]]},
teachers:{name:"教師節",badge:"★ 教師節快樂 ★",greet:"教師節快樂！記得謝謝老師",
 a:"#7c5a36",b:"#c98a4a",c:"#7fa383",bg1:"#f8f1e4",bg2:"#eef6ec",soft:"#f0e4cf",footer:"#5f4527",
 decor:"petal",decorColors:["#c98a4a","#a8c69a","#e8cba0","#f0e4cf"],
 know:{t:"教師節小知識",body:"9 月 28 日是教師節，傳統上這天是紀念大教育家孔子的日子。老師每天教我們知識、陪我們長大，這天可以做卡片給老師，說一聲「老師，謝謝您！」",
  fact:"孔子是兩千多年前的教育家，他說「有教無類」，意思是每個人都應該有學習的機會。"},
 quiz:[["教師節是每年的哪一天？",["9 月 28 日","4 月 4 日","8 月 8 日","10 月 10 日"],0,"教師節是 9 月 28 日。"],
       ["教師節傳統上紀念哪一位大教育家？",["孔子","屈原","鄭成功","孫悟空"],0,"教師節紀念教育家孔子。"],
       ["教師節可以怎麼謝謝老師？",["做卡片、說謝謝","上課吵鬧","不寫作業","把教室弄亂"],0,"做卡片和說謝謝，是感謝老師的好方法。"]]},
national:{name:"國慶日",badge:"★ 國慶快樂・雙十主題 ★",greet:"國慶快樂！一起認識我們的國家",
 a:"#2e5a8a",b:"#c2514a",c:"#d99a2b",bg1:"#eaf1f8",bg2:"#fdf3e9",soft:"#dce8f5",footer:"#24466b",
 decor:"confetti",decorColors:["#2e5a8a","#c2514a","#ffffff","#d99a2b"],
 know:{t:"國慶小知識",body:"10 月 10 日是國慶日，又叫雙十節。台灣各地會掛國旗、辦慶祝活動，總統府前有國慶大會和表演。國旗上有紅、藍、白三種顏色，藍色裡有白色的太陽。",
  fact:"「雙十」是因為 10 月 10 日有兩個「十」，把兩個十疊起來看，就像「雙十」的由來。"},
 quiz:[["國慶日是每年的哪一天？",["10 月 10 日","1 月 1 日","4 月 4 日","12 月 25 日"],0,"國慶日是 10 月 10 日，又叫雙十節。"],
       ["我們的國旗上有哪三種顏色？",["紅、藍、白","紅、黃、綠","黑、白、灰","粉紅、紫、橘"],0,"國旗是紅、藍、白三色，藍色裡有白色太陽。"],
       ["國慶日為什麼又叫雙十節？",["10 月 10 日有兩個「十」","有十個太陽","放十天假","吃十個月餅"],0,"10 月 10 日兩個十，所以叫雙十節。"]]},
halloween:{name:"萬聖節",badge:"★ 萬聖節快樂・南瓜主題 ★",greet:"萬聖節快樂！一起裝扮玩遊戲",
 a:"#6b4a8a",b:"#e07a2e",c:"#4a7c59",bg1:"#f3eef8",bg2:"#fdf0e2",soft:"#e8def2",footer:"#4e3566",
 decor:"round",decorColors:["#e07a2e","#a79ac4","#f0b84a","#c9bfe0"],
 know:{t:"萬聖節小知識",body:"10 月 31 日是萬聖節，是從國外傳來的節日。小朋友會裝扮成喜歡的角色，提著南瓜燈，玩「不給糖就搗蛋」的遊戲。裝扮要可愛又安全，晚上出門記得跟大人一起喔！",
  fact:"「不給糖就搗蛋」的英文是 Trick or treat，是萬聖節最有名的句子。"},
 quiz:[["萬聖節是每年的哪一天？",["10 月 31 日","12 月 25 日","2 月 14 日","4 月 1 日"],0,"萬聖節是 10 月 31 日。"],
       ["萬聖節最常見的裝飾是什麼？",["南瓜燈","聖誕樹","燈籠","粽子"],0,"南瓜燈是萬聖節的代表裝飾。"],
       ["「不給糖就搗蛋」的英文怎麼說？",["Trick or treat","Happy birthday","Thank you","Good night"],0,"Trick or treat 是萬聖節要糖果時說的話。"]]},
dongzhi:{name:"冬至",badge:"★ 冬至團圓・湯圓主題 ★",greet:"冬至快樂！一起吃湯圓",
 a:"#3d6b7c",b:"#e8a294",c:"#f0d9a8",bg1:"#eaf3f6",bg2:"#fdf6e3",soft:"#dcecf0",footer:"#2e5260",
 decor:"snow",decorColors:["#ffffff","#ffffff","#f2d7dc","#f3d9a4"],
 know:{t:"冬至小知識",body:"冬至是冬天的一個節氣，這天白天最短、夜晚最長，過了冬至，白天會慢慢變長。台灣人冬至會吃湯圓，圓圓的湯圓代表團圓和圓滿，吃了湯圓就長大一歲。",
  fact:"冬至這天太陽最晚升起、最早下山，是北半球白天最短的一天。"},
 quiz:[["冬至這天有什麼特別？",["白天最短、夜晚最長","白天最長","月亮最圓","雨下最大"],0,"冬至是北半球白天最短的一天。"],
       ["台灣人冬至會吃什麼？",["湯圓","粽子","月餅","潤餅"],0,"冬至吃湯圓，代表團圓圓滿。"],
       ["過了冬至之後，白天會怎麼變？",["慢慢變長","慢慢變短","完全不變","消失"],0,"冬至之後，白天一天比一天長。"]]},
xmas:{name:"聖誕節",badge:"★ 怪獸星球聖誕季 ★",greet:"聖誕快樂！一起來複習功課",
 a:"#1e6b57",b:"#bf5348",c:"#d99a2b",bg1:"#d9edf5",bg2:"#e7f3ea",soft:"#fdf3e9",footer:"#24584a",
 decor:"snow",decorColors:["#ffffff","#ffffff","#ffffff","#f3d9a4"],
 know:{t:"聖誕小知識",body:"12 月 25 日是聖誕節。大家會布置聖誕樹、掛彩燈、交換禮物，街上到處都是閃亮的燈飾。聖誕節最重要的精神是分享與感謝，把溫暖送給身邊的人。",
  fact:"聖誕樹上掛的星星，代表指引方向的星光；樹下放禮物，是分享快樂的意思。"},
 quiz:[["聖誕節是每年的哪一天？",["12 月 25 日","12 月 31 日","1 月 1 日","10 月 31 日"],0,"聖誕節是 12 月 25 日。"],
       ["聖誕節大家會布置什麼樹？",["聖誕樹","櫻花樹","椰子樹","榕樹"],0,"布置聖誕樹、掛彩燈是聖誕節的習俗。"],
       ["聖誕節最重要的精神是什麼？",["分享與感謝","比賽跑步","吃粽子","掃墓"],0,"分享快樂、感謝身邊的人，是聖誕節的精神。"]]},
eve:{name:"跨年",badge:"★ 跨年倒數・迎接新年 ★",greet:"跨年倒數！一起迎接新的一年",
 a:"#2e3a6b",b:"#e8b13c",c:"#7a8ac4",bg1:"#eceef8",bg2:"#fdf6e3",soft:"#dde2f2",footer:"#232c52",
 decor:"confetti",decorColors:["#e8b13c","#7a8ac4","#e8a294","#ffffff"],
 know:{t:"跨年小知識",body:"12 月 31 日是跨年夜，大家會一起倒數「3、2、1」，迎接新的一年。台北 101 大樓的跨年煙火很有名，許多人會到現場或看電視一起倒數。小朋友記得早點睡，夢裡迎接新年也一樣開心！",
  fact:"跨年倒數結束的那一秒，就是新年 1 月 1 日的開始。"},
 quiz:[["跨年夜是每年的哪一天？",["12 月 31 日","12 月 25 日","1 月 31 日","10 月 31 日"],0,"12 月 31 日是跨年夜，隔天就是元旦。"],
       ["台灣哪一棟大樓的跨年煙火最有名？",["台北 101","總統府","學校大樓","燈塔"],0,"台北 101 的跨年煙火很有名。"],
       ["跨年倒數「3、2、1」之後，是什麼日子？",["新年元旦","聖誕節","兒童節","中秋節"],0,"倒數結束就是 1 月 1 日元旦。"]]}
};

var FEST_SUBJ={children:"生活",mothers:"生活",fathers:"生活",teachers:"生活",halloween:"英文"};
var festCurrent=null,festPreview=null;
var festOverride=window.__festOverride||"";
if(typeof LS!=="undefined")LS.festOverride=festOverride;
function festFmt(d){return (d.getMonth()+1)+" 月 "+d.getDate()+" 日"}
function festRangeText(id){
  var y=new Date().getFullYear(),cal=window.__festCal.yearCalendar(y),item=null;
  cal.forEach(function(x){if(x.id===id)item=x});
  if(!item||!item.start)return "";
  if(item.start.getTime()===item.end.getTime())return festFmt(item.day);
  return festFmt(item.start)+" – "+festFmt(item.end);
}
function festBuildDecor(f){
  var old=document.querySelector(".fest-fall,.snowfall");
  if(old)old.remove();
  if(!f||f.decor==="none")return;
  if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  var layer=document.createElement("div");
  layer.className="fest-fall";layer.setAttribute("aria-hidden","true");
  var count=window.innerWidth<640?16:28,html="";
  var shape=f.decor==="snow"?"round":f.decor;
  for(var i=0;i<count;i++){
    var left=(i*37.7+11)%100,
        size=f.decor==="confetti"?7+(i*7)%6:5+(i*7)%7,
        dur=15+(i*13)%12,delay=-((i*29)%26),
        sway=((i*17)%49)-24,op=(0.5+((i*11)%40)/100).toFixed(2),
        color=f.decorColors[i%f.decorColors.length],
        h=f.decor==="confetti"?Math.round(size*0.55):size;
    html+='<i class="'+shape+'" style="left:'+left.toFixed(1)+'%;width:'+size+'px;height:'+h
      +'px;background:'+color+';opacity:'+op+';animation-duration:'+dur+'s;animation-delay:'
      +delay+'s;--sway:'+sway+'px"></i>';
  }
  layer.innerHTML=html;
  document.body.appendChild(layer);
}
function festRefreshPets(){
  document.querySelectorAll("[data-pet-live]").forEach(function(el){delete el.dataset.petLevel});
  if(window.syncLivePets)syncLivePets();
  var gate=document.getElementById("gate");
  if(gate&&!gate.classList.contains("hidden")&&typeof buildGate==="function")buildGate();
}
function festRenderCard(){
  var box=document.getElementById("festCard");
  if(!box)return;
  var f=festCurrent?FEST[festCurrent]:null;
  if(f){
    var range=festRangeText(festCurrent);
    var dailyN=festCurrent==="solemn228"?1:2;
    box.innerHTML='<div class="fest-card"><div class="fc-top">'
      +'<span class="fc-badge">'+esc(f.name)+'</span>'
      +(range?'<span class="fc-date">主題期間：'+esc(range)+'</span>':"")
      +(festPreview?'<span class="fc-date">（家長預覽中）</span>':"")
      +'</div><h2>'+esc(f.know.t)+'</h2><p>'+esc(f.know.body)+'</p>'
      +'<p class="fc-fact"><b>小知識：</b>'+esc(f.know.fact)+'</p>'
      +'<div class="fc-actions"><a class="btn solid" href="#challenge" data-daily-bonus="1">'
      +iconSVG("calendar-sun")+'去玩每日挑戰</a>'
      +'<span class="fc-note">今天的每日挑戰裡有 '+dailyN+' 題'+esc(f.name)+'限定小知識題</span>'
      +'<a class="btn ghost" href="#calendar">'+iconSVG("calendar-star")+'看行事曆</a></div></div>';
  }else{
    var next=window.__festCal.nextFestival(new Date());
    if(next&&FEST[next.id]){
      box.innerHTML='<div class="fest-next">'+iconSVG("calendar-star")
        +'<span>下一個節慶：<b>'+esc(FEST[next.id].name)+'</b>（'+festFmt(next.day)
        +'）— 到時候版面會自動換裝，還有小知識卡和限定題目喔！</span>'
        +'<a href="#calendar" style="font-weight:900;color:var(--green)">看行事曆</a></div>';
    }else box.innerHTML="";
  }
}
function applyFest(id,opts){
  opts=opts||{};
  festCurrent=(id&&FEST[id])?id:null;
  festPreview=opts.preview?festCurrent:null;
  window.__festId=festCurrent;
  window.__festAccessory=festCurrent;
  var el=document.documentElement,f=festCurrent?FEST[festCurrent]:null;
  window.__festCal.ids.forEach(function(x){el.classList.remove("fest-"+x)});
  el.classList.toggle("fest-on",!!f);
  el.classList.toggle("xmas",festCurrent==="xmas");
  el.classList.toggle("fest-solemn",festCurrent==="solemn228");
  if(festCurrent)el.classList.add("fest-"+festCurrent);
  if(festCurrent)el.dataset.festival=festCurrent;else delete el.dataset.festival;
  var vars={"--fest-a":"a","--fest-b":"b","--fest-c":"c","--fest-bg1":"bg1",
    "--fest-bg2":"bg2","--fest-soft":"soft","--fest-footer":"footer"};
  Object.keys(vars).forEach(function(k){
    if(f)el.style.setProperty(k,f[vars[k]]);else el.style.removeProperty(k);
  });
  var meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.setAttribute("content",f?f.a:"#1f6f5f");
  var badge=document.getElementById("festBadge");
  if(badge)badge.textContent=f?f.badge:"";
  var heroBadge=document.getElementById("heroFestBadge");
  if(heroBadge)heroBadge.textContent=f?f.badge:"";
  /* 首頁標語跟著節慶換（沒有節慶時恢復原本標語） */
  var SLOGAN={newyear:"新年新希望，天天進步",cny:"新春學習，步步高升",lantern:"提燈猜謎，越學越亮",
    solemn228:"珍惜和平，用心學習",children:"開心長大，快樂學習",qingming:"踏青賞春，學習有趣",
    mothers:"謝謝媽媽，用心學習",dragonboat:"划龍舟，學習向前衝",fathers:"謝謝爸爸，用心學習",
    zhongyuan:"學會分享，懂得感恩",midautumn:"中秋賞月，學習好快樂",teachers:"謝謝老師，認真學習",
    national:"認識台灣，快樂學習",halloween:"南瓜點燈，學習不怕難",dongzhi:"吃湯圓，學習好圓滿",
    xmas:"聖誕快樂，學習好快樂",eve:"迎接新年，學習再升級"};
  var slogan=document.querySelector(".hero .slogan");
  if(slogan){
    var star='<span class="slogan-star" aria-hidden="true">★</span>';
    var txt=(festCurrent&&SLOGAN[festCurrent])||"快樂學習，學習好快樂";
    if(slogan.dataset.txt!==txt){slogan.dataset.txt=txt;slogan.innerHTML=star+txt+star}
  }
  var small=document.getElementById("heroSmall");
  if(small)small.textContent=f?f.greet:"嗨！一起來複習功課";
  ["entryImgPlanet","entryImgWorksheet"].forEach(function(imgId){
    var img=document.getElementById(imgId);
    if(!img)return;
    if(festCurrent==="xmas"&&img.dataset.xmasSrc){
      img.src=img.dataset.xmasSrc;img.alt=img.dataset.xmasAlt||img.alt;
    }else if(img.dataset.normalSrc){
      img.src=img.dataset.normalSrc;img.alt=img.dataset.normalAlt||img.alt;
    }
  });
  festBuildDecor(f);
  festRenderCard();
  festRefreshPets();
  festRenderPreviewChip();
  festRenderAdmin();
  var dailyBox=document.getElementById("chDailyBox");
  if(dailyBox&&!dailyBox.classList.contains("hidden")&&typeof renderDailyBox==="function")renderDailyBox();
  if(window.__renderCalendar)window.__renderCalendar();
}
function festAutoId(){
  if(festOverride==="none")return null;
  if(festOverride&&FEST[festOverride])return festOverride;
  return window.__festCal.activeOn(new Date());
}
function festSaveOverride(v){
  festOverride=v;window.__festOverride=v;
  if(typeof LS!=="undefined")LS.festOverride=v;
  try{
    if(v)localStorage.setItem("ma-fest-override",v);
    else localStorage.removeItem("ma-fest-override");
  }catch(e){}
}
function festRenderPreviewChip(){
  var chip=document.getElementById("festPreviewChip");
  if(!festPreview){if(chip)chip.remove();return}
  if(!chip){
    chip=document.createElement("div");
    chip.id="festPreviewChip";chip.className="fest-preview-chip";
    chip.setAttribute("role","status");
    document.body.appendChild(chip);
  }
  chip.innerHTML="<span>預覽中："+esc(FEST[festPreview].name)+"主題</span>"
    +'<button type="button" id="festPreviewChipEnd">結束預覽</button>';
  document.getElementById("festPreviewChipEnd").onclick=function(){applyFest(festAutoId())};
}
/* ── 每日挑戰限定題 ── */
window.__festDailyCount=function(){return festCurrent?(festCurrent==="solemn228"?1:2):0};
window.__festDailyNote=function(){
  if(!festCurrent)return "";
  var n=window.__festDailyCount();
  return "今天是"+FEST[festCurrent].name+"，裡面有 "+n+" 題節慶小知識限定題，答對學文化知識！";
};
window.__festDailyQuestions=function(g){
  if(!festCurrent)return[];
  var f=FEST[festCurrent],n=window.__festDailyCount();
  var idx=n===1?[0]:(g<=2?[0,1]:g<=4?[0,2]:[1,2]);
  return idx.map(function(i){
    var q=f.quiz[i];
    var raw={q:q[0],opts:q[1].slice(),ans:q[2],ex:q[3],
      subj:FEST_SUBJ[festCurrent]||"社會"};
    return typeof finalizeBankQ==="function"?finalizeBankQ(raw,g):raw;
  });
};
/* ── 家長後台：節慶主題設定 ── */
function festRenderAdmin(){
  var grid=document.getElementById("festAdminGrid");
  if(!grid)return;
  var y=new Date().getFullYear();
  var cal={};
  window.__festCal.yearCalendar(y).forEach(function(x){cal[x.id]=x});
  var order=window.__festCal.yearCalendar(y).map(function(x){return x.id});
  grid.innerHTML=order.map(function(id){
    var f=FEST[id],c=cal[id];
    var range=c?(c.start.getTime()===c.end.getTime()?festFmt(c.day)
      :festFmt(c.start)+" – "+festFmt(c.end)):"";
    return '<button class="fest-admin-btn'+(festCurrent===id?" on":"")
      +'" type="button" data-fest-preview="'+id+'">'
      +'<span class="sw"><i style="background:'+f.a+'"></i><i style="background:'+f.b
      +'"></i><i style="background:'+f.c+'"></i></span>'
      +esc(f.name)+"<small>今年 "+esc(range)+"・點我預覽</small></button>";
  }).join("");
  grid.querySelectorAll("[data-fest-preview]").forEach(function(b){
    b.onclick=function(){
      applyFest(b.dataset.festPreview,{preview:true});
      var msg=document.getElementById("festFormMsg");
      if(msg)msg.textContent="正在預覽「"+FEST[b.dataset.festPreview].name
        +"」主題，捲到頁面最上方看版面；按「結束預覽」回到自動排程。";
      toast("預覽"+FEST[b.dataset.festPreview].name+"主題中");
    };
  });
  var sel=document.getElementById("festModeSelect");
  if(sel){
    /* 選單補上各節慶強制選項（只建一次） */
    if(!sel.dataset.built){
      order.forEach(function(id){
        var o=document.createElement("option");
        o.value=id;o.textContent="固定顯示："+FEST[id].name+"主題";
        sel.appendChild(o);
      });
      sel.dataset.built="1";
    }
    sel.value=festOverride||"";
  }
  var status=document.getElementById("festStatus");
  if(status){
    var todayId=window.__festCal.activeOn(new Date());
    var next=window.__festCal.nextFestival(new Date());
    status.innerHTML="目前顯示：<b>"+(festCurrent?FEST[festCurrent].name+"主題":"平常版")+"</b>"
      +(festPreview?"（家長預覽中）":festOverride==="none"?"（家長設定平常版）"
        :festOverride?"（家長固定顯示）":"（自動依行事曆）")
      +"・今天行事曆：<b>"+(todayId?FEST[todayId].name:"平常日")+"</b>"
      +(next&&FEST[next.id]?"・下一個節慶：<b>"+FEST[next.id].name+"</b>（"+festFmt(next.day)+"）":"");
  }
  var endBtn=document.getElementById("festPreviewEnd");
  if(endBtn)endBtn.classList.toggle("hidden",!festPreview);
}
(function festAdminWire(){
  var save=document.getElementById("festModeSave");
  if(save)save.onclick=function(){
    var sel=document.getElementById("festModeSelect");
    festSaveOverride(sel?sel.value:"");
    applyFest(festAutoId());
    var msg=document.getElementById("festFormMsg");
    if(msg)msg.textContent=festOverride==="none"
      ?"已設定為平常版，節慶期間也不會換裝；想恢復自動，選「自動依台灣行事曆」再套用。"
      :festOverride?"已固定顯示「"+FEST[festOverride].name+"」主題，直到家長改回自動為止。"
      :"已回到自動依台灣行事曆，節慶到了會自動換裝，過後自動回平常版。";
    toast("節慶主題設定已套用");
  };
  var end=document.getElementById("festPreviewEnd");
  if(end)end.onclick=function(){applyFest(festAutoId())};
})();
/* 入口圖記住平常版，方便主題切換時換回 */
["entryImgPlanet","entryImgWorksheet"].forEach(function(id){
  var img=document.getElementById(id);
  if(img&&!img.dataset.normalSrc){
    img.dataset.normalSrc=img.getAttribute("src");
    img.dataset.normalAlt=img.alt;
  }
});

/* ═══════════ 怪獸行事曆：節慶排程＋考試預估＋寒暑假＋家長自訂 ═══════════ */
if(typeof LS!=="undefined"&&!Array.isArray(LS.calEvents))LS.calEvents=[];
function calLoadLocal(){
  try{
    var raw=localStorage.getItem("ma-cal-events");
    if(raw){var arr=JSON.parse(raw);if(Array.isArray(arr))LS.calEvents=calNormEvents(arr)}
  }catch(e){}
}
function calSaveLocal(){
  try{localStorage.setItem("ma-cal-events",JSON.stringify(LS.calEvents))}catch(e){}
}
function calNormEvents(arr){
  return (Array.isArray(arr)?arr:[]).slice(0,60).filter(function(e){
    return e&&typeof e.title==="string"&&e.title.trim()
      &&/^\d{4}-\d{2}-\d{2}$/.test(e.start||"");
  }).map(function(e){
    var kinds=["學校活動","考試日","假期","其他"];
    return{id:String(e.id||("c"+Math.random().toString(36).slice(2,9))).slice(0,20),
      title:String(e.title).slice(0,30),
      kind:kinds.indexOf(e.kind)>=0?e.kind:"其他",
      start:e.start,
      end:/^\d{4}-\d{2}-\d{2}$/.test(e.end||"")&&e.end>=e.start?e.end:"",
      note:String(e.note||"").slice(0,60)};
  });
}
function calParse(s){var p=s.split("-").map(Number);return new Date(p[0],p[1]-1,p[2])}
function calDayOnly(d){return new Date(d.getFullYear(),d.getMonth(),d.getDate())}
function calDays(a,b){return Math.round((calDayOnly(a)-calDayOnly(b))/86400000)}
var CAL_WEEK=["日","一","二","三","四","五","六"];
function calItems(){
  var today=calDayOnly(new Date());
  var horizon=new Date(today);horizon.setMonth(horizon.getMonth()+12);
  var items=[],y=today.getFullYear();
  /* 節慶：今年＋明年，取進行中與未來 12 個月 */
  [y,y+1].forEach(function(yy){
    window.__festCal.yearCalendar(yy).forEach(function(x){
      if(x.end<today||x.start>horizon)return;
      items.push({type:"fest",id:x.id,title:FEST[x.id].name,
        start:x.start,end:x.end,day:x.day,
        note:x.id==="dongzhi"
          ?"節慶日 "+festFmt(x.day)+"（星期"+CAL_WEEK[x.day.getDay()]
            +"）・在聖誕主題期間內，版面維持聖誕主題；冬至吃湯圓，家長可在後台預覽冬至主題"
          :"節慶日 "+festFmt(x.day)+"（星期"+CAL_WEEK[x.day.getDay()]+"）・主題版面 "
          +festFmt(x.start)+(x.start.getTime()===x.end.getTime()?"":" – "+festFmt(x.end))
          +"，含小知識卡與每日挑戰限定題"});
    });
  });
  /* 考試預估（沿用考前衝刺的常見時程）；家長設定考試日時取代最近一次預估 */
  if(typeof autoExams==="function"){
    var manual=(typeof LS!=="undefined"&&LS.examOverride&&LS.examOverride.date)
      ?calParse(LS.examOverride.date):null;
    var replaced=false;
    autoExams().forEach(function(ex){
      if(ex.date<today||ex.date>horizon)return;
      if(manual&&manual>=today&&!replaced){replaced=true;return}
      items.push({type:"exam",title:ex.term+ex.type+"（預估）",
        start:ex.date,end:ex.date,day:ex.date,
        note:"依台灣國小常見時程估計，實際日期以學校公告為準；考前 3 週首頁會出現衝刺入口"});
    });
    if(manual&&manual>=today&&manual<=horizon){
      items.push({type:"exam",title:(LS.examOverride.type==="期末考"?"期末考":"期中考")+"（家長設定）",
        start:manual,end:manual,day:manual,
        note:"家長在考前衝刺專區設定的考試日期"});
    }
  }
  /* 寒暑假與開學（常見時程預估） */
  [y-1,y,y+1].forEach(function(yy){
    var vacs=[
      {title:"寒假（預估）",start:new Date(yy,0,21),end:new Date(yy,1,10),
       note:"約 1 月下旬到 2 月上旬，實際日期以學校公告為準"},
      {title:"下學期開學（預估）",start:new Date(yy,1,11),end:new Date(yy,1,11),
       note:"寒假結束後開學，實際日期以學校公告為準"},
      {title:"暑假（預估）",start:new Date(yy,6,1),end:new Date(yy,7,29),
       note:"約 7 月 1 日到 8 月下旬，實際日期以學校公告為準"},
      {title:"上學期開學（預估）",start:new Date(yy,7,30),end:new Date(yy,7,30),
       note:"暑假結束後開學，實際日期以學校公告為準"}
    ];
    vacs.forEach(function(v){
      if(v.end<today||v.start>horizon)return;
      items.push({type:"vac",title:v.title,start:v.start,end:v.end,day:v.start,note:v.note});
    });
  });
  /* 家長自訂行程 */
  (LS.calEvents||[]).forEach(function(e){
    var s=calParse(e.start),en=e.end?calParse(e.end):s;
    if(en<today||s>horizon)return;
    items.push({type:"custom",title:e.title,kind:e.kind,start:s,end:en,day:s,
      note:(e.kind+(e.note?"・"+e.note:""))});
  });
  return items.sort(function(a,b){
    return a.start-b.start||a.end-b.end||a.title.localeCompare(b.title,"zh-Hant");
  });
}
var calFilter="all",calShowAll=false;
function calStatus(it,today){
  if(today>=calDayOnly(it.start)&&today<=calDayOnly(it.end))
    return{now:true,big:"進行中",small:it.end>it.start
      ?"到 "+festFmt(it.end):"就是今天"};
  var d=calDays(it.start,today);
  return{now:false,big:d===1?"明天":String(d),small:d===1?"就是明天":"天後開始",
    soon:d<=14};
}
window.__renderCalendar=function(){
  if(!window.__calReady){window.__calPending=true;return}
  var box=document.getElementById("calList");
  if(!box)return;
  var today=calDayOnly(new Date());
  var items=calItems().filter(function(it){
    return calFilter==="all"||it.type===calFilter;
  });
  if(!items.length){
    box.innerHTML='<p class="cal-note">這個分類未來 12 個月沒有排程。</p>';
    return;
  }
  /* 平常只列最近 3 個月，按「看全年」再展開 */
  var limit=new Date(today.getFullYear(),today.getMonth()+3,1);
  var near=items.filter(function(it){return it.start<limit});
  if(!near.length)near=items.slice(0,3);
  var more=items.length-near.length;
  if(!calShowAll)items=near;
  var html="",curMonth="";
  items.forEach(function(it){
    var mk=it.start.getFullYear()+" 年 "+(it.start.getMonth()+1)+" 月";
    if(mk!==curMonth){
      if(curMonth)html+="</div>";
      curMonth=mk;
      html+='<h3 class="cal-month">'+mk+'</h3><div class="cal-list">';
    }
    var st=calStatus(it,today);
    var tag=it.type==="fest"?"節慶":it.type==="exam"?"考試"
      :it.type==="vac"?"假期":"家長自訂";
    var isCurrentTheme=it.type==="fest"&&festCurrent===it.id&&st.now;
    html+='<div class="cal-row'+(st.now?" now":st.soon?" soon":"")+'">'
      +'<div class="cal-date"><b>'+(it.start.getMonth()+1)+"/"+it.start.getDate()
      +'</b><span>星期'+CAL_WEEK[it.start.getDay()]+'</span></div>'
      +'<div class="cal-main"><h3>'+esc(it.title)
      +'<span class="cal-tag t-'+it.type+'">'+tag+'</span>'
      +(isCurrentTheme?'<span class="cal-tag t-fest">目前主題</span>':"")
      +(st.now&&!isCurrentTheme?'<span class="cal-tag">進行中</span>':"")
      +'</h3><p>'+esc(it.note)+'</p></div>'
      +'<div class="cal-count"><b>'+st.big+'</b>'+st.small+'</div></div>';
  });
  html+="</div>";
  if(more>0)html+='<div class="cal-more"><button class="btn ghost" id="calMore" type="button" aria-expanded="'+calShowAll+'">'
    +(calShowAll?"只看最近 3 個月":"看全年（還有 "+more+" 項）")+'</button></div>';
  box.innerHTML=html;
  var btn=document.getElementById("calMore");
  if(btn)btn.onclick=function(){
    calShowAll=!calShowAll;window.__renderCalendar();
    if(!calShowAll)document.getElementById("calendar").scrollIntoView({block:"start"});
  };
};
(function calFilterWire(){
  var box=document.getElementById("calFilters");
  if(!box)return;
  box.querySelectorAll("[data-cal-filter]").forEach(function(b){
    b.onclick=function(){
      calFilter=b.dataset.calFilter;
      box.querySelectorAll("[data-cal-filter]").forEach(function(x){
        x.classList.toggle("on",x===b);
      });
      window.__calReady=true;window.__renderCalendar();
    };
  });
})();
/* 非首屏延遲渲染：行事曆等瀏覽器空閒或捲近時才畫，首屏先給孩子操作 */
(function calDefer(){
  function go(){if(window.__calReady)return;window.__calReady=true;
    if(window.__calPending)window.__renderCalendar();}
  var sec=document.getElementById("calendar");
  if(sec&&"IntersectionObserver" in window){
    var io=new IntersectionObserver(function(es){
      if(es.some(function(e){return e.isIntersecting})){io.disconnect();go();}
    },{rootMargin:"700px"});
    io.observe(sec);
  }
  if("requestIdleCallback" in window)requestIdleCallback(go,{timeout:2500});
  else setTimeout(go,1200);
})();
/* ── 家長後台：自訂行程新增／編輯／刪除 ── */
var calEditId=null;
function calRenderAdmin(){
  var list=document.getElementById("calAdminList");
  if(!list)return;
  var evs=(LS.calEvents||[]).slice().sort(function(a,b){
    return a.start<b.start?-1:1;
  });
  if(!evs.length){
    list.innerHTML='<p class="type-note" style="margin:0">目前沒有自訂行程，新增後會出現在怪獸行事曆。</p>';
    return;
  }
  list.innerHTML=evs.map(function(e){
    var s=calParse(e.start);
    return '<div class="cal-admin-item"><div class="ca-main"><b>'+esc(e.title)+'</b>'
      +' <span class="cal-tag t-custom">'+esc(e.kind)+'</span>'
      +'<p>'+e.start.replace(/-/g,"/")+'（星期'+CAL_WEEK[s.getDay()]+"）"
      +(e.end?" – "+e.end.replace(/-/g,"/"):"")
      +(e.note?"・"+esc(e.note):"")+'</p></div>'
      +'<button class="btn ghost" type="button" data-cal-edit="'+esc(e.id)+'">編輯</button>'
      +'<button class="btn ghost" type="button" data-cal-del="'+esc(e.id)+'">刪除</button></div>';
  }).join("");
  list.querySelectorAll("[data-cal-edit]").forEach(function(b){
    b.onclick=function(){
      var e=LS.calEvents.filter(function(x){return x.id===b.dataset.calEdit})[0];
      if(!e)return;
      calEditId=e.id;
      document.getElementById("calTitle").value=e.title;
      document.getElementById("calKind").value=e.kind;
      document.getElementById("calStart").value=e.start;
      document.getElementById("calEnd").value=e.end||"";
      document.getElementById("calNote").value=e.note||"";
      document.getElementById("calSave").textContent="儲存行程";
      document.getElementById("calCancel").classList.remove("hidden");
      document.getElementById("calTitle").focus();
    };
  });
  list.querySelectorAll("[data-cal-del]").forEach(function(b){
    b.onclick=function(){
      LS.calEvents=LS.calEvents.filter(function(x){return x.id!==b.dataset.calDel});
      calSaveLocal();calRenderAdmin();window.__renderCalendar();
      toast("行程已刪除");
    };
  });
}
function calResetForm(){
  calEditId=null;
  ["calTitle","calStart","calEnd","calNote"].forEach(function(id){
    var el=document.getElementById(id);if(el)el.value="";
  });
  var save=document.getElementById("calSave");
  if(save)save.textContent="新增行程";
  var cancel=document.getElementById("calCancel");
  if(cancel)cancel.classList.add("hidden");
}
(function calAdminWire(){
  var save=document.getElementById("calSave");
  if(save)save.onclick=function(){
    var title=document.getElementById("calTitle").value.trim();
    var start=document.getElementById("calStart").value;
    var end=document.getElementById("calEnd").value;
    var msg=document.getElementById("calFormMsg");
    if(!title){msg.textContent="請先填行程名稱。";return}
    if(!/^\d{4}-\d{2}-\d{2}$/.test(start)){msg.textContent="請選開始日期。";return}
    if(end&&end<start){msg.textContent="結束日期不能比開始日期早。";return}
    var data={id:calEditId||("c"+Date.now().toString(36)),
      title:title.slice(0,30),
      kind:document.getElementById("calKind").value,
      start:start,end:end&&end!==start?end:"",
      note:document.getElementById("calNote").value.trim().slice(0,60)};
    if(calEditId){
      LS.calEvents=LS.calEvents.map(function(e){return e.id===calEditId?data:e});
    }else LS.calEvents.push(data);
    LS.calEvents=calNormEvents(LS.calEvents);
    calSaveLocal();calResetForm();calRenderAdmin();window.__renderCalendar();
    msg.textContent="行程已加入怪獸行事曆，孩子在首頁就看得到倒數。";
    toast("行程已加入行事曆");
  };
  var cancel=document.getElementById("calCancel");
  if(cancel)cancel.onclick=function(){calResetForm()};
})();
/* ── 併入家長專區解鎖渲染與進度碼 ── */
if(typeof renderAdminLock==="function"){
  var _festRenderAdminLock=renderAdminLock;
  renderAdminLock=function(){
    _festRenderAdminLock();
    festRenderAdmin();calRenderAdmin();
  };
}
if(typeof encodeProgress==="function"&&typeof decodeProgress==="function"
    &&typeof encodeRawProgress==="function"){
  var _festEncodeProgress=encodeProgress;
  encodeProgress=function(){
    var data=decodeProgress(_festEncodeProgress());
    data.festOverride=festOverride;
    data.calEvents=LS.calEvents;
    return encodeRawProgress(data);
  };
  var _festRestoreProgress=restoreProgress;
  restoreProgress=function(code){
    var data=null;
    try{data=decodeProgress(code)}catch(e){}
    _festRestoreProgress(code);
    if(data){
      if(typeof data.festOverride==="string"
          &&(data.festOverride===""||data.festOverride==="none"||FEST[data.festOverride])){
        festSaveOverride(data.festOverride);
      }
      if(Array.isArray(data.calEvents)){
        LS.calEvents=calNormEvents(data.calEvents);
        calSaveLocal();
      }
      applyFest(festAutoId());
      calRenderAdmin();
    }
  };
}
/* ── 初始化＋跨午夜自動換裝 ── */
calLoadLocal();
applyFest(window.__festId||festAutoId());
calRenderAdmin();
var festTodayKey=new Date().toDateString();
setInterval(function(){
  var k=new Date().toDateString();
  if(k!==festTodayKey){
    festTodayKey=k;
    if(!festPreview)applyFest(festAutoId());
    else{festRenderCard();window.__renderCalendar()}
  }
},60000);
