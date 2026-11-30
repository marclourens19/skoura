(function exposeVocabDeckCardsU16a(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabDeckCardGroups = root.VocabDeckCardGroups || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCardsU16a() {
  "use strict";

  // Skoura N5 deck, word group u16a: Unit 16 Feelings and conversations, Lessons 1–7.
  // Format: vocab-deck-cards.js. Each sentence is written to fit its picture.
  const card = (wordId, meaning, sentence, english, picture, extra = {}) => ({ wordId, meaning, sentence, english, picture, ...extra });

  return Object.freeze({
    group: "u16a",
    cards: Object.freeze([
      card("n5-hontou", "true, real", "それは{[本当|ほんとう]}ですか。", "Is that true?", "deck-text_shinjitsu"),
      card("vocab-sou-desu-ka", "is that so?, I see", "{そうですか}、[知|し]りませんでした。", "Really? I didn't know that.", "deck-kiku_woman"),
      card("vocab-sou-desu-ne", "that's right, let me see", "{そうですね}、[私|わたし]もそう[思|おも]います。", "That's right, I think so too.", "deck-hanashiai_woman"),
      card("vocab-anou", "um, excuse me", "{あのう}、すみません。", "Um, excuse me.", "deck-smartphone_guide_woman"),
      card("n5-deha", "well then", "{では}、お[大事|だいじ]に。", "Well then, take care.", "deck-taiin_miokuri"),
      card("vocab-doudesuka", "how about ...?", "このケーキは{どうですか}。", "How about this cake?", "deck-pop_osusume"),
      card("n5-doushite", "why", "{どうして}[鳥|とり]は[空|そら]を[飛|と]べますか。", "Why can birds fly?", "deck-bird_inko_yellow_kubi"),
      card("n5-naze", "why", "{なぜ}[遅|おく]れたのですか。", "Why were you late?", "deck-thumbnail_sagyouin_man3"),
      card("n5-ikaga", "how about (polite)", "お[茶|ちゃ]は{いかが}ですか。", "Would you like some tea?", "deck-agari_yunomi"),
      card("n5-donna", "what kind of", "{どんな}[家|いえ]に[住|す]みたいですか。", "What kind of house do you want to live in?", "deck-pose_souzou_woman"),
      card("kiku", "to listen, to hear; to ask", "[先生|せんせい]の[話|はなし]をよく{[聞|き]きます}。", "I listen carefully to the teacher.", "listening"),
      card("hanasu", "to speak, to talk", "[友達|ともだち]と[日本語|にほんご]で{[話|はな]します}。", "I speak Japanese with my friends.", "speaking", { say: { "日本語": "にほんご" } }),
      card("n5-iu", "to say", "[大|おお]きい[声|こえ]で{[言|い]います}。", "I say it in a loud voice.", "deck-kakuseiki_woman_smile"),
      card("n5-kotaeru", "to answer", "アンケートに{[答|こた]えます}。", "I answer a questionnaire.", "deck-qa_clipborad_anke-to_man"),
      card("n5-tanomu", "to ask (for), to request", "[上司|じょうし]に[手伝|てつだ]いを{[頼|たの]みました}。", "I asked my boss for help.", "deck-business_tayoreru_woman"),
      card("n5-komaru", "to be in trouble, to be stuck", "[道|みち]がわからなくて{[困|こま]って}います。", "I'm stuck because I don't know the way.", "deck-komatta_woman2"),
      card("vocab-denwabangou", "phone number", "{[電話番号|でんわばんごう]}を[教|おし]えてください。", "Please tell me your phone number.", "deck-denwa_fukidashi"),
      card("n5-denwa", "telephone", "{[電話|でんわ]}が[鳴|な]っています。", "The phone is ringing.", "deck-kaden_denwa"),
      card("vocab-denwasuru", "to phone", "[毎晩|まいばん][母|はは]に{[電話|でんわ]します}。", "I phone my mother every evening.", "deck-phone_earphone"),
      card("vocab-denwawokakeru", "to make a phone call", "[会社|かいしゃ]に{[電話|でんわ]をかけます}。", "I make a call to the office.", "deck-sagyouin_smartphone_talk_woman"),
      card("n5-kakeru-2", "to call (on the phone)", "[友達|ともだち]に[電話|でんわ]を{かけます}。", "I call my friend.", "deck-kaden_smartphone"),
      card("n5-yobu", "to call, to send for", "[救急車|きゅうきゅうしゃ]を{[呼|よ]んで}ください！", "Please call an ambulance!", "deck-sick_kyukyusya_yobu_woman"),
      card("n5-moshimoshi", "hello (on the phone)", "{もしもし}、[田中|たなか]です。", "Hello, this is Tanaka.", "deck-smartphone_nidaimochi_man"),
      card("n5-tegami", "letter", "[鳩|はと]が{[手紙|てがみ]}を[運|はこ]びます。", "A pigeon carries the letter.", "deck-bird_densyobato", { say: { "鳩": "はと" } }),
      card("n5-hagaki", "postcard", "[友達|ともだち]から{[葉書|はがき]}が[来|き]ました。", "I got a postcard from a friend.", "deck-tegami_yomu_woman_hagaki"),
      card("n5-fuutou", "envelope", "{[封筒|ふうとう]}に[手紙|てがみ]を[入|い]れます。", "I put the letter in an envelope.", "deck-envelop_empty"),
      card("n5-kitte", "postage stamp", "{[切手|きって]}を[二枚|にまい]ください。", "Two stamps, please.", "deck-kitte_63_84_2set"),
      card("n5-posuto", "postbox", "{ポスト}に[手紙|てがみ]を[出|だ]します。", "I post a letter in the postbox.", "deck-yuubin_post"),
      card("vocab-meeru", "email, text message", "[彼女|かのじょ]に{メール}を[書|か]きます。", "I write my girlfriend a message.", "deck-mail_couple"),
      card("vocab-okuru", "to send", "[会社|かいしゃ]にメールを{[送|おく]ります}。", "I send an email to the office.", "deck-computer_mail"),
      card("vocab-kozutsumi", "parcel", "[母|はは]から{[小包|こづつみ]}が[届|とど]きました。", "A parcel arrived from my mother.", "deck-box_danbo-ru_close"),
      card("vocab-koukuubin", "airmail", "{[航空便|こうくうびん]}で[手紙|てがみ]を[送|おく]ります。", "I send the letter by airmail.", "deck-envelope_airmail"),
      card("vocab-funabin", "surface mail (by sea)", "{[船便|ふなびん]}は[安|やす]いですが、[遅|おそ]いです。", "Sea mail is cheap but slow.", "deck-container_kontenasen", { wordSay: "ふなびん", say: { "船便": "ふなびん" } }),
      card("vocab-sokutatsu", "express delivery", "{[速達|そくたつ]}で[送|おく]ってください。", "Please send it express.", "deck-yuubin_takuhaiin_run_woman"),
      card("vocab-kakitome", "registered mail", "{[書留|かきとめ]}が[届|とど]きました。", "A registered letter has arrived.", "deck-yubin_ukewatashi"),
      card("vocab-madoguchi", "counter, window", "{[窓口|まどぐち]}で[聞|き]いてください。", "Please ask at the counter.", "deck-soudan_madoguchi"),
      card("vocab-sumaho", "smartphone", "[姉|あね]は{スマホ}を[二台|にだい][持|も]っています。", "My older sister has two smartphones.", "deck-smartphone_nidaimochi_woman"),
      card("vocab-a", "oh!", "{あ}、そうだ！", "Oh, I know!", "deck-hirameki_man"),
      card("vocab-e-surprise", "what?!", "{えっ}、[本当|ほんとう]ですか。", "What? Really?", "deck-pose_shock_girl"),
      card("vocab-ee-filler", "um, er", "{えー}と、[何|なん]だったかな。", "Um, what was it again?", "deck-nayamu_boy2", { say: { "何": "なん" } }),
      card("vocab-uun-hmm", "hmm", "{うーん}、[難|むずか]しいですね。", "Hmm, that's difficult.", "deck-nayamu_girl2"),
      card("n5-taihen", "hard, tough; very", "[荷物|にもつ]が[多|おお]くて{[大変|たいへん]}です。", "There are so many boxes, it's hard work.", "deck-nimotsu_picking_tanaoroshi_woman_taihen"),
      card("n5-tsumaranai", "boring", "この[映画|えいが]は{つまらない}です。", "This film is boring.", "deck-akubi_woman"),
      card("warui", "bad", "{[悪|わる]い}うわさを[広|ひろ]めてはいけません。", "You mustn't spread nasty rumours.", "deck-uwasa_warui"),
      card("vocab-ureshii", "happy, glad", "[試験|しけん]に[合格|ごうかく]して{うれしい}です。", "I'm happy I passed the exam.", "deck-thumbnail_happy_woman"),
      card("n5-iya", "unpleasant, disagreeable", "あの[人|ひと]は{[嫌|いや]}な[人|ひと]です。", "That person is unpleasant.", "deck-mensetsu_mensetsukan"),
      card("vocab-mochiron", "of course", "{もちろん}、いいですよ。", "Of course, that's fine.", "deck-ok_woman"),
      card("vocab-kowai", "scary", "[鬼|おに]は{こわい}です。", "Demons are scary.", "deck-setsubun_oni_kowai"),
      card("vocab-suteki", "lovely, wonderful", "{[素敵|すてき]}な[話|はなし]ですね。", "What a lovely story.", "deck-pose_kandou_woman"),
      card("vocab-sabishii", "lonely, sad", "[一人|ひとり]で{[寂|さび]しい}です。", "I'm lonely on my own.", "deck-hankachi_naku"),
      card("vocab-kinchousuru", "to be nervous", "[試験|しけん]の[前|まえ]は{[緊張|きんちょう]します}。", "I get nervous before exams.", "deck-kinchou_woman"),
      card("vocab-shinpaisuru", "to worry", "[弟|おとうと]は[明日|あした]のテストを{[心配|しんぱい]して}います。", "My little brother is worried about tomorrow's test.", "deck-pose_shinpai_fukidashi_man"),
      card("vocab-sugoku", "very, really", "{すごく}よかったです！", "It was really great!", "deck-hakusyu"),
      card("vocab-maamaa", "so-so", "テストは{まあまあ}でした。", "The test was so-so.", "deck-pose_enryo_man"),
      card("vocab-zannendesune", "that's a shame", "[雨|あめ]で[中止|ちゅうし]ですか。{[残念|ざんねん]ですね}。", "Cancelled because of rain? That's a shame.", "deck-pose_ochikomu_businessman"),
      card("vocab-kenkasuru", "to quarrel, to fight", "[兄弟|きょうだい]が{けんかして}います。", "The brothers are fighting.", "deck-kodomo_kenka_boys"),
      card("vocab-usowotsuku", "to tell a lie", "{うそをついて}はいけません。", "You mustn't tell lies.", "deck-usotsuki"),
      card("vocab-jirojiromiru", "to stare", "[人|ひと]を{じろじろ[見|み]ないで}ください。", "Please don't stare at people.", "deck-shisen_kowai")
    ])
  });
});
