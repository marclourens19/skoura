(function exposeVocabDeckCardsU05(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabDeckCardGroups = root.VocabDeckCardGroups || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCardsU05() {
  "use strict";

  // Skoura N5 deck, word group u05: Unit 5 People and family.
  // Format: vocab-deck-cards.js. Each sentence is written to fit its picture.
  const card = (wordId, meaning, sentence, english, picture, extra = {}) => ({ wordId, meaning, sentence, english, picture, ...extra });

  return Object.freeze({
    group: "u05",
    cards: Object.freeze([
      card("n5-tomodachi", "friend", "{[友達|ともだち]}と[一緒|いっしょ]に[帰|かえ]ります。", "I go home with my friend.", "deck-friends_boys"),
      card("vocab-otokonohito", "man", "{[男|おとこ]の[人|ひと]}が[急|いそ]いでいます。", "A man is in a hurry.", "deck-chikoku_business_man"),
      card("vocab-onnanohito", "woman", "{[女|おんな]の[人|ひと]}が[走|はし]っています。", "A woman is running.", "deck-chikoku_business_woman"),
      card("n5-otoko", "man, male", "{[男|おとこ]}のトイレはあちらです。", "The men's toilet is over there.", "deck-toilet_mark_man"),
      card("n5-onna", "woman, female", "{[女|おんな]}のトイレはこちらです。", "The women's toilet is this way.", "deck-toilet_mark_woman"),
      card("n5-otokonoko", "boy", "{[男|おとこ]の[子|こ]}が[立|た]っています。", "A boy is standing there.", "deck-stand2_back01_boy"),
      card("n5-onnanoko", "girl", "{[女|おんな]の[子|こ]}が[空|そら]を[見|み]ています。", "A girl is looking at the sky.", "deck-stand2_back02_girl"),
      card("n5-kodomo", "child, children", "{[子供|こども]}たちが[歌|うた]を[歌|うた]っています。", "The children are singing.", "deck-music_gassyou_kids_asia"),
      card("n5-otona", "adult", "{[大人|おとな]}と[子供|こども]が[挨拶|あいさつ]をしています。", "An adult and a child are greeting each other.", "deck-aisatsu_kodomo_otona"),
      card("n5-oozei", "a lot of people", "[駅|えき]に[人|ひと]が{[大勢|おおぜい]}います。", "There are a lot of people at the station.", "deck-akachan_naku_hitogomi"),
      card("n5-minna", "everyone", "{みんな}で[写真|しゃしん]を[撮|と]りました。", "We all took a photo together.", "deck-photo_syugou_school_blazer"),
      card("n5-minasan", "everyone (polite), all of you", "{[皆|みな]さん}、こちらを[見|み]てください。", "Everyone, please look this way.", "deck-photo_syugou_suit"),
      card("n5-tachi", "plural suffix (people)", "[子供|こども]{たち}が[踊|おど]っています。", "The children are dancing.", "deck-dance_kids_shifuku"),
      card("n5-kata", "person (polite)", "[受付|うけつけ]の{[方|かた]}に[聞|き]いてください。", "Please ask the person at reception.", "deck-pose_douzo_annai_businesswoman", { wordSay: "かた", say: { "方": "かた" } }),
      card("n5-katei", "home, household", "[先生|せんせい]が{[家庭|かてい]}の[話|はなし]を[聞|き]きます。", "The teacher listens to how things are at home.", "deck-school_sansyamendan"),
      card("n5-kazoku", "family", "お[正月|しょうがつ]は{[家族|かぞく]}で[集|あつ]まります。", "My family gets together at New Year.", "deck-shinnenkai_family"),
      card("n5-kyoudai", "brothers and sisters", "[私|わたし]たちは[三人|さんにん]{[兄弟|きょうだい]}です。", "We are three brothers.", "deck-family_3_kyoudai"),
      card("n5-okaasan", "mother (someone's, or Mum)", "{お[母|かあ]さん}と[買|か]い[物|もの]に[行|い]きます。", "I'm going shopping with Mum.", "deck-hahako_girl"),
      card("n5-ryoushin", "parents", "{[両親|りょうしん]}と[公園|こうえん]へ[行|い]きました。", "I went to the park with my parents.", "deck-family_fusen_girl"),
      card("n5-chichi", "(my) father", "{[父|ちち]}と[公園|こうえん]で[遊|あそ]びました。", "I played in the park with my father.", "deck-chichinohi_kataguruma"),
      card("n5-haha", "(my) mother", "{[母|はは]}にプレゼントをあげました。", "I gave my mother a present.", "deck-dearmom"),
      card("n5-ani", "(my) older brother", "{[兄|あに]}は[私|わたし]より[大|おお]きいです。", "My older brother is bigger than me.", "deck-family_kyoudai"),
      card("n5-ane", "(my) older sister", "{[姉|あね]}はとても[優|やさ]しいです。", "My older sister is very kind.", "deck-family_shimai"),
      card("n5-otouto", "(my) younger brother", "[姉|あね]と{[弟|おとうと]}が[遊|あそ]んでいます。", "A girl and her little brother are playing.", "deck-family_ane_otouto"),
      card("n5-imouto", "(my) younger sister", "[兄|あに]は{[妹|いもうと]}と[遊|あそ]びます。", "My older brother plays with our little sister.", "deck-family_ani_imouto"),
      card("n5-taisetsu", "important, precious", "お[体|からだ]を{[大切|たいせつ]}に。", "Please take care of yourself.", "deck-message_okarada_taisetsuni"),
      card("n5-otousan", "father (someone's, or Dad)", "{お[父|とう]さん}の[肩|かた]をもみます。", "I give Dad a shoulder rub.", "deck-chichinohi_oyako_katamomi_boy"),
      card("n5-oniisan", "older brother (polite)", "{お[兄|にい]さん}は[弟|おとうと]と[妹|いもうと]に[優|やさ]しいです。", "The big brother is kind to his little brother and sister.", "deck-brothers_chounan"),
      card("n5-oneesan", "older sister (polite)", "{お[姉|ねえ]さん}と[弟|おとうと]は[仲|なか]がいいです。", "The big sister and her little brother get on well.", "deck-shichigosan"),
      card("n5-okusan", "(someone else's) wife", "{[奥|おく]さん}はお[元気|げんき]ですか。", "Is your wife well?", "deck-ninshin_couple"),
      card("n5-ojisan", "uncle; middle-aged man", "{おじさん}は[東京|とうきょう]に[住|す]んでいます。", "My uncle lives in Tokyo.", "deck-thumbnail_ojisan"),
      card("n5-obasan", "aunt; middle-aged woman", "{おばさん}が[遊|あそ]びに[来|き]ました。", "My aunt came to visit.", "deck-thumbnail_obasan"),
      card("n5-ojiisan", "grandfather; old man", "{おじいさん}はいつも[笑|わら]っています。", "Grandpa is always smiling.", "deck-ojiisan_face"),
      card("n5-obaasan", "grandmother; old woman", "{おばあさん}は[八十歳|はちじゅっさい]です。", "Grandma is eighty years old.", "deck-obaasan_face"),
      card("vocab-imoutosan", "(someone else's) younger sister", "{[妹|いもうと]さん}は[何歳|なんさい]ですか。", "How old is your younger sister?", "deck-family_3_shimai"),
      card("vocab-otoutosan", "(someone else's) younger brother", "{[弟|おとうと]さん}はアイドルですか。", "Is your younger brother a pop idol?", "deck-idol_kids"),
      card("vocab-kanai", "my wife (humble)", "{[家内|かない]}も[働|はたら]いています。", "My wife works too.", "deck-tomobataraki_couple"),
      card("vocab-goshujin", "(someone else's) husband", "{ご[主人|しゅじん]}とお[花見|はなみ]ですか。", "Are you out flower-viewing with your husband?", "deck-ohanami_fufu"),
      card("vocab-otto", "my husband", "{[夫|おっと]}はよく[買|か]い[物|もの]をします。", "My husband often goes shopping.", "deck-couple_okoru_woman_shopping"),
      card("vocab-tsuma", "my wife", "{[妻|つま]}がお[弁当|べんとう]を[作|つく]りました。", "My wife made me a packed lunch.", "deck-obentou_aisai"),
      card("vocab-kare", "he; boyfriend", "{[彼|かれ]}は[怒|おこ]っています。", "He is angry.", "deck-couple_okoru_man"),
      card("vocab-kanojo", "she; girlfriend", "{[彼女|かのじょ]}にプレゼントをあげました。", "I gave her a present.", "deck-white_day_couple"),
      card("vocab-shufu", "housewife; woman who manages the household", "{[主婦|しゅふ]}は[毎日|まいにち][忙|いそが]しいです。", "Housewives are busy every day.", "deck-busy_syufu_woman"),
      card("kanji-foundation-yuujin", "friend", "{[友人|ゆうじん]}と[旅行|りょこう]に[行|い]きます。", "I'm going on a trip with a friend.", "deck-friends_woman"),
      card("kanji-foundation-ko", "child", "うちの{[子|こ]}は[一歳|いっさい]です。", "Our child is one year old.", "deck-akachan_smile"),
      card("vocab-menbaa", "member", "チームの{メンバー}は[四人|よにん]です。", "There are four members on the team.", "deck-computer_mob_programming"),
      card("n5-kekkonsuru", "to get married", "[姉|あね]は[来月|らいげつ]{[結婚|けっこん]します}。", "My older sister is getting married next month.", "deck-wedding_cake_nyutou"),
      card("n5-umareru", "to be born", "[昨日|きのう][赤|あか]ちゃんが{[生|う]まれました}。", "A baby was born yesterday.", "deck-medical_syussan"),
      card("ii", "good", "それは{いい}ですね！", "That's good!", "deck-good_woman"),
      card("n5-kirei", "clean; pretty", "このトイレはとても{きれい}です。", "This toilet is very clean.", "deck-toilet_kirei"),
      card("n5-kawaii", "cute", "この[象|ぞう]は{かわいい}です。", "This elephant is cute.", "deck-animal_zou"),
      card("n5-sei", "height", "[弟|おとうと]の{[背|せ]}を[測|はか]ります。", "We measure my little brother's height.", "deck-kodomo_shinchou"),
      card("n5-wakai", "young", "あの[大工|だいく]さんは{[若|わか]い}です。", "That carpenter is young.", "deck-job_daiku_wakamono"),
      card("vocab-atamagaii", "clever", "[妹|いもうと]は{[頭|あたま]がいい}です。", "My younger sister is clever.", "deck-tensai_girl"),
      card("vocab-segatakai", "tall", "[前|まえ]の[人|ひと]は{[背|せ]が[高|たか]い}です。", "The person in front of me is tall.", "deck-eigakan_jama_shinchou"),
      card("vocab-segahikui", "short (in height)", "[私|わたし]は{[背|せ]が[低|ひく]い}です。", "I'm short.", "deck-kenkoushindan01_shinchou_girl_kakato"),
      card("n5-rippa", "splendid, fine", "{りっぱ}なヒーローですね。", "What a splendid hero.", "deck-superman_hero"),
      card("vocab-shinsetsu", "kind", "{[親切|しんせつ]}な[人|ひと]が[席|せき]を[譲|ゆず]りました。", "A kind person gave up their seat.", "deck-densya_yuzuru"),
      card("vocab-yasashii-kind", "kind, gentle", "あの[人|ひと]は{[優|やさ]しい}です。", "That person is kind.", "deck-train_yuzuru_ninpu"),
      card("vocab-kakkoii", "cool, good-looking", "[兄|あに]は{かっこいい}です。", "My older brother is cool.", "deck-motemote_ikemen"),
      card("vocab-iiko", "good child", "「{いい[子|こ]}ですね」と[先生|せんせい]が[言|い]いました。", "The teacher said I was a good child.", "deck-sensei_homeru"),
      card("vocab-ijiwaru", "mean, nasty", "{[意地悪|いじわる]}をしてはいけません。", "You mustn't be mean.", "deck-ijime_boys"),
      card("vocab-kinpatsu", "blond hair", "あの[人|ひと]は{[金髪|きんぱつ]}です。", "That person has blond hair.", "deck-hair_kinpatsu_woman"),
      card("vocab-oi", "old age", "[最近|さいきん]{[老|お]い}を[感|かん]じます。", "Lately I feel I'm getting old.", "deck-karou_kanjiru_man"),
      card("kanji-foundation-isshou", "one's whole life", "[蚊|か]の{[一生|いっしょう]}は[短|みじか]いです。", "A mosquito's life is short.", "deck-thumbnail_bug_ka"),
      card("kanji-foundation-jinkou", "population", "[世界|せかい]の{[人口|じんこう]}は[多|おお]いです。", "The world's population is large.", "deck-jinkou_sekai"),
      card("vocab-yuumeijin", "famous person", "{[有名人|ゆうめいじん]}にサインをもらいました。", "I got a famous person's autograph.", "deck-sign_kai"),
      card("vocab-okanemochi", "rich person", "あの[人|ひと]は{お[金持|かねも]ち}です。", "That person is rich.", "deck-money_okanemochi")
    ])
  });
});
