(function exposeVocabDeckCardsU15(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabDeckCardGroups = root.VocabDeckCardGroups || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCardsU15() {
  "use strict";

  // Skoura N5 deck, word group u15: Unit 15 Weather and nature.
  // Format: vocab-deck-cards.js. Each sentence is written to fit its picture.
  const card = (wordId, meaning, sentence, english, picture, extra = {}) => ({ wordId, meaning, sentence, english, picture, ...extra });

  return Object.freeze({
    group: "u15",
    cards: Object.freeze([
      card("n5-haru", "spring", "{[春|はる]}は[花|はな]がきれいです。", "The flowers are beautiful in spring.", "deck-tree1_haru"),
      card("n5-natsu", "summer", "{[夏|なつ]}はひまわりが[咲|さ]きます。", "Sunflowers bloom in summer.", "deck-himawari"),
      card("n5-aki", "autumn", "{[秋|あき]}は[山|やま]が[赤|あか]くなります。", "The mountains turn red in autumn.", "deck-yama_fukei_aki"),
      card("n5-fuyu", "winter", "{[冬|ふゆ]}は[木|き]に[葉|は]がありません。", "In winter the trees have no leaves.", "deck-tree4_fuyu"),
      card("vocab-matsuri", "festival", "[夏|なつ]の{お[祭|まつ]り}に[行|い]きました。", "I went to a summer festival.", "deck-omatsuri_yatai"),
      card("n5-hana", "flower", "[母|はは]に[赤|あか]い{[花|はな]}をあげました。", "I gave my mother a red flower.", "rose"),
      card("n5-saku", "to bloom", "チューリップが{[咲|さ]きました}。", "The tulips have bloomed.", "deck-flower_tullip_hachiue"),
      card("n5-ki", "tree", "[公園|こうえん]に[大|おお]きい{[木|き]}があります。", "There's a big tree in the park.", "tree"),
      card("n5-tenki", "weather", "[明日|あした]の{[天気|てんき]}はどうですか。", "What will the weather be like tomorrow?", "deck-tenki_thumbnail"),
      card("n5-ame", "rain", "[朝|あさ]から{[雨|あめ]}です。", "It's been raining since the morning.", "rain"),
      card("n5-hare", "sunny weather", "[今日|きょう]は{[晴|は]れ}です。", "It's sunny today.", "deck-tenki_hare_onna"),
      card("n5-yuki", "snow", "{[雪|ゆき]}で[雪|ゆき]だるまを[作|つく]りました。", "We made a snowman out of the snow.", "deck-snowman_yukidaruma_sandan"),
      card("n5-kumori", "cloudy weather", "[明日|あした]は{[曇|くも]り}です。", "It'll be cloudy tomorrow.", "deck-kumo"),
      card("n5-atsui", "hot (weather)", "[今日|きょう]はとても{[暑|あつ]い}です。", "It's very hot today.", "deck-sick_atsui_man"),
      card("n5-samui", "cold (weather)", "[外|そと]は{[寒|さむ]い}です。", "It's cold outside.", "deck-fuyu_samui"),
      card("n5-atatakai", "warm", "[部屋|へや]の[中|なか]は{[暖|あたた]かい}です。", "It's warm inside the room.", "deck-fuyu_atataka"),
      card("n5-suzushii", "cool", "[木|き]の[下|した]は{[涼|すず]しい}です。", "It's cool under the tree.", "deck-kokage_tree_necchusyou"),
      card("vocab-kisetsu", "season", "[日本|にほん]には[四|よっ]つの{[季節|きせつ]}があります。", "Japan has four seasons.", "deck-thumbnail_tsuki", { say: { "日本": "にほん" } }),
      card("vocab-sakura", "cherry tree; cherry blossom", "{さくら}の[花|はな]びらが[落|お]ちます。", "Cherry-blossom petals are falling.", "deck-sakura_hanabira"),
      card("kanji-foundation-hanami", "cherry-blossom viewing", "[友達|ともだち]と{[花見|はなみ]}をしました。", "I went cherry-blossom viewing with friends.", "deck-ohanami_group"),
      card("vocab-oshougatsu", "New Year", "{お[正月|しょうがつ]}の[飾|かざ]りを[玄関|げんかん]に[付|つ]けます。", "I put the New Year decoration on the front door.", "deck-syougatsu_shimekazari"),
      card("vocab-kion", "(air) temperature", "[今日|きょう]の{[気温|きおん]}は[二十度|にじゅうど]です。", "Today's temperature is twenty degrees.", "deck-machine_ondo_shitsudokei"),
      card("vocab-tenkiyohou", "weather forecast", "テレビで{[天気予報|てんきよほう]}を[見|み]ます。", "I watch the weather forecast on TV.", "deck-job_kisyou_yohou"),
      card("kanji-foundation-ooame", "heavy rain", "[急|きゅう]に{[大雨|おおあめ]}が[降|ふ]りました。", "Suddenly it poured with rain.", "deck-shizensaigai_guerrilla_gouu", { say: { "降": "ふ" } }),
      card("vocab-kuuki", "air", "[窓|まど]を[開|あ]けて{[空気|くうき]}を[入|い]れます。", "I open the window to let some air in.", "deck-air_kuuki"),
      card("n5-furu", "to fall (rain, snow)", "[雨|あめ]がたくさん{[降|ふ]って}います。", "It's raining heavily.", "deck-bg_rain_natural_sky"),
      card("n5-hareru", "to clear up, to be sunny", "[午後|ごご]は{[晴|は]れました}。", "It cleared up in the afternoon.", "deck-bg_natural_sky", { wordSay: "はれる" }),
      card("n5-kumoru", "to cloud over", "[空|そら]が{[曇|くも]って}きました。", "The sky has clouded over.", "deck-nyudougumo"),
      card("n5-kaze", "wind", "[今日|きょう]は{[風|かぜ]}が[強|つよ]いです。", "The wind is strong today.", "deck-nature_kaze"),
      card("n5-fuku", "to blow", "[扇風機|せんぷうき]の[風|かぜ]が{[吹|ふ]いて}います。", "The fan is blowing air.", "deck-setsuden_senpuki_woman"),
      card("n5-yama", "mountain", "[夏休|なつやす]みに{[山|やま]}へ[行|い]きます。", "I'm going to the mountains in the summer holidays.", "mountain"),
      card("n5-kawa", "river", "[町|まち]に[大|おお]きい{[川|かわ]}があります。", "There's a big river in the town.", "deck-kawa"),
      card("n5-umi", "sea", "[夏|なつ]は{[海|うみ]}で[泳|およ]ぎます。", "In summer I swim in the sea.", "deck-ukiwa"),
      card("n5-sora", "sky", "{[空|そら]}に[飛行機|ひこうき][雲|ぐも]があります。", "There's a vapour trail in the sky.", "deck-hikouki_gumo"),
      card("n5-neko", "cat", "[家|いえ]に[黒|くろ]い{[猫|ねこ]}がいます。", "We have a black cat at home.", "cat-black"),
      card("n5-inu", "dog", "{[犬|いぬ]}と[公園|こうえん]で[遊|あそ]びます。", "I play in the park with my dog.", "dog-front"),
      card("n5-tori", "bird", "[木|き]の[上|うえ]に{[鳥|とり]}の[巣|す]があります。", "There's a bird's nest in the tree.", "deck-torinosu_hina"),
      card("n5-doubutsu", "animal", "{[動物|どうぶつ]}たちが[歌|うた]っています。", "The animals are singing.", "deck-gassyou_animal"),
      card("n5-petto", "pet", "{ペット}に[首輪|くびわ]を[付|つ]けます。", "I put a collar on my pet.", "deck-pet_kubiwa"),
      card("n5-niwa", "garden", "[祖父|そふ]は{[庭|にわ]}の[木|き]の[枝|えだ]を[切|き]ります。", "My grandfather trims the branches of the trees in the garden.", "deck-job_niwashi_uekisyokunin"),
      card("n5-ike", "pond", "{[池|いけ]}に[魚|さかな]がいます。", "There are fish in the pond.", "deck-ike"),
      card("n5-naku", "to cry, to call (animals)", "[夜|よる]、オオカミが{[鳴|な]いて}います。", "A wolf is howling at night.", "deck-animal_ookami_tooboe"),
      card("vocab-kau", "to keep (an animal)", "[動物園|どうぶつえん]でたくさんの[動物|どうぶつ]を{[飼|か]って}います。", "They keep lots of animals at the zoo.", "deck-job_shiikuin_woman"),
      card("kanji-foundation-tsuchi", "earth, soil", "この{[土|つち]}に[花|はな]を[植|う]えます。", "I'll plant flowers in this soil.", "deck-tochi_akichi"),
      card("kanji-foundation-ogawa", "stream, brook", "{[小川|おがわ]}の[水|みず]はきれいです。", "The water in the stream is clear.", "deck-bg_natural_river"),
      card("vocab-mizuumi", "lake", "{[湖|みずうみ]}でボートに[乗|の]りました。", "We went boating on the lake.", "deck-mizuumi"),
      card("vocab-sekai", "world", "{[世界|せかい]}の[人|ひと]と[友達|ともだち]になりたいです。", "I want to make friends with people around the world.", "deck-world_people_circle"),
      card("kanji-foundation-kazan", "volcano", "{[火山|かざん]}から[赤|あか]い[火|ひ]が[出|で]ています。", "Red fire is coming out of the volcano.", "deck-kazan_funka_magma"),
      card("kanji-foundation-suichuu", "underwater", "ワニが{[水中|すいちゅう]}にいます。", "A crocodile is underwater.", "deck-animal_wani_water"),
      card("kanji-foundation-ten", "heaven, the sky", "[雲|くも]の[上|うえ]は{[天|てん]}の[国|くに]です。", "Above the clouds is the land of heaven.", "deck-bg_heaven_tengoku", { wordSay: "てん" })
    ])
  });
});
