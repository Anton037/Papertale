// What plays where: each song is a list of recordings (public/audio/music-<name>.mp3, see tools/build-music.py) that
// take turns. A Guardian's song runs on without a break and has a second recording for its second half.
export const SONGS = {
  // guitar and flute, unhurried
  title: { tracks: ["warhorse"] },
  // lute and mandolin by day on the pond
  pond: { tracks: ["harvest", "fledgling"] },
  marsh: { tracks: ["frontier"] },
  dusk: { tracks: ["waters"] },
  // harp and low strings on the ridge
  snow: { tracks: ["midwinter", "solstice"] },
  cave: { tracks: ["mirage"] },
  summit: { tracks: ["highland"] },
  // hand drums, then war drums
  boss_heron: { tracks: ["twoseas"], phase2: "taiko1", drive: true },
  boss_owl: { tracks: ["karmic"], phase2: "taiko2", drive: true },
};
