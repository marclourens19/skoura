(function exposeKanjiMnemonics(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.KanjiMnemonicsData = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createKanjiMnemonics() {
  "use strict";

  // Mnemonics for the Kanji lessons, Skoura's own writing, added a level at a
  // time after review. Markup: {r:...} is a radical name, {k:...} a kanji
  // meaning and {rd:...} a reading; lessons highlight each in its colour.
  // A kanji's reading mnemonic is for the reading named in `reading`, the
  // one its N5 words use most; reviews still accept every reading.

  const RADICALS = Object.freeze({
    "⺍": "Three tiny strokes, like crumbs left on a plate. There's only a {r:little} bit left.",
    "冖": "A flat top with both sides bent down, sitting over whatever is under it like a {r:cover} on a pot.",
    "子": "A small figure with its arms held out wide, asking to be picked up. That's a {r:child}.",
    "生": "A sprout pushing up out of the ground, with new leaves on both sides. That's {r:life} starting.",
    "ノ": "One quick stroke from the top right down to the left: a {r:slash}.",
    "土": "A cross standing on a long flat line, like a stake driven into the ground. The ground is {r:earth}.",
    "儿": "Two strokes stepping off at the bottom of a kanji. They're a pair of {r:legs}.",
    "日": "A box with a line across the middle. Old drawings of the {r:sun} were a circle with a dot in it; square it off and you get this.",
    "木": "A trunk, branches reaching out and roots spreading below: a {r:tree}.",
    "一": "One line is {r:one}. Nothing simpler.",
    "言": "A {r:mouth} at the bottom with lines of words stacked above it, coming out. That's what you {r:say}.",
    "五": "The number five as a kanji. When you spot this shape inside another kanji, call it {r:five} in your stories.",
    "口": "An open square, like a {r:mouth} saying \"oh\".",
    "𠆢": "A wide pointed shape opening over the top of a kanji, like an {r:umbrella} keeping the parts below it dry.",
    "人": "Two legs walking: a {r:person}.",
    "亻": "When a person squeezes onto the left side of a kanji, they stand up tall and thin: a {r:standing person}.",
    "亅": "A line that drops straight down and curls up at the end: a {r:hook}.",
    "｜": "One straight up-and-down stroke: a {r:line}.",
    "馬": "A mane at the top, a long body, and four dots for legs galloping at the bottom. That's a {r:horse}.",
    "尸": "A shape like someone lying down, seen from the side: a {r:body} at rest.",
    "丶": "A single short tap of the brush: a {r:dot}.",
    "亠": "A dot on top of a flat line, like the knob on a {r:lid}.",
    "冂": "Three sides of a box, open at the bottom: a {r:frame}.",
    "聿": "A hand holding a stick upright with lines across it: a writing {r:brush}.",
    "食": "An {r:umbrella} roof over a bowl piled with good food. Time to {r:eat}.",
    "欠": "A person at the bottom with their mouth opening wide at the top: a big {r:yawn}.",
    "目": "A tall box with lines across it: an {r:eye} turned on its side.",
    "寸": "A hand with a dot marking a spot on the wrist, about an {r:inch} below the palm.",
    "雨": "A cloud with drops falling inside it: {r:rain}.",
    "田": "A field split into four plots by paths between them: a {r:rice field}.",
    "乙": "One stroke that zigs, zags and flicks up at the end: a {r:zigzag}.",
    "車": "Seen from above: an axle through the middle with a wheel at each end. Today it's a {r:car}.",
    // Level 2
    "卜": "A stick with a little crack ticking off its side. People once read their {r:fortune} from cracks like this.",
    "𠂉": "A short slash over a flat line: someone bent down low, a {r:crouching person}.",
    "母": "A figure holding two little dots close to her chest, like a {r:mother} holding her babies.",
    "又": "A hand reaching out, pulling back, and reaching out {r:again}.",
    "父": "Two strokes on top and a cross below, like crossed tools in the hands of a {r:father} hard at work.",
    "士": "It looks like {r:earth} (土), but here the top line is the longer one: a {r:scholar} standing tall above the ground.",
    "丷": "Two strokes leaning away from each other, as if something was {r:split} down the middle.",
    "月": "A tall box with two lines inside, an old drawing of the crescent {r:moon}.",
    "刂": "Two upright strokes on the right of a kanji, the long one hooked at the bottom: a {r:blade}.",
    "夕": "A moon only half risen, low in the sky. It's {r:evening}.",
    "彳": "Two short slashes over a line, like someone caught mid-{r:step} on the left of a kanji.",
    "幺": "Two little loops twisted together: a short length of {r:thread}.",
    "夂": "Legs dragging along at the bottom of a kanji, walking {r:slow}.",
    "工": "A beam with a flat top and bottom, the kind a builder sets in place. It's {r:work}.",
    "門": "Two doors swinging open side by side: a {r:gate}.",
    "行": "A crossroads seen from above, with streets going left and right. Pick one and {r:go}.",
    "舌": "A {r:mouth} at the bottom with something long poking up out of it: a {r:tongue}.",
    "二": "Two lines are {r:two}.",
    "大": "A person stretching their arms as wide as they go: {r:big}.",
    "小": "A line with a tiny dot on each side, much smaller than the {r:big} person. It's {r:small}.",
    "山": "Three peaks, the middle one the tallest: a {r:mountain}.",
    // Level 3
    "入": "Two strokes leaning together at the top, like the open flaps of a tent you {r:enter}.",
    "辶": "A dot, then a long line curving along the bottom of a kanji: a winding {r:road}.",
    "灬": "Four little dots along the bottom of a kanji, like tongues of {r:flames} under a pot.",
    "長": "An old man walking along, his hair blowing out behind him, very {r:long}.",
    "白": "A {r:sun} with a little ray of light on top, shining bright {r:white}.",
    "罒": "A row of little boxes side by side, like the holes in a fishing {r:net}.",
    "貝": "An {r:eye}-shaped body with two little feet: a {r:shell}. Long ago, shells were money.",
    "米": "A stalk with grains scattering in every direction: {r:rice}.",
    "厶": "A little bent shape, like someone pointing at their own nose: your {r:self}.",
    "耳": "A tall shape with lines across it, like the folds inside an {r:ear}.",
    "水": "A stream running down the middle, with drops splashing off each side: {r:water}.",
    "干": "A pole with a crossbar, the kind you hang washing on to {r:dry}.",
    "宀": "A dot on top of a wide arch: a {r:roof}.",
    "囗": "A big empty square: a {r:box}.",
    // Level 4
    "八": "Two strokes spreading apart from each other at the bottom: {r:eight}.",
    "七": "A cross whose foot curls up to the right: {r:seven}.",
    "九": "A bent arm with a little hook at the end: {r:nine}.",
    "十": "A simple cross: {r:ten}.",
    "万": "A flat top with a hooked stroke hanging down: {r:ten thousand}.",
    "火": "A flame in the middle with sparks flying off each side: {r:fire}.",
    "王": "Three lines joined by one down the middle. The {r:king} connects heaven, people and earth.",
    "刀": "A blade with a handle hooked at the top: a {r:knife}.",
    "力": "An arm bent at the elbow, muscles flexed: {r:power}.",
    "女": "A figure kneeling with her arms crossed in front: a {r:woman}.",
    // Level 5
    "西": "A box with a lid and two legs inside, like a saloon's swinging doors out in the Wild {r:west}.",
    "爿": "A tall stroke on the left with short ones beside it, like a {r:bed} stood up on its end.",
    "匕": "A curved stroke with a little flick at the bottom: a {r:spoon}.",
    "凵": "An open box with no lid: a {r:container}.",
    "川": "Three lines flowing down side by side: a {r:river}.",
    "气": "Wisps curling up and drifting off to the side: {r:steam}.",
    "广": "A roof with a single wall down the left side: a lean-to {r:shelter}.",
    "首": "Two strands of hair on top of a face with a big {r:eye}: a {r:head}.",
    "礻": "A small table with an offering on top: an {r:altar}.",
    "手": "A palm with lines across it and a wrist below: a {r:hand}.",
    "止": "A foot planted firmly on the ground: {r:stop}.",
    // Added with the version 1.1 kanji
    "艹": "Two short stalks poking up through a crossbar, like new shoots of {r:grass} pushing through a fence.",
    "穴": "A {r:roof} with two strokes spreading apart under it, like the dark mouth of a {r:hole} dug beneath a house.",
    "斤": "Two slanting strokes for the blade and a long handle down the right side: an {r:axe}.",
    "立": "A dot for a head, arms held out and both feet planted on a flat line. Someone getting up to {r:stand}.",
    // Added with 曜
    "羽": "Two wings side by side, each with little lines across it: a pair of {r:feathers}.",
    "隹": "A small bird perched on the right of a kanji, its wing drawn as lines stacked down its side. It's a {r:bird}."
  });

  const KANJI = Object.freeze({
    "学": {
      meaning: "A {r:child} sits under the {r:cover} of a school roof with a {r:little} sparkle of ideas over their head. They're there to {k:study}.",
      reading: "がく",
      readingMnemonic: "The child studies so hard that their jaw drops and they {rd:gawk} (がく) at the board."
    },
    "生": {
      meaning: "The {r:life} radical on its own: a sprout breaking out of the ground. That's {k:life}, and {k:birth}.",
      reading: "せい",
      readingMnemonic: "When new {k:life} is born, the first thing everyone does is {rd:say} (せい) its name."
    },
    "先": {
      meaning: "Fast {r:legs} kick up {r:earth} in a {r:slash} as they run {k:ahead}. Whatever is ahead of you was there first, so it also means {k:previous}.",
      reading: "せん",
      readingMnemonic: "Who is always a step ahead of you? Your {rd:sen}sei (先生, せんせい)."
    },
    "日": {
      meaning: "The {r:sun} radical on its own. The {k:sun} comes up and it's a new {k:day}.",
      reading: "にち",
      readingMnemonic: "Each day the sun warms your {rd:knee}, then your {rd:cheek}: knee-chee, にち."
    },
    "本": {
      meaning: "A {r:tree} with {r:one} line across its roots, marking where it starts: its origin. Paper comes from trees, so it's also a {k:book}.",
      reading: "ほん",
      readingMnemonic: "You're so lost in your {k:book} at the lights that the car behind you has to {rd:honk} (ほん)."
    },
    "語": {
      meaning: "{r:Five} {r:mouths} {r:say} the same thing five different ways. That's {k:language}.",
      reading: "ご",
      readingMnemonic: "Scared of learning a new language? Just {rd:go} (ご) for it."
    },
    "今": {
      meaning: "Open the {r:umbrella} {r:one} time, right {k:now}, before the rain hits.",
      reading: "いま",
      readingMnemonic: "{rd:Emma} (いま) never waits. Whatever it is, she wants it {k:now}."
    },
    "人": {
      meaning: "The {r:person} radical on its own: a {k:person} walking along.",
      reading: "じん",
      readingMnemonic: "A {k:person} from Japan is a 日本人 (にほんじん). Picture them sipping a {rd:gin} (じん) and tonic."
    },
    "何": {
      meaning: "A {r:standing person} opens their {r:mouth} and points, finger bent like a {r:hook}, at {r:one} thing: \"{k:What} is that?\"",
      reading: "なに",
      readingMnemonic: "The child keeps asking \"What's that?\", and the {rd:nanny} (なに) has to answer every time."
    },
    "中": {
      meaning: "A {r:line} goes straight through the {k:middle} of a {r:mouth}, right {k:inside} it.",
      reading: "なか",
      readingMnemonic: "The door {rd:knocker} (なか) hangs in the {k:middle} of the door."
    },
    "駅": {
      meaning: "Before trains, a {k:station} was where a tired {r:horse} rested its {r:body}, and the map marked it with a {r:dot}.",
      reading: "えき",
      readingMnemonic: "You get off at the {k:station} and pat your pockets: \"{rd:Eh}? {rd:Key}?\" (えき) You left your key on the train."
    },
    "高": {
      meaning: "A tall tower: a {r:lid} on top, a {r:mouth} for a window and a {r:frame} at the bottom. It's {k:high}, and building it was {k:expensive}.",
      reading: "たか",
      readingMnemonic: "The tower is so {k:high} that halfway up you can only {rd:talk a} (たか) little before you run out of breath."
    },
    "書": {
      meaning: "Hold a {r:brush} over your paper out in the {r:sun} and {k:write}.",
      reading: "か",
      readingMnemonic: "A crow lands on your page while you write and shouts \"{rd:Caw}!\" (か). Think 書く (かく), to write."
    },
    "飲": {
      meaning: "You {r:eat} until you're full, and your mouth opens in a big {r:yawn}. Better {k:drink} something to wake up.",
      reading: "の",
      readingMnemonic: "You reach for a {k:drink}, but the cup is empty. \"{rd:No}!\" (の) Think 飲む (のむ), to drink."
    },
    "見": {
      meaning: "An {r:eye} on {r:legs} walks around town to {k:see} everything.",
      reading: "み",
      readingMnemonic: "The walking eye spins round and shouts \"Look at {rd:me}!\" (み). Think 見る (みる), to see."
    },
    "食": {
      meaning: "The {r:eat} radical on its own: a roof over a bowl of {k:food}, ready to {k:eat}.",
      reading: "た",
      readingMnemonic: "The bowl lands on the table. \"{rd:Ta}-da!\" (た) Think 食べる (たべる), to eat."
    },
    "時": {
      meaning: "The {r:sun}'s shadow moves an {r:inch} across the {r:earth}, telling the {k:time}.",
      reading: "じ",
      readingMnemonic: "\"{rd:Gee}, (じ) look at the time!\""
    },
    "電": {
      meaning: "{r:Rain} pours onto the {r:rice field} and a {r:zigzag} of lightning strikes it. That's {k:electricity}.",
      reading: "でん",
      readingMnemonic: "The lightning hits the {rd:den} (でん) where a bear was sleeping, and every light in it switches on."
    },
    "車": {
      meaning: "The {r:car} radical on its own. It's a {k:car}, or any {k:vehicle} on wheels.",
      reading: "くるま",
      readingMnemonic: "The coolest driver you know is your {rd:cool ma} (くるま), cruising by in her car."
    },
    // Level 2
    "上": {
      meaning: "A {r:fortune} stick stands on {r:one} flat line, pointing {k:up}. Whatever is on top is {k:above}.",
      reading: "うえ",
      readingMnemonic: "A balloon floats {k:up} out of reach. \"{rd:Ooh}! {rd:Eh}?\" (うえ) Think 上 (うえ), on top."
    },
    "毎": {
      meaning: "A {r:crouching person} kneels down to help their {r:mother}, {k:every} single day.",
      reading: "まい",
      readingMnemonic: "{rd:My} (まい) mother, {k:every} day. Think 毎日 (まいにち), every day."
    },
    "友": {
      meaning: "Under a {r:slash} and {r:one} line, a hand reaches out to help you {r:again} and {r:again}. That's a {k:friend}.",
      reading: "ゆう",
      readingMnemonic: "Every time you walk in, your {k:friend} lights up: \"It's {rd:you}!\" (ゆう) Think 友人 (ゆうじん), a friend."
    },
    "校": {
      meaning: "Long ago a {r:father} taught the village children under a {r:tree}, with a {r:lid} of a roof over them: the first {k:school}.",
      reading: "こう",
      readingMnemonic: "At {k:school} today the class learns to write {rd:code} (こう). Think 学校 (がっこう)."
    },
    "読": {
      meaning: "A {r:scholar} stands on their {r:legs} under the {r:cover} of a library roof and {r:says} every word aloud as they {k:read}.",
      reading: "よ",
      readingMnemonic: "You {k:read} with one hand and spin a {rd:yo}-yo (よ) with the other. Think 読む (よむ), to read."
    },
    "前": {
      meaning: "Before the battle, a warrior stands in {k:front} of the {r:moon} and {r:splits} {r:one} log with a {r:blade}.",
      reading: "まえ",
      readingMnemonic: "A {rd:mare} (まえ) trots in {k:front} of the herd, ahead of all the other horses. Think 名前 (なまえ), your name, which comes before everything else."
    },
    "下": {
      meaning: "{r:One} flat line, with a {r:fortune} stick hanging {k:down} {k:below} it.",
      reading: "した",
      readingMnemonic: "A {rd:sheet} (した) has slipped {k:down} under the bed. Think 下 (した), below."
    },
    "外": {
      meaning: "In the {r:evening}, a fortune-teller sets up their {r:fortune} sticks {k:outside}, under the open sky.",
      reading: "そと",
      readingMnemonic: "{k:Outside} in the yard, a big {rd:sow} (そ) pokes her {rd:toe} (と) out of the mud. Think 外 (そと), outside."
    },
    "後": {
      meaning: "Take a {r:step}, trip on a {r:thread}, and walk on {r:slow}. You end up {k:behind} everyone, arriving {k:after} them.",
      reading: "あと",
      readingMnemonic: "Stuck {k:behind} the crowd, all you can see is {rd:a toe} (あと) of the person in front. Think 後で (あとで), later."
    },
    "右": {
      meaning: "A {r:slash} and {r:one} line make a hand, and under it is a {r:mouth}. It's the hand most people eat with: the {k:right}.",
      reading: "みぎ",
      readingMnemonic: "At dinner you pass the ghee to the {k:right}, and the person there calls \"{rd:Me}! {rd:Ghee}!\" (みぎ)"
    },
    "左": {
      meaning: "The same hand, a {r:slash} and {r:one} line, holds a tool for {r:work}. Most people hold the tool steady with their {k:left}.",
      reading: "ひだり",
      readingMnemonic: "{rd:Heidi Lee} (ひだり) always sits on your {k:left}."
    },
    "間": {
      meaning: "The {r:sun} shines through the gap {k:between} the doors of a {r:gate}. That gap is an {k:interval}.",
      reading: "かん",
      readingMnemonic: "{rd:Can} (かん) you squeeze {k:between} the gate doors? Think 時間 (じかん), time between two moments."
    },
    "行": {
      meaning: "The {r:go} radical on its own: a crossroads. Choose a road and {k:go}.",
      reading: "い",
      readingMnemonic: "You're {rd:ea}ger (い) to {k:go}, so off you set. Think 行く (いく), to go."
    },
    "話": {
      meaning: "Move your {r:tongue} and {r:say} what you think. You {k:speak}, you {k:talk}.",
      reading: "はな",
      readingMnemonic: "{rd:Hannah} (はな) could {k:talk} all day. Think 話す (はなす), to speak."
    },
    "半": {
      meaning: "Something is {r:split} at the top, there are {r:two} lines, and one {r:line} cuts straight down the middle. It's cut in {k:half}.",
      reading: "はん",
      readingMnemonic: "Tear the bread in {k:half} with your bare {rd:hand} (はん). Think 半分 (はんぶん), half."
    },
    "大": {
      meaning: "The {r:big} radical on its own: a person with their arms spread wide. {k:Big}.",
      reading: "だい",
      readingMnemonic: "To colour something that {k:big}, you need a whole bucket of {rd:dye} (だい)."
    },
    "小": {
      meaning: "The {r:small} radical on its own: a line with two tiny dots. {k:Small}.",
      reading: "ちい",
      readingMnemonic: "A {k:small} mouse nibbles a crumb of {rd:chee}se (ちい). Think 小さい (ちいさい), small."
    },
    "山": {
      meaning: "The {r:mountain} radical on its own: three peaks. A {k:mountain}.",
      reading: "やま",
      readingMnemonic: "Halfway up the {k:mountain} you meet a {rd:yak} and its {rd:ma} (やま)."
    },
    // Level 3
    "入": {
      meaning: "The {r:enter} radical on its own: the open flaps of a tent. You {k:enter}, or {k:put} something {k:in}.",
      reading: "はい",
      readingMnemonic: "Every time you {k:enter} a room, you say \"{rd:Hi}!\" (はい). Think 入る (はいる), to go in."
    },
    "週": {
      meaning: "Each day you walk the {r:road} past the {r:frame} of the old well, kick the {r:earth} and fill your {r:mouth} with breakfast. Seven days of that is a {k:week}.",
      reading: "しゅう",
      readingMnemonic: "You walk so far each {k:week} that you wear out a pair of {rd:shoes} (しゅう). Think 来週 (らいしゅう), next week."
    },
    "長": {
      meaning: "The {r:long} radical on its own: an old man with long hair. It's {k:long}, and the one with the longest hair is the {k:leader}.",
      reading: "なが",
      readingMnemonic: "Your {rd:nag}ging (なが) neighbour goes on for a very {k:long} time. Think 長い (ながい), long."
    },
    "白": {
      meaning: "The {r:white} radical on its own: the bright sun. {k:White}.",
      reading: "しろ",
      readingMnemonic: "{rd:She rows} (しろ) a little {k:white} boat across the lake. Think 白い (しろい), white."
    },
    "買": {
      meaning: "Cast a {r:net} and haul up a {r:shell}. Shells were money long ago, so now you can {k:buy} anything.",
      reading: "か",
      readingMnemonic: "With a whole net of shells, you {k:buy} a shiny new {rd:car} (か). Think 買う (かう), to buy."
    },
    "来": {
      meaning: "{r:One} line over a stalk of {r:rice}: the next harvest is on its way. It will {k:come}, {k:next} year.",
      reading: "らい",
      readingMnemonic: "The baker says the {rd:rye} (らい) bread will {k:come} in {k:next} year. Think 来年 (らいねん), next year."
    },
    "休": {
      meaning: "A {r:standing person} leans against a {r:tree} to {k:rest}. A whole day of rest is a {k:holiday}.",
      reading: "やす",
      readingMnemonic: "Leaning on the tree, the tired worker sighs: \"{rd:Yasss} (やす), time to rest.\" Think 休む (やすむ), to rest."
    },
    "雨": {
      meaning: "The {r:rain} radical on its own: drops falling from a cloud. {k:Rain}.",
      reading: "あめ",
      readingMnemonic: "You look out at the {k:rain} again. \"{rd:Ah, meh}.\" (あめ) Think 雨 (あめ), rain."
    },
    "言": {
      meaning: "The {r:say} radical on its own: words coming out of a mouth. To {k:say}, or a {k:word}.",
      reading: "い",
      readingMnemonic: "An {rd:eel} (い) opens its mouth, but it can't {k:say} a single {k:word}. Think 言う (いう), to say."
    },
    "会": {
      meaning: "Under one {r:umbrella} stand {r:two} friends and your {r:self}. You {k:meet} up. People who meet like this make an {k:association}.",
      reading: "かい",
      readingMnemonic: "You {k:meet} your friend {rd:Kai} (かい) at the office where he works. Think 会社 (かいしゃ), a company."
    },
    "聞": {
      meaning: "Press your {r:ear} to the {r:gate} to {k:hear} what's inside. {k:Listen}, then {k:ask} who's there.",
      reading: "き",
      readingMnemonic: "You {k:listen} with your ear pressed to the {rd:key}hole (き). Think 聞く (きく), to listen."
    },
    "一": {
      meaning: "The {r:one} radical on its own. {k:One}.",
      reading: "いち",
      readingMnemonic: "Just {k:one} mosquito bite, and it's so {rd:itchy} (いち). Think 一 (いち), one."
    },
    "水": {
      meaning: "The {r:water} radical on its own: a splashing stream. {k:Water}.",
      reading: "みず",
      readingMnemonic: "\"Give {rd:me} some {k:water},\" begs the lion at the {rd:zoo} (みず). Think 水 (みず), water."
    },
    "年": {
      meaning: "Once a {k:year}, after the harvest, a {r:crouching person} hangs the rice out to {r:dry}.",
      reading: "ねん",
      readingMnemonic: "Every {k:year} you visit your {rd:Nan} (ねん) on her birthday. Think 二年 (にねん), two years."
    },
    "二": {
      meaning: "The {r:two} radical on its own: two lines. {k:Two}.",
      reading: "に",
      readingMnemonic: "Everyone has {k:two} {rd:knee}s (に). Think 二 (に), two."
    },
    "三": {
      meaning: "{r:Two} lines and {r:one} more make {k:three}.",
      reading: "さん",
      readingMnemonic: "Imagine {k:three} {rd:sun}s (さん) in the sky at once. Think 三 (さん), three."
    },
    "四": {
      meaning: "A pair of {r:legs} inside a {r:box}. A table in a box has {k:four} legs, one in each corner.",
      reading: "よん",
      readingMnemonic: "Over {rd:yon}der (よん) stand {k:four} tables in a row. Think 四 (よん), four."
    },
    // Level 4
    "五": {
      meaning: "The {r:five} radical on its own. {k:Five}.",
      reading: "ご",
      readingMnemonic: "Your team scores {k:five} {rd:go}als (ご) in one match. Think 五 (ご), five."
    },
    "六": {
      meaning: "Put a {r:lid} on a box of {r:eight} biscuits, come back later, and two are gone: {k:six} left.",
      reading: "ろく",
      readingMnemonic: "Stack {k:six} {rd:rock}s (ろく) into a tower. Think 六 (ろく), six."
    },
    "七": {
      meaning: "The {r:seven} radical on its own. {k:Seven}.",
      reading: "しち",
      readingMnemonic: "{rd:She cheat}s (しち) at cards {k:seven} times in one game. Think 七 (しち), seven."
    },
    "八": {
      meaning: "The {r:eight} radical on its own: two strokes spreading apart. {k:Eight}.",
      reading: "はち",
      readingMnemonic: "{k:Eight} eggs {rd:hatch} (はち) at once. Think 八 (はち), eight."
    },
    "九": {
      meaning: "The {r:nine} radical on its own. {k:Nine}.",
      reading: "きゅう",
      readingMnemonic: "{k:Nine} people stand in a {rd:queue} (きゅう) for the bus. Think 九 (きゅう), nine."
    },
    "十": {
      meaning: "The {r:ten} radical on its own: a cross. {k:Ten}.",
      reading: "じゅう",
      readingMnemonic: "You pour {k:ten} glasses of {rd:juice} (じゅう). Think 十 (じゅう), ten."
    },
    "百": {
      meaning: "{r:One} line over something {r:white}: a single white page with a {k:hundred} words on it.",
      reading: "ひゃく",
      readingMnemonic: "With a loud \"{rd:Hyak}!\" (ひゃく), the karate master breaks a {k:hundred} boards. Think 百 (ひゃく), a hundred."
    },
    "千": {
      meaning: "A {r:slash} across {r:ten}: slash through ten stacks of a hundred and you've counted a {k:thousand}.",
      reading: "せん",
      readingMnemonic: "You count out a {k:thousand} {rd:cent}s (せん), one by one. Think 千 (せん), a thousand."
    },
    "万": {
      meaning: "The {r:ten thousand} radical on its own. {k:Ten thousand}.",
      reading: "まん",
      readingMnemonic: "The stadium holds {k:ten thousand} fans, and every {rd:man} (まん) is cheering. Think 万 (まん), ten thousand."
    },
    "円": {
      meaning: "A {r:frame} with {r:one} line across and a {r:line} down the middle, like a coin in a purse: a {k:yen} coin, round as a {k:circle}.",
      reading: "えん",
      readingMnemonic: "At the {rd:end} (えん) of the day, you count your {k:yen}. Think 千円 (せんえん), a thousand yen."
    },
    "月": {
      meaning: "The {r:moon} radical on its own. The {k:moon} goes round the earth once a {k:month}.",
      reading: "げつ",
      readingMnemonic: "Every {k:month} you {rd:get} (げつ) paid, right as the full {k:moon} comes up."
    },
    "火": {
      meaning: "The {r:fire} radical on its own. {k:Fire}.",
      reading: "ひ",
      readingMnemonic: "The {k:fire} flares up and you jump back with a \"{rd:Hee}!\" (ひ) Think 火 (ひ), a fire."
    },
    "木": {
      meaning: "The {r:tree} radical on its own. A {k:tree}, and the {k:wood} it gives.",
      reading: "き",
      readingMnemonic: "Someone hid the house {rd:key} (き) high up in the {k:tree}. Think 木 (き), a tree."
    },
    "金": {
      meaning: "Under an {r:umbrella}, a {r:king} sits on {r:split} sacks of {k:gold}: all his {k:money}.",
      reading: "かね",
      readingMnemonic: "You count your {k:money} in the {rd:car} (か) and stuff it into a {rd:ne}t bag (ね): かね. Think お金 (おかね)."
    },
    "土": {
      meaning: "The {r:earth} radical on its own. {k:Earth}, or {k:soil}.",
      reading: "つち",
      readingMnemonic: "The seeds are just planted, so the gardener warns: \"Don't {rd:touch} (つち) the {k:soil}!\" Think 土 (つち)."
    },
    "分": {
      meaning: "Take a {r:knife} and cut {r:eight} slices: each one is a {k:part}. A {k:minute} is a part of an hour, and once something is cut into parts you can {k:understand} it.",
      reading: "ぶん",
      readingMnemonic: "Cut the {rd:bun} (ぶん) into {k:parts} to share it. Think 半分 (はんぶん), half."
    },
    "午": {
      meaning: "At {k:noon}, a {r:crouching person} sits down to eat lunch by a signpost shaped like {r:ten}.",
      reading: "ご",
      readingMnemonic: "At {k:noon} the farm {rd:go}at (ご) gets its lunch. Think 午後 (ごご), afternoon."
    },
    "男": {
      meaning: "{r:Power} in the {r:rice field}: the {k:man} who works it all day.",
      reading: "おとこ",
      readingMnemonic: "The {k:man} comes in from the field and spots his lunch: \"{rd:Oh, taco}!\" (おとこ) Think 男 (おとこ), a man."
    },
    "女": {
      meaning: "The {r:woman} radical on its own. A {k:woman}.",
      reading: "おんな",
      readingMnemonic: "A {k:woman} sits {rd:on a} (おんな) bench in the park. Think 女の子 (おんなのこ), a girl."
    },
    "子": {
      meaning: "The {r:child} radical on its own. A {k:child}.",
      reading: "こ",
      readingMnemonic: "The {k:child} begs for a cup of hot {rd:co}coa (こ). Think 女の子 (おんなのこ), a girl."
    },
    // Level 5
    "父": {
      meaning: "The {r:father} radical on its own. Your {k:father}.",
      reading: "ちち",
      readingMnemonic: "Your {k:father}'s little dog is called {rd:Chichi} (ちち). Think 父 (ちち), my father."
    },
    "母": {
      meaning: "The {r:mother} radical on its own. Your {k:mother}.",
      reading: "はは",
      readingMnemonic: "Your {k:mother} laughs at your joke: \"{rd:Ha ha}!\" (はは) Think 母 (はは), my mother."
    },
    "東": {
      meaning: "The {r:sun} rises behind a {r:tree}. That's the {k:east}.",
      reading: "ひがし",
      readingMnemonic: "Running {k:east} into the sunrise, {rd:he gashes} (ひがし) his knee on a branch. Think 東 (ひがし), east."
    },
    "西": {
      meaning: "The {r:west} radical on its own. The {k:west}.",
      reading: "にし",
      readingMnemonic: "You find a quiet {rd:niche} (にし) facing {k:west} to watch the sunset. Think 西 (にし), west."
    },
    "南": {
      meaning: "In the warm {k:south}, {r:ten} shirts hang out to {r:dry} on a {r:frame}, {r:split} along the line.",
      reading: "みなみ",
      readingMnemonic: "Everyone wants the sunny {k:south}-facing seat: \"{rd:Me! Na, me!}\" (みなみ) Think 南 (みなみ), south."
    },
    "北": {
      meaning: "A {r:bed} and a {r:spoon} back to back. Up in the cold {k:north}, you eat breakfast without leaving bed.",
      reading: "きた",
      readingMnemonic: "Up in the cold {k:north}, the cabin owner hands you the {rd:key} and you say \"{rd:Ta}!\" (きた) Think 北 (きた), north."
    },
    "出": {
      meaning: "A {r:mountain} rising up and out of a {r:container}. It climbs out and {k:leaves}; the way out is the {k:exit}.",
      reading: "で",
      readingMnemonic: "As soon as {rd:day} (で) breaks, you {k:leave} the house. Think 出る (でる), to go out."
    },
    "名": {
      meaning: "In the {r:evening} it's too dark to see faces, so you open your {r:mouth} and call out your {k:name}.",
      reading: "な",
      readingMnemonic: "\"{rd:Nah} (な), that's not my {k:name}!\""
    },
    "国": {
      meaning: "A {r:king} with a {r:dot} of a jewel, inside the {r:box} of his borders: his {k:country}.",
      reading: "こく",
      readingMnemonic: "In every {k:country} the morning starts the same way: a {rd:cock} crows and a dove {rd:coo}s (こく). Think 外国 (がいこく), a foreign country."
    },
    "川": {
      meaning: "The {r:river} radical on its own: three lines of flowing water. A {k:river}.",
      reading: "かわ",
      readingMnemonic: "The little {k:river} is so pretty you squeal: \"{rd:Kawa}ii!\" (かわ) Think 川 (かわ), a river."
    },
    "天": {
      meaning: "{r:One} line over something {r:big}: the {k:sky}, {k:heaven}, the one thing above everything.",
      reading: "てん",
      readingMnemonic: "Look up at the night {k:sky} and count to {rd:ten} (てん) stars. Think 天 (てん), the heavens."
    },
    "気": {
      meaning: "{r:Steam} rises, with a {r:slash} and a {r:dot} drifting up into the {k:air}. The feel of a place is its {k:spirit}, how it makes you {k:feel}.",
      reading: "き",
      readingMnemonic: "After a good sleep you feel {rd:kee}n (き) and full of {k:spirit}. Think 天気 (てんき), the weather."
    },
    "店": {
      meaning: "Under a {r:shelter}, a {r:fortune}-teller opens their {r:mouth} to call in customers. It's a {k:shop}.",
      reading: "みせ",
      readingMnemonic: "The {k:shop} is packed, so you wave: \"{rd:Me! Say}, me!\" (みせ) Think 店 (みせ), a shop."
    },
    "道": {
      meaning: "A {r:head} moving along a {r:road}: the {k:way} you're going, the {k:road} you take.",
      reading: "みち",
      readingMnemonic: "Someone says you took a shortcut off the {k:road}. \"{rd:Me? Cheat}?\" (みち) Think 道 (みち), a road."
    },
    "社": {
      meaning: "An {r:altar} on the {r:earth} is a {k:shrine}. People used to gather at shrines; now they gather at a {k:company}.",
      reading: "しゃ",
      readingMnemonic: "The {rd:Shah} (しゃ) runs a huge {k:company}. Think 会社 (かいしゃ), a company."
    },
    "手": {
      meaning: "The {r:hand} radical on its own. A {k:hand}.",
      reading: "て",
      readingMnemonic: "Hold your {rd:te}nnis racket (て) firmly in your {k:hand}. Think 手 (て), a hand."
    },
    "足": {
      meaning: "A round knee, like a {r:mouth}, over a foot that can {r:stop} you in your tracks: your {k:leg} and {k:foot}.",
      reading: "あし",
      readingMnemonic: "You step on hot, {rd:ashy} (あし) coals and burn your {k:foot}. Think 足 (あし), a foot."
    },
    "目": {
      meaning: "The {r:eye} radical on its own. An {k:eye}.",
      reading: "め",
      readingMnemonic: "You look at a dull painting, and your {k:eyes} say \"{rd:Meh}.\" (め) Think 目 (め), an eye."
    },
    "口": {
      meaning: "The {r:mouth} radical on its own. A {k:mouth}, or any {k:opening}.",
      reading: "くち",
      readingMnemonic: "You tickle the baby, \"{rd:Coochie} coo!\" (くち), and its little {k:mouth} opens in a laugh. Think 口 (くち), a mouth."
    },
    "耳": {
      meaning: "The {r:ear} radical on its own. An {k:ear}.",
      reading: "みみ",
      readingMnemonic: "Your cat {rd:Mimi} (みみ) has big pointy {k:ears}. Think 耳 (みみ), an ear."
    },
    // Added with version 1.1
    "安": {
      meaning: "A {r:woman} is home under her own {r:roof} with the door locked. She feels {k:safe} and {k:peaceful}, and staying in costs nothing, so it's {k:cheap} too.",
      reading: "やす",
      readingMnemonic: "Ask the stallholder if it's {k:cheap} and she beams: \"{rd:Yes, sir}!\" (やす) Think 安い (やすい), cheap."
    },
    "花": {
      meaning: "{r:Grass} grows tall. A {r:standing person} digs around it with a {r:spoon}, and up comes a {k:flower}.",
      reading: "はな",
      readingMnemonic: "Hold the {k:flower} up to your nose and sniff. Handy: the Japanese word for nose is also {rd:hana} (はな). Think 花 (はな), a flower."
    },
    "魚": {
      meaning: "A {r:crouching person} grills a {k:fish} over the {r:flames}. Its scales are criss-crossed like the paths of a {r:rice field}.",
      reading: "さかな",
      readingMnemonic: "The fishmonger drops a {k:fish} into your {rd:sack}, then shouts \"{rd:Nah}, wrong one!\" (さかな) Think 魚 (さかな), a fish."
    },
    "空": {
      meaning: "Builders hard at {r:work} dig a {r:hole} so deep that, looking up from the bottom, all you see is {k:sky}. Nothing else is down there: it's {k:empty}.",
      reading: "そら",
      readingMnemonic: "The {rd:sola}r panels (そら) all point up at the {k:sky}. Think 空 (そら), the sky."
    },
    "古": {
      meaning: "{r:Ten} {r:mouths} have told this story, one after the other, for years and years. It's very {k:old}.",
      reading: "ふる",
      readingMnemonic: "Grandpa's {k:old} attic is {rd:full} (ふる) of dusty boxes. Think 古い (ふるい), old."
    },
    "少": {
      meaning: "Something already {r:small} has a {r:slash} cut off it. Now there's only {k:a little} left, {k:few} pieces.",
      reading: "すこ",
      readingMnemonic: "There's only {k:a little} ice cream left, so you {rd:scoo}p (すこ) the last bit. Think 少し (すこし), a little."
    },
    "新": {
      meaning: "{r:Stand} by a {r:tree} with an {r:axe}, chop, and you have fresh, {k:new} wood.",
      reading: "あたら",
      readingMnemonic: "Your friend {rd:Atara} (あたら) can't stop showing off her {k:new} shoes. Think 新しい (あたらしい), new."
    },
    "多": {
      meaning: "One {r:evening} stacked on top of another {r:evening}: night after night, {k:many} of them. That's {k:a lot}.",
      reading: "おお",
      readingMnemonic: "You open the jar and gasp: \"{rd:Oh}! (おお) So {k:many} sweets!\" Think 多い (おおい), many."
    },
    "立": {
      meaning: "The {r:stand} radical on its own: someone standing tall on the ground. To {k:stand}.",
      reading: "た",
      readingMnemonic: "You {k:stand} at the kerb and wave down a {rd:ta}xi (た). Think 立つ (たつ), to stand."
    },
    // Added with version 1.3
    "曜": {
      meaning: "Every morning the {r:sun} comes up and a {r:bird} shakes out its {r:feathers}, a different bird each day. Seven birds, one for each {k:day of the week}. A day of the week is a {k:weekday}.",
      reading: "よう",
      readingMnemonic: "Each morning the bird greets the sun with a loud \"{rd:Yo}!\" (よう) Think 日曜日 (にちようび), Sunday."
    }
  });

  // Where a radical is drawn differently inside a kanji, or the story leaves a
  // stroke out, so the learner can find every part in the real shape.
  const SHAPE_NOTES = Object.freeze({
    "電": "The rice field's middle line keeps going down and curls up to the right: that curl is the zigzag.",
    "北": "The bed is cut down to three short strokes on the left; the spoon sits on the right.",
    "魚": "The crouching person on top is drawn as a small hook (⺈) over the rice field.",
    "飲": "On the left, eat is drawn narrow (飠), and its bottom ends in a flick.",
    "毎": "Mother's two dots join into one stroke running down through the middle.",
    "足": "Stop is squashed flat at the bottom, and its last stroke sweeps out to the right.",
    "今": "Under the umbrella and the one line there's one more stroke, a small hook (フ), that the story doesn't name.",
    "曜": "The feathers sit on top of the bird, on the right: each wing is a small hook with two short ticks inside.",
    "年": "One stroke isn't in the story: the short line down on the left, under the crouching person."
  });

  function shapeNote(character) {
    return SHAPE_NOTES[character] || "";
  }

  // Pictures, as ids in src/shared/illustrations-data.js: one for every
  // kanji and word (chosen and reviewed 2026-11-17). A kanji that began as a
  // drawing of a thing shows that thing; other kanji show their meaning. Items with only a
  // stand-in (a calendar for a date, a ticket gate for an exit) have none.
  // Words that share a spelling are keyed "text:kana" (一日:いちにち,
  // 一日:ついたち). A word Vocab also pictures shows Vocab's picture.
  const KANJI_PICTURES = Object.freeze({
    "木": "tree", "山": "mountain", "雨": "rain", "人": "running", "水": "glass-of-water",
    "𠆢": "umbrella-blue", "一": "kanji-number-kanji01", "二": "kanji-number-kanji02", "三": "kanji-number-kanji03", "十": "kanji-number-kanji10",
    "八": "kanji-number-kanji08", "口": "kanji-body-kuchi", "日": "kanji-space01-sun", "月": "kanji-space04-moon", "本": "kanji-book",
    "川": "kanji-kawa", "上": "kanji-position-boy1-ue", "下": "kanji-position-boy2-shita", "子": "kanji-dance-kids-shifuku", "女": "kanji-money-success-woman",
    "生": "kanji-birthdayparty-girl2", "四": "kanji-number-kanji04", "五": "kanji-number-kanji05", "六": "kanji-number-kanji06", "七": "kanji-number-kanji07",
    "九": "kanji-number-kanji09", "土": "kanji-dougu-torobune-tsuchi", "学": "kanji-study-night-girl", "中": "kanji-position-boy5-naka", "目": "kanji-body-me",
    "手": "kanji-hand-tegata", "天": "kanji-bg-heaven-tengoku", "白": "kanji-fashion-tshirt1-white", "入": "kanji-door-in-businesswoman", "火": "kanji-honoo-hi-fire",
    "千": "kanji-money-1000", "万": "kanji-money-10000", "円": "kanji-mark-yen", "何": "kanji-mark-question", "見": "kanji-sougankyou-nozoku-girl",
    "書": "kanji-writing02-schoolboy", "食": "kanji-syokuji-shinken-woman", "車": "kanji-car-green", "高": "kanji-kousou-building", "百": "kanji-money-100",
    "分": "kanji-stopwatch", "半": "kanji-fruit-grapefruit-cut", "友": "kanji-friends-woman", "父": "kanji-chichinohi-oyako-katamomi-boy", "母": "kanji-hahako-girl",
    "外": "kanji-hirune-soto-schoolboy", "右": "kanji-point-right", "左": "kanji-point-left", "名": "kanji-nafuda-youchien", "出": "kanji-text-exit",
    "立": "kanji-figure-standing", "少": "kanji-syouhin-tana-shinausu", "言": "kanji-osyaberi2", "語": "kanji-study-gogaku-woman6-japanese", "飲": "kanji-drink-tea-woman",
    "時": "kanji-mezamashidokei", "電": "kanji-shizensaigai-kaminari", "駅": "kanji-tatemono-station", "行": "kanji-home-gaisyutsu-man", "後": "kanji-stand2-back06-woman",
    "間": "kanji-virus-hanareru-train-mask", "毎": "kanji-text1-mainichi", "校": "kanji-bg-school-koutei", "気": "kanji-pose-genki04-woman", "休": "kanji-gorogoro-ojisan",
    "来": "kanji-douzo-woman-left", "男": "kanji-money-success-man", "北": "kanji-mark-hougaku", "足": "kanji-body-ashi", "耳": "kanji-body-mimi",
    "曜": "kanji-week1-mon", "話": "kanji-talk-oyako-mother-daughter", "読": "kanji-reading-girl", "週": "kanji-week-character-e7-sunday", "長": "kanji-fashion-kutsushita-long",
    "買": "kanji-shopping-shufu-png-woman", "会": "kanji-akusyu-man-woman", "聞": "kanji-english-listening", "安": "kanji-nefuda-yasui", "新": "kanji-kaden-pikapika",
    "店": "kanji-building-syouten", "花": "kanji-sotsugyo-hanataba", "社": "kanji-building-kaisya", "古": "kanji-old-house-ikkodate", "多": "kanji-kankou-shopping-asia",
    "金": "kanji-gold-kinkai-nobebou-notext", "東": "kanji-mark-hougaku", "西": "kanji-mark-hougaku", "南": "kanji-mark-hougaku", "国": "kanji-flag-bankokuki",
    "道": "kanji-car-road", "魚": "kanji-fish2-blue", "空": "kanji-sora-aozora"
  });
  const WORD_PICTURES = Object.freeze({
    "電車": "train-blue", "学校": "school", "本": "reading", "雨": "rain", "山": "mountain",
    "木": "tree", "水": "glass-of-water", "人": "running", "学生": "student-man", "大学": "student-woman",
    "時間": "clock-three", "食べる": "man-eating", "飲む": "milk", "書く": "writing-smile", "読む": "reading",
    "休む": "sleeping", "話す": "speaking", "聞く": "listening", "一つ": "kanji-count-girl01", "一": "kanji-number-kanji01",
    "一人": "kanji-yakiniku-hitori-woman", "一日:ついたち": "kanji-aprilfool-calender", "一本": "kanji-bunbougu-enpitsu", "二つ": "kanji-count-boy02", "二人": "kanji-nininsankyaku-women",
    "二": "kanji-number-kanji02", "三つ": "kanji-count-girl03", "三": "kanji-number-kanji03", "三本": "kanji-bunbougu-pencil-dozen", "十": "kanji-number-kanji10",
    "八つ": "kanji-count-boy08", "八": "kanji-number-kanji08", "大人": "kanji-aisatsu-kodomo-otona", "～人:～じん": "kanji-world-people-circle", "～人:～にん": "kanji-house-people3-family",
    "口": "kanji-body-kuchi", "人口": "kanji-jinkou-nihon", "日本": "japan-map", "～本": "kanji-bunbougu-enpitsu", "川": "kanji-kawa",
    "小川": "kanji-bg-inaka-tanbo", "大きい": "kanji-food-takoyaki-big", "大きな": "kanji-nimotsu-hakobu-woman", "小さい": "kanji-suitou-mini1", "小さな": "kanji-money-saifu-kozeni-compact",
    "上": "kanji-position-boy1-ue", "上げる": "kanji-present-motsu-woman", "下": "kanji-position-boy2-shita", "女の子": "kanji-byebye-girl", "子": "kanji-dance-kids-shifuku",
    "女": "kanji-money-success-woman", "生まれる": "kanji-syussan-akachan", "入口": "kanji-text-entrance", "今日": "kanji-text-day4-kyou", "四月": "kanji-nyugaku-syougakusei",
    "七月": "kanji-tanabata-sasa", "九月": "kanji-tsukimi-jugoya", "火山": "kanji-kazan-funka-magma", "上手": "kanji-hayakuchi-bouzu-byoubu", "下手": "kanji-school-class-woman-aseru",
    "先生": "teacher", "四つ": "kanji-count-girl04", "四": "kanji-number-kanji04", "五つ": "kanji-count-boy05", "五": "kanji-number-kanji05",
    "六つ": "kanji-count-girl06", "六": "kanji-number-kanji06", "七つ": "kanji-count-boy07", "七": "kanji-number-kanji07", "九つ": "kanji-count-girl09",
    "九": "kanji-number-kanji09", "土": "kanji-dougu-torobune-tsuchi", "中": "kanji-position-boy5-naka", "水中": "kanji-animal-wani-water", "目": "kanji-body-me",
    "～目": "kanji-gyouretsu", "手": "kanji-hand-tegata", "天": "kanji-bg-heaven-tengoku", "白": "kanji-fashion-tshirt1-white", "白い": "kanji-fashion-tshirt1-white",
    "入る": "kanji-door-in-businesswoman", "入れる": "kanji-cooking-microwave-sara", "火": "kanji-honoo-hi-fire", "千": "kanji-money-1000", "千円": "kanji-money-1000",
    "万": "kanji-money-10000", "一万円": "kanji-money-10000", "～円": "kanji-mark-yen", "一分": "kanji-stopwatch", "三分": "kanji-cup-noodle",
    "友人": "kanji-friends-man", "出口": "kanji-text-exit", "百円": "kanji-money-100", "何": "kanji-mark-question", "見る": "kanji-sougankyou-nozoku-boy",
    "見せる": "kanji-monitor-blank-police-man", "車": "kanji-car-green", "高い": "kanji-eigakan-jama-shinchou", "百": "kanji-building-100en-shop", "分かる": "kanji-hirameki-woman",
    "半分": "kanji-fruit-coconut-half", "～分": "kanji-clock-0130", "半": "clock-half-three", "父": "kanji-chichinohi-present-oyako-white", "お父さん": "kanji-baby-komoriuta-papa",
    "母": "kanji-mother-amaeruboy", "お母さん": "kanji-hahako-boy", "外": "kanji-hirune-soto-schoolgirl", "右": "kanji-point-right", "左": "kanji-point-left",
    "名人": "kanji-syugyou4-meijin", "出る": "kanji-home-gaisyutsu-girl", "出す": "kanji-cardgame-card-dasu", "出かける": "kanji-odekake-family-nagasode", "立つ": "kanji-tachiagaru-woman",
    "少ない": "kanji-syouhin-tana-shinausu", "毎日": "kanji-text1-mainichi", "日曜日": "kanji-week7-sun", "月曜日": "kanji-week1-mon", "毎月": "kanji-text3-maitsuki",
    "木曜日": "kanji-week4-thu", "日本語": "studying-japanese", "大雨": "kanji-shizensaigai-guerrilla-gouu", "男の子": "kanji-boy03-smile", "四時": "kanji-clock-0400",
    "九時": "kanji-clock-0900", "土曜日": "kanji-week6-sat", "天気": "kanji-mark-tenki-hare-kumori", "火曜日": "kanji-week2-tue", "水曜日": "kanji-week3-wed",
    "高校": "kanji-school-blazer-couple", "名前": "name-badge", "毎年": "kanji-text4-maitoshi", "言う": "kanji-osyaberi-man", "一言": "kanji-business-serifu-woman",
    "～語": "kanji-study-gogaku-man1-english", "～時": "clock-three", "～時間": "kanji-sunadokei", "電気": "kanji-denkyuu-off", "駅": "kanji-tatemono-station",
    "行く": "kanji-home-gaisyutsu-girl", "午前": "kanji-time1-asa", "後ろ": "kanji-stand2-back03-youngman", "休み": "kanji-text-kyujitsu", "来る": "kanji-douzo-woman-left",
    "男": "kanji-money-success-man", "北": "kanji-mark-hougaku", "足": "kanji-body-ashi", "耳": "kanji-body-mimi", "一週間": "kanji-week-character-e7-sunday",
    "花見": "kanji-hanami-family", "読書": "kanji-reading-boy", "外国": "world-map", "外国人": "foreign-tourists", "電話": "kanji-kaden-denwa",
    "毎週": "kanji-text2-maisyu", "金曜日": "kanji-week5-fri", "話": "kanji-talk-oyako-father-daughter", "長い": "kanji-car-limousine", "社長": "kanji-kaisya-desk1-syachou-man",
    "買う": "kanji-kaimono-kago-full", "会う": "kanji-akusyu-man-ojisan", "会社": "kanji-building-business-office", "新聞": "kanji-news-shinbunshi", "安い": "kanji-pop-nesage",
    "新しい": "kanji-smartphone-new", "店": "kanji-shopping-syoutengai", "花": "rose", "古い": "kanji-music-guitar-boroboro", "多い": "kanji-kankou-shopping-western",
    "お金": "kanji-money-satsutaba", "東": "kanji-mark-hougaku", "西": "kanji-mark-hougaku", "南": "kanji-mark-hougaku", "国": "flags-of-the-world",
    "道": "kanji-car-road", "魚": "kanji-fish2-blue", "空": "kanji-bg-natural-sky", "空く": "kanji-tray-sagasu-woman"
  });

  // The picture for an item: its text and type ("radical", "kanji" or "word").
  // kana tells apart words that share a spelling.
  function pictureFor(text, type, kana = "") {
    if (type === "word") return WORD_PICTURES[`${text}:${kana}`] || WORD_PICTURES[text] || "";
    return KANJI_PICTURES[text] || "";
  }

  function radicalMnemonic(radical) {
    return RADICALS[radical] || "";
  }

  function kanjiMnemonic(character) {
    return KANJI[character] || null;
  }

  // The text split into plain runs and highlighted runs, for the renderer.
  function parse(text) {
    const parts = [];
    const pattern = /\{(r|k|rd):([^}]+)\}/g;
    let last = 0;
    let match;
    while ((match = pattern.exec(String(text || "")))) {
      if (match.index > last) parts.push({ text: text.slice(last, match.index) });
      parts.push({ kind: match[1], text: match[2] });
      last = match.index + match[0].length;
    }
    if (last < String(text || "").length) parts.push({ text: text.slice(last) });
    return parts;
  }

  return Object.freeze({ RADICALS, KANJI, SHAPE_NOTES, KANJI_PICTURES, WORD_PICTURES, pictureFor, radicalMnemonic, kanjiMnemonic, shapeNote, parse });
});
