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

The ten Level S Skoura Books are original Skoura stories. The illustrations
are © いらすとや (Irasutoya), by Takashi Mifune (みふねたかし), and used
as part of the illustrated pages. Narration is generated with VOICEVOX and
recorded ahead of time. Each book's last page credits its pictures and
voices, and the narration button's tooltip names the voices speaking.
Because the pictures may not be exported or passed on, the Skoura Books are
read only inside the app and are never offered as an EPUB.

- Voices. VOICEVOX:四国めたん narrates every story. コンビニで あさごはん
  can also be heard in VOICEVOX:玄野武宏. The second speaker is
  VOICEVOX:玄野武宏 in ともだちと ゲーム, えきは どこですか？,
  ゆうびんきょくで てがみを だします and プールで およぎます;
  VOICEVOX:春日部つむぎ in なんじに あいますか？, しゃしんを とっても
  いいですか？ and あたまが いたいです; and VOICEVOX:雨晴はう in
  としょかんで ほんを かります and へやを そうじします.
- コンビニで あさごはん · [Hungry shopper](https://www.irasutoya.com/2014/06/blog-post_4252.html), [Convenience store](https://www.irasutoya.com/2013/05/blog-post_6732.html), [Bread](https://www.irasutoya.com/2016/09/blog-post_89.html), [Wrapped onigiri](https://www.irasutoya.com/2015/04/blog-post_622.html), [Cashier](https://www.irasutoya.com/2013/06/blog-post_6071.html), [Water](https://www.irasutoya.com/2014/12/blog-post_635.html), [Shopping](https://www.irasutoya.com/2018/02/blog-post_33.html), [Eating onigiri](https://www.irasutoya.com/2021/01/blog-post_946.html).
- ともだちと ゲーム · [House](https://www.irasutoya.com/2016/07/blog-post_793.html), [Phone](https://www.irasutoya.com/2019/12/blog-post_601.html), [Doorbell](https://www.irasutoya.com/2013/11/blog-post_5352.html), [Game cartridge](https://www.irasutoya.com/2017/06/blog-post_509.html), [Friends playing](https://www.irasutoya.com/2018/06/blog-post_309.html), [Puzzled boy](https://www.irasutoya.com/2013/06/blog-post_5721.html), [Cheering boy](https://www.irasutoya.com/2016/01/blog-post_2.html).
- えきは どこですか？ · [Train](https://www.irasutoya.com/2013/04/blog-post_3537.html), [Open map](https://www.irasutoya.com/2018/03/blog-post_7.html), [Directions from a police officer](https://www.irasutoya.com/2013/12/blog-post_2599.html), [Road](https://www.irasutoya.com/2015/08/blog-post_12.html), [Convenience store](https://www.irasutoya.com/2013/05/blog-post_6732.html), [Station building](https://www.irasutoya.com/2013/10/blog-post_9894.html), [Boarding the train](https://www.irasutoya.com/2018/08/blog-post_60.html).
- としょかんで ほんを かります · [Library](https://www.irasutoya.com/2014/03/blog-post_1491.html), [Library interior](https://www.irasutoya.com/2014/03/blog-post_4453.html), [Girl reading](https://www.irasutoya.com/2014/04/blog-post_2077.html), [Librarian](https://www.irasutoya.com/2013/06/blog-post_8886.html), [Open book](https://www.irasutoya.com/2014/09/blog-post_670.html), [Cat](https://www.irasutoya.com/2013/12/blog-post_30.html), [House](https://www.irasutoya.com/2016/07/blog-post_793.html).
- なんじに あいますか？ · [Phone](https://www.irasutoya.com/2019/12/blog-post_601.html), [Girl on the phone](https://www.irasutoya.com/2016/09/blog-post_4.html), [Park](https://www.irasutoya.com/2013/05/blog-post_2602.html), [Two friends](https://www.irasutoya.com/2013/02/blog-post_3131.html), [3:00 clock](https://www.irasutoya.com/2013/07/30.html), [2:30 clock](https://www.irasutoya.com/2013/07/30.html), [House](https://www.irasutoya.com/2016/07/blog-post_793.html).
- ゆうびんきょくで てがみを だします · [Writing a letter](https://www.irasutoya.com/2016/12/blog-post_340.html), [Letter and envelope](https://www.irasutoya.com/2013/04/blog-post_823.html), [Post office](https://www.irasutoya.com/2013/02/blog-post_9098.html), [Postal worker](https://www.irasutoya.com/2013/03/blog-post_7462.html), [Stamp](https://www.irasutoya.com/2019/12/blog-post_65.html), [Mailing a letter](https://www.irasutoya.com/2015/08/blog-post_222.html), [Reading a letter](https://www.irasutoya.com/2020/06/blog-post_98.html).
- しゃしんを とっても いいですか？ · [Park](https://www.irasutoya.com/2013/05/blog-post_2602.html), [Two friends](https://www.irasutoya.com/2013/02/blog-post_3131.html), [White dog](https://www.irasutoya.com/2013/08/blog-post_334.html), [Camera](https://www.irasutoya.com/2015/01/blog-post_709.html), [Taking a photo](https://www.irasutoya.com/2020/11/blog-post_443.html).
- へやを そうじします · [Mother and child](https://www.irasutoya.com/2013/06/blog-post_3361.html), [Desk and chair](https://www.irasutoya.com/2013/01/blog-post_7617.html), [Open book](https://www.irasutoya.com/2014/09/blog-post_670.html), [Bookshelf](https://www.irasutoya.com/2015/08/blog-post_184.html), [Shirt](https://www.irasutoya.com/2013/05/t.html), [Chest of drawers](https://www.irasutoya.com/2015/04/blog-post_83.html), [Backpack](https://www.irasutoya.com/2014/01/blog-post_1406.html), [Door](https://www.irasutoya.com/2013/05/blog-post_2599.html), [Vacuuming](https://www.irasutoya.com/2014/04/blog-post_6323.html).
- あたまが いたいです · [Headache](https://www.irasutoya.com/2013/01/blog-post_2744.html), [Hospital](https://www.irasutoya.com/2013/02/blog-post_7202.html), [Waiting room](https://www.irasutoya.com/2015/10/blog-post_874.html), [Doctor and patient](https://www.irasutoya.com/2016/07/blog-post_348.html), [Thermometer](https://www.irasutoya.com/2020/02/blog-post_403.html), [Resting](https://www.irasutoya.com/2014/11/blog-post_75.html), [House](https://www.irasutoya.com/2016/07/blog-post_793.html).
- プールで およぎます · [Two friends](https://www.irasutoya.com/2013/02/blog-post_3131.html), [Lifeguard](https://www.irasutoya.com/2016/08/blog-post_244.html), [Swimsuits](https://www.irasutoya.com/2016/06/blog-post_471.html), [Swimmer](https://www.irasutoya.com/2016/07/blog-post_471.html), [Front crawl](https://www.irasutoya.com/2012/12/blog-post_429.html), [Drinking water](https://www.irasutoya.com/2018/07/blog-post_320.html).
- [Irasutoya terms](https://www.irasutoya.com/p/terms.html) and [FAQ](https://www.irasutoya.com/p/faq.html).

## Tadoku graded readers

The original Level S, Level 0 and Level 1 editions credit NPO Tadoku
Supporters (NPO多言語多読), the creators, and any other rights holders named
in each book. The additions listed below use the original PDF pages in order,
including the books’ credit and licence pages, unchanged and without added
narration. Skoura is free and non-commercial, and the books ship with its
installer under the licence above, so the Reading shelf works straight away.

- Original editions and creator credits. [Free Tadoku Books](https://tadoku.org/japanese/en/free-books-en/)
- Licence. [Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0)](https://creativecommons.org/licenses/by-nc-nd/4.0/)
- Publisher’s usage guide. [Guide to Using Our Free Tadoku Books](https://tadoku.org/japanese/en/free-books-en/note-en/)
- Level 0 additions. [花と色](https://tadoku.org/japanese/book/2746/), [よむ？？？](https://tadoku.org/japanese/book/4157/), [いいです](https://tadoku.org/japanese/book/6645/), [彼氏がほしい！](https://tadoku.org/japanese/book/8777/), [入れて](https://tadoku.org/japanese/book/5998/), [かまきり](https://tadoku.org/japanese/book/4906/).
- Level 1 additions. [山に行きました](https://tadoku.org/japanese/book/9295/), [チワワの花すけ～帽子とマフラー](https://tadoku.org/japanese/book/5371/), [チワワの花すけ～雪だるま](https://tadoku.org/japanese/book/43726/), [これは何でしょう？](https://tadoku.org/japanese/book/5883/), [三まいのおふだ](https://tadoku.org/japanese/book/47818/), [ディアさんの冬休み](https://tadoku.org/japanese/book/8884/).
- Level S additions. [すみません](https://tadoku.org/japanese/book/5509/), [TKG](https://tadoku.org/japanese/book/6459/).
- More Level 0 additions. [キツネとツル～イソップ物語より](https://tadoku.org/japanese/book/45891/), [畳生活](https://tadoku.org/japanese/book/39413/), [広島・宮島に行きましょう](https://tadoku.org/japanese/book/7595/), [ちょっと…](https://tadoku.org/japanese/book/5281/), [野菜の花](https://tadoku.org/japanese/book/2747/).
- More Level 1 additions. [金の斧銀の斧～イソップ物語より](https://tadoku.org/japanese/book/64329/), [ぼくのかぞく](https://tadoku.org/japanese/book/42390/), [がんばっているみなさんへ](https://tadoku.org/japanese/book/8688/), [京都のかえると大阪のかえる](https://tadoku.org/japanese/book/64041/).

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

## VOICEVOX

**Voice credits: VOICEVOX:四国めたん, VOICEVOX:玄野武宏, VOICEVOX:雨晴はう,
VOICEVOX:春日部つむぎ, VOICEVOX:青山龍星**

Skoura uses VOICEVOX for spoken Japanese, generated locally on this PC. It
speaks live with two voices: 四国めたん (Shikoku Metan, style ノーマル), the
default, and 玄野武宏 (Kurono Takehiro, style ノーマル), the voice of every Skoura
N5 deck card and the man's voice a learner can choose in Settings.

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
