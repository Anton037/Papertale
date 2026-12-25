// What plays where: each song is a list of recordings (public/audio/music-<name>.mp3, see tools/build-music.py) that
// take turns. A song that drives (a fight, a chase) runs on without a break; a Guardian's has a second recording for its
// second half. The last three, and `cave`, belong to places inside a page (places.js); `under`: it plays below a roof;
// `book`: outside the pages, so no place changes it.
export const SONGS = {
  // koto over wood blocks and drums, with a breath in the middle; then a shakuhachi and low strings, the drums gathering
  title: { tracks: ["samurai", "lonely"], book: true },
  // bamboo flute, koto and shamisen, unhurried
  story: { tracks: ["shinrin"], book: true },
  // --- the pages, each with a tune for its own hour and weather (PAGE_SONG) ---
  // a spring morning: a bright koto among falling petals
  spring: { tracks: ["arukas"] },
  // a warm night full of fireflies: soft strings plucked by the water
  fireflies: { tracks: ["waters"] },
  // the withered marsh: a slow old ballad on the shamisen
  marsh: { tracks: ["kawarayu"] },
  // high summer: flute and plucked strings
  summer: { tracks: ["fledgling"] },
  // maple leaves: koto and shakuhachi, unhurried
  autumn: { tracks: ["tyhosi"] },
  // the lantern festival: a koto dance
  festival: { tracks: ["jaoan"] },
  // up the windy steps to the shrine: a lone flute
  steps: { tracks: ["highland"] },
  // sunrise by the brook, plum blossom in the snow: flute, koto and shamisen
  plum: { tracks: ["shinrin"] },
  // temples on the cold cliffs: singing bowls, a flute far off
  cliffs: { tracks: ["mirage"] },
  // the buried village, a storm on the way: low strings
  drifts: { tracks: ["midwinter"] },
  // the hot springs, above ground and under it
  springs: { tracks: ["hotspring"], under: true },
  // fire baskets up the road to the keep: a shakuhachi over cellos, drums gathering
  summit: { tracks: ["lonely"] },
  cave: { tracks: ["liyan", "mirage"], under: true },
  // a taiko troupe with bells and shouts, then war drums
  boss_heron: { tracks: ["festival"], phase2: "taiko1", drive: true },
  boss_owl: { tracks: ["karmic"], phase2: "taiko2", drive: true },
  // a duel ground, or an elite fighter: drums alone
  duel: { tracks: ["dawn"], drive: true },
  // a page's warden: fiddle and flute over the drums
  warden: { tracks: ["nights"], drive: true },
  // the ink climbing the tower, the slope coming down
  chase: { tracks: ["ritual"], drive: true },
};

/** The tune of each page. */
export const PAGE_SONG = {
  "1-1": "spring",
  "1-2": "fireflies",
  "1-3": "marsh",
  "1-4": "summer",
  "1-5": "autumn",
  "1-6": "festival",
  "1-B": "fireflies",
  "2-1": "steps",
  "2-2": "plum",
  "2-3": "cliffs",
  "2-4": "drifts",
  "2-5": "springs",
  "2-6": "summit",
  "2-B": "summit",
};
