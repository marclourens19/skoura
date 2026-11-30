(function exposeVocabDeckCardsU16b(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabDeckCardGroups = root.VocabDeckCardGroups || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCardsU16b() {
  "use strict";

  // Skoura N5 deck, word group u16b: Unit 16 Feelings and conversations, Lessons 8–12.
  // Format: vocab-deck-cards.js. Each sentence is written to fit its picture.
  const card = (wordId, meaning, sentence, english, picture, extra = {}) => ({ wordId, meaning, sentence, english, picture, ...extra });

  return Object.freeze({
    group: "u16b",
    cards: Object.freeze([
      card("n5-kekkou", "fine, good; quite", "この[計画|けいかく]で{[結構|けっこう]}です。", "This plan is fine.", "deck-ok_man"),
      card("n5-daijoubu", "all right, OK", "{[大丈夫|だいじょうぶ]}、[心配|しんぱい]しないで。", "It's all right, don't worry.", "deck-frame_daijyoubu_tate"),
      card("vocab-kekkoudesu", "no thank you; that's fine", "いいえ、{[結構|けっこう]です}。", "No, thank you.", "deck-dame_man"),
      card("vocab-hontoudesuka", "really?", "[明日|あした]テストがあるって{[本当|ほんとう]ですか}。", "Is it true there's a test tomorrow?", "deck-pose_aseru_"),
      card("n5-iru-2", "to need", "[赤|あか]ちゃんに[何|なに]が{[要|い]りますか}。", "What does a baby need?", "deck-ninshin_goods"),
      card("n5-ageru", "to give", "[後輩|こうはい]にボタンを{あげました}。", "I gave my button to a younger student.", "deck-sotsugyou_dai2_button"),
      card("vocab-morau", "to receive, to get", "[誕生日|たんじょうび]にプレゼントを{もらいました}。", "I got a present for my birthday.", "deck-present_happy_girl"),
      card("vocab-kureru", "to give (to me, or to someone on my side)", "[父|ちち]がおもちゃを{くれました}。", "My father gave me a toy.", "deck-present_happy_boy"),
      card("vocab-purezento", "present, gift", "[猫|ねこ]が{プレゼント}を[持|も]ってきました。", "The cat brought a present.", "deck-present_neko"),
      card("vocab-kanpai", "a toast; cheers! (乾杯する: to make a toast)", "みんなでビールで{[乾杯|かんぱい]}しました。", "We all toasted with beer.", "deck-seijinshiki_beer"),
      card("vocab-kimeru", "to decide", "[店長|てんちょう]が[来週|らいしゅう]のシフトを{[決|き]めます}。", "The manager decides next week's shifts.", "deck-tenchou_shift_woman"),
      card("vocab-wakareru", "to part, to say goodbye", "[駅|えき]で[友達|ともだち]と{[別|わか]れました}。", "I said goodbye to my friend at the station.", "deck-aisatsu_sayounara"),
      card("vocab-betsuni", "not particularly", "{[別|べつ]に}[何|なに]もありません。", "Nothing in particular.", "deck-toushika_kabunushi_mihanasu"),
      card("vocab-zehi", "by all means, definitely", "{ぜひ}[行|い]きたいです！", "I'd love to go!", "deck-pose_gutspose_business"),
      card("vocab-yokattara", "if you like", "{よかったら}、[一緒|いっしょ]にお[茶|ちゃ]を[飲|の]みませんか。", "If you like, shall we have some tea together?", "deck-cafe_osyaberi_woman"),
      card("vocab-tsumori", "intention, plan", "[来年|らいねん]、[家|いえ]を[買|か]う{つもり}です。", "I plan to buy a house next year.", "deck-syourai_sekkei_man"),
      card("vocab-shourai", "the future", "{[将来|しょうらい]}の[夢|ゆめ]は[何|なん]ですか。", "What is your dream for the future?", "deck-kodomo_syourai_no_yume", { say: { "何": "なん" } }),
      card("vocab-tsugougawarui", "inconvenient, not a good time", "その[日|ひ]は{[都合|つごう]が[悪|わる]い}です。", "That day isn't good for me.", "deck-techou_open"),
      card("vocab-dekirudake", "as much as possible", "{できるだけ}たくさん[働|はたら]きます。", "I work as much as I can.", "deck-salaryman_money"),
      card("vocab-chikokusuru", "to be late", "[学校|がっこう]に{[遅刻|ちこく]しました}。", "I was late for school.", "deck-chikoku_chugakusei_girl"),
      card("vocab-dakara", "so, therefore", "[熱|ねつ]があります。{だから}[休|やす]みます。", "I have a fever. So I'm taking the day off.", "deck-thumbnail_yuukyuu_riyu"),
      card("n5-demo", "but", "[雨|あめ]です。{でも}[出|で]かけます。", "It's raining. But I'm going out.", "deck-rain_kasa_man"),
      card("n5-shikashi", "however", "[一生懸命|いっしょうけんめい][祈|いの]りました。{しかし}、だめでした。", "I prayed with all my heart. But it didn't work.", "deck-pose_inoru_woman_hisshi"),
      card("vocab-soshite", "and (then)", "[手|て]を[洗|あら]います。{そして}ご[飯|はん]を[食|た]べます。", "I wash my hands. Then I eat.", "deck-tearai_boy"),
      card("vocab-kara", "because", "[雷|かみなり]が[怖|こわ]い{から}[泣|な]いています。", "She's crying because she's scared of the thunder.", "deck-kaminari_girl"),
      card("vocab-ga", "but (joining sentences)", "[頑張|がんば]りました{が}、うまくいきません。", "I tried hard, but it isn't working.", "deck-kenkyu_man_naayamu"),
      card("n5-tabun", "probably, perhaps", "{たぶん}この[馬|うま]が[勝|か]ちます。", "This horse will probably win.", "deck-keiba_yosouya"),
      card("n5-hanashi", "talk, story", "[母|はは]の{[話|はなし]}はいつも[長|なが]いです。", "My mother's stories are always long.", "deck-hanashi_nagai_woman"),
      card("n5-soushite", "and so, in this way", "[毎日|まいにち][練習|れんしゅう]しました。{そうして}[勝|か]ちました。", "We practised every day. And so we won.", "deck-pose_gutspose_family_set"),
      card("n5-soredeha", "well then", "{それでは}、[会議|かいぎ]を[始|はじ]めましょう。", "Well then, let's start the meeting.", "deck-communication_hanashiai"),
      card("vocab-deshou", "probably, I think", "[明日|あした]も[雨|あめ]{でしょう}。", "It will probably rain tomorrow too.", "deck-rain_kasa_woman"),
      card("n5-nado", "and so on, etc.", "[電車|でんしゃ]やバス{など}に[乗|の]ります。", "I ride trains, buses and so on.", "deck-train1_red"),
      card("n5-docchi", "which (of two)", "{どっち}が[重|おも]いですか。", "Which one is heavier?", "deck-tenbin"),
      card("n5-motto", "more", "ご[飯|はん]を{もっと}ください。", "More rice, please.", "deck-food_gohan"),
      card("n5-onaji", "the same", "[二人|ふたり]は{[同|おな]じ}[服|ふく]を[着|き]ています。", "The two of them are wearing the same clothes.", "deck-futago_girls"),
      card("n5-hoka", "other, another", "{ほか}の[色|いろ]はありますか。", "Do you have it in other colours?", "deck-fashion_poloshirt_set"),
      card("n5-naru", "to become", "[卵|たまご]はカエルに{なります}。", "The eggs become frogs.", "deck-kaeru1_tamago"),
      card("n5-dandan", "gradually", "[山|やま]を[登|のぼ]ると、{だんだん}[寒|さむ]くなります。", "It gradually gets colder as you climb the mountain.", "deck-dandanbatake"),
      card("vocab-nanika", "something", "{[何|なに]か}[持|も]っていますか。", "Are you holding something?", "deck-pose_motsu_blank"),
      card("n5-dareka", "someone", "{[誰|だれ]か}が[家|いえ]の[前|まえ]にいます。", "Someone is in front of the house.", "deck-fushinsya_woman"),
      card("vocab-nanimo", "nothing (with a negative)", "テレビに{[何|なに]も}[映|うつ]っていません。", "Nothing is showing on the TV.", "deck-tv_screen_black"),
      card("n5-ichiban", "number one, best", "[姉|あね]が{[一番|いちばん]}になりました。", "My older sister came first.", "deck-trophy_woman"),
      card("n5-totemo", "very", "[前髪|まえがみ]が{とても}[長|なが]いです。", "My fringe is very long.", "deck-hair_maegami"),
      card("vocab-omou", "to think", "[明日|あした]は[晴|は]れると{[思|おも]います}。", "I think it'll be sunny tomorrow.", "deck-pose_souzou_man"),
      card("vocab-kangaeru", "to think about, to consider", "[将来|しょうらい]のことを{[考|かんが]えます}。", "I think about my future.", "deck-pose_syourai_man"),
      card("vocab-node", "because, since", "[暑|あつ]い{ので}、[水|みず]を[飲|の]みます。", "It's hot, so I drink water.", "deck-drink_nodo_kawaita_man"),
      card("vocab-nitsuite", "about, concerning", "[日本|にほん]の[文化|ぶんか]{について}[話|はな]します。", "I'll talk about Japanese culture.", "deck-whiteboard_blank_woman2", { say: { "日本": "にほん" } }),
      card("vocab-tokorode", "by the way", "{ところで}、[明日|あした]は[暇|ひま]ですか。", "By the way, are you free tomorrow?", "deck-hanashiai_kids"),
      card("vocab-tatoeba", "for example", "{[例|たと]えば}、この[絵|え]を[見|み]てください。", "For example, look at this picture.", "deck-tablet_setsumei_business_woman"),
      card("kanji-foundation-hitokoto", "a word, a few words", "カラスが{[一言|ひとこと]}[言|い]いました。", "The crow said a word.", "deck-bird_karasu_talk"),
      card("vocab-hou", "side, direction (comparing)", "こちらの{[方|ほう]}が[大|おお]きいです。", "This one is bigger.", "deck-donguri_seikurabe", { wordSay: "ほう" })
    ])
  });
});
