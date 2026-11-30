(function exposeVocabDeckCardsU14(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabDeckCardGroups = root.VocabDeckCardGroups || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCardsU14() {
  "use strict";

  // Skoura N5 deck, word group u14: Unit 14 Body and health.
  // Format: vocab-deck-cards.js. Each sentence is written to fit its picture.
  const card = (wordId, meaning, sentence, english, picture, extra = {}) => ({ wordId, meaning, sentence, english, picture, ...extra });

  return Object.freeze({
    group: "u14",
    cards: Object.freeze([
      card("n5-karada", "body", "[私|わたし]は{[体|からだ]}が[硬|かた]いです。", "I'm not very flexible.", "deck-stretch_karada_katai"),
      card("n5-atama", "head", "{[頭|あたま]}を[使|つか]うゲームが[好|す]きです。", "I like games that make you think.", "deck-atama_taisou"),
      card("n5-kao", "face", "[朝|あさ]、[水|みず]で{[顔|かお]}を[洗|あら]います。", "I wash my face with water in the morning.", "deck-sengan_girl"),
      card("n5-me", "eye", "[私|わたし]の{[目|め]}は[茶色|ちゃいろ]です。", "My eyes are brown.", "deck-body_me"),
      card("n5-mimi", "ear", "{[耳|みみ]}で[音|おと]を[聞|き]きます。", "We hear sounds with our ears.", "deck-body_mimi"),
      card("n5-hana-2", "nose", "{[鼻|はな]}でにおいをかぎます。", "We smell with our noses.", "deck-body_hana"),
      card("n5-kuchi", "mouth", "{[口|くち]}を[大|おお]きく[開|あ]けてください。", "Please open your mouth wide.", "deck-body_kuchi"),
      card("n5-ha", "tooth", "{[歯|は]}が[痛|いた]いです。", "I have toothache.", "deck-medical_ha_danmen"),
      card("n5-koe", "voice", "あの[人|ひと]は{[声|こえ]}がきれいです。", "That person has a beautiful voice.", "deck-job_seiyuu"),
      card("vocab-kami", "hair", "[美容院|びよういん]で{[髪|かみ]}を[切|き]りました。", "I had my hair cut at the salon.", "deck-biyoushi_woman_cut"),
      card("vocab-yubi", "finger", "{[指|ゆび]}を[鳴|な]らさないでください。", "Please don't crack your knuckles.", "deck-kansetsu_narasu"),
      card("vocab-kata", "shoulder", "{[肩|かた]}が[痛|いた]いです。", "My shoulder hurts.", "deck-body_kata_kansetsu"),
      card("vocab-kubi", "neck", "この[恐竜|きょうりゅう]は{[首|くび]}が[長|なが]いです。", "This dinosaur has a long neck.", "deck-dinosaur_kubinagaryuu_plesiosaurus"),
      card("vocab-senaka", "back", "{[背中|せなか]}が[気|き]になります。", "I'm worried about my back.", "deck-metabolic_senaka"),
      card("vocab-oshiri", "bottom", "[転|ころ]んで{お[尻|しり]}が[痛|いた]いです。", "I fell over and my bottom hurts.", "deck-oshiri_itai_woman"),
      card("vocab-mune", "chest", "{[胸|むね]}が[痛|いた]いので[病院|びょういん]へ[行|い]きます。", "My chest hurts, so I'm going to the hospital.", "deck-sick_itai_mune_man"),
      card("vocab-mayuge", "eyebrows", "{[眉毛|まゆげ]}をきれいに[切|き]ります。", "I trim my eyebrows neatly.", "deck-biyou_mayuge_cut_woman"),
      card("kanji-foundation-hidarite", "left hand", "{[左手|ひだりて]}の[指|ゆび]を[三本|さんぼん][出|だ]します。", "I hold out three fingers on my left hand.", "deck-kagaku_hand_fleming_left"),
      card("kanji-foundation-migite", "right hand", "{[右手|みぎて]}でも[同|おな]じ[形|かたち]を[作|つく]ります。", "I make the same shape with my right hand too.", "deck-kagaku_hand_fleming_right"),
      card("n5-te", "hand", "{[手|て]}を[上|あ]げてください。", "Please raise your hand.", "deck-body_te"),
      card("n5-ashi", "foot, leg", "{[足|あし]}が[冷|つめ]たいです。", "My feet are cold.", "deck-body_ashi_kou"),
      card("n5-onaka", "stomach, tummy", "{お[腹|なか]}が[出|で]てきました。", "My tummy has started to stick out.", "deck-metabolic_woman"),
      card("n5-tsuyoi", "strong", "[姉|あね]はとても{[強|つよ]い}です。", "My older sister is very strong.", "deck-business_woman_macho"),
      card("n5-yowai", "weak", "[祖母|そぼ]は[足|あし]が{[弱|よわ]い}です。", "My grandmother's legs are weak.", "deck-fuantei_ashikoshi_obaasan"),
      card("n5-genki", "healthy, lively", "[母|はは]はいつも{[元気|げんき]}です。", "My mother is always full of energy.", "deck-pose_genki04_woman"),
      card("n5-tsukareru", "to get tired", "[仕事|しごと]で{[疲|つか]れました}。", "I'm tired from work.", "deck-tsukareta_business_man"),
      card("vocab-genkiganai", "to be down, to lack energy", "[姉|あね]は[今日|きょう]、{[元気|げんき]がありません}。", "My older sister is down today.", "deck-pose_ochikomu_businesswoman"),
      card("vocab-futoru", "to put on weight", "[冬|ふゆ]は[少|すこ]し{[太|ふと]ります}。", "I put on a little weight in winter.", "deck-himan05_man"),
      card("vocab-futsukayoi", "hangover", "[父|ちち]は{[二日酔|ふつかよ]い}です。", "My father has a hangover.", "deck-futsukayoi"),
      card("vocab-yaseru", "to lose weight, to be thin", "[兄|あに]は[病気|びょうき]で{やせました}。", "My older brother lost weight when he was ill.", "deck-yase03_man"),
      card("vocab-daiettosuru", "to diet", "[夏|なつ]に[向|む]けて{ダイエットします}。", "I'm going on a diet for summer.", "deck-diet_before_after"),
      card("n5-isha", "doctor", "{[医者|いしゃ]}は[毎日|まいにち][忙|いそが]しいです。", "Doctors are busy every day.", "deck-doctor_run_isogashii"),
      card("n5-kaze-2", "a cold", "{[風邪|かぜ]}の[薬|くすり]を[飲|の]みます。", "I take cold medicine.", "deck-medicine_kaze"),
      card("n5-byouki", "illness", "[祖父|そふ]は{[病気|びょうき]}で[寝|ね]ています。", "My grandfather is ill in bed.", "deck-byouki_oldman"),
      card("n5-kusuri", "medicine", "[朝|あさ]と[夜|よる]に{[薬|くすり]}を[飲|の]みます。", "I take medicine in the morning and at night.", "deck-medical_medicine"),
      card("n5-itai", "painful, it hurts", "[腕|うで]が{[痛|いた]い}です。", "My arm hurts.", "deck-kansetsutsuu_ude"),
      card("n5-shinu", "to die", "[祖父|そふ]は[三年|さんねん][前|まえ]に{[死|し]にました}。", "My grandfather died three years ago.", "deck-ohakamairi_man"),
      card("n5-byouin", "hospital", "[駅|えき]の[近|ちか]くに{[病院|びょういん]}があります。", "There's a hospital near the station.", "deck-tatemono_byouin2"),
      card("vocab-kazewohiku", "to catch a cold", "[冬|ふゆ]によく{[風邪|かぜ]をひきます}。", "I often catch colds in winter.", "deck-sick_kusyami_seki_woman"),
      card("vocab-kusuriwonomu", "to take medicine", "[食後|しょくご]に{[薬|くすり]を[飲|の]みます}。", "I take my medicine after meals.", "deck-kusuri_nomu_kona"),
      card("vocab-onakagasuku", "to get hungry", "[朝|あさ]から{おなかがすいて}います。", "I've been hungry since the morning.", "deck-onaka_heru_man"),
      card("vocab-seki", "cough", "{せき}が[止|と]まりません。", "I can't stop coughing.", "deck-seki_woman"),
      card("vocab-sekigaderu", "to have a cough", "[祖父|そふ]は{せきが[出|で]ます}。", "My grandfather has a cough.", "deck-sick_seki_ojiisan"),
      card("vocab-netsugaaru", "to have a fever", "[今日|きょう]は{[熱|ねつ]があります}。", "I have a fever today.", "deck-sick_netsu"),
      card("vocab-nodo", "throat", "{のど}が[痛|いた]いです。", "My throat hurts.", "deck-nodo_itai_woman"),
      card("vocab-netsu", "fever, temperature", "{[熱|ねつ]}は[三十八度|さんじゅうはちど]です。", "My temperature is 38 degrees.", "deck-sick_hatsunetsu_woman"),
      card("vocab-nodogakawaku", "to be thirsty", "[走|はし]ったので{のどが[渇|かわ]きました}。", "I ran, so I'm thirsty.", "deck-drink_nodo_kawaita_woman"),
      card("vocab-infuruenza", "flu", "[兄|あに]は{インフルエンザ}で[休|やす]みました。", "My older brother took time off with the flu.", "deck-mask_man"),
      card("vocab-arerugii", "allergy", "[犬|いぬ]{アレルギー}です。", "I'm allergic to dogs.", "deck-allergy_dog"),
      card("vocab-kega", "injury", "[弟|おとうと]が{けが}をしました。", "My little brother hurt himself.", "deck-kega_boy"),
      card("vocab-hoomushikku", "homesickness", "[留学|りゅうがく]して{ホームシック}になりました。", "I got homesick while studying abroad.", "deck-homesick_woman"),
      card("vocab-kaogaaoi", "to look pale", "[大丈夫|だいじょうぶ]ですか。{[顔|かお]が[青|あお]い}ですよ。", "Are you OK? You look pale.", "deck-sick_kaoiro_man"),
      card("vocab-taionkei", "thermometer (body)", "{[体温計|たいおんけい]}で[熱|ねつ]を[測|はか]ります。", "I take my temperature with a thermometer.", "deck-medical_taionkei"),
      card("vocab-chuusha", "injection", "[病院|びょういん]で{[注射|ちゅうしゃ]}を[受|う]けました。", "I had an injection at the hospital.", "deck-chusya_saiketsu_man"),
      card("vocab-shujutsu", "operation, surgery", "[父|ちち]は[来週|らいしゅう]{[手術|しゅじゅつ]}をします。", "My father is having an operation next week.", "deck-medical_shujutsu"),
      card("vocab-rentogen", "X-ray", "[医者|いしゃ]が{レントゲン}を[見|み]せます。", "The doctor shows me the X-ray.", "deck-doctor_xray_rentogen"),
      card("vocab-kouseibusshitsu", "antibiotics", "{[抗生物質|こうせいぶっしつ]}を[三日|みっか][飲|の]みます。", "I take antibiotics for three days.", "deck-medical_virus_kouseibusshitsu"),
      card("vocab-tenteki", "drip (IV)", "[病院|びょういん]で{[点滴|てんてき]}を[受|う]けました。", "I was put on a drip at the hospital.", "deck-tenteki_man"),
      card("vocab-hoken", "insurance", "{[保険|ほけん]}[証|しょう]を[見|み]せてください。", "Please show your insurance card.", "deck-hokensyou"),
      card("vocab-kangoshi", "nurse", "[姉|あね]は{[看護師|かんごし]}です。", "My older sister is a nurse.", "deck-nurse_cap"),
      card("vocab-shiminbyouin", "city hospital", "{[市民病院|しみんびょういん]}は[大|おお]きいです。", "The city hospital is big.", "deck-bg_hospital"),
      card("vocab-odaijini", "get well soon", "「{お[大事|だいじ]に}」と[友達|ともだち]が[言|い]いました。", "My friends told me to get well soon.", "deck-omimai_kids"),
      card("vocab-naikai", "physician (internal medicine)", "{[内科医|ないかい]}に[体|からだ]を[診|み]てもらいます。", "A physician examines me.", "deck-thumbnail_medical_naika"),
      card("vocab-gekai", "surgeon", "[叔父|おじ]は{[外科医|げかい]}です。", "My uncle is a surgeon.", "deck-iryou_geka_doctor"),
      card("vocab-shikai", "dentist", "{[歯科医|しかい]}に[歯|は]を[見|み]てもらいました。", "The dentist looked at my teeth.", "deck-job_haisya_woman"),
      card("vocab-gankai", "eye doctor (ophthalmologist)", "{[眼科医|がんかい]}に[目|め]を[見|み]てもらいます。", "An eye doctor checks my eyes.", "deck-ganka_doctor"),
      card("vocab-meisha", "eye doctor", "{[目医者|めいしゃ]}で[目|め]の[検査|けんさ]をしました。", "I had an eye test at the eye doctor's.", "deck-ganka_check"),
      card("vocab-jibikai", "ear, nose and throat doctor", "{[耳鼻科医|じびかい]}に[耳|みみ]を[見|み]てもらいました。", "An ENT doctor looked at my ears.", "deck-thumbnail_medical_jibika"),
      card("vocab-hifukai", "dermatologist", "{[皮膚科医|ひふかい]}に[肌|はだ]を[見|み]てもらいます。", "A dermatologist looks at my skin.", "deck-atopy"),
      card("vocab-seikeigekai", "orthopaedic surgeon", "[足|あし]の[骨|ほね]が[折|お]れて、{[整形外科医|せいけいげかい]}に[診|み]てもらいました。", "I broke my leg and saw an orthopaedic surgeon.", "deck-kega_matsubadue"),
      card("vocab-sanfujinkai", "obstetrician-gynaecologist", "{[産婦人科医|さんふじんかい]}が[赤|あか]ちゃんを[取|と]り[上|あ]げました。", "The obstetrician delivered the baby.", "deck-syussan_akachan")
    ])
  });
});
