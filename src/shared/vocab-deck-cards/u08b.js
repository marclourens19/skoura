(function exposeVocabDeckCardsU08b(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabDeckCardGroups = root.VocabDeckCardGroups || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCardsU08b() {
  "use strict";

  // Skoura N5 deck, word group u08b: Unit 8 Food and drinks, Lessons 6–10.
  // Format: vocab-deck-cards.js. Each sentence is written to fit its picture.
  const card = (wordId, meaning, sentence, english, picture, extra = {}) => ({ wordId, meaning, sentence, english, picture, ...extra });

  return Object.freeze({
    group: "u08b",
    cards: Object.freeze([
      card("vocab-aisukuriimu", "ice cream", "[暑|あつ]い[日|ひ]は{アイスクリーム}を[食|た]べます。", "On hot days I eat ice cream.", "deck-sweets_icecream"),
      card("vocab-hanbaagaa", "hamburger", "[昼|ひる]ご[飯|はん]は{ハンバーガー}です。", "Lunch is a hamburger.", "deck-food_hamburger"),
      card("vocab-biiru", "beer", "[父|ちち]は[冷|つめ]たい{ビール}が[好|す]きです。", "My father likes cold beer.", "deck-beer_cup_bin"),
      card("vocab-menyuu", "menu", "{メニュー}を[見|み]せてください。", "Could I see the menu, please?", "deck-food_menu"),
      card("vocab-pasuta", "pasta", "[緑|みどり]の{パスタ}を[食|た]べました。", "I ate green pasta.", "deck-food_spaghetti_genovese"),
      card("vocab-tonkatsu", "pork cutlet", "{とんかつ}にソースをかけます。", "I pour sauce on the pork cutlet.", "deck-food_tonkatsu"),
      card("vocab-nattou", "natto (fermented soybeans)", "[毎朝|まいあさ]{[納豆|なっとう]}を[食|た]べます。", "I eat natto every morning.", "deck-food_natto"),
      card("vocab-piza", "pizza", "みんなで{ピザ}を[分|わ]けました。", "We shared a pizza.", "deck-pizza_margherita"),
      card("vocab-miruku", "milk", "コーヒーに{ミルク}を[入|い]れますか。", "Do you take milk in your coffee?", "deck-drink_milk_pack"),
      card("vocab-soba", "soba noodles", "あの[店|みせ]の{そば}はおいしいです。", "The soba at that shop is delicious.", "deck-building_food_soba"),
      card("vocab-ebi", "prawn, shrimp", "{えび}は[赤|あか]いです。", "The prawn is red.", "deck-fish_ebi"),
      card("vocab-misoshiru", "miso soup", "[朝|あさ]は{[味噌汁|みそしる]}を[飲|の]みます。", "I have miso soup in the morning.", "deck-food_omisoshiru"),
      card("vocab-teishoku", "set meal", "[昼|ひる]はいつも{[定食|ていしょく]}を[食|た]べます。", "I always have a set meal for lunch.", "deck-teisyoku_hiyayakko"),
      card("vocab-okazu", "side dish (with rice)", "{おかず}をご[飯|はん]の[上|うえ]に[乗|の]せます。", "I put the side dish on top of my rice.", "deck-syokuji_okazu_noseru"),
      card("vocab-okonomiyaki", "okonomiyaki (savoury pancake)", "お[祭|まつ]りで{お[好|この]み[焼|や]き}を[買|か]いました。", "I bought okonomiyaki at the festival.", "deck-omatsuri_okonomiyaki"),
      card("vocab-gyuudon", "beef bowl", "{[牛丼|ぎゅうどん]}は[安|やす]くて[早|はや]いです。", "Beef bowls are cheap and quick.", "deck-food_gyudon"),
      card("vocab-gyouza", "gyoza dumplings", "{[餃子|ぎょうざ]}を[十|じゅっ][個|こ][食|た]べました。", "I ate ten gyoza.", "deck-food_gyouza"),
      card("vocab-yakizakana", "grilled fish", "[晩|ばん]ご[飯|はん]は{[焼|や]き[魚|ざかな]}です。", "Dinner is grilled fish.", "deck-wasyoku_yakizakana"),
      card("vocab-ebifurai", "breaded fried prawn", "{えびフライ}が[大好|だいす]きです。", "I love breaded fried prawns.", "deck-food_ebifry"),
      card("vocab-yooguruto", "yoghurt", "[朝|あさ]、{ヨーグルト}を[食|た]べます。", "I eat yoghurt in the morning.", "deck-food_yogurt"),
      card("vocab-kareeraisu", "curry and rice", "[日曜日|にちようび]の[夜|よる]は{カレーライス}です。", "Sunday night is curry and rice.", "deck-food_curryruce"),
      card("kanji-foundation-hi", "fire", "{[火|ひ]}のそばは[暖|あたた]かいです。", "It's warm by the fire.", "deck-takibi", { wordSay: "ひ" }),
      card("n5-oishii", "delicious", "このご[飯|はん]はとても{おいしい}です。", "This rice is really delicious.", "deck-oishii6_woman"),
      card("n5-mazui", "bad-tasting", "この[料理|りょうり]は{まずい}です。", "This food tastes bad.", "deck-mazui1_boy"),
      card("n5-amai", "sweet", "チョコバナナは{[甘|あま]い}です。", "Chocolate bananas are sweet.", "deck-omatsuri_chocobanana"),
      card("n5-karai", "spicy, hot", "このラーメンはとても{[辛|から]い}です。", "This ramen is very spicy.", "deck-food_ramen_gekikara", { wordSay: "からい", say: { "辛": "から" } }),
      card("n5-atsui-2", "hot (to the touch)", "ご[飯|はん]が{[熱|あつ]い}です。", "The rice is hot.", "deck-syokuji_atsui_fu-fu_woman"),
      card("n5-tsumetai", "cold (to the touch)", "{[冷|つめ]たい}[水|みず]を[飲|の]みたいです。", "I want to drink cold water.", "deck-drink_petbottle_tsumetai"),
      card("n5-nurui", "lukewarm", "[水道|すいどう]の[水|みず]は{ぬるい}です。", "The tap water is lukewarm.", "deck-school_suidou_jaguchi_nomu_woman", { wordSay: "ぬるい" }),
      card("n5-ryouri", "cooking, dish", "[兄|あに]は{[料理|りょうり]}が[上手|じょうず]です。", "My older brother is good at cooking.", "chef"),
      card("n5-tsukuru", "to make", "かき[氷|ごおり]を{[作|つく]ります}。", "I make shaved ice.", "deck-kakigoori_boy"),
      card("vocab-ryourisuru", "to cook", "[父|ちち]は[日曜日|にちようび]に{[料理|りょうり]します}。", "My father cooks on Sundays.", "deck-ryouri_man"),
      card("n5-satou", "sugar", "コーヒーに{[砂糖|さとう]}を[入|い]れません。", "I don't put sugar in my coffee.", "deck-sugar"),
      card("n5-shio", "salt", "{[塩|しお]}を[少|すこ]し[入|い]れてください。", "Please add a little salt.", "deck-salt"),
      card("n5-shouyu", "soy sauce", "[刺身|さしみ]に{[醤油|しょうゆ]}をつけます。", "I dip sashimi in soy sauce.", "deck-cooking_syouyu_bottle"),
      card("n5-bataa", "butter", "パンに{バター}をつけます。", "I put butter on my bread.", "deck-food_butter"),
      card("n5-kiru", "to cut", "[包丁|ほうちょう]で[野菜|やさい]を{[切|き]ります}。", "I cut the vegetables with a knife.", "deck-cooking_houchou_chuuka"),
      card("vocab-nuru", "to spread, to paint", "パンにジャムを{[塗|ぬ]ります}。", "I spread jam on my bread.", "deck-pan_toast_jam"),
      card("vocab-itadakimasu", "said before eating", "[手|て]を[合|あ]わせて「{いただきます}」。", "I put my hands together and say itadakimasu.", "deck-itadakimasu_girl"),
      card("vocab-gochisousama-deshita", "said after eating", "[全部|ぜんぶ][食|た]べて「{ごちそうさまでした}」。", "I ate everything and said thank you for the meal.", "deck-gochisousama_boy"),
      card("n5-osara", "plate", "{お[皿|さら]}を[洗|あら]います。", "I wash the plates.", "deck-osara"),
      card("n5-chawan", "rice bowl", "{[茶碗|ちゃわん]}にご[飯|はん]を[入|い]れます。", "I put rice in the rice bowl.", "deck-syokki_ochawan"),
      card("n5-hashi-2", "chopsticks", "{[箸|はし]}で[食|た]べます。", "I eat with chopsticks.", "deck-hashi_oki"),
      card("n5-supuun", "spoon", "{スプーン}で[砂糖|さとう]を[量|はか]ります。", "I measure the sugar with a spoon.", "deck-cooking_keiryo_spoon"),
      card("n5-fooku", "fork", "{フォーク}とスプーンを[並|なら]べます。", "I set out the forks and spoons.", "deck-fork_spoon"),
      card("n5-naifu", "knife", "{ナイフ}で[肉|にく]を[切|き]ります。", "I cut the meat with a knife.", "deck-knife"),
      card("n5-koppu", "glass, cup", "{コップ}に[水|みず]を[入|い]れます。", "I pour water into a glass.", "deck-dish_cup"),
      card("n5-kappu", "cup, mug", "この{カップ}は[私|わたし]のです。", "This mug is mine.", "deck-syokki_mug_cup")
    ])
  });
});
