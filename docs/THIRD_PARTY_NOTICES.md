# Third-party notices

Skoura is an independent project. It is not affiliated with, sponsored by, or
endorsed by the JLPT administrators, the Anki project, Cure Dolly, Tae Kim,
Genki, or The Japan Times Publishing.

## JLPT Word List

The generated N5 vocabulary collection in `n5-vocabulary-data.js` is derived
from the N5 data in
[elzup/jlpt-word-list](https://github.com/elzup/jlpt-word-list).

- Copyright 2020 Jamie Sinclair
- Copyright elzup and contributors
- Licence: MIT
- Bundled source data: `assets/third-party/jlpt-word-list/n5.csv`
- Bundled licence: `assets/third-party/jlpt-word-list/LICENSE`

The JLPT does not publish an official current vocabulary list. The collection
is presented as a comprehensive N5 study reference, not an official JLPT list.

## Vocabulary review references

The October 2026 vocabulary review used the
[EDRDG JMdict project](https://www.edrdg.org/wiki/JMdict-EDICT_Dictionary_Project.html)
to check Japanese forms, readings and English senses. The full dictionary
download and its gloss database are not bundled with the app. The review
manifest retains dictionary entry identifiers and the app's teaching text.

The official [GENKI resources](https://genki3.japantimes.co.jp/en/student/)
and a public study index were used to compare beginner coverage. GENKI
associations are study references, not publisher certification.

## KRADFILE

The kanji components (radicals) in the Kanji section are adapted from the
KRADFILE.

- Copyright 2001/2007 Michael Raine, James Breen and the Electronic
  Dictionary Research & Development Group (https://www.edrdg.org/)
- Licence: Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0). The
  adapted component data is shared under the same licence.
- Bundled source data: `assets/third-party/kradfile/kradfile-n5.txt`
- Bundled licence: `assets/third-party/kradfile/LICENSE`

Radical names and mnemonics in Skoura are Skoura's own writing.

## KanjiVG

The stroke order diagrams in the Kanji lessons are drawn from KanjiVG's
stroke data (https://kanjivg.tagaini.net).

- Copyright (C) 2009/2010/2011 Ulrich Apel
- Licence: Creative Commons Attribution-Share Alike 3.0 (CC BY-SA 3.0). The
  adapted stroke data (each stroke's path and number position, for the 104
  course kanji) is shared under the same licence.
- Source: https://github.com/KanjiVG/kanjivg, `kanji/*.svg` at commit
  `610091ce618cf757ed1357a8954cd65283e015d6`, converted by
  `scripts/build-kanji-strokes.js`
- Bundled adapted data: `src/shared/kanji-strokes-data.js`
- Bundled licence: `assets/third-party/kanjivg/LICENSE`

## いらすとや

Illustrations in the Kanji lessons and on the Skoura N5 deck's cards are © いらすとや (Irasutoya),
by Takashi Mifune (みふねたかし), https://www.irasutoya.com/. They are used
unchanged under the creator's terms (https://www.irasutoya.com/p/terms.html)
and FAQ (https://www.irasutoya.com/p/faq.html): Skoura is free for everyone,
with no ads and no purchases, which the creator treats as non-commercial use.
Each deck card links to its picture's page on いらすとや (Image source).

The illustrations are not covered by Skoura's licence. They must not be
extracted from the app or redistributed, alone or as a collection. いらすとや
confirmed in writing (December 2026) that Skoura's use is fine as long as the
app has no feature to export or distribute the illustrations, so no part of
Skoura saves or shares them. For that
reason they are not in Skoura's source repository: official builds add them
from private storage, and a build without them shows placeholders. See
`docs/ASSET_PROVENANCE.md`.

## Skoura Books

The 66 Skoura Books (29 Starter, 27 Level 1 and 10 Level 2) are original
Skoura stories. The illustrations are © いらすとや (Irasutoya), by Takashi
Mifune (みふねたかし), and used unchanged as part of the illustrated pages.
Narration is generated with VOICEVOX and recorded ahead of time. Each
book's last page credits its pictures and voices, and the narration
button's tooltip names the voices speaking. Because the pictures may not
be exported or passed on, the Skoura Books are read only inside the app and
are never offered as an EPUB. The page-turn sound is Skoura's own (see
`docs/ASSET_PROVENANCE.md`).

- Voices. Every book can be narrated by VOICEVOX:四国めたん or
  VOICEVOX:玄野武宏. The people in the stories keep one voice each:
  ミナ is VOICEVOX:春日部つむぎ; お母さん and おばあさん are
  VOICEVOX:雨晴はう; アレックス, ケン and お父さん are
  VOICEVOX:青山龍星. Each book below lists the voices it adds to
  the narrator's.
- [Irasutoya terms](https://www.irasutoya.com/p/terms.html) and [FAQ](https://www.irasutoya.com/p/faq.html).

### Starter

- コンビニで 朝ご飯 · Voices: VOICEVOX:春日部つむぎ · [Hungry woman](https://www.irasutoya.com/2014/06/blog-post_4252.html), [Convenience store](https://www.irasutoya.com/2013/05/blog-post_6732.html), [Sliced bread](https://www.irasutoya.com/2016/09/blog-post_89.html), [Wrapped onigiri](https://www.irasutoya.com/2015/04/blog-post_622.html), [Cashier](https://www.irasutoya.com/2013/06/blog-post_6071.html), [Bottled water](https://www.irasutoya.com/2014/12/blog-post_635.html), [Shopping bag](https://www.irasutoya.com/2018/02/blog-post_33.html), [Eating onigiri](https://www.irasutoya.com/2021/01/blog-post_946.html).
- 友達と ゲーム · Voices: VOICEVOX:青山龍星 · [House](https://www.irasutoya.com/2016/07/blog-post_793.html), [Phone](https://www.irasutoya.com/2019/12/blog-post_601.html), [Doorbell](https://www.irasutoya.com/2013/11/blog-post_5352.html), [Game cartridge](https://www.irasutoya.com/2017/06/blog-post_509.html), [Friends playing](https://www.irasutoya.com/2018/06/blog-post_309.html), [Puzzled boy](https://www.irasutoya.com/2013/06/blog-post_5721.html), [Cheering boy](https://www.irasutoya.com/2016/01/blog-post_2.html).
- 駅は どこですか？ · Voices: VOICEVOX:青山龍星 · [Train](https://www.irasutoya.com/2013/04/blog-post_3537.html), [Open map](https://www.irasutoya.com/2018/03/blog-post_7.html), [Directions from a police officer](https://www.irasutoya.com/2013/12/blog-post_2599.html), [Road](https://www.irasutoya.com/2015/08/blog-post_12.html), [Convenience store](https://www.irasutoya.com/2013/05/blog-post_6732.html), [Station building](https://www.irasutoya.com/2013/10/blog-post_9894.html), [Boarding the train](https://www.irasutoya.com/2018/08/blog-post_60.html).
- 図書館で 本を 借ります · Voices: VOICEVOX:雨晴はう · [Library](https://www.irasutoya.com/2013/02/blog-post_7440.html), [Library interior](https://www.irasutoya.com/2014/03/blog-post_4453.html), [Open book](https://www.irasutoya.com/2014/09/blog-post_670.html), [Cat](https://www.irasutoya.com/2013/12/blog-post_30.html), [Girl reading](https://www.irasutoya.com/2014/04/blog-post_2077.html), [Librarian](https://www.irasutoya.com/2013/06/blog-post_8886.html), [Library book](https://www.irasutoya.com/2016/05/blog-post_462.html), [House](https://www.irasutoya.com/2016/07/blog-post_793.html).
- 何時に 会いますか？ · Voices: VOICEVOX:春日部つむぎ · [Phone](https://www.irasutoya.com/2019/12/blog-post_601.html), [Girl on the phone](https://www.irasutoya.com/2016/09/blog-post_4.html), [3:00 clock](https://www.irasutoya.com/2013/07/30.html), [2:30 clock](https://www.irasutoya.com/2013/07/30.html), [Park](https://www.irasutoya.com/2013/05/blog-post_2602.html), [House](https://www.irasutoya.com/2016/07/blog-post_793.html), [Two friends](https://www.irasutoya.com/2013/02/blog-post_3131.html).
- 郵便局で 手紙を 出します · Voices: VOICEVOX:青山龍星 · [Writing a letter](https://www.irasutoya.com/2016/12/blog-post_340.html), [Letter and envelope](https://www.irasutoya.com/2013/04/blog-post_823.html), [Post office](https://www.irasutoya.com/2013/02/blog-post_9098.html), [Postal worker](https://www.irasutoya.com/2013/03/blog-post_7462.html), [Stamp](https://www.irasutoya.com/2019/12/blog-post_65.html), [Mailing a letter](https://www.irasutoya.com/2015/08/blog-post_222.html), [Reading a letter](https://www.irasutoya.com/2020/06/blog-post_98.html).
- 写真を 撮っても いいですか？ · Voices: VOICEVOX:春日部つむぎ · [Park](https://www.irasutoya.com/2013/05/blog-post_2602.html), [Two friends](https://www.irasutoya.com/2013/02/blog-post_3131.html), [White dog](https://www.irasutoya.com/2013/08/blog-post_334.html), [Camera](https://www.irasutoya.com/2015/01/blog-post_709.html), [Taking a photo](https://www.irasutoya.com/2020/11/blog-post_443.html).
- 部屋を 掃除します · Voices: VOICEVOX:雨晴はう · [Messy room](https://www.irasutoya.com/2013/05/blog-post_758.html), [Mother and child](https://www.irasutoya.com/2013/06/blog-post_3361.html), [Book on a desk](https://www.irasutoya.com/2017/01/blog-post_737.html), [Chair](https://www.irasutoya.com/2017/06/blog-post_371.html), [Bookshelf](https://www.irasutoya.com/2015/08/blog-post_184.html), [Shirt](https://www.irasutoya.com/2013/05/t.html), [Chest of drawers](https://www.irasutoya.com/2015/04/blog-post_83.html), [Door](https://www.irasutoya.com/2013/05/blog-post_2599.html), [Backpack](https://www.irasutoya.com/2014/01/blog-post_1406.html), [Vacuuming](https://www.irasutoya.com/2014/04/blog-post_6323.html), [Tidy room](https://www.irasutoya.com/2013/11/blog-post_8479.html).
- 頭が 痛いです · Voices: VOICEVOX:春日部つむぎ · [Headache](https://www.irasutoya.com/2013/01/blog-post_2744.html), [Hospital](https://www.irasutoya.com/2013/02/blog-post_7202.html), [Waiting room](https://www.irasutoya.com/2015/10/blog-post_874.html), [Doctor and patient](https://www.irasutoya.com/2016/07/blog-post_348.html), [Thermometer](https://www.irasutoya.com/2020/02/blog-post_403.html), [Resting](https://www.irasutoya.com/2014/11/blog-post_75.html), [House](https://www.irasutoya.com/2016/07/blog-post_793.html).
- プールで 泳ぎます · Voices: VOICEVOX:青山龍星 · [Hot day](https://www.irasutoya.com/2019/06/blog-post_459.html), [Two friends](https://www.irasutoya.com/2013/02/blog-post_3131.html), [Children in the pool](https://www.irasutoya.com/2017/08/blog-post_14.html), [Swimsuits](https://www.irasutoya.com/2016/06/blog-post_471.html), [Lifeguard](https://www.irasutoya.com/2016/08/blog-post_244.html), [Front crawl](https://www.irasutoya.com/2012/12/blog-post_429.html), [Drinking water](https://www.irasutoya.com/2018/07/blog-post_320.html).
- はじめまして · Voices: VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Japanese language school](https://www.irasutoya.com/2017/12/blog-post_76.html), [International student](https://www.irasutoya.com/2014/01/blog-post_8107.html), [Flags of the world](https://www.irasutoya.com/2013/08/blog-post_6888.html), [New students in class](https://www.irasutoya.com/2015/04/blog-post_51.html), [Teacher](https://www.irasutoya.com/2016/02/blog-post_84.html), [Handshake](https://www.irasutoya.com/2015/03/blog-post_700.html).
- 私の 一日 · [Clock at 7:00](https://www.irasutoya.com/2013/07/30.html), [Waking up](https://www.irasutoya.com/2013/03/blog-post_1988.html), [Breakfast](https://www.irasutoya.com/2013/05/blog-post_5620.html), [Clock at 8:00](https://www.irasutoya.com/2013/07/30.html), [Office building](https://www.irasutoya.com/2016/03/blog-post_89.html), [Clock at 12:00](https://www.irasutoya.com/2013/07/30.html), [Eating a packed lunch](https://www.irasutoya.com/2012/12/blog-post_9575.html), [Clock at 6:00](https://www.irasutoya.com/2013/07/30.html), [House](https://www.irasutoya.com/2016/07/blog-post_793.html), [Cooking](https://www.irasutoya.com/2012/12/blog-post_3849.html), [Clock at 9:00](https://www.irasutoya.com/2013/07/30.html), [Taking a bath](https://www.irasutoya.com/2013/10/blog-post_8713.html), [Clock at 11:00](https://www.irasutoya.com/2013/07/30.html), [Sleeping](https://www.irasutoya.com/2015/12/blog-post_678.html), [Clock at 10:00](https://www.irasutoya.com/2013/07/30.html).
- 八百屋で くだものを 買います · Voices: VOICEVOX:青山龍星 · [Greengrocer's](https://www.irasutoya.com/2013/07/blog-post_4749.html), [Basket of fruit](https://www.irasutoya.com/2013/09/blog-post_1476.html), [Apple](https://www.irasutoya.com/2012/11/blog-post.html), [Three mikan](https://www.irasutoya.com/2017/03/3.html), [Greengrocer](https://www.irasutoya.com/2013/07/blog-post_2231.html), [Looking in a bag](https://www.irasutoya.com/2017/03/blog-post_464.html), [Taking money from a wallet](https://www.irasutoya.com/2020/10/blog-post_303.html), [Shopping bag](https://www.irasutoya.com/2018/02/blog-post_33.html).
- カレーを ください · Voices: VOICEVOX:青山龍星 · [Restaurant](https://www.irasutoya.com/2013/05/blog-post_2124.html), [Menu](https://www.irasutoya.com/2015/06/blog-post_59.html), [Curry and rice](https://www.irasutoya.com/2012/03/blog-post_3641.html), [Ramen](https://www.irasutoya.com/2012/03/blog-post_3026.html), [Calling the waiter](https://www.irasutoya.com/2015/09/blog-post_73.html), [Waiter bowing](https://www.irasutoya.com/2017/07/blog-post_366.html), [Pasta](https://www.irasutoya.com/2015/11/blog-post_260.html), [After the meal](https://www.irasutoya.com/2014/01/blog-post_8922.html).
- バスに 乗ります · Voices: VOICEVOX:雨晴はう · [Library](https://www.irasutoya.com/2013/02/blog-post_7440.html), [Bus stop](https://www.irasutoya.com/2013/10/blog-post_5408.html), [Getting on the bus](https://www.irasutoya.com/2018/08/blog-post_95.html), [Bus driver](https://www.irasutoya.com/2018/05/blog-post_301.html), [Passengers in their seats](https://www.irasutoya.com/2013/12/blog-post_4536.html), [Stop button](https://www.irasutoya.com/2016/11/blog-post_81.html), [Getting off the bus](https://www.irasutoya.com/2018/08/blog-post_95.html).
- くつを 買います · Voices: VOICEVOX:青山龍星 · [Shoe shop](https://www.irasutoya.com/2014/10/blog-post_69.html), [Blue trainer](https://www.irasutoya.com/2019/11/blog-post_61.html), [Boot](https://www.irasutoya.com/2019/11/blog-post_61.html), [Red shoe](https://www.irasutoya.com/2019/11/blog-post_61.html), [Shoe shop assistant](https://www.irasutoya.com/2014/10/blog-post_859.html), [Shoes that hurt](https://www.irasutoya.com/2016/05/blog-post_347.html), [Happy shopper](https://www.irasutoya.com/2018/03/blog-post_993.html).
- 週末は 何を しますか · Voices: VOICEVOX:雨晴はう · [Friday](https://www.irasutoya.com/2014/05/blog-post_129.html), [Office building](https://www.irasutoya.com/2016/03/blog-post_89.html), [Friends talking in a café](https://www.irasutoya.com/2018/08/blog-post_165.html), [Saturday](https://www.irasutoya.com/2014/05/blog-post_129.html), [Sunday](https://www.irasutoya.com/2014/05/blog-post_129.html), [Monday](https://www.irasutoya.com/2013/07/blog-post_5148.html), [Playing tennis](https://www.irasutoya.com/2019/06/blog-post_696.html), [Swimming](https://www.irasutoya.com/2016/07/blog-post_471.html), [Sleeping](https://www.irasutoya.com/2015/12/blog-post_678.html), [Yawning](https://www.irasutoya.com/2014/02/blog-post_6585.html).
- 今日は いい 天気ですね · Voices: VOICEVOX:青山龍星 · [Sunny day](https://www.irasutoya.com/2018/11/blog-post_568.html), [Neighbours talking](https://www.irasutoya.com/2021/06/blog-post_09.html), [Pink umbrella](https://www.irasutoya.com/2020/09/blog-post_737.html), [Clouds](https://www.irasutoya.com/2014/04/blog-post_2918.html), [Rain](https://www.irasutoya.com/2018/06/blog-post_38.html), [Caught in the rain](https://www.irasutoya.com/2015/09/blog-post_734.html), [Convenience store](https://www.irasutoya.com/2013/05/blog-post_6732.html), [Clear umbrella](https://www.irasutoya.com/2020/09/blog-post_737.html), [Under an umbrella](https://www.irasutoya.com/2014/06/blog-post_4404.html).
- カフェで 勉強します · Voices: VOICEVOX:青山龍星 · [Café](https://www.irasutoya.com/2013/03/blog-post_3145.html), [Coffee](https://www.irasutoya.com/2019/10/blog-post_19.html), [Reading an English book](https://www.irasutoya.com/2019/12/blog-post_24.html), [Speaking](https://www.irasutoya.com/2019/01/blog-post_891.html), [Reading a Japanese book](https://www.irasutoya.com/2019/12/blog-post_3.html).
- 友達の うちへ · Voices: VOICEVOX:雨晴はう · [House](https://www.irasutoya.com/2016/01/blog-post_608.html), [Cake shop](https://www.irasutoya.com/2014/09/blog-post_107.html), [Cake box](https://www.irasutoya.com/2020/06/blog-post_0.html), [Door phone](https://www.irasutoya.com/2013/11/blog-post_5352.html), [Come in](https://www.irasutoya.com/2013/02/blog-post_6431.html), [Entrance hall](https://www.irasutoya.com/2013/11/blog-post_7831.html), [Slippers](https://www.irasutoya.com/2013/02/blog-post_16.html), [Tea and cakes](https://www.irasutoya.com/2013/12/blog-post_3029.html), [Waving goodbye](https://www.irasutoya.com/2013/06/blog-post_5223.html).
- たんじょうびの プレゼント · Voices: VOICEVOX:雨晴はう · [Birthday present](https://www.irasutoya.com/2012/04/blog-post_5473.html), [Department store](https://www.irasutoya.com/2014/06/blog-post_8636.html), [Thinking of a present](https://www.irasutoya.com/2020/02/blog-post_47.html), [Handkerchief](https://www.irasutoya.com/2013/11/blog-post_8.html), [Flowers](https://www.irasutoya.com/2012/02/blog-post_5533.html), [Happy birthday](https://www.irasutoya.com/2018/06/blog-post_96.html), [Party](https://www.irasutoya.com/2013/12/blog-post_7807.html), [Giving a present](https://www.irasutoya.com/2017/06/blog-post_910.html), [Birthday cake](https://www.irasutoya.com/2012/04/blog-post_09.html).
- ホテルに とまります · Voices: VOICEVOX:青山龍星 · [Hotel](https://www.irasutoya.com/2013/09/blog-post_7005.html), [Hotel front desk](https://www.irasutoya.com/2013/08/blog-post_8151.html), [Key](https://www.irasutoya.com/2014/01/blog-post_1995.html), [Lift](https://www.irasutoya.com/2016/06/blog-post_358.html), [Pressing the lift button](https://www.irasutoya.com/2020/05/blog-post_381.html), [Bed](https://www.irasutoya.com/2013/01/blog-post_2668.html), [Breakfast buffet](https://www.irasutoya.com/2013/08/blog-post_2163.html), [Sleeping in bed](https://www.irasutoya.com/2018/10/blog-post_193.html).
- あおい セーター · Voices: VOICEVOX:青山龍星 · [Feeling cold](https://www.irasutoya.com/2013/12/blog-post_3907.html), [Clothes shop](https://www.irasutoya.com/2017/03/blog-post_574.html), [White and pink sweaters](https://www.irasutoya.com/2013/06/blog-post_10.html), [Brown sweater](https://www.irasutoya.com/2017/07/u.html), [Shop assistant](https://www.irasutoya.com/2017/07/blog-post_366.html), [Blue sweater](https://www.irasutoya.com/2017/07/v.html).
- かぞくの しゃしん · Voices: VOICEVOX:青山龍星 · [Photos](https://www.irasutoya.com/2015/01/blog-post_37.html), [A family photo](https://www.irasutoya.com/2019/04/blog-post_73.html), [A father and his daughter](https://www.irasutoya.com/2012/03/blog-post_18.html), [A mother serving rice](https://www.irasutoya.com/2014/01/blog-post_7696.html), [A family of four](https://www.irasutoya.com/2013/09/blog-post_7189.html), [A plane in the sky](https://www.irasutoya.com/2014/07/blog-post_4025.html).
- 日本語の クラス · Voices: VOICEVOX:春日部つむぎ · [Classroom](https://www.irasutoya.com/2016/01/blog-post_544.html), [Teacher](https://www.irasutoya.com/2016/02/blog-post_84.html), [Not understanding](https://www.irasutoya.com/2019/01/blog-post_469.html), [A question](https://www.irasutoya.com/2016/04/blog-post_16.html), [Climbing a mountain](https://www.irasutoya.com/2013/06/blog-post_8010.html), [Studying](https://www.irasutoya.com/2016/12/blog-post_340.html).
- こうえんを さんぽします · Voices: VOICEVOX:青山龍星 · [Out for a walk](https://www.irasutoya.com/2013/05/blog-post_8881.html), [Children on a climbing frame](https://www.irasutoya.com/2013/04/blog-post_9171.html), [Pond](https://www.irasutoya.com/2014/09/blog-post_85.html), [Red carp](https://www.irasutoya.com/2017/04/blog-post_445.html), [Sparrow](https://www.irasutoya.com/2013/04/blog-post_452.html), [Walking the dog](https://www.irasutoya.com/2013/07/blog-post_8307.html), [Bench](https://www.irasutoya.com/2013/11/blog-post_3177.html), [Sitting on a bench](https://www.irasutoya.com/2013/12/blog-post_4837.html).
- えいがを 見に 行きます · Voices: VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Film](https://www.irasutoya.com/2013/09/blog-post_745.html), [Ticket](https://www.irasutoya.com/2017/03/blog-post_577.html), [Popcorn](https://www.irasutoya.com/2014/08/blog-post_329.html), [Cinema](https://www.irasutoya.com/2013/07/blog-post_7666.html), [Watching a film](https://www.irasutoya.com/2015/05/blog-post_94.html), [Laughing at a film](https://www.irasutoya.com/2019/02/blog-post_35.html), [Friends talking in a café](https://www.irasutoya.com/2018/08/blog-post_165.html).
- でんわで よやく · Voices: VOICEVOX:青山龍星 · [Restaurant](https://www.irasutoya.com/2013/05/blog-post_2124.html), [On the phone](https://www.irasutoya.com/2017/09/blog-post_969.html), [A voice on the phone](https://www.irasutoya.com/2014/11/blog-post_54.html), [A happy phone call](https://www.irasutoya.com/2017/09/blog-post_969.html), [Dinner with friends](https://www.irasutoya.com/2015/03/blog-post_641.html).
- はじめての すし · Voices: VOICEVOX:雨晴はう · [Sushi restaurant](https://www.irasutoya.com/2014/12/blog-post_278.html), [Sushi](https://www.irasutoya.com/2012/03/blog-post_9544.html), [Egg sushi](https://www.irasutoya.com/2013/04/blog-post_62.html), [Soy sauce](https://www.irasutoya.com/2013/04/blog-post_9739.html), [Tuna sushi](https://www.irasutoya.com/2013/04/blog-post_8811.html), [Too much wasabi](https://www.irasutoya.com/2019/11/blog-post_33.html), [Wasabi](https://www.irasutoya.com/2014/11/blog-post_976.html), [Green tea](https://www.irasutoya.com/2013/04/blog-post_6394.html).

### Level 1

- となりの アレックス · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Moving truck](https://www.irasutoya.com/2018/08/blog-post_50.html), [Cardboard box](https://www.irasutoya.com/2017/12/blog-post_531.html), [Girl at an open window](https://www.irasutoya.com/2018/08/blog-post_63.html), [Student from abroad](https://www.irasutoya.com/2014/01/blog-post_8107.html), [Door intercom](https://www.irasutoya.com/2013/11/blog-post_5352.html), [Box of sweets](https://www.irasutoya.com/2016/01/blog-post_56.html), [Kangaroo and joey](https://www.irasutoya.com/2013/07/blog-post_2801.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Houses at night](https://www.irasutoya.com/2016/01/blog-post_791.html).
- ミケの いちにち · Voices: VOICEVOX:春日部つむぎ · [Calico cat](https://www.irasutoya.com/2018/12/blog-post_505.html), [Calico cat's face](https://www.irasutoya.com/2014/12/blog-post_412.html), [Calico cat's paw](https://www.irasutoya.com/2021/01/blog-post_915.html), [Sunny window](https://www.irasutoya.com/2016/05/blog-post_281.html), [Empty pet bowl](https://www.irasutoya.com/2017/08/blog-post_78.html), [Bowl of pet food](https://www.irasutoya.com/2014/04/blog-post_633.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Boy running late](https://www.irasutoya.com/2014/04/blog-post_8744.html), [Evening window](https://www.irasutoya.com/2016/05/blog-post_281.html), [Window at night](https://www.irasutoya.com/2016/05/blog-post_281.html).
- ミケと 箱 · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Parcel left at the door](https://www.irasutoya.com/2020/04/blog-post_74.html), [Cardboard box](https://www.irasutoya.com/2017/12/blog-post_531.html), [Television](https://www.irasutoya.com/2016/10/blog-post_45.html), [Girl close to the TV](https://www.irasutoya.com/2016/03/blog-post_554.html), [Calico cat](https://www.irasutoya.com/2018/12/blog-post_505.html), [Calico cat's paw](https://www.irasutoya.com/2021/01/blog-post_915.html), [Calico cat's face](https://www.irasutoya.com/2014/12/blog-post_412.html), [Box of tissues](https://www.irasutoya.com/2013/06/blog-post_4877.html), [Box of vegetables](https://www.irasutoya.com/2017/12/blog-post_254.html), [Smiling grandmother](https://www.irasutoya.com/2012/02/blog-post_2200.html).
- あめの日の ミケ · Voices: VOICEVOX:春日部つむぎ · [Rain at the window](https://www.irasutoya.com/2016/05/blog-post_281.html), [Calico cat](https://www.irasutoya.com/2018/12/blog-post_505.html), [Wet calico cat](https://www.irasutoya.com/2024/07/blog-post_24.html), [Ball of red wool](https://www.irasutoya.com/2015/10/blog-post_241.html), [Calico cat's paw](https://www.irasutoya.com/2021/01/blog-post_915.html), [Girl close to the TV](https://www.irasutoya.com/2016/03/blog-post_554.html), [Calico cat's face](https://www.irasutoya.com/2014/12/blog-post_412.html), [Sunny window](https://www.irasutoya.com/2016/05/blog-post_281.html), [Rainbow at the window](https://www.irasutoya.com/2016/05/blog-post_281.html), [Girl at an open window](https://www.irasutoya.com/2018/08/blog-post_63.html), [Blue sky at the window](https://www.irasutoya.com/2016/05/blog-post_281.html).
- ミケの ともだち · Voices: VOICEVOX:春日部つむぎ · [Sunny window](https://www.irasutoya.com/2016/05/blog-post_281.html), [Calico cat](https://www.irasutoya.com/2018/12/blog-post_505.html), [Sparrow](https://www.irasutoya.com/2013/04/blog-post_452.html), [Fluffed-up sparrow](https://www.irasutoya.com/2014/04/blog-post_2779.html), [Calico cat's face](https://www.irasutoya.com/2014/12/blog-post_412.html), [Rain at the window](https://www.irasutoya.com/2016/05/blog-post_281.html), [Girl at an open window](https://www.irasutoya.com/2018/08/blog-post_63.html).
- ミケ、 だめ！ · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Calico cat](https://www.irasutoya.com/2018/12/blog-post_505.html), [Saury](https://www.irasutoya.com/2016/04/blog-post_53.html), [Fish eaten to the bones](https://www.irasutoya.com/2019/03/blog-post_26.html), [Girl doing homework](https://www.irasutoya.com/2016/08/blog-post_513.html), [Notebook](https://www.irasutoya.com/2013/03/blog-post_7225.html), [Calico cat's paw](https://www.irasutoya.com/2021/01/blog-post_915.html), [Washing on a rail](https://www.irasutoya.com/2020/06/blog-post_503.html), [Laundry basket](https://www.irasutoya.com/2018/11/blog-post_692.html), [Calico cat's face](https://www.irasutoya.com/2014/12/blog-post_412.html), [Window at night](https://www.irasutoya.com/2016/05/blog-post_281.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html).
- おしょうがつ · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [New Year decoration](https://www.irasutoya.com/2012/04/blog-post.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Student from abroad](https://www.irasutoya.com/2014/01/blog-post_8107.html), [Kagami mochi](https://www.irasutoya.com/2020/12/blog-post_13.html), [Ozoni (mochi soup)](https://www.irasutoya.com/2012/03/blog-post_4250.html), [Postcard](https://www.irasutoya.com/2017/10/blog-post_405.html), [Shrine](https://www.irasutoya.com/2013/02/blog-post_7604.html), [Offering box](https://www.irasutoya.com/2013/10/blog-post_1675.html), [Omikuji: great luck](https://www.irasutoya.com/2012/04/blog-post_5459.html).
- おには 外！ · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Box of beans for Setsubun](https://www.irasutoya.com/2012/01/blog-post_7973.html), [Roasted beans](https://www.irasutoya.com/2012/01/blog-post_3481.html), [Scary oni](https://www.irasutoya.com/2020/01/blog-post_891.html), [Oni hit by beans](https://www.irasutoya.com/2013/01/blog-post_9572.html), [Boy with an oni mask](https://www.irasutoya.com/2014/07/blog-post_6334.html), [Window at night](https://www.irasutoya.com/2016/05/blog-post_281.html).
- さくらの 下で · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Cherry blossom](https://www.irasutoya.com/2012/02/blog-post_7952.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Student from abroad](https://www.irasutoya.com/2014/01/blog-post_8107.html), [Picnic under the cherry blossoms](https://www.irasutoya.com/2012/02/blog-post_1785.html), [Lunch box](https://www.irasutoya.com/2013/11/blog-post_8388.html), [Rice ball](https://www.irasutoya.com/2016/09/blog-post_725.html), [People at a cherry-blossom picnic](https://www.irasutoya.com/2019/03/blog-post_227.html), [Cherry tree](https://www.irasutoya.com/2018/09/blog-post_649.html), [Wind](https://www.irasutoya.com/2021/06/blog-post_21.html).
- こどもの 日 · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Carp streamers](https://www.irasutoya.com/2012/03/blog-post_04.html), [Boy](https://www.irasutoya.com/2014/04/blog-post_8744.html), [Carp streamers over a river](https://www.irasutoya.com/2018/04/blog-post_816.html), [Big carp streamers](https://www.irasutoya.com/2014/04/blog-post_30.html), [Kashiwa mochi](https://www.irasutoya.com/2012/03/blog-post_02.html), [Children riding a carp streamer](https://www.irasutoya.com/2014/04/blog-post_4787.html).
- たなばたの ねがい · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Bamboo with wish papers](https://www.irasutoya.com/2014/06/blog-post_7656.html), [Wish paper](https://www.irasutoya.com/2012/05/blog-post_22.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Student from abroad](https://www.irasutoya.com/2014/01/blog-post_8107.html), [Calico cat's face](https://www.irasutoya.com/2014/12/blog-post_412.html), [Calico cat](https://www.irasutoya.com/2018/12/blog-post_505.html), [Starry sky](https://www.irasutoya.com/2013/11/blog-post_1258.html).
- なつやすみ、 うみへ · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Beach](https://www.irasutoya.com/2016/01/blog-post_474.html), [Straw hat](https://www.irasutoya.com/2013/12/blog-post_5012.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Swim ring](https://www.irasutoya.com/2012/03/blog-post_3745.html), [Cut watermelon](https://www.irasutoya.com/2020/09/blog-post_794.html), [Wind](https://www.irasutoya.com/2021/06/blog-post_21.html), [Sandcastle](https://www.irasutoya.com/2018/04/blog-post_1.html).
- うんどうかい · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Flags](https://www.irasutoya.com/2013/08/blog-post_6888.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [The start of a race](https://www.irasutoya.com/2019/04/blog-post_96.html), [Passing the baton](https://www.irasutoya.com/2016/03/blog-post_823.html), [Girl falling over](https://www.irasutoya.com/2018/02/blog-post_30.html), [Girl waving a class flag](https://www.irasutoya.com/2020/10/blog-post_582.html), [Finishing tape](https://www.irasutoya.com/2015/11/blog-post_942.html).
- おおみそか · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Cleaning things](https://www.irasutoya.com/2012/10/blog-post_8116.html), [Cleaning a window](https://www.irasutoya.com/2012/10/blog-post_1258.html), [Calico cat's face](https://www.irasutoya.com/2014/12/blog-post_412.html), [Year-end soba](https://www.irasutoya.com/2012/11/blog-post_2179.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Temple bell](https://www.irasutoya.com/2012/11/blog-post_5687.html), [Clock at eleven](https://www.irasutoya.com/2013/07/30.html), [Window at night](https://www.irasutoya.com/2016/05/blog-post_281.html), [Girl asleep](https://www.irasutoya.com/2013/11/blog-post_6921.html), [Clock at twelve](https://www.irasutoya.com/2013/07/30.html).
- おにぎりを 作りましょう · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Student from abroad](https://www.irasutoya.com/2014/01/blog-post_8107.html), [Rice balls](https://www.irasutoya.com/2012/03/blog-post_8887.html), [Washing hands, step by step](https://www.irasutoya.com/2016/10/blog-post_57.html), [Serving rice](https://www.irasutoya.com/2014/01/blog-post_7696.html), [Salt](https://www.irasutoya.com/2014/07/blog-post_26.html), [Pickled plums](https://www.irasutoya.com/2013/07/blog-post_4030.html), [Making a rice ball](https://www.irasutoya.com/2016/08/blog-post_96.html), [Rice ball wrapped in nori](https://www.irasutoya.com/2016/09/blog-post_725.html), [Rice ball with a plum inside](https://www.irasutoya.com/2014/04/blog-post_3335.html).
- みそしるを 作りましょう · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Woman with a fever](https://www.irasutoya.com/2020/07/blog-post_12.html), [Cold medicine](https://www.irasutoya.com/2016/05/blog-post_908.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Pot and lid](https://www.irasutoya.com/2021/06/blog-post_04.html), [Tofu](https://www.irasutoya.com/2015/02/blog-post_200.html), [Kitchen knife](https://www.irasutoya.com/2019/02/blog-post_27.html), [Dried wakame](https://www.irasutoya.com/2015/09/blog-post_21.html), [Miso](https://www.irasutoya.com/2020/07/blog-post_431.html), [Miso soup with tofu and wakame](https://www.irasutoya.com/2018/02/blog-post_155.html).
- たこやき パーティー · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Takoyaki pan](https://www.irasutoya.com/2014/07/blog-post_4666.html), [Student from abroad](https://www.irasutoya.com/2014/01/blog-post_8107.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Takoyaki](https://www.irasutoya.com/2017/05/blog-post_228.html), [Octopus](https://www.irasutoya.com/2014/10/blog-post_54.html), [Cut octopus](https://www.irasutoya.com/2020/01/blog-post_98.html), [Chocolate bar](https://www.irasutoya.com/2017/07/blog-post_687.html).
- ホットケーキを やきましょう · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Birthday present](https://www.irasutoya.com/2012/04/blog-post_5473.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [A cracked egg](https://www.irasutoya.com/2013/09/blog-post_1966.html), [Milk carton](https://www.irasutoya.com/2015/04/blog-post_562.html), [Sugar](https://www.irasutoya.com/2014/04/blog-post_4740.html), [Butter](https://www.irasutoya.com/2014/03/blog-post_6207.html), [A pancake on a plate](https://www.irasutoya.com/2017/02/blog-post_38.html), [A stack of pancakes](https://www.irasutoya.com/2012/03/blog-post_6716.html), [A pancake with butter and syrup](https://www.irasutoya.com/2017/02/blog-post_38.html).
- アレックス、 とうきょうへ · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Shinkansen](https://www.irasutoya.com/2013/04/blog-post_6611.html), [Student from abroad](https://www.irasutoya.com/2014/01/blog-post_8107.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Tokyo Station](https://www.irasutoya.com/2014/07/blog-post_4075.html), [Tall building](https://www.irasutoya.com/2013/01/blog-post_693.html), [Tokyo Tower](https://www.irasutoya.com/2012/07/blog-post_17.html), [Lift with its doors open](https://www.irasutoya.com/2016/06/blog-post_358.html), [City buildings at night](https://www.irasutoya.com/2014/04/blog-post_1.html), [A box of souvenirs](https://www.irasutoya.com/2015/05/blog-post_527.html).
- ほっかいどうの ゆき · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:青山龍星 · [Aeroplane](https://www.irasutoya.com/2015/11/blog-post_162.html), [A snowy landscape](https://www.irasutoya.com/2013/12/blog-post_8766.html), [Children playing in the snow](https://www.irasutoya.com/2014/01/blog-post_4063.html), [Snowball fight](https://www.irasutoya.com/2012/12/blog-post_4570.html), [Snowman](https://www.irasutoya.com/2018/02/blog-post_581.html), [Snowman in a snowy landscape](https://www.irasutoya.com/2012/12/blog-post_8705.html), [A nose](https://www.irasutoya.com/2014/05/blog-post_3749.html), [Miso ramen](https://www.irasutoya.com/2014/01/blog-post_787.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html).
- おきなわの うみ · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:青山龍星 · [Beach and sea](https://www.irasutoya.com/2016/01/blog-post_474.html), [Sun](https://www.irasutoya.com/2013/07/blog-post_13.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Snorkelling (man)](https://www.irasutoya.com/2014/02/blog-post_1489.html), [Pajama cardinalfish](https://www.irasutoya.com/2019/09/blog-post_918.html), [Clown triggerfish](https://www.irasutoya.com/2018/12/blog-post_86.html), [Blue fish](https://www.irasutoya.com/2016/10/blog-post_22.html), [Girl in a swimsuit with a swim ring](https://www.irasutoya.com/2012/03/blog-post_9781.html), [Green sea turtle](https://www.irasutoya.com/2016/08/blog-post.html).
- 京都で きものを 着ました · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Shinkansen](https://www.irasutoya.com/2013/04/blog-post_6611.html), [Exchange student (man)](https://www.irasutoya.com/2014/01/blog-post_8107.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Putting on a kimono](https://www.irasutoya.com/2014/12/blog-post_69.html), [Girl in a kimono](https://www.irasutoya.com/2012/10/blog-post_3.html), [Man in a yukata](https://www.irasutoya.com/2015/10/blog-post_137.html), [Kinkaku-ji](https://www.irasutoya.com/2013/11/blog-post_4124.html), [Sore feet from geta](https://www.irasutoya.com/2018/09/blog-post_258.html), [Bench](https://www.irasutoya.com/2013/11/blog-post_3177.html), [Green tea and a sweet](https://www.irasutoya.com/2018/09/blog-post_369.html).
- ケンの かぎ · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:青山龍星 · [Boy in a school uniform, running](https://www.irasutoya.com/2014/04/blog-post_8744.html), [Door](https://www.irasutoya.com/2013/05/blog-post_2599.html), [Pocket](https://www.irasutoya.com/2013/08/blog-post_9709.html), [Park](https://www.irasutoya.com/2013/05/blog-post_2602.html), [Bench](https://www.irasutoya.com/2013/11/blog-post_3177.html), [Evening sky through a window](https://www.irasutoya.com/2016/05/blog-post_281.html), [Police box](https://www.irasutoya.com/2013/02/blog-post_7497.html), [Key](https://www.irasutoya.com/2014/01/blog-post_1995.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html).
- ケンの サッカー · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Boy keeping a football up](https://www.irasutoya.com/2015/12/blog-post_3.html), [Football goal](https://www.irasutoya.com/2015/01/blog-post_939.html), [Evening sky through a window](https://www.irasutoya.com/2016/05/blog-post_281.html), [Football pitch](https://www.irasutoya.com/2013/09/blog-post_3495.html), [Shooting at goal](https://www.irasutoya.com/2013/10/blog-post_4062.html), [Goalkeeper catching the ball](https://www.irasutoya.com/2013/09/blog-post_331.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Happy football player](https://www.irasutoya.com/2013/10/blog-post_5778.html), [Boy holding a trophy](https://www.irasutoya.com/2018/07/blog-post_43.html).
- あたらしい じてんしゃ · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:青山龍星 · [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Girl riding a bicycle in a helmet](https://www.irasutoya.com/2018/07/blog-post_83.html), [Learning to ride a bicycle](https://www.irasutoya.com/2018/06/blog-post_919.html), [Girl falling over](https://www.irasutoya.com/2018/02/blog-post_30.html).
- おばあさんの はたけ · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [A village by the mountains](https://www.irasutoya.com/2017/06/blog-post_244.html), [Grandmother smiling](https://www.irasutoya.com/2012/02/blog-post_2200.html), [A cabbage field](https://www.irasutoya.com/2019/10/blog-post_705.html), [Cabbage](https://www.irasutoya.com/2012/12/blog-post_3482.html), [A basket of vegetables](https://www.irasutoya.com/2013/05/blog-post_247.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [A very long daikon](https://www.irasutoya.com/2020/10/blog-post_32.html), [Vegetable soup](https://www.irasutoya.com/2019/01/blog-post_663.html).
- ミナの かぜ · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [A child with a fever](https://www.irasutoya.com/2013/07/blog-post_6196.html), [Thermometer](https://www.irasutoya.com/2020/02/blog-post_403.html), [Cold medicine](https://www.irasutoya.com/2016/05/blog-post_908.html), [Calico cat's face](https://www.irasutoya.com/2014/12/blog-post_412.html), [Rice porridge](https://www.irasutoya.com/2012/03/blog-post_6667.html), [Apple](https://www.irasutoya.com/2012/11/blog-post.html), [Ice cream](https://www.irasutoya.com/2013/06/blog-post_5073.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Calico cat](https://www.irasutoya.com/2018/12/blog-post_505.html).

### Level 2

- ももたろう · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Old couple (folk tale)](https://www.irasutoya.com/2020/06/blog-post_249.html), [Old woman (folk tale)](https://www.irasutoya.com/2020/04/blog-post.html), [Peach](https://www.irasutoya.com/2012/11/blog-post_21.html), [Smiling baby](https://www.irasutoya.com/2012/12/blog-post_6091.html), [Momotarō](https://www.irasutoya.com/2018/07/blog-post_33.html), [A fierce oni](https://www.irasutoya.com/2020/01/blog-post_891.html), [Dog](https://www.irasutoya.com/2018/07/blog-post_528.html), [Japanese macaque](https://www.irasutoya.com/2014/06/blog-post_3557.html), [Green pheasant](https://www.irasutoya.com/2015/05/blog-post_531.html), [Onigashima, the oni's island](https://www.irasutoya.com/2019/11/blog-post_531.html), [Momotarō and his friends](https://www.irasutoya.com/2013/04/blog-post_8384.html), [Treasure chest](https://www.irasutoya.com/2013/05/blog-post_2133.html).
- かさじぞう · Voices: VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Old couple (folk tale)](https://www.irasutoya.com/2020/06/blog-post_249.html), [Old man (folk tale)](https://www.irasutoya.com/2020/04/blog-post_44.html), [Sunken hearth](https://www.irasutoya.com/2015/10/blog-post_63.html), [Straw hat](https://www.irasutoya.com/2016/06/blog-post_5.html), [Snowy road](https://www.irasutoya.com/2013/12/blog-post_8766.html), [Snow outside a window](https://www.irasutoya.com/2016/05/blog-post_281.html), [Jizō statue](https://www.irasutoya.com/2013/06/blog-post_118.html), [Jizō in straw hats](https://www.irasutoya.com/2016/05/blog-post_1.html), [Night outside a window](https://www.irasutoya.com/2016/05/blog-post_281.html), [New Year rice cakes](https://www.irasutoya.com/2020/12/blog-post_13.html), [Rice bales](https://www.irasutoya.com/2013/05/blog-post_31.html).
- おむすびころりん · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Old couple (folk tale)](https://www.irasutoya.com/2020/06/blog-post_249.html), [Old man (folk tale)](https://www.irasutoya.com/2020/04/blog-post_44.html), [Old woman (folk tale)](https://www.irasutoya.com/2020/04/blog-post.html), [Rice ball](https://www.irasutoya.com/2014/04/blog-post_3335.html), [Mountains in autumn](https://www.irasutoya.com/2013/11/blog-post_4306.html), [A family of mice](https://www.irasutoya.com/2019/11/blog-post_92.html), [Mice with confetti](https://www.irasutoya.com/2019/11/blog-post_63.html), [Closed treasure box](https://www.irasutoya.com/2016/07/blog-post_81.html), [Treasure chest](https://www.irasutoya.com/2013/05/blog-post_2133.html), [An old man's face](https://www.irasutoya.com/2012/02/blog-post_4670.html), [A cat and gold coins](https://www.irasutoya.com/2020/01/blog-post_896.html), [Night](https://www.irasutoya.com/2015/01/blog-post_646.html).
- つるの おんがえし · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Old couple (folk tale)](https://www.irasutoya.com/2020/06/blog-post_249.html), [Old man (folk tale)](https://www.irasutoya.com/2020/04/blog-post_44.html), [Old woman (folk tale)](https://www.irasutoya.com/2020/04/blog-post.html), [Snowy road](https://www.irasutoya.com/2013/12/blog-post_8766.html), [Leg-hold trap](https://www.irasutoya.com/2016/10/blog-post_836.html), [Snow outside a window](https://www.irasutoya.com/2016/05/blog-post_281.html), [A young woman in a kimono](https://www.irasutoya.com/2014/03/blog-post_3938.html), [Japanese-style room](https://www.irasutoya.com/2013/11/blog-post_6575.html), [A roll of cloth](https://www.irasutoya.com/2015/10/blog-post_170.html), [The crane at the loom](https://www.irasutoya.com/2013/04/blog-post_2295.html).
- いっすんぼうし · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Old couple (folk tale)](https://www.irasutoya.com/2020/06/blog-post_249.html), [Issun-bōshi in his bowl](https://www.irasutoya.com/2013/04/blog-post_1266.html), [Sewing needle](https://www.irasutoya.com/2014/02/blog-post_505.html), [River](https://www.irasutoya.com/2013/12/blog-post_9285.html), [A lady in old court robes](https://www.irasutoya.com/2017/07/blog-post_665.html), [A fierce oni](https://www.irasutoya.com/2020/01/blog-post_891.html), [A crying red oni](https://www.irasutoya.com/2013/04/blog-post_1174.html), [Wooden mallet](https://www.irasutoya.com/2019/03/blog-post_16.html), [A young man in old-style clothes](https://www.irasutoya.com/2018/02/blog-post_595.html).
- アレックスの アルバイト · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Student from abroad](https://www.irasutoya.com/2014/01/blog-post_8107.html), [A job interview](https://www.irasutoya.com/2018/05/blog-post_590.html), [Inside a café](https://www.irasutoya.com/2018/06/blog-post_9.html), [Café worker](https://www.irasutoya.com/2018/07/blog-post_579.html), [Irasshaimase sign](https://www.irasutoya.com/2014/06/blog-post_3243.html), [Menu](https://www.irasutoya.com/2015/06/blog-post_59.html), [Coffee](https://www.irasutoya.com/2019/10/blog-post_19.html), [People talking in a café](https://www.irasutoya.com/2020/08/blog-post_816.html), [Mother and daughter](https://www.irasutoya.com/2014/05/blog-post_5926.html), [Strawberry shortcake](https://www.irasutoya.com/2012/12/blog-post_4.html), [A cup of tea](https://www.irasutoya.com/2013/04/blog-post_6661.html).
- ミナと まいごの いぬ · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう · [Park](https://www.irasutoya.com/2013/05/blog-post_2602.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Dog](https://www.irasutoya.com/2018/07/blog-post_528.html), [Evening sky through a window](https://www.irasutoya.com/2016/05/blog-post_281.html), [Mother and daughter](https://www.irasutoya.com/2014/05/blog-post_5926.html), [Calico cat](https://www.irasutoya.com/2018/12/blog-post_505.html), [Pet food](https://www.irasutoya.com/2014/04/blog-post_633.html), [Empty pet bowl](https://www.irasutoya.com/2017/08/blog-post_78.html), [Girl writing](https://www.irasutoya.com/2017/09/blog-post_127.html), [Putting up a poster](https://www.irasutoya.com/2019/05/blog-post_40.html), [Telephone](https://www.irasutoya.com/2013/01/blog-post_4555.html), [Boy crying](https://www.irasutoya.com/2014/01/blog-post_1302.html).
- 山の 上の きっさてん · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Student from abroad](https://www.irasutoya.com/2014/01/blog-post_8107.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Green hill](https://www.irasutoya.com/2017/01/blog-post_735.html), [Mountain path](https://www.irasutoya.com/2017/12/blog-post_763.html), [Water bottle](https://www.irasutoya.com/2020/03/blog-post_783.html), [Tired old woman](https://www.irasutoya.com/2018/06/blog-post_431.html), [Wooden house in the trees](https://www.irasutoya.com/2014/07/blog-post_1463.html), [Old man smiling](https://www.irasutoya.com/2012/02/blog-post_4670.html), [Pancakes](https://www.irasutoya.com/2012/03/blog-post_6716.html), [Coffee](https://www.irasutoya.com/2019/10/blog-post_19.html), [Houses in town](https://www.irasutoya.com/2016/01/blog-post_415.html), [Sunset over the hills](https://www.irasutoya.com/2015/10/blog-post_766.html).
- ケンの てがみ · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:雨晴はう, VOICEVOX:青山龍星 · [Box of fresh food](https://www.irasutoya.com/2017/12/blog-post_254.html), [Boy keeping a football up](https://www.irasutoya.com/2015/12/blog-post_3.html), [Mother waving goodbye](https://www.irasutoya.com/2013/11/blog-post_8645.html), [Student writing](https://www.irasutoya.com/2016/11/blog-post_589.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html), [Boy holding a trophy](https://www.irasutoya.com/2018/07/blog-post_43.html), [Stamp](https://www.irasutoya.com/2019/12/blog-post_65.html), [Post box](https://www.irasutoya.com/2013/02/blog-post_9936.html), [Old woman smiling](https://www.irasutoya.com/2012/02/blog-post_2200.html), [Cabbage field](https://www.irasutoya.com/2019/10/blog-post_705.html), [Postman](https://www.irasutoya.com/2013/03/blog-post_7462.html), [Letter and envelope](https://www.irasutoya.com/2013/04/blog-post_823.html).
- さいごの でんしゃ · Voices: VOICEVOX:春日部つむぎ, VOICEVOX:青山龍星 · [Student from abroad](https://www.irasutoya.com/2014/01/blog-post_8107.html), [Two friends shaking hands](https://www.irasutoya.com/2015/03/blog-post_700.html), [Birthday party](https://www.irasutoya.com/2013/12/blog-post_7807.html), [Clock (11:00)](https://www.irasutoya.com/2013/07/30.html), [Big station](https://www.irasutoya.com/2016/03/blog-post_44.html), [Ticket machine](https://www.irasutoya.com/2014/06/blog-post_6155.html), [Stairs](https://www.irasutoya.com/2013/12/blog-post_12.html), [Train](https://www.irasutoya.com/2013/04/blog-post_3537.html), [People on a train](https://www.irasutoya.com/2013/12/blog-post_4536.html), [Night sky through a window](https://www.irasutoya.com/2016/05/blog-post_281.html), [Houses at night](https://www.irasutoya.com/2016/01/blog-post_791.html), [Girl waving](https://www.irasutoya.com/2013/06/blog-post_5223.html).

## Storybooks Japan

These Japanese translations and original illustrations come from Storybooks
Japan and African Storybook. Skoura adapted the page layout for its reader
and the EPUB editions. The creators’ credits and licence appear in both formats.

- 動物を数える (Counting Animals). Written by Zanele Buthelezi, Thembani Dladla and Clare Verbeek. Illustrated by Rob Owen. Translated by Mariko Tani. [Source edition](https://global-asp.github.io/storybooks-japan/stories/ja/0327/).
- はらぺこのワニ (The Hungry Crocodile). Written by Christian G. Illustrated by Wiehan de Jager. Translated by Hiromi K. Shimizu. [Source edition](https://global-asp.github.io/storybooks-japan/stories/ja/0156/).
- 本を読むのが好き！ (I Like to Read). Written by Letta Machoga. Illustrated by Wiehan de Jager. Translated by Tetsuya Okabe. [Source edition](https://global-asp.github.io/storybooks-japan/stories/ja/0087/).
- いろんな気持ち (Feelings). Written by Clare Verbeek, Thembani Dladla, Zanele Buthelezi. Illustrated by Kathy Arbuckle, Ingrid Schechter. Translated by Tomoko Meguro. [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) · [Source edition](https://global-asp.github.io/storybooks-japan/stories/ja/0030/).
- 火 (Fire). Written by Deborah Namugosa, Beatrice Nabune, Alison Tukei, Rose Sabano. Illustrated by Rob Owen. Translated by Chihiro Kato. [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [Source edition](https://global-asp.github.io/storybooks-japan/stories/ja/0302/).
- 動物たちを見てごらん (Look at the animals). Written by Jenny Katz. Illustrated by Sandy Campbell. Translated by Tamami Y. [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) · [Source edition](https://global-asp.github.io/storybooks-japan/stories/ja/0002/).
- 学校の制服 (School clothes). Written by Clare Verbeek, Thembani Dladla, Zanele Buthelezi. Illustrated by Mlungisi Dlamini, Ingrid Schechter. Translated by Hiroshi Tada. [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) · [Source edition](https://global-asp.github.io/storybooks-japan/stories/ja/0003/).
- 髪 (Hair). Written by Clare Verbeek, Thembani Dladla, Zanele Buthelezi. Illustrated by Bronwen Heath, Ingrid Schechter. Translated by Kyoko Murata. [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) · [Source edition](https://global-asp.github.io/storybooks-japan/stories/ja/0120/).
- 二つ (Two). Written by Carole Bloch. Illustrated by Richard MacIntosh. Translated by Satomi I. [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) · [Source edition](https://global-asp.github.io/storybooks-japan/stories/ja/0271/).
- お天気の本 (Weather book). Written by Clare Verbeek, Thembani Dladla, Zanele Buthelezi. Illustrated by Sandra McDougall, Ingrid Schechter. Translated by Haru Kairi. [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) · [Source edition](https://global-asp.github.io/storybooks-japan/stories/ja/0231/).
- 働かない弟 (Lazy little brother). Written by Clare Verbeek, Thembani Dladla, Zanele Buthelezi. Illustrated by Mlungisi Dlamini, Ingrid Schechter. Translated by Haruhi Iwaki. [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) · [Source edition](https://global-asp.github.io/storybooks-japan/stories/ja/0129/).
- 料理 (Cooking). Written by Clare Verbeek, Thembani Dladla, Zanele Buthelezi. Illustrated by Kathy Arbuckle, Ingrid Schechter. Translated by Masaki Kudo. [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) · [Source edition](https://global-asp.github.io/storybooks-japan/stories/ja/0067/).
- なにしてるの？ (What are you doing?). Written by Nina Orange. Illustrated by Wiehan de Jager. Translated by dohliam. [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · [Source edition](https://global-asp.github.io/storybooks-japan/stories/ja/0008/).
- わたしのネコちゃんはどこ？ (Where is my cat?). Written by Clare Verbeek, Thembani Dladla, Zanele Buthelezi. Illustrated by Bronwen Heath, Ingrid Schechter. Translated by dohliam. [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) · [Source edition](https://global-asp.github.io/storybooks-japan/stories/ja/0009/).
- 僕の体 (My body). Written by Clare Verbeek, Thembani Dladla, Zanele Buthelezi. Illustrated by Mlungisi Dlamini, Ingrid Schechter. Translated by y-mountain. [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/) · [Source edition](https://global-asp.github.io/storybooks-japan/stories/ja/0112/).
- Licence for 動物を数える, はらぺこのワニ and 本を読むのが好き！. [Creative Commons Attribution 3.0 Unported](https://creativecommons.org/licenses/by/3.0/) (CC BY 3.0).

## Aozora Bunko short stories

Skoura typeset these editions from Aozora Bunko’s Japanese transcriptions.
The original works are by Nankichi Niimi (新美南吉). The editions carry
the original text and volunteer credits. Both formats preserve the source ruby
readings.

- 赤い蝋燭 (The Red Candle). Transcribed and proofread by 浜野 智. [Aozora Bunko source](https://www.aozora.gr.jp/cards/000121/card627.html) and [Internet Archive rights record](https://archive.org/details/aozorabunko_00627).
- 手袋を買いに (Buying Mittens). Transcribed by 大野 晋 and proofread by 伊藤 祥. [Aozora Bunko source](https://www.aozora.gr.jp/cards/000121/card637.html) and [Internet Archive rights record](https://archive.org/details/aozorabunko_00637).
- がちょうの　たんじょうび (The Goose’s Birthday). Transcribed by めいこ. Proofread by 鈴木厚司、もりみつじゅんじ. [Aozora Bunko source](https://www.aozora.gr.jp/cards/000121/card4726.html).
- Rights statement. [Public Domain Mark 1.0](https://creativecommons.org/publicdomain/mark/1.0/).

## Fonts

Skoura bundles two fonts under the SIL Open Font License 1.1, taken from the
Fontsource npm packages as WOFF2 files: DM Sans for the app's text, and Zen
Maru Gothic for Japanese (the "Rounded" choice in Kana, Kanji and Vocab, and
Grammar's lessons). The other Japanese font choices (Gothic, UD Gothic,
Mincho and Textbook) use fonts that come with Windows (Yu Gothic, BIZ
UDPGothic, Yu Mincho and UD Digi Kyokasho); they are not bundled.

- DM Sans, copyright 2014 The DM Sans Project Authors
  (https://github.com/googlefonts/dm-fonts). Package
  `@fontsource-variable/dm-sans` 5.3.0. Bundled: `assets/third-party/fonts/dm-sans`
- Zen Maru Gothic, copyright 2021 The Zen Maru Gothic Authors
  (https://github.com/googlefonts/zen-marugothic). Package
  `@fontsource/zen-maru-gothic` 5.3.1, weights 500 and 700. Bundled:
  `assets/third-party/fonts/zen-maru-gothic`
- Licence text: `LICENSE` in each folder

## Electron

Skoura is built with Electron, which is distributed under the MIT License.

- Project: https://www.electronjs.org/
- Licence: MIT

The packaged Electron runtime includes Chromium, Node.js, and additional
open-source libraries. Their licence texts are included in Electron's packaged
`LICENSES.chromium.html` and related runtime licence files.

## ProseMirror

Skoura Notes' page editor is built with ProseMirror
(https://prosemirror.net), by Marijn Haverbeke and contributors.

- Copyright (C) 2015-2017 by Marijn Haverbeke and others (each package's own
  copyright line is in its licence text)
- Licence: MIT, for every package below
- Packages: prosemirror-model 1.25.13, prosemirror-transform 1.12.8,
  prosemirror-state 1.4.4, prosemirror-view 1.44.2,
  prosemirror-history 1.5.3, prosemirror-keymap 1.2.3,
  prosemirror-commands 1.7.2, prosemirror-inputrules 1.7.0,
  prosemirror-schema-list 1.6.1, and the packages they use: orderedmap 2.1.1,
  rope-sequence 1.3.4 and w3c-keyname 2.2.8
- Source: https://github.com/ProseMirror/prosemirror
- Bundled: `src/vendor/notes-editor.js`, built from these exact versions by
  `scripts/build-notes-editor.js`. Each package's licence text is at the end
  of that file. The editor's base style rules in `src/styles/notes.css` are
  adapted from prosemirror-view's style sheet.

## Phosphor Icons

The page icons in Skoura Notes are Phosphor Icons' filled style
(https://phosphoricons.com), by Helena Zhang and Tobias Fried.

- Copyright (c) 2023 Phosphor Icons
- Licence: MIT
- Package: @phosphor-icons/core 2.1.1 (brand logos left out)
- Source: https://github.com/phosphor-icons/core
- Bundled: `src/vendor/notes-icons.js`, built from that exact version by
  `scripts/build-notes-icons.js`. The licence text is at the end of that
  file.

## VOICEVOX

**Voice credits: VOICEVOX:四国めたん, VOICEVOX:玄野武宏, VOICEVOX:雨晴はう,
VOICEVOX:春日部つむぎ, VOICEVOX:青山龍星**

Skoura uses VOICEVOX for spoken Japanese. Everywhere outside the Reading
shelf and the exams it speaks with two voices: 四国めたん (Shikoku Metan, style
ノーマル), the default, and 玄野武宏 (Kurono Takehiro, style ノーマル), the man's
voice a learner can choose in Settings. Almost everything it says is recorded
ahead of time (below); anything else is generated live on this PC.

### Exam listening

The listening sections of the N5 practice tests play short clips recorded
ahead of time with VOICEVOX (`assets/exam-audio`, made by
`npm run exam-audio`), so the audio plays with no waiting. Five voices speak in
them: 雨晴はう reads the instructions and questions, and 四国めたん, 玄野武宏,
春日部つむぎ and 青山龍星 (the teacher) are the people talking. The cover of
every listening section shows their credits, "VOICEVOX:雨晴はう,
VOICEVOX:四国めたん, VOICEVOX:玄野武宏, VOICEVOX:春日部つむぎ,
VOICEVOX:青山龍星", and so does this page. The clips are part of the tests and
are not offered for download or use on their own.

### Vocab, Grammar, Kanji and Kana audio

Every speaker button in Vocab, Grammar, Kanji and Kana plays a clip recorded
ahead of time with VOICEVOX, so it plays on the first click with no waiting:

- Vocab (`assets/vocab-audio`, made by `npm run vocab-audio`): the Skoura N5
  deck's Word and Sentence audio, and the words Vocab Practice's Listening
  rounds say.
- Everything else (`assets/speech-audio`, made by `npm run speech-audio`):
  Grammar's listen buttons at both speeds (lessons, checks, practice, unit
  tests, Exam Practice review and the Dictionary's examples), Kanji's words,
  readings and example sentences, Kana's Listen to kana sounds, and the
  sample in Settings.

They are said by 四国めたん or 玄野武宏, whichever voice is chosen in Settings;
Listen to kana always uses 玄野武宏. Their credits are "VOICEVOX:四国めたん,
VOICEVOX:玄野武宏", as above. The clips are made on the release PC and carried
by the installer; they are not in the source repository, and they are part of
the app, not offered for download or use on their own.

### VOICEVOX ENGINE

The installer carries the official CPU build of VOICEVOX ENGINE 0.26.2 for
Windows, installed beside Skoura in `resources\voicevox`. Its program files are
unchanged; only the voice models and character files of voices Skoura doesn't
use are left out (`scripts/voicevox-engine.js`). It is a separate
program, not part of Skoura's code: Skoura starts it on a local port
(127.0.0.1) when speech is wanted, asks it for audio over HTTP, and stops it on
quit. Skoura's MIT licence does not cover it.

- Project and source code: https://github.com/VOICEVOX/voicevox_engine
  (the release used: https://github.com/VOICEVOX/voicevox_engine/releases/tag/0.26.2)
- By Hiroshiba (ヒホ) and the VOICEVOX contributors
- Licence: GNU Lesser General Public License v3 (the engine is dual-licensed;
  Skoura uses it under the LGPL v3)
- Licence texts: `assets/third-party/voicevox/LICENSE`, `LGPL_LICENSE` and
  `GPL_LICENSE`, and the engine's licence list `resources\voicevox\licenses.json`
- Under the LGPL you may replace the engine with your own build of the same
  source: put it in `resources\voicevox` (or point `SKOURA_VOICEVOX_DIR` at it)
  and Skoura will use it. `SKOURA_VOICEVOX=off` turns it off, and Skoura uses
  the system's Japanese voice instead.

The engine's own terms (`assets/third-party/voicevox/ENGINE-TERMS.md`, the
engine's `terms_of_service.md`) allow it to be built into an application and
redistributed, commercially or not, with a credit showing VOICEVOX is used. They
rule out decompiling or reverse engineering it, harming its makers or others,
and use against public order and morals.

The engine includes VOICEVOX CORE (MIT), ONNX Runtime, Open JTalk with its
dictionary, Python and other libraries, some of them LGPL v2.1 (libsndfile,
mpg123, LAME, libsoxr), each under its own licence. All are listed with their
licence texts in `resources\voicevox\licenses.json`.

### Voice model and character

Only the voice models that hold 四国めたん (`0.vvm`, with 春日部つむぎ and 雨晴はう),
玄野武宏 (`4.vvm`, with 剣崎雌雄, unused) and 青山龍星 (`15.vvm`, with もち子さん and
小夜/SAYO, unused) are included. They are used under
the VOICEVOX voice-model terms (`assets/third-party/voicevox/VOICE-MODEL-TERMS.txt`,
from https://github.com/VOICEVOX/voicevox_vvm), which allow embedding the model
in an application and redistributing it, for commercial or non-commercial use,
when the app credits VOICEVOX and follows each character's terms. Reverse
engineering the model is not allowed.

四国めたん is a character of the 東北ずん子・ずんだもんプロジェクト (SSS LLC). Audio
made with her voice may be used commercially or non-commercially with the
credit "VOICEVOX:四国めたん", shown where it can be found with a little looking:
Skoura shows it in Settings under Third-party licences and on every listen
button's tooltip. The character's terms
(https://zunko.jp/con_ongen_kiyaku.html) also rule out political or religious
use, use that criticises or promotes particular people or groups, misleading
content, adult businesses and use by antisocial forces. If you share Skoura or
audio it makes, keep the credit and pass these terms on.

玄野武宏, the voice of the Skoura N5 deck's words and sentences and the man's
voice a learner can choose in Settings, is a character of the VirVox Project. Audio made with his voice may be used
commercially or non-commercially with the credit "VOICEVOX:玄野武宏"
(`resources/voicevox/resources/character_info/c30dc15a-0992-4f8d-8bb8-ad3b314e6a6f/policy.md`
in the installed app), which Skoura shows in Settings, under Third-party
licences, and on every listen button's tooltip while his voice is chosen. His
full terms are at https://www.virvoxproject.com/voicevoxの利用規約. That page
was down for maintenance on 17 November, 27 November and 1 December 2026
(HTTP 503) when it was checked; the credit above follows the policy file
bundled with the engine. Read the page once more when it is back.

The voice model files also hold 春日部つむぎ (KASUKABE project), 雨晴はう
(あめはれくりにっく) and 青山龍星 (VirVox Project). Skoura doesn't speak with them
live: they are heard only in audio recorded ahead of time, in the exam
listening (above) and as the second speaker in some Skoura Books stories (see
Skoura Books above). Each allows commercial or non-commercial use with its credit,
"VOICEVOX:春日部つむぎ", "VOICEVOX:雨晴はう" and "VOICEVOX:青山龍星", which Skoura
shows under Third-party licences, on the tooltip of each listen or narration
button in their voice, on the last page of each Skoura Books story they speak
in and on the cover of every exam listening section. Their terms
(https://tsumugi-official.studio.site/rule and
https://amehau.com/?page_id=225, re-read on 1 December 2026: use by
individuals or companies, with the VOICEVOX credit; 青山龍星's with 玄野武宏's
above) rule out
slander, content that offends or harms others, ties to particular ideologies
or groups, adult use, misleading medical claims and redistributing their
materials. 青山龍星's credit covers use by an individual: if a company is ever
involved in publishing Skoura, ななはぴ (https://v.seventhh.com/contact/) must
be asked first.

## FSRS

The Skoura N5 deck schedules its reviews with FSRS (the Free Spaced
Repetition Scheduler), version 5, using its published default parameters.
FSRS is by Jarrett Ye and the open-spaced-repetition contributors
(https://github.com/open-spaced-repetition); its reference implementations
are under the MIT licence. Skoura's scheduler (`src/shared/vocab-srs.js`) is
Skoura's own code, written from the published model.

## Anki logo

Skoura uses the unmodified Anki logo only to identify its optional Anki and
AnkiConnect integration.

- Copyright Alex Fraser
- Source and licence: https://github.com/ankitects/anki/blob/main/LICENSE
- Official Anki website: https://apps.ankiweb.net/

The Anki licence provides limited alternative permission for referential logo
use when the logo is unmodified, the official website is linked, and the work
is clearly independent. Skoura is not part of or endorsed by the Anki project.

## External grammar resources

Skoura opens these guides and tools in the user's default web browser:
ToKini Andy and Cure Dolly (YouTube), Tae Kim's Guide, JLPT Sensei, IMABI,
Bunpro, the Genki and Minna no Nihongo publisher sites, Jisho, Tatoeba and
Microsoft's Japanese IME help. Each grammar lesson's Learn more link opens one
page from Tofugu's Japanese grammar guide, Tae Kim's Guide, JLPT Sensei or
IMABI. Each Skoura N5 deck card links to its word on
Jisho (https://jisho.org/) under Learn more. Their artwork and lesson content are not
included in Skoura. Resource cards use Skoura's own icons.

## Development and packaging dependencies

Installed npm packages are checked by `npm run test:licenses`. Skoura's runtime
dependency is Electron. Electron Builder and its transitive packages are used
to create the Windows installer and are not application study content. The
current dependency tree declares permissive MIT, ISC, BSD, Apache, Blue Oak,
Python, CC0, 0BSD, or compatible licence expressions. A release fails the local
licence audit if a package has no declared licence or introduces a GPL-family,
AGPL, LGPL, SSPL, BUSL, or proprietary dependency without manual review. The
VOICEVOX engine above is the one LGPL component, reviewed by hand: it is a
separate program installed beside the app, not an npm package, and the audit
checks that its licence texts, source link and voice credit are in place.
