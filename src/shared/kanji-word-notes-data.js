(function exposeKanjiWordNotes(root, factory) {
  const api = factory(typeof module === "object" && module.exports ? require("./japanese-speech.js") : root.JapaneseSpeech);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.KanjiWordNotes = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createKanjiWordNotes(speech) {
  "use strict";

  // Notes for the Kanji course's words, as WaniKani gives them: how the
  // meaning comes from the kanji, how the word is read, and an example
  // sentence. Sentences use Grammar's markup ([漢字|かな] for furigana, {…}
  // around the word) and write only kanji the learner knows by the word's
  // level; everything else is kana. tests/content-integrity.js checks this.
  // Keyed by word id; every word in the course has one.
  const note = (meaning, reading, ja, en) => Object.freeze({ meaning, reading, sentence: Object.freeze({ ja, en }) });

  const NOTES = Object.freeze({
    // ---- Level 1 ------------------------------------------------------------------
    "n5-hitotsu": note(
      "一 is one. With つ on the end it counts things: one of something.",
      "Words ending in つ count the old Japanese way, where one is ひと: ひとつ.",
      "りんごを{[一|ひと]つ}ください。", "One apple, please."),
    "n5-ichinichi": note(
      "一 one and 日 day: one day, as a length of time.",
      "Both kanji use the readings from their lessons, いち and にち. Careful: the first of the month is ついたち.",
      "きのうは{[一日|いちにち]}ずっとねていました。", "I slept all day yesterday."),
    "n5-tsuitachi": note(
      "一 one and 日 day: the first day of the month. It's spelled like 一日 いちにち (one day), but it's a different word.",
      "A reading to learn as a whole: ついたち, from an old phrase for the new moon rising. From the 2nd on, dates use the old counting: ふつか, みっか.",
      "{[一日|ついたち]}にテストがあります。", "There's a test on the 1st."),
    "n5-ichi": note(
      "The number one, on its own.",
      "The reading from the kanji lesson: いち.",
      "{[一|いち]}、[二|に]、[三|さん]！", "One, two, three!"),
    "n5-hitotsuki": note(
      "一 one and 月 month: one month, as a length of time. Written the same way, いちがつ is January, a different word.",
      "ひとつき uses the Japanese readings: 一 is ひと and 月 is つき. Months of the year read 月 as がつ, so January is いちがつ.",
      "{[一月|ひとつき]}[日本|にほん]にいました。", "I was in Japan for a month."),
    "n5-hitori": note(
      "一 one and 人 person: one person, or on your own.",
      "A reading to learn as a whole: ひとり, not いちにん.",
      "{[一人|ひとり]}でいきます。", "I'll go on my own."),
    "kanji-foundation-isshou": note(
      "一 one and 生 life: one whole life, a lifetime.",
      "いち shortens to いっ before し, and 生 reads しょう here: いっしょう.",
      "この[日|ひ]は{[一生|いっしょう]}わすれません。", "I'll never forget this day as long as I live."),
    "n5-futatsu": note(
      "二 is two. With つ it counts things: two of something.",
      "The old Japanese counting reading for two is ふた: ふたつ.",
      "ケーキを{[二|ふた]つ}かいました。", "I bought two cakes."),
    "n5-futari": note(
      "二 two and 人 person: two people.",
      "Like ひとり, a reading to learn as a whole: ふたり. From three on, 人 is usually にん: さんにん, ごにん. Watch 四人, which is よにん, not よんにん.",
      "{[二人|ふたり]}でえいがをみました。", "The two of us watched a film."),
    "n5-futsuka": note(
      "二 two and 日 day: two days, or the second day of the month.",
      "Read as a whole: ふつか. Dates from the 2nd to the 10th use the old Japanese counting with か.",
      "テストは{[二日|ふつか]}です。", "The test is on the 2nd."),
    "n5-ni": note(
      "The number two, on its own.",
      "The reading from the kanji lesson: に.",
      "{[二|に]}たす[二|に]はよんです。", "Two plus two is four."),
    "n5-hatsuka": note(
      "二 two, 十 ten and 日 day: twenty days, or the 20th of the month.",
      "An irregular reading to learn as a whole: はつか. You may hear にじゅうにち for a stretch of twenty days, but the date is always はつか.",
      "たんじょうびは[十二月|じゅうにがつ]{[二十日|はつか]}です。", "My birthday is December the 20th."),
    "n5-mittsu": note(
      "三 is three. With つ it counts things: three of something.",
      "The old Japanese counting reading for three is み, with a small っ before つ: みっつ.",
      "たまごを{[三|みっ]つ}たべました。", "I ate three eggs."),
    "n5-mikka": note(
      "三 three and 日 day: three days, or the 3rd of the month.",
      "Read as a whole: みっか, the old counting for dates.",
      "{[三日|みっか]}やすみます。", "I'm taking three days off."),
    "n5-san-2": note(
      "The number three, on its own.",
      "The reading from the kanji lesson: さん.",
      "ねこが{[三|さん]}びきいます。", "There are three cats."),
    "n5-juu": note(
      "The number ten, on its own.",
      "The reading from the kanji lesson: じゅう.",
      "いま{[十|じゅう]}じです。", "It's ten o'clock now."),
    "n5-tooka": note(
      "十 ten and 日 day: ten days, or the 10th of the month.",
      "From とお, the old Japanese word for ten: とおか.",
      "{[十日|とおか]}に[日本|にほん]へいきます。", "I'm going to Japan on the 10th."),
    "n5-yattsu": note(
      "八 is eight. With つ it counts things: eight of something.",
      "The old Japanese counting reading for eight is や, with a small っ: やっつ.",
      "みかんが{[八|やっ]つ}あります。", "There are eight mandarins."),
    "n5-youka": note(
      "八 eight and 日 day: eight days, or the 8th of the month.",
      "Read as a whole: ようか, from や, eight.",
      "[八月|はちがつ]{[八日|ようか]}に[生|う]まれました。", "I was born on August the 8th."),
    "n5-hachi": note(
      "The number eight, on its own.",
      "The reading from the kanji lesson: はち.",
      "{[八|はち]}じにおきます。", "I get up at eight."),
    "hito": note(
      "A person, or people in general.",
      "On its own, 人 uses its kun'yomi ひと. The kanji lesson's じん comes back in words like 人口.",
      "あの{[人|ひと]}はだれですか。", "Who is that person?"),
    "n5-otona": note(
      "大 big and 人 person: a grown-up, an adult.",
      "A reading to learn as a whole: おとな. Neither だい nor じん is in it.",
      "{[大人|おとな]}[二人|ふたり]、[子|こ]ども[一人|ひとり]です。", "Two adults and one child."),
    "n5-jin": note(
      "Put after a country, it means someone from there: 日本人, a Japanese person.",
      "The reading from 人's kanji lesson: じん.",
      "マリアさんはブラジル{[人|じん]}です。", "Maria is Brazilian."),
    "n5-kuchi": note(
      "A mouth, and any opening, like a way in or out.",
      "On its own, 口 uses its kun'yomi くち.",
      "{[口|くち]}をあけてください。", "Please open your mouth."),
    "kanji-foundation-jinkou": note(
      "人 people and 口 mouths: how many mouths a country has to feed. Its population.",
      "Both kanji use their on'yomi: じん and こう.",
      "[日本|にほん]の{[人口|じんこう]}はおおいです。", "Japan has a large population."),
    "nihon": note(
      "日 sun and 本 origin: where the sun comes from. Japan.",
      "日 shortens to に, and 本 reads ほん: にほん. You'll also hear にっぽん.",
      "{[日本|にほん]}へいきたいです。", "I want to go to Japan."),
    "n5-gatsu": note(
      "After a number, the month of the year: 三月 is March, the third month.",
      "Months read 月 as がつ, the partner of げつ from the kanji lesson.",
      "{[三月|さんがつ]}に[日本|にほん]へいきます。", "I'm going to Japan in March."),
    "n5-ki": note(
      "A tree, or the wood that comes from one.",
      "The reading from the kanji lesson: き.",
      "[大|おお]きい{[木|き]}があります。", "There's a big tree."),
    "hon": note(
      "A book.",
      "The reading from the kanji lesson: ほん.",
      "この{[本|ほん]}はおもしろいです。", "This book is interesting."),
    "n5-hon": note(
      "After a number, it counts long, thin things: pens, bottles, trees, umbrellas.",
      "ほん, which changes after some numbers: いっぽん (1), さんぼん (3), ろっぽん (6), はっぽん (8), じゅっぽん (10).",
      "ペンが{[三本|さんぼん]}あります。", "There are three pens."),
    "n5-yama": note(
      "A mountain.",
      "The reading from the kanji lesson: やま. In names of mountains it's often さん, as in ふじさん.",
      "{[山|やま]}にのぼりました。", "I climbed a mountain."),
    "n5-kawa": note(
      "A river.",
      "The reading from the kanji lesson: かわ.",
      "{[川|かわ]}でおよぎました。", "I swam in the river."),
    "kanji-foundation-ogawa": note(
      "小 small and 川 river: a small river. A stream, or brook.",
      "小 reads お here, and かわ softens to がわ after it: おがわ.",
      "[山|やま]の[下|した]に{[小川|おがわ]}があります。", "There's a stream at the foot of the mountain."),
    "ookii": note(
      "大 big, with きい on the end: the adjective big.",
      "大 uses its kun'yomi おお here, not the kanji lesson's だい: おおきい.",
      "このいぬは{[大|おお]きい}です。", "This dog is big."),
    "n5-ookina": note(
      "Big, but only right before a noun: 大きな木, a big tree.",
      "おお, as in 大きい: おおきな.",
      "{[大|おお]きな}[木|き]ですね。", "That's a big tree, isn't it?"),
    "chiisai": note(
      "小 small, with さい on the end: the adjective small.",
      "The reading from the kanji lesson: ちい, then さい.",
      "このくつは{[小|ちい]さい}です。", "These shoes are small."),
    "n5-chiisana": note(
      "Small, but only right before a noun: 小さな川, a little river.",
      "ちい, as in 小さい: ちいさな.",
      "{[小|ちい]さな}[川|かわ]があります。", "There's a little river."),
    "n5-ue": note(
      "Up, above, on top of. Used with の: つくえの上, on the desk.",
      "The reading from the kanji lesson: うえ.",
      "つくえの{[上|うえ]}に[本|ほん]があります。", "There's a book on the desk."),
    "n5-ageru": note(
      "上 up, with げる on the end: to raise or lift something. あげる also means to give, but that use is usually written in hiragana.",
      "上 reads あ here: あげる.",
      "てを{[上|あ]げて}ください。", "Please raise your hand."),
    "n5-shita": note(
      "Down, below, under. Used with の: いすの下, under the chair.",
      "The reading from the kanji lesson: した.",
      "いすの{[下|した]}にねこがいます。", "There's a cat under the chair."),
    "n5-kudasai": note(
      "Please give me, or please do. It's usually written in hiragana, ください; the kanji comes from くださる, to hand down.",
      "下 reads くだ here: ください.",
      "みずを{[下|くだ]さい}。", "Water, please."),
    "n5-onnanoko": note(
      "女 woman, の, and 子 child: a girl.",
      "女 reads おんな and 子 reads こ: おんなのこ.",
      "あの{[女|おんな]の[子|こ]}はだれですか。", "Who's that girl?"),
    "kanji-foundation-ko": note(
      "A child. You'll mostly see it in 女の子, a girl.",
      "The reading from the kanji lesson: こ.",
      "かわいい{[子|こ]}ですね。", "What a cute child."),
    "n5-onna": note(
      "A woman, or female. For a particular person, say 女の人: 女 alone can sound blunt.",
      "The reading from the kanji lesson: おんな.",
      "あの{[女|おんな]}の[人|ひと]はだれですか。", "Who is that woman?"),
    "n5-umareru": note(
      "生 life, with まれる on the end: to be born.",
      "生 reads う here: うまれる.",
      "[日本|にほん]で{[生|う]まれました}。", "I was born in Japan."),

    "kanji-foundation-ippon": note(
      "一 one and 本, the counter for long, thin things: one pen, one bottle, one tree.",
      "いち becomes いっ, and ほん becomes ぽん after it: いっぽん.",
      "ペンを{[一本|いっぽん]}ください。", "One pen, please."),
    "kanji-foundation-sanbon": note(
      "三 three and 本, the counter for long, thin things: three of them.",
      "After さん, ほん becomes ぼん: さんぼん.",
      "かさを{[三本|さんぼん]}かいました。", "I bought three umbrellas."),
    "n5-nin": note(
      "After a number, it counts people: 三人, three people. It looks like ～人 for nationality, but it's a different word.",
      "にん, 人's other on'yomi. 一人 and 二人 are read whole (ひとり, ふたり), and four people is よにん.",
      "[子|こ]どもが[三|さん]{[人|にん]}います。", "There are three children."),

    // ---- Level 2 ------------------------------------------------------------------
    "kanji-foundation-yonin": note(
      "四 four and 人 people: four people.",
      "Not よんにん: four people is よにん.",
      "{[四人|よにん]}でテニスをしました。", "The four of us played tennis."),
    "kanji-foundation-juuyokka": note(
      "十 ten, 四 four and 日 day: the 14th of the month, or fourteen days.",
      "じゅう, then よっか as in 四日: じゅうよっか. The 24th is にじゅうよっか the same way.",
      "[二月|にがつ]{[十四日|じゅうよっか]}はバレンタインデーです。", "February the 14th is Valentine's Day."),
    "kanji-foundation-shigatsu": note(
      "四 four and 月 month: the fourth month, April.",
      "Months use し for four: しがつ, not よんがつ.",
      "{[四月|しがつ]}から[大学生|だいがくせい]です。", "I start university in April."),
    "kanji-foundation-shichigatsu": note(
      "七 seven and 月 month: the seventh month, July.",
      "Months use しち for seven: しちがつ, not なながつ.",
      "{[七月|しちがつ]}はあついです。", "July is hot."),
    "kanji-foundation-kugatsu": note(
      "九 nine and 月 month: the ninth month, September.",
      "Months use く for nine: くがつ, not きゅうがつ.",
      "{[九月|くがつ]}に[日本|にほん]へいきます。", "I'm going to Japan in September."),
    "n5-iriguchi": note(
      "入 enter and 口 opening: the way in, an entrance.",
      "入 reads いり, and くち softens to ぐち after it: いりぐち.",
      "{[入口|いりぐち]}はどこですか。", "Where is the entrance?"),
    "kyou": note(
      "今 now and 日 day: today.",
      "A reading to learn as a whole: きょう.",
      "{[今日|きょう]}はいそがしいです。", "I'm busy today."),
    "n5-itsuka": note(
      "五 five and 日 day: five days, or the 5th of the month.",
      "Read as a whole: いつか, from いつ, the old word for five.",
      "{[五日|いつか]}にあいましょう。", "Let's meet on the 5th."),
    "n5-kokonoka": note(
      "九 nine and 日 day: nine days, or the 9th of the month.",
      "Read as a whole: ここのか, from ここの, the old word for nine.",
      "テストは[九月|くがつ]{[九日|ここのか]}です。", "The test is on September the 9th."),
    "n5-kongetsu": note(
      "今 now and 月 month: this month.",
      "Both kanji use their on'yomi: こん and げつ.",
      "{[今月|こんげつ]}はいそがしいです。", "This month is busy."),
    "n5-sengetsu": note(
      "先 earlier and 月 month: last month.",
      "Both kanji use their on'yomi: せん and げつ.",
      "{[先月|せんげつ]}[日本|にほん]へいきました。", "I went to Japan last month."),
    "kanji-foundation-kazan": note(
      "火 fire and 山 mountain: a fire mountain. A volcano.",
      "火 uses its on'yomi か, and さん softens to ざん: かざん.",
      "[日本|にほん]には{[火山|かざん]}がおおいです。", "Japan has a lot of volcanoes."),
    "n5-daigaku": note(
      "大 big and 学 study: the big place of study. A university, or college.",
      "The readings from the kanji lessons: だい and がく.",
      "あねは{[大学|だいがく]}の[学生|がくせい]です。", "My older sister is a university student."),
    "n5-jouzu": note(
      "上 above and 手 hand: a hand above the rest. Skilled, or good at something.",
      "A reading to learn as a whole: じょうず.",
      "マイさんはりょうりが{[上手|じょうず]}です。", "Mai is good at cooking."),
    "n5-heta": note(
      "下 below and 手 hand: a hand below the rest. Unskilled, or bad at something.",
      "A reading to learn as a whole: へた.",
      "わたしはうたが{[下手|へた]}です。", "I'm bad at singing."),
    "sensei": note(
      "先 ahead and 生 life: someone born ahead of you. A teacher, or doctor.",
      "Both kanji use their on'yomi: せん and せい.",
      "{[先生|せんせい]}、しつもんがあります。", "Excuse me, I have a question. (to a teacher)"),
    "gakusei": note(
      "学 study and 生 life: someone whose life is study. A student.",
      "Both kanji use their on'yomi: がく and せい.",
      "わたしは{[学生|がくせい]}です。", "I'm a student."),
    "n5-yottsu": note(
      "四 is four. With つ it counts things: four of something.",
      "The old Japanese counting reading for four is よ, with a small っ: よっつ.",
      "いすが{[四|よっ]つ}あります。", "There are four chairs."),
    "n5-yokka": note(
      "四 four and 日 day: four days, or the 4th of the month.",
      "Read as a whole: よっか.",
      "{[四日|よっか]}からやすみです。", "I'm off from the 4th."),
    "n5-shi": note(
      "The number four, on its own.",
      "Mostly よん. You'll also see し, as in 四月 (しがつ, April), but it sounds like the word for death, so よん is used more.",
      "{[四|よん]}ページをみてください。", "Please look at page four."),
    "n5-itsutsu": note(
      "五 is five. With つ it counts things: five of something.",
      "The old Japanese counting reading for five is いつ: いつつ.",
      "[子|こ]どもは{[五|いつ]つ}です。", "My child is five."),
    "n5-go": note(
      "The number five, on its own.",
      "The reading from the kanji lesson: ご.",
      "{[五|ご]}じにかえります。", "I'll be home at five."),
    "n5-muttsu": note(
      "六 is six. With つ it counts things: six of something.",
      "The old Japanese counting reading for six is む, with a small っ: むっつ.",
      "たまごを{[六|むっ]つ}かいました。", "I bought six eggs."),
    "n5-muika": note(
      "六 six and 日 day: six days, or the 6th of the month.",
      "Read as a whole: むいか.",
      "{[六日|むいか]}に[先生|せんせい]とあいます。", "I'm meeting my teacher on the 6th."),
    "n5-roku": note(
      "The number six, on its own.",
      "The reading from the kanji lesson: ろく.",
      "{[六|ろく]}じにおきます。", "I get up at six."),
    "n5-nanatsu": note(
      "七 is seven. With つ it counts things: seven of something.",
      "The old Japanese counting reading for seven is なな: ななつ.",
      "ほしが{[七|なな]つ}みえます。", "I can see seven stars."),
    "n5-nanoka": note(
      "七 seven and 日 day: seven days, or the 7th of the month.",
      "Read as a whole: なのか.",
      "[七月|しちがつ]{[七日|なのか]}はたなばたです。", "July the 7th is Tanabata."),
    "n5-shichi": note(
      "The number seven, on its own.",
      "The reading from the kanji lesson: しち. なな is just as common, so both are right.",
      "{[七|しち]}じにうちをでます。", "I leave home at seven."),
    "n5-kokonotsu": note(
      "九 is nine. With つ it counts things: nine of something.",
      "The old Japanese counting reading for nine is ここの: ここのつ.",
      "りんごが{[九|ここの]つ}あります。", "There are nine apples."),
    "n5-kyuu": note(
      "The number nine, on its own.",
      "The reading from the kanji lesson: きゅう. You'll also see く, as in 九月 (くがつ, September).",
      "クラスに{[九|きゅう]}[人|にん]います。", "There are nine people in the class."),
    "kanji-foundation-tsuchi": note(
      "Soil, earth, the ground.",
      "The reading from the kanji lesson: つち.",
      "[手|て]に{[土|つち]}がついています。", "There's soil on my hands."),
    "ima": note(
      "Now, at the moment.",
      "The reading from the kanji lesson: いま.",
      "{[今|いま]}、なんじですか。", "What time is it now?"),
    "n5-saki": note(
      "Ahead, the tip of something, or earlier. お先に means before you.",
      "On its own, 先 uses its kun'yomi さき.",
      "お{[先|さき]}にしつれいします。", "Excuse me for leaving before you."),
    "n5-naka": note(
      "Inside, or the middle. Used with の: かばんの中, in the bag.",
      "The reading from the kanji lesson: なか.",
      "かばんの{[中|なか]}に[本|ほん]があります。", "There's a book in the bag."),
    "n5-juu-2": note(
      "All through a stretch of time: 一日中, all day long. Not every word with 中 reads this way: 午前中 is ごぜんちゅう, all morning.",
      "中 reads じゅう here, its other on'yomi.",
      "{[一日中|いちにちじゅう]}べんきょうしました。", "I studied all day long."),
    "kanji-foundation-suichuu": note(
      "水 water and 中 inside: in the water. Underwater.",
      "Both kanji use their on'yomi: すい and ちゅう.",
      "{[水中|すいちゅう]}で[目|め]をあけます。", "I open my eyes underwater."),
    "n5-me": note(
      "An eye, or eyes.",
      "The reading from the kanji lesson: め.",
      "{[目|め]}がいたいです。", "My eyes hurt."),
    "kanji-foundation-me-ordinal": note(
      "After a counter, it puts things in order: 一つ目, the first one; 二人目, the second person.",
      "め, the reading of 目.",
      "{[二|ふた]つ[目|め]}のかどをまがってください。", "Please turn at the second corner."),
    "n5-te": note(
      "A hand.",
      "The reading from the kanji lesson: て.",
      "{[手|て]}をあらいます。", "I wash my hands."),
    "kanji-foundation-ten": note(
      "The heavens, or the sky, mostly in set phrases like 天にものぼるきもち, 'a feeling of rising to heaven': very happy. The everyday word for sky is そら.",
      "The reading from the kanji lesson: てん.",
      "{[天|てん]}にものぼるきもちです。", "I'm so happy I could float up to heaven."),
    "n5-shiro": note(
      "White, as a noun: the colour itself.",
      "The reading from the kanji lesson: しろ.",
      "{[白|しろ]}とくろのねこがいます。", "There's a black and white cat."),
    "n5-shiroi": note(
      "白 white, with い on the end: the adjective white.",
      "しろ, then い: しろい.",
      "{[白|しろ]い}シャツをかいました。", "I bought a white shirt."),
    "n5-hairu": note(
      "入 enter, with る on the end: to go in, or come in.",
      "The reading from the kanji lesson: はい, then る.",
      "へやに{[入|はい]って}ください。", "Please come into the room."),
    "n5-ireru": note(
      "入 enter, with れる on the end: to put something in.",
      "入 reads い here, not はい: いれる.",
      "コーヒーにさとうを{[入|い]れます}。", "I put sugar in my coffee."),
    "kanji-foundation-hi": note(
      "Fire, or a flame.",
      "The reading from the kanji lesson: ひ.",
      "{[火|ひ]}をつけてください。", "Please light the fire."),
    "mizu": note(
      "Water. It means water that isn't heated, not only cold water; hot water is おゆ.",
      "The reading from the kanji lesson: みず.",
      "{[水|みず]}をください。", "Water, please."),
    "n5-sen": note(
      "The number one thousand.",
      "せん, which softens to ぜん after 三: さんぜん.",
      "{[三千|さんぜん]}[円|えん]です。", "That's 3,000 yen."),
    "kanji-foundation-sen-en": note(
      "千 thousand and 円 yen: 1,000 yen.",
      "The readings from the kanji lessons: せん and えん.",
      "{[千円|せんえん]}でかえます。", "You can buy it for 1,000 yen."),
    "n5-man": note(
      "Ten thousand. Japanese counts big numbers in groups of ten thousand.",
      "The reading from the kanji lesson: まん.",
      "[一|いち]{[万|まん]}[人|にん]がきました。", "Ten thousand people came."),
    "kanji-foundation-ichiman-en": note(
      "一 one, 万 ten thousand and 円 yen: 10,000 yen.",
      "いち, まん and えん, as in their kanji lessons.",
      "{[一万円|いちまんえん]}をはらいました。", "I paid 10,000 yen."),
    "n5-en": note(
      "Yen, after a number: 八十円, 80 yen.",
      "The reading from the kanji lesson: えん.",
      "りんごは[一|ひと]つ[八十|はちじゅう]{[円|えん]}です。", "Apples are 80 yen each."),

    // ---- Level 3 ------------------------------------------------------------------
    "kanji-foundation-yuujin": note(
      "友 friend and 人 person: a friend. A little more formal than 友達.",
      "Both kanji use their on'yomi: ゆう and じん.",
      "[日本|にほん]に{[友人|ゆうじん]}がいます。", "I have a friend in Japan."),
    "n5-deguchi": note(
      "出 leave and 口 opening: the way out. An exit.",
      "出 reads で, and くち softens to ぐち after it: でぐち.",
      "{[出口|でぐち]}はあちらです。", "The exit is over there."),
    "n5-kotoshi": note(
      "今 now and 年 year: this year.",
      "A reading to learn as a whole: ことし.",
      "{[今年|ことし]}、[日本|にほん]へいきます。", "I'm going to Japan this year."),
    "kanji-foundation-migite": note(
      "右 right and 手 hand: your right hand.",
      "みぎ and て, the readings from their kanji lessons.",
      "{[右手|みぎて]}で[書|か]きます。", "I write with my right hand."),
    "kanji-foundation-hidarite": note(
      "左 left and 手 hand: your left hand.",
      "ひだり and て, the readings from their kanji lessons.",
      "{[左手|ひだりて]}にとけいをしています。", "I wear my watch on my left wrist."),
    "kanji-foundation-hyakuen": note(
      "百 hundred and 円 yen: 100 yen.",
      "ひゃく and えん, the readings from their kanji lessons.",
      "このペンは{[百円|ひゃくえん]}です。", "This pen is 100 yen."),
    "nani": note(
      "What.",
      "なに on its own and before を or が: なにを. Before です and most counters it is usually なん: なんですか, なんじ. Learn which one each phrase uses.",
      "これは{[何|なん]}ですか。", "What is this?"),
    "n5-nan": note(
      "What, or how many, before a counter: 何時, what time; 何人, how many people.",
      "なん, the short form of なに.",
      "{[何人|なんにん]}いますか。", "How many people are there?"),
    "miru": note(
      "見 see, with る on the end: to see, look at, or watch.",
      "見 reads み: みる.",
      "テレビを{[見|み]ます}。", "I watch TV."),
    "n5-miseru": note(
      "見 see, with せる on the end: to let someone see. To show.",
      "み again: みせる.",
      "しゃしんを{[見|み]せて}ください。", "Please show me the photo."),
    "kaku": note(
      "書 write, with く on the end: to write.",
      "書 reads か: かく.",
      "てがみを{[書|か]きます}。", "I write a letter."),
    "taberu": note(
      "食 eat, with べる on the end: to eat.",
      "食 reads た: たべる.",
      "パンを{[食|た]べます}。", "I eat bread."),
    "n5-kuruma": note(
      "A car, or any vehicle on wheels.",
      "The reading from the kanji lesson: くるま.",
      "[父|ちち]の{[車|くるま]}は[白|しろ]いです。", "My father's car is white."),
    "n5-takai": note(
      "高 high, with い on the end: high or tall, and also expensive.",
      "たか, then い: たかい.",
      "この[車|くるま]は{[高|たか]い}です。", "This car is expensive."),
    "n5-hyaku": note(
      "The number one hundred.",
      "ひゃく, which changes after some numbers: さんびゃく (300), ろっぴゃく (600), はっぴゃく (800).",
      "{[三百|さんびゃく]}[円|えん]です。", "That's 300 yen."),
    "n5-wakaru": note(
      "分 understand, with かる on the end: to understand, to know.",
      "分 reads わ here: わかる.",
      "{[分|わ]かりました}。", "I understand. (Got it.)"),
    "n5-hanbun": note(
      "半 half and 分 part: half of something.",
      "はん and ぶん, the readings from their kanji lessons.",
      "ケーキを{[半分|はんぶん]}[食|た]べました。", "I ate half the cake."),
    "n5-fun": note(
      "After a number, minutes: 五分, five minutes.",
      "ふん, which becomes ぷん after some numbers: いっぷん, さんぷん, ろっぷん, じゅっぷん.",
      "あと{[五分|ごふん]}です。", "Five more minutes."),
    "n5-han": note(
      "Half, and half past the hour: 三時半, half past three.",
      "The reading from the kanji lesson: はん.",
      "[三|さん]じ{[半|はん]}にあいましょう。", "Let's meet at half past three."),
    "n5-chichi": note(
      "My father, when talking about him to other people.",
      "The reading from the kanji lesson: ちち.",
      "{[父|ちち]}は[先生|せんせい]です。", "My father is a teacher."),
    "n5-otousan": note(
      "Father: someone else's father, or what you call your own Dad.",
      "お, then 父 read as とう, then さん: おとうさん.",
      "{お[父|とう]さん}、[見|み]て！", "Dad, look!"),
    "n5-haha": note(
      "My mother, when talking about her to other people.",
      "The reading from the kanji lesson: はは.",
      "{[母|はは]}は[日本人|にほんじん]です。", "My mother is Japanese."),
    "n5-okaasan": note(
      "Mother: someone else's mother, or what you call your own Mum.",
      "お, then 母 read as かあ, then さん: おかあさん.",
      "{お[母|かあ]さん}は[何|なに]を[見|み]ていますか。", "What is your mother watching?"),
    "n5-soto": note(
      "Outside.",
      "The reading from the kanji lesson: そと.",
      "{[外|そと]}はさむいです。", "It's cold outside."),
    "n5-migi": note(
      "Right, the direction.",
      "The reading from the kanji lesson: みぎ.",
      "{[右|みぎ]}へまがってください。", "Please turn right."),
    "n5-hidari": note(
      "Left, the direction.",
      "The reading from the kanji lesson: ひだり.",
      "[本|ほん]は{[左|ひだり]}にあります。", "The book is on the left."),
    "kanji-foundation-meijin": note(
      "名 name and 人 person: someone who has made a name for themselves. An expert, a master.",
      "名 reads めい here, and 人 じん: めいじん.",
      "[父|ちち]はりょうりの{[名人|めいじん]}です。", "My father is a master cook."),
    "n5-toshi": note(
      "A year, or someone's age.",
      "On its own, 年 uses its kun'yomi とし.",
      "お{[年|とし]}はいくつですか。", "How old are you?"),
    "n5-nen": note(
      "After a number, years, or a year on the calendar: 二年, two years.",
      "The reading from the kanji lesson: ねん.",
      "[日本|にほん]に{[二年|にねん]}いました。", "I was in Japan for two years."),
    "n5-deru": note(
      "出 exit, with る on the end: to go out, leave, or appear.",
      "The reading from the kanji lesson: で, then る.",
      "[八|はち]じにうちを{[出|で]ます}。", "I leave home at eight."),
    "n5-dasu": note(
      "出 exit, with す on the end: to take something out, or hand something in.",
      "出 reads だ here: だす.",
      "しゅくだいを{[出|だ]して}ください。", "Please hand in your homework."),
    "n5-dekakeru": note(
      "出 exit, with かける on the end: to go out somewhere, to head off.",
      "で, then かける: でかける.",
      "[母|はは]は{[出|で]かけました}。", "My mother has gone out."),
    "n5-tatsu": note(
      "立 stand, with つ on the end: to stand up.",
      "The reading from the kanji lesson: た, then つ.",
      "{[立|た]って}ください。", "Please stand up."),
    "n5-sukoshi": note(
      "少 a little, with し on the end: a little, a bit.",
      "The reading from the kanji lesson: すこ, then し.",
      "{[少|すこ]し}[分|わ]かります。", "I understand a little."),
    "n5-sukunai": note(
      "少 few, with ない on the end: few, not many. It's one い-adjective; this ない is part of the word, not a negative.",
      "少 reads すく here: すくない.",
      "[外|そと]は[人|ひと]が{[少|すく]ない}です。", "There are few people outside."),

    "kanji-foundation-ippun": note(
      "一 one and 分 minute: one minute.",
      "いち becomes いっ, and ふん becomes ぷん after it: いっぷん.",
      "あと{[一分|いっぷん]}まってください。", "Please wait one more minute."),
    "kanji-foundation-sanpun": note(
      "三 three and 分 minute: three minutes.",
      "After さん, ふん becomes ぷん: さんぷん.",
      "カップラーメンは{[三分|さんぷん]}でできます。", "Cup noodles are ready in three minutes."),

    // ---- Level 4 ------------------------------------------------------------------
    "kanji-foundation-yoji": note(
      "四 four and 時 o'clock: four o'clock.",
      "Times use よ for four: よじ, not よんじ.",
      "{[四時|よじ]}に[駅|えき]の[前|まえ]にいます。", "I'll be in front of the station at four."),
    "kanji-foundation-kuji": note(
      "九 nine and 時 o'clock: nine o'clock.",
      "Times use く for nine: くじ, not きゅうじ.",
      "[学校|がっこう]は{[九時|くじ]}からです。", "School starts at nine."),
    "kanji-foundation-kitaguchi": note(
      "北 north and 口 opening: the north exit of a station.",
      "きた, and くち softens to ぐち after it: きたぐち.",
      "{[北口|きたぐち]}であいましょう。", "Let's meet at the north exit."),
    "n5-mainichi": note(
      "毎 every and 日 day: every day.",
      "まい and にち, the readings from their kanji lessons.",
      "{[毎日|まいにち]}[山|やま]をあるきます。", "I walk in the mountains every day."),
    "n5-maigetsu": note(
      "毎 every and 月 month: every month.",
      "まいつき, with 月's kun'yomi つき. まいげつ, the formal reading, is also right.",
      "{[毎月|まいつき]}[山|やま]にのぼります。", "I climb a mountain every month."),
    "n5-raigetsu": note(
      "来 next and 月 month: next month.",
      "らい and げつ, both on'yomi.",
      "{[来月|らいげつ]}[日本|にほん]へ[行|い]きます。", "I'm going to Japan next month."),
    "nihongo": note(
      "日本 Japan and 語 language: Japanese.",
      "にほん and ご.",
      "{[日本語|にほんご]}は[少|すこ]し[分|わ]かります。", "I understand a little Japanese."),
    "kanji-foundation-ooame": note(
      "大 big and 雨 rain: heavy rain.",
      "大 reads おお, then あめ: おおあめ.",
      "きのうは{[大雨|おおあめ]}でした。", "There was heavy rain yesterday."),
    "n5-otokonoko": note(
      "男 man, の, and 子 child: a boy.",
      "男 reads おとこ and 子 reads こ: おとこのこ.",
      "{[男|おとこ]の[子|こ]}が[二人|ふたり]います。", "There are two boys."),
    "gakkou": note(
      "学 study and 校 school: a school.",
      "がく shortens to がっ before こう: がっこう.",
      "{[学校|がっこう]}は[八|はち]じからです。", "School starts at eight."),
    "n5-tenki": note(
      "天 sky and 気 air: the weather.",
      "てん and き, the readings from their kanji lessons.",
      "[今日|きょう]はいい{[天気|てんき]}ですね。", "Nice weather today, isn't it?"),
    "n5-densha": note(
      "電 electricity and 車 vehicle: an electric vehicle. A train.",
      "でん, and 車's on'yomi しゃ: でんしゃ.",
      "{[電車|でんしゃ]}で[学校|がっこう]へ[行|い]きます。", "I go to school by train."),
    "kanji-foundation-koukou": note(
      "高 high and 校 school: high school.",
      "Both kanji read こう: こうこう.",
      "{[高校|こうこう]}の[先生|せんせい]になりたいです。", "I want to be a high school teacher."),
    "namae": note(
      "名 name and 前 before: the name that goes before you. Your name.",
      "な and まえ, the readings from their kanji lessons.",
      "お{[名前|なまえ]}は[何|なん]ですか。", "What's your name?"),
    "n5-rainen": note(
      "来 next and 年 year: next year.",
      "らい and ねん, both on'yomi.",
      "{[来年|らいねん]}、[大学|だいがく]に[入|はい]ります。", "I start university next year."),
    "n5-mainen": note(
      "毎 every and 年 year: every year.",
      "まいとし, with 年's kun'yomi とし. まいねん is also right.",
      "{[毎年|まいとし]}[山|やま]へ[行|い]きます。", "I go to the mountains every year."),
    "n5-sarainen": note(
      "The year after next. It's usually written 再来年; the course writes さ来年 because 再 isn't an N5 kanji.",
      "A reading to learn as a whole: さらいねん.",
      "{さ[来年|らいねん]}、[日本|にほん]に[行|い]きたいです。", "I want to go to Japan the year after next."),
    "n5-iu": note(
      "言 say, with う on the end: to say.",
      "言 reads い: いう. When people say it, it sounds like ゆう.",
      "[先生|せんせい]は[何|なん]と{[言|い]いました}か。", "What did the teacher say?"),
    "kanji-foundation-hitokoto": note(
      "一 one and 言 word: a single word, or a few words.",
      "Both kun'yomi: 一 reads ひと and 言 reads こと: ひとこと.",
      "{[一言|ひとこと]}おねがいします。", "Please say a few words."),
    "n5-go-2": note(
      "Part of a language's name: 日本語, Japanese; フランス語, French. It isn't always the country plus 語: English is 英語.",
      "The reading from the kanji lesson: ご.",
      "フランス{[語|ご]}をはなします。", "I speak French."),
    "hanasu": note(
      "話 talk, with す on the end: to speak, to talk.",
      "The reading from the kanji lesson: はな, then す.",
      "[先生|せんせい]と[日本語|にほんご]で{[話|はな]します}。", "I speak Japanese with my teacher."),
    "n5-hanashi": note(
      "A talk, a chat, or a story.",
      "はなし, the noun from はなす.",
      "おもしろい{[話|はなし]}ですね。", "What an interesting story."),
    "n5-denwa": note(
      "電 electricity and 話 talk: a telephone, or a phone call.",
      "でん, and 話's on'yomi わ: でんわ.",
      "[毎日|まいにち][母|はは]に{[電話|でんわ]}します。", "I call my mother every day."),
    "nomu": note(
      "飲 drink, with む on the end: to drink.",
      "The reading from the kanji lesson: の, then む.",
      "[水|みず]を{[飲|の]みます}。", "I drink water."),
    "jikan": note(
      "時 time and 間 interval: the stretch between two moments. Time.",
      "じ and かん, both on'yomi.",
      "{[時間|じかん]}がありません。", "I don't have time."),
    "n5-ji": note(
      "After a number, o'clock: 三時, three o'clock.",
      "じ. Watch for 四時 (よじ), 七時 (しちじ) and 九時 (くじ).",
      "[今|いま]{[三時|さんじ]}です。", "It's three o'clock now."),
    "n5-tokidoki": note(
      "時 time, twice: time and again. Sometimes. 々 repeats the kanji before it.",
      "とき, then とき again, softened to どき: ときどき.",
      "{[時々|ときどき]}[山|やま]に[行|い]きます。", "I sometimes go to the mountains."),
    "n5-jikan": note(
      "After a number, hours: 二時間, two hours.",
      "じかん, as in 時間.",
      "[毎日|まいにち]{[二時間|にじかん]}べんきょうします。", "I study for two hours every day."),
    "n5-ame": note(
      "Rain.",
      "The reading from the kanji lesson: あめ.",
      "{[雨|あめ]}がふっています。", "It's raining."),
    "n5-denki": note(
      "電 electricity and 気 energy: electricity, or the lights.",
      "でん and き, both on'yomi.",
      "{[電気|でんき]}をつけてください。", "Please turn on the light."),
    "n5-eki": note(
      "A station, for trains.",
      "The reading from the kanji lesson: えき.",
      "{[駅|えき]}はどこですか。", "Where is the station?"),
    "kanji-foundation-ekimae": note(
      "駅 station and 前 front: the area in front of a station.",
      "えき and まえ.",
      "{[駅前|えきまえ]}にきっさてんがあります。", "There's a café in front of the station."),
    "iku": note(
      "行 go, with く on the end: to go.",
      "The reading from the kanji lesson: い, then く. In writing you'll also see ゆく.",
      "[学校|がっこう]へ{[行|い]きます}。", "I go to school."),
    "n5-gozen": note(
      "午 noon and 前 before: before noon. The morning, a.m.",
      "ご, and 前's on'yomi ぜん: ごぜん.",
      "{[午前|ごぜん]}[十時|じゅうじ]にあいましょう。", "Let's meet at 10 a.m."),
    "n5-gogo": note(
      "午 noon and 後 after: after noon. The afternoon, p.m.",
      "ご, and 後's on'yomi ご: ごご.",
      "{[午後|ごご]}は[休|やす]みです。", "I'm off in the afternoon."),
    "n5-mae": note(
      "Before, or in front.",
      "The reading from the kanji lesson: まえ.",
      "[駅|えき]の{[前|まえ]}であいましょう。", "Let's meet in front of the station."),
    "n5-mae-2": note(
      "After a time, ago: 三日前, three days ago. After a place, in front of it: 駅前.",
      "まえ, as in 前.",
      "{[三日前|みっかまえ]}に[来|き]ました。", "I came three days ago."),
    "n5-ato": note(
      "Later, after, or the rest.",
      "The reading from the kanji lesson: あと.",
      "{[後|あと]}で[行|い]きます。", "I'll go later."),
    "n5-ushiro": note(
      "Behind, or the back of something.",
      "The whole word is うしろ: 後 stands for うし, and ろ is written in hiragana.",
      "[車|くるま]の{[後|うし]ろ}にいます。", "I'm behind the car."),
    "n5-yasumu": note(
      "休 rest, with む on the end: to rest, take a break, or take time off.",
      "The reading from the kanji lesson: やす, then む.",
      "[今日|きょう]は[学校|がっこう]を{[休|やす]みます}。", "I'm taking the day off school today."),
    "n5-yasumi": note(
      "A holiday, a day off, or a break.",
      "やすみ, the noun from やすむ.",
      "{[休|やす]み}の[日|ひ]は[何|なに]をしますか。", "What do you do on your days off?"),
    "kuru": note(
      "来 come, with る on the end: to come.",
      "来 reads く in くる, and changes as the verb does: きます, こない, きた.",
      "[友人|ゆうじん]がうちに{[来|き]ます}。", "A friend is coming to my house."),
    "n5-otoko": note(
      "A man, or male. For a particular person, say 男の人: 男 alone can sound blunt.",
      "The reading from the kanji lesson: おとこ.",
      "あの{[男|おとこ]}の[人|ひと]は[先生|せんせい]です。", "That man is a teacher."),
    "n5-kita": note(
      "North.",
      "The reading from the kanji lesson: きた.",
      "[駅|えき]の{[北|きた]}に[山|やま]があります。", "There's a mountain north of the station."),
    "n5-ashi": note(
      "A foot, or a leg.",
      "The reading from the kanji lesson: あし.",
      "{[足|あし]}がいたいです。", "My foot hurts."),
    "kanji-foundation-tariru": note(
      "足 sufficient, with りる on the end: to be enough.",
      "足 reads た here: たりる.",
      "[時間|じかん]が{[足|た]りません}。", "There isn't enough time."),
    "n5-mimi": note(
      "An ear.",
      "The reading from the kanji lesson: みみ.",
      "{[耳|みみ]}が[大|おお]きいですね。", "What big ears you have!"),

    // ---- Level 5 ------------------------------------------------------------------
    "kanji-foundation-isshuukan": note(
      "一 one, 週 week and 間 interval: one week, as a length of time.",
      "いち becomes いっ before しゅう: いっしゅうかん.",
      "{[一週間|いっしゅうかん]}[休|やす]みます。", "I'm taking a week off."),
    "kanji-foundation-higashiguchi": note(
      "東 east and 口 opening: the east exit of a station.",
      "ひがし, and くち softens to ぐち after it: ひがしぐち.",
      "{[東口|ひがしぐち]}で[会|あ]いましょう。", "Let's meet at the east exit."),
    "n5-konshuu": note(
      "今 now and 週 week: this week.",
      "こん and しゅう, both on'yomi.",
      "{[今週|こんしゅう]}はいそがしいです。", "I'm busy this week."),
    "n5-senshuu": note(
      "先 earlier and 週 week: last week.",
      "せん and しゅう, both on'yomi.",
      "{[先週|せんしゅう]}、[友人|ゆうじん]に[会|あ]いました。", "I met a friend last week."),
    "kanji-foundation-hanami": note(
      "花 flower and 見 look: flower viewing, picnics under the cherry blossoms in spring.",
      "はな and み.",
      "[四月|しがつ]に{[花見|はなみ]}をします。", "We go cherry-blossom viewing in April."),
    "kanji-foundation-dokusho": note(
      "読 read and 書 writing: reading books, as a pastime.",
      "どく and しょ, both on'yomi.",
      "しゅみは{[読書|どくしょ]}です。", "My hobby is reading."),
    "n5-tabun": note(
      "多 many and 分 part: in most cases. Probably, maybe.",
      "た and ぶん, both on'yomi.",
      "{[多分|たぶん]}[雨|あめ]でしょう。", "It'll probably rain."),
    "n5-gaikoku": note(
      "外 foreign and 国 country: a foreign country, or abroad.",
      "がい and こく, both on'yomi. This is where 外's がい comes in.",
      "{[外国|がいこく]}に[行|い]きたいです。", "I want to go abroad."),
    "n5-gaikokujin": note(
      "外国 foreign country and 人 person: a foreigner.",
      "がいこく, then じん.",
      "この[会社|かいしゃ]は{[外国人|がいこくじん]}が[多|おお]いです。", "There are a lot of foreigners at this company."),
    "kanji-foundation-kokuritsu": note(
      "国 country and 立 stand: set up by the country. National, state-run.",
      "こく, and 立's on'yomi りつ: こくりつ.",
      "{[国立|こくりつ]}[大学|だいがく]に[入|はい]りました。", "I got into a national university."),
    "n5-shuukan": note(
      "After a number, weeks: 二週間, two weeks.",
      "しゅうかん: 週 しゅう and 間 かん.",
      "{[二週間|にしゅうかん]}[日本|にほん]にいました。", "I was in Japan for two weeks."),
    "n5-maishuu": note(
      "毎 every and 週 week: every week.",
      "まい and しゅう, both on'yomi.",
      "{[毎週|まいしゅう]}[母|はは]に[会|あ]います。", "I see my mother every week."),
    "n5-raishuu": note(
      "来 next and 週 week: next week.",
      "らい and しゅう, both on'yomi.",
      "{[来週|らいしゅう]}テストがあります。", "There's a test next week."),
    "yomu": note(
      "読 read, with む on the end: to read.",
      "The reading from the kanji lesson: よ, then む.",
      "[毎日|まいにち][新聞|しんぶん]を{[読|よ]みます}。", "I read the newspaper every day."),
    "n5-nagai": note(
      "長 long, with い on the end: long.",
      "The reading from the kanji lesson: なが, then い.",
      "この[道|みち]は{[長|なが]い}です。", "This road is long."),
    "kanji-foundation-shachou": note(
      "社 company and 長 leader: the head of a company, its president.",
      "しゃ, and 長's on'yomi ちょう: しゃちょう.",
      "{[社長|しゃちょう]}は[外国人|がいこくじん]です。", "The company president is a foreigner."),
    "n5-kau": note(
      "買 buy, with う on the end: to buy.",
      "The reading from the kanji lesson: か, then う.",
      "[花|はな]を{[買|か]いました}。", "I bought some flowers."),
    "n5-au": note(
      "会 meet, with う on the end: to meet someone.",
      "会 reads あ here: あう.",
      "[駅|えき]で[友人|ゆうじん]に{[会|あ]います}。", "I'm meeting a friend at the station."),
    "n5-kaisha": note(
      "会 association and 社 company: a company, or the office you work at.",
      "かい and しゃ, both on'yomi.",
      "[父|ちち]は{[会社|かいしゃ]}に[行|い]きました。", "My father has gone to work."),
    "kiku": note(
      "聞 hear, with く on the end: to hear, to listen, or to ask.",
      "The reading from the kanji lesson: き, then く.",
      "おんがくを{[聞|き]きます}。", "I listen to music."),
    "n5-shinbun": note(
      "新 new and 聞 hear: new things you hear about. A newspaper.",
      "しん, and 聞's on'yomi ぶん: しんぶん.",
      "{[新聞|しんぶん]}はどこですか。", "Where's the newspaper?"),
    "n5-yasui": note(
      "安 cheap, with い on the end: cheap, inexpensive.",
      "The reading from the kanji lesson: やす, then い.",
      "この[店|みせ]は{[安|やす]い}です。", "This shop is cheap."),
    "atarashii": note(
      "新 new, with しい on the end: new.",
      "The reading from the kanji lesson: あたら, then しい.",
      "{[新|あたら]しい}[車|くるま]ですね。", "That's a new car, isn't it?"),
    "n5-mise": note(
      "A shop, or store.",
      "The reading from the kanji lesson: みせ.",
      "{[店|みせ]}は[十|じゅう]じからです。", "The shop opens at ten."),
    "n5-hana": note(
      "A flower.",
      "The reading from the kanji lesson: はな.",
      "きれいな{[花|はな]}ですね。", "What pretty flowers."),
    "furui": note(
      "古 old, with い on the end: old, for things. For people, say 年をとった.",
      "The reading from the kanji lesson: ふる, then い.",
      "この[車|くるま]は{[古|ふる]い}です。", "This car is old."),
    "n5-ooi": note(
      "多 many, with い on the end: there are many, a lot. Say 人が多い, there are many people; for \"many people\" before a noun, use たくさんの人.",
      "The reading from the kanji lesson: おお, then い.",
      "[日本|にほん]は[山|やま]が{[多|おお]い}です。", "Japan has a lot of mountains."),
    "n5-okane": note(
      "お and 金 money: money.",
      "お, then 金 read かね: おかね.",
      "{お[金|かね]}がありません。", "I don't have any money."),
    "n5-higashi": note(
      "East.",
      "The reading from the kanji lesson: ひがし.",
      "[日|ひ]は{[東|ひがし]}からのぼります。", "The sun rises in the east."),
    "n5-nishi": note(
      "West.",
      "The reading from the kanji lesson: にし.",
      "[日|ひ]は{[西|にし]}にしずみます。", "The sun sets in the west."),
    "kanji-foundation-nishiguchi": note(
      "西 west and 口 opening: the west exit of a station.",
      "にし, and くち softens to ぐち after it: にしぐち.",
      "{[西口|にしぐち]}は[右|みぎ]です。", "The west exit is on the right."),
    "n5-minami": note(
      "South.",
      "The reading from the kanji lesson: みなみ.",
      "[日本|にほん]の{[南|みなみ]}はあたたかいです。", "The south of Japan is warm."),
    "kanji-foundation-minamiguchi": note(
      "南 south and 口 opening: the south exit of a station.",
      "みなみ, and くち softens to ぐち after it: みなみぐち.",
      "{[南口|みなみぐち]}から[出|で]てください。", "Please go out through the south exit."),
    "n5-kuni": note(
      "A country, or the place you're from.",
      "On its own, 国 uses its kun'yomi くに.",
      "お{[国|くに]}はどちらですか。", "Which country are you from?"),
    "n5-michi": note(
      "A road, a street, or the way somewhere: 道を聞く, to ask the way.",
      "The reading from the kanji lesson: みち.",
      "[駅|えき]への{[道|みち]}を[聞|き]きました。", "I asked the way to the station."),
    "n5-sakana": note(
      "A fish, or fish to eat.",
      "The reading from the kanji lesson: さかな.",
      "[毎日|まいにち]{[魚|さかな]}を[食|た]べます。", "I eat fish every day."),
    "n5-sora": note(
      "The sky.",
      "The reading from the kanji lesson: そら.",
      "{[空|そら]}がきれいです。", "The sky is beautiful."),
    // The days of the week, with 曜 (Level 5). Each is a planet's kanji, 曜
    // weekday and 日 day; 日 reads び at the end of all seven.
    "n5-getsuyoubi": note(
      "月 moon, 曜 weekday and 日 day: the moon's day. Monday.",
      "げつ, よう, then び: the last 日 softens from ひ to び in all seven days.",
      "{[月曜日|げつようび]}は[学校|がっこう]があります。", "I have school on Monday."),
    "n5-kayoubi": note(
      "火 fire, 曜 weekday and 日 day: fire's day. Tuesday.",
      "か, よう, then び.",
      "{[火曜日|かようび]}にテストがあります。", "There's a test on Tuesday."),
    "n5-suiyoubi": note(
      "水 water, 曜 weekday and 日 day: water's day. Wednesday.",
      "すい, よう, then び.",
      "{[水曜日|すいようび]}は[休|やす]みです。", "I'm off on Wednesday."),
    "n5-mokuyoubi": note(
      "木 tree, 曜 weekday and 日 day: the tree's day. Thursday.",
      "木 reads もく here, its on'yomi: もく, よう, then び.",
      "{[木曜日|もくようび]}に[友人|ゆうじん]とあいます。", "I'm meeting a friend on Thursday."),
    "n5-kinyoubi": note(
      "金 gold, 曜 weekday and 日 day: gold's day. Friday.",
      "金 reads きん here, its on'yomi: きん, よう, then び.",
      "{[金曜日|きんようび]}の[午後|ごご]はひまです。", "I'm free on Friday afternoon."),
    "n5-doyoubi": note(
      "土 earth, 曜 weekday and 日 day: the earth's day. Saturday.",
      "土 reads ど here, its on'yomi: ど, よう, then び.",
      "{[土曜日|どようび]}に[山|やま]へ[行|い]きます。", "I'm going to the mountains on Saturday."),
    "n5-nichiyoubi": note(
      "日 sun, 曜 weekday and 日 day: the sun's day. Sunday.",
      "The first 日 is にち and the last is び: にちようび.",
      "{[日曜日|にちようび]}は[何|なに]をしますか。", "What do you do on Sundays?"),
    "kanji-foundation-aku": note(
      "空 empty, with く on the end: to become free or empty, like a seat or a room.",
      "空 reads あ here: あく.",
      "このせきは{[空|あ]いて}いますか。", "Is this seat free?")
  });

  function noteFor(wordId) {
    return NOTES[wordId] || null;
  }

  // How a word is used: a verb's group (as Grammar names them) and, where
  // particles trip learners up, one short pattern with its English.
  const use = (group, pattern = "", english = "") => Object.freeze({ group, pattern, english });
  const USAGE = Object.freeze({
    "n5-ageru": use("る-verb", "てを上げる", "to raise your hand"),
    "n5-umareru": use("る-verb", "にほんで生まれる", "to be born in Japan"),
    "n5-hairu": use("う-verb, though it ends in る", "へやに入る", "to go into a room"),
    "n5-ireru": use("る-verb", "コーヒーにさとうを入れる", "to put sugar in coffee"),
    "miru": use("る-verb", "テレビを見る", "to watch TV"),
    "n5-miseru": use("る-verb", "ともだちにしゃしんを見せる", "to show a friend a photo"),
    "kaku": use("う-verb", "てがみを書く", "to write a letter"),
    "taberu": use("る-verb", "パンを食べる", "to eat bread"),
    "n5-wakaru": use("う-verb", "にほんごが分かる", "to understand Japanese (が, not を)"),
    "n5-deru": use("る-verb", "うちを出る", "to leave home (を marks the place you leave)"),
    "n5-dasu": use("う-verb", "しゅくだいを出す", "to hand in homework"),
    "n5-dekakeru": use("る-verb"),
    "n5-tatsu": use("う-verb"),
    "n5-iu": use("う-verb"),
    "hanasu": use("う-verb", "ともだちと話す", "to talk with a friend"),
    "nomu": use("う-verb", "みずを飲む", "to drink water"),
    "iku": use("う-verb; its て-form is 行って", "がっこうへ行く", "to go to school"),
    "n5-yasumu": use("う-verb", "がっこうを休む", "to take a day off school"),
    "kuru": use("irregular: きます, こない, きた", "うちに来る", "to come to my house"),
    "kanji-foundation-tariru": use("る-verb", "じかんが足りる", "to have enough time (が)"),
    "yomu": use("う-verb", "ほんを読む", "to read a book"),
    "n5-kau": use("う-verb"),
    "n5-au": use("う-verb", "ともだちに会う", "to meet a friend (に, not を)"),
    "kiku": use("う-verb", "おんがくを聞く", "to listen to music"),
    "kanji-foundation-aku": use("う-verb", "せきが空く", "a seat becomes free (が)"),
    "n5-jouzu": use("な-adjective", "りょうりが上手です", "is good at cooking"),
    "n5-heta": use("な-adjective", "うたが下手です", "is bad at singing"),
    "n5-ooi": use("い-adjective", "ひとが多いです", "there are many people. For \"many people\" before a noun, say たくさんのひと"),
    "n5-sukunai": use("い-adjective", "ひとが少ないです", "there are few people")
  });

  function usageOf(wordId) {
    return USAGE[wordId] || null;
  }

  // The sense a kanji has in a word, as its note gives it ("日 sun and 本
  // origin" gives 本 origin in 日本), or "" when the note doesn't say.
  function senseOf(wordId, character) {
    const text = noteFor(wordId)?.meaning || "";
    const at = text.search(new RegExp(`(^|[^\u4e00-\u9fff])${character} `, "u"));
    if (at < 0) return "";
    const rest = text.slice(text.indexOf(`${character} `, at) + character.length + 1).replace(/^is /, "");
    return rest.match(/^([a-z][a-z' -]*?)(?= and |, | with|:|\.|\))/)?.[1] || "";
  }

  // Words read as a whole, where no single kanji has its own reading: 一人
  // is ひとり, not 人 read ひと. tests/kanji-srs-unit.js stops any new word
  // with an unread kanji until it is listed here or checked there.
  const WHOLE_WORD_READINGS = Object.freeze(new Set([
    "n5-hitori", "n5-futari", "n5-otona", "kyou", "n5-kotoshi", "n5-jouzu", "n5-heta", "n5-tsuitachi", "n5-hatsuka"
  ]));

  const toHiragana = (value) => String(value || "").replace(/[ァ-ヶ]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) - 0x60));
  const wordText = (word) => (Array.isArray(word?.segments) ? word.segments : [])
    .map((segment) => typeof segment === "string" ? segment : String(segment?.base || ""))
    .join("") || String(word?.expression || "");

  // Which reading each kanji in a word uses, in order: { character, reading,
  // kind } or null where none fits (a sound change, as in 入口 いりぐち).
  // The readings are fitted left to right across the whole word, reading as
  // many kanji as possible and then the longest readings: 一月 ひとつき is
  // 一 ひと and 月 つき, not 一 ひとつ; 口 is くち, not く. Every kanji is null
  // in a word read as a whole. entryFor(character) gives a kanji's readings.
  function readingsIn(word, entryFor) {
    const characters = wordText(word).match(/[一-鿿]/gu) || [];
    if (!word || WHOLE_WORD_READINGS.has(word.id)) return characters.map(() => null);
    const kana = toHiragana(word.kana);
    let best = null;
    (function fit(index, from, chosen) {
      if (index === characters.length) {
        const read = chosen.filter(Boolean);
        const length = read.reduce((sum, row) => sum + row.reading.length, 0);
        if (!best || read.length > best.read || (read.length === best.read && length > best.length)) best = { read: read.length, length, chosen };
        return;
      }
      const entry = entryFor?.(characters[index]);
      [
        ...(entry?.onReadings || []).map((reading) => ({ reading, kind: "On'yomi" })),
        ...(entry?.kunReadings || []).map((reading) => ({ reading, kind: "Kun'yomi" }))
      ].forEach((row) => {
        const at = kana.indexOf(toHiragana(row.reading), from);
        if (at >= 0) fit(index + 1, at + row.reading.length, [...chosen, { character: characters[index], ...row }]);
      });
      fit(index + 1, from, [...chosen, null]);
    })(0, 0, []);
    return best.chosen;
  }

  // The reading one kanji has in a word, or null.
  function readingIn(word, character, entryFor) {
    return readingsIn(word, entryFor).find((row) => row?.character === character) || null;
  }

  // What the voice says for a word: its written form, so VOICEVOX gives it
  // the dictionary's pitch, except the words it would misread from the
  // kanji (一月 as いちがつ, 七 as なな, a ～ counter as a word on its own),
  // which are said from their kana. Kana alone costs pitch and can be
  // misread too (はち as わち), so it is the exception. Checked word by word
  // with tests/kanji-voicevox-check.js against VOICEVOX 0.26.2.
  const SPOKEN_FROM_KANA = Object.freeze(new Set([
    "n5-hitotsuki", "n5-tsuitachi", "n5-jin", "n5-nin", "nihon", "n5-gatsu", "n5-shichi",
    "n5-juu-2", "n5-nan", "n5-fun", "n5-nen", "n5-go-2", "n5-ji", "kanji-foundation-aku"
  ]));

  function spokenText(word, written) {
    const text = SPOKEN_FROM_KANA.has(word?.id) || !written ? word?.kana : written;
    return String(text || "").replace(/～/g, "");
  }

  // What the voice says for an example sentence: as written, for the
  // dictionary's pitch, except the furigana words VOICEVOX misreads written
  // (日本 as にっぽん against にほん, 二つ as に, 何 as なに before です,
  // 魚 as ぎょ), which are said from their furigana in katakana. Katakana,
  // because a hiragana は at the start of a word is read as the particle わ
  // (はは as わわ). Checked with tests/kanji-voicevox-check.js.
  // The words said from their furigana live in shared/japanese-speech.js,
  // which Vocab speaks through too.
  const SAID_FROM_FURIGANA = speech?.SAID_FROM_FURIGANA || new Set();
  function spokenSentence(markup) {
    return speech ? speech.spokenText(markup) : String(markup || "").replace(/\[([^|\]]*)\|[^\]]*\]/g, "$1").replace(/[{}]/g, "");
  }

  return Object.freeze({ NOTES, USAGE, WHOLE_WORD_READINGS, SPOKEN_FROM_KANA, SAID_FROM_FURIGANA, noteFor, senseOf, usageOf, readingsIn, readingIn, spokenText, spokenSentence });
});
