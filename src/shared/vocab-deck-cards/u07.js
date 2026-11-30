(function exposeVocabDeckCardsU07(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabDeckCardGroups = root.VocabDeckCardGroups || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCardsU07() {
  "use strict";

  // Skoura N5 deck, word group u07: Unit 7 My daily routine.
  // Format: vocab-deck-cards.js. Each sentence is written to fit its picture.
  const card = (wordId, meaning, sentence, english, picture, extra = {}) => ({ wordId, meaning, sentence, english, picture, ...extra });

  return Object.freeze({
    group: "u07",
    cards: Object.freeze([
      card("n5-okiru", "to get up, to wake up", "[毎朝|まいあさ][六時|ろくじ]に{[起|お]きます}。", "I get up at six every morning.", "deck-neoki_girl_sawayaka"),
      card("n5-neru", "to sleep, to go to bed", "[十一時|じゅういちじ]に{[寝|ね]ます}。", "I go to bed at eleven.", "sleeping"),
      card("n5-yasumu", "to rest; to take time off", "[少|すこ]し{[休|やす]みます}。", "I'll take a short break.", "deck-baito_kyuukei_woman"),
      card("n5-suru", "to do", "[料理|りょうり]を{する}のが[好|す]きです。", "I like cooking.", "deck-ryouri_woman_manaita"),
      card("n5-yaru", "to do; to give (to plants, animals)", "[庭|にわ]の[花|はな]に[水|みず]を{やります}。", "I water the flowers in the garden.", "deck-gardening_hose_mizuyari_woman"),
      card("vocab-oyasuminasai", "good night", "「{おやすみなさい}」と[言|い]って[寝|ね]ました。", "I said good night and went to sleep.", "deck-futon_moufu"),
      card("n5-maiasa", "every morning", "{[毎朝|まいあさ]}ジョギングをします。", "I go jogging every morning.", "deck-sport_jogging_woman"),
      card("n5-maiban", "every night", "{[毎晩|まいばん]}[家族|かぞく]で[一緒|いっしょ]に[寝|ね]ます。", "Every night our family sleeps side by side.", "deck-family_bed_kawanoji"),
      card("n5-arau", "to wash", "[石鹸|せっけん]で[手|て]を{[洗|あら]います}。", "I wash my hands with soap.", "deck-tearai_man"),
      card("n5-shawaa", "shower", "[朝|あさ]は{シャワー}だけです。", "In the morning I just have a shower.", "deck-shower_man"),
      card("n5-abiru", "to bathe in, to pour over oneself", "[熱|あつ]いシャワーを{[浴|あ]びます}。", "I take a hot shower.", "deck-ofuro_shower_hot"),
      card("n5-migaku", "to brush, to polish", "[寝|ね]る[前|まえ]に[歯|は]を{[磨|みが]きます}。", "I brush my teeth before bed.", "deck-ha_hamigaki_girl"),
      card("n5-sekken", "soap", "{[石鹸|せっけん]}で[体|からだ]を[洗|あら]います。", "I wash myself with soap.", "deck-ofuro_sekken"),
      card("n5-ofuro", "bath", "{お[風呂|ふろ]}はとても[熱|あつ]いです。", "The bath is very hot.", "deck-ofuro"),
      card("n5-hankachi", "handkerchief", "{ハンカチ}で[手|て]を[拭|ふ]きます。", "I dry my hands with a handkerchief.", "deck-handkerchief"),
      card("vocab-ofuronihairu", "to take a bath", "[毎晩|まいばん]{お[風呂|ふろ]に[入|はい]ります}。", "I take a bath every night.", "deck-ofuro_nyuyokuzai_woman"),
      card("vocab-shawaawoabiru", "to take a shower", "[夏|なつ]は[冷|つめ]たい{シャワーを[浴|あ]びます}。", "In summer I take cold showers.", "deck-ofuro_shower_cold"),
      card("n5-mainichi", "every day", "{[毎日|まいにち]}[朝|あさ]ご[飯|はん]を[食|た]べます。", "I eat breakfast every day.", "deck-food_breakfast"),
      card("vocab-sentakusuru", "to do the laundry", "[天気|てんき]がいいので{[洗濯|せんたく]します}。", "It's sunny, so I'll do the laundry.", "deck-sentakumono_monohoshi"),
      card("n5-soujisuru", "to clean", "[週末|しゅうまつ]に[部屋|へや]を{[掃除|そうじ]します}。", "I clean my room at the weekend.", "sweeping"),
      card("n5-sentaku", "washing, laundry", "[今日|きょう]は{[洗濯|せんたく]}の[日|ひ]です。", "Today is laundry day.", "deck-kaden_sentakuki"),
      card("n5-sorekara", "and then, after that", "[手|て]を[洗|あら]って、{それから}[拭|ふ]きます。", "I wash my hands, and then dry them.", "deck-thumbnail_tearai"),
      card("n5-suguni", "immediately, right away", "[救急車|きゅうきゅうしゃ]が{すぐに}[来|き]ました。", "The ambulance came right away.", "deck-isogu_kyukyusya"),
      card("n5-yoku", "often", "[祖父|そふ]は{よく}[走|はし]ります。", "My grandfather often goes running.", "deck-sport_jogging_oldman"),
      card("vocab-atode", "later", "[猫|ねこ]は{[後|あと]で}ご[飯|はん]を[食|た]べます。", "The cat will eat later.", "deck-sleep_animal_cat"),
      card("n5-yukkurito", "slowly", "カタツムリは{ゆっくりと}[動|うご]きます。", "Snails move slowly.", "deck-bug_katatsumuri"),
      card("n5-itsumo", "always", "おじいさんに「{いつも}ありがとう」と[書|か]きました。", "I wrote \"Thank you for everything\" to my grandpa.", "deck-keirou4"),
      card("n5-tokidoki", "sometimes", "{[時々|ときどき]}ハンモックで[寝|ね]ます。", "I sometimes sleep in a hammock.", "deck-hammock"),
      card("n5-amari", "not very (with a negative)", "[今日|きょう]は{あまり}[元気|げんき]がありません。", "I don't have much energy today.", "deck-thumbnail_yaruki_nai_suit"),
      card("n5-mata", "again", "[明日|あした]{また}[布団|ふとん]を[干|ほ]します。", "I'll air the futon again tomorrow.", "deck-futon_tataki"),
      card("vocab-taitei", "usually", "[冬|ふゆ]は{たいてい}こたつで[寝|ね]ます。", "In winter I usually sleep in the kotatsu.", "deck-kotatsu_neru"),
      card("vocab-tabakowosuu", "to smoke", "[父|ちち]は[外|そと]で{たばこを[吸|す]います}。", "My father smokes outside.", "deck-figure_smoking_area_in"),
      card("n5-tabako", "cigarette, tobacco", "{たばこ}は[体|からだ]に[悪|わる]いです。", "Smoking is bad for your health.", "deck-tabako_denshi_man"),
      card("n5-suu", "to breathe in; to smoke", "[深|ふか]く[息|いき]を{[吸|す]います}。", "I breathe in deeply.", "deck-shinkokyu_woman"),
      card("vocab-zenzen", "not at all (with a negative)", "[勉強|べんきょう]が{ぜんぜん}[進|すす]みません。", "My studying isn't getting anywhere at all.", "deck-study_yaruki_nai"),
      card("vocab-tamani", "once in a while", "[祖母|そぼ]も{たまに}[走|はし]ります。", "My grandmother goes running once in a while too.", "deck-sport_jogging_oldwoman"),
      card("vocab-suteru", "to throw away", "[古|ふる]い[油|あぶら]を{[捨|す]てます}。", "I throw away the old oil.", "deck-gomi_abura"),
      card("vocab-seikatsu", "daily life, living", "[東京|とうきょう]での[新|あたら]しい{[生活|せいかつ]}が[始|はじ]まります。", "My new life in Tokyo is starting.", "deck-shinseikatsu_title"),
      card("vocab-tetsudau", "to help", "[着替|きが]えを{[手伝|てつだ]います}。", "I help them get dressed.", "deck-kaigo_kigae"),
      card("vocab-nemui", "sleepy", "[朝|あさ]の[会議|かいぎ]は{[眠|ねむ]い}です。", "Morning meetings make me sleepy.", "deck-kaisya_chourei_suit_sleep")
    ])
  });
});
