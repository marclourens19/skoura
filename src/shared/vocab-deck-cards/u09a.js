(function exposeVocabDeckCardsU09a(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else (root.VocabDeckCardGroups = root.VocabDeckCardGroups || []).push(api);
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabDeckCardsU09a() {
  "use strict";

  // Skoura N5 deck, word group u09a: Unit 9 Shopping and clothes, Lessons 1–5.
  // Format: vocab-deck-cards.js. Each sentence is written to fit its picture.
  const card = (wordId, meaning, sentence, english, picture, extra = {}) => ({ wordId, meaning, sentence, english, picture, ...extra });

  return Object.freeze({
    group: "u09a",
    cards: Object.freeze([
      card("n5-depaato", "department store", "{デパート}で[服|ふく]を[買|か]いました。", "I bought clothes at the department store.", "deck-tatemono_department_store"),
      card("vocab-konbini", "convenience store", "{コンビニ}でおにぎりを[買|か]います。", "I buy rice balls at the convenience store.", "deck-food_konbini_onigiri"),
      card("n5-mise", "shop", "この{[店|みせ]}は[十時|じゅうじ]に[開|あ]きます。", "This shop opens at ten.", "deck-omise_shop_tatemono", { say: { "開": "あ" } }),
      card("n5-ya", "~ shop, ~ seller", "この[通|とお]りには[本|ほん]{[屋|や]}もあります。", "There's a bookshop on this street too.", "deck-shopping_syoutengai"),
      card("n5-yaoya", "greengrocer", "{[八百屋|やおや]}で[野菜|やさい]を[買|か]います。", "I buy vegetables at the greengrocer's.", "deck-yaoya"),
      card("vocab-panya", "bakery", "{パン[屋|や]}からいいにおいがします。", "There's a nice smell coming from the bakery.", "deck-bread_panya"),
      card("vocab-honya", "bookshop", "[駅|えき]の[前|まえ]に{[本屋|ほんや]}があります。", "There's a bookshop in front of the station.", "deck-tatemono_honya"),
      card("vocab-sushiya", "sushi restaurant", "[誕生日|たんじょうび]に{すし[屋|や]}へ[行|い]きました。", "We went to a sushi restaurant on my birthday.", "deck-sushiya_building"),
      card("vocab-irasshaimase", "welcome (in a shop)", "[店|みせ]の[人|ひと]が「{いらっしゃいませ}」と[言|い]いました。", "The shop assistant welcomed us in.", "deck-message_irassyaimase"),
      card("vocab-onegaishimasu", "please (when asking)", "コーヒーを{お[願|ねが]いします}。", "Coffee, please.", "calling-staff"),
      card("vocab-suupaa", "supermarket", "{スーパー}で[働|はたら]いています。", "I work at a supermarket.", "deck-job_supermarket"),
      card("vocab-fukuro", "bag", "{[袋|ふくろ]}はいりません。", "I don't need a bag.", "deck-shopping_bag_rejibukuro"),
      card("n5-takai", "high, tall; expensive", "{[高|たか]い}ところに[荷物|にもつ]があります。", "There's luggage up high.", "deck-kagu_nimotsu_orosu"),
      card("n5-yasui", "cheap", "これは{[安|やす]い}です！", "This is cheap!", "deck-nefuda_yasui"),
      card("n5-hoshii", "to want (something)", "[誕生日|たんじょうび]のプレゼントが{ほしい}です。", "I want a birthday present.", "deck-present_hoshii_woman"),
      card("n5-saifu", "wallet, purse", "{[財布|さいふ]}をかばんに[入|い]れます。", "I put my wallet in my bag.", "deck-saifu"),
      card("n5-kau", "to buy", "[野菜|やさい]とパンを{[買|か]いました}。", "I bought vegetables and bread.", "deck-shopping_shufu-png_woman"),
      card("n5-kaimono", "shopping", "[母|はは]と{[買|か]い[物|もの]}に[行|い]きます。", "I go shopping with my mother.", "deck-figure_shopping"),
      card("n5-uru", "to sell", "[店|みせ]の[人|ひと]が[包丁|ほうちょう]を{[売|う]っています}。", "The salesman is selling kitchen knives.", "deck-cooking_jitsuen_hanbai"),
      card("vocab-erabu", "to choose", "[家族|かぞく]で[料理|りょうり]を{[選|えら]びます}。", "The family choose their food together.", "deck-menu_chumon_family"),
      card("n5-narabu", "to line up, to queue", "[店|みせ]の[前|まえ]に[人|ひと]が{[並|なら]んでいます}。", "People are queuing in front of the shop.", "deck-gyouretsu"),
      card("kanji-foundation-tariru", "to be enough", "お[金|かね]が{[足|た]りません}。", "I don't have enough money.", "deck-money_kinketsu_man"),
      card("vocab-harau", "to pay", "レジでお[金|かね]を{[払|はら]います}。", "I pay at the till.", "deck-shopping_shiharai_man"),
      card("vocab-kurejittokaado", "credit card", "{クレジットカード}で[払|はら]えますか。", "Can I pay by credit card?", "deck-creditcard"),
      card("ookii", "big", "このたこ[焼|や]きは{[大|おお]きい}です。", "This takoyaki is big.", "deck-food_takoyaki_big"),
      card("chiisai", "small", "この[牛乳|ぎゅうにゅう]パックは{[小|ちい]さい}です。", "This carton of milk is small.", "deck-milk_gyunyu_pack"),
      card("n5-ookina", "big", "[空|そら]に{[大|おお]きな}[虹|にじ]が[出|で]ました。", "A big rainbow appeared in the sky.", "deck-hawaii_rainbow"),
      card("n5-chiisana", "small", "[庭|にわ]に{[小|ちい]さな}[花|はな]が[咲|さ]いています。", "Small flowers are blooming in the garden.", "deck-thumbnail_small_flower"),
      card("n5-hikui", "low; short", "このハードルは{[低|ひく]い}です。", "This hurdle is low.", "deck-hurdle_hikui_woman"),
      card("n5-nagai", "long", "とても{[長|なが]い}[車|くるま]ですね。", "What a long car.", "deck-car_limousine"),
      card("n5-mijikai", "short (length)", "{[短|みじか]い}[靴下|くつした]を[履|は]きます。", "I wear short socks.", "deck-fashion_kutsushita_short"),
      card("n5-omoi", "heavy", "このスーツケースは{[重|おも]い}です。", "This suitcase is heavy.", "deck-travel_trunk_heavy"),
      card("n5-karui", "light (weight)", "この[布団|ふとん]はとても{[軽|かる]い}です。", "This duvet is very light.", "deck-umou_buton"),
      card("vocab-erusaizu", "large size", "{[L|エル]サイズ}のシャツをください。", "A large shirt, please.", "deck-fashion_oversize_tshirt_woman", { wordSay: "エルサイズ" }),
      card("atarashii", "new", "{[新|あたら]しい}スマホを[買|か]いました。", "I bought a new smartphone.", "deck-smartphone_new"),
      card("furui", "old (things)", "このギターはとても{[古|ふる]い}です。", "This guitar is very old.", "deck-music_guitar_boroboro"),
      card("n5-iroiro", "various", "{いろいろ}なパンがあります。", "There are all sorts of bread.", "deck-pan_bread_set"),
      card("n5-joubu", "strong, sturdy; healthy", "[牛乳|ぎゅうにゅう]を[飲|の]むと[骨|ほね]が{[丈夫|じょうぶ]}になります。", "Drinking milk makes your bones strong.", "deck-body_character_hone_tsuyoi", { wordSay: "じょうぶ" }),
      card("n5-futoi", "thick, fat", "この[巻|ま]き[寿司|ずし]は{[太|ふと]い}です。", "This sushi roll is thick.", "deck-food_futomaki"),
      card("n5-hosoi", "thin, slender", "このじゃがいもは{[細|ほそ]い}です。", "This potato is thin.", "deck-vegetable_nagai_mayqueen"),
      card("n5-marui", "round", "すいかは{[丸|まる]い}です。", "Watermelons are round.", "deck-fruit_suika_kodama"),
      card("n5-usui", "thin (slices); light (colour)", "きゅうりを{[薄|うす]く}[切|き]ります。", "I slice the cucumber thinly.", "deck-cooking04_usugiri"),
      card("n5-atsui-3", "thick", "{[厚|あつ]い}お[札|さつ]の[束|たば]です。", "It's a thick wad of banknotes.", "deck-money_satsutaba_set"),
      card("n5-tate", "length; vertical", "[銀色|ぎんいろ]のコインを{たて}に[積|つ]みます。", "I stack the silver coins one on top of another.", "deck-coin_medal_tate_silver"),
      card("n5-kutsu", "shoes", "[玄関|げんかん]で{[靴|くつ]}をそろえます。", "I line up my shoes in the entrance.", "deck-kutsu_nugu_good"),
      card("n5-fuku-2", "clothes", "[古|ふる]い{[服|ふく]}を[片付|かたづ]けます。", "I sort out my old clothes.", "deck-fashion_fuku_seiri_woman"),
      card("n5-youfuku", "(Western) clothes", "{[洋服|ようふく]}の[店|みせ]で[働|はたら]いています。", "I work in a clothes shop.", "deck-job_youfuku_hanbai"),
      card("n5-shatsu", "shirt, T-shirt", "[色|いろ]が[違|ちが]う{シャツ}が[三枚|さんまい]あります。", "There are three shirts in different colours.", "deck-fashion_poloshirt_set"),
      card("n5-waishatsu", "(dress) shirt", "[白|しろ]い{ワイシャツ}を[着|き]ます。", "I wear a white shirt.", "deck-waisyatsu"),
      card("n5-seetaa", "jumper, sweater", "[冬|ふゆ]は{セーター}を[着|き]ます。", "I wear a jumper in winter.", "deck-fashion_sweater_set"),
      card("n5-kooto", "coat", "[寒|さむ]いので{コート}を[着|き]ます。", "It's cold, so I'll put on a coat.", "deck-fashion_trench_coat"),
      card("n5-uwagi", "jacket, outer layer", "スーツの[上|うえ]に{[上着|うわぎ]}を[着|き]ます。", "I wear a jacket over my suit.", "deck-job_koumuin_yakunin2"),
      card("n5-sebiro", "(men's) suit", "[父|ちち]は[毎日|まいにち]{[背広|せびろ]}を[着|き]ます。", "My father wears a suit every day.", "deck-suit_man"),
      card("n5-sukaato", "skirt", "[青|あお]い{スカート}を[買|か]いました。", "I bought a blue skirt.", "deck-cloth_skirt"),
      card("n5-zubon", "trousers", "この{ズボン}は[長|なが]いです。", "These trousers are long.", "deck-cloth_pants"),
      card("n5-kutsushita", "socks", "{[靴下|くつした]}を[二足|にそく][買|か]いました。", "I bought two pairs of socks.", "deck-cloth_kutsushita")
    ])
  });
});
