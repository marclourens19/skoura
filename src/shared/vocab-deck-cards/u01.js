(function exposeVocabDeckCardsU01(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabDeckCardGroups = root.VocabDeckCardGroups || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCardsU01() {
  "use strict";

  // Skoura N5 deck, word group u01: Unit 1 Meeting people.
  // Format: vocab-deck-cards.js. Each sentence is written to fit its picture.
  const card = (wordId, meaning, sentence, english, picture, extra = {}) => ({ wordId, meaning, sentence, english, picture, ...extra });

  return Object.freeze({
    group: "u01",
    cards: Object.freeze([
      card("vocab-ohayou-gozaimasu", "good morning", "{おはようございます}。[今日|きょう]もいい[天気|てんき]ですね。", "Good morning. Nice weather again today, isn't it?", "greeting-morning"),
      card("vocab-konnichiwa", "hello; good afternoon", "{こんにちは}。お[元気|げんき]ですか。", "Hello. How are you?", "greeting-daytime"),
      card("vocab-hajimemashite", "nice to meet you", "{はじめまして}。[田中|たなか]です。", "Nice to meet you. I'm Tanaka.", "self-introduction"),
      card("vocab-yoroshiku-onegaishimasu", "pleased to meet you", "マリアです。どうぞ{よろしくおねがいします}。", "I'm Maria. Pleased to meet you.", "yoroshiku-bow"),
      card("vocab-kochirakoso", "likewise; the pleasure is mine", "{こちらこそ}、よろしくおねがいします。", "The pleasure is mine. Nice to meet you too.", "bowing-to-each-other"),
      card("vocab-konbanwa", "good evening", "{こんばんは}。[今晩|こんばん]は[月|つき]がきれいですね。", "Good evening. The moon is lovely tonight, isn't it?", "greeting-evening"),
      card("vocab-sumimasen", "excuse me", "{すみません}、[水|みず]をください。", "Excuse me, some water, please.", "calling-staff"),
      card("vocab-arigatou-gozaimasu", "thank you", "プレゼント、{ありがとうございます}。", "Thank you for the present.", "greeting-thanks"),
      card("vocab-douitashimashite", "you're welcome", "{どういたしまして}。また[来|き]てください。", "You're welcome. Please come again.", "deck-ojigi_man"),
      card("vocab-dewa-mata", "see you then", "{では、また}[明日|あした]。", "See you tomorrow, then.", "waving-see-you"),
      card("vocab-sayounara", "goodbye", "[先生|せんせい]、{さようなら}。", "Goodbye, teacher.", "greeting-goodbye"),
      card("vocab-ogenkide", "take care (when parting)", "{お[元気|げんき]で}。また[会|あ]いましょう。", "Take care. Let's meet again.", "message-ogenkide"),
      card("watashi", "I; me", "{[私|わたし]}は[会社員|かいしゃいん]です。", "I work for a company.", "deck-jikosyoukai_businesswoman"),
      card("anata", "you", "{あなた}のお[名前|なまえ]は？", "What's your name?", "deck-thumbnail_point"),
      card("sensei", "teacher", "[私|わたし]の{[先生|せんせい]}は[日本人|にほんじん]です。", "My teacher is Japanese.", "teacher", { say: { "日本人": "にほんじん" } }),
      card("gakusei", "student", "[兄|あに]は[大学|だいがく]の{[学生|がくせい]}です。", "My older brother is a university student.", "student-man"),
      card("n5-san", "Mr.; Ms. (after a name)", "この[名札|なふだ]は[山田|やまだ]{さん}のです。", "This name badge is Ms. Yamada's.", "name-badge"),
      card("vocab-boku", "I (used by boys and men)", "{[僕|ぼく]}の[名前|なまえ]はケンです。", "My name is Ken.", "deck-jikosyoukai_boy"),
      card("namae", "name", "ここに{[名前|なまえ]}を[書|か]いてください。", "Please write your name here.", "name-badge"),
      card("hito", "person", "あの{[人|ひと]}はだれですか。", "Who is that person?", "person-figure"),
      card("n5-donata", "who (polite)", "{どなた}ですか。", "Who is it?", "knocking-woman"),
      card("n5-watakushi", "I (formal)", "{[私|わたくし]}は[山田|やまだ]です。", "I am Yamada.", "deck-jikosyoukai_businessman", { say: { "私": "わたくし" }, wordSay: "わたくし" }),
      card("n5-jibun", "oneself; myself", "{[自分|じぶん]}で[部屋|へや]をそうじします。", "I clean my room myself.", "deck-jibun_migaki_woman"),
      card("vocab-shoukaisuru", "to introduce", "[友達|ともだち]を{[紹介|しょうかい]します}。", "Let me introduce my friend.", "introducing-someone"),
      card("n5-hai", "yes", "{はい}、[私|わたし]です。", "Yes, that's me.", "raising-hand"),
      card("n5-iie", "no", "{いいえ}、[私|わたし]は[学生|がくせい]じゃないです。", "No, I'm not a student.", "head-shake-woman"),
      card("n5-sou", "so; like that", "{そう}ですか。わかりました。", "Is that so? I see.", "deck-hanashiai_man"),
      card("n5-chigau", "to be different; to be wrong", "それは{[違|ちが]います}。", "That's not right.", "head-shake-man"),
      card("n5-doumo", "thanks", "{どうも}ありがとう。", "Thanks very much.", "change-at-till"),
      card("vocab-ie-no", "no (softer than いいえ)", "{いえ}、[大丈夫|だいじょうぶ]です。", "Oh no, I'm fine.", "deck-pose_enryo_woman"),
      card("vocab-shitsurei-shimasu", "excuse me (entering or leaving)", "{しつれいします}。[入|はい]ってもいいですか。", "Excuse me. May I come in?", "knocking-man"),
      card("vocab-shitsurei-shimashita", "sorry about that", "どうも{しつれいしました}。", "I'm very sorry about that.", "deck-pose_syazai_sliding_dogeza_man"),
      card("n5-o", "polite prefix", "{お}[茶|ちゃ]をどうぞ。", "Please have some tea.", "deck-sweets_ochagashi_otsukigashi"),
      card("n5-ee", "yes", "{ええ}、そうです。", "Yes, that's right.", "nodding-man"),
      card("vocab-gomennasai", "I'm sorry", "[遅|おそ]くなって{ごめんなさい}。", "Sorry I'm late.", "apology-bow"),
      card("nihon", "Japan", "{[日本|にほん]}には[山|やま]がたくさんあります。", "Japan has a lot of mountains.", "japan-map", { say: { "日本": "にほん" }, wordSay: "にほん" }),
      card("n5-kuni", "country", "どの{[国|くに]}に[行|い]きたいですか。", "Which country do you want to go to?", "flags-of-the-world"),
      card("n5-gaikoku", "foreign country; abroad", "[来年|らいねん]、{[外国|がいこく]}へ[行|い]きます。", "I'm going abroad next year.", "world-map"),
      card("n5-gaikokujin", "foreigner", "[京都|きょうと]には{[外国人|がいこくじん]}が[多|おお]いです。", "There are a lot of foreigners in Kyoto.", "foreign-tourists"),
      card("vocab-amerika", "the United States", "{アメリカ}のニューヨークに[行|い]きました。", "I went to New York in the United States.", "statue-of-liberty"),
      card("vocab-okuni", "your country (polite)", "{お[国|くに]}はどちらですか。", "Which country are you from?", "deck-nakayoshi_world_kids"),
      card("vocab-igirisu", "the United Kingdom", "{イギリス}のロンドンはきれいな[町|まち]です。", "London, in the UK, is a beautiful city.", "big-ben"),
      card("vocab-shusshin", "where someone is from", "ご{[出身|しゅっしん]}はどこですか。", "Where are you from?", "deck-chikyuugi"),
      card("nihongo", "Japanese (language)", "{[日本語|にほんご]}を[勉強|べんきょう]しています。", "I'm studying Japanese.", "studying-japanese"),
      card("n5-go-2", "language (after a country)", "[兄|あに]はスペイン{[語|ご]}が[話|はな]せます。", "My older brother can speak Spanish.", "deck-thumbnail_study_gogaku_woman", { wordSay: "ご" }),
      card("n5-eigo", "English (language)", "{[英語|えいご]}の[授業|じゅぎょう]は[楽|たの]しいです。", "English class is fun.", "english-class"),
      card("vocab-nihonjin", "Japanese person", "{[日本人|にほんじん]}の[友達|ともだち]がいます。", "I have a Japanese friend.", "deck-fashion_wafuku_woman", { say: { "日本人": "にほんじん" }, wordSay: "にほんじん" }),
      card("n5-jin", "person from (a country)", "マリアさんはスペイン{[人|じん]}です。", "Maria is Spanish.", "deck-akusyu_man_gaikokujin", { wordSay: "じん" }),
      card("vocab-igirisujin", "British person", "{イギリス[人|じん]}の[先生|せんせい]に[会|あ]いました。", "I met a British teacher.", "deck-world_uk_heitai"),
      card("vocab-amerikajin", "American person", "あの[警官|けいかん]は{アメリカ[人|じん]}です。", "That police officer is American.", "deck-job_police_newyork_woman"),
      card("vocab-chuugoku", "China", "{[中国|ちゅうごく]}は[大|おお]きい[国|くに]です。", "China is a big country.", "great-wall"),
      card("vocab-kankoku", "South Korea", "{[韓国|かんこく]}の[服|ふく]はきれいですね。", "Korean clothes are beautiful, aren't they?", "hanbok"),
      card("vocab-oosutoraria", "Australia", "{オーストラリア}は[今|いま]、[夏|なつ]です。", "It's summer in Australia now.", "sydney-opera-house"),
      card("vocab-suweeden", "Sweden", "これは{スウェーデン}のおみやげです。", "This is a souvenir from Sweden.", "dala-horse"),
      card("vocab-firipin", "the Philippines", "{フィリピン}の[冷|つめ]たいお[菓子|かし]です。", "It's a cold sweet from the Philippines.", "deck-sweets_haluhalo_haroharo"),
      card("vocab-chuugokujin", "Chinese person", "リンさんは{[中国人|ちゅうごくじん]}です。", "Lin is Chinese.", "deck-chinadress_girl"),
      card("vocab-kankokujin", "South Korean person", "{[韓国人|かんこくじん]}の[友達|ともだち]とチーズドッグを[食|た]べました。", "I ate a cheese dog with my Korean friend.", "deck-cheese_dog"),
      card("vocab-oosutorariajin", "Australian person", "{オーストラリア[人|じん]}の[友達|ともだち]はカンガルーが[好|す]きです。", "My Australian friend loves kangaroos.", "deck-animal_kangaroo"),
      card("vocab-kanada", "Canada", "これは{カナダ}のメープルシロップです。", "This is maple syrup from Canada.", "maple-syrup"),
      card("vocab-doitsu", "Germany", "{ドイツ}には[古|ふる]いお[城|しろ]があります。", "There are old castles in Germany.", "neuschwanstein"),
      card("vocab-indo", "India", "これは{インド}の[有名|ゆうめい]な[建物|たてもの]です。", "This is a famous building in India.", "taj-mahal"),
      card("vocab-un", "yeah (casual yes)", "{うん}、いいよ。", "Yeah, sure.", "nodding-woman"),
      card("vocab-uun-nope", "nope (casual no)", "{ううん}、[行|い]きたくない。", "Nope, I don't want to go.", "deck-family_iyagaru_boy"),
      card("vocab-ohayou", "morning! (casual)", "お[母|かあ]さん、{おはよう}！", "Morning, Mum!", "deck-neoki_boy_sawayaka"),
      card("vocab-gomen", "sorry (casual)", "{ごめん}、[忘|わす]れた。", "Sorry, I forgot.", "sorry-hands-together"),
      card("vocab-arigatou", "thanks (casual)", "いつも{ありがとう}。", "Thanks for everything, as always.", "deck-itsumoarigatou_title2"),
      card("n5-ja", "well then", "{じゃ}、また[明日|あした]ね。", "Well then, see you tomorrow.", "deck-byebye_boy"),
      card("n5-aa", "ah; oh", "{ああ}、[財布|さいふ]がない！", "Oh no, my wallet's gone!", "deck-pose_shock_man"),
      card("vocab-hisashiburi", "long time no see", "{[久|ひさ]しぶり}！[元気|げんき]だった？", "Long time no see! How have you been?", "reunion"),
      card("vocab-aisatsu", "greeting; a short speech", "[校長|こうちょう][先生|せんせい]が{[挨拶|あいさつ]}をしました。", "The head teacher gave a short speech.", "head-teacher-speech"),
      card("vocab-ojigi", "bow", "[日本|にほん]では{お[辞儀|じぎ]}をします。", "In Japan, people bow.", "bow", { say: { "日本": "にほん" } })
    ])
  });
});
