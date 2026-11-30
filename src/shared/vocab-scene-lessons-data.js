(function exposeVocabSceneLessonsData(root, factory) {
  const isNode = typeof module === "object" && module.exports;
  // One file per unit in vocab-scene-lessons/. In the app the feature loader
  // loads each unit file first (src/renderer/feature-loader.js); each adds
  // itself to VocabSceneLessonUnits. Add a new unit's file to UNIT_FILES and
  // to the loader.
  const UNIT_FILES = ["unit-01"];
  const units = isNode ? UNIT_FILES.map((name) => require(`./vocab-scene-lessons/${name}.js`)) : root.VocabSceneLessonUnits || [];
  const api = factory(units, UNIT_FILES);
  if (isNode) module.exports = api;
  else root.VocabSceneLessonsData = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createVocabSceneLessonsData(units, unitFiles) {
  "use strict";

  // Scene lessons: the lesson format every Vocab lesson moves to, one lesson
  // at a time. A scene lesson is one scrolling page in four steps:
  //   1. Words   today's phrases at a glance, with their meanings.
  //   2. Scenes  each scene as a short conversation, then its phrases with
  //              what they mean and when to use them, tagged "Say it" or
  //              "Recognise it".
  //   3. Check   on the quiz page, as a Duolingo lesson is: choose the missing
  //              phrase in a conversation, say a phrase out loud and reveal
  //              it, pick what a phrase means, then one bigger task (use).
  //              Every lesson has some "say it" phrases said out loud. The
  //              questions use new situations, not the scenes' own, and the
  //              wrong choices are the phrases a learner mixes it up with.
  //              Nothing counts until Check; a miss comes back at the end
  //              until it's right.
  //   4. Anki    the button that adds the lesson to Skoura N5 Vocab.
  // VocabSceneLesson (vocab-scene-lesson.js) runs the check; the lesson and
  // quiz controllers draw it. Japanese is Grammar's markup: [漢字|かんじ] for
  // furigana and {text} for the phrase being taught.
  //
  //   "<lesson id>": {
  //     minutes, intro,
  //     scenes: [{ key, time?, title, summary,
  //                lines: [{ who, ja, en, context? }   who may be markup; "You" is on the right
  //                      | { narration }],             what happens between lines
  //                phrases: [{ id, romaji, role: "say" | "recognise", meaning, note }] }],
  //     check: [{ id, type: "gap", situation, context, lines: [{ who, ja }], en, choices: [word ids], feedback? }
  //               ja holds {_} for the gap; the first choice is the answer
  //           | { id, type: "say", situation, context }
  //               say it out loud, reveal it, then say whether you got it
  //           | { id, type: "order", situation, en, tiles, decoys? }
  //           | { id, type: "meaning", prompt, heard?, choices: [english], answer, feedback, correct }],
  //               situation is the front of the word's say-it card in Anki;
  //               a meaning question's feedback explains each wrong choice, keyed
  //               by its index, and heard is the whole line the prompt quotes,
  //               shown and played, when that's more than the phrase
  //     use: { title, prompt, translation, tiles, decoys, correct, reply, replyEn },
  //     cards: { say: "<word id>", sayNote, meaning: "<word id>", meaningNote }
  //   }

  const LESSONS = {};
  units.forEach((unit) => Object.entries(unit.LESSONS).forEach(([id, lesson]) => {
    if (LESSONS[id]) throw new Error(`Scene lesson ${id} is written twice.`);
    LESSONS[id] = lesson;
  }));
  Object.freeze(LESSONS);
  // A unit's own test questions, by the lesson each answer is taught in,
  // where the unit file writes them (TEST); without one, the test draws from
  // the lessons' checks.
  const TESTS = {};
  units.forEach((unit) => { if (unit.TEST) TESTS[unit.unit] = unit.TEST; });
  Object.freeze(TESTS);

  // The voices of the people in the conversations, so a learner always hears
  // who is talking: three women's voices (female 四国めたん, female2
  // 春日部つむぎ, female3 雨晴はう) and two men's (male 玄野武宏 for
  // students and young men, male2 青山龍星 for teachers, and for a second
  // young man when two talk together). Each named person has one voice through the course, by the
  // label or who before " · " or ",", and genders as the lessons tell them
  // (Ken, Noah and Tom "his", Yuki, Lin and the neighbour "her", 田中先生
  // "Ms Tanaka", "Your classmate" is Ken, "Your partner" is Mai, Sato at
  // reception the woman in her scene's picture, the staff and receptionists
  // women as the lessons call them: "she's calling you", "she asked").
  const CAST = Object.freeze({
    "マイ": "female", "ユキ": "female2", "[佐藤|さとう]": "female2", "リン": "female2",
    "[田中|たなか]": "female3", "[先生|せんせい]": "female3", "ミンジュ": "female3",
    "ソフィ": "female", "Neighbour": "female3", "Your landlady": "female3", "Your partner": "female",
    "Staff": "female2", "A member of staff": "female2", "Receptionist": "female2",
    "ケン": "male", "トム": "male", "ジャック": "male", "ノア": "male", "ハルト": "male", "Your classmate": "male"
  });
  // People the lessons don't name or give a gender: they take a voice nobody
  // else in their conversation has. You prefer the voice chosen in Settings.
  const ROLES = new Set(["You", "Pupils", "Someone", "Classmate", "Someone in the meeting"]);
  const FAMILY = Object.freeze({ female: Object.freeze(["female", "female2", "female3"]), male: Object.freeze(["male", "male2"]) });
  const kindOf = (voice) => (String(voice).startsWith("male") ? "male" : "female");
  // Kept for the gender of a person's voice: "male", "female", or "" for a
  // role or a label that isn't a person (a sign, a form, a time of day).
  const SPEAKER_VOICES = Object.freeze({
    female: Object.freeze(Object.keys(CAST).filter((name) => kindOf(CAST[name]) === "female")),
    male: Object.freeze(Object.keys(CAST).filter((name) => kindOf(CAST[name]) === "male"))
  });
  function speakerName(speaker) {
    return String(speaker || "").split(/ · |, /u)[0].trim();
  }
  function voiceOf(speaker) {
    const name = speakerName(speaker);
    return CAST[name] ? kindOf(CAST[name]) : "";
  }
  // The voice for each speaker of one conversation (the lines' labels or
  // whos, in order), with chosen ("female" or "male") from Settings: no two
  // people share a voice. A named person keeps their voice unless someone
  // earlier in the conversation has it, then takes another of their kind.
  // A label that isn't a person gets "" (the chosen voice).
  function castVoices(speakers, chosen = "female") {
    const names = [...new Set((speakers || []).map(speakerName).filter(Boolean))];
    const voices = new Map();
    const used = new Set();
    const take = (name, order) => {
      const voice = order.find((key) => !used.has(key)) || order[0];
      voices.set(name, voice);
      used.add(voice);
    };
    // Named people first, so they keep their own voice; staff fit around them.
    const STAFF = new Set(["Staff", "A member of staff", "Receptionist"]);
    names.filter((name) => CAST[name]).sort((left, right) => Number(STAFF.has(left)) - Number(STAFF.has(right))).forEach((name) => {
      const own = CAST[name];
      take(name, [own, ...FAMILY[kindOf(own)].filter((key) => key !== own)]);
    });
    names.filter((name) => ROLES.has(name)).forEach((name) => {
      const mine = chosen === "male" ? "male" : "female";
      // You: the chosen voice's kind first. Another role: the kind fewer
      // people in the conversation have, so it stands apart.
      let first = mine;
      if (name !== "You") {
        const count = (kind) => [...voices.values()].filter((voice) => kindOf(voice) === kind).length;
        first = count("male") <= count("female") ? "male" : "female";
      }
      const second = first === "male" ? "female" : "male";
      take(name, [...FAMILY[first], ...FAMILY[second]]);
    });
    names.filter((name) => !voices.has(name)).forEach((name) => voices.set(name, ""));
    return voices;
  }

  // The voice of each line of a conversation (lines with label or who), in
  // order: "" for narration and labels that aren't people. A line with a
  // context starts a new moment with other people (three goodbyes, three
  // places), so each moment is cast on its own: You keep the chosen voice
  // when the moment has room for it.
  function castLines(lines, chosen = "female") {
    const voices = [];
    let moment = [];
    const who = (line) => (line && (line.label || line.who)) || "";
    const flush = () => {
      const cast = castVoices(moment.filter((line) => !line.narration).map(who), chosen);
      moment.forEach((line) => voices.push(line.narration ? "" : cast.get(speakerName(who(line))) || ""));
      moment = [];
    };
    (lines || []).forEach((line) => {
      if (line && line.context && moment.length) flush();
      moment.push(line || {});
    });
    flush();
    return voices;
  }
  // Each moment's speakers: what castLines casts together.
  function momentsOf(lines) {
    const moments = [[]];
    (lines || []).forEach((line) => {
      if (line && line.context && moments.at(-1).length) moments.push([]);
      if (line && !line.narration && (line.label || line.who)) moments.at(-1).push(line.label || line.who);
    });
    return moments.filter((moment) => moment.length);
  }

  return Object.freeze({ UNIT_FILES: Object.freeze([...unitFiles]), LESSONS, SPEAKER_VOICES, CAST, speakerName, voiceOf, castVoices, castLines, momentsOf, lessonById: (id) => LESSONS[id] || null, testFor: (unitNumber) => TESTS[unitNumber] || null });
});
