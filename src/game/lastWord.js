// The last word. A stroke of ink fills while Kit fights without being hit: a perfect parry counts double, the same blow
// over and over counts half, and a hit taken washes a little of it off again. A full one is Kit's to keep until it is
// used. Then a red seal
// lies beside the buttons, and pressing it with somebody near stops the page: Kit says what there is to say, goes through
// them in one black stroke, and whoever it was goes up in ink. (Wardens, elites and Guardians are left standing, hurt.)
import { CHARM, inkGain, inkLost } from "./charms.js";
import { cellAt, isSolid } from "./world.js";

export const WORD = {
  full: 12,
  parry: 2,
  blow: 1,
  same: 0.5, // the same stroke as the one before
  lost: 2, // what a hit washes off: one parry's worth
  scratch: 0.5, // a blow that only glances off a Guardian
  dries: 10, // left alone this long, a stroke that isn't full runs out again...
  run: 0.5, // ...this much a second
  waits: 0.6, // a press is remembered this long while Kit is busy
  reach: 7,
  high: 4.5,
  past: 1.9, // how far behind them Kit comes to stand
  say: 1.25, // how long the page holds its breath
  least: 0.4, // ...at least, for a player who presses on
  cut: 0.11,
  hush: 0.8, // ...and how long it stays quiet after the stroke
  reply: 1.5, // ...when whoever was struck has something to say to that
  elite: 0.45, // the share of its ink an elite loses
  warden: 0.3,
  boss: 0.06, // (a tenth took a third off the length of their fights)
};
const NOT_KITS = new Set(["parry", "fall", "ink", "ice", "slip", "word"]);
const ELITE = new Set(["master", "still", "shade", "oni"]);
const { max, min, abs, sign, floor } = Math;

export const freshWord = () => ({ ink: 0, move: null, at: 0, want: 0 });
export const wordFull = (G) => G.brush.ink >= WORD.full;

function gain(G, n, parry = false) {
  const w = G.brush;
  if (G.word || wordFull(G) || G.hush) return;
  w.at = G.t;
  w.ink = min(WORD.full, w.ink + inkGain(G, n, parry));
  if (wordFull(G)) G.emit("wordFull", { x: G.hero.x, y: G.hero.y + 0.6 });
}
export const wordParry = (G) => gain(G, WORD.parry, true);
export const wordSlip = (G) => gain(G, CHARM.swallowInk);
/** A blow has landed. (A parry's own blow has been counted, a fall is nobody's, and a slip only brushes past.) */
export function wordBlow(G, how, scratch = false) {
  if (NOT_KITS.has(how)) return;
  const move = how === "slash" ? G.hero.atk?.move || how : how,
    w = G.brush;
  gain(G, scratch ? WORD.scratch : move === w.move ? WORD.same : WORD.blow);
  w.move = move;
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
  G.word = { phase: "say", t: 0, at, from: { x: h.x, y: h.y }, to, reply: false, shown: 0 };
  G.emit("wordSaid", { x: h.x, y: h.y + 1, kind: at.boss ? at.boss.id : at.e.kind, boss: !!at.boss });
  return true;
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
    next("cut");
    h.hold = 0;
    h.draw = { t: 0, x0: h.x, hit: new Set(), word: true };
    G.emit("wordCut", { x: at.x, y: at.y, from: from.x, to: to.x, dir: to.dir });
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
    G.emit("wordHush", { x: at.x, y: at.y });
  } else if (
    w.t >= (w.reply ? WORD.reply : WORD.hush) ||
    (w.t > WORD.least && (inp.word || inp.act || inp.parry || inp.jump))
  ) {
    G.word = null;
    h.atk.t = 0.06;
    h.inv = max(h.inv, 0.9);
    h.safe = at.boss ? h.safe : { x: h.x, y: h.y };
    struck(G, at, to.dir, hurtFoe);
  }
}

function struck(G, { e, boss, x, y }, dir, hurtFoe) {
  G.emit("wordDone", { x, y, dir, kind: boss ? boss.id : e.kind });
  if (boss) {
    // (a word is no crease, but it is felt twice as much by a Guardian that is folded over)
    boss.hurt(Math.round(boss.maxHp * WORD.boss), "word");
    return;
  }
  const share = e.kind === "warden" ? WORD.warden : ELITE.has(e.kind) ? WORD.elite : 1;
  hurtFoe(G, e, share < 1 ? Math.ceil(e.maxHp * share) : e.hp, "word", dir);
}
