// The bug sweep: bots play every page with rough, random and nasty input (mashing, one ink art straight into the next,
// turning round mid-move, holding everything at once, restarting mid-fall) from spots all along the page, and
// check the game after every step for things that must never happen: a number gone NaN, the hero inside the ground
// or out of the page, a move or a fall that never ends, the hero hanging in the air, runaway shots, a creature
// falling forever, an error thrown. Each failure comes with its page, seed and time, so it replays exactly.
// Usage: node tools/sweep.mjs [level-id ...] [--runs N] [--sec S] [--seed N]
import { createGame, STEP } from "../src/game/game.js";
import { cellAt, isSolid } from "../src/game/world.js";
import { LEVELS } from "./reach.mjs";
import { pathToFileURL } from "node:url";
import { GREAT } from "../src/game/greatActs.js";

/** A small seeded random number generator (mulberry32), so a run can be replayed from its seed. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Bot styles. Each returns a function of (game, random) giving one step's input, with the same shape as the
 * input module's read(): x, down, jumpHeld, and one-step presses jump, act, parry and dodge.
 */
export const STYLES = {
  // mashes every button, flips direction often
  masher() {
    let x = 1,
      held = false;
    return (G, r) => {
      if (r() < 0.04) x = [-1, 0, 1][Math.floor(r() * 3)];
      if (r() < 0.05) held = !held;
      return {
        x,
        down: r() < 0.05,
        jumpHeld: held,
        jump: r() < 0.06,
        act: r() < 0.12,
        parry: r() < 0.08,
        dodge: r() < 0.06,
      };
    };
  },
  // one ink art straight into the next, cut short at any moment: wings, beats, plunges, great leaps, digging in
  painter() {
    let x = 1,
      art = 0,
      t = 0;
    return (G, r) => {
      t -= STEP;
      const first = t <= 0;
      if (first) ((art = Math.floor(r() * 5)), (t = 0.05 + r() * 0.7), (x = r() < 0.2 ? -x : x));
      if (art === 0) return { x, jump: first, jumpHeld: true };
      if (art === 1) return { x, jump: r() < 0.15, jumpHeld: r() < 0.5 };
      if (art === 2) return { x, down: true, act: first || r() < 0.03, jumpHeld: r() < 0.3 };
      if (art === 3) return { x: r() < 0.3 ? x : 0, down: true, jump: t < STEP * 2, jumpHeld: t < STEP * 2 };
      return { x, act: r() < 0.05, dodge: first && r() < 0.5, jumpHeld: r() < 0.5 };
    };
  },
  // runs through the page the way a player does: towards the finish, jumping at walls and gaps, attacking foes
  runner() {
    let dir = 1,
      lastX = null,
      stuckT = 0,
      hold = 0;
    return (G, r) => {
      const h = G.hero;
      if (lastX !== null && Math.abs(h.x - lastX) < 0.002) stuckT += STEP;
      else stuckT = 0;
      lastX = h.x;
      if (stuckT > 1.5 && r() < 0.02) dir = -dir;
      const jump = (h.ground && r() < 0.03) || (stuckT > 0.2 && r() < 0.1);
      if (jump) hold = 0.1 + r() * 0.5;
      hold -= STEP;
      return {
        x: dir,
        down: r() < 0.01,
        jumpHeld: hold > 0,
        jump,
        act: r() < 0.04,
        parry: r() < 0.03,
        dodge: r() < 0.01,
      };
    };
  },
  // the nastiest timings: a press every step for a while, everything held at once, turns on every step
  chaos() {
    let mode = 0,
      t = 0;
    return (G, r) => {
      t -= STEP;
      if (t <= 0) ((mode = Math.floor(r() * 4)), (t = 0.2 + r() * 1.2));
      if (mode === 0) return { x: 1, down: true, jumpHeld: true, jump: true, act: true, parry: true, dodge: true };
      if (mode === 1) return { x: Math.floor(G.t * 120) % 2 ? 1 : -1, act: true, jumpHeld: false };
      if (mode === 2)
        return {
          x: r() < 0.5 ? -1 : 1,
          down: true,
          jump: r() < 0.5,
          jumpHeld: true,
        };
      return { x: 0, dodge: r() < 0.5, parry: r() < 0.5 };
    };
  },
};

const BASE = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
const STATES = new Set(["play", "dead", "done", "won"]);
// how long one move may last before the hero counts as stuck in it (seconds of game time)
const MOVE_MAX = { atk: 2, dodge: 2, dash: 2, dive: 6, parry: 2 };

/** Standing spots along the page: the top of the ground in columns spread across it, with room above. */
export function spots(G, n, r) {
  const L = G.L;
  const out = [];
  for (let tries = 0; out.length < n && tries < n * 40; tries++) {
    const cx = 1 + Math.floor(r() * (L.w - 2));
    // (not inside a warden's curtain, nor half a step into one)
    if (G.curtains.some((c) => Math.abs(c.x - cx) <= 1)) continue;
    // the highest surface in the column with two free cells above it
    for (let cy = L.h - 3; cy >= 0; cy--)
      if (
        isSolid(L, cx, cy) &&
        // (the game never puts Kit back on a snow bridge: it may be gone)
        cellAt(L, cx, cy) !== "S" &&
        !isSolid(L, cx, cy + 1) &&
        !isSolid(L, cx, cy + 2) &&
        !isSolid(L, cx - 1, cy + 1) &&
        !isSolid(L, cx + 1, cy + 1)
      ) {
        out.push({ x: cx + 0.5, y: cy + 1 });
        break;
      }
  }
  return out;
}

function finiteAll(o, path, bad, depth = 0) {
  if (!o || depth > 2) return;
  for (const k in o) {
    const v = o[k];
    if (typeof v === "number") {
      if (!Number.isFinite(v)) bad.push(`${path}.${k}=${v}`);
    } else if (v && typeof v === "object" && !Array.isArray(v) && k !== "def" && k !== "L" && k !== "G")
      finiteAll(v, `${path}.${k}`, bad, depth + 1);
  }
}

/** True if the hero's box (a hair smaller than it is) overlaps a solid cell. */
function embedded(G) {
  const h = G.hero;
  const e = 0.06;
  const x0 = Math.floor(h.x - h.w / 2 + e),
    x1 = Math.floor(h.x + h.w / 2 - e),
    y0 = Math.floor(h.y + e),
    y1 = Math.floor(h.y + h.h - e);
  for (let cx = x0; cx <= x1; cx++)
    for (let cy = y0; cy <= y1; cy++) if (isSolid(G.L, cx, cy, G.extraSolid)) return `cell ${cx},${cy}`;
  return null;
}

/**
 * One episode: a fresh game on `def`, the hero dropped at `at`, `style`'s bot playing for `sec` seconds.
 * Returns a list of problems found (empty when all is well), each with the time it happened.
 */
export function episode(
  def,
  { seed = 1, style = "masher", sec = 20, at = null, restarts = true, practice = false, trace = null } = {},
) {
  const r = rng(seed);
  // the Guardians and creatures roll their own dice with Math.random: seed it too, so a run replays exactly
  const random = Math.random;
  Math.random = rng(seed ^ 0x9e3779b9);
  try {
    return play(def, r, { seed, style, sec, at, restarts, practice, trace });
  } finally {
    Math.random = random;
  }
}

function play(def, r, { seed, style, sec, at, restarts, practice, trace }) {
  const fresh = () => createGame(def, { unlocks: { dash: true }, practice });
  let G = fresh();
  const problems = [];
  const report = (what) => {
    if (problems.length < 5) problems.push({ page: def.id, seed, style, t: +G.t.toFixed(3), what });
  };
  const place = (p) => {
    if (!p) return;
    G.hero.x = p.x;
    G.hero.y = p.y;
    G.hero.safe = { x: p.x, y: p.y };
    G.checkpoint = { x: p.x, y: p.y };
  };
  place(at);
  let bot = STYLES[style]();
  const startFoes = G.foes.length;
  const moveT = {},
    moveOf = {};
  let lastPit = -9,
    pressedSincePit = false,
    bossT = 0,
    bossMode = null;
  let hangT = 0,
    deadT = 0,
    askedT = 0,
    steps = Math.round(sec / STEP);
  for (let i = 0; i < steps && problems.length < 5; i++) {
    const inp = { ...BASE, ...bot(G, r) };
    try {
      G.step(STEP, inp);
    } catch (err) {
      report(`threw: ${err && err.stack ? err.stack.split("\n").slice(0, 3).join(" | ") : err}`);
      break;
    }
    const h = G.hero;
    trace?.(G, inp);
    const bad = [];
    finiteAll(h, "hero", bad);
    for (const [j, e] of G.foes.entries()) finiteAll(e, `foe${j}(${e.kind})`, bad);
    for (const [j, s] of G.shots.entries()) finiteAll(s, `shot${j}`, bad);
    for (const [j, p] of G.platforms.entries()) finiteAll(p, `platform${j}`, bad);
    if (G.boss) finiteAll(G.boss, "boss", bad);
    if (!Number.isFinite(G.wind)) bad.push(`wind=${G.wind}`);
    if (bad.length) report(`not a number: ${bad.slice(0, 4).join(", ")}`);
    if (!STATES.has(G.state)) report(`unknown state ${G.state}`);
    if (G.state === "play") {
      const inGround = embedded(G);
      if (inGround) report(`hero inside the ground at ${h.x.toFixed(2)},${h.y.toFixed(2)} (${inGround})`);
      if (h.x < -0.5 || h.x > G.L.w + 0.5 || h.y < -4 || h.y > G.L.h + 30)
        report(`hero out of the page at ${h.x.toFixed(2)},${h.y.toFixed(2)}`);
      if (h.hp > h.maxHp || h.hp < 0) report(`hero hp ${h.hp}`);
      // a move that never ends
      // (the same move, not a chain of them: a new slash or slip is a new object)
      for (const k in MOVE_MAX) {
        moveT[k] = h[k] && h[k] === moveOf[k] ? (moveT[k] || 0) + STEP : 0;
        moveOf[k] = h[k];
        if (moveT[k] > MOVE_MAX[k]) {
          report(`stuck in ${k} for ${moveT[k].toFixed(2)} s`);
          moveT[k] = -1e9;
        }
      }
      // hanging still in the air
      if (!h.ground && Math.abs(h.vy) < 1e-4 && Math.abs(h.vx) < 1e-4 && G.hitstop <= 0) hangT += STEP;
      else hangT = 0;
      if (hangT > 1.5) {
        report(`hanging still in the air at ${h.x.toFixed(2)},${h.y.toFixed(2)}`);
        hangT = -1e9;
      }
    }
    deadT = G.state === "dead" ? deadT + STEP : 0;
    // (struck, down on its feet or into the ink, and under: the longest there is takes about 4 s if nothing is pressed)
    if (deadT > 4.5) report(`the fall never ends (${deadT.toFixed(2)} s)`);
    // a press gets on with it, once Kit has been down for a moment
    const asks = deadT > 1 && (inp.jump || inp.act || inp.dodge || inp.parry);
    askedT = deadT && (askedT || asks) ? askedT + STEP : 0;
    if (askedT > 0.6) report(`a press doesn't end the fall (${askedT.toFixed(2)} s)`);
    if (G.shots.length > 120) report(`${G.shots.length} shots in flight`);
    if (G.foes.length > startFoes) report(`creatures multiplied: ${G.foes.length} from ${startFoes}`);
    for (const e of G.foes)
      if (!e.dead && (e.y < -6 || e.y > G.L.h + 40))
        report(`a ${e.kind} fell out of the page at ${e.x.toFixed(1)},${e.y.toFixed(1)}`);
    if (G.boss && !(G.boss.hp >= 0)) report(`boss hp ${G.boss.hp}`);
    if (G.events.length > 400) report(`${G.events.length} events in one step`);
    // fairness: a fall into ink puts the hero somewhere safe and ignores the held direction for 0.3 s, so a second
    // fall can't follow straight after (only a new press can take the hero back in)
    for (const ev of G.events)
      if (ev.type === "pit") {
        const since = G.t - lastPit;
        if (since >= 0 && since < 0.29 && !pressedSincePit)
          report(`fell into ink again ${since.toFixed(2)} s after being put back`);
        lastPit = G.t;
        pressedSincePit = false;
      }
    if (inp.jump || inp.act || inp.dodge || inp.parry) pressedSincePit = true;
    // a walker is never inside the ground
    for (const e of G.foes)
      if (!e.dead && ["footman", "shield", "master", "still", "shade", "oni"].includes(e.kind)) {
        const cx = Math.floor(e.x),
          cy = Math.floor(e.y + 0.3);
        if (isSolid(G.L, cx, cy)) report(`a ${e.kind} inside the ground at ${e.x.toFixed(2)},${e.y.toFixed(2)}`);
      }
    // a Guardian never stays in one move for ever, and a won fight has a beaten Guardian
    if (G.boss && G.boss.state === "fight" && !G.boss.dead) {
      bossT = G.boss.mode === bossMode ? bossT + STEP : 0;
      bossMode = G.boss.mode;
      // (a great act may last until it blows over by itself)
      if (bossT > (GREAT[bossMode] ? GREAT[bossMode].over + 5 : 9)) {
        report(`the Guardian stuck in ${bossMode} for ${bossT.toFixed(1)} s`);
        bossT = -1e9;
      }
    }
    if (G.state === "won" && !(G.boss && G.boss.dead)) report("won without a beaten Guardian");
    for (const sh of G.shots)
      if (G.t - sh.born > 12) {
        report(`a shot in flight for ${(G.t - sh.born).toFixed(1)} s`);
        sh.born = G.t;
      }
    // a finished page or a won fight: start the page again from a new spot, like a player replaying it
    if (G.state === "done" || (G.state === "won" && G.stateT > 1)) {
      G = fresh();
      lastPit = -9;
      bot = STYLES[style]();
    }
    // restart mid-fall or mid-move now and then (hold R): a fresh game must start clean
    if (restarts && r() < 1 / (120 * 15)) {
      G = fresh();
      lastPit = -9;
      place(at);
      bot = STYLES[style]();
    }
    G.events.length = 0;
  }
  return problems;
}

/** Sweep one page: `runs` episodes with every bot style, from spots spread along the page. */
/** The options `sweep` gives its episode number `i` (to replay one with a trace). */
export function episodeOptions(def, { runs = 24, sec = 20, seed = 1 } = {}, i = 0) {
  const r = rng(seed * 7919 + def.id.charCodeAt(0) * 31 + def.id.charCodeAt(2));
  const at = spots(createGame(def), runs, r);
  const styles = Object.keys(STYLES);
  return {
    seed: seed * 1000 + i,
    style: styles[i % styles.length],
    sec,
    at: i % 3 === 0 ? null : at[i],
    practice: !!def.boss && i % 2 === 1,
  };
}

export function sweep(def, { runs = 24, sec = 20, seed = 1 } = {}) {
  const problems = [];
  for (let i = 0; i < runs; i++) problems.push(...episode(def, episodeOptions(def, { runs, sec, seed }, i)));
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const opt = (name, d) => {
    const i = args.indexOf(name);
    if (i < 0) return d;
    const v = Number(args[i + 1]);
    args.splice(i, 2);
    return v;
  };
  const runs = opt("--runs", 24),
    sec = opt("--sec", 20),
    seed = opt("--seed", 1);
  const ids = args.length ? args : LEVELS.map((d) => d.id);
  let total = 0;
  for (const id of ids) {
    const def = LEVELS.find((d) => d.id === id);
    if (!def) throw new Error(`no page ${id}`);
    const t0 = performance.now();
    const p = sweep(def, { runs, sec, seed });
    total += p.length;
    console.log(
      `${id} ${def.name}: ${p.length ? `${p.length} problem(s)` : "clean"} (${runs} runs x ${sec} s, ${((performance.now() - t0) / 1000).toFixed(1)} s)`,
    );
    for (const x of p) console.log(`  [${x.style} seed ${x.seed} t=${x.t}] ${x.what}`);
  }
  process.exitCode = total ? 1 : 0;
}
