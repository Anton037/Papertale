// Every sound the game makes, as small recipes. Paper is mostly shaped noise (folds, slides, tears, flutters);
// ink is low plops and splotches; the rewarding moments (parries, glimmers, creases, a freed boss) ring with tuned
// bells and harps from the instrument bank, climbing a pentatonic scale as a chain grows. The tuned notes follow
// the song's key (see Audio.setKey), so a jingle never rubs against the music under it.
import { C as HERO } from "../game/hero.js";

const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
/**
 * The n-th step (from 0) up a ladder of the chord that is sounding now, from about `from`: a parry chain or a run of
 * glimmers climbs the music's own chord. With no song playing, it climbs the pentatonic scale instead.
 */
function ladder(A, from, n) {
  const pcs = A.chordAt?.(A.now);
  if (!pcs || !pcs.length) return from + PENTA[Math.min(PENTA.length - 1, n)];
  const out = [];
  for (let m = from; out.length <= n; m++) if (pcs.includes(m % 12)) out.push(m);
  return out[n];
}
const FORM_NOTE = { fox: 72, crane: 76, hare: 79 };
// footsteps by the ground underfoot (the cell under the hero, or "snow" anywhere in the snow lands)
// footsteps by the ground underfoot (the cell under the hero, or "snow" anywhere in the snow lands), each level set
// so every ground sits at about the same loudness, just under the old body-heavy step (the new takes are brighter)
const STEP_TAKES = {
  "#": ["step_grass", 0.17],
  snow: ["step_snow", 0.21],
  I: ["step_snow", 0.21],
  R: ["step_stone", 0.3],
  "=": ["step_card", 0.18],
};
const PAPER_STEP = ["step_paper", 0.24];

// The mix: each recipe's level in dB, set from offline renders through the master chain (BS.1770 short-term max):
// footsteps about -25 LUFS, movement and attacks -24 to -20, hits -19 to -15, rewards and the Guardians' big moments
// -15 to -12, with the music near -19 integrated. Re-measure with an offline render after changing a recipe.
const MIX = {
  step: 3,
  jump: 4,
  bigJump: -1,
  land: -1,
  refold: 2,
  refoldBlocked: 0,
  slash: 0,
  dash: 1,
  dive: 2,
  pogo: -2,
  flap: 2,
  kick: 1,
  stompStart: 0,
  stomp: 1,
  crack: -1,
  fan: 3,
  parry: -2,
  counterReady: 0,
  counter: 3,
  counterLost: 1,
  settle: 0,
  slip: 0,
  slipPast: 0,
  rustle: -2,
  hurt: 1,
  die: 3,
  respawn: -2,
  pit: 1,
  glimmer: 1,
  allGlimmers: 2,
  lostPage: 2,
  mark: -1,
  finish: 1,
  windup: 3,
  glint: 3,
  unfold: 1,
  spit: 3,
  crowCaw: 0,
  spot: 1,
  swoop: 0,
  icicleShake: 3,
  shatter: -2,
  icicleGrow: -1,
  puffThrow: 3,
  splat: 9,
  hitFoe: -1,
  foeDown: 1,
  hitBoss: 0,
  crease: 3,
  foldOver: -1,
  bossStart: 0,
  bossFight: 1,
  bossPhase: 0,
  bossDown: -1,
  rain: 0,
  bossLand: 2,
  feathers: 2,
  gustSlow: 1,
  gustFast: 3,
  owlScreech: -2,
  ui: -1,
  page: 4,
  restore: 1,
  heartbeat: -4,
  glide: -1,
  chargeFull: 1,
  held: 0, // the glide's wind and the hare's charge tone
};
// close and dry (no room reverb): the hero's own movement and the menu
const DRY = new Set([
  "step",
  "jump",
  "bigJump",
  "land",
  "flap",
  "fan",
  "slip",
  "rustle",
  "settle",
  "kick",
  "refoldBlocked",
  "ui",
  "page",
  "heartbeat",
]);
const dB = (x) => 10 ** (x / 20);

export function createSfx(A) {
  const r = (a = 0.94, b = 0.12) => a + Math.random() * b;
  let lastStep = 0;
  const S = {
    step(kind) {
      const t = A.now;
      if (t - lastStep < 0.08) return;
      lastStep = t;
      if (kind === "water") {
        // a soft splash in the shallows: a wet low swish and a tiny bright droplet, on a soft heel
        A.noise({ dur: 0.12, freq: 900 * r(), sweep: 0.5, q: 0.9, gain: 0.3, type: "bandpass", attack: 0.003 });
        A.tone({ freq: 1400 * r(), glide: 1.6, dur: 0.05, gain: 0.06, type: "sine", attack: 0.002 });
        A.foley("step_paper", { gain: 0.08, rate: r(0.7, 0.1) });
        return;
      }
      // one of several takes for the ground underfoot (paper, grass, snow, rock or a card plank), never the same
      // take twice running, and a touch slower or quicker each time
      const [take, g] = STEP_TAKES[kind] || PAPER_STEP;
      A.foley(take, { gain: g, rate: r(0.92, 0.16) });
    },
    jump: () => {
      A.noise({ dur: 0.14, freq: 900 * r(), sweep: 2.6, q: 1.5, gain: 0.3 });
      A.foley("felt_tap", { gain: 0.12, rate: r(1.4, 0.2) });
    },
    bigJump: ({ k = 1 }) => {
      A.noise({ dur: 0.25, freq: 600, sweep: 4, q: 2, gain: 0.2 });
      A.note("reed", 67 + Math.round(k * 7), { dur: 0.3, gain: 0.12 });
      A.tone({ freq: 220, glide: 2.6, dur: 0.22, gain: 0.05, type: "triangle" });
      A.foley("felt_tap", { gain: 0.2, rate: r(1.1, 0.2) });
    },
    land: ({ v = 10, kind }) => {
      const g = Math.min(1, v / 25);
      A.foley(kind === "I" ? "frost_step" : "felt_tap", { gain: 0.08 + g * 0.4, rate: r(0.85, 0.2) });
      // both feet meet the ground: a crisp take of whatever is underfoot over the soft body
      const [take, tg] = STEP_TAKES[kind] || PAPER_STEP;
      A.foley(take, { gain: tg * (0.7 + g * 0.6), rate: r(0.8, 0.14) });
      if (v > 18) A.noise({ dur: 0.18, freq: 300, q: 0.7, gain: 0.16 * g, type: "lowpass" });
    },
    refold: ({ form }) => {
      A.noise({ dur: 0.05, freq: 4200, q: 2, gain: 0.08 });
      A.noise({ when: A.now + 0.05, dur: 0.07, freq: 3000, q: 2, gain: 0.09 });
      A.note("kalimba", FORM_NOTE[form] || 72, { dur: 0.35, gain: form === "hare" ? 0.1 : 0.16 });
    },
    // no room to refold here: a dull, cramped crinkle
    refoldBlocked: () => {
      A.noise({ dur: 0.08, freq: 900, q: 1.2, gain: 0.13, type: "bandpass" });
      A.foley("felt_tap", { gain: 0.2, rate: 0.7 });
    },
    // a paper blade: a bright cut that opens up a little with each swing of the chain, on a crisp snip of its edge
    slash: ({ n = 1 }) => {
      A.noise({ dur: 0.12 + n * 0.02, freq: (5200 + n * 600) * r(0.9, 0.2), sweep: 0.3, q: 1.4, gain: 0.2 + n * 0.04 });
      A.foley("snip", { gain: 0.16 + n * 0.04, rate: r(0.9, 0.2) });
      if (n === 3) A.note("celesta", 88, { dur: 0.3, gain: 0.08 });
    },
    dash: () => {
      A.noise({ dur: 0.2, freq: 6000, sweep: 0.2, q: 1, gain: 0.15 });
      A.note("harp", 79, { dur: 0.25, gain: 0.1 });
    },
    dive: () => {
      A.tone({ freq: 1400, glide: 0.35, dur: 0.3, gain: 0.05, type: "sine" });
      A.noise({ dur: 0.3, freq: 3000, sweep: 0.3, q: 1, gain: 0.1 });
    },
    pogo: () => {
      A.note("reed", 79, { dur: 0.2, gain: 0.12 });
      A.foley("felt_tap", { gain: 0.3, rate: r(1.2, 0.2) });
    },
    flap: () => {
      A.noise({ dur: 0.09, freq: 700, q: 0.9, gain: 0.5, type: "lowpass" });
      A.noise({ when: A.now + 0.11, dur: 0.08, freq: 650, q: 0.9, gain: 0.36, type: "lowpass" });
    },
    kick: () => {
      A.noise({ dur: 0.1, freq: 2600, sweep: 0.4, q: 1, gain: 0.1 });
      A.foley("clay_thump", { gain: 0.25, rate: r(1.2, 0.2) });
      A.foley("slap", { gain: 0.14, rate: r(1.1, 0.2) });
    },
    // a spring reed lets go: a twang that bends up, and a whoosh of air
    spring: () => {
      A.tone({ freq: 180, glide: 3.2, dur: 0.32, gain: 0.1, type: "triangle" });
      A.note("reed", 74, { dur: 0.25, gain: 0.1 });
      A.noise({ dur: 0.3, freq: 800, sweep: 3, q: 1.2, gain: 0.18 });
      A.foley("felt_tap", { gain: 0.22, rate: r(0.8, 0.1) });
    },
    // the Fox grabs a reed wall (a dry rustle), and kicks off it (a crisp tap and a lift)
    cling: () => A.noise({ dur: 0.12, freq: 3000 * r(), q: 1.1, gain: 0.12, type: "bandpass" }),
    wallJump: () => {
      A.noise({ dur: 0.16, freq: 1200 * r(), sweep: 2.4, q: 1.5, gain: 0.26 });
      A.foley("felt_tap", { gain: 0.18, rate: r(1.5, 0.2) });
      A.note("kalimba", 79, { dur: 0.15, gain: 0.05 });
    },
    // a lantern struck alight: a bell rising, and its gate folding away with a rustle of paper
    lantern: () => {
      [72, 76, 79, 84].forEach((m, i) => A.note("celesta", m, { when: A.now + i * 0.06, dur: 0.6, gain: 0.1 }));
      A.foley("ceramic_knock_000", { gain: 0.18, rate: 1.2 });
    },
    gate: () => {
      A.noise({ when: A.now + 0.12, dur: 0.5, freq: 1500, sweep: 0.5, q: 0.7, gain: 0.16, type: "bandpass" });
      A.foley("clay_thump", { when: A.now + 0.45, gain: 0.22, rate: 0.8 });
    },
    // an ice block shattered by a dash or a stomp: a bright crack and a tinkle of falling shards
    iceBreak: () => {
      A.foley("ceramic_knock_000", { gain: 0.34, rate: r(1.7, 0.2) });
      A.noise({ dur: 0.22, freq: 5200, sweep: 0.4, q: 1.4, gain: 0.2, type: "bandpass" });
      [88, 91, 95, 93].forEach((m, i) =>
        A.note("celesta", m, { when: A.now + 0.04 + i * 0.045, dur: 0.25, gain: 0.04 }),
      );
    },
    // a snow bridge: a creak as it shivers, a soft hush as it drops, a pat as it packs back
    shiver: () => A.noise({ dur: 0.3, freq: 900, sweep: 1.4, q: 3, gain: 0.06, type: "bandpass" }),
    crumble: () => {
      A.noise({ dur: 0.45, freq: 2400, sweep: 0.3, q: 0.6, gain: 0.2 });
      A.foley("clay_thump", { gain: 0.14, rate: r(1.3, 0.2) });
    },
    regrow: () => A.noise({ dur: 0.18, freq: 1800, sweep: 1.6, q: 0.8, gain: 0.06 }),
    // ink frogs: a wet croak as it squats, a plop when it lands
    frogCroak: () =>
      A.chirp({
        steps: [
          [0, 150],
          [0.08, 110],
          [0.16, 140],
        ],
        dur: 0.2,
        gain: 0.08,
        type: "sawtooth",
        filter: 700,
        wobble: 0.08,
        wobbleHz: 30,
      }),
    frogLeap: () => A.noise({ dur: 0.12, freq: 700, sweep: 2, q: 1.2, gain: 0.12 }),
    frogLand: () => A.noise({ dur: 0.09, freq: 420, q: 1, gain: 0.22, type: "lowpass" }),
    stompStart: () => A.tone({ freq: 500, glide: 2.2, dur: 0.18, gain: 0.12, type: "triangle" }),
    stomp: () => {
      A.drum("taiko", { gain: 0.5 });
      A.foley("foley_heavy", { gain: 0.4, rate: r(0.85, 0.1) });
      A.noise({ dur: 0.35, freq: 220, q: 0.7, gain: 0.18, type: "lowpass" });
      A.duck(3, 0.5);
    },
    crack: () => {
      // a long paper tear: a ragged run of little rips
      for (let i = 0; i < 9; i++)
        A.noise({
          when: A.now + i * 0.025 + Math.random() * 0.01,
          dur: 0.05,
          freq: 1400 + Math.random() * 2400,
          q: 2.5,
          gain: 0.12,
        });
      A.foley("spindle_strike", { gain: 0.15, rate: 0.7 });
    },
    // the fan flicks open: a crisp ripple of folds on a pencil tick
    fan: () => {
      for (let i = 0; i < 4; i++)
        A.noise({ when: A.now + i * 0.012, dur: 0.025, freq: 3600 + i * 500, q: 3, gain: 0.12 });
      A.foley("stylus_tap_001", { gain: 0.15, rate: r(1.6, 0.2) });
    },
    parry: ({ chain = 1 }) => {
      const k = Math.min(9, chain - 1);
      const m = ladder(A, 84, k);
      A.note("celesta", m, { dur: 0.8, gain: 0.22 });
      A.note("harp", m - 12, { dur: 0.6, gain: 0.14 });
      A.foley("brass_plate", { gain: 0.32, rate: r(1.1, 0.1) });
      A.drum("triangle", { gain: 0.14 });
      A.duck(3, 0.6);
    },
    // the fan charges: a rising shimmer over a paper rustle
    counterReady: () => {
      [79, 84, 88, 91].forEach((m, i) => A.note("celesta", m, { when: A.now + 0.12 + i * 0.05, dur: 0.7, gain: 0.1 }));
      for (let i = 0; i < 5; i++)
        A.noise({ when: A.now + 0.1 + i * 0.02, dur: 0.03, freq: 4200 + i * 400, q: 3, gain: 0.05 });
    },
    // the fan snaps shut and the dart flies: a crisp fold, a whoosh, a bright bell
    counter: () => {
      A.noise({ dur: 0.04, freq: 5200, q: 2.5, gain: 0.16 });
      A.noise({ when: A.now + 0.03, dur: 0.3, freq: 3600, sweep: 0.35, q: 1.1, gain: 0.13 });
      A.note("celesta", 91, { dur: 0.6, gain: 0.16 });
      A.note("harp", 79, { dur: 0.5, gain: 0.12 });
    },
    // the charge runs out (or a hit shakes it loose): two soft falling notes
    counterLost: () => {
      A.note("harp", 76, { dur: 0.3, gain: 0.1 });
      A.note("harp", 71, { when: A.now + 0.09, dur: 0.4, gain: 0.08 });
    },
    // the hero settles down to rest: a soft paper rustle and a felt tap
    settle: () => {
      A.noise({ dur: 0.22, freq: 1800, sweep: 0.6, q: 0.8, gain: 0.06, type: "bandpass" });
      A.foley("felt_tap", { gain: 0.16, rate: 0.8 });
    },
    slip: () => {
      A.noise({ dur: 0.26, freq: 1400, sweep: 0.35, q: 0.8, gain: 0.24, type: "bandpass" });
      A.noise({ dur: 0.18, freq: 5000, sweep: 0.5, q: 1, gain: 0.08 });
    },
    // brushing through grass, flowers or reeds: a quick soft swish of blades (crisper for frosted ones)
    rustle: ({ k = 0.6, snow = false }) => {
      A.noise({
        dur: 0.16,
        freq: (snow ? 4200 : 2600) * r(),
        sweep: 0.7,
        q: 0.9,
        gain: 0.06 + 0.06 * k,
        type: "bandpass",
        attack: 0.03,
      });
      A.noise({ when: A.now + 0.05, dur: 0.1, freq: (snow ? 5600 : 3400) * r(), q: 1.4, gain: 0.03 + 0.03 * k });
    },
    // violet ink went straight through a slip: a hushed rush and two soft high notes, a quiet "well read"
    slipPast: () => {
      A.noise({ dur: 0.3, freq: 2200, sweep: 0.5, q: 0.9, gain: 0.1, type: "bandpass", attack: 0.06 });
      A.note("harp", 88, { dur: 0.5, gain: 0.08 });
      A.note("celesta", 95, { when: A.now + 0.07, dur: 0.6, gain: 0.06 });
    },
    hurt: () => {
      for (let i = 0; i < 6; i++)
        A.noise({ when: A.now + i * 0.018, dur: 0.05, freq: 900 + Math.random() * 2200, q: 1.8, gain: 0.12 });
      A.note("bassoon", 50, { dur: 0.35, gain: 0.14 });
      A.duck(4, 0.7);
    },
    die: () => {
      for (let i = 0; i < 12; i++)
        A.noise({
          when: A.now + i * 0.03,
          dur: 0.06,
          freq: 700 + Math.random() * 1800,
          q: 1.6,
          gain: 0.12 * (1 - i / 14),
        });
      [67, 64, 60, 55].forEach((m, i) => A.note("harp", m, { when: A.now + 0.1 + i * 0.08, dur: 0.5, gain: 0.12 }));
      A.duck(8, 1.5);
    },
    respawn: () => {
      [60, 64, 67, 72].forEach((m, i) => A.note("harp", m, { when: A.now + i * 0.05, dur: 0.5, gain: 0.1 }));
      A.noise({ dur: 0.2, freq: 2400, sweep: 1.8, q: 1.2, gain: 0.06 });
    },
    pit: () => {
      A.tone({ freq: 320, glide: 0.35, dur: 0.3, gain: 0.12, type: "sine" });
      A.noise({ dur: 0.4, freq: 500, q: 0.8, gain: 0.15, type: "lowpass" });
    },
    glimmer: ({ n = 1 }) => A.note("celesta", ladder(A, 84, (n - 1) % 7), { dur: 0.5, gain: 0.14 }),
    // the last glimmer on the page: a bright little run up the scale
    allGlimmers: () => {
      [84, 86, 88, 91, 93, 96].forEach((m, i) =>
        A.note(i % 2 ? "harp" : "celesta", m, { when: A.now + 0.12 + i * 0.05, dur: 0.7, gain: 0.1 }),
      );
    },
    lostPage: () => {
      [72, 76, 79, 84, 88].forEach((m, i) => A.note("harp", m, { when: A.now + i * 0.06, dur: 0.8, gain: 0.13 }));
      A.note("celesta", 96, { when: A.now + 0.32, dur: 1, gain: 0.1 });
      A.duck(5, 1.5);
    },
    mark: () => {
      A.foley("wooden_resonator", { gain: 0.2, rate: r(1.1, 0.1) });
      [64, 67, 72].forEach((m) => A.note("kalimba", m, { dur: 0.7, gain: 0.12 }));
      A.drum("triangle", { gain: 0.12 });
    },
    finish: () => {
      [60, 64, 67, 72, 76, 79, 84].forEach((m, i) =>
        A.note(i < 4 ? "harp" : "flute", m, { when: A.now + i * 0.07, dur: 0.6, gain: 0.14 }),
      );
      A.drum("swell", { gain: 0.15 });
      A.duck(8, 2.5);
    },
    // the tells, the same for a foe or a Guardian, so they can be learned by ear: gold (parry it) rings a bright
    // rising bell, violet (get out of the way) growls low
    glint: ({ kind = "gold", long = false }) => {
      if (kind === "gold") {
        A.note("celesta", 91, { dur: 0.4, gain: 0.12 });
        A.tone({ freq: 1800, glide: 1.5, dur: 0.12, gain: 0.04, type: "sine" });
        A.drum("triangle", { gain: 0.05, rate: 1.3 });
      } else {
        const dur = long ? 0.6 : 0.35;
        A.tone({ freq: 110, glide: 1.8, dur, gain: 0.1, type: "sawtooth" });
        A.noise({ dur, freq: 260, sweep: 1.8, q: 1.2, gain: 0.12, type: "bandpass", attack: dur * 0.6 });
      }
    },
    windup: ({ kind }) => S.glint({ kind: kind === "gold" ? "gold" : "violet", long: true }),
    // a folded Guardian shakes itself open again: a paper crumple and a low horn, the fight is back on
    unfold: () => {
      for (let i = 0; i < 6; i++)
        A.noise({
          when: A.now + i * 0.035 + Math.random() * 0.012,
          dur: 0.07,
          freq: 900 + Math.random() * 1600,
          q: 1.6,
          gain: 0.1,
        });
      A.note("brass", 50, { when: A.now + 0.1, dur: 0.6, gain: 0.14 });
      A.foley("reed_release", { gain: 0.2, rate: 0.8 });
    },
    // the last heart: a soft, low heartbeat under everything
    heartbeat: () => {
      A.drum("tumba", { gain: 0.16, rate: 0.62 });
      A.drum("tumba", { when: A.now + 0.17, gain: 0.1, rate: 0.58 });
    },
    // the crane spreads its wings: a soft rush of air (the glide itself holds a quiet wind, see watch)
    glide: () => A.noise({ dur: 0.35, freq: 700, sweep: 1.8, q: 0.8, gain: 0.2, type: "bandpass", attack: 0.12 }),
    // the hare's charge is full: a bright little ping
    chargeFull: () => A.note("kalimba", 84, { dur: 0.3, gain: 0.08 }),
    spit: ({ kind, big, shard }) => {
      if (shard) A.noise({ dur: 0.12, freq: 7000, sweep: 0.5, q: 2, gain: 0.1 });
      A.tone({ freq: big ? 300 : 420, glide: 0.45, dur: 0.14, gain: 0.1, type: "sine" });
      A.noise({ dur: 0.08, freq: kind === "gold" ? 2500 : 900, q: 1, gain: 0.08 });
      if (kind === "gold") A.note("celesta", 91, { dur: 0.2, gain: 0.05 });
    },
    // an ink creature notices the hero: a small wet gulp up the scale (frost creatures crunch instead)
    spot: ({ kind }) => {
      A.tone({ freq: 260, glide: 1.9, dur: 0.11, gain: 0.09, type: "sine" });
      A.noise({ dur: 0.07, freq: kind === "frostblot" ? 4200 : 1100, q: 1.4, gain: 0.07 });
    },
    crowCaw: () =>
      A.chirp({
        steps: [
          [0, 620],
          [0.12, 420],
          [0.22, 380],
        ],
        dur: 0.26,
        gain: 0.07,
        type: "sawtooth",
        filter: 1800,
        wobble: 0.04,
        wobbleHz: 40,
      }),
    swoop: () => {
      A.noise({ dur: 0.35, freq: 2000, sweep: 0.5, q: 1, gain: 0.2 });
      A.note("celesta", 93, { dur: 0.2, gain: 0.1 });
    },
    icicleShake: () => {
      for (let i = 0; i < 5; i++) A.noise({ when: A.now + i * 0.06, dur: 0.04, freq: 6500, q: 4, gain: 0.15 });
    },
    shatter: () => {
      A.foley("ceramic_knock_000", { gain: 0.3, rate: 1.4 });
      [96, 100, 103].forEach((m, i) => A.note("celesta", m, { when: A.now + i * 0.03, dur: 0.3, gain: 0.07 }));
      A.noise({ dur: 0.3, freq: 7000, q: 0.8, gain: 0.08, type: "highpass" });
    },
    icicleGrow: () => A.tone({ freq: 1800, glide: 1.4, dur: 0.3, gain: 0.05 }),
    puffThrow: () => A.noise({ dur: 0.2, freq: 900, q: 0.6, gain: 0.4, type: "lowpass" }),
    splat: () => A.noise({ dur: 0.1, freq: 600, q: 1, gain: 0.3, type: "lowpass" }),
    // a blow lands: each kind of foe has its own body (ink plops, frost crunches, a crow's feathers burst, ice
    // clinks, a puff thumps softly); a Counter-fold dart hits hardest
    hitFoe: ({ chain = 0, kind, how }) => {
      const m = 67 + PENTA[Math.min(6, chain)];
      switch (kind) {
        case "crow":
          for (let i = 0; i < 4; i++)
            A.noise({ when: A.now + i * 0.02, dur: 0.05, freq: 2200 + Math.random() * 1400, q: 1.2, gain: 0.16 });
          A.chirp({
            steps: [
              [0, 760],
              [0.08, 540],
            ],
            dur: 0.1,
            gain: 0.08,
            type: "sawtooth",
            filter: 2000,
          });
          A.note("marimba", m + 5, { dur: 0.2, gain: 0.13 });
          break;
        case "icicle":
          A.foley("ceramic_knock_000", { gain: 0.34, rate: r(1.5, 0.2) });
          A.note("celesta", m + 12, { dur: 0.25, gain: 0.07 });
          break;
        case "puff":
          A.foley("felt_tap", { gain: 0.35, rate: r(0.7, 0.15) });
          A.noise({ dur: 0.16, freq: 600, q: 0.7, gain: 0.14, type: "lowpass" });
          A.note("marimba", m - 5, { dur: 0.25, gain: 0.09 });
          break;
        case "frostblot":
          A.foley("frost_step", { gain: 0.26, rate: r(0.9, 0.2) });
          A.foley("clay_thump", { gain: 0.22, rate: r(0.85, 0.15) });
          A.note("marimba", m, { dur: 0.25, gain: 0.09 });
          break;
        default:
          // ink: a wet clay thump
          A.foley("clay_thump", { gain: 0.3, rate: r(kind === "spitter" || kind === "spitterV" ? 1.05 : 0.9, 0.2) });
          A.noise({ dur: 0.12, freq: 800, q: 0.8, gain: 0.12, type: "lowpass" });
          A.note("marimba", m, { dur: 0.25, gain: 0.1 });
      }
      // the blow's own crack on top, a different take each time so a flurry of hits never sounds stamped
      A.foley("slap", { gain: kind === "icicle" ? 0.1 : 0.2, rate: r(kind === "puff" ? 0.8 : 1, 0.2) });
      if (how === "counter") {
        A.drum("taikoHand", { gain: 0.4 });
        A.note("celesta", 91, { dur: 0.4, gain: 0.12 });
      }
    },
    foeDown: ({ kind }) => {
      const run = [72, 76, 79];
      if (kind === "icicle") {
        A.noise({ dur: 0.25, freq: 6000, q: 0.8, gain: 0.08, type: "highpass" });
        run.forEach((m, i) => A.note("celesta", m + 12, { when: A.now + 0.04 + i * 0.05, dur: 0.35, gain: 0.07 }));
        return;
      }
      if (kind === "crow") {
        for (let i = 0; i < 6; i++)
          A.noise({ when: A.now + i * 0.03, dur: 0.06, freq: 1800 + Math.random() * 1500, q: 1.2, gain: 0.08 });
        run.forEach((m, i) => A.note("harp", m, { when: A.now + 0.06 + i * 0.05, dur: 0.4, gain: 0.1 }));
        return;
      }
      A.noise({ dur: 0.35, freq: kind === "puff" ? 700 : 400, q: 0.6, gain: 0.16, type: "lowpass" });
      if (kind === "frostblot") A.foley("frost_step", { gain: 0.2, rate: 0.8 });
      run.forEach((m, i) => A.note("kalimba", m, { when: A.now + 0.04 + i * 0.05, dur: 0.4, gain: 0.1 }));
    },
    hitBoss: ({ how, folded, glance }) => {
      if (glance) {
        // a blade skating off frozen feathers: thin and bright, no weight behind it
        A.foley("frost_step", { gain: 0.3, rate: r(1.4, 0.2) });
        A.note("celesta", 91, { dur: 0.2, gain: 0.06 });
        return;
      }
      if (how === "counter") {
        // the Counter-fold strikes home (the longest hitstop in the game): a deep drum, a ringing anvil, a bright
        // fold, and the music dips under it
        A.drum("taiko", { gain: 0.55 });
        A.drum("anvil", { gain: 0.2 });
        A.foley("clay_thump", { gain: 0.3, rate: 0.7 });
        A.noise({ dur: 0.05, freq: 5200, q: 2.5, gain: 0.12 });
        A.note("celesta", 96, { when: A.now + 0.04, dur: 0.7, gain: 0.1 });
        A.duck(5, 0.8);
        return;
      }
      A.drum(folded ? "anvil" : "taikoHand", { gain: folded ? 0.2 : 0.35 });
      A.foley("clay_thump", { gain: 0.35, rate: r(0.75, 0.15) });
      A.foley("slap", { gain: 0.2, rate: r(0.8, 0.15) });
      if (how === "reflect") A.note("brass", 62, { dur: 0.4, gain: 0.12 });
    },
    crease: ({ n = 1 }) => {
      A.note("brass", 55 + PENTA[n], { dur: 0.6, gain: 0.14 });
      A.drum("anvil", { gain: 0.12 });
      A.noise({ dur: 0.1, freq: 3200, q: 2, gain: 0.1 });
    },
    foldOver: () => {
      A.drum("gong", { gain: 0.3 });
      [55, 59, 62, 67].forEach((m) => A.note("brass", m, { dur: 1.2, gain: 0.1 }));
      for (let i = 0; i < 3; i++)
        A.noise({ when: A.now + i * 0.06, dur: 0.1, freq: 2600 - i * 500, q: 1.5, gain: 0.14 });
      A.duck(6, 1.4);
    },
    bossStart: () => {
      // the arena's gate of reeds (or ice) springs shut behind you
      A.foley("reed_release", { gain: 0.35, rate: r(0.9, 0.1) });
      A.drum("swell", { gain: 0.25 });
      A.drum("taiko", { when: A.now + 1.2, gain: 0.5 });
    },
    bossFight: () => A.drum("taiko", { gain: 0.45 }),
    bossPhase: () => {
      A.drum("gong", { gain: 0.35 });
      A.drum("swell", { gain: 0.25 });
      A.duck(8, 2);
    },
    // the Guardian is freed: the boss song drops right back so the run rings clear
    bossDown: () => {
      A.drum("gong", { gain: 0.4 });
      A.drum("swell", { gain: 0.3 });
      [60, 64, 67, 72, 76, 79, 84, 88].forEach((m, i) =>
        A.note(i % 2 ? "harp" : "celesta", m, { when: A.now + 0.4 + i * 0.09, dur: 1.2, gain: 0.13 }),
      );
      A.duck(12, 2.5);
    },
    // ink rain gathering: a soft wash in the mids, not a hiss over everything
    rain: () => A.noise({ dur: 1.2, freq: 2600, q: 0.6, gain: 0.07, type: "bandpass", attack: 0.6 }),
    bossLand: ({ snow }) => {
      A.drum("taiko", { gain: 0.45 });
      A.noise({ dur: 0.5, freq: snow ? 1200 : 250, q: 0.6, gain: 0.18, type: "lowpass" });
    },
    feathers: () => {
      for (let i = 0; i < 6; i++)
        A.noise({ when: A.now + i * 0.03, dur: 0.06, freq: 2000 + Math.random() * 1500, q: 1.2, gain: 0.12 });
    },
    gustSlow: () => A.noise({ dur: 0.6, freq: 900, sweep: 0.4, q: 0.6, gain: 0.3, type: "lowpass" }),
    gustFast: () => A.noise({ dur: 0.9, freq: 500, sweep: 4, q: 0.7, gain: 0.2, type: "bandpass", attack: 0.1 }),
    owlScreech: () =>
      A.chirp({
        steps: [
          [0, 1500],
          [0.15, 1100],
          [0.4, 800],
        ],
        dur: 0.45,
        gain: 0.07,
        type: "sawtooth",
        filter: 3200,
        wobble: 0.05,
        wobbleHz: 30,
      }),
    // the menu: a crisp pencil tap on card for a press, a softer, lower tick as focus moves or a tally counts
    ui: ({ press = false }) =>
      press
        ? A.foley("tick", { gain: 0.36, rate: r(0.97, 0.06) })
        : A.foley("tick_low", { gain: 0.22, rate: r(0.95, 0.1) }),
    page: () => {
      A.noise({ dur: 0.5, freq: 1200, sweep: 2.5, q: 0.7, gain: 0.12 });
      A.noise({ when: A.now + 0.25, dur: 0.15, freq: 600, q: 0.7, gain: 0.08, type: "lowpass" });
    },
    restore: () => {
      [60, 67, 72, 76, 79, 84, 88, 91].forEach((m, i) =>
        A.note(i % 2 ? "celesta" : "harp", m, { when: A.now + i * 0.14, dur: 1.5, gain: 0.12 }),
      );
      A.drum("swell", { gain: 0.2 });
    },
  };

  // voice limiting: each copy of a sound already playing in the last 120 ms takes 3 dB off the next one, and a
  // fourth is skipped, so a pile of hits or shots stays about as loud as one (footsteps keep their own spacing)
  const recent = new Map();
  function run(name, f, data) {
    const t = A.now;
    const times = (recent.get(name) || []).filter((x) => t - x < 0.12 && x <= t);
    if (times.length >= 3) return;
    let k = name === "step" ? 1 : 0.7 ** times.length;
    times.push(t);
    recent.set(name, times);
    // a little life in every repeat: about +-0.8 dB and +-4% in pitch (tuned notes keep their pitch)
    k *= dB(MIX[name] ?? 0) * r(0.91, 0.18);
    A.scope = { name, gain: k, pan: data.pan || 0, pitch: r(0.96, 0.08), dry: DRY.has(name), tune: true };
    try {
      f(data);
    } finally {
      A.scope = null;
    }
  }
  const play = (name, data = {}) => {
    if (!A.ctx || A.ctx.state !== "running") return;
    const f = S[name];
    if (f) run(name, f, data);
  };

  // ---------- cues read from the game's state each frame (the moments that have no event of their own) ----------
  const w = { glint: null, mode: null, sweep: false, charge: 0, full: false, glide: false, beat: 0, low: false };
  const holdGain = (g) => g * dB(MIX.held);
  function watch(G, dt = 0, panAt = () => 0) {
    if (!A.ctx) return;
    if (!G) {
      // the level is closing: let go of everything held and open the music back up
      A.release("glide");
      A.release("charge");
      A.setTone(18000);
      Object.assign(w, { glint: null, mode: null, sweep: false, charge: 0, full: false, glide: false, low: false });
      return;
    }
    if (A.ctx.state !== "running") return;
    const h = G.hero,
      b = G.boss,
      live = G.state === "play";
    // a Guardian's tells: the gold glint before a jab or a parryable shot, the violet glint before a stamp, the
    // wind-up of its sweep, and the moment it unfolds from a fold-over
    if (b && !b.dead) {
      const pan = panAt(b.x);
      if (b.glint && b.glint !== w.glint) play("glint", { kind: b.glint, pan });
      const sweeping = b.mode === "sweep" && !!b.sweep && b.sweep.wind < 1;
      if (sweeping && !w.sweep) play("glint", { kind: "violet", long: true, pan });
      if (w.mode === "folded" && b.mode !== "folded") play("unfold", { pan });
      w.sweep = sweeping;
      w.mode = b.mode;
    } else w.mode = null;
    w.glint = (b && !b.dead && b.glint) || null;
    // the hare's charge builds with a rising tone and pings when full
    const k = h.form === "hare" ? Math.min(1, h.charge / HERO.hareChargeMax) : 0;
    if (live && k > 0 && (h.charge > w.charge || (k >= 1 && h.ground))) {
      A.hold("charge", { type: "triangle", freq: 150 * 2 ** (k * 1.4), gain: holdGain(0.012 + 0.016 * k) });
      if (k >= 1 && !w.full) {
        w.full = true;
        play("chargeFull");
      }
    } else {
      A.release("charge");
      if (k < 1) w.full = false;
    }
    w.charge = h.charge;
    // the crane's glide: a whoosh as the wings open, then a quiet wind that rises with speed
    const gliding = live && !!h.gliding;
    if (gliding) {
      if (!w.glide) play("glide");
      const sp = Math.min(1, Math.hypot(h.vx, h.vy) / 10);
      A.hold("glide", { freq: 600 + 600 * sp, q: 0.8, gain: holdGain(0.035 + 0.03 * sp) });
    } else if (w.glide) A.release("glide", 0.25);
    w.glide = gliding;
    // the last heart: a soft heartbeat, and the music closes in a little
    const low = live && h.hp === 1 && h.maxHp > 1;
    if (low) {
      w.beat -= dt;
      if (w.beat <= 0) {
        w.beat = 0.95;
        play("heartbeat");
      }
    } else w.beat = 0;
    if (low !== w.low) A.setTone(low ? 4200 : 18000);
    w.low = low;
  }

  return {
    play,
    step: (kind, pan = 0) => A.ctx && A.ctx.state === "running" && run("step", () => S.step(kind), { pan }),
    watch,
  };
}
