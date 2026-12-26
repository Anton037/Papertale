// What plays where: each song is a list of recordings (public/audio/music-<name>.mp3, see tools/build-music.py) that
// take turns. A song that drives (a fight) runs on without a break; a Guardian's has a second recording for its
// second half. The last three, and the caves', belong to places inside a page (places.js); `under`: it plays below a roof;
// `book`: outside the pages, so no place changes it.
export const SONGS = {
  // koto over wood blocks and drums, with a breath in the middle; then a shakuhachi and low strings, the drums gathering
  title: { tracks: ["samurai", "lonely"], book: true },
  // bamboo flute, koto and shamisen, unhurried
  story: { tracks: ["shinrin"], book: true },
  // --- the pages, each with a tune for its own hour and weather (PAGE_SONG) ---
  // a spring morning: a bright koto among falling petals
  spring: { tracks: ["arukas"] },
  // a warm night full of fireflies: a koto to itself, slow, over a few soft strings
  fireflies: { tracks: ["lapsykoto"] },
  // the withered marsh: a slow old ballad on the shamisen
  marsh: { tracks: ["kawarayu"] },
  // high summer: flute and plucked strings, by the water
  summer: { tracks: ["fledgling", "waters"] },
  // maple leaves: koto and shakuhachi, unhurried
  autumn: { tracks: ["tyhosi"] },
  // the lantern festival: a koto dance, then the old cherry song, as the night gets late
  festival: { tracks: ["jaoan", "sakura"] },
  // the pond by moonlight, before the Heron comes: koto, shamisen and shakuhachi, and much quiet
  moonpond: { tracks: ["somber"] },
  // up the windy steps to the shrine: a lone flute
  steps: { tracks: ["highland"] },
  // sunrise by the brook, plum blossom in the snow: flute, koto and shamisen
  plum: { tracks: ["shinrin"] },
  // a temple on the cold cliffs: a slow lament on bowed strings
  cliffs: { tracks: ["misty"] },
  // the buried village, a storm on the way: low strings
  drifts: { tracks: ["midwinter"] },
  // the hot springs, above ground and under it
  springs: { tracks: ["hotspring"], under: true },
  // fire baskets up the road to the keep: a shakuhachi over cellos, drums gathering
  summit: { tracks: ["lonely"] },
  // the summit before the Owl comes: singing bowls, a flute far off
  owlnight: { tracks: ["mirage"] },
  // the last page: the tune every tale is told over, because here one is told
  lastpage: { tracks: ["shinrin"] },
  cave: { tracks: ["liyan"], under: true },
  // under the snow: the bowls ring off the ice
  icecave: { tracks: ["mirage", "liyan"], under: true },
  // a taiko troupe with bells and shouts, then war drums
  boss_heron: { tracks: ["festival"], phase2: "taiko1", drive: true },
  boss_owl: { tracks: ["karmic"], phase2: "taiko2", drive: true },
  // a duel ground, or an elite fighter: drums alone
  duel: { tracks: ["dawn"], drive: true },
  // a page's warden: fiddle and flute over the drums
  warden: { tracks: ["nights"], drive: true },
  // the last stand before a gate, with everybody who was run past
  gate: { tracks: ["ritual"], drive: true },
};

/** Where the recording of a fight runs round, in seconds: from the second number straight back to the first, on the beat,
 *  so its drums never stop. (Found by comparing three seconds of rhythm at both places.) */
export const LOOPS = {
  dawn: [3.04, 49.2622],
  nights: [0.1, 30.1001],
  ritual: [0.14, 43.7764],
  festival: [14.96, 98.96],
  taiko1: [5.18, 80.2717],
  karmic: [3.02, 84.6756],
  taiko2: [0.54, 96.5643],
};

/** The tune of each page. */
export const PAGE_SONG = {
  "1-1": "spring",
  "1-2": "fireflies",
  "1-3": "marsh",
  "1-4": "summer",
  "1-5": "autumn",
  "1-6": "festival",
  "1-B": "moonpond",
  "2-1": "steps",
  "2-2": "plum",
  "2-3": "cliffs",
  "2-4": "drifts",
  "2-5": "springs",
  "2-6": "summit",
  "2-B": "owlnight",
  "3-1": "lastpage",
};
/** The page whose tune and air a Guardian's page takes on once it is freed and the day breaks. */
export const DAWN = { heron: "1-1", owl: "2-2" };
