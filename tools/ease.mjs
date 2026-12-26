// How comfortable is a page for a thumb? The search in reach.mjs says what can be done at all; this one plays each move
// again and again the way a person does it: from a little to the side, a little early or late, held too long or too short,
// steering towards the place it wants to reach. What comes out is how often it works, for every star, lost page and charm,
// and for the way through.
// Usage: node tools/ease.mjs [level-id ...]
import { pathToFileURL } from "node:url";
import { LEVELS, check } from "./reach.mjs";
import { cellAt, floorBelow, isSolid } from "../src/game/world.js";

const END = "gate";
/** The same dice each time. */
function dice(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Jump (at once, or at the edge) and steer to a place, looking up only every tenth of a second. */
function aim(x, y, dir, { edge, hold, leap, dash, ride, frost }) {
  return (t, G, st) => {
    const h = G.hero;
    if (st.at === undefined) {
      if (edge && t < 2.5 && h.ground && floorBelow(G.L, h.x + dir * (0.45 + (st.early ?? 0)), h.y + 0.01, 1))
        return { x: dir };
      st.at = t;
    }
    const k = t - st.at,
      from = leap ? 0.6 : 0;
    if (st.look === undefined || t - st.look > 0.14) {
      st.look = t;
      // (warm air on the way: stay in it until it has carried Kit well above where it is going)
      const cx = Math.floor(h.x),
        cy = Math.floor(h.y);
      const warm =
        ride && h.y < y + 3 && [0, 1, 2, -1].map((d) => cx + d * dir).find((c) => cellAt(G.L, c, cy) === "^");
      let mid = null;
      if (warm !== undefined && warm !== false) {
        let a = warm,
          b = warm;
        while (cellAt(G.L, a - 1, cy) === "^") a--;
        while (cellAt(G.L, b + 1, cy) === "^") b++;
        if (cellAt(G.L, warm, cy + 2) === "^" || h.vy > 1) mid = (a + b + 1) / 2;
      }
      const e = (mid ?? x) - h.x - h.vx * 0.08;
      st.x = Math.abs(e) < 0.3 ? 0 : Math.sign(e);
    }
    return {
      down: k < from,
      x: k < from ? 0 : st.x,
      jump: k >= from && k < from + 1 / 60,
      jumpHeld: k >= from && k < from + hold,
      act: frost
        ? k > 0.12 &&
          !h.dash &&
          !h.dashUsed &&
          [1, 2, 3].some((d) => cellAt(G.L, Math.floor(h.x + dir * d), Math.floor(h.y + 0.5)) === "X")
        : dash && k > 0.25 && k < 0.25 + 1 / 60,
    };
  };
}

/** Walk to a spot, stop there, and go down: through a ledge, or with the mallet through cracked ground. */
const down = (x, pound) => (t, G, st) => {
  const h = G.hero,
    e = x - h.x;
  if (st.at === undefined && Math.abs(e) > 0.5 && t < 2) return { x: Math.sign(e) };
  st.at ??= t;
  const k = t - st.at - 0.15;
  if (!pound) return { down: k > 0, jump: k > 0.04 && k < 0.04 + 1 / 60 };
  return { jump: k > 0 && k < 1 / 60, jumpHeld: k > 0 && k < 0.3, down: k > 0.3, act: k > 0.32 && k < 0.32 + 1 / 60 };
};

/** For every find on a page, and for its gate: how often each step on the best way there works out (0 to 1). */
export function ease(def, { tries = 24 } = {}) {
  return check(def, { marks: false, ease: (search) => rate(def, search, tries) });
}

function rate(def, { G, states, tryMove }, tries) {
  const L = G.L,
    roll = dice(7),
    opened = new Set(states.flatMap((s) => s.open));
  // ---- a stretch of ground one can walk along counts as one place ----
  const floor = (cx, y) => floorBelow(L, cx + 0.5, y + 0.01, 1) || opened.has((y - 1) * L.w + cx);
  L.broken = new Set();
  const wall = (cx, y) => isSolid(L, cx, y) && !opened.has(y * L.w + cx);
  const names = new Map();
  const place = (x, y0, on) => {
    if (on) return `ferry ${G.platforms.indexOf(on)}`;
    const y = Math.round(y0);
    let cx = Math.floor(x);
    const k = `${cx},${y}`;
    if (names.has(k)) return names.get(k);
    if (!floor(cx, y)) cx = floor(Math.floor(x - 0.4), y) ? Math.floor(x - 0.4) : Math.floor(x + 0.4);
    let a = cx,
      b = cx;
    while (floor(a - 1, y) && !wall(a - 1, y)) a--;
    while (floor(b + 1, y) && !wall(b + 1, y)) b++;
    const name = `${a}-${b},${y}`;
    if (floor(Math.floor(x), y)) names.set(k, name);
    return name;
  };
  // ---- every known move from one place to another, or to a find ----
  const from = new Map(); // place -> goal -> moves
  const note = (a, goal, move) => {
    if (a === goal) return;
    if (!from.has(a)) from.set(a, new Map());
    const m = from.get(a);
    if (!m.has(goal)) m.set(goal, []);
    m.get(goal).push(move);
  };
  const finds = new Set([
    END,
    ...G.glimmers.map((g, i) => `star ${i} (${Math.floor(g.hx)},${Math.floor(g.hy)})`),
    ...(G.page ? ["page"] : []),
    ...(G.keepsake ? ["charm"] : []),
  ]);
  for (const s of states) {
    s.place ??= place(s.x, s.y, s.on);
    for (const e of s.out) {
      const move = { s, plan: e.plan, land: e.land };
      if (e.to) {
        e.to.on ??= e.land.on;
        note(s.place, place(e.land.x, e.land.y, e.land.on), move);
      } else note(s.place, END, move);
      for (const g of e.got) (finds.add(g), note(s.place, g, move));
    }
  }
  const spot = (name) =>
    name
      .match(/\((\d+),(\d+)\)/)
      ?.slice(1)
      .map(Number);
  const whereIs = (goal) =>
    goal === "page"
      ? [G.page.x, G.page.y]
      : goal === "charm"
        ? [G.keepsake.x, G.keepsake.y]
        : spot(goal)?.map((v) => v + 0.5);
  const play = (goal, { s, plan }) => {
    let dx = (roll() - 0.5) * 2.4;
    while (Math.abs(dx) > 0.05 && place(s.x + dx, s.y, s.on) !== s.place) dx *= 0.6;
    const hand = { dx, early: roll() * 1.5 - 0.15, pace: 1 + (roll() - 0.5) * 0.5 };
    const m = tryMove(s, s.open, plan, hand);
    if (goal === END) return m.done;
    if (!m.to.length && !m.done) return (lost++, false);
    if (m.got.includes(goal)) return true;
    return m.to.some((t) => place(t.x, t.y, t.on) === goal);
  };
  let lost = 0; // tries that ended in the ink or on thorns
  const known = new Map(),
    falls = new Map();
  const odds = (a, goal) => {
    const key = `${a}>${goal}`;
    if (known.has(key)) return known.get(key);
    const all = from.get(a).get(goal),
      some = [];
    const pick = (n, list) => {
      for (let i = 0; i < Math.min(n, list.length); i++)
        some.push(list[Math.floor(((i + 0.5) * list.length) / Math.min(n, list.length))]);
    };
    const byPlan = Map.groupBy(all, (m) => m.plan);
    for (const list of byPlan.values()) pick(2, list);
    const spots = [...new Map(all.map((m) => [m.s, m])).values()];
    const seen = some.length;
    pick(6, spots);
    for (const m of some.splice(seen)) {
      const [x, y] = whereIs(goal) ?? (m.land ? [m.land.x, m.land.y] : [G.finish.x, G.finish.y]);
      const dir = Math.sign(x - m.s.x) || 1;
      for (const edge of [false, true])
        for (const how of [
          { hold: 0.12 },
          { hold: 0.35 },
          ...(G.arts.includes("wings") ? [{ hold: 9 }] : []),
          ...(G.arts.includes("moon") ? [{ hold: 0.5, leap: true }] : []),
          ...(L.cells.includes("^") || L.cells.includes("z") ? [{ hold: 9, ride: true }] : []),
          ...(def.chapter >= 2 ? [{ hold: 0.4, dash: true }] : []),
          ...(L.cells.includes("k")
            ? [
                { hold: 9, frost: true },
                { hold: 0.4, frost: true },
              ]
            : []),
        ])
          some.push({ s: m.s, plan: aim(x, y, dir, { edge, ...how }) });
      if (y < m.s.y - 0.5)
        for (const at of [x - 0.4, x, x + 0.4])
          for (const pound of G.arts.includes("moon") ? [false, true] : [false])
            some.push({ s: m.s, plan: down(at, pound) });
    }
    let best = 0;
    const rated = [];
    for (const m of some) {
      let n = 0;
      for (let i = 0; i < 8; i++) n += play(goal, m);
      rated.push({ m, n });
      best = Math.max(best, n / 8);
    }
    // (nobody knows the one best way beforehand: the few that work best count together)
    const top = rated.toSorted((p, q) => q.n - p.n).slice(0, 5);
    let n = 0;
    lost = 0;
    for (const { m } of top) for (let i = 0; i < tries; i++) n += play(goal, m);
    best = n / (tries * top.length);
    known.set(key, best);
    falls.set(key, lost / (tries * top.length));
    return best;
  };
  /** The way that takes the fewest tries, from a place to all others (or until `to` is reached). */
  const ways = (start, to) => {
    const cost = new Map([[start, { c: 0, way: [] }]]),
      done = new Set();
    for (;;) {
      let a = null;
      for (const [k, v] of cost) if (!done.has(k) && (a === null || v.c < cost.get(a).c)) a = k;
      if (a === null || a === to) return cost;
      done.add(a);
      for (const goal of from.get(a)?.keys() ?? []) {
        if (done.has(goal) || (to && finds.has(goal) && goal !== to)) continue;
        const p = odds(a, goal);
        if (!p) continue;
        const c = cost.get(a).c + 1 / p - 0.98;
        if (!(cost.get(goal)?.c <= c)) cost.set(goal, { c, way: [...cost.get(a).way, { from: a, to: goal, p }] });
      }
    }
  };
  const first = ways(place(G.start.x, G.start.y));
  const out = {};
  const sum = (r) => ({ worst: Math.min(1, ...r.way.map((w) => w.p)), hard: r.way.filter((w) => w.p < 0.85).map((w) => `${w.from} > ${w.to}: ${Math.round(w.p * 100)}% (${Math.round(falls.get(`${w.from}>${w.to}`) * 100)}% hurt)`) }); // prettier-ignore
  for (const goal of finds) {
    const r = first.get(goal);
    if (!r) {
      out[goal] = { worst: 0, hard: ["no way"] };
      continue;
    }
    out[goal] = sum(r);
    if (goal === END) continue;
    const back = ways(r.way.at(-1).from, END).get(END);
    out[goal].back = back ? sum(back) : { worst: 0, hard: ["no way"] };
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const want = process.argv.slice(2);
  for (const def of LEVELS) {
    if (def.boss || (want.length && !want.includes(def.id))) continue;
    const t0 = Date.now(),
      r = ease(def);
    console.log(`${def.id}  (${Math.round((Date.now() - t0) / 1000)} s)`);
    for (const [goal, { worst, hard, back }] of Object.entries(r))
      console.log(`  ${String(Math.round(worst * 100)).padStart(3)}%  ${goal}  ${hard.join("; ")}${back?.hard.length ? `  BACK ${back.hard.join("; ")}` : ""}`); // prettier-ignore
  }
}
