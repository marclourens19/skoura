(function exposeVocabDeckCardsU04a(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabDeckCardGroups = root.VocabDeckCardGroups || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCardsU04a() {
  "use strict";

  // Skoura N5 deck, word group u04a: Unit 4 Time and schedules, Lessons 1–8.
  // Format: vocab-deck-cards.js. Each sentence is written to fit its picture.
  const card = (wordId, meaning, sentence, english, picture, extra = {}) => ({ wordId, meaning, sentence, english, picture, ...extra });

  return Object.freeze({
    group: "u04a",
    cards: Object.freeze([
      card("asa", "morning", "{[朝|あさ]}は[天気|てんき]がいいです。", "The weather is nice this morning.", "deck-time1_asa"),
      card("n5-hiru", "noon, daytime", "{[昼|ひる]}は[空|そら]が[青|あお]いです。", "In the daytime the sky is blue.", "deck-time2_hiru"),
      card("n5-ban", "evening, night", "{[晩|ばん]}ご[飯|はん]は[家族|かぞく]と[食|た]べます。", "I eat dinner with my family.", "deck-family_syokutaku"),
      card("yoru", "night", "{[夜|よる]}は[星|ほし]がきれいです。", "The stars are beautiful at night.", "deck-time4_yoru"),
      card("n5-yuugata", "late afternoon, early evening", "{[夕方|ゆうがた]}に[家|いえ]へ[帰|かえ]ります。", "I go home in the early evening.", "deck-time3_yuu"),
      card("n5-konban", "tonight", "{[今晩|こんばん]}、[花火|はなび]を[見|み]ます。", "I'm going to watch fireworks tonight.", "deck-hanabi_bg"),
      card("n5-kesa", "this morning", "{[今朝|けさ]}は[八時|はちじ]に[起|お]きました。", "I got up at eight this morning.", "deck-mezamashidokei"),
      card("n5-tokei", "watch, clock", "この{[時計|とけい]}は[父|ちち]のです。", "This watch is my father's.", "deck-fashion_watch"),
      card("n5-ji", "~ o'clock", "[今|いま]は[十|じゅう]{[時|じ]}です。", "It's ten o'clock now.", "deck-kakedokei", { wordSay: "じ" }),
      card("n5-fun", "~ minutes (ふん or ぷん)", "[十|じゅっ]{[分|ぷん]}[走|はし]りました。", "I ran for ten minutes.", "deck-stopwatch", { wordSay: "ふん", say: { "十": "じゅっ", "分": "ぷん" } }),
      card("n5-han", "half (past)", "[今|いま]、[三時|さんじ]{[半|はん]}です。", "It's half past three now.", "clock-half-three"),
      card("n5-gozen", "a.m., morning", "{[午前|ごぜん]}[六時|ろくじ]に[起|お]きます。", "I get up at 6 a.m.", "deck-neoki_boy_sawayaka"),
      card("n5-gogo", "p.m., afternoon", "{[午後|ごご]}[三時|さんじ]におやつを[食|た]べます。", "We have a snack at 3 p.m.", "deck-kids_youchien_oyatsu"),
      card("vocab-nanji", "what time", "[今|いま]は{[何時|なんじ]}ですか。", "What time is it now?", "deck-kaichu_dokei"),
      card("kanji-foundation-yoji", "four o'clock", "[学校|がっこう]は{[四時|よじ]}に[終|お]わります。", "School finishes at four o'clock.", "kanji-clock-0400"),
      card("kanji-foundation-kuji", "nine o'clock", "[授業|じゅぎょう]は{[九時|くじ]}からです。", "Class starts at nine o'clock.", "kanji-clock-0900"),
      card("kanji-foundation-ippun", "one minute", "{[一分|いっぷん]}だけ[待|ま]ってください。", "Please wait just one minute.", "deck-sunadokei"),
      card("kanji-foundation-sanpun", "three minutes", "カップラーメンは{[三分|さんぷん]}でできます。", "Cup noodles are ready in three minutes.", "deck-cup_noodle"),
      card("vocab-ichiji", "one o'clock", "{[一時|いちじ]}から[昼寝|ひるね]をします。", "We have a nap from one o'clock.", "deck-youchien_ohirune"),
      card("vocab-nijihan", "half past two", "この[時計|とけい]は{[二時半|にじはん]}で[止|と]まっています。", "This watch has stopped at half past two.", "deck-job_syuri_tokei"),
      card("vocab-ichijikan", "one hour", "{[一時間|いちじかん]}[勉強|べんきょう]します。", "I study for one hour.", "deck-kitchen_timer"),
      card("vocab-donogurai", "how long, how much", "[時間|じかん]は{どのぐらい}ありますか。", "How much time do we have?", "deck-jikan_tobu_woman"),
      card("vocab-made", "until, as far as", "ゴール{まで}[走|はし]ります。", "I run all the way to the finish line.", "deck-goal_tape"),
      card("jikan", "time", "もう{[時間|じかん]}がありません。", "There's no time left.", "clock-three"),
      card("n5-jikan", "~ hours", "[三|さん]{[時間|じかん]}ゲームをしました。", "I played games for three hours.", "deck-dorobou_jikan"),
      card("n5-shuukan", "~ weeks", "[二|に]{[週間|しゅうかん]}[日本|にほん]にいます。", "I'll be in Japan for two weeks.", "deck-thumbnail_week_character_e", { say: { "日本": "にほん" } }),
      card("kanji-foundation-isshuukan", "one week", "{[一週間|いっしゅうかん]}は[七日|なのか]です。", "A week is seven days.", "deck-thumbnail_week_character"),
      card("n5-kagetsu", "(number of) months", "[三|さん]{か[月|げつ]}[日本語|にほんご]を[習|なら]いました。", "I learned Japanese for three months.", "deck-calender_woman", { wordSay: "かげつ", say: { "日本語": "にほんご" } }),
      card("n5-hitotsuki", "one month", "{[一月|ひとつき]}は[三十日|さんじゅうにち]ぐらいです。", "A month is about thirty days.", "deck-template_calender_j", { wordSay: "ひとつき", say: { "一月": "ひとつき" } }),
      card("n5-nen", "~ years", "この[木|き]は[十|じゅう]{[年|ねん]}で[大|おお]きくなりました。", "This tree grew big in ten years.", "deck-thumbnail_tree", { wordSay: "ねん" }),
      card("n5-ichinichi", "one day (how long)", "{[一日|いちにち]}に[一|いち]ページ[書|か]きます。", "I write one page a day.", "deck-enikki"),
      card("vocab-nichikan", "for ... days", "[十一|じゅういち]{[日間|にちかん]}[旅行|りょこう]します。", "I'm travelling for eleven days.", "deck-travel_suitcase"),
      card("n5-kakaru", "to take (time or money)", "[学校|がっこう]まで[三十分|さんじゅっぷん]{かかります}。", "It takes thirty minutes to get to school.", "deck-school_tsuugaku_woman"),
      card("n5-koro", "about (a time)", "[十二時|じゅうにじ]{ころ}[昼|ひる]ご[飯|はん]を[食|た]べます。", "I have lunch at about twelve.", "deck-kaden_digital_tokei"),
      card("n5-kurai-2", "about (an amount)", "[一分|いっぷん]{くらい}[見|み]ていました。", "I watched it for about a minute.", "deck-toy_drop_motion"),
      card("n5-juu-2", "all through (一日中, all day long)", "[一日|いちにち]{[中|じゅう]}[暇|ひま]でした。", "I had nothing to do all day.", "deck-hosu_businessman_taikutsu", { wordSay: "じゅう", say: { "暇": "ひま" } }),
      card("n5-chuu", "during, in the middle of", "[父|ちち]は[今|いま]、[会議|かいぎ]{[中|ちゅう]}です。", "My father is in a meeting right now.", "deck-text_company_kaigichu", { wordSay: "ちゅう" }),
      card("n5-toki", "when, at the time of", "[子|こ]どもの{[時|とき]}の[写真|しゃしん]です。", "These are photos from when I was a child.", "deck-album_photo", { wordSay: "とき" }),
      card("n5-sugi", "past (a time)", "もう[九時|くじ]{すぎ}です！", "It's already past nine!", "deck-chikoku_business_man"),
      card("n5-choudo", "just, exactly", "{ちょうど}[千円|せんえん]です。", "That's exactly 1,000 yen.", "deck-money_1000"),
      card("ima", "now", "{[今|いま]}、[六時|ろくじ]です！", "It's six o'clock now!", "deck-character_mezamashidokei"),
      card("n5-ato", "later, after", "{[後|あと]}から[出|だ]すのはだめです！", "No playing your hand after everyone else has shown theirs!", "deck-atodashi_janken"),
      card("n5-tsugi", "next", "{[次|つぎ]}の[信号|しんごう]を[右|みぎ]へ[曲|ま]がってください。", "Please turn right at the next traffic light.", "deck-shingou_machi"),
      card("n5-mada", "still, not yet", "[兄|あに]は{まだ}[寝|ね]ています。", "My older brother is still asleep.", "deck-nebou_man"),
      card("n5-mou", "already", "{もう}[食|た]べました。ごちそうさま！", "I've already eaten. Thanks for the meal!", "deck-gochisousama_girl"),
      card("n5-hayai", "early", "[姉|あね]は[毎朝|まいあさ]{[早|はや]く}[起|お]きます。", "My older sister gets up early every morning.", "deck-neoki_girl_sawayaka"),
      card("n5-mae", "before", "ご[飯|はん]の{[前|まえ]}に[手|て]を[洗|あら]います。", "I wash my hands before meals.", "deck-tearai_boy"),
      card("n5-nichiyoubi", "Sunday", "{[日曜日|にちようび]}に[椅子|いす]を[作|つく]りました。", "I made a chair on Sunday.", "deck-nichiyoudaiku"),
      card("n5-getsuyoubi", "Monday", "{[月曜日|げつようび]}の[朝|あさ]は[忙|いそが]しいです。", "Monday mornings are busy.", "deck-chikoku_business_woman"),
      card("n5-kayoubi", "Tuesday", "{[火曜日|かようび]}はゴミの[日|ひ]です。", "Tuesday is rubbish day.", "deck-gomidashi_woman"),
      card("n5-suiyoubi", "Wednesday", "{[水曜日|すいようび]}は[夜|よる]まで[働|はたら]きます。", "On Wednesdays I work until night.", "deck-business_zangyou"),
      card("n5-mokuyoubi", "Thursday", "{[木曜日|もくようび]}に[学校|がっこう]に[遅|おく]れました。", "I was late for school on Thursday.", "deck-chikoku_chugakusei_boy"),
      card("n5-kinyoubi", "Friday", "{[金曜日|きんようび]}の[夜|よる]は[飲|の]み[会|かい]です。", "There's a get-together for drinks on Friday night.", "deck-nomikai_happy_business"),
      card("n5-doyoubi", "Saturday", "{[土曜日|どようび]}に[家族|かぞく]で[出|で]かけます。", "On Saturday we go out as a family.", "deck-odekake2"),
      card("vocab-nanyoubi", "what day of the week", "[今日|きょう]は{[何曜日|なんようび]}ですか。", "What day of the week is it today?", "deck-thumbnail_week_text"),
      card("vocab-shuumatsu", "weekend", "{[週末|しゅうまつ]}はピクニックに[行|い]きます。", "We're going on a picnic at the weekend.", "deck-odekake"),
      card("n5-karendaa", "calendar", "{カレンダー}に[予定|よてい]を[書|か]きます。", "I write my plans on the calendar.", "deck-template_calender_e"),
      card("vocab-ka-tuesday", "Tuesday (short for 火曜日)", "[授業|じゅぎょう]は[月|げつ]と{[火|か]}です。", "Classes are on Mon and Tue.", "deck-thumbnail_week_mark", { wordSay: "か", say: { "月": "げつ", "火": "か" } }),
      card("vocab-kin-friday", "Friday (short for 金曜日)", "[飲|の]み[会|かい]は[今週|こんしゅう]の{[金|きん]}です。", "The party is this Fri.", "deck-nomikai_salaryman", { wordSay: "きん", say: { "金": "きん" } }),
      card("kyou", "today", "{[今日|きょう]}は[月曜日|げつようび]です。", "Today is Monday.", "deck-thumbnail_day"),
      card("ashita", "tomorrow", "{[明日|あした]}は[晴|は]れます。", "It will be sunny tomorrow.", "deck-hoshizora_nagareboshi"),
      card("n5-yasumi", "holiday, day off", "[明日|あした]は{[休|やす]み}です。", "Tomorrow is a day off.", "deck-text_kyujitsu"),
      card("n5-natsuyasumi", "summer holidays", "{[夏休|なつやす]み}に[虫|むし]を[取|と]りました。", "I caught bugs in the summer holidays.", "deck-mushitori")
    ])
  });
});
