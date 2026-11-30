(function exposeVocabDeckCardsU10(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabDeckCardGroups = root.VocabDeckCardGroups || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCardsU10() {
  "use strict";

  // Skoura N5 deck, word group u10: Unit 10 Around town.
  // Format: vocab-deck-cards.js. Each sentence is written to fit its picture.
  const card = (wordId, meaning, sentence, english, picture, extra = {}) => ({ wordId, meaning, sentence, english, picture, ...extra });

  return Object.freeze({
    group: "u10",
    cards: Object.freeze([
      card("vocab-toukyou", "Tokyo", "{[東京|とうきょう]}タワーは[高|たか]いです。", "Tokyo Tower is tall.", "deck-thumbnail_landmark_tower_tokyo"),
      card("vocab-kyouto", "Kyoto", "{[京都|きょうと]}には[古|ふる]いお[寺|てら]が[多|おお]いです。", "Kyoto has lots of old temples.", "deck-kankou_kinkakuji"),
      card("n5-toshokan", "library", "{[図書館|としょかん]}で[本|ほん]を[借|か]ります。", "I borrow books from the library.", "library"),
      card("n5-kouen", "park", "{[公園|こうえん]}で[子供|こども]が[遊|あそ]んでいます。", "Children are playing in the park.", "deck-tatemono_kouen"),
      card("n5-eigakan", "cinema", "{[映画館|えいがかん]}で[映画|えいが]を[見|み]ました。", "I saw a film at the cinema.", "deck-kandou_movie_eigakan"),
      card("n5-ginkou", "bank", "{[銀行|ぎんこう]}でお[金|かね]を[出|だ]します。", "I take money out at the bank.", "deck-tatemono_bank_money"),
      card("vocab-biru", "building (office block)", "あの{ビル}は[四十階|よんじゅっかい][建|だ]てです。", "That building has forty floors.", "deck-building_high2"),
      card("n5-machi", "town", "[私|わたし]の{[町|まち]}は[小|ちい]さいです。", "My town is small.", "deck-machi_circle_frame_big2"),
      card("vocab-tera", "Buddhist temple", "[古|ふる]い{お[寺|てら]}を[見|み]に[行|い]きました。", "I went to see an old temple.", "deck-building_tera"),
      card("vocab-jinja", "Shinto shrine", "お[正月|しょうがつ]に{[神社|じんじゃ]}へ[行|い]きます。", "We go to a shrine at New Year.", "deck-tatemono_jinja"),
      card("vocab-bijutsukan", "art museum", "{[美術館|びじゅつかん]}で[絵|え]を[見|み]ます。", "I look at paintings at the art museum.", "deck-bijutsu_kansyo2"),
      card("n5-mura", "village", "[祖父|そふ]は[小|ちい]さな{[村|むら]}に[住|す]んでいます。", "My grandfather lives in a small village.", "deck-fukei_mura"),
      card("n5-tatemono", "building", "あの[赤|あか]い{[建物|たてもの]}は[食堂|しょくどう]です。", "That red building is a canteen.", "deck-building_syokudou"),
      card("n5-yuubinkyoku", "post office", "{[郵便局|ゆうびんきょく]}で[切手|きって]を[買|か]います。", "I buy stamps at the post office.", "deck-tatemono_yuubinkyoku"),
      card("n5-kouban", "police box", "[道|みち]がわからないので{[交番|こうばん]}で[聞|き]きます。", "I'm lost, so I'll ask at the police box.", "deck-tatemono_kouban"),
      card("n5-taishikan", "embassy", "{[大使館|たいしかん]}はこの[近|ちか]くです。", "The embassy is near here.", "deck-building_taishikan"),
      card("n5-mon", "gate", "[大|おお]きな{[門|もん]}の[前|まえ]で[会|あ]いましょう。", "Let's meet in front of the big gate.", "deck-thumbnail_mon_gate_asia"),
      card("n5-iriguchi", "entrance", "{[入口|いりぐち]}はどこですか。", "Where is the entrance?", "deck-text_entrance"),
      card("n5-deguchi", "exit", "{[出口|でぐち]}は[右|みぎ]です。", "The exit is on the right.", "deck-text_exit"),
      card("vocab-tokoya", "barber's", "[父|ちち]は{[床屋|とこや]}で[髪|かみ]を[切|き]ります。", "My father gets his hair cut at the barber's.", "deck-building_barber"),
      card("vocab-biyouin", "hair salon", "[姉|あね]は{[美容院|びよういん]}へ[行|い]きました。", "My older sister went to the hair salon.", "deck-building_biyouin"),
      card("n5-koko", "here", "{ここ}に[座|すわ]ってください。", "Please sit here.", "deck-thumbnail_kosoado1"),
      card("n5-soko", "there (near you)", "{そこ}で[待|ま]っていてね。", "Wait there for me, OK?", "deck-message_kokode_mattene_ashiato"),
      card("n5-asoko", "over there", "{あそこ}にスーパーがあります。", "There's a supermarket over there.", "deck-shopping_tooi_supermarket"),
      card("n5-kochira", "this way (polite)", "{こちら}へどうぞ。", "This way, please.", "deck-job_hisyo_woman_kochira"),
      card("n5-sochira", "that way (polite)", "[会議室|かいぎしつ]は{そちら}です。", "The meeting room is that way.", "deck-pose_douzo_annai_businessman"),
      card("n5-achira", "over there (polite)", "{あちら}のお[客様|きゃくさま]からです。", "This is from the customer over there.", "deck-bar_oachirano_okyakusama"),
      card("n5-dochira", "which one of two; which way, where (polite)", "[駅|えき]は{どちら}ですか。", "Which way is the station?", "deck-life_wakaremichi_man"),
      card("n5-kocchi", "this way, here (casual)", "{こっち}に[来|き]てください。", "Come over here, please.", "deck-job_jimu_woman_kochira"),
      card("n5-socchi", "that way, there (casual)", "パンダは{そっち}にいますよ。", "The pandas are that way.", "deck-job_shiikuin_woman_annai"),
      card("n5-acchi", "over there (casual)", "[駅|えき]は{あっち}かな。", "I wonder if the station is that way.", "deck-michi_mayou"),
      card("n5-hidari", "left", "[兄|あに]は{[左|ひだり]}[手|て]で[字|じ]を[書|か]きます。", "My older brother writes with his left hand.", "deck-hidarikiki"),
      card("n5-migi", "right", "{[右|みぎ]}を[見|み]てください。", "Please look to the right.", "deck-pose_migihe_narae_syoubou"),
      card("n5-chikaku", "nearby, the neighbourhood", "[家|いえ]の{[近|ちか]く}に[公園|こうえん]があります。", "There's a park near my house.", "deck-text_gokinjo"),
      card("n5-soba", "beside, near", "[祖母|そぼ]の{そば}に[座|すわ]ります。", "I sit beside my grandmother.", "deck-fufu_engawa2"),
      card("n5-mukou", "the other side, over there", "[海|うみ]の{[向|む]こう}に[島|しま]があります。", "There's an island across the sea.", "deck-vacation_island"),
      card("n5-hen", "area, around", "この{[辺|へん]}から[海|うみ]が[見|み]えます。", "You can see the sea from around here.", "deck-bg_natural_umi", { wordSay: "へん", say: { "辺": "へん" } }),
      card("n5-gawa", "~ side", "[月|つき]の[向|む]こう{[側|がわ]}は[見|み]えません。", "You can't see the far side of the moon.", "deck-space_moon_uragawa"),
      card("n5-tokoro", "place", "お[花見|はなみ]のために、いい{[所|ところ]}を[取|と]っておきました。", "We saved a good spot for cherry-blossom viewing.", "deck-hanami_basyotori", { say: { "所": "ところ" } }),
      card("n5-saki", "ahead, beyond", "この{[先|さき]}に[駅|えき]があります。", "The station is just ahead.", "deck-road_douro"),
      card("n5-michi", "road, way", "この{[道|みち]}はとても[長|なが]いです。", "This road is very long.", "deck-road_douro"),
      card("n5-kado", "corner", "[次|つぎ]の{[角|かど]}を[左|ひだり]へ[曲|ま]がります。", "Turn left at the next corner.", "deck-road_curve_mirror", { wordSay: "かど", say: { "角": "かど" } }),
      card("n5-kousaten", "crossroads", "{[交差点|こうさてん]}に[信号|しんごう]があります。", "There are traffic lights at the crossroads.", "deck-thumbnail_car_douro_kousaten_shingou"),
      card("n5-hashi", "bridge", "{[橋|はし]}を[渡|わた]って[行|い]きます。", "We go across the bridge.", "deck-hashi"),
      card("n5-massugu", "straight (ahead)", "この[道|みち]を{まっすぐ}[行|い]ってください。", "Go straight along this road.", "deck-michiannai_keisatsu"),
      card("n5-magaru", "to turn, to bend", "[道|みち]が[何度|なんど]も{[曲|ま]がって}います。", "The road bends again and again.", "deck-magari_michi"),
      card("n5-wataru", "to cross", "[信号|しんごう]が[青|あお]になってから{[渡|わた]ります}。", "I cross when the light turns green.", "deck-koutsu_oudanhodou"),
      card("n5-tooi", "far; 耳が遠い: hard of hearing", "[祖父|そふ]は[耳|みみ]が{[遠|とお]い}です。", "My grandfather is hard of hearing.", "deck-nanchou_ojiisan"),
      card("n5-chikai", "near, close", "テレビに{[近|ちか]い}ですよ。", "You're too close to the TV.", "deck-tv_girl_chikaku"),
      card("vocab-tooku", "far away", "{[遠|とお]く}へ[旅行|りょこう]に[行|い]きます。", "We're going on a trip far away.", "deck-map_family_smile"),
      card("n5-kita", "north", "{[北|きた]}はとても[寒|さむ]いです。", "It's very cold in the north.", "deck-pole_northpole"),
      card("n5-minami", "south", "{[南|みなみ]}にペンギンがいます。", "There are penguins in the south.", "deck-pole_southpole"),
      card("n5-higashi", "east", "[東京|とうきょう]は[日本|にほん]の{[東|ひがし]}にあります。", "Tokyo is in the east of Japan.", "deck-tokyo_eki", { say: { "日本": "にほん" } }),
      card("n5-nishi", "west", "[日|ひ]は{[西|にし]}に[沈|しず]みます。", "The sun sets in the west.", "deck-yuuyake_yama"),
      card("kanji-foundation-ekimae", "in front of the station", "{[駅前|えきまえ]}で[友達|ともだち]と[会|あ]います。", "I'm meeting a friend in front of the station.", "deck-tatemono_station"),
      card("kanji-foundation-higashiguchi", "east exit", "[駅|えき]の{[東口|ひがしぐち]}で[待|ま]っています。", "I'll wait at the station's east exit.", "deck-train_eki_building"),
      card("kanji-foundation-nishiguchi", "west exit", "{[西口|にしぐち]}の[改札|かいさつ]を[出|で]ます。", "I go out through the west exit gates.", "deck-jidou_kaisatsu_open"),
      card("kanji-foundation-minamiguchi", "south exit", "{[南口|みなみぐち]}にバス[停|てい]があります。", "There's a bus stop at the south exit.", "deck-tatemono_station"),
      card("kanji-foundation-kitaguchi", "north exit", "{[北口|きたぐち]}はどっちですか。", "Which way is the north exit?", "deck-compass"),
      card("n5-shizuka", "quiet", "[妹|いもうと]は{[静|しず]か}に[食|た]べています。", "My little sister is eating quietly.", "deck-syokuji_girl_silent", { wordSay: "しずか" }),
      card("n5-akarui", "bright, cheerful", "[今日|きょう]は[外|そと]が{[明|あか]るい}です。", "It's bright outside today.", "deck-taiyou"),
      card("n5-hiroi", "wide, spacious", "サッカー[場|じょう]はとても{[広|ひろ]い}です。", "The football pitch is very big.", "deck-soccer_field"),
      card("n5-nigiyaka", "lively", "[外|そと]で{にぎやか}に[食事|しょくじ]をしています。", "They're having a lively meal outdoors.", "deck-yoru_enkai_souon"),
      card("n5-yuumei", "famous", "[富士山|ふじさん]はとても{[有名|ゆうめい]}です。", "Mount Fuji is very famous.", "deck-fujisan_shikaku"),
      card("n5-benri", "convenient, handy", "[駅|えき]の[近|ちか]くに[住|す]むと{[便利|べんり]}です。", "It's convenient to live near the station.", "deck-tatemono_station"),
      card("n5-kurai", "dark", "{[暗|くら]い}[部屋|へや]でパソコンを[使|つか]います。", "I use the computer in a dark room.", "deck-computer_kurayami_woman"),
      card("n5-semai", "cramped, narrow", "[朝|あさ]の[電車|でんしゃ]は[人|ひと]が[多|おお]くて{[狭|せま]い}です。", "The morning trains are so full that they feel cramped.", "deck-train_manin_people"),
      card("n5-kitanai", "dirty, messy", "この[事務所|じむしょ]は{[汚|きたな]い}です。", "This office is messy.", "deck-room_office_dirty"),
      card("n5-urusai", "noisy", "スピーカーが{うるさい}です。", "The speaker is noisy.", "deck-speaker_urusai"),
      card("n5-ooi", "many, a lot", "[商店街|しょうてんがい]は[人|ひと]が{[多|おお]い}です。", "There are lots of people in the shopping arcade.", "deck-shopping_syoutengai_arcade")
    ])
  });
});
