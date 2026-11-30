(function exposeVocabDeckCardsU08a(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabDeckCardGroups = root.VocabDeckCardGroups || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCardsU08a() {
  "use strict";

  // Skoura N5 deck, word group u08a: Unit 8 Food and drinks, Lessons 1–5.
  // Format: vocab-deck-cards.js. Each sentence is written to fit its picture.
  const card = (wordId, meaning, sentence, english, picture, extra = {}) => ({ wordId, meaning, sentence, english, picture, ...extra });

  return Object.freeze({
    group: "u08a",
    cards: Object.freeze([
      card("taberu", "to eat", "[兄|あに]はご[飯|はん]をたくさん{[食|た]べます}。", "My older brother eats a lot.", "man-eating"),
      card("nomu", "to drink", "[暑|あつ]いので[水|みず]を{[飲|の]みます}。", "It's hot, so I drink water.", "deck-drink_water_boy2"),
      card("n5-asagohan", "breakfast", "カフェで{[朝|あさ]ご[飯|はん]}を[食|た]べます。", "I have breakfast at a café.", "deck-cafe_morning_coffee_set"),
      card("n5-hirugohan", "lunch", "[学校|がっこう]の{[昼|ひる]ご[飯|はん]}は[給食|きゅうしょく]です。", "At school, we eat a school-provided lunch.", "deck-kyusyoku_haizen"),
      card("n5-bangohan", "dinner", "[母|はは]が{[晩|ばん]ご[飯|はん]}を[作|つく]りました。", "My mother made dinner.", "deck-mother_gohan_yosou"),
      card("n5-yuuhan", "dinner, evening meal", "{[夕飯|ゆうはん]}は[七時|しちじ]からです。", "Dinner is at seven.", "deck-family_syokutaku"),
      card("n5-gohan", "cooked rice; meal", "{ご[飯|はん]}をもう[一杯|いっぱい]ください。", "Another bowl of rice, please.", "deck-food_gohan_hakumai"),
      card("n5-pan", "bread", "[朝|あさ]は{パン}を[食|た]べます。", "I eat bread in the morning.", "deck-bread_syokupan"),
      card("vocab-onigiri", "rice ball", "[昼|ひる]に{おにぎり}を[二|ふた]つ[食|た]べました。", "I ate two rice balls for lunch.", "onigiri"),
      card("n5-obentou", "packed lunch", "[公園|こうえん]で{お[弁当|べんとう]}を[食|た]べます。", "I eat my packed lunch in the park.", "deck-bentou_woman2"),
      card("mizu", "water", "{[水|みず]}を[一杯|いっぱい]ください。", "A glass of water, please.", "glass-of-water"),
      card("n5-ocha", "(green) tea", "[熱|あつ]い{お[茶|ちゃ]}はいかがですか。", "Would you like some hot tea?", "deck-drink_greentea"),
      card("n5-koohii", "coffee", "[父|ちち]は[毎朝|まいあさ]{コーヒー}を[飲|の]みます。", "My father drinks coffee every morning.", "deck-drink_coffee_tea_man"),
      card("n5-koucha", "black tea", "[朝|あさ]は{[紅茶|こうちゃ]}を[飲|の]みます。", "I drink black tea in the morning.", "deck-cafe_tea"),
      card("n5-nomimono", "drink", "[冷|つめ]たい{[飲|の]み[物|もの]}がほしいです。", "I want a cold drink.", "deck-drink_pack"),
      card("n5-gyuunyuu", "milk", "[毎朝|まいあさ]{[牛乳|ぎゅうにゅう]}を[飲|の]みます。", "I drink milk every morning.", "milk"),
      card("n5-osake", "alcohol; sake", "[祖父|そふ]は{お[酒|さけ]}が[好|す]きです。", "My grandfather likes sake.", "deck-drink_nihonsyu"),
      card("vocab-juusu", "juice, soft drink", "{ジュース}を[一本|いっぽん][買|か]いました。", "I bought a can of juice.", "deck-can_juice"),
      card("n5-tabemono", "food", "[箱|はこ]の[中|なか]に{[食|た]べ[物|もの]}があります。", "There's food in the box.", "deck-food_box"),
      card("n5-niku", "meat", "[今晩|こんばん]は{[肉|にく]}を[焼|や]きます。", "Tonight I'll grill some meat.", "deck-food_niku_gyuniku_steak"),
      card("n5-gyuuniku", "beef", "{[牛肉|ぎゅうにく]}は[高|たか]いです。", "Beef is expensive.", "deck-niku_gyu"),
      card("n5-butaniku", "pork", "{[豚肉|ぶたにく]}を[三百|さんびゃく]グラム[買|か]いました。", "I bought 300 grams of pork.", "deck-niku_buta"),
      card("n5-toriniku", "chicken (meat)", "{[鶏肉|とりにく]}でカレーを[作|つく]ります。", "I make curry with chicken.", "deck-niku_tori"),
      card("n5-sakana", "fish", "[海|うみ]に{[魚|さかな]}がたくさんいます。", "There are lots of fish in the sea.", "deck-sakana_mure"),
      card("n5-tamago", "egg", "{[卵|たまご]}を[一|ひと]つ[割|わ]ります。", "I crack an egg.", "deck-egg_ware"),
      card("n5-yasai", "vegetable", "[毎日|まいにち]{[野菜|やさい]}を[食|た]べましょう。", "Let's eat vegetables every day.", "deck-vegetable"),
      card("n5-kudamono", "fruit", "かごに{[果物|くだもの]}がたくさんあります。", "There's lots of fruit in the basket.", "deck-fruits_basket"),
      card("vocab-ringo", "apple", "この{りんご}は[甘|あま]いです。", "This apple is sweet.", "apple"),
      card("vocab-tomato", "tomato", "[赤|あか]い{トマト}を[買|か]いました。", "I bought red tomatoes.", "deck-tomato_red"),
      card("vocab-kyabetsu", "cabbage", "{キャベツ}を[細|ほそ]く[切|き]ります。", "I cut the cabbage into thin strips.", "deck-vegetable_cabbage2"),
      card("vocab-kyuuri", "cucumber", "[夏|なつ]は[冷|つめ]たい{きゅうり}がおいしいです。", "Cold cucumber is delicious in summer.", "deck-thumbnail_food_kyuuri_bou"),
      card("vocab-jagaimo", "potato", "カレーに{じゃがいも}を[入|い]れます。", "I put potatoes in the curry.", "deck-jagaimo_poteto"),
      card("vocab-tamanegi", "onion", "{たまねぎ}を[切|き]ると[涙|なみだ]が[出|で]ます。", "Cutting onions makes me cry.", "deck-tamanegi_onion--1-"),
      card("vocab-nasu", "aubergine, eggplant", "この{なす}は[丸|まる]いです。", "This aubergine is round.", "deck-vegetable_marunasu"),
      card("vocab-ninjin", "carrot", "[馬|うま]は{にんじん}が[好|す]きです。", "Horses like carrots.", "deck-character_ninjin"),
      card("vocab-abokado", "avocado", "{アボカド}を[半分|はんぶん]に[切|き]りました。", "I cut the avocado in half.", "deck-fruit_avocado"),
      card("vocab-suika", "watermelon", "[夏|なつ]に{すいか}[割|わ]りをしました。", "We played watermelon-splitting in summer.", "deck-suikawari"),
      card("vocab-budou", "grapes", "[秋|あき]に{ぶどう}を[取|と]りに[行|い]きます。", "We go grape-picking in autumn.", "deck-kari_budou"),
      card("vocab-momo", "peach", "{もも}はやわらかいです。", "Peaches are soft.", "deck-fruit_momo"),
      card("vocab-piinattsu", "peanuts", "ビールと{ピーナッツ}を[買|か]いました。", "I bought beer and peanuts.", "deck-peanuts"),
      card("vocab-sushi", "sushi", "[日本|にほん]で{すし}を[食|た]べたいです。", "I want to eat sushi in Japan.", "deck-food_sushi", { say: { "日本": "にほん" } }),
      card("vocab-toufu", "tofu", "{とうふ}は[白|しろ]くてやわらかいです。", "Tofu is white and soft.", "deck-food_tofu_kinu"),
      card("vocab-raamen", "ramen", "[寒|さむ]い[日|ひ]は{ラーメン}が[食|た]べたいです。", "On cold days I want ramen.", "deck-food_ramen"),
      card("n5-karee", "curry (with rice)", "[辛|から]い{カレー}が[好|す]きです。", "I like spicy curry.", "deck-syokuji_curry_man", { say: { "辛": "から" } }),
      card("vocab-tenpura", "tempura", "エビの{[天|てん]ぷら}はおいしいです。", "Prawn tempura is delicious.", "deck-food_tenpura"),
      card("n5-okashi", "sweets, snacks", "[友達|ともだち]に{お[菓子|かし]}をもらいました。", "A friend gave me some sweets.", "deck-sweets_okashi_tsumeawase"),
      card("n5-ame-2", "(hard) candy, sweet", "[子供|こども]に{[飴|あめ]}をあげました。", "I gave the child a sweet.", "deck-candy"),
      card("vocab-keeki", "cake", "どの{ケーキ}にしますか。", "Which cake would you like?", "deck-cake_waitress_job"),
      card("vocab-kafe", "café", "{カフェ}でゆっくり[休|やす]みます。", "I relax at a café.", "deck-cafe_window"),
      card("n5-resutoran", "restaurant", "[駅|えき]の[前|まえ]に{レストラン}があります。", "There's a restaurant in front of the station.", "deck-tatemono_restaurant"),
      card("n5-kissaten", "café, coffee shop", "{[喫茶店|きっさてん]}で[友達|ともだち]と[話|はな]します。", "I chat with a friend at a coffee shop.", "deck-bg_cafe"),
      card("n5-shokudou", "dining hall, cafeteria", "[会社|かいしゃ]の{[食堂|しょくどう]}で[昼|ひる]ご[飯|はん]を[食|た]べます。", "I eat lunch in the company cafeteria.", "deck-syokudou")
    ])
  });
});
