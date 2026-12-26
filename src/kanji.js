// The brush seals: a few words in Japanese beside the English ones, on the title, the page names and the stamps. They
// are pictures more than text (nothing needs them to be read), so they are hidden from screen readers. The font holds
// only the signs used here: after adding one, run tools/subset-kanji.py.
export const KANJI = {
  title: "紙物語", // paper tale
  chapters: { 1: "灯籠池", 2: "雪嶺", 3: "物語" }, // lantern pond, snow ridge, the tale
  pages: {
    "1-1": "葦の道", // the reed path
    "1-2": "蛍の岸", // glowworm banks
    "1-3": "烏の沼", // crow marsh
    "1-4": "墨の池", // the ink pond
    "1-5": "紅葉谷", // maple hollow
    "1-6": "灯籠の夜", // lantern night
    "1-B": "墨鷺", // ink heron
    "2-1": "風の石段", // windy steps
    "2-2": "氷の小川", // frozen brook
    "2-3": "氷柱の崖", // icicle cliffs
    "2-4": "深雪", // deep snow
    "2-5": "湯気の洞", // steam caves
    "2-6": "頂の夜", // summit night
    "2-B": "霜梟", // frost owl
    "3-1": "墨の物語", // the ink's tale
  },
  done: "済", // done, on a page restored
  shut: "封", // sealed
  rest: "休", // a rest
  cut: "斬", // cut down, a strong fighter beaten
  fine: "見事", // splendid, a run of parries
  play: "遊", // play, at the small game by the path
  // on the slips of the fortune boxes, best to worst (what they mean: fortunes.js)
  luck: { great: "大吉", good: "中吉", small: "小吉", late: "末吉", bad: "凶", worst: "大凶" },
  won: "勝負", // the match is decided, a Guardian freed
};
/** A red seal with a word in it, as an artist presses under a print. */
export const seal = (word, cls = "") => `<span class="seal ${cls}" aria-hidden="true" lang="ja">${word}</span>`;
