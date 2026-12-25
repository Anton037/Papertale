// The lands' air: single sounds near or far with quiet between them, never a running loop (wind, a river or rain on
// repeat is only hiss on a phone). Every page has the company of its season and hour. One line is a sound (its name, how
// loud it is, how fast it plays) and, if there are more, what follows it: seconds later, name, loudness, speed. A
// neighbour answers from the other side of the page.

// they live here, and fall silent when a fight comes near
const ALIVE = new Set("bird cricket croak hoot caw wings uguisu suzumushi higurashi kajika".split(" "));

const OWLS = ["hoot", 0.8, 0.9, [2.6, "hoot", 0.45, 1.12]];
const WATCHMAN = ["hyoshigi", 1.8, 0.9, [0.62, "hyoshigi", 1.8, 0.9]]; // (the night watch: two knocks, mind your fires)
const FROGS = ["croak", 0.6, 0.95, [0.7, "croak", 0.4, 0.8], [1.5, "croak", 0.5, 1]];
const LANDS = {
  pond: [
    ["bird", 1, 0.9],
    ["bird", 0.7, 0.8],
    ["windbell", 0.3, 0.9],
    ["hyoshigi", 0.8, 0.6],
    ["drip", 0.5, 1],
  ],
  "pond-dusk": [["cricket", 1, 1], ["suzumushi", 0.4, 1], ["windbell", 0.3, 0.8], OWLS],
  snow: [
    ["ice", 0.35, 0.6],
    ["twig", 0.35, 0.8],
    ["windbell", 0.25, 1.15],
    ["caw", 0.2, 0.75],
  ],
  // a night on the summit: frost cracks in the pines, and one owl after another
  "snow-dusk": [["ice", 0.35, 0.6], ["twig", 0.35, 0.8], ["hoot", 0.6, 0.75], OWLS],
};
const PAGES = {
  // a spring morning: the bush warbler, whose song is how the season is known
  "1-1": [
    ["uguisu", 0.5, 1],
    ["bird", 0.9, 0.9],
    ["bird", 0.6, 1.05, [1.4, "bird", 0.4, 0.95]],
    ["hyoshigi", 0.8, 0.6],
    ["drip", 0.5, 1],
  ],
  // a summer night by the water: frogs on both banks, the ones that sing and the ones that don't
  "1-2": [
    FROGS,
    ["kajika", 0.45, 1, [2.4, "kajika", 0.25, 1.06]],
    ["cricket", 1, 1.05, [0.9, "cricket", 0.7, 1.05], [1.9, "cricket", 0.5, 0.95]],
    ["drip", 0.6, 1.1],
    OWLS,
  ],
  "1-3": [
    ["caw", 0.5, 0.8, [1.1, "caw", 0.3, 0.95]],
    ["twig", 0.5, 0.9],
    ["wings", 0.4, 0.9],
    ["croak", 0.3, 0.7],
  ],
  // high summer: the evening cicada, a wind bell under the eaves
  "1-4": [
    ["higurashi", 0.42, 1, [3.3, "higurashi", 0.22, 0.97]],
    ["croak", 0.5, 1],
    ["bird", 0.8, 0.95],
    ["windbell", 0.4, 1],
    ["drip", 0.6, 1.1],
    ["hyoshigi", 0.8, 0.6],
  ],
  // autumn: a bell cricket in the leaves, a twig, a crow going home, the bamboo by the water
  "1-5": [
    ["suzumushi", 0.35, 0.96],
    ["cricket", 0.7, 0.8],
    ["leaves", 0.4, 0.8],
    ["hyoshigi", 0.8, 0.6],
    ["caw", 0.25, 0.75],
    ["twig", 0.4, 0.9],
  ],
  // the wind bells and the flags of the shrine at the top of the steps
  "2-1": [
    ["windbell", 0.45, 1],
    ["windbell", 0.3, 0.8],
    ["flutter", 0.25, 0.8],
    ["caw", 0.2, 0.75],
  ],
  // sunrise by the brook: the warbler in the plum tree, and water under the ice
  "2-2": [
    ["uguisu", 0.45, 1.04],
    ["bird", 0.9, 1],
    ["bird", 0.6, 0.85],
    ["drip", 0.6, 1.1],
    ["ice", 0.3, 0.7],
  ],
  "2-3": [
    ["ice", 0.45, 0.55],
    ["ice", 0.35, 0.8],
    ["shards", 0.25, 0.7],
  ],
  // a storm on the way: now and then a gust, and a bell that somebody left hanging answers it
  "2-4": [
    ["gust", 0.4, 0.8, [0.9, "windbell", 0.3, 1.15]],
    ["twig", 0.35, 0.8],
    ["ice", 0.35, 0.6],
    ["caw", 0.2, 0.75],
  ],
  // the road to the keep: fire baskets spit, owls in the pines, the night watch far off
  "2-6": [["flare", 0.3, 0.8], ["twig", 0.4, 1.1], OWLS, WATCHMAN],
};
const ICE_CAVE = [
  ["drip", 0.9, 1],
  ["drip", 0.7, 0.75, [0.5, "drip", 0.4, 0.8]],
  ["drip", 0.6, 1.3],
  ["ice", 0.35, 0.5],
];
// (nothing freezes under the green land or in the hot springs: only water, and the knock of a bamboo pipe)
const CAVE = [...ICE_CAVE.slice(0, 3), ["hyoshigi", 0.8, 0.6]];

// what is heard from far away in the quiet between two pieces of a page's music
const BELL = ["gong", 0.8, 0.62]; // (a temple rings the hour)
// the festival's own drums, a few streets on: don, doko don, and the bells
const FESTIVAL = [
  "taiko",
  0.8,
  1,
  [0.42, "taiko", 0.45, 1.2],
  [0.63, "taiko", 0.45, 1.2],
  [0.84, "taiko", 0.8, 1],
  [1.26, "suzu", 0.35, 1],
  [1.68, "taiko", 0.8, 1],
  [2.1, "taiko", 0.45, 1.2],
  [2.31, "taiko", 0.45, 1.2],
  [2.52, "taiko", 0.9, 1],
  [2.94, "suzu", 0.4, 1],
];
const LULLS = {
  "1-2": FROGS,
  "1-5": BELL,
  "1-6": FESTIVAL,
  "2-1": BELL,
  "2-3": BELL,
  "2-6": WATCHMAN,
  "2-B": BELL,
};

/** The company of a page: `out`, `cave` (lists of lines) and `lull` (a line, or none). */
export function airOf(theme, { dusk = false, page = "" } = {}) {
  return {
    out: PAGES[page] || LANDS[theme + (dusk ? "-dusk" : "")] || LANDS[theme] || null,
    cave: theme === "snow" && page !== "2-5" ? ICE_CAVE : CAVE,
    lull: LULLS[page] || null,
  };
}
/** A line of the list to hear next; with danger near only what is not alive, or nothing. */
export function pick(lines, danger) {
  const can = danger ? lines.filter(([name]) => !ALIVE.has(name)) : lines;
  return can[Math.floor(Math.random() * can.length)];
}
/** A line's sounds in order: [seconds from its start, name, loudness, speed, which side: 1 or -1]. */
export const voices = ([name, level, rate, ...more]) => [
  [0, name, level, rate, 1],
  ...more.map(([at, who, k, r], i) => [at, who, k, r, i % 2 ? 1 : -1]),
];
