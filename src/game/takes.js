// Takedowns and executions: how Kit finishes somebody, the counterpart of lastFall.js. A takedown is only a picture: now
// and then a blow that would have felled a fighter anyway does it in style, more often the stronger it was. An execution is
// earned. Every round of parry and answer that Kit gets through unhurt makes it likelier that the next one leaves the other
// with its guard down for good; then Strike, close by, ends it, whatever ink it had left. Either way the page stands still
// for the two of them (`G.take`). Who goes where, and when, is here; how it looks is in render/takes.js.
import { isSolid, cellAt } from "./world.js";
import { stopFor } from "./lastFall.js";
import { FALL } from "./falls.js";

const { max, min, abs, sign, floor, sin, PI } = Math;
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => k * k * (3 - 2 * k);
const out = (k) => 1 - (1 - k) * (1 - k);
/** How far along `t` is from a to b, 0 to 1. */
const span = (t, a, b) => max(0, min(1, (t - a) / (b - a)));

export const TAKE = {
  reach: 2.6, // how near a fighter has to be for either
  strike: 2.9, // ...and for Strike to end one that stands there with its guard down
  // how often a last blow becomes a takedown
  chance: { foe: 0.16, trained: 0.3, elite: 0.6, warden: 0.85 },
  rests: 5, // seconds before the next one (but the strong always have theirs)
  // the odds that a guard drops for good. A parry alone hardly ever does it...
  parry: 0.012,
  // ...a blow into the opening after it does the oftener, the more such rounds have gone by without a scratch
  rounds: [0, 0.01, 0.05, 0.1, 0.16, 0.24],
  rank: { foe: 1, trained: 1, elite: 0.65, warden: 0.55 }, // (the strong keep theirs up longer)
  again: 25, // seconds before a guard can drop again
  bare: { foe: 1.7, trained: 1.6, elite: 1.45, warden: 1.6 }, // how long it stays down
  early: 0.2, // a Strike this soon was still meant for the opening, and does nothing
};

/**
 * Each way to do it. `len`: how long it takes; `kill`: when it is over with them; `fall`: how the body goes down then (see
 * falls.js; "gone": nothing of it is left); `at`: what is seen and heard on the way; `beyond` / `behind` / `above`: how
 * much room it needs past them, behind Kit, and over their heads.
 */
export const TAKES = {
  // through them in one line; nothing seems to have happened, until the last ink is flicked off the tail
  iai: { len: 0.95, kill: 0.74, fall: "cut", beyond: 2.2, at: { ready: 0.02, cut: 0.17, flick: 0.66 } },
  // up into the air with them, once round, and down again
  sky: { len: 1.2, kill: 0.94, fall: "flat", above: 3, at: { up: 0.1, turn: 0.44, down: 0.8, land: 0.94 } },
  // from high above, with the mallet
  mallet: { len: 0.92, kill: 0.6, fall: "flat", above: 2.4, at: { leap: 0.1, land: 0.6 } },
  // the tail round their middle, and over Kit's back
  toss: { len: 0.95, kill: 0.64, fall: "thrown", behind: 2, at: { grab: 0.14, heave: 0.26, land: 0.64 } },
  // on its last legs: one paw is enough
  push: { len: 1.2, kill: 0.88, fall: "drops", at: { touch: 0.84 } },
  // set going like a top, until it has no spin left
  top: { len: 1.35, kill: 1.22, fall: "drops", at: { whip: 0.08, hum: 0.2, wobble: 0.95 } },
  // it is only paper: folded once, twice, three times, and let fly
  crane: { len: 1.15, kill: 0.74, fall: "gone", at: { fold: 0.12, fold2: 0.31, fold3: 0.5, fly: 0.74 } },
  // ---- executions ----
  // a leap up before the moon, and one stroke down
  moon: { len: 2.35, kill: 1.95, fall: "cut", beyond: 1.8, above: 2.6, exec: true, at: { dark: 0.02, leap: 0.32, moon: 0.62, cut: 1.14, flick: 1.82 } }, // prettier-ignore
  // for once all nine of them
  tails: { len: 2.2, kill: 1.62, fall: "ink", exec: true, at: { dark: 0.02, tails: 0.2, lash: 0.98, burst: 1.62 } },
  // a ring of ink is painted round their feet, and the page takes them
  sink: { len: 2.35, kill: 1.78, fall: "sunk", deep: true, exec: true, at: { dark: 0.02, ring: 0.22, open: 0.5, gulp: 1.05, close: 1.78 } }, // prettier-ignore
};
// what follows from the blow that did it: up out of a rising stroke, round out of a ring (the rest of the time, anything)
const AFTER = {
  rise: ["sky"],
  wheel: ["sky"],
  ring: ["top"],
  blot: ["mallet"],
  over: ["mallet", "crane"],
  under: ["toss", "sky"],
  low: ["toss", "top"],
  line: ["iai"],
  answer: ["iai"],
  parry: ["toss", "push"],
};
const DOWNS = Object.keys(TAKES).filter((k) => !TAKES[k].exec);
const EXECS = Object.keys(TAKES).filter((k) => TAKES[k].exec);

const TRAINED = new Set(["blade", "lancer", "shinobi"]);
const ELITE = new Set(["master", "still", "shade", "oni"]);
const NEVER = new Set(["crow", "icicle"]);
export const rankOf = (e) =>
  e.kind === "warden" ? "warden" : ELITE.has(e.kind) ? "elite" : TRAINED.has(e.kind) ? "trained" : "foe";
/** Does it hold a guard that can drop? (Whoever throws things has none.) */
const guards = (e) => !!e.mode && !NEVER.has(e.kind) && !e.green;

export const freshFlow = () => ({ rounds: 0, parried: false, hits: 0, last: -99, took: -99, way: "", exec: "" });

/** Kit's run of rounds without a scratch (a hit since the last one, and it begins again). */
function flowOf(G) {
  const f = G.flow;
  if (f.hits !== G.stats.hits) Object.assign(f, { hits: G.stats.hits, rounds: 0, parried: false });
  return f;
}
const rests = (G) => G.t - G.flow.last < TAKE.again || !!G.take || G.state !== "play";

/** Kit has parried a blow of `e`'s. */
export function flowParry(G, e) {
  const f = flowOf(G);
  f.parried = true;
  if (!guards(e) || e.hp <= 0 || rests(G) || Math.random() >= TAKE.parry * TAKE.rank[rankOf(e)]) return;
  G.bared = e; // (it is in the middle of its own step: the guard drops in the next)
}
/** Kit's blow goes into an opening of `e`'s: is that the round after which its guard doesn't come up again? */
export function flowBlow(G, e, how) {
  const f = flowOf(G);
  if (how !== "slash" || !f.parried || !guards(e) || e.mode !== "open" || e.jolted) return false;
  f.parried = false;
  f.rounds++;
  const odds = TAKE.rounds[min(f.rounds, TAKE.rounds.length - 1)] * TAKE.rank[rankOf(e)];
  return !rests(G) && Math.random() < odds;
}

/** Its weapon sinks, and it with it. */
export function bare(G, e) {
  stopFor(e);
  Object.assign(e, { mode: "bare", mt: 0, bareFor: TAKE.bare[rankOf(e)], guard: 0, left: 0, strikes: 0, took: 0, steps: 0 }); // prettier-ignore
  e.ctr = e.glint = null;
  G.flow.last = G.t;
  G.emit("bare", { x: e.x, y: e.y + e.h, kind: e.kind, len: e.bareFor });
}
/** One step of standing there like that. Returns true once it has got hold of itself again. */
export function bareStep(G, e, dt) {
  e.vx *= Math.pow(0.0005, dt);
  if (e.mt < e.bareFor) return false;
  G.emit("bareOver", { x: e.x, y: e.y + e.h, kind: e.kind });
  return true;
}
/** Whoever stands near Kit with its guard down. */
export function bareNear(G) {
  const h = G.hero;
  let best = null;
  for (const e of G.foes)
    if (e.mode === "bare" && !e.dead && abs(e.x - h.x) < TAKE.strike && abs(e.y - h.y) < 1.6)
      if (!best || abs(e.x - h.x) < abs(best.x - h.x)) best = e;
  return best;
}

/** Strike is pressed beside somebody whose guard is down. Returns the input as the rest of the game is to see it. */
export function executes(G, inp) {
  if (G.bared) {
    const e = G.bared;
    G.bared = null;
    if (!e.dead && e.hp > 0 && !G.take) bare(G, e);
  }
  if (!inp.act) return inp;
  const e = bareNear(G),
    h = G.hero;
  if (!e) return inp;
  const free = h.stunT <= 0 && !h.locked && !h.dodge && !h.dash && !h.draw && !h.dive && !h.stomp;
  if (e.mt > TAKE.early && free) {
    const way = pick(G, e, EXECS, G.flow.exec);
    G.flow.exec = way;
    start(G, e, way);
  }
  return { ...inp, act: false };
}

/** The blow `how` has just taken the last of `e`'s ink: does Kit make something of it? */
export function takesDown(G, e, how) {
  const h = G.hero,
    f = G.flow;
  if (G.take || G.boss || G.hush || G.state !== "play" || NEVER.has(e.kind)) return !!G.take && G.take.e === e;
  if ((how !== "slash" && how !== "parry") || G.brush.falls?.length) return false;
  const rank = rankOf(e);
  if (!h.ground || h.platform || abs(h.y - e.y) > 0.3 || abs(h.x - e.x) > TAKE.reach + e.w / 2) return false;
  if (e.vy > 1 || e.dig || !stands(G, e.x, e.y)) return false;
  if ((rank === "foe" || rank === "trained") && G.t - f.took < TAKE.rests) return false;
  if (Math.random() >= TAKE.chance[rank]) return false;
  const way = pick(G, e, DOWNS, f.way, AFTER[how === "parry" ? how : h.atk?.move]);
  f.way = way;
  start(G, e, way);
  return true;
}

/** Ground to stand on at (x, y), and air over it. */
function stands(G, x, y) {
  const cx = floor(x),
    cy = floor(y + 0.01),
    under = isSolid(G.L, cx, cy - 1, G.extraSolid) || cellAt(G.L, cx, cy - 1) === "=";
  return under && !isSolid(G.L, cx, cy, G.extraSolid) && !isSolid(G.L, cx, cy + 1, G.extraSolid);
}
/** Level ground all the way from `x0` to `x1`. */
function level(G, x0, x1, y) {
  for (let x = min(x0, x1); x < max(x0, x1); x += 0.4) if (!stands(G, x, y)) return false;
  return stands(G, max(x0, x1), y);
}
/** Is the ground at (x, y) thick enough for somebody to go down in? */
function deep(G, x, y) {
  for (let cy = floor(y + 0.01) - 1, n = 0; n < 3; n++, cy--)
    for (const d of [-1, 0, 1]) if (!"#R".includes(cellAt(G.L, floor(x) + d, cy))) return false;
  return true;
}
/** How far level ground goes from `x` towards `dir`, less half of Kit: at most `most`. */
function room(G, x, dir, y, most = 5) {
  let r = 0;
  while (r < most && stands(G, x + dir * (r + 0.36), y)) r += 0.05;
  return x + dir * r;
}
/** How much air there is over somebody's head at `x`, and over Kit beside it, up to `most`. */
function air(G, x, y, most, dir) {
  let a = 1;
  while (
    a < most &&
    ![-0.6, 0, 0.6, -dir * 1.1, -dir * 1.8].some((d) => isSolid(G.L, floor(x + d), floor(y + a), G.extraSolid))
  )
    a += 0.5;
  return a;
}

/** One of `ways` there is room for, and not the same as `last` time; more often than not one of `after`. */
function pick(G, e, ways, last, after = []) {
  const h = G.hero,
    dir = sign(e.x - h.x) || h.face,
    fits = ways.filter((k) => {
      const T = TAKES[k];
      if (T.beyond && !level(G, e.x, e.x + dir * (T.beyond + 0.4), e.y)) return false;
      if (T.behind && !level(G, e.x, e.x - dir * (side(e) + T.behind + 0.6), e.y)) return false;
      if (T.deep && !deep(G, e.x, e.y)) return false;
      return !T.above || air(G, e.x, e.y, 6, dir) >= T.above + e.h + 0.6;
    });
  const other = fits.length > 1 ? fits.filter((k) => k !== last) : fits,
    best = Math.random() < 0.6 ? other.filter((k) => after.includes(k)) : [],
    from = best.length ? best : other;
  return from[floor(Math.random() * from.length)];
}
/** How far from their middle Kit stands for it. */
const side = (e) => 0.75 + e.w / 2;

/** (Exported for tests and pictures: the game gets here by takesDown and executes.) */
export function start(G, e, way) {
  const h = G.hero,
    dir = sign(e.x - h.x) || h.face;
  G.take = {
    way,
    e,
    dir,
    t: 0,
    len: TAKES[way].len,
    exec: !!TAKES[way].exec,
    killed: false,
    begun: false,
    done: new Set(),
    y: e.y,
    x: e.x, // where the two of them were...
    x0: h.x,
    y0: h.y,
    near: e.x - dir * side(e), // ...and Kit's place beside it
    high: min(3.4, air(G, e.x, e.y, 6, dir) - e.h - 0.3), // how far up there is room to go
    // (and between these two there is ground to stand on: a step or a wall at Kit's back stays where it is)
    from: min(h.x, e.x, room(G, dir > 0 ? h.x : e.x, -1, e.y)),
    to: max(h.x, e.x, room(G, dir > 0 ? e.x : h.x, 1, e.y)),
    stood: h.ground,
  };
}

function begins(G) {
  const T = G.take,
    h = G.hero;
  T.begun = true;
  stopFor(T.e);
  if (T.e.mode) T.e.mode = "kata";
  T.e.taking = true;
  T.e.vy = 0;
  T.e.stuck = false;
  T.e.face = -T.dir;
  T.e.flash = -9;
  for (const k of ["wind", "butt", "crouch", "stun", "stagger", "hopFor", "fend"]) if (T.e[k]) T.e[k] = 0;
  T.e.leaping = T.e.skids = false;
  T.e.ctr = null;
  Object.assign(h, {
    atk: null,
    parry: null,
    dash: null,
    dive: null,
    draw: null,
    stomp: null,
    vx: 0,
    vy: 0,
    face: T.dir,
  });
  Object.assign(h, { chain: 0, charge: 0, hold: 0, buffer: 0, hurtT: 0, landT: 0, inv: max(h.inv, 0.1) });
  h.gliding = h.glided = false;
  h.want.act = h.want.parry = h.want.dodge = 0;
  G.emit("take", { way: T.way, at: "begin", x: T.e.x, y: T.y, dir: T.dir, exec: T.exec });
}

/** A stroke of the tail, for the look of it. */
const paint = (h, move, dur = 0.3) =>
  (h.atk = { kind: "slash", move, n: 3, heavy: true, t: 0, active: [9, 9], dur, cancel: 9, hit: new Set() });
const LASHES = {
  sky: { up: "rise", turn: "wheel", down: "over" },
  toss: { grab: "under" },
  top: { whip: "ring" },
  crane: { fold: "over", fold2: "under", fold3: "over" },
  sink: { ring: "low" },
};

/** One step of it. Returns true once the page goes on. `press`: a button has gone down. */
export function takeStep(G, dt, press, fell) {
  const T = G.take,
    h = G.hero,
    { e, way } = T,
    at = TAKES[way].at;
  if (!T.begun) begins(G);
  const was = T.t;
  T.t += dt;
  // (the page's own clock stands still: a body has to fall by this one)
  if (T.killed) e.deadT -= dt;
  e.mt += dt;
  if (h.atk && (h.atk.t += dt) > h.atk.dur) h.atk = null;
  for (const k in at)
    if (T.t >= at[k] && !T.done.has(k)) {
      T.done.add(k);
      const move = LASHES[way]?.[k];
      if (move) paint(h, move);
      if (k === "flick") h.atk = { kind: "sheathe", t: 0, active: [9, 9], dur: 0.3, cancel: 9, hit: new Set() };
      G.emit("take", { way, at: k, x: e.x, y: e.y, dir: T.dir, exec: T.exec });
    }
  const x = h.x;
  MOVES[way](T, T.t, h, e);
  h.x = max(T.from, min(T.to, h.x));
  // (nothing moves by it, but its legs go by its speed)
  h.vx = dt > 0 && h.ground && !h.draw ? (h.x - x) / dt : 0;
  if (abs(h.vx) < 9) h.runPhase += abs(h.x - x) * 0.13;
  if (!T.killed && T.t >= TAKES[way].kill) kill(G, fell);
  // (once it is over with them a press is enough to be on the way)
  if (T.t < T.len && !(press && T.killed && was > TAKES[way].kill + 0.12)) return false;
  end(G);
  return true;
}

/** How a body lies, for each way it can go. */
function kill(G, fell) {
  const T = G.take,
    { e, dir } = T,
    fall = TAKES[T.way].fall;
  T.killed = true;
  e.y = T.y;
  e.taken = T.way;
  e.executed = T.exec;
  fell(e, "take");
  if (T.exec) Object.assign(G.flow, { rounds: 0, parried: false, last: G.t });
  G.flow.took = G.t;
  if (fall === "ink") return void ((e.worded = true), (e.fall = null));
  if (fall === "gone" || fall === "sunk") {
    e.fall = { way: "drops", dir, t: 9, gone: true };
    e.sunk = true;
    return;
  }
  e.fall = { way: fall, dir: T.way === "toss" ? -dir : dir, t: 0, down: true, hit: null };
  // (it has stood there long enough)
  if (fall === "cut") e.deadT = G.t - FALL.still;
}

/** The page goes on, with Kit on its feet. */
function end(G) {
  const T = G.take,
    h = G.hero;
  G.take = null;
  Object.assign(h, { atk: null, draw: null, stomp: null, hold: 0, vx: 0, vy: 0, y: T.y, landT: 0 });
  h.ground = T.stood || "#";
  h.inv = max(h.inv, T.exec ? 1 : 0.6);
  // (nobody falls upon Kit in the same moment)
  for (const o of G.foes) if (!o.dead && o.cd !== undefined) o.cd = max(o.cd, 0.35);
}

/** Something else has ended the page's stillness (Kit has fallen): whoever was being finished is finished. */
export function dropTake(G, fell) {
  const T = G.take;
  G.take = G.bared = null;
  if (T && !T.killed) fell(T.e, "slash");
}

/** Kit walks up to its place beside them, in the first moments. */
const steps = (T, t, h, till, to = T.near) => {
  const k = ease(span(t, 0, till));
  h.x = lerp(T.x0, to, k);
  h.y = lerp(T.y0, T.y, min(1, k * 1.6));
  h.ground = T.stood || "#";
};
/** From (x0, y0) to (x1, y1) in a bow `up` high. */
const bow = (h, k, x0, y0, x1, y1, up) => {
  h.x = lerp(x0, x1, k);
  h.y = lerp(y0, y1, k) + up * 4 * k * (1 - k);
  h.ground = k > 0 && k < 1 ? null : "#";
};

const MOVES = {
  iai(T, t, h, e) {
    const far = T.x + T.dir * (side(e) + 1.1);
    e.kata = "guard";
    h.y = T.y;
    h.hold = t < 0.17 ? 9 : 0;
    if (t < 0.17) return;
    const k = span(t, 0.17, 0.27);
    h.x = lerp(T.x0, far, k);
    h.draw = k < 1 ? { t: t - 0.17, x0: T.x0, hit: new Set(), word: true } : null;
  },
  sky(T, t, h, e) {
    const top = T.y + T.high;
    e.kata = "flung";
    // (they go up fast, hang there, and come down much faster)
    e.y = t < 0.8 ? lerp(T.y, top, out(span(t, 0.12, 0.42))) - 0.25 * span(t, 0.5, 0.8) : lerp(top - 0.25, T.y, span(t, 0.82, 0.94) ** 2); // prettier-ignore
    if (t < 0.18) return steps(T, t, h, 0.12);
    const by = T.x - T.dir * 1.05;
    if (t < 0.92) {
      h.x = lerp(T.near, by, span(t, 0.18, 0.4));
      h.y = lerp(T.y, top + 0.35, out(span(t, 0.18, 0.46)));
      h.ground = null;
      h.vy = t < 0.46 ? 8 : 0;
      return;
    }
    const k = span(t, 0.92, 1.12);
    h.x = lerp(by, T.near - T.dir * 0.5, k);
    h.y = lerp(top + 0.35, T.y, k * k);
    h.vy = k < 1 ? -8 : 0;
    h.ground = k < 1 ? null : "#";
    if (k >= 1 && !T.landed) h.landT = T.landed = 0.18;
  },
  mallet(T, t, h, e) {
    const top = T.y + e.h + min(2.1, T.high);
    e.kata = t < 0.36 ? "reel" : "cower";
    if (t < 0.1) return steps(T, t, h, 0.1);
    h.ground = null;
    if (t < 0.46) {
      const k = out(span(t, 0.1, 0.46));
      h.x = lerp(T.near, T.x - T.dir * 0.75, k);
      h.y = lerp(T.y, top, k);
      h.vy = 0;
      return;
    }
    if (t < 0.6) {
      h.stomp ||= { hit: new Set() };
      h.y = lerp(top, T.y + 0.35, span(t, 0.48, 0.6) ** 2);
      return;
    }
    h.stomp = null;
    bow(h, span(t, 0.66, 0.88), T.x - T.dir * 0.75, T.y + 0.35, T.near - T.dir * 0.4, T.y, 0.45);
  },
  toss(T, t, h, e) {
    e.kata = "flung";
    steps(T, t, h, 0.12);
    // over Kit's back in one great bow, and down on theirs
    const k = span(t, 0.26, 0.64),
      q = k * k * (1.6 - 0.6 * k),
      to = T.near - T.dir * (side(e) + 0.55);
    e.x = lerp(T.x, to, q);
    e.y = T.y + sin(q * PI) * 2.1;
    if (t > 0.72) h.face = -T.dir;
  },
  push(T, t, h, e) {
    e.kata = "limp";
    steps(T, t, h, 0.42, T.near + T.dir * 0.12);
  },
  top(T, t, h, e) {
    e.kata = "spun";
    if (t < 0.45) return steps(T, t, h, 0.08);
    // (a few steps back, to have a look at it)
    h.x = lerp(T.near, T.near - T.dir * 0.55, ease(span(t, 0.45, 0.75)));
  },
  crane(T, t, h, e) {
    e.kata = "stiff";
    steps(T, t, h, 0.1);
  },
  moon(T, t, h, e) {
    const top = T.y + T.high + 0.5,
      up = T.x - T.dir * 1.5;
    e.kata = t < 1.14 ? "looks" : "guard";
    if (t < 0.32) {
      steps(T, t, h, 0.2);
      h.charge = t > 0.14 ? 0.5 : 0;
      return;
    }
    h.charge = 0;
    if (t < 1.14) {
      const k = out(span(t, 0.32, 0.72));
      h.ground = null;
      h.x = lerp(T.near, up, k);
      h.y = lerp(T.y, top, k) - 0.18 * span(t, 0.72, 1.14) ** 2;
      h.vy = 0;
      return;
    }
    const k = span(t, 1.14, 1.22);
    h.x = lerp(up, T.x + T.dir * (side(e) + 0.7), k);
    h.y = lerp(top - 0.18, T.y, k);
    h.ground = k < 1 ? null : "#";
  },
  tails(T, t, h, e) {
    e.kata = t < 0.98 ? "limp" : "flung";
    steps(T, t, h, 0.3, T.x - T.dir * (side(e) + 0.95));
    e.y = T.y + 0.75 * out(span(t, 1, 1.25)) + (t > 1.3 ? sin(t * 60) * 0.02 : 0);
  },
  sink(T, t, h, e) {
    e.kata = t < 0.55 ? "limp" : "sinks";
    steps(T, t, h, 0.2, T.x - T.dir * (side(e) + 0.75));
    const k = span(t, 0.55, 1.75);
    // (in jerks: it still tries to get out)
    e.y = T.y - (e.h + 0.9) * (k + sin(k * PI * 5) * 0.045 * (1 - k));
    e.x = T.x + sin(t * 13) * 0.05 * (1 - k);
    if (t > 1.95) h.face = -T.dir;
  },
};
