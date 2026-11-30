(function exposeVocabCourseData(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.VocabCourseData = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabCourseData() {
  "use strict";
  // 16 topic units and 136
  // lessons on one path. Every optional word (extension, extra and Beyond N5)
  // is in a unit's own lesson or a neighbouring one, so there are no optional
  // sets or collections. Greetings is split
  // in two scene lessons (Hellos and introductions; Thanks and goodbyes), the
  // only authored lessons so far; the others hold their words until written.
  // Legacy placements retain the context of existing teaching content and
  // historical IDs; they are not added to the visible course.
  const data = {
  "SCHEMA_VERSION": 2,
  "UNITS": [
    {
      "id": "vocab-meeting-people",
      "number": 1,
      "kind": "topic",
      "track": "core",
      "title": "Meeting people",
      "description": "Greetings, names, languages and first introductions.",
      "lessons": [
        {
          "id": "first-sentences-greetings",
          "title": "Hellos and introductions",
          "words": [
            "vocab-ohayou-gozaimasu",
            "vocab-konnichiwa",
            "vocab-hajimemashite",
            "vocab-yoroshiku-onegaishimasu",
            "vocab-kochirakoso",
            "vocab-konbanwa"
          ],
          "track": "core",
          "contentStatus": "authored"
        },
        {
          "id": "first-sentences-thanks-goodbyes",
          "title": "Thanks and goodbyes",
          "words": [
            "vocab-sumimasen",
            "vocab-arigatou-gozaimasu",
            "vocab-douitashimashite",
            "vocab-dewa-mata",
            "vocab-sayounara",
            "vocab-ogenkide"
          ],
          "track": "core",
          "contentStatus": "authored"
        },
        {
          "id": "vocab-meeting-people-core-02",
          "title": "Names and introductions",
          "words": [
            "watashi",
            "anata",
            "sensei",
            "gakusei",
            "n5-san",
            "vocab-boku",
            "namae",
            "hito",
            "n5-donata",
            "n5-watakushi",
            "n5-jibun",
            "vocab-shoukaisuru"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-meeting-people-core-03",
          "title": "Polite first replies",
          "words": [
            "n5-hai",
            "n5-iie",
            "n5-sou",
            "n5-chigau",
            "n5-doumo",
            "vocab-ie-no",
            "vocab-shitsurei-shimasu",
            "vocab-shitsurei-shimashita",
            "n5-o",
            "n5-ee",
            "vocab-gomennasai"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-meeting-people-core-04",
          "title": "Countries and where you are from",
          "words": [
            "nihon",
            "n5-kuni",
            "n5-gaikoku",
            "n5-gaikokujin",
            "vocab-amerika",
            "vocab-okuni",
            "vocab-igirisu",
            "vocab-shusshin"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-meeting-people-core-05",
          "title": "Languages and nationalities",
          "words": [
            "nihongo",
            "n5-go-2",
            "n5-eigo",
            "vocab-nihonjin",
            "n5-jin",
            "vocab-igirisujin",
            "vocab-amerikajin"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-meeting-people-more-countries-and-nationalities",
          "title": "More countries and nationalities",
          "words": [
            "vocab-chuugoku",
            "vocab-kankoku",
            "vocab-oosutoraria",
            "vocab-suweeden",
            "vocab-firipin",
            "vocab-chuugokujin",
            "vocab-kankokujin",
            "vocab-oosutorariajin",
            "vocab-kanada",
            "vocab-doitsu",
            "vocab-indo"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-meeting-people-core-06",
          "title": "Casual greetings and replies",
          "words": [
            "vocab-un",
            "vocab-uun-nope",
            "vocab-ohayou",
            "vocab-gomen",
            "vocab-arigatou",
            "n5-ja",
            "n5-aa",
            "vocab-hisashiburi",
            "vocab-aisatsu",
            "vocab-ojigi"
          ],
          "track": "core",
          "contentStatus": "planned"
        }
      ],
      "optionalLessons": [],
      "sections": []
    },
    {
      "id": "vocab-in-the-classroom",
      "number": 2,
      "kind": "topic",
      "track": "core",
      "title": "In the classroom",
      "description": "Objects, classroom language and asking for help.",
      "lessons": [
        {
          "id": "vocab-in-the-classroom-core-01",
          "title": "Classroom places and objects",
          "words": [
            "n5-kyoushitsu",
            "n5-kurasu",
            "hon",
            "n5-kaban",
            "n5-shinbun",
            "n5-jisho",
            "n5-jibiki",
            "n5-kami"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-in-the-classroom-core-02",
          "title": "Writing tools",
          "words": [
            "n5-pen",
            "n5-enpitsu",
            "n5-boorupen",
            "n5-mannenhitsu",
            "n5-nooto",
            "vocab-keshigomu",
            "vocab-memo"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-in-the-classroom-core-03",
          "title": "Pointing at things",
          "words": [
            "kore",
            "sore",
            "n5-are",
            "n5-dore",
            "n5-kono",
            "n5-sono",
            "n5-ano",
            "n5-dono",
            "n5-konna",
            "nani"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-in-the-classroom-core-04",
          "title": "Questions and classroom requests",
          "words": [
            "n5-dare",
            "n5-nan",
            "doko",
            "n5-kudasai",
            "n5-matsu",
            "n5-suwaru",
            "n5-douzo",
            "n5-tatsu",
            "n5-miseru",
            "n5-shitsumon",
            "n5-watasu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-in-the-classroom-core-05",
          "title": "Asking for help and borrowing",
          "words": [
            "n5-oshieru",
            "n5-kasu",
            "n5-kariru",
            "vocab-mou-ichido",
            "n5-kopiisuru",
            "n5-kotoba",
            "n5-imi",
            "n5-peeji",
            "n5-kaesu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-in-the-classroom-core-06",
          "title": "Writing and answers",
          "words": [
            "n5-kanji",
            "n5-hiragana",
            "n5-katakana",
            "n5-bunshou",
            "vocab-bun",
            "vocab-kotae",
            "vocab-hyoujungo",
            "vocab-hougen",
            "vocab-kataiiikata",
            "vocab-kudaketaiikata",
            "vocab-teineinaiikata"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-in-the-classroom-core-07",
          "title": "Following practice instructions",
          "words": [
            "vocab-tadashii",
            "vocab-kaitou-youshi",
            "vocab-mondai-youshi",
            "vocab-mondairei",
            "vocab-kotaekata",
            "vocab-yajirushi",
            "vocab-renshuu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-in-the-classroom-more-classroom-things-and-markings",
          "title": "More classroom things and markings",
          "words": [
            "vocab-kokuban",
            "vocab-konpyuutaa",
            "vocab-kyoukasho",
            "vocab-kakko",
            "vocab-maru",
            "vocab-batsu",
            "vocab-daika",
            "vocab-ten",
            "vocab-gyoume"
          ],
          "track": "core",
          "contentStatus": "planned"
        }
      ],
      "optionalLessons": [],
      "sections": []
    },
    {
      "id": "vocab-numbers-and-money",
      "number": 3,
      "kind": "topic",
      "track": "core",
      "title": "Numbers and money",
      "description": "Numbers, ages, quantities, basic counters and money.",
      "lessons": [
        {
          "id": "vocab-numbers-and-money-core-01",
          "title": "Numbers one to ten",
          "words": [
            "n5-ichi",
            "n5-ni",
            "n5-san-2",
            "n5-shi",
            "n5-go",
            "n5-roku",
            "n5-shichi",
            "n5-hachi",
            "n5-kyuu",
            "n5-ku",
            "n5-juu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-numbers-and-money-core-02",
          "title": "Zero and larger numbers",
          "words": [
            "n5-zero",
            "n5-rei",
            "n5-hyaku",
            "n5-sen",
            "n5-man",
            "n5-bangou",
            "kanji-foundation-me-ordinal",
            "vocab-suuji",
            "vocab-purasu",
            "vocab-mainasu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-numbers-and-money-core-03",
          "title": "Age and counting people",
          "words": [
            "n5-sai",
            "vocab-nansai",
            "n5-hatachi",
            "n5-nin",
            "n5-hitori",
            "n5-futari",
            "kanji-foundation-yonin",
            "n5-ikutsu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-numbers-and-money-core-04",
          "title": "Counting everyday things",
          "words": [
            "n5-hitotsu",
            "n5-futatsu",
            "n5-mittsu",
            "n5-yottsu",
            "n5-itsutsu",
            "n5-muttsu",
            "n5-nanatsu",
            "n5-yattsu",
            "n5-kokonotsu",
            "n5-wotoo",
            "vocab-tsu-counter"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-numbers-and-money-core-05",
          "title": "Object counters and readings",
          "words": [
            "n5-hon",
            "n5-mai",
            "n5-satsu",
            "n5-dai",
            "n5-hiki",
            "n5-hai-2",
            "n5-ko",
            "kanji-foundation-ippon",
            "kanji-foundation-sanbon"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-numbers-and-money-core-06",
          "title": "Counters and measurements",
          "words": [
            "n5-kai",
            "n5-kai-2",
            "n5-do",
            "n5-ban-2",
            "n5-kiro",
            "n5-kiro-2",
            "n5-guramu",
            "n5-meetoru",
            "vocab-ichido"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-numbers-and-money-core-07",
          "title": "Amounts and quantities",
          "words": [
            "n5-zutsu",
            "n5-takusan",
            "n5-sukoshi",
            "n5-zenbu",
            "n5-dake",
            "vocab-daitai",
            "n5-sukunai",
            "n5-hanbun"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-numbers-and-money-core-08",
          "title": "Numbers and money amounts",
          "words": [
            "n5-okane",
            "n5-en",
            "kanji-foundation-hyakuen",
            "kanji-foundation-sen-en",
            "kanji-foundation-ichiman-en",
            "n5-ikura"
          ],
          "track": "core",
          "contentStatus": "planned"
        }
      ],
      "optionalLessons": [],
      "sections": []
    },
    {
      "id": "vocab-time-and-schedules",
      "number": 4,
      "kind": "topic",
      "track": "core",
      "title": "Time and schedules",
      "description": "Times of day, clock times, durations, weekdays and dates.",
      "lessons": [
        {
          "id": "vocab-time-and-schedules-core-01",
          "title": "Times of day",
          "words": [
            "asa",
            "n5-hiru",
            "n5-ban",
            "yoru",
            "n5-yuugata",
            "n5-konban",
            "n5-kesa"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-time-and-schedules-core-02",
          "title": "Reading the clock",
          "words": [
            "n5-tokei",
            "n5-ji",
            "n5-fun",
            "n5-han",
            "n5-gozen",
            "n5-gogo",
            "vocab-nanji",
            "kanji-foundation-yoji",
            "kanji-foundation-kuji"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-time-and-schedules-core-03",
          "title": "Clock examples and time questions",
          "words": [
            "kanji-foundation-ippun",
            "kanji-foundation-sanpun",
            "vocab-ichiji",
            "vocab-nijihan",
            "vocab-ichijikan",
            "vocab-donogurai",
            "vocab-made",
            "jikan"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-time-and-schedules-core-04",
          "title": "Hours, days and longer durations",
          "words": [
            "n5-jikan",
            "n5-shuukan",
            "kanji-foundation-isshuukan",
            "n5-kagetsu",
            "n5-hitotsuki",
            "n5-nen",
            "n5-ichinichi",
            "vocab-nichikan"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-time-and-schedules-core-05",
          "title": "Time periods and approximations",
          "words": [
            "n5-kakaru",
            "n5-koro",
            "n5-kurai-2",
            "n5-juu-2",
            "n5-chuu",
            "n5-toki",
            "n5-sugi",
            "n5-choudo"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-time-and-schedules-core-06",
          "title": "Now, before and after",
          "words": [
            "ima",
            "n5-ato",
            "n5-tsugi",
            "n5-mada",
            "n5-mou",
            "n5-hayai",
            "n5-mae"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-time-and-schedules-core-07",
          "title": "Days of the week",
          "words": [
            "n5-nichiyoubi",
            "n5-getsuyoubi",
            "n5-kayoubi",
            "n5-suiyoubi",
            "n5-mokuyoubi",
            "n5-kinyoubi",
            "n5-doyoubi",
            "vocab-nanyoubi"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-time-and-schedules-core-08",
          "title": "Calendars, weekends and days off",
          "words": [
            "vocab-shuumatsu",
            "n5-karendaa",
            "vocab-ka-tuesday",
            "vocab-kin-friday",
            "kyou",
            "ashita",
            "n5-yasumi",
            "n5-natsuyasumi"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-time-and-schedules-core-09",
          "title": "Yesterday, this week and next week",
          "words": [
            "n5-ototoi",
            "kinou",
            "n5-asatte",
            "n5-yuube",
            "n5-senshuu",
            "n5-konshuu",
            "n5-raishuu",
            "n5-sengetsu",
            "n5-kongetsu",
            "n5-raigetsu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-time-and-schedules-soon-lately-and-the-week-after-next",
          "title": "Soon, lately and the week after next",
          "words": [
            "vocab-sakki",
            "vocab-sorosoro",
            "vocab-mousugu",
            "vocab-kondo",
            "vocab-go",
            "vocab-zutto",
            "vocab-konogoro",
            "vocab-osokunaru",
            "vocab-saraishuu",
            "vocab-saraigetsu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-time-and-schedules-core-10",
          "title": "Repeating schedules and years",
          "words": [
            "n5-maishuu",
            "n5-maigetsu",
            "n5-mainen",
            "n5-itsu",
            "n5-ototoshi",
            "n5-kyonen",
            "n5-kotoshi",
            "n5-rainen",
            "n5-sarainen",
            "n5-toshi",
            "vocab-shuu",
            "n5-gatsu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-time-and-schedules-core-11",
          "title": "Months of the year",
          "words": [
            "vocab-ichigatsu-january",
            "vocab-nigatsu",
            "vocab-sangatsu",
            "kanji-foundation-shigatsu",
            "vocab-gogatsu",
            "vocab-rokugatsu",
            "kanji-foundation-shichigatsu",
            "vocab-hachigatsu",
            "kanji-foundation-kugatsu",
            "vocab-juugatsu",
            "vocab-juuichigatsu",
            "vocab-juunigatsu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-time-and-schedules-core-12",
          "title": "Dates at the start of the month",
          "words": [
            "n5-tsuitachi",
            "n5-futsuka",
            "n5-mikka",
            "n5-yokka",
            "n5-itsuka",
            "n5-nichi",
            "vocab-nannichi",
            "vocab-hi-day"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-time-and-schedules-core-13",
          "title": "More dates and special days",
          "words": [
            "n5-muika",
            "n5-nanoka",
            "n5-youka",
            "n5-kokonoka",
            "n5-tooka",
            "kanji-foundation-juuyokka",
            "n5-hatsuka",
            "vocab-nijuuyokka",
            "n5-tanjoubi"
          ],
          "track": "core",
          "contentStatus": "planned"
        }
      ],
      "optionalLessons": [],
      "sections": [
        {
          "title": "Part A: Everyday time",
          "lessons": [
            1,
            2,
            3,
            4,
            5,
            6
          ]
        },
        {
          "title": "Part B: Calendars and dates",
          "lessons": [
            7,
            8,
            9,
            10,
            11,
            12,
            13
          ]
        }
      ]
    },
    {
      "id": "vocab-people-and-family",
      "number": 5,
      "kind": "topic",
      "track": "core",
      "title": "People and family",
      "description": "Family, relationships and describing people.",
      "lessons": [
        {
          "id": "vocab-people-and-family-core-01",
          "title": "Adults, children and friends",
          "words": [
            "n5-tomodachi",
            "vocab-otokonohito",
            "vocab-onnanohito",
            "n5-otoko",
            "n5-onna",
            "n5-otokonoko",
            "n5-onnanoko",
            "n5-kodomo",
            "n5-otona"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-people-and-family-core-02",
          "title": "People and groups",
          "words": [
            "n5-oozei",
            "n5-minna",
            "n5-minasan",
            "n5-tachi",
            "n5-kata",
            "n5-katei"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-people-and-family-core-03",
          "title": "Talking about my family",
          "words": [
            "n5-kazoku",
            "n5-kyoudai",
            "n5-okaasan",
            "n5-ryoushin",
            "n5-chichi",
            "n5-haha",
            "n5-ani",
            "n5-ane",
            "n5-otouto",
            "n5-imouto",
            "n5-taisetsu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-people-and-family-core-04",
          "title": "Talking about someone else’s family",
          "words": [
            "n5-otousan",
            "n5-oniisan",
            "n5-oneesan",
            "n5-okusan",
            "n5-ojisan",
            "n5-obasan",
            "n5-ojiisan",
            "n5-obaasan",
            "vocab-imoutosan",
            "vocab-otoutosan"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-people-and-family-partners-friends-and-members",
          "title": "Partners, friends and members",
          "words": [
            "vocab-kanai",
            "vocab-goshujin",
            "vocab-otto",
            "vocab-tsuma",
            "vocab-kare",
            "vocab-kanojo",
            "vocab-shufu",
            "kanji-foundation-yuujin",
            "kanji-foundation-ko",
            "vocab-menbaa"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-people-and-family-core-05",
          "title": "Describing people and life events",
          "words": [
            "n5-kekkonsuru",
            "n5-umareru",
            "ii",
            "n5-kirei",
            "n5-kawaii",
            "n5-sei",
            "n5-wakai",
            "vocab-atamagaii",
            "vocab-segatakai",
            "vocab-segahikui",
            "n5-rippa"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-people-and-family-character-looks-and-life",
          "title": "Character, looks and life",
          "words": [
            "vocab-shinsetsu",
            "vocab-yasashii-kind",
            "vocab-kakkoii",
            "vocab-iiko",
            "vocab-ijiwaru",
            "vocab-kinpatsu",
            "vocab-oi",
            "kanji-foundation-isshou",
            "kanji-foundation-jinkou",
            "vocab-yuumeijin",
            "vocab-okanemochi"
          ],
          "track": "core",
          "contentStatus": "planned"
        }
      ],
      "optionalLessons": [],
      "sections": []
    },
    {
      "id": "vocab-at-home",
      "number": 6,
      "kind": "topic",
      "track": "core",
      "title": "At home",
      "description": "Rooms, furniture, positions and household objects.",
      "lessons": [
        {
          "id": "vocab-at-home-core-01",
          "title": "Homes, rooms and entrances",
          "words": [
            "n5-uchi",
            "ie",
            "n5-sumu",
            "n5-apaato",
            "n5-heya",
            "n5-genkan",
            "n5-rouka",
            "n5-kaidan",
            "n5-erebeetaa"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-at-home-core-02",
          "title": "Furniture, doors and windows",
          "words": [
            "n5-isu",
            "n5-tsukue",
            "n5-teeburu",
            "n5-beddo",
            "n5-hondana",
            "n5-mado",
            "n5-doa",
            "n5-to",
            "n5-kagi",
            "vocab-kaaten",
            "vocab-aida"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-at-home-core-03",
          "title": "Household places and equipment",
          "words": [
            "n5-daidokoro",
            "n5-toire",
            "n5-otearai",
            "n5-sutoobu",
            "vocab-eakon",
            "vocab-surippa",
            "n5-reizouko",
            "n5-hako",
            "n5-kabin"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-at-home-core-04",
          "title": "What is there and where it is",
          "words": [
            "n5-aru",
            "n5-aru-2",
            "n5-iru",
            "n5-nai",
            "n5-ue",
            "n5-shita",
            "n5-naka",
            "n5-soto",
            "n5-mae-2",
            "n5-ushiro",
            "n5-yoko",
            "n5-tonari"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-at-home-core-05",
          "title": "Using and arranging things",
          "words": [
            "n5-tsukau",
            "n5-toru",
            "n5-ireru",
            "n5-dasu",
            "n5-haru-2",
            "n5-osu",
            "n5-hiku",
            "n5-naraberu",
            "n5-nakusu",
            "n5-oku",
            "vocab-mitsukeru",
            "vocab-dame"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-at-home-core-06",
          "title": "Opening, closing and switching things",
          "words": [
            "n5-akeru",
            "n5-shimeru",
            "n5-aku",
            "n5-shimaru",
            "n5-tsukeru",
            "n5-kesu",
            "n5-kieru",
            "n5-denki",
            "kanji-foundation-aku"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-at-home-core-07",
          "title": "Coming home and visiting",
          "words": [
            "vocab-agaru",
            "vocab-gomen-kudasai",
            "vocab-ittekimasu",
            "vocab-itterasshai",
            "vocab-tadaima",
            "vocab-okaerinasai"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-at-home-core-08",
          "title": "Everyday and older household objects",
          "words": [
            "n5-mono",
            "vocab-tisshu-peepaa",
            "vocab-toiretto-peepaa",
            "n5-haizara",
            "n5-macchi",
            "n5-terebi",
            "n5-rajio",
            "n5-rajiokase",
            "n5-teepurekoodaa",
            "n5-rekoodo"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-at-home-living-with-others-and-more-things-at-home",
          "title": "Living with others and more things at home",
          "words": [
            "vocab-ruumumeeto",
            "vocab-hoomusutei",
            "vocab-hosutofamirii",
            "vocab-shiidii",
            "vocab-diibuidii",
            "vocab-omocha"
          ],
          "track": "core",
          "contentStatus": "planned"
        }
      ],
      "optionalLessons": [],
      "sections": []
    },
    {
      "id": "vocab-my-daily-routine",
      "number": 7,
      "kind": "topic",
      "track": "core",
      "title": "My daily routine",
      "description": "Getting up, personal care, chores and everyday habits.",
      "lessons": [
        {
          "id": "vocab-my-daily-routine-core-01",
          "title": "Getting up and resting",
          "words": [
            "n5-okiru",
            "n5-neru",
            "n5-yasumu",
            "n5-suru",
            "n5-yaru",
            "vocab-oyasuminasai",
            "n5-maiasa",
            "n5-maiban"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-my-daily-routine-core-02",
          "title": "Washing and personal care",
          "words": [
            "n5-arau",
            "n5-shawaa",
            "n5-abiru",
            "n5-migaku",
            "n5-sekken",
            "n5-ofuro",
            "n5-hankachi",
            "vocab-ofuronihairu",
            "vocab-shawaawoabiru",
            "n5-mainichi"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-my-daily-routine-core-03",
          "title": "Chores and the order of your day",
          "words": [
            "vocab-sentakusuru",
            "n5-soujisuru",
            "n5-sentaku",
            "n5-sorekara",
            "n5-suguni",
            "n5-yoku",
            "vocab-atode",
            "n5-yukkurito"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-my-daily-routine-core-04",
          "title": "Habits and how often",
          "words": [
            "n5-itsumo",
            "n5-tokidoki",
            "n5-amari",
            "n5-mata",
            "vocab-taitei",
            "vocab-tabakowosuu",
            "n5-tabako",
            "n5-suu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-my-daily-routine-helping-out-everyday-life-and-how-often",
          "title": "Helping out, everyday life and how often",
          "words": [
            "vocab-zenzen",
            "vocab-tamani",
            "vocab-suteru",
            "vocab-seikatsu",
            "vocab-tetsudau",
            "vocab-nemui"
          ],
          "track": "core",
          "contentStatus": "planned"
        }
      ],
      "optionalLessons": [],
      "sections": []
    },
    {
      "id": "vocab-food-and-drinks",
      "number": 8,
      "kind": "topic",
      "track": "core",
      "title": "Food and drinks",
      "description": "Meals, drinks, tastes, cooking and eating out.",
      "lessons": [
        {
          "id": "vocab-food-and-drinks-core-01",
          "title": "Eating and everyday meals",
          "words": [
            "taberu",
            "nomu",
            "n5-asagohan",
            "n5-hirugohan",
            "n5-bangohan",
            "n5-yuuhan",
            "n5-gohan",
            "n5-pan",
            "vocab-onigiri",
            "n5-obentou"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-food-and-drinks-core-02",
          "title": "Everyday drinks",
          "words": [
            "mizu",
            "n5-ocha",
            "n5-koohii",
            "n5-koucha",
            "n5-nomimono",
            "n5-gyuunyuu",
            "n5-osake",
            "vocab-juusu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-food-and-drinks-core-03",
          "title": "Everyday foods",
          "words": [
            "n5-tabemono",
            "n5-niku",
            "n5-gyuuniku",
            "n5-butaniku",
            "n5-toriniku",
            "n5-sakana",
            "n5-tamago",
            "n5-yasai",
            "n5-kudamono",
            "vocab-ringo"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-food-and-drinks-fruit-and-vegetables",
          "title": "Fruit and vegetables",
          "words": [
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
            "vocab-piinattsu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-food-and-drinks-core-04",
          "title": "Dishes, treats and eating out",
          "words": [
            "vocab-sushi",
            "vocab-toufu",
            "vocab-raamen",
            "n5-karee",
            "vocab-tenpura",
            "n5-okashi",
            "n5-ame-2",
            "vocab-keeki",
            "vocab-kafe",
            "n5-resutoran",
            "n5-kissaten",
            "n5-shokudou"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-food-and-drinks-more-dishes-and-drinks",
          "title": "More dishes and drinks",
          "words": [
            "vocab-aisukuriimu",
            "vocab-hanbaagaa",
            "vocab-biiru",
            "vocab-menyuu",
            "vocab-pasuta",
            "vocab-tonkatsu",
            "vocab-nattou",
            "vocab-piza",
            "vocab-miruku",
            "vocab-soba"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-food-and-drinks-japanese-dishes-and-set-meals",
          "title": "Japanese dishes and set meals",
          "words": [
            "vocab-ebi",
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
            "kanji-foundation-hi"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-food-and-drinks-core-05",
          "title": "Tastes and food temperatures",
          "words": [
            "n5-oishii",
            "n5-mazui",
            "n5-amai",
            "n5-karai",
            "n5-atsui-2",
            "n5-tsumetai",
            "n5-nurui"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-food-and-drinks-core-06",
          "title": "Cooking and seasoning",
          "words": [
            "n5-ryouri",
            "n5-tsukuru",
            "vocab-ryourisuru",
            "n5-satou",
            "n5-shio",
            "n5-shouyu",
            "n5-bataa",
            "n5-kiru",
            "vocab-nuru"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-food-and-drinks-core-07",
          "title": "At the table",
          "words": [
            "vocab-itadakimasu",
            "vocab-gochisousama-deshita",
            "n5-osara",
            "n5-chawan",
            "n5-hashi-2",
            "n5-supuun",
            "n5-fooku",
            "n5-naifu",
            "n5-koppu",
            "n5-kappu"
          ],
          "track": "core",
          "contentStatus": "planned"
        }
      ],
      "optionalLessons": [],
      "sections": []
    },
    {
      "id": "vocab-shopping-and-clothes",
      "number": 9,
      "kind": "topic",
      "track": "core",
      "title": "Shopping and clothes",
      "description": "Shops, buying, clothing, colours and describing items.",
      "lessons": [
        {
          "id": "vocab-shopping-and-clothes-core-01",
          "title": "Shops and shop phrases",
          "words": [
            "n5-depaato",
            "vocab-konbini",
            "n5-mise",
            "n5-ya",
            "n5-yaoya",
            "vocab-panya",
            "vocab-honya",
            "vocab-sushiya",
            "vocab-irasshaimase",
            "vocab-onegaishimasu",
            "vocab-suupaa",
            "vocab-fukuro"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-shopping-and-clothes-core-02",
          "title": "Choosing and buying",
          "words": [
            "n5-takai",
            "n5-yasui",
            "n5-hoshii",
            "n5-saifu",
            "n5-kau",
            "n5-kaimono",
            "n5-uru",
            "vocab-erabu",
            "n5-narabu",
            "kanji-foundation-tariru",
            "vocab-harau",
            "vocab-kurejittokaado"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-shopping-and-clothes-core-03",
          "title": "Size, length and weight",
          "words": [
            "ookii",
            "chiisai",
            "n5-ookina",
            "n5-chiisana",
            "n5-hikui",
            "n5-nagai",
            "n5-mijikai",
            "n5-omoi",
            "n5-karui",
            "vocab-erusaizu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-shopping-and-clothes-core-04",
          "title": "Condition, shape and thickness",
          "words": [
            "atarashii",
            "furui",
            "n5-iroiro",
            "n5-joubu",
            "n5-futoi",
            "n5-hosoi",
            "n5-marui",
            "n5-usui",
            "n5-atsui-3",
            "n5-tate"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-shopping-and-clothes-core-05",
          "title": "Clothes and footwear",
          "words": [
            "n5-kutsu",
            "n5-fuku-2",
            "n5-youfuku",
            "n5-shatsu",
            "n5-waishatsu",
            "n5-seetaa",
            "n5-kooto",
            "n5-uwagi",
            "n5-sebiro",
            "n5-sukaato",
            "n5-zubon",
            "n5-kutsushita"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-shopping-and-clothes-core-06",
          "title": "Wearing clothes and accessories",
          "words": [
            "n5-kiru-2",
            "n5-haku",
            "n5-kaburu",
            "n5-kakeru",
            "n5-shimeru-2",
            "n5-nugu",
            "n5-megane",
            "n5-boushi",
            "n5-nekutai",
            "n5-poketto",
            "n5-botan"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-shopping-and-clothes-core-07",
          "title": "Colours: blue, red and black",
          "words": [
            "n5-iro",
            "n5-ao",
            "n5-aoi",
            "n5-aka",
            "n5-akai",
            "n5-kuro",
            "n5-kuroi"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-shopping-and-clothes-core-08",
          "title": "Colours: white, yellow, brown and green",
          "words": [
            "n5-shiro",
            "n5-shiroi",
            "n5-kiiro",
            "n5-kiiroi",
            "n5-chairo",
            "n5-midori"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-shopping-and-clothes-more-clothes-and-colours",
          "title": "More clothes and colours",
          "words": [
            "vocab-tebukuro",
            "vocab-jaketto",
            "vocab-tiishatsu",
            "vocab-jiinzu",
            "vocab-pantsu",
            "vocab-murasaki",
            "vocab-chairoi",
            "vocab-pinku"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-shopping-and-clothes-more-colours",
          "title": "More colours",
          "words": [
            "vocab-haiiro",
            "vocab-mizuiro",
            "vocab-kiniro",
            "vocab-giniro",
            "vocab-guriin",
            "vocab-guree",
            "vocab-goorudo",
            "vocab-shirubaa",
            "vocab-shirokuro"
          ],
          "track": "core",
          "contentStatus": "planned"
        }
      ],
      "optionalLessons": [],
      "sections": [
        {
          "title": "Part A: Shopping and describing items",
          "lessons": [
            1,
            2,
            3,
            4
          ]
        },
        {
          "title": "Part B: Clothes and colours",
          "lessons": [
            5,
            6,
            7,
            8
          ]
        }
      ]
    },
    {
      "id": "vocab-around-town",
      "number": 10,
      "kind": "topic",
      "track": "core",
      "title": "Around town",
      "description": "Public places, buildings, locations and directions.",
      "lessons": [
        {
          "id": "vocab-around-town-core-01",
          "title": "Places to visit",
          "words": [
            "vocab-toukyou",
            "vocab-kyouto",
            "n5-toshokan",
            "n5-kouen",
            "n5-eigakan",
            "n5-ginkou",
            "vocab-biru",
            "n5-machi",
            "vocab-tera",
            "vocab-jinja",
            "vocab-bijutsukan"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-around-town-core-02",
          "title": "Buildings and public services",
          "words": [
            "n5-mura",
            "n5-tatemono",
            "n5-yuubinkyoku",
            "n5-kouban",
            "n5-taishikan",
            "n5-mon",
            "n5-iriguchi",
            "n5-deguchi",
            "vocab-tokoya",
            "vocab-biyouin"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-around-town-core-03",
          "title": "Here, there and which way",
          "words": [
            "n5-koko",
            "n5-soko",
            "n5-asoko",
            "n5-kochira",
            "n5-sochira",
            "n5-achira",
            "n5-dochira",
            "n5-kocchi",
            "n5-socchi",
            "n5-acchi"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-around-town-core-04",
          "title": "Nearby places and positions",
          "words": [
            "n5-hidari",
            "n5-migi",
            "n5-chikaku",
            "n5-soba",
            "n5-mukou",
            "n5-hen",
            "n5-gawa",
            "n5-tokoro",
            "n5-saki"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-around-town-core-05",
          "title": "Finding your way",
          "words": [
            "n5-michi",
            "n5-kado",
            "n5-kousaten",
            "n5-hashi",
            "n5-massugu",
            "n5-magaru",
            "n5-wataru"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-around-town-core-06",
          "title": "Distance and compass directions",
          "words": [
            "n5-tooi",
            "n5-chikai",
            "vocab-tooku",
            "n5-kita",
            "n5-minami",
            "n5-higashi",
            "n5-nishi",
            "kanji-foundation-ekimae",
            "kanji-foundation-higashiguchi",
            "kanji-foundation-nishiguchi",
            "kanji-foundation-minamiguchi",
            "kanji-foundation-kitaguchi"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-around-town-core-07",
          "title": "Describing places",
          "words": [
            "n5-shizuka",
            "n5-akarui",
            "n5-hiroi",
            "n5-nigiyaka",
            "n5-yuumei",
            "n5-benri",
            "n5-kurai",
            "n5-semai",
            "n5-kitanai",
            "n5-urusai",
            "n5-ooi"
          ],
          "track": "core",
          "contentStatus": "planned"
        }
      ],
      "optionalLessons": [],
      "sections": []
    },
    {
      "id": "vocab-getting-around",
      "number": 11,
      "kind": "topic",
      "track": "core",
      "title": "Getting around",
      "description": "Transport, movement, travel essentials and destinations.",
      "lessons": [
        {
          "id": "vocab-getting-around-core-01",
          "title": "Vehicles and stations",
          "words": [
            "n5-densha",
            "n5-kuruma",
            "n5-chikatetsu",
            "n5-jidousha",
            "n5-takushii",
            "n5-hikouki",
            "n5-basu",
            "n5-jitensha",
            "n5-eki"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-getting-around-at-the-station",
          "title": "At the station",
          "words": [
            "vocab-kaisatsu",
            "vocab-joushaken",
            "vocab-jiyuuseki",
            "vocab-kyuukou",
            "vocab-tokkyuu",
            "vocab-futsuu",
            "vocab-shuuden",
            "vocab-hoomu",
            "vocab-baiten",
            "vocab-teikiken"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-getting-around-train-departures-and-tickets",
          "title": "Train departures and tickets",
          "words": [
            "vocab-kaisuuken",
            "vocab-kinensha",
            "vocab-senpatsu",
            "vocab-jihatsu",
            "vocab-bansen",
            "vocab-iki",
            "vocab-houmen",
            "vocab-kippuuriba"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-getting-around-core-02",
          "title": "Going, riding and arriving",
          "words": [
            "n5-noru",
            "n5-oriru",
            "n5-tomaru",
            "iku",
            "kuru",
            "kaeru",
            "n5-hairu",
            "n5-deru",
            "n5-tsuku",
            "vocab-untensuru",
            "vocab-doraibu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-getting-around-core-03",
          "title": "Ways of travelling and road safety",
          "words": [
            "n5-dou",
            "vocab-douyatte",
            "n5-aruku",
            "vocab-de",
            "n5-kippu",
            "vocab-basutei",
            "n5-hayai-2",
            "n5-osoi",
            "n5-abunai",
            "vocab-shingou",
            "vocab-isogu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-getting-around-core-04",
          "title": "Trips, bags and bringing things",
          "words": [
            "n5-ryokou",
            "n5-motsu",
            "n5-sasu",
            "vocab-mottekuru",
            "vocab-motteiku",
            "vocab-ryokousuru",
            "n5-kasa",
            "n5-hoteru",
            "n5-nimotsu",
            "n5-chizu",
            "vocab-dokoka"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-getting-around-trains-ships-and-journeys",
          "title": "Trains, ships and journeys",
          "words": [
            "vocab-shinkansen",
            "vocab-fune",
            "vocab-tsuaa",
            "vocab-bin",
            "vocab-oufuku",
            "vocab-katamichi",
            "vocab-norikae"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-getting-around-trips-and-stays",
          "title": "Trips and stays",
          "words": [
            "vocab-yoyaku",
            "vocab-shiteiseki",
            "vocab-gakuwari",
            "vocab-onsen",
            "vocab-tomaru",
            "vocab-omiyage",
            "vocab-tsuretekuru"
          ],
          "track": "core",
          "contentStatus": "planned"
        }
      ],
      "optionalLessons": [],
      "sections": []
    },
    {
      "id": "vocab-school-and-work",
      "number": 12,
      "kind": "topic",
      "track": "core",
      "title": "School and work",
      "description": "Studying, learning, tasks, occupations and work.",
      "lessons": [
        {
          "id": "vocab-school-and-work-core-01",
          "title": "Schools and students",
          "words": [
            "n5-daigaku",
            "n5-seito",
            "n5-ryuugakusei",
            "gakkou",
            "vocab-daigakusei",
            "vocab-nensei",
            "vocab-ichinensei",
            "kanji-foundation-koukou",
            "vocab-koukousei",
            "vocab-daigakuinsei",
            "vocab-ryuugakusuru",
            "vocab-senkou"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-school-and-work-core-02",
          "title": "Jobs and working life",
          "words": [
            "n5-shigoto",
            "n5-hataraku",
            "n5-isogashii",
            "n5-keikan",
            "n5-omawarisan",
            "vocab-keisatsukan",
            "n5-kaisha",
            "n5-tsutomeru",
            "vocab-kaishain",
            "vocab-arubaito"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-school-and-work-more-jobs",
          "title": "More jobs",
          "words": [
            "vocab-shouboushi",
            "vocab-mangaka",
            "kanji-foundation-shachou",
            "vocab-bengoshi",
            "vocab-uchuuhikoushi",
            "vocab-kashu",
            "vocab-sakka",
            "vocab-jaanarisuto",
            "vocab-haiyuu",
            "vocab-joyuu",
            "vocab-daitouryou",
            "vocab-yakyuusenshu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-school-and-work-core-03",
          "title": "Reading, writing and completing tasks",
          "words": [
            "yomu",
            "kaku",
            "n5-hajime",
            "n5-hajimete",
            "n5-hajimaru",
            "vocab-saigo",
            "vocab-hajimeni",
            "n5-owaru",
            "vocab-hajimeru"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-school-and-work-core-04",
          "title": "Learning, remembering and difficulty",
          "words": [
            "n5-wasureru",
            "n5-oboeru",
            "n5-narau",
            "n5-wakaru",
            "n5-dekiru",
            "n5-benkyousuru",
            "n5-shiru",
            "n5-muzukashii",
            "vocab-kantan",
            "n5-yasashii"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-school-and-work-core-05",
          "title": "Classes and study tasks",
          "words": [
            "n5-jugyou",
            "n5-shukudai",
            "n5-tesuto",
            "n5-mondai",
            "n5-sakubun",
            "n5-renshuusuru",
            "vocab-rei",
            "vocab-pasokon"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-school-and-work-tests-grades-and-terms",
          "title": "Tests, grades and terms",
          "words": [
            "vocab-shiken",
            "vocab-hatsuon",
            "vocab-bunpou",
            "vocab-tango",
            "vocab-seiseki",
            "vocab-kongakki",
            "vocab-saboru",
            "vocab-shimekiri",
            "vocab-raigakki",
            "vocab-repooto"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-school-and-work-subjects-you-can-study",
          "title": "Subjects you can study",
          "words": [
            "vocab-kagaku",
            "vocab-bungaku",
            "vocab-rekishi",
            "vocab-seibutsugaku",
            "vocab-jinruigaku",
            "vocab-kokusaikankei",
            "vocab-ajiakenkyuu",
            "vocab-bijinesu",
            "vocab-keizai",
            "vocab-seiji",
            "kanji-foundation-meijin",
            "kanji-foundation-kokuritsu"
          ],
          "track": "core",
          "contentStatus": "planned"
        }
      ],
      "optionalLessons": [],
      "sections": []
    },
    {
      "id": "vocab-free-time-and-plans",
      "number": 13,
      "kind": "topic",
      "track": "core",
      "title": "Free time and plans",
      "description": "Interests, hobbies, abilities and invitations.",
      "lessons": [
        {
          "id": "vocab-free-time-and-plans-core-01",
          "title": "Likes, dislikes and abilities",
          "words": [
            "n5-asobu",
            "n5-omoshiroi",
            "suki",
            "n5-kirai",
            "n5-daisuki",
            "n5-jouzu",
            "n5-heta",
            "vocab-daikirai"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-free-time-and-plans-core-02",
          "title": "Inviting people and making plans",
          "words": [
            "vocab-hitoride",
            "vocab-isshoni",
            "n5-issho",
            "n5-au",
            "n5-saa",
            "n5-chotto",
            "n5-sanposuru",
            "n5-paatii",
            "vocab-sou-shimashou"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-free-time-and-plans-plans-dates-and-lazy-days",
          "title": "Plans, dates and lazy days",
          "words": [
            "vocab-youji",
            "vocab-yume",
            "vocab-yameru",
            "n5-garu",
            "vocab-gorogorosuru",
            "vocab-deeto"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-free-time-and-plans-core-03",
          "title": "Sports and outdoor activities",
          "words": [
            "n5-supootsu",
            "vocab-sakkaa",
            "n5-oyogu",
            "n5-puuru",
            "n5-hashiru",
            "vocab-yakyuu",
            "n5-noboru",
            "n5-tobu"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-free-time-and-plans-more-sports-and-outdoor-fun",
          "title": "More sports and outdoor fun",
          "words": [
            "vocab-undousuru",
            "vocab-tenisu",
            "vocab-saafin",
            "vocab-sukii",
            "vocab-kyanpu",
            "vocab-baabekyuu",
            "vocab-tsuri",
            "vocab-saakuru"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-free-time-and-plans-core-04",
          "title": "Music, art and entertainment",
          "words": [
            "n5-uta",
            "n5-utau",
            "n5-ongaku",
            "n5-eiga",
            "miru",
            "n5-hiku-2",
            "n5-gitaa",
            "n5-e",
            "n5-zasshi"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-free-time-and-plans-games-music-and-shows",
          "title": "Games, music and shows",
          "words": [
            "vocab-karaoke",
            "vocab-geemu",
            "vocab-piano",
            "vocab-jazu",
            "vocab-konsaato",
            "vocab-anime",
            "kanji-foundation-dokusho",
            "vocab-odoru",
            "vocab-shiai"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-free-time-and-plans-traditional-arts-and-interests",
          "title": "Traditional arts and interests",
          "words": [
            "vocab-kadou",
            "vocab-sadou",
            "vocab-kendou",
            "vocab-sumou",
            "vocab-nou",
            "vocab-bunraku",
            "vocab-kabuki",
            "vocab-shumi",
            "vocab-kyoumigaaru",
            "vocab-ninkigaaru"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-free-time-and-plans-core-05",
          "title": "Photography and free time",
          "words": [
            "n5-kamera",
            "n5-teepu",
            "n5-nyuusu",
            "n5-firumu",
            "n5-dekakeru",
            "n5-shashin",
            "n5-toru-2",
            "n5-tanoshii",
            "n5-hima"
          ],
          "track": "core",
          "contentStatus": "planned"
        }
      ],
      "optionalLessons": [],
      "sections": []
    },
    {
      "id": "vocab-body-and-health",
      "number": 14,
      "kind": "topic",
      "track": "core",
      "title": "Body and health",
      "description": "Body parts, feeling unwell, basic needs and getting help.",
      "lessons": [
        {
          "id": "vocab-body-and-health-core-01",
          "title": "The head, face and body",
          "words": [
            "n5-karada",
            "n5-atama",
            "n5-kao",
            "n5-me",
            "n5-mimi",
            "n5-hana-2",
            "n5-kuchi",
            "n5-ha",
            "n5-koe"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-body-and-health-more-parts-of-the-body",
          "title": "More parts of the body",
          "words": [
            "vocab-kami",
            "vocab-yubi",
            "vocab-kata",
            "vocab-kubi",
            "vocab-senaka",
            "vocab-oshiri",
            "vocab-mune",
            "vocab-mayuge",
            "kanji-foundation-hidarite",
            "kanji-foundation-migite"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-body-and-health-core-02",
          "title": "Body, strength and energy",
          "words": [
            "n5-te",
            "n5-ashi",
            "n5-onaka",
            "n5-tsuyoi",
            "n5-yowai",
            "n5-genki",
            "n5-tsukareru",
            "vocab-genkiganai",
            "vocab-futoru",
            "vocab-futsukayoi",
            "vocab-yaseru",
            "vocab-daiettosuru"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-body-and-health-core-03",
          "title": "Feeling ill and getting help",
          "words": [
            "n5-isha",
            "n5-kaze-2",
            "n5-byouki",
            "n5-kusuri",
            "n5-itai",
            "n5-shinu",
            "n5-byouin",
            "vocab-kazewohiku",
            "vocab-kusuriwonomu",
            "vocab-onakagasuku"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-body-and-health-coughs-fevers-and-illnesses",
          "title": "Coughs, fevers and illnesses",
          "words": [
            "vocab-seki",
            "vocab-sekigaderu",
            "vocab-netsugaaru",
            "vocab-nodo",
            "vocab-netsu",
            "vocab-nodogakawaku",
            "vocab-infuruenza",
            "vocab-arerugii",
            "vocab-kega",
            "vocab-hoomushikku",
            "vocab-kaogaaoi"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-body-and-health-at-the-clinic",
          "title": "At the clinic",
          "words": [
            "vocab-taionkei",
            "vocab-chuusha",
            "vocab-shujutsu",
            "vocab-rentogen",
            "vocab-kouseibusshitsu",
            "vocab-tenteki",
            "vocab-hoken",
            "vocab-kangoshi",
            "vocab-shiminbyouin",
            "vocab-odaijini"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-body-and-health-doctors-and-specialists",
          "title": "Doctors and specialists",
          "words": [
            "vocab-naikai",
            "vocab-gekai",
            "vocab-shikai",
            "vocab-gankai",
            "vocab-meisha",
            "vocab-jibikai",
            "vocab-hifukai",
            "vocab-seikeigekai",
            "vocab-sanfujinkai"
          ],
          "track": "core",
          "contentStatus": "planned"
        }
      ],
      "optionalLessons": [],
      "sections": []
    },
    {
      "id": "vocab-weather-and-nature",
      "number": 15,
      "kind": "topic",
      "track": "core",
      "title": "Weather and nature",
      "description": "Seasons, weather, animals and outdoor places.",
      "lessons": [
        {
          "id": "vocab-weather-and-nature-core-01",
          "title": "Seasons, flowers and trees",
          "words": [
            "n5-haru",
            "n5-natsu",
            "n5-aki",
            "n5-fuyu",
            "vocab-matsuri",
            "n5-hana",
            "n5-saku",
            "n5-ki"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-weather-and-nature-core-02",
          "title": "Weather and temperatures",
          "words": [
            "n5-tenki",
            "n5-ame",
            "n5-hare",
            "n5-yuki",
            "n5-kumori",
            "n5-atsui",
            "n5-samui",
            "n5-atatakai",
            "n5-suzushii"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-weather-and-nature-seasons-festivals-and-forecasts",
          "title": "Seasons, festivals and forecasts",
          "words": [
            "vocab-kisetsu",
            "vocab-sakura",
            "kanji-foundation-hanami",
            "vocab-oshougatsu",
            "vocab-kion",
            "vocab-tenkiyohou",
            "kanji-foundation-ooame",
            "vocab-kuuki"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-weather-and-nature-core-03",
          "title": "Weather changes and outdoor places",
          "words": [
            "n5-furu",
            "n5-hareru",
            "n5-kumoru",
            "n5-kaze",
            "n5-fuku",
            "n5-yama",
            "n5-kawa",
            "n5-umi",
            "n5-sora"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-weather-and-nature-core-04",
          "title": "Animals and outdoor life",
          "words": [
            "n5-neko",
            "n5-inu",
            "n5-tori",
            "n5-doubutsu",
            "n5-petto",
            "n5-niwa",
            "n5-ike",
            "n5-naku"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-weather-and-nature-pets-lakes-and-the-wider-world",
          "title": "Pets, lakes and the wider world",
          "words": [
            "vocab-kau",
            "kanji-foundation-tsuchi",
            "kanji-foundation-ogawa",
            "vocab-mizuumi",
            "vocab-sekai",
            "kanji-foundation-kazan",
            "kanji-foundation-suichuu",
            "kanji-foundation-ten"
          ],
          "track": "core",
          "contentStatus": "planned"
        }
      ],
      "optionalLessons": [],
      "sections": []
    },
    {
      "id": "vocab-feelings-and-conversations",
      "number": 16,
      "kind": "topic",
      "track": "core",
      "title": "Feelings and conversations",
      "description": "Feelings, reactions, questions and connecting ideas.",
      "lessons": [
        {
          "id": "vocab-feelings-and-conversations-core-01",
          "title": "Everyday conversational responses",
          "words": [
            "n5-hontou",
            "vocab-sou-desu-ka",
            "vocab-sou-desu-ne",
            "vocab-anou",
            "n5-deha",
            "vocab-doudesuka"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-feelings-and-conversations-core-02",
          "title": "Asking, speaking and responding",
          "words": [
            "n5-doushite",
            "n5-naze",
            "n5-ikaga",
            "n5-donna",
            "kiku",
            "hanasu",
            "n5-iu",
            "n5-kotaeru",
            "n5-tanomu",
            "n5-komaru"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-feelings-and-conversations-core-03",
          "title": "Phone calls and messages",
          "words": [
            "vocab-denwabangou",
            "n5-denwa",
            "vocab-denwasuru",
            "vocab-denwawokakeru",
            "n5-kakeru-2",
            "n5-yobu",
            "n5-moshimoshi"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-feelings-and-conversations-core-04",
          "title": "Letters and written messages",
          "words": [
            "n5-tegami",
            "n5-hagaki",
            "n5-fuutou",
            "n5-kitte",
            "n5-posuto",
            "vocab-meeru"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-feelings-and-conversations-post-and-messages",
          "title": "Post and messages",
          "words": [
            "vocab-okuru",
            "vocab-kozutsumi",
            "vocab-koukuubin",
            "vocab-funabin",
            "vocab-sokutatsu",
            "vocab-kakitome",
            "vocab-madoguchi",
            "vocab-sumaho"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-feelings-and-conversations-core-05",
          "title": "Feelings and reactions",
          "words": [
            "vocab-a",
            "vocab-e-surprise",
            "vocab-ee-filler",
            "vocab-uun-hmm",
            "n5-taihen",
            "n5-tsumaranai",
            "warui",
            "vocab-ureshii",
            "n5-iya"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-feelings-and-conversations-more-feelings-and-reactions",
          "title": "More feelings and reactions",
          "words": [
            "vocab-mochiron",
            "vocab-kowai",
            "vocab-suteki",
            "vocab-sabishii",
            "vocab-kinchousuru",
            "vocab-shinpaisuru",
            "vocab-sugoku",
            "vocab-maamaa",
            "vocab-zannendesune",
            "vocab-kenkasuru",
            "vocab-usowotsuku",
            "vocab-jirojiromiru"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-feelings-and-conversations-core-06",
          "title": "Offering, accepting and declining",
          "words": [
            "n5-kekkou",
            "n5-daijoubu",
            "vocab-kekkoudesu",
            "vocab-hontoudesuka",
            "n5-iru-2",
            "n5-ageru",
            "vocab-morau",
            "vocab-kureru",
            "vocab-purezento",
            "vocab-kanpai"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-feelings-and-conversations-plans-decisions-and-everyday-talk",
          "title": "Plans, decisions and everyday talk",
          "words": [
            "vocab-kimeru",
            "vocab-wakareru",
            "vocab-betsuni",
            "vocab-zehi",
            "vocab-yokattara",
            "vocab-tsumori",
            "vocab-shourai",
            "vocab-tsugougawarui",
            "vocab-dekirudake",
            "vocab-chikokusuru"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-feelings-and-conversations-core-07",
          "title": "Connecting ideas and explaining",
          "words": [
            "vocab-dakara",
            "n5-demo",
            "n5-shikashi",
            "vocab-soshite",
            "vocab-kara",
            "vocab-ga",
            "n5-tabun",
            "n5-hanashi",
            "n5-soushite",
            "n5-soredeha",
            "vocab-deshou",
            "n5-nado"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-feelings-and-conversations-core-08",
          "title": "Comparisons, degree and change",
          "words": [
            "n5-docchi",
            "n5-motto",
            "n5-onaji",
            "n5-hoka",
            "n5-naru",
            "n5-dandan",
            "vocab-nanika",
            "n5-dareka",
            "vocab-nanimo",
            "n5-ichiban",
            "n5-totemo"
          ],
          "track": "core",
          "contentStatus": "planned"
        },
        {
          "id": "vocab-feelings-and-conversations-thinking-reasons-and-examples",
          "title": "Thinking, reasons and examples",
          "words": [
            "vocab-omou",
            "vocab-kangaeru",
            "vocab-node",
            "vocab-nitsuite",
            "vocab-tokorode",
            "vocab-tatoeba",
            "kanji-foundation-hitokoto",
            "vocab-hou"
          ],
          "track": "core",
          "contentStatus": "planned"
        }
      ],
      "optionalLessons": [],
      "sections": []
    }
  ],
  "COLLECTIONS": [],
  "KANJI_ONLY_WORDS": [],
  "LEGACY_UNITS": [
    {
      "id": "first-sentences",
      "number": 1,
      "kind": "grammar",
      "grammarUnit": "first-sentences",
      "title": "First sentences",
      "description": "Greetings and replies, people and countries, and the first things you point at.",
      "lessons": [
        {
          "id": "first-sentences-greetings",
          "title": "Greetings",
          "words": [
            "vocab-hajimemashite",
            "vocab-yoroshiku-onegaishimasu",
            "vocab-konnichiwa",
            "vocab-konbanwa",
            "vocab-sumimasen",
            "vocab-ohayou-gozaimasu",
            "vocab-sayounara",
            "vocab-arigatou-gozaimasu",
            "vocab-douitashimashite",
            "vocab-kochirakoso",
            "vocab-dewa-mata",
            "vocab-ogenkide"
          ]
        },
        {
          "id": "first-sentences-replies",
          "title": "Replies",
          "words": [
            "n5-hai",
            "n5-iie",
            "n5-ee",
            "n5-sou",
            "n5-chigau",
            "n5-hontou",
            "n5-doumo",
            "n5-moshimoshi",
            "vocab-ie-no",
            "vocab-sou-desu-ka",
            "vocab-sou-desu-ne",
            "vocab-anou"
          ]
        },
        {
          "id": "first-sentences-me",
          "title": "Me and you",
          "words": [
            "watashi",
            "anata",
            "sensei",
            "gakusei",
            "n5-san",
            "n5-tomodachi",
            "n5-isha",
            "vocab-boku",
            "namae",
            "hito"
          ]
        },
        {
          "id": "first-sentences-countries",
          "title": "Countries",
          "words": [
            "nihon",
            "vocab-nihonjin",
            "n5-jin",
            "n5-kuni",
            "n5-gaikoku",
            "n5-gaikokujin",
            "vocab-amerika",
            "vocab-okuni",
            "vocab-toukyou",
            "vocab-kyouto",
            "vocab-igirisu",
            "vocab-igirisujin"
          ]
        },
        {
          "id": "first-sentences-languages-school-age",
          "title": "Languages, school and age",
          "words": [
            "nihongo",
            "n5-go-2",
            "n5-eigo",
            "n5-daigaku",
            "n5-seito",
            "n5-ryuugakusei",
            "n5-watakushi",
            "n5-sai"
          ]
        },
        {
          "id": "first-sentences-first-things",
          "title": "First things",
          "words": [
            "kore",
            "sore",
            "hon",
            "n5-kasa",
            "n5-kaban",
            "n5-shinbun",
            "n5-jisho",
            "n5-neko",
            "n5-toire",
            "kyou",
            "n5-nichiyoubi",
            "vocab-sakura"
          ]
        },
        {
          "id": "first-sentences-asking-describing",
          "title": "Asking and describing",
          "words": [
            "n5-ano",
            "n5-dare",
            "nani",
            "n5-nan",
            "doko",
            "ii",
            "n5-kirei",
            "n5-kawaii",
            "n5-omoshiroi",
            "suki",
            "n5-deha",
            "n5-ja"
          ]
        },
        {
          "id": "first-sentences-countries-extra",
          "title": "More countries and nationalities",
          "words": [
            "vocab-chuugoku",
            "vocab-kankoku",
            "vocab-oosutoraria",
            "vocab-suweeden",
            "vocab-firipin",
            "vocab-amerikajin",
            "vocab-chuugokujin",
            "vocab-kankokujin",
            "vocab-oosutorariajin",
            "vocab-kanada",
            "vocab-doitsu",
            "vocab-indo"
          ]
        },
        {
          "id": "first-sentences-studies-extra",
          "title": "Studies and majors",
          "words": [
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
            "vocab-bijinesu"
          ]
        },
        {
          "id": "first-sentences-students-extra",
          "title": "Students and introductions",
          "words": [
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
            "vocab-suuji"
          ]
        },
        {
          "id": "first-sentences-greetings-extra",
          "title": "Greetings and bowing",
          "words": [
            "vocab-aisatsu",
            "vocab-ojigi",
            "vocab-ohayou"
          ]
        }
      ]
    },
    {
      "id": "numbers",
      "number": 2,
      "kind": "topic",
      "afterGrammarUnit": "first-sentences",
      "title": "Numbers and counting",
      "description": "Zero to ten thousand, counting things, ages and people.",
      "lessons": [
        {
          "id": "numbers-zero-ten",
          "title": "Zero to ten",
          "words": [
            "n5-ichi",
            "n5-ni",
            "n5-san-2",
            "n5-shi",
            "n5-go",
            "n5-roku",
            "n5-shichi",
            "n5-hachi",
            "n5-kyuu",
            "n5-ku",
            "n5-juu"
          ]
        },
        {
          "id": "numbers-big-numbers",
          "title": "Big numbers",
          "words": [
            "n5-zero",
            "n5-rei",
            "n5-hyaku",
            "n5-sen",
            "n5-man",
            "n5-hanbun",
            "n5-bangou",
            "n5-ichiban",
            "vocab-purasu",
            "vocab-mainasu"
          ]
        },
        {
          "id": "numbers-counting-things",
          "title": "Counting things",
          "words": [
            "n5-hitotsu",
            "n5-futatsu",
            "n5-mittsu",
            "n5-yottsu",
            "n5-itsutsu",
            "n5-muttsu",
            "n5-nanatsu",
            "n5-yattsu",
            "n5-kokonotsu",
            "n5-wotoo",
            "vocab-tsu-counter"
          ]
        },
        {
          "id": "numbers-age-people-order",
          "title": "Age, people and order",
          "words": [
            "vocab-nansai",
            "n5-hatachi",
            "n5-nin",
            "n5-hitori",
            "n5-futari",
            "kanji-foundation-yonin",
            "n5-oozei",
            "n5-ikutsu",
            "kanji-foundation-me-ordinal"
          ],
          "review": [
            "n5-sai"
          ]
        }
      ]
    },
    {
      "id": "pointing-and-asking",
      "number": 3,
      "kind": "grammar",
      "grammarUnit": "pointing-and-asking",
      "title": "Pointing, asking and agreeing",
      "description": "This and that, here and there, things in your bag and polite お words.",
      "lessons": [
        {
          "id": "pointing-and-asking-this-that-how",
          "title": "This, that and how much",
          "words": [
            "n5-are",
            "n5-dore",
            "n5-kono",
            "n5-sono",
            "n5-dono",
            "n5-konna",
            "n5-donata",
            "n5-takai",
            "n5-ikura"
          ]
        },
        {
          "id": "pointing-and-asking-here-there-where",
          "title": "Here, there and where",
          "words": [
            "n5-koko",
            "n5-soko",
            "n5-asoko",
            "n5-kochira",
            "n5-sochira",
            "n5-achira",
            "n5-dochira",
            "n5-kocchi",
            "n5-socchi",
            "n5-acchi"
          ]
        },
        {
          "id": "pointing-and-asking-things-your-bag",
          "title": "Things in your bag",
          "words": [
            "n5-pen",
            "n5-enpitsu",
            "n5-boorupen",
            "n5-mannenhitsu",
            "n5-nooto",
            "n5-jibiki",
            "n5-tokei",
            "n5-saifu",
            "n5-kamera",
            "n5-teepu",
            "vocab-keshigomu",
            "vocab-memo"
          ]
        },
        {
          "id": "pointing-and-asking-places-weather-days",
          "title": "Places, weather and days off",
          "words": [
            "n5-eki",
            "n5-toshokan",
            "vocab-kafe",
            "n5-basu",
            "vocab-basutei",
            "n5-uchi",
            "n5-tenki",
            "n5-ame",
            "n5-atsui",
            "ashita",
            "n5-yasumi"
          ]
        },
        {
          "id": "pointing-and-asking-polite-words-food",
          "title": "Polite お words and food",
          "words": [
            "n5-o",
            "n5-ocha",
            "n5-okane",
            "n5-okashi",
            "n5-gohan",
            "n5-oishii",
            "n5-kazoku",
            "n5-genki",
            "n5-denwa"
          ]
        },
        {
          "id": "pointing-and-asking-please-sorry-casual",
          "title": "Please, sorry and casual replies",
          "words": [
            "n5-kudasai",
            "n5-matsu",
            "n5-suwaru",
            "vocab-gomennasai",
            "n5-demo",
            "vocab-un",
            "vocab-uun-nope"
          ]
        },
        {
          "id": "pointing-and-asking-classroom-extra",
          "title": "Classroom objects and questions",
          "words": [
            "vocab-kyoukasho",
            "vocab-kokuban",
            "vocab-konpyuutaa",
            "vocab-kaaten",
            "vocab-doudesuka"
          ]
        }
      ]
    },
    {
      "id": "time",
      "number": 4,
      "kind": "topic",
      "afterGrammarUnit": "pointing-and-asking",
      "title": "Telling the time",
      "description": "Hours and minutes, how long, and before and after.",
      "lessons": [
        {
          "id": "time-hours-minutes",
          "title": "Hours and minutes",
          "words": [
            "n5-ji",
            "n5-fun",
            "n5-han",
            "n5-sugi",
            "n5-gozen",
            "n5-gogo",
            "vocab-nanji",
            "kanji-foundation-yoji",
            "kanji-foundation-kuji",
            "kanji-foundation-ippun",
            "kanji-foundation-sanpun"
          ]
        },
        {
          "id": "time-how-long",
          "title": "How long",
          "words": [
            "n5-jikan",
            "n5-shuukan",
            "kanji-foundation-isshuukan",
            "n5-kagetsu",
            "n5-hitotsuki",
            "n5-nen",
            "n5-ichinichi",
            "vocab-nichikan",
            "n5-kakaru",
            "n5-koro",
            "n5-kurai-2",
            "n5-zutsu"
          ]
        },
        {
          "id": "time-now-before-after",
          "title": "Now, before and after",
          "words": [
            "ima",
            "jikan",
            "n5-mae",
            "n5-ato",
            "n5-toki",
            "n5-tsugi",
            "n5-choudo",
            "vocab-sakki",
            "vocab-sorosoro"
          ]
        },
        {
          "id": "time-starting-finishing",
          "title": "Starting and finishing",
          "words": [
            "n5-hajime",
            "n5-hajimete",
            "n5-hajimaru",
            "vocab-saigo",
            "vocab-hajimeni",
            "n5-owaru"
          ]
        },
        {
          "id": "time-time-extra",
          "title": "Time examples and limits",
          "words": [
            "vocab-ichiji",
            "vocab-nijihan",
            "vocab-ichijikan",
            "vocab-donogurai",
            "vocab-made",
            "vocab-go"
          ]
        }
      ]
    },
    {
      "id": "everyday-actions",
      "number": 5,
      "kind": "grammar",
      "grammarUnit": "everyday-actions",
      "title": "Everyday actions",
      "description": "Your first verbs: coming and going, meals, reading and watching, and times of day.",
      "lessons": [
        {
          "id": "everyday-actions-coming-going",
          "title": "Coming and going",
          "words": [
            "iku",
            "kuru",
            "kaeru",
            "n5-okiru",
            "n5-neru",
            "n5-yasumu",
            "n5-hairu",
            "n5-asobu"
          ]
        },
        {
          "id": "everyday-actions-doing-knowing",
          "title": "Doing and knowing",
          "words": [
            "n5-suru",
            "n5-wakaru",
            "n5-dekiru",
            "n5-benkyousuru",
            "n5-shiru",
            "n5-kau",
            "n5-kopiisuru",
            "vocab-undousuru"
          ]
        },
        {
          "id": "everyday-actions-meals-drinks",
          "title": "Meals and drinks",
          "words": [
            "taberu",
            "nomu",
            "n5-asagohan",
            "n5-hirugohan",
            "n5-bangohan",
            "n5-yuuhan",
            "n5-pan",
            "n5-koohii",
            "mizu",
            "vocab-onigiri"
          ]
        },
        {
          "id": "everyday-actions-reading-watching-listening",
          "title": "Reading, watching and listening",
          "words": [
            "miru",
            "kiku",
            "yomu",
            "kaku",
            "hanasu",
            "n5-terebi",
            "n5-ongaku",
            "n5-eiga",
            "n5-zasshi",
            "n5-rajio",
            "vocab-pasokon"
          ]
        },
        {
          "id": "everyday-actions-places-go",
          "title": "Places you go",
          "words": [
            "gakkou",
            "ie",
            "n5-kouen",
            "n5-resutoran",
            "n5-depaato",
            "n5-kissaten",
            "n5-eigakan",
            "n5-densha",
            "vocab-konbini"
          ]
        },
        {
          "id": "everyday-actions-times-day",
          "title": "Times of day",
          "words": [
            "asa",
            "n5-hiru",
            "n5-ban",
            "yoru",
            "n5-yuugata",
            "n5-mainichi",
            "n5-maiasa",
            "n5-maiban",
            "n5-konban",
            "n5-kesa"
          ]
        },
        {
          "id": "everyday-actions-everyday-phrases-replies",
          "title": "Everyday phrases and replies",
          "words": [
            "vocab-itadakimasu",
            "vocab-gochisousama-deshita",
            "vocab-ittekimasu",
            "vocab-itterasshai",
            "vocab-tadaima",
            "vocab-okaerinasai",
            "vocab-oyasuminasai",
            "n5-sorekara",
            "n5-suguni",
            "n5-yoku",
            "n5-kekkou"
          ]
        },
        {
          "id": "everyday-actions-actions-extra",
          "title": "Everyday actions and phrases",
          "words": [
            "vocab-hajimeru",
            "vocab-denwasuru",
            "vocab-atode",
            "vocab-hitoride",
            "vocab-isshoni",
            "vocab-ofuronihairu",
            "vocab-shawaawoabiru",
            "vocab-tabakowosuu",
            "vocab-denwawokakeru"
          ]
        }
      ]
    },
    {
      "id": "calendar",
      "number": 6,
      "kind": "topic",
      "afterGrammarUnit": "everyday-actions",
      "title": "Days, dates and the calendar",
      "description": "Days of the week, dates, months, years and seasons.",
      "lessons": [
        {
          "id": "calendar-days-week",
          "title": "Days of the week",
          "words": [
            "n5-getsuyoubi",
            "n5-kayoubi",
            "n5-suiyoubi",
            "n5-mokuyoubi",
            "n5-kinyoubi",
            "n5-doyoubi",
            "vocab-nanyoubi",
            "vocab-shuumatsu",
            "n5-karendaa",
            "vocab-ka-tuesday",
            "vocab-kin-friday"
          ],
          "review": [
            "n5-nichiyoubi"
          ]
        },
        {
          "id": "calendar-before-after-today",
          "title": "Before and after today",
          "words": [
            "n5-ototoi",
            "kinou",
            "n5-asatte",
            "n5-yuube",
            "n5-senshuu",
            "n5-konshuu",
            "n5-raishuu",
            "n5-sengetsu",
            "n5-kongetsu",
            "n5-raigetsu"
          ],
          "review": [
            "kyou",
            "ashita"
          ]
        },
        {
          "id": "calendar-years-months",
          "title": "Years and months",
          "words": [
            "n5-ototoshi",
            "n5-kyonen",
            "n5-kotoshi",
            "n5-rainen",
            "n5-sarainen",
            "n5-gatsu",
            "n5-toshi",
            "vocab-shuu",
            "kanji-foundation-shigatsu",
            "kanji-foundation-shichigatsu",
            "kanji-foundation-kugatsu"
          ]
        },
        {
          "id": "calendar-dates-1st-5th",
          "title": "Dates: the 1st to the 5th",
          "words": [
            "n5-tsuitachi",
            "n5-futsuka",
            "n5-mikka",
            "n5-yokka",
            "n5-itsuka",
            "n5-nichi",
            "vocab-nannichi"
          ]
        },
        {
          "id": "calendar-dates-6th-20th",
          "title": "Dates: the 6th to the 20th",
          "words": [
            "n5-muika",
            "n5-nanoka",
            "n5-youka",
            "n5-kokonoka",
            "n5-tooka",
            "kanji-foundation-juuyokka",
            "n5-hatsuka"
          ]
        },
        {
          "id": "calendar-seasons-holidays",
          "title": "Seasons and holidays",
          "words": [
            "n5-haru",
            "n5-natsu",
            "n5-aki",
            "n5-fuyu",
            "n5-natsuyasumi",
            "n5-tanjoubi",
            "kanji-foundation-hanami"
          ],
          "review": [
            "vocab-sakura",
            "n5-yasumi"
          ]
        },
        {
          "id": "calendar-months-extra",
          "title": "The other months",
          "words": [
            "vocab-ichigatsu-january",
            "vocab-nigatsu",
            "vocab-sangatsu",
            "vocab-gogatsu",
            "vocab-rokugatsu",
            "vocab-hachigatsu",
            "vocab-juugatsu",
            "vocab-juuichigatsu",
            "vocab-juunigatsu"
          ]
        },
        {
          "id": "calendar-calendar-extra",
          "title": "Seasons and upcoming dates",
          "words": [
            "vocab-saraishuu",
            "vocab-saraigetsu",
            "vocab-nijuuyokka",
            "vocab-kisetsu",
            "vocab-oshougatsu",
            "vocab-matsuri"
          ]
        }
      ]
    },
    {
      "id": "shopping",
      "number": 7,
      "kind": "topic",
      "afterGrammarUnit": "everyday-actions",
      "title": "Shopping, prices and counters",
      "description": "Shops, prices and the counters for objects.",
      "lessons": [
        {
          "id": "shopping-shops-shop-phrases",
          "title": "Shops and shop phrases",
          "words": [
            "n5-mise",
            "n5-ya",
            "n5-yaoya",
            "vocab-panya",
            "vocab-honya",
            "vocab-sushiya",
            "vocab-irasshaimase",
            "vocab-onegaishimasu"
          ],
          "review": [
            "n5-ikura",
            "n5-okane",
            "n5-kau"
          ]
        },
        {
          "id": "shopping-buying-prices",
          "title": "Buying and prices",
          "words": [
            "n5-en",
            "kanji-foundation-hyakuen",
            "kanji-foundation-sen-en",
            "kanji-foundation-ichiman-en",
            "n5-kaimono",
            "n5-uru",
            "vocab-erabu",
            "kanji-foundation-tariru",
            "vocab-kurejittokaado",
            "vocab-harau",
            "vocab-fukuro",
            "vocab-erusaizu"
          ]
        },
        {
          "id": "shopping-counting-objects",
          "title": "Counting objects",
          "words": [
            "n5-hon",
            "n5-mai",
            "n5-satsu",
            "n5-dai",
            "n5-hiki",
            "n5-hai-2",
            "n5-ko",
            "kanji-foundation-ippon",
            "kanji-foundation-sanbon"
          ]
        },
        {
          "id": "shopping-times-floors-sizes",
          "title": "Times, floors and sizes",
          "words": [
            "n5-kai",
            "n5-kai-2",
            "n5-do",
            "n5-ban-2",
            "n5-kiro",
            "n5-kiro-2",
            "n5-guramu",
            "n5-meetoru",
            "vocab-ichido"
          ]
        }
      ]
    },
    {
      "id": "plans-habits-places",
      "number": 8,
      "kind": "grammar",
      "grammarUnit": "plans-habits-places",
      "title": "Plans, habits and places",
      "description": "Plans with people, how often, there is, where things are and your room.",
      "lessons": [
        {
          "id": "plans-habits-places-plans-people",
          "title": "Plans with people",
          "words": [
            "n5-issho",
            "n5-au",
            "n5-saa",
            "n5-chotto",
            "n5-sanposuru",
            "n5-paatii",
            "n5-ryokou",
            "n5-motsu",
            "vocab-sou-shimashou"
          ]
        },
        {
          "id": "plans-habits-places-sports-hobbies-cooking",
          "title": "Sports, hobbies and cooking",
          "words": [
            "n5-supootsu",
            "vocab-sakkaa",
            "vocab-tenisu",
            "n5-oyogu",
            "n5-ryouri",
            "n5-tsukuru",
            "vocab-sushi",
            "vocab-ringo"
          ]
        },
        {
          "id": "plans-habits-places-how-often",
          "title": "How often",
          "words": [
            "n5-itsumo",
            "n5-tokidoki",
            "n5-amari",
            "n5-mata",
            "n5-maishuu",
            "n5-maigetsu",
            "n5-mainen",
            "n5-itsu",
            "vocab-taitei",
            "vocab-zenzen",
            "vocab-tamani"
          ]
        },
        {
          "id": "plans-habits-places-there-is-people",
          "title": "There is: people, animals and things",
          "words": [
            "n5-aru",
            "n5-aru-2",
            "n5-iru",
            "n5-inu",
            "n5-tori",
            "n5-doubutsu",
            "n5-petto",
            "n5-ki",
            "n5-niwa",
            "n5-ike",
            "n5-kyoudai",
            "n5-okaasan"
          ]
        },
        {
          "id": "plans-habits-places-above-below-inside",
          "title": "Above, below and inside",
          "words": [
            "n5-ue",
            "n5-shita",
            "n5-naka",
            "n5-soto",
            "n5-mae-2",
            "n5-ushiro",
            "n5-yoko",
            "n5-tonari",
            "vocab-aida",
            "vocab-otokonohito",
            "vocab-onnanohito"
          ]
        },
        {
          "id": "plans-habits-places-left-right-nearby",
          "title": "Left, right and nearby",
          "words": [
            "n5-hidari",
            "n5-migi",
            "n5-chikaku",
            "n5-soba",
            "n5-mukou",
            "n5-hen",
            "n5-gawa"
          ]
        },
        {
          "id": "plans-habits-places-room",
          "title": "In the room",
          "words": [
            "n5-heya",
            "n5-isu",
            "n5-tsukue",
            "n5-teeburu",
            "n5-beddo",
            "n5-hondana",
            "n5-mado",
            "n5-doa",
            "n5-to",
            "n5-kagi",
            "vocab-sumaho"
          ]
        },
        {
          "id": "plans-habits-places-how-ways-means",
          "title": "How: ways and means",
          "words": [
            "n5-dou",
            "vocab-douyatte",
            "n5-jitensha",
            "n5-aruku",
            "n5-ginkou",
            "n5-kippu",
            "n5-tsukau",
            "n5-kotoba",
            "n5-shitsumon",
            "vocab-de"
          ]
        },
        {
          "id": "plans-habits-places-hobbies-extra",
          "title": "Music and leisure",
          "words": [
            "vocab-karaoke",
            "vocab-geemu",
            "vocab-saafin",
            "vocab-sukii",
            "vocab-kyanpu",
            "vocab-yakyuu",
            "vocab-piano",
            "vocab-jazu",
            "vocab-konsaato",
            "vocab-saakuru",
            "vocab-baabekyuu"
          ]
        },
        {
          "id": "plans-habits-places-routines-extra",
          "title": "Routines and interests",
          "words": [
            "vocab-untensuru",
            "vocab-ryourisuru",
            "vocab-sentakusuru",
            "vocab-gorogorosuru",
            "vocab-doraibu",
            "vocab-deeto",
            "vocab-tsuri",
            "vocab-kyoumigaaru",
            "vocab-ninkigaaru"
          ]
        }
      ]
    },
    {
      "id": "the-past",
      "number": 9,
      "kind": "grammar",
      "grammarUnit": "the-past",
      "title": "The past",
      "description": "School and study, work and days out, and how much.",
      "lessons": [
        {
          "id": "the-past-school-study",
          "title": "School and study",
          "words": [
            "n5-jugyou",
            "n5-shukudai",
            "n5-tesuto",
            "n5-mondai",
            "n5-sakubun",
            "n5-renshuusuru",
            "kanji-foundation-koukou",
            "vocab-repooto"
          ]
        },
        {
          "id": "the-past-reading-writing",
          "title": "Reading and writing",
          "words": [
            "n5-kanji",
            "n5-hiragana",
            "n5-katakana",
            "n5-peeji",
            "n5-imi",
            "n5-bunshou",
            "vocab-kotae",
            "vocab-bun",
            "vocab-tadashii"
          ]
        },
        {
          "id": "the-past-work-days-out",
          "title": "Work and days out",
          "words": [
            "n5-shigoto",
            "n5-hataraku",
            "n5-dekakeru",
            "n5-shashin",
            "n5-toru-2",
            "n5-toru",
            "n5-tanoshii",
            "n5-taihen",
            "n5-hima"
          ]
        },
        {
          "id": "the-past-how-much",
          "title": "How much",
          "words": [
            "n5-takusan",
            "n5-sukoshi",
            "n5-zenbu",
            "n5-dake",
            "n5-nado",
            "n5-minna",
            "n5-mono",
            "vocab-daitai",
            "n5-shikashi",
            "vocab-soshite"
          ]
        },
        {
          "id": "the-past-describing-your-day",
          "title": "Describing your day",
          "words": [
            "n5-yasui",
            "n5-muzukashii",
            "vocab-kantan",
            "n5-shizuka",
            "n5-akarui",
            "n5-hiroi",
            "n5-kudamono",
            "n5-koucha"
          ]
        },
        {
          "id": "the-past-study-extra",
          "title": "Tests and studying",
          "words": [
            "vocab-shiken",
            "vocab-seiseki",
            "vocab-tango",
            "vocab-hatsuon",
            "vocab-bunpou",
            "vocab-rei",
            "vocab-shimekiri",
            "vocab-kongakki",
            "vocab-raigakki"
          ]
        }
      ]
    },
    {
      "id": "food",
      "number": 10,
      "kind": "topic",
      "afterGrammarUnit": "the-past",
      "title": "Food and eating",
      "description": "Dishes, drinks and sweets, cooking and the table.",
      "lessons": [
        {
          "id": "food-food-dishes",
          "title": "Food and dishes",
          "words": [
            "n5-tabemono",
            "n5-niku",
            "n5-gyuuniku",
            "n5-butaniku",
            "n5-toriniku",
            "n5-sakana",
            "n5-tamago",
            "n5-yasai",
            "vocab-toufu",
            "vocab-raamen"
          ],
          "review": [
            "vocab-ringo",
            "n5-kudamono",
            "vocab-onigiri",
            "vocab-sushi"
          ]
        },
        {
          "id": "food-drinks-sweets",
          "title": "Drinks and sweets",
          "words": [
            "n5-nomimono",
            "n5-gyuunyuu",
            "n5-osake",
            "n5-ame-2",
            "n5-obentou",
            "n5-karee",
            "vocab-juusu",
            "vocab-keeki"
          ],
          "review": [
            "n5-okashi",
            "n5-koucha"
          ]
        },
        {
          "id": "food-seasoning-cooking",
          "title": "Seasoning and cooking",
          "words": [
            "n5-satou",
            "n5-shio",
            "n5-shouyu",
            "n5-bataa",
            "n5-kiru",
            "vocab-nuru",
            "kanji-foundation-hi"
          ],
          "review": [
            "n5-ryouri",
            "n5-tsukuru"
          ]
        },
        {
          "id": "food-at-table",
          "title": "At the table",
          "words": [
            "n5-osara",
            "n5-chawan",
            "n5-hashi-2",
            "n5-supuun",
            "n5-fooku",
            "n5-naifu",
            "n5-koppu",
            "n5-kappu"
          ],
          "review": [
            "n5-o"
          ]
        },
        {
          "id": "food-food-extra",
          "title": "More meals and drinks",
          "words": [
            "vocab-aisukuriimu",
            "vocab-hanbaagaa",
            "vocab-pasuta",
            "vocab-tonkatsu",
            "vocab-nattou",
            "vocab-piza",
            "vocab-biiru",
            "vocab-miruku",
            "vocab-menyuu",
            "vocab-soba"
          ]
        },
        {
          "id": "food-produce-extra",
          "title": "Fruit and vegetables",
          "words": [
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
            "vocab-piinattsu"
          ]
        },
        {
          "id": "food-dishes-extra",
          "title": "Dishes and ingredients",
          "words": [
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
            "vocab-kareeraisu"
          ]
        }
      ]
    },
    {
      "id": "describing-things",
      "number": 11,
      "kind": "grammar",
      "grammarUnit": "describing-things",
      "title": "Describing things",
      "description": "Adjectives for size, feelings, weather and taste, likes and skills.",
      "lessons": [
        {
          "id": "describing-things-size-age-speed",
          "title": "Size, age and speed",
          "words": [
            "ookii",
            "chiisai",
            "n5-ookina",
            "n5-chiisana",
            "n5-hikui",
            "atarashii",
            "furui",
            "n5-nagai",
            "n5-mijikai",
            "n5-hayai",
            "n5-hayai-2",
            "n5-osoi"
          ]
        },
        {
          "id": "describing-things-feelings-opinions",
          "title": "Feelings and opinions",
          "words": [
            "n5-yasashii",
            "n5-tsumaranai",
            "n5-isogashii",
            "warui",
            "vocab-ureshii",
            "vocab-kakkoii",
            "vocab-kowai"
          ]
        },
        {
          "id": "describing-things-weather-taste-temperature",
          "title": "Weather, taste and temperature",
          "words": [
            "n5-hare",
            "n5-yuki",
            "n5-kumori",
            "n5-samui",
            "n5-atatakai",
            "n5-suzushii",
            "n5-mazui",
            "n5-amai",
            "n5-karai",
            "n5-atsui-2",
            "n5-tsumetai",
            "n5-nurui"
          ]
        },
        {
          "id": "describing-things-adjectives",
          "title": "な-adjectives",
          "words": [
            "n5-nigiyaka",
            "n5-yuumei",
            "n5-benri",
            "n5-taisetsu",
            "n5-rippa",
            "n5-daijoubu"
          ]
        },
        {
          "id": "describing-things-likes-skills",
          "title": "Likes and skills",
          "words": [
            "n5-kirai",
            "n5-daisuki",
            "n5-jouzu",
            "n5-heta",
            "n5-totemo",
            "n5-donna",
            "n5-soujisuru"
          ]
        },
        {
          "id": "describing-things-things-people",
          "title": "Things and people",
          "words": [
            "n5-hoteru",
            "vocab-biru",
            "n5-kutsu",
            "vocab-jaketto",
            "n5-ao",
            "n5-uta",
            "n5-atama",
            "n5-sei"
          ]
        },
        {
          "id": "describing-things-descriptions-extra",
          "title": "Describing people and feelings",
          "words": [
            "vocab-ijiwaru",
            "vocab-shinsetsu",
            "vocab-suteki",
            "vocab-sabishii",
            "vocab-nemui",
            "vocab-daikirai",
            "vocab-atamagaii",
            "vocab-segatakai",
            "vocab-segahikui",
            "vocab-iiko"
          ]
        }
      ]
    },
    {
      "id": "people",
      "number": 12,
      "kind": "topic",
      "afterGrammarUnit": "describing-things",
      "title": "People and family",
      "description": "Your family, other people's families and the people around you.",
      "lessons": [
        {
          "id": "people-my-family",
          "title": "My family",
          "words": [
            "n5-ryoushin",
            "n5-chichi",
            "n5-haha",
            "n5-ani",
            "n5-ane",
            "n5-otouto",
            "n5-imouto",
            "n5-jibun",
            "vocab-kanai"
          ],
          "review": [
            "n5-kazoku",
            "n5-kyoudai"
          ]
        },
        {
          "id": "people-someone-else-family",
          "title": "Someone else's family",
          "words": [
            "n5-otousan",
            "n5-oniisan",
            "n5-oneesan",
            "n5-okusan",
            "n5-ojisan",
            "n5-obasan",
            "n5-ojiisan",
            "n5-obaasan",
            "vocab-goshujin",
            "vocab-imoutosan",
            "vocab-otoutosan"
          ],
          "review": [
            "n5-okaasan"
          ]
        },
        {
          "id": "people-people-around-us",
          "title": "People around us",
          "words": [
            "n5-otoko",
            "n5-onna",
            "n5-otokonoko",
            "n5-onnanoko",
            "n5-kodomo",
            "kanji-foundation-ko",
            "n5-otona",
            "kanji-foundation-yuujin"
          ]
        },
        {
          "id": "people-groups-jobs",
          "title": "Groups and jobs",
          "words": [
            "n5-minasan",
            "n5-tachi",
            "n5-kata",
            "n5-katei",
            "n5-keikan",
            "n5-omawarisan"
          ]
        },
        {
          "id": "people-occupations-extra",
          "title": "More occupations",
          "words": [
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
            "vocab-keisatsukan"
          ]
        },
        {
          "id": "people-relationships-extra",
          "title": "People and relationships",
          "words": [
            "vocab-kare",
            "vocab-kanojo",
            "vocab-otto",
            "vocab-tsuma",
            "vocab-okanemochi",
            "vocab-yuumeijin"
          ]
        }
      ]
    },
    {
      "id": "te-form",
      "number": 13,
      "kind": "grammar",
      "grammarUnit": "te-form",
      "title": "The て-form",
      "description": "Opening and closing, asking politely, rules, washing and phones.",
      "lessons": [
        {
          "id": "te-form-open-close-off",
          "title": "Open, close, on and off",
          "words": [
            "n5-akeru",
            "n5-shimeru",
            "n5-aku",
            "n5-shimaru",
            "n5-tsukeru",
            "n5-kesu",
            "n5-kieru",
            "n5-denki",
            "kanji-foundation-aku"
          ]
        },
        {
          "id": "te-form-asking-politely",
          "title": "Asking politely",
          "words": [
            "n5-douzo",
            "n5-tatsu",
            "n5-miseru",
            "n5-oshieru",
            "n5-kasu",
            "n5-kariru",
            "n5-ireru",
            "n5-dasu",
            "vocab-mou-ichido"
          ]
        },
        {
          "id": "te-form-rules",
          "title": "Rules",
          "words": [
            "n5-tabako",
            "n5-suu",
            "n5-iru-2",
            "n5-haru-2",
            "n5-osu",
            "n5-hiku",
            "n5-narabu",
            "n5-naraberu",
            "vocab-dame"
          ]
        },
        {
          "id": "te-form-washing-swimming",
          "title": "Washing and swimming",
          "words": [
            "n5-arau",
            "n5-shawaa",
            "n5-abiru",
            "n5-migaku",
            "n5-sekken",
            "n5-ofuro",
            "n5-puuru",
            "n5-hashiru",
            "n5-te"
          ]
        },
        {
          "id": "te-form-phones-messages-apologies",
          "title": "Phones, messages and apologies",
          "words": [
            "n5-kakeru-2",
            "n5-nyuusu",
            "n5-yobu",
            "vocab-meeru",
            "vocab-shitsurei-shimasu",
            "vocab-shitsurei-shimashita"
          ]
        },
        {
          "id": "te-form-helping-extra",
          "title": "Helping and bringing things",
          "words": [
            "vocab-isogu",
            "vocab-tetsudau",
            "vocab-mottekuru",
            "vocab-motteiku",
            "vocab-tsuretekuru",
            "vocab-suteru"
          ]
        }
      ]
    },
    {
      "id": "town",
      "number": 14,
      "kind": "topic",
      "afterGrammarUnit": "te-form",
      "title": "Around town",
      "description": "Getting around, directions, station exits and buildings in town.",
      "lessons": [
        {
          "id": "town-getting-around",
          "title": "Getting around",
          "words": [
            "n5-kuruma",
            "n5-chikatetsu",
            "n5-jidousha",
            "n5-takushii",
            "n5-hikouki",
            "n5-noru",
            "n5-oriru",
            "n5-tomaru"
          ],
          "review": [
            "vocab-basutei",
            "n5-jitensha"
          ]
        },
        {
          "id": "town-directions-near-far",
          "title": "Directions, near and far",
          "words": [
            "n5-michi",
            "n5-kado",
            "n5-kousaten",
            "n5-hashi",
            "n5-massugu",
            "n5-magaru",
            "n5-wataru",
            "n5-tooi",
            "n5-chikai",
            "vocab-tooku"
          ],
          "review": [
            "n5-aruku"
          ]
        },
        {
          "id": "town-compass-station-exits",
          "title": "Compass and station exits",
          "words": [
            "n5-kita",
            "n5-minami",
            "n5-higashi",
            "n5-nishi",
            "kanji-foundation-ekimae",
            "kanji-foundation-higashiguchi",
            "kanji-foundation-nishiguchi",
            "kanji-foundation-minamiguchi",
            "kanji-foundation-kitaguchi"
          ]
        },
        {
          "id": "town-buildings-town",
          "title": "Buildings in town",
          "words": [
            "n5-machi",
            "n5-mura",
            "n5-tatemono",
            "n5-yuubinkyoku",
            "n5-kouban",
            "n5-taishikan",
            "n5-kaisha",
            "n5-shokudou",
            "n5-mon",
            "n5-iriguchi",
            "n5-deguchi"
          ],
          "review": [
            "n5-ginkou",
            "n5-hoteru",
            "vocab-biru"
          ]
        },
        {
          "id": "town-outside-town",
          "title": "Outside the town",
          "words": [
            "n5-yama",
            "n5-kawa",
            "n5-umi",
            "n5-sora",
            "n5-saku",
            "n5-naku",
            "kanji-foundation-tsuchi",
            "kanji-foundation-ogawa"
          ]
        },
        {
          "id": "town-places-extra",
          "title": "Places and public services",
          "words": [
            "vocab-suupaa",
            "vocab-tera",
            "vocab-jinja",
            "vocab-bijutsukan",
            "vocab-tokoya",
            "vocab-biyouin",
            "vocab-onsen",
            "vocab-mizuumi",
            "vocab-shingou",
            "vocab-shiminbyouin"
          ]
        },
        {
          "id": "town-travel-extra",
          "title": "Transport and reservations",
          "words": [
            "vocab-fune",
            "vocab-shinkansen",
            "vocab-tsuaa",
            "vocab-tomaru",
            "vocab-yoyaku",
            "vocab-bin",
            "vocab-oufuku",
            "vocab-katamichi",
            "vocab-norikae"
          ]
        },
        {
          "id": "town-station-extra",
          "title": "At the station",
          "words": [
            "vocab-kaisatsu",
            "vocab-joushaken",
            "vocab-shiteiseki",
            "vocab-jiyuuseki",
            "vocab-kyuukou",
            "vocab-tokkyuu",
            "vocab-futsuu",
            "vocab-shuuden",
            "vocab-hoomu",
            "vocab-baiten",
            "vocab-teikiken",
            "vocab-gakuwari"
          ]
        },
        {
          "id": "town-tickets-extra",
          "title": "Tickets and train services",
          "words": [
            "vocab-kaisuuken",
            "vocab-kippuuriba",
            "vocab-kinensha",
            "vocab-senpatsu",
            "vocab-jihatsu",
            "vocab-bansen",
            "vocab-iki",
            "vocab-houmen"
          ]
        }
      ]
    },
    {
      "id": "te-iru",
      "number": 15,
      "kind": "grammar",
      "grammarUnit": "te-iru",
      "title": "Doing and being with ている",
      "description": "Putting things on, clothes, colours, living and working.",
      "lessons": [
        {
          "id": "te-iru-putting-things",
          "title": "Putting things on",
          "words": [
            "n5-kiru-2",
            "n5-haku",
            "n5-kaburu",
            "n5-kakeru",
            "n5-shimeru-2",
            "n5-nugu",
            "n5-megane",
            "n5-boushi",
            "n5-nekutai",
            "n5-poketto",
            "n5-botan"
          ]
        },
        {
          "id": "te-iru-clothes",
          "title": "Clothes",
          "words": [
            "n5-fuku-2",
            "n5-youfuku",
            "n5-shatsu",
            "n5-waishatsu",
            "n5-seetaa",
            "n5-kooto",
            "n5-uwagi",
            "n5-sebiro",
            "n5-sukaato",
            "n5-zubon",
            "n5-kutsushita"
          ]
        },
        {
          "id": "te-iru-colours",
          "title": "Colours",
          "words": [
            "n5-iro",
            "n5-aka",
            "n5-akai",
            "n5-aoi",
            "n5-kuro",
            "n5-kuroi",
            "n5-shiro",
            "n5-shiroi",
            "n5-kiiro",
            "n5-kiiroi",
            "n5-chairo",
            "n5-midori"
          ]
        },
        {
          "id": "te-iru-living-working-lasting",
          "title": "Living, working and lasting states",
          "words": [
            "n5-sumu",
            "n5-tsutomeru",
            "n5-kekkonsuru",
            "n5-umareru",
            "n5-kyoushitsu",
            "n5-kurasu",
            "vocab-arubaito",
            "kanji-foundation-shachou",
            "vocab-zutto",
            "n5-tsukareru",
            "n5-furu"
          ]
        },
        {
          "id": "te-iru-clothes-extra",
          "title": "More clothing",
          "words": [
            "vocab-tiishatsu",
            "vocab-jiinzu",
            "vocab-pantsu",
            "vocab-tebukuro"
          ]
        },
        {
          "id": "te-iru-colours-extra",
          "title": "More colours",
          "words": [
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
            "vocab-shirokuro"
          ]
        }
      ]
    },
    {
      "id": "home",
      "number": 16,
      "kind": "topic",
      "afterGrammarUnit": "te-iru",
      "title": "Home and everyday things",
      "description": "Rooms, everyday things and a few older household words.",
      "lessons": [
        {
          "id": "home-around-house",
          "title": "Around the house",
          "words": [
            "n5-apaato",
            "n5-genkan",
            "n5-rouka",
            "n5-kaidan",
            "n5-erebeetaa",
            "n5-daidokoro",
            "n5-otearai",
            "n5-sutoobu",
            "vocab-agaru",
            "vocab-eakon",
            "vocab-surippa",
            "vocab-gomen-kudasai"
          ]
        },
        {
          "id": "home-everyday-things",
          "title": "Everyday things",
          "words": [
            "n5-hako",
            "n5-kabin",
            "n5-hankachi",
            "n5-nimotsu",
            "n5-kami",
            "n5-chizu",
            "n5-reizouko",
            "vocab-tisshu-peepaa",
            "vocab-toiretto-peepaa"
          ]
        },
        {
          "id": "home-older-household-words",
          "title": "Older household words",
          "words": [
            "n5-haizara",
            "n5-macchi",
            "n5-firumu",
            "n5-rajiokase",
            "n5-teepurekoodaa",
            "n5-rekoodo",
            "vocab-shiidii",
            "vocab-diibuidii"
          ]
        },
        {
          "id": "home-home-extra",
          "title": "Living with other people",
          "words": [
            "vocab-ruumumeeto",
            "vocab-hoomusutei",
            "vocab-hosutofamirii",
            "vocab-omocha"
          ]
        }
      ]
    },
    {
      "id": "casual-speech",
      "number": 17,
      "kind": "grammar",
      "grammarUnit": "casual-speech",
      "title": "Casual speech",
      "description": "Saying and thinking, why and already, and casual reactions.",
      "lessons": [
        {
          "id": "casual-speech-saying-thinking",
          "title": "Saying and thinking",
          "words": [
            "vocab-omou",
            "n5-iu",
            "n5-kotaeru",
            "n5-tanomu",
            "n5-wasureru",
            "n5-oboeru",
            "n5-narau",
            "n5-komaru",
            "vocab-kangaeru",
            "n5-utau",
            "vocab-nitsuite"
          ]
        },
        {
          "id": "casual-speech-why-not-yet",
          "title": "Why, not yet and already",
          "words": [
            "n5-doushite",
            "n5-naze",
            "n5-mada",
            "n5-mou",
            "n5-ikaga",
            "n5-nai",
            "kanji-foundation-hitokoto"
          ]
        },
        {
          "id": "casual-speech-reactions-fillers",
          "title": "Reactions and fillers",
          "words": [
            "vocab-a",
            "vocab-e-surprise",
            "vocab-ee-filler",
            "vocab-uun-hmm",
            "vocab-mochiron",
            "vocab-dakara",
            "vocab-gomen",
            "vocab-arigatou"
          ]
        },
        {
          "id": "casual-speech-speech-extra",
          "title": "Decisions and conversations",
          "words": [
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
            "vocab-yokattara"
          ]
        },
        {
          "id": "casual-speech-replies-extra",
          "title": "Useful replies",
          "words": [
            "vocab-kekkoudesu",
            "vocab-hontoudesuka",
            "vocab-zannendesune",
            "vocab-kanpai",
            "vocab-maamaa",
            "vocab-hisashiburi"
          ]
        }
      ]
    },
    {
      "id": "casual-past",
      "number": 18,
      "kind": "grammar",
      "grammarUnit": "casual-past",
      "title": "The casual past",
      "description": "Chores, hobbies and things you have done.",
      "lessons": [
        {
          "id": "casual-past-chores-hobbies-experiences",
          "title": "Chores, hobbies and experiences",
          "words": [
            "n5-sentaku",
            "n5-noboru",
            "n5-tobu",
            "n5-hiku-2",
            "n5-gitaa",
            "n5-e",
            "vocab-anime",
            "kanji-foundation-dokusho",
            "vocab-omiyage",
            "vocab-nanika"
          ]
        },
        {
          "id": "casual-past-experiences-extra",
          "title": "Experiences and interests",
          "words": [
            "vocab-ryokousuru",
            "vocab-ryuugakusuru",
            "vocab-shoukaisuru",
            "vocab-odoru",
            "vocab-kau",
            "vocab-yameru",
            "vocab-saboru",
            "vocab-shiai"
          ]
        },
        {
          "id": "casual-past-culture-extra",
          "title": "Traditional activities",
          "words": [
            "vocab-kabuki",
            "vocab-kadou",
            "vocab-sadou",
            "vocab-kendou",
            "vocab-sumou",
            "vocab-nou",
            "vocab-bunraku"
          ]
        }
      ]
    },
    {
      "id": "comparing-changing",
      "number": 19,
      "kind": "grammar",
      "grammarUnit": "comparing-changing",
      "title": "Comparing and changing",
      "description": "Which is more, opposites and getting better.",
      "lessons": [
        {
          "id": "comparing-changing-which-is-more",
          "title": "Which is more",
          "words": [
            "n5-docchi",
            "n5-motto",
            "n5-onaji",
            "n5-hoka",
            "n5-iya",
            "n5-naru",
            "n5-dandan",
            "vocab-hou"
          ]
        },
        {
          "id": "comparing-changing-opposites-getting-better",
          "title": "Opposites and getting better",
          "words": [
            "n5-tsuyoi",
            "n5-yowai",
            "n5-omoi",
            "n5-karui",
            "n5-sukunai",
            "n5-kaze-2"
          ]
        },
        {
          "id": "comparing-changing-changing-extra",
          "title": "Life and change",
          "words": [
            "vocab-futoru",
            "vocab-yaseru",
            "vocab-shusshin",
            "vocab-seikatsu",
            "vocab-sekai",
            "vocab-konogoro",
            "vocab-kondo",
            "vocab-oi",
            "vocab-osokunaru"
          ]
        }
      ]
    },
    {
      "id": "wants-plans-advice",
      "number": 20,
      "kind": "grammar",
      "grammarUnit": "wants-plans-advice",
      "title": "Wants, plans and advice",
      "description": "Wants and plans, and advice when you're ill.",
      "lessons": [
        {
          "id": "wants-plans-advice-wants-plans",
          "title": "Wants and plans",
          "words": [
            "n5-hoshii",
            "n5-garu",
            "n5-yaru",
            "n5-yukkurito",
            "vocab-yume",
            "vocab-dokoka"
          ]
        },
        {
          "id": "wants-plans-advice-advice-ill",
          "title": "Advice when you're ill",
          "words": [
            "n5-byouki",
            "n5-kusuri",
            "n5-itai",
            "n5-abunai",
            "n5-shinu",
            "n5-byouin"
          ]
        },
        {
          "id": "wants-plans-advice-health-extra",
          "title": "Symptoms and getting well",
          "words": [
            "vocab-infuruenza",
            "vocab-arerugii",
            "vocab-seki",
            "vocab-nodo",
            "vocab-netsu",
            "vocab-kega",
            "vocab-futsukayoi",
            "vocab-hoomushikku",
            "vocab-odaijini"
          ]
        },
        {
          "id": "wants-plans-advice-plans-extra",
          "title": "Plans and responsibilities",
          "words": [
            "vocab-tsumori",
            "vocab-shourai",
            "vocab-youji",
            "vocab-tsugougawarui",
            "vocab-dekirudake",
            "vocab-mousugu",
            "vocab-kinchousuru",
            "vocab-shinpaisuru",
            "vocab-chikokusuru",
            "vocab-daiettosuru"
          ]
        },
        {
          "id": "wants-plans-advice-clinic-extra",
          "title": "At the clinic",
          "words": [
            "vocab-taionkei",
            "vocab-chuusha",
            "vocab-shujutsu",
            "vocab-rentogen",
            "vocab-kouseibusshitsu",
            "vocab-tenteki",
            "vocab-hoken",
            "vocab-naikai",
            "vocab-gekai",
            "vocab-shikai"
          ]
        },
        {
          "id": "wants-plans-advice-doctors-extra",
          "title": "Medical specialists",
          "words": [
            "vocab-gankai",
            "vocab-meisha",
            "vocab-jibikai",
            "vocab-hifukai",
            "vocab-seikeigekai",
            "vocab-sanfujinkai"
          ]
        },
        {
          "id": "wants-plans-advice-symptoms-phrases-extra",
          "title": "Describing symptoms",
          "words": [
            "vocab-kazewohiku",
            "vocab-kusuriwonomu",
            "vocab-genkiganai",
            "vocab-netsugaaru",
            "vocab-sekigaderu",
            "vocab-nodogakawaku",
            "vocab-onakagasuku",
            "vocab-kaogaaoi"
          ]
        }
      ]
    },
    {
      "id": "guessing-explaining",
      "number": 21,
      "kind": "grammar",
      "grammarUnit": "guessing-explaining",
      "title": "Guessing and explaining",
      "description": "Weather forecasts, maybe, and, but.",
      "lessons": [
        {
          "id": "guessing-explaining-weather-forecasts",
          "title": "Weather forecasts",
          "words": [
            "n5-hareru",
            "n5-kumoru",
            "n5-kaze",
            "n5-fuku",
            "kanji-foundation-ooame",
            "vocab-kion",
            "vocab-tenkiyohou",
            "vocab-kuuki"
          ]
        },
        {
          "id": "guessing-explaining-maybe-but",
          "title": "Maybe, and, but",
          "words": [
            "n5-tabun",
            "n5-hanashi",
            "n5-soushite",
            "n5-soredeha",
            "n5-aa",
            "n5-onaka",
            "vocab-deshou"
          ]
        }
      ]
    },
    {
      "id": "describing-sentences",
      "number": 22,
      "kind": "grammar",
      "grammarUnit": "describing-sentences",
      "title": "Describing with whole sentences",
      "description": "The body, shapes and looks.",
      "lessons": [
        {
          "id": "describing-sentences-body",
          "title": "The body",
          "words": [
            "n5-karada",
            "n5-kao",
            "n5-me",
            "n5-mimi",
            "n5-hana-2",
            "n5-kuchi",
            "n5-ha",
            "n5-ashi",
            "n5-koe",
            "kanji-foundation-hidarite",
            "kanji-foundation-migite"
          ]
        },
        {
          "id": "describing-sentences-shapes-looks-places",
          "title": "Shapes, looks and places",
          "words": [
            "n5-futoi",
            "n5-hosoi",
            "n5-marui",
            "n5-usui",
            "n5-atsui-3",
            "n5-tate",
            "n5-wakai",
            "n5-tokoro",
            "n5-saki"
          ]
        },
        {
          "id": "describing-sentences-body-extra",
          "title": "More parts of the body",
          "words": [
            "vocab-kami",
            "vocab-kata",
            "vocab-kubi",
            "vocab-senaka",
            "vocab-oshiri",
            "vocab-mune",
            "vocab-yubi",
            "vocab-mayuge",
            "vocab-kinpatsu"
          ]
        }
      ]
    },
    {
      "id": "giving-receiving",
      "number": 23,
      "kind": "grammar",
      "grammarUnit": "giving-receiving",
      "title": "Giving and receiving",
      "description": "Gifts, letters and post.",
      "lessons": [
        {
          "id": "giving-receiving-giving-receiving",
          "title": "Giving and receiving",
          "words": [
            "n5-ageru",
            "vocab-kureru",
            "vocab-morau",
            "vocab-purezento",
            "n5-watasu",
            "n5-kaesu",
            "n5-nakusu",
            "n5-hana"
          ]
        },
        {
          "id": "giving-receiving-letters-post",
          "title": "Letters and post",
          "words": [
            "n5-tegami",
            "n5-hagaki",
            "n5-fuutou",
            "n5-kitte",
            "n5-posuto",
            "vocab-okuru",
            "vocab-kozutsumi",
            "vocab-koukuubin",
            "vocab-funabin",
            "vocab-sokutatsu",
            "vocab-kakitome",
            "vocab-madoguchi"
          ]
        }
      ]
    },
    {
      "id": "linking-contrasting",
      "number": 24,
      "kind": "grammar",
      "grammarUnit": "linking-contrasting",
      "title": "Linking and contrasting",
      "description": "Describing places: dark, narrow, dirty and noisy.",
      "lessons": [
        {
          "id": "linking-contrasting-describing-places",
          "title": "Describing places",
          "words": [
            "n5-kurai",
            "n5-semai",
            "n5-kitanai",
            "n5-urusai",
            "n5-ooi"
          ]
        },
        {
          "id": "linking-contrasting-connections-extra",
          "title": "Reasons and contrasts",
          "words": [
            "vocab-kara",
            "vocab-node",
            "vocab-ga"
          ]
        }
      ]
    },
    {
      "id": "must-dont-have-to",
      "number": 25,
      "kind": "grammar",
      "grammarUnit": "must-dont-have-to",
      "title": "Must and don't have to",
      "description": "Arriving and leaving on time, putting things down and putting up an umbrella.",
      "lessons": [
        {
          "id": "must-dont-have-to-travelling-time",
          "title": "Travelling on time",
          "words": [
            "n5-tsuku",
            "n5-deru",
            "n5-oku",
            "n5-sasu"
          ]
        }
      ]
    },
    {
      "id": "someone-until-too-much",
      "number": 26,
      "kind": "grammar",
      "grammarUnit": "someone-until-too-much",
      "title": "Someone, until, too much",
      "description": "Someone, all through, and the words on the test paper.",
      "lessons": [
        {
          "id": "someone-until-too-much-someone-all-through",
          "title": "Someone, all through, too much",
          "words": [
            "n5-dareka",
            "n5-iroiro",
            "n5-joubu",
            "n5-juu-2",
            "n5-chuu",
            "vocab-nanimo"
          ]
        },
        {
          "id": "someone-until-too-much-test-paper",
          "title": "On the test paper",
          "words": [
            "vocab-kaitou-youshi",
            "vocab-mondai-youshi",
            "vocab-mondairei",
            "vocab-kotaekata",
            "vocab-yajirushi"
          ]
        },
        {
          "id": "someone-until-too-much-class-language-extra",
          "title": "Language used in class",
          "words": [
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
            "vocab-teineinaiikata"
          ]
        }
      ]
    }
  ],
  "LEGACY_KANJI_ONLY_WORDS": [
    "kanji-foundation-isshou",
    "kanji-foundation-kazan",
    "kanji-foundation-suichuu",
    "kanji-foundation-meijin",
    "kanji-foundation-kokuritsu",
    "kanji-foundation-ten",
    "kanji-foundation-jinkou"
  ],
  "GENKI_LESSONS": {
    "anata": [
      4
    ],
    "asa": [
      3
    ],
    "ashita": [
      3,
      4
    ],
    "atarashii": [
      5
    ],
    "chiisai": [
      5
    ],
    "doko": [
      2
    ],
    "furui": [
      5
    ],
    "gakkou": [
      3
    ],
    "gakusei": [
      1
    ],
    "hanasu": [
      3
    ],
    "hito": [
      4
    ],
    "hon": [
      2
    ],
    "ie": [
      3
    ],
    "ii": [
      3
    ],
    "iku": [
      3
    ],
    "ima": [
      1
    ],
    "jikan": [
      4
    ],
    "kaeru": [
      3
    ],
    "kaku": [
      4
    ],
    "kanji-foundation-ippun": [
      1
    ],
    "kanji-foundation-juuyokka": [
      4
    ],
    "kanji-foundation-koukou": [
      1
    ],
    "kanji-foundation-kugatsu": [
      4
    ],
    "kanji-foundation-kuji": [
      1
    ],
    "kanji-foundation-me-ordinal": [
      6,
      7
    ],
    "kanji-foundation-sanpun": [
      1
    ],
    "kanji-foundation-shachou": [
      11
    ],
    "kanji-foundation-shichigatsu": [
      4
    ],
    "kanji-foundation-shigatsu": [
      4
    ],
    "kanji-foundation-yoji": [
      1
    ],
    "kiku": [
      3,
      5
    ],
    "kinou": [
      4
    ],
    "kore": [
      2
    ],
    "kuru": [
      3
    ],
    "kyou": [
      3,
      4
    ],
    "miru": [
      3
    ],
    "mizu": [
      3
    ],
    "n5-akai": [
      9
    ],
    "n5-akeru": [
      6
    ],
    "n5-aki": [
      10
    ],
    "n5-amai": [
      12
    ],
    "n5-amari": [
      3
    ],
    "n5-ame": [
      8
    ],
    "n5-ane": [
      7
    ],
    "n5-ano": [
      1,
      2
    ],
    "n5-aoi": [
      9
    ],
    "n5-apaato": [
      7
    ],
    "n5-arau": [
      8
    ],
    "n5-are": [
      2
    ],
    "n5-aru": [
      4
    ],
    "n5-aru-2": [
      4
    ],
    "n5-aruku": [
      10,
      12
    ],
    "n5-asagohan": [
      3
    ],
    "n5-asatte": [
      4,
      8
    ],
    "n5-ashi": [
      7,
      12
    ],
    "n5-asobu": [
      6
    ],
    "n5-asoko": [
      2
    ],
    "n5-atama": [
      7
    ],
    "n5-atatakai": [
      10
    ],
    "n5-ato": [
      11
    ],
    "n5-atsui": [
      5
    ],
    "n5-atsui-2": [
      5
    ],
    "n5-au": [
      4
    ],
    "n5-ban-2": [
      11
    ],
    "n5-bangohan": [
      3
    ],
    "n5-bangou": [
      1
    ],
    "n5-basu": [
      5
    ],
    "n5-benkyousuru": [
      3
    ],
    "n5-benri": [
      7
    ],
    "n5-boushi": [
      2
    ],
    "n5-byouin": [
      4
    ],
    "n5-byouki": [
      9,
      12
    ],
    "n5-chichi": [
      7
    ],
    "n5-chikaku": [
      4
    ],
    "n5-chikatetsu": [
      10
    ],
    "n5-chotto": [
      3
    ],
    "n5-daigaku": [
      1
    ],
    "n5-daijoubu": [
      5
    ],
    "n5-daisuki": [
      5
    ],
    "n5-dake": [
      11
    ],
    "n5-dare": [
      2
    ],
    "n5-deguchi": [
      10
    ],
    "n5-dekakeru": [
      5
    ],
    "n5-demo": [
      3
    ],
    "n5-denki": [
      2,
      6
    ],
    "n5-densha": [
      6
    ],
    "n5-denwa": [
      1
    ],
    "n5-depaato": [
      4
    ],
    "n5-deru": [
      9
    ],
    "n5-do": [
      12
    ],
    "n5-doa": [
      2
    ],
    "n5-docchi": [
      10
    ],
    "n5-dochira": [
      10
    ],
    "n5-donna": [
      5
    ],
    "n5-dono": [
      2
    ],
    "n5-dore": [
      2
    ],
    "n5-doumo": [
      2
    ],
    "n5-doushite": [
      4
    ],
    "n5-douzo": [
      2
    ],
    "n5-doyoubi": [
      3,
      4
    ],
    "n5-ee": [
      1
    ],
    "n5-eiga": [
      3
    ],
    "n5-eigo": [
      1
    ],
    "n5-eki": [
      10
    ],
    "n5-en": [
      2
    ],
    "n5-enpitsu": [
      2
    ],
    "n5-fuku-2": [
      12
    ],
    "n5-fun": [
      1
    ],
    "n5-furu": [
      8
    ],
    "n5-futari": [
      7,
      11
    ],
    "n5-futatsu": [
      6,
      9
    ],
    "n5-futsuka": [
      4
    ],
    "n5-fuyu": [
      8
    ],
    "n5-gaikoku": [
      11
    ],
    "n5-gawa": [
      6
    ],
    "n5-genki": [
      5
    ],
    "n5-getsuyoubi": [
      4
    ],
    "n5-ginkou": [
      2
    ],
    "n5-gitaa": [
      9
    ],
    "n5-go-2": [
      1
    ],
    "n5-gogo": [
      1
    ],
    "n5-gohan": [
      4
    ],
    "n5-gozen": [
      1
    ],
    "n5-gyuunyuu": [
      10
    ],
    "n5-ha": [
      7,
      12
    ],
    "n5-hagaki": [
      5
    ],
    "n5-haha": [
      7
    ],
    "n5-hai": [
      1
    ],
    "n5-hairu": [
      6
    ],
    "n5-hajimaru": [
      9
    ],
    "n5-hajimete": [
      12
    ],
    "n5-haku": [
      7
    ],
    "n5-han": [
      1
    ],
    "n5-hana": [
      12
    ],
    "n5-hana-2": [
      7
    ],
    "n5-hare": [
      12
    ],
    "n5-haru": [
      10
    ],
    "n5-hashi": [
      8
    ],
    "n5-hashi-2": [
      8
    ],
    "n5-hatachi": [
      1
    ],
    "n5-hataraku": [
      11
    ],
    "n5-hatsuka": [
      4
    ],
    "n5-hayai": [
      3,
      10
    ],
    "n5-hayai-2": [
      7,
      10
    ],
    "n5-heta": [
      8
    ],
    "n5-heya": [
      5
    ],
    "n5-hidari": [
      4,
      6
    ],
    "n5-higashi": [
      6
    ],
    "n5-hikouki": [
      5
    ],
    "n5-hiku-2": [
      9
    ],
    "n5-hima": [
      5
    ],
    "n5-hirugohan": [
      3
    ],
    "n5-hitori": [
      7
    ],
    "n5-hitotsu": [
      6,
      9
    ],
    "n5-hoka": [
      11
    ],
    "n5-hon": [
      2
    ],
    "n5-hoteru": [
      4
    ],
    "n5-ichiban": [
      10
    ],
    "n5-ikura": [
      2
    ],
    "n5-imi": [
      11,
      12
    ],
    "n5-imouto": [
      1,
      7
    ],
    "n5-inu": [
      4
    ],
    "n5-iriguchi": [
      10
    ],
    "n5-iro": [
      9
    ],
    "n5-iru": [
      4
    ],
    "n5-iru-2": [
      4,
      8
    ],
    "n5-isha": [
      1,
      10
    ],
    "n5-isogashii": [
      5
    ],
    "n5-isu": [
      2,
      4
    ],
    "n5-itai": [
      12
    ],
    "n5-itsu": [
      3
    ],
    "n5-itsuka": [
      4
    ],
    "n5-itsumo": [
      8
    ],
    "n5-itsutsu": [
      9
    ],
    "n5-iu": [
      8
    ],
    "n5-ja": [
      2
    ],
    "n5-ji": [
      1
    ],
    "n5-jikan": [
      4
    ],
    "n5-jin": [
      1
    ],
    "n5-jisho": [
      2
    ],
    "n5-jitensha": [
      2
    ],
    "n5-jouzu": [
      8
    ],
    "n5-jugyou": [
      11
    ],
    "n5-kaban": [
      2
    ],
    "n5-kaburu": [
      7
    ],
    "n5-kado": [
      6
    ],
    "n5-kaesu": [
      6
    ],
    "n5-kagetsu": [
      4,
      10
    ],
    "n5-kaidan": [
      10
    ],
    "n5-kaimono": [
      4
    ],
    "n5-kaisha": [
      7
    ],
    "n5-kakaru": [
      10
    ],
    "n5-kakeru-2": [
      7
    ],
    "n5-kamera": [
      8
    ],
    "n5-kanji": [
      6
    ],
    "n5-kao": [
      7,
      10
    ],
    "n5-kariru": [
      6
    ],
    "n5-kasa": [
      2
    ],
    "n5-katakana": [
      11
    ],
    "n5-kau": [
      4
    ],
    "n5-kawa": [
      11
    ],
    "n5-kawaii": [
      7
    ],
    "n5-kayoubi": [
      4
    ],
    "n5-kaze-2": [
      12
    ],
    "n5-kazoku": [
      7
    ],
    "n5-kekkonsuru": [
      7
    ],
    "n5-kesa": [
      8
    ],
    "n5-kiiroi": [
      9
    ],
    "n5-kinyoubi": [
      4
    ],
    "n5-kippu": [
      5
    ],
    "n5-kirai": [
      5
    ],
    "n5-kirei": [
      5
    ],
    "n5-kiru": [
      8
    ],
    "n5-kiru-2": [
      7
    ],
    "n5-kissaten": [
      12
    ],
    "n5-kita": [
      6
    ],
    "n5-kitte": [
      5
    ],
    "n5-kochira": [
      11
    ],
    "n5-kodomo": [
      4
    ],
    "n5-koko": [
      2
    ],
    "n5-kokonoka": [
      4
    ],
    "n5-kokonotsu": [
      9
    ],
    "n5-konban": [
      3
    ],
    "n5-kongetsu": [
      4,
      8
    ],
    "n5-kono": [
      2
    ],
    "n5-konshuu": [
      4,
      6
    ],
    "n5-koohii": [
      3
    ],
    "n5-koro": [
      3
    ],
    "n5-kotoshi": [
      4,
      10
    ],
    "n5-kouen": [
      4
    ],
    "n5-kuchi": [
      7
    ],
    "n5-kudasai": [
      2
    ],
    "n5-kumori": [
      12
    ],
    "n5-kuni": [
      7
    ],
    "n5-kurai-2": [
      4
    ],
    "n5-kurasu": [
      4
    ],
    "n5-kuroi": [
      9
    ],
    "n5-kuruma": [
      7
    ],
    "n5-kusuri": [
      9
    ],
    "n5-kutsu": [
      2
    ],
    "n5-kyonen": [
      4,
      9
    ],
    "n5-kyoudai": [
      7
    ],
    "n5-machi": [
      4
    ],
    "n5-mada": [
      8
    ],
    "n5-mado": [
      2,
      6
    ],
    "n5-mae": [
      4,
      10
    ],
    "n5-mae-2": [
      4
    ],
    "n5-magaru": [
      6
    ],
    "n5-mai": [
      5
    ],
    "n5-maiban": [
      3
    ],
    "n5-mainichi": [
      3
    ],
    "n5-maishuu": [
      8
    ],
    "n5-massugu": [
      6
    ],
    "n5-matsu": [
      4
    ],
    "n5-me": [
      7
    ],
    "n5-megane": [
      7
    ],
    "n5-midori": [
      9
    ],
    "n5-migi": [
      4,
      6
    ],
    "n5-mijikai": [
      7
    ],
    "n5-mikka": [
      4
    ],
    "n5-mimi": [
      7
    ],
    "n5-minami": [
      6
    ],
    "n5-minna": [
      8,
      9
    ],
    "n5-mittsu": [
      9
    ],
    "n5-mokuyoubi": [
      4
    ],
    "n5-mono": [
      12
    ],
    "n5-moshimoshi": [
      7
    ],
    "n5-motsu": [
      6
    ],
    "n5-motto": [
      11
    ],
    "n5-mou": [
      9
    ],
    "n5-muika": [
      4
    ],
    "n5-muttsu": [
      9
    ],
    "n5-muzukashii": [
      5
    ],
    "n5-nagai": [
      7
    ],
    "n5-naka": [
      4
    ],
    "n5-nakusu": [
      12
    ],
    "n5-nan": [
      1
    ],
    "n5-nanatsu": [
      9
    ],
    "n5-nanoka": [
      4
    ],
    "n5-narau": [
      11
    ],
    "n5-naru": [
      10
    ],
    "n5-natsu": [
      8
    ],
    "n5-neko": [
      4
    ],
    "n5-nen": [
      10
    ],
    "n5-neru": [
      3
    ],
    "n5-ni": [
      4,
      12
    ],
    "n5-nichi": [
      4,
      12
    ],
    "n5-nichiyoubi": [
      3,
      4
    ],
    "n5-nigiyaka": [
      5
    ],
    "n5-niku": [
      2
    ],
    "n5-nimotsu": [
      6
    ],
    "n5-nin": [
      7
    ],
    "n5-nishi": [
      6
    ],
    "n5-noboru": [
      11
    ],
    "n5-nomimono": [
      5
    ],
    "n5-nooto": [
      2
    ],
    "n5-noru": [
      5
    ],
    "n5-obaasan": [
      7
    ],
    "n5-obentou": [
      9
    ],
    "n5-oboeru": [
      9
    ],
    "n5-ocha": [
      3
    ],
    "n5-ofuro": [
      6
    ],
    "n5-oishii": [
      2
    ],
    "n5-ojiisan": [
      7
    ],
    "n5-okaasan": [
      1,
      2
    ],
    "n5-okane": [
      6
    ],
    "n5-okashi": [
      11
    ],
    "n5-okiru": [
      3
    ],
    "n5-omoshiroi": [
      5
    ],
    "n5-onaka": [
      7,
      12
    ],
    "n5-oneesan": [
      1,
      7
    ],
    "n5-ongaku": [
      3
    ],
    "n5-oniisan": [
      1,
      7
    ],
    "n5-onnanoko": [
      11
    ],
    "n5-ooi": [
      12
    ],
    "n5-oriru": [
      6
    ],
    "n5-osake": [
      3
    ],
    "n5-oshieru": [
      6
    ],
    "n5-osoi": [
      6,
      10
    ],
    "n5-otearai": [
      12
    ],
    "n5-otokonoko": [
      11
    ],
    "n5-ototoi": [
      4
    ],
    "n5-ototoshi": [
      4
    ],
    "n5-otousan": [
      1,
      2
    ],
    "n5-otouto": [
      1
    ],
    "n5-owaru": [
      9
    ],
    "n5-oyogu": [
      5
    ],
    "n5-paatii": [
      8
    ],
    "n5-pan": [
      4
    ],
    "n5-peeji": [
      6,
      11
    ],
    "n5-pen": [
      2
    ],
    "n5-raigetsu": [
      4,
      8
    ],
    "n5-rainen": [
      4,
      6
    ],
    "n5-raishuu": [
      4,
      6
    ],
    "n5-renshuusuru": [
      10
    ],
    "n5-resutoran": [
      4
    ],
    "n5-ryokou": [
      5
    ],
    "n5-ryuugakusei": [
      1
    ],
    "n5-sai": [
      1
    ],
    "n5-saifu": [
      2
    ],
    "n5-sakana": [
      2
    ],
    "n5-sakubun": [
      9
    ],
    "n5-samui": [
      5
    ],
    "n5-san": [
      1
    ],
    "n5-san-2": [
      12
    ],
    "n5-sanposuru": [
      9
    ],
    "n5-sarainen": [
      4
    ],
    "n5-semai": [
      12
    ],
    "n5-sengetsu": [
      4,
      9
    ],
    "n5-senshuu": [
      4
    ],
    "n5-shashin": [
      4
    ],
    "n5-shatsu": [
      10
    ],
    "n5-shawaa": [
      6
    ],
    "n5-shigoto": [
      1,
      8
    ],
    "n5-shimeru": [
      6
    ],
    "n5-shinbun": [
      2
    ],
    "n5-shinu": [
      6
    ],
    "n5-shiroi": [
      9
    ],
    "n5-shiru": [
      7
    ],
    "n5-shita": [
      4
    ],
    "n5-shitsumon": [
      11
    ],
    "n5-shizuka": [
      5
    ],
    "n5-shokudou": [
      7
    ],
    "n5-shukudai": [
      5,
      11
    ],
    "n5-shuukan": [
      4,
      10
    ],
    "n5-soko": [
      2
    ],
    "n5-sono": [
      2
    ],
    "n5-sorekara": [
      5
    ],
    "n5-soto": [
      11
    ],
    "n5-sou": [
      1
    ],
    "n5-soujisuru": [
      8
    ],
    "n5-soushite": [
      11
    ],
    "n5-suguni": [
      6
    ],
    "n5-suiyoubi": [
      4
    ],
    "n5-sumu": [
      7
    ],
    "n5-supootsu": [
      3
    ],
    "n5-suru": [
      3
    ],
    "n5-suwaru": [
      6
    ],
    "n5-suzushii": [
      10
    ],
    "n5-tabemono": [
      5
    ],
    "n5-tabun": [
      12
    ],
    "n5-taihen": [
      6
    ],
    "n5-takai": [
      2
    ],
    "n5-takusan": [
      4
    ],
    "n5-tamago": [
      8
    ],
    "n5-tanjoubi": [
      5
    ],
    "n5-tanoshii": [
      5
    ],
    "n5-tatsu": [
      6
    ],
    "n5-te": [
      7
    ],
    "n5-tegami": [
      4
    ],
    "n5-tenki": [
      5
    ],
    "n5-terebi": [
      3
    ],
    "n5-tesuto": [
      5
    ],
    "n5-to": [
      4
    ],
    "n5-toire": [
      2
    ],
    "n5-tokei": [
      2
    ],
    "n5-toki": [
      1,
      4
    ],
    "n5-tokidoki": [
      3
    ],
    "n5-tokoro": [
      8
    ],
    "n5-tomodachi": [
      1
    ],
    "n5-tonari": [
      4
    ],
    "n5-tooka": [
      4
    ],
    "n5-toriniku": [
      8
    ],
    "n5-toru": [
      11
    ],
    "n5-toru-2": [
      4
    ],
    "n5-toshokan": [
      2
    ],
    "n5-totemo": [
      5
    ],
    "n5-tsugi": [
      6,
      10
    ],
    "n5-tsuitachi": [
      4
    ],
    "n5-tsukareru": [
      11
    ],
    "n5-tsukau": [
      6
    ],
    "n5-tsukeru": [
      6
    ],
    "n5-tsukue": [
      2,
      4
    ],
    "n5-tsukuru": [
      8
    ],
    "n5-tsumaranai": [
      5
    ],
    "n5-tsumetai": [
      10
    ],
    "n5-tsutomeru": [
      7
    ],
    "n5-uchi": [
      3
    ],
    "n5-ue": [
      4
    ],
    "n5-umi": [
      5
    ],
    "n5-ushiro": [
      4,
      10
    ],
    "n5-uta": [
      7
    ],
    "n5-utau": [
      7
    ],
    "n5-wakai": [
      9
    ],
    "n5-wakaru": [
      4
    ],
    "n5-wasureru": [
      6
    ],
    "n5-wataru": [
      6
    ],
    "n5-wotoo": [
      9
    ],
    "n5-yama": [
      11
    ],
    "n5-yaru": [
      5
    ],
    "n5-yasai": [
      2
    ],
    "n5-yasashii": [
      5
    ],
    "n5-yasui": [
      5
    ],
    "n5-yasumi": [
      5
    ],
    "n5-yasumu": [
      6
    ],
    "n5-yattsu": [
      9
    ],
    "n5-yokka": [
      4
    ],
    "n5-yoku": [
      3
    ],
    "n5-yottsu": [
      9
    ],
    "n5-youka": [
      4
    ],
    "n5-yuki": [
      12
    ],
    "n5-yukkurito": [
      6
    ],
    "n5-yuubinkyoku": [
      2
    ],
    "n5-yuumei": [
      8
    ],
    "n5-zasshi": [
      3
    ],
    "n5-zutsu": [
      11
    ],
    "namae": [
      1
    ],
    "nani": [
      1
    ],
    "nihon": [
      1
    ],
    "nihongo": [
      1
    ],
    "nomu": [
      3
    ],
    "ookii": [
      5
    ],
    "sensei": [
      1
    ],
    "sore": [
      2
    ],
    "suki": [
      5
    ],
    "taberu": [
      3
    ],
    "vocab-abokado": [
      8
    ],
    "vocab-aida": [
      4
    ],
    "vocab-aisukuriimu": [
      3
    ],
    "vocab-ajiakenkyuu": [
      1
    ],
    "vocab-amerika": [
      1,
      2
    ],
    "vocab-arerugii": [
      8
    ],
    "vocab-arubaito": [
      4
    ],
    "vocab-atamagaii": [
      7
    ],
    "vocab-atode": [
      6
    ],
    "vocab-baabekyuu": [
      8
    ],
    "vocab-baiten": [
      10
    ],
    "vocab-bansen": [
      10
    ],
    "vocab-basutei": [
      4
    ],
    "vocab-batsu": [
      11
    ],
    "vocab-bengoshi": [
      1
    ],
    "vocab-betsuni": [
      7
    ],
    "vocab-biiru": [
      11
    ],
    "vocab-bijinesu": [
      1,
      2
    ],
    "vocab-bijutsukan": [
      11
    ],
    "vocab-bin": [
      10
    ],
    "vocab-biyouin": [
      10
    ],
    "vocab-boku": [
      5
    ],
    "vocab-budou": [
      8
    ],
    "vocab-bungaku": [
      1
    ],
    "vocab-bunpou": [
      11
    ],
    "vocab-bunraku": [
      9
    ],
    "vocab-chairoi": [
      9
    ],
    "vocab-chikokusuru": [
      11
    ],
    "vocab-chuugoku": [
      1,
      2
    ],
    "vocab-chuusha": [
      12
    ],
    "vocab-daiettosuru": [
      11
    ],
    "vocab-daigakuinsei": [
      1
    ],
    "vocab-daigakusei": [
      1,
      8
    ],
    "vocab-daika": [
      1
    ],
    "vocab-daikirai": [
      5
    ],
    "vocab-daitouryou": [
      11
    ],
    "vocab-dakara": [
      4
    ],
    "vocab-de": [
      8,
      10
    ],
    "vocab-deeto": [
      3
    ],
    "vocab-dekirudake": [
      12
    ],
    "vocab-denwabangou": [
      1
    ],
    "vocab-denwasuru": [
      8
    ],
    "vocab-denwawokakeru": [
      6
    ],
    "vocab-deshou": [
      12
    ],
    "vocab-diibuidii": [
      7
    ],
    "vocab-donogurai": [
      10
    ],
    "vocab-doraibu": [
      11
    ],
    "vocab-doudesuka": [
      3
    ],
    "vocab-douyatte": [
      10
    ],
    "vocab-ebi": [
      8
    ],
    "vocab-ebifurai": [
      8
    ],
    "vocab-erusaizu": [
      5
    ],
    "vocab-firipin": [
      1
    ],
    "vocab-fukuro": [
      8
    ],
    "vocab-funabin": [
      5
    ],
    "vocab-fune": [
      10
    ],
    "vocab-futoru": [
      7
    ],
    "vocab-futsukayoi": [
      12
    ],
    "vocab-futsuu": [
      10
    ],
    "vocab-ga": [
      7
    ],
    "vocab-gakuwari": [
      10
    ],
    "vocab-gankai": [
      12
    ],
    "vocab-geemu": [
      7
    ],
    "vocab-gekai": [
      12
    ],
    "vocab-genkiganai": [
      12
    ],
    "vocab-giniro": [
      9
    ],
    "vocab-go": [
      10
    ],
    "vocab-gogatsu": [
      4
    ],
    "vocab-gomennasai": [
      4
    ],
    "vocab-goorudo": [
      9
    ],
    "vocab-gorogorosuru": [
      10
    ],
    "vocab-guree": [
      9
    ],
    "vocab-guriin": [
      9
    ],
    "vocab-gyoume": [
      11
    ],
    "vocab-gyouza": [
      8
    ],
    "vocab-gyuudon": [
      8
    ],
    "vocab-hachigatsu": [
      4
    ],
    "vocab-haiiro": [
      9
    ],
    "vocab-haiyuu": [
      11
    ],
    "vocab-hajimeru": [
      8
    ],
    "vocab-hanbaagaa": [
      3
    ],
    "vocab-harau": [
      10
    ],
    "vocab-hatsuon": [
      11
    ],
    "vocab-hifukai": [
      12
    ],
    "vocab-hisashiburi": [
      11
    ],
    "vocab-hitoride": [
      4
    ],
    "vocab-hoken": [
      5
    ],
    "vocab-hontoudesuka": [
      6
    ],
    "vocab-honya": [
      4
    ],
    "vocab-hoomu": [
      10
    ],
    "vocab-hoomushikku": [
      12
    ],
    "vocab-hoomusutei": [
      8
    ],
    "vocab-hosutofamirii": [
      11
    ],
    "vocab-hougen": [
      11
    ],
    "vocab-houmen": [
      10
    ],
    "vocab-hyoujungo": [
      11
    ],
    "vocab-ichigatsu-january": [
      4
    ],
    "vocab-ichiji": [
      1
    ],
    "vocab-ichijikan": [
      4
    ],
    "vocab-ichinensei": [
      1
    ],
    "vocab-igirisu": [
      1,
      2
    ],
    "vocab-iiko": [
      9
    ],
    "vocab-ijiwaru": [
      9
    ],
    "vocab-iki": [
      10
    ],
    "vocab-infuruenza": [
      12
    ],
    "vocab-irasshaimase": [
      2
    ],
    "vocab-isogu": [
      6
    ],
    "vocab-isshoni": [
      5
    ],
    "vocab-jaanarisuto": [
      11
    ],
    "vocab-jagaimo": [
      8
    ],
    "vocab-jazu": [
      5
    ],
    "vocab-jibikai": [
      12
    ],
    "vocab-jihatsu": [
      10
    ],
    "vocab-jiinzu": [
      2
    ],
    "vocab-jinja": [
      11
    ],
    "vocab-jinruigaku": [
      1
    ],
    "vocab-jirojiromiru": [
      8
    ],
    "vocab-jiyuuseki": [
      10
    ],
    "vocab-joushaken": [
      10
    ],
    "vocab-joyuu": [
      11
    ],
    "vocab-juugatsu": [
      4
    ],
    "vocab-juuichigatsu": [
      4
    ],
    "vocab-juunigatsu": [
      4
    ],
    "vocab-juusu": [
      12
    ],
    "vocab-ka-tuesday": [
      10
    ],
    "vocab-kaaten": [
      2
    ],
    "vocab-kabuki": [
      9
    ],
    "vocab-kadou": [
      9
    ],
    "vocab-kagaku": [
      1
    ],
    "vocab-kaisatsu": [
      10
    ],
    "vocab-kaishain": [
      1,
      8
    ],
    "vocab-kaisuuken": [
      10
    ],
    "vocab-kakitome": [
      5
    ],
    "vocab-kakko": [
      11
    ],
    "vocab-kakkoii": [
      5
    ],
    "vocab-kami": [
      7
    ],
    "vocab-kangoshi": [
      1,
      11
    ],
    "vocab-kankoku": [
      1,
      2
    ],
    "vocab-kanojo": [
      12
    ],
    "vocab-kanpai": [
      8
    ],
    "vocab-kantan": [
      10
    ],
    "vocab-kaogaaoi": [
      9
    ],
    "vocab-kara": [
      6,
      9
    ],
    "vocab-karaoke": [
      8
    ],
    "vocab-kare": [
      12
    ],
    "vocab-kareeraisu": [
      8
    ],
    "vocab-kashu": [
      11
    ],
    "vocab-kata": [
      7
    ],
    "vocab-kataiiikata": [
      11
    ],
    "vocab-katamichi": [
      10
    ],
    "vocab-kau": [
      11
    ],
    "vocab-kazewohiku": [
      12
    ],
    "vocab-keeki": [
      10
    ],
    "vocab-kega": [
      12
    ],
    "vocab-keisatsukan": [
      11
    ],
    "vocab-keizai": [
      1,
      2
    ],
    "vocab-kekkoudesu": [
      6
    ],
    "vocab-kendou": [
      9
    ],
    "vocab-kenkasuru": [
      11
    ],
    "vocab-keshigomu": [
      2
    ],
    "vocab-kimeru": [
      10
    ],
    "vocab-kinchousuru": [
      12
    ],
    "vocab-kinensha": [
      10
    ],
    "vocab-kiniro": [
      9
    ],
    "vocab-kinpatsu": [
      9
    ],
    "vocab-kion": [
      12
    ],
    "vocab-kippuuriba": [
      10
    ],
    "vocab-kisetsu": [
      10
    ],
    "vocab-kokuban": [
      2,
      8
    ],
    "vocab-kokusaikankei": [
      1
    ],
    "vocab-konbini": [
      7
    ],
    "vocab-kondo": [
      9
    ],
    "vocab-kongakki": [
      11
    ],
    "vocab-konogoro": [
      10
    ],
    "vocab-konpyuutaa": [
      1,
      2
    ],
    "vocab-konsaato": [
      9
    ],
    "vocab-kotae": [
      11
    ],
    "vocab-koukousei": [
      1
    ],
    "vocab-koukuubin": [
      5
    ],
    "vocab-kouseibusshitsu": [
      12
    ],
    "vocab-kowai": [
      5
    ],
    "vocab-kozutsumi": [
      5
    ],
    "vocab-kubi": [
      7
    ],
    "vocab-kudaketaiikata": [
      11
    ],
    "vocab-kurejittokaado": [
      10
    ],
    "vocab-kusuriwonomu": [
      9
    ],
    "vocab-kuuki": [
      8
    ],
    "vocab-kyabetsu": [
      8
    ],
    "vocab-kyanpu": [
      11
    ],
    "vocab-kyoukasho": [
      6
    ],
    "vocab-kyoumigaaru": [
      12
    ],
    "vocab-kyuukou": [
      10
    ],
    "vocab-kyuuri": [
      8
    ],
    "vocab-maamaa": [
      11
    ],
    "vocab-made": [
      5
    ],
    "vocab-madoguchi": [
      5
    ],
    "vocab-mainasu": [
      12
    ],
    "vocab-mangaka": [
      11
    ],
    "vocab-maru": [
      11
    ],
    "vocab-matsuri": [
      11
    ],
    "vocab-mayuge": [
      7
    ],
    "vocab-meeru": [
      4
    ],
    "vocab-meisha": [
      12
    ],
    "vocab-menyuu": [
      2
    ],
    "vocab-miruku": [
      2
    ],
    "vocab-misoshiru": [
      8
    ],
    "vocab-mizuiro": [
      9
    ],
    "vocab-mizuumi": [
      11
    ],
    "vocab-mochiron": [
      7
    ],
    "vocab-momo": [
      8
    ],
    "vocab-morau": [
      9
    ],
    "vocab-motteiku": [
      8
    ],
    "vocab-mottekuru": [
      6
    ],
    "vocab-mousugu": [
      12
    ],
    "vocab-mune": [
      7
    ],
    "vocab-murasaki": [
      9
    ],
    "vocab-naikai": [
      12
    ],
    "vocab-nanika": [
      8
    ],
    "vocab-nanimo": [
      7
    ],
    "vocab-nasu": [
      8
    ],
    "vocab-nattou": [
      5
    ],
    "vocab-nemui": [
      10
    ],
    "vocab-nensei": [
      1
    ],
    "vocab-netsugaaru": [
      12
    ],
    "vocab-nigatsu": [
      4
    ],
    "vocab-nihonjin": [
      1
    ],
    "vocab-nijihan": [
      1
    ],
    "vocab-nijuuyokka": [
      4
    ],
    "vocab-ninjin": [
      8
    ],
    "vocab-ninkigaaru": [
      9
    ],
    "vocab-nitsuite": [
      8
    ],
    "vocab-node": [
      12
    ],
    "vocab-nodo": [
      12
    ],
    "vocab-nodogakawaku": [
      12
    ],
    "vocab-norikae": [
      10
    ],
    "vocab-nou": [
      9
    ],
    "vocab-odaijini": [
      12
    ],
    "vocab-odoru": [
      9
    ],
    "vocab-ofuronihairu": [
      6
    ],
    "vocab-oi": [
      10
    ],
    "vocab-okanemochi": [
      10
    ],
    "vocab-okazu": [
      8
    ],
    "vocab-okonomiyaki": [
      8
    ],
    "vocab-omiyage": [
      4
    ],
    "vocab-omocha": [
      11
    ],
    "vocab-omou": [
      8
    ],
    "vocab-onakagasuku": [
      11
    ],
    "vocab-onegaishimasu": [
      2
    ],
    "vocab-onnanohito": [
      7
    ],
    "vocab-onsen": [
      11
    ],
    "vocab-oosutoraria": [
      1,
      11
    ],
    "vocab-oshiri": [
      7
    ],
    "vocab-oshougatsu": [
      11
    ],
    "vocab-osokunaru": [
      8
    ],
    "vocab-otokonohito": [
      7
    ],
    "vocab-oufuku": [
      10
    ],
    "vocab-pantsu": [
      10
    ],
    "vocab-pasokon": [
      6
    ],
    "vocab-pasuta": [
      2
    ],
    "vocab-piano": [
      9
    ],
    "vocab-piinattsu": [
      8
    ],
    "vocab-pinku": [
      9
    ],
    "vocab-piza": [
      9
    ],
    "vocab-purezento": [
      12
    ],
    "vocab-raigakki": [
      10
    ],
    "vocab-rei": [
      11
    ],
    "vocab-rekishi": [
      1,
      2
    ],
    "vocab-renshuu": [
      11
    ],
    "vocab-rentogen": [
      12
    ],
    "vocab-ringo": [
      10
    ],
    "vocab-rokugatsu": [
      4
    ],
    "vocab-ruumumeeto": [
      11
    ],
    "vocab-ryokousuru": [
      10
    ],
    "vocab-ryourisuru": [
      8
    ],
    "vocab-ryuugakusuru": [
      11
    ],
    "vocab-saafin": [
      5
    ],
    "vocab-saakuru": [
      7
    ],
    "vocab-sabishii": [
      9
    ],
    "vocab-saboru": [
      11
    ],
    "vocab-sadou": [
      9
    ],
    "vocab-sakka": [
      11
    ],
    "vocab-sakkaa": [
      10
    ],
    "vocab-sanfujinkai": [
      12
    ],
    "vocab-sangatsu": [
      4
    ],
    "vocab-saraigetsu": [
      4
    ],
    "vocab-saraishuu": [
      4
    ],
    "vocab-segahikui": [
      7
    ],
    "vocab-segatakai": [
      7
    ],
    "vocab-seibutsugaku": [
      1
    ],
    "vocab-seiji": [
      1,
      12
    ],
    "vocab-seikatsu": [
      10
    ],
    "vocab-seikeigekai": [
      12
    ],
    "vocab-seiseki": [
      12
    ],
    "vocab-sekai": [
      10
    ],
    "vocab-seki": [
      12
    ],
    "vocab-sekigaderu": [
      12
    ],
    "vocab-senaka": [
      7
    ],
    "vocab-senkou": [
      1
    ],
    "vocab-senpatsu": [
      10
    ],
    "vocab-sentakusuru": [
      8
    ],
    "vocab-shawaawoabiru": [
      6
    ],
    "vocab-shiai": [
      12
    ],
    "vocab-shiidii": [
      6
    ],
    "vocab-shikai": [
      12
    ],
    "vocab-shiken": [
      9
    ],
    "vocab-shimekiri": [
      11
    ],
    "vocab-shiminbyouin": [
      6
    ],
    "vocab-shingou": [
      6
    ],
    "vocab-shinkansen": [
      10
    ],
    "vocab-shinpaisuru": [
      12
    ],
    "vocab-shinsetsu": [
      7
    ],
    "vocab-shirokuro": [
      9
    ],
    "vocab-shirubaa": [
      9
    ],
    "vocab-shiteiseki": [
      10
    ],
    "vocab-shouboushi": [
      11
    ],
    "vocab-shoukaisuru": [
      11
    ],
    "vocab-shourai": [
      11
    ],
    "vocab-shufu": [
      1
    ],
    "vocab-shujutsu": [
      12
    ],
    "vocab-shusshin": [
      11
    ],
    "vocab-shuuden": [
      10
    ],
    "vocab-shuumatsu": [
      3
    ],
    "vocab-sokutatsu": [
      5
    ],
    "vocab-soshite": [
      11
    ],
    "vocab-sou-desu-ka": [
      1
    ],
    "vocab-sou-desu-ne": [
      3
    ],
    "vocab-sugoku": [
      5
    ],
    "vocab-suika": [
      8
    ],
    "vocab-sukii": [
      9
    ],
    "vocab-sumaho": [
      2
    ],
    "vocab-sumou": [
      9
    ],
    "vocab-sushi": [
      10
    ],
    "vocab-suteki": [
      12
    ],
    "vocab-suteru": [
      8
    ],
    "vocab-suuji": [
      1
    ],
    "vocab-suupaa": [
      4
    ],
    "vocab-suweeden": [
      1
    ],
    "vocab-tabakowosuu": [
      6
    ],
    "vocab-taionkei": [
      12
    ],
    "vocab-taitei": [
      3
    ],
    "vocab-tamanegi": [
      8
    ],
    "vocab-tango": [
      9
    ],
    "vocab-tatoeba": [
      11
    ],
    "vocab-tebukuro": [
      10
    ],
    "vocab-teikiken": [
      10
    ],
    "vocab-teineinaiikata": [
      11
    ],
    "vocab-teishoku": [
      8
    ],
    "vocab-ten": [
      11
    ],
    "vocab-tenisu": [
      3
    ],
    "vocab-tenkiyohou": [
      8
    ],
    "vocab-tenpura": [
      10
    ],
    "vocab-tenteki": [
      12
    ],
    "vocab-tera": [
      4
    ],
    "vocab-tetsudau": [
      6
    ],
    "vocab-tiishatsu": [
      2
    ],
    "vocab-tokkyuu": [
      10
    ],
    "vocab-tokorode": [
      9
    ],
    "vocab-tokoya": [
      10
    ],
    "vocab-tomaru": [
      10
    ],
    "vocab-tomato": [
      8
    ],
    "vocab-tonkatsu": [
      2
    ],
    "vocab-tsuaa": [
      10
    ],
    "vocab-tsugougawarui": [
      12
    ],
    "vocab-tsumori": [
      10
    ],
    "vocab-tsuretekuru": [
      6
    ],
    "vocab-tsuri": [
      11
    ],
    "vocab-uchuuhikoushi": [
      11
    ],
    "vocab-un": [
      8
    ],
    "vocab-undousuru": [
      9
    ],
    "vocab-untensuru": [
      8
    ],
    "vocab-usowotsuku": [
      11
    ],
    "vocab-uun-nope": [
      8
    ],
    "vocab-wakareru": [
      12
    ],
    "vocab-yakizakana": [
      8
    ],
    "vocab-yakyuu": [
      10
    ],
    "vocab-yakyuusenshu": [
      11
    ],
    "vocab-yameru": [
      11
    ],
    "vocab-yaseru": [
      7
    ],
    "vocab-yokattara": [
      7
    ],
    "vocab-yooguruto": [
      8
    ],
    "vocab-youji": [
      12
    ],
    "vocab-yoyaku": [
      10
    ],
    "vocab-yubi": [
      7
    ],
    "vocab-yume": [
      11
    ],
    "vocab-yuumeijin": [
      10
    ],
    "vocab-zannendesune": [
      8
    ],
    "vocab-zehi": [
      9
    ],
    "vocab-zenzen": [
      3
    ],
    "warui": [
      12
    ],
    "watashi": [
      1
    ],
    "yomu": [
      3
    ],
    "yoru": [
      6
    ]
  }
};
  const freezeDeep = (value) => {
    if (value && typeof value === "object") Object.values(value).forEach(freezeDeep);
    return Object.freeze(value);
  };
  return freezeDeep(data);
});
