// What plays where: each song is a list of recordings (public/audio/music-<name>.mp3, see tools/build-music.py) that
// take turns. A Guardian's song runs on without a break and has a second recording for its second half.
export const SONGS = {
  // bamboo flute, koto and shamisen, unhurried
  title: { tracks: ["shinrin"] },
  // koto by day on the pond
  pond: { tracks: ["hotspring", "fledgling"] },
  // a slow old ballad on the shamisen
  marsh: { tracks: ["kawarayu"] },
  dusk: { tracks: ["waters"] },
  // harp and low strings on the ridge
  snow: { tracks: ["midwinter", "solstice"] },
  cave: { tracks: ["mirage"] },
  summit: { tracks: ["highland"] },
  // a taiko troupe with bells and shouts, then war drums
  boss_heron: { tracks: ["festival"], phase2: "taiko1", drive: true },
  boss_owl: { tracks: ["karmic"], phase2: "taiko2", drive: true },
};
