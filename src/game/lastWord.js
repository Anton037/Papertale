// The last word. A stroke of ink fills while Kit fights without being hit: a perfect parry counts double, the same blow
// over and over counts half, and a hit taken washes a little of it off again. A full one is Kit's to keep until it is
// used. Then a red seal
// lies beside the buttons, and pressing it with somebody near stops the page: Kit says what there is to say, and then has
// to paint a sign, one swipe for each of its strokes, quicker and quicker (signs.js). A sign that can be read lands: a storm
// of strokes out of the dark, one for each that was painted, then Kit's own, and whoever it was is gone (a Guardian is
// left standing, badly hurt, and so is a warden that was still whole). Painted without a fault it also mends a heart and
// keeps Kit's eyes alight: its next few blows cut twice as deep. A smudge is turned aside, and it is Kit that gets hurt.
import { CHARM, inkGain, inkLost } from "./charms.js";
import { cellAt, isSolid } from "./world.js";
import { hurtHero } from "./hero.js";
import { SIGNS, follows } from "../signs.js";

export const WORD = {
  full: 12,
  parry: 2,
  blow: 1,
  big: 0.6, // against a Guardian or a warden everything counts only so much: fewer words, but each of them is felt
  same: 0.5, // the same stroke as the one before
  lost: 2, // what a hit washes off: one parry's worth
  scratch: 0.5, // a blow that only glances off a Guardian
  dries: 10, // left alone this long, a stroke that isn't full runs out again...
  run: 0.5, // ...this much a second
  waits: 0.6, // a press is remembered this long while Kit is busy
  reach: 7,
  high: 4.5,
  past: 1.9, // how far behind them Kit comes to stand
  say: 1.05, // how long the page holds its breath
  least: 0.4, // ...at least, for a player who presses on
  strokes: { foe: 5, elite: 6, warden: 7, boss: 9 }, // of the sign for each of them
  // seconds for each stroke. Seeing where one goes and swiping takes a practised thumb about half a second, less once the
  // sign is known by heart
  time: { foe: 0.62, elite: 0.59, warden: 0.57, boss: 0.56 },
  hurry: 0.8, // ...and the last one has only this share of that: the brush gets quicker all the way
  first: 0.35, // ...and this much more for the first, to see what it is
  slow: 2.5, // the very first sign of all may take this many times as long
  lift: 0.07, // the brush is lifted between two strokes
  dry: 0.42, // the finished sign is looked at
  dark: { perfect: 0.75, good: 0.65, smudge: 1.05 }, // ...then everything goes dark, and only two eyes are left
  eyes: 0.27, // when Kit's light up in it
  theirs: 0.62, // and, if the sign is a smudge, those of whoever it was meant for
  passes: 0.7, // with less than this share of its strokes a sign is a smudge
  // the storm: the strokes come out of the dark this far apart, first and last, and then for a moment there is nothing
  gaps: [0.13, 0.05],
  still: 0.2,
  cut: 0.11,
  hush: 0.8, // ...and how long it stays quiet after the stroke
  reply: 1.5, // ...when whoever was struck has something to say to that
  // the share of their ink it costs them: without a fault, and with one or two
  perfect: { foe: 1, elite: 1, warden: 1, boss: 0.25 },
  good: { foe: 1, elite: 1, warden: 0.75, boss: 0.16 },
  smudge: 1, // hearts it costs Kit
  lit: 5, // after a sign without a fault, so many of Kit's blows...
  deep: 2, // ...cut this many times as deep
};
const NOT_KITS = new Set(["parry", "fall", "ink", "ice", "slip", "word"]);
const ELITE = new Set(["master", "still", "shade", "oni"]);
const { max, min, abs, sign, floor } = Math;

export const freshWord = () => ({ ink: 0, move: null, at: 0, want: 0, lit: 0, deep: false });
export const wordFull = (G) => G.brush.ink >= WORD.full;

/** A warden has begun its fight. */
const dueling = (G) => G.foes.some((e) => e.kind === "warden" && !e.dead && e.mode !== "wait");

function gain(G, n, parry = false) {
  const w = G.brush;
  if (G.word || wordFull(G) || G.hush) return;
  w.at = G.t;
  w.ink = min(WORD.full, w.ink + inkGain(G, n, parry) * (G.boss || dueling(G) ? WORD.big : 1));
  if (wordFull(G)) G.emit("wordFull", { x: G.hero.x, y: G.hero.y + 0.6 });
}
export const wordParry = (G) => gain(G, WORD.parry, true);
export const wordSlip = (G) => gain(G, CHARM.swallowInk);
/** A blow has landed. (A parry's own blow has been counted, a fall is nobody's, and a slip only brushes past.) */
export function wordBlow(G, how, scratch = false) {
  if (NOT_KITS.has(how)) return;
  const move = how === "slash" ? G.hero.atk?.move || how : how,
    w = G.brush;
  if (w.deep && !scratch) {
    w.deep = false;
    w.lit--;
    G.emit("litBlow", { x: G.hero.x + G.hero.face * 1.2, y: G.hero.y + 0.7, left: w.lit });
  }
  gain(G, scratch ? WORD.scratch : move === w.move ? WORD.same : WORD.blow);
  w.move = move;
}
/** A blow of Kit's is about to land: what it does while its eyes are alight. (Only one that bites uses that up.) */
export function litBlow(G, n, kind, land) {
  const w = G.brush;
  w.deep = w.lit > 0 && !NOT_KITS.has(kind);
  land(w.deep ? n * WORD.deep : n);
  w.deep = false;
}
/** Kit was hit: a little of what has not yet filled up is gone. */
export function wordLost(G) {
  const w = G.brush;
  w.want = 0;
  if (wordFull(G) || !w.ink) return;
  G.emit("wordLost", { x: G.hero.x, y: G.hero.y + 0.6 });
  w.ink = max(0, w.ink - inkLost(G, WORD.lost));
  w.at = G.t; // (a fight is going on: this is no time to dry)
}

/** What sort of opponent this is: "foe", "elite", "warden" or "boss". */
export const rankOf = ({ boss, e }) =>
  boss ? "boss" : e.kind === "warden" ? "warden" : ELITE.has(e.kind) ? "elite" : "foe";

/** Nothing solid on the straight line between two points. */
function clear(G, x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3) + 1;
  for (let i = 0; i <= n; i++)
    if (isSolid(G.L, floor(x0 + ((x1 - x0) * i) / n), floor(y0 + ((y1 - y0) * i) / n), G.extraSolid)) return false;
  return true;
}

/** Whoever is nearest, those in front of Kit first: { e } or { boss }, with the middle of them. */
export function wordTarget(G) {
  const h = G.hero,
    b = G.boss;
  if (b) {
    if (b.dead || b.state !== "fight" || b.mode === "last" || b.mode === "rise" || b.hidden) return null;
    const q = b.hitBox();
    return q.y1 < 0 ? null : { boss: b, x: (q.x0 + q.x1) / 2, y: (q.y0 + q.y1) / 2 };
  }
  let best = null,
    bd = WORD.reach;
  for (const e of G.foes) {
    if (e.dead || e.hidden || e.kind === "icicle" || e.mode === "vanish") continue;
    const y = e.y + e.h / 2,
      dx = e.x - h.x,
      d = abs(dx) + (dx * h.face < 0 ? 2 : 0) + (e.kind === "crow" ? 1.5 : 0);
    if (d >= bd || abs(e.y - h.y) > WORD.high) continue;
    if (G.canSee && !G.canSee(e.x, y)) continue;
    if (!clear(G, h.x, h.y + 0.7, e.x, y)) continue;
    bd = d;
    best = { e, x: e.x, y };
  }
  return best;
}

/** Where Kit comes to stand: past them if there is ground for it, else as near to that as there is. */
function landing(G, at) {
  const h = G.hero,
    dir = sign(at.x - h.x) || h.face,
    A = at.boss && G.def.arena;
  if (A) return { x: max(A.x0 + 1, min(A.x1 - 1, at.x + dir * 3.2)), y: A.floor, dir };
  const free = (x, y) => !isSolid(G.L, floor(x), floor(y), G.extraSolid);
  const stands = (x) => {
    // (up or down a step or two with the ground)
    for (const y of [0, 1, -1, 2, -2].map((d) => floor(h.y + 0.01) + d)) {
      const under = (q) => !free(q, y - 0.5) || cellAt(G.L, floor(q), y - 1) === "=";
      const firm = [x - 0.45, x + 0.45].every((q) => under(q) && free(q, y + 0.2) && free(q, y + 1.2));
      if (firm && clear(G, at.x, max(at.y, y + 0.7), x, y + 0.7)) return y;
    }
    return null;
  };
  for (let d = WORD.past; d > 0.9; d -= 0.2) {
    const x = at.x + dir * d,
      y = stands(x);
    if (y !== null) return { x, y, dir };
  }
  return { x: h.x, y: h.y, dir }; // (no ground beyond: there and back again)
}

/** The red seal pressed (or its key) with a full stroke. Returns true if the page has just stopped. */
export function wordCalled(G, dt, inp) {
  const w = G.brush,
    h = G.hero;
  if (inp.word && wordFull(G)) w.want = WORD.waits;
  if (!(w.want > 0)) return false;
  // (pressed in the air or in the middle of a move, it comes as soon as Kit has its feet on the ground)
  const free = h.ground && h.stunT <= 0 && h.hurtT <= 0 && !h.locked && !h.dodge && !h.dash && !h.draw && !G.duel;
  if (!free) {
    w.want -= h.ground ? dt : dt / 4;
    return false;
  }
  w.want = 0;
  const at = wordTarget(G);
  if (!at) {
    G.emit("wordNone", { x: h.x, y: h.y + 1.6 });
    return false;
  }
  const to = landing(G, at);
  w.ink = w.want = 0;
  w.move = null;
  Object.assign(h, {
    atk: null,
    parry: null,
    dive: null,
    stomp: null,
    vx: 0,
    vy: 0,
    face: to.dir,
    chain: 0,
    charge: 0,
  });
  h.want.act = h.want.parry = h.want.dodge = h.buffer = 0;
  h.hold = 9; // (the tail is up, and full)
  const rank = rankOf(at);
  G.word = {
    phase: "say",
    t: 0,
    at,
    from: { x: h.x, y: h.y },
    to,
    rank,
    sign: pickSign(G, WORD.strokes[rank]),
    marks: [], // how each stroke went: true or false
    ask: null, // the stroke that is waited for: { i, left, of }
    grade: null, // "perfect", "good" or "smudge"
    reply: false,
    shown: 0,
  };
  G.emit("wordSaid", { x: h.x, y: h.y + 1, kind: at.boss ? at.boss.id : at.e.kind, boss: !!at.boss });
  return true;
}

/** One of the signs with `n` strokes, and not the one there was last. */
function pickSign(G, n) {
  const pool = SIGNS[n].filter((q) => q !== G.lastSign);
  return (G.lastSign = pool[floor(Math.random() * pool.length)]);
}
function askStroke(G, i) {
  const w = G.word,
    late = i / (w.sign.s.length - 1),
    of = (WORD.time[w.rank] * (1 - late * (1 - WORD.hurry)) + (i ? 0 : WORD.first)) * (G.newToSigns ? WORD.slow : 1);
  w.ask = { i, left: of, of, lift: i ? WORD.lift : 0 };
  G.emit("signAsk", { x: w.at.x, y: w.at.y, i });
}
/** The stroke that is asked for has been painted, or missed. */
function painted(G, right) {
  const w = G.word,
    { i } = w.ask,
    n = w.sign.s.length,
    at = { x: w.at.x, y: w.at.y, i, n };
  w.marks.push(right);
  G.emit(right ? "signStroke" : "signMiss", at);
  if (i + 1 < n) return askStroke(G, i + 1);
  const share = w.marks.filter(Boolean).length / n;
  w.ask = null;
  w.grade = share === 1 ? "perfect" : share >= WORD.passes ? "good" : "smudge";
  w.phase = "dry";
  w.t = 0;
  G.emit("signDone", { ...at, grade: w.grade });
}

/** While the page stands still only this goes on. */
export function wordTick(G, dt, inp, hurtFoe) {
  const w = G.word,
    h = G.hero,
    { from, to, at } = w;
  w.t += dt;
  w.shown += dt;
  const next = (phase) => ((w.phase = phase), (w.t = 0));
  if (w.phase === "say") {
    const pressed = inp.word || inp.act || inp.parry || inp.jump || inp.dodge;
    if (w.t < WORD.say && !(pressed && w.t > WORD.least)) return;
    next("paint");
    askStroke(G, 0);
  } else if (w.phase === "paint") {
    const a = w.ask;
    if (inp.flick) a.flick = inp.flick; // (one that comes while the brush is still lifted counts a moment later)
    if ((a.lift -= dt) > 0) return;
    const right = a.flick ? follows(w.sign.s[a.i], a.flick) : null;
    a.flick = null;
    a.left -= dt;
    // (the tail that paints whips down with every stroke, and up for the next)
    h.hold = a.i && a.of - a.left < 0.09 ? 0 : 9;
    if (right !== null) painted(G, right);
    else if (a.left <= 0) painted(G, false);
  } else if (w.phase === "dry") {
    h.hold = w.t < 0.09 ? 0 : 9;
    if (w.t < WORD.dry) return;
    next("dark");
    G.emit("wordDark", { x: from.x, y: from.y, grade: w.grade });
  } else if (w.phase === "dark") {
    const was = w.t - dt,
      comes = (at) => was < at && w.t >= at;
    if (comes(WORD.eyes)) G.emit("wordEyes", { x: from.x, y: from.y + 1, grade: w.grade });
    if (w.grade === "smudge" && comes(WORD.theirs)) G.emit("wordTheirs", { x: at.x, y: at.y });
    if (w.t < WORD.dark[w.grade]) return;
    h.hold = 0;
    if (w.grade !== "smudge") {
      next("storm");
      w.storm = stormOf(w);
      // (the middle of a Guardian's body: its neck and wings reach far out to one side)
      w.mid = at.boss ? { x: at.boss.x, y: at.boss.y + at.boss.aimH } : { x: at.x, y: at.y };
      return;
    }
    next("cut");
    h.draw = { t: 0, x0: h.x, hit: new Set(), word: true };
    G.emit("wordCut", { x: at.x, y: at.y, from: from.x, to: to.x, dir: to.dir, grade: w.grade });
  } else if (w.phase === "storm") {
    // from one side of them to the other and back, a stroke each time
    const all = w.storm,
      s = all[w.i ?? 0];
    if (s && w.t >= s.at) {
      w.i = (w.i ?? 0) + 1;
      const side = w.i % 2 ? to.dir : -to.dir;
      h.x = w.mid.x + side * (at.boss ? 2.6 : 1.5);
      h.y = max(from.y, w.mid.y - 0.6 + s.off);
      h.face = side;
      h.draw = { t: 0.05, x0: h.x - side * 2, hit: new Set(), word: true };
      G.emit("wordSlash", {
        x: w.mid.x,
        y: w.mid.y + s.off,
        way: s.way,
        side,
        i: w.i - 1,
        n: all.length,
        last: w.i === all.length,
      });
    }
    if (w.t < all.at(-1).at + WORD.still) return;
    next("cut");
    h.x = from.x;
    h.y = from.y;
    h.face = to.dir;
    h.draw = { t: 0, x0: h.x, hit: new Set(), word: true };
    G.emit("wordCut", { x: at.x, y: at.y, from: from.x, to: to.x, dir: to.dir, grade: w.grade });
  } else if (w.phase === "cut" && w.grade === "smudge") {
    // it gets as far as their guard, and is thrown back to where it came from
    const k = w.t / WORD.cut,
      near = at.x - to.dir * min(1.1, abs(at.x - from.x));
    if (k < 1) {
      h.draw.t = w.t;
      h.x = from.x + (near - from.x) * k;
      h.y = from.y + (max(from.y, at.y - 0.6) - from.y) * k;
      return;
    }
    if (h.draw) {
      h.draw = null;
      h.hurtT = 0.3;
      w.near = { x: h.x, y: h.y };
      G.emit("wordParried", { x: h.x + to.dir * 0.8, y: h.y + 0.9, dir: to.dir });
    }
    const q = min(1, (k - 1) / 2.2);
    h.x = w.near.x + (from.x - w.near.x) * q * (2 - q);
    h.y = w.near.y + (from.y - w.near.y) * q + 1.1 * 4 * q * (1 - q);
    if (q < 1) return;
    h.x = from.x;
    h.y = from.y;
    h.hurtT = 0;
    next("hush");
    G.emit("wordHush", { x: at.x, y: at.y, grade: w.grade });
  } else if (w.phase === "cut") {
    // straight through the middle of them, however high they are
    const k = min(1, w.t / WORD.cut),
      back = to.x === from.x,
      mid = max(from.y, at.y - 0.6);
    h.draw.t = w.t;
    h.x = back ? from.x + (at.x - from.x) * Math.sin(k * Math.PI) : from.x + (to.x - from.x) * k;
    h.y = (1 - k) * (1 - k) * from.y + 2 * k * (1 - k) * (2 * mid - (from.y + to.y) / 2) + k * k * to.y;
    if (k < 1) return;
    h.x = to.x;
    h.y = to.y;
    h.draw = null;
    h.atk = { kind: "sheathe", t: 0, active: [9, 9], dur: 0.26, cancel: 0.16, hit: new Set() };
    next("hush");
    G.emit("wordHush", { x: at.x, y: at.y, grade: w.grade });
  } else if (
    w.t >= (w.reply ? WORD.reply : WORD.hush) ||
    (w.t > WORD.least && (inp.word || inp.act || inp.parry || inp.jump))
  ) {
    G.word = null;
    if (w.grade === "smudge") return smudged(G, at, to.dir);
    h.atk.t = 0.06;
    h.inv = max(h.inv, 0.9);
    h.safe = at.boss ? h.safe : { x: h.x, y: h.y };
    struck(G, w, hurtFoe);
  }
}

/** The strokes of the storm: those of the sign that were painted, each when it comes, how it lies and how high. */
function stormOf({ sign: { s }, marks, at }) {
  const did = s.filter((_, i) => marks[i]),
    [slow, fast] = WORD.gaps;
  let t = 0;
  return did.map((q, i) => {
    if (i) t += slow + (fast - slow) * (i / (did.length - 1));
    const high = (i % 3) - 1;
    return { at: t, way: Math.atan2(q[3] - q[1], q[2] - q[0]), off: high * (at.boss ? 0.8 : 0.25) };
  });
}

function struck(G, { at: { e, boss, x, y }, to, grade, rank }, hurtFoe) {
  G.emit("wordDone", { x, y, dir: to.dir, kind: boss ? boss.id : e.kind, grade });
  const share = WORD[grade][rank],
    h = G.hero;
  if (grade === "perfect") {
    G.brush.lit = WORD.lit;
    const mends = h.hp < h.maxHp;
    if (mends) h.hp++;
    G.emit("wordLit", { x: h.x, y: h.y + 1, n: WORD.lit, mends });
  }
  // (a word is no crease, but it is felt twice as much by a Guardian that is folded over)
  if (boss) boss.hurt(Math.round(boss.maxHp * share), "word");
  else hurtFoe(G, e, share < 1 ? Math.ceil((e.maxHp ?? e.whole ?? e.hp) * share) : e.hp, "word", to.dir);
}
/** The page moves again, and Kit feels what was thrown back at it. */
function smudged(G, { x, y }, dir) {
  G.emit("wordFailed", { x, y, dir });
  G.hero.inv = 0;
  hurtHero(G, WORD.smudge, { x, y, by: "word" });
}
