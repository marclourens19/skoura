(function exposeVocabDeckCardsU04b(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabDeckCardGroups = root.VocabDeckCardGroups || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCardsU04b() {
  "use strict";

  // Skoura N5 deck, word group u04b: Unit 4 Time and schedules, Lessons 9–14.
  // Format: vocab-deck-cards.js. Each sentence is written to fit its picture.
  const card = (wordId, meaning, sentence, english, picture, extra = {}) => ({ wordId, meaning, sentence, english, picture, ...extra });

  return Object.freeze({
    group: "u04b",
    cards: Object.freeze([
      card("n5-ototoi", "the day before yesterday", "{[一昨日|おととい]}の[日記|にっき]を[読|よ]みました。", "I read my diary from the day before yesterday.", "deck-book_nikkichou_diary"),
      card("kinou", "yesterday", "{[昨日|きのう]}のことを[日記|にっき]に[書|か]きました。", "I wrote about yesterday in my diary.", "deck-tabi_camera_nikki"),
      card("n5-asatte", "the day after tomorrow", "{[明後日|あさって]}また[遊|あそ]ぼう！", "Let's play again the day after tomorrow!", "deck-yubikiri_kids", { wordSay: "あさって", say: { "明後日": "あさって" } }),
      card("n5-yuube", "last night", "{[昨夜|ゆうべ]}はあまり[寝|ね]ませんでした。", "I didn't sleep much last night.", "deck-nebusoku", { wordSay: "ゆうべ", say: { "昨夜": "ゆうべ" } }),
      card("n5-senshuu", "last week", "{[先週|せんしゅう]}、[変|へん]な[夢|ゆめ]を[見|み]ました。", "I had a strange dream last week.", "deck-book_nikkichou_yume"),
      card("n5-konshuu", "this week", "{[今週|こんしゅう]}は[病院|びょういん]に[行|い]きます。", "I'm going to the hospital this week.", "deck-okusuri_techou"),
      card("n5-raishuu", "next week", "{[来週|らいしゅう]}また[会|あ]いましょう。", "Let's meet again next week.", "deck-yubikiri_couple"),
      card("n5-sengetsu", "last month", "{[先月|せんげつ]}はボーナスが[出|で]ました。", "I got a bonus last month.", "deck-kyuryou_bonus_man2"),
      card("n5-kongetsu", "this month", "{[今月|こんげつ]}は[忙|いそが]しいです。", "I'm busy this month.", "deck-techou_open"),
      card("n5-raigetsu", "next month", "{[来月|らいげつ]}から[新|あたら]しい[仕事|しごと]です。", "I start a new job next month.", "deck-syourai_sekkei_woman"),
      card("vocab-sakki", "a moment ago", "{さっき}ゴミを[出|だ]しました。", "I took the rubbish out a moment ago.", "deck-gomidashi_man"),
      card("vocab-sorosoro", "soon, it's about time", "{そろそろ}[帰|かえ]ります。", "It's about time I went home.", "deck-home_kitaku_girl"),
      card("vocab-mousugu", "very soon", "{もうすぐ}[誕生日|たんじょうび]です。", "My birthday is very soon.", "deck-birthday_present"),
      card("vocab-kondo", "next time, this time", "{[今度|こんど]}、[一緒|いっしょ]に[飲|の]みましょう。", "Let's go for a drink together next time.", "deck-yubikiri_business"),
      card("vocab-go", "after ... (later)", "[一時間|いちじかん]{[後|ご]}に[帰|かえ]りましょう。", "Let's go home an hour from now.", "deck-picnic_souji", { wordSay: "ご" }),
      card("vocab-zutto", "the whole time; much more", "[朝|あさ]から{ずっと}[並|なら]んでいます。", "We've been queuing since this morning.", "deck-shopping_reji_gyouretsu"),
      card("vocab-konogoro", "these days", "{このごろ}[仕事|しごと]が[少|すく]ないです。", "There isn't much work these days.", "deck-hosu_businesswoman_taikutsu"),
      card("vocab-osokunaru", "to become late", "[今日|きょう]は[帰|かえ]りが{[遅|おそ]くなります}。", "I'll be home late today.", "deck-business_service_zangyou"),
      card("vocab-saraishuu", "the week after next", "{[再来週|さらいしゅう]}に[試験|しけん]があります。", "I have an exam the week after next.", "deck-techou"),
      card("vocab-saraigetsu", "the month after next", "{[再来月|さらいげつ]}、[旅行|りょこう]に[行|い]きます。", "We're going on a trip the month after next.", "deck-travel_old_couple"),
      card("n5-maishuu", "every week", "{[毎週|まいしゅう]}[日曜日|にちようび]にテニスをします。", "I play tennis every Sunday.", "deck-thumbnail_mai"),
      card("n5-maigetsu", "every month", "{[毎月|まいつき]}[本|ほん]を[三冊|さんさつ][読|よ]みます。", "I read three books every month.", "deck-thumbnail_tsuki", { say: { "毎月": "まいつき" } }),
      card("n5-mainen", "every year", "{[毎年|まいとし]}[家族|かぞく]でそばを[食|た]べます。", "Every year my family eats soba together.", "deck-toshikoshi_soba_family"),
      card("n5-itsu", "when", "[誕生日|たんじょうび]は{いつ}ですか。", "When is your birthday?", "deck-figure_question"),
      card("n5-ototoshi", "the year before last", "{おととし}[高校|こうこう]を[卒業|そつぎょう]しました。", "I graduated from high school the year before last.", "deck-sotsugyou_album"),
      card("n5-kyonen", "last year", "これは{[去年|きょねん]}の[写真|しゃしん]です。", "These are last year's photos.", "deck-album_family"),
      card("n5-kotoshi", "this year", "{[今年|ことし]}の[漢字|かんじ]は[何|なん]ですか。", "What is this year's kanji?", "deck-kotoshi_kanji_blank", { say: { "何": "なん" } }),
      card("n5-rainen", "next year", "{[来年|らいねん]}も[手紙|てがみ]をください。", "Please write to me next year too.", "deck-nengajou_mattemasu"),
      card("n5-sarainen", "the year after next", "タイムマシンで{さ[来年|らいねん]}に[行|い]きます。", "I'll go to the year after next in a time machine.", "deck-time_machine"),
      card("n5-toshi", "year", "よいお{[年|とし]}を！", "Have a happy new year!", "deck-shinnen_aisatsu_woman", { wordSay: "とし" }),
      card("vocab-shuu", "week", "{[週|しゅう]}に[三回|さんかい]プールに[行|い]きます。", "I go to the pool three times a week.", "deck-thumbnail_weekmark"),
      card("n5-gatsu", "month (of the year)", "[私|わたし]の[誕生日|たんじょうび]は[三|さん]{[月|がつ]}です。", "My birthday is in March.", "deck-template_calender_j", { wordSay: "がつ" }),
      card("vocab-ichigatsu-january", "January", "{[一月|いちがつ]}にお[正月|しょうがつ]があります。", "New Year comes in January.", "deck-syougatsu2_title"),
      card("vocab-nigatsu", "February", "{[二月|にがつ]}に[豆|まめ]をまきます。", "We throw beans in February.", "deck-setsubun_mamemaki"),
      card("vocab-sangatsu", "March", "{[三月|さんがつ]}にひな[祭|まつ]りがあります。", "The Doll Festival is in March.", "deck-hinamatsuri_hishimochi-png"),
      card("kanji-foundation-shigatsu", "April", "{[四月|しがつ]}に[小学校|しょうがっこう]に[入|はい]ります。", "I start elementary school in April.", "deck-nyugaku_syougakusei"),
      card("vocab-gogatsu", "May", "{[五月|ごがつ]}[五日|いつか]はこどもの[日|ひ]です。", "May 5th is Children's Day.", "deck-koinobori"),
      card("vocab-rokugatsu", "June", "{[六月|ろくがつ]}は[雨|あめ]が[多|おお]いです。", "It rains a lot in June.", "deck-_ajisai"),
      card("kanji-foundation-shichigatsu", "July", "{[七月|しちがつ]}[七日|なのか]は[七夕|たなばた]です。", "July 7th is Tanabata.", "deck-tanabata_sasa", { say: { "七夕": "たなばた" } }),
      card("vocab-hachigatsu", "August", "{[八月|はちがつ]}にお[盆|ぼん]があります。", "Obon is in August.", "deck-obon_nasu_kyuri"),
      card("kanji-foundation-kugatsu", "September", "{[九月|くがつ]}にお[月見|つきみ]をします。", "We go moon-viewing in September.", "deck-tsukimi_jugoya"),
      card("vocab-juugatsu", "October", "{[十月|じゅうがつ]}の[終|お]わりはハロウィンです。", "Halloween is at the end of October.", "deck-haloween_obake"),
      card("vocab-juuichigatsu", "November", "{[十一月|じゅういちがつ]}は[紅葉|こうよう]がきれいです。", "The autumn leaves are beautiful in November.", "deck-kouyou_tree"),
      card("vocab-juunigatsu", "December", "{[十二月|じゅうにがつ]}にクリスマスがあります。", "Christmas is in December.", "deck-christmas_family"),
      card("n5-tsuitachi", "first day of the month", "[一月|いちがつ]{[一日|ついたち]}に[初日|はつひ]の[出|で]を[見|み]ます。", "On January 1st we watch the first sunrise.", "deck-hatsuhinode", { wordSay: "ついたち", say: { "一日": "ついたち" } }),
      card("n5-futsuka", "the 2nd; two days", "[一月|いちがつ]{[二日|ふつか]}に[祖父|そふ]の[家|いえ]へ[行|い]きます。", "On January 2nd I go to my grandfather's house.", "deck-shinnen_aisatsu_boy"),
      card("n5-mikka", "the 3rd; three days", "ひな[祭|まつ]りは[三月|さんがつ]{[三日|みっか]}です。", "The Doll Festival is on March 3rd.", "deck-hinamatsuri_odairi_ohina"),
      card("n5-yokka", "the 4th; four days", "[宿題|しゅくだい]は{[四日|よっか]}かかりました。", "The homework took four days.", "deck-syukudai_boy"),
      card("n5-itsuka", "the 5th; five days", "[五月|ごがつ]{[五日|いつか]}に[柏餅|かしわもち]を[食|た]べます。", "We eat kashiwa-mochi on May 5th.", "deck-kashiwamochi"),
      card("n5-nichi", "~ day of the month", "[今日|きょう]は[十五|じゅうご]{[日|にち]}です。", "Today is the 15th.", "deck-document_nippou", { wordSay: "にち" }),
      card("vocab-nannichi", "what date", "[今日|きょう]は{[何日|なんにち]}ですか。", "What's the date today?", "deck-calender_man"),
      card("vocab-hi-day", "day; the sun", "[今日|きょう]は[暑|あつ]い{[日|ひ]}です。", "Today is a hot day.", "deck-space01_sun", { wordSay: "ひ" }),
      card("n5-muika", "the 6th; six days", "{[六日|むいか]}[休|やす]みます。", "I'm taking six days off.", "deck-yuukyuu_shinsei_woman"),
      card("n5-nanoka", "the 7th; seven days", "[七月|しちがつ]{[七日|なのか]}に[二人|ふたり]は[会|あ]います。", "The two of them meet on July 7th.", "deck-orihime_hikoboshi"),
      card("n5-youka", "the 8th; eight days", "{[八日|ようか]}にようかんを[食|た]べました。", "I ate yokan on the 8th.", "deck-sweets_youkan_kuri"),
      card("n5-kokonoka", "the 9th; nine days", "{[九日|ここのか]}[休|やす]みを[取|と]りました。", "I took nine days off.", "deck-yuukyuu_shinsei_man"),
      card("n5-tooka", "the 10th; ten days", "[店|みせ]は{[十日|とおか]}[休|やす]みです。", "The shop is closed for ten days.", "deck-kanbanj_kyuukachuu"),
      card("kanji-foundation-juuyokka", "the 14th (of the month)", "[二月|にがつ]{[十四日|じゅうよっか]}はバレンタインです。", "February 14th is Valentine's Day.", "deck-valentinesday_heart"),
      card("n5-hatsuka", "the 20th; twenty days", "{[二十日|はつか]}まで、お[金|かね]がありません。", "I have no money until the 20th.", "deck-kinketsu_christmas"),
      card("vocab-nijuuyokka", "the 24th (of the month)", "[十二月|じゅうにがつ]{[二十四日|にじゅうよっか]}はクリスマスイブです。", "December 24th is Christmas Eve.", "deck-christmas_star"),
      card("n5-tanjoubi", "birthday", "[今日|きょう]は[母|はは]の{[誕生日|たんじょうび]}です。", "Today is my mother's birthday.", "deck-birthday_cake")
    ])
  });
});
