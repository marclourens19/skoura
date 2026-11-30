(function exposeVocabDeckCardsU02(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabDeckCardGroups = root.VocabDeckCardGroups || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCardsU02() {
  "use strict";

  // Skoura N5 deck, word group u02: Unit 2 In the classroom.
  // Format: vocab-deck-cards.js. Each sentence is written to fit its picture.
  const card = (wordId, meaning, sentence, english, picture, extra = {}) => ({ wordId, meaning, sentence, english, picture, ...extra });

  return Object.freeze({
    group: "u02",
    cards: Object.freeze([
      card("n5-kyoushitsu", "classroom", "{[教室|きょうしつ]}に[机|つくえ]がたくさんあります。", "There are lots of desks in the classroom.", "deck-scool_room_kyoushitsu"),
      card("n5-kurasu", "class (group of students)", "[私|わたし]の{クラス}には[学生|がくせい]が[二十人|にじゅうにん]います。", "There are twenty students in my class.", "deck-jyugyou_fukei"),
      card("hon", "book", "これは[日本語|にほんご]の{[本|ほん]}です。", "This is a Japanese book.", "deck-book"),
      card("n5-kaban", "bag", "{かばん}の[中|なか]に[鍵|かぎ]がありません。", "My key isn't in my bag.", "deck-kaban_sagasu_woman"),
      card("n5-shinbun", "newspaper", "[父|ちち]は[毎朝|まいあさ]{[新聞|しんぶん]}を[読|よ]みます。", "My father reads the newspaper every morning.", "deck-shinbun_man"),
      card("n5-jisho", "dictionary", "この{[辞書|じしょ]}はとても[便利|べんり]です。", "This dictionary is very useful.", "deck-thumbnail_dictionary"),
      card("n5-jibiki", "dictionary (older word)", "{[字引|じびき]}で[言葉|ことば]を[調|しら]べます。", "I look up words in a dictionary.", "deck-denshi_jisyo"),
      card("n5-kami", "paper", "{[紙|かみ]}を[一枚|いちまい]ください。", "One sheet of paper, please.", "deck-paper_copy_youshi"),
      card("n5-pen", "pen", "{ペン}を[貸|か]してください。", "Could you lend me a pen?", "deck-bunbougu_pentate"),
      card("n5-enpitsu", "pencil", "{[鉛筆|えんぴつ]}で[名前|なまえ]を[書|か]きます。", "I write my name in pencil.", "deck-bunbougu_enpitsu"),
      card("n5-boorupen", "ballpoint pen", "この{ボールペン}は[赤|あか]と[黒|くろ]です。", "This ballpoint pen writes in red and black.", "deck-bunbougu_ballpen"),
      card("n5-mannenhitsu", "fountain pen", "[父|ちち]の{[万年筆|まんねんひつ]}は[古|ふる]いです。", "My father's fountain pen is old.", "deck-pen_mannenhitsu"),
      card("n5-nooto", "notebook", "{ノート}に[漢字|かんじ]を[書|か]きます。", "I write kanji in my notebook.", "deck-bunbougu_note"),
      card("vocab-keshigomu", "eraser", "{[消|け]しゴム}を[忘|わす]れました。", "I forgot my eraser.", "deck-bunbougu_keshigomu"),
      card("vocab-memo", "memo; note", "[電話番号|でんわばんごう]を{メモ}します。", "I'll make a note of the phone number.", "deck-memo_man"),
      card("kore", "this (thing here)", "{これ}は[何|なん]ですか。", "What is this?", "deck-thumbnail_kosoado2", { say: { "何": "なん" } }),
      card("sore", "that (thing near you)", "{それ}は[私|わたし]のかさです。", "That's my umbrella.", "deck-pose_yubisashi_kakunin_businesswoman"),
      card("n5-are", "that (thing over there)", "{あれ}は[富士山|ふじさん]です。", "That over there is Mount Fuji.", "deck-syugakuryokou_group_kids"),
      card("n5-dore", "which one", "{どれ}がいいですか。", "Which one would you like?", "deck-sweets_okashi_erabu_girl"),
      card("n5-kono", "this (before a noun)", "{この}テレビはいくらですか。", "How much is this TV?", "deck-monitor_tenin_woman_blank"),
      card("n5-sono", "that (before a noun)", "{その}[本|ほん]を[取|と]ってください。", "Could you pass me that book?", "deck-pose_yubisashi_kakunin_businessman"),
      card("n5-ano", "that … over there", "{あの}[建物|たてもの]は[何|なん]ですか。", "What is that building over there?", "deck-pose_doredore_woman", { say: { "何": "なん" } }),
      card("n5-dono", "which (before a noun)", "{どの}ケーキが[好|す]きですか。", "Which cake do you like?", "deck-menu_chumon_couple"),
      card("n5-konna", "this kind of; like this", "{こんな}[値段|ねだん]でどうですか。", "How about a price like this?", "deck-dentaku_businesswoman"),
      card("nani", "what", "[昼|ひる]ご[飯|はん]は{[何|なに]}を[食|た]べますか。", "What will you have for lunch?", "deck-mark_question"),
      card("n5-dare", "who", "これは{[誰|だれ]}のかさですか。", "Whose umbrella is this?", "deck-ayashii_fushinsya"),
      card("n5-nan", "how many; what (before a counter)", "クラスに{[何人|なんにん]}いますか。", "How many people are in the class?", "deck-question_head_boy", { wordSay: "なん" }),
      card("doko", "where", "[眼鏡|めがね]は{どこ}ですか。", "Where are my glasses?", "deck-megane_sagasu_woman"),
      card("n5-kudasai", "please (give me)", "コーヒーを{[下|くだ]さい}。", "Coffee, please.", "deck-message_onegaishimasu"),
      card("n5-matsu", "to wait", "[駅|えき]で[友達|ともだち]を{[待|ま]っています}。", "I'm waiting for a friend at the station.", "deck-pose_iraira_matsu"),
      card("n5-suwaru", "to sit", "どうぞ、ここに{[座|すわ]ってください}。", "Please, sit here.", "deck-pipe_isu_businessman"),
      card("n5-douzo", "please; go ahead", "{どうぞ}、こちらへ。", "This way, please.", "deck-douzo_woman_left"),
      card("n5-tatsu", "to stand up", "[皆|みな]さん、{[立|た]ってください}。", "Everyone, please stand up.", "deck-tachiagaru_man"),
      card("n5-miseru", "to show", "お[客|きゃく]さんに[値段|ねだん]を{[見|み]せます}。", "I show the customer the price.", "deck-dentaku_businessman"),
      card("n5-shitsumon", "question", "{[質問|しつもん]}がありますか。", "Do you have any questions?", "deck-question_head_girl"),
      card("n5-watasu", "to hand over", "[先生|せんせい]に[手紙|てがみ]を{[渡|わた]しました}。", "I handed the letter to my teacher.", "deck-message_mail_businesswoman"),
      card("n5-oshieru", "to teach", "[母|はは]は[小学校|しょうがっこう]で[英語|えいご]を{[教|おし]えています}。", "My mother teaches English at a primary school.", "deck-teacher_woman_student"),
      card("n5-kasu", "to lend", "[友達|ともだち]に[肩|かた]を{[貸|か]しました}。", "I let my friend lean on my shoulder.", "deck-friend_kata_kasu_woman"),
      card("n5-kariru", "to borrow", "[図書館|としょかん]で[本|ほん]を{[借|か]りました}。", "I borrowed a book from the library.", "deck-book_tosyokan_label"),
      card("vocab-mou-ichido", "once more", "{もう[一度|いちど]}[言|い]ってください。", "Please say it once more.", "deck-mimi_sumasu_woman"),
      card("n5-kopiisuru", "to copy", "この[紙|かみ]を[十枚|じゅうまい]{コピーして}ください。", "Please make ten copies of this sheet.", "deck-copy_machine"),
      card("n5-kotoba", "word; language", "この{[言葉|ことば]}は[日本語|にほんご]ですか。", "Is this word Japanese?", "deck-business_serifu_woman"),
      card("n5-imi", "meaning", "よく{[意味|いみ]}がわかりません。", "I don't really understand the meaning.", "deck-kangaeruhito"),
      card("n5-peeji", "page", "[絵本|えほん]の[次|つぎ]の{ページ}を[読|よ]みます。", "I read the next page of the picture book.", "deck-ehon_girl"),
      card("n5-kaesu", "to return (something)", "お[皿|さら]をここに{[返|かえ]して}ください。", "Please return your plates here.", "deck-syokuji_henkyaku_guchi"),
      card("n5-kanji", "kanji", "{[漢字|かんじ]}は[難|むずか]しいです。", "Kanji are difficult.", "deck-school_text_kanji"),
      card("n5-hiragana", "hiragana", "[子供|こども]が{[平仮名|ひらがな]}を[書|か]きます。", "The child writes hiragana.", "deck-thumbnail_hiragana"),
      card("n5-katakana", "katakana", "「コーヒー」は{[片仮名|かたかな]}で[書|か]きます。", "We write \"coffee\" in katakana.", "deck-thumbnail_katakana"),
      card("n5-bunshou", "written text; passage", "[日本語|にほんご]で{[文章|ぶんしょう]}を[書|か]きました。", "I wrote a passage in Japanese.", "deck-book_sakubun_kodomo_girl"),
      card("vocab-bun", "sentence", "[短|みじか]い{[文|ぶん]}を[作|つく]ってください。", "Please make a short sentence.", "deck-ai_write"),
      card("vocab-kotae", "answer", "{[答|こた]え}を[書|か]いてください。", "Please write the answer.", "deck-thumbnail_quiz_woman"),
      card("vocab-hyoujungo", "standard Japanese", "アナウンサーは{[標準語|ひょうじゅんご]}で[話|はな]します。", "Announcers speak standard Japanese.", "deck-job_sports_jikkyou"),
      card("vocab-hougen", "dialect", "[大阪|おおさか]の{[方言|ほうげん]}は[面白|おもしろ]いです。", "The Osaka dialect is fun.", "deck-landmark_oosakajou"),
      card("vocab-kataiiikata", "formal or bookish wording", "それは{かたい[言|い]い[方|かた]}です。", "That's a very formal way to say it.", "deck-speech_man"),
      card("vocab-kudaketaiikata", "casual wording", "[友達|ともだち]には{くだけた[言|い]い[方|かた]}をします。", "With friends, I speak casually.", "deck-friends_girl"),
      card("vocab-teineinaiikata", "polite wording", "[先生|せんせい]には{ていねいな[言|い]い[方|かた]}をします。", "With teachers, I speak politely.", "deck-ojigi_woman"),
      card("vocab-tadashii", "correct; right", "これが{[正|ただ]しい}[箸|はし]の[持|も]ち[方|かた]です。", "This is the correct way to hold chopsticks.", "deck-hashi_mochikata_good"),
      card("vocab-kaitou-youshi", "answer sheet", "{[解答用紙|かいとうようし]}に[名前|なまえ]を[書|か]いてください。", "Please write your name on the answer sheet.", "deck-thumbnail_test_touan"),
      card("vocab-mondai-youshi", "question paper", "{[問題用紙|もんだいようし]}を[見|み]てください。", "Please look at the question paper.", "deck-test_print_mondaiyoushi"),
      card("vocab-mondairei", "example question", "まず{[問題例|もんだいれい]}を[読|よ]みましょう。", "First, let's read the example question.", "deck-book_nanpure"),
      card("vocab-kotaekata", "how to answer", "{[答|こた]え[方|かた]}を[教|おし]えてください。", "Please show me how to answer.", "deck-pose_kyosyu_boy"),
      card("vocab-yajirushi", "arrow", "{[矢印|やじるし]}の[方|ほう]へ[行|い]ってください。", "Please go the way the arrow points.", "deck-thumbnail_arrow"),
      card("vocab-renshuu", "practice", "[毎日|まいにち]、[自転車|じてんしゃ]の{[練習|れんしゅう]}をします。", "I practise riding my bike every day.", "deck-jitensya_rensyu_girl"),
      card("vocab-kokuban", "blackboard", "{[黒板|こくばん]}の[字|じ]を[読|よ]んでください。", "Please read what's on the blackboard.", "deck-bunbougu_kokuban"),
      card("vocab-konpyuutaa", "computer", "{コンピューター}で[仕事|しごと]をします。", "I work on a computer.", "deck-display_monitor_computer"),
      card("vocab-kyoukasho", "textbook", "{[教科書|きょうかしょ]}を[開|ひら]いてください。", "Please open your textbooks.", "deck-thumbnail_textbook_5kyouka"),
      card("vocab-kakko", "brackets", "{かっこ}に[言葉|ことば]を[書|か]いてください。", "Please write a word in the brackets.", "deck-document_syorui_pen"),
      card("vocab-maru", "circle; mark for a right answer", "[正|ただ]しい[答|こた]えに{[丸|まる]}をつけてください。", "Please circle the correct answer.", "deck-mark_maru"),
      card("vocab-batsu", "cross; mark for a wrong answer", "[間違|まちが]った[答|こた]えに{ばつ}をつけます。", "I put a cross on the wrong answers.", "deck-mark_batsu"),
      card("vocab-daika", "Lesson (number) …", "[今日|きょう]は{[第三課|だいさんか]}を[勉強|べんきょう]します。", "Today we study Lesson 3.", "deck-school_kyoukasyo_share"),
      card("vocab-ten", "… points (a score)", "テストは[百|ひゃく]{[点|てん]}でした。", "I got 100 points on the test.", "deck-test100"),
      card("vocab-gyoume", "line … (counting lines)", "[三|さん]{[行目|ぎょうめ]}を[読|よ]んでください。", "Please read line three.", "deck-schoo_ondoku", { wordSay: "ぎょうめ" })
    ])
  });
});
