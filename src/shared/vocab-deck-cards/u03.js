(function exposeVocabDeckCardsU03(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabDeckCardGroups = root.VocabDeckCardGroups || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCardsU03() {
  "use strict";

  // Skoura N5 deck, word group u03: Unit 3 Numbers and money.
  // Format: vocab-deck-cards.js. Each sentence is written to fit its picture.
  const card = (wordId, meaning, sentence, english, picture, extra = {}) => ({ wordId, meaning, sentence, english, picture, ...extra });

  return Object.freeze({
    group: "u03",
    cards: Object.freeze([
      card("n5-ichi", "one", "[姉|あね]は{[一|いち]}[番|ばん]になりました。", "My older sister came first.", "deck-medal1"),
      card("n5-ni", "two", "[指|ゆび]を{[二|に]}[本|ほん][出|だ]します。", "I hold up two fingers.", "deck-pose_peace_sign_woman"),
      card("n5-san-2", "three", "この[女|おんな]の[子|こ]は{[三|さん]}[歳|さい]です。", "This girl is three years old.", "deck-shichigosan3"),
      card("n5-shi", "four", "うちの[猫|ねこ]は{[四|よん]}[歳|さい]です。", "Our cat is four years old.", "deck-pet_cat_birthday_cake"),
      card("n5-go", "five", "[弟|おとうと]は{[五|ご]}[歳|さい]です。", "My little brother is five.", "deck-shichigosan5"),
      card("n5-roku", "six", "[小学校|しょうがっこう]は{[六|ろく]}[年生|ねんせい]までです。", "Elementary school goes up to sixth grade.", "deck-thumbnail_gakunen"),
      card("n5-shichi", "seven", "[今日|きょう]は{[七|しち]}[五|ご][三|さん]です。", "Today is Shichi-Go-San, the festival for children of seven, five and three.", "deck-shichigosan7", { wordSay: "しち", say: { "七": "しち", "五": "ご", "三": "さん" } }),
      card("n5-hachi", "eight", "[毎朝|まいあさ]{[八|はち]}[時|じ]に[起|お]きます。", "I get up at eight every morning.", "deck-mezamashidokei"),
      card("n5-kyuu", "nine", "[野球|やきゅう]は{[九|きゅう]}[人|にん]でします。", "Baseball is played with nine players.", "deck-thumbnail_sports_baseball_man"),
      card("n5-ku", "nine (く, as in 九時)", "[毎晩|まいばん]{[九|く]}[時|じ]に[寝|ね]ます。", "I go to bed at nine every night.", "deck-sleep_eakon", { wordSay: "く" }),
      card("n5-juu", "ten", "これは{[十|じゅう]}[円|えん]です。", "This is ten yen.", "deck-money_10"),
      card("n5-zero", "zero", "このコーラはカロリー{ゼロ}です。", "This cola has zero calories.", "deck-drink_cola_zero_petbottle"),
      card("n5-rei", "zero", "テストは{[零|れい]}[点|てん]でした。", "I got zero on the test.", "deck-test0"),
      card("n5-hyaku", "hundred", "テストで{[百|ひゃく]}[点|てん]を[取|と]りました。", "I got a hundred on the test.", "deck-test100"),
      card("n5-sen", "thousand", "みんなで{[千|せん]}[羽|ば]の[鶴|つる]を[作|つく]りました。", "Together we made a thousand paper cranes.", "deck-origami_senbaduru", { say: { "羽": "ば" } }),
      card("n5-man", "ten thousand", "[今日|きょう]は[一|いち]{[万|まん]}[歩|ぽ][歩|ある]きました。", "I walked ten thousand steps today.", "deck-manpokei"),
      card("n5-bangou", "number", "この{[番号|ばんごう]}に[電話|でんわ]してください。", "Please call this number.", "deck-thumbnail_number"),
      card("kanji-foundation-me-ordinal", "-th (for order: 一つ目, the first one)", "[兄|あに]は[二|に][番|ばん]{[目|め]}でした。", "My older brother came second.", "deck-hyousyoudai"),
      card("vocab-suuji", "numeral", "[壁|かべ]に[大|おお]きい{[数字|すうじ]}があります。", "There are big numbers on the wall.", "deck-thumbnail_penki_number"),
      card("vocab-purasu", "plus", "これは{プラス}のドライバーです。", "This is a crosshead screwdriver.", "deck-driver_plus"),
      card("vocab-mainasu", "minus", "[今朝|けさ]は{マイナス}[五|ご][度|ど]でした。", "It was minus five degrees this morning.", "deck-sleep_futon_samui_woman"),
      card("n5-sai", "~ years old", "この[子|こ]は[今日|きょう][四|よん]{[歳|さい]}になりました。", "This boy turned four today.", "deck-birthday_rosoku", { wordSay: "さい" }),
      card("vocab-nansai", "how old", "すみません、{なんさい}ですか。", "Excuse me, how old are you?", "deck-monitor_tenin_nenrei_kakunin"),
      card("n5-hatachi", "20 years old", "[姉|あね]は[今年|ことし]{[二十歳|はたち]}になりました。", "My older sister turned twenty this year.", "deck-seijinshiki_couple", { wordSay: "はたち", say: { "二十歳": "はたち" } }),
      card("n5-nin", "counter for people", "[自転車|じてんしゃ]に[三|さん]{[人|にん]}[乗|の]っています。", "Three people are riding the bicycle.", "deck-jitensya_mama_3nin2", { wordSay: "にん" }),
      card("n5-hitori", "one person", "[公園|こうえん]に{[一人|ひとり]}でいます。", "I'm at the park by myself.", "deck-hitori_bocchi"),
      card("n5-futari", "two people", "{[二人|ふたり]}で[走|はし]ります。", "The two of us run together.", "deck-nininsankyaku"),
      card("kanji-foundation-yonin", "four people", "うちは{[四人|よにん]}[家族|かぞく]です。", "We are a family of four.", "deck-kazoku_kaigi"),
      card("n5-ikutsu", "how many", "[全部|ぜんぶ]で{いくつ}ありますか。", "How many are there altogether?", "deck-thumbnail_count_boy"),
      card("n5-hitotsu", "one thing", "さくらんぼが{[一|ひと]つ}あります。", "There is one cherry.", "deck-fruit_sakuranbo"),
      card("n5-futatsu", "two things", "[目玉焼|めだまや]きが{[二|ふた]つ}あります。", "There are two fried eggs.", "deck-food_medamayaki_futago"),
      card("n5-mittsu", "three things", "サイコロが{[三|みっ]つ}あります。", "There are three dice.", "deck-saikoro_color_3set"),
      card("n5-yottsu", "four things", "クローバーの[葉|は]が{[四|よっ]つ}あります。", "This clover has four leaves.", "deck-lucky_yotsuba_clover_girl"),
      card("n5-itsutsu", "five things", "このクローバーは[葉|は]が{[五|いつ]つ}です。", "This clover has five leaves.", "deck-clover_itsutsuba"),
      card("n5-muttsu", "six things", "お[腹|なか]に[四角|しかく]が{[六|むっ]つ}あります。", "There are six squares on his stomach.", "deck-body_fukkin"),
      card("n5-nanatsu", "seven things", "{[七|なな]つ}の[草|くさ]でおかゆを[作|つく]ります。", "I make rice porridge with seven herbs.", "deck-nanakusa"),
      card("n5-yattsu", "eight things", "[弟|おとうと]は[今日|きょう]で{[八|やっ]つ}になりました。", "My little brother turned eight today.", "deck-birthday_cake"),
      card("n5-kokonotsu", "nine things", "このきつねはしっぽが{[九|ここの]つ}あります。", "This fox has nine tails.", "deck-youkai_kyubinokitsune"),
      card("n5-wotoo", "ten (things)", "[指|ゆび]で{[十|とお]}まで[数|かぞ]えます。", "I count to ten on my fingers.", "deck-thumbnail_count_girl", { wordSay: "とお", say: { "十": "とお" } }),
      card("vocab-tsu-counter", "counter for things (one to nine)", "クローバーの[葉|は]は[三|みっ]{つ}です。", "A clover has three leaves.", "deck-mitsuba_clover"),
      card("n5-hon", "counter for long, thin things (ほん, ぼん or ぽん)", "[水|みず]を[二|に]{[本|ほん]}[買|か]いました。", "I bought two bottles of water.", "deck-drink_petbottle"),
      card("n5-mai", "counter for flat things", "[白|しろ]い[紙|かみ]が[一|いち]{[枚|まい]}あります。", "There is one sheet of white paper.", "deck-paper_copy_youshi_single"),
      card("n5-satsu", "counter for books", "[本棚|ほんだな]に[本|ほん]が[五十|ごじゅっ]{[冊|さつ]}あります。", "There are fifty books on the bookshelf.", "deck-book_hondana_syodana"),
      card("n5-dai", "counter for vehicles", "[駐車場|ちゅうしゃじょう]に[車|くるま]が[三|さん]{[台|だい]}あります。", "There are three cars in the car park.", "deck-car_parking_p"),
      card("n5-hiki", "counter for small animals (ひき, びき or ぴき)", "[子|こ]ぶたが[三|さん]{[匹|びき]}います。", "There are three little pigs.", "deck-monogatari_sanbikinokobuta"),
      card("n5-hai-2", "counter for cupfuls (はい, ばい or ぱい)", "[砂糖|さとう]をスプーン[一|いっ]{[杯|ぱい]}[入|い]れます。", "I add one spoonful of sugar.", "deck-spoon_surikiri_ippai"),
      card("n5-ko", "counter for small items (e.g., fruits, cups)", "みかんが[三|さん]{[個|こ]}あります。", "There are three mandarins.", "deck-fruit_mikan_set"),
      card("kanji-foundation-ippon", "one long, thin thing", "[鉛筆|えんぴつ]を{[一本|いっぽん]}[貸|か]してください。", "Could you lend me one pencil?", "deck-bunbougu_enpitsu"),
      card("kanji-foundation-sanbon", "three long, thin things", "エビフライが{[三本|さんぼん]}あります。", "There are three breaded fried prawns.", "deck-food_ebi_fry_set"),
      card("n5-kai", "counter for occurrences (~ times)", "[一日|いちにち]に[三|さん]{[回|かい]}[歯|は]を[磨|みが]きます。", "I brush my teeth three times a day.", "deck-ha_hamigaki_man"),
      card("n5-kai-2", "counter for floors of a building", "エレベーターで[五|ご]{[階|かい]}に[行|い]きます。", "I take the lift to the fifth floor.", "deck-virus_elevator_button_finger"),
      card("n5-do", "degrees (temperature or angle)", "[今日|きょう]は[三十|さんじゅう]{[度|ど]}です。", "It's thirty degrees today.", "deck-ondokei"),
      card("n5-ban-2", "number … in a sequence", "[次|つぎ]は[五|ご]{[番|ばん]}の[人|ひと]です。", "Number five is next.", "deck-shopping_reji_gyouretsu"),
      card("n5-kiro", "kilo (kilogram)", "[父|ちち]は[七十|ななじゅっ]{キロ}です。", "My father weighs seventy kilos.", "deck-kaden_taijukei"),
      card("n5-kiro-2", "kilo (kilometre)", "[毎日|まいにち][五|ご]{キロ}[走|はし]ります。", "I run five kilometres every day.", "deck-sports_marathon_woman"),
      card("n5-guramu", "gram", "[砂糖|さとう]を[百|ひゃく]{グラム}[使|つか]います。", "I use a hundred grams of sugar.", "deck-cooking_hakari"),
      card("n5-meetoru", "metre", "この[机|つくえ]は[二|に]{メートル}あります。", "This desk is two metres long.", "deck-measure"),
      card("vocab-ichido", "once", "{[一度|いちど]}[見|み]て、もう[一度|いちど][見|み]ました。", "He looked once, then looked again.", "deck-pose_nidomi2"),
      card("n5-zutsu", "each", "ケーキを[一切|ひとき]れ{ずつ}[食|た]べます。", "We each eat one slice of cake.", "deck-wakeru_cake"),
      card("n5-takusan", "many, a lot", "[今日|きょう]は[買|か]い[物|もの]を{たくさん}しました。", "I did a lot of shopping today.", "deck-shopping_happy_kamibukuro_woman"),
      card("n5-sukoshi", "a little", "[水|みず]を{[少|すこ]し}[出|だ]します。", "I let a little water run.", "deck-winter_suidoukan_chorochoro"),
      card("n5-zenbu", "all", "この[紙|かみ]を{[全部|ぜんぶ]}[読|よ]みます。", "I'll read all of these papers.", "deck-syorui_yamadumi"),
      card("n5-dake", "only", "お[皿|さら]に[一|ひと]つ{だけ}あります。", "There's only one left on the plate.", "deck-food_tabenokoshi_enryonokatamari"),
      card("vocab-daitai", "about, roughly", "[塩|しお]は{だいたい}これぐらいです。", "The salt is roughly this much.", "deck-spoon_surikiri_ippai_half"),
      card("n5-sukunai", "few, little", "もらったお[金|かね]は{[少|すく]ない}です。", "I didn't get much money.", "deck-money_kinri_sukunai"),
      card("n5-hanbun", "half", "グレープフルーツを{[半分|はんぶん]}に[切|き]りました。", "I cut the grapefruit in half.", "deck-thumbnail_fruit_grapefruit_cut"),
      card("n5-okane", "money", "[財布|さいふ]から{お[金|かね]}を[出|だ]します。", "I take money out of my wallet.", "deck-money_saifu_woman"),
      card("n5-en", "yen", "このパンは[百五十|ひゃくごじゅう]{[円|えん]}です。", "This bread is 150 yen.", "deck-mark_yen"),
      card("kanji-foundation-hyakuen", "100 yen", "ジュースは{[百円|ひゃくえん]}です。", "The juice is 100 yen.", "deck-money_100"),
      card("kanji-foundation-sen-en", "1,000 yen", "[財布|さいふ]に{[千円|せんえん]}あります。", "I have 1,000 yen in my wallet.", "deck-money_1000"),
      card("kanji-foundation-ichiman-en", "10,000 yen", "このかばんは{[一万円|いちまんえん]}です。", "This bag is 10,000 yen.", "deck-money_10000"),
      card("n5-ikura", "how much", "このシャツは{いくら}ですか。", "How much is this shirt?", "deck-nefuda_takai")
    ])
  });
});
