(function exposeKanjiRadicals(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.KanjiRadicalsData = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createKanjiRadicals() {
  "use strict";

  // The radicals (components) of each course kanji, and a name for each
  // radical. The component lists are adapted from the KRADFILE (EDRDG,
  // CC BY-SA 4.0; see assets/third-party/kradfile), and this adapted data is
  // shared under the same licence. Adapting means: KRADFILE's stand-in
  // characters are drawn as the real shapes (化→亻, 个→𠆢, 并→丷, 刈→刂,
  // 乞→𠂉, 込→辶, 尚→⺌, 杰→灬, 礼→礻, 買→罒, ハ→八), elements that only
  // repeat another listed element are left out, and very simple kanji are
  // their own radical. Names follow the traditional radical meanings, with a
  // plainer word where the traditional one is obscure. They are Skoura's own.

  const NAMES = Object.freeze({
    "⺍": "little", "冖": "cover", "子": "child", "生": "life", "ノ": "slash",
    "土": "earth", "儿": "legs", "日": "sun", "木": "tree", "一": "one",
    "言": "say", "五": "five", "口": "mouth", "𠆢": "umbrella",
    "人": "person", "亻": "standing person", "亅": "hook", "｜": "line",
    "馬": "horse", "尸": "body", "丶": "dot", "亠": "lid", "冂": "frame",
    "聿": "brush", "食": "eat", "欠": "yawn", "目": "eye", "寸": "inch",
    "雨": "rain", "田": "rice field", "乙": "zigzag", "車": "car",
    "卜": "fortune", "𠂉": "crouching person", "母": "mother", "又": "again", "父": "father",
    "士": "scholar", "丷": "split", "月": "moon", "刂": "blade", "夕": "evening",
    "彳": "step", "幺": "thread", "夂": "slow", "工": "work", "門": "gate",
    "行": "go", "舌": "tongue", "二": "two", "大": "big", "小": "small",
    "山": "mountain", "入": "enter", "辶": "road",
    "灬": "flames", "長": "long", "米": "rice", "罒": "net",
    "貝": "shell", "宀": "roof", "厶": "self", "耳": "ear",
    "囗": "box", "八": "eight", "七": "seven", "九": "nine", "十": "ten",
    "白": "white", "万": "ten thousand", "火": "fire", "水": "water", "王": "king",
    "干": "dry", "刀": "knife", "力": "power", "女": "woman", "西": "west",
    "爿": "bed", "匕": "spoon", "凵": "container", "川": "river", "气": "steam",
    "广": "shelter", "首": "head", "礻": "altar", "止": "stop", "手": "hand",
    "艹": "grass", "穴": "hole", "斤": "axe", "立": "stand",
    "羽": "feathers", "隹": "bird"
  });

  // Each kanji's radicals, in the order a learner would read them.
  const PARTS = Object.freeze({
    "学": "⺍ 冖 子", "生": "生", "先": "ノ 土 儿", "日": "日", "本": "木 一",
    "語": "言 五 口", "今": "𠆢 一", "人": "人", "何": "亻 口 亅 一",
    "中": "口 ｜", "駅": "馬 尸 丶", "高": "亠 口 冂", "書": "聿 日", "飲": "食 欠",
    "見": "目 儿", "食": "食", "時": "日 土 寸", "電": "雨 田 乙", "車": "車",
    "上": "卜 一", "毎": "𠂉 母", "友": "ノ 一 又", "校": "木 亠 父", "読": "言 士 冖 儿",
    "前": "丷 一 月 刂", "下": "一 卜", "外": "夕 卜", "後": "彳 幺 夂", "右": "ノ 一 口",
    "左": "ノ 一 工", "間": "門 日", "行": "行", "話": "言 舌", "半": "丷 二 ｜",
    "大": "大", "小": "小", "山": "山",
    "入": "入", "週": "辶 冂 土 口", "長": "長",
    "来": "一 米", "買": "罒 貝", "言": "言", "雨": "雨", "休": "亻 木",
    "会": "𠆢 二 厶", "聞": "門 耳", "一": "一", "二": "二",
    "三": "二 一", "四": "囗 儿", "五": "五", "六": "亠 八", "七": "七",
    "八": "八", "九": "九", "十": "十", "百": "一 白", "千": "ノ 十",
    "万": "万", "円": "冂 一 ｜", "月": "月", "火": "火", "水": "水",
    "木": "木", "金": "𠆢 王 丷", "土": "土", "年": "𠂉 干", "分": "八 刀",
    "午": "𠂉 十", "男": "田 力", "女": "女", "子": "子", "父": "父",
    "母": "母", "東": "木 日", "西": "西", "南": "十 冂 丷 干", "北": "爿 匕",
    "出": "凵 山", "名": "夕 口", "国": "囗 王 丶", "白": "白", "川": "川",
    "天": "一 大", "気": "气 ノ 丶", "店": "广 卜 口", "道": "辶 首", "社": "礻 土",
    "手": "手", "足": "口 止", "目": "目", "口": "口", "耳": "耳",
    "安": "宀 女", "花": "艹 亻 匕", "魚": "𠂉 田 灬", "空": "穴 工", "古": "十 口",
    "少": "小 ノ", "新": "立 木 斤", "多": "夕", "立": "立",
    "曜": "日 羽 隹"
  });

  function partsOf(character) {
    const parts = PARTS[character];
    return parts ? parts.split(" ") : [];
  }

  function nameOf(radical) {
    return NAMES[radical] || "";
  }

  return Object.freeze({ NAMES, PARTS, partsOf, nameOf });
});
