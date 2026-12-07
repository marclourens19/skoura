(function exposeN5ExamData(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.N5ExamData = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createN5ExamData() {
  "use strict";

  // The Skoura N5 practice tests. Written for
  // Skoura from what the course teaches; nothing is copied from official
  // papers. These are the practice tests, so they ship in the app; the
  // certification questions never do.
  //
  // Markup: "[漢字|かんじ]" is a word with its reading, "{...}" is underlined.
  // The vocabulary section is drawn without furigana (it tests readings), so
  // its sentences are kana apart from the tested word.
  //
  // Every question lists `words`: the course words it uses, spelled as the
  // Vocab deck or the Kanji course spells them, so a test can check that the
  // exam only uses what Skoura teaches. Answer positions are spread evenly.

  const PAPERS = [
    {
      id: "practice-1",
      title: "Practice test 1",
      sections: {
        vocabulary: {
          "kanji-reading": [
            {
              id: "p1-v01",
              sentence: "この {[白|しろ]い} ねこは わたしの ねこです。",
              choices: ["しろい", "しらい", "しるい", "じろい"],
              answer: 0,
              words: ["白い", "猫", "私"],
              explain: "[白|しろ]い is read しろい: \"white\". \"This white cat is my cat.\""
            },
            {
              id: "p1-v02",
              sentence: "あしたの {[午後|ごご]}、ともだちが きます。",
              choices: ["ごうご", "ごご", "こご", "ごごう"],
              answer: 1,
              words: ["明日", "午後", "友達", "来る"],
              explain: "[午後|ごご] is read ごご, with two short syllables: \"afternoon\". \"A friend is coming tomorrow afternoon.\""
            },
            {
              id: "p1-v03",
              sentence: "らいねん {[外国|がいこく]}へ いきます。",
              choices: ["かいこく", "がいごく", "がいこく", "がいこぐ"],
              answer: 2,
              words: ["来年", "外国", "行く"],
              explain: "[外国|がいこく] is read がいこく: \"a foreign country\". \"I'm going abroad next year.\""
            },
            {
              id: "p1-v04",
              sentence: "{[九月|くがつ]}に にほんへ いきます。",
              choices: ["きゅうがつ", "くげつ", "きゅうげつ", "くがつ"],
              answer: 3,
              words: ["九月", "日本", "行く"],
              explain: "The month is [九月|くがつ], read く, not きゅう: \"September\". \"I'm going to Japan in September.\""
            },
            {
              id: "p1-v05",
              sentence: "あには {[大学|だいがく]}で えいごを べんきょうして います。",
              choices: ["だいがく", "たいがく", "だいかく", "おおがく"],
              answer: 0,
              words: ["兄", "大学", "英語", "勉強する"],
              explain: "[大学|だいがく] is read だいがく: \"university\". \"My older brother studies English at university.\""
            },
            {
              id: "p1-v06",
              sentence: "まいばん おんがくを {[聞|き]きます}。",
              choices: ["かきます", "ききます", "ひきます", "いきます"],
              answer: 1,
              words: ["毎晩", "音楽", "聞く"],
              explain: "[聞|き]きます is read ききます: \"listen\". \"I listen to music every evening.\""
            },
            {
              id: "p1-v07",
              sentence: "{[金曜日|きんようび]}に あいましょう。",
              choices: ["きにょうび", "ぎんようび", "きんようび", "きんようひ"],
              answer: 2,
              words: ["金曜日", "会う"],
              explain: "[金曜日|きんようび] is read きんようび, with び at the end: \"Friday\". \"Let's meet on Friday.\""
            }
          ],
          orthography: [
            {
              id: "p1-v08",
              sentence: "あしたは {がっこう}へ いきません。",
              reading: "がっこう",
              choices: ["字校", "学交", "学校", "字交"],
              answer: 2,
              words: ["明日", "学校", "行く"],
              explain: "がっこう is written [学校|がっこう]: \"school\". [字|じ] and [交|こう] only look like [学|がく] and [校|こう]. \"I'm not going to school tomorrow.\""
            },
            {
              id: "p1-v09",
              sentence: "まいあさ {ぱん}を たべます。",
              reading: "ぱん",
              choices: ["バン", "パソ", "ハン", "パン"],
              answer: 3,
              words: ["毎朝", "パン", "食べる"],
              explain: "ぱん is written パン, with the small circle (パ) and ン: \"bread\". \"I eat bread every morning.\""
            },
            {
              id: "p1-v10",
              sentence: "あの みちを {みぎ}へ まがって ください。",
              reading: "みぎ",
              choices: ["右", "石", "左", "若"],
              answer: 0,
              words: ["道", "右", "曲がる"],
              explain: "みぎ is written [右|みぎ]: \"right\". [左|ひだり] is \"left\". \"Please turn right at that street.\""
            },
            {
              id: "p1-v11",
              sentence: "{でんしゃ}で がっこうへ いきます。",
              reading: "でんしゃ",
              choices: ["雷車", "電車", "電東", "雪車"],
              answer: 1,
              words: ["電車", "学校", "行く"],
              explain: "でんしゃ is written [電車|でんしゃ]: \"train\". \"I go to school by train.\""
            },
            {
              id: "p1-v12",
              sentence: "あしたは にほんごの {てすと}が あります。",
              reading: "てすと",
              choices: ["テクト", "デスト", "テスド", "テスト"],
              answer: 3,
              words: ["明日", "日本語", "テスト", "有る"],
              explain: "てすと is written テスト: \"test\". \"There's a Japanese test tomorrow.\""
            }
          ],
          context: [
            {
              id: "p1-v13",
              sentence: "さむいですから、まどを （　　） ください。",
              choices: ["けして", "しめて", "のって", "おりて"],
              answer: 1,
              words: ["寒い", "窓", "消す", "閉める", "乗る", "降りる"],
              explain: "It's cold, so you close the window: まどを しめて ください. \"It's cold, so please close the window.\""
            },
            {
              id: "p1-v14",
              sentence: "この みせの ケーキは とても （　　） です。",
              choices: ["いそがしい", "わかい", "せまい", "おいしい"],
              answer: 3,
              words: ["店", "ケーキ", "とても", "忙しい", "若い", "狭い", "美味しい"],
              explain: "Only おいしい (\"tasty\") can describe a cake. \"The cakes at this shop are very good.\""
            },
            {
              id: "p1-v15",
              sentence: "きのうは あたまが （　　）、がっこうを やすみました。",
              choices: ["いたくて", "たかくて", "ながくて", "ひろくて"],
              answer: 0,
              words: ["昨日", "頭", "痛い", "高い", "長い", "広い", "学校", "休む"],
              explain: "あたまが いたい is \"to have a headache\". \"Yesterday I had a headache, so I stayed home from school.\""
            },
            {
              id: "p1-v16",
              sentence: "えんぴつが ３（　　） あります。",
              choices: ["まい", "さつ", "ぼん", "だい"],
              answer: 2,
              words: ["鉛筆", "枚", "冊", "三本", "台", "有る"],
              explain: "Long, thin things like pencils are counted with ほん; three is さんぼん. まい is for flat things, さつ for books, だい for machines. \"There are three pencils.\""
            },
            {
              id: "p1-v17",
              sentence: "へやが くらいですから、でんきを （　　） ください。",
              choices: ["けして", "あけて", "つけて", "かけて"],
              answer: 2,
              words: ["部屋", "暗い", "電気", "消す", "開ける", "つける", "かける"],
              explain: "In a dark room you turn the light on: でんきを つけて. けして would turn it off. \"The room is dark, so please turn on the light.\""
            },
            {
              id: "p1-v18",
              sentence: "（　　）で てがみを だしました。",
              choices: ["ゆうびんきょく", "ぎんこう", "びょういん", "としょかん"],
              answer: 0,
              words: ["郵便局", "銀行", "病院", "図書館", "手紙", "出す"],
              explain: "You send letters at the post office, ゆうびんきょく. \"I sent a letter at the post office.\""
            }
          ],
          paraphrase: [
            {
              id: "p1-v19",
              sentence: "{この へやは くらいです。}",
              choices: [
                "この へやは ひろくないです。",
                "この へやは しずかじゃないです。",
                "この へやは あかるくないです。",
                "この へやは きれいじゃないです。"
              ],
              answer: 2,
              words: ["部屋", "暗い", "広い", "しずか", "明るい", "綺麗"],
              explain: "くらい (\"dark\") means about the same as あかるくない (\"not bright\")."
            },
            {
              id: "p1-v20",
              sentence: "{おととい えいがを みました。}",
              choices: [
                "きのう えいがを みました。",
                "ふつかまえに えいがを みました。",
                "みっかまえに えいがを みました。",
                "ふつかあとに えいがを みました。"
              ],
              answer: 1,
              words: ["一昨日", "映画", "見る", "昨日", "二日", "三日", "前"],
              explain: "おととい is the day before yesterday: two days ago, ふつかまえ."
            },
            {
              id: "p1-v21",
              sentence: "{まいあさ しんぶんを よみます。}",
              choices: [
                "あさは ときどき しんぶんを よみます。",
                "ばんは いつも しんぶんを よみます。",
                "ひるは いつも しんぶんを よみます。",
                "あさは いつも しんぶんを よみます。"
              ],
              answer: 3,
              words: ["毎朝", "新聞", "読む", "朝", "時々", "晩", "昼", "いつも"],
              explain: "まいあさ (\"every morning\") means the same as あさは いつも (\"always in the morning\")."
            }
          ]
        },
        // Grammar and reading: kanji with furigana, as on the paper. Every
        // grammar question names the grammar points it tests (n5-grammar-data.js).
        "grammar-reading": {
          "grammar-form": [
            {
              id: "p1-g01",
              sentence: "[毎朝|まいあさ] パン（　　） [食|た]べます。",
              choices: ["に", "を", "で", "へ"],
              answer: 1,
              points: ["object-wo"],
              words: ["毎朝", "パン", "食べる"],
              explain: "What you eat is the object, marked with を. \"I eat bread every morning.\""
            },
            {
              id: "p1-g02",
              sentence: "[毎日|まいにち] バス（　　） [学校|がっこう]へ [行|い]きます。",
              choices: ["を", "の", "や", "で"],
              answer: 3,
              points: ["de-means"],
              words: ["毎日", "バス", "学校", "行く"],
              explain: "How you travel takes で: バスで. \"I go to school by bus every day.\""
            },
            {
              id: "p1-g03",
              sentence: "[机|つくえ]の [上|うえ]（　　） [本|ほん]が あります。",
              choices: ["に", "で", "を", "へ"],
              answer: 0,
              points: ["ni-core", "ga-aru"],
              words: ["机", "上", "本", "有る"],
              explain: "Where something is, with あります, takes に. で marks where an action happens. \"There is a book on the desk.\""
            },
            {
              id: "p1-g04",
              sentence: "[昨日|きのう]は とても （　　）。",
              choices: ["[寒|さむ]いです", "[寒|さむ]くないです", "[寒|さむ]かったです", "[寒|さむ]いでした"],
              answer: 2,
              points: ["i-past"],
              words: ["昨日", "とても", "寒い"],
              explain: "Yesterday is past: an い-adjective's past is 〜かったです. [寒|さむ]いでした is not Japanese. \"It was very cold yesterday.\""
            },
            {
              id: "p1-g05",
              sentence: "すみません、もう [一度|いちど] （　　） ください。",
              choices: ["[話|はな]して", "[話|はな]す", "[話|はな]した", "[話|はな]さない"],
              answer: 0,
              points: ["te-kudasai"],
              words: ["もう一度", "話す", "下さい"],
              explain: "A polite request is the て-form + ください. \"Excuse me, could you say it once more?\""
            },
            {
              id: "p1-g06",
              sentence: "[暑|あつ]いですね。[冷|つめ]たい ものが （　　）。",
              choices: ["[飲|の]みましょう", "[飲|の]んで います", "[飲|の]みませんか", "[飲|の]みたいです"],
              answer: 3,
              points: ["tai"],
              words: ["暑い", "冷たい", "物", "飲む"],
              explain: "〜たいです says what you want to do, and can take が: [冷|つめ]たい ものが [飲|の]みたいです. The others need を. \"It's hot, isn't it? I want something cold to drink.\""
            },
            {
              id: "p1-g07",
              sentence: "わたしは [犬|いぬ]（　　） [猫|ねこ]の ほうが [好|す]きです。",
              choices: ["から", "まで", "より", "だけ"],
              answer: 2,
              points: ["yori-hou-ga"],
              words: ["私", "犬", "猫", "好き"],
              explain: "〜より〜の ほうが compares two things. \"I like cats more than dogs.\""
            },
            {
              id: "p1-g08",
              sentence: "Ａ「[中山|なかやま]さんの かさは （　　）ですか。」\nＢ「あの くろい かさです。」",
              choices: ["どれ", "だれ", "どこ", "いつ"],
              answer: 0,
              points: ["dore"],
              words: ["傘", "黒い", "どれ", "誰", "どこ", "いつ"],
              explain: "B picks one umbrella out of several, so A asked どれ, \"which one\". \"Which is Nakayama's umbrella?\" \"That black one.\""
            },
            {
              id: "p1-g09",
              sentence: "[今|いま]、[雨|あめ]が （　　）。",
              choices: ["[降|ふ]りましょう", "[降|ふ]って います", "[降|ふ]りたいです", "[降|ふ]って ください"],
              answer: 1,
              points: ["teiru-progress"],
              words: ["今", "雨", "降る"],
              explain: "Something happening now is 〜て います. Rain can't \"want\" or be invited. \"It's raining now.\""
            }
          ],
          "sentence-order": [
            {
              id: "p1-g10",
              sentence: "きのう デパートへ ＿＿ ＿＿ ★ ＿＿ [行|い]きました。",
              choices: ["に", "[買|か]い", "[靴|くつ]", "を"],
              order: [2, 3, 1, 0],
              answer: 1,
              full: "きのう デパートへ [靴|くつ]を [買|か]いに [行|い]きました。",
              points: ["stem-ni-iku"],
              words: ["昨日", "デパート", "靴", "買う", "行く"],
              explain: "[靴|くつ]を [買|か]いに [行|い]きました: \"went to buy shoes\". The ★ is [買|か]い. \"Yesterday I went to the department store to buy shoes.\""
            },
            {
              id: "p1-g11",
              sentence: "[毎晩|まいばん] ＿＿ ＿＿ ★ ＿＿ [寝|ね]ます。",
              choices: ["から", "シャワー", "を", "[浴|あ]びて"],
              order: [1, 2, 3, 0],
              answer: 3,
              full: "[毎晩|まいばん] シャワーを [浴|あ]びてから [寝|ね]ます。",
              points: ["te-kara"],
              words: ["毎晩", "シャワー", "浴びる", "寝る"],
              explain: "〜てから says what comes first: シャワーを [浴|あ]びてから [寝|ね]ます. The ★ is [浴|あ]びて. \"Every evening I take a shower before I go to bed.\""
            },
            {
              id: "p1-g12",
              sentence: "Ａ「[中山|なかやま]さんは どの [人|ひと]ですか。」\nＢ「あの ＿＿ ＿＿ ★ ＿＿ [人|ひと]です。」",
              choices: ["かけて", "いる", "を", "めがね"],
              order: [3, 2, 0, 1],
              answer: 0,
              full: "Ａ「[中山|なかやま]さんは どの [人|ひと]ですか。」\nＢ「あの めがねを かけて いる [人|ひと]です。」",
              points: ["teiru-state", "ta-relative"],
              words: ["人", "眼鏡", "かける"],
              explain: "めがねを かけて いる [人|ひと]: \"the person wearing glasses\". The ★ is かけて. \"Which one is Nakayama?\" \"That person wearing glasses.\""
            },
            {
              id: "p1-g13",
              sentence: "[果物|くだもの] ＿＿ ＿＿ ★ ＿＿ [一番|いちばん] [好|す]きですか。",
              choices: ["[中|なか]", "[何|なに]が", "で", "の"],
              order: [3, 0, 2, 1],
              answer: 2,
              full: "[果物|くだもの]の [中|なか]で [何|なに]が [一番|いちばん] [好|す]きですか。",
              points: ["naka-de-ichiban"],
              words: ["果物", "中", "何", "一番", "好き"],
              explain: "〜の [中|なか]で [何|なに]が [一番|いちばん]: \"of all ..., which is the most\". The ★ is で. \"Which fruit do you like best?\""
            }
          ],
          "text-grammar": [
            {
              id: "p1-g14-text",
              intro: "マイクさんが [書|か]いた さくぶんです。",
              text: "わたしは [土曜日|どようび]に [友|とも]だちと [山|やま]へ [行|い]きました。[朝|あさ] [七時|しちじ]に [駅|えき]で 〈1〉。[電車|でんしゃ]の [中|なか]で いろいろな [話|はなし]を しました。[山|やま]は とても きれいでした。〈2〉、すこし [寒|さむ]かったです。[山|やま]の [上|うえ]で おべんとうを [食|た]べました。とても おいしかったです。\n[日曜日|にちようび]は つかれて いましたから、うちで 〈3〉。[来月|らいげつ]も 〈4〉 [山|やま]へ [行|い]きたいです。",
              words: ["作文", "土曜日", "友達", "山", "行く", "朝", "駅", "電車", "中", "色々", "話", "とても", "綺麗", "少し", "寒い", "上", "お弁当", "食べる", "美味しい", "日曜日", "疲れる", "うち", "来月"],
              questions: [
                {
                  id: "p1-g14",
                  choices: ["[会|あ]いました", "[会|あ]います", "[会|あ]いましょう", "[会|あ]って ください"],
                  answer: 0,
                  points: ["polite-past"],
                  words: ["会う"],
                  explain: "Mike is telling what happened on Saturday, so it is past: [駅|えき]で [会|あ]いました. \"We met at the station at seven.\""
                },
                {
                  id: "p1-g15",
                  choices: ["だから", "でも", "それから", "では"],
                  answer: 1,
                  points: ["shikashi"],
                  words: ["だから", "でも", "それから", "では"],
                  explain: "Beautiful, but a little cold: the two sentences contrast, so でも. \"The mountain was very beautiful. But it was a little cold.\""
                },
                {
                  id: "p1-g16",
                  choices: ["やすんで ください", "やすみましょう", "やすみませんでした", "やすみました"],
                  answer: 3,
                  points: ["polite-past", "kara-reason"],
                  words: ["休む"],
                  explain: "He was tired, so he rested: やすみました. \"On Sunday I was tired, so I rested at home.\""
                },
                {
                  id: "p1-g17",
                  choices: ["[友|とも]だちを", "[友|とも]だちに", "[友|とも]だちと", "[友|とも]だちが"],
                  answer: 2,
                  points: ["to-with", "tai"],
                  words: ["友達"],
                  explain: "Going together with someone takes と: [友|とも]だちと. \"Next month I want to go to the mountains with my friends again.\""
                }
              ]
            }
          ],
          "short-passage": [
            {
              id: "p1-r18-text",
              intro: "[学校|がっこう]で [学生|がくせい]が この メモを もらいました。",
              text: "みなさんへ\nあしたは [九時|くじ]に [駅|えき]の [前|まえ]に [来|き]て ください。バスで [山|やま]へ [行|い]きます。[山|やま]の [上|うえ]で、みんなで おべんとうを [食|た]べましょう。おべんとうと [水|みず]を もって きて ください。おかしは いりません。\n[中山|なかやま]",
              words: ["学校", "学生", "メモ", "もらう", "皆さん", "明日", "九時", "駅", "前", "来る", "バス", "山", "行く", "上", "みんな", "お弁当", "食べる", "水", "持つ", "お菓子", "要る"],
              questions: [
                {
                  id: "p1-r18",
                  prompt: "あした、[学生|がくせい]は [何|なに]を もって [行|い]きますか。",
                  choices: ["おべんとうと おかし", "[水|みず]と おかし", "おべんとうと [水|みず]", "おべんとうと [水|みず]と おかし"],
                  answer: 2,
                  words: ["明日", "学生", "何", "持つ", "行く", "お弁当", "お菓子", "水"],
                  explain: "The memo asks for a packed lunch and water, and says sweets are not needed (おかしは いりません)."
                }
              ]
            },
            {
              id: "p1-r19-text",
              intro: "リンさんに [中山|なかやま]さんから メールが [来|き]ました。",
              text: "リンさん\nあしたの パーティーは [六時|ろくじ]からです。わたしの うちは [駅|えき]から とおいですから、[五時|ごじ][半|はん]に [駅|えき]の [前|まえ]で [会|あ]いましょう。[飲|の]みものは わたしが [買|か]います。\n[中山|なかやま]",
              words: ["メール", "来る", "明日", "パーティー", "私", "うち", "駅", "遠い", "半", "前", "会う", "飲み物", "買う"],
              questions: [
                {
                  id: "p1-r19",
                  prompt: "リンさんは あした [何時|なんじ]に どこへ [行|い]きますか。",
                  choices: [
                    "[六時|ろくじ]に [中山|なかやま]さんの うちへ [行|い]きます。",
                    "[五時|ごじ][半|はん]に [駅|えき]の [前|まえ]へ [行|い]きます。",
                    "[五時|ごじ][半|はん]に [中山|なかやま]さんの うちへ [行|い]きます。",
                    "[六時|ろくじ]に [駅|えき]の [前|まえ]へ [行|い]きます。"
                  ],
                  answer: 1,
                  words: ["明日", "何時", "どこ", "行く", "半", "駅", "前", "うち"],
                  explain: "The party starts at six, but Nakayama's house is far from the station, so they meet in front of the station at half past five."
                }
              ]
            }
          ],
          "mid-passage": [
            {
              id: "p1-r20-text",
              intro: "リーさんが [書|か]いた ぶんしょうです。",
              text: "わたしは [先週|せんしゅう]の [日曜日|にちようび]に [初|はじ]めて [日本|にほん]の びょういんへ [行|い]きました。[土曜日|どようび]の [夜|よる]から [頭|あたま]が [痛|いた]くて、ねつも ありました。びょういんは うちの [近|ちか]くに あります。\n[日曜日|にちようび]でしたが、びょういんには [人|ひと]が たくさん いました。わたしは [一時間|いちじかん] まちました。おいしゃさんは やさしい [人|ひと]でした。[日本語|にほんご]は すこし むずかしかったですが、よく わかりました。\nくすりを もらって、[三時|さんじ]ごろ うちへ かえりました。それから くすりを [飲|の]んで、[夜|よる]まで [寝|ね]ました。[月曜日|げつようび]の [朝|あさ]は もう げんきでしたから、[学校|がっこう]へ [行|い]きました。",
              words: ["書く", "文章", "近く", "先週", "日曜日", "初めて", "日本", "病院", "行く", "土曜日", "夜", "頭", "痛い", "熱", "人", "沢山", "一時間", "待つ", "医者", "優しい", "日本語", "少し", "難しい", "よく", "分かる", "薬", "もらう", "ころ", "うち", "帰る", "それから", "飲む", "寝る", "月曜日", "朝", "もう", "元気", "学校"],
              questions: [
                {
                  id: "p1-r20",
                  prompt: "リーさんは どうして びょういんへ [行|い]きましたか。",
                  choices: [
                    "[日曜日|にちようび]で、ひまでしたから。",
                    "[友|とも]だちが びょういんに いましたから。",
                    "くすりを [買|か]いたかったですから。",
                    "[頭|あたま]が [痛|いた]くて、ねつも ありましたから。"
                  ],
                  answer: 3,
                  words: ["どうして", "病院", "行く", "日曜日", "ひま", "頭", "痛い", "熱", "友達", "薬", "買う"],
                  explain: "From Saturday night Lee had a headache and a fever, so on Sunday Lee went to the hospital."
                },
                {
                  id: "p1-r21",
                  prompt: "リーさんは [月曜日|げつようび]に [何|なに]を しましたか。",
                  choices: [
                    "びょういんへ [行|い]きました。",
                    "[一日|いちにち] [寝|ね]ました。",
                    "くすりを もらいました。",
                    "[学校|がっこう]へ [行|い]きました。"
                  ],
                  answer: 3,
                  words: ["月曜日", "何", "する", "病院", "行く", "一日", "寝る", "薬", "もらう", "学校"],
                  explain: "On Monday morning Lee felt well again, so Lee went to school. The hospital and the medicine were on Sunday."
                }
              ]
            }
          ],
          information: [
            {
              id: "p1-r22-text",
              instruction: "つぎの ぶんを [読|よ]んで、「レストラン さくらの メニュー」を [見|み]て、しつもんに こたえて ください。こたえは １・２・３・４から いちばん いい ものを [一|ひと]つ えらんで ください。",
              text: "ヤンさんは [土曜日|どようび]の [昼|ひる]、[友|とも]だちと [二人|ふたり]で レストラン さくらへ [行|い]きます。ヤンさんは にくが [好|す]きです。[友|とも]だちは [魚|さかな]が [好|す]きです。[二人|ふたり]は おなじ [定食|ていしょく]を [食|た]べたいです。[千円|せんえん]より [高|たか]い [定食|ていしょく]は [食|た]べません。",
              material: {
                title: "レストラン さくらの メニュー",
                columns: ["[定食|ていしょく]", "りょうり", "[円|えん]"],
                rows: [
                  ["Ａ[定食|ていしょく]", "にくと やさい", "８００"],
                  ["Ｂ[定食|ていしょく]", "にくと [魚|さかな]", "１２００"],
                  ["Ｃ[定食|ていしょく]", "にくと [魚|さかな]", "９００"],
                  ["Ｄ[定食|ていしょく]", "にくと [魚|さかな]", "８５０"]
                ],
                notes: ["Ｄ[定食|ていしょく]は [月曜日|げつようび]から [金曜日|きんようび]までです。"]
              },
              words: ["メニュー", "土曜日", "昼", "友達", "二人", "レストラン", "行く", "肉", "好き", "魚", "同じ", "定食", "食べる", "千円", "高い", "料理", "円", "野菜", "月曜日", "金曜日"],
              questions: [
                {
                  id: "p1-r22",
                  prompt: "[二人|ふたり]は どの [定食|ていしょく]を [食|た]べますか。",
                  choices: ["Ａ[定食|ていしょく]", "Ｂ[定食|ていしょく]", "Ｃ[定食|ていしょく]", "Ｄ[定食|ていしょく]"],
                  answer: 2,
                  words: ["二人", "定食", "食べる"],
                  explain: "They need meat and fish in one set meal, for 1000 yen or less, on a Saturday. A has no fish, B costs 1200 yen, and D is only served Monday to Friday. C fits."
                }
              ]
            }
          ]
        },
        // Listening: what the app says aloud (n5-exam-engine.js
        // listeningScript). Speakers: F a woman, M a man, F2 a second woman,
        // T a teacher; a narrator reads the situations and questions. The
        // paper shows only the choices (もんだい１ and ２), a picture
        // (もんだい３) or nothing (もんだい４), as on the real test.
        listening: {
          task: [
            {
              id: "p1-l01",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は [何|なに]を [買|か]いますか。",
              lines: [
                ["F", "パンを [二|ふた]つと ぎゅうにゅうを [買|か]って きて ください。"],
                ["M", "はい。たまごも [買|か]いますか。"],
                ["F", "たまごは まだ ありますから、いいです。"]
              ],
              choices: ["パンと ぎゅうにゅう", "パンと たまご", "ぎゅうにゅうと たまご", "パンと ぎゅうにゅうと たまご"],
              answer: 0,
              words: ["女の人", "男の人", "話す", "何", "買う", "パン", "二つ", "牛乳", "卵", "まだ", "有る", "いい"],
              explain: "She asks for bread and milk. Eggs: there are still some at home, so he doesn't need to buy them."
            },
            {
              id: "p1-l02",
              intro: "[先生|せんせい]が [学生|がくせい]に [話|はな]して います。",
              prompt: "[学生|がくせい]は あした [何時|なんじ]に [学校|がっこう]へ [来|き]ますか。",
              lines: [
                ["T", "あしたは テストが あります。テストは [九時|くじ]からです。[八時|はちじ][半|はん]に [来|き]て ください。"],
                ["F", "[八時|はちじ][半|はん]ですね。"],
                ["T", "はい、そうです。"]
              ],
              choices: ["[八時|はちじ]", "[八時|はちじ][半|はん]", "[九時|くじ]", "[九時|くじ][半|はん]"],
              answer: 1,
              words: ["先生", "学生", "話す", "明日", "何時", "学校", "来る", "テスト", "九時", "半", "そう"],
              explain: "The test starts at nine, but the teacher asks the students to come at half past eight."
            },
            {
              id: "p1-l03",
              intro: "[男|おとこ]の[人|ひと]と [女|おんな]の[人|ひと]が [話|はな]して います。",
              prompt: "[女|おんな]の[人|ひと]は はじめに [何|なに]を しますか。",
              lines: [
                ["M", "もう [六時|ろくじ]ですね。ごはんを [作|つく]りましょうか。"],
                ["F", "ええ。でも、その [前|まえ]に [買|か]いものに [行|い]かなくちゃ。やさいが ありません。"],
                ["M", "じゃ、わたしは せんたくを します。"],
                ["F", "おねがいします。"]
              ],
              choices: ["ごはんを [作|つく]ります。", "[買|か]いものに [行|い]きます。", "せんたくを します。", "おさらを あらいます。"],
              answer: 1,
              words: ["男の人", "女の人", "話す", "初めに", "何", "する", "もう", "御飯", "作る", "ええ", "でも", "前", "買い物", "行く", "野菜", "有る", "じゃ", "私", "洗濯", "おねがいします", "お皿", "洗う"],
              explain: "Before cooking, she has to go shopping: there are no vegetables. The man is the one doing the laundry."
            },
            {
              id: "p1-l04",
              intro: "[駅|えき]で [男|おとこ]の[人|ひと]と [女|おんな]の[人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は どの バスに [乗|の]りますか。",
              lines: [
                ["M", "すみません。[大学|だいがく]へ [行|い]く バスは どれですか。"],
                ["F", "さんばんと ごばんです。ごばんの ほうが はやいですよ。"],
                ["M", "じゃ、ごばんに [乗|の]ります。"],
                ["F", "あ、でも、ごばんは [土曜日|どようび]は ありません。[今日|きょう]は [土曜日|どようび]ですよ。"],
                ["M", "そうですか。じゃ、さんばんに [乗|の]ります。"]
              ],
              choices: ["ごばん", "にばん", "はちばん", "さんばん"],
              answer: 3,
              words: ["駅", "男の人", "女の人", "話す", "乗る", "バス", "すみません", "大学", "行く", "どれ", "番", "早い", "じゃ", "でも", "土曜日", "有る", "今日", "そう"],
              explain: "Number 5 is faster, but it doesn't run on Saturdays, and today is Saturday, so he takes number 3."
            },
            {
              id: "p1-l05",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [電話|でんわ]で [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は あした [何|なに]を [持|も]って [行|い]きますか。",
              lines: [
                ["F", "あしたは [山|やま]へ [行|い]きますね。おべんとうは わたしが [作|つく]ります。"],
                ["M", "ありがとう。じゃ、わたしは [飲|の]みものを [持|も]って [行|い]きます。"],
                ["F", "[飲|の]みものは [中山|なかやま]さんが [持|も]って きますよ。"],
                ["M", "そうですか。じゃ、くだものを [持|も]って [行|い]きます。"]
              ],
              choices: ["おべんとう", "[飲|の]みもの", "くだもの", "おかし"],
              answer: 2,
              words: ["女の人", "男の人", "電話", "話す", "明日", "何", "持つ", "行く", "山", "お弁当", "私", "作る", "ありがとう", "じゃ", "飲み物", "来る", "そう", "果物", "お菓子"],
              explain: "She is making the packed lunches and Nakayama is bringing the drinks, so he brings fruit."
            },
            {
              id: "p1-l06",
              intro: "[先生|せんせい]が [話|はな]して います。",
              prompt: "[学生|がくせい]は しゅくだいを いつ [出|だ]しますか。",
              lines: [
                ["T", "しゅくだいは [来週|らいしゅう]の [月曜日|げつようび]に [出|だ]して ください。あ、[月曜日|げつようび]は やすみですね。じゃ、[火曜日|かようび]に [出|だ]して ください。"]
              ],
              choices: ["[今週|こんしゅう]の [金曜日|きんようび]", "[来週|らいしゅう]の [月曜日|げつようび]", "[来週|らいしゅう]の [火曜日|かようび]", "[来週|らいしゅう]の [水曜日|すいようび]"],
              answer: 2,
              words: ["先生", "話す", "学生", "宿題", "いつ", "出す", "来週", "月曜日", "休み", "じゃ", "火曜日", "今週", "金曜日", "水曜日"],
              explain: "Monday is a holiday, so the teacher changes the day to Tuesday next week."
            },
            {
              id: "p1-l07",
              intro: "[店|みせ]で [男|おとこ]の[人|ひと]と [店|みせ]の [人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は どこに すわりますか。",
              lines: [
                ["F", "いらっしゃいませ。どうぞ、こちらへ。"],
                ["M", "すみません、まどの ちかくが いいんですが。"],
                ["F", "まどの ちかくは もう [人|ひと]が います。ドアの ちかくは どうですか。"],
                ["M", "じゃ、そこで いいです。"]
              ],
              choices: ["まどの ちかく", "テレビの [前|まえ]", "[入口|いりぐち]の [前|まえ]", "ドアの ちかく"],
              answer: 3,
              words: ["店", "男の人", "人", "話す", "どこ", "座る", "いらっしゃいませ", "どうぞ", "こちら", "すみません", "窓", "近く", "いい", "もう", "ドア", "じゃ", "そこ", "テレビ", "前", "入口"],
              explain: "The seats by the window are taken, so he sits by the door."
            }
          ],
          "key-point": [
            {
              id: "p1-l08",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]の たんじょうびは いつですか。",
              lines: [
                ["F", "[中山|なかやま]さんの たんじょうびは いつですか。"],
                ["M", "[四月|しがつ][八日|ようか]です。"],
                ["F", "え、[四日|よっか]ですか。"],
                ["M", "いいえ、[八日|ようか]です。"]
              ],
              choices: ["[四月|しがつ][八日|ようか]", "[四月|しがつ][四日|よっか]", "[八月|はちがつ][四日|よっか]", "[八月|はちがつ][八日|ようか]"],
              answer: 0,
              words: ["女の人", "男の人", "話す", "誕生日", "いつ", "四月", "八日", "四日", "八月"],
              explain: "His birthday is April 8th (しがつ ようか). She mishears it as the 4th, and he corrects her."
            },
            {
              id: "p1-l09",
              intro: "[男|おとこ]の[人|ひと]と [女|おんな]の[人|ひと]が [話|はな]して います。",
              prompt: "[女|おんな]の[人|ひと]は どうして きのう [学校|がっこう]を やすみましたか。",
              lines: [
                ["M", "きのうは どうしましたか。"],
                ["F", "[母|はは]が びょうきでしたから、うちに いました。"],
                ["M", "そうですか。だいじょうぶですか。"],
                ["F", "はい、もう げんきです。"]
              ],
              choices: ["[頭|あたま]が いたかったから", "テストが あったから", "ねつが あったから", "おかあさんが びょうきだったから"],
              answer: 3,
              words: ["男の人", "女の人", "話す", "どうして", "昨日", "学校", "休む", "母", "病気", "うち", "居る", "そう", "大丈夫", "もう", "元気", "頭", "痛い", "お母さん", "テスト", "有る", "熱"],
              explain: "Her mother was ill, so she stayed at home. She was not ill herself."
            },
            {
              id: "p1-l10",
              intro: "[店|みせ]で [女|おんな]の[人|ひと]と [店|みせ]の [人|ひと]が [話|はな]して います。",
              prompt: "[女|おんな]の[人|ひと]は りんごを いくつ [買|か]いますか。",
              lines: [
                ["F", "すみません、りんごを [五|いつ]つ ください。"],
                ["M", "すみません。[今日|きょう]は [三|みっ]つだけです。"],
                ["F", "じゃ、[三|みっ]つ ください。それから、この パンも ください。"]
              ],
              choices: ["[五|いつ]つ", "[二|ふた]つ", "[三|みっ]つ", "[四|よっ]つ"],
              answer: 2,
              words: ["店", "女の人", "人", "話す", "りんご", "いくつ", "買う", "すみません", "五つ", "下さい", "今日", "三つ", "だけ", "じゃ", "それから", "この", "パン", "二つ", "四つ"],
              explain: "She wanted five, but the shop only has three today, so she buys three."
            },
            {
              id: "p1-l11",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は [日曜日|にちようび]に [何|なに]を しましたか。",
              lines: [
                ["F", "[日曜日|にちようび]は [何|なに]を しましたか。"],
                ["M", "[友|とも]だちと テニスを する つもりでしたが、[雨|あめ]でしたから、うちで [本|ほん]を [読|よ]みました。"],
                ["F", "そうですか。わたしは えいがを [見|み]に [行|い]きました。"]
              ],
              choices: ["テニスを しました。", "えいがを [見|み]ました。", "[友|とも]だちに [会|あ]いました。", "[本|ほん]を [読|よ]みました。"],
              answer: 3,
              words: ["女の人", "男の人", "話す", "日曜日", "何", "する", "友達", "テニス", "雨", "うち", "本", "読む", "そう", "私", "映画", "見る", "行く", "会う"],
              explain: "He meant to play tennis, but it rained, so he read a book at home. The woman is the one who saw a film."
            },
            {
              id: "p1-l12",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[女|おんな]の[人|ひと]の うちは どこですか。",
              lines: [
                ["M", "[中山|なかやま]さんの うちは どこですか。"],
                ["F", "[駅|えき]の [前|まえ]の [銀行|ぎんこう]の となりです。"],
                ["M", "[銀行|ぎんこう]の となりですか。"],
                ["F", "ええ。[右|みぎ]が [銀行|ぎんこう]で、[左|ひだり]が ゆうびんきょくです。"]
              ],
              choices: ["[銀行|ぎんこう]と ゆうびんきょくの [間|あいだ]", "[駅|えき]と [銀行|ぎんこう]の [間|あいだ]", "[駅|えき]の [中|なか]", "ゆうびんきょくの [前|まえ]"],
              answer: 0,
              words: ["女の人", "男の人", "話す", "うち", "どこ", "駅", "前", "銀行", "隣", "ええ", "右", "左", "郵便局", "間", "中"],
              explain: "Her house is next to the bank, with the bank on the right and the post office on the left: between the two."
            },
            {
              id: "p1-l13",
              intro: "[男|おとこ]の[人|ひと]と [女|おんな]の[人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は [毎朝|まいあさ] [何|なに]を [飲|の]みますか。",
              lines: [
                ["F", "[毎朝|まいあさ] コーヒーを [飲|の]みますか。"],
                ["M", "いいえ、コーヒーは [好|す]きじゃないんです。[毎朝|まいあさ] おちゃを [飲|の]みます。"],
                ["F", "ぎゅうにゅうは [飲|の]みますか。"],
                ["M", "ぎゅうにゅうは [昼|ひる]ごはんの ときに [飲|の]みます。"]
              ],
              choices: ["コーヒー", "ぎゅうにゅう", "ジュース", "おちゃ"],
              answer: 3,
              words: ["男の人", "女の人", "話す", "毎朝", "何", "飲む", "コーヒー", "好き", "お茶", "牛乳", "昼御飯", "時", "ジュース"],
              explain: "He doesn't like coffee and drinks tea every morning. Milk is for lunch."
            }
          ],
          expression: [
            {
              id: "p1-l14",
              intro: "これから ごはんを [食|た]べます。",
              prompt: "[女|おんな]の[子|こ]は [何|なん]と [言|い]いますか。",
              picture: "deck-itadakimasu_girl",
              speaker: "F",
              choices: ["いただきます。", "ごちそうさまでした。", "いってきます。"],
              answer: 0,
              words: ["女の子", "御飯", "食べる", "何", "言う", "いただきます", "ごちそうさまでした", "いってきます"],
              explain: "Before a meal you say いただきます. ごちそうさまでした is said after it."
            },
            {
              id: "p1-l15",
              intro: "うちに かえりました。",
              prompt: "[男|おとこ]の[人|ひと]は [何|なん]と [言|い]いますか。",
              picture: "deck-home_kitaku_man",
              speaker: "M",
              choices: ["いってきます。", "ただいま。", "おかえりなさい。"],
              answer: 1,
              words: ["男の人", "うち", "帰る", "何", "言う", "いってきます", "ただいま", "おかえりなさい"],
              explain: "Coming home, you say ただいま. The family answers おかえりなさい."
            },
            {
              id: "p1-l16",
              intro: "[部屋|へや]に [入|はい]ります。",
              prompt: "[男|おとこ]の[人|ひと]は [何|なん]と [言|い]いますか。",
              picture: "knocking-man",
              speaker: "M",
              choices: ["いらっしゃいませ。", "おかえりなさい。", "しつれいします。"],
              answer: 2,
              words: ["男の人", "部屋", "入る", "何", "言う", "いらっしゃいませ", "おかえりなさい", "しつれいします"],
              explain: "Going into someone's room, you say しつれいします. いらっしゃいませ is what a shop says to customers."
            },
            {
              id: "p1-l17",
              intro: "ごはんを [食|た]べました。",
              prompt: "[男|おとこ]の[子|こ]は [何|なん]と [言|い]いますか。",
              picture: "deck-gochisousama_boy",
              speaker: "M",
              choices: ["いただきます。", "ごちそうさまでした。", "おやすみなさい。"],
              answer: 1,
              words: ["男の子", "御飯", "食べる", "何", "言う", "いただきます", "ごちそうさまでした", "おやすみなさい"],
              explain: "After a meal you say ごちそうさまでした."
            },
            {
              id: "p1-l18",
              intro: "[家族|かぞく]が [出|で]かけます。",
              prompt: "[お母|おかあ]さんは [何|なん]と [言|い]いますか。",
              picture: "deck-syufu_miokuri",
              speaker: "F",
              choices: ["ただいま。", "いってきます。", "いってらっしゃい。"],
              answer: 2,
              words: ["お母さん", "家族", "出かける", "何", "言う", "ただいま", "いってきます", "いってらっしゃい"],
              explain: "Seeing someone off, you say いってらっしゃい. The person leaving says いってきます."
            }
          ],
          response: [
            {
              id: "p1-l19",
              lines: [["F", "あしたは [何曜日|なんようび]ですか。"]],
              speaker: "M",
              choices: ["[土曜日|どようび]です。", "[三日|みっか]です。", "[九時|くじ]です。"],
              answer: 0,
              words: ["明日", "何曜日", "土曜日", "三日", "九時"],
              explain: "なんようび asks for the day of the week: Saturday. みっか is a date and くじ a time."
            },
            {
              id: "p1-l20",
              lines: [["M", "その かばん、すてきですね。"]],
              speaker: "F",
              choices: ["どういたしまして。", "ありがとうございます。", "すみません。"],
              answer: 1,
              words: ["その", "かばん", "素敵", "どういたしまして", "ありがとうございます", "すみません"],
              explain: "To a compliment you say thank you: ありがとうございます. どういたしまして answers a thank-you."
            },
            {
              id: "p1-l21",
              lines: [["F", "コーヒーと こうちゃと、どちらが いいですか。"]],
              speaker: "M",
              choices: ["はい、そうです。", "どちらも ありません。", "こうちゃを おねがいします。"],
              answer: 2,
              words: ["コーヒー", "紅茶", "どちら", "いい", "そう", "有る", "おねがいします"],
              explain: "Offered coffee or tea, you choose one: こうちゃを おねがいします."
            },
            {
              id: "p1-l22",
              lines: [["M", "いっしょに えいがを [見|み]ませんか。"]],
              speaker: "F",
              choices: ["ええ、[見|み]ましょう。", "いいえ、[見|み]ませんでした。", "はい、[見|み]て ください。"],
              answer: 0,
              words: ["一緒", "映画", "見る", "ええ"],
              explain: "〜ませんか is an invitation; ええ、[見|み]ましょう accepts it."
            },
            {
              id: "p1-l23",
              lines: [["F", "きのう どこへ [行|い]きましたか。"]],
              speaker: "M",
              choices: ["デパートへ [行|い]きます。", "デパートへ [行|い]きました。", "デパートが [好|す]きです。"],
              answer: 1,
              words: ["昨日", "どこ", "行く", "デパート", "好き"],
              explain: "She asks about yesterday, so the answer is past: [行|い]きました."
            },
            {
              id: "p1-l24",
              lines: [["F", "[毎朝|まいあさ] どうやって [学校|がっこう]へ [来|き]ますか。"]],
              speaker: "M",
              choices: ["[八時|はちじ]に [来|き]ます。", "[友|とも]だちと [来|き]ます。", "バスで [来|き]ます。"],
              answer: 2,
              words: ["毎朝", "どうやって", "学校", "来る", "友達", "バス"],
              explain: "どうやって asks how you travel: バスで, \"by bus\"."
            }
          ]
        }
      }
    },
    {
      id: "practice-2",
      title: "Practice test 2",
      sections: {
        vocabulary: {
          "kanji-reading": [
            {
              id: "p2-v01",
              sentence: "この みせの パンは {[安|やす]い}です。",
              choices: ["やすい", "やさい", "あすい", "やしい"],
              answer: 0,
              words: ["この", "店", "パン", "安い"],
              explain: "[安|やす]い is read やすい: \"cheap\". やさい is a different word, \"vegetables\". \"The bread at this shop is cheap.\""
            },
            {
              id: "p2-v02",
              sentence: "{[毎週|まいしゅう]} にちようびに テニスを します。",
              choices: ["まいしゅ", "まいしゅう", "まいじゅう", "めいしゅう"],
              answer: 1,
              words: ["毎週", "日曜日", "テニス", "する"],
              explain: "[毎週|まいしゅう] is read まいしゅう, with a long う: \"every week\". \"I play tennis every Sunday.\""
            },
            {
              id: "p2-v03",
              sentence: "あしたは {[天気|てんき]}が いいでしょう。",
              choices: ["でんき", "てんぎ", "てんき", "てんけ"],
              answer: 2,
              words: ["明日", "天気", "いい"],
              explain: "[天気|てんき] is read てんき: \"weather\". でんき is [電気|でんき], \"electricity\". \"The weather will probably be good tomorrow.\""
            },
            {
              id: "p2-v04",
              sentence: "えきの {[北|きた]}に こうえんが あります。",
              choices: ["ぎた", "きだ", "きな", "きた"],
              answer: 3,
              words: ["駅", "北", "公園", "有る"],
              explain: "[北|きた] is read きた: \"north\". \"There is a park to the north of the station.\""
            },
            {
              id: "p2-v05",
              sentence: "{[先月|せんげつ]} にほんへ きました。",
              choices: ["せんがつ", "せんげつ", "ぜんげつ", "せんけつ"],
              answer: 1,
              words: ["先月", "日本", "来る"],
              explain: "[先月|せんげつ] is read せんげつ: \"last month\". [月|がつ] is only for the names of months ([九月|くがつ]). \"I came to Japan last month.\""
            },
            {
              id: "p2-v06",
              sentence: "{[水曜日|すいようび]}に かいものに いきます。",
              choices: ["みずようび", "すいようひ", "すいようび", "すいようぴ"],
              answer: 2,
              words: ["水曜日", "買い物", "行く"],
              explain: "[水曜日|すいようび] is read すいようび: \"Wednesday\". \"I go shopping on Wednesday.\""
            },
            {
              id: "p2-v07",
              sentence: "えきで ともだちに {[会|あ]いました}。",
              choices: ["あいました", "かいました", "いいました", "わいました"],
              answer: 0,
              words: ["駅", "友達", "会う"],
              explain: "[会|あ]いました is read あいました: \"met\". \"I met a friend at the station.\""
            }
          ],
          orthography: [
            {
              id: "p2-v08",
              sentence: "えきの {ひだり}に ぎんこうが あります。",
              reading: "ひだり",
              choices: ["石", "左", "友", "在"],
              answer: 1,
              words: ["駅", "左", "銀行", "有る"],
              explain: "ひだり is written [左|ひだり]: \"left\". [友|とも] and the others only look like it. \"There is a bank to the left of the station.\""
            },
            {
              id: "p2-v09",
              sentence: "まいあさ {こーひー}を のみます。",
              reading: "こーひー",
              choices: ["コーヒ", "ユーヒー", "コヒー", "コーヒー"],
              answer: 3,
              words: ["毎朝", "コーヒー", "飲む"],
              explain: "こーひー is written コーヒー, with both long marks: \"coffee\". \"I drink coffee every morning.\""
            },
            {
              id: "p2-v10",
              sentence: "この {ほん}は たかいです。",
              reading: "ほん",
              choices: ["本", "木", "末", "未"],
              answer: 0,
              words: ["この", "本", "高い"],
              explain: "ほん is written [本|ほん]: \"book\". [木|き] is \"tree\"; the others only look like it. \"This book is expensive.\""
            },
            {
              id: "p2-v11",
              sentence: "{まいにち} にほんごを べんきょうします。",
              reading: "まいにち",
              choices: ["母日", "海日", "毎日", "毎目"],
              answer: 2,
              words: ["毎日", "日本語", "勉強する"],
              explain: "まいにち is written [毎日|まいにち]: \"every day\". \"I study Japanese every day.\""
            },
            {
              id: "p2-v12",
              sentence: "この {かわ}は きれいです。",
              reading: "かわ",
              choices: ["州", "川", "水", "小"],
              answer: 1,
              words: ["この", "川", "綺麗"],
              explain: "かわ is written [川|かわ]: \"river\". \"This river is clean.\""
            }
          ],
          context: [
            {
              id: "p2-v13",
              sentence: "（　　）が ふって いますから、かさを もって いきます。",
              choices: ["あめ", "かぜ", "はな", "そら"],
              answer: 0,
              words: ["雨", "風", "花", "空", "降る", "傘", "持つ", "行く"],
              explain: "Only rain falls (ふる) and needs an umbrella: あめが ふって います. \"It's raining, so I'm taking an umbrella.\""
            },
            {
              id: "p2-v14",
              sentence: "わたしは まいばん ７じかんぐらい （　　）。",
              choices: ["のみます", "あいます", "ねます", "ききます"],
              answer: 2,
              words: ["私", "毎晩", "時間", "くらい", "飲む", "会う", "寝る", "聞く"],
              explain: "Seven hours every night is how long you sleep: ねます. \"I sleep about seven hours every night.\""
            },
            {
              id: "p2-v15",
              sentence: "この こうえんは （　　）ですから、こどもが たくさん あそんで います。",
              choices: ["せまい", "ひろい", "くらい", "ふるい"],
              answer: 1,
              words: ["この", "公園", "狭い", "広い", "暗い", "古い", "子供", "沢山", "遊ぶ"],
              explain: "Lots of children can play there because the park is big: ひろい. \"This park is big, so lots of children are playing in it.\""
            },
            {
              id: "p2-v16",
              sentence: "へやに はいる まえに、くつを （　　）。",
              choices: ["きます", "かけます", "はきます", "ぬぎます"],
              answer: 3,
              words: ["部屋", "入る", "前", "靴", "着る", "掛ける", "はく", "脱ぐ"],
              explain: "Before going into a room in Japan you take your shoes off: くつを ぬぎます. はきます is putting them on. \"I take off my shoes before I go into the room.\""
            },
            {
              id: "p2-v17",
              sentence: "ノートが ２（　　） あります。",
              choices: ["さつ", "まい", "ほん", "だい"],
              answer: 0,
              words: ["ノート", "冊", "枚", "本", "台", "有る"],
              explain: "Notebooks and books are counted with さつ. \"There are two notebooks.\""
            },
            {
              id: "p2-v18",
              sentence: "（　　）で コーヒーを のみました。",
              choices: ["びょういん", "ゆうびんきょく", "きっさてん", "ぎんこう"],
              answer: 2,
              words: ["病院", "郵便局", "喫茶店", "銀行", "コーヒー", "飲む"],
              explain: "You drink coffee at a café: きっさてん. \"I had a coffee at a café.\""
            }
          ],
          paraphrase: [
            {
              id: "p2-v19",
              sentence: "{あの みせは やすいです。}",
              choices: [
                "あの みせは ひろくないです。",
                "あの みせは ちかくないです。",
                "あの みせは しずかじゃないです。",
                "あの みせは たかくないです。"
              ],
              answer: 3,
              words: ["あの", "店", "安い", "広い", "近い", "しずか", "高い"],
              explain: "やすい (\"cheap\") means about the same as たかくない (\"not expensive\")."
            },
            {
              id: "p2-v20",
              sentence: "{わたしは あさごはんを たべませんでした。}",
              choices: [
                "わたしは あさ なにも たべませんでした。",
                "わたしは あさ たくさん たべました。",
                "わたしは ばん なにも たべませんでした。",
                "わたしは あさ すこし たべました。"
              ],
              answer: 0,
              words: ["私", "朝御飯", "食べる", "朝", "何も", "沢山", "晩", "少し"],
              explain: "Not eating breakfast means eating nothing in the morning: あさ なにも たべませんでした."
            },
            {
              id: "p2-v21",
              sentence: "{あしたは やすみです。}",
              choices: [
                "あしたは がっこうへ いきます。",
                "あしたは がっこうへ いきません。",
                "きのうは がっこうへ いきませんでした。",
                "あしたは しごとが たくさん あります。"
              ],
              answer: 1,
              words: ["明日", "休み", "学校", "行く", "昨日", "仕事", "沢山", "有る"],
              explain: "A day off tomorrow: no school tomorrow, がっこうへ いきません."
            }
          ]
        },
        "grammar-reading": {
          "grammar-form": [
            {
              id: "p2-g01",
              sentence: "わたしは [犬|いぬ]（　　） [好|す]きです。",
              choices: ["と", "が", "に", "で"],
              answer: 1,
              points: ["suki"],
              words: ["私", "犬", "好き"],
              explain: "What you like takes が: [犬|いぬ]が [好|す]きです. \"I like dogs.\""
            },
            {
              id: "p2-g02",
              sentence: "[日曜日|にちようび]は どこへ（　　） [行|い]きませんでした。",
              choices: ["が", "を", "も", "は"],
              answer: 2,
              points: ["indefinite-words"],
              words: ["日曜日", "どこ", "行く"],
              explain: "どこへも with a negative verb means \"(not) anywhere\". \"On Sunday I didn't go anywhere.\""
            },
            {
              id: "p2-g03",
              sentence: "[駅|えき]から [学校|がっこう]（　　） あるいて １０ぷんです。",
              choices: ["まで", "を", "が", "や"],
              answer: 0,
              points: ["made-noun", "kara-origin"],
              words: ["駅", "学校", "歩く"],
              explain: "〜から〜まで is \"from ... to ...\". \"It's a ten-minute walk from the station to the school.\""
            },
            {
              id: "p2-g04",
              sentence: "[部屋|へや]を きれいに （　　）。",
              choices: ["しました", "なりました", "ありました", "いました"],
              answer: 0,
              points: ["adjective-adverb"],
              words: ["部屋", "綺麗", "する", "なる", "有る", "居る"],
              explain: "With を, you make something clean: きれいに しました. なりました would need が. \"I cleaned the room.\""
            },
            {
              id: "p2-g05",
              sentence: "あした テストが ありますから、[今日|きょう]は [早|はや]く （　　） ほうが いいです。",
              choices: ["ねます", "ねて", "ねない", "ねた"],
              answer: 3,
              points: ["ta-hou-ga-ii"],
              words: ["明日", "テスト", "有る", "今日", "早い", "寝る"],
              explain: "Advice is the た-form + ほうが いいです. ねない would say the opposite of what the test needs. \"There's a test tomorrow, so you'd better go to bed early today.\""
            },
            {
              id: "p2-g06",
              sentence: "Ａ「もう [昼|ひる]ごはんを [食|た]べましたか。」\nＢ「いいえ、（　　） [食|た]べて いません。」",
              choices: ["もう", "よく", "まだ", "とても"],
              answer: 2,
              points: ["mada-teinai"],
              words: ["もう", "昼", "御飯", "食べる", "よく", "まだ", "とても"],
              explain: "Not yet is まだ + 〜て いません. \"Have you had lunch yet?\" \"No, not yet.\""
            },
            {
              id: "p2-g07",
              sentence: "わたしは [友|とも]だち（　　） [本|ほん]を もらいました。",
              choices: ["を", "で", "へ", "に"],
              answer: 3,
              points: ["morau"],
              words: ["私", "友達", "本", "もらう"],
              explain: "The person you receive from takes に with もらう. \"I got a book from a friend.\""
            },
            {
              id: "p2-g08",
              sentence: "[雨|あめ]が [降|ふ]って いますから、[外|そと]で あそばない（　　） ください。",
              choices: ["で", "て", "に", "を"],
              answer: 0,
              points: ["naide-kudasai"],
              words: ["雨", "降る", "外", "遊ぶ"],
              explain: "Asking someone not to do something is 〜ないで ください. \"It's raining, so please don't play outside.\""
            },
            {
              id: "p2-g09",
              sentence: "わたしの [部屋|へや]は [兄|あに]の [部屋|へや]（　　） ひろいです。",
              choices: ["から", "より", "ほど", "だけ"],
              answer: 1,
              points: ["yori-hou-ga"],
              words: ["私", "部屋", "兄", "広い"],
              explain: "より compares: AはBより ひろい, \"A is bigger than B\". ほど only goes with a negative. \"My room is bigger than my brother's room.\""
            }
          ],
          "sentence-order": [
            {
              id: "p2-g10",
              sentence: "[私|わたし]は [日本|にほん]で ＿＿ ＿＿ ★ ＿＿ あります。",
              choices: ["ことが", "すし", "[食|た]べた", "を"],
              order: [1, 3, 2, 0],
              answer: 2,
              full: "[私|わたし]は [日本|にほん]で すしを [食|た]べた ことが あります。",
              points: ["ta-koto-ga-aru"],
              words: ["私", "日本", "すし", "食べる"],
              explain: "〜た ことが あります: \"have done\". The ★ is [食|た]べた. \"I have eaten sushi in Japan.\""
            },
            {
              id: "p2-g11",
              sentence: "[母|はは]は ＿＿ ＿＿ ★ ＿＿ が [上手|じょうず]です。",
              choices: ["の", "[作|つく]る", "りょうり", "を"],
              order: [2, 3, 1, 0],
              answer: 1,
              full: "[母|はは]は りょうりを [作|つく]るのが [上手|じょうず]です。",
              points: ["no-ga-jouzu"],
              words: ["母", "料理", "作る", "上手"],
              explain: "〜のが [上手|じょうず]: \"good at doing\". The ★ is [作|つく]る. \"My mother is good at cooking.\""
            },
            {
              id: "p2-g12",
              sentence: "Ａ「[昨日|きのう]は [何|なに]を しましたか。」\nＢ「[本|ほん]を ＿＿ ＿＿ ★ ＿＿ しました。」",
              choices: ["おんがく", "[聞|き]いたり", "[読|よ]んだり", "を"],
              order: [2, 0, 3, 1],
              answer: 3,
              full: "Ａ「[昨日|きのう]は [何|なに]を しましたか。」\nＢ「[本|ほん]を [読|よ]んだり おんがくを [聞|き]いたり しました。」",
              points: ["tari-tari"],
              words: ["昨日", "何", "する", "本", "読む", "音楽", "聞く"],
              explain: "〜たり〜たり します lists things you did. The ★ is を. \"What did you do yesterday?\" \"I read books, listened to music and so on.\""
            },
            {
              id: "p2-g13",
              sentence: "この [店|みせ]の ＿＿ ＿＿ ★ ＿＿ です。",
              choices: ["[安|やす]くて", "おいしい", "ケーキ", "は"],
              order: [2, 3, 0, 1],
              answer: 0,
              full: "この [店|みせ]の ケーキは [安|やす]くて おいしいです。",
              points: ["te-qualities"],
              words: ["この", "店", "ケーキ", "安い", "美味しい"],
              explain: "[安|やす]くて links two qualities: cheap and tasty. The ★ is [安|やす]くて. \"The cakes at this shop are cheap and tasty.\""
            }
          ],
          "text-grammar": [
            {
              id: "p2-g14-text",
              intro: "ハンさんが [書|か]いた さくぶんです。",
              text: "わたしは [先月|せんげつ] [日本|にほん]へ [来|き]ました。[今|いま]、[大学|だいがく]の [近|ちか]くの アパートに [住|す]んで います。[部屋|へや]は 〈1〉 ですが、[駅|えき]から ちかいです。[毎日|まいにち] [大学|だいがく] 〈2〉 [日本語|にほんご]を べんきょうして います。\n[週末|しゅうまつ]は [友|とも]だちと りょうりを [作|つく]ったり、こうえんを さんぽしたり します。[日本|にほん]の せいかつは とても 〈3〉。もっと [日本語|にほんご]が 〈4〉 なりたいです。",
              words: ["作文", "先月", "日本", "来る", "今", "大学", "近く", "アパート", "住む", "部屋", "駅", "近い", "毎日", "日本語", "勉強する", "週末", "友達", "料理", "作る", "公園", "散歩する", "生活", "とても", "もっと", "なる"],
              questions: [
                {
                  id: "p2-g14",
                  choices: ["せまくて", "せまい", "せまく", "せまいに"],
                  answer: 1,
                  points: ["i-predicate-polite"],
                  words: ["狭い"],
                  explain: "Before ですが, an い-adjective stays as it is: せまいですが. \"The room is small, but it's close to the station.\""
                },
                {
                  id: "p2-g15",
                  choices: ["を", "が", "で", "へ"],
                  answer: 2,
                  points: ["de-location"],
                  words: ["大学"],
                  explain: "Where you study takes で: [大学|だいがく]で. \"Every day I study Japanese at university.\""
                },
                {
                  id: "p2-g16",
                  choices: ["たのしく", "たのしいです", "たのしくて", "たのしいでした"],
                  answer: 1,
                  points: ["i-predicate-polite"],
                  words: ["楽しい"],
                  explain: "The sentence ends here, so it needs です: たのしいです. たのしいでした is not Japanese. \"Life in Japan is a lot of fun.\""
                },
                {
                  id: "p2-g17",
                  choices: ["じょうずに", "じょうずな", "じょうずで", "じょうずだ"],
                  answer: 0,
                  points: ["naru"],
                  words: ["上手"],
                  explain: "A な-adjective before なる takes に: じょうずに なりたいです. \"I want to get better at Japanese.\""
                }
              ]
            }
          ],
          "short-passage": [
            {
              id: "p2-r18-text",
              intro: "[学校|がっこう]の [入口|いりぐち]に この [紙|かみ]が あります。",
              text: "りゅうがくせいの みなさんへ\n[来週|らいしゅう]の [水曜日|すいようび]に、[日本|にほん]の りょうりを [作|つく]ります。[午後|ごご] [三時|さんじ]に ２かいの きょうしつに [来|き]て ください。おかねは いりません。[作|つく]った りょうりは みんなで [食|た]べます。",
              words: ["学校", "入口", "紙", "留学生", "皆さん", "来週", "水曜日", "日本", "料理", "作る", "午後", "階", "教室", "来る", "お金", "要る", "みんな", "食べる"],
              questions: [
                {
                  id: "p2-r18",
                  prompt: "[来週|らいしゅう]の [水曜日|すいようび]、りゅうがくせいは [何|なに]を しますか。",
                  choices: [
                    "レストランで りょうりを [食|た]べます。",
                    "[日本|にほん]の りょうりを [作|つく]って [食|た]べます。",
                    "りょうりの おかねを はらいます。",
                    "きょうしつで [日本語|にほんご]を べんきょうします。"
                  ],
                  answer: 1,
                  words: ["来週", "水曜日", "留学生", "何", "する", "レストラン", "料理", "食べる", "日本", "作る", "お金", "払う", "教室", "日本語", "勉強する"],
                  explain: "They cook Japanese food and then eat it together. It's free (おかねは いりません), and it's in a classroom, not a restaurant."
                }
              ]
            },
            {
              id: "p2-r19-text",
              intro: "リンさんの [お母|おかあ]さんが メモを [書|か]きました。",
              text: "リンへ\n[母|はは]は [今日|きょう] [七時|しちじ]ごろ かえります。ばんごはんは れいぞうこの [中|なか]に あります。[食|た]べる [前|まえ]に、[犬|いぬ]に ごはんを あげて ください。ごはんの [後|あと]で、しゅくだいを して ください。\n[母|はは]",
              words: ["お母さん", "メモ", "書く", "後", "宿題", "する", "母", "今日", "ころ", "帰る", "晩", "御飯", "冷蔵庫", "中", "有る", "食べる", "前", "犬", "上げる"],
              questions: [
                {
                  id: "p2-r19",
                  prompt: "リンさんは はじめに [何|なに]を しますか。",
                  choices: [
                    "ばんごはんを [食|た]べます。",
                    "[母|はは]を まちます。",
                    "れいぞうこを あけます。",
                    "[犬|いぬ]に ごはんを あげます。"
                  ],
                  answer: 3,
                  words: ["初めに", "何", "する", "晩", "御飯", "食べる", "母", "待つ", "冷蔵庫", "開ける", "犬", "上げる"],
                  explain: "Before eating (〜[前|まえ]に), Lin is to feed the dog."
                }
              ]
            }
          ],
          "mid-passage": [
            {
              id: "p2-r20-text",
              intro: "マリアさんが [書|か]いた ぶんしょうです。",
              text: "[先週|せんしゅう]の [土曜日|どようび]は わたしの たんじょうびでした。[朝|あさ]、ブラジルの [母|はは]から [電話|でんわ]が ありました。[母|はは]は ブラジルに [住|す]んで いますから、あまり [会|あ]いません。\n[夜|よる]、[友|とも]だちが [三人|さんにん] わたしの アパートに [来|き]ました。わたしは [友|とも]だちから ケーキと [花|はな]を もらいました。ケーキは [友|とも]だちが [作|つく]った ケーキで、とても おいしかったです。みんなで ケーキを [食|た]べて、しゃしんを とりました。\nとても たのしい [一日|いちにち]でした。[来年|らいねん]の たんじょうびは ブラジルへ かえって、[家族|かぞく]と いっしょに いたいです。",
              words: ["書く", "文章", "先週", "土曜日", "私", "誕生日", "朝", "母", "電話", "有る", "住む", "余り", "会う", "夜", "友達", "アパート", "来る", "ケーキ", "花", "もらう", "作る", "美味しい", "みんな", "食べる", "写真", "撮る", "とても", "楽しい", "一日", "来年", "帰る", "家族", "一緒", "居る"],
              questions: [
                {
                  id: "p2-r20",
                  prompt: "マリアさんは [友|とも]だちから [何|なに]を もらいましたか。",
                  choices: ["ケーキと しゃしん", "[花|はな]と [電話|でんわ]", "しゃしんと [花|はな]", "ケーキと [花|はな]"],
                  answer: 3,
                  words: ["友達", "何", "もらう", "ケーキ", "写真", "花", "電話"],
                  explain: "Her friends gave her a cake and flowers. The phone call was from her mother, and the photos they took together."
                },
                {
                  id: "p2-r21",
                  prompt: "マリアさんは [来年|らいねん]の たんじょうびに [何|なに]を したいですか。",
                  choices: [
                    "ブラジルで [家族|かぞく]と いっしょに いたいです。",
                    "[友|とも]だちと ケーキを [食|た]べたいです。",
                    "[母|はは]に [電話|でんわ]を したいです。",
                    "しゃしんを とりたいです。"
                  ],
                  answer: 0,
                  words: ["来年", "誕生日", "何", "する", "家族", "一緒", "居る", "友達", "ケーキ", "食べる", "母", "電話", "写真", "撮る"],
                  explain: "She wants to go back to Brazil next year and be with her family on her birthday."
                }
              ]
            }
          ],
          information: [
            {
              id: "p2-r22-text",
              instruction: "つぎの ぶんを [読|よ]んで、「さくら[図書館|としょかん]」の [時間|じかん]を [見|み]て、しつもんに こたえて ください。こたえは １・２・３・４から いちばん いい ものを [一|ひと]つ えらんで ください。",
              text: "ヤンさんは [図書館|としょかん]へ [本|ほん]を かえしに [行|い]きたいです。ヤンさんは [月曜日|げつようび]から [土曜日|どようび]まで しごとが あります。しごとは [午前|ごぜん] [九時|くじ]から [午後|ごご] [六時|ろくじ]までですが、[土曜日|どようび]は [午前|ごぜん]だけです。[日曜日|にちようび]は [家族|かぞく]と [出|で]かけます。",
              material: {
                title: "さくら[図書館|としょかん]",
                columns: ["いつ", "[時間|じかん]"],
                rows: [
                  ["[月曜日|げつようび]", "やすみ"],
                  ["[火曜日|かようび]〜[金曜日|きんようび]", "[午前|ごぜん] [九時|くじ]〜[午後|ごご] [五時|ごじ]"],
                  ["[土曜日|どようび]", "[午後|ごご] [一時|いちじ]〜[午後|ごご] [六時|ろくじ]"],
                  ["[日曜日|にちようび]", "[午前|ごぜん] [十時|じゅうじ]〜[午後|ごご] [四時|よじ]"]
                ],
                notes: ["[本|ほん]は [入口|いりぐち]で かえして ください。"]
              },
              words: ["図書館", "時間", "本", "返す", "行く", "月曜日", "土曜日", "仕事", "有る", "午前", "午後", "だけ", "日曜日", "家族", "出かける", "いつ", "休み", "火曜日", "金曜日", "入口"],
              questions: [
                {
                  id: "p2-r22",
                  prompt: "ヤンさんは いつ [図書館|としょかん]へ [行|い]きますか。",
                  choices: ["[火曜日|かようび]の [午後|ごご]", "[土曜日|どようび]の [午前|ごぜん]", "[土曜日|どようび]の [午後|ごご]", "[日曜日|にちようび]の [午前|ごぜん]"],
                  answer: 2,
                  words: ["いつ", "図書館", "行く", "火曜日", "午後", "土曜日", "午前", "日曜日"],
                  explain: "On weekdays Yang works until six and the library closes at five. On Saturday Yang works only in the morning, and the library is open 1 to 6. Sunday is for family. So Saturday afternoon."
                }
              ]
            }
          ]
        },
        listening: {
          task: [
            {
              id: "p2-l01",
              intro: "[男|おとこ]の[人|ひと]と [女|おんな]の[人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は これから どこへ [行|い]きますか。",
              lines: [
                ["M", "すみません、ゆうびんきょくは どこですか。"],
                ["F", "あの [銀行|ぎんこう]の となりです。でも、[今日|きょう]は [日曜日|にちようび]ですから、やすみですよ。"],
                ["M", "そうですか。じゃ、[駅|えき]の [前|まえ]の コンビニで きってを [買|か]います。"]
              ],
              choices: ["ゆうびんきょく", "[銀行|ぎんこう]", "[駅|えき]", "[駅|えき]の [前|まえ]の コンビニ"],
              answer: 3,
              words: ["男の人", "女の人", "話す", "どこ", "行く", "すみません", "郵便局", "銀行", "隣", "でも", "今日", "日曜日", "休み", "そう", "じゃ", "駅", "前", "コンビニ", "切手", "買う"],
              explain: "The post office is closed on Sunday, so he goes to the convenience store in front of the station to buy stamps."
            },
            {
              id: "p2-l02",
              intro: "[先生|せんせい]が [話|はな]して います。",
              prompt: "[学生|がくせい]は あした [何|なに]を [持|も]って きますか。",
              lines: [
                ["T", "あしたは テストです。テストは えんぴつで [書|か]いて ください。ペンは だめです。じしょは [使|つか]いませんから、[持|も]って こないで ください。"]
              ],
              choices: ["ペン", "じしょ", "えんぴつ", "えんぴつと じしょ"],
              answer: 2,
              words: ["先生", "話す", "学生", "明日", "何", "持つ", "来る", "テスト", "鉛筆", "書く", "ペン", "だめ", "辞書", "使う"],
              explain: "The test is written in pencil; pens are not allowed, and dictionaries are not used."
            },
            {
              id: "p2-l03",
              intro: "[男|おとこ]の[人|ひと]と [女|おんな]の[人|ひと]が [話|はな]して います。",
              prompt: "[二人|ふたり]は どこで [会|あ]いますか。",
              lines: [
                ["M", "あしたの えいがは [三時|さんじ]からですね。どこで [会|あ]いましょうか。"],
                ["F", "えいがかんの [前|まえ]は どうですか。"],
                ["M", "えいがかんの [前|まえ]は [人|ひと]が おおいですよ。[駅|えき]の [前|まえ]の きっさてんは どうですか。"],
                ["F", "いいですね。そう しましょう。"]
              ],
              choices: ["[駅|えき]の [前|まえ]の きっさてん", "えいがかんの [前|まえ]", "えいがかんの [中|なか]", "[駅|えき]の [中|なか]"],
              answer: 0,
              words: ["男の人", "女の人", "話す", "二人", "どこ", "会う", "明日", "映画", "映画館", "前", "人", "多い", "駅", "喫茶店", "いい", "そう", "中"],
              explain: "In front of the cinema is crowded, so they meet at the café in front of the station."
            },
            {
              id: "p2-l04",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[女|おんな]の[人|ひと]は [何|なに]で かえりますか。",
              lines: [
                ["F", "もう [十時|じゅうじ]ですね。そろそろ かえります。"],
                ["M", "バスは もう ありませんよ。タクシーで かえりますか。"],
                ["F", "タクシーは たかいですから、[駅|えき]まで あるいて、[電車|でんしゃ]で かえります。"]
              ],
              choices: ["バス", "タクシー", "じてんしゃ", "[電車|でんしゃ]"],
              answer: 3,
              words: ["女の人", "男の人", "話す", "何", "帰る", "もう", "そろそろ", "バス", "有る", "タクシー", "高い", "駅", "歩く", "電車", "自転車"],
              explain: "There are no more buses and a taxi is expensive, so she walks to the station and takes the train."
            },
            {
              id: "p2-l05",
              intro: "[店|みせ]で [女|おんな]の[人|ひと]と [店|みせ]の [人|ひと]が [話|はな]して います。",
              prompt: "[女|おんな]の[人|ひと]は どれを [買|か]いますか。",
              lines: [
                ["F", "この [白|しろ]い シャツは いくらですか。"],
                ["M", "[三千円|さんぜんえん]です。あおい シャツは [二千円|にせんえん]です。"],
                ["F", "じゃ、[安|やす]い ほうを ください。"]
              ],
              choices: ["[白|しろ]い シャツ", "くろい シャツ", "[白|しろ]い シャツと あおい シャツ", "あおい シャツ"],
              answer: 3,
              words: ["店", "女の人", "人", "話す", "どれ", "買う", "この", "白い", "シャツ", "いくら", "青い", "じゃ", "安い", "下さい", "黒い"],
              explain: "The white shirt is 3000 yen and the blue one 2000 yen; she takes the cheaper one, the blue shirt."
            },
            {
              id: "p2-l06",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は はじめに [何|なに]を しますか。",
              lines: [
                ["F", "[出|で]かける [前|まえ]に、まどを しめて ください。それから、でんきを けして ください。"],
                ["M", "わかりました。かぎは？"],
                ["F", "かぎは わたしが かけます。"]
              ],
              choices: ["まどを しめます。", "でんきを けします。", "かぎを かけます。", "[出|で]かけます。"],
              answer: 0,
              words: ["女の人", "男の人", "話す", "初めに", "何", "する", "出かける", "前", "窓", "閉める", "それから", "電気", "消す", "分かる", "鍵", "私", "掛ける"],
              explain: "First he closes the windows, then turns off the lights. She locks the door herself."
            },
            {
              id: "p2-l07",
              intro: "[男|おとこ]の[人|ひと]と [女|おんな]の[人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は あした [何時|なんじ]に おきますか。",
              lines: [
                ["M", "あしたは [七時|しちじ]の [電車|でんしゃ]に [乗|の]ります。"],
                ["F", "じゃ、[何時|なんじ]に おきますか。"],
                ["M", "[六時|ろくじ]に おきます。"],
                ["F", "[五時|ごじ][半|はん]の ほうが いいですよ。[駅|えき]まで とおいですから。"],
                ["M", "そうですね。そう します。"]
              ],
              choices: ["[五時|ごじ]", "[五時|ごじ][半|はん]", "[六時|ろくじ]", "[七時|しちじ]"],
              answer: 1,
              words: ["男の人", "女の人", "話す", "明日", "何時", "起きる", "電車", "乗る", "じゃ", "半", "いい", "駅", "遠い", "そう", "する"],
              explain: "He planned six, but the station is far, so he takes her advice and gets up at half past five."
            }
          ],
          "key-point": [
            {
              id: "p2-l08",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[店|みせ]は [今日|きょう] [何時|なんじ]からですか。",
              lines: [
                ["F", "この [店|みせ]は [何時|なんじ]からですか。"],
                ["M", "[十時|じゅうじ]からです。でも、[日曜日|にちようび]は [十一時|じゅういちじ]からです。"],
                ["F", "[今日|きょう]は [日曜日|にちようび]ですね。"],
                ["M", "ええ、そうです。"]
              ],
              choices: ["[九時|くじ]", "[十時|じゅうじ]", "[十一時|じゅういちじ]", "[十二時|じゅうにじ]"],
              answer: 2,
              words: ["女の人", "男の人", "話す", "店", "今日", "何時", "この", "でも", "日曜日", "ええ", "そう"],
              explain: "The shop opens at ten, but at eleven on Sundays, and today is Sunday."
            },
            {
              id: "p2-l09",
              intro: "[男|おとこ]の[人|ひと]と [女|おんな]の[人|ひと]が [話|はな]して います。",
              prompt: "[女|おんな]の[人|ひと]は どうして [昼|ひる]ごはんを [食|た]べませんでしたか。",
              lines: [
                ["M", "[昼|ひる]ごはんを [食|た]べませんでしたか。"],
                ["F", "ええ。しごとが たくさん ありましたから。"],
                ["M", "おなかが すいたでしょう。"],
                ["F", "はい、とても。"]
              ],
              choices: ["しごとが たくさん あったから", "おなかが いたかったから", "おなかが すいて いなかったから", "[時間|じかん]が あったから"],
              answer: 0,
              words: ["男の人", "女の人", "話す", "どうして", "昼", "御飯", "食べる", "ええ", "仕事", "沢山", "有る", "お腹", "空く", "とても", "痛い", "時間"],
              explain: "She had a lot of work, so she had no lunch, and now she is very hungry."
            },
            {
              id: "p2-l10",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は [毎朝|まいあさ] どのぐらい あるきますか。",
              lines: [
                ["F", "[毎朝|まいあさ] さんぽしますか。"],
                ["M", "はい、さんじゅっぷんぐらい あるきます。"],
                ["F", "[一時間|いちじかん]ですか。"],
                ["M", "いいえ、さんじゅっぷんです。"]
              ],
              choices: ["１０ぷん", "１５ふん", "３０ぷん", "[一時間|いちじかん]"],
              answer: 2,
              words: ["女の人", "男の人", "話す", "毎朝", "くらい", "歩く", "散歩する", "一時間"],
              explain: "He walks for about thirty minutes (さんじゅっぷん), not an hour."
            },
            {
              id: "p2-l11",
              intro: "[男|おとこ]の[人|ひと]と [女|おんな]の[人|ひと]が [話|はな]して います。",
              prompt: "[女|おんな]の[人|ひと]は [土曜日|どようび]に どこへ [行|い]きましたか。",
              lines: [
                ["M", "[週末|しゅうまつ]は どこかへ [行|い]きましたか。"],
                ["F", "[土曜日|どようび]は [山|やま]へ [行|い]く つもりでしたが、[雨|あめ]でしたから、デパートへ [行|い]きました。[日曜日|にちようび]は うちに いました。"]
              ],
              choices: ["[山|やま]", "うみ", "うち", "デパート"],
              answer: 3,
              words: ["男の人", "女の人", "話す", "土曜日", "どこ", "行く", "週末", "どこか", "山", "雨", "デパート", "日曜日", "うち", "居る", "海"],
              explain: "She meant to go to the mountains on Saturday, but it rained, so she went to a department store. She stayed home on Sunday."
            },
            {
              id: "p2-l12",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は [何|なに]が [一番|いちばん] [好|す]きですか。",
              lines: [
                ["F", "スポーツは [何|なに]が [好|す]きですか。"],
                ["M", "テニスも サッカーも [好|す]きですが、およぐのが [一番|いちばん] [好|す]きです。"]
              ],
              choices: ["テニス", "サッカー", "[走|はし]る こと", "およぐ こと"],
              answer: 3,
              words: ["女の人", "男の人", "話す", "何", "一番", "好き", "スポーツ", "テニス", "サッカー", "泳ぐ", "走る"],
              explain: "He likes tennis and football too, but swimming most of all."
            },
            {
              id: "p2-l13",
              intro: "きっさてんで [男|おとこ]の[人|ひと]と [店|みせ]の [人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は ぜんぶで いくら はらいますか。",
              lines: [
                ["M", "コーヒーを [二|ふた]つ ください。"],
                ["F", "はい。コーヒーは [一|ひと]つ さんびゃく[円|えん]です。ケーキは いかがですか。"],
                ["M", "じゃ、ケーキも [一|ひと]つ ください。"],
                ["F", "ケーキは よんひゃく[円|えん]です。"]
              ],
              choices: ["３００[円|えん]", "７００[円|えん]", "１０００[円|えん]", "６００[円|えん]"],
              answer: 2,
              words: ["喫茶店", "男の人", "店", "人", "話す", "全部", "いくら", "払う", "コーヒー", "二つ", "下さい", "一つ", "円", "ケーキ", "いかが", "じゃ"],
              explain: "Two coffees at 300 yen are 600 yen, and one cake is 400 yen: 1000 yen in all."
            }
          ],
          expression: [
            {
              id: "p2-l14",
              intro: "[朝|あさ]、[先生|せんせい]に [会|あ]いました。",
              prompt: "[女|おんな]の[人|ひと]は [何|なん]と [言|い]いますか。",
              picture: "greeting-morning",
              speaker: "F",
              choices: ["こんばんは。", "おはようございます。", "おやすみなさい。"],
              answer: 1,
              words: ["朝", "先生", "会う", "女の人", "何", "言う", "こんばんは", "おはようございます", "おやすみなさい"],
              explain: "In the morning you greet someone with おはようございます; to a teacher, the polite form."
            },
            {
              id: "p2-l15",
              intro: "[友|とも]だちから プレゼントを もらいました。",
              prompt: "[女|おんな]の[人|ひと]は [何|なん]と [言|い]いますか。",
              picture: "greeting-thanks",
              speaker: "F",
              choices: ["どういたしまして。", "いただきます。", "ありがとうございます。"],
              answer: 2,
              words: ["友達", "プレゼント", "もらう", "女の人", "何", "言う", "どういたしまして", "いただきます", "ありがとうございます"],
              explain: "Given a present, you say ありがとうございます. どういたしまして answers someone else's thanks."
            },
            {
              id: "p2-l16",
              intro: "[友|とも]だちが かえります。",
              prompt: "[女|おんな]の[人|ひと]は [何|なん]と [言|い]いますか。",
              picture: "greeting-goodbye",
              speaker: "F",
              choices: ["さようなら。", "おかえりなさい。", "いらっしゃいませ。"],
              answer: 0,
              words: ["友達", "帰る", "女の人", "何", "言う", "さようなら", "おかえりなさい", "いらっしゃいませ"],
              explain: "Parting from a friend, you say さようなら."
            },
            {
              id: "p2-l17",
              intro: "[友|とも]だちに かりた [本|ほん]を なくしました。",
              prompt: "[女|おんな]の[人|ひと]は [何|なん]と [言|い]いますか。",
              picture: "sorry-hands-together",
              speaker: "F",
              choices: ["どうぞ。", "ごめんなさい。", "ありがとう。"],
              answer: 1,
              words: ["友達", "借りる", "本", "無くす", "女の人", "何", "言う", "どうぞ", "ごめんなさい", "ありがとう"],
              explain: "She lost a book she borrowed from a friend, so she apologises: ごめんなさい."
            },
            {
              id: "p2-l18",
              intro: "クラスで はじめて [話|はな]します。",
              prompt: "[女|おんな]の[人|ひと]は [何|なん]と [言|い]いますか。",
              picture: "self-introduction",
              speaker: "F",
              choices: ["ただいま。", "いってきます。", "はじめまして。"],
              answer: 2,
              words: ["クラス", "初めて", "話す", "女の人", "何", "言う", "ただいま", "いってきます", "はじめまして"],
              explain: "Speaking to a class for the first time, you start with はじめまして."
            }
          ],
          response: [
            {
              id: "p2-l19",
              lines: [["M", "すみません、[今|いま] [何時|なんじ]ですか。"]],
              speaker: "F",
              choices: ["[三時|さんじ]です。", "[三日|みっか]です。", "[三時間|さんじかん]です。"],
              answer: 0,
              words: ["すみません", "今", "何時", "三日", "時間"],
              explain: "なんじ asks the time: さんじです. みっか is a date and さんじかん a length of time."
            },
            {
              id: "p2-l20",
              lines: [["F", "どうぞ、[入|はい]って ください。"]],
              speaker: "M",
              choices: ["いってきます。", "しつれいします。", "おかえりなさい。"],
              answer: 1,
              words: ["どうぞ", "入る", "下さい", "いってきます", "しつれいします", "おかえりなさい"],
              explain: "Invited into a room, you say しつれいします as you go in."
            },
            {
              id: "p2-l21",
              lines: [["M", "この ペン、かりても いいですか。"]],
              speaker: "F",
              choices: ["いいえ、かりません。", "はい、かりました。", "はい、どうぞ。"],
              answer: 2,
              words: ["この", "ペン", "借りる", "いい", "どうぞ"],
              explain: "〜ても いいですか asks permission; はい、どうぞ gives it."
            },
            {
              id: "p2-l22",
              lines: [["F", "[日曜日|にちようび]、いっしょに テニスを しませんか。"]],
              speaker: "M",
              choices: ["いいですね。しましょう。", "テニスが [好|す]きでした。", "はい、しませんでした。"],
              answer: 0,
              words: ["日曜日", "一緒", "テニス", "する", "いい", "好き"],
              explain: "〜ませんか is an invitation; いいですね。しましょう accepts it."
            },
            {
              id: "p2-l23",
              lines: [["M", "あの [人|ひと]は だれですか。"]],
              speaker: "F",
              choices: ["あそこです。", "[中山|なかやま]さんです。", "[学生|がくせい]が います。"],
              answer: 1,
              words: ["あの", "人", "誰", "あそこ", "学生", "居る"],
              explain: "だれ asks who: [中山|なかやま]さんです. あそこ answers where."
            },
            {
              id: "p2-l24",
              lines: [["F", "おなかが すきましたね。"]],
              speaker: "M",
              choices: ["いいえ、[食|た]べませんでした。", "ええ、もう [寝|ね]ましょう。", "ええ、[何|なに]か [食|た]べましょう。"],
              answer: 2,
              words: ["お腹", "空く", "食べる", "ええ", "もう", "寝る", "何か"],
              explain: "\"I'm hungry, aren't you?\" \"Yes, let's eat something.\""
            }
          ]
        }
      }
    },
    {
      id: "practice-3",
      title: "Practice test 3",
      sections: {
        vocabulary: {
          "kanji-reading": [
            {
              id: "p3-v01",
              sentence: "{[今年|ことし]}の なつは あついです。",
              choices: ["こんどし", "ことし", "いまとし", "こんとし"],
              answer: 1,
              words: ["今年", "夏", "暑い"],
              explain: "[今年|ことし] has its own reading, ことし: \"this year\". \"This summer is hot.\""
            },
            {
              id: "p3-v02",
              sentence: "この とけいは {[高|たか]い}です。",
              choices: ["たがい", "だかい", "たかい", "たかしい"],
              answer: 2,
              words: ["この", "時計", "高い"],
              explain: "[高|たか]い is read たかい: \"expensive\". \"This watch is expensive.\""
            },
            {
              id: "p3-v03",
              sentence: "{[入口|いりぐち]}で まって います。",
              choices: ["いりこう", "にゅうぐち", "いれぐち", "いりぐち"],
              answer: 3,
              words: ["入口", "待つ"],
              explain: "[入口|いりぐち] is read いりぐち: \"entrance\". \"I'm waiting at the entrance.\""
            },
            {
              id: "p3-v04",
              sentence: "{[五日|いつか]}に あいましょう。",
              choices: ["ごか", "いつか", "いつにち", "ごひ"],
              answer: 1,
              words: ["五日", "会う"],
              explain: "The 5th of the month is [五日|いつか]. \"Let's meet on the 5th.\""
            },
            {
              id: "p3-v05",
              sentence: "この ペンは {[百円|ひゃくえん]}です。",
              choices: ["びゃくえん", "ひゃくねん", "はくえん", "ひゃくえん"],
              answer: 3,
              words: ["この", "ペン", "百円"],
              explain: "[百円|ひゃくえん] is read ひゃくえん: \"100 yen\". \"This pen is 100 yen.\""
            },
            {
              id: "p3-v06",
              sentence: "まちの {[東|ひがし]}に かわが あります。",
              choices: ["ひがし", "ひかし", "ひがじ", "にがし"],
              answer: 0,
              words: ["町", "東", "川", "有る"],
              explain: "[東|ひがし] is read ひがし: \"east\". \"There is a river to the east of the town.\""
            },
            {
              id: "p3-v07",
              sentence: "ともだちに てがみを {[書|か]きました}。",
              choices: ["がきました", "かきました", "ききました", "かいました"],
              answer: 1,
              words: ["友達", "手紙", "書く"],
              explain: "[書|か]きました is read かきました: \"wrote\". かいました is [買|か]いました, \"bought\". \"I wrote a letter to a friend.\""
            }
          ],
          orthography: [
            {
              id: "p3-v08",
              sentence: "なつやすみに {やま}に のぼりました。",
              reading: "やま",
              choices: ["出", "止", "山", "岩"],
              answer: 2,
              words: ["夏休み", "山", "登る"],
              explain: "やま is written [山|やま]: \"mountain\". \"I climbed a mountain in the summer holidays.\""
            },
            {
              id: "p3-v09",
              sentence: "まいばん {てれび}を みます。",
              reading: "てれび",
              choices: ["テルビ", "テレド", "デレビ", "テレビ"],
              answer: 3,
              words: ["毎晩", "テレビ", "見る"],
              explain: "てれび is written テレビ: \"television\". \"I watch TV every evening.\""
            },
            {
              id: "p3-v10",
              sentence: "{くるま}で うみへ いきます。",
              reading: "くるま",
              choices: ["東", "車", "軍", "専"],
              answer: 1,
              words: ["車", "海", "行く"],
              explain: "くるま is written [車|くるま]: \"car\". [東|ひがし] and the others only look like it. \"I'm going to the sea by car.\""
            },
            {
              id: "p3-v11",
              sentence: "ここに {なまえ}を かいて ください。",
              reading: "なまえ",
              choices: ["各前", "名削", "名前", "各削"],
              answer: 2,
              words: ["ここ", "名前", "書く", "下さい"],
              explain: "なまえ is written [名前|なまえ]: \"name\". \"Please write your name here.\""
            },
            {
              id: "p3-v12",
              sentence: "えきから {ばす}に のります。",
              reading: "ばす",
              choices: ["バス", "パス", "バヌ", "ベス"],
              answer: 0,
              words: ["駅", "バス", "乗る"],
              explain: "ばす is written バス, with バ (not パ): \"bus\". \"I take the bus from the station.\""
            }
          ],
          context: [
            {
              id: "p3-v13",
              sentence: "さむいですから、セーターを （　　）。",
              choices: ["きます", "はきます", "かけます", "ぬぎます"],
              answer: 0,
              words: ["寒い", "セーター", "着る", "はく", "掛ける", "脱ぐ"],
              explain: "You put on a sweater with きます ([着|き]ます). はきます is for shoes and trousers. \"It's cold, so I'll put on a sweater.\""
            },
            {
              id: "p3-v14",
              sentence: "（　　）で ドアを あけます。",
              choices: ["かさ", "かぎ", "かばん", "くつ"],
              answer: 1,
              words: ["傘", "鍵", "かばん", "靴", "ドア", "開ける"],
              explain: "You open a door with a key: かぎ. \"I open the door with a key.\""
            },
            {
              id: "p3-v15",
              sentence: "えきまで （　　）ですから、バスで いきましょう。",
              choices: ["ちかい", "やすい", "とおい", "おおきい"],
              answer: 2,
              words: ["駅", "近い", "安い", "遠い", "大きい", "バス", "行く"],
              explain: "You take the bus because the station is far: とおい. \"The station is far, so let's take the bus.\""
            },
            {
              id: "p3-v16",
              sentence: "かみが ５（　　） あります。",
              choices: ["さつ", "ほん", "だい", "まい"],
              answer: 3,
              words: ["紙", "冊", "本", "台", "枚", "有る"],
              explain: "Flat things like paper are counted with まい. \"There are five sheets of paper.\""
            },
            {
              id: "p3-v17",
              sentence: "まいにち れんしゅうしましたから、にほんごが （　　）に なりました。",
              choices: ["じょうず", "へた", "きらい", "げんき"],
              answer: 0,
              words: ["毎日", "練習する", "日本語", "上手", "下手", "嫌い", "元気", "なる"],
              explain: "Practice every day makes you better: じょうずに なりました. \"I practiced every day, so my Japanese got better.\""
            },
            {
              id: "p3-v18",
              sentence: "（　　）で ほんを かりました。",
              choices: ["びょういん", "としょかん", "ぎんこう", "ゆうびんきょく"],
              answer: 1,
              words: ["病院", "図書館", "銀行", "郵便局", "本", "借りる"],
              explain: "You borrow books from a library: としょかん. \"I borrowed a book from the library.\""
            }
          ],
          paraphrase: [
            {
              id: "p3-v19",
              sentence: "{この へやは しずかです。}",
              choices: [
                "この へやは きれいじゃないです。",
                "この へやは ひろくないです。",
                "この へやは うるさくないです。",
                "この へやは あかるくないです。"
              ],
              answer: 2,
              words: ["この", "部屋", "しずか", "綺麗", "広い", "うるさい", "明るい"],
              explain: "しずか (\"quiet\") means about the same as うるさくない (\"not noisy\")."
            },
            {
              id: "p3-v20",
              sentence: "{あには ぎんこうで はたらいて います。}",
              choices: [
                "あには ぎんこうへ いきます。",
                "あには ぎんこうに すんで います。",
                "あには ぎんこうで かいものを します。",
                "あには ぎんこうで しごとを して います。"
              ],
              answer: 3,
              words: ["兄", "銀行", "働く", "行く", "住む", "買い物", "する", "仕事"],
              explain: "はたらいて います (\"works\") means the same as しごとを して います."
            },
            {
              id: "p3-v21",
              sentence: "{けさ パンを たべました。}",
              choices: [
                "きょうの あさ パンを たべました。",
                "きのうの あさ パンを たべました。",
                "きょうの よる パンを たべました。",
                "あしたの あさ パンを たべます。"
              ],
              answer: 0,
              words: ["今朝", "パン", "食べる", "今日", "朝", "昨日", "夜", "明日"],
              explain: "けさ is this morning: きょうの あさ."
            }
          ]
        },
        "grammar-reading": {
          "grammar-form": [
            {
              id: "p3-g01",
              sentence: "つくえの [上|うえ]に [本|ほん]（　　） ノートなどが あります。",
              choices: ["が", "や", "を", "で"],
              answer: 1,
              points: ["particle-ya"],
              words: ["机", "上", "本", "ノート", "有る"],
              explain: "や lists some of the things, often with など: [本|ほん]や ノートなど. \"There are books, notebooks and so on on the desk.\""
            },
            {
              id: "p3-g02",
              sentence: "わたしは あたらしい くつ（　　） ほしいです。",
              choices: ["を", "に", "が", "で"],
              answer: 2,
              points: ["hoshii"],
              words: ["私", "新しい", "靴", "欲しい"],
              explain: "What you want takes が with ほしい. \"I want new shoes.\""
            },
            {
              id: "p3-g03",
              sentence: "きのう ケーキを [食|た]べ（　　）、おなかが いたく なりました。",
              choices: ["ました", "すぎて", "ます", "ません"],
              answer: 1,
              points: ["sugiru"],
              words: ["昨日", "ケーキ", "食べる", "お腹", "痛い", "なる"],
              explain: "〜すぎて: \"too much, so ...\". Only a linking form fits before 、. \"Yesterday I ate too much cake, and my stomach started to hurt.\""
            },
            {
              id: "p3-g04",
              sentence: "[子|こ]どもの （　　）、よく [川|かわ]で およぎました。",
              choices: ["まえ", "あと", "なか", "とき"],
              answer: 3,
              points: ["toki"],
              words: ["子供", "よく", "川", "泳ぐ"],
              explain: "〜の とき is \"when I was ...\". \"When I was a child, I often swam in the river.\""
            },
            {
              id: "p3-g05",
              sentence: "ごはんを [食|た]べる （　　）に、[手|て]を あらいます。",
              choices: ["まえ", "あと", "ので", "けど"],
              answer: 0,
              points: ["mae-ni"],
              words: ["御飯", "食べる", "手", "洗う"],
              explain: "Dictionary form + まえに: \"before doing\". あと would need the た-form. \"I wash my hands before I eat.\""
            },
            {
              id: "p3-g06",
              sentence: "あしたは しけんですから、[今晩|こんばん] べんきょうし（　　）。",
              choices: ["なくても いいです", "ては いけません", "なくては いけません", "ないで ください"],
              answer: 2,
              points: ["nakuteha-ikenai"],
              words: ["明日", "試験", "今晩", "勉強する"],
              explain: "With a test tomorrow, studying tonight is a must: 〜なくては いけません. \"The test is tomorrow, so I have to study tonight.\""
            },
            {
              id: "p3-g07",
              sentence: "コーヒー（　　） こうちゃを ください。",
              choices: ["か", "も", "が", "で"],
              answer: 0,
              points: ["ka-or"],
              words: ["コーヒー", "紅茶", "下さい"],
              explain: "か between nouns is \"or\". \"Coffee or tea, please.\""
            },
            {
              id: "p3-g08",
              sentence: "この [部屋|へや]は ひろい（　　）、くらいです。",
              choices: ["から", "ので", "と", "けど"],
              answer: 3,
              points: ["kedo"],
              words: ["この", "部屋", "広い", "暗い"],
              explain: "Big, but dark: the two parts contrast, so けど. から and ので would say big is the reason it's dark. \"This room is big, but it's dark.\""
            },
            {
              id: "p3-g09",
              sentence: "[夏休|なつやす]みに [日本|にほん]へ [行|い]く（　　）です。",
              choices: ["ほう", "つもり", "こと", "とき"],
              answer: 1,
              points: ["tsumori"],
              words: ["夏休み", "日本", "行く", "つもり"],
              explain: "Dictionary form + つもりです: \"plan to\". \"I'm planning to go to Japan in the summer holidays.\""
            }
          ],
          "sentence-order": [
            {
              id: "p3-g10",
              sentence: "Ａ「たんじょうびに [何|なに]が ほしいですか。」\nＢ「＿＿ ＿＿ ★ ＿＿ ほしいです。」",
              choices: ["が", "じしょ", "の", "[日本語|にほんご]"],
              order: [3, 2, 1, 0],
              answer: 1,
              full: "Ａ「たんじょうびに [何|なに]が ほしいですか。」\nＢ「[日本語|にほんご]の じしょが ほしいです。」",
              points: ["hoshii", "no-possession"],
              words: ["誕生日", "何", "欲しい", "日本語", "辞書"],
              explain: "[日本語|にほんご]の じしょが ほしいです: \"I want a Japanese dictionary\". The ★ is じしょ."
            },
            {
              id: "p3-g11",
              sentence: "[今朝|けさ]は ＿＿ ＿＿ ★ ＿＿ [来|き]ました。",
              choices: ["で", "[朝|あさ]ごはん", "を", "[食|た]べない"],
              order: [1, 2, 3, 0],
              answer: 3,
              full: "[今朝|けさ]は [朝|あさ]ごはんを [食|た]べないで [来|き]ました。",
              points: ["naide-without"],
              words: ["今朝", "朝御飯", "食べる", "来る"],
              explain: "〜ないで: \"without doing\". The ★ is [食|た]べない. \"This morning I came without eating breakfast.\""
            },
            {
              id: "p3-g12",
              sentence: "この [部屋|へや]で ＿＿ ＿＿ ★ ＿＿ いけません。",
              choices: ["とって", "は", "しゃしん", "を"],
              order: [2, 3, 0, 1],
              answer: 0,
              full: "この [部屋|へや]で しゃしんを とっては いけません。",
              points: ["tewa-ikenai"],
              words: ["この", "部屋", "写真", "撮る"],
              explain: "〜ては いけません: \"must not\". The ★ is とって. \"You must not take photos in this room.\""
            },
            {
              id: "p3-g13",
              sentence: "わたしは ＿＿ ＿＿ ★ ＿＿ が [好|す]きです。",
              choices: ["を", "の", "[読|よ]む", "[本|ほん]"],
              order: [3, 0, 2, 1],
              answer: 2,
              full: "わたしは [本|ほん]を [読|よ]むのが [好|す]きです。",
              points: ["no-ga-suki"],
              words: ["私", "本", "読む", "好き"],
              explain: "〜のが [好|す]きです: \"like doing\". The ★ is [読|よ]む. \"I like reading books.\""
            }
          ],
          "text-grammar": [
            {
              id: "p3-g14-text",
              intro: "エマさんが [書|か]いた さくぶんです。",
              text: "わたしの まちは [山|やま]の [近|ちか]くに あります。[小|ちい]さい まちですが、[駅|えき]の [前|まえ]に [店|みせ]が たくさん あります。わたしは [毎週|まいしゅう] [日曜日|にちようび]に その [店|みせ] 〈1〉 かいものを します。\nまちの [人|ひと]は みんな やさしいです。〈2〉、わたしは この まちが [大|だい]すきです。\n[来年|らいねん]、[大学|だいがく]に [入|はい]ります。[大学|だいがく]は とおいですから、まちを 〈3〉 なりません。でも、やすみの [日|ひ]には 〈4〉 つもりです。",
              words: ["作文", "町", "山", "近く", "小さい", "駅", "前", "店", "沢山", "有る", "毎週", "日曜日", "その", "買い物", "する", "人", "みんな", "優しい", "大好き", "来年", "大学", "入る", "遠い", "でも", "休み", "つもり"],
              questions: [
                {
                  id: "p3-g14",
                  choices: ["を", "に", "で", "が"],
                  answer: 2,
                  points: ["de-location"],
                  words: ["店"],
                  explain: "Where you shop takes で: その [店|みせ]で かいものを します."
                },
                {
                  id: "p3-g15",
                  choices: ["でも", "だから", "それから", "では"],
                  answer: 1,
                  points: ["kara-reason"],
                  words: ["でも", "だから", "それから", "では"],
                  explain: "The people are kind, so she loves the town: the second sentence follows from the first, so だから."
                },
                {
                  id: "p3-g16",
                  choices: ["[出|で]ても", "[出|で]ないで", "[出|で]なくては", "[出|で]たい"],
                  answer: 2,
                  points: ["nakuteha-naranai"],
                  words: ["出る"],
                  explain: "〜なくては なりません: \"have to\". The university is far, so she has to leave the town."
                },
                {
                  id: "p3-g17",
                  choices: ["かえって きたい", "かえって こない", "かえって きました", "かえって くる"],
                  answer: 3,
                  points: ["tsumori"],
                  words: ["帰る", "来る"],
                  explain: "つもり follows the dictionary form: かえって くる つもりです, \"I plan to come back\". でも shows she will come back."
                }
              ]
            }
          ],
          "short-passage": [
            {
              id: "p3-r18-text",
              intro: "[先生|せんせい]が この メールを [書|か]きました。",
              text: "みなさんへ\nあしたの しけんは [午前|ごぜん] [十時|じゅうじ]からでしたが、[午後|ごご] [二時|にじ]からに なりました。きょうしつは おなじです。えんぴつと けしゴムを [持|も]って きて ください。\n[先生|せんせい]",
              words: ["先生", "メール", "書く", "皆さん", "明日", "試験", "午前", "午後", "なる", "教室", "同じ", "鉛筆", "消しゴム", "持つ", "来る"],
              questions: [
                {
                  id: "p3-r18",
                  prompt: "あしたの しけんは [何時|なんじ]からですか。",
                  choices: ["[午前|ごぜん] [十時|じゅうじ]", "[午前|ごぜん] [十二時|じゅうにじ]", "[午後|ごご] [二時|にじ]", "[午後|ごご] [十時|じゅうじ]"],
                  answer: 2,
                  words: ["明日", "試験", "何時", "午前", "午後"],
                  explain: "The test was going to be at ten in the morning, but it has moved to two in the afternoon."
                }
              ]
            },
            {
              id: "p3-r19-text",
              intro: "キムさんは [友|とも]だちに メールを [書|か]きました。",
              text: "サラさん\nきのうは [本|ほん]を ありがとう。とても おもしろかったです。[日本|にほん]の [山|やま]の はなしが いちばん よかったです。あした [学校|がっこう]で かえします。こんどは わたしの [本|ほん]を かしますね。\nキム",
              words: ["友達", "メール", "書く", "昨日", "本", "ありがとう", "とても", "面白い", "日本", "山", "話", "一番", "いい", "明日", "学校", "返す", "今度", "私", "貸す"],
              questions: [
                {
                  id: "p3-r19",
                  prompt: "キムさんは あした [何|なに]を しますか。",
                  choices: ["サラさんに [本|ほん]を かえします。", "サラさんから [本|ほん]を かります。", "[本|ほん]を [買|か]います。", "[本|ほん]を [読|よ]みます。"],
                  answer: 0,
                  words: ["明日", "何", "する", "本", "返す", "借りる", "買う", "読む"],
                  explain: "Kim borrowed Sara's book and will give it back at school tomorrow. Next time Kim will lend one."
                }
              ]
            }
          ],
          "mid-passage": [
            {
              id: "p3-r20-text",
              intro: "アンナさんが [書|か]いた ぶんしょうです。",
              text: "わたしは [毎朝|まいあさ] じてんしゃで [会社|かいしゃ]へ [行|い]きます。[会社|かいしゃ]までは ２０ぷんぐらいです。[会社|かいしゃ]の [前|まえ]に じてんしゃを おく ところが あります。でも、きのうは [雨|あめ]でしたから、はじめて バスで [行|い]きました。\nバスは [人|ひと]が たくさん いて、とても せまかったです。わたしは バスの [中|なか]で ずっと [立|た]って いました。[会社|かいしゃ]まで ４０ぷんでした。じてんしゃの ほうが ずっと [早|はや]いです。\n[今日|きょう]は [天気|てんき]が よかったですから、また じてんしゃで [行|い]きました。あしたも じてんしゃで [行|い]きたいです。",
              words: ["書く", "文章", "毎朝", "自転車", "会社", "行く", "くらい", "前", "置く", "所", "有る", "でも", "昨日", "雨", "初めて", "バス", "人", "沢山", "居る", "とても", "狭い", "中", "立つ", "ずっと", "早い", "今日", "天気", "いい", "また", "明日"],
              questions: [
                {
                  id: "p3-r20",
                  prompt: "アンナさんは きのう [何|なに]で [会社|かいしゃ]へ [行|い]きましたか。",
                  choices: ["じてんしゃ", "[電車|でんしゃ]", "バス", "あるいて"],
                  answer: 2,
                  words: ["昨日", "何", "会社", "行く", "自転車", "電車", "バス", "歩く"],
                  explain: "It rained yesterday, so for the first time Anna took the bus."
                },
                {
                  id: "p3-r21",
                  prompt: "バスは どうでしたか。",
                  choices: [
                    "[人|ひと]が すくなくて、[早|はや]かったです。",
                    "[人|ひと]が おおかったですが、[早|はや]かったです。",
                    "[人|ひと]が すくなかったですが、おそかったです。",
                    "[人|ひと]が おおくて、おそかったです。"
                  ],
                  answer: 3,
                  words: ["バス", "人", "少ない", "早い", "多い", "遅い"],
                  explain: "The bus was crowded and took 40 minutes, twice as long as by bicycle."
                }
              ]
            }
          ],
          information: [
            {
              id: "p3-r22-text",
              instruction: "つぎの ぶんを [読|よ]んで、「さくらプール」の おかねを [見|み]て、しつもんに こたえて ください。こたえは １・２・３・４から いちばん いい ものを [一|ひと]つ えらんで ください。",
              text: "キムさんは [日曜日|にちようび]に [友|とも]だちと [二人|ふたり]で さくらプールへ [行|い]きます。[二人|ふたり]は [大学生|だいがくせい]です。",
              material: {
                title: "さくらプール",
                columns: ["だれ", "[一人|ひとり]"],
                rows: [
                  ["おとな", "６００[円|えん]"],
                  ["[大学生|だいがくせい]", "４００[円|えん]"],
                  ["[子|こ]ども", "２００[円|えん]"]
                ],
                notes: ["[土曜日|どようび]と [日曜日|にちようび]は [一人|ひとり] １００[円|えん] [高|たか]く なります。"]
              },
              words: ["プール", "お金", "日曜日", "友達", "二人", "行く", "大学生", "誰", "一人", "大人", "円", "子供", "土曜日", "高い", "なる"],
              questions: [
                {
                  id: "p3-r22",
                  prompt: "[二人|ふたり]は ぜんぶで いくら はらいますか。",
                  choices: ["８００[円|えん]", "１０００[円|えん]", "１２００[円|えん]", "１４００[円|えん]"],
                  answer: 1,
                  words: ["二人", "全部", "いくら", "払う", "円"],
                  explain: "University students pay 400 yen, but on Sunday it is 100 yen more: 500 yen each, 1000 yen for two."
                }
              ]
            }
          ]
        },
        listening: {
          task: [
            {
              id: "p3-l01",
              intro: "[先生|せんせい]が [話|はな]して います。",
              prompt: "[学生|がくせい]は [今日|きょう] うちで [何|なに]を しますか。",
              lines: [
                ["T", "では、[今日|きょう]は ここまでです。しゅくだいは さんじゅうページの もんだいです。それから、あしたは [漢字|かんじ]の テストが ありますから、[漢字|かんじ]も べんきょうして ください。"]
              ],
              choices: ["しゅくだいだけ", "[漢字|かんじ]の べんきょうだけ", "しゅくだいと [漢字|かんじ]の べんきょう", "テスト"],
              answer: 2,
              words: ["先生", "話す", "学生", "今日", "うち", "何", "する", "ここ", "まで", "宿題", "ページ", "問題", "それから", "明日", "漢字", "テスト", "有る", "勉強する", "だけ"],
              explain: "There is homework (page 30), and also a kanji test tomorrow to study for: both."
            },
            {
              id: "p3-l02",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[女|おんな]の[人|ひと]は [本|ほん]を どこに おきますか。",
              lines: [
                ["F", "この [本|ほん]は どこに おきましょうか。"],
                ["M", "つくえの [上|うえ]に おいて ください。あ、ちょっと まって ください。その [本|ほん]は [本|ほん]だなに いれて ください。"],
                ["F", "はい、わかりました。"]
              ],
              choices: ["つくえの [上|うえ]", "いすの [上|うえ]", "かばんの [中|なか]", "[本|ほん]だな"],
              answer: 3,
              words: ["女の人", "男の人", "話す", "本", "どこ", "置く", "この", "机", "上", "ちょっと", "待つ", "その", "本棚", "入れる", "分かる", "椅子", "かばん", "中"],
              explain: "He first says the desk, then changes his mind: the book goes on the bookshelf."
            },
            {
              id: "p3-l03",
              intro: "[男|おとこ]の[人|ひと]と [女|おんな]の[人|ひと]が [話|はな]して います。",
              prompt: "[二人|ふたり]は あした [何時|なんじ]に [会|あ]いますか。",
              lines: [
                ["M", "あした [何時|なんじ]に [会|あ]いましょうか。"],
                ["F", "[十時|じゅうじ]は どうですか。"],
                ["M", "[十時|じゅうじ]は ちょっと…。[十一時|じゅういちじ]は どうですか。"],
                ["F", "いいですよ。じゃ、[十一時|じゅういちじ]に。"]
              ],
              choices: ["[十時|じゅうじ]", "[十時|じゅうじ][半|はん]", "[十二時|じゅうにじ]", "[十一時|じゅういちじ]"],
              answer: 3,
              words: ["男の人", "女の人", "話す", "二人", "明日", "何時", "会う", "ちょっと", "いい", "じゃ", "半"],
              explain: "Ten doesn't suit him, so they meet at eleven."
            },
            {
              id: "p3-l04",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[二人|ふたり]は [中山|なかやま]さんに [何|なに]を あげますか。",
              lines: [
                ["F", "[中山|なかやま]さんの たんじょうびに [何|なに]を あげましょうか。"],
                ["M", "[本|ほん]は どうですか。"],
                ["F", "[中山|なかやま]さんは [本|ほん]を たくさん [持|も]って いますよ。"],
                ["M", "じゃ、[花|はな]は どうですか。"],
                ["F", "いいですね。そう しましょう。"]
              ],
              choices: ["[花|はな]", "[本|ほん]", "ケーキ", "とけい"],
              answer: 0,
              words: ["女の人", "男の人", "話す", "二人", "何", "上げる", "誕生日", "本", "沢山", "持つ", "じゃ", "花", "いい", "そう", "ケーキ", "時計"],
              explain: "Nakayama already has lots of books, so they give flowers."
            },
            {
              id: "p3-l05",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は この [後|あと] [何|なに]を しますか。",
              lines: [
                ["F", "てがみを [書|か]きましたか。"],
                ["M", "はい、[書|か]きました。"],
                ["F", "じゃ、ゆうびんきょくへ [行|い]って ください。きっても [買|か]って ください。"],
                ["M", "きっては もう [買|か]いました。"]
              ],
              choices: ["てがみを [書|か]きます。", "ゆうびんきょくへ [行|い]きます。", "きってを [買|か]います。", "[銀行|ぎんこう]へ [行|い]きます。"],
              answer: 1,
              words: ["女の人", "男の人", "話す", "この", "後", "何", "する", "手紙", "書く", "じゃ", "郵便局", "行く", "切手", "買う", "もう", "銀行"],
              explain: "The letter is written and he already has stamps, so he goes to the post office."
            },
            {
              id: "p3-l06",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は どの かさを [持|も]って [行|い]きますか。",
              lines: [
                ["F", "[雨|あめ]ですよ。かさを [持|も]って [行|い]って ください。"],
                ["M", "この くろい かさですか。"],
                ["F", "それは わたしのです。あおい かさを [持|も]って [行|い]って ください。"],
                ["M", "[白|しろ]い かさは？"],
                ["F", "[白|しろ]い かさは [兄|あに]のです。"]
              ],
              choices: ["くろい かさ", "[白|しろ]い かさ", "あおい かさ", "かさは [持|も]って [行|い]きません"],
              answer: 2,
              words: ["女の人", "男の人", "話す", "どの", "傘", "持つ", "行く", "雨", "この", "黒い", "それ", "私", "青い", "白い", "兄"],
              explain: "The black umbrella is hers and the white one her brother's, so he takes the blue one."
            },
            {
              id: "p3-l07",
              intro: "[男|おとこ]の[人|ひと]と [女|おんな]の[人|ひと]が [話|はな]して います。",
              prompt: "[二人|ふたり]は どこで ばんごはんを [食|た]べますか。",
              lines: [
                ["M", "ばんごはんは うちで [作|つく]りましょうか。"],
                ["F", "つかれましたから、レストランへ [行|い]きませんか。"],
                ["M", "いいですね。[駅|えき]の [前|まえ]の レストランは どうですか。"],
                ["F", "あそこは たかいですよ。[学校|がっこう]の [近|ちか]くの レストランに しましょう。"],
                ["M", "はい、そう しましょう。"]
              ],
              choices: ["うち", "[駅|えき]の [前|まえ]の レストラン", "[学校|がっこう]の しょくどう", "[学校|がっこう]の [近|ちか]くの レストラン"],
              answer: 3,
              words: ["男の人", "女の人", "話す", "二人", "どこ", "晩", "御飯", "食べる", "うち", "作る", "疲れる", "レストラン", "行く", "いい", "駅", "前", "あそこ", "高い", "学校", "近く", "そう", "食堂"],
              explain: "She is tired, and the restaurant by the station is expensive, so they choose the one near the school."
            }
          ],
          "key-point": [
            {
              id: "p3-l08",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[女|おんな]の[人|ひと]の かぎは どこに ありましたか。",
              lines: [
                ["F", "あれ、かぎが ありません。かばんの [中|なか]に ありませんでした。"],
                ["M", "つくえの [上|うえ]は？"],
                ["F", "つくえの [上|うえ]にも ありません。あ、ありました。ポケットの [中|なか]に ありました。"]
              ],
              choices: ["かばんの [中|なか]", "つくえの [上|うえ]", "ポケットの [中|なか]", "いすの [下|した]"],
              answer: 2,
              words: ["女の人", "男の人", "話す", "鍵", "どこ", "有る", "かばん", "中", "机", "上", "ポケット", "椅子", "下"],
              explain: "It wasn't in her bag or on the desk; it was in her pocket."
            },
            {
              id: "p3-l09",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は どうして きのう パーティーに [来|き]ませんでしたか。",
              lines: [
                ["F", "きのうは どうして パーティーに [来|き]ませんでしたか。"],
                ["M", "すみません。[国|くに]から [母|はは]が [来|き]ましたから、いっしょに ばんごはんを [食|た]べました。"]
              ],
              choices: ["[母|はは]と ばんごはんを [食|た]べたから", "びょうきだったから", "しごとが あったから", "パーティーを しらなかったから"],
              answer: 0,
              words: ["女の人", "男の人", "話す", "どうして", "昨日", "パーティー", "来る", "すみません", "国", "母", "一緒", "晩", "御飯", "食べる", "病気", "仕事", "有る", "知る"],
              explain: "His mother came from his home country, and he had dinner with her."
            },
            {
              id: "p3-l10",
              intro: "[男|おとこ]の[人|ひと]と [女|おんな]の[人|ひと]が [話|はな]して います。",
              prompt: "[女|おんな]の[人|ひと]は [土曜日|どようび]に [何時|なんじ]に [寝|ね]ますか。",
              lines: [
                ["M", "[毎晩|まいばん] [何時|なんじ]に [寝|ね]ますか。"],
                ["F", "[十一時|じゅういちじ]ごろ [寝|ね]ます。"],
                ["M", "おそいですね。"],
                ["F", "でも、[土曜日|どようび]は [十時|じゅうじ]に [寝|ね]ます。[日曜日|にちようび]の [朝|あさ] テニスを しますから。"]
              ],
              choices: ["[九時|くじ]", "[十時|じゅうじ]", "[十一時|じゅういちじ]", "[十二時|じゅうにじ]"],
              answer: 1,
              words: ["男の人", "女の人", "話す", "土曜日", "何時", "寝る", "毎晩", "ころ", "遅い", "でも", "日曜日", "朝", "テニス", "する"],
              explain: "She usually goes to bed around eleven, but at ten on Saturdays, because she plays tennis on Sunday mornings."
            },
            {
              id: "p3-l11",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は だれと りょこうに [行|い]きましたか。",
              lines: [
                ["F", "[先週|せんしゅう]は [何|なに]を しましたか。"],
                ["M", "りょこうに [行|い]きました。"],
                ["F", "[家族|かぞく]と [行|い]きましたか。"],
                ["M", "いいえ、[家族|かぞく]は いそがしかったですから、[大学|だいがく]の [友|とも]だちと [行|い]きました。"]
              ],
              choices: ["[家族|かぞく]", "[会社|かいしゃ]の [人|ひと]", "[一人|ひとり]で", "[大学|だいがく]の [友|とも]だち"],
              answer: 3,
              words: ["女の人", "男の人", "話す", "誰", "旅行", "行く", "先週", "何", "する", "家族", "忙しい", "大学", "友達", "会社", "人", "一人"],
              explain: "His family was busy, so he travelled with friends from university."
            },
            {
              id: "p3-l12",
              intro: "[男|おとこ]の[人|ひと]と [女|おんな]の[人|ひと]が [話|はな]して います。",
              prompt: "[女|おんな]の[人|ひと]の [部屋|へや]は どこですか。",
              lines: [
                ["M", "[中山|なかやま]さんの [部屋|へや]は この アパートの にかいですか。"],
                ["F", "いいえ、にかいじゃ ありません。よんかいです。"],
                ["M", "そうですか。たかいですね。"]
              ],
              choices: ["１かい", "２かい", "３かい", "４かい"],
              answer: 3,
              words: ["男の人", "女の人", "話す", "部屋", "どこ", "この", "アパート", "階", "そう", "高い"],
              explain: "Not the second floor: her room is on the fourth (よんかい)."
            },
            {
              id: "p3-l13",
              intro: "[女|おんな]の[人|ひと]と [男|おとこ]の[人|ひと]が [話|はな]して います。",
              prompt: "[男|おとこ]の[人|ひと]は いつ [国|くに]へ かえりますか。",
              lines: [
                ["F", "いつ [国|くに]へ かえりますか。"],
                ["M", "[来月|らいげつ]の [十日|とおか]です。"],
                ["F", "[二十日|はつか]ですか。"],
                ["M", "いいえ、[十日|とおか]です。"]
              ],
              choices: ["[来月|らいげつ]の [十日|とおか]", "[来月|らいげつ]の [二十日|はつか]", "[今月|こんげつ]の [十日|とおか]", "[今月|こんげつ]の [二十日|はつか]"],
              answer: 0,
              words: ["女の人", "男の人", "話す", "いつ", "国", "帰る", "来月", "十日", "二十日", "今月"],
              explain: "He goes home on the 10th of next month (とおか). She mishears it as the 20th (はつか)."
            }
          ],
          expression: [
            {
              id: "p3-l14",
              intro: "よる、[友|とも]だちに [会|あ]いました。",
              prompt: "[女|おんな]の[人|ひと]は [何|なん]と [言|い]いますか。",
              picture: "greeting-evening",
              speaker: "F",
              choices: ["おはようございます。", "こんばんは。", "おやすみなさい。"],
              answer: 1,
              words: ["夜", "友達", "会う", "女の人", "何", "言う", "おはようございます", "こんばんは", "おやすみなさい"],
              explain: "Meeting someone in the evening, you say こんばんは. おやすみなさい is said when going to bed."
            },
            {
              id: "p3-l15",
              intro: "[会社|かいしゃ]に [人|ひと]が [来|き]ました。",
              prompt: "[女|おんな]の[人|ひと]は [何|なん]と [言|い]いますか。",
              picture: "deck-douzo_woman_left",
              speaker: "F",
              choices: ["いってらっしゃい。", "ごちそうさまでした。", "どうぞ、こちらへ。"],
              answer: 2,
              words: ["会社", "人", "来る", "女の人", "何", "言う", "いってらっしゃい", "ごちそうさまでした", "どうぞ", "こちら"],
              explain: "Showing a visitor the way, you say どうぞ、こちらへ: \"This way, please.\""
            },
            {
              id: "p3-l16",
              intro: "[友|とも]だちに [電話|でんわ]を するのを わすれました。",
              prompt: "[女|おんな]の[人|ひと]は [何|なん]と [言|い]いますか。",
              picture: "apology-bow",
              speaker: "F",
              choices: ["すみませんでした。", "どういたしまして。", "いただきます。"],
              answer: 0,
              words: ["友達", "電話", "する", "忘れる", "女の人", "何", "言う", "すみません", "どういたしまして", "いただきます"],
              explain: "She forgot to phone her friend, so she apologises: すみませんでした."
            },
            {
              id: "p3-l17",
              intro: "じゅぎょうで しつもんが あります。",
              prompt: "[男|おとこ]の[子|こ]は [何|なん]と [言|い]いますか。",
              picture: "deck-pose_kyosyu_boy",
              speaker: "M",
              choices: ["[先生|せんせい]、さようなら。", "[先生|せんせい]、しつもんが あります。", "[先生|せんせい]、おかえりなさい。"],
              answer: 1,
              words: ["授業", "質問", "有る", "男の子", "何", "言う", "先生", "さようなら", "おかえりなさい"],
              explain: "With a question in class, you raise your hand and say [先生|せんせい]、しつもんが あります."
            },
            {
              id: "p3-l18",
              intro: "[友|とも]だちに プレゼントを あげます。",
              prompt: "[女|おんな]の[人|ひと]は [何|なん]と [言|い]いますか。",
              picture: "kanji-present-motsu-woman",
              speaker: "F",
              choices: ["いただきます。", "ごちそうさまでした。", "これ、どうぞ。"],
              answer: 2,
              words: ["友達", "プレゼント", "上げる", "女の人", "何", "言う", "いただきます", "ごちそうさまでした", "これ", "どうぞ"],
              explain: "Giving a present, you hold it out and say これ、どうぞ."
            }
          ],
          response: [
            {
              id: "p3-l19",
              lines: [["F", "いつ [日本|にほん]へ [来|き]ましたか。"]],
              speaker: "M",
              choices: ["[友|とも]だちと [来|き]ました。", "きょねん [来|き]ました。", "[東京|とうきょう]から [来|き]ました。"],
              answer: 1,
              words: ["いつ", "日本", "来る", "友達", "去年", "東京"],
              explain: "いつ asks when: きょねん, \"last year\"."
            },
            {
              id: "p3-l20",
              lines: [["M", "この ケーキ、[一|ひと]つ いかがですか。"]],
              speaker: "F",
              choices: ["ありがとうございます。いただきます。", "はい、いかがです。", "どういたしまして。"],
              answer: 0,
              words: ["この", "ケーキ", "一つ", "いかが", "ありがとうございます", "いただきます", "どういたしまして"],
              explain: "Offered something to eat, you thank them and say いただきます."
            },
            {
              id: "p3-l21",
              lines: [["F", "[駅|えき]は どこですか。"]],
              speaker: "M",
              choices: ["[駅|えき]へ [行|い]きます。", "[電車|でんしゃ]で [行|い]きました。", "あの [銀行|ぎんこう]の [前|まえ]です。"],
              answer: 2,
              words: ["駅", "どこ", "行く", "電車", "あの", "銀行", "前"],
              explain: "どこ asks where: in front of that bank."
            },
            {
              id: "p3-l22",
              lines: [["M", "[今日|きょう]は どうも ありがとうございました。"]],
              speaker: "F",
              choices: ["いただきます。", "どういたしまして。", "おかえりなさい。"],
              answer: 1,
              words: ["今日", "どうも", "ありがとうございます", "いただきます", "どういたしまして", "おかえりなさい"],
              explain: "To a thank-you, you answer どういたしまして."
            },
            {
              id: "p3-l23",
              lines: [["F", "その くつ、どこで [買|か]いましたか。"]],
              speaker: "M",
              choices: ["デパートです。", "[先週|せんしゅう]です。", "５０００[円|えん]でした。"],
              answer: 0,
              words: ["その", "靴", "どこ", "買う", "デパート", "先週", "円"],
              explain: "どこで asks where: at a department store. せんしゅう answers when, and 5000 yen how much."
            },
            {
              id: "p3-l24",
              lines: [["M", "[何|なに]か [飲|の]みませんか。"]],
              speaker: "F",
              choices: ["いいえ、[飲|の]みませんでした。", "はい、[飲|の]んで ください。", "ええ、コーヒーを [飲|の]みましょう。"],
              answer: 2,
              words: ["何か", "飲む", "ええ", "コーヒー"],
              explain: "〜ませんか invites; ええ、[飲|の]みましょう accepts."
            }
          ]
        }
      }
    }
  ];

  return { PAPERS };
});
