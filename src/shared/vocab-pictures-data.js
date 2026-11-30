(function exposeVocabPictures(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.VocabPictures = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabPictures() {
  "use strict";

  // Which picture each Vocab course word gets. Pure data; src/shared/pictures.js
  // turns it into a file, and returns null when the file is missing.
  //
  // Every word in vocab-course-data.js is in exactly one group:
  //   HAVE        an illustration already in the library, by its id in
  //               illustrations-data.js (files the asset review accepted).
  //   ON_DISK     a file already in the picture folder that fits, but has not
  //               passed the asset review yet, so it is not shown.
  //   WANTED      a concrete word whose picture is still to download from
  //               いらすとや. The search term is the word itself unless
  //               SEARCH gives a better one (scripts/pictures.js coverage).
  //   NO_PICTURE  needs no picture: abstract words, grammar words, numbers,
  //               time words, colours, most adjectives, and words that would
  //               share another word's picture (家 and うち).
  //
  // A picture belongs to one word only, so "picture → word" checks are never
  // ambiguous. Units 1 to 5 were mapped word by word; units 6 to 26 had a
  // lighter first pass to review when their lessons are written.

  const ids = (text) => Object.freeze(text.trim().split(/\s+/));

  const HAVE = Object.freeze({
    // Units 1 to 5
    // Unit 1 Lesson 1 shows these in its steps (unit-01.js), and they go to Anki with the cards.
    "vocab-ohayou-gozaimasu": "greeting-morning", "vocab-konnichiwa": "greeting-daytime", "vocab-konbanwa": "greeting-evening",
    "vocab-hajimemashite": "self-introduction", "vocab-yoroshiku-onegaishimasu": "yoroshiku-bow", "vocab-kochirakoso": "bowing-to-each-other",
    // Unit 1 Lessons 2 to 8: one picture each that shows the word itself (a landmark
    // for a country). Words a picture can't show faithfully (私, ～人, お～, 出身) stay text-only.
    "vocab-sumimasen": "calling-staff", "vocab-arigatou-gozaimasu": "greeting-thanks", "vocab-dewa-mata": "waving-see-you",
    "vocab-sayounara": "greeting-goodbye", "vocab-ogenkide": "message-ogenkide", "sensei": "teacher",
    "namae": "name-badge", "hito": "person-figure", "n5-donata": "knocking-woman",
    "vocab-shoukaisuru": "introducing-someone", "n5-hai": "raising-hand", "n5-iie": "head-shake-woman",
    "n5-chigau": "head-shake-man", "n5-ee": "nodding-man", "n5-doumo": "change-at-till",
    "vocab-shitsurei-shimasu": "knocking-man", "vocab-gomennasai": "apology-bow", "nihon": "japan-map",
    "vocab-amerika": "statue-of-liberty", "vocab-igirisu": "big-ben", "n5-kuni": "flags-of-the-world",
    "n5-gaikoku": "world-map", "n5-gaikokujin": "foreign-tourists", "nihongo": "studying-japanese",
    "n5-eigo": "english-class", "vocab-chuugoku": "great-wall", "vocab-kankoku": "hanbok",
    "vocab-oosutoraria": "sydney-opera-house", "vocab-suweeden": "dala-horse", "vocab-kanada": "maple-syrup",
    "vocab-doitsu": "neuschwanstein", "vocab-indo": "taj-mahal", "vocab-un": "nodding-woman",
    "vocab-gomen": "sorry-hands-together", "vocab-hisashiburi": "reunion", "vocab-aisatsu": "head-teacher-speech",
    "vocab-ojigi": "bow",
    "gakusei": "student-man", "n5-daigaku": "student-woman", "n5-kasa": "umbrella-red", "n5-neko": "cat-black",
    "n5-toshokan": "library", "n5-basu": "bus", "n5-ame": "rain", "n5-han": "clock-half-three", "jikan": "clock-three",
    "n5-neru": "sleeping", "taberu": "man-eating", "mizu": "glass-of-water",
    "vocab-onigiri": "onigiri", "kiku": "listening", "yomu": "reading", "kaku": "writing-smile", "hanasu": "speaking",
    "gakkou": "school", "ie": "house", "n5-densha": "train-blue",
    // Units 6 to 26
    "n5-ryouri": "chef", "vocab-ringo": "apple", "n5-inu": "dog-front", "n5-ki": "tree", "n5-isu": "school-chair",
    "n5-jitensha": "bicycle", "n5-gyuunyuu": "milk", "n5-soujisuru": "sweeping", "n5-yama": "mountain",
    "n5-hana": "rose", "n5-hashiru": "running",
    // Reviewed with the Kanji course pictures (2026-11-17)
    "kanji-foundation-yoji": "kanji-clock-0400", "kanji-foundation-kuji": "kanji-clock-0900"
  });

  const ON_DISK = Object.freeze({
    "n5-haru": "season_school/school_spring.png",
    "n5-natsu": "season_school/school_summer.png",
    "n5-aki": "season_school/school_fall.png",
    "n5-fuyu": "season_school/school_winter.png",
    "n5-kaimono": "shopping/figure_shopping.png",
    "n5-tsukue": "desk_chair/kagu_desk_chair.png",
    "n5-umi": "beach/beach_parasol.png",
    "n5-kyoushitsu": "classroom/scool_room_kyoushitsu.png"
  });

  const BASE_WANTED = ids(`
    n5-moshimoshi
    n5-tomodachi n5-isha vocab-toukyou vocab-kyouto
    n5-seito n5-ryuugakusei hon n5-kaban n5-shinbun n5-jisho n5-toire vocab-sakura
    n5-hanbun n5-hatachi n5-oozei
    n5-takai n5-pen n5-enpitsu n5-boorupen n5-mannenhitsu n5-nooto n5-jibiki n5-tokei n5-saifu n5-kamera
    n5-teepu vocab-keshigomu vocab-memo n5-eki vocab-kafe vocab-basutei n5-tenki n5-atsui n5-ocha n5-okane
    n5-okashi n5-gohan n5-oishii n5-kazoku n5-denwa n5-matsu n5-suwaru
    iku kaeru n5-okiru n5-yasumu n5-hairu n5-asobu n5-benkyousuru vocab-undousuru n5-kau n5-kopiisuru nomu n5-asagohan
    n5-hirugohan n5-bangohan n5-pan n5-koohii miru n5-terebi n5-ongaku n5-eiga n5-zasshi n5-rajio
    vocab-pasokon n5-kouen n5-resutoran n5-depaato n5-kissaten n5-eigakan vocab-konbini asa n5-hiru yoru
    n5-yuugata vocab-itadakimasu vocab-gochisousama-deshita vocab-ittekimasu vocab-itterasshai
    vocab-tadaima vocab-okaerinasai vocab-oyasuminasai

    n5-karendaa n5-natsuyasumi n5-tanjoubi kanji-foundation-hanami
    n5-mise n5-yaoya vocab-panya vocab-honya vocab-sushiya vocab-irasshaimase kanji-foundation-hyakuen
    kanji-foundation-sen-en kanji-foundation-ichiman-en
    n5-sanposuru n5-paatii n5-ryokou n5-supootsu vocab-sakkaa vocab-tenisu n5-oyogu vocab-sushi n5-tori
    n5-doubutsu n5-petto n5-niwa n5-ike n5-kyoudai n5-okaasan n5-heya n5-teeburu n5-beddo n5-hondana
    n5-mado n5-doa n5-to n5-kagi vocab-sumaho n5-aruku n5-ginkou n5-kippu
    n5-jugyou n5-shukudai n5-tesuto n5-sakubun kanji-foundation-koukou n5-shigoto n5-dekakeru n5-shashin
    n5-toru-2 n5-kudamono n5-koucha
    n5-tabemono n5-niku n5-gyuuniku n5-butaniku n5-toriniku n5-sakana n5-tamago n5-yasai vocab-toufu
    vocab-raamen n5-osake n5-ame-2 n5-obentou n5-karee vocab-juusu vocab-keeki n5-satou n5-shio n5-shouyu
    n5-bataa n5-kiru kanji-foundation-hi n5-osara n5-chawan n5-hashi-2 n5-supuun n5-fooku n5-naifu
    n5-koppu n5-kappu
    n5-hare n5-yuki n5-kumori n5-samui n5-hoteru vocab-biru n5-kutsu vocab-jaketto n5-atama
    n5-ryoushin n5-otouto n5-imouto n5-otousan n5-oniisan n5-oneesan n5-ojisan n5-obasan n5-ojiisan
    n5-obaasan n5-otoko n5-onna n5-otokonoko n5-onnanoko n5-kodomo n5-otona n5-keikan
    n5-akeru n5-shimeru n5-denki n5-tatsu n5-oshieru n5-tabako n5-osu n5-hiku n5-narabu n5-arau
    n5-shawaa n5-migaku n5-sekken n5-ofuro n5-puuru n5-te vocab-meeru
    n5-kuruma n5-chikatetsu n5-takushii n5-hikouki n5-noru n5-michi n5-kousaten n5-hashi n5-wataru
    n5-machi n5-mura n5-yuubinkyoku n5-kouban n5-taishikan n5-kaisha n5-shokudou n5-mon n5-kawa
    n5-sora n5-saku
    n5-megane n5-boushi n5-nekutai n5-poketto n5-botan n5-fuku-2 n5-shatsu n5-seetaa n5-kooto n5-sebiro
    n5-sukaato n5-zubon n5-kutsushita n5-kekkonsuru kanji-foundation-shachou n5-tsukareru
    n5-apaato n5-genkan n5-rouka n5-kaidan n5-erebeetaa n5-daidokoro n5-sutoobu vocab-eakon
    vocab-surippa n5-hako n5-kabin n5-hankachi n5-nimotsu n5-kami n5-chizu n5-reizouko
    vocab-tisshu-peepaa vocab-toiretto-peepaa n5-haizara n5-macchi n5-firumu n5-rajiokase
    n5-teepurekoodaa n5-rekoodo
    n5-utau n5-sentaku n5-noboru n5-tobu n5-gitaa n5-e vocab-omiyage
    n5-kaze-2 n5-byouki n5-kusuri n5-byouin n5-kaze n5-onaka
    n5-karada n5-kao n5-me n5-mimi n5-hana-2 n5-kuchi n5-ha n5-ashi
    vocab-purezento n5-tegami n5-hagaki n5-fuutou n5-kitte n5-posuto vocab-yajirushi
  `);

  // Better いらすとや search terms than the word itself.
  const SEARCH = Object.freeze({
    "n5-moshimoshi": "電話",
    "vocab-toukyou": "東京タワー", "vocab-kyouto": "金閣寺", "hon": "本",
    "n5-hanbun": "半分", "n5-hatachi": "成人式", "n5-oozei": "人混み", "n5-takai": "高層ビル",
    "n5-jibiki": "辞書 開いた", "n5-tokei": "腕時計", "n5-teepu": "セロハンテープ", "n5-tenki": "天気予報",
    "n5-atsui": "暑い", "n5-gohan": "ご飯 茶碗", "n5-oishii": "おいしい", "n5-matsu": "待ち合わせ",
    "n5-suwaru": "椅子に座る", "iku": "出かける", "kaeru": "帰宅",
    "n5-okiru": "起床", "n5-yasumu": "休憩", "n5-hairu": "部屋に入る", "n5-asobu": "遊ぶ子供",
    "n5-benkyousuru": "勉強", "vocab-undousuru": "運動", "n5-kau": "レジ", "n5-kopiisuru": "コピー機", "nomu": "飲む",
    "miru": "見る", "asa": "朝", "n5-hiru": "昼", "yoru": "夜", "n5-yuugata": "夕方",
    "vocab-okaerinasai": "おかえり", "vocab-oyasuminasai": "おやすみ",
    "n5-toru-2": "写真を撮る", "n5-kiru": "包丁", "n5-noru": "電車に乗る", "n5-wataru": "横断歩道"
  });

  const BASE_NO_PICTURE = ids(`
    vocab-douitashimashite
    n5-sou n5-hontou vocab-ie-no vocab-sou-desu-ka vocab-sou-desu-ne vocab-anou
    watashi anata n5-san vocab-boku vocab-nihonjin n5-jin vocab-okuni n5-go-2
    n5-watakushi n5-sai kore sore kyou n5-nichiyoubi n5-dare nani n5-nan doko ii n5-kirei n5-kawaii
    n5-omoshiroi suki n5-deha n5-ja n5-ano
    n5-ichi n5-ni n5-san-2 n5-shi n5-go n5-roku n5-shichi n5-hachi n5-kyuu n5-ku n5-juu n5-zero n5-rei
    n5-hyaku n5-sen n5-man n5-bangou n5-ichiban n5-hitotsu n5-futatsu n5-mittsu n5-yottsu n5-itsutsu
    n5-muttsu n5-nanatsu n5-yattsu n5-kokonotsu n5-wotoo vocab-tsu-counter vocab-nansai n5-nin n5-hitori
    n5-futari kanji-foundation-yonin n5-ikutsu kanji-foundation-me-ordinal
    n5-are n5-dore n5-kono n5-sono n5-dono n5-konna n5-ikura n5-koko n5-soko n5-asoko
    n5-kochira n5-sochira n5-achira n5-dochira n5-kocchi n5-socchi n5-acchi n5-uchi ashita n5-yasumi
    n5-o n5-genki n5-kudasai n5-demo vocab-uun-nope
    n5-ji n5-fun n5-sugi n5-gozen n5-gogo vocab-nanji kanji-foundation-ippun kanji-foundation-sanpun
    n5-jikan n5-shuukan kanji-foundation-isshuukan n5-kagetsu n5-hitotsuki n5-nen n5-ichinichi
    vocab-nichikan n5-kakaru n5-koro n5-kurai-2 n5-zutsu ima n5-mae n5-ato n5-toki n5-tsugi n5-choudo
    vocab-sakki vocab-sorosoro n5-hajime n5-hajimete n5-hajimaru vocab-saigo vocab-hajimeni n5-owaru
    kuru n5-suru n5-wakaru n5-dekiru n5-shiru n5-yuuhan n5-ban n5-mainichi n5-maiasa n5-maiban
    n5-konban n5-kesa n5-sorekara n5-suguni n5-yoku n5-kekkou

    n5-getsuyoubi n5-kayoubi n5-suiyoubi n5-mokuyoubi n5-kinyoubi n5-doyoubi vocab-nanyoubi
    vocab-shuumatsu vocab-ka-tuesday vocab-kin-friday n5-ototoi kinou n5-asatte n5-yuube n5-senshuu
    n5-konshuu n5-raishuu n5-sengetsu n5-kongetsu n5-raigetsu n5-ototoshi n5-kyonen n5-kotoshi n5-rainen
    n5-sarainen n5-gatsu n5-toshi vocab-shuu kanji-foundation-shigatsu kanji-foundation-shichigatsu
    kanji-foundation-kugatsu n5-tsuitachi n5-futsuka n5-mikka n5-yokka n5-itsuka n5-nichi vocab-nannichi
    n5-muika n5-nanoka n5-youka n5-kokonoka n5-tooka kanji-foundation-juuyokka n5-hatsuka
    n5-ya vocab-onegaishimasu n5-en n5-uru vocab-erabu kanji-foundation-tariru n5-hon n5-mai n5-satsu
    n5-dai n5-hiki n5-hai-2 n5-ko kanji-foundation-ippon kanji-foundation-sanbon n5-kai n5-kai-2 n5-do
    n5-ban-2 n5-kiro n5-kiro-2 n5-guramu n5-meetoru vocab-ichido
    n5-issho n5-au n5-saa n5-chotto n5-motsu vocab-sou-shimashou n5-tsukuru n5-itsumo n5-tokidoki
    n5-amari n5-mata n5-maishuu n5-maigetsu n5-mainen n5-itsu vocab-taitei vocab-zenzen vocab-tamani
    n5-aru n5-aru-2 n5-iru n5-ue n5-shita n5-naka n5-soto n5-mae-2 n5-ushiro n5-yoko n5-tonari n5-hidari
    n5-migi n5-chikaku n5-soba n5-mukou n5-hen n5-gawa n5-dou vocab-douyatte n5-tsukau n5-kotoba
    n5-shitsumon
    n5-mondai n5-renshuusuru vocab-repooto n5-kanji n5-hiragana n5-katakana n5-peeji n5-imi n5-bunshou
    vocab-kotae vocab-bun vocab-tadashii n5-hataraku n5-toru n5-tanoshii n5-taihen n5-hima n5-takusan
    n5-sukoshi n5-zenbu n5-dake n5-nado n5-minna n5-mono vocab-daitai n5-shikashi vocab-soshite n5-yasui
    n5-muzukashii vocab-kantan n5-shizuka n5-akarui n5-hiroi
    n5-nomimono vocab-nuru
    ookii chiisai n5-ookina n5-chiisana n5-hikui atarashii furui n5-nagai n5-mijikai n5-hayai n5-hayai-2
    n5-osoi n5-yasashii n5-tsumaranai n5-isogashii warui vocab-ureshii vocab-kakkoii vocab-kowai
    n5-atatakai n5-suzushii n5-mazui n5-amai n5-karai n5-atsui-2 n5-tsumetai n5-nurui n5-nigiyaka
    n5-yuumei n5-benri n5-taisetsu n5-rippa n5-daijoubu n5-kirai n5-daisuki n5-jouzu n5-heta n5-totemo
    n5-donna n5-ao n5-uta n5-sei
    n5-chichi n5-haha n5-ani n5-ane n5-jibun vocab-kanai n5-okusan vocab-goshujin vocab-imoutosan
    vocab-otoutosan kanji-foundation-ko kanji-foundation-yuujin n5-minasan n5-tachi n5-kata n5-katei
    n5-omawarisan
    n5-aku n5-shimaru n5-tsukeru n5-kesu n5-kieru kanji-foundation-aku n5-douzo n5-miseru n5-kasu
    n5-kariru n5-ireru n5-dasu vocab-mou-ichido n5-suu n5-iru-2 n5-haru-2 n5-naraberu vocab-dame
    n5-abiru n5-kakeru-2 n5-nyuusu n5-yobu vocab-shitsurei-shimashita
    n5-jidousha n5-oriru n5-tomaru n5-kado n5-massugu n5-magaru n5-tooi n5-chikai vocab-tooku n5-kita
    n5-minami n5-higashi n5-nishi kanji-foundation-ekimae kanji-foundation-higashiguchi
    kanji-foundation-nishiguchi kanji-foundation-minamiguchi kanji-foundation-kitaguchi n5-tatemono
    n5-iriguchi n5-deguchi n5-naku kanji-foundation-tsuchi kanji-foundation-ogawa
    n5-kiru-2 n5-haku n5-kaburu n5-kakeru n5-shimeru-2 n5-nugu n5-youfuku n5-waishatsu n5-uwagi n5-iro
    n5-aka n5-akai n5-aoi n5-kuro n5-kuroi n5-shiro n5-shiroi n5-kiiro n5-kiiroi n5-chairo n5-midori
    n5-sumu n5-tsutomeru n5-umareru n5-kurasu vocab-arubaito vocab-zutto n5-furu
    vocab-agaru n5-otearai vocab-gomen-kudasai
    vocab-omou n5-iu n5-kotaeru n5-tanomu n5-wasureru n5-oboeru n5-narau n5-komaru vocab-kangaeru
    n5-doushite n5-naze n5-mada n5-mou n5-ikaga n5-nai kanji-foundation-hitokoto vocab-a vocab-e-surprise
    vocab-ee-filler vocab-uun-hmm vocab-mochiron vocab-dakara vocab-arigatou
    n5-hiku-2 vocab-anime kanji-foundation-dokusho vocab-nanika
    n5-docchi n5-motto n5-onaji n5-hoka n5-iya n5-naru n5-dandan vocab-hou n5-tsuyoi n5-yowai n5-omoi
    n5-karui n5-sukunai
    n5-hoshii n5-garu n5-yaru n5-yukkurito vocab-yume vocab-dokoka n5-itai n5-abunai n5-shinu
    n5-hareru n5-kumoru n5-fuku kanji-foundation-ooame n5-tabun n5-hanashi n5-soushite n5-soredeha n5-aa
    n5-koe kanji-foundation-hidarite kanji-foundation-migite n5-futoi n5-hosoi n5-marui n5-usui
    n5-atsui-3 n5-tate n5-wakai n5-tokoro n5-saki
    n5-ageru vocab-kureru vocab-morau n5-watasu n5-kaesu n5-nakusu vocab-okuru
    n5-kurai n5-semai n5-kitanai n5-urusai n5-ooi
    n5-tsuku n5-deru n5-oku n5-sasu
    n5-dareka n5-iroiro n5-joubu n5-juu-2 n5-chuu vocab-kaitou-youshi vocab-mondai-youshi vocab-mondairei
    vocab-kotaekata
  `);

  // Vocabulary review additions: keep new words explicitly mapped without assigning unreviewed images.
  const WANTED = Object.freeze([...BASE_WANTED, ...[
  "vocab-kyoukasho",
  "vocab-kokuban",
  "vocab-konpyuutaa",
  "vocab-kaaten",
  "vocab-karaoke",
  "vocab-geemu",
  "vocab-saafin",
  "vocab-sukii",
  "vocab-kyanpu",
  "vocab-yakyuu",
  "vocab-piano",
  "vocab-jazu",
  "vocab-konsaato",
  "vocab-baabekyuu",
  "vocab-deeto",
  "vocab-tsuri",
  "vocab-aisukuriimu",
  "vocab-hanbaagaa",
  "vocab-pasuta",
  "vocab-tonkatsu",
  "vocab-nattou",
  "vocab-piza",
  "vocab-biiru",
  "vocab-miruku",
  "vocab-menyuu",
  "vocab-soba",
  "vocab-tomato",
  "vocab-kyabetsu",
  "vocab-kyuuri",
  "vocab-jagaimo",
  "vocab-tamanegi",
  "vocab-nasu",
  "vocab-ninjin",
  "vocab-abokado",
  "vocab-suika",
  "vocab-budou",
  "vocab-momo",
  "vocab-piinattsu",
  "vocab-ebi",
  "vocab-tenpura",
  "vocab-misoshiru",
  "vocab-teishoku",
  "vocab-okazu",
  "vocab-okonomiyaki",
  "vocab-gyuudon",
  "vocab-gyouza",
  "vocab-yakizakana",
  "vocab-ebifurai",
  "vocab-yooguruto",
  "vocab-kareeraisu",
  "vocab-uchuuhikoushi",
  "vocab-kashu",
  "vocab-sakka",
  "vocab-jaanarisuto",
  "vocab-shouboushi",
  "vocab-haiyuu",
  "vocab-joyuu",
  "vocab-daitouryou",
  "vocab-mangaka",
  "vocab-yakyuusenshu",
  "vocab-keisatsukan",
  "vocab-otto",
  "vocab-tsuma",
  "vocab-okanemochi",
  "vocab-yuumeijin",
  "vocab-suupaa",
  "vocab-tera",
  "vocab-jinja",
  "vocab-bijutsukan",
  "vocab-tokoya",
  "vocab-biyouin",
  "vocab-onsen",
  "vocab-mizuumi",
  "vocab-shingou",
  "vocab-shiminbyouin",
  "vocab-fune",
  "vocab-shinkansen",
  "vocab-tsuaa",
  "vocab-kaisatsu",
  "vocab-joushaken",
  "vocab-kyuukou",
  "vocab-tokkyuu",
  "vocab-futsuu",
  "vocab-shuuden",
  "vocab-hoomu",
  "vocab-baiten",
  "vocab-teikiken",
  "vocab-kaisuuken",
  "vocab-kippuuriba",
  "vocab-kinensha",
  "vocab-tiishatsu",
  "vocab-jiinzu",
  "vocab-pantsu",
  "vocab-tebukuro",
  "vocab-ruumumeeto",
  "vocab-hoomusutei",
  "vocab-hosutofamirii",
  "vocab-omocha",
  "vocab-shiai",
  "vocab-kabuki",
  "vocab-kadou",
  "vocab-sadou",
  "vocab-kendou",
  "vocab-sumou",
  "vocab-nou",
  "vocab-bunraku",
  "vocab-infuruenza",
  "vocab-arerugii",
  "vocab-seki",
  "vocab-nodo",
  "vocab-kega",
  "vocab-futsukayoi",
  "vocab-hoomushikku",
  "vocab-taionkei",
  "vocab-chuusha",
  "vocab-shujutsu",
  "vocab-rentogen",
  "vocab-kouseibusshitsu",
  "vocab-tenteki",
  "vocab-naikai",
  "vocab-gekai",
  "vocab-shikai",
  "vocab-gankai",
  "vocab-meisha",
  "vocab-jibikai",
  "vocab-hifukai",
  "vocab-seikeigekai",
  "vocab-sanfujinkai",
  "vocab-kami",
  "vocab-kata",
  "vocab-kubi",
  "vocab-senaka",
  "vocab-oshiri",
  "vocab-mune",
  "vocab-yubi",
  "vocab-mayuge",
  "vocab-kinpatsu",
  "vocab-kozutsumi",
  "vocab-koukuubin",
  "vocab-funabin",
  "vocab-sokutatsu",
  "vocab-kakitome",
  "vocab-madoguchi",
  "vocab-aida",
  "vocab-otokonohito",
  "vocab-onnanohito",
  "vocab-shiidii",
  "vocab-diibuidii"
]]);
  const NO_PICTURE = Object.freeze([...BASE_NO_PICTURE, ...[
  "vocab-hi-day", "vocab-shumi", "vocab-yasashii-kind", "vocab-mitsukeru", "vocab-menbaa",
  "vocab-igirisujin",
  "vocab-firipin",
  "vocab-amerikajin",
  "vocab-chuugokujin",
  "vocab-kankokujin",
  "vocab-oosutorariajin",
  "vocab-senkou",
  "vocab-kagaku",
  "vocab-keizai",
  "vocab-seiji",
  "vocab-bungaku",
  "vocab-rekishi",
  "vocab-seibutsugaku",
  "vocab-jinruigaku",
  "vocab-kokusaikankei",
  "vocab-ajiakenkyuu",
  "vocab-bijinesu",
  "vocab-daigakusei",
  "vocab-daigakuinsei",
  "vocab-koukousei",
  "vocab-nensei",
  "vocab-ichinensei",
  "vocab-kaishain",
  "vocab-kangoshi",
  "vocab-bengoshi",
  "vocab-shufu",
  "vocab-denwabangou",
  "vocab-suuji",
  "vocab-doudesuka",
  "vocab-ichiji",
  "vocab-nijihan",
  "vocab-ichijikan",
  "vocab-donogurai",
  "vocab-made",
  "vocab-go",
  "vocab-hajimeru",
  "vocab-denwasuru",
  "vocab-atode",
  "vocab-hitoride",
  "vocab-isshoni",
  "vocab-ofuronihairu",
  "vocab-shawaawoabiru",
  "vocab-tabakowosuu",
  "vocab-denwawokakeru",
  "vocab-ichigatsu-january",
  "vocab-nigatsu",
  "vocab-sangatsu",
  "vocab-gogatsu",
  "vocab-rokugatsu",
  "vocab-hachigatsu",
  "vocab-juugatsu",
  "vocab-juuichigatsu",
  "vocab-juunigatsu",
  "vocab-saraishuu",
  "vocab-saraigetsu",
  "vocab-nijuuyokka",
  "vocab-kisetsu",
  "vocab-oshougatsu",
  "vocab-matsuri",
  "vocab-kurejittokaado",
  "vocab-harau",
  "vocab-fukuro",
  "vocab-erusaizu",
  "vocab-saakuru",
  "vocab-untensuru",
  "vocab-ryourisuru",
  "vocab-sentakusuru",
  "vocab-gorogorosuru",
  "vocab-doraibu",
  "vocab-kyoumigaaru",
  "vocab-ninkigaaru",
  "vocab-shiken",
  "vocab-seiseki",
  "vocab-tango",
  "vocab-hatsuon",
  "vocab-bunpou",
  "vocab-rei",
  "vocab-shimekiri",
  "vocab-kongakki",
  "vocab-raigakki",
  "vocab-ijiwaru",
  "vocab-shinsetsu",
  "vocab-suteki",
  "vocab-sabishii",
  "vocab-nemui",
  "vocab-daikirai",
  "vocab-atamagaii",
  "vocab-segatakai",
  "vocab-segahikui",
  "vocab-iiko",
  "vocab-kare",
  "vocab-kanojo",
  "vocab-isogu",
  "vocab-tetsudau",
  "vocab-mottekuru",
  "vocab-motteiku",
  "vocab-tsuretekuru",
  "vocab-suteru",
  "vocab-tomaru",
  "vocab-yoyaku",
  "vocab-bin",
  "vocab-oufuku",
  "vocab-katamichi",
  "vocab-norikae",
  "vocab-shiteiseki",
  "vocab-jiyuuseki",
  "vocab-gakuwari",
  "vocab-senpatsu",
  "vocab-jihatsu",
  "vocab-bansen",
  "vocab-iki",
  "vocab-houmen",
  "vocab-pinku",
  "vocab-murasaki",
  "vocab-haiiro",
  "vocab-mizuiro",
  "vocab-kiniro",
  "vocab-giniro",
  "vocab-chairoi",
  "vocab-guriin",
  "vocab-guree",
  "vocab-goorudo",
  "vocab-shirubaa",
  "vocab-shirokuro",
  "vocab-kimeru",
  "vocab-kenkasuru",
  "vocab-usowotsuku",
  "vocab-jirojiromiru",
  "vocab-wakareru",
  "vocab-tokorode",
  "vocab-betsuni",
  "vocab-zehi",
  "vocab-sugoku",
  "vocab-tatoeba",
  "vocab-yokattara",
  "vocab-kekkoudesu",
  "vocab-hontoudesuka",
  "vocab-zannendesune",
  "vocab-kanpai",
  "vocab-maamaa",
  "vocab-ryokousuru",
  "vocab-ryuugakusuru",
  "vocab-odoru",
  "vocab-kau",
  "vocab-yameru",
  "vocab-saboru",
  "vocab-futoru",
  "vocab-yaseru",
  "vocab-shusshin",
  "vocab-seikatsu",
  "vocab-sekai",
  "vocab-konogoro",
  "vocab-kondo",
  "vocab-oi",
  "vocab-osokunaru",
  "vocab-netsu",
  "vocab-odaijini",
  "vocab-tsumori",
  "vocab-shourai",
  "vocab-youji",
  "vocab-tsugougawarui",
  "vocab-dekirudake",
  "vocab-mousugu",
  "vocab-kinchousuru",
  "vocab-shinpaisuru",
  "vocab-chikokusuru",
  "vocab-daiettosuru",
  "vocab-hoken",
  "vocab-kion",
  "vocab-tenkiyohou",
  "vocab-kuuki",
  "vocab-hyoujungo",
  "vocab-hougen",
  "vocab-kakko",
  "vocab-maru",
  "vocab-batsu",
  "vocab-daika",
  "vocab-ten",
  "vocab-gyoume",
  "vocab-renshuu",
  "vocab-kataiiikata",
  "vocab-kudaketaiikata",
  "vocab-teineinaiikata",
  "vocab-ohayou",
  "vocab-kazewohiku",
  "vocab-kusuriwonomu",
  "vocab-genkiganai",
  "vocab-netsugaaru",
  "vocab-sekigaderu",
  "vocab-nodogakawaku",
  "vocab-onakagasuku",
  "vocab-kaogaaoi",
  "vocab-purasu",
  "vocab-mainasu",
  "vocab-de",
  "vocab-nitsuite",
  "vocab-deshou",
  "vocab-kara",
  "vocab-node",
  "vocab-ga",
  "vocab-nanimo",
  "kanji-foundation-isshou",
  "kanji-foundation-kazan",
  "kanji-foundation-suichuu",
  "kanji-foundation-meijin",
  "kanji-foundation-kokuritsu",
  "kanji-foundation-ten",
  "kanji-foundation-jinkou"
]]);

  const GROUP = new Map();
  Object.keys(HAVE).forEach((id) => GROUP.set(id, "have"));
  Object.keys(ON_DISK).forEach((id) => GROUP.set(id, "on-disk"));
  WANTED.forEach((id) => GROUP.set(id, "wanted"));
  NO_PICTURE.forEach((id) => GROUP.set(id, "no-picture"));

  // "have", "on-disk", "wanted", "no-picture", or "" for a word not mapped.
  function statusOf(wordId) {
    return GROUP.get(wordId) || "";
  }

  // The illustration id a word shows, or "" when it has none yet.
  function illustrationFor(wordId) {
    return HAVE[wordId] || "";
  }

  return Object.freeze({ HAVE, ON_DISK, WANTED, SEARCH, NO_PICTURE, statusOf, illustrationFor });
});
