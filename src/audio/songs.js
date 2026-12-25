// What plays where: each song is a list of recordings (public/audio/music-<name>.mp3, see tools/build-music.py) that
// take turns. A song that drives (a fight, a chase) runs on without a break; a Guardian's has a second recording for its
// second half. The last four belong to places inside a page (places.js); `under`: it plays below a roof;
// `book`: outside the pages, so no place changes it.
export const SONGS = {
  // koto over wood blocks and drums, with a breath in the middle; then a shakuhachi and low strings, the drums gathering
  title: { tracks: ["samurai", "lonely"], book: true },
  // bamboo flute, koto and shamisen, unhurried
  story: { tracks: ["shinrin"], book: true },
  // koto by day on the pond
  pond: { tracks: ["hotspring", "fledgling"] },
  // a slow old ballad on the shamisen
  marsh: { tracks: ["kawarayu"] },
  dusk: { tracks: ["waters"] },
  // harp and low strings on the ridge
  snow: { tracks: ["midwinter", "solstice"] },
  cave: { tracks: ["mirage", "liyan"], under: true },
  summit: { tracks: ["highland"] },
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
