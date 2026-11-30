(function exposeVocabDeckCardsU09b(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabDeckCardGroups = root.VocabDeckCardGroups || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCardsU09b() {
  "use strict";

  // Skoura N5 deck, word group u09b: Unit 9 Shopping and clothes, Lessons 6–10.
  // Format: vocab-deck-cards.js. Each sentence is written to fit its picture.
  const card = (wordId, meaning, sentence, english, picture, extra = {}) => ({ wordId, meaning, sentence, english, picture, ...extra });

  return Object.freeze({
    group: "u09b",
    cards: Object.freeze([
      card("n5-kiru-2", "to wear, to put on (upper body)", "[妹|いもうと]は[一人|ひとり]で[服|ふく]を{[着|き]ます}。", "My little sister puts her clothes on by herself.", "deck-kid_kigae_girl"),
      card("n5-haku", "to put on (shoes, trousers)", "[弟|おとうと]は[新|あたら]しい[靴|くつ]を{はいて}います。", "My little brother is wearing new shoes.", "deck-kids_oto_kutsu"),
      card("n5-kaburu", "to put on (a hat)", "[外|そと]では[帽子|ぼうし]を{かぶります}。", "I wear a cap outside.", "deck-boushi_cap_boy"),
      card("n5-kakeru", "to put on (glasses)", "[兄|あに]はレンズの[厚|あつ]い[眼鏡|めがね]を{かけて}います。", "My older brother wears thick-lensed glasses.", "deck-shiryoku_megane_buatsui_man"),
      card("n5-shimeru-2", "to tie, to fasten", "[朝|あさ]、ネクタイを{[締|し]めます}。", "I put on my tie in the morning.", "deck-necktie_man"),
      card("n5-nugu", "to take off (clothes, shoes)", "[弟|おとうと]がシャツを{[脱|ぬ]いで}います。", "My little brother is taking off his shirt.", "deck-kid_kigae_boy"),
      card("n5-megane", "glasses", "[新|あたら]しい{[眼鏡|めがね]}を[買|か]いました。", "I bought new glasses.", "deck-fashion_glasses_megane"),
      card("n5-boushi", "hat, cap", "[夏|なつ]は[麦|むぎ]わら{[帽子|ぼうし]}をかぶります。", "In summer I wear a straw hat.", "deck-mugiwarabouhi"),
      card("n5-nekutai", "tie", "[父|ちち]に{ネクタイ}をあげました。", "I gave my father a tie.", "deck-fashion_necktie_pin"),
      card("n5-poketto", "pocket", "{ポケット}に[鍵|かぎ]があります。", "My key is in my pocket.", "deck-pocket"),
      card("n5-botan", "button", "シャツの{ボタン}が[取|と]れました。", "A button came off my shirt.", "deck-saihou_button"),
      card("n5-iro", "colour", "どの{[色|いろ]}が[好|す]きですか。", "Which colour do you like?", "deck-iroenpitsu"),
      card("n5-ao", "blue", "[空|そら]の{[青|あお]}がきれいです。", "The blue of the sky is beautiful.", "deck-sora_aozora"),
      card("n5-aoi", "blue", "{[青|あお]い}[鳥|とり]が[飛|と]んでいます。", "A blue bird is flying.", "deck-bird_aoitori_bluebird"),
      card("n5-aka", "red", "この[牛|うし]は{[赤|あか]}です。", "This cow is red.", "deck-akabeko"),
      card("n5-akai", "red", "[池|いけ]に{[赤|あか]い}[魚|さかな]がいます。", "There's a red fish in the pond.", "deck-fish_koi_red"),
      card("n5-kuro", "black", "{[黒|くろ]}の[豚|ぶた]を[見|み]ました。", "I saw a black pig.", "deck-animal_kurobuta_pig"),
      card("n5-kuroi", "black", "{[黒|くろ]い}[羊|ひつじ]が[一匹|いっぴき]います。", "There's one black sheep.", "deck-animal_black_sheep_hitsuji"),
      card("n5-shiro", "white", "[医者|いしゃ]は{[白|しろ]}の[服|ふく]を[着|き]ます。", "Doctors wear white.", "deck-fashion_medical_science_hakui"),
      card("n5-shiroi", "white", "{[白|しろ]い}[卵|たまご]を[買|か]いました。", "I bought white eggs.", "deck-egg_white"),
      card("n5-kiiro", "yellow", "{[黄色|きいろ]}の[長靴|ながぐつ]をはきます。", "I wear yellow wellies.", "deck-nagagutsu_yellow", { wordSay: "きいろ", say: { "黄色": "きいろ" } }),
      card("n5-kiiroi", "yellow", "{[黄色|きいろ]い}りんごもあります。", "There are yellow apples too.", "deck-fruit_apple_yellow"),
      card("n5-chairo", "brown", "{[茶色|ちゃいろ]}のうさぎがいます。", "There's a brown rabbit.", "deck-animal_usagi_brown"),
      card("n5-midori", "green", "このパパイヤは{[緑|みどり]}です。", "This papaya is green.", "deck-fruit_papaya_green"),
      card("vocab-tebukuro", "gloves", "[寒|さむ]いので{[手袋|てぶくろ]}をします。", "It's cold, so I wear gloves.", "deck-tebukuro"),
      card("vocab-jaketto", "jacket", "[暖|あたた]かい{ジャケット}を[買|か]いました。", "I bought a warm jacket.", "deck-fashion_down_jacket"),
      card("vocab-tiishatsu", "T-shirt", "[夏|なつ]は{[T|ティー]シャツ}を[着|き]ます。", "I wear T-shirts in summer.", "deck-cloth_tshirt", { wordSay: "ティーシャツ" }),
      card("vocab-jiinzu", "jeans", "[週末|しゅうまつ]は{ジーンズ}をはきます。", "I wear jeans at the weekend.", "deck-fashion_jeans"),
      card("vocab-pantsu", "trousers; underpants", "{パンツ}にジャケットを[合|あ]わせます。", "I wear a jacket with trousers.", "deck-stand_businesswoman_pants"),
      card("vocab-murasaki", "purple", "この[芋|いも]は{[紫|むらさき]}です。", "This sweet potato is purple.", "deck-vegetable_murasakiimo"),
      card("vocab-chairoi", "brown", "{[茶色|ちゃいろ]い}[卵|たまご]もあります。", "There are brown eggs too.", "deck-egg_brown"),
      card("vocab-pinku", "pink", "{ピンク}の[象|ぞう]はかわいいです。", "The pink elephant is cute.", "deck-pink_elephant"),
      card("vocab-haiiro", "grey", "[公園|こうえん]に{[灰色|はいいろ]}の[鳩|はと]がいます。", "There are grey pigeons in the park.", "deck-bird_hato", { say: { "鳩": "はと" } }),
      card("vocab-mizuiro", "light blue", "{[水色|みずいろ]}のランドセルを[買|か]いました。", "I bought a light-blue school bag.", "deck-randoseru_mizuiro"),
      card("vocab-kiniro", "gold (colour)", "{[金色|きんいろ]}の[竜|りゅう]が[空|そら]を[飛|と]びます。", "A golden dragon flies across the sky.", "deck-fantasy_kouryu_dragon"),
      card("vocab-giniro", "silver (colour)", "{[銀色|ぎんいろ]}のカードで[払|はら]いました。", "I paid with a silver card.", "deck-credit_card_platina_silver"),
      card("vocab-guriin", "green", "この[車|くるま]は{グリーン}です。", "This car is green.", "deck-car_green"),
      card("vocab-guree", "grey", "{グレー}のうさぎを[飼|か]っています。", "I keep a grey rabbit.", "deck-animal_usagi_gray"),
      card("vocab-goorudo", "gold", "{ゴールド}の[色|いろ]が[好|す]きです。", "I like the colour gold.", "deck-gold_kinkai_nobebou_notext"),
      card("vocab-shirubaa", "silver", "{シルバー}のコインを[集|あつ]めています。", "I collect silver coins.", "deck-coin_ginka"),
      card("vocab-shirokuro", "black and white", "{[白黒|しろくろ]}のうさぎがいます。", "There's a black-and-white rabbit.", "deck-animal_usagi_buchi")
    ])
  });
});
