(function exposeKanjiFoundation(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  const vocabulary = isNode ? require("./n5-vocabulary-data.js") : root.N5VocabularyData;
  const matching = isNode ? require("./answer-matching.js") : root.AnswerMatching;
  const api = factory(vocabulary, matching);
  if (isNode) module.exports = api;
  else root.KanjiFoundation = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createKanjiFoundation(vocabulary, matching) {
  "use strict";

  if (!matching?.readingMatches) throw new Error("Answer matching did not load.");
  // Readings may be typed in romaji (with or without long-vowel marks) or kana.
  const { normaliseAnswer, readingMatches } = matching;

  const VERSION = "1.3";
  const SYLLABUS_NAME = "N5 Kanji Foundation";

  const CATEGORIES = Object.freeze([
    { id: "numbers", label: "Numbers and counting", description: "Numbers, amounts, prices, and counters." },
    { id: "time", label: "Time and calendar", description: "Days, weeks, dates, and telling the time." },
    { id: "people", label: "People and family", description: "People, family members, and relationships." },
    { id: "school", label: "School and language", description: "Learning, books, language, and school life." },
    { id: "position", label: "Position and direction", description: "Location, size, and compass directions." },
    { id: "actions", label: "Everyday actions", description: "High-frequency actions used in beginner sentences." },
    { id: "places", label: "Places and travel", description: "Countries, transport, shops, and common places." },
    { id: "nature", label: "Nature and weather", description: "Landscape, weather, and basic colours." },
    { id: "body", label: "Body and basic concepts", description: "Body parts and other essential foundation kanji." }
  ]);

  // [character, meanings, on readings, kun readings, categories, preferred words, confusions]
  // This is a versioned, JLPT-oriented foundation curriculum. The JLPT does
  // not publish a fixed official character list, so Skoura never labels it as
  // an official syllabus. Readings are deliberately limited to useful beginner
  // readings rather than reproducing every dictionary reading.
  const RAW_ENTRIES = [
    ["一", ["one"], ["いち", "いつ"], ["ひと", "ひとつ"], ["numbers"], ["一つ", "一番", "一日"], ["二"]],
    ["二", ["two"], ["に"], ["ふた", "ふたつ"], ["numbers"], ["二つ", "二人", "二日"], ["一"]],
    ["三", ["three"], ["さん"], ["み", "みっつ"], ["numbers"], ["三つ", "三人", "三日"], []],
    ["四", ["four"], ["し"], ["よ", "よん", "よっつ"], ["numbers"], ["四つ", "四人", "四日"], []],
    ["五", ["five"], ["ご"], ["いつ", "いつつ"], ["numbers"], ["五つ", "五人", "五日"], []],
    ["六", ["six"], ["ろく"], ["む", "むっつ"], ["numbers"], ["六つ", "六人", "六日"], []],
    ["七", ["seven"], ["しち"], ["なな", "ななつ"], ["numbers"], ["七つ", "七人", "七日"], []],
    ["八", ["eight"], ["はち"], ["や", "やっつ"], ["numbers"], ["八つ", "八人", "八日"], []],
    ["九", ["nine"], ["きゅう", "く"], ["ここの", "ここのつ"], ["numbers"], ["九つ", "九人", "九日"], []],
    ["十", ["ten"], ["じゅう", "じゅっ", "じっ"], ["とお"], ["numbers"], ["十", "十日", "十分"], ["千"]],
    ["百", ["hundred"], ["ひゃく"], [], ["numbers"], ["百", "三百", "六百"], []],
    ["千", ["thousand"], ["せん"], ["ち"], ["numbers"], ["千", "三千", "八千"], ["十"]],
    ["万", ["ten thousand"], ["まん"], [], ["numbers"], ["一万", "万"], []],
    ["円", ["yen", "circle"], ["えん"], ["まる"], ["numbers"], ["円", "百円"], []],
    ["日", ["day", "sun"], ["にち", "じつ"], ["ひ", "か"], ["time", "nature"], ["日本", "毎日", "日曜日", "今日"], ["目"]],
    ["月", ["month", "moon"], ["げつ", "がつ"], ["つき"], ["time", "nature"], ["月曜日", "今月", "一月", "月"], ["日"]],
    ["火", ["fire"], ["か"], ["ひ"], ["time", "nature"], ["火曜日", "火"], []],
    ["水", ["water"], ["すい"], ["みず"], ["time", "nature"], ["水曜日", "水"], []],
    ["木", ["tree", "wood"], ["もく", "ぼく"], ["き"], ["time", "nature"], ["木曜日", "木"], ["本"]],
    ["金", ["gold", "money"], ["きん"], ["かね"], ["time", "numbers"], ["金曜日", "お金", "金"], []],
    ["土", ["earth", "soil"], ["ど", "と"], ["つち"], ["time", "nature"], ["土曜日", "土"], ["士"]],
    ["年", ["year"], ["ねん"], ["とし"], ["time"], ["今年", "去年", "来年", "毎年"], []],
    ["時", ["time", "hour"], ["じ"], ["とき"], ["time"], ["時間", "何時", "一時", "時"], []],
    ["分", ["minute", "part", "understand"], ["ぶん", "ふん", "ぷん"], ["わ"], ["time", "actions"], ["五分", "十分", "分かる", "自分"], []],
    ["半", ["half"], ["はん"], ["なか"], ["time", "numbers"], ["半", "一時半", "半分"], []],
    ["午", ["noon"], ["ご"], [], ["time"], ["午前", "午後"], []],
    ["前", ["before", "front"], ["ぜん"], ["まえ"], ["time", "position"], ["午前", "名前", "前"], []],
    ["後", ["after", "behind"], ["ご", "こう"], ["あと", "うしろ"], ["time", "position"], ["午後", "後", "後ろ"], []],
    ["今", ["now"], ["こん"], ["いま"], ["time"], ["今", "今日", "今週", "今年"], []],
    ["毎", ["every"], ["まい"], [], ["time"], ["毎日", "毎週", "毎月", "毎年"], []],
    ["週", ["week"], ["しゅう"], [], ["time"], ["今週", "来週", "毎週", "先週"], []],
    ["人", ["person"], ["じん", "にん"], ["ひと"], ["people"], ["人", "日本人", "一人", "二人"], ["入"]],
    ["男", ["man", "male"], ["だん", "なん"], ["おとこ"], ["people"], ["男", "男の人", "男の子"], []],
    ["女", ["woman", "female"], ["じょ", "にょ"], ["おんな"], ["people"], ["女", "女の人", "女の子"], []],
    ["子", ["child"], ["し", "す"], ["こ"], ["people", "school"], ["子供", "男の子", "女の子"], []],
    ["父", ["father"], ["ふ"], ["ちち"], ["people"], ["父", "お父さん", "祖父"], []],
    ["母", ["mother"], ["ぼ"], ["はは"], ["people"], ["母", "お母さん", "祖母"], []],
    ["友", ["friend"], ["ゆう"], ["とも"], ["people"], ["友達"], []],
    ["先", ["previous", "ahead"], ["せん"], ["さき"], ["people", "school", "time"], ["先生", "先週", "先"], []],
    ["生", ["life", "birth"], ["せい", "しょう"], ["い", "う", "なま"], ["people", "school"], ["先生", "学生", "生まれる", "誕生日"], []],
    ["学", ["study", "learning"], ["がく"], ["まな"], ["school"], ["学生", "学校", "大学", "留学生"], []],
    ["校", ["school"], ["こう"], [], ["school"], ["学校", "高校", "校庭"], []],
    ["本", ["book", "origin"], ["ほん"], ["もと"], ["school"], ["本", "日本", "本屋", "本棚"], ["木"]],
    ["語", ["language", "word"], ["ご"], ["かた"], ["school"], ["日本語", "英語", "外国語", "単語"], []],
    ["上", ["up", "above"], ["じょう"], ["うえ", "あ", "のぼ"], ["position"], ["上", "上手", "上げる"], ["下"]],
    ["下", ["down", "below"], ["か", "げ"], ["した", "さ", "くだ"], ["position"], ["下", "地下鉄", "下手", "下さい"], ["上"]],
    ["中", ["middle", "inside"], ["ちゅう", "じゅう"], ["なか"], ["position"], ["中", "中国", "一日中", "途中"], []],
    ["大", ["big", "large"], ["だい", "たい"], ["おお"], ["position"], ["大きい", "大学", "大丈夫", "大勢"], ["太"]],
    ["小", ["small", "little"], ["しょう"], ["ちい", "こ"], ["position"], ["小さい", "小学校", "小さな"], []],
    ["左", ["left"], ["さ"], ["ひだり"], ["position"], ["左"], ["右"]],
    ["右", ["right"], ["う", "ゆう"], ["みぎ"], ["position"], ["右"], ["左"]],
    ["東", ["east"], ["とう"], ["ひがし"], ["position", "places"], ["東", "東京"], ["西"]],
    ["西", ["west"], ["せい", "さい"], ["にし"], ["position", "places"], ["西"], ["東"]],
    ["南", ["south"], ["なん"], ["みなみ"], ["position", "places"], ["南"], ["北"]],
    ["北", ["north"], ["ほく"], ["きた"], ["position", "places"], ["北"], ["南"]],
    ["外", ["outside", "foreign"], ["がい", "げ"], ["そと", "はず"], ["position", "places"], ["外国", "外国人", "外", "外す"], []],
    ["行", ["go", "conduct"], ["こう", "ぎょう"], ["い", "ゆ"], ["actions", "places"], ["行く", "旅行", "銀行", "飛行機"], []],
    ["来", ["come", "next"], ["らい"], ["く"], ["actions", "time"], ["来る", "来週", "来年"], []],
    ["入", ["enter", "put in"], ["にゅう"], ["はい", "い"], ["actions", "position"], ["入る", "入口", "入れる"], ["人"]],
    ["出", ["exit", "leave"], ["しゅつ"], ["で", "だ"], ["actions", "position"], ["出る", "出口", "出す", "出かける"], []],
    ["見", ["see", "look"], ["けん"], ["み"], ["actions"], ["見る", "見せる", "意見", "見える"], []],
    ["聞", ["hear", "listen", "ask"], ["ぶん", "もん"], ["き"], ["actions"], ["聞く", "新聞"], []],
    ["読", ["read"], ["どく"], ["よ"], ["actions", "school"], ["読む", "読書"], []],
    ["書", ["write"], ["しょ"], ["か"], ["actions", "school"], ["書く", "辞書", "図書館", "教科書"], []],
    ["話", ["speak", "talk"], ["わ"], ["はな", "はなし"], ["actions", "school"], ["話す", "話", "電話", "会話"], []],
    ["言", ["say", "word"], ["げん", "ごん"], ["い", "こと"], ["actions", "school"], ["言う", "言葉"], []],
    ["食", ["eat", "food"], ["しょく"], ["た"], ["actions"], ["食べる", "食堂", "食事"], []],
    ["飲", ["drink"], ["いん"], ["の"], ["actions"], ["飲む", "飲み物"], []],
    ["買", ["buy"], ["ばい"], ["か"], ["actions"], ["買う", "買い物"], []],
    ["休", ["rest", "holiday"], ["きゅう"], ["やす"], ["actions", "time"], ["休む", "休日", "夏休み"], []],
    ["何", ["what", "how many"], ["か"], ["なに", "なん"], ["body"], ["何", "何時", "何人"], []],
    ["名", ["name"], ["めい", "みょう"], ["な"], ["people", "school"], ["名前", "有名", "片仮名"], []],
    ["国", ["country"], ["こく"], ["くに"], ["places"], ["国", "外国", "中国"], []],
    ["白", ["white"], ["はく", "びゃく"], ["しろ", "しら"], ["nature"], ["白", "白い", "面白い"], []],
    ["電", ["electricity"], ["でん"], [], ["places", "body"], ["電気", "電車", "電話"], []],
    ["車", ["car", "vehicle"], ["しゃ"], ["くるま"], ["places"], ["車", "電車", "自転車"], []],
    ["駅", ["station"], ["えき"], [], ["places"], ["駅", "駅前"], []],
    ["山", ["mountain"], ["さん"], ["やま"], ["nature", "places"], ["山", "富士山"], []],
    ["川", ["river"], ["せん"], ["かわ"], ["nature", "places"], ["川"], []],
    ["天", ["heaven", "sky"], ["てん"], ["あめ", "あま"], ["nature"], ["天気"], []],
    ["気", ["spirit", "feeling", "air"], ["き", "け"], [], ["nature", "body"], ["元気", "天気", "電気", "気分"], []],
    ["雨", ["rain"], ["う"], ["あめ"], ["nature"], ["雨", "大雨"], []],
    ["高", ["high", "expensive"], ["こう"], ["たか"], ["position"], ["高い", "高校"], []],
    ["長", ["long", "leader"], ["ちょう"], ["なが"], ["position"], ["長い", "校長"], []],
    ["間", ["interval", "between", "room"], ["かん", "けん"], ["あいだ", "ま"], ["time", "position"], ["時間", "間", "人間"], []],
    ["店", ["shop", "store"], ["てん"], ["みせ"], ["places"], ["店", "喫茶店", "店員"], []],
    ["道", ["road", "way"], ["どう"], ["みち"], ["places"], ["道", "歩道"], []],
    ["会", ["meet", "association"], ["かい", "え"], ["あ"], ["people", "actions"], ["会う", "会社", "会話"], []],
    ["社", ["company", "shrine"], ["しゃ"], ["やしろ"], ["places"], ["会社", "社会", "神社"], []],
    ["手", ["hand"], ["しゅ"], ["て"], ["body"], ["手", "上手", "下手", "切手"], []],
    ["足", ["foot", "leg", "sufficient"], ["そく"], ["あし", "た"], ["body"], ["足", "足りる"], []],
    ["目", ["eye"], ["もく"], ["め", "ま"], ["body"], ["目", "一番目"], ["日"]],
    ["口", ["mouth", "opening"], ["こう", "く"], ["くち"], ["body", "places"], ["口", "入口", "出口"], []],
    ["耳", ["ear"], ["じ"], ["みみ"], ["body"], ["耳"], []],
    // Version 1.1 adds the N5 kanji the first version left out.
    ["安", ["cheap", "safe", "peaceful"], ["あん"], ["やす"], ["body"], ["安い"], ["女"]],
    ["花", ["flower"], ["か"], ["はな"], ["nature"], ["花", "花瓶"], []],
    ["魚", ["fish"], ["ぎょ"], ["さかな", "うお"], ["nature"], ["魚"], []],
    ["空", ["sky", "empty"], ["くう"], ["そら", "あ", "から"], ["nature"], ["空"], []],
    ["古", ["old"], ["こ"], ["ふる"], ["body"], ["古い"], []],
    ["少", ["few", "a little"], ["しょう"], ["すこ", "すく"], ["numbers"], ["少し", "少ない"], ["小"]],
    ["新", ["new"], ["しん"], ["あたら", "あら"], ["body"], ["新しい", "新聞"], []],
    ["多", ["many", "a lot"], ["た"], ["おお"], ["numbers"], ["多い", "多分"], ["夕"]],
    ["立", ["stand"], ["りつ"], ["た"], ["actions"], ["立つ"], []],
    // Version 1.3 adds 曜, for the days of the week: some lists put it at N4,
    // but 月曜日 to 日曜日 are everyday N5 words.
    ["曜", ["weekday", "day of the week"], ["よう"], [], ["time"], ["月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日", "日曜日"], []]
  ];

  // Strokes per kanji, as written in the Japanese school standard.
  const STROKES = Object.freeze({
    一: 1, 二: 2, 三: 3, 四: 5, 五: 4, 六: 4, 七: 2, 八: 2, 九: 2, 十: 2, 百: 6, 千: 3, 万: 3, 円: 4,
    日: 4, 月: 4, 火: 4, 水: 4, 木: 4, 金: 8, 土: 3, 年: 6, 時: 10, 分: 4, 半: 5, 午: 4,
    前: 9, 後: 9, 今: 4, 毎: 6, 週: 11, 人: 2, 男: 7, 女: 3, 子: 3, 父: 4, 母: 5, 友: 4, 先: 6,
    生: 5, 学: 8, 校: 10, 本: 5, 語: 14, 上: 3, 下: 3, 中: 4, 大: 3, 小: 3, 左: 5, 右: 5, 東: 8,
    西: 6, 南: 9, 北: 5, 外: 5, 行: 6, 来: 7, 入: 2, 出: 5, 見: 7, 聞: 14, 読: 14, 書: 10,
    話: 13, 言: 7, 食: 9, 飲: 12, 買: 12, 休: 6, 何: 7, 名: 6, 国: 8, 白: 5,
    電: 13, 車: 7, 駅: 14, 山: 3, 川: 3, 天: 4, 気: 6, 雨: 8, 高: 10, 長: 8, 間: 12, 店: 8,
    道: 12, 会: 6, 社: 7, 手: 4, 足: 7, 目: 5, 口: 3, 耳: 6, 安: 6, 花: 7, 魚: 11, 空: 8,
    古: 5, 少: 4, 新: 13, 多: 6, 立: 5, 曜: 18
  });

  // Every course kanji is N5. The JLPT publishes no kanji list, so this is
  // the level the widely used study lists give; kanji they put at N4 (the
  // other colours, 帰, 家, 力) are not taught here. 曜 is the exception: lists
  // differ on it, and the days of the week are N5 words.
  const JLPT_LEVEL = "N5";
  const COURSE_KANJI = new Set(RAW_ENTRIES.map((row) => row[0]));

  // Common words written only in course kanji, for kanji the N5 vocabulary
  // list gives one word or none once words with untaught kanji are held back
  // (火曜日, 土曜日, 友達…). Several also teach a kanji's second reading.
  const word = (id, expression, kana, romaji, meanings, partOfSpeech, sourceIndex) => Object.freeze({
    id,
    expression,
    alternatives: Object.freeze([]),
    segments: Object.freeze([Object.freeze({ base: expression, reading: kana })]),
    kana,
    alternateReadings: Object.freeze([]),
    romaji: Object.freeze(romaji),
    meanings: Object.freeze(meanings),
    partOfSpeech,
    categoryIds: Object.freeze(["common-nouns"]),
    genkiLessons: Object.freeze([]),
    sourceIndex
  });
  const SUPPLEMENTAL_WORDS = Object.freeze([
    word("kanji-foundation-hi", "火", "ひ", ["hi"], ["fire"], "Noun", 10000),
    word("kanji-foundation-tsuchi", "土", "つち", ["tsuchi", "tuti"], ["soil", "earth", "ground"], "Noun", 10001),
    word("kanji-foundation-yuujin", "友人", "ゆうじん", ["yuujin", "yujin"], ["friend"], "Noun", 10002),
    word("kanji-foundation-jinkou", "人口", "じんこう", ["jinkou", "jinko", "zinkou"], ["population"], "Noun", 10003),
    word("kanji-foundation-ogawa", "小川", "おがわ", ["ogawa"], ["stream", "brook"], "Noun", 10004),
    word("kanji-foundation-isshou", "一生", "いっしょう", ["isshou", "issho", "issyou"], ["one's whole life", "lifetime"], "Noun", 10005),
    word("kanji-foundation-ko", "子", "こ", ["ko"], ["child"], "Noun", 10006),
    word("kanji-foundation-kazan", "火山", "かざん", ["kazan"], ["volcano"], "Noun", 10007),
    word("kanji-foundation-suichuu", "水中", "すいちゅう", ["suichuu", "suichu", "suityuu"], ["underwater"], "Noun", 10008),
    word("kanji-foundation-sen-en", "千円", "せんえん", ["sen'en", "senen"], ["1,000 yen", "a thousand yen"], "Noun", 10009),
    word("kanji-foundation-ichiman-en", "一万円", "いちまんえん", ["ichiman'en", "ichimanen", "itimanen"], ["10,000 yen", "ten thousand yen"], "Noun", 10010),
    word("kanji-foundation-ten", "天", "てん", ["ten"], ["the heavens", "the sky"], "Noun", 10011),
    word("kanji-foundation-me-ordinal", "～目", "～め", ["me"], ["-th (for order: 一つ目, the first one)", "ordinal"], "Suffix", 10012),
    word("kanji-foundation-meijin", "名人", "めいじん", ["meijin"], ["expert", "master"], "Noun", 10013),
    word("kanji-foundation-hyakuen", "百円", "ひゃくえん", ["hyakuen", "hyaku'en"], ["100 yen", "a hundred yen"], "Noun", 10014),
    word("kanji-foundation-migite", "右手", "みぎて", ["migite"], ["right hand"], "Noun", 10015),
    word("kanji-foundation-hidarite", "左手", "ひだりて", ["hidarite"], ["left hand"], "Noun", 10016),
    word("kanji-foundation-koukou", "高校", "こうこう", ["koukou", "kokou", "koko"], ["high school"], "Noun", 10017),
    word("kanji-foundation-hitokoto", "一言", "ひとこと", ["hitokoto"], ["a word", "a few words"], "Noun", 10018),
    word("kanji-foundation-ooame", "大雨", "おおあめ", ["ooame", "oame"], ["heavy rain"], "Noun", 10019),
    word("kanji-foundation-ekimae", "駅前", "えきまえ", ["ekimae"], ["in front of the station"], "Noun", 10020),
    word("kanji-foundation-kitaguchi", "北口", "きたぐち", ["kitaguchi", "kitaguti"], ["north exit"], "Noun", 10021),
    word("kanji-foundation-tariru", "足りる", "たりる", ["tariru"], ["to be enough"], "Verb", 10022),
    word("kanji-foundation-kokuritsu", "国立", "こくりつ", ["kokuritsu", "kokuritu"], ["national", "state-run"], "Noun", 10023),
    word("kanji-foundation-dokusho", "読書", "どくしょ", ["dokusho", "dokusyo"], ["reading (books)"], "Noun", 10024),
    word("kanji-foundation-shachou", "社長", "しゃちょう", ["shachou", "shacho", "syatyou"], ["company president"], "Noun", 10025),
    word("kanji-foundation-hanami", "花見", "はなみ", ["hanami"], ["cherry-blossom viewing"], "Noun", 10026),
    word("kanji-foundation-higashiguchi", "東口", "ひがしぐち", ["higashiguchi", "higasiguti"], ["east exit"], "Noun", 10027),
    word("kanji-foundation-nishiguchi", "西口", "にしぐち", ["nishiguchi", "nisiguti"], ["west exit"], "Noun", 10028),
    word("kanji-foundation-minamiguchi", "南口", "みなみぐち", ["minamiguchi", "minamiguti"], ["south exit"], "Noun", 10029),
    word("kanji-foundation-aku", "空く", "あく", ["aku"], ["to become free", "to become empty"], "Verb", 10030),
    // Counter and date forms with sound changes, practised as whole words.
    word("kanji-foundation-ippon", "一本", "いっぽん", ["ippon"], ["one long, thin thing"], "Number / counter", 10031),
    word("kanji-foundation-sanbon", "三本", "さんぼん", ["sanbon"], ["three long, thin things"], "Number / counter", 10032),
    word("kanji-foundation-yonin", "四人", "よにん", ["yonin"], ["four people"], "Number / counter", 10033),
    word("kanji-foundation-juuyokka", "十四日", "じゅうよっか", ["juuyokka", "juyokka"], ["the 14th (of the month)", "fourteen days"], "Noun", 10034),
    word("kanji-foundation-shigatsu", "四月", "しがつ", ["shigatsu", "sigatu"], ["April"], "Noun", 10035),
    word("kanji-foundation-shichigatsu", "七月", "しちがつ", ["shichigatsu", "sitigatu"], ["July"], "Noun", 10036),
    word("kanji-foundation-kugatsu", "九月", "くがつ", ["kugatsu", "kugatu"], ["September"], "Noun", 10037),
    word("kanji-foundation-ippun", "一分", "いっぷん", ["ippun"], ["one minute"], "Number / counter", 10038),
    word("kanji-foundation-sanpun", "三分", "さんぷん", ["sanpun"], ["three minutes"], "Number / counter", 10039),
    word("kanji-foundation-yoji", "四時", "よじ", ["yoji", "yozi"], ["four o'clock"], "Noun", 10040),
    word("kanji-foundation-kuji", "九時", "くじ", ["kuji", "kuzi"], ["nine o'clock"], "Noun", 10041),
    word("kanji-foundation-isshuukan", "一週間", "いっしゅうかん", ["isshuukan", "isshukan", "issyuukan"], ["one week"], "Noun", 10042)
  ]);
  const WORDS = Object.freeze([
    ...(Array.isArray(vocabulary?.WORDS) ? vocabulary.WORDS : []),
    ...SUPPLEMENTAL_WORDS
  ]);
  const CATEGORY_BY_ID = new Map(CATEGORIES.map((category) => [category.id, category]));

  function visibleWord(word) {
    return (Array.isArray(word?.segments) ? word.segments : [])
      .map((segment) => typeof segment === "string" ? segment : String(segment?.base || ""))
      .join("") || String(word?.expression || "");
  }

  // A word is held back, as WaniKani does, until the course teaches every
  // kanji it is written with: 時計 waits for a 計 the N5 course never teaches.
  function onlyCourseKanji(word) {
    return (visibleWord(word).match(/[一-鿿]/gu) || []).every((character) => COURSE_KANJI.has(character));
  }

  // Words every kanji in them lists, beyond its usual six: words spelled like
  // another but taught apart (一日 ついたち, ～人 にん), and counter and date
  // forms whose sounds change (四人 よにん, 一本 いっぽん).
  const ALWAYS_LISTED = new Set([
    "n5-tsuitachi", "n5-nin",
    "kanji-foundation-ippon", "kanji-foundation-sanbon", "kanji-foundation-yonin", "kanji-foundation-juuyokka",
    "kanji-foundation-shigatsu", "kanji-foundation-shichigatsu", "kanji-foundation-kugatsu",
    "kanji-foundation-ippun", "kanji-foundation-sanpun", "kanji-foundation-yoji", "kanji-foundation-kuji",
    "kanji-foundation-isshuukan"
  ]);

  // How many words a kanji's lesson shows before the always-listed ones.
  const lessonWordCount = (preferred) => Math.max(6, preferred.length);

  function wordsForCharacter(character, preferred = []) {
    const rank = new Map(preferred.map((expression, index) => [expression, index]));
    return WORDS
      .filter((word) => visibleWord(word).includes(character) && onlyCourseKanji(word))
      .sort((left, right) => {
        const leftText = visibleWord(left);
        const rightText = visibleWord(right);
        const leftRank = rank.has(leftText) ? rank.get(leftText) : 999;
        const rightRank = rank.has(rightText) ? rank.get(rightText) : 999;
        return leftRank - rightRank
          || leftText.length - rightText.length
          || (Number(left.sourceIndex) || 0) - (Number(right.sourceIndex) || 0);
      })
      .filter((word, index, rows) => !ALWAYS_LISTED.has(word.id)
        && rows.findIndex((candidate) => visibleWord(candidate) === visibleWord(word)) === index)
      // Usually six; more when the kanji lists more words it must show, as 曜
      // does with all seven days of the week.
      .slice(0, lessonWordCount(preferred))
      .concat(WORDS.filter((word) => ALWAYS_LISTED.has(word.id) && visibleWord(word).includes(character))
        .sort((left, right) => (rank.has(visibleWord(left)) ? rank.get(visibleWord(left)) : 999) - (rank.has(visibleWord(right)) ? rank.get(visibleWord(right)) : 999)));
  }

  const ENTRIES = Object.freeze(RAW_ENTRIES.map((row, index) => {
    const [character, meanings, onReadings, kunReadings, categoryIds, preferredWords, confusions] = row;
    return Object.freeze({
      id: `n5-kanji-${character.codePointAt(0).toString(16)}`,
      index,
      character,
      strokes: STROKES[character] || 0,
      jlpt: JLPT_LEVEL,
      meanings: Object.freeze([...meanings]),
      onReadings: Object.freeze([...onReadings]),
      kunReadings: Object.freeze([...kunReadings]),
      categoryIds: Object.freeze(categoryIds.filter((id) => CATEGORY_BY_ID.has(id))),
      confusions: Object.freeze([...confusions]),
      words: Object.freeze(wordsForCharacter(character, preferredWords)),
      lessonWords: lessonWordCount(preferredWords)
    });
  }));
  const ENTRY_BY_ID = new Map(ENTRIES.map((entry) => [entry.id, entry]));
  const ENTRY_BY_CHARACTER = new Map(ENTRIES.map((entry) => [entry.character, entry]));

  const DEFAULT_SETTINGS = Object.freeze({
    selectedSources: Object.freeze(["category:numbers", "category:time"]),
    newKanji: 5,
    direction: "mixed",
    font: "rounded",
    fontChosen: false,
    autoAdvance: true,
    unlimited: true,
    autoplayAudio: true,
    hasChosenSet: false
  });

  function normaliseSettings(value, customSets = []) {
    const source = value && typeof value === "object" ? value : {};
    const hasSelectedSources = Array.isArray(source.selectedSources);
    const customIds = new Set(customSets.map((set) => `custom:${set.id}`));
    const validSources = new Set([
      "all",
      "weak",
      ...CATEGORIES.map((category) => `category:${category.id}`),
      ...customIds
    ]);
    const selectedSources = [...new Set((Array.isArray(source.selectedSources)
      ? source.selectedSources
      : DEFAULT_SETTINGS.selectedSources).map(String).filter((id) => validSources.has(id)))];
    return {
      selectedSources: selectedSources.length ? selectedSources : [...DEFAULT_SETTINGS.selectedSources],
      newKanji: [3, 5, 10].includes(Number(source.newKanji)) ? Number(source.newKanji) : DEFAULT_SETTINGS.newKanji,
      direction: ["meaning", "reading", "orthography", "context", "mixed"].includes(source.direction)
        ? source.direction
        : DEFAULT_SETTINGS.direction,
      // Kanji use Grammar's rounded font unless the learner picked another
      // from the Kanji settings gear. Fonts saved before that choice existed
      // are dropped, because they were never shown.
      font: source.fontChosen === true && ["rounded", "gothic", "ud", "mincho", "textbook"].includes(source.font)
        ? source.font
        : DEFAULT_SETTINGS.font,
      fontChosen: source.fontChosen === true,
      autoAdvance: source.autoAdvance !== false,
      unlimited: source.unlimited !== false,
      // A word is said aloud after a right reading in a review, as on WaniKani.
      autoplayAudio: source.autoplayAudio !== false,
      hasChosenSet: source.hasChosenSet === true || (hasSelectedSources && selectedSources.length > 0)
    };
  }

  function normaliseMeaning(value) {
    return normaliseAnswer(value)
      .replace(/^(?:a|an|the|to)\s+/, "")
      .trim();
  }

  function meaningMatches(entry, value) {
    const answer = normaliseMeaning(value);
    return entry.meanings.some((meaning) => normaliseMeaning(meaning) === answer);
  }

  function entryById(id) {
    return ENTRY_BY_ID.get(String(id)) || null;
  }

  function entryByCharacter(character) {
    return ENTRY_BY_CHARACTER.get(String(character)) || null;
  }

  function categoryById(id) {
    return CATEGORY_BY_ID.get(String(id)) || null;
  }

  function entriesForSource(sourceId, customSets = [], progress = {}) {
    if (sourceId === "all") return [...ENTRIES];
    if (sourceId === "weak") {
      return ENTRIES.filter((entry) => {
        const stats = progress[entry.id];
        const attempts = Number(stats?.correct || 0) + Number(stats?.incorrect || 0);
        return attempts > 0 && (Number(stats.incorrect) > 0 || Number(stats.correct) / attempts < 0.8);
      });
    }
    if (String(sourceId).startsWith("category:")) {
      const categoryId = String(sourceId).slice("category:".length);
      return ENTRIES.filter((entry) => entry.categoryIds.includes(categoryId));
    }
    if (String(sourceId).startsWith("custom:")) {
      const setId = String(sourceId).slice("custom:".length);
      const set = customSets.find((candidate) => candidate.id === setId);
      const ids = new Set(set?.kanjiIds || []);
      return ENTRIES.filter((entry) => ids.has(entry.id));
    }
    return [];
  }

  function entriesForSources(sourceIds, customSets = [], progress = {}) {
    const ids = new Set();
    (Array.isArray(sourceIds) ? sourceIds : []).forEach((sourceId) => {
      entriesForSource(sourceId, customSets, progress).forEach((entry) => ids.add(entry.id));
    });
    return ENTRIES.filter((entry) => ids.has(entry.id));
  }

  function normaliseStats(value) {
    const source = value && typeof value === "object" ? value : {};
    const modes = {};
    ["meaning", "reading", "orthography", "context"].forEach((mode) => {
      const row = source.modes?.[mode] || {};
      modes[mode] = {
        correct: Math.max(0, Number(row.correct) || 0),
        incorrect: Math.max(0, Number(row.incorrect) || 0),
        totalResponseMs: Math.max(0, Number(row.totalResponseMs) || 0)
      };
    });
    return {
      shown: Math.max(0, Number(source.shown) || 0),
      correct: Math.max(0, Number(source.correct) || 0),
      incorrect: Math.max(0, Number(source.incorrect) || 0),
      totalResponseMs: Math.max(0, Number(source.totalResponseMs) || 0),
      firstSeenAt: Math.max(0, Number(source.firstSeenAt) || 0),
      lastSeenAt: Math.max(0, Number(source.lastSeenAt) || 0),
      correctDays: [...new Set((Array.isArray(source.correctDays) ? source.correctDays : [])
        .map(String).filter((key) => /^\d{4}-\d{2}-\d{2}$/.test(key)))].slice(-30),
      confusions: source.confusions && typeof source.confusions === "object" ? { ...source.confusions } : {},
      modes
    };
  }

  function masteryState(value) {
    const stats = normaliseStats(value);
    const attempts = stats.correct + stats.incorrect;
    if (!attempts) return "new";
    const accuracy = stats.correct / attempts;
    const developedModes = Object.values(stats.modes).filter((mode) => mode.correct >= 2).length;
    if (stats.correctDays.length >= 3 && developedModes >= 3 && stats.correct >= 10 && accuracy >= 0.85) return "secure";
    if (stats.correctDays.length >= 2 && developedModes >= 2 && stats.correct >= 5 && accuracy >= 0.7) return "developing";
    return "learning";
  }

  function weakness(value) {
    const stats = normaliseStats(value);
    const rows = Object.entries(stats.modes).map(([mode, row]) => {
      const attempts = row.correct + row.incorrect;
      const accuracy = attempts ? row.correct / attempts : 1;
      const averageMs = attempts ? row.totalResponseMs / attempts : 0;
      return { mode, attempts, accuracy, averageMs, score: attempts ? (1 - accuracy) * 100 + Math.min(30, averageMs / 200) : 0 };
    }).filter((row) => row.attempts);
    rows.sort((left, right) => right.score - left.score);
    return rows[0] || null;
  }

  return Object.freeze({
    VERSION,
    SYLLABUS_NAME,
    CATEGORIES,
    ENTRIES,
    SUPPLEMENTAL_WORDS,
    DEFAULT_SETTINGS,
    visibleWord,
    entryById,
    entryByCharacter,
    categoryById,
    entriesForSource,
    entriesForSources,
    normaliseSettings,
    normaliseAnswer,
    normaliseMeaning,
    meaningMatches,
    readingMatches,
    normaliseStats,
    masteryState,
    weakness
  });
});
