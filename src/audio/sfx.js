// Every sound the game makes, as small recipes. Paper is recorded paper (creases, pages, tears, sheets in the air), and
// so are feet, leaves, snow, ice, wings and ink's wet plops (the paper bank, see tools/build-paper.py), a different
// take and a slightly different speed each time. What is played on an instrument is played on a Japanese one (the
// instrument bank, tools/build-instruments.py): koto and shamisen, a shakuhachi, a temple's bowl bell (rin) and
// shrine bells (suzu), taiko, wooden clappers (hyoshigi) and the war conch (horagai). A chain of parries climbs the
// music's chord. The tuned notes follow the song's key (see Audio.setKey), so a jingle never rubs against the music.
import { guardianTell } from "../game/moves.js";
import { C as HERO } from "../game/hero.js";

// the scale of old koto tunes (hirajoshi): what sounds where no melody is playing, over a fight's drums
const HIRA = [0, 2, 3, 7, 8, 12, 14, 15, 19, 20, 24];
/**
 * The n-th step (from 0) up a ladder of the chord that is sounding now, from about `from`: a parry chain or a run of
 * glimmers climbs the music's own chord. Over drums alone it climbs the koto's own scale instead.
 */
function ladder(A, from, n) {
  const pcs = A.chordAt?.(A.now);
  if (!pcs || !pcs.length) return from + HIRA[Math.min(HIRA.length - 1, n)];
  const out = [];
  for (let m = from; out.length <= n; m++) if (pcs.includes(m % 12)) out.push(m);
  return out[n];
}
// footsteps by the ground underfoot (the cell under the hero, or "snow" anywhere in the snow lands): the recorded
// layers of each, set so every ground sits at about the same loudness
const GROUND = {
  "#": [
    ["foot_grass", 0.3],
    ["leaves", 0.06],
  ],
  snow: [
    ["foot_snow", 0.34],
    ["crunch", 0.12],
  ],
  I: [
    ["foot_snow", 0.3],
    ["ice", 0.08],
  ],
  R: [["foot_stone", 0.34]],
  "=": [
    ["foot_wood", 0.42],
    ["foot_paper", 0.12],
  ],
  // a tiled roof: fired clay, each step setting one clicking on the next
  tile: [
    ["foot_stone", 0.3, 1.25],
    ["foot_wood", 0.12, 1.5],
  ],
  water: [["foot_water", 0.25]],
};
const PAPER_GROUND = [["foot_paper", 0.42]];

// The mix: each recipe's level in dB, set from offline renders through the master chain (BS.1770 short-term max):
// footsteps about -25 LUFS, movement and attacks -24 to -20, hits -19 to -15, rewards and the Guardians' big moments
// -15 to -12, with the music near -19 integrated. Re-measure with tools/loudness.mjs after changing a recipe.
const MIX = {
  gameTap: -3,
  gameDrop: -7,
  gameSet: 1,
  gameKnock: -3,
  gameFall: -3,
  gameChime: 0,
  gameTurn: -1,
  gameMiss: -4,
  gameRight: -3,
  gameShake: -3,
  gameDraw: -6,
  gameTie: -5,
  gameWon: -4,
  pet: 1.5,
  brushMenu: 0,
  vault: -4.5,
  scrollWake: 0,
  drumSoon: 0,
  drumTurn: -2.5,
  ventBlow: 0,
  ringShut: -5.5,
  foeRise: 0,
  wave: -3.5,
  ringWon: -2,
  gateOpen: -2,
  tileBreaks: 0,
  bloom: 4,
  step: -6,
  foeStep: -7,
  jump: -4,
  bigJump: -4.5,
  land: -4,
  slash: -5,
  inkOff: -2,
  tearScreen: -8,
  sliceScreen: -2,
  screenFalls: -5,
  tiles: -5,
  tileSlips: -4,
  nightingale: 5,
  windbell: -8,
  drum: -3,
  knockBamboo: -7,
  dash: -5.5,
  dive: -5,
  pogo: -1,
  beat: -5,
  wings: -5,
  wingsDry: -6,
  stompStart: -3.5,
  stomp: 0,
  crack: -9.5,
  fan: -5,
  parry: -2,
  counterReady: 0,
  counter: -2.5,
  counterLost: -3,
  parryLate: -6,
  settle: -8,
  guardianMoves: -7,
  pail: -5,
  hushWake: -4,
  hushSink: -5,
  hushRise: -6,
  hushSwat: -4,
  hushSlam: -4,
  hushDrop: -5,
  hushCry: -3,
  hushLetters: 1,
  hushWord: -4,
  hushPage: -5,
  hushCalm: -5,
  hushLost: -7,
  hushStruck: -4,
  hushShy: -5,
  hushHeld: -2,
  hushHum: -6,
  hushHello: -5,
  hushGasp: -3,
  hushSigh: -6,
  pauseOn: -5,
  pauseOff: -5,
  skid: -6,
  slideReeds: -7,
  yawn: 4,
  sneeze: -2,
  scratch: -4,
  doodle: -4,
  doodleGo: -2,
  slip: -10.5,
  slipPast: -8.5,
  rustle: -13,
  hurt: -6.5,
  die: -2,
  lastFall: -2,
  take: -2,
  bare: -2,
  bareOver: -5,
  respawn: -7.5,
  pit: -5.5,
  glimmer: 2.5,
  allGlimmers: 0.5,
  lostPage: -1.5,
  denStirs: -6,
  denOpen: -4,
  mark: -2.5,
  finish: -1,
  windup: -0.5,
  glint: 3,
  unfold: -5.5,
  spit: -0.5,
  crowCaw: -5,
  swoop: -6.5,
  rollerDig: -4,
  rollerLit: -2,
  rollerBurst: -5,
  archerSpring: -5,
  icicleStick: -4,
  iceShard: -3,
  crowTakeoff: -5,
  crowFlit: -4,
  crowRoll: -5,
  crowBank: -7,
  crowGlint: 1,
  crowBluff: -5,
  crowRuffle: -1,
  crowFan: -3,
  crowCall: -3,
  flock: -5,
  birdBurst: -5,
  crowWild: -4,
  crowFall: -3,
  crowLand: -5,
  crowStall: -5,
  crowUp: -5,
  crowSplash: -5,
  snatch: -3,
  lootDrop: 0,
  lunge: -5,
  wardenWake: -2,
  dart: -6,
  breakOut: -3,
  fury: -4,
  drumBeat: -5,
  chainCast: -7.5,
  chainSweep: -2,
  yank: -4,
  wardenSwap: -4,
  rainMark: -3,
  clash: -3,
  foeParry: -5.5,
  stunned: -5,
  slashFoe: -1.5,
  duelSpot: -4,
  duelHop: -1,
  guardDown: -5,
  bladeLock: -3,
  log: -4,
  vanish: -5,
  gather: 3,
  feint: 1.5,
  slam: -5,
  guard: -3.5,
  guardBreak: -3.5,
  curtain: -4,
  mend: -1,
  bossRage: -3.5,
  icicleShake: -3.5,
  shatter: -2,
  icicleGrow: -2.5,
  rollerThrow: -5,
  ballBurst: -4,
  ballSlam: -5,
  splat: -6,
  hitFoe: -4,
  foeDown: -4.5,
  bodyLand: -5,
  bodySplash: -5,
  bowled: -3,
  weaponDown: -4.5,
  hitBoss: -1.5,
  crease: -2,
  foldOver: -3.5,
  bossStart: -3,
  bossFight: -4.5,
  bossPhase: -4.5,
  bossDown: -1,
  rain: 0,
  bossLand: -5.5,
  feathers: -3.5,
  breeze: -9,
  windBack: -8,
  gustSlow: -5,
  gustFast: -6,
  owlScreech: -1,
  ui: -4,
  page: -7,
  restore: 3.5,
  heartbeat: -1.5,
  glide: -4,
  chargeFull: 1,
  held: 0, // the glide's wind and the leap's charge tone
  stamp: -3,
  brush: -5,
  spring: -4,
  cling: -6.5,
  wallJump: -6.5,
  lantern: -3,
  gate: -7.5,
  iceBreak: -3.5,
  shiver: -7.5,
  crumble: -7.5,
  regrow: -7,
  shinobiCrouch: 0.5,
  shinobiLeap: 0,
  shinobiLand: 2,
  build: -10,
  lamp: -6,
  freed: -4.5,
  snip: -5,
  down: -4,
  leaves: -7.5,
  chink: -7,
  flame: -6,
  paperLamp: -7,
  knock: -6.5,
  ring: -4,
  birdsong: -8,
  chatter: -3.5,
  bolt: -3,
  taunt: -1.5,
  birdsOff: -3,
  shakeDry: -6,
  shed: -5,
  chain: 0,
  drawStance: -6,
  drawReady: -0.5,
  drawCut: -4,
  cutShot: -5,
  strawCut: -7,
  soak: -3,
  inkWave: -4,
  bell: -3,
  bellFades: -5,
  ferry: -5,
  shrine: -1,
  charm: -1,
  charmOn: -6,
  charmWake: -8,
  charmEcho: -4,
  shadowStops: -5,
  tide: -4,
  eyes: -0.5,
  heronLeap: -4,
  surge: -5,
  inkWrite: -4.5,
  inkCut: -4,
  featherRing: -4,
  featherLit: 3,
  owlStands: -3,
  wingCut: -3,
  wingSlam: -3,
  lightGone: -3,
  lampsRise: -5,
  eyeOpens: 3,
  lightCaught: -2,
  lightLost: -4,
  lampCold: -6,
  lampLit: -2,
  lampOut: -5,
  lightBack: -2,
  lightDrifts: -5,
  stormCall: -3,
  stormRise: -3,
  stormThrow: -5,
  stormParry: -4,
  owlDazed: -2,
  owlWakes: -4,
  owlDriven: -2,
  stormBreaks: -2,
  stormOver: -5,
  lastStroke: -2,
  wordFull: -2,
  wordLost: -5,
  wordNone: -2,
  wordSaid: -2.5,
  signAsk: -4,
  signStroke: -4,
  signMiss: -5,
  signDone: -2,
  wordDark: -6,
  wordEyes: -1,
  wordTheirs: -6,
  wordSlash: -2.5,
  wordRing: -3,
  wordEcho: -3,
  wordRush: -5,
  wordLit: -3,
  litBlow: -2,
  wordParried: -5,
  wordFailed: -4,
  wordCut: -4,
  wordHush: 1,
  wordDone: -2,
  lastFlash: -2,
  lastCut: -4,
  lastMissed: -1.5,
};
// close and dry (no room reverb): the hero's own movement and the menu
// how the small animals speak: voice, pitch, how long a syllable is and how soon the next one follows
const CHATS = {
  sparrow: ["shakuhachi", 91, 0.06, 0.09],
  frog: ["shamisen", 57, 0.12, 0.17],
  tanuki: ["shamisen", 64, 0.14, 0.16],
  mouse: ["shakuhachi", 86, 0.05, 0.1],
  turtle: ["koto", 57, 0.3, 0.26],
  squirrel: ["shamisen", 84, 0.05, 0.075],
  cat: ["shakuhachi", 74, 0.16, 0.2],
  hare: ["koto", 81, 0.1, 0.1],
  ermine: ["rin", 86, 0.08, 0.13],
  monkey: ["shamisen", 69, 0.12, 0.18],
};
const DRY = new Set([
  "step",
  "jump",
  "bigJump",
  "land",
  "beat",
  "wings",
  "wingsDry",
  "fan",
  "slip",
  "rustle",
  "settle",
  "skid",
  "slideReeds",
  "pauseOn",
  "pauseOff",
  "yawn",
  "scratch",
  "snap",
  "bubblePop",
  "ui",
  "page",
  "heartbeat",
]);
// what has to be read by ear, and what answers it: these always sound, however much else is going on, the music gives way
// to a warning for a moment, and whatever starts together with one is a little softer
const TELLS = new Set([
  "glint",
  "windup",
  "featherLit",
  "eyeOpens",
  "shinobiCrouch",
  "rainMark",
  "feint",
  "icicleShake",
  "drumSoon",
  "rollerLit",
  "crowCaw",
  "crowGlint",
  "crowRuffle",
  "crowFan",
  "crowCall",
]);
const VITAL = new Set([...TELLS, "parry", "hurt", "heartbeat", "guardBreak"]);
const dB = (x) => 10 ** (x / 20);

export function createSfx(A) {
  const r = (a = 0.94, b = 0.12) => a + Math.random() * b;
  /** One recorded clip (see paper-bank.js and foley-bank.js), a little different each time: `rate` is varied by
   *  `vary` either way in all, `at` is seconds from now. */
  const rec = (name, gain, { rate = 1, vary = 0.16, at = 0, pan = 0 } = {}) =>
    A.foley(name, { gain, rate: rate * r(1 - vary / 2, vary), when: at ? A.now + at : 0, pan });
  /** A run of takes, `gap` seconds apart (never quite evenly), fading a little as it goes. */
  const flurry = (name, n, gap, gain, { at = 0, rate = 1, vary = 0.3 } = {}) => {
    for (let i = 0; i < n; i++)
      rec(name, gain * (1 - (0.5 * i) / n), { at: at + i * gap + Math.random() * gap * 0.5, rate, vary });
  };
  /** Strokes that gather speed, the way a taiko player or the man with the wooden clappers opens a play: `n` of them
   *  within `sec` seconds, each closer to the next and a little stronger. */
  const gather = (name, n, sec, gain, { at = 0, rate = 1 } = {}) => {
    for (let i = 0; i < n; i++)
      A.drum(name, {
        when: A.now + at + sec * (1 - (1 - i / n) ** 1.8),
        gain: gain * (0.45 + (0.55 * i) / n),
        rate: rate * r(0.98, 0.04),
      });
  };
  let lastStep = 0;
  /** A weapon, by what it is made of. `swing`: through the air; `knock`: against Kit's tail; `drop`: on the ground. */
  const swing = (arm, k = 1) => {
    if (arm === "wood") A.noise({ dur: 0.13, freq: 900, sweep: 0.6, q: 1.4, gain: 0.13 * k });
    else if (arm === "sword") rec("blade", 0.1 * k, { rate: 1.25, at: 0.02 });
    else if (arm === "knife") rec("cut", 0.2 * k, { rate: 1.65 });
    else if (arm === "spear") {
      rec("cut", 0.16 * k, { rate: 1.35, at: 0.03 });
      A.foley("wooden_resonator", { gain: 0.09 * k, rate: r(1.9, 0.1) });
    } else if (arm === "staff")
      for (let i = 0; i < 3; i++)
        A.drum("suzu", { gain: (0.13 - i * 0.03) * k, rate: r(1.3 + i * 0.12, 0.06), when: A.now + 0.03 + i * 0.07 });
    else if (arm === "club") {
      A.noise({ dur: 0.3, freq: 420, sweep: 2.2, q: 0.9, gain: 0.3 * k, attack: 0.08 });
      rec("sheet", 0.3 * k, { rate: 0.6 });
    } else if (arm === "shield") {
      rec("sheet", 0.26 * k, { rate: 0.75 });
      A.foley("wooden_resonator", { gain: 0.12 * k, rate: r(0.95, 0.08) });
    }
  };
  const knock = (arm, k = 1, at = 0) => {
    const when = A.now + at;
    if (arm === "wood") A.drum("hyoshigi", { gain: 0.8 * k, rate: r(0.8, 0.06), when });
    else if (arm === "spear") {
      A.drum("hyoshigi", { gain: 0.6 * k, rate: r(1.15, 0.06), when });
      rec("blade", 0.08 * k, { rate: 1.4, at });
    } else if (arm === "staff") {
      A.drum("hyoshigi", { gain: 0.6 * k, rate: r(0.68, 0.05), when });
      A.drum("suzu", { gain: 0.24 * k, rate: r(1.35, 0.06), when: when + 0.02 });
    } else if (arm === "shield") {
      rec("foot_wood", 0.7 * k, { rate: 0.7, at });
      A.drum("taikoHand", { gain: 0.44 * k, rate: r(0.8, 0.05), when });
    } else if (arm === "club") {
      A.drum("anvil", { gain: 0.24 * k, rate: r(0.6, 0.04), when });
      A.drum("taikoHand", { gain: 0.5 * k, rate: 0.7, when });
    } else if (arm) rec("clash", 0.3 * k, { rate: arm === "knife" ? 1.4 : 1.05, at });
  };
  const drop = (arm, at, loud = 1) => {
    const twice = (f) => [0, 0.11].forEach((d, i) => f(at + d, loud * (1 - 0.5 * i), 1 + 0.12 * i));
    if (arm === "wood" || arm === "spear" || arm === "staff")
      twice((t, k, up) => A.drum("hyoshigi", { gain: 0.3 * k, rate: r(0.75, 0.06) * up, when: A.now + t }));
    if (arm === "staff") A.drum("suzu", { gain: 0.14 * loud, rate: 1.1, when: A.now + at + 0.03 });
    if (arm === "sword" || arm === "knife" || arm === "spear")
      twice((t, k, up) => A.foley("brass_plate", { gain: 0.1 * k, rate: r(arm === "knife" ? 2.1 : 1.6, 0.08) * up, when: A.now + t })); // prettier-ignore
    if (arm === "shield") twice((t, k, up) => rec("foot_wood", 0.4 * k, { rate: 0.6 * up, at: t }));
    if (arm === "club") {
      A.foley("clay_thump", { gain: 0.4, rate: 0.6, when: A.now + at });
      A.drum("taiko", { gain: 0.34, rate: 0.75, when: A.now + at });
      A.drum("hyoshigi", { gain: 0.4 * loud, rate: 0.55, when: A.now + at });
    }
  };
  /** A voice with no words in it: a soft reed of a throat, with breath on it. */
  const hum = (midi, { at = 0, dur = 0.3, to = 1, gain = 1, breath = 0.5 } = {}) => {
    const freq = 440 * 2 ** ((midi - 69) / 12),
      when = A.now + at;
    A.tone({ freq, glide: to, dur, gain: 0.07 * gain, type: "triangle", attack: dur * 0.25, when });
    A.tone({ freq: freq * 2.005, glide: to, dur: dur * 0.8, gain: 0.018 * gain, attack: dur * 0.3, when });
    A.noise({ dur, freq: freq * 2.4, sweep: to, q: 3, gain: 0.06 * gain * breath, attack: dur * 0.3, when });
  };
  /** Feet on whatever is underfoot: each ground is one or two layers (see GROUND). */
  const feet = (kind, k = 1, rate = 1) => {
    for (const [take, g, up = 1] of GROUND[kind] || PAPER_GROUND) rec(take, g * k, { rate: rate * up });
  };
  /** What a raised weapon is about to do, one figure for each kind of blow (`tell` of the "windup" event). */
  const SIGNS = {
    // a plain blow: one dry tick
    cut() {
      A.drum("hyoshigi", { gain: 0.5, rate: 1.5, when: A.now + 0.05 });
    },
    // two hearts: two heavy strings, one for each
    heavy() {
      [0.04, 0.17].forEach((at) => {
        A.note("shamisen", 57, { when: A.now + at, dur: 0.14, gain: 0.13 });
        A.drum("hyoshigi", { gain: 0.32, rate: 0.6, when: A.now + at });
      });
    },
    // it runs in: quick feet, coming nearer
    dash() {
      [0.03, 0.09, 0.15, 0.21].forEach((at, i) =>
        A.drum("shime", { gain: 0.16 + i * 0.07, rate: 1.3 + i * 0.12, when: A.now + at }),
      );
    },
    // up it goes: a whistle that climbs
    leap() {
      A.tone({ freq: 620, glide: 2.4, dur: 0.24, gain: 0.09, type: "triangle", attack: 0.03, when: A.now + 0.04 });
      A.noise({ dur: 0.24, freq: 1200, sweep: 2.4, q: 3, gain: 0.1, attack: 0.05, when: A.now + 0.04 });
    },
    // something will fly: a string drawn tight, and plucked
    throw() {
      A.note("shamisen", 76, { when: A.now + 0.04, dur: 0.08, gain: 0.16 });
      A.note("shamisen", 83, { when: A.now + 0.13, dur: 0.14, gain: 0.18 });
    },
    // along the ground: a scrape that sinks
    low() {
      A.noise({ dur: 0.26, freq: 2600, sweep: 0.25, q: 2.2, gain: 0.3, attack: 0.02, when: A.now + 0.03 });
      A.note("koto", 69, { when: A.now + 0.03, dur: 0.12, gain: 0.14 });
      A.note("koto", 62, { when: A.now + 0.14, dur: 0.16, gain: 0.16 });
    },
    // a club or a foot comes down: a roll on the big drum's rim that ends in a thud
    slam() {
      for (const at of [0.03, 0.08, 0.13]) A.drum("hyoshigi", { gain: 0.3, rate: 0.72, when: A.now + at });
      A.drum("taikoHand", { gain: 0.6, rate: 0.9, when: A.now + 0.2 });
      A.drum("hyoshigi", { gain: 0.45, rate: 0.55, when: A.now + 0.2 });
    },
  };

  /** One stroke that means it. */
  const oneCut = (rate = 0.85, gain = 0.5) => {
    rec("cut", gain, { rate });
    A.noise({ dur: 0.22, freq: 6200, sweep: 0.25, q: 1.6, gain: 0.09 });
    A.foley("brass_plate", { gain: 0.12, rate: r(1.7, 0.08) });
  };
  const wingsOff = (rate) => {
    rec("wings", 0.4, { rate });
    rec("wings", 0.34, { rate: rate * 1.05, at: 0.32 });
    rec("wings", 0.24, { rate: rate * 1.1, at: 0.62 });
  };
  /** The last heart, moment by moment: "way moment", as the game tells them. */
  const LAST = {
    "drown gulp": () => rec("bubbles", 0.36, { rate: 1.15 }),
    "drown gulp2": () => {
      rec("bubbles", 0.4, { rate: 0.95 });
      rec("splash", 0.14, { rate: 1.2 });
    },
    "drown under": () => {
      rec("plop", 0.42, { rate: 0.5 });
      flurry("bubbles", 3, 0.22, 0.17, { at: 0.18, rate: 0.7 });
    },
    "thorns prick": () => rec("twig", 0.4, { rate: 1.1 }),
    "thorns tear": () => {
      rec("tear", 0.5, { rate: 0.75 });
      flurry("flutter", 3, 0.18, 0.12, { at: 0.2 });
    },
    "ice freeze": () => {
      rec("ice", 0.4, { rate: 0.8 });
      A.note("rin", 88, { dur: 0.9, gain: 0.08 });
    },
    "ice crack": () => rec("ice", 0.4, { rate: 1.3 }),
    "ice shatter": () => {
      rec("shards", 0.5, { rate: 0.95 });
      rec("ice", 0.4, { rate: 0.6 });
    },
    "cut ready": () => A.foley("brass_plate", { gain: 0.1, rate: 1.5 }),
    "cut slash": () => {
      oneCut();
      A.duck(10, 1.6); // (and then nothing at all)
    },
    "cut click": () => {
      rec("sheathe", 0.4);
      A.drum("hyoshigi", { gain: 0.2, rate: 1.3 });
    },
    "cut part": () => {
      rec("slide", 0.4, { rate: 0.8 });
      rec("sheet", 0.3, { rate: 0.8, at: 0.3 });
    },
    "shreds slash": () => oneCut(1.1, 0.4),
    "shreds slash2": () => oneCut(1.25, 0.4),
    "shreds slash3": () => oneCut(0.9, 0.46),
    "shreds part": () => flurry("flutter", 5, 0.24, 0.1, { rate: 1.2 }),
    "batted bat": () => {
      A.foley("wooden_resonator", { gain: 0.5, rate: 0.9 });
      A.drum("taiko", { gain: 0.45 });
      A.tone({ freq: 420, glide: 2.6, dur: 0.6, gain: 0.05, type: "sine" });
    },
    "batted star": () => {
      A.note("rin", 98, { dur: 1, gain: 0.13 });
      A.note("rin", 103, { when: A.now + 0.08, dur: 1, gain: 0.07 });
    },
    "speared pierce": () => {
      rec("cut", 0.4, { rate: 1.2 });
      rec("tear", 0.36, { rate: 1.3, at: 0.02 });
    },
    "speared flick": () => rec("whisk", 0.4, { rate: 0.8 }),
    "arrows hit": () => A.foley("wooden_resonator", { gain: 0.3, rate: 1.7 }),
    "arrows hit2": () => {
      rec("cut", 0.16, { rate: 1.6 });
      A.foley("wooden_resonator", { gain: 0.34, rate: 1.55 });
    },
    "arrows hit3": () => {
      rec("cut", 0.2, { rate: 1.5 });
      A.foley("wooden_resonator", { gain: 0.42, rate: 1.35 });
    },
    "arrows drop": () => rec("sheet", 0.3, { rate: 0.8, at: 0.28 }),
    "pinned hit": () => rec("cut", 0.22, { rate: 1.5 }),
    "pinned pin": () => {
      A.foley("wooden_resonator", { gain: 0.44, rate: 1.3 });
      A.tone({ freq: 190, glide: 0.8, dur: 0.35, gain: 0.05, type: "triangle" }); // (it hums where it stuck)
    },
    "pinned sag": () => rec("sheet", 0.26, { rate: 0.85 }),
    "sliced slash": () => oneCut(1.15, 0.44),
    "sliced part": () => {
      rec("slide", 0.4, { rate: 0.8 });
      rec("sheet", 0.3, { rate: 0.8, at: 0.3 });
    },
    "tossed up": () => {
      A.drum("odaiko", { gain: 0.4 });
      rec("whisk", 0.34, { rate: 1.2, at: 0.05 });
    },
    "tripped sweep": () => {
      rec("whisk", 0.4, { rate: 1 });
      A.foley("wooden_resonator", { gain: 0.24, rate: 1.2 });
    },
    "knocked hit": () => {
      A.foley("wooden_resonator", { gain: 0.44, rate: 0.95 });
      A.drum("taiko", { gain: 0.3, rate: 1.1 });
    },
    ...Object.fromEntries(
      ["tossed", "tripped", "knocked"].flatMap((way) => [
        [`${way} wall`, () => A.foley("wooden_resonator", { gain: 0.36, rate: 0.7 })],
        [`${way} land`, () => rec("crumple", 0.36, { rate: 1.05 })],
        [`${way} still`, () => A.note("rin", 93, { dur: 1, gain: 0.06 })],
      ]),
    ),
    "flat crush": () => {
      A.drum("odaiko", { gain: 0.5 });
      A.drum("taiko", { gain: 0.4 });
      rec("crumple", 0.55, { rate: 0.8 });
    },
    "flat peel": () => {
      rec("page", 0.4, { rate: 1.1 });
      rec("flutter", 0.22, { at: 0.4 });
    },
    "snowball roll": () => {
      rec("crunch", 0.36, { rate: 0.9 });
      flurry("crunch", 5, 0.17, 0.17, { at: 0.15, rate: 0.75 });
    },
    "snowball stop": () => rec("crunch", 0.4, { rate: 0.6 }),
    "unfold beat": () => {
      A.drum("odaiko", { gain: 0.42 });
      rec("crinkle", 0.3);
    },
    "unfold beat2": () => {
      A.drum("odaiko", { gain: 0.48 });
      rec("crinkle", 0.4, { rate: 0.85 });
    },
    "unfold beat3": () => {
      A.drum("odaiko", { gain: 0.56, rate: 0.9 });
      rec("page", 0.44, { rate: 0.8 });
      rec("sheet", 0.3, { rate: 0.7, at: 0.7 });
    },
    "bound cast": () => S.chainCast(),
    "bound wrap": () =>
      [0, 0.07, 0.14].forEach((d) => A.foley("brass_plate", { gain: 0.2, rate: r(1.7, 0.2), when: A.now + d })),
    "bound yank": () => S.yank(),
    "bound drop": () => rec("sheet", 0.4, { rate: 0.8 }),
    "carried grab": () => {
      rec("caw", 0.34, { rate: 0.95 });
      wingsOff(1);
    },
    "melt soak": () => rec("plop", 0.4, { rate: 0.8 }),
    "melt run": () => {
      rec("splash", 0.26, { rate: 0.7 });
      flurry("drip", 5, 0.2, 0.14, { at: 0.2 });
    },
    "eaten snap": () => {
      A.drum("hyoshigi", { gain: 0.5, rate: 0.8 });
      rec("tear", 0.3, { rate: 1.2 });
    },
    "eaten toss": () => rec("whisk", 0.36, { rate: 1.1 }),
    "eaten gulp": () => {
      A.drum("hyoshigi", { gain: 0.34, rate: 0.7 });
      rec("bubbles", 0.4, { rate: 0.7, at: 0.12 });
      A.tone({ freq: 260, glide: 0.5, dur: 0.28, gain: 0.1, type: "sine" });
    },
    "taken grab": () => {
      rec("hoot", 0.4);
      wingsOff(0.7);
    },
    "swept sweep": () => {
      rec("splash", 0.5, { rate: 0.6 });
      rec("splash", 0.3, { rate: 0.8, at: 0.35 });
    },
    "blown blow": () => {
      rec("gust", 0.5);
      flurry("flutter", 5, 0.2, 0.15, { rate: 1.3 });
    },
    "struck stroke": () => rec("scribble", 0.5, { rate: 0.6 }),
    "struck stroke2": () => {
      rec("scribble", 0.55, { rate: 0.5 });
      A.drum("taiko", { gain: 0.3 });
    },
    "blotted blot": () => {
      rec("splash", 0.5, { rate: 0.6 });
      rec("plop", 0.5, { rate: 0.5 });
    },
  };
  /** Into the ground with it. */
  const pound = (gain) => {
    A.drum("odaiko", { gain });
    A.drum("taiko", { gain: gain * 0.8 });
    rec("crumple", gain * 0.8, { rate: 0.85 });
  };
  /** The lights go down: a stroke of the big drum far off, and a breath held. */
  const hushed = () => {
    A.drum("odaiko", { gain: 0.4, rate: 0.8 });
    A.note("rin", 67, { dur: 2.2, gain: 0.13 });
    A.duck(11, 2.2);
  };
  const folded = (rate) => {
    rec("slap", 0.34, { rate });
    rec("crinkle", 0.4, { rate, at: 0.02 });
  };
  /** Kit finishing somebody, moment by moment: "way moment", as the game tells them. */
  const TAKEN = {
    "iai ready": () => A.foley("brass_plate", { gain: 0.08, rate: 1.7 }),
    "iai cut": () => {
      oneCut(0.95, 0.52);
      A.duck(10, 0.9); // (and then nothing at all)
    },
    "iai flick": () => {
      rec("whisk", 0.42, { rate: 1.1 });
      A.drum("hyoshigi", { gain: 0.24, rate: 1.25, when: A.now + 0.07 });
    },
    "sky up": () => {
      rec("whisk", 0.46, { rate: 0.75 });
      A.drum("taiko", { gain: 0.42 });
      A.tone({ freq: 240, glide: 2.4, dur: 0.32, gain: 0.05, type: "sine" });
    },
    "sky turn": () => {
      rec("whisk", 0.4, { rate: 1.15 });
      rec("slap", 0.36);
    },
    "sky down": () => rec("whisk", 0.5, { rate: 0.8 }),
    "sky land": () => pound(0.52),
    "mallet leap": () => rec("sheet", 0.36, { rate: 1.25 }),
    "mallet land": () => pound(0.58),
    "toss grab": () => rec("whisk", 0.4, { rate: 0.85 }),
    "toss heave": () => {
      rec("sheet", 0.42, { rate: 0.8 });
      rec("wings", 0.24, { rate: 1.1 });
    },
    "toss land": () => pound(0.5),
    "push touch": () => {
      rec("pat", 0.5, { rate: 1.1 });
      A.note("koto", 88, { when: A.now + 0.02, dur: 0.4, gain: 0.1 });
    },
    "top whip": () => {
      rec("whisk", 0.5, { rate: 0.9 });
      rec("slap", 0.34);
    },
    "top hum": () => {
      A.tone({ freq: 190, glide: 0.62, dur: 0.95, gain: 0.05, type: "triangle" });
      flurry("whisk", 5, 0.13, 0.2, { rate: 1.3 });
    },
    "top wobble": () => A.foley("wooden_resonator", { gain: 0.24, rate: 1.2 }),
    "crane fold": () => folded(0.9),
    "crane fold2": () => folded(1.05),
    "crane fold3": () => folded(1.25),
    "crane fly": () => {
      rec("page", 0.3, { rate: 1.3 });
      flurry("flutter", 5, 0.12, 0.3, { rate: 1.1 });
      [76, 81, 88].forEach((m, i) => A.note("koto", m, { when: A.now + i * 0.07, dur: 0.6, gain: 0.1 }));
    },
    "moon dark": hushed,
    "moon leap": () => rec("sheet", 0.4, { rate: 0.9 }),
    "moon moon": () => {
      A.note("rin", 91, { dur: 1.6, gain: 0.12 });
      A.note("shakuhachi", 74, { dur: 0.7, gain: 0.14 });
    },
    "moon cut": () => {
      oneCut(0.72, 0.62);
      A.drum("odaiko", { gain: 0.5 });
    },
    "moon flick": () => {
      rec("whisk", 0.44, { rate: 1.05 });
      A.drum("hyoshigi", { gain: 0.34, rate: 1.15, when: A.now + 0.08 });
    },
    "tails dark": hushed,
    "tails tails": () => {
      flurry("whisk", 9, 0.055, 0.3, { rate: 0.8 });
      A.note("shakuhachi", 69, { dur: 0.8, gain: 0.12 });
    },
    "tails lash": () => {
      for (let i = 0; i < 9; i++) rec("slap", 0.3, { rate: 0.85 + i * 0.05, at: i * 0.026 });
      gather("taiko", 7, 0.5, 0.36, { at: 0.08 });
    },
    "tails burst": () => {
      A.drum("odaiko", { gain: 0.55 });
      rec("tear", 0.5, { rate: 0.7 });
      flurry("flutter", 6, 0.2, 0.12, { at: 0.1 });
    },
    "sink dark": hushed,
    "sink ring": () => rec("scribble", 0.44, { rate: 0.8 }),
    "sink open": () => {
      rec("plop", 0.5, { rate: 0.55 });
      rec("bubbles", 0.36, { rate: 0.6, at: 0.2 });
    },
    "sink gulp": () => {
      rec("bubbles", 0.42, { rate: 0.75 });
      A.tone({ freq: 150, glide: 0.5, dur: 0.6, gain: 0.09, type: "sine" });
    },
    "sink close": () => {
      rec("splash", 0.44, { rate: 0.65 });
      rec("plop", 0.5, { rate: 0.45, at: 0.06 });
      A.drum("odaiko", { gain: 0.42 });
    },
  };
  const S = {
    step(kind) {
      const t = A.now;
      if (t - lastStep < 0.08) return;
      lastStep = t;
      feet(kind);
      // it is all paper underneath: now and then the page itself gives a little
      if (kind !== "water" && Math.random() < 0.3) rec("crinkle", 0.1, { rate: 1.15 });
    },
    // someone else's feet: the same ground, duller, and the lacing of their armour knocks with it
    foeStep: ({ kind, weight = 0.4 }) => {
      feet(kind, 0.5 + 0.6 * weight, 0.92 - 0.2 * weight);
      if (weight > 0.3)
        A.foley("wooden_resonator", { gain: 0.05 * weight, rate: r(2.1 - weight, 0.2), when: A.now + 0.03 });
      if (weight > 0.7) A.drum("taikoHand", { gain: 0.2 * weight, rate: r(0.8, 0.08) });
    },
    // a Guardian on the move: long legs through shallow ink, or slow wings that push the air down
    guardianMoves: ({ how }) => {
      if (how === "row") {
        rec("wings", 0.3, { rate: 0.62 });
        A.noise({ dur: 0.32, freq: 380, sweep: 1.8, q: 0.8, gain: 0.16, attack: 0.1 });
        return;
      }
      if (how === "waddle") return rec("foot_snow", 0.4, { rate: 0.95 });
      rec("foot_water", 0.4, { rate: 0.72 });
      rec("plop", 0.2, { rate: 0.6, at: 0.09 });
    },
    // turned round at a run: the paws scrape before they catch
    skid: ({ kind }) => {
      feet(kind, 0.9, 1.15);
      rec("slide", 0.26, { rate: 1.25 });
      if (kind === "snow") rec("crunch", 0.16, { rate: 1.3, at: 0.03 });
    },
    // down a wall of reeds with the claws in: stalk after stalk springs back
    slideReeds: () => {
      rec("leaves", 0.14, { rate: 1.35 });
      if (Math.random() < 0.35) rec("twig", 0.06, { rate: 1.5 });
    },
    // up off the page: the sheet snaps after the feet, and a breath of air
    jump: () => {
      rec("sheet", 0.42, { rate: 1.2 });
      rec("crinkle", 0.2, { rate: 1.3 });
      A.noise({ dur: 0.14, freq: 900 * r(), sweep: 2.6, q: 1.5, gain: 0.12 });
    },
    bigJump: ({ k = 1 }) => {
      rec("flutter", 0.4, { rate: 1.25 });
      rec("sheet", 0.5, { rate: 0.95 });
      A.note("shamisen", 67 + Math.round(k * 7), { dur: 0.2, gain: 0.09 });
    },
    // both feet meet the ground: its own sound over a soft body, and a hard landing creases the paper
    land: ({ v = 10, kind }) => {
      const g = Math.min(1, v / 25);
      A.foley("felt_tap", { gain: 0.06 + g * 0.3, rate: r(0.85, 0.2) });
      feet(kind, 0.8 + g * 0.8, 0.88);
      if (v > 12) rec("crinkle", 0.14 + 0.2 * g, { rate: 0.95, at: 0.012 });
      if (v > 18) rec("pat", 0.4 * g, { rate: 0.85 });
    },
    // wings painted in the air: a wet stroke of the brush, and paper catching the wind
    wings: () => {
      rec("slide", 0.3, { rate: 1.5 });
      rec("wing", 0.4, { at: 0.05, rate: 1.1 });
      A.note("koto", 76, { dur: 0.3, gain: 0.07 });
    },
    // ...and run dry: they crumple
    wingsDry: () => {
      rec("crinkle", 0.36, { rate: 0.8 });
      rec("flutter", 0.24, { rate: 0.8, at: 0.05 });
    },
    // a stroke of the ink tail: it whips through the air and drags wet over the paper, each kind in its own way
    slash: ({ n = 1, move = "over", heavy = false }) => {
      const up = move === "under" || move === "rise",
        long = move === "line" || move === "answer",
        k = long ? 1.25 : up ? 1.12 : move === "blot" ? 0.7 : 1;
      rec("cut", 0.2 + n * 0.03, { rate: k * 1.02 });
      rec("whisk", 0.2 + n * 0.03, { rate: k });
      rec("slide", 0.22 + (long ? 0.12 : 0), { rate: 1.5 * k, at: 0.015 });
      A.noise({ dur: 0.11, freq: 3000 * k * r(0.9, 0.2), sweep: up ? 2.2 : 0.35, q: 1.2, gain: 0.07 });
      if (move === "blot") {
        rec("plop", 0.5, { rate: 0.7, at: 0.1 });
        rec("pat", 0.4, { rate: 0.7, at: 0.1 });
        A.drum("taiko", { gain: 0.2, rate: 1.1, when: A.now + 0.1 });
      } else rec("plop", heavy ? 0.24 : 0.13, { rate: 1.3 + n * 0.12, at: 0.06 });
      if (move === "ring" || move === "wheel") rec("flutter", 0.2, { rate: 1.5 });
      if (heavy) A.note("rin", move === "answer" ? 91 : 88, { dur: 0.3, gain: 0.08 });
    },
    // done for now: a whisk, and the last drops are off the tail
    inkOff: () => {
      rec("cut", 0.12, { rate: 1.5 });
      rec("drip", 0.12, { rate: 1.2, at: 0.07 });
      rec("drip", 0.07, { rate: 1.5, at: 0.13 });
    },
    // a wind bell answers whoever runs past it
    windbell: ({ n = 0 }) => {
      rec("windbell", 0.2, { rate: 0.8 + (n % 3) * 0.12, vary: 0.04 });
      A.note("rin", ladder(A, 91, n % 4), { dur: 0.9, gain: 0.07 });
    },
    // the festival drum answers a blow
    drum: () => {
      A.drum("taiko", { gain: 0.42, rate: r(0.95, 0.06) });
      rec("pat", 0.2, { rate: 0.8 });
    },
    // a bamboo pipe fills, tips and knocks on its stone
    knockBamboo: () => {
      rec("drip", 0.1, { rate: 0.8 });
      rec("foot_wood", 0.2, { rate: 1.1, at: 0.12 });
      A.foley("wooden_resonator", { gain: 0.3, rate: 0.62, when: A.now + 0.12 });
      A.drum("hyoshigi", { gain: 0.7, rate: 0.62, when: A.now + 0.12 });
      A.foley("wooden_resonator", { gain: 0.09, rate: 0.7, when: A.now + 0.34 });
    },
    dash: () => {
      rec("whisk", 0.4, { rate: 1.05 });
      rec("cut", 0.24, { rate: 1.2 });
      rec("flutter", 0.3, { rate: 1.6 });
      rec("slide", 0.3, { rate: 1.7 });
      A.note("koto", 79, { dur: 0.25, gain: 0.1 });
    },
    // both feet push off, and whatever it wears comes up after it
    vault: () => {
      rec("sheet", 0.34, { rate: 0.85 });
      rec("foot_grass", 0.24, { rate: 0.85 });
    },
    dive: () => {
      rec("flutter", 0.32, { rate: 1.45 });
      rec("cut", 0.3, { rate: 0.85, at: 0.03 });
      rec("whisk", 0.22, { rate: 0.8 });
    },
    pogo: () => {
      A.note("shamisen", 79, { dur: 0.15, gain: 0.1 });
      rec("pat", 0.4, { rate: 1.25 });
      rec("crinkle", 0.24, { rate: 1.2 });
    },
    // a beat of the ink wings
    beat: () => {
      rec("wing", 0.5);
      rec("wing", 0.34, { at: 0.11 });
      A.noise({ dur: 0.09, freq: 700, q: 0.9, gain: 0.16, type: "lowpass" });
    },
    // a spring reed lets go: a string's twang, the reeds shaking after it and a whoosh of air
    spring: () => {
      A.note("shamisen", 57, { dur: 0.2, gain: 0.12 });
      A.note("shamisen", 69, { when: A.now + 0.05, dur: 0.25, gain: 0.1 });
      A.foley("reed_release", { gain: 0.2, rate: r(0.8, 0.1) });
      rec("sheet", 0.4, { rate: 0.9 });
      flurry("leaves", 3, 0.07, 0.26, { rate: 1.1 });
      A.foley("felt_tap", { gain: 0.2, rate: r(0.8, 0.1) });
    },
    // Kit grabs a reed wall (dry stalks giving), and kicks off it
    cling: () => {
      rec("leaves", 0.24);
      if (Math.random() < 0.4) rec("twig", 0.1, { rate: 1.2 });
    },
    wallJump: () => {
      rec("leaves", 0.36, { rate: 1.1 });
      rec("sheet", 0.34, { rate: 1.25 });
      A.foley("felt_tap", { gain: 0.16, rate: r(1.5, 0.2) });
      A.note("koto", 79, { dur: 0.15, gain: 0.05 });
    },
    // a lantern struck alight: the wick flares like a match, and a bell rises
    lantern: () => {
      rec("flare", 0.4, { rate: 1.15 });
      [72, 76, 79, 84].forEach((m, i) => A.note("rin", m, { when: A.now + i * 0.06, dur: 0.6, gain: 0.1 }));
    },
    // its gate folds away: card creasing down in a clatter
    gate: () => {
      rec("slide", 0.4, { at: 0.1, rate: 0.75 });
      flurry("crinkle", 4, 0.08, 0.3, { at: 0.14, rate: 0.85 });
      rec("foot_wood", 0.3, { at: 0.3, rate: 0.8 });
      rec("pat", 0.45, { at: 0.46, rate: 0.8 });
    },
    // an ice block shattered by a dash or a stomp: it cracks through, and the shards fall
    iceBreak: ({ warm }) => {
      // (in the hot springs' caves it is honey-coloured stone)
      if (warm) {
        rec("rubble", 0.5, { rate: 1 });
        rec("foot_stone", 0.4, { rate: 0.8 });
        flurry("foot_stone", 4, 0.08, 0.26, { at: 0.14, rate: 1.4 });
        return;
      }
      rec("ice", 0.5, { rate: 0.85 });
      rec("shards", 0.42, { at: 0.02 });
      A.foley("ceramic_knock_000", { gain: 0.2, rate: r(1.7, 0.2) });
      flurry("ice", 3, 0.09, 0.16, { at: 0.18, rate: 1.4 });
      [88, 91, 95].forEach((m, i) => A.note("rin", m, { when: A.now + 0.04 + i * 0.045, dur: 0.25, gain: 0.03 }));
    },
    // a snow bridge: it creaks as it shivers, goes with a crunch and a hush of falling snow, and packs back softly
    shiver: () => rec("crunch", 0.2, { rate: 0.7 }),
    crumble: () => {
      rec("crunch", 0.4, { rate: 0.85 });
      rec("foot_snow", 0.45, { rate: 0.7 });
      flurry("crunch", 3, 0.1, 0.18, { at: 0.1, rate: 1.1 });
    },
    regrow: () => flurry("foot_snow", 3, 0.09, 0.26, { rate: 1.15 }),
    // shinobi: cloth drawn tight, a leap, two light feet
    shinobiCrouch: () => {
      rec("crinkle", 0.3, { rate: 0.8 });
      rec("slide", 0.18, { rate: 1.5, at: 0.08 });
    },
    shinobiLeap: () => {
      rec("flutter", 0.3, { rate: 1.2 });
      rec("sheet", 0.16, { rate: 1.3 });
    },
    shinobiLand: () => {
      rec("pat", 0.26, { rate: 1.1 });
      rec("pat", 0.18, { rate: 1.3, at: 0.05 });
    },
    stompStart: () => {
      rec("whisk", 0.3, { rate: 0.7 });
      A.drum("shime", { gain: 0.14, rate: 0.9 });
      rec("crinkle", 0.24, { rate: 0.9 });
    },
    stomp: () => {
      A.drum("taiko", { gain: 0.45 });
      A.foley("foley_heavy", { gain: 0.36, rate: r(0.85, 0.1) });
      rec("rubble", 0.3, { rate: 0.95 });
      rec("crinkle", 0.3, { rate: 0.75, at: 0.02 });
      A.duck(3, 0.5);
    },
    // the cracked paper gives: one long tear, and the scraps drop
    crack: () => {
      rec("tear", 0.5, { rate: 0.95 });
      A.foley("spindle_strike", { gain: 0.12, rate: 0.7 });
      flurry("crinkle", 3, 0.11, 0.16, { at: 0.25, rate: 1.1 });
    },
    // the ring painted in one go: a quick wet sweep that comes back to where it began
    fan: () => {
      rec("slide", 0.34, { rate: 1.9 });
      rec("cut", 0.16, { rate: 1.6 });
      rec("plop", 0.1, { rate: 1.6, at: 0.05 });
      A.foley("stylus_tap_001", { gain: 0.08, rate: r(1.2, 0.2) }); // (the brush set down)
    },
    parry: ({ chain = 1, arm }) => {
      const k = Math.min(9, chain - 1);
      const m = ladder(A, 84, k);
      A.note("rin", m, { dur: 0.8, gain: 0.22 });
      A.note("koto", m - 12, { dur: 0.6, gain: 0.14 });
      A.foley("brass_plate", { gain: 0.3, rate: r(1.1, 0.1) });
      // their weapon, on wet ink (a Guardian's beak and claws are as hard as steel)
      if (arm && arm !== "sword") knock(arm, 0.5);
      else rec("clash", 0.1, { rate: 1.12 });
      rec("plop", 0.3, { rate: 1.2 });
      rec("sheet", 0.24, { rate: 1.4 });
      A.drum("suzu", { gain: 0.14 });
      A.duck(3, 0.6);
    },
    // three in a row, and the ring stays: a rising shimmer
    counterReady: () => {
      [79, 84, 88, 91].forEach((m, i) => A.note("rin", m, { when: A.now + 0.12 + i * 0.05, dur: 0.7, gain: 0.1 }));
      flurry("crinkle", 4, 0.05, 0.14, { at: 0.05, rate: 1.4 });
    },
    // the ring thrown: a wet flick, a whirl of air, a bright bell
    counter: () => {
      rec("plop", 0.4, { rate: 1.2 });
      rec("cut", 0.4, { rate: 0.9, at: 0.03 });
      rec("flutter", 0.24, { rate: 1.8, at: 0.05 });
      A.note("rin", 91, { dur: 0.6, gain: 0.16 });
      A.note("koto", 79, { dur: 0.5, gain: 0.12 });
    },
    // it dries before it is thrown (or a hit shakes it loose): two soft falling notes
    counterLost: () => {
      rec("slide", 0.16, { rate: 0.8 });
      A.note("koto", 76, { dur: 0.3, gain: 0.1 });
      A.note("koto", 71, { when: A.now + 0.09, dur: 0.4, gain: 0.08 });
    },
    // a parry just behind the blow: one dull, low string
    parryLate: () => {
      A.note("koto", 59, { dur: 0.25, gain: 0.16 });
      A.note("shamisen", 71, { dur: 0.12, gain: 0.08 });
    },
    // the hero settles down to rest: the paper folds in on itself, softly
    settle: () => {
      rec("slide", 0.22, { rate: 0.75 });
      rec("crinkle", 0.14, { rate: 0.8, at: 0.2 });
      rec("pat", 0.24, { rate: 0.8, at: 0.3 });
    },
    // into the page: a sheet slid under another
    slip: () => {
      rec("slide", 0.5, { rate: 1.15 });
      A.noise({ dur: 0.26, freq: 1400, sweep: 0.35, q: 0.8, gain: 0.1, type: "bandpass" });
    },
    // brushing through grass, flowers or reeds (crisper for frosted ones)
    rustle: ({ k = 0.6, snow = false }) => {
      rec("leaves", 0.14 + 0.16 * k, { rate: snow ? 1.25 : 0.95, vary: 0.3 });
      if (snow) rec("crunch", 0.05 + 0.06 * k, { rate: 1.3, at: 0.03 });
    },
    // violet ink went straight through a slip: a page sighing past and two soft high notes, a quiet "well read"
    slipPast: () => {
      rec("slide", 0.2, { rate: 0.9 });
      A.note("koto", 88, { dur: 0.5, gain: 0.08 });
      A.note("rin", 95, { when: A.now + 0.07, dur: 0.6, gain: 0.06 });
    },
    // a blow to Kit: the paper tears a little
    hurt: () => {
      rec("tear", 0.42, { rate: 1.35 });
      rec("crinkle", 0.4, { rate: 0.85 });
      A.note("shamisen", 50, { dur: 0.35, gain: 0.16 });
      A.duck(4, 0.7);
    },
    // ...and the last one goes through the whole sheet (what comes after it is `lastFall`)
    die: () => {
      rec("tear", 0.5, { rate: 0.95 });
      [67, 64, 60, 55].forEach((m, i) => A.note("koto", m, { when: A.now + 0.1 + i * 0.08, dur: 0.5, gain: 0.12 }));
      A.duck(8, 1.5);
    },
    // what took the last heart finishes it (game/lastFall.js): each moment of each end
    lastFall: ({ way, at }) => LAST[`${way} ${at}`]?.(),
    // ...and what Kit does about them (game/takes.js)
    take: ({ way, at }) => TAKEN[`${way} ${at}`]?.(),
    // a guard drops for good: the weapon's point strikes the ground, and one bowl is struck and left to ring
    bare: () => {
      A.foley("brass_plate", { gain: 0.24, rate: r(1.25, 0.06) });
      A.drum("taiko", { gain: 0.36, rate: 0.85, when: A.now + 0.1 });
      A.note("rin", 79, { when: A.now + 0.06, dur: 1.8, gain: 0.2 });
      A.note("rin", 86, { when: A.now + 0.2, dur: 1.4, gain: 0.1 });
      A.duck(6, 0.9);
    },
    // the moment has gone by
    bareOver: () => {
      rec("slide", 0.3, { rate: 1.2 });
      A.foley("brass_plate", { gain: 0.1, rate: 1.7 });
    },
    // smoothed out and folded again
    respawn: () => {
      rec("slide", 0.3, { rate: 0.9 });
      flurry("crinkle", 3, 0.08, 0.24, { at: 0.12, rate: 1.15 });
      [60, 64, 67, 72].forEach((m, i) => A.note("koto", m, { when: A.now + i * 0.05, dur: 0.5, gain: 0.1 }));
    },
    // into the ink: a thick splash, and it closes over
    pit: () => {
      rec("splash", 0.5, { rate: 0.75 });
      rec("bubbles", 0.34, { rate: 0.8, at: 0.22 });
      A.tone({ freq: 320, glide: 0.35, dur: 0.3, gain: 0.08, type: "sine" });
    },
    glimmer: ({ n = 1 }) => A.note("rin", ladder(A, 84, (n - 1) % 7), { dur: 0.5, gain: 0.14 }),
    // the last glimmer on the page: a bright little run up the scale
    allGlimmers: () => {
      [84, 86, 88, 91, 93, 96].forEach((m, i) =>
        A.note(i % 2 ? "koto" : "rin", m, { when: A.now + 0.12 + i * 0.05, dur: 0.7, gain: 0.1 }),
      );
    },
    // a lost page flutters back into the book
    lostPage: () => {
      rec("flutter", 0.3, { rate: 1.3 });
      rec("leaf", 0.4, { at: 0.3 });
      [72, 76, 79, 84, 88].forEach((m, i) => A.note("koto", m, { when: A.now + i * 0.06, dur: 0.8, gain: 0.13 }));
      A.note("rin", 96, { when: A.now + 0.32, dur: 1, gain: 0.1 });
      A.duck(5, 1.5);
    },
    // a page mark: its corner is folded down, its little lantern lit and the place written in
    mark: () => {
      rec("crinkle", 0.3, { rate: 1.1 });
      rec("flare", 0.16, { rate: 1.4, at: 0.05 });
      rec("scribble", 0.12, { at: 0.35, rate: 1.2 });
      A.foley("wooden_resonator", { gain: 0.18, rate: r(1.1, 0.1) });
      [64, 67, 72].forEach((m) => A.note("koto", m, { dur: 0.7, gain: 0.12 }));
      A.drum("suzu", { gain: 0.12 });
    },
    // the finish lantern catches, and the page is ready to turn
    finish: () => {
      rec("flare", 0.4);
      rec("page", 0.3, { at: 0.7, rate: 0.95 });
      [60, 64, 67, 72, 76, 79, 84].forEach((m, i) =>
        A.note(i % 2 && i > 2 ? "rin" : "koto", m, { when: A.now + i * 0.07, dur: 0.6, gain: 0.14 }),
      );
      A.note("shakuhachi", 79, { when: A.now + 0.55, dur: 1.1, gain: 0.08 });
      A.duck(8, 2.5);
    },
    // the tells, the same for a foe or a Guardian, so they can be learned by ear: gold (parry it) rings a bright
    // bell, violet (get out of the way) is a low string and a conch growling up from under it
    glint: ({ kind = "gold", long = false }) => {
      if (kind === "gold") {
        A.note("rin", 91, { dur: 0.4, gain: 0.12 });
        A.drum("suzu", { gain: 0.09, rate: 1.2 });
      } else {
        A.note("shamisen", 45, { dur: 0.3, gain: 0.16 });
        A.drum("horagai", { gain: 0.24, rate: long ? 1 : 1.35, dur: long ? 0.75 : 0.5 });
      }
    },
    // a fighter's: the colour first (a bell to parry, a horn to get away), then what kind of blow it is, always the same
    // little figure whoever strikes it. All of it is said within 0.3 s, and high enough for a phone's speaker.
    windup: ({ kind, tell }) => {
      const sign = SIGNS[tell];
      if (!sign) return S.glint({ kind: kind === "gold" ? "gold" : "violet", long: true });
      if (kind === "gold") A.note("rin", 91, { dur: 0.25, gain: 0.1 });
      else A.drum("horagai", { gain: 0.2, rate: 1.35, dur: 0.3 });
      sign();
    },
    // a folded Guardian shakes itself open again: a big sheet uncrumpling and a low horn, the fight is back on
    // a broad brush across the whole page, wet at first and dry at the end
    brush: () => {
      rec("scribble", 0.34, { rate: 0.55 });
      rec("sheet", 0.2, { rate: 0.7, at: 0.05 });
      A.noise({ dur: 0.42, freq: 1500, sweep: 0.45, q: 0.8, gain: 0.1, type: "bandpass", attack: 0.12 });
      rec("page", 0.16, { rate: 0.8, at: 0.42 });
    },
    // a painted thing shakes itself out of its scroll
    scrollWake: () => {
      flurry("flutter", 4, 0.16, 0.08, { rate: 1.1 });
      rec("plop", 0.16, { rate: 1.3, at: 0.08 });
      [64, 69, 76].forEach((m, i) => A.note("koto", m, { when: A.now + 0.05 + i * 0.09, dur: 0.8, gain: 0.1 }));
    },
    // the paper over a hollow stirs as if something behind it breathed: one dry leaf, hardly there
    denStirs: () => rec("leaf", 0.09, { rate: 0.8 }),
    // ...and rolls up over Kit, strip after strip, with two notes held back for what lies there
    denOpen: () => {
      flurry("flutter", 5, 0.2, 0.07, { rate: 0.85 });
      rec("crumple", 0.18, { rate: 1.2 });
      rec("page", 0.2, { at: 0.3, rate: 0.8 });
      [57, 64, 71].forEach((m, i) => A.note("koto", m, { when: A.now + 0.3 + i * 0.16, dur: 1.2, gain: 0.09 }));
    },
    unfold: () => {
      rec("crumple", 0.5, { rate: 0.75 });
      rec("flutter", 0.3, { rate: 0.8, at: 0.25 });
      A.drum("horagai", { when: A.now + 0.1, gain: 0.16, rate: 0.9, dur: 0.9 });
    },
    // the last heart: a soft, low heartbeat under everything
    heartbeat: () => {
      // (a hand on the skin of a small drum: a phone can play that, and not the thump under it)
      A.drum("taikoHand", { gain: 0.3, rate: 1.1 });
      A.drum("taikoHand", { when: A.now + 0.17, gain: 0.19, rate: 1 });
    },
    // the wings open: paper catching the air (the glide itself holds a quiet wind, see watch)
    glide: () => {
      rec("flutter", 0.3, { rate: 0.95 });
      A.noise({ dur: 0.35, freq: 700, sweep: 1.8, q: 0.8, gain: 0.1, type: "bandpass", attack: 0.12 });
    },
    // the leap is gathered in full: a bright little ping
    chargeFull: () => A.note("koto", 84, { dur: 0.3, gain: 0.08 }),
    spit: ({ kind, big, shard, arrow, crescent, stone, star }) => {
      if (arrow) {
        // the string lets go, and the arrow is off
        A.foley("reed_release", { gain: 0.3, rate: r(1.3, 0.1) });
        rec("cut", 0.3, { rate: kind === "gold" ? 1.4 : 1.1 });
        if (kind === "gold") A.note("rin", 91, { dur: 0.2, gain: 0.05 });
        return;
      }
      if (crescent) {
        // drawn, swung and gone: the cut itself is what flies
        rec("cut", 0.4, { rate: 0.8 });
        A.note("rin", 88, { dur: 0.35, gain: 0.07 });
        return;
      }
      if (stone) {
        A.drum("taiko", { gain: 0.26, rate: 1.1 });
        rec("crumple", 0.3, { rate: 0.7 });
        A.note("rin", 86, { dur: 0.2, gain: 0.05 });
        return;
      }
      if (star) {
        // thin steel, flicked out of the hand and spinning
        rec("cut", 0.26, { rate: 1.9 });
        A.foley("brass_plate", { gain: 0.08, rate: r(2.3, 0.08) });
        A.note("rin", 91, { dur: 0.2, gain: 0.05 });
        return;
      }
      if (shard) rec("ice", 0.3, { rate: 1.3 });
      else rec("plop", big ? 0.5 : 0.42, { rate: big ? 0.8 : 1.1 });
      A.tone({ freq: big ? 300 : 420, glide: 0.45, dur: 0.14, gain: 0.05, type: "sine" });
      if (kind === "gold") A.note("rin", 91, { dur: 0.2, gain: 0.05 });
    },
    crowCaw: () => rec("caw", 0.24, { vary: 0.2 }),
    swoop: () => {
      rec("wings", 0.36, { rate: 1.1 });
      rec("cut", 0.24, { rate: 0.8, at: 0.05 });
      A.note("rin", 93, { dur: 0.2, gain: 0.1 });
    },
    // a roller goes under the snow, shivers there, and is out again
    rollerDig: () => {
      rec("foot_snow", 0.44, { rate: 1.1 });
      rec("crunch", 0.3, { rate: 1.2, at: 0.1 });
    },
    rollerLit: () => {
      rec("foot_snow", 0.3, { rate: 1.5 });
      A.note("shamisen", 55, { dur: 0.3, gain: 0.14 });
    },
    rollerBurst: () => {
      rec("crunch", 0.46, { rate: 0.75 });
      A.foley("clay_thump", { gain: 0.32, rate: r(0.8, 0.1) });
      rec("foot_snow", 0.36, { rate: 0.7, at: 0.05 });
    },
    archerSpring: () => {
      rec("sheet", 0.32, { rate: 1.25 });
      rec("foot_grass", 0.24, { rate: 1.2 });
    },
    icicleStick: () => {
      rec("ice", 0.36, { rate: 0.85 });
      A.foley("ceramic_knock_000", { gain: 0.22, rate: r(1.1, 0.15) });
    },
    iceShard: () => {
      rec("ice", 0.44, { rate: 1.35 });
      A.note("rin", 95, { dur: 0.25, gain: 0.08 });
    },
    // ---- the crows (see src/game/crow.js)
    crowTakeoff: () => {
      flurry("wing", 4, 0.07, 0.3, { rate: 1 });
      rec("caw", 0.2, { rate: 1.1, at: 0.05 });
    },
    crowFlit: () => flurry("wing", 2, 0.06, 0.26, { rate: 1.3 }),
    crowRoll: () => {
      rec("wings", 0.3, { rate: 1.4 });
      rec("sheet", 0.14, { rate: 1.5 });
    },
    crowBank: () => rec("wings", 0.22, { rate: 0.9 }),
    // (the same bell as everybody's: gold can be parried)
    crowGlint: () => S.glint({ kind: "gold" }),
    // (a bluff has no bell in it: whoever listens knows)
    crowBluff: () => rec("wings", 0.32, { rate: 1.25 }),
    crowRuffle: () => {
      flurry("wing", 5, 0.09, 0.24, { rate: 0.85 });
      A.note("rin", 86, { dur: 0.3, gain: 0.08 });
    },
    crowFan: () => {
      flurry("cut", 3, 0.03, 0.22, { rate: 1.3 });
      A.note("rin", 91, { dur: 0.2, gain: 0.07 });
    },
    crowCall: ({ n = 1 }) => rec("caw", 0.3 + n * 0.04, { rate: 0.78 + n * 0.04 }),
    flock: () => {
      flurry("wing", 7, 0.06, 0.22, { rate: 1.1 });
      rec("caw", 0.12, { rate: 1.3, at: 0.12 });
    },
    birdBurst: () => flurry("wing", 3, 0.04, 0.3, { rate: 1.35 }),
    crowWild: () => rec("caw", 0.34, { rate: 0.7 }),
    crowFall: () => flurry("wing", 4, 0.05, 0.28, { rate: 1.15 }),
    crowLand: () => {
      A.foley("clay_thump", { gain: 0.3, rate: r(1.15, 0.1) });
      rec("wings", 0.24, { rate: 1.2, at: 0.05 });
    },
    crowStall: () => rec("caw", 0.24, { rate: 1.45 }),
    crowUp: () => {
      rec("wings", 0.42, { rate: 0.95 });
      rec("caw", 0.18, { rate: 1.2, at: 0.08 });
    },
    crowSplash: () => {
      rec("splash", 0.42, { rate: 0.85 });
      rec("plop", 0.3, { rate: 0.7, at: 0.08 });
    },
    // off it goes with something that shines
    snatch: () => {
      rec("caw", 0.26, { rate: 1.3 });
      [86, 81, 74].forEach((m, i) => A.note("rin", m, { when: A.now + i * 0.07, dur: 0.25, gain: 0.08 }));
    },
    lootDrop: () => A.note("rin", 86, { dur: 0.35, gain: 0.09 }),
    // a creature throws itself at Kit: paper ripping through the air (the big ones with a thump off the ground)
    lunge: ({ big, who, arm }) => {
      if (who === "heron" || who === "owl") {
        rec("wing", 0.4, { rate: 0.7 });
        rec(who === "heron" ? "splash" : "foot_snow", 0.3, { rate: 0.85 });
      } else swing(arm, big ? 1.1 : 0.8);
      rec("cut", big ? 0.4 : 0.28, { rate: big ? 0.65 : 0.95 });
      rec("sheet", 0.24, { rate: big ? 0.8 : 1.2 });
      if (big) A.drum("tumba", { gain: 0.24, rate: 0.7 });
    },
    // a warden rises: a slow gong under crumpling paper
    wardenWake: () => {
      A.drum("gong", { gain: 0.2, rate: 0.8 });
      rec("crumple", 0.4, { rate: 0.6 });
      gather("taiko", 7, 0.9, 0.3, { at: 0.2 });
      A.drum("hyoshigi", { when: A.now + 1.2, gain: 0.6 });
    },
    // out of an opening with a heave: cloth, a stamp, and a knock of armour
    breakOut: () => {
      rec("sheet", 0.34, { rate: 0.75 });
      A.foley("wooden_resonator", { gain: 0.2, rate: r(0.75, 0.05) });
      A.drum("tumba", { gain: 0.2, rate: 0.9 });
    },
    // a second wind: a drawn breath and two hard strokes
    fury: () => {
      rec("tear", 0.26, { rate: 0.7 });
      A.drum("taiko", { gain: 0.3, rate: 1.2 });
      A.drum("taiko", { when: A.now + 0.14, gain: 0.36, rate: 0.9 });
    },
    // a quick step: one foot scuffs, the cloth snaps after it
    dart: () => {
      rec("foot_grass", 0.3, { rate: 1.25 });
      rec("sheet", 0.16, { rate: 1.5 });
    },
    // the hollow's drum: a knock on the rim to warn, then the stroke that turns the planks, high for red and low for gold
    drumSoon: () => A.drum("hyoshigi", { gain: 0.5 }),
    drumTurn: ({ turn }) => {
      A.drum("taiko", { gain: 0.3, rate: turn === "p" ? 1.2 : 0.85 });
    },
    // nobody is left: far off, the ink lets go of the gate
    gateOpen: () => {
      rec("crumple", 0.26, { rate: 0.5, at: 0.1 });
      A.drum("odaiko", { when: A.now + 0.1, gain: 0.36 });
      [69, 74, 78, 81].forEach((m, i) => A.note("rin", m, { when: A.now + 0.3 + i * 0.11, dur: 1.3, gain: 0.08 }));
    },
    // a vent lets go: steam through a slit in the paper
    ventBlow: () => {
      rec("sheet", 0.14, { rate: 0.6 });
      rec("slide", 0.1, { rate: 0.6, at: 0.05 });
    },
    bloom: () => rec("ice", 0.12, { rate: 1.6 }),
    // a duel ground: two strokes as it shuts, one for each wave, three when it is settled
    ringShut: () => {
      A.drum("odaiko", { gain: 0.5 });
      A.drum("odaiko", { when: A.now + 0.24, gain: 0.42 });
      rec("crumple", 0.3, { rate: 0.6 });
      gather("hyoshigi", 7, 0.8, 0.55, { at: 0.4 });
    },
    foeRise: () => {
      rec("flutter", 0.24, { rate: 0.8 });
      rec("sheet", 0.14, { rate: 0.8, at: 0.06 });
    },
    wave: ({ n = 1 }) => {
      A.drum("taiko", { gain: n > 1 ? 0.4 : 0.2, rate: 0.9 });
      A.drum("shime", { gain: n > 1 ? 0.2 : 0.1, rate: 0.8 });
    },
    ringWon: () => {
      [0, 0.16, 0.44].forEach((at, i) => A.drum("taiko", { when: A.now + at, gain: 0.34, rate: 1 + i * 0.12 }));
      [74, 81, 86].forEach((m, i) => A.note("rin", m, { when: A.now + 0.44 + i * 0.07, dur: 1, gain: 0.07 }));
    },
    drumBeat: ({ kind }) => {
      A.drum("taiko", { gain: 0.4, rate: kind === "gold" ? 1.35 : 0.7 });
      A.drum("shime", { gain: 0.24, rate: kind === "gold" ? 1.4 : 0.75 });
      if (kind === "gold") A.note("rin", 91, { dur: 0.2, gain: 0.05 });
    },
    // iron on a chain: flung out, swept round, and caught
    chainCast: () => {
      rec("cut", 0.3, { rate: 0.8 });
      [0, 0.05, 0.1].forEach((d, i) =>
        A.foley("brass_plate", { gain: 0.09, rate: r(1.9 + i * 0.2, 0.1), when: A.now + d }),
      );
    },
    chainSweep: () => {
      rec("cut", 0.4, { rate: 0.55 });
      A.foley("brass_plate", { gain: 0.12, rate: r(1.2, 0.08) });
      A.drum("tumba", { gain: 0.18, rate: 0.7 });
    },
    yank: () => {
      A.foley("brass_plate", { gain: 0.26, rate: r(1.5, 0.05) });
      rec("sheet", 0.3, { rate: 0.9, at: 0.05 });
      A.drum("taiko", { when: A.now + 0.16, gain: 0.3 });
    },
    // the old general throws its sword away
    wardenSwap: () => {
      A.foley("brass_plate", { gain: 0.24, rate: 0.9 });
      A.drum("gong", { when: A.now + 0.12, gain: 0.2, rate: 1 });
      [0.45, 0.53, 0.61].forEach((d, i) =>
        A.foley("brass_plate", { gain: 0.12, rate: r(1.7 + i * 0.15, 0.08), when: A.now + d }),
      );
    },
    rainMark: () => rec("cut", 0.24, { rate: 1.5 }),
    // its mask cracks a little further with every parry, then gives
    guard: ({ n = 1 }) => {
      A.foley("ceramic_knock_000", { gain: 0.24, rate: r(0.9 + n * 0.15, 0.05) });
      rec("crinkle", 0.24, { rate: 1.1 });
    },
    guardBreak: () => {
      rec("shards", 0.36, { rate: 0.8 });
      rec("tear", 0.4, { rate: 0.8 });
      A.drum("taiko", { gain: 0.4 });
      [67, 74, 79].forEach((m, i) => A.note("koto", m, { when: A.now + 0.06 + i * 0.06, dur: 0.7, gain: 0.12 }));
      A.duck(4, 0.8);
    },
    // the ink curtain runs off the way
    curtain: () => {
      rec("splash", 0.3, { rate: 0.7, at: 0.1 });
      flurry("plop", 4, 0.09, 0.2, { at: 0.12, rate: 0.9 });
      [67, 71, 74, 79].forEach((m, i) => A.note("rin", m, { when: A.now + 0.25 + i * 0.07, dur: 0.8, gain: 0.09 }));
    },
    // a torn heart is folded whole again
    mend: () => {
      rec("crinkle", 0.2, { rate: 1.2 });
      [76, 81, 88].forEach((m, i) => A.note("koto", m, { when: A.now + 0.1 + i * 0.08, dur: 0.6, gain: 0.13 }));
    },
    bossRage: () => {
      rec("tear", 0.45, { rate: 0.5 });
      A.drum("gong", { gain: 0.25, rate: 0.7 });
      gather("taiko", 6, 0.8, 0.3, { at: 0.1, rate: 0.9 });
    },
    icicleShake: ({ warm }) => flurry(warm ? "foot_stone" : "ice", 3, 0.1, 0.26, { rate: 1.6 }),
    shatter: ({ warm }) => {
      if (warm) {
        rec("rubble", 0.44, { rate: 1.2 });
        flurry("foot_stone", 3, 0.06, 0.3, { at: 0.04, rate: 1.5 });
        return;
      }
      rec("shards", 0.46, { rate: 1.1 });
      rec("ice", 0.3, { rate: 1.1 });
      [96, 100, 103].forEach((m, i) => A.note("rin", m, { when: A.now + i * 0.03, dur: 0.3, gain: 0.05 }));
    },
    icicleGrow: ({ warm }) => {
      if (warm) return rec("foot_stone", 0.14, { rate: 0.9 });
      rec("ice", 0.16, { rate: 0.75 });
      rec("drip", 0.12, { rate: 1.4, at: 0.16 });
    },
    rollerThrow: () => {
      rec("sheet", 0.26, { rate: 0.85 });
      rec("foot_snow", 0.3, { rate: 1.15 });
    },
    // a snowball held against a blow, and one brought down on the ground with both hands
    ballBurst: () => {
      rec("crunch", 0.34, { rate: 1.15 });
      rec("foot_snow", 0.36, { rate: 1 });
      A.foley("felt_tap", { gain: 0.24, rate: r(0.8, 0.12) });
    },
    ballSlam: () => {
      rec("crunch", 0.44, { rate: 0.8 });
      rec("foot_snow", 0.4, { rate: 0.7, at: 0.04 });
      A.foley("clay_thump", { gain: 0.34, rate: r(0.75, 0.1) });
    },
    splat: () => {
      rec("plop", 0.4, { rate: 0.75 });
      rec("splash", 0.2, { rate: 1.3 });
    },
    // a blow lands: each kind of foe has its own body (ink plops, frost crunches, a crow's feathers burst, ice
    // cracks, a puff thumps softly) over the crinkle of paper; a Counter-fold dart hits hardest
    hitFoe: ({ chain = 0, kind, how }) => {
      const m = 67 + HIRA[Math.min(6, chain)];
      switch (kind) {
        case "crow":
          flurry("wing", 3, 0.05, 0.36, { rate: 1.2 });
          rec("caw", 0.2, { rate: 1.35 });
          A.note("shamisen", m + 5, { dur: 0.2, gain: 0.12 });
          break;
        case "icicle":
          rec("ice", 0.5, { rate: 1.1 });
          A.foley("ceramic_knock_000", { gain: 0.2, rate: r(1.5, 0.2) });
          A.note("rin", m + 12, { dur: 0.25, gain: 0.07 });
          break;
        case "roller":
          rec("foot_snow", 0.5, { rate: 0.85 });
          A.foley("felt_tap", { gain: 0.28, rate: r(0.7, 0.15) });
          A.note("shamisen", m - 5, { dur: 0.25, gain: 0.09 });
          break;
        case "shield":
          rec("crunch", 0.42, { rate: 0.95 });
          A.foley("clay_thump", { gain: 0.22, rate: r(0.85, 0.15) });
          A.note("shamisen", m, { dur: 0.25, gain: 0.09 });
          break;
        default:
          A.foley("clay_thump", { gain: 0.32, rate: r(kind === "archer" || kind === "archerV" ? 1.05 : 0.9, 0.2) });
          rec("plop", 0.36, { rate: 0.9 });
          A.note("shamisen", m, { dur: 0.25, gain: 0.1 });
      }
      // the blow's own crack on top, a different take each time so a flurry of hits never sounds stamped
      A.foley("slap", { gain: kind === "icicle" ? 0.06 : 0.12, rate: r(kind === "roller" ? 0.8 : 1, 0.2) });
      rec("crinkle", 0.24, { rate: 1.05 });
      if (how === "counter") {
        A.drum("taikoHand", { gain: 0.4 });
        A.note("rin", 91, { dur: 0.4, gain: 0.12 });
      }
    },
    // the paper creature inside the ink shakes itself off: a flutter and a chirp, or a couple of soft hops
    freed: ({ how }) => {
      const m = ladder(A, 84, Math.floor(r(1, 0.5) * 2));
      if (how === "bloom") {
        rec("leaves", 0.3, { rate: 1.3, at: 0.3 });
        [0, 1, 2].forEach((i) =>
          A.note("koto", ladder(A, 76, i), { when: A.now + 0.35 + i * 0.07, dur: 0.6, gain: 0.08 }),
        );
        return;
      }
      if (how === "fly") {
        rec("wings", 0.24, { rate: 1.45, at: 0.45 });
        rec("bird", 0.16, { rate: 1.3, at: 0.4 });
      } else {
        for (let i = 0; i < 3; i++) rec("foot_paper", 0.26, { rate: 1.5, at: 0.6 + i * 0.42 });
        A.note("koto", m, { when: A.now + 0.4, dur: 0.2, gain: 0.1 });
      }
    },
    // a roadside lantern catches: a breath of flame and one note of the song's chord
    lamp: () => {
      rec("flare", 0.2, { rate: 1.35 });
      A.note("rin", ladder(A, 76, Math.floor(r(1, 1) * 2)), { when: A.now + 0.05, dur: 0.9, gain: 0.09 });
      A.note("koto", ladder(A, 64, 0), { when: A.now + 0.02, dur: 0.9, gain: 0.09 });
    },
    // ---------- the page's own things, struck or brushed by ----------
    // cut stalks and petals
    snip: ({ snow = false }) => {
      rec("scissors", 0.16, { rate: 1.3 });
      rec(snow ? "crunch" : "leaves", snow ? 0.12 : 0.2, { rate: 1.2 });
    },
    // a cattail bursts into down
    down: () => {
      rec("pat", 0.3, { rate: 1.1 });
      A.noise({ dur: 0.35, freq: 2400, sweep: 0.5, q: 0.6, gain: 0.05, type: "bandpass" });
    },
    // a tree or a bush lets its leaves go
    leaves: ({ snow = false }) => {
      rec("twig", 0.14, { rate: 0.9 });
      flurry("leaves", 3, 0.11, 0.24, { rate: 0.95 });
      if (snow) rec("foot_snow", 0.2, { rate: 0.8, at: 0.1 });
    },
    chink: () => rec("foot_stone", 0.42, { rate: 1.5 }),
    // flames lean over as Kit runs by, and flare when they are struck
    flame: ({ k = 0.4 }) => {
      rec("flare", 0.1 + 0.24 * k, { rate: 1.5 - 0.3 * k });
      if (k > 0.6) rec("twig", 0.16, { rate: 1.3, at: 0.05 });
    },
    // a paper lantern knocked on its string: hollow, and its ribs rattle
    paperLamp: () => {
      rec("foot_paper", 0.36, { rate: 0.8 });
      flurry("crinkle", 3, 0.06, 0.14, { at: 0.03, rate: 1.5 });
      A.foley("reed_release", { gain: 0.07, rate: r(1.5, 0.2) });
    },
    // candles: a soft lump of wax, and the flames duck
    wax: () => {
      rec("pat", 0.3, { rate: 1.35 });
      A.foley("felt_tap", { gain: 0.16, rate: r(1.7, 0.2) });
      rec("flare", 0.14, { rate: 1.7, at: 0.03 });
    },
    // a pail of water: the staves knock, and it slops over
    pail: () => {
      rec("foot_wood", 0.34, { rate: 0.95 });
      A.foley("wooden_resonator", { gain: 0.14, rate: r(1, 0.1) });
      rec("foot_water", 0.34, { rate: 1.1, at: 0.05 });
      rec("drip", 0.12, { rate: 1.2, at: 0.3 });
    },
    // a full cask of rice wine: round and deep, and it goes on a moment inside
    cask: () => {
      rec("foot_wood", 0.36, { rate: 0.72 });
      A.drum("taikoHand", { gain: 0.36, rate: r(1, 0.06) });
      rec("bubbles", 0.12, { rate: 1.2, at: 0.08 });
    },
    // a cane of bamboo: hollow, with a note in it, and the drops off its end
    cane: () => {
      A.drum("tumba", { gain: 0.2, rate: r(1.7, 0.15) });
      A.foley("wooden_resonator", { gain: 0.2, rate: r(1.7, 0.15) });
      rec("drip", 0.12, { rate: 1.1, at: 0.14 });
    },
    // a stall: a post, the cloth of its roof, and the small things on its board
    stall: () => {
      rec("foot_wood", 0.32, { rate: 1.1 });
      rec("sheet", 0.2, { rate: 1.1, at: 0.04 });
      flurry("foot_stone", 3, 0.06, 0.14, { at: 0.08, rate: 1.9 });
    },
    // --- the creature that knows one word (the last page): a voice too shy for it ---
    hushHum: ({ n = 0 }) => hum(ladder(A, 74, [0, 2, 1, 3, 2, 0][n % 6]), { dur: 0.5, to: 0.985 }),
    hushHello: () => {
      hum(ladder(A, 74, 0), { dur: 0.22 });
      hum(ladder(A, 74, 1), { at: 0.24, dur: 0.42, to: 1.09, gain: 1.1 });
    },
    hushGasp: () => {
      A.noise({ dur: 0.2, freq: 1300, sweep: 2, q: 2, gain: 0.14, attack: 0.12 });
      hum(83, { at: 0.12, dur: 0.16, to: 1.14, breath: 1 });
      rec("crinkle", 0.14, { rate: 1.5, at: 0.1 });
    },
    hushSigh: () => {
      hum(ladder(A, 76, 0), { dur: 0.9, to: 0.72, breath: 1.4 });
      A.noise({ dur: 1, freq: 1500, sweep: 0.5, q: 1.4, gain: 0.05, attack: 0.3, when: A.now + 0.25 });
    },
    // --- the last page (its voice is above) ---
    hushWake: ({ again }) => {
      S.hushGasp();
      rec("splash", 0.3, { rate: 0.6 });
      if (!again) A.drum("horagai", { gain: 0.16, rate: 0.7, dur: 1.2, when: A.now + 0.2 });
    },
    hushSink: () => rec("plop", 0.34, { rate: 0.6 }),
    hushRise: () => {
      rec("splash", 0.24, { rate: 0.75 });
      rec("plop", 0.2, { rate: 0.85, at: 0.06 });
    },
    hushSwat: () => {
      rec("flutter", 0.34, { rate: 0.7 });
      rec("sheet", 0.2, { rate: 1.2 });
    },
    hushSlam: () => {
      A.drum("taiko", { gain: 0.42, rate: 0.75 });
      rec("splash", 0.34, { rate: 0.7 });
    },
    hushDrop: () => rec("plop", 0.3, { rate: r(0.95, 0.15) }),
    // its one word: a cry, and all the paper round it shivers
    hushCry: () => {
      hum(ladder(A, 74, 3), { dur: 0.8, to: 0.8, breath: 1.6, gain: 1.6 });
      A.noise({ dur: 0.7, freq: 2400, sweep: 0.4, q: 0.9, gain: 0.16, type: "bandpass", attack: 0.06 });
      flurry("flutter", 4, 0.16, 0.08, { rate: 0.8 });
    },
    hushLetters: ({ n = 3 }) => flurry("tear", n, 0.16, 0.09, { rate: 1.5 }),
    // a letter comes home, and it has a word for it
    hushWord: () => {
      rec("page", 0.16, { rate: 1.4 });
      A.note("koto", ladder(A, 76, 2), { dur: 0.5, gain: 0.08 });
    },
    // a page read to its end: it is turned, and the Hush hums a little of what it heard
    hushPage: ({ n = 1 }) => {
      rec("page", 0.3, { rate: 1 });
      A.note("koto", ladder(A, 69, n % 5), { when: A.now + 0.05, dur: 1, gain: 0.12 });
      S.hushHum({ n });
    },
    hushCalm: ({ act = 0 }) => (act === 1 ? S.hushSigh() : S.hushHello()),
    hushLost: () => rec("flutter", 0.22, { rate: 1.3 }),
    hushStruck: () => {
      S.hushGasp();
      rec("plop", 0.24, { rate: 0.7 });
    },
    hushShy: () => S.hushGasp(),
    hushHeld: () => {
      S.hushSigh();
      [0, 1, 2, 3, 4].forEach((k) =>
        A.note("koto", ladder(A, 69, k), { when: A.now + 0.5 + k * 0.28, dur: 2, gain: 0.11 }),
      );
      A.note("rin", 81, { when: A.now + 2, dur: 3, gain: 0.1 });
    },
    // a post of wood
    knock: () => {
      rec("foot_wood", 0.42, { rate: 1.15 });
      A.foley("wooden_resonator", { gain: 0.16, rate: r(1.35, 0.15) });
    },
    // a paper screen torn by a blow: a short rip, and its lattice taps
    tearScreen: ({ k = 0.5 }) => {
      rec("tear", 0.22 + 0.2 * k, { rate: 1.45 - 0.25 * k });
      if (k > 0.25) A.foley("wooden_resonator", { gain: 0.05 + 0.06 * k, rate: r(1.9, 0.2) });
    },
    // ...cut clean in two by the draw cut, and the upper half comes down
    sliceScreen: () => {
      rec("cut", 0.4, { rate: 1.2 });
      rec("tear", 0.2, { rate: 1.8, at: 0.03 });
    },
    screenFalls: () => {
      rec("foot_wood", 0.42, { rate: 0.75 });
      A.foley("wooden_resonator", { gain: 0.14, rate: r(0.9, 0.1) });
      rec("sheet", 0.2, { rate: 0.8 });
    },
    // the tiles jump on their boards and clack back down, outward from the blow
    tiles: ({ k = 1 }) => {
      const n = 3 + Math.round(k * 5);
      flurry("foot_stone", Math.ceil(n / 2), 0.09, 0.1 + 0.07 * Math.min(1.4, k), { at: 0.03, rate: 1.6 });
      for (let i = 0; i < n; i++)
        A.foley("ceramic_knock_000", {
          gain: (0.09 + 0.07 * Math.min(1.4, k)) * (1 - (0.7 * i) / n),
          rate: r(1.15, 0.5),
          when: A.now + 0.02 + i * 0.045 + Math.random() * 0.025,
        });
    },
    tileSlips: () => rec("foot_stone", 0.24, { rate: 0.8 }),
    tileBreaks: () => {
      rec("shards", 0.12, { rate: 0.8 });
      A.foley("ceramic_knock_000", { gain: 0.07, rate: r(0.8, 0.1) });
    },
    // a nightingale floor: the nails chirp under the boards as they give
    nightingale: ({ n = 0 }) => {
      const f = [2350, 2790, 2480, 3130][n % 4] * r(0.98, 0.04);
      A.tone({ freq: f, glide: 1.22, dur: 0.07, gain: 0.02, type: "sine" });
      A.tone({ freq: f * 1.16, glide: 0.8, dur: 0.1, gain: 0.016, type: "sine", when: A.now + 0.075 });
      rec("foot_wood", 0.1, { rate: 1.6 });
    },
    // a cave mushroom (soft) or a crystal (bright): the next note of the music's chord
    ring: ({ n = 0, glass = false }) => {
      A.note(glass ? "rin" : "koto", ladder(A, glass ? 84 : 67, n), { dur: 0.9, gain: glass ? 0.13 : 0.14 });
    },
    // a small bird, close by
    birdsong: () => rec("bird", 0.3, { rate: 1.12, vary: 0.14 }),
    birdsOff: () => rec("wings", 0.24, { rate: 1.6 }),
    // a frog or a hare is off: three quick light bounds
    bolt: ({ snow }) => {
      for (let i = 0; i < 3; i++) rec(snow ? "foot_snow" : "foot_grass", 0.16 - i * 0.04, { rate: 1.7, at: i * 0.17 });
    },
    // a small animal speaks: two or three syllables of its own sort, out of the chord
    chatter: ({ who, n = 2 }) => {
      const [voice, base, dur, gap] = CHATS[who] || CHATS.mouse;
      for (let i = 0; i < n; i++)
        A.note(voice, ladder(A, base, [0, 2, 1, 3][(i + n) % 4]), { when: A.now + i * gap, dur, gain: 0.08 });
    },
    // a fighter says something over its shoulder: a short dry grunt, lower for the big ones, and never like a tell
    taunt: ({ who }) => {
      const f = { oni: 95, guardian: 85, warden: 120, shield: 130, footman: 210, crow: 330 }[who] || 160;
      // (a rough voice, not a round one: a phone has nothing to play a round low note with)
      A.tone({ freq: f * r(1, 0.08), glide: 0.8, dur: 0.1, gain: 0.05, type: "sawtooth" });
      A.tone({ freq: f * 1.15, glide: 0.65, dur: 0.15, gain: 0.045, type: "sawtooth", when: A.now + 0.12 });
      // the mouth it comes out of, opening and closing: what a phone's speaker has of a big one's voice
      const mouth = 520 + f * 1.6;
      A.noise({ dur: 0.1, freq: mouth, q: 5, gain: 0.3, sweep: 1.4 });
      A.noise({ dur: 0.16, freq: mouth * 1.5, q: 5, gain: 0.34, sweep: 0.55, when: A.now + 0.12 });
    },
    // shaking the ink out of its folds
    shakeDry: () => {
      flurry("crinkle", 4, 0.09, 0.26, { rate: 1.3 });
      rec("drip", 0.2, { rate: 1.2, at: 0.15 });
    },
    // the snow that lay on Kit slides off
    shed: () => rec("foot_snow", 0.36, { rate: 0.85 }),
    // bouncing from head to head: up the chord a step a time
    chain: ({ n = 2 }) => {
      [0, 1].forEach((i) =>
        A.note(i ? "rin" : "shamisen", ladder(A, 67, Math.min(8, n + i)), {
          when: A.now + i * 0.05,
          dur: 0.35,
          gain: 0.14,
        }),
      );
      if (n > 2) A.drum("suzu", { gain: 0.08 });
    },
    // a creature comes apart into scraps, on three rising notes
    foeDown: ({ kind, arm }) => {
      // (whatever flies out of a hand is heard where it lands: weaponDown. A shade's knives go down with it)
      if (kind === "shade") drop(arm, 0.26);
      const run = [72, 76, 79];
      if (kind === "icicle") {
        rec("shards", 0.36, { rate: 1.25 });
        run.forEach((m, i) => A.note("rin", m + 12, { when: A.now + 0.04 + i * 0.05, dur: 0.35, gain: 0.07 }));
        return;
      }
      if (kind === "crow") {
        rec("wings", 0.4, { rate: 1.2 });
        run.forEach((m, i) => A.note("koto", m, { when: A.now + 0.06 + i * 0.05, dur: 0.4, gain: 0.1 }));
        return;
      }
      if (kind === "shield") rec("crunch", 0.36, { rate: 0.85 });
      else if (kind === "roller") rec("foot_snow", 0.4, { rate: 0.75 });
      else {
        // the cut, and a drum far off counts it
        rec("splash", 0.3, { rate: 0.9 });
        rec("blade", 0.14, { rate: 0.9 });
        A.drum("taiko", { gain: 0.16, rate: 1.15, when: A.now + 0.05 });
      }
      flurry("crinkle", 3, 0.06, 0.24, { at: 0.03, rate: 1.1 });
      run.forEach((m, i) => A.note("koto", m, { when: A.now + 0.04 + i * 0.05, dur: 0.4, gain: 0.1 }));
    },
    // a body comes down on its back; into a pool; or into the next one's knees
    bodyLand: ({ kind }) => {
      A.foley("clay_thump", { gain: 0.24, rate: r(kind === "warden" ? 0.65 : 0.9, 0.08) });
      rec("crinkle", 0.26, { rate: 0.85, at: 0.02 });
    },
    bodySplash: () => {
      rec("splash", 0.42, { rate: 0.85 });
      rec("plop", 0.3, { rate: 0.7, at: 0.08 });
    },
    bowled: () => {
      A.foley("clay_thump", { gain: 0.32, rate: r(1.05, 0.08) });
      A.foley("wooden_resonator", { gain: 0.14, rate: r(1.2, 0.1), when: A.now + 0.03 });
      rec("crinkle", 0.24, { rate: 1.2, at: 0.05 });
    },
    // what flew out of its hand comes down: each by its own sound, a blade with its point in the ground
    weaponDown: ({ arm = "wood", blade }) => {
      drop(arm, 0, 1.8);
      if (blade) A.foley("clay_thump", { gain: 0.1, rate: 1.6 });
    },
    hitBoss: ({ how, folded, glance }) => {
      if (glance) {
        // a blade skating off frozen feathers: thin and bright, no weight behind it
        rec("ice", 0.34, { rate: 1.4 });
        A.note("rin", 91, { dur: 0.2, gain: 0.06 });
        return;
      }
      if (how === "counter") {
        // the Counter-fold strikes home (the longest hitstop in the game): a deep drum, a ringing anvil, a big
        // crease, and the music dips under it
        A.drum("taiko", { gain: 0.55 });
        A.drum("anvil", { gain: 0.2 });
        A.foley("clay_thump", { gain: 0.3, rate: 0.7 });
        rec("crumple", 0.4, { rate: 1.1 });
        A.note("rin", 96, { when: A.now + 0.04, dur: 0.7, gain: 0.1 });
        A.duck(5, 0.8);
        return;
      }
      A.drum(folded ? "anvil" : "taikoHand", { gain: folded ? 0.2 : 0.35 });
      A.foley("clay_thump", { gain: 0.3, rate: r(0.75, 0.15) });
      A.foley("slap", { gain: 0.12, rate: r(0.8, 0.15) });
      rec("crinkle", 0.36, { rate: 0.8 });
      if (how === "reflect") A.note("shamisen", 62, { dur: 0.4, gain: 0.14 });
    },
    // a gold crease pressed into a Guardian: a thumbnail run along a fold
    crease: ({ n = 1 }) => {
      rec("slide", 0.36, { rate: 1.3 });
      rec("crinkle", 0.36, { rate: 0.9, at: 0.05 });
      A.note("koto", 55 + HIRA[n], { dur: 0.9, gain: 0.18 });
      A.drum("anvil", { gain: 0.12 });
    },
    foldOver: () => {
      A.drum("gong", { gain: 0.3 });
      A.drum("horagai", { gain: 0.2, rate: 1.1 });
      A.drum("odaiko", { gain: 0.4 });
      rec("crumple", 0.6, { rate: 0.7 });
      rec("sheet", 0.4, { rate: 0.6, at: 0.1 });
      A.duck(6, 1.4);
    },
    bossStart: () => {
      // the arena's gate of reeds (or ice) springs shut behind you
      flurry("twig", 3, 0.06, 0.34, { rate: 0.85 });
      rec("leaves", 0.36, { rate: 0.8 });
      A.foley("reed_release", { gain: 0.24, rate: r(0.9, 0.1) });
      // ...and the play opens: wooden clappers and a big drum, faster and faster
      gather("hyoshigi", 9, 1.15, 0.6);
      gather("taiko", 9, 1.15, 0.24, { rate: 0.95 });
      A.drum("odaiko", { when: A.now + 1.2, gain: 0.5 });
    },
    bossFight: () => {
      A.drum("odaiko", { gain: 0.45 });
      A.drum("hyoshigi", { gain: 0.6 });
    },
    bossPhase: ({ boss }) => {
      if (boss === "heron") rec("caw", 0.4, { rate: 0.5, vary: 0.04, at: 0.1 });
      else if (boss === "owl") rec("hoot", 0.4, { rate: 0.8, vary: 0.04, at: 0.1 });
      rec("tear", 0.5, { rate: 0.6 });
      A.drum("gong", { gain: 0.35 });
      A.drum("horagai", { when: A.now + 0.15, gain: 0.24 });
      gather("taiko", 8, 1.2, 0.3, { at: 0.3 });
      A.duck(8, 2);
    },
    // the Guardian is freed: the boss song drops right back so the run rings clear over its paper opening out
    bossDown: () => {
      A.drum("gong", { gain: 0.4 });
      rec("crumple", 0.4, { rate: 0.7, at: 0.1 });
      rec("wings", 0.3, { rate: 0.8, at: 0.9 });
      [60, 64, 67, 72, 76, 79, 84, 88].forEach((m, i) =>
        A.note(i % 2 ? "koto" : "rin", m, { when: A.now + 0.4 + i * 0.09, dur: 1.2, gain: 0.13 }),
      );
      A.note("shakuhachi", 79, { when: A.now + 1.3, dur: 1.2, gain: 0.1 });
      A.duck(12, 2.5);
    },
    // ink rain gathering: its first drops, closer and closer
    rain: () => {
      flurry("drip", 5, 0.16, 0.2, { rate: 1 });
      flurry("drip", 6, 0.08, 0.16, { at: 0.75, rate: 1.2 });
    },
    bossLand: ({ snow }) => {
      A.drum("taiko", { gain: 0.42 });
      if (snow) {
        rec("foot_snow", 0.6, { rate: 0.6 });
        rec("crunch", 0.34, { rate: 0.7, at: 0.03 });
      } else rec("splash", 0.46, { rate: 0.7 });
      rec("crinkle", 0.24, { rate: 0.7 });
    },
    feathers: () => {
      rec("wings", 0.3, { rate: 1.15 });
      flurry("sheet", 3, 0.05, 0.18, { rate: 1.5 });
    },
    // the ridge's wind sets in: one soft gust with loose paper in it
    breeze: () => {
      rec("gust", 0.3, { rate: 0.75 });
      rec("flutter", 0.12, { rate: 0.7, at: 0.2 });
    },
    // the fight is over: it breathes out
    windBack: () => {
      rec("gust", 0.34, { rate: 0.9 });
      rec("flutter", 0.14, { rate: 0.9, at: 0.12 });
    },
    gustSlow: () => {
      rec("gust", 0.4, { rate: 0.8 });
      rec("flutter", 0.16, { rate: 0.7, at: 0.15 });
    },
    gustFast: () => {
      rec("gust", 0.5, { rate: 1.1 });
      rec("flutter", 0.28, { rate: 1.1, at: 0.1 });
    },
    // the Frost Owl: its own call, sharpened by a thin screech over it
    owlScreech: () => {
      rec("hoot", 0.4, { rate: 1.45, vary: 0.08 });
      A.chirp({
        steps: [
          [0, 1500],
          [0.15, 1100],
          [0.4, 800],
        ],
        dur: 0.45,
        gain: 0.025,
        type: "sawtooth",
        filter: 3200,
        wobble: 0.05,
        wobbleHz: 30,
      });
    },
    // the menu: a pencil touched to paper for a press, a softer, lower tick as focus moves or a tally counts
    ui: ({ press = false, back = false, on }) => {
      if (on !== undefined) {
        // a box ticked, or rubbed out again
        rec(on ? "pencil" : "slide", on ? 0.24 : 0.16, { rate: on ? 1.3 : 1.7 });
        A.foley(on ? "tick" : "tick_low", { gain: 0.24, rate: on ? 1.15 : 0.85 });
        return;
      }
      if (back) {
        // back a leaf: the corner lifts and falls to
        rec("leaf", 0.3, { rate: 1.15, vary: 0.08 });
        A.foley("tick_low", { gain: 0.3, rate: 0.8 });
        return;
      }
      if (press) {
        rec("foot_paper", 0.4, { rate: 1.3, vary: 0.08 });
        A.foley("tick", { gain: 0.2, rate: r(0.97, 0.06) });
      } else {
        rec("pencil", 0.1, { rate: 1.5 });
        A.foley("tick_low", { gain: 0.3, rate: r(0.95, 0.1) });
      }
    },
    // a sheet of paper is laid over the game, and taken off again
    pauseOn: () => {
      rec("page", 0.32, { rate: 0.85, vary: 0.06 });
      rec("pat", 0.22, { rate: 0.7, at: 0.24 });
      A.note("rin", 76, { when: A.now + 0.22, dur: 0.9, gain: 0.05 });
    },
    pauseOff: () => {
      rec("page", 0.3, { rate: 1.3, vary: 0.06 });
      A.drum("hyoshigi", { gain: 0.4, rate: 1.1, when: A.now + 0.12 });
    },
    // a page of the book turns over and settles on the pile
    page: () => {
      rec("page", 0.5, { vary: 0.1 });
      rec("pat", 0.16, { rate: 0.75, at: 0.42 });
    },
    // the grade stamped onto the page: the book jumps under it
    stamp: () => {
      rec("book_shut", 0.6, { vary: 0.08 });
      A.foley("felt_tap", { gain: 0.3, rate: 0.75 });
      rec("crinkle", 0.14, { at: 0.03 });
    },
    // the page builds itself (render/unfold.js): the book opens and a brush runs off to both sides; behind it the paper
    // stands up leaf by leaf, thinning out as the wave leaves the screen, and the plants rustle as they find their feet
    build: ({ snow = false }) => {
      rec("book_open", 0.32, { vary: 0.08 });
      rec("slide", 0.2, { rate: 0.95, pan: -0.25 });
      rec("slide", 0.16, { rate: 0.8, at: 0.07, pan: 0.35 });
      const N = 11;
      for (let i = 0; i < N; i++) {
        const k = i / (N - 1);
        const at = 0.3 + 1.2 * k + Math.random() * 0.05;
        const pan = (i % 2 ? 1 : -1) * (0.1 + 0.6 * k);
        const name = i % 4 === 3 ? "foot_wood" : i % 2 ? "crinkle" : "leaf";
        rec(name, (name === "leaf" ? 0.3 : 0.2) * (1 - 0.6 * k), { at, pan, rate: 0.95 + 0.3 * k, vary: 0.24 });
      }
      rec(snow ? "crunch" : "leaves", 0.12, { at: 0.95, rate: 0.9 });
    },
    restore: () => {
      [60, 67, 72, 76, 79, 84, 88, 91].forEach((m, i) =>
        A.note(i % 2 ? "rin" : "koto", m, { when: A.now + i * 0.14, dur: 1.5, gain: 0.12 }),
      );
      A.note("shakuhachi", 76, { when: A.now + 1.1, dur: 1.2, gain: 0.08 });
    },
    // --- the inkfolk ---
    // Kit's fan glances off a raised blade: a hard, dry knock with no ring to it
    // (blow after blow it climbs a little: whoever goes on hammering hears that it leads nowhere)
    clash: ({ arm = "sword", n = 0, at }) => {
      const up = 1 + 0.05 * Math.min(n, 5);
      knock(arm);
      A.foley("ceramic_knock_000", { gain: 0.26, rate: r(1.5, 0.12) * up * (at === "low" ? 0.9 : 1) });
      rec("sheet", 0.3, { rate: 1.3 });
      A.foley("clay_thump", { gain: 0.2, rate: r(1.2, 0.1) });
    },
    // a blow that finds nobody there: only the air is cut
    missed: ({ smoke }) => rec("sheet", 0.16, { rate: smoke ? 0.7 : 1.7, vary: 0.12 }),
    // Kit's own blow parried: the parry's knock turned round, low and falling
    foeParry: ({ arm }) => {
      rec("clash", arm === "wood" || arm === "staff" ? 0.12 : 0.34, { rate: 0.8 });
      if (arm && arm !== "sword") knock(arm, 0.7);
      A.foley("brass_plate", { gain: 0.2, rate: r(0.8, 0.06) });
      A.foley("ceramic_knock_000", { gain: 0.3, rate: 0.75 });
      rec("cut", 0.3, { rate: 0.7 });
      [62, 56].forEach((m, i) => A.note("koto", m, { when: A.now + 0.05 + i * 0.1, dur: 0.4, gain: 0.13 }));
      A.duck(3, 0.4);
    },
    stunned: () => {
      rec("crumple", 0.3, { rate: 0.8, at: 0.04 });
      flurry("flutter", 3, 0.11, 0.16, { at: 0.1, rate: 1.2 });
    },
    slashFoe: ({ low, arm }) => {
      const heft = { club: 0.62, staff: 0.85, shield: 0.8, knife: 1.35, spear: 1.15 }[arm] || 1;
      rec("whisk", 0.34, { rate: (low ? 0.7 : 0.9) * heft });
      if (arm !== "wood" && arm !== "club") rec("cut", 0.18, { rate: (low ? 0.75 : 0.95) * heft });
      swing(arm);
      rec("slide", 0.2, { rate: low ? 1 : 1.4 });
    },
    // it has seen Kit: the blade comes out
    duelSpot: ({ who, arm }) => {
      if (who === "oni") {
        // it doesn't draw anything: it growls
        A.tone({ freq: 92, glide: 0.7, dur: 0.6, gain: 0.1, type: "sawtooth", attack: 0.12 });
        A.noise({ dur: 0.6, freq: 760, sweep: 0.6, q: 3, gain: 0.62, attack: 0.12 });
        A.drum("taikoHand", { gain: 0.4, rate: 0.7, when: A.now + 0.5 });
        return;
      }
      if (who === "shade") {
        // a breath out of nowhere, and one thin edge
        A.noise({ dur: 0.7, freq: 2600, sweep: 0.45, q: 1.8, gain: 0.14, attack: 0.35 });
        rec("blade", 0.12, { rate: 1.5, at: 0.55 });
        return;
      }
      if (who === "master" || who === "still") A.drum("hyoshigi", { gain: 0.6, rate: 0.95, when: A.now + 0.3 });
      if (arm && arm !== "sword") {
        rec("sheet", 0.2, { rate: 1.1 });
        knock(arm, 0.4, 0.12);
        return;
      }
      rec("slide", 0.2, { rate: 0.8 });
      rec("draw", 0.13, { rate: 0.95, at: 0.05 });
      A.foley("ceramic_knock_000", { gain: 0.1, rate: 1.8, when: A.now + 0.14 });
    },
    duelHop: () => {
      rec("pat", 0.24, { rate: 0.9 });
      rec("crinkle", 0.14, { rate: 1.2 });
    },
    guardDown: () => {
      rec("tear", 0.28, { rate: 1.1 });
      A.foley("wooden_resonator", { gain: 0.16, rate: r(0.9, 0.08) });
    },
    // --- 16.0: the great stroke, the bells and what else is new along the way ---
    // the tail goes up and a drop swells on it; once it is full, one small clear note
    drawStance: () => {
      rec("slide", 0.12, { rate: 0.9 });
      rec("drip", 0.12, { rate: 0.7, at: 0.09 });
    },
    drawReady: () => {
      A.note("rin", ladder(A, 91, 0), { dur: 0.35, gain: 0.09 });
      A.drum("suzu", { gain: 0.05, rate: 1.4 });
    },
    // one line across the page, and nothing for a moment
    drawCut: () => {
      rec("cut", 0.5, { rate: 0.85 });
      rec("slide", 0.4, { rate: 1.3 });
      rec("splash", 0.2, { rate: 1.2, at: 0.05 });
      A.noise({ dur: 0.22, freq: 6200, sweep: 0.25, q: 1.6, gain: 0.1 });
      A.foley("brass_plate", { gain: 0.12, rate: r(1.7, 0.08) });
      A.duck(4, 0.5);
    },
    cutShot: () => {
      rec("cut", 0.3, { rate: 1.4 });
      rec("plop", 0.2, { rate: 1.5, at: 0.03 });
    },
    // the straw stands a moment longer, then slides off its foot
    strawCut: () => {
      rec("tear", 0.34, { rate: 1.3 });
      rec("slide", 0.3, { rate: 0.7, at: 0.14 });
      flurry("leaves", 4, 0.08, 0.34, { at: 0.2, rate: 0.75 });
      rec("pat", 0.4, { rate: 0.65, at: 0.55 });
    },
    soak: () => {
      rec("plop", 0.3, { rate: 0.7 });
      A.tone({ freq: 140, glide: 2.4, dur: 0.4, gain: 0.05, type: "triangle" });
      A.note("koto", ladder(A, 64, 0), { when: A.now + 0.06, dur: 0.5, gain: 0.09 });
    },
    inkWave: () => {
      rec("cut", 0.42, { rate: 0.7 });
      rec("splash", 0.3, { rate: 1.3, at: 0.02 });
      A.noise({ dur: 0.35, freq: 900, sweep: 0.3, q: 1, gain: 0.12, type: "bandpass" });
    },
    // a temple bell: the beam knocks, the bronze opens low and hums on for as long as the paint holds
    bell: () => {
      A.foley("wooden_resonator", { gain: 0.3, rate: 0.7 });
      A.drum("gong", { gain: 0.34, rate: 1.5 });
      A.tone({ freq: 146, glide: 0.995, dur: 3, gain: 0.07, type: "sine" });
      A.tone({ freq: 294, glide: 0.998, dur: 1.8, gain: 0.035, type: "sine" });
      A.note("koto", ladder(A, 55, 0), { dur: 1.4, gain: 0.12 });
      [0, 1, 2, 3].forEach((n) => rec("scribble", 0.1, { at: 0.1 + n * 0.09, rate: 0.7 + n * 0.1 }));
    },
    bellFades: () => {
      A.tone({ freq: 294, glide: 0.9, dur: 0.6, gain: 0.05, type: "sine" });
      flurry("crinkle", 4, 0.12, 0.16, { rate: 1.5 });
    },
    ferry: () => {
      rec("foot_wood", 0.32, { rate: 0.7 });
      rec("splash", 0.2, { rate: 0.6, at: 0.1 });
    },
    // two claps before the shrine, its lamp catches, and a slow answer
    shrine: () => {
      A.foley("slap", { gain: 0.2, rate: 1 });
      A.foley("slap", { gain: 0.2, rate: 1.04, when: A.now + 0.32 });
      rec("flare", 0.36, { at: 0.6 });
      [57, 64, 69, 72, 76, 81].forEach((m, i) =>
        A.note(i % 2 ? "rin" : "koto", m, { when: A.now + 0.7 + i * 0.13, dur: 1.4, gain: 0.13 }),
      );
      A.duck(8, 2.4);
    },
    // a paper charm comes off its cord: a small bell, a rustle, and two hands put together
    charm: () => {
      rec("crinkle", 0.3, { rate: 1.2 });
      A.drum("suzu", { gain: 0.24 });
      A.foley("slap", { gain: 0.14, rate: 1.1, when: A.now + 0.28 });
      [62, 69, 74, 77, 81, 86].forEach((m, i) =>
        A.note(i % 2 ? "rin" : "koto", m, { when: A.now + 0.4 + i * 0.11, dur: 1.2, gain: 0.12 }),
      );
    },
    charmOn: () => {
      rec("crinkle", 0.18, { rate: 1.4 });
      A.drum("suzu", { gain: 0.1 });
    },
    // it stirs at Kit's side: one touch of a bell
    charmWake: () => {
      A.note("rin", 88, { dur: 0.5, gain: 0.14 });
      A.drum("suzu", { gain: 0.09, rate: 1.3 });
    },
    // the parry comes back from the other side of the valley, twice, each time from further off
    charmEcho: () => {
      [0.09, 0.24].forEach((at, i) => {
        A.note("rin", 76 - i * 5, { when: A.now + at, dur: 0.7, gain: 0.12 - i * 0.05 });
        A.drum("taiko", { when: A.now + at, gain: 0.16 - i * 0.07, rate: 1.5 });
      });
    },
    // under the pond something stops
    shadowStops: () => rec("bubbles", 0.4, { rate: 0.6 }),
    tide: () => {
      rec("bubbles", 0.5, { rate: 0.5 });
      A.noise({ dur: 1.9, freq: 140, sweep: 3, q: 0.8, gain: 0.26, type: "lowpass", attack: 1.4 });
      rec("splash", 0.6, { rate: 0.5, at: 1.65 });
      A.drum("taiko", { when: A.now + 1.7, gain: 0.4 });
    },
    eyes: () => {
      A.note("shamisen", 45, { dur: 0.3, gain: 0.12 });
      rec("wing", 0.2, { rate: 0.7 });
    },
    // the Guardians' late acts. The Heron off the water, over and down again
    heronLeap: () => {
      rec("caw", 0.24, { rate: 0.58, vary: 0.06 });
      rec("splash", 0.4, { rate: 0.85 });
      flurry("wing", 3, 0.17, 0.32, { at: 0.06, rate: 0.75 });
    },
    // something heavy came down, and it runs away from there along the ground
    surge: ({ snow }) => {
      if (snow) flurry("ice", 4, 0.07, 0.2, { rate: 1.3 });
      else rec("splash", 0.34, { rate: 1.25, at: 0.05 });
      A.noise({ dur: 0.7, freq: 420, sweep: 0.4, q: 0.7, gain: 0.14, type: "lowpass" });
    },
    // a wet brush over paper, a little higher with each stroke
    inkWrite: ({ n = 0 }) => {
      rec("slide", 0.34, { rate: 0.9 + n * 0.14, vary: 0.04 });
      A.note("koto", 57 + n * 3, { dur: 0.4, gain: 0.08 });
    },
    // ...and the paper gives along it
    inkCut: ({ kind }) => {
      rec("cut", 0.5, { rate: kind === "gold" ? 1.05 : 0.8 });
      rec("tear", 0.36, { rate: 1.2, at: 0.02 });
      if (kind === "gold") rec("blade", 0.2, { rate: 1.1 });
    },
    featherRing: () => {
      flurry("sheet", 6, 0.06, 0.2, { rate: 1.6 });
      A.note("rin", 76, { dur: 0.6, gain: 0.07 });
    },
    // the feather that is next
    featherLit: ({ kind }) => S.glint({ kind: kind === "violet" ? "violet" : "gold" }),
    // both feet in the snow, and it squares up
    owlStands: () => {
      A.drum("taiko", { gain: 0.34, rate: 0.9 });
      A.drum("taiko", { when: A.now + 0.18, gain: 0.26, rate: 1.05 });
      rec("hoot", 0.24, { rate: 0.8, at: 0.1 });
    },
    wingCut: ({ wing = 1 }) => {
      rec("wing", 0.42, { rate: wing > 0 ? 1.25 : 1.1 });
      rec("cut", 0.26, { rate: 1.2 });
    },
    wingSlam: () => {
      A.drum("taiko", { gain: 0.44, rate: 0.8 });
      rec("wings", 0.36, { rate: 0.8 });
      rec("foot_snow", 0.5, { rate: 0.6 });
    },
    // the great acts. The light is drunk out of the sky, lower and lower
    lightGone: () => {
      rec("caw", 0.3, { rate: 0.42, vary: 0.04 });
      [81, 76, 72, 69, 64, 57].forEach((m, i) =>
        A.note("rin", m, { when: A.now + i * 0.17, dur: 0.9, gain: 0.12 - i * 0.012 }),
      );
      A.drum("gong", { when: A.now + 1.15, gain: 0.3, rate: 0.7 });
    },
    lampsRise: () => {
      flurry("foot_wood", 3, 0.16, 0.3, { rate: 0.85 });
      rec("splash", 0.24, { rate: 0.9 });
    },
    // the eye in the dark, just before it strikes
    eyeOpens: ({ kind }) => S.glint({ kind: kind === "gold" ? "gold" : "violet" }),
    lightCaught: () => {
      rec("flare", 0.26, { rate: 1.4 });
      [76, 81, 88].forEach((m, i) => A.note("rin", m, { when: A.now + 0.05 + i * 0.06, dur: 0.7, gain: 0.13 }));
    },
    lightLost: () => {
      [81, 74, 69].forEach((m, i) => A.note("koto", m, { when: A.now + i * 0.07, dur: 0.35, gain: 0.1 }));
      rec("crinkle", 0.2, { rate: 0.8 });
    },
    lampCold: () => {
      rec("foot_wood", 0.5, { rate: 1.3 });
      A.drum("hyoshigi", { gain: 0.22, rate: 0.8 });
    },
    // each lantern a step higher
    lampLit: ({ n = 1 }) => {
      rec("flare", 0.4, { rate: 0.95 + n * 0.08 });
      [57, 64, 69, 76].forEach((m, i) =>
        A.note("koto", m + (n - 1) * 3, { when: A.now + i * 0.05, dur: 0.8, gain: 0.13 }),
      );
    },
    lampOut: () => {
      A.noise({ dur: 0.4, freq: 1600, sweep: 0.3, q: 0.8, gain: 0.14, type: "bandpass" });
      A.note("koto", 64, { dur: 0.5, gain: 0.1 });
      A.note("koto", 52, { dur: 0.5, gain: 0.08 });
    },
    lightBack: () => {
      A.drum("gong", { gain: 0.34, rate: 1.25 });
      A.drum("taiko", { gain: 0.42, rate: 0.85 });
      rec("caw", 0.4, { rate: 0.75, at: 0.08 });
      [69, 76, 81, 88, 93].forEach((m, i) => A.note("rin", m, { when: A.now + 0.04 + i * 0.05, dur: 1.4, gain: 0.14 }));
    },
    lightDrifts: () =>
      [64, 69, 76].forEach((m, i) => A.note("rin", m, { when: A.now + i * 0.2, dur: 0.9, gain: 0.12 })),
    // three long beats of the wings, and the wind answers
    stormCall: () => {
      rec("hoot", 0.4, { rate: 0.62 });
      [0.25, 0.75, 1.25, 1.65].forEach((at, i) => {
        rec("wings", 0.3 + i * 0.05, { rate: 0.7 + i * 0.05, at });
        A.drum("taiko", { when: A.now + at, gain: 0.24 + i * 0.05, rate: 0.85 });
      });
    },
    stormRise: () => {
      A.noise({ dur: 1.8, freq: 220, sweep: 3.4, q: 0.7, gain: 0.26, type: "lowpass", attack: 0.8 });
      A.noise({ dur: 1.8, freq: 700, sweep: 2.6, q: 1.6, gain: 0.16, attack: 0.9 });
      A.drum("taiko", { gain: 0.5, rate: 0.7 });
      flurry("foot_snow", 6, 0.14, 0.42, { at: 0.1, rate: 0.85 });
    },
    stormThrow: () => {
      rec("foot_snow", 0.5, { rate: 0.85 });
      A.noise({ dur: 0.3, freq: 700, sweep: 2.4, q: 1.2, gain: 0.22 });
    },
    // each one sent back a step higher
    stormParry: ({ n = 1 }) => A.note("koto", 69 + n * 3, { dur: 0.6, gain: 0.14 }),
    owlDazed: () => {
      rec("hoot", 0.34, { rate: 1.25 });
      [84, 81, 84, 81, 84].forEach((m, i) => A.note("rin", m, { when: A.now + 0.1 + i * 0.13, dur: 0.4, gain: 0.08 }));
    },
    owlWakes: () => {
      rec("hoot", 0.32, { rate: 0.85 });
      rec("wings", 0.3, { rate: 1.1, at: 0.08 });
    },
    owlDriven: () => {
      A.drum("taiko", { gain: 0.5, rate: 1.1 });
      rec("wings", 0.34, { rate: 1.3 });
      A.noise({ dur: 0.35, freq: 900, sweep: 0.3, q: 0.8, gain: 0.16, type: "bandpass" });
    },
    stormBreaks: () => {
      A.drum("taiko", { gain: 0.6, rate: 0.6 });
      A.drum("gong", { gain: 0.3, rate: 0.9 });
      rec("rubble", 0.4, { rate: 0.7 });
      A.drum("hyoshigi", { gain: 0.6, rate: 0.6 });
      flurry("foot_snow", 5, 0.1, 0.45, { at: 0.1, rate: 0.85 });
    },
    // the wind lets go, and the last of the snow comes down like bells
    stormOver: () => {
      A.noise({ dur: 1.4, freq: 1500, sweep: 0.25, q: 0.8, gain: 0.16 });
      [88, 81, 76].forEach((m, i) => A.note("rin", m, { when: A.now + 0.35 + i * 0.22, dur: 0.9, gain: 0.07 }));
    },
    // everything goes quiet but one drum
    lastStroke: () => {
      A.drum("gong", { gain: 0.3, rate: 0.8 });
      A.drum("taiko", { when: A.now + 0.9, gain: 0.35, rate: 0.8 });
    },
    lastFlash: () => {
      A.note("rin", 96, { dur: 0.8, gain: 0.26 });
      A.drum("anvil", { gain: 0.2 });
      A.drum("suzu", { gain: 0.16 });
    },
    lastCut: () => {
      rec("cut", 0.7, { rate: 0.7 });
      rec("blade", 0.3, { rate: 0.75 });
      rec("tear", 0.5, { rate: 0.7, at: 0.05 });
      A.foley("brass_plate", { gain: 0.34, rate: 1.3 });
    },
    lastMissed: () => {
      rec("cut", 0.4, { rate: 0.6 });
      A.note("shamisen", 45, { dur: 0.6, gain: 0.18 });
    },
    // two blades caught on each other, grinding for as long as it takes
    bladeLock: () => {
      A.foley("ceramic_knock_000", { gain: 0.26, rate: 1.1 });
      A.foley("brass_plate", { gain: 0.12, rate: 1.4 });
      rec("slide", 0.26, { rate: 0.6, at: 0.06 });
      rec("slide", 0.22, { rate: 0.7, at: 0.28 });
    },
    log: () => {
      A.foley("wooden_resonator", { gain: 0.3, rate: r(1.3, 0.1) });
      rec("foot_wood", 0.3, { rate: 1.35 });
      flurry("flutter", 3, 0.14, 0.05, { at: 0.06, rate: 1.4 });
    },
    // paper crumpled away to nothing, and drawn together again behind Kit (it is heard before it is seen)
    vanish: () => {
      rec("crumple", 0.3, { rate: 1.2 });
      flurry("flutter", 3, 0.12, 0.07, { at: 0.05, rate: 1.5 });
    },
    gather: () => {
      flurry("flutter", 5, 0.16, 0.09, { rate: 0.8 });
      A.note("shakuhachi", 63, { when: A.now + 0.05, dur: 0.35, gain: 0.1 });
    },
    // a thumb pushes the sword a finger's breadth out of its sheath
    feint: () => {
      A.foley("ceramic_knock_000", { gain: 0.16, rate: r(2.1, 0.08) });
      rec("sheathe", 0.12, { rate: 1.1 });
    },
    // ---------- Kit left to itself (idle.js), all of it hardly louder than its feet ----------
    // a yawn: a breath in that opens, and one out
    yawn: () => {
      A.noise({ dur: 0.45, freq: 700, sweep: 1.9, q: 2.2, gain: 0.05, type: "bandpass" });
      A.note("shakuhachi", 74, { when: A.now + 0.12, dur: 0.3, gain: 0.03 });
      A.note("shakuhachi", 69, { when: A.now + 0.4, dur: 0.4, gain: 0.025 });
    },
    sneeze: () => {
      A.noise({ dur: 0.1, freq: 2600 * r(), sweep: 0.4, q: 0.9, gain: 0.16 });
      rec("pat", 0.2, { rate: 1.5 });
      rec("flutter", 0.14, { rate: 1.5, at: 0.05 });
    },
    scratch: () => flurry("slide", 5, 0.1, 0.12, { rate: 1.9 }),
    snap: () => rec("pat", 0.22, { rate: 1.7 }),
    // the tail goes over the paper, stroke by stroke
    doodle: () => {
      for (const at of [0, 0.42, 0.85, 1.3, 1.65]) rec("slide", 0.15, { at, rate: 1.3, vary: 0.4 });
    },
    doodleGo: () => {
      rec("flutter", 0.16, { rate: 1.3 });
      A.note("koto", 79, { dur: 0.4, gain: 0.05 });
      A.note("koto", 86, { when: A.now + 0.1, dur: 0.5, gain: 0.05 });
    },
    bubblePop: () => rec("plop", 0.3, { rate: 1.9 }),
    slam: ({ stuck }) => {
      A.drum("taiko", { gain: 0.5, rate: 0.8 });
      A.foley("clay_thump", { gain: 0.36, rate: r(0.7, 0.06) });
      rec("rubble", 0.3, { rate: 1.1 });
      if (stuck) A.foley("wooden_resonator", { gain: 0.2, rate: 0.7, when: A.now + 0.12 });
    },
    // --- the last word ---
    // the stroke of ink is full: a wet flick, and a dark bell under it
    wordFull: () => {
      rec("splash", 0.24, { rate: 1.2 });
      rec("slide", 0.2, { rate: 1.1, at: 0.04 });
      A.drum("gong", { gain: 0.16, rate: 1.5 });
      A.note("koto", ladder(A, 60, 0), { when: A.now + 0.06, dur: 1, gain: 0.16 });
      A.note("koto", ladder(A, 60, 2), { when: A.now + 0.16, dur: 1, gain: 0.13 });
    },
    // a hit washes it off the paper
    wordLost: () => {
      rec("splash", 0.2, { rate: 0.8 });
      rec("drip", 0.16, { rate: 0.8, at: 0.14 });
    },
    // nobody there to say it to: a dry knock of the seal
    wordNone: () => {
      A.drum("hyoshigi", { gain: 0.26, rate: 1.3 });
      A.drum("hyoshigi", { gain: 0.2, rate: 1.1, when: A.now + 0.09 });
    },
    // the page holds its breath: the wooden clappers that stop a play for its pose, one low drum, and then nothing but
    // the brush being lifted
    wordSaid: () => {
      A.duck(26, 7);
      A.drum("taiko", { gain: 0.5, rate: 0.7 });
      A.drum("hyoshigi", { gain: 0.85, rate: 0.85 });
      A.drum("hyoshigi", { gain: 0.5, rate: 0.85, when: A.now + 0.17 });
      rec("slide", 0.12, { rate: 0.7, at: 0.45 });
      rec("drip", 0.16, { rate: 0.6, at: 0.8 });
    },
    // the next stroke lies there: a wooden tick, a little higher each time
    signAsk: ({ i = 0 }) => A.drum("hyoshigi", { gain: 0.42, rate: 1.35 + 0.07 * i }),
    // a stroke of the sign: the brush on paper, and a koto that climbs a step with each one
    signStroke: ({ i = 0 }) => {
      rec("slide", 0.5, { rate: 1.25 + 0.06 * i });
      rec("splash", 0.12, { rate: 1.6, at: 0.05 });
      A.drum("shime", { gain: 0.3, rate: 0.95 + 0.05 * i });
      A.note("koto", ladder(A, 67, i), { dur: 0.9, gain: 0.24 });
    },
    // the brush skids: dry hairs, and a string that is damped
    signMiss: () => {
      rec("slide", 0.4, { rate: 0.6 });
      rec("tear", 0.22, { rate: 0.8 });
      A.drum("hyoshigi", { gain: 0.3, rate: 0.6 });
      A.note("shamisen", 49, { dur: 0.12, gain: 0.2 });
    },
    signDone: ({ grade }) => {
      if (grade === "smudge") {
        rec("drip", 0.3, { rate: 0.6 });
        A.note("shakuhachi", 57, { dur: 0.5, gain: 0.1 });
        return;
      }
      A.drum("taiko", { gain: grade === "perfect" ? 0.5 : 0.4, rate: 0.85 });
      A.drum("hyoshigi", { gain: grade === "perfect" ? 0.6 : 0.4, rate: 1 });
      if (grade !== "perfect") return;
      // without a fault: the red sun goes up behind it
      A.drum("odaiko", { gain: 0.35, rate: 0.9 });
      A.drum("gong", { gain: 0.2, rate: 1.2 });
      [0, 2, 4].forEach((n, j) => A.note("koto", ladder(A, 72, n), { when: A.now + 0.04 * j, dur: 1.2, gain: 0.18 }));
    },
    // everything goes dark: one deep beat, the page holds its breath, and nothing else is heard
    wordDark: () => {
      A.duck(40, 2);
      A.drum("odaiko", { gain: 0.6, rate: 0.62 });
      rec("slide", 0.14, { rate: 0.5 });
    },
    // Kit's eyes light up: a thin edge of steel, and a bell
    wordEyes: () => {
      A.foley("brass_plate", { gain: 0.22, rate: 2.6 });
      A.note("rin", 91, { dur: 1.1, gain: 0.2 });
      A.note("koto", 91, { when: A.now + 0.02, dur: 0.6, gain: 0.12 });
    },
    // ...and so do somebody else's
    wordTheirs: () => {
      A.drum("odaiko", { gain: 0.7, rate: 0.5 });
      A.note("shamisen", 45, { dur: 0.7, gain: 0.26 });
      A.note("rin", 78, { dur: 0.8, gain: 0.14 });
    },
    // the storm: each stroke cuts a little higher and closer than the one before, and the last goes through to the drum
    wordSlash: ({ i = 0, n = 5, last }) => {
      rec("cut", last ? 0.62 : 0.4, { rate: 0.95 + (0.5 * i) / n });
      A.drum("shime", { gain: 0.26, rate: 0.9 + (0.6 * i) / n });
      if (!last) return;
      A.drum("odaiko", { gain: 0.42, rate: 0.8 });
      rec("tear", 0.24, { rate: 1.1, at: 0.03 });
    },
    // a ring is brushed round them, a part of it with each stroke, and closes with a bowl bell: the moon is out
    wordRing: ({ i = 0, n = 5, last }) => {
      rec("slide", 0.5, { rate: 0.8 + (0.5 * i) / n });
      A.note("koto", ladder(A, 60, i), { dur: 0.6, gain: 0.16 });
      if (!last) return;
      A.drum("taiko", { gain: 0.4, rate: 0.8 });
      A.note("rin", 79, { when: A.now + 0.06, dur: 1.2, gain: 0.2 });
    },
    // one more pair of eyes: a small bell, each a step lower than the last
    wordEcho: ({ i = 0 }) => {
      A.note("rin", 93 - (i % 8) * 2, { dur: 0.4, gain: 0.16 });
      A.drum("shime", { gain: 0.14, rate: 1.4 });
    },
    // ...and all of them at once
    wordRush: () => {
      rec("cut", 0.6, { rate: 0.9 });
      rec("cut", 0.4, { rate: 1.3, at: 0.03 });
      rec("tear", 0.3, { rate: 0.9, at: 0.02 });
      A.drum("odaiko", { gain: 0.5, rate: 0.8 });
      A.drum("taiko", { gain: 0.4, rate: 1.1 });
    },
    // the ink stays alight: the bell of the dark again, and two strings under it
    wordLit: () => {
      A.note("rin", 91, { dur: 1.6, gain: 0.2 });
      A.note("koto", ladder(A, 79, 0), { when: A.now + 0.05, dur: 0.9, gain: 0.16 });
      A.note("koto", ladder(A, 79, 2), { when: A.now + 0.13, dur: 1, gain: 0.16 });
    },
    // a blow with that behind it
    litBlow: ({ left = 0 }) => {
      A.foley("brass_plate", { gain: 0.18, rate: 2.3 });
      A.drum("shime", { gain: 0.3, rate: 0.8 });
      A.note("koto", ladder(A, 79, left), { dur: 0.5, gain: 0.12 });
    },
    // turned aside: steel, a heavy drum, and a tumble (and the fight's own drums are back with it)
    wordParried: () => {
      A.unduck(0.4);
      rec("clash", 0.6, { rate: 0.8 });
      A.foley("brass_plate", { gain: 0.3, rate: 1.1 });
      A.drum("taiko", { gain: 0.6, rate: 0.9 });
      rec("slide", 0.3, { rate: 0.7, at: 0.2 });
    },
    wordFailed: () => rec("splash", 0.3, { rate: 0.8 }),
    // one clean dry stroke, and silence
    wordCut: () => {
      A.duck(30, 4);
      rec("cut", 0.7, { rate: 0.72 });
      rec("slide", 0.4, { rate: 1.5 });
      rec("tear", 0.26, { rate: 1.3, at: 0.04 });
      A.foley("brass_plate", { gain: 0.16, rate: 1.7 });
    },
    // the seal is set under it, and a bowl bell rings on
    wordHush: () => {
      A.drum("hyoshigi", { gain: 0.4, rate: 0.7, when: A.now + 0.2 });
      A.note("rin", ladder(A, 84, 0), { when: A.now + 0.22, dur: 1.8, gain: 0.12 });
    },
    // and all of it at once
    wordDone: () => {
      A.drum("taiko", { gain: 0.6, rate: 0.75 });
      A.drum("shime", { gain: 0.24, rate: 0.8 });
      A.drum("gong", { gain: 0.14, rate: 0.9 });
      rec("splash", 0.4, { rate: 0.7 });
      rec("crumple", 0.3, { rate: 0.7, at: 0.05 });
      flurry("flutter", 6, 0.16, 0.09, { at: 0.12, rate: 1.1 });
    },

    // ---------- the small games by the path (game/games.js) ----------
    // the balloon: thin paper full of air, a little higher with every blow
    gameTap: ({ n = 1 }) => {
      A.drum("taikoHand", { gain: 0.3, rate: 1.7 + Math.min(10, n) * 0.05 });
      rec("crumple", 0.14, { rate: 1.8 });
      A.note("koto", ladder(A, 67, Math.min(10, n - 1)), { when: A.now + 0.01, dur: 0.6, gain: 0.12 });
    },
    gameDrop: () => {
      rec("crumple", 0.3, { rate: 1.1 });
      rec("sheet", 0.14, { rate: 0.8, at: 0.08 });
    },
    // whatever it was is back in its place
    gameSet: () => {
      A.drum("hyoshigi", { gain: 0.2, rate: 1.3 });
      A.drum("hyoshigi", { gain: 0.24, rate: 1.5, when: A.now + 0.09 });
    },
    // a wooden ring knocked clean out, and the tower dropping onto the next
    gameKnock: ({ n = 1 }) => {
      A.drum("hyoshigi", { gain: 0.5, rate: 0.95 + n * 0.07 });
      A.drum("shime", { gain: 0.2, rate: 0.9 });
      A.drum("taikoHand", { gain: 0.34, rate: 1.1 + n * 0.06, when: A.now + 0.17 });
      A.note("shamisen", ladder(A, 60, n), { when: A.now + 0.02, dur: 0.5, gain: 0.12 });
    },
    gameFall: ({ n = 0 }) => {
      for (let i = 0; i < 5 - Math.min(3, n); i++)
        A.drum("hyoshigi", { gain: 0.34 - i * 0.05, rate: 0.8 + ((i * 3) % 4) * 0.12, when: A.now + 0.3 + i * 0.1 });
      A.drum("taikoHand", { gain: 0.3, rate: 0.8, when: A.now + 0.42 });
    },
    // glass in the wind: each chime its own note, the same whoever rings it
    gameChime: ({ n = 0, own }) => {
      A.note("rin", ladder(A, 79, n * 2), { dur: 1.4, gain: own ? 0.16 : 0.13 });
      rec("windbell", own ? 0.1 : 0.07, { rate: 1.1 + n * 0.14, vary: 0.02 });
      if (own) A.drum("suzu", { gain: 0.08, rate: 1.4 });
    },
    gameTurn: () => {
      A.drum("hyoshigi", { gain: 0.24, rate: 1.2 });
      A.drum("hyoshigi", { gain: 0.3, rate: 1.2, when: A.now + 0.12 });
    },
    gameMiss: () => {
      A.note("shamisen", 53, { dur: 0.5, gain: 0.13 });
      A.note("shamisen", 54, { when: A.now + 0.03, dur: 0.5, gain: 0.1 });
    },
    gameRight: () => {
      for (let i = 0; i < 3; i++)
        A.note("koto", ladder(A, 67, i * 2), { when: A.now + 0.18 + i * 0.08, dur: 0.8, gain: 0.12 });
    },
    // sticks rattling in a box, and one of them sliding out
    gameShake: () => {
      for (let i = 0; i < 6; i++)
        A.drum("hyoshigi", {
          gain: 0.13 + 0.05 * Math.random(),
          rate: 1.8 + Math.random() * 0.7,
          when: A.now + i * 0.045,
        });
      A.drum("taikoHand", { gain: 0.24, rate: 1.4 });
    },
    gameDraw: ({ luck }) => {
      S.gameShake();
      rec("slide", 0.2, { rate: 1.3, at: 0.24 });
      rec("page", 0.24, { rate: 1.2, at: 0.36 });
      const good = ["great", "good", "small"].includes(luck);
      if (good) for (const i of [0, 2, 4]) A.note("koto", ladder(A, 64, i), { when: A.now + 0.6 + i * 0.05, dur: 1, gain: 0.12 });
      else for (const i of [1, 0]) A.note("shamisen", ladder(A, 52, i), { when: A.now + 0.78 - i * 0.16, dur: 0.8, gain: 0.13 }); // prettier-ignore
    },
    gameTie: () => {
      rec("crumple", 0.24, { rate: 1.7 });
      rec("page", 0.2, { rate: 1.6, at: 0.12 });
    },
    // the whole street claps: drums, a run up the koto, and shrine bells
    gameWon: () => {
      gather("taiko", 4, 0.42, 0.34, { rate: 1.15 });
      A.drum("odaiko", { gain: 0.36, rate: 1.1, when: A.now + 0.45 });
      for (let i = 0; i < 6; i++)
        A.note("koto", ladder(A, 64, i), { when: A.now + 0.42 + i * 0.065, dur: 1.1, gain: 0.12 });
      A.drum("suzu", { gain: 0.16, when: A.now + 0.8 });
    },
    // a paw through soft fur, and whoever it is hums
    pet: () => {
      flurry("pat", 3, 0.27, 0.12, { rate: 1.3 });
      A.note("shakuhachi", ladder(A, 67, 0), { when: A.now + 0.1, dur: 0.4, gain: 0.05 });
      A.note("shakuhachi", ladder(A, 67, 1), { when: A.now + 0.42, dur: 0.6, gain: 0.05 });
    },
    // a wet brush on the title page
    brushMenu: ({ k = 1 }) => rec("splash", 0.1 * k, { rate: 1.6 }),
  };

  // voice limiting: each copy of a sound already playing in the last 120 ms takes 3 dB off the next one, and a
  // fourth is skipped, so a pile of hits or shots stays about as loud as one (footsteps keep their own spacing)
  const recent = new Map();
  let told = -1; // when the last warning sounded
  function run(name, f, data) {
    const t = A.now;
    const times = (recent.get(name) || []).filter((x) => t - x < 0.12 && x <= t);
    if (times.length >= 3) return;
    let k = name === "step" ? 1 : 0.7 ** times.length;
    times.push(t);
    recent.set(name, times);
    // a little life in every repeat: about +-0.8 dB and +-4% in pitch (tuned notes keep their pitch)
    k *= dB(MIX[name] ?? 0) * r(0.91, 0.18);
    const vital = VITAL.has(name);
    // (what happens past the edge of the page is further off; a warning from there less so)
    const near = data.near ?? 1;
    k *= vital ? 0.5 + 0.5 * near : near;
    if (TELLS.has(name)) {
      told = t;
      A.duck(3, 0.5);
    } else if (!vital && t >= told && t - told < 0.15) k *= 0.7;
    A.scope = { name, gain: k, pan: data.pan || 0, pitch: r(0.96, 0.08), dry: DRY.has(name), tune: true, vital };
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
  const w = { glint: null, mode: null, charge: 0, full: false, glide: false, beat: 0, low: false, tone: 18000 };
  const holdGain = (g) => g * dB(MIX.held);
  function watch(G, dt = 0, panAt = () => 0) {
    if (!A.ctx) return;
    if (!G) {
      // the level is closing: let go of everything held and open the music back up
      A.release("glide");
      A.release("charge");
      A.setTone(18000);
      Object.assign(w, { glint: null, mode: null, charge: 0, full: false, glide: false, low: false, tone: 18000 });
      return;
    }
    if (A.ctx.state !== "running") return;
    const h = G.hero,
      b = G.boss || G.hush, // (what is afraid gives itself away just as well)
      live = G.state === "play";
    // a Guardian's tells: the gold glint before a jab or a parryable shot, the violet glint before a stamp or
    // (longer) a sweep, and the moment it unfolds from a fold-over
    if (b && !b.dead) {
      const pan = panAt(b.x);
      if (b.glint && b.glint !== w.glint) play("windup", { kind: b.glint, tell: guardianTell(b), pan });
      if (w.mode === "folded" && b.mode !== "folded") play("unfold", { pan });
      w.mode = b.mode;
    } else w.mode = null;
    w.glint = (b && !b.dead && b.glint) || null;
    // the leap being gathered builds with a rising tone and pings when full
    const k = Math.min(1, h.charge / HERO.leapFull);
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
    // the glide: a whoosh as the wings open, then a low breath of air that rises with speed
    const gliding = live && !!h.gliding;
    if (gliding) {
      if (!w.glide) play("glide");
      const sp = Math.min(1, Math.hypot(h.vx, h.vy) / 10);
      A.hold("glide", { filter: "lowpass", freq: 260 + 240 * sp, q: 0.5, gain: holdGain(0.03 + 0.03 * sp) });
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
    w.low = low;
    // (and when the Heron has drunk the light, it sinks into the dark with everything else)
    const tone = live && b && !b.dead && b.night > 0.4 ? 900 : low ? 4200 : 18000;
    if (tone !== w.tone) A.setTone((w.tone = tone));
  }

  return {
    play,
    step: (kind, pan = 0) => A.ctx && A.ctx.state === "running" && run("step", () => S.step(kind), { pan }),
    watch,
  };
}
