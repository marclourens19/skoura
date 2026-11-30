(function exposeN5GrammarData(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.N5GrammarData = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createN5GrammarData() {
  "use strict";

  const VERSION = "1.0";
  const SYLLABUS_NAME = "N5 Grammar Foundation";

  const CATEGORIES = Object.freeze([
    { id: "foundations", label: "Sentence foundations", description: "Copulas, sentence topics, questions, and the basic adjective systems." },
    { id: "particles", label: "Particles", description: "The core particles and their distinct beginner-level uses." },
    { id: "demonstratives", label: "Demonstratives and questions", description: "This, that, where, who, why, and other essential question words." },
    { id: "verbs", label: "Verb forms", description: "Polite and plain verb forms across present, past, and negative sentences." },
    { id: "description", label: "Description and modification", description: "Adjectives, noun modification, nominalization, and explanatory language." },
    { id: "linking", label: "Linking and reasons", description: "Connect events and qualities, then give reasons or contrast ideas." },
    { id: "time", label: "Time and sequence", description: "Before, after, until, already, still, habits, and experiences." },
    { id: "requests", label: "Requests and intentions", description: "Invite, request, permit, prohibit, advise, and express plans or wants." },
    { id: "comparison", label: "Amount and comparison", description: "Approximate amounts, limits, choices, change, and comparisons." },
    { id: "giving", label: "Likes, skills and giving", description: "Likes and dislikes, what someone is good or bad at, and giving and receiving." }
  ]);

  // [id, pattern, reading, meaning, category, formation, usage note,
  //  Japanese example, English example, search aliases]
  //
  // The JLPT does not publish a fixed official N5 grammar list. This versioned
  // foundation separates meanings that a learner must interpret differently,
  // even when the written form is the same. Explanations and examples are
  // original Skoura content and intentionally concise enough to scan quickly.
  const RAW_POINTS = [
    ["copula-da", "だ", "da", "plain \"is / am / are\"", "foundations", "Noun / な-adjective + だ", "Use in casual statements. Do not add だ after an い-adjective.", "今日は休みだ。", "Today is a day off.", "copula casual"],
    ["copula-desu", "です", "desu", "polite \"is / am / are\"", "foundations", "Noun / adjective + です", "Adds politeness. With い-adjectives, です does not carry the tense by itself.", "この町は静かです。", "This town is quiet.", "copula polite"],
    ["topic-wa", "は", "wa", "marks the sentence topic", "particles", "Topic + は + comment", "Written は but pronounced わ. It frames what the rest of the sentence is about.", "私は会社員です。", "I am an office worker.", "topic particle as for"],
    ["particle-mo", "も", "mo", "also; too; neither", "particles", "Noun + も", "Often replaces は, が, or を. With a negative predicate it can mean \"neither\" or \"not either\".", "妹も学生です。", "My younger sister is also a student.", "also too neither"],
    ["kore", "これ", "kore", "this thing near the speaker", "demonstratives", "これ + particle / これです", "Use by itself for a thing near the speaker. It cannot directly modify a noun.", "これは私の傘です。", "This is my umbrella.", "this pronoun"],
    ["sore", "それ", "sore", "that thing near the listener", "demonstratives", "それ + particle / それです", "Refers to a thing near the listener or something just mentioned.", "それは何ですか。", "What is that?", "that pronoun"],
    ["are", "あれ", "are", "that thing over there", "demonstratives", "あれ + particle / あれです", "Refers to a thing away from both speaker and listener.", "あれは富士山です。", "That over there is Mount Fuji.", "that over there pronoun"],
    ["adjective-ii", "いい・よい", "ii / yoi", "good", "description", "いい + noun / いいです", "いい is irregular in conjugation: use よくない, よかった, and よくなかった.", "今日はいい天気です。", "The weather is good today.", "good adjective irregular yoi"],
    ["no-possession", "の", "no", "possession or noun relationship", "particles", "Noun A + の + Noun B", "The relationship is broader than ownership and can mark type, origin, or affiliation.", "これは日本語の本です。", "This is a Japanese-language book.", "possessive noun modifier"],
    ["i-adjective", "い-adjective", "i adjective", "adjective ending in い", "description", "い-adjective + noun / い-adjectiveです", "The final い changes when the adjective is conjugated. Not every word ending in い is an い-adjective.", "赤い車を買いました。", "I bought a red car.", "i adjective present"],
    ["na-adjective", "な-adjective", "na adjective", "noun-like adjective", "description", "な-adjective + な + noun", "Use な before a noun, but だ or です when it ends a sentence.", "静かな部屋で勉強します。", "I study in a quiet room.", "na adjective noun like"],
    ["question-ka", "か", "ka", "marks a question", "particles", "Sentence + か", "In polite Japanese, か turns a statement into a question without requiring rising intonation.", "銀行はどこですか。", "Where is the bank?", "question particle"],

    ["subject-ga", "が", "ga", "marks or identifies the subject", "particles", "Subject + が + predicate", "Often introduces new information or identifies exactly who or what has a property.", "猫がいます。", "There is a cat.", "subject identification particle"],
    ["ending-yo", "よ", "yo", "adds emphasis or new information", "particles", "Sentence + よ", "Signals that the speaker is informing or assuring the listener.", "この店は安いですよ。", "This shop is inexpensive, you know.", "sentence ending emphasis"],
    ["ending-ne", "ね", "ne", "seeks agreement or shared feeling", "particles", "Sentence + ね", "Softly checks that the listener agrees or shares the observation.", "きれいな月ですね。", "It is a beautiful moon, isn't it?", "sentence ending right agreement"],
    ["ichidan-dictionary", "る-verb: dictionary", "ru verb dictionary", "plain non-past form of a る-verb", "verbs", "Stem + る", "Covers present or future meaning. Remove ます and restore る for regular る-verbs.", "毎朝パンを食べる。", "I eat bread every morning.", "ichidan dictionary plain"],
    ["godan-dictionary", "う-verb: dictionary", "u verb dictionary", "plain non-past form of a う-verb", "verbs", "Final u-row sound in dictionary form", "The final kana changes across conjugations. The dictionary form covers present and future.", "父は新聞を読む。", "My father reads the newspaper.", "godan dictionary plain"],
    ["object-wo", "を", "o", "marks the direct object", "particles", "Object + を + transitive verb", "Written を but normally pronounced お in modern Japanese.", "音楽を聞きます。", "I listen to music.", "direct object particle"],
    ["polite-masu", "ます", "masu", "polite non-past verb ending", "verbs", "Verb stem + ます", "Expresses a polite present, habitual, or future action.", "明日東京へ行きます。", "I will go to Tokyo tomorrow.", "polite verb present future"],
    ["polite-past", "ました・ませんでした", "mashita / masen deshita", "polite past verb ending", "verbs", "Verb stem + ました / ませんでした", "Says what you did or didn't do, politely. Only the ending changes: 食べます → 食べました → 食べませんでした.", "昨日友達と映画を見ました。", "I watched a movie with a friend yesterday.", "polite past did didn't mashita masen deshita"],
    ["ichidan-negative", "る-verb: ない", "ru verb nai", "plain negative form of a る-verb", "verbs", "Remove る + ない", "Use for present or future negation in plain speech.", "今日は肉を食べない。", "I will not eat meat today.", "ichidan negative plain"],
    ["godan-negative", "う-verb: ない", "u verb nai", "plain negative form of a う-verb", "verbs", "Final u-row kana → a-row + ない", "For verbs ending in う, change う to わ before ない.", "日曜日は働かない。", "I do not work on Sundays.", "godan negative plain"],
    ["to-and", "と", "to", "joins a complete list of nouns", "particles", "Noun A + と + Noun B", "Links nouns as a complete list. Use や when the list is only representative.", "りんごとバナナを買いました。", "I bought apples and bananas.", "and complete list"],
    ["koko", "ここ", "koko", "here; this place", "demonstratives", "ここ + particle / ここです", "Refers to the speaker's current or nearby place.", "ここは図書館です。", "This place is a library.", "here place"],
    ["soko", "そこ", "soko", "there; that place", "demonstratives", "そこ + particle / そこです", "Refers to a place near the listener or a place already mentioned.", "そこに座ってください。", "Please sit there.", "there place"],
    ["asoko", "あそこ", "asoko", "over there", "demonstratives", "あそこ + particle / あそこです", "Refers to a place away from both speaker and listener.", "駅はあそこです。", "The station is over there.", "over there place"],

    ["de-location", "で: place", "de", "place where an action happens", "particles", "Place + で + action verb", "Use に for existence or destination, but で for the setting of an action.", "公園で走ります。", "I run in the park.", "action location particle"],
    ["ni-core", "に", "ni", "time, destination, target, or location", "particles", "Time / destination / target + に", "Its role depends on the predicate: a point in time, destination, recipient, or location of existence.", "七時に起きます。", "I wake up at seven.", "time destination target existence"],
    ["ka-or", "か: or", "ka", "or between alternatives", "particles", "Noun A + か + Noun B", "Connects alternatives. A second か can mark both sides explicitly.", "紅茶かコーヒーをください。", "Tea or coffee, please.", "or alternatives"],
    ["to-with", "と: with", "to", "together with", "particles", "Person + と + verb", "Marks the person who participates in an action with someone.", "友達と映画を見ました。", "I watched a movie with a friend.", "with together companion"],
    ["deshou", "でしょう", "deshou", "probably; right? polite", "foundations", "Plain form + でしょう", "Expresses a likely guess or asks for confirmation politely. Nouns and な-adjectives take it directly, with no だ: 雨でしょう.", "明日は雨でしょう。", "It will probably rain tomorrow.", "probably confirmation polite"],
    ["darou", "だろう", "darou", "probably; right? plain", "foundations", "Plain form + だろう", "The plain counterpart of でしょう, attached the same way (雨だろう, with no extra だ). Tone can sound firm depending on context.", "彼も来るだろう。", "He will probably come too.", "probably confirmation casual"],
    ["ga-aru", "〜がある", "ga aru", "there is; have, for things", "foundations", "Thing + がある", "Use for inanimate things, events, or abstract matters. People and animals normally take いる.", "机の上に本があります。", "There is a book on the desk.", "exist inanimate have"],
    ["ga-iru", "〜がいる", "ga iru", "there is; have, for people and animals", "foundations", "Person / animal + がいる", "Use for people and animals. In polite speech, use います.", "庭に犬がいます。", "There is a dog in the garden.", "exist animate person animal"],
    ["kono", "この", "kono", "this + noun", "demonstratives", "この + noun", "Modifies a noun near the speaker and cannot stand alone.", "この靴は軽いです。", "These shoes are light.", "this determiner"],
    ["sono", "その", "sono", "that + noun", "demonstratives", "その + noun", "Modifies a noun near the listener or connected to something just mentioned.", "その本を見せてください。", "Please show me that book.", "that determiner"],
    ["ano", "あの", "ano", "that + noun over there", "demonstratives", "あの + noun", "Modifies a noun away from both speaker and listener.", "あの人は先生です。", "That person over there is a teacher.", "that over there determiner"],
    ["ndesu", "んです・のです", "n desu / no desu", "explanation or background", "description", "Plain form + んです / のです", "Adds explanatory context. After a noun or な-adjective, use なんです.", "電車が遅れたんです。", "The thing is, the train was late.", "explanatory background fact"],
    ["no-question", "の？", "no", "casual explanatory question", "description", "Plain form + の？", "A conversational question asking for context or explanation; the casual んですか. After a noun or な-adjective, use なの？. Tone matters.", "もう帰るの？", "Are you going home already?", "casual explanatory question"],
    ["i-past", "い-adjective: 〜かった", "katta", "past affirmative adjective", "description", "Remove い + かった", "The adjective itself carries past tense; です may be added afterward for politeness.", "昨日は寒かったです。", "It was cold yesterday.", "i adjective past affirmative"],

    ["no-nominaliser", "のは・のが", "no wa / no ga", "turns an action into a noun-like idea", "description", "Plain verb + の + particle", "の lets an action behave like a noun. は makes it the topic; が often appears with preferences or skill.", "歩くのは楽しいです。", "Walking is enjoyable.", "nominalizer verb noun action"],
    ["i-before-noun", "い-adjective + noun", "i adjective noun", "describes a noun directly", "description", "い-adjective + noun", "Keep the final い when the adjective sits directly before its noun.", "新しい自転車がほしいです。", "I want a new bicycle.", "adjective modify noun"],
    ["na-before-noun", "な-adjective + な + noun", "na adjective na noun", "describes a noun directly", "description", "な-adjective + な + noun", "The linking な is required before the noun.", "便利なアプリを使います。", "I use a convenient app.", "adjective modify noun"],
    ["e-iku", "〜へ行く", "e iku", "go toward a destination", "particles", "Place + へ + 行く", "へ focuses on direction. に can mark a more specific destination.", "来年日本へ行きます。", "I will go to Japan next year.", "go toward destination"],
    ["suru", "する", "suru", "do; make; choose", "verbs", "Noun + する / Object + を + する", "Many nouns become verbs with する. It is irregular: します, しない, した.", "毎日運動します。", "I exercise every day.", "do irregular verb"],
    ["kuru", "来る", "kuru", "come", "verbs", "来る → 来ます / 来ない / 来た", "An irregular movement verb. Its reading changes across forms.", "友達が家に来ます。", "A friend will come to my house.", "come irregular verb"],
    ["ichidan-past", "る-verb: 〜た", "ru verb ta", "plain past form of a る-verb", "verbs", "Remove る + た", "Expresses a completed past action in plain style.", "昨日映画を見た。", "I watched a movie yesterday.", "ichidan past plain"],
    ["godan-past", "う-verb: 〜た", "u verb ta", "plain past form of a う-verb", "verbs", "Dictionary ending changes to った / んだ / いた / いだ / した", "The sound change follows the verb's final kana. One exception: 行く → 行った.", "駅まで歩いた。", "I walked to the station.", "godan past plain ta form"],
    ["suki", "〜が好き", "ga suki", "like; be fond of", "giving", "Thing + が + 好きだ / です", "好き is a な-adjective, not a verb. The liked thing normally takes が.", "私は猫が好きです。", "I like cats.", "like preference"],
    ["kirai", "〜がきらい", "ga kirai", "dislike; not be fond of", "giving", "Thing + が + きらいだ / です", "きらい behaves as a な-adjective even though it ends in い.", "弟は野菜がきらいです。", "My younger brother dislikes vegetables.", "dislike preference 嫌い"],
    ["no-ga-suki", "〜のが好き", "no ga suki", "like doing", "giving", "Plain verb + のが好き", "の nominalizes the action, and が marks it as the thing liked.", "日本語を読むのが好きです。", "I like reading Japanese.", "like action doing"],
    ["ga-aru-modifier", "〜がある + noun", "ga aru noun", "noun that has something", "description", "Noun A + がある + Noun B", "A clause ending in ある can directly modify the following noun.", "庭がある家に住んでいます。", "I live in a house that has a garden.", "relative clause has"],
    ["i-negative", "い-adjective: 〜くない", "kunai", "present negative adjective", "description", "Remove い + くない", "Use くありません as a more formal polite alternative.", "このかばんは重くないです。", "This bag is not heavy.", "i adjective negative"],

    ["de-means", "で: means", "de", "by; with; using", "particles", "Tool / language / transport + で", "Marks the means, instrument, language, or transport used for an action.", "箸でご飯を食べます。", "I eat rice with chopsticks.", "means tool language transport"],
    ["node-reason", "ので", "node", "because; since", "linking", "Plain form + ので", "Gives a reason with a softer, more explanatory tone than から. Use なので after nouns and な-adjectives.", "静かなので、ここで勉強します。", "Because it is quiet, I study here.", "because since reason softer"],
    ["kara-reason", "から: reason", "kara", "because; since", "linking", "Reason + から", "Directly states the speaker's reason. It can follow polite or plain clauses.", "忙しいから、今日は行きません。", "Because I am busy, I will not go today.", "because reason direct"],
    ["kara-origin", "から: from", "kara", "starting point or source", "particles", "Time / place / person + から", "Marks where something starts in time or space, or who it comes from.", "九時から働きます。", "I work from nine o'clock.", "from origin starting point source"],
    ["kedo", "けど", "kedo", "but; though", "linking", "Clause A + けど + Clause B", "Conversational contrast. Nouns and な-adjectives take だけど. It can also trail off to soften a request or leave an implication unstated.", "小さいけど、便利です。", "It is small, but convenient.", "but although conversational"],
    ["ga-contrast", "が: but", "ga", "but; however", "linking", "Clause A + が + Clause B", "A more formal or neutral connector than けど when marking contrast.", "行きたいですが、時間がありません。", "I want to go, but I do not have time.", "but however contrast"],
    ["ichidan-negative-past", "る-verb: 〜なかった", "ru verb nakatta", "plain negative-past form of a る-verb", "verbs", "Remove る + なかった", "Says a る-verb action did not happen in the past.", "朝ご飯を食べなかった。", "I did not eat breakfast.", "ichidan negative past"],
    ["godan-negative-past", "う-verb: 〜なかった", "u verb nakatta", "plain negative-past form of a う-verb", "verbs", "Final u-row kana → a-row + なかった", "Build it from the ない-form by replacing ない with なかった.", "昨日は泳がなかった。", "I did not swim yesterday.", "godan negative past"],
    ["te-conjunction", "〜て: linking", "te", "and; linking clauses", "linking", "て-form + following clause", "Connects actions or clauses without necessarily stressing a strict sequence.", "窓を開けて、空気を入れました。", "I opened the window and let air in.", "te form conjunction and"],
    ["teiru-progress", "〜ている: action", "te iru", "action in progress", "time", "て-form + いる", "Describes an action underway around the reference time.", "今、本を読んでいます。", "I am reading a book now.", "progressive ongoing action"],
    ["particle-e", "へ", "e", "toward; in the direction of", "particles", "Destination + へ + movement verb", "Written へ but pronounced え as a particle. It emphasizes direction.", "学校へ歩きます。", "I walk toward school.", "toward direction particle"],
    ["stem-ni-iku", "〜に行く", "ni iku", "go in order to do", "requests", "Verb stem + に + 行く / 来る / 帰る", "The stem action gives the purpose of the movement.", "図書館へ本を借りに行きます。", "I am going to the library to borrow a book.", "purpose go come return"],

    ["dare", "だれ", "dare", "who", "demonstratives", "だれ + particle", "Use どなた as a more respectful alternative.", "あの人はだれですか。", "Who is that person?", "who question 誰"],
    ["naze", "なぜ", "naze", "why", "demonstratives", "なぜ + clause", "A neutral or somewhat formal \"why\". どうして is common in conversation.", "なぜ日本語を勉強しているんですか。", "Why do you study Japanese?", "why formal"],
    ["doushite", "どうして", "doushite", "why; how come", "demonstratives", "どうして + clause", "A common conversational way to ask for a reason.", "どうして遅れたんですか。", "Why were you late?", "why how come"],
    ["nande", "なんで", "nande", "why; by what means", "demonstratives", "なんで + clause", "Casually asks why. Depending on context, it can also mean \"with what\".", "なんで電車で行かないの？", "Why aren't you going by train?", "why casual by what"],
    ["i-predicate-polite", "い-adjective + です", "i adjective desu", "polite adjective predicate", "description", "い-adjective + です", "Do not add だ after an い-adjective. Conjugate the adjective for tense and negation.", "この問題は難しいです。", "This problem is difficult.", "predicate polite adjective"],
    ["na-predicate-plain", "な-adjective + だ", "na adjective da", "plain adjective predicate", "description", "な-adjective + だ", "When a な-adjective ends a casual affirmative sentence, it takes だ.", "この辺は安全だ。", "This area is safe.", "predicate plain adjective"],
    ["copula-past", "だった・でした", "datta / deshita", "past copula", "foundations", "Noun / な-adjective + だった / でした", "だった is plain; でした is polite.", "昨日は休みでした。", "Yesterday was a day off.", "was were past copula"],
    ["copula-negative", "じゃない・ではない", "janai / dewa nai", "is not; am not", "foundations", "Noun / な-adjective + じゃない / ではない", "じゃない is conversational. ではない is more formal or written.", "今日は日曜日じゃない。", "Today is not Sunday.", "negative copula is not"],
    ["copula-negative-past", "じゃなかった・ではなかった", "janakatta / dewa nakatta", "was not", "foundations", "Noun / な-adjective + じゃなかった / ではなかった", "The negative copula is put into the past by changing ない to なかった.", "試験は簡単じゃなかった。", "The exam was not easy.", "negative past copula"],
    ["i-negative-past", "い-adjective: 〜くなかった", "kunakatta", "past negative adjective", "description", "Remove い + くなかった", "Says a quality was not true in the past.", "先週は忙しくなかったです。", "I was not busy last week.", "i adjective negative past"],
    ["to-quotation", "と: quotation", "to", "marks quoted thought or speech", "particles", "Plain quotation + と + 言う / 思う", "Marks the exact content of speech or thought. The quoted clause usually stays plain.", "母は「早く帰る」と言いました。", "My mother said, \"I will come home early.\"", "quote speech thought"],
    ["tte-quotation", "って", "tte", "casual quotation or topic", "particles", "Casual quote + って", "A conversational counterpart to quotation と; it can also introduce a topic someone mentioned.", "明日は休みだって。", "They said tomorrow is a day off.", "casual quote hearsay topic"],
    ["verb-nonpast", "Verb: non-past", "non past", "present, habitual, or future action", "verbs", "Dictionary form / ます-form", "Japanese non-past tense covers what happens generally, now by habit, or later.", "毎週日曜日に料理します。", "I cook every Sunday.", "present habitual future"],
    ["ta-relative", "〜た + noun", "ta noun", "noun modified by a past action", "description", "Plain verb + noun", "The clause before the noun describes it directly; Japanese does not need a relative pronoun. Any plain form works and keeps its own tense: 読んだ本, 読む本, 読んでいる本, 読まなかった本.", "昨日買った本を読みます。", "I will read the book I bought yesterday.", "relative clause past noun"],
    ["ga-no-subject", "が・の: clause subject", "ga / no", "marks a subject inside a noun-modifying clause", "particles", "Subject + が / の + clause + noun", "In many noun-modifying clauses, の can replace subject-marking が.", "母が作ったケーキを食べました。", "I ate the cake my mother made.", "relative clause subject"],
    ["no-pronoun", "の: noun omission", "no", "one; the one belonging to", "description", "Modifier + の", "の can stand in for an understood noun, avoiding repetition.", "青いのをください。", "Please give me the blue one.", "one pronoun omission"],
    ["na-prohibitive", "〜な", "na", "do not; plain prohibition", "requests", "Dictionary-form verb + な", "A direct prohibition that can sound strong. Do not confuse it with adjective-linking な.", "ここに入るな。", "Do not enter here.", "do not prohibition strong"],

    ["teiru-state", "〜ている: resulting state", "te iru", "state resulting from a change", "time", "Change verb in て-form + いる", "With verbs such as 結婚する, 知る, or 開く, it can describe the continuing result rather than an action underway.", "窓が開いています。", "The window is open.", "resulting state has done"],
    ["te-kara", "〜てから", "te kara", "after doing; once done", "time", "て-form + から", "The first action must finish before the next begins.", "宿題をしてから、ゲームをします。", "After doing my homework, I play games.", "after once sequence"],
    ["te-sequence", "〜て: sequence", "te", "links actions in sequence", "linking", "Action A in て-form + Action B", "Presents actions in their natural order, often sharing the same subject.", "朝起きて、顔を洗います。", "I get up in the morning and then wash my face.", "sequence then"],
    ["mou", "もう", "mou", "already; any more; more", "time", "もう + affirmative / negative predicate / amount", "With an affirmative it often means \"already\"; with a negative it often means \"no longer\". Before an amount (もうすこし, もういちど) it means more.", "もう昼ご飯を食べました。", "I have already eaten lunch.", "already no longer anymore more"],
    ["mada", "まだ", "mada", "still; not yet", "time", "まだ + predicate", "With an affirmative it means a state continues; with a negative it means something has not happened yet.", "父はまだ寝ています。", "My father is still sleeping.", "still not yet"],
    ["mada-teinai", "まだ〜ていない", "mada te inai", "have not done yet", "time", "まだ + て-form + いない / いません", "States that an expected action remains incomplete.", "その映画はまだ見ていません。", "I have not seen that movie yet.", "not yet unfinished"],
    ["temo-ii-general", "〜てもいい", "te mo ii", "it is okay even if", "requests", "て-form + もいい", "Says the result is acceptable even when the stated condition holds. On a negative it means don't have to: 行かなくてもいいです. Adjectives and nouns join with くても and でも: 高くてもいい, 日曜日でもいい.", "少し遅くてもいいです。", "It is okay even if it is a little late.", "okay even if permission"],
    ["tai", "〜たい", "tai", "want to do", "requests", "Verb stem + たい", "Conjugates like an い-adjective. It normally describes the speaker's own desire.", "日本で働きたいです。", "I want to work in Japan.", "want desire"],
    ["tari-tari", "〜たり〜たりする", "tari tari suru", "lists representative actions", "linking", "Plain past + り, repeated + する", "Lists representative activities without claiming the list is complete.", "週末は本を読んだり、散歩したりします。", "On weekends I do things like read and take walks.", "representative actions things like"],
    ["dake", "だけ", "dake", "only; just", "comparison", "Noun / plain form + だけ", "Marks a limit: only this, and nothing more. The rest of the sentence stays as it is.", "水だけ飲みました。", "I drank only water.", "only just limit"],
    ["dore", "どれ", "dore", "which one", "demonstratives", "どれ + particle", "Stands alone when choosing among three or more things.", "田中さんの傘はどれですか。", "Which one is Tanaka's umbrella?", "which one pronoun"],
    ["doko", "どこ", "doko", "where", "demonstratives", "どこ + particle / どこですか", "Questions a place or destination.", "どこで昼ご飯を食べますか。", "Where will you eat lunch?", "where place question"],
    ["dono", "どの", "dono", "which + noun", "demonstratives", "どの + noun", "Directly modifies a noun when choosing among three or more.", "どの電車に乗りますか。", "Which train will you take?", "which determiner"],

    ["kekkou", "けっこう", "kekkou", "quite; sufficiently; no thank you", "comparison", "けっこう + adjective / けっこうです", "As an adverb it means \"quite\"; けっこうです can politely decline depending on context.", "この部屋はけっこう広いです。", "This room is quite spacious.", "quite fairly enough decline 結構"],
    ["takusan", "たくさん", "takusan", "many; a lot", "comparison", "たくさん + の + noun / たくさん + verb", "Before a noun it takes の (たくさんの人); before a verb it takes no particle (たくさん食べました).", "公園に人がたくさんいます。", "There are many people in the park.", "many much a lot"],
    ["mae-ni", "前に", "mae ni", "before doing; in front of", "time", "Dictionary-form verb + 前に / Noun + の前に", "With a verb it means before an action; with a place noun it can mean physically in front of.", "寝る前に歯を磨きます。", "I brush my teeth before sleeping.", "before in front of"],
    ["kurai", "くらい・ぐらい", "kurai / gurai", "about; approximately", "comparison", "Amount + くらい / ぐらい", "Both pronunciations are common. It makes a number or amount approximate.", "駅まで十分ぐらいです。", "It is about ten minutes to the station.", "about approximately amount"],
    ["made-noun", "Noun + まで", "made", "until; as far as", "time", "Time / place + まで", "Marks the endpoint of a span in time or space.", "五時まで勉強します。", "I will study until five.", "until endpoint time place"],
    ["made-verb", "Verb + まで", "made", "until an event happens", "time", "Dictionary-form verb + まで", "The main action or state continues up to the point when the verb event occurs.", "雨が止むまで待ちます。", "I will wait until the rain stops.", "until event happens"],
    ["sugiru", "〜すぎる", "sugiru", "too much; excessively", "comparison", "Verb stem / adjective stem + すぎる", "For い-adjectives remove い; for な-adjectives attach directly to the stem.", "このコーヒーは熱すぎます。", "This coffee is too hot.", "too much excessive"],
    ["ni-suru", "〜にする", "ni suru", "choose; decide on; make into", "comparison", "Noun / な-adjective + にする; い-adjective stem + くする", "Marks a choice (コーヒーにします) or a change someone makes: へやをきれいにする, 安くする. Compare なる, where the change just happens.", "飲み物はお茶にします。", "I will choose tea for my drink.", "choose decide make into"],
    ["naru", "〜になる・〜くなる", "ni naru / ku naru", "become", "comparison", "Noun / な-adjective + になる; い-adjective stem + くなる", "Describes a change of state without naming an agent who causes it.", "春になって、暖かくなりました。", "Spring came, and it became warm.", "become change state"],
    ["naka-de-ichiban", "〜の中で〜が一番", "no naka de ga ichiban", "the most within a group", "comparison", "Group + の中で + item + が一番 + adjective", "Defines the comparison group, then identifies its highest-ranked member.", "果物の中で、いちごが一番好きです。", "Among fruit, I like strawberries best.", "most best superlative group"],
    ["yori-hou-ga", "〜より〜のほうが", "yori no hou ga", "compares one item as more than another", "comparison", "A + より + B + のほうが + adjective", "より marks the comparison baseline; のほう identifies the side with the stronger quality.", "電車よりバスのほうが安いです。", "The bus is cheaper than the train.", "comparison more than 方"],
    ["nanika", "何か", "nanika", "something; anything", "demonstratives", "何 + か", "か turns an interrogative into an indefinite word. を and が after it often drop (何か食べたい); に, で and へ stay. For nothing, use 何も with a negative.", "何か食べたいです。", "I want to eat something.", "something anything indefinite"],
    ["indefinite-words", "だれか・どこか・だれも・どこも", "dareka / dokoka / daremo / dokomo", "someone, somewhere, no one, nowhere", "demonstratives", "Question word + か / も", "か makes an indefinite. Question word + も with a negative predicate means no one or nothing; any other particle goes before も: だれにも, どこにも (nowhere). どこも with a positive means everywhere.", "部屋にはだれもいません。", "There is no one in the room.", "someone somewhere nobody nowhere indefinite 誰か 誰も"],

    ["mashou", "〜ましょう", "mashou", "let's do", "requests", "Verb stem + ましょう", "A polite proposal to do an action together.", "一緒に昼ご飯を食べましょう。", "Let's eat lunch together.", "lets proposal volitional"],
    ["mashou-ka", "〜ましょうか", "mashou ka", "shall I; shall we", "requests", "Verb stem + ましょうか", "Offers help or checks a joint proposal.", "荷物を持ちましょうか。", "Shall I carry your luggage?", "shall I offer shall we"],
    ["masen-ka", "〜ませんか", "masen ka", "would you; won't you", "requests", "Verb stem + ませんか", "A polite invitation that gives the listener room to decline.", "土曜日に映画を見ませんか。", "Would you like to watch a movie on Saturday?", "invitation wont you"],
    ["temo-ii-verb", "〜てもいい: permission", "te mo ii", "may do; it is okay to do", "requests", "Verb て-form + もいい", "Asks for or grants permission. Add ですか to ask politely.", "ここで写真を撮ってもいいですか。", "May I take a photo here?", "permission may can"],
    ["te-kudasai", "〜てください", "te kudasai", "please do", "requests", "Verb て-form + ください", "A standard polite request. It can still sound direct, so context and tone matter.", "名前を書いてください。", "Please write your name.", "please request"],
    ["naide-kudasai", "〜ないでください", "naide kudasai", "please do not", "requests", "ない-form + でください", "Politely asks someone not to perform an action.", "ここで走らないでください。", "Please do not run here.", "please do not request"],
    ["tewa-ikenai", "〜てはいけない", "te wa ikenai", "must not; may not", "requests", "Verb て-form + はいけない", "States prohibition. The polite ending is てはいけません.", "この部屋に入ってはいけません。", "You must not enter this room.", "must not prohibited"],
    ["nakuteha-ikenai", "〜なくてはいけない", "nakute wa ikenai", "must; have to", "requests", "ない-form: ない → なくてはいけない", "Literally frames not doing the action as unacceptable.", "明日早く起きなくてはいけません。", "I have to wake up early tomorrow.", "must have to obligation"],
    ["nakuteha-naranai", "〜なくてはならない", "nakute wa naranai", "must; it is necessary to", "requests", "ない-form: ない → なくてはならない", "A formal-sounding obligation. It shares the same core logic as なくてはいけない.", "薬を飲まなくてはなりません。", "I must take the medicine.", "must necessary obligation formal"],
    ["ta-hou-ga-ii", "〜たほうがいい", "ta hou ga ii", "should do; had better", "requests", "Plain past verb + ほうがいい", "Offers advice that doing the action is the better option.", "少し休んだほうがいいです。", "You should rest a little.", "should advice better 方"],
    ["nai-hou-ga-ii", "〜ないほうがいい", "nai hou ga ii", "should not do", "requests", "ない-form + ほうがいい", "Advises that avoiding the action is the better option.", "夜にコーヒーを飲まないほうがいいです。", "You should not drink coffee at night.", "should not advice 方"],
    ["nakucha", "〜なくちゃ・〜なきゃ", "nakucha / nakya", "have to; must, casual", "requests", "ない-form: ない → なくちゃ / なきゃ", "Conversational contractions of longer obligation patterns. The ending is often left unstated.", "もう行かなくちゃ。", "I have to go now.", "must have to casual contraction"],
    ["particle-ya", "や", "ya", "lists examples without being exhaustive", "particles", "Noun A + や + Noun B + など", "Lists examples rather than every item. など is optional.", "机の上に本やノートがあります。", "There are things like books and notebooks on the desk.", "and things like incomplete list"],

    ["ta-koto-ga-aru", "〜たことがある", "ta koto ga aru", "have done before", "time", "Plain past verb + ことがある", "Reports past experience without focusing on when it happened.", "京都へ行ったことがあります。", "I have been to Kyoto before.", "past experience have done"],
    ["teiru-habit", "〜ている: repeated action", "te iru", "habitual or repeated action", "time", "Verb て-form + いる", "With a time expression, ている can describe a repeated routine rather than an action happening now.", "毎朝六時に走っています。", "I run at six every morning.", "habit repeated routine"],
    ["te-adjective-noun", "〜て: adjectives and nouns", "te / de", "links descriptions about the same topic", "linking", "い-adjective stem + くて; noun / な-adjective + で", "Connects two descriptions that apply to the same topic.", "この町は静かで便利です。", "This town is quiet and convenient.", "link adjectives nouns and"],
    ["te-qualities", "〜て: qualities and states", "te", "links compatible qualities", "linking", "Adjective in conjunctive form + next quality", "Combines compatible qualities into one description; for conflicting qualities, use a contrast connector.", "この店は安くておいしいです。", "This restaurant is inexpensive and delicious.", "qualities states both"],
    ["no-ga-heta", "〜のがへた", "no ga heta", "be poor at doing", "giving", "Plain verb + のがへた", "の turns the action into a noun-like idea; へた is a な-adjective describing low skill.", "私は絵を描くのがへたです。", "I am poor at drawing.", "bad at unskilled 下手"],
    ["no-ga-jouzu", "〜のがじょうず", "no ga jouzu", "be good at doing", "giving", "Plain verb + のがじょうず", "Usually describes another person's skill. Directly calling oneself じょうず can sound self-congratulatory.", "姉は料理を作るのがじょうずです。", "My older sister is good at cooking.", "good at skilled 上手"],
    ["adjective-no-wa", "Adjective + のは", "adjective no wa", "the one that is…", "description", "Adjective + の + particle", "の replaces an understood noun and lets the resulting phrase take a particle.", "一番安いのはこれです。", "The cheapest one is this.", "adjective nominalization one"],
    ["ageru", "あげる", "ageru", "give from the speaker's side", "giving", "Giver は receiver に object を あげる", "Describes giving outward from the speaker or someone aligned with the speaker. Do not use it for giving to a socially superior person without care.", "私は友達に本をあげました。", "I gave my friend a book.", "give outward"],
    ["kureru", "くれる", "kureru", "give to me or my side", "giving", "Giver が me / my group に object を くれる", "The receiving side is the speaker or someone close to the speaker.", "友達が私に写真をくれました。", "My friend gave me a photograph.", "give to me inward"],
    ["morau", "もらう", "morau", "receive; get", "giving", "Receiver は giver に / から object を もらう", "Frames the transfer from the receiver's perspective.", "私は先生から辞書をもらいました。", "I received a dictionary from my teacher.", "receive get"],
    ["keredomo", "けれども", "keredomo", "but; although", "linking", "Clause A + けれども + Clause B", "A fuller and somewhat more formal form of けど. Nouns and な-adjectives take だけれども. It can also soften what follows.", "難しいけれども、面白いです。", "It is difficult, but interesting.", "but although formal"],
    ["tsumori", "〜つもりだ", "tsumori da", "plan or intend to do", "requests", "Dictionary / negative verb + つもりだ", "Expresses a settled personal intention, not merely a wish.", "来年日本へ留学するつもりです。", "I intend to study abroad in Japan next year.", "plan intend intention"],
    ["hoshii", "〜がほしい", "hoshii", "want (a thing)", "requests", "Noun + が + ほしい", "An い-adjective for wanting a thing; the wanted thing usually takes が. To want to do something, use たい.", "新しいかばんがほしいです。", "I want a new bag.", "want thing desire"],
    ["o-go-prefix", "お〜・ご〜", "o / go", "polite word prefixes", "foundations", "お / ご + noun", "Makes a word polite. Use it for the listener's things (お名前, ご家族), never your own; everyday words like お茶 and ご飯 always carry it.", "お名前は何ですか。", "What is your name?", "o go honorific polite prefix onamae"],
    ["douyatte", "どうやって", "dou yatte", "how; by what method", "demonstratives", "どうやって + verb", "Asks for the method or means. Answer with a means + で, or by describing the steps.", "駅までどうやって行きますか。", "How do you get to the station?", "how method means"],
    ["kata-way", "〜かた", "kata", "the way of doing; how to", "verbs", "Verb ます-stem + かた", "Turns a verb into a noun meaning the way to do it, so the object takes の instead of を: かんじの読みかた.", "このかんじの読みかたを教えてください。", "Please tell me how to read this kanji.", "kata way how to method 方"],
    ["counters", "〜つ・〜人・〜まい・〜本", "tsu / nin / mai / hon", "counting things and people", "comparison", "Noun + particle + number + counter + verb", "Japanese adds a counter that fits the thing: つ for most things, 人 for people (ひとり, ふたり), まい for flat things and 本 for long ones. The number usually comes right before the verb.", "りんごを三つください。", "Three apples, please.", "counters counting numbers how many ikutsu ikura 枚"],
    ["soshite", "そして", "soshite", "and; and then", "linking", "Sentence。そして、sentence。", "Starts a sentence that adds to or carries on from the last one. It links sentences, not nouns: nouns take と.", "駅は近いです。そして、便利です。", "The station is close. And it's convenient.", "and then also"],
    ["shikashi", "しかし", "shikashi", "however", "linking", "Sentence。しかし、sentence。", "A written, formal \"but\" that starts a new sentence. In conversation, でも is the everyday word.", "日本語は難しいです。しかし、面白いです。", "Japanese is hard. However, it's interesting.", "however but contrast"],
    ["wa-dou-desu-ka", "〜はどうですか", "wa dou desu ka", "how about…?; how is…?", "requests", "Noun + はどうですか", "Suggests a thing or a time without a verb (How about Sunday?), or asks how something is (How's school?).", "明日はどうですか。", "How about tomorrow?", "how about suggestion offer dou"],
    ["adjective-adverb", "〜く・〜に + verb", "ku / ni", "adverbs from adjectives", "description", "い-adjective stem + く / な-adjective + に + verb", "Says how or when you do something. いい becomes よく.", "毎朝早く起きます。", "I get up early every morning.", "adverb hayaku shizuka ni yoku"],
    ["naa", "なあ", "naa", "expressing a feeling", "particles", "Plain form + なあ (noun / な-adjective + だなあ)", "Voices a feeling, often half to yourself: admiration, envy or surprise. Casual; politely, people stretch ね instead. Not the sharp な that means don't.", "いい天気だなあ。", "What lovely weather.", "naa feeling exclamation"],
    ["toki", "とき", "toki", "when; at the time", "time", "Plain verb / い-adjective / な-adjective + な / noun + の + とき", "Says when something happens. With the dictionary form the とき action hasn't happened yet; with the た-form it already has.", "子どものとき、よく公園で遊びました。", "When I was a child, I often played in the park.", "when toki time"],
    ["hodo", "〜ほど〜ない", "hodo", "not as … as", "comparison", "A は B ほど + negative", "Says A falls short of B. It needs a negative; for \"more than\", use より.", "今日は昨日ほど寒くないです。", "Today isn't as cold as yesterday.", "not as hodo comparison"],
    ["koto-nominaliser", "こと", "koto", "turns an action into a noun", "description", "Plain verb + こと", "Wraps an action into a noun, a little more formally than の. Before です it's the natural choice: 趣味は本を読むことです.", "私の趣味は写真を撮ることです。", "My hobby is taking photos.", "koto nominaliser hobby"],
    ["naide-without", "〜ないで", "naide", "without doing; instead of", "linking", "ない-form + で + verb", "Says the main action happens without the first one, or instead of it. Different from なくて (because not) and from ないでください (please don't).", "朝ご飯を食べないで学校へ行きました。", "I went to school without eating breakfast.", "without instead of naide"],
    ["naito-ikenai", "〜ないといけない", "nai to ikenai", "must; have to", "requests", "ない-form + といけない", "The everyday must, the same meaning as なくてはいけない; in speech it often shortens to ないと. Recognize なければいけない and なければならない as careful equivalents.", "もう帰らないといけません。", "I have to go home now.", "must have to naito nakereba"],
    ["cha-ikenai", "〜ちゃいけない・〜ちゃだめ", "cha ikenai / cha dame", "must not, casual", "requests", "て-form: ては → ちゃ, では → じゃ + いけない / だめ", "Casual shrinks of てはいけない for friends and family. ちゃだめ is the most casual.", "ここで写真を撮っちゃだめだよ。", "You can't take photos here.", "must not casual cha dame ja"]
  ];

  // Furigana for every entry, in the lessons' markup:
  // [漢字|かんじ] puts the reading above the kanji. Each reading was checked
  // by hand, and the content tests check that the plain text still matches.
  const FURIGANA = Object.freeze({
    "topic-wa": { example: "[私|わたし]は[会社員|かいしゃいん]です。" },
    "copula-desu": { example: "この[町|まち]は[静|しず]かです。" },
    "object-wo": { example: "[音楽|おんがく]を[聞|き]きます。" },
    "copula-negative": { example: "[今日|きょう]は[日曜日|にちようび]じゃない。" },
    "question-ka": { example: "[銀行|ぎんこう]はどこですか。" },
    "dare": { example: "あの[人|ひと]はだれですか。" },
    "no-possession": { example: "これは[日本語|にほんご]の[本|ほん]です。" },
    "kore": { example: "これは[私|わたし]の[傘|かさ]です。" },
    "sore": { say: "それはなんですか。", example: "それは[何|なん]ですか。" },
    "are": { example: "あれは[富士山|ふじさん]です。" },
    "dore": { example: "[田中|たなか]さんの[傘|かさ]はどれですか。" },
    "kono": { example: "この[靴|くつ]は[軽|かる]いです。" },
    "sono": { example: "その[本|ほん]を[見|み]せてください。" },
    "ano": { example: "あの[人|ひと]は[先生|せんせい]です。" },
    "dono": { example: "どの[電車|でんしゃ]に[乗|の]りますか。" },
    "koko": { example: "ここは[図書館|としょかん]です。" },
    "soko": { example: "そこに[座|すわ]ってください。" },
    "asoko": { example: "[駅|えき]はあそこです。" },
    "doko": { example: "どこで[昼|ひる]ご[飯|はん]を[食|た]べますか。" },
    "no-pronoun": { example: "[青|あお]いのをください。" },
    "particle-mo": { example: "[妹|いもうと]も[学生|がくせい]です。" },
    "ending-ne": { example: "きれいな[月|つき]ですね。" },
    "ending-yo": { example: "この[店|みせ]は[安|やす]いですよ。" },
    "polite-masu": { example: "[明日|あした][東京|とうきょう]へ[行|い]きます。" },
    "polite-past": { note: "Says what you did or didn't do, politely. Only the ending changes: [食|た]べます → [食|た]べました → [食|た]べませんでした.", example: "[昨日|きのう][友達|ともだち]と[映画|えいが]を[見|み]ました。" },
    "verb-nonpast": { example: "[毎週|まいしゅう][日曜日|にちようび]に[料理|りょうり]します。" },
    "ichidan-dictionary": { example: "[毎朝|まいあさ]パンを[食|た]べる。" },
    "godan-dictionary": { example: "[父|ちち]は[新聞|しんぶん]を[読|よ]む。" },
    "suru": { example: "[毎日|まいにち][運動|うんどう]します。" },
    "kuru": { pattern: "[来|く]る", formation: "[来|く]る → [来|き]ます / [来|こ]ない / [来|き]た", example: "[友達|ともだち]が[家|いえ]に[来|き]ます。" },
    "de-location": { example: "[公園|こうえん]で[走|はし]ります。" },
    "ni-core": { example: "[七時|しちじ]に[起|お]きます。" },
    "particle-e": { example: "[学校|がっこう]へ[歩|ある]きます。" },
    "masen-ka": { example: "[土曜日|どようび]に[映画|えいが]を[見|み]ませんか。" },
    "mashou": { example: "[一緒|いっしょ]に[昼|ひる]ご[飯|はん]を[食|た]べましょう。" },
    "mashou-ka": { example: "[荷物|にもつ]を[持|も]ちましょうか。" },
    "subject-ga": { example: "[猫|ねこ]がいます。" },
    "ga-aru": { example: "[机|つくえ]の[上|うえ]に[本|ほん]があります。" },
    "ga-iru": { example: "[庭|にわ]に[犬|いぬ]がいます。" },
    "mae-ni": { pattern: "[前|まえ]に", formation: "Dictionary-form verb + [前|まえ]に / Noun + の[前|まえ]に", example: "[寝|ね]る[前|まえ]に[歯|は]を[磨|みが]きます。" },
    "copula-da": { example: "[今日|きょう]は[休|やす]みだ。" },
    "adjective-ii": { example: "[今日|きょう]はいい[天気|てんき]です。" },
    "i-adjective": { example: "[赤|あか]い[車|くるま]を[買|か]いました。" },
    "na-adjective": { example: "[静|しず]かな[部屋|へや]で[勉強|べんきょう]します。" },
    "ichidan-negative": { example: "[今日|きょう]は[肉|にく]を[食|た]べない。" },
    "godan-negative": { example: "[日曜日|にちようび]は[働|はたら]かない。" },
    "to-and": { example: "りんごとバナナを[買|か]いました。" },
    "ka-or": { example: "[紅茶|こうちゃ]かコーヒーをください。" },
    "to-with": { example: "[友達|ともだち]と[映画|えいが]を[見|み]ました。" },
    "deshou": { note: "Expresses a likely guess or asks for confirmation politely. Nouns and な-adjectives take it directly, with no だ: [雨|あめ]でしょう.", example: "[明日|あした]は[雨|あめ]でしょう。" },
    "darou": { note: "The plain counterpart of でしょう, attached the same way ([雨|あめ]だろう, with no extra だ). Tone can sound firm depending on context.", example: "[彼|かれ]も[来|く]るだろう。" },
    "ndesu": { example: "[電車|でんしゃ]が[遅|おく]れたんです。" },
    "no-question": { example: "もう[帰|かえ]るの？" },
    "i-past": { example: "[昨日|きのう]は[寒|さむ]かったです。" },
    "no-nominaliser": { example: "[歩|ある]くのは[楽|たの]しいです。" },
    "i-before-noun": { example: "[新|あたら]しい[自転車|じてんしゃ]がほしいです。" },
    "na-before-noun": { example: "[便利|べんり]なアプリを[使|つか]います。" },
    "e-iku": { say: "来年にほんへ行きます。", pattern: "〜へ[行|い]く", formation: "Place + へ + [行|い]く", example: "[来年|らいねん][日本|にほん]へ[行|い]きます。" },
    "ichidan-past": { example: "[昨日|きのう][映画|えいが]を[見|み]た。" },
    "godan-past": { note: "The sound change follows the verb's final kana. One exception: [行|い]く → [行|い]った.", example: "[駅|えき]まで[歩|ある]いた。" },
    "suki": { pattern: "〜が[好|す]き", formation: "Thing + が + [好|す]きだ / です", note: "[好|す]き is a な-adjective, not a verb. The liked thing normally takes が.", example: "[私|わたし]は[猫|ねこ]が[好|す]きです。" },
    "kirai": { example: "[弟|おとうと]は[野菜|やさい]がきらいです。" },
    "no-ga-suki": { pattern: "〜のが[好|す]き", formation: "Plain verb + のが[好|す]き", example: "[日本語|にほんご]を[読|よ]むのが[好|す]きです。" },
    "ga-aru-modifier": { example: "[庭|にわ]がある[家|いえ]に[住|す]んでいます。" },
    "i-negative": { example: "このかばんは[重|おも]くないです。" },
    "de-means": { example: "[箸|はし]でご[飯|はん]を[食|た]べます。" },
    "node-reason": { example: "[静|しず]かなので、ここで[勉強|べんきょう]します。" },
    "kara-reason": { example: "[忙|いそが]しいから、[今日|きょう]は[行|い]きません。" },
    "kara-origin": { example: "[九時|くじ]から[働|はたら]きます。" },
    "kedo": { example: "[小|ちい]さいけど、[便利|べんり]です。" },
    "ga-contrast": { example: "[行|い]きたいですが、[時間|じかん]がありません。" },
    "ichidan-negative-past": { example: "[朝|あさ]ご[飯|はん]を[食|た]べなかった。" },
    "godan-negative-past": { example: "[昨日|きのう]は[泳|およ]がなかった。" },
    "te-conjunction": { example: "[窓|まど]を[開|あ]けて、[空気|くうき]を[入|い]れました。" },
    "teiru-progress": { example: "[今|いま]、[本|ほん]を[読|よ]んでいます。" },
    "stem-ni-iku": { pattern: "〜に[行|い]く", formation: "Verb stem + に + [行|い]く / [来|く]る / [帰|かえ]る", example: "[図書館|としょかん]へ[本|ほん]を[借|か]りに[行|い]きます。" },
    "naze": { example: "なぜ[日本語|にほんご]を[勉強|べんきょう]しているんですか。" },
    "doushite": { example: "どうして[遅|おく]れたんですか。" },
    "nande": { example: "なんで[電車|でんしゃ]で[行|い]かないの？" },
    "i-predicate-polite": { example: "この[問題|もんだい]は[難|むずか]しいです。" },
    "na-predicate-plain": { say: "このへんは安全だ。", example: "この[辺|へん]は[安全|あんぜん]だ。" },
    "copula-past": { example: "[昨日|きのう]は[休|やす]みでした。" },
    "copula-negative-past": { example: "[試験|しけん]は[簡単|かんたん]じゃなかった。" },
    "i-negative-past": { example: "[先週|せんしゅう]は[忙|いそが]しくなかったです。" },
    "to-quotation": { formation: "Plain quotation + と + [言|い]う / [思|おも]う", example: "[母|はは]は「[早|はや]く[帰|かえ]る」と[言|い]いました。" },
    "tte-quotation": { example: "[明日|あした]は[休|やす]みだって。" },
    "ta-relative": { note: "The clause before the noun describes it directly; Japanese does not need a relative pronoun. Any plain form works and keeps its own tense: [読|よ]んだ[本|ほん], [読|よ]む[本|ほん], [読|よ]んでいる[本|ほん], [読|よ]まなかった[本|ほん].", example: "[昨日|きのう][買|か]った[本|ほん]を[読|よ]みます。" },
    "ga-no-subject": { example: "[母|はは]が[作|つく]ったケーキを[食|た]べました。" },
    "na-prohibitive": { example: "ここに[入|はい]るな。" },
    "teiru-state": { say: "窓があいています。", note: "With verbs such as [結婚|けっこん]する, [知|し]る, or [開|あ]く, it can describe the continuing result rather than an action underway.", example: "[窓|まど]が[開|あ]いています。" },
    "te-kara": { example: "[宿題|しゅくだい]をしてから、ゲームをします。" },
    "te-sequence": { example: "[朝|あさ][起|お]きて、[顔|かお]を[洗|あら]います。" },
    "mou": { example: "もう[昼|ひる]ご[飯|はん]を[食|た]べました。" },
    "mada": { example: "[父|ちち]はまだ[寝|ね]ています。" },
    "mada-teinai": { example: "その[映画|えいが]はまだ[見|み]ていません。" },
    "temo-ii-general": { note: "Says the result is acceptable even when the stated condition holds. On a negative it means don't have to: [行|い]かなくてもいいです. Adjectives and nouns join with くても and でも: [高|たか]くてもいい, [日曜日|にちようび]でもいい.", example: "[少|すこ]し[遅|おそ]くてもいいです。" },
    "tai": { say: "にほんで働きたいです。", example: "[日本|にほん]で[働|はたら]きたいです。" },
    "tari-tari": { example: "[週末|しゅうまつ]は[本|ほん]を[読|よ]んだり、[散歩|さんぽ]したりします。" },
    "dake": { example: "[水|みず]だけ[飲|の]みました。" },
    "kekkou": { example: "この[部屋|へや]はけっこう[広|ひろ]いです。" },
    "takusan": { note: "Before a noun it takes の (たくさんの[人|ひと]); before a verb it takes no particle (たくさん[食|た]べました).", example: "[公園|こうえん]に[人|ひと]がたくさんいます。" },
    "kurai": { example: "[駅|えき]まで[十分|じゅっぷん]ぐらいです。" },
    "made-noun": { example: "[五時|ごじ]まで[勉強|べんきょう]します。" },
    "made-verb": { example: "[雨|あめ]が[止|や]むまで[待|ま]ちます。" },
    "sugiru": { example: "このコーヒーは[熱|あつ]すぎます。" },
    "ni-suru": { note: "Marks a choice (コーヒーにします) or a change someone makes: へやをきれいにする, [安|やす]くする. Compare なる, where the change just happens.", example: "[飲|の]み[物|もの]はお[茶|ちゃ]にします。" },
    "naru": { example: "[春|はる]になって、[暖|あたた]かくなりました。" },
    "naka-de-ichiban": { pattern: "〜の[中|なか]で〜が[一番|いちばん]", formation: "Group + の[中|なか]で + item + が[一番|いちばん] + adjective", example: "[果物|くだもの]の[中|なか]で、いちごが[一番|いちばん][好|す]きです。" },
    "yori-hou-ga": { example: "[電車|でんしゃ]よりバスのほうが[安|やす]いです。" },
    "nanika": { pattern: "[何|なに]か", formation: "[何|なに] + か", note: "か turns an interrogative into an indefinite word. を and が after it often drop ([何|なに]か[食|た]べたい); に, で and へ stay. For nothing, use [何|なに]も with a negative.", example: "[何|なに]か[食|た]べたいです。" },
    "indefinite-words": { example: "[部屋|へや]にはだれもいません。" },
    "temo-ii-verb": { example: "ここで[写真|しゃしん]を[撮|と]ってもいいですか。" },
    "te-kudasai": { example: "[名前|なまえ]を[書|か]いてください。" },
    "naide-kudasai": { example: "ここで[走|はし]らないでください。" },
    "tewa-ikenai": { example: "この[部屋|へや]に[入|はい]ってはいけません。" },
    "nakuteha-ikenai": { example: "[明日|あした][早|はや]く[起|お]きなくてはいけません。" },
    "nakuteha-naranai": { example: "[薬|くすり]を[飲|の]まなくてはなりません。" },
    "ta-hou-ga-ii": { example: "[少|すこ]し[休|やす]んだほうがいいです。" },
    "nai-hou-ga-ii": { example: "[夜|よる]にコーヒーを[飲|の]まないほうがいいです。" },
    "nakucha": { example: "もう[行|い]かなくちゃ。" },
    "particle-ya": { example: "[机|つくえ]の[上|うえ]に[本|ほん]やノートがあります。" },
    "ta-koto-ga-aru": { example: "[京都|きょうと]へ[行|い]ったことがあります。" },
    "teiru-habit": { example: "[毎朝|まいあさ][六時|ろくじ]に[走|はし]っています。" },
    "te-adjective-noun": { example: "この[町|まち]は[静|しず]かで[便利|べんり]です。" },
    "te-qualities": { example: "この[店|みせ]は[安|やす]くておいしいです。" },
    "no-ga-heta": { say: "私は絵をかくのがへたです。", example: "[私|わたし]は[絵|え]を[描|か]くのがへたです。" },
    "no-ga-jouzu": { example: "[姉|あね]は[料理|りょうり]を[作|つく]るのがじょうずです。" },
    "adjective-no-wa": { example: "[一番|いちばん][安|やす]いのはこれです。" },
    "ageru": { example: "[私|わたし]は[友達|ともだち]に[本|ほん]をあげました。" },
    "kureru": { example: "[友達|ともだち]が[私|わたし]に[写真|しゃしん]をくれました。" },
    "morau": { example: "[私|わたし]は[先生|せんせい]から[辞書|じしょ]をもらいました。" },
    "keredomo": { example: "[難|むずか]しいけれども、[面白|おもしろ]いです。" },
    "tsumori": { say: "来年にほんへ留学するつもりです。", example: "[来年|らいねん][日本|にほん]へ[留学|りゅうがく]するつもりです。" },
    "hoshii": { example: "[新|あたら]しいかばんがほしいです。" },
    "o-go-prefix": { say: "お名前はなんですか。", pattern: "お〜・ご〜", note: "Makes a word polite. Use it for the listener's things (お[名前|なまえ], ご[家族|かぞく]), never your own; everyday words like お[茶|ちゃ] and ご[飯|はん] always carry it.", example: "お[名前|なまえ]は[何|なん]ですか。" },
    "douyatte": { example: "[駅|えき]までどうやって[行|い]きますか。" },
    "kata-way": { note: "Turns a verb into a noun meaning the way to do it, so the object takes の instead of を: かんじの[読|よ]みかた.", example: "このかんじの[読|よ]みかたを[教|おし]えてください。" },
    "counters": { pattern: "〜つ・〜[人|にん]・〜まい・〜[本|ほん]", note: "Japanese adds a counter that fits the thing: つ for most things, [人|にん] for people (ひとり, ふたり), まい for flat things and [本|ほん] for long ones. The number usually comes right before the verb.", example: "りんごを[三|みっ]つください。" },
    "soshite": { example: "[駅|えき]は[近|ちか]いです。そして、[便利|べんり]です。" },
    "shikashi": { example: "[日本語|にほんご]は[難|むずか]しいです。しかし、[面白|おもしろ]いです。" },
    "wa-dou-desu-ka": { example: "[明日|あした]はどうですか。" },
    "adjective-adverb": { example: "[毎朝|まいあさ][早|はや]く[起|お]きます。" },
    "naa": { example: "いい[天気|てんき]だなあ。" },
    "toki": { example: "[子|こ]どものとき、よく[公園|こうえん]で[遊|あそ]びました。" },
    "hodo": { example: "[今日|きょう]は[昨日|きのう]ほど[寒|さむ]くないです。" },
    "koto-nominaliser": { note: "Wraps an action into a noun, a little more formally than の. Before です it's the natural choice: [趣味|しゅみ]は[本|ほん]を[読|よ]むことです.", example: "[私|わたし]の[趣味|しゅみ]は[写真|しゃしん]を[撮|と]ることです。" },
    "naide-without": { example: "[朝|あさ]ご[飯|はん]を[食|た]べないで[学校|がっこう]へ[行|い]きました。" },
    "naito-ikenai": { example: "もう[帰|かえ]らないといけません。" },
    "cha-ikenai": { example: "ここで[写真|しゃしん]を[撮|と]っちゃだめだよ。" }
  });

  const POINTS = Object.freeze(RAW_POINTS.map((row, index) => Object.freeze({
    id: row[0],
    order: index + 1,
    pattern: row[1],
    reading: row[2],
    meaning: row[3],
    categoryId: row[4],
    formation: row[5],
    note: row[6],
    example: Object.freeze({ japanese: row[7], english: row[8] }),
    aliases: row[9],
    furigana: Object.freeze({ pattern: row[1], formation: row[5], note: row[6], example: row[7], ...FURIGANA[row[0]] })
  })));

  const POINT_BY_ID = new Map(POINTS.map((point) => [point.id, point]));
  const CATEGORY_BY_ID = new Map(CATEGORIES.map((category) => [category.id, category]));

  // Search: full-width letters and half-width katakana as their usual forms
  // (NFKC: ｔａｉ → tai, ﾀｲ → タイ), lower case, katakana as hiragana, hyphens
  // and dots as spaces, so "te-form", "te form" and "て-form" meet, and the
  // wave signs 〜, ～ and ~ don't get in the way.
  function normaliseQuery(value) {
    return String(value || "").normalize("NFKC").trim().toLocaleLowerCase()
      .replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60))
      .replace(/[~〜～]/g, "")
      .replace(/[-_.・·]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  const squash = (text) => text.replace(/\s+/g, "");

  // Romaji typed into the search box, read as kana (Hepburn, with the usual
  // learner spellings): "dareka" → だれか, "kekkou" → けっこう.
  const ROMAJI = [
    ["kya", "きゃ"], ["kyu", "きゅ"], ["kyo", "きょ"], ["sha", "しゃ"], ["shu", "しゅ"], ["sho", "しょ"], ["shi", "し"],
    ["cha", "ちゃ"], ["chu", "ちゅ"], ["cho", "ちょ"], ["chi", "ち"], ["tsu", "つ"], ["nya", "にゃ"], ["nyu", "にゅ"], ["nyo", "にょ"],
    ["hya", "ひゃ"], ["hyu", "ひゅ"], ["hyo", "ひょ"], ["mya", "みゃ"], ["myu", "みゅ"], ["myo", "みょ"], ["rya", "りゃ"], ["ryu", "りゅ"], ["ryo", "りょ"],
    ["gya", "ぎゃ"], ["gyu", "ぎゅ"], ["gyo", "ぎょ"], ["ja", "じゃ"], ["ju", "じゅ"], ["jo", "じょ"], ["ji", "じ"], ["bya", "びゃ"], ["byu", "びゅ"], ["byo", "びょ"],
    ["pya", "ぴゃ"], ["pyu", "ぴゅ"], ["pyo", "ぴょ"], ["fu", "ふ"],
    ...[["k", "かきくけこ"], ["s", "さすせそ"], ["t", "たてと"], ["n", "なにぬねの"], ["h", "はひへほ"], ["m", "まみむめも"], ["y", "やゆよ"], ["r", "らりるれろ"],
      ["w", "わを"], ["g", "がぎぐげご"], ["z", "ざずぜぞ"], ["d", "だでど"], ["b", "ばびぶべぼ"], ["p", "ぱぴぷぺぽ"]]
      .flatMap(([consonant, row]) => {
        const vowels = { k: "aiueo", s: "aueo", t: "aeo", n: "aiueo", h: "aiueo", m: "aiueo", y: "auo", r: "aiueo", w: "ao", g: "aiueo", z: "aueo", d: "aeo", b: "aiueo", p: "aiueo" }[consonant];
        return [...vowels].map((vowel, index) => [consonant + vowel, row[index]]);
      }),
    ["a", "あ"], ["i", "い"], ["u", "う"], ["e", "え"], ["o", "お"]
  ].sort((left, right) => right[0].length - left[0].length);
  function romajiToKana(text) {
    if (!/^[a-z ]+$/.test(text)) return "";
    let out = "";
    let rest = squash(text);
    while (rest) {
      if (rest[0] === rest[1] && rest[0] !== "n" && /[bcdfghjkmprstwz]/.test(rest[0])) { out += "っ"; rest = rest.slice(1); continue; }
      if (rest[0] === "n" && (rest.length === 1 || !/[aiueoy]/.test(rest[1]))) { out += "ん"; rest = rest.slice(rest[1] === "n" ? 2 : 1); continue; }
      const hit = ROMAJI.find(([roman]) => rest.startsWith(roman));
      if (!hit) return "";
      out += hit[1];
      rest = rest.slice(hit[0].length);
    }
    return out;
  }

  // Markup [漢字|かな] gives two spellings to search: as written and as read.
  const written = (markup) => String(markup || "").replace(/\[([^\]|]+)\|([^\]]+)\]/g, "$1");
  const spoken = (markup) => String(markup || "").replace(/\[([^\]|]+)\|([^\]]+)\]/g, "$2");

  // How well a point matches: the pattern itself counts most, then its
  // reading and aliases, then its meaning, then notes and examples. Zero is
  // no match.
  const searchFields = new Map();
  function fieldsFor(point) {
    if (!searchFields.has(point.id)) {
      const pattern = [point.pattern, written(point.furigana.pattern), spoken(point.furigana.pattern)].map(normaliseQuery);
      searchFields.set(point.id, [
        [100, pattern],
        [60, [point.reading, point.aliases].map(normaliseQuery)],
        [40, [point.meaning, CATEGORY_BY_ID.get(point.categoryId)?.label || ""].map(normaliseQuery)],
        [20, [point.formation, spoken(point.furigana.formation), point.note].map(normaliseQuery)],
        [10, [point.example.japanese, spoken(point.furigana.example), point.example.english].map(normaliseQuery)]
      ]);
    }
    return searchFields.get(point.id);
  }
  function searchScore(point, query) {
    const needle = normaliseQuery(query);
    if (!needle) return 1;
    // "te form" is how many learners type て-form.
    const kanaTe = needle.replace(/\bte\b/g, "て");
    const needles = [...new Set([needle, squash(needle), kanaTe, romajiToKana(needle)])].filter(Boolean);
    let best = 0;
    for (const [weight, texts] of fieldsFor(point)) {
      for (const text of texts) {
        for (const probe of needles) {
          const haystack = probe.includes(" ") ? text : squash(text);
          if (!haystack.includes(probe)) continue;
          // An exact or leading match on a field beats one in the middle.
          const bonus = haystack === probe ? 15 : haystack.startsWith(probe) ? 8 : 0;
          best = Math.max(best, weight + bonus);
        }
      }
      if (best >= weight) break;
    }
    return best;
  }

  function pointMatches(point, query) {
    return searchScore(point, query) > 0;
  }

  function pointsForCategory(categoryId, query = "") {
    const inCategory = POINTS.filter((point) => categoryId === "all" || point.categoryId === categoryId);
    if (!normaliseQuery(query)) return inCategory;
    return inCategory.map((point) => ({ point, score: searchScore(point, query) }))
      .filter(({ score }) => score > 0)
      .sort((left, right) => right.score - left.score || left.point.order - right.point.order)
      .map(({ point }) => point);
  }

  function categoryCount(categoryId) {
    return POINTS.filter((point) => point.categoryId === categoryId).length;
  }

  return Object.freeze({
    VERSION,
    SYLLABUS_NAME,
    CATEGORIES,
    POINTS,
    pointById: (id) => POINT_BY_ID.get(id) || null,
    categoryById: (id) => CATEGORY_BY_ID.get(id) || null,
    pointsForCategory,
    categoryCount,
    pointMatches
  });
});
