(function exposeGrammarExamData(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.GrammarExamData = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createGrammarExamData() {
  "use strict";

  // Exam Practice: full grammar papers in the style of the JLPT N5, written
  // for Skoura from the grammar the 18 units teach. Each paper has the three
  // kinds of question the real grammar section asks, in the same order:
  // - gaps: a sentence with （　） and four choices;
  // - stars: four pieces that fill ＿＿ ＿＿ ★ ＿＿, listed here in the right
  //   order (the engine shuffles them into the four choices); the question is
  //   which piece lands on the ★;
  // - a passage: a short text with numbered gaps 〈1〉 to 〈4〉, one question
  //   for each gap.
  // Every question has exactly one right answer: distractors are wrong
  // Japanese or plainly wrong for the sentence, never a second reading.
  // BANK holds extra questions that only the random paper draws on, with the
  // papers' own questions. Japanese is written with spaces between phrases,
  // as on the real test, and kanji only where the units write them.

  const PAPERS = [
    {
      id: "paper-1",
      title: "Mock exam 1",
      gaps: [
        {
          id: "p1-g1",
          sentence: "[私|わたし]は [毎日|まいにち] ７[時|じ]（　） [起|お]きます。",
          choices: ["で", "に", "を", "が"],
          answer: 1,
          pointIds: ["ni-core"],
          translation: "I get up at seven every day.",
          explain: "A clock time takes に: ７[時|じ]に."
        },
        {
          id: "p1-g2",
          sentence: "[図書館|としょかん]（　） [本|ほん]を [読|よ]みました。",
          choices: ["に", "へ", "で", "を"],
          answer: 2,
          pointIds: ["de-location"],
          translation: "I read a book at the library.",
          explain: "The place where an action happens takes で."
        },
        {
          id: "p1-g3",
          sentence: "Ａ「[山田|やまだ]さんは（　）ですか。」\nＢ「[図書館|としょかん]です。」",
          choices: ["どこ", "だれ", "なに", "いつ"],
          answer: 0,
          pointIds: ["doko"],
          translation: "A: Where is Yamada? B: In the library.",
          explain: "B answers with a place, so A asked where: どこ."
        },
        {
          id: "p1-g4",
          sentence: "[昨日|きのう]は [雨|あめ]（　）。",
          choices: ["だったです", "じゃないでした", "です", "でした"],
          answer: 3,
          pointIds: ["copula-past"],
          translation: "It rained yesterday.",
          explain: "[昨日|きのう] needs the past: です becomes でした."
        },
        {
          id: "p1-g5",
          sentence: "Ａ「[田中|たなか]さんは どの [人|ひと]ですか。」\nＢ「あそこで コーヒーを（　） [人|ひと]です。」",
          choices: ["[飲|の]んで", "[飲|の]んでいる", "[飲|の]みます", "[飲|の]みましょう"],
          answer: 1,
          pointIds: ["teiru-progress"],
          translation: "A: Which one is Tanaka? B: The person drinking coffee over there.",
          explain: "A plain verb describes the noun after it, and ている says it is happening now: [飲|の]んでいる[人|ひと]."
        },
        {
          id: "p1-g6",
          sentence: "[学校|がっこう]へ [行|い]く [前|まえ]（　）、あさごはんを [食|た]べます。",
          choices: ["で", "へ", "を", "に"],
          answer: 3,
          pointIds: ["mae-ni"],
          translation: "I eat breakfast before I go to school.",
          explain: "Dictionary form + [前|まえ]に: before doing."
        },
        {
          id: "p1-g7",
          sentence: "この へやで たばこを（　） いけません。",
          choices: ["すっては", "すっても", "すわないで", "すうに"],
          answer: 0,
          pointIds: ["tewa-ikenai"],
          translation: "You must not smoke in this room.",
          explain: "て-form + は + いけません: must not."
        },
        {
          id: "p1-g8",
          sentence: "Ａ「[宿題|しゅくだい]は もう [終|お]わりましたか。」\nＢ「いいえ、（　） です。」",
          choices: ["もう", "すぐ", "まだ", "ずっと"],
          answer: 2,
          pointIds: ["mada"],
          translation: "A: Have you finished your homework yet? B: No, not yet.",
          explain: "The answer to もう〜ましたか is いいえ、まだです: not yet."
        },
        {
          id: "p1-g9",
          sentence: "[私|わたし]は [新|あたら]しい [車|くるま]（　） ほしいです。",
          choices: ["を", "が", "に", "で"],
          answer: 1,
          pointIds: ["hoshii"],
          translation: "I want a new car.",
          explain: "ほしい is an adjective, so the thing you want takes が."
        }
      ],
      stars: [
        {
          id: "p1-s1",
          say: "私はにほんへ行ったことがあります。",
          sentence: "[私|わたし]は ＿＿ ＿＿ ★ ＿＿ あります。",
          pieces: ["[日本|にほん]へ", "[行|い]った", "こと", "が"],
          pointIds: ["ta-koto-ga-aru"],
          translation: "I have been to Japan.",
          explain: "た-form + ことが + あります: have done it before."
        },
        {
          id: "p1-s2",
          sentence: "[雨|あめ]が ＿＿ ★ ＿＿ ＿＿ [行|い]きませんでした。",
          pieces: ["ふった", "ので", "どこ", "にも"],
          pointIds: ["node-reason", "indefinite-words"],
          translation: "It rained, so I didn't go anywhere.",
          explain: "The reason comes first with ので, then どこにも with a negative verb: nowhere."
        },
        {
          id: "p1-s3",
          sentence: "あそこに いる ＿＿ ＿＿ ★ ＿＿ [先生|せんせい]です。",
          pieces: ["[人|ひと]", "は", "[私|わたし]", "の"],
          pointIds: ["no-possession"],
          translation: "The person over there is my teacher.",
          explain: "いる describes [人|ひと], [人|ひと]は is the topic, and [私|わたし]の goes before [先生|せんせい]."
        },
        {
          id: "p1-s4",
          sentence: "くだものの ＿＿ ＿＿ ＿＿ ★ [一番|いちばん] [好|す]きですか。",
          pieces: ["[中|なか]", "で", "[何|なに]", "が"],
          pointIds: ["naka-de-ichiban"],
          translation: "Which fruit do you like best?",
          explain: "〜の[中|なか]で + [何|なに]が + [一番|いちばん]: which one, out of a group, most."
        }
      ],
      passage: {
        id: "p1-passage",
        intro: "リンさんは「[日曜日|にちようび]」の ぶんしょうを [書|か]きました。",
        text: "[私|わたし]は [日曜日|にちようび]に [友達|ともだち]と [町|まち]へ [行|い]きました。[駅|えき]の [前|まえ]の [店|みせ]で ケーキを [食|た]べました。ケーキは とても おいしかったです。〈1〉、コーヒーは あまり おいしくなかったです。\nそれから、[本|ほん]やで [日本語|にほんご]の [本|ほん]を〈2〉。[友達|ともだち]は [何|なに]も [買|か]いませんでした。\n[夜|よる]は [家|いえ]で その [本|ほん]を [読|よ]みました。すこし むずかしかったですが、〈3〉。\nつぎの [日曜日|にちようび]も [友達|ともだち]と [町|まち]へ〈4〉。",
        questions: [
          {
            id: "p1-q1",
            choices: ["だから", "でも", "じゃあ", "ですから"],
            answer: 1,
            pointIds: ["shikashi"],
            explain: "The cake was good and the coffee was not: でも starts a sentence that says the opposite."
          },
          {
            id: "p1-q2",
            choices: ["[買|か]います", "[買|か]いたいです", "[買|か]いました", "[買|か]いましょう"],
            answer: 2,
            pointIds: ["polite-past"],
            explain: "Lin read the book that night, so Lin bought it: [買|か]いました."
          },
          {
            id: "p1-q3",
            choices: ["おもしろかったです", "おもしろいでした", "おもしろくないです", "おもしろかったでした"],
            answer: 0,
            pointIds: ["i-past"],
            explain: "ですが needs something on the other side: hard, but interesting. An い-adjective's past is かったです."
          },
          {
            id: "p1-q4",
            choices: ["[行|い]きました", "[行|い]ったです", "[行|い]きませんでした", "[行|い]きたいです"],
            answer: 3,
            pointIds: ["tai"],
            explain: "つぎの[日曜日|にちようび] is still to come, so Lin says what they want to do: [行|い]きたいです."
          }
        ]
      }
    },
    {
      id: "paper-2",
      title: "Mock exam 2",
      gaps: [
        {
          id: "p2-g1",
          sentence: "[兄|あに]は [会社|かいしゃ]（　） [電車|でんしゃ]で [行|い]きます。",
          choices: ["を", "で", "へ", "が"],
          answer: 2,
          pointIds: ["particle-e"],
          translation: "My brother goes to the office by train.",
          explain: "Where you go takes へ (or に)."
        },
        {
          id: "p2-g2",
          sentence: "[駅|えき]まで バス（　） [行|い]きましょう。",
          choices: ["で", "に", "を", "と"],
          answer: 0,
          pointIds: ["de-means"],
          translation: "Let's go to the station by bus.",
          explain: "How you travel takes で: バスで."
        },
        {
          id: "p2-g3",
          sentence: "[私|わたし]の [家|いえ]には [犬|いぬ]が ２ひき（　）。",
          choices: ["あります", "です", "います", "いきます"],
          answer: 2,
          pointIds: ["ga-iru"],
          translation: "There are two dogs at my house.",
          explain: "Animals and people use いる; things use ある."
        },
        {
          id: "p2-g4",
          sentence: "この [店|みせ]は [安|やす]くて（　） です。",
          choices: ["おいしく", "おいしくて", "おいしさ", "おいしい"],
          answer: 3,
          pointIds: ["te-adjective-noun"],
          translation: "This shop is cheap and good.",
          explain: "くて links the first adjective; the last one keeps its ending before です."
        },
        {
          id: "p2-g5",
          sentence: "Ａ「どうして [昨日|きのう] [学校|がっこう]を [休|やす]んだんですか。」\nＢ「あたまが いたかった（　）。」",
          choices: ["んです", "ですか", "ません", "ましょう"],
          answer: 0,
          pointIds: ["ndesu"],
          translation: "A: Why were you off school yesterday? B: I had a headache.",
          explain: "A どうして question is answered with an explanation: plain form + んです."
        },
        {
          id: "p2-g6",
          sentence: "[明日|あした]は [雨|あめ]が ふる（　）。",
          choices: ["ません", "でしょう", "ました", "ましょう"],
          answer: 1,
          pointIds: ["deshou"],
          translation: "It will probably rain tomorrow.",
          explain: "でしょう follows the plain form: probably."
        },
        {
          id: "p2-g7",
          sentence: "[友達|ともだち]が [私|わたし]に [花|はな]を（　）。",
          choices: ["あげました", "くりました", "やりました", "くれました"],
          answer: 3,
          pointIds: ["kureru"],
          translation: "My friend gave me flowers.",
          explain: "When someone gives to me, the verb is くれる."
        },
        {
          id: "p2-g8",
          sentence: "Ａ「[田中|たなか]さんは [学生|がくせい]ですか。」\nＢ「はい。[山田|やまだ]さん（　） [学生|がくせい]です。」",
          choices: ["を", "も", "へ", "に"],
          answer: 1,
          pointIds: ["particle-mo"],
          translation: "A: Is Tanaka a student? B: Yes. Yamada is a student too.",
          explain: "も replaces は to say too: [山田|やまだ]さんも."
        },
        {
          id: "p2-g9",
          sentence: "[姉|あね]は [私|わたし]（　） せが [高|たか]いです。",
          choices: ["ほど", "から", "より", "まで"],
          answer: 2,
          pointIds: ["yori-hou-ga"],
          translation: "My sister is taller than me.",
          explain: "より marks what you compare with: than me. ほど (not as … as) needs a negative."
        }
      ],
      stars: [
        {
          id: "p2-s1",
          sentence: "[私|わたし]は [夜|よる] ★ ＿＿ ＿＿ ＿＿ テレビを [見|み]ます。",
          pieces: ["[宿題|しゅくだい]", "を", "して", "から"],
          pointIds: ["te-kara"],
          translation: "At night I watch TV after doing my homework.",
          explain: "て-form + から: after doing."
        },
        {
          id: "p2-s2",
          sentence: "ここ ＿＿ ＿＿ ★ ＿＿ ください。",
          pieces: ["で", "たばこ", "を", "すわないで"],
          pointIds: ["naide-kudasai"],
          translation: "Please don't smoke here.",
          explain: "ここで for the place, たばこを for the object, then ない-form + でください."
        },
        {
          id: "p2-s3",
          sentence: "[私|わたし]は ＿＿ ＿＿ ＿＿ ★ [好|す]きです。",
          pieces: ["[本|ほん]", "を", "[読|よ]む", "のが"],
          pointIds: ["no-ga-suki"],
          translation: "I like reading books.",
          explain: "A verb becomes a thing you like with のが: [読|よ]むのが[好|す]き."
        },
        {
          id: "p2-s4",
          sentence: "[山田|やまだ]さんは ＿＿ ＿＿ ★ ＿＿ [言|い]いました。",
          pieces: ["[明日|あした]", "は", "[来|こ]ない", "と"],
          pointIds: ["to-quotation"],
          translation: "Yamada said they won't come tomorrow.",
          explain: "What someone said, in the plain form, comes before と[言|い]いました."
        }
      ],
      passage: {
                 id: "p2-passage",
                 say: [null,null,"私はらいげつにほんへ行きます。にほんははじめてですから、すこしこわいです。山田さんはにほんのどこが一番好きですか。おしえてください。",null],
                 intro: "キムさんは [山田|やまだ]さんに メールを [書|か]きました。",
                 text: "[山田|やまだ]さん、こんにちは。\n[先週|せんしゅう]の パーティーは たのしかったです。ありがとうございました。[山田|やまだ]さんが〈1〉ケーキは とても おいしかったです。\n[私|わたし]は らいげつ [日本|にほん]へ [行|い]きます。[日本|にほん]は はじめて です〈2〉、すこし こわいです。[山田|やまだ]さんは [日本|にほん]の どこ〈3〉 [一番|いちばん] [好|す]きですか。おしえて ください。\n[山田|やまだ]さんも、ぜひ [私|わたし]の くにへ〈4〉ください。",
                 questions: [
                   {
                     id: "p2-q1",
                     choices: ["[作|つく]った", "[作|つく]って", "[作|つく]ります", "[作|つく]りましょう"],
                     answer: 0,
                     pointIds: ["ta-relative"],
                     explain: "A plain past verb describes the cake: the cake Yamada made, [作|つく]ったケーキ."
                   },
                   {
                     id: "p2-q2",
                     choices: ["まで", "より", "から", "や"],
                     answer: 2,
                     pointIds: ["kara-reason"],
                     explain: "It is Kim's first time, and that is why Kim is a little scared: から gives the reason."
                   },
                   {
                     id: "p2-q3",
                     choices: ["を", "が", "に", "で"],
                     answer: 1,
                     pointIds: ["subject-ga"],
                     explain: "With [好|す]き, the thing you like takes が: どこが[好|す]きですか."
                   },
                   {
                     id: "p2-q4",
                     choices: ["[来|く]る", "[来|き]た", "[来|こ]ない", "[来|き]て"],
                     answer: 3,
                     pointIds: ["te-kudasai"],
                     explain: "て-form + ください asks someone to do something: [来|き]てください."
                   }
                 ]
               }
    },
    {
      id: "paper-3",
      title: "Mock exam 3",
      gaps: [
        {
          id: "p3-g1",
          sentence: "[私|わたし]は [明日|あした] [友達|ともだち]（　） えいがを [見|み]ます。",
          choices: ["を", "と", "が", "に"],
          answer: 1,
          pointIds: ["to-with"],
          translation: "Tomorrow I'm watching a movie with a friend.",
          explain: "The person you do something with takes と."
        },
        {
          id: "p3-g2",
          sentence: "[姉|あね]は [日本語|にほんご]を [話|はな]す（　）が じょうずです。",
          choices: ["を", "に", "で", "の"],
          answer: 3,
          pointIds: ["no-ga-jouzu"],
          translation: "My sister is good at speaking Japanese.",
          explain: "の turns the verb into a thing: [話|はな]すのがじょうず."
        },
        {
          id: "p3-g3",
          sentence: "Ａ「その ケーキ、[食|た]べても いいですか。」\nＢ「ええ、[食|た]べ（　） いいですよ。」",
          choices: ["ては", "ます", "ても", "たり"],
          answer: 2,
          pointIds: ["temo-ii-verb"],
          translation: "A: May I eat that cake? B: Yes, go ahead.",
          explain: "て-form + も + いい gives permission: [食|た]べてもいいです."
        },
        {
          id: "p3-g4",
          sentence: "[明日|あした]は テストが あるので、べんきょうしなくては（　）。",
          choices: ["いいです", "いけません", "ください", "あります"],
          answer: 1,
          pointIds: ["nakuteha-ikenai"],
          translation: "I have a test tomorrow, so I have to study.",
          explain: "なくては + いけません: must."
        },
        {
          id: "p3-g5",
          sentence: "Ａ「（　） [人|ひと]は だれですか。」\nＢ「[山田|やまだ]さんです。」",
          choices: ["あれ", "あそこ", "あの", "あちら"],
          answer: 2,
          pointIds: ["ano"],
          translation: "A: Who is that person? B: That's Yamada.",
          explain: "Before a noun, that is あの. あれ and あそこ stand alone."
        },
        {
          id: "p3-g6",
          sentence: "[寒|さむ]く（　） ので、まどを しめました。",
          choices: ["なった", "だった", "でした", "かった"],
          answer: 0,
          pointIds: ["naru"],
          translation: "It got cold, so I closed the window.",
          explain: "くなる says something changed: [寒|さむ]くなった, it got cold."
        },
        {
          id: "p3-g7",
          sentence: "[日曜日|にちようび]は そうじを（　）、せんたくを したり します。",
          choices: ["しない", "する", "した", "したり"],
          answer: 3,
          pointIds: ["tari-tari"],
          translation: "On Sundays I do things like cleaning and laundry.",
          explain: "〜たり〜たりする lists things you do: both verbs take たり."
        },
        {
          id: "p3-g8",
          say: ["これはにほんの車ですか。","いいえ、にほんの車じゃありません。"],
          sentence: "Ａ「これは [日本|にほん]の [車|くるま]ですか。」\nＢ「いいえ、[日本|にほん]の [車|くるま]（　）。」",
          choices: ["です", "じゃありません", "でした", "ですか"],
          answer: 1,
          pointIds: ["copula-negative"],
          translation: "A: Is this a Japanese car? B: No, it isn't a Japanese car.",
          explain: "いいえ needs the negative: じゃありません."
        },
        {
          id: "p3-g9",
          sentence: "この [本|ほん]は むずかし（　） わかりません。",
          choices: ["すぎて", "すぎる", "すぎた", "すぎ"],
          answer: 0,
          pointIds: ["sugiru"],
          translation: "This book is too hard, so I don't understand it.",
          explain: "すぎる says too much; its て-form gives the reason for what follows."
        }
      ],
      stars: [
        {
          id: "p3-s1",
          sentence: "[私|わたし]は デパートへ ＿＿ ＿＿ ★ ＿＿ [行|い]きました。",
          pieces: ["かばん", "を", "[買|か]い", "に"],
          pointIds: ["stem-ni-iku"],
          translation: "I went to the department store to buy a bag.",
          explain: "ます-stem + に + [行|い]く: go to do something."
        },
        {
          id: "p3-s2",
          sentence: "[兄|あに]は いつも ＿＿ ★ ＿＿ ＿＿ います。",
          pieces: ["[黒|くろ]い", "シャツ", "を", "きて"],
          pointIds: ["teiru-state"],
          translation: "My brother always wears a black shirt.",
          explain: "[黒|くろ]い describes シャツ, を marks it, and きている says what someone has on."
        },
        {
          id: "p3-s3",
          sentence: "[寒|さむ]い ときは [家|いえ]で ＿＿ ＿＿ ★ ＿＿ いいです。",
          pieces: ["[本|ほん]", "を", "[読|よ]んだ", "ほうが"],
          pointIds: ["ta-hou-ga-ii"],
          translation: "When it's cold, you'd better read at home.",
          explain: "た-form + ほうがいい gives advice."
        },
        {
          id: "p3-s4",
          sentence: "いっしょに ★ ＿＿ ＿＿ ＿＿ か。",
          pieces: ["コーヒー", "を", "[飲|の]み", "ません"],
          pointIds: ["masen-ka"],
          translation: "Would you like to have a coffee together?",
          explain: "ます-stem + ませんか invites someone."
        }
      ],
      passage: {
        id: "p3-passage",
        intro: "ペドロさんは「[私|わたし]の [町|まち]」の ぶんしょうを [書|か]きました。",
        text: "[私|わたし]の [町|まち]は [小|ちい]さいですが、とても きれいです。[駅|えき]の [近|ちか]くに [大|おお]きい こうえんが〈1〉。[私|わたし]は [毎週|まいしゅう] [日曜日|にちようび]に そこを [走|はし]ります。\nこうえんの [隣|となり]には [古|ふる]い [店|みせ]が あります。その [店|みせ]の パンは [町|まち]で〈2〉 おいしいです。\nでも、[私|わたし]の [町|まち]には えいがかんが ありません〈3〉、えいがを [見|み]たい ときは、[電車|でんしゃ]で [隣|となり]の [町|まち]へ [行|い]かなくては いけません。\n[私|わたし]は この [町|まち]が とても〈4〉。",
        questions: [
          {
            id: "p3-q1",
            choices: ["います", "あります", "です", "しました"],
            answer: 1,
            pointIds: ["ga-aru"],
            explain: "A park is a place, not a person or an animal: があります."
          },
          {
            id: "p3-q2",
            choices: ["より", "ほうが", "[一番|いちばん]", "の"],
            answer: 2,
            pointIds: ["naka-de-ichiban"],
            explain: "〜で[一番|いちばん] says the best of a group: the best bread in town."
          },
          {
            id: "p3-q3",
            choices: ["まで", "から", "けど", "や"],
            answer: 1,
            pointIds: ["kara-reason"],
            explain: "There is no cinema, and that is why Pedro has to take the train: から gives the reason. けど would say the opposite."
          },
          {
            id: "p3-q4",
            choices: ["[好|す]きくないです", "[好|す]きいです", "[好|す]きです", "[好|す]きます"],
            answer: 2,
            pointIds: ["suki"],
            explain: "[好|す]き is a な-adjective: [好|す]きです. It has no い ending and is not a verb."
          }
        ]
      }
    },
    {
      id: "paper-4",
      title: "Mock exam 4",
      gaps: [
        {
          id: "p4-g1",
          sentence: "つくえの [上|うえ]に [本|ほん]（　） ノートなどが あります。",
          choices: ["を", "や", "で", "も"],
          answer: 1,
          pointIds: ["particle-ya"],
          translation: "On the desk there are books, notebooks and so on.",
          explain: "や lists a few things as examples, often with など at the end."
        },
        {
          id: "p4-g2",
          sentence: "ペン（　） えんぴつで [名前|なまえ]を [書|か]いて ください。",
          choices: ["を", "は", "か", "に"],
          answer: 2,
          pointIds: ["ka-or"],
          translation: "Please write your name in pen or pencil.",
          explain: "か between two nouns means or."
        },
        {
          id: "p4-g3",
          sentence: "[昨日|きのう]は いい [天気|てんき]（　）。",
          choices: ["じゃないです", "ではありません", "じゃありませんでした", "じゃないでした"],
          answer: 2,
          pointIds: ["copula-negative-past"],
          translation: "The weather wasn't nice yesterday.",
          explain: "[昨日|きのう] needs the past negative: じゃありませんでした. じゃないでした is not correct Japanese."
        },
        {
          id: "p4-g4",
          sentence: "この りんごは あまり（　）。",
          choices: ["おいしいじゃないです", "おいしくです", "おいしいないです", "おいしくないです"],
          answer: 3,
          pointIds: ["i-negative"],
          translation: "This apple isn't very tasty.",
          explain: "あまり needs a negative, and an い-adjective's negative is くないです."
        },
        {
          id: "p4-g5",
          sentence: "[私|わたし]は やさい（　） きらいです。",
          choices: ["を", "に", "が", "で"],
          answer: 2,
          pointIds: ["kirai"],
          translation: "I don't like vegetables.",
          explain: "Like [好|す]き, きらい takes が for the thing."
        },
        {
          id: "p4-g6",
          sentence: "Ａ「もう ひるごはん [食|た]べた？」\nＢ「うん、さっき（　）よ。」",
          choices: ["[食|た]べった", "[食|た]べた", "[食|た]べるた", "[食|た]べいた"],
          answer: 1,
          pointIds: ["ichidan-past"],
          translation: "A: Have you had lunch yet? B: Yes, I just ate.",
          explain: "A る-verb drops る and adds た: [食|た]べた."
        },
        {
          id: "p4-g7",
          sentence: "ここで あそぶ（　）。あぶないよ。",
          choices: ["なさい", "ないで", "な", "だ"],
          answer: 2,
          pointIds: ["na-prohibitive"],
          translation: "Don't play here. It's dangerous.",
          explain: "Dictionary form + な is a blunt don't."
        },
        {
          id: "p4-g8",
          sentence: "Ａ「[宿題|しゅくだい]は？」\nＢ「（　） [終|お]わりました。」",
          choices: ["まだ", "もう", "あとで", "これから"],
          answer: 1,
          pointIds: ["mou"],
          translation: "A: How about your homework? B: I've already finished it.",
          explain: "With a past verb, もう means already. まだ, あとで and これから don't fit [終|お]わりました."
        },
        {
          id: "p4-g9",
          say: "駅から学校まであるいてじゅっぷんです。",
          sentence: "[駅|えき]（　） [学校|がっこう]まで あるいて １０ぷんです。",
          choices: ["で", "を", "から", "に"],
          answer: 2,
          pointIds: ["kara-origin"],
          translation: "It's a ten-minute walk from the station to school.",
          explain: "AからBまで: from A to B."
        }
      ],
      stars: [
        {
          id: "p4-s1",
          sentence: "Ａ「どの かさが [田中|たなか]さんのですか。」\nＢ「＿＿ ＿＿ ★ ＿＿ です。」",
          pieces: ["あの", "[黒|くろ]くて", "[長|なが]い", "の"],
          pointIds: ["no-pronoun"],
          translation: "A: Which umbrella is Tanaka's? B: That long black one.",
          explain: "の stands in for the noun: あの[黒|くろ]くて[長|なが]いの, that long black one."
        },
        {
          id: "p4-s2",
          sentence: "その ＿＿ ★ ＿＿ ＿＿ ですか。",
          pieces: ["[赤|あか]い", "かばん", "は", "いくら"],
          pointIds: ["i-before-noun"],
          translation: "How much is that red bag?",
          explain: "An い-adjective goes straight before its noun: [赤|あか]いかばん."
        },
        {
          id: "p4-s3",
          sentence: "Ａ「どうしたんですか。」\nＢ「[昨日|きのう]から ＿＿ ＿＿ ★ ＿＿。」",
          pieces: ["あたま", "が", "いたい", "んです"],
          pointIds: ["ndesu"],
          translation: "A: What's wrong? B: I've had a headache since yesterday.",
          explain: "どうしたんですか asks for an explanation, and plain form + んです gives one."
        },
        {
          id: "p4-s4",
          sentence: "[私|わたし]の しゅみは ＿＿ ＿＿ ＿＿ ★ です。",
          pieces: ["[本|ほん]", "を", "[読|よ]む", "こと"],
          pointIds: ["koto-nominaliser"],
          translation: "My hobby is reading books.",
          explain: "The dictionary form + こと turns an action into a thing."
        }
      ],
      passage: {
        id: "p4-passage",
        intro: "ハンさんは「[私|わたし]の へや」の ぶんしょうを [書|か]きました。",
        text: "[私|わたし]の へやは [小|ちい]さいですが、とても〈1〉。まどの [近|ちか]くに つくえが あります。〈2〉 つくえで [毎日|まいにち] [日本語|にほんご]の べんきょうを〈3〉。\nへやの [中|なか]で [一番|いちばん] [好|す]きな ものは [赤|あか]い いすです。この いすは [古|ふる]いですが、とても〈4〉。",
        questions: [
          {
            id: "p4-q1",
            choices: ["きれいいです", "きれいだです", "きれいです", "きれくないです"],
            answer: 2,
            pointIds: ["na-adjective"],
            explain: "きれい is a な-adjective, so it takes です directly. ですが needs something good on the other side."
          },
          {
            id: "p4-q2",
            choices: ["その", "それ", "どれ", "どの"],
            answer: 0,
            pointIds: ["sono"],
            explain: "その points back to the desk just mentioned. それ can't go before a noun."
          },
          {
            id: "p4-q3",
            choices: ["しって", "します", "すます", "しるます"],
            answer: 1,
            pointIds: ["suru"],
            explain: "する is irregular: its polite form is します."
          },
          {
            id: "p4-q4",
            choices: ["かるいだです", "かるです", "かるくです", "かるいです"],
            answer: 3,
            pointIds: ["i-predicate-polite"],
            explain: "An い-adjective keeps its い before です: かるいです."
          }
        ]
      }
    },
    {
      id: "paper-5",
      title: "Mock exam 5",
      gaps: [
        {
          id: "p5-g1",
          say: ["これはなんですか。","それはにほんのおかしです。"],
          sentence: "Ａ「（　）は [何|なん]ですか。」\nＢ「それは [日本|にほん]の おかしです。」",
          choices: ["それ", "これ", "あれ", "どれ"],
          answer: 1,
          pointIds: ["kore"],
          translation: "A: What's this? B: That's a Japanese sweet.",
          explain: "B answers with それ, so the thing is near A: A asks about これ."
        },
        {
          id: "p5-g2",
          sentence: "Ａ「すみません、トイレは どこですか。」\nＢ「（　）です。あの ドアの [右|みぎ]です。」",
          choices: ["ここ", "どこ", "あそこ", "そこ"],
          answer: 2,
          pointIds: ["asoko"],
          translation: "A: Excuse me, where's the toilet? B: Over there, to the right of that door.",
          explain: "あの ドア is far from both speakers, so the place is あそこ."
        },
        {
          id: "p5-g3",
          sentence: "Ａ「（　） かばんが [山田|やまだ]さんのですか。」\nＢ「あの [黒|くろ]い かばんです。」",
          choices: ["どれ", "どこ", "だれ", "どの"],
          answer: 3,
          pointIds: ["dono"],
          translation: "A: Which bag is Yamada's? B: That black bag.",
          explain: "Before a noun, which is どの. どれ stands alone."
        },
        {
          id: "p5-g4",
          sentence: "Ａ「[昨日|きのう]、パーティーに [行|い]った？」\nＢ「ううん、（　）。」",
          choices: ["[行|い]きなかった", "[行|い]かないだった", "[行|い]かなくた", "[行|い]かなかった"],
          answer: 3,
          pointIds: ["godan-negative-past"],
          translation: "A: Did you go to the party yesterday? B: No, I didn't.",
          explain: "[行|い]く becomes [行|い]かない, and ない becomes なかった for the past."
        },
        {
          id: "p5-g5",
          sentence: "Ａ「テレビ、[見|み]る？」\nＢ「ううん、[今|いま]は（　）。」",
          choices: ["[見|み]ない", "[見|み]らない", "[見|み]かない", "[見|み]ます"],
          answer: 0,
          pointIds: ["ichidan-negative"],
          translation: "A: Are you going to watch TV? B: No, not now.",
          explain: "A る-verb drops る and adds ない: [見|み]ない. ううん needs a negative."
        },
        {
          id: "p5-g6",
          sentence: "[私|わたし]は りょうりを [作|つく]る（　） へたです。",
          choices: ["のを", "のが", "のに", "のと"],
          answer: 1,
          pointIds: ["no-ga-heta"],
          translation: "I'm bad at cooking.",
          explain: "Verb + のが + へた: bad at doing."
        },
        {
          id: "p5-g7",
          sentence: "[昨日|きのう]は [時間|じかん]が なかったから、あさごはんを（　）。",
          choices: ["[食|た]べないかった", "[食|た]べなくた", "[食|た]べなかった", "[食|た]べらなかった"],
          answer: 2,
          pointIds: ["ichidan-negative-past"],
          translation: "I had no time yesterday, so I didn't eat breakfast.",
          explain: "[食|た]べない becomes [食|た]べなかった in the past."
        },
        {
          id: "p5-g8",
          say: [null,"にほんのアニメが好きだからです。"],
          sentence: "Ａ「（　） [日本語|にほんご]を べんきょうして いますか。」\nＢ「[日本|にほん]の アニメが [好|す]きだからです。」",
          choices: ["なに", "なぜ", "どれ", "だれ"],
          answer: 1,
          pointIds: ["naze"],
          translation: "A: Why are you studying Japanese? B: Because I like Japanese anime.",
          explain: "B gives a reason with からです, so A asked why: なぜ."
        },
        {
          id: "p5-g9",
          sentence: "Ａ「[何|なに]を [飲|の]みますか。」\nＢ「[私|わたし]は コーヒー（　） します。」",
          choices: ["を", "が", "で", "に"],
          answer: 3,
          pointIds: ["ni-suru"],
          translation: "A: What will you have to drink? B: I'll have coffee.",
          explain: "Noun + にする: decide on it."
        }
      ],
      stars: [
        {
          id: "p5-s1",
          sentence: "Ａ「＿＿ ＿＿ ★ ＿＿。」\nＢ「ええ、[水|みず]を ください。」",
          pieces: ["[何|なに]か", "[飲|の]み", "ません", "か"],
          pointIds: ["nanika"],
          translation: "A: Would you like something to drink? B: Yes, water, please.",
          explain: "[何|なに]か means something, and ませんか offers it."
        },
        {
          id: "p5-s2",
          say: [null,"にほんへ行きます。"],
          sentence: "Ａ「なつやすみは ＿＿ ★ ＿＿ ＿＿か。」\nＢ「[日本|にほん]へ [行|い]きます。」",
          pieces: ["どこ", "へ", "[行|い]き", "ます"],
          pointIds: ["e-iku"],
          translation: "A: Where are you going for summer vacation? B: I'm going to Japan.",
          explain: "どこへ[行|い]きますか asks where someone is going."
        },
        {
          id: "p5-s3",
          sentence: "＿＿ ＿＿ ★ ＿＿ [思|おも]います。",
          pieces: ["この", "[町|まち]は", "[静|しず]かだ", "と"],
          pointIds: ["na-predicate-plain"],
          translation: "I think this town is quiet.",
          explain: "Before と[思|おも]います, a な-adjective takes だ: [静|しず]かだと[思|おも]います."
        },
        {
          id: "p5-s4",
          sentence: "Ａ「あついですね。＿＿ ＿＿ ＿＿ ★か。」\nＢ「ええ、おねがいします。」",
          pieces: ["まど", "を", "あけ", "ましょう"],
          pointIds: ["mashou-ka"],
          translation: "A: It's hot, isn't it? Shall I open the window? B: Yes, please.",
          explain: "ます-stem + ましょうか offers to do something."
        }
      ],
      passage: {
        id: "p5-passage",
        say: [null,null,null,"駅から私の家まであるいてにじゅっぷんぐらいです。飲みものはジュースだけです。ほかのものはありません。"],
        intro: "ナナさんは [友達|ともだち]の ケイさんに メールを [書|か]きました。",
        text: "ケイさん、こんにちは。\nらいしゅうの どようびに [私|わたし]の [家|いえ]で パーティーを します。ケイさんも〈1〉か。\nパーティーには [友達|ともだち]が〈2〉 [来|き]ます。１０にんぐらいです。[私|わたし]は ケーキを [作|つく]ります。\n[駅|えき]から [私|わたし]の [家|いえ]〈3〉 あるいて ２０ぷんぐらいです。[飲|の]みものは ジュース〈4〉です。ほかの ものは ありません。",
        questions: [
          {
            id: "p5-q1",
            choices: ["[来|こ]なません", "[来|き]ません", "[来|く]るません", "[来|き]りません"],
            answer: 1,
            pointIds: ["kuru"],
            explain: "[来|く]る is irregular: [来|き]ません, read きません. ませんか makes it an invitation."
          },
          {
            id: "p5-q2",
            choices: ["とても", "ぜんぜん", "たくさん", "あまり"],
            answer: 2,
            pointIds: ["takusan"],
            explain: "たくさん says how many people came. とても is about degree, not number, and ぜんぜん and あまり, as taught here, go with a negative."
          },
          {
            id: "p5-q3",
            choices: ["まで", "を", "で", "や"],
            answer: 0,
            pointIds: ["made-noun"],
            explain: "AからBまで: from the station to my house."
          },
          {
            id: "p5-q4",
            choices: ["しか", "が", "まで", "だけ"],
            answer: 3,
            pointIds: ["dake"],
            explain: "There's nothing else, so only juice: ジュースだけ. しか needs a negative verb."
          }
        ]
      }
    },
    {
      id: "paper-6",
      title: "Mock exam 6",
      gaps: [
        {
          id: "p6-g1",
          sentence: "Ａ「（　） [昨日|きのう] [来|こ]なかったの？」\nＢ「かぜを ひいたんだ。」",
          choices: ["なにで", "なんで", "なにが", "どれ"],
          answer: 1,
          pointIds: ["nande"],
          translation: "A: Why didn't you come yesterday? B: I caught a cold.",
          explain: "B explains, so A asked why. なんで is the casual why."
        },
        {
          id: "p6-g2",
          sentence: "この [店|みせ]で [一番|いちばん] [安|やす]い（　）は これです。",
          choices: ["の", "が", "を", "で"],
          answer: 0,
          pointIds: ["adjective-no-wa"],
          translation: "The cheapest one in this shop is this one.",
          explain: "Adjective + の stands for a thing: [安|やす]いのは, the cheap one."
        },
        {
          id: "p6-g3",
          sentence: "[山田|やまだ]さんは もう [帰|かえ]った（　）。",
          choices: ["だ", "だろう", "です", "だった"],
          answer: 1,
          pointIds: ["darou"],
          translation: "Yamada has probably gone home already.",
          explain: "だろう after a plain verb is a casual guess: probably."
        },
        {
          id: "p6-g4",
          sentence: "Ａ「どこへ [行|い]く（　）？」\nＢ「ちょっと コンビニまで。」",
          choices: ["だ", "よ", "の", "ね"],
          answer: 2,
          pointIds: ["no-question"],
          translation: "A: Where are you going? B: Just to the convenience store.",
          explain: "Plain form + の？ is a soft casual question."
        },
        {
          id: "p6-g5",
          sentence: "Ａ「すみません、この [電車|でんしゃ]は [駅|えき]へ [行|い]きますか。」\nＢ「はい、[行|い]きます（　）。」",
          choices: ["か", "で", "を", "よ"],
          answer: 3,
          pointIds: ["ending-yo"],
          translation: "A: Excuse me, does this train go to the station? B: Yes, it does.",
          explain: "よ gives the other person information they don't have."
        },
        {
          id: "p6-g6",
          sentence: "この レストランは [高|たか]い（　）、あまり おいしく ありません。",
          choices: ["から", "けれども", "ので", "まで"],
          answer: 1,
          pointIds: ["keredomo"],
          translation: "This restaurant is expensive, but it isn't very good.",
          explain: "Expensive and not good don't match, so they're joined with but: けれども."
        },
        {
          id: "p6-g7",
          sentence: "[病院|びょういん]では [静|しず]かに しなくては（　）。",
          choices: ["なりました", "いいです", "なりません", "ください"],
          answer: 2,
          pointIds: ["nakuteha-naranai"],
          translation: "You have to be quiet in a hospital.",
          explain: "なくては + なりません: must."
        },
        {
          id: "p6-g8",
          sentence: "[父|ちち]は [毎日|まいにち] [電車|でんしゃ]で [会社|かいしゃ]に [行|い]って（　）。",
          choices: ["あります", "です", "います", "いります"],
          answer: 2,
          pointIds: ["teiru-habit"],
          translation: "My father goes to work by train every day.",
          explain: "て-form + いる can describe a habit: something done again and again."
        },
        {
          id: "p6-g9",
          sentence: "Ａ「この ペン、つかって（　） いいですか。」\nＢ「ええ、どうぞ。」",
          choices: ["は", "を", "も", "が"],
          answer: 2,
          pointIds: ["temo-ii-verb"],
          translation: "A: May I use this pen? B: Yes, go ahead.",
          explain: "て-form + も + いいですか asks for permission."
        }
      ],
      stars: [
        {
          id: "p6-s1",
          say: "私は友達ににほんのおかしをあげました。",
          sentence: "[私|わたし]は [友達|ともだち]に ＿＿ ＿＿ ＿＿ ★ あげました。",
          pieces: ["[日本|にほん]", "の", "おかし", "を"],
          pointIds: ["ageru"],
          translation: "I gave my friend some Japanese sweets.",
          explain: "The giver is [私|わたし], the friend takes に, and the gift takes を before あげました."
        },
        {
          id: "p6-s2",
          sentence: "Ａ「＿＿ ★ ＿＿ ＿＿ どれですか。」\nＢ「その [青|あお]いのです。」",
          pieces: ["[山田|やまだ]さん", "の", "かばん", "は"],
          pointIds: ["dore"],
          translation: "A: Which one is Yamada's bag? B: That blue one.",
          explain: "どれ asks which one, with the thing as the topic: [山田|やまだ]さんのかばんは."
        },
        {
          id: "p6-s3",
          sentence: "[夜|よる] おそく ＿＿ ★ ＿＿ ＿＿ いいですよ。",
          pieces: ["コーヒーを", "[飲|の]まない", "ほう", "が"],
          pointIds: ["nai-hou-ga-ii"],
          translation: "You'd better not drink coffee late at night.",
          explain: "ない-form + ほうがいい: you'd better not."
        },
        {
          id: "p6-s4",
          sentence: "＿＿ ＿＿ ★ ＿＿ に、[手|て]を あらいましょう。",
          pieces: ["ごはん", "を", "[食|た]べる", "[前|まえ]"],
          pointIds: ["mae-ni"],
          translation: "Let's wash our hands before eating.",
          explain: "The dictionary form comes before [前|まえ]に: [食|た]べる[前|まえ]に, before eating."
        }
      ],
      passage: {
        id: "p6-passage",
        intro: "トムさんの にっきです。",
        text: "[今日|きょう]、[友達|ともだち]と うみへ [行|い]きました。[天気|てんき]は あまり〈1〉が、うみは とても きれいでした。\nひるごはんは うみの [近|ちか]くの [店|みせ]で〈2〉。さかなが とても おいしかったです。\n[帰|かえ]りの [電車|でんしゃ]の [中|なか]で、[友達|ともだち]は ずっと〈3〉。とても つかれて いたからです。\nまた うみへ [行|い]きたい〈4〉 [思|おも]います。",
        questions: [
          {
            id: "p6-q1",
            choices: ["よかったです", "よくなかったです", "いいでした", "よくないでした"],
            answer: 1,
            pointIds: ["i-negative-past"],
            explain: "あまり needs a negative, and the day is over: よくなかったです. いい changes to よ."
          },
          {
            id: "p6-q2",
            choices: ["[食|た]べます", "[食|た]べましょう", "[食|た]べました", "[食|た]べたい"],
            answer: 2,
            pointIds: ["polite-past"],
            explain: "The diary tells what happened today, so the verb is past: [食|た]べました."
          },
          {
            id: "p6-q3",
            choices: ["ねたいです", "ねます", "ねましょう", "ねて いました"],
            answer: 3,
            pointIds: ["teiru-progress"],
            explain: "ずっと and the past: the friend was sleeping the whole way, ねていました."
          },
          {
            id: "p6-q4",
            choices: ["を", "と", "が", "に"],
            answer: 1,
            pointIds: ["to-quotation"],
            explain: "What you think comes before と[思|おも]います."
          }
        ]
      }
    },
    {
      id: "paper-7",
      title: "Mock exam 7",
      gaps: [
        {
          id: "p7-g1",
          sentence: "Ａ「お[名前|なまえ]（　）？」\nＢ「[山田|やまだ]です。」",
          choices: ["が", "を", "は", "に"],
          answer: 2,
          pointIds: ["topic-wa"],
          translation: "A: What's your name? B: Yamada.",
          explain: "お[名前|なまえ]は？ sets the name as the topic and asks about it."
        },
        {
          id: "p7-g2",
          sentence: "Ａ「[私|わたし]の かぎは どこですか。」\nＢ「（　）に ありますよ。その つくえの [上|うえ]です。」",
          choices: ["ここ", "どこ", "あそこ", "そこ"],
          answer: 3,
          pointIds: ["soko"],
          translation: "A: Where are my keys? B: They're there, on that desk by you.",
          explain: "The keys are near the listener, so the speaker says そこ."
        },
        {
          id: "p7-g3",
          sentence: "[私|わたし]の [家|いえ]には [犬|いぬ]（　） ねこが います。",
          choices: ["が", "と", "を", "も"],
          answer: 1,
          pointIds: ["to-and"],
          translation: "We have a dog and a cat at home.",
          explain: "と joins two nouns: a dog and a cat."
        },
        {
          id: "p7-g4",
          say: "家から駅まで車でじゅっぷんぐらいかかります。",
          sentence: "[家|いえ]から [駅|えき]まで [車|くるま]で １０ぷん（　） かかります。",
          choices: ["に", "を", "ぐらい", "へ"],
          answer: 2,
          pointIds: ["kurai"],
          translation: "It takes about ten minutes by car from home to the station.",
          explain: "ぐらい after an amount means about."
        },
        {
          id: "p7-g5",
          sentence: "Ａ「[昨日|きのう]の テストは どうでしたか。」\nＢ「（　）です。ぜんぶ わかりました。」",
          choices: ["いいでした", "いかった", "よかった", "よいだった"],
          answer: 2,
          pointIds: ["adjective-ii"],
          translation: "A: How was yesterday's test? B: It went well. I understood all of it.",
          explain: "いい changes to よ in its other forms: the past is よかったです."
        },
        {
          id: "p7-g6",
          sentence: "Ａ「[明日|あした]、[学校|がっこう]へ [行|い]く？」\nＢ「ううん、[明日|あした]は（　）。」",
          choices: ["[行|い]かない", "[行|い]きない", "[行|い]くない", "[行|い]かなく"],
          answer: 0,
          pointIds: ["godan-negative"],
          translation: "A: Are you going to school tomorrow? B: No, not tomorrow.",
          explain: "An う-verb moves its last sound to the あ-row before ない: [行|い]く, [行|い]かない."
        },
        {
          id: "p7-g7",
          sentence: "あたまが いたい（　）、[今日|きょう]は [学校|がっこう]を [休|やす]みます。",
          choices: ["けど", "まで", "ので", "より"],
          answer: 2,
          pointIds: ["node-reason"],
          translation: "I have a headache, so I'm staying home from school today.",
          explain: "ので gives the reason for what follows."
        },
        {
          id: "p7-g8",
          say: "なつやすみはにほんでアルバイトをするつもりです。",
          sentence: "なつやすみは [日本|にほん]で アルバイトを する（　）です。",
          choices: ["たい", "ましょう", "でしょう", "つもり"],
          answer: 3,
          pointIds: ["tsumori"],
          translation: "I'm planning to work part-time in Japan over summer vacation.",
          explain: "Dictionary form + つもりです: plan to."
        },
        {
          id: "p7-g9",
          sentence: "この [店|みせ]の ラーメンは（　） おいしいですよ。",
          choices: ["ぜんぶ", "けっこう", "あまり", "たくさん"],
          answer: 1,
          pointIds: ["kekkou"],
          translation: "The ramen at this shop is pretty good.",
          explain: "けっこう means quite. あまり needs a negative, and ぜんぶ (all) and たくさん (a lot) don't say how good."
        }
      ],
      stars: [
        {
          id: "p7-s1",
          sentence: "[駅|えき]で バス ＿＿ ＿＿ ★ ＿＿ [行|い]きました。",
          pieces: ["に", "のって", "[学校|がっこう]", "へ"],
          pointIds: ["te-conjunction"],
          translation: "At the station I got on a bus and went to school.",
          explain: "The て-form links the two actions: バスにのって、[学校|がっこう]へ[行|い]きました."
        },
        {
          id: "p7-s2",
          sentence: "[私|わたし]は [毎週|まいしゅう] ＿＿ ★ ＿＿ ＿＿。",
          pieces: ["プール", "で", "およぎ", "ます"],
          pointIds: ["verb-nonpast"],
          translation: "I swim at the pool every week.",
          explain: "The non-past ます form says what you do regularly."
        },
        {
          id: "p7-s3",
          say: "私は父ににほんで買った時計をもらいました。",
          sentence: "[私|わたし]は [父|ちち]に ＿＿ ＿＿ ★ ＿＿ もらいました。",
          pieces: ["[日本|にほん]", "で", "[買|か]った", "[時計|とけい]を"],
          pointIds: ["morau"],
          translation: "I got a watch from my father that he bought in Japan.",
          explain: "[日本|にほん]で[買|か]った describes the watch, and the giver takes に with もらう."
        },
        {
          id: "p7-s4",
          sentence: "[友達|ともだち]が ＿＿ ★ ＿＿ ＿＿ [待|ま]ちます。",
          pieces: ["[来|く]る", "まで", "ここ", "で"],
          pointIds: ["made-verb"],
          translation: "I'll wait here until my friend comes.",
          explain: "Dictionary form + まで: until."
        }
      ],
      passage: {
        id: "p7-passage",
        intro: "アリさんは「[私|わたし]の かぞく」の ぶんしょうを [書|か]きました。",
        text: "[私|わたし]の かぞくは [父|ちち]と [母|はは]と [姉|あね]と [私|わたし]です。\n[父|ちち]は ぎんこういん〈1〉。とても やさしく〈2〉、おもしろい [人|ひと]です。\n[母|はは]は りょうりが じょうずです。[母|はは]が〈3〉 カレーは とても おいしいです。\n[姉|あね]は [大学生|だいがくせい]です。[日本語|にほんご]は じょうずです〈4〉、えいごは あまり じょうずじゃ ありません。",
        questions: [
          {
            id: "p7-q1",
            choices: ["です", "ます", "います", "あります"],
            answer: 0,
            pointIds: ["copula-desu"],
            explain: "A job is a noun, so it ends with です."
          },
          {
            id: "p7-q2",
            choices: ["で", "て", "と", "が"],
            answer: 1,
            pointIds: ["te-qualities"],
            explain: "An い-adjective links to the next one with くて: やさしくて."
          },
          {
            id: "p7-q3",
            choices: ["[作|つく]りましょう", "[作|つく]ります", "[作|つく]る", "[作|つく]って"],
            answer: 2,
            pointIds: ["ga-no-subject"],
            explain: "A plain verb describes the curry: the curry my mother makes, [母|はは]が[作|つく]るカレー."
          },
          {
            id: "p7-q4",
            choices: ["から", "ので", "まで", "けど"],
            answer: 3,
            pointIds: ["kedo"],
            explain: "Good at Japanese and not good at English are opposite facts, joined with けど."
          }
        ]
      }
    },
    {
      id: "paper-8",
      title: "Mock exam 8",
      gaps: [
        {
          id: "p8-g1",
          sentence: "Ａ「あの [人|ひと]は [先生|せんせい]です（　）。」\nＢ「いいえ、[学生|がくせい]です。」",
          choices: ["を", "か", "に", "で"],
          answer: 1,
          pointIds: ["question-ka"],
          translation: "A: Is that person a teacher? B: No, a student.",
          explain: "か at the end makes a question."
        },
        {
          id: "p8-g2",
          say: ["あれはなんですか。",null],
          sentence: "Ａ「（　）は [何|なん]ですか。」\nＢ「あれは [駅|えき]です。」",
          choices: ["これ", "それ", "どれ", "あれ"],
          answer: 3,
          pointIds: ["are"],
          translation: "A: What is that over there? B: That's the station.",
          explain: "B answers with あれ, so the building is far from both of them: A asks about あれ."
        },
        {
          id: "p8-g3",
          sentence: "[昨日|きのう]、デパートで [新|あたら]しい くつ（　） [買|か]いました。",
          choices: ["を", "が", "に", "で"],
          answer: 0,
          pointIds: ["object-wo"],
          translation: "Yesterday I bought new shoes at the department store.",
          explain: "What you buy is the object: を."
        },
        {
          id: "p8-g4",
          sentence: "ここは とても（　） [町|まち]です。",
          choices: ["[静|しず]か", "[静|しず]かの", "[静|しず]かな", "[静|しず]かい"],
          answer: 2,
          pointIds: ["na-before-noun"],
          translation: "This is a very quiet town.",
          explain: "A な-adjective takes な before a noun: [静|しず]かな[町|まち]."
        },
        {
          id: "p8-g5",
          sentence: "Ａ「[昨日|きのう]、[何|なに]を した？」\nＢ「[友達|ともだち]と こうえんで（　）。」",
          choices: ["あそびた", "あそんだ", "あそった", "あそいだ"],
          answer: 1,
          pointIds: ["godan-past"],
          translation: "A: What did you do yesterday? B: I hung out with friends in the park.",
          explain: "Verbs ending in ぶ take んだ: あそぶ, あそんだ."
        },
        {
          id: "p8-g6",
          sentence: "Ａ「ひるごはん、もう [食|た]べた？」\nＢ「ううん、まだ（　）。」",
          choices: ["[食|た]べた", "[食|た]べなかった", "[食|た]べて いない", "[食|た]べましょう"],
          answer: 2,
          pointIds: ["mada-teinai"],
          translation: "A: Have you had lunch yet? B: No, not yet.",
          explain: "まだ + て-form + いない: not yet."
        },
        {
          id: "p8-g7",
          sentence: "Ａ「（　） [昨日|きのう] パーティーに [来|こ]なかったんですか。」\nＢ「しごとが あったんです。」",
          choices: ["どう", "どうして", "どこ", "だれ"],
          answer: 1,
          pointIds: ["doushite"],
          translation: "A: Why didn't you come to the party yesterday? B: I had work.",
          explain: "B gives a reason, so A asked why: どうして."
        },
        {
          id: "p8-g8",
          sentence: "[田中|たなか]さんは [今日|きょう] いそがしい（　） [言|い]って いたよ。",
          choices: ["を", "で", "って", "が"],
          answer: 2,
          pointIds: ["tte-quotation"],
          translation: "Tanaka said they're busy today.",
          explain: "って is the casual と for passing on what someone said."
        },
        {
          id: "p8-g9",
          sentence: "この へやの [本|ほん]は [読|よ]んでも（　）です。",
          choices: ["ください", "いい", "ほしい", "ましょう"],
          answer: 1,
          pointIds: ["temo-ii-general"],
          translation: "You may read the books in this room.",
          explain: "て-form + も + いいです: you may."
        }
      ],
      stars: [
        {
          id: "p8-s1",
          sentence: "[家|いえ]に [帰|かえ]って、＿＿ ＿＿ ★ ＿＿ [食|た]べます。",
          pieces: ["[手|て]", "を", "あらって", "ごはんを"],
          pointIds: ["te-sequence"],
          translation: "I go home, wash my hands and eat.",
          explain: "The て-form lists actions in the order they happen."
        },
        {
          id: "p8-s2",
          sentence: "＿＿ ＿＿ ＿＿ ★ [行|い]きたいです。",
          pieces: ["うみ", "が", "ある", "[町|まち]に"],
          pointIds: ["ga-aru-modifier"],
          translation: "I want to go to a town by the sea.",
          explain: "うみがある describes the town: a town that has a sea."
        },
        {
          id: "p8-s3",
          sentence: "＿＿ ★ ＿＿ ＿＿ むずかしいです。",
          pieces: ["[日本語|にほんご]で", "[話|はな]す", "の", "は"],
          pointIds: ["no-nominaliser"],
          translation: "Speaking in Japanese is hard.",
          explain: "の turns the verb into a thing that can be the topic: [話|はな]すのは."
        },
        {
          id: "p8-s4",
          sentence: "Ａ「つかれましたね。すこし ＿＿ ＿＿ ★ ＿＿。」\nＢ「そうですね。」",
          pieces: ["あそこ", "で", "やすみ", "ましょう"],
          pointIds: ["mashou"],
          translation: "A: I'm tired. Let's take a short rest over there. B: Good idea.",
          explain: "ます-stem + ましょう suggests doing something together."
        }
      ],
      passage: {
        id: "p8-passage",
        intro: "エマさんは [友達|ともだち]の ミキさんに メッセージを [書|か]きました。",
        text: "ミキ、[元気|げんき]？\n[私|わたし]は [今|いま]、[新|あたら]しい [町|まち]に すんで いるよ。〈1〉 [町|まち]は [小|ちい]さいけど、とても きれい〈2〉。\n[昨日|きのう]、[駅|えき]の [近|ちか]くで〈3〉 パンやを みつけたよ。パンが [安|やす]くて おいしいんだ。\nミキも こんど あそびに [来|き]て〈4〉。",
        questions: [
          {
            id: "p8-q1",
            choices: ["これ", "ここ", "この", "どれ"],
            answer: 2,
            pointIds: ["kono"],
            explain: "Before a noun, this is この: この[町|まち], this town."
          },
          {
            id: "p8-q2",
            choices: ["のよ", "いよ", "なよ", "だよ"],
            answer: 3,
            pointIds: ["copula-da"],
            explain: "In casual speech a な-adjective ends with だ: きれいだよ."
          },
          {
            id: "p8-q3",
            choices: ["おいしいな", "おいしい", "おいしく", "おいしくて"],
            answer: 1,
            pointIds: ["i-adjective"],
            explain: "An い-adjective goes before a noun as it is: おいしいパンや."
          },
          {
            id: "p8-q4",
            choices: ["か", "ね", "を", "が"],
            answer: 1,
            pointIds: ["ending-ne"],
            explain: "て-form + ね is a friendly request: come and visit, okay?"
          }
        ]
      }
    },
    // ---- By unit -------------------------------------------------------------
    // Papers that test a few units at a time, using only the grammar and the
    // kanji those units (and the ones before) teach.
    {
      id: "exam-1",
      title: "Exam 1",
      group: "unit",
      covers: "Units 1 and 2",
      gaps: [
        {
          id: "e1-g1",
          sentence: "[私|わたし]（　） [学生|がくせい]です。",
          choices: ["は", "を", "へ", "で"],
          answer: 0,
          pointIds: ["topic-wa"],
          translation: "I am a student.",
          explain: "The topic takes は: [私|わたし]は."
        },
        {
          id: "e1-g2",
          sentence: "これは [田中|たなか]さん（　） [傘|かさ]です。",
          choices: ["が", "の", "を", "へ"],
          answer: 1,
          pointIds: ["no-possession"],
          translation: "This is Tanaka's umbrella.",
          explain: "Whose umbrella: [田中|たなか]さんの[傘|かさ]."
        },
        {
          id: "e1-g3",
          sentence: "Ａ「あの [人|ひと]は [先生|せんせい]ですか。」\nＢ「いいえ、[先生|せんせい]（　）。」",
          choices: ["です", "ですか", "じゃありません", "ですね"],
          answer: 2,
          pointIds: ["copula-negative"],
          translation: "A: Is that person a teacher? B: No, they aren't a teacher.",
          explain: "After いいえ, the answer is negative: じゃありません."
        },
        {
          id: "e1-g4",
          sentence: "[田中|たなか]さんは [学生|がくせい]です。マリアさん（　） [学生|がくせい]です。",
          choices: ["を", "へ", "で", "も"],
          answer: 3,
          pointIds: ["particle-mo"],
          translation: "Tanaka is a student. Maria is a student too.",
          explain: "The same is true of a second person: も, too."
        },
        {
          id: "e1-g5",
          sentence: "Ａ「[駅|えき]は（　）ですか。」\nＢ「あそこです。」",
          choices: ["どこ", "だれ", "どれ", "どの"],
          answer: 0,
          pointIds: ["doko"],
          translation: "A: Where is the station? B: It's over there.",
          explain: "あそこ answers a question about a place: どこ."
        },
        {
          id: "e1-g6",
          sentence: "Ａ「この [本|ほん]は（　）の ですか。」\nＢ「[私|わたし]のです。」",
          choices: ["どこ", "だれ", "どれ", "[何|なん]"],
          answer: 1,
          pointIds: ["dare"],
          translation: "A: Whose book is this? B: It's mine.",
          explain: "Whose is だれの; the answer [私|わたし]の names a person."
        },
        {
          id: "e1-g7",
          say: ["それはなんですか。",null],
          sentence: "Ａ「それは（　）ですか。」\nＢ「[日本語|にほんご]の [本|ほん]です。」",
          choices: ["だれ", "どこ", "[何|なん]", "どの"],
          answer: 2,
          pointIds: ["question-ka"],
          translation: "A: What is that? B: It's a Japanese book.",
          explain: "The answer names a thing, so the question asks what: [何|なん]ですか."
        },
        {
          id: "e1-g8",
          sentence: "Ａ「[今日|きょう]は [日曜日|にちようび]ですね。」\nＢ「ええ、そうです（　）。」",
          choices: ["が", "へ", "を", "ね"],
          answer: 3,
          pointIds: ["ending-ne"],
          translation: "A: Today is Sunday, isn't it? B: Yes, it is.",
          explain: "Agreeing with someone: そうですね."
        },
        {
          id: "e1-g9",
          sentence: "Ａ「[田中|たなか]さんの [傘|かさ]は（　）ですか。」\nＢ「それです。」",
          choices: ["どれ", "どの", "どこ", "だれ"],
          answer: 0,
          pointIds: ["dore"],
          translation: "A: Which one is Tanaka's umbrella? B: That one.",
          explain: "それ points at a thing, so the question is どれ, which one. どの needs a noun after it."
        }
      ],
      stars: [
        {
          id: "e1-s1",
          sentence: "あれは ＿＿ ＿＿ ★ ＿＿ ありません。",
          pieces: ["[田中|たなか]さん", "の", "[傘|かさ]", "じゃ"],
          pointIds: ["copula-negative"],
          translation: "That isn't Tanaka's umbrella.",
          explain: "[田中|たなか]さんの[傘|かさ] is one noun phrase, then じゃありません."
        },
        {
          id: "e1-s2",
          say: ["あのたてものはなんですか。",null],
          sentence: "Ａ「＿＿ ＿＿ ★ ＿＿か。」\nＢ「[図書館|としょかん]です。」",
          pieces: ["あの", "たてもの", "は", "[何|なん]です"],
          pointIds: ["ano"],
          translation: "A: What is that building? B: It's the library.",
          explain: "あの goes right before its noun: あのたてものは[何|なん]ですか."
        },
        {
          id: "e1-s3",
          say: "私はにほんじんじゃありませんよ。",
          sentence: "[私|わたし]は ＿＿ ＿＿ ★ ＿＿。",
          pieces: ["[日本人|にほんじん]", "じゃ", "ありません", "よ"],
          pointIds: ["ending-yo"],
          translation: "I'm not Japanese, you know.",
          explain: "[日本人|にほんじん]じゃありません, then よ at the very end."
        },
        {
          id: "e1-s4",
          sentence: "[田中|たなか]さんも ＿＿ ＿＿ ★ ＿＿か。",
          pieces: ["[日本語|にほんご]", "の", "[先生|せんせい]", "です"],
          pointIds: ["particle-mo"],
          translation: "Is Tanaka a Japanese teacher too?",
          explain: "[日本語|にほんご]の[先生|せんせい] is one noun phrase, then ですか."
        }
      ],
      passage: {
        id: "e1-passage",
        say: [null,null,"田中さんは私の先生です。田中さんはにほんじんです。",null],
        intro: "マリアさんの じこしょうかいです。",
        text: "はじめまして。マリアです。[私|わたし]〈1〉 [学生|がくせい]です。[日本語|にほんご]の [学生|がくせい]です。\nこれは [私|わたし]の [本|ほん]です。[田中|たなか]さんの [本|ほん]〈2〉 ありません。\n[田中|たなか]さんは [私|わたし]の [先生|せんせい]です。[田中|たなか]さん〈3〉 [日本人|にほんじん]です。\n[田中|たなか]さんの [傘|かさ]は あれです。[私|わたし]の [傘|かさ]は〈4〉。",
        questions: [
          {
            id: "e1-q1",
            choices: ["は", "を", "へ", "で"],
            answer: 0,
            pointIds: ["topic-wa"],
            explain: "Maria is the topic: [私|わたし]は[学生|がくせい]です."
          },
          {
            id: "e1-q2",
            choices: ["じゃ", "を", "へ", "か"],
            answer: 0,
            pointIds: ["copula-negative"],
            explain: "It is Maria's book, not Tanaka's: [田中|たなか]さんの[本|ほん]じゃありません."
          },
          {
            id: "e1-q3",
            choices: ["も", "は", "の", "を"],
            answer: 1,
            pointIds: ["topic-wa"],
            explain: "Nobody earlier in the text is called Japanese, so も (too) has nothing to add to: [田中|たなか]さんは[日本人|にほんじん]です."
          },
          {
            id: "e1-q4",
            choices: ["この", "ここの", "これの", "ここです"],
            answer: 3,
            pointIds: ["koko"],
            explain: "Where Maria's umbrella is: ここです, here. この and ここの need a noun after them."
          }
        ]
      }
    },
    {
      id: "exam-2",
      title: "Exam 2",
      group: "unit",
      covers: "Units 3 and 4",
      gaps: [
        {
          id: "e2-g1",
          sentence: "[毎日|まいにち] [電車|でんしゃ]（　） [学校|がっこう]へ いきます。",
          choices: ["で", "に", "を", "が"],
          answer: 0,
          pointIds: ["de-means"],
          translation: "I go to school by train every day.",
          explain: "The way you travel takes で: [電車|でんしゃ]で."
        },
        {
          id: "e2-g2",
          sentence: "[日曜日|にちようび]に えいがを（　） いきます。",
          choices: ["[見|み]る", "[見|み]に", "[見|み]ます", "[見|み]を"],
          answer: 1,
          pointIds: ["stem-ni-iku"],
          translation: "On Sunday I'm going to see a movie.",
          explain: "Going somewhere to do something: ます-stem + に + いきます, [見|み]にいきます."
        },
        {
          id: "e2-g3",
          sentence: "Ａ「いっしょに ひるごはんを [食|た]べ（　）。」\nＢ「ええ、[食|た]べましょう。」",
          choices: ["ません", "ませんか", "ました", "でした"],
          answer: 1,
          pointIds: ["masen-ka"],
          translation: "A: Would you like to have lunch together? B: Yes, let's.",
          explain: "B accepts with ましょう, so A invited: [食|た]べませんか."
        },
        {
          id: "e2-g4",
          sentence: "つくえの [上|うえ]（　） [本|ほん]が あります。",
          choices: ["を", "で", "に", "へ"],
          answer: 2,
          pointIds: ["ga-aru"],
          translation: "There is a book on the desk.",
          explain: "Where something is takes に: [上|うえ]に[本|ほん]があります."
        },
        {
          id: "e2-g5",
          sentence: "きょうしつに [先生|せんせい]が（　）。",
          choices: ["あります", "います", "いるます", "です"],
          answer: 1,
          pointIds: ["ga-iru"],
          translation: "The teacher is in the classroom.",
          explain: "For a person, the verb is います."
        },
        {
          id: "e2-g6",
          sentence: "Ａ「[何|なん][時|じ]（　） [学校|がっこう]へ いきますか。」\nＢ「８[時|じ]です。」",
          choices: ["で", "を", "が", "に"],
          answer: 3,
          pointIds: ["ni-core"],
          translation: "A: What time do you go to school? B: At eight.",
          explain: "A clock time takes に: [何時|なんじ]に."
        },
        {
          id: "e2-g7",
          sentence: "[駅|えき]の [前|まえ]（　） [友達|ともだち]を [待|ま]ちます。",
          choices: ["で", "に", "を", "が"],
          answer: 0,
          pointIds: ["de-location"],
          translation: "I wait for my friend in front of the station.",
          explain: "The place where you do something, like waiting, takes で."
        },
        {
          id: "e2-g8",
          sentence: "Ａ「その かばん、[私|わたし]が もち（　）。」\nＢ「ありがとうございます。」",
          choices: ["ましょうか", "ませんか", "ましたか", "ないか"],
          answer: 0,
          pointIds: ["mashou-ka"],
          translation: "A: Shall I carry that bag? B: Thank you.",
          explain: "Offering to do something yourself: ましょうか, shall I?"
        },
        {
          id: "e2-g9",
          sentence: "Ａ「[毎日|まいにち] [何|なに]（　） [飲|の]みますか。」\nＢ「コーヒーです。」",
          choices: ["が", "に", "を", "へ"],
          answer: 2,
          pointIds: ["object-wo"],
          translation: "A: What do you drink every day? B: Coffee.",
          explain: "What you drink is the object: [何|なに]を[飲|の]みますか."
        }
      ],
      stars: [
        {
          id: "e2-s1",
          sentence: "Ａ「いっしょに ＿＿ ＿＿ ★ ＿＿か。」\nＢ「いいですね。」",
          pieces: ["えいがを", "[見|み]", "に", "いきません"],
          pointIds: ["stem-ni-iku"],
          translation: "A: Would you like to go and see a movie together? B: Sounds good.",
          explain: "えいがを[見|み]に + いきませんか: an invitation to go and do something."
        },
        {
          id: "e2-s2",
          sentence: "つくえの ＿＿ ＿＿ ★ ＿＿ あります。",
          pieces: ["[上|うえ]", "に", "[日本語|にほんご]の", "[本|ほん]が"],
          pointIds: ["ga-aru"],
          translation: "There is a Japanese book on the desk.",
          explain: "Place + に, then the thing + が, then あります."
        },
        {
          id: "e2-s3",
          sentence: "Ａ「ぎんこうは どこですか。」\nＢ「＿＿ ★ ＿＿ ＿＿よ。」",
          pieces: ["[駅|えき]の", "[隣|となり]", "に", "あります"],
          pointIds: ["ga-aru"],
          translation: "A: Where is the bank? B: It's next to the station.",
          explain: "Place の + position word + に + あります: [駅|えき]の[隣|となり]にあります."
        },
        {
          id: "e2-s4",
          sentence: "[駅|えき]の ＿＿ ＿＿ ★ ＿＿ います。",
          pieces: ["[前|まえ]", "に", "[友達|ともだち]", "が"],
          pointIds: ["ga-iru"],
          translation: "My friend is in front of the station.",
          explain: "[駅|えき]の[前|まえ]に, then the person + が, then います."
        }
      ],
      passage: {
        id: "e2-passage",
        intro: "ケンさんの [毎日|まいにち]の ぶんしょうです。",
        text: "[私|わたし]は [毎日|まいにち] ７[時|じ]〈1〉 おきます。あさごはんは パンです。それから、[電車|でんしゃ]で [学校|がっこう]へ いきます。\n[学校|がっこう]の [近|ちか]く〈2〉 [図書館|としょかん]が あります。ひるやすみに [図書館|としょかん]で [本|ほん]を〈3〉。\n[日曜日|にちようび]は [学校|がっこう]〈4〉 ありません。",
        questions: [
          {
            id: "e2-q1",
            choices: ["で", "を", "に", "へ"],
            answer: 2,
            pointIds: ["ni-core"],
            explain: "A clock time takes に: ７[時|じ]におきます."
          },
          {
            id: "e2-q2",
            choices: ["で", "に", "を", "が"],
            answer: 1,
            pointIds: ["ga-aru"],
            explain: "Where something is, with あります, takes に: [近|ちか]くに[図書館|としょかん]があります."
          },
          {
            id: "e2-q3",
            choices: ["[読|よ]みます", "[読|よ]みに", "[読|よ]んで", "[読|よ]みを"],
            answer: 0,
            pointIds: ["polite-masu"],
            explain: "The sentence ends with a polite verb, like the rest of the text: [読|よ]みます."
          },
          {
            id: "e2-q4",
            choices: ["を", "へ", "が", "と"],
            answer: 2,
            pointIds: ["ga-aru"],
            explain: "There is no school on Sunday: [学校|がっこう]がありません. The thing that exists or not takes が."
          }
        ]
      }
    },
    {
      id: "exam-3",
      title: "Exam 3",
      group: "unit",
      covers: "Units 5 and 6",
      gaps: [
        {
          id: "e3-g1",
          sentence: "きのうは [日曜日|にちようび]（　）。",
          choices: ["です", "でした", "でしたか", "じゃないです"],
          answer: 1,
          pointIds: ["copula-past"],
          translation: "Yesterday was Sunday.",
          explain: "きのう needs the past: でした."
        },
        {
          id: "e3-g2",
          sentence: "[友達|ともだち]（　） いっしょに えいがを [見|み]ました。",
          choices: ["に", "で", "を", "と"],
          answer: 3,
          pointIds: ["to-with"],
          translation: "I watched a movie together with my friend.",
          explain: "Who you do something with takes と: [友達|ともだち]といっしょに."
        },
        {
          id: "e3-g3",
          sentence: "[駅|えき]から [学校|がっこう]まで ２[時間|じかん]（　） かかります。",
          choices: ["や", "くらい", "に", "を"],
          answer: 1,
          pointIds: ["kurai"],
          translation: "It takes about two hours from the station to school.",
          explain: "An approximate amount: ２[時間|じかん]くらい, about two hours."
        },
        {
          id: "e3-g4",
          sentence: "[私|わたし]は [毎日|まいにち] ５[時|じ]（　） [学校|がっこう]で べんきょうします。",
          choices: ["を", "が", "まで", "へ"],
          answer: 2,
          pointIds: ["made-noun"],
          translation: "I study at school until five every day.",
          explain: "Until a time: ５[時|じ]まで."
        },
        {
          id: "e3-g5",
          sentence: "ひるごはんは パン（　） [食|た]べました。ほかの ものは [食|た]べませんでした。",
          choices: ["も", "や", "か", "だけ"],
          answer: 3,
          pointIds: ["dake"],
          translation: "For lunch I only ate bread. I didn't eat anything else.",
          explain: "Nothing else was eaten, so: パンだけ, only bread."
        },
        {
          id: "e3-g6",
          sentence: "きのうの テストは とても（　）。",
          choices: ["むずかしかったです", "むずかしいでした", "むずかしくです", "むずかしかったでした"],
          answer: 0,
          pointIds: ["i-past"],
          translation: "Yesterday's test was very difficult.",
          explain: "An い-adjective's past: drop い, add かったです."
        },
        {
          id: "e3-g7",
          sentence: "この まちは あまり（　）。",
          choices: ["しずかです", "しずかくないです", "しずかじゃないです", "しずかないです"],
          answer: 2,
          pointIds: ["copula-negative"],
          translation: "This town isn't very quiet.",
          explain: "あまり needs a negative, and しずか is a な-adjective: しずかじゃないです."
        },
        {
          id: "e3-g8",
          sentence: "[山田|やまだ]さんは（　） [人|ひと]です。",
          choices: ["しんせつ", "しんせつな", "しんせつの", "しんせつい"],
          answer: 1,
          pointIds: ["na-before-noun"],
          translation: "Yamada is a kind person.",
          explain: "A な-adjective takes な before a noun: しんせつな[人|ひと]."
        },
        {
          id: "e3-g9",
          sentence: "[私|わたし]は [青|あお]い いろ（　） すきです。",
          choices: ["を", "で", "に", "が"],
          answer: 3,
          pointIds: ["suki"],
          translation: "I like the color blue.",
          explain: "What you like takes が: いろがすきです."
        }
      ],
      stars: [
        {
          id: "e3-s1",
          sentence: "きのうの テストは ＿＿ ＿＿ ★ ＿＿。",
          pieces: ["あまり", "むずかしく", "ありません", "でした"],
          pointIds: ["i-negative-past"],
          translation: "Yesterday's test wasn't very difficult.",
          explain: "あまり + むずかしくありませんでした: not very, in the past."
        },
        {
          id: "e3-s2",
          sentence: "[山田|やまだ]さんは ＿＿ ＿＿ ★ ＿＿ です。",
          pieces: ["とても", "きれい", "な", "[人|ひと]"],
          pointIds: ["na-before-noun"],
          translation: "Yamada is a very pretty person.",
          explain: "とても + きれいな + [人|ひと]: a な-adjective takes な before its noun."
        },
        {
          id: "e3-s3",
          sentence: "[駅|えき]から [学校|がっこう]まで ＿＿ ＿＿ ★ ＿＿。",
          pieces: ["１", "[時間|じかん]", "くらい", "かかります"],
          pointIds: ["kurai"],
          translation: "It takes about an hour from the station to school.",
          explain: "１[時間|じかん] + くらい + かかります: about an hour."
        },
        {
          id: "e3-s4",
          sentence: "きのうの パーティーは ＿＿ ＿＿ ★ ＿＿。",
          pieces: ["とても", "たのしかった", "です", "よ"],
          pointIds: ["i-past"],
          translation: "Yesterday's party was a lot of fun.",
          explain: "とても + たのしかったです, with よ at the very end."
        }
      ],
      passage: {
        id: "e3-passage",
        intro: "ユイさんの [日曜日|にちようび]の ぶんしょうです。",
        text: "[日曜日|にちようび]に [友達|ともだち]〈1〉 [山|やま]へ [行|い]きました。[電車|でんしゃ]で ２[時間|じかん]〈2〉 かかりました。\n[山|やま]の [上|うえ]は とても〈3〉。[山|やま]の [上|うえ]で ひるごはんを [食|た]べました。\nかえりの [電車|でんしゃ]には [人|ひと]が〈4〉 いました。",
        questions: [
          {
            id: "e3-q1",
            choices: ["を", "と", "で", "へ"],
            answer: 1,
            pointIds: ["to-with"],
            explain: "Who Yui went with takes と: [友達|ともだち]と[山|やま]へ[行|い]きました."
          },
          {
            id: "e3-q2",
            choices: ["くらい", "や", "から", "を"],
            answer: 0,
            pointIds: ["kurai"],
            explain: "An approximate time: ２[時間|じかん]くらいかかりました."
          },
          {
            id: "e3-q3",
            choices: ["しずかでした", "しずかかったです", "しずかくなかったです", "しずかだかったです"],
            answer: 0,
            pointIds: ["copula-past"],
            explain: "しずか is a な-adjective, so its past is しずかでした."
          },
          {
            id: "e3-q4",
            choices: ["あまり", "たくさんの", "すこしの", "たくさん"],
            answer: 3,
            pointIds: ["takusan"],
            explain: "Before a verb, たくさん takes no の: [人|ひと]がたくさんいました. あまり needs a negative."
          }
        ]
      }
    },
    {
      id: "exam-4",
      title: "Exam 4",
      group: "unit",
      covers: "Units 7 and 8",
      gaps: [
        {
          id: "e4-g1",
          sentence: "うちに [帰|かえ]って、シャワーを（　）、ねます。",
          choices: ["あびて", "あびる", "あびた", "あびます"],
          answer: 0,
          pointIds: ["te-sequence"],
          translation: "I go home, take a shower and go to bed.",
          explain: "Actions in a row are joined with the て-form: あびて、ねます."
        },
        {
          id: "e4-g2",
          sentence: "すみません、ちょっと（　） ください。",
          choices: ["[待|ま]ち", "[待|ま]って", "[待|ま]つ", "[待|ま]った"],
          answer: 1,
          pointIds: ["te-kudasai"],
          translation: "Excuse me, please wait a moment.",
          explain: "A polite request is the て-form + ください: [待|ま]ってください."
        },
        {
          id: "e4-g3",
          sentence: "ここで しゃしんを とっても（　）か。",
          choices: ["いけません", "ください", "いいです", "なりません"],
          answer: 2,
          pointIds: ["temo-ii-verb"],
          translation: "May I take photos here?",
          explain: "Asking permission: て-form + もいいですか."
        },
        {
          id: "e4-g4",
          sentence: "この へやに [入|はい]っては（　）。",
          choices: ["いいです", "ください", "あります", "いけません"],
          answer: 3,
          pointIds: ["tewa-ikenai"],
          translation: "You must not go into this room.",
          explain: "て-form + は + いけません: must not."
        },
        {
          id: "e4-g5",
          sentence: "しゅくだいを して（　）、テレビを [見|み]ます。",
          choices: ["から", "まで", "ので", "が"],
          answer: 0,
          pointIds: ["te-kara"],
          translation: "I'll watch TV after I do my homework.",
          explain: "て-form + から: after doing."
        },
        {
          id: "e4-g6",
          sentence: "Ａ「[田中|たなか]さんは どこですか。」\nＢ「あそこで [本|ほん]を（　）よ。」",
          choices: ["[読|よ]みましょう", "[読|よ]んでいます", "[読|よ]んでください", "[読|よ]みませんか"],
          answer: 1,
          pointIds: ["teiru-progress"],
          translation: "A: Where is Tanaka? B: Over there, reading a book.",
          explain: "B says what Tanaka is doing right now: [読|よ]んでいます."
        },
        {
          id: "e4-g7",
          sentence: "ちちは [学校|がっこう]で [日本語|にほんご]を おしえて（　）。",
          choices: ["あります", "ください", "います", "から"],
          answer: 2,
          pointIds: ["teiru-habit"],
          translation: "My father teaches Japanese at a school.",
          explain: "A job or something done regularly: おしえています."
        },
        {
          id: "e4-g8",
          sentence: "ドアが あいて（　）。",
          choices: ["ください", "あります", "から", "います"],
          answer: 3,
          pointIds: ["teiru-state"],
          translation: "The door is open.",
          explain: "The state after a change: あいています, it is open."
        },
        {
          id: "e4-g9",
          sentence: "Ａ「だれ（　） きましたか。」\nＢ「[田中|たなか]さんです。」",
          choices: ["が", "は", "を", "で"],
          answer: 0,
          pointIds: ["subject-ga"],
          translation: "A: Who came? B: Tanaka did.",
          explain: "A question word as the subject takes が: だれがきましたか."
        }
      ],
      stars: [
        {
          id: "e4-s1",
          sentence: "すみません、＿＿ ＿＿ ★ ＿＿。",
          pieces: ["ここ", "に", "[座|すわ]って", "ください"],
          pointIds: ["te-kudasai"],
          translation: "Excuse me, please sit here.",
          explain: "ここに + [座|すわ]ってください: the place, then the request."
        },
        {
          id: "e4-s2",
          sentence: "この ＿＿ ＿＿ ★ ＿＿ いけません。",
          pieces: ["へやで", "[食|た]べ", "て", "は"],
          pointIds: ["tewa-ikenai"],
          translation: "You must not eat in this room.",
          explain: "へやで + [食|た]べてはいけません: must not eat there."
        },
        {
          id: "e4-s3",
          sentence: "ばんごはんを ＿＿ ＿＿ ★ ＿＿ [見|み]ます。",
          pieces: ["[食|た]べて", "から", "テレビ", "を"],
          pointIds: ["te-kara"],
          translation: "I watch TV after I eat dinner.",
          explain: "[食|た]べてから comes first, then テレビを before [見|み]ます."
        },
        {
          id: "e4-s4",
          sentence: "あの [人|ひと]は ＿＿ ＿＿ ★ ＿＿。",
          pieces: ["[白|しろ]い", "シャツを", "きて", "います"],
          pointIds: ["teiru-state"],
          translation: "That person is wearing a white shirt.",
          explain: "[白|しろ]いシャツを + きています: what someone has on uses ている."
        }
      ],
      passage: {
        id: "e4-passage",
        intro: "サラさんの [日曜日|にちようび]の ぶんしょうです。",
        text: "[日曜日|にちようび]は ８[時|じ]に おきて、あさごはんを〈1〉、こうえんへ [行|い]きました。こうえんでは こどもたちが〈2〉。\nそれから [友達|ともだち]に [電話|でんわ]を〈3〉、いっしょに ひるごはんを [食|た]べました。\nうちに [帰|かえ]って〈4〉、すぐ ねました。",
        questions: [
          {
            id: "e4-q1",
            choices: ["[食|た]べて", "[食|た]べる", "[食|た]べた", "[食|た]べます"],
            answer: 0,
            pointIds: ["te-sequence"],
            explain: "One action after another, joined with the て-form: [食|た]べて、[行|い]きました."
          },
          {
            id: "e4-q2",
            choices: ["あそびましょう", "あそんでいました", "あそんでください", "あそびませんか"],
            answer: 1,
            pointIds: ["teiru-progress"],
            explain: "What the children were doing when Sara was there: あそんでいました."
          },
          {
            id: "e4-q3",
            choices: ["かける", "かけた", "かけて", "かけます"],
            answer: 2,
            pointIds: ["te-sequence"],
            explain: "First a phone call, then lunch together: one action after another, linked with かけて."
          },
          {
            id: "e4-q4",
            choices: ["を", "まで", "が", "から"],
            answer: 3,
            pointIds: ["te-kara"],
            explain: "After getting home: [帰|かえ]ってから、すぐねました."
          }
        ]
      }
    },
    {
      id: "exam-5",
      title: "Exam 5",
      group: "unit",
      covers: "Units 9 and 10",
      gaps: [
        {
          id: "e5-g1",
          sentence: "あした [雨|あめ]が ふる（　） [思|おも]います。",
          choices: ["を", "と", "が", "に"],
          answer: 1,
          pointIds: ["to-quotation"],
          translation: "I think it will rain tomorrow.",
          explain: "What you think is a plain sentence + と: ふると[思|おも]います."
        },
        {
          id: "e5-g2",
          sentence: "ここで しゃしんを とら（　） ください。",
          choices: ["なくて", "ない", "ないで", "なかった"],
          answer: 2,
          pointIds: ["naide-kudasai"],
          translation: "Please don't take photos here.",
          explain: "Asking someone not to do something: ない-form + でください."
        },
        {
          id: "e5-g3",
          sentence: "[私|わたし]は すしを [食|た]べた（　）が あります。",
          choices: ["もの", "ところ", "の", "こと"],
          answer: 3,
          pointIds: ["ta-koto-ga-aru"],
          translation: "I have eaten sushi before.",
          explain: "た-form + ことがあります: have done it before."
        },
        {
          id: "e5-g4",
          sentence: "Ａ「[宿題|しゅくだい]、もう した？」\nＢ「ううん、まだ（　）。」",
          choices: ["していない", "しませんでした", "した", "しなかった"],
          answer: 0,
          pointIds: ["mada-teinai"],
          translation: "A: Have you done your homework yet? B: No, not yet.",
          explain: "Not yet: まだ + ていない."
        },
        {
          id: "e5-g5",
          sentence: "Ａ「よく [本|ほん]を [読|よ]む？」\nＢ「うん、[毎日|まいにち]（　）よ。」",
          choices: ["[読|よ]みる", "[読|よ]む", "[読|よ]まる", "[読|よ]むだ"],
          answer: 1,
          pointIds: ["godan-dictionary"],
          translation: "A: Do you read much? B: Yeah, every day.",
          explain: "Casually, the dictionary form replaces ます. For an う-verb, the い-sound becomes the う-sound: [読|よ]みます → [読|よ]む. Verbs take no だ."
        },
        {
          id: "e5-g6",
          sentence: "Ａ「あした、[何|なに]を する？」\nＢ「[友達|ともだち]と えいがを（　）。」",
          choices: ["[見|み]う", "[見|み]るます", "[見|み]る", "[見|み]らる"],
          answer: 2,
          pointIds: ["ichidan-dictionary"],
          translation: "A: What are you doing tomorrow? B: I'm seeing a movie with a friend.",
          explain: "Casually, the dictionary form replaces ます. For a る-verb, add る to the stem: [見|み]ます → [見|み]る."
        },
        {
          id: "e5-g7",
          sentence: "Ａ「あした ひま？」\nＢ「うん、ひま（　）よ。」",
          choices: ["な", "の", "に", "だ"],
          answer: 3,
          pointIds: ["copula-da"],
          translation: "A: Are you free tomorrow? B: Yeah, I'm free.",
          explain: "In casual speech です becomes だ: ひまだよ."
        },
        {
          id: "e5-g8",
          sentence: "[昨日|きのう] [友達|ともだち]に（　）。",
          choices: ["[会|あ]った", "[会|あ]う", "[会|あ]わない", "[会|あ]って"],
          answer: 0,
          pointIds: ["godan-past"],
          translation: "I met a friend yesterday.",
          explain: "[昨日|きのう] needs the past: [会|あ]う becomes [会|あ]った."
        },
        {
          id: "e5-g9",
          sentence: "Ａ「コーヒー、[飲|の]む？」\nＢ「ううん、[飲|の]（　）。」",
          choices: ["みない", "まない", "むない", "まった"],
          answer: 1,
          pointIds: ["godan-negative"],
          translation: "A: Want some coffee? B: No, I won't have any.",
          explain: "An う-verb's ない-form moves む to ま: [飲|の]まない."
        }
      ],
      stars: [
        {
          id: "e5-s1",
          say: "きょうはいいてんきだなあ。",
          sentence: "[今日|きょう]は ＿＿ ＿＿ ★ ＿＿。",
          pieces: ["いい", "てんき", "だ", "なあ"],
          pointIds: ["naa"],
          translation: "What lovely weather today.",
          explain: "なあ voices a feeling. A noun takes だ before it: いいてんきだなあ."
        },
        {
          id: "e5-s2",
          say: "きのう、えきへいったとき、ともだちにあいました。",
          sentence: "[昨日|きのう]、＿＿ ＿＿ ★ ＿＿、[友達|ともだち]に [会|あ]いました。",
          pieces: ["[駅|えき]", "へ", "[行|い]った", "とき"],
          pointIds: ["toki"],
          translation: "Yesterday, when I went to the station, I ran into a friend.",
          explain: "Plain past + とき: when I went (and was there). とき follows a plain verb directly."
        },
        {
          id: "e5-s3",
          sentence: "[日曜日|にちようび]は [本|ほん]を ＿＿ ＿＿ ★ ＿＿ しました。",
          pieces: ["[読|よ]んだり", "テレビ", "を", "[見|み]たり"],
          pointIds: ["tari-tari"],
          translation: "On Sunday I did things like read books and watch TV.",
          explain: "[本|ほん]を[読|よ]んだり + テレビを[見|み]たり + しました."
        },
        {
          id: "e5-s4",
          sentence: "ここに ＿＿ ＿＿ ★ ＿＿ ください。",
          pieces: ["じてんしゃ", "を", "とめない", "で"],
          pointIds: ["naide-kudasai"],
          translation: "Please don't park your bicycle here.",
          explain: "じてんしゃを + とめないでください."
        }
      ],
      passage: {
        id: "e5-passage",
        intro: "ケンさんの にっきです。",
        text: "きょうは [友達|ともだち]と えいがを [見|み]た。おもしろかった〈1〉 [思|おも]う。\nえいがの あと、カフェで コーヒーを [飲|の]んだり、[話|はな]したり〈2〉。\n[友達|ともだち]は「あしたも [来|く]る？」と [言|い]った。でも、[宿題|しゅくだい]が まだ〈3〉。あしたは〈4〉。",
        questions: [
          {
            id: "e5-q1",
            choices: ["を", "と", "が", "に"],
            answer: 1,
            pointIds: ["to-quotation"],
            explain: "What Ken thinks: おもしろかったと[思|おも]う."
          },
          {
            id: "e5-q2",
            choices: ["した", "する", "して", "しない"],
            answer: 0,
            pointIds: ["tari-tari"],
            explain: "〜たり〜たり ends with する, and the diary is in the past: したりした."
          },
          {
            id: "e5-q3",
            choices: ["おわった", "おわっていない", "おわる", "おわって"],
            answer: 1,
            pointIds: ["mada-teinai"],
            explain: "まだ with a negative, for something not finished yet: まだおわっていない."
          },
          {
            id: "e5-q4",
            choices: ["[行|い]った", "[行|い]って", "[行|い]かなかった", "[行|い]かない"],
            answer: 3,
            pointIds: ["godan-negative"],
            explain: "The homework isn't done, so Ken won't go tomorrow: [行|い]かない."
          }
        ]
      }
    },
    {
      id: "exam-6",
      title: "Exam 6",
      group: "unit",
      covers: "Units 11 and 12",
      gaps: [
        {
          id: "e6-g1",
          sentence: "この [車|くるま]は あの [車|くるま]（　） [新|あたら]しくないです。",
          choices: ["から", "より", "ほど", "まで"],
          answer: 2,
          pointIds: ["hodo"],
          translation: "This car isn't as new as that one.",
          explain: "A は B ほど + a negative: A isn't as … as B. より with a negative would say \"not newer than\"."
        },
        {
          id: "e6-g2",
          sentence: "くだものの [中|なか]で りんごが（　） [好|す]きです。",
          choices: ["より", "ほう", "[一番|いちばん]", "もっと"],
          answer: 2,
          pointIds: ["naka-de-ichiban"],
          translation: "Of all fruit, I like apples best.",
          explain: "Out of a group: 〜の[中|なか]で + [一番|いちばん], the most."
        },
        {
          id: "e6-g3",
          sentence: "Ａ「[寒|さむ]く（　）ね。」\nＢ「ええ、もう ふゆですね。」",
          choices: ["いました", "ありました", "しました", "なりました"],
          answer: 3,
          pointIds: ["naru"],
          translation: "A: It's gotten cold, hasn't it? B: Yes, it's winter already.",
          explain: "A change in the weather: い-adjective + く + なりました."
        },
        {
          id: "e6-g4",
          sentence: "[私|わたし]は [新|あたら]しい くつ（　） ほしいです。",
          choices: ["が", "に", "で", "へ"],
          answer: 0,
          pointIds: ["hoshii"],
          translation: "I want new shoes.",
          explain: "ほしい is an adjective, so the thing you want takes が."
        },
        {
          id: "e6-g5",
          say: "なつやすみににほんへ行きたいです。",
          sentence: "なつやすみに [日本|にほん]へ [行|い]き（　）です。",
          choices: ["たく", "たい", "て", "ない"],
          answer: 1,
          pointIds: ["tai"],
          translation: "I want to go to Japan during summer vacation.",
          explain: "Wanting to do something: ます-stem + たいです."
        },
        {
          id: "e6-g6",
          say: "来年にほんへ行くつもりです。",
          sentence: "[来年|らいねん] [日本|にほん]へ [行|い]く（　）です。",
          choices: ["より", "までに", "つもり", "たい"],
          answer: 2,
          pointIds: ["tsumori"],
          translation: "I plan to go to Japan next year.",
          explain: "A plan: dictionary form + つもりです."
        },
        {
          id: "e6-g7",
          sentence: "[今日|きょう]は はやく ねた（　）が いいですよ。",
          choices: ["こと", "より", "まで", "ほう"],
          answer: 3,
          pointIds: ["ta-hou-ga-ii"],
          translation: "You'd better go to bed early today.",
          explain: "Advice: た-form + ほうがいいです."
        },
        {
          id: "e6-g8",
          sentence: "[雨|あめ]が ふって いる（　）、でかけません。",
          choices: ["から", "まで", "より", "ほど"],
          answer: 0,
          pointIds: ["kara-reason"],
          translation: "It's raining, so I won't go out.",
          explain: "A reason comes first with から: ふっているから."
        },
        {
          id: "e6-g9",
          sentence: "Ａ「（　） [昨日|きのう] [休|やす]みましたか。」\nＢ「かぜを ひいたからです。」",
          choices: ["どこ", "どうして", "だれ", "なに"],
          answer: 1,
          pointIds: ["doushite"],
          translation: "A: Why were you off yesterday? B: Because I caught a cold.",
          explain: "B gives a reason with からです, so A asked why: どうして."
        }
      ],
      stars: [
        {
          id: "e6-s1",
          say: "にほんへ行ってすしを食べたいです。",
          sentence: "[日本|にほん]へ ＿＿ ＿＿ ★ ＿＿ です。",
          pieces: ["[行|い]って", "すしを", "[食|た]べ", "たい"],
          pointIds: ["tai"],
          translation: "I want to go to Japan and eat sushi.",
          explain: "[行|い]って + すしを + [食|た]べたいです."
        },
        {
          id: "e6-s2",
          sentence: "[来年|らいねん] ＿＿ ＿＿ ★ ＿＿ です。",
          pieces: ["[新|あたら]しい", "[車|くるま]を", "[買|か]う", "つもり"],
          pointIds: ["tsumori"],
          translation: "I plan to buy a new car next year.",
          explain: "[新|あたら]しい[車|くるま]を + [買|か]うつもりです."
        },
        {
          id: "e6-s3",
          sentence: "[今日|きょう]は とても [寒|さむ]いです。＿＿ ＿＿ ★ ＿＿ いいですよ。",
          pieces: ["[外|そと]に", "でない", "ほう", "が"],
          pointIds: ["nai-hou-ga-ii"],
          translation: "It's very cold today. You'd better not go outside.",
          explain: "Advice not to do something: ない-form + ほうがいい."
        },
        {
          id: "e6-s4",
          sentence: "[来年|らいねん]は ＿＿ ＿＿ ★ ＿＿ です。",
          pieces: ["[日本語|にほんご]が", "じょうずに", "なり", "たい"],
          pointIds: ["naru"],
          translation: "Next year I want to get good at Japanese.",
          explain: "じょうずになる + たい: want to become good at it."
        }
      ],
      passage: {
        id: "e6-passage",
        say: [null,"来年、にほんへりゅうがくするつもりです。にほんのだいがくでぶんがくをべんきょうしたいからです。",null,null],
        intro: "リーさんは [先生|せんせい]に メールを [書|か]きました。",
        text: "[山田|やまだ][先生|せんせい]\n[来年|らいねん]、[日本|にほん]へ りゅうがく〈1〉 つもりです。[日本|にほん]の [大学|だいがく]で ぶんがくを べんきょう〈2〉 からです。\nとうきょうと きょうとと、どちらが いいですか。[私|わたし]は きょうとの〈3〉 [好|す]きです。\n[先生|せんせい]、[今|いま]、[何|なに]を べんきょうした〈4〉 いいですか。",
        questions: [
          {
            id: "e6-q1",
            choices: ["した", "する", "して", "したい"],
            answer: 1,
            pointIds: ["tsumori"],
            explain: "A plan: dictionary form + つもりです, りゅうがくするつもりです."
          },
          {
            id: "e6-q2",
            choices: ["したい", "したくて", "しよう", "したいの"],
            answer: 0,
            pointIds: ["tai"],
            explain: "The reason is what Lee wants: べんきょうしたいからです."
          },
          {
            id: "e6-q3",
            choices: ["より", "ので", "ほうが", "まで"],
            answer: 2,
            pointIds: ["yori-hou-ga"],
            explain: "Choosing one of two: きょうとのほうが[好|す]きです."
          },
          {
            id: "e6-q4",
            choices: ["から", "ので", "より", "ほうが"],
            answer: 3,
            pointIds: ["ta-hou-ga-ii"],
            explain: "Asking for advice: た-form + ほうがいいですか."
          }
        ]
      }
    },
    {
      id: "exam-7",
      title: "Exam 7",
      group: "unit",
      covers: "Units 13 and 14",
      gaps: [
        {
          id: "e7-g1",
          sentence: "[明日|あした]は [雨|あめ]（　）。",
          choices: ["だでしょう", "でしょう", "ですでしょう", "なでしょう"],
          answer: 1,
          pointIds: ["deshou"],
          translation: "It will probably rain tomorrow.",
          explain: "A noun takes でしょう directly, with no だ: [雨|あめ]でしょう."
        },
        {
          id: "e7-g2",
          sentence: "Ａ「どうしたんですか。」\nＢ「あたまが いたい（　）。」",
          choices: ["んです", "なんです", "だんです", "ですんです"],
          answer: 0,
          pointIds: ["ndesu"],
          translation: "A: What's wrong? B: I have a headache.",
          explain: "An い-adjective takes んです directly: いたいんです."
        },
        {
          id: "e7-g3",
          sentence: "Ａ「もう [帰|かえ]る（　）？」\nＢ「うん、[明日|あした] テストなんだ。」",
          choices: ["なの", "だの", "の", "ですの"],
          answer: 2,
          pointIds: ["no-question"],
          translation: "A: Going home already? B: Yeah, I have a test tomorrow.",
          explain: "A casual question about what is going on: verb + の？."
        },
        {
          id: "e7-g4",
          sentence: "[田中|たなか]さんは [明日|あした] [来|こ]ない（　）。",
          choices: ["を", "が", "に", "って"],
          answer: 3,
          pointIds: ["tte-quotation"],
          translation: "I hear Tanaka isn't coming tomorrow.",
          explain: "Passing on what someone said: plain form + って."
        },
        {
          id: "e7-g5",
          sentence: "これは [母|はは]が（　） ケーキです。",
          choices: ["[作|つく]った", "[作|つく]りました", "[作|つく]ったの", "[作|つく]って"],
          answer: 0,
          pointIds: ["ta-relative"],
          translation: "This is a cake my mother made.",
          explain: "A plain verb describes the noun after it, with nothing in between: [作|つく]ったケーキ."
        },
        {
          id: "e7-g6",
          sentence: "[姉|あね]（　） [作|つく]った りょうりは おいしいです。",
          choices: ["は", "が", "を", "で"],
          answer: 1,
          pointIds: ["ga-no-subject"],
          translation: "The food my older sister made is delicious.",
          explain: "The person doing the action inside a description takes が."
        },
        {
          id: "e7-g7",
          sentence: "にわ（　） ある [家|いえ]に すみたいです。",
          choices: ["を", "に", "が", "で"],
          answer: 2,
          pointIds: ["ga-aru-modifier"],
          translation: "I want to live in a house with a garden.",
          explain: "What a place has: 〜がある + noun, にわがある[家|いえ]."
        },
        {
          id: "e7-g8",
          sentence: "[本|ほん]を [読|よ]む（　）は [楽|たの]しいです。",
          choices: ["を", "が", "と", "の"],
          answer: 3,
          pointIds: ["no-nominaliser"],
          translation: "Reading books is fun.",
          explain: "の turns an action into a thing you can talk about: [読|よ]むのは."
        },
        {
          id: "e7-g9",
          sentence: "[明日|あした]は [寒|さむ]い（　）と [思|おも]います。",
          choices: ["だろう", "だ", "です", "なの"],
          answer: 0,
          pointIds: ["darou"],
          translation: "I think it will probably be cold tomorrow.",
          explain: "A guess inside と[思|おも]います uses the plain だろう."
        }
      ],
      stars: [
        {
          id: "e7-s1",
          sentence: "これは ＿＿ ＿＿ ★ ＿＿です。",
          pieces: ["[母|はは]が", "[作|つく]った", "ケーキ", "なん"],
          pointIds: ["ta-relative"],
          translation: "This is a cake my mother made, you see.",
          explain: "[母|はは]が[作|つく]った describes ケーキ, then なんです explains."
        },
        {
          id: "e7-s2",
          sentence: "Ａ「＿＿ ＿＿ ★ ＿＿か。」\nＢ「おなかが いたいんです。」",
          pieces: ["どう", "した", "ん", "です"],
          pointIds: ["ndesu"],
          translation: "A: What's wrong? B: I have a stomach ache.",
          explain: "どうしたんですか: asking what happened."
        },
        {
          id: "e7-s3",
          sentence: "＿＿ ＿＿ ★ ＿＿ [楽|たの]しいです。",
          pieces: ["[友達|ともだち]と", "[話|はな]す", "の", "は"],
          pointIds: ["no-nominaliser"],
          translation: "Talking with friends is fun.",
          explain: "[友達|ともだち]と[話|はな]す + のは: the activity becomes the topic."
        },
        {
          id: "e7-s4",
          sentence: "[私|わたし]は ＿＿ ＿＿ ★ ＿＿ すみたいです。",
          pieces: ["[犬|いぬ]が", "いる", "[家|いえ]", "に"],
          pointIds: ["ga-aru-modifier"],
          translation: "I want to live in a house with a dog.",
          explain: "[犬|いぬ]がいる describes [家|いえ], then に marks where you live."
        }
      ],
      passage: {
        id: "e7-passage",
        intro: "ミナさんの ブログです。",
        text: "[昨日|きのう]、[姉|あね]〈1〉 [見|み]つけた カフェへ [行|い]きました。その カフェは ケーキが とても おいしい〈2〉。\n[店|みせ]の [人|ひと]は「らいしゅう、[新|あたら]しい ケーキを [作|つく]ります」〈3〉 [言|い]っていました。\nらいしゅうも [姉|あね]と [行|い]く〈4〉。",
        questions: [
          {
            id: "e7-q1",
            choices: ["を", "が", "で", "へ"],
            answer: 1,
            pointIds: ["ga-no-subject"],
            explain: "Who found the café, inside the description: [姉|あね]が[見|み]つけたカフェ."
          },
          {
            id: "e7-q2",
            choices: ["んです", "なんです", "だんです", "でんです"],
            answer: 0,
            pointIds: ["ndesu"],
            explain: "An い-adjective takes んです directly: おいしいんです."
          },
          {
            id: "e7-q3",
            choices: ["を", "に", "と", "が"],
            answer: 2,
            pointIds: ["to-quotation"],
            explain: "What the person said, quoted, closes with と: 「…」と[言|い]っていました. The blog is polite, so と, not the casual って."
          },
          {
            id: "e7-q4",
            choices: ["でした", "たいです", "ましょう", "つもりです"],
            answer: 3,
            pointIds: ["tsumori"],
            explain: "A plan for next week: dictionary form + つもりです."
          }
        ]
      }
    },
    {
      id: "exam-8",
      title: "Exam 8",
      group: "unit",
      covers: "Units 15 and 16",
      gaps: [
        {
          id: "e8-g1",
          sentence: "[私|わたし]は [妹|いもうと]に [花|はな]を（　）。",
          choices: ["くれました", "あげました", "くりました", "あげりました"],
          answer: 1,
          pointIds: ["ageru"],
          translation: "I gave my younger sister flowers.",
          explain: "Giving away from yourself: あげました. くれる is for gifts that come to you."
        },
        {
          id: "e8-g2",
          sentence: "[兄|あに]が [私|わたし]に [時計|とけい]を（　）。",
          choices: ["あげました", "くるました", "くれました", "くりました"],
          answer: 2,
          pointIds: ["kureru"],
          translation: "My older brother gave me a watch.",
          explain: "Someone gives to you: くれました."
        },
        {
          id: "e8-g3",
          sentence: "[妹|いもうと]は [母|はは]（　） [時計|とけい]を もらいました。",
          choices: ["を", "が", "で", "から"],
          answer: 3,
          pointIds: ["morau"],
          translation: "My younger sister got a watch from our mother.",
          explain: "With もらう, the person you get it from takes から (or に)."
        },
        {
          id: "e8-g4",
          sentence: "この [店|みせ]は [安|やす]（　） おいしいです。",
          choices: ["くて", "いで", "くで", "いて"],
          answer: 0,
          pointIds: ["te-adjective-noun"],
          translation: "This restaurant is cheap and tasty.",
          explain: "An い-adjective links with くて: [安|やす]くて."
        },
        {
          id: "e8-g5",
          sentence: "この [町|まち]は [静|しず]か（　） きれいです。",
          choices: ["くて", "な", "で", "に"],
          answer: 2,
          pointIds: ["te-adjective-noun"],
          translation: "This town is quiet and clean.",
          explain: "A な-adjective links with で: [静|しず]かで."
        },
        {
          id: "e8-g6",
          sentence: "この かばんは [高|たか]い（　）、べんりです。",
          choices: ["けど", "くて", "で", "を"],
          answer: 0,
          pointIds: ["kedo"],
          translation: "This bag is expensive, but it's handy.",
          explain: "The speaker sets a downside against an upside (but): [高|たか]いけど. くて would make [高|たか]いくて, which isn't a form."
        },
        {
          id: "e8-g7",
          sentence: "[行|い]きたいです（　）、[時間|じかん]が ありません。",
          choices: ["を", "が", "に", "で"],
          answer: 1,
          pointIds: ["ga-contrast"],
          translation: "I want to go, but I don't have time.",
          explain: "After です, が can mean but."
        },
        {
          id: "e8-g8",
          sentence: "この へやは [古|ふる]（　）、せまいです。",
          choices: ["くて", "いで", "いの", "いな"],
          answer: 0,
          pointIds: ["te-qualities"],
          translation: "This room is old and cramped.",
          explain: "Two qualities that go together link with くて: [古|ふる]くて."
        },
        {
          id: "e8-g9",
          sentence: "[学生|がくせい]だ（　）、はたらいています。",
          choices: ["くて", "ので", "けれども", "を"],
          answer: 2,
          pointIds: ["keredomo"],
          translation: "I'm a student, but I work.",
          explain: "But, in a careful style: だけれども."
        }
      ],
      stars: [
        {
          id: "e8-s1",
          sentence: "これは [兄|あに]が ＿＿ ＿＿ ★ ＿＿です。",
          pieces: ["[私|わたし]に", "くれた", "[時計|とけい]", "なん"],
          pointIds: ["kureru"],
          translation: "This is the watch my older brother gave me.",
          explain: "[兄|あに]が[私|わたし]にくれた describes [時計|とけい], then なんです."
        },
        {
          id: "e8-s2",
          sentence: "この [店|みせ]の ケーキは ＿＿ ＿＿ ★ ＿＿。",
          pieces: ["[安|やす]", "くて", "おいしい", "です"],
          pointIds: ["te-adjective-noun"],
          translation: "This shop's cakes are cheap and tasty.",
          explain: "[安|やす]くて + おいしいです: two qualities linked with くて."
        },
        {
          id: "e8-s3",
          sentence: "[山田|やまだ]さんは ＿＿ ＿＿ ★ ＿＿。",
          pieces: ["[元気|げんき]で", "やさしい", "[人|ひと]", "です"],
          pointIds: ["te-qualities"],
          translation: "Yamada is a lively, kind person.",
          explain: "[元気|げんき]で + やさしい + [人|ひと]です: a な-adjective links with で."
        },
        {
          id: "e8-s4",
          sentence: "[高|たか]い ＿＿ ＿＿ ★ ＿＿ ほしいです。",
          pieces: ["です", "けど", "あの", "かばんが"],
          pointIds: ["kedo"],
          translation: "It's expensive, but I want that bag.",
          explain: "[高|たか]いですけど, then あのかばんがほしいです."
        }
      ],
      passage: {
        id: "e8-passage",
        intro: "ユキさんの たんじょうびの ぶんしょうです。",
        text: "[昨日|きのう]は [私|わたし]の たんじょうびでした。[兄|あに]は [私|わたし]に [時計|とけい]を〈1〉。[時計|とけい]は [小|ちい]さ〈2〉 かわいいです。\n[友達|ともだち]〈3〉 [手紙|てがみ]と [花|はな]を もらいました。\nパーティーは [楽|たの]しかったです〈4〉、すこし つかれました。",
        questions: [
          {
            id: "e8-q1",
            choices: ["あげました", "くれました", "もらいました", "くりました"],
            answer: 1,
            pointIds: ["kureru"],
            explain: "The brother gave it to Yuki: くれました."
          },
          {
            id: "e8-q2",
            choices: ["い", "くて", "いで", "いの"],
            answer: 1,
            pointIds: ["te-adjective-noun"],
            explain: "Two qualities linked: [小|ちい]さくてかわいいです."
          },
          {
            id: "e8-q3",
            choices: ["を", "で", "から", "へ"],
            answer: 2,
            pointIds: ["morau"],
            explain: "Who Yuki got them from: [友達|ともだち]からもらいました."
          },
          {
            id: "e8-q4",
            choices: ["が", "を", "に", "くて"],
            answer: 0,
            pointIds: ["ga-contrast"],
            explain: "Fun, but tiring: [楽|たの]しかったですが."
          }
        ]
      }
    },
    {
      id: "exam-9",
      title: "Exam 9",
      group: "unit",
      covers: "Units 17 and 18",
      gaps: [
        {
          id: "e9-g1",
          sentence: "[明日|あした]は [早|はや]く [起|お]きない（　） いけません。",
          choices: ["で", "と", "て", "が"],
          answer: 1,
          pointIds: ["naito-ikenai"],
          translation: "I have to get up early tomorrow.",
          explain: "ない-form + と + いけません: must. It means the same as なくてはいけません."
        },
        {
          id: "e9-g2",
          sentence: "ここに [名前|なまえ]を [書|か]かなくては（　）。",
          choices: ["なります", "なりましょう", "なりません", "なりませんか"],
          answer: 2,
          pointIds: ["nakuteha-naranai"],
          translation: "You must write your name here.",
          explain: "なくては + なりません: must, often in rules."
        },
        {
          id: "e9-g3",
          sentence: "[明日|あした]は [来|こ]なくても（　）よ。",
          choices: ["いけません", "なりません", "ください", "いいです"],
          answer: 3,
          pointIds: ["temo-ii-general"],
          translation: "You don't have to come tomorrow.",
          explain: "Don't have to: なくても + いいです."
        },
        {
          id: "e9-g4",
          sentence: "あ、もう ７[時|じ]だ。[帰|かえ]ら（　）。",
          choices: ["なきゃ", "なくても", "ないて", "ないだ"],
          answer: 0,
          pointIds: ["nakucha"],
          translation: "Oh, it's seven already. I have to go home.",
          explain: "A casual have to: なきゃ."
        },
        {
          id: "e9-g5",
          sentence: "のどが かわいた。[何|なに]（　） [飲|の]みたい。",
          choices: ["か", "も", "へ", "に"],
          answer: 0,
          pointIds: ["nanika"],
          translation: "I'm thirsty. I want to drink something.",
          explain: "Something: [何|なに]か."
        },
        {
          id: "e9-g6",
          sentence: "きょうしつには だれ（　） いません。",
          choices: ["に", "が", "を", "も"],
          answer: 3,
          pointIds: ["indefinite-words"],
          translation: "There's no one in the classroom.",
          explain: "No one: だれも + a negative verb."
        },
        {
          id: "e9-g7",
          sentence: "[雨|あめ]が [止|や]む（　） ここで [待|ま]ちましょう。",
          choices: ["までに", "まで", "より", "を"],
          answer: 1,
          pointIds: ["made-verb"],
          translation: "Let's wait here until the rain stops.",
          explain: "Until something happens: dictionary form + まで. までに is for deadlines."
        },
        {
          id: "e9-g8",
          sentence: "[昨日|きのう]は [食|た]べ（　）、おなかが いたいです。",
          choices: ["すぎて", "すぎる", "すぎた", "すぎ"],
          answer: 0,
          pointIds: ["sugiru"],
          translation: "I ate too much yesterday, so my stomach hurts.",
          explain: "Too much: ます-stem + すぎる. Eating too much caused the stomachache, so すぎて gives the reason."
        },
        {
          id: "e9-g9",
          sentence: "Ａ「コーヒー、もう いっぱい いかがですか。」\nＢ「いいえ、（　）です。」",
          choices: ["すぎ", "けっこう", "なにか", "だれも"],
          answer: 1,
          pointIds: ["kekkou"],
          translation: "A: Would you like another cup of coffee? B: No, thank you.",
          explain: "Turning down an offer politely: いいえ、けっこうです."
        }
      ],
      stars: [
        {
          id: "e9-s1",
          sentence: "[明日|あした]までに ＿＿ ＿＿ ★ ＿＿ いけません。",
          pieces: ["レポートを", "[出|だ]さ", "なくて", "は"],
          pointIds: ["nakuteha-ikenai"],
          translation: "I have to hand in the report by tomorrow.",
          explain: "レポートを + [出|だ]さなくてはいけません."
        },
        {
          id: "e9-s2",
          sentence: "[週末|しゅうまつ]は ＿＿ ＿＿ ★ ＿＿ [行|い]きませんでした。",
          pieces: ["[病気|びょうき]", "だった", "ので", "どこにも"],
          pointIds: ["indefinite-words"],
          translation: "I was sick on the weekend, so I didn't go anywhere.",
          explain: "The reason with ので comes first, then どこにも + a negative verb."
        },
        {
          id: "e9-s3",
          sentence: "[母|はは]が [帰|かえ]る ＿＿ ＿＿ ★ ＿＿ いました。",
          pieces: ["まで", "テレビ", "を", "[見|み]て"],
          pointIds: ["made-verb"],
          translation: "I watched TV until my mother came home.",
          explain: "[帰|かえ]るまで, then テレビを[見|み]ていました."
        },
        {
          id: "e9-s4",
          sentence: "この カレーは ＿＿ ＿＿ ★ ＿＿。",
          pieces: ["ちょっと", "あま", "すぎ", "ます"],
          pointIds: ["sugiru"],
          translation: "This curry is a little too sweet.",
          explain: "An い-adjective drops い before すぎる: あまい → あますぎます."
        }
      ],
      passage: {
        id: "e9-passage",
        intro: "ジョンさんの [週末|しゅうまつ]の ぶんしょうです。",
        text: "[金曜日|きんようび]の [夜|よる]、[友達|ともだち]と レストランで [食|た]べ〈1〉、おなかが いたく なりました。\n[週末|しゅうまつ]は [家|いえ]で ねて いました。[何|なに]〈2〉 したく なかったです。\n[日曜日|にちようび]の [夜|よる]に [母|はは]から [電話|でんわ]が ありました。「[明日|あした]は [会社|かいしゃ]を [休|やす]んでも いいよ。でも、[病院|びょういん]へは [行|い]か〈3〉 だめだよ。」と [言|い]いました。\nあさ、[病院|びょういん]が あく〈4〉 [待|ま]ちました。",
        questions: [
          {
            id: "e9-q1",
            choices: ["すぎて", "すぎる", "すぎた", "すぎ"],
            answer: 0,
            pointIds: ["sugiru"],
            explain: "Ate too much, and then: [食|た]べすぎて."
          },
          {
            id: "e9-q2",
            choices: ["に", "が", "へ", "も"],
            answer: 3,
            pointIds: ["nanika"],
            explain: "Nothing: [何|なに]も + a negative, [何|なに]もしたくなかった."
          },
          {
            id: "e9-q3",
            choices: ["ないて", "なきゃ", "ないで", "ないだ"],
            answer: 1,
            pointIds: ["nakucha"],
            explain: "The mother tells John that going is a must, casually: [行|い]かなきゃだめだよ."
          },
          {
            id: "e9-q4",
            choices: ["までに", "を", "より", "まで"],
            answer: 3,
            pointIds: ["made-verb"],
            explain: "Waiting until the hospital opens: あくまで[待|ま]ちました."
          }
        ]
      }
    }
  ];

  const BANK = {
    gaps: [
      {
        id: "b-g1",
        sentence: "[山田|やまだ]さん（　） [車|くるま]は [赤|あか]いです。",
        choices: ["が", "の", "を", "に"],
        answer: 1,
        pointIds: ["no-possession"],
        translation: "Yamada's car is red.",
        explain: "の joins the owner to the thing: [山田|やまだ]さんの[車|くるま]."
      },
      {
        id: "b-g2",
        sentence: "Ａ「この ケーキ、[食|た]べても いい？」\nＢ「だめ！ まだ [食|た]べ（　） だめ。」",
        choices: ["じゃ", "なくちゃ", "て", "ちゃ"],
        answer: 3,
        pointIds: ["cha-ikenai"],
        translation: "A: Can I eat this cake? B: No! Not yet.",
        explain: "Casually, ては shrinks to ちゃ: [食|た]べてはだめ → [食|た]べちゃだめ, must not. なくちゃ would mean must."
      },
      {
        id: "b-g3",
        sentence: "[昨日|きのう]は あさごはんを [食|た]べ（　） [学校|がっこう]へ [行|い]きました。",
        choices: ["ないで", "なくて", "ないでください", "なかった"],
        answer: 0,
        pointIds: ["naide-without"],
        translation: "Yesterday I went to school without eating breakfast.",
        explain: "ない-form + で + verb: without doing. なくて gives a cause, and ないでください is a request."
      },
      {
        id: "b-g4",
        sentence: "Ａ「（　） [駅|えき]へ [行|い]きますか。」\nＢ「バスで [行|い]きます。」",
        choices: ["どこで", "どうやって", "なに", "どれ"],
        answer: 1,
        pointIds: ["douyatte"],
        translation: "A: How are you getting to the station? B: By bus.",
        explain: "B answers with how they travel, so A asked how: どうやって."
      },
      {
        id: "b-g5",
        sentence: "Ａ「[昨日|きのう]の パーティーは どうでしたか。」\nＢ「とても（　）。」",
        choices: ["[楽|たの]しいでした", "[楽|たの]しくです", "[楽|たの]しかったです", "[楽|たの]しかったでした"],
        answer: 2,
        pointIds: ["i-past"],
        translation: "A: How was the party yesterday? B: It was really fun.",
        explain: "An い-adjective's past is かったです, never いでした."
      },
      {
        id: "b-g6",
        sentence: "[今日|きょう]は [天気|てんき]が（　） ありません。",
        choices: ["いい", "よく", "よくて", "いいく"],
        answer: 1,
        pointIds: ["adjective-ii"],
        translation: "The weather isn't good today.",
        explain: "いい changes to よ when it changes form: よくありません."
      },
      {
        id: "b-g7",
        sentence: "この [店|みせ]は [静|しず]か（　） ありません。",
        choices: ["く", "では", "に", "な"],
        answer: 1,
        pointIds: ["copula-negative"],
        translation: "This shop isn't quiet.",
        explain: "A な-adjective's negative is ではありません (or じゃありません)."
      },
      {
        id: "b-g8",
        sentence: "[宿題|しゅくだい]を して（　）、[友達|ともだち]と あそびます。",
        choices: ["だけ", "より", "ので", "から"],
        answer: 3,
        pointIds: ["te-kara"],
        translation: "After doing my homework, I'll play with my friends.",
        explain: "て-form + から: after doing."
      },
      {
        id: "b-g9",
        sentence: "Ａ「[明日|あした]は いそがしいです。」\nＢ「じゃあ、[日曜日|にちようび]は（　）。」",
        choices: ["なんですか", "どうですか", "どこですか", "だれですか"],
        answer: 1,
        pointIds: ["wa-dou-desu-ka"],
        translation: "A: I'm busy tomorrow. B: Then how about Sunday?",
        explain: "〜はどうですか suggests something without a verb: how about Sunday?"
      },
      {
        id: "b-g10",
        sentence: "この [本|ほん]を [読|よ]んだ こと（　） ありますか。",
        choices: ["を", "に", "が", "で"],
        answer: 2,
        pointIds: ["ta-koto-ga-aru"],
        translation: "Have you ever read this book?",
        explain: "た-form + ことがある: have done it before."
      },
      {
        id: "b-g11",
        sentence: "あの [人|ひと]は たぶん [先生|せんせい]（　）。",
        choices: ["ましょう", "でしょう", "ません", "ました"],
        answer: 1,
        pointIds: ["deshou"],
        translation: "That person is probably a teacher.",
        explain: "たぶん〜でしょう: probably."
      },
      {
        id: "b-g12",
        sentence: "[私|わたし]は [友達|ともだち]（　） [手紙|てがみ]を もらいました。",
        choices: ["を", "で", "へ", "に"],
        answer: 3,
        pointIds: ["morau"],
        translation: "I got a letter from a friend.",
        explain: "With もらう, the giver takes に (or から)."
      },
      {
        id: "b-g13",
        sentence: "Ａ「この かばん、いくらですか。」\nＢ「（　）は ３０００えんです。」",
        choices: ["これ", "どれ", "それ", "あれ"],
        answer: 2,
        pointIds: ["sore"],
        translation: "A: How much is this bag? B: That one is 3,000 yen.",
        explain: "A holds the bag and says この, so for B it is それ."
      },
      {
        id: "b-g14",
        sentence: "すみません、りんごを（　） ください。",
        choices: ["さんにん", "さんまい", "みっつ", "さんぼん"],
        answer: 2,
        pointIds: ["counters"],
        translation: "Excuse me, three apples, please.",
        explain: "Apples take the general counter: ひとつ, ふたつ, みっつ. にん is for people, まい for flat things, ほん for long things."
      },
      {
        id: "b-g15",
        sentence: "（　） [時計|とけい]は [父|ちち]に もらいました。",
        choices: ["これ", "ここ", "この", "どこ"],
        answer: 2,
        pointIds: ["kono"],
        translation: "I got this watch from my father.",
        explain: "Before a noun, this is この. これ stands alone."
      },
      {
        id: "b-g16",
        sentence: "Ａ「どこに すわりましょうか。」\nＢ「（　）に すわって ください。この いすです。」",
        choices: ["これ", "この", "どこ", "ここ"],
        answer: 3,
        pointIds: ["koko"],
        translation: "A: Where shall I sit? B: Please sit here, on this chair.",
        explain: "A place near the speaker is ここ."
      },
      {
        id: "b-g17",
        sentence: "Ａ「あの [人|ひと]は（　）ですか。」\nＢ「[私|わたし]の [先生|せんせい]です。」",
        choices: ["だれ", "なに", "どこ", "いつ"],
        answer: 0,
        pointIds: ["dare"],
        translation: "A: Who is that person? B: My teacher.",
        explain: "To ask who someone is, use だれ."
      },
      {
        id: "b-g18",
        sentence: "[駅|えき]は [近|ちか]いです。（　）、べんりです。",
        choices: ["でも", "と", "そして", "や"],
        answer: 2,
        pointIds: ["soshite"],
        translation: "The station is close. And it's convenient.",
        explain: "そして starts a sentence that adds to the last one. でも would add a contrast, and と and や join nouns."
      },
      {
        id: "b-g19",
        say: ["お名前はなんですか。", null],
        sentence: "Ａ「（　）[名前|なまえ]は [何|なん]ですか。」\nＢ「[山田|やまだ]です。」",
        choices: ["ご", "お", "を", "の"],
        answer: 1,
        pointIds: ["o-go-prefix"],
        translation: "A: What's your name? B: Yamada.",
        explain: "The listener's name is polite with お: お[名前|なまえ]. ご goes with words like ごかぞく."
      },
      {
        id: "b-g20",
        sentence: "Ａ「だれ（　） この ケーキを [作|つく]りましたか。」\nＢ「[母|はは]です。」",
        choices: ["は", "を", "に", "が"],
        answer: 3,
        pointIds: ["subject-ga"],
        translation: "A: Who made this cake? B: My mother.",
        explain: "A question word as the subject takes が, not は."
      },
      {
        id: "b-g21",
        sentence: "この かんじの [読|よ]み（　）を おしえて ください。",
        choices: ["こと", "かた", "の", "もの"],
        answer: 1,
        pointIds: ["kata-way"],
        translation: "Please tell me how to read this kanji.",
        explain: "ます-stem + かた: the way of doing it, [読|よ]みかた."
      },
      {
        id: "b-g22",
        sentence: "[昨日|きのう]は [図書館|としょかん]で [本|ほん]を（　）よ。",
        choices: ["[読|よ]みた", "[読|よ]んだ", "[読|よ]った", "[読|よ]いた"],
        answer: 1,
        pointIds: ["godan-past"],
        translation: "I read a book at the library yesterday.",
        explain: "Verbs ending in む take んだ: [読|よ]む, [読|よ]んだ."
      },
      {
        id: "b-g23",
        sentence: "Ａ「[山田|やまだ]さんは もう [来|き]ましたか。」\nＢ「いいえ、（　） [来|き]て いません。」",
        choices: ["まだ", "とても", "たくさん", "すぐ"],
        answer: 0,
        pointIds: ["mada-teinai"],
        translation: "A: Has Yamada come yet? B: No, not yet.",
        explain: "まだ + て-form + いません: not yet."
      },
      {
        id: "b-g24",
        sentence: "Ａ「（　） おくれたんですか。」\nＢ「[電車|でんしゃ]が とまって いたんです。」",
        choices: ["どう", "どれ", "どうして", "どの"],
        answer: 2,
        pointIds: ["doushite"],
        translation: "A: Why were you late? B: The trains had stopped.",
        explain: "B gives a reason with んです, so A asked why: どうして."
      },
      {
        id: "b-g25",
        sentence: "[明日|あした] テストだから、[今日|きょう]は べんきょうし（　）。",
        choices: ["ないちゃ", "なくちゃ", "なくた", "なくちゃない"],
        answer: 1,
        pointIds: ["nakucha"],
        translation: "I have a test tomorrow, so I have to study today.",
        explain: "なくちゃ is the casual have to."
      },
      {
        id: "b-g26",
        sentence: "Ａ「[昨日|きのう]、どこか [行|い]きましたか。」\nＢ「いいえ、どこ（　） [行|い]きませんでした。」",
        choices: ["で", "が", "にも", "を"],
        answer: 2,
        pointIds: ["indefinite-words"],
        translation: "A: Did you go anywhere yesterday? B: No, I didn't go anywhere.",
        explain: "どこにも with a negative verb: nowhere."
      },
      {
        id: "b-g27",
        sentence: "[日本語|にほんご]で [手紙|てがみ]を [書|か]く（　）は むずかしいです。",
        choices: ["を", "の", "に", "で"],
        answer: 1,
        pointIds: ["no-nominaliser"],
        translation: "Writing letters in Japanese is hard.",
        explain: "の turns the verb into a thing that can be the topic: [書|か]くのは."
      },
      {
        id: "b-g28",
        sentence: "[山田|やまだ]さんは [明日|あした] [休|やす]む（　）。",
        choices: ["より", "まで", "を", "って"],
        answer: 3,
        pointIds: ["tte-quotation"],
        translation: "I hear Yamada is taking tomorrow off.",
        explain: "A final って passes on what someone said."
      },
      {
        id: "b-g29",
        sentence: "[父|ちち]（　） はたらいて いる [会社|かいしゃ]は [駅|えき]の [近|ちか]くです。",
        choices: ["を", "の", "に", "で"],
        answer: 1,
        pointIds: ["ga-no-subject"],
        translation: "The company where my father works is near the station.",
        explain: "Inside a phrase that describes a noun, the subject can take の."
      },
      {
        id: "b-g30",
        sentence: "[私|わたし]は [毎日|まいにち]（　） [起|お]きます。",
        choices: ["[早|はや]い", "[早|はや]くて", "[早|はや]く", "[早|はや]かった"],
        answer: 2,
        pointIds: ["adjective-adverb"],
        translation: "I get up early every day.",
        explain: "An い-adjective describes a verb in its く form: [早|はや]く[起|お]きます."
      }
    ],
    stars: [
      {
        id: "b-s1",
        sentence: "[私|わたし]の [家|いえ]は ＿＿ ★ ＿＿ ＿＿ あります。",
        pieces: ["[駅|えき]", "の", "[近|ちか]く", "に"],
        pointIds: ["ni-core"],
        translation: "My house is near the station.",
        explain: "[駅|えき]の[近|ちか]く is the place, and where something is takes に."
      },
      {
        id: "b-s2",
        sentence: "[今日|きょう]は ＿＿ ＿＿ ★ ＿＿ ので、[早|はや]く [帰|かえ]ります。",
        pieces: ["[雨|あめ]", "が", "ふって", "いる"],
        pointIds: ["node-reason"],
        translation: "It's raining today, so I'm going home early.",
        explain: "[雨|あめ]がふっている is the reason, and ので follows it."
      },
      {
        id: "b-s3",
        sentence: "[兄|あに]は [父|ちち] ＿＿ ＿＿ ★ ＿＿ です。",
        pieces: ["より", "せ", "が", "[高|たか]い"],
        pointIds: ["yori-hou-ga"],
        translation: "My brother is taller than my father.",
        explain: "[父|ちち]より compares, and せが[高|たか]い says tall."
      },
      {
        id: "b-s4",
        sentence: "[私|わたし]は まだ ＿＿ ＿＿ ★ ＿＿ いません。",
        pieces: ["その", "[本|ほん]", "を", "[読|よ]んで"],
        pointIds: ["mada-teinai"],
        translation: "I haven't read that book yet.",
        explain: "まだ + て-form + いません: not yet."
      },
      {
        id: "b-s5",
        sentence: "[田中|たなか]さんは ＿＿ ＿＿ ＿＿ ★ [人|ひと]です。",
        pieces: ["[日本語|にほんご]を", "[話|はな]す", "のが", "じょうずな"],
        pointIds: ["no-ga-jouzu"],
        translation: "Tanaka is someone who speaks Japanese well.",
        explain: "[話|はな]すのがじょうず, with な before the noun it describes."
      },
      {
        id: "b-s6",
        sentence: "[明日|あした]は [学校|がっこう]が あるので、＿＿ ＿＿ ★ ＿＿ いけません。",
        pieces: ["７[時|じ]", "に", "[起|お]き", "なくては"],
        pointIds: ["nakuteha-ikenai"],
        translation: "I have school tomorrow, so I must get up at seven.",
        explain: "７[時|じ]に is the time; ない-form without い + くては + いけません: must."
      },
      {
        id: "b-s7",
        say: ["あした駅の前で会いましょう。",null],
        sentence: "Ａ「[明日|あした] ＿＿ ★ ＿＿ ＿＿。」\nＢ「ええ、そうしましょう。」",
        pieces: ["[駅|えき]", "の", "[前|まえ]で", "[会|あ]いましょう"],
        pointIds: ["mashou"],
        translation: "A: Let's meet in front of the station tomorrow. B: Yes, let's.",
        explain: "ます-stem + ましょう suggests doing something together."
      },
      {
        id: "b-s8",
        say: "これは私がにほんで買ったかさです。",
        sentence: "これは [私|わたし]が ＿＿ ＿＿ ★ ＿＿ です。",
        pieces: ["[日本|にほん]", "で", "[買|か]った", "かさ"],
        pointIds: ["ta-relative"],
        translation: "This is an umbrella I bought in Japan.",
        explain: "A plain past verb describes the noun after it: [買|か]ったかさ."
      },
      {
        id: "b-s9",
        sentence: "[明日|あした]は ＿＿ ＿＿ ＿＿ ★、[今日|きょう]は [早|はや]く ねます。",
        pieces: ["テスト", "が", "ある", "から"],
        pointIds: ["kara-reason"],
        translation: "I have a test tomorrow, so I'm going to bed early today.",
        explain: "The reason comes first, then から."
      },
      {
        id: "b-s10",
        sentence: "[兄|あに]は ＿＿ ★ ＿＿ ＿＿ へたです。",
        pieces: ["え", "を", "かく", "のが"],
        pointIds: ["no-ga-heta"],
        translation: "My older brother is bad at drawing.",
        explain: "Verb + のが + へた: bad at doing."
      },
      {
        id: "b-s11",
        sentence: "[私|わたし]は ＿＿ ＿＿ ★ ＿＿が ほしいです。",
        pieces: ["ポケット", "が", "ある", "かばん"],
        pointIds: ["ga-aru-modifier"],
        translation: "I want a bag with pockets.",
        explain: "ポケットがある describes the bag: a bag that has pockets."
      },
      {
        id: "b-s12",
        sentence: "[私|わたし]は ＿＿ ＿＿ ★ ＿＿ きらいです。",
        pieces: ["あさ", "[起|お]きる", "の", "が"],
        pointIds: ["kirai"],
        translation: "I hate getting up in the morning.",
        explain: "Verb + のが + きらい: dislike doing."
      },
      {
        id: "b-s13",
        sentence: "Ａ「その かばんは ＿＿ ＿＿ ★ ＿＿か。」\nＢ「[駅|えき]の [前|まえ]の [店|みせ]で [買|か]いました。」",
        pieces: ["どこ", "で", "[買|か]い", "ました"],
        pointIds: ["doko"],
        translation: "A: Where did you buy that bag? B: At the shop in front of the station.",
        explain: "どこで asks where something happened."
      },
      {
        id: "b-s14",
        sentence: "Ａ「[何|なに]を [食|た]べますか。」\nＢ「[私|わたし]は ＿＿ ＿＿ ★ ＿＿。」",
        pieces: ["この", "カレー", "に", "します"],
        pointIds: ["ni-suru"],
        translation: "A: What will you eat? B: I'll have this curry.",
        explain: "Noun + にする: decide on it. このカレー + にします."
      },
      {
        id: "b-s15",
        sentence: "[毎週|まいしゅう] [日曜日|にちようび]に ＿＿ ＿＿ ★ ＿＿。",
        pieces: ["[近|ちか]くの", "プール", "へ", "[行|い]きます"],
        pointIds: ["particle-e"],
        translation: "I go to the nearby pool every Sunday.",
        explain: "[近|ちか]くのプール is where you go, and the direction takes へ: プールへ[行|い]きます."
      }
    ],
    passages: [
      {
        id: "b-passage-1",
        intro: "アンナさんは [友達|ともだち]の マリさんに メモを [書|か]きました。",
        text: "マリさんへ\n[私|わたし]は [今|いま]、[駅|えき]の [前|まえ]の [店|みせ]〈1〉 マリさんを [待|ま]っています。[電車|でんしゃ]が おくれたので、すこし〈2〉 なりました。ごめんなさい。\n[店|みせ]の [中|なか]は とても [静|しず]かで、コーヒーも おいしいです。マリさんが [来|く]る〈3〉、ここで [本|ほん]を [読|よ]んでいます。\n[店|みせ]の [名前|なまえ]は「さくら」〈4〉。",
        questions: [
          {
            id: "b-q1",
            choices: ["を", "で", "に", "へ"],
            answer: 1,
            pointIds: ["de-location"],
            explain: "Waiting happens at the shop: the place of an action takes で."
          },
          {
            id: "b-q2",
            choices: ["おそい", "おそくて", "おそく", "おそかった"],
            answer: 2,
            pointIds: ["naru"],
            explain: "An い-adjective takes く before なる: おそくなりました, I'm late."
          },
          {
            id: "b-q3",
            choices: ["まで", "までに", "より", "ほど"],
            answer: 0,
            pointIds: ["made-verb"],
            explain: "Anna keeps reading until Mari arrives: verb + まで. までに is a deadline."
          },
          {
            id: "b-q4",
            choices: ["ます", "あります", "です", "います"],
            answer: 2,
            pointIds: ["copula-desu"],
            explain: "A name is a noun, so it ends with です."
          }
        ]
      },
      {
        id: "b-passage-2",
        say: [null,null,"にほんの食べものも好きです。でも、なっとうはきらいです。"],
        intro: "ルイさんの じこしょうかいの ぶんしょうです。",
        text: "はじめまして。ルイです。フランス〈1〉 [来|き]ました。せんげつ、[日本語|にほんご]の [学校|がっこう]に [入|はい]りました。[今|いま]、その [学校|がっこう]の [学生|がくせい]〈2〉。\n[私|わたし]の しゅみは りょうりです。フランスの りょうりを [作|つく]る〈3〉が [好|す]きです。\n[日本|にほん]の [食|た]べものも [好|す]きです。でも、なっとうは〈4〉。",
        questions: [
          {
            id: "b-q5",
            choices: ["で", "から", "まで", "を"],
            answer: 1,
            pointIds: ["kara-origin"],
            explain: "Where someone comes from takes から."
          },
          {
            id: "b-q6",
            choices: ["です", "でした", "ます", "じゃないです"],
            answer: 0,
            pointIds: ["copula-desu"],
            explain: "Louis joined the school last month, so now: [学生|がくせい]です."
          },
          {
            id: "b-q7",
            choices: ["を", "に", "の", "で"],
            answer: 2,
            pointIds: ["no-ga-suki"],
            explain: "Verb + のが + [好|す]き: like doing."
          },
          {
            id: "b-q8",
            choices: ["きらいいです", "きらくないです", "きらいます", "きらいです"],
            answer: 3,
            pointIds: ["kirai"],
            explain: "きらい is a な-adjective: きらいです. でも shows natto is the exception."
          }
        ]
      },
      {
        id: "b-passage-3",
        intro: "ゆみさんは [友達|ともだち]の けんさんに メモを [書|か]きました。",
        text: "けんさん、[昨日|きのう]は ありがとう。\nけんさんが〈1〉 [本|ほん]、もう ぜんぶ [読|よ]みました。とても おもしろかったです。\n[明日|あした]、[本|ほん]を かえしに〈2〉。[学校|がっこう]の [前|まえ]〈3〉 [待|ま]って いて ください。\nまた [何|なに]か おもしろい [本|ほん]を〈4〉 ください。",
        questions: [
          {
            id: "b-q9",
            choices: ["かした", "かりた", "かして", "かします"],
            answer: 0,
            pointIds: ["ta-relative"],
            explain: "Ken lent Yumi the book, and Yumi is returning it: the plain past かした describes [本|ほん]. かりた would make Ken the borrower."
          },
          {
            id: "b-q10",
            choices: ["[行|い]きました", "[行|い]きます", "[行|い]って", "[行|い]き"],
            answer: 1,
            pointIds: ["stem-ni-iku"],
            explain: "[明日|あした] is still to come, and the memo is polite: [行|い]きます."
          },
          {
            id: "b-q11",
            choices: ["を", "へ", "に", "で"],
            answer: 3,
            pointIds: ["de-location"],
            explain: "Waiting is an action, and its place takes で."
          },
          {
            id: "b-q12",
            choices: ["かして", "かす", "かし", "かりて"],
            answer: 0,
            pointIds: ["te-kudasai"],
            explain: "Yumi asks Ken to lend a book: かしてください. かりて would ask Ken to borrow one."
          }
        ]
      },
      {
        id: "b-passage-4",
        intro: "サムさんの にっきです。",
        text: "[今日|きょう]は デパートへ くつを〈1〉 [行|い]きました。\nでも、ほしい くつは もう〈2〉。\nくつは [買|か]わないで、[赤|あか]い ぼうしを [買|か]いました。あまり〈3〉ですが、とても かわいいです。\n[明日|あした]は この ぼうしを かぶって [学校|がっこう]へ〈4〉。",
        questions: [
          {
            id: "b-q13",
            choices: ["[買|か]って", "[買|か]う", "[買|か]いに", "[買|か]った"],
            answer: 2,
            pointIds: ["stem-ni-iku"],
            explain: "ます-stem + に + [行|い]く: go to do something."
          },
          {
            id: "b-q14",
            choices: ["ありました", "ありませんでした", "あります", "いませんでした"],
            answer: 1,
            pointIds: ["mou"],
            explain: "でも shows Sam couldn't get them: もうありませんでした, they were already gone. Shoes take ある."
          },
          {
            id: "b-q15",
            choices: ["[高|たか]い", "[高|たか]いじゃない", "[高|たか]くて", "[高|たか]くない"],
            answer: 3,
            pointIds: ["i-negative"],
            explain: "あまり needs a negative: あまり[高|たか]くないです."
          },
          {
            id: "b-q16",
            choices: ["[行|い]った", "[行|い]って", "[行|い]きました", "[行|い]きます"],
            answer: 3,
            pointIds: ["polite-masu"],
            explain: "[明日|あした] is still to come, so the verb is not past: [行|い]きます."
          }
        ]
      }
    ]
  };

  return Object.freeze({ PAPERS, BANK });
});
