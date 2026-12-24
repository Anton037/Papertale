// Can every page be finished, from everywhere the hero can get to, and can every glimmer and lost page be reached?
// A search over standing spots: from each spot, every form tries a set of moves (walks, jumps of several lengths,
// glides, charged leaps, stomps, dashes, refolds in the air) through the real game physics, without enemies or wind.
// Usage: node tools/reach.mjs [level-id ...]
import { createGame, STEP } from "../src/game/game.js";
import { makeHero } from "../src/game/hero.js";
import { floorBelow, touching } from "../src/game/world.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { pathToFileURL } from "node:url";

export const LEVELS = [...CHAPTER1.levels, ...CHAPTER2.levels];
const base = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false, form: null };

const spotKey = (x, y) => `${Math.round(x * 2)}:${Math.round(y)}`;

/** Move plans: functions of time (s) returning input, for one form. */
function plans(form, dash, straw) {
  const P = [];
  for (const dir of [-1, 1]) {
    for (const len of [0.12, 0.35, 0.8]) P.push((t) => ({ x: t < len ? dir : 0 }));
    for (const hold of [0.04, 0.12, 0.22, 2]) {
      P.push((t) => ({ x: dir, jump: t < 1 / 60, jumpHeld: t < hold }));
      // a run-up, then the jump
      P.push((t) => ({ x: dir, jump: t > 0.25 && t < 0.25 + 1 / 60, jumpHeld: t > 0.25 && t < 0.25 + hold }));
    }
    // jump straight up then drift
    P.push((t) => ({ x: t > 0.15 ? dir : 0, jump: t < 1 / 60, jumpHeld: true }));
    if (form === "crane") P.push((t) => ({ x: dir, jump: t < 1 / 60, jumpHeld: true }));
    if (form === "hare") {
      for (const c of [0.25, 0.6]) {
        P.push((t) => ({ down: t < c, x: t < c ? 0 : dir, jump: t >= c && t < c + 1 / 60, jumpHeld: true }));
        // the leap, then refold to the Crane at the top and glide on
        P.push((t) => ({
          down: t < c,
          x: t < c ? 0 : dir,
          jump: t >= c && t < c + 1 / 60,
          jumpHeld: true,
          form: t > c + 0.45 && t < c + 0.47 ? "crane" : null,
        }));
      }
    }
    if (form === "fox" && dash) {
      for (const at of [0.2, 0.35])
        P.push((t) => ({ x: dir, jump: t < 1 / 60, jumpHeld: true, act: t > at && t < at + 1 / 60 }));
      // a short hop and a low dash (through ice at the ground)
      P.push((t) => ({ x: dir, jump: t < 1 / 60, jumpHeld: t < 0.05, act: t > 0.1 && t < 0.1 + 1 / 60 }));
    }
    if (form === "fox")
      P.push((t) => ({ x: dir, jump: t < 1 / 60, jumpHeld: true, form: t > 0.33 && t < 0.35 ? "crane" : null }));
  }
  // the draw cut, where there is straw to fell
  if (form === "fox" && straw)
    for (const x of [-1, 1])
      P.push((t) => ({ x: t < 0.03 ? x : 0, act: t > 0.1 && t < 0.12, actHeld: t > 0.1 && t < 0.8 }));
  if (form === "hare") {
    P.push((t) => ({ jump: t < 1 / 60, jumpHeld: true, act: t > 0.3 && t < 0.3 + 1 / 60 }));
    P.push((t) => ({
      down: t < 0.5,
      jump: t >= 0.5 && t < 0.5 + 1 / 60,
      jumpHeld: true,
      act: t > 0.95 && t < 0.95 + 1 / 60,
    }));
  }
  P.push((t) => ({ down: true, jump: t < 1 / 60 })); // drop through a ledge
  // strike where it stands, and a jump with a strike at the top (lanterns open their gates)
  P.push((t) => ({ act: t < 1 / 60 }));
  P.push((t) => ({ jump: t < 1 / 60, jumpHeld: true, act: t > 0.22 && t < 0.22 + 1 / 60 }));
  // the Fox on reed walls: jump at a wall, cling, kick off; then either steer back to the same wall (climbing it)
  // or carry on across to the wall opposite (climbing between the two)
  if (form === "fox")
    for (const dir of [-1, 1])
      for (const [away, back] of [
        [0.12, true],
        [0.2, true],
        [9, false],
      ])
        P.push((t, G, st) => {
          const h = G.hero;
          st.to ??= dir;
          if (h.cling && (st.ta === undefined || t - st.ta > 0.2)) {
            st.ta = t;
            st.from = h.cling;
            return { x: -h.cling, jump: true, jumpHeld: true };
          }
          if (st.ta === undefined) return { x: dir, jump: t < 1 / 60, jumpHeld: true };
          const k = t - st.ta;
          return { x: k < away ? -st.from : back ? st.from : -st.from, jumpHeld: true };
        });
  // run to the very edge, then jump (as a player would), in every form's way
  for (const dir of [-1, 1])
    for (const extra of ["plain", "glide", "leap", "dash", "leapGlide"]) {
      if (
        (extra === "glide" && form !== "crane") ||
        (extra.startsWith("leap") && form !== "hare") ||
        (extra === "dash" && (form !== "fox" || !dash))
      )
        continue;
      P.push((t, G, st) => {
        const h = G.hero;
        if (st.at === undefined) {
          if (h.ground && floorBelow(G.L, h.x + dir * 0.45, h.y + 0.01, 1)) return { x: dir };
          st.at = t;
        }
        const k = t - st.at;
        if (extra === "leap")
          return { down: k < 0.6, x: k < 0.6 ? 0 : dir, jump: k >= 0.6 && k < 0.6 + 1 / 60, jumpHeld: true };
        if (extra === "leapGlide")
          return {
            down: k < 0.6,
            x: k < 0.6 ? 0 : dir,
            jump: k >= 0.6 && k < 0.6 + 1 / 60,
            jumpHeld: true,
            form: k > 1.05 && k < 1.07 ? "crane" : null,
          };
        return { x: dir, jump: k < 1 / 60, jumpHeld: true, act: extra === "dash" && k > 0.25 && k < 0.25 + 1 / 60 };
      });
    }
  // the Crane rides an updraft: glide into it, hover there, then glide on
  if (form === "crane")
    for (const dir of [-1, 1])
      for (const ride of [0.8, 1.6, 2.6])
        P.push((t, G, st) => {
          const h = G.hero;
          const inDraft = touching(G.L, h, ["^"]).has("^");
          if (inDraft && st.r === undefined) st.r = t;
          if (st.r !== undefined && t - st.r < ride) {
            // stay over the column: steer back toward where it was found
            st.cx ??= h.x;
            return { x: h.x < st.cx - 0.2 ? 1 : h.x > st.cx + 0.2 ? -1 : 0, jumpHeld: true };
          }
          return { x: dir, jump: t < 1 / 60, jumpHeld: true };
        });
  return P;
}

/**
 * Search the page. A state is a standing spot plus what has been opened so far (lit gates, broken ice and cracks), so
 * walking past a lantern without striking it is a different state from having struck it. Every state that can be
 * reached must still be able to reach the finish: one that can't is a soft lock (`stuck`).
 */
export function check(def, { spots = false } = {}) {
  const flat = { ...def, wind: null };
  const dash = def.chapter >= 2;
  const G = createGame(flat, { unlocks: { dash } });
  G.foes = [];
  // a bell can be struck again and again, a ferry comes back for whoever waits, and nothing chases anybody here
  G.ringFor = Infinity;
  G.slide = null;
  for (const p of G.platforms) if (p.ferry) Object.assign(p, { x0: p.lo, x1: p.hi, moored: true });
  for (const c of G.curtains) c.open = true; // (the wardens are taken as beaten)
  const forms = G.forms;
  const glimSeen = new Set();
  let pageSeen = false;
  let sims = 0;
  // What has been opened, as a sorted list of cells. Snow bridges grow back by themselves, so they never count.
  const openNow = () => [...G.L.broken].filter((k) => G.L.cells[k] !== "S").sort((a, b) => a - b);
  // the opened cells that matter between two columns: a gate matters at its own place and at its lantern's
  const lampX = new Map([...G.lanterns, ...G.bells].flatMap((l) => l.cells.map((k) => [k, l.x])));
  const matters = (k, x0, x1) => {
    const x = k % G.L.w,
      lx = lampX.get(k) ?? x;
    return (x >= x0 && x <= x1) || (lx >= x0 && lx <= x1);
  };
  const nearby = new Map(); // open list -> its answers so far (the same few lists are asked about over and over)
  const within = (open, x0, x1) => {
    if (!open.length) return "";
    if (!nearby.has(open)) nearby.set(open, new Map());
    const m = nearby.get(open),
      k = x0 * 4096 + x1;
    if (!m.has(k)) m.set(k, open.filter((c) => matters(c, x0, x1)).join());
    return m.get(k);
  };
  // one shared list for each set of opened cells
  const lists = new Map(),
    names = new Map(); // list -> its key, asked for once per move
  const opening = (cells) => {
    const list = [...new Set(cells)].sort((a, b) => a - b),
      k = list.join();
    if (!lists.has(k)) (lists.set(k, list), names.set(list, k));
    return lists.get(k);
  };

  /** One move from a spot with `open` opened: where it lands, what it newly opened, and how far it ranged. */
  function tryMove(n, open, form, plan) {
    // reset the world to this spot
    G.L.broken = new Set(open);
    for (const l of G.lanterns) l.lit = l.cells.length > 0 && l.cells.every((k) => G.L.broken.has(k));
    for (const b of G.bells) b.t = 0;
    G.crumbles.length = 0; // snow bridges stand whole again
    G.hero = makeHero(n.x, n.y, form);
    G.hero.ground = "#";
    G.state = "play";
    G.t = 0;
    G.hitstop = 0;
    G.boss = null;
    if (G.door) G.door.closed = false;
    for (const p of G.platforms) ((p.y = p.baseY), (p.load = 0));
    for (const g of G.glimmers) ((g.taken = g.drawn = false), (g.x = g.hx), (g.y = g.hy), (g.v = 0));
    if (G.page) G.page.taken = false;
    G.events.length = 0;
    sims++;
    const to = [];
    let x0 = n.x,
      x1 = n.x,
      left = false,
      t = 0;
    const added = () => openNow().filter((k) => !open.includes(k));
    // (thorns are no place to stand: they throw the hero off again)
    const land = () => touching(G.L, G.hero, ["x"]).size || to.push({ x: G.hero.x, y: G.hero.y, added: added() });
    const st = {};
    for (let i = 0; i < 5.5 / STEP; i++) {
      t += STEP;
      G.step(STEP, { ...base, ...plan(t, G, st) });
      const h = G.hero;
      x0 = Math.min(x0, h.x);
      x1 = Math.max(x1, h.x);
      const fell = G.events.some((e) => e.type === "pit");
      if (fell || G.events.some((e) => e.type === "hurt" || e.type === "die")) {
        // a lantern struck on the way into the ink stays lit
        if (fell && added().length) land();
        break;
      }
      G.events.length = 0;
      if (!h.ground) left = true;
      G.glimmers.forEach((g, gi) => g.taken && glimSeen.add(gi));
      if (G.page?.taken) pageSeen = true;
      if (G.state !== "play") break;
      if (left && h.ground && h.vy === 0 && t > 0.2) {
        land();
        break;
      }
      if (!left && t > 0.12 && Math.abs(h.vx) < 0.01 && h.ground && !h.charge && !h.hold) {
        land();
        if (t > 0.6) break;
      }
    }
    if (!left && G.hero.ground && G.state === "play") land();
    // the move only depends on what is open near its path (a strike or a lantern is never more than 2 cells off)
    return { x0: Math.floor(x0) - 3, x1: Math.floor(x1) + 3, done: G.state === "done", to };
  }

  // a move from a spot is tried again only when something near its path has been opened since
  const all = forms.flatMap((form) => plans(form, dash, G.L.cells.includes("u")).map((plan) => ({ form, plan })));
  const known = new Map();
  function* movesFrom(n, open) {
    const k = spotKey(n.x, n.y);
    if (!known.has(k))
      known.set(
        k,
        all.map(() => []),
      );
    const tried = known.get(k);
    for (let i = 0; i < all.length; i++) {
      let m = tried[i].find((m) => m.near === within(open, m.x0, m.x1));
      if (!m) {
        m = tryMove(n, open, all[i].form, all[i].plan);
        m.near = within(open, m.x0, m.x1);
        tried[i].push(m);
      }
      yield m;
    }
  }

  const states = new Map(); // key -> { x, y, open, from: states that lead here, ok }
  const queue = [];
  const push = (x, y, open, from) => {
    const k = `${spotKey(x, y)}|${names.get(open)}`;
    let s = states.get(k);
    if (!s) {
      s = { x, y, open, from: new Set(), ok: false };
      states.set(k, s);
      queue.push(s);
    }
    if (from) s.from.add(from);
  };
  push(G.start.x, G.start.y, opening([]));
  // carrying on from a page mark in a later visit: the lanterns before it are lit, but ice and cracks are whole again
  for (const m of G.marks) {
    push(m.x, m.y, opening(G.lanterns.filter((l) => l.x <= m.x).flatMap((l) => l.cells)));
  }
  const ends = [];
  for (let i = 0; i < queue.length; i++) {
    const s = queue[i];
    for (const m of movesFrom(s, s.open)) {
      if (m.done && ends.at(-1) !== s) ends.push(s);
      for (const to of m.to) {
        const open = to.added.length ? opening([...s.open, ...to.added]) : s.open;
        push(to.x, to.y, open, s);
      }
    }
    if (states.size > 60000) throw new Error(`${def.id}: too many states to search`);
  }
  // back from the finish: whatever isn't found this way can never get there
  for (const s of ends) s.ok = true;
  for (const s of ends) for (const f of s.from) if (!f.ok) ((f.ok = true), ends.push(f));
  const stuck = def.boss ? [] : [...new Set(queue.filter((s) => !s.ok).map((s) => spotKey(s.x, s.y)))];

  const missing = G.glimmers
    .map((g, i) => (glimSeen.has(i) ? null : `(${g.hx - 0.5},${Math.floor(g.hy)})`))
    .filter(Boolean);
  const seen = [...known.keys()].map((k) => k.split(":").map(Number)).map(([x, y]) => [x / 2, y]);
  const far = seen.reduce((a, b) => (b[0] > a[0] ? b : a), [0, 0]);
  return {
    id: def.id,
    far: far.join(),
    finished: def.boss ? "boss" : queue[0].ok,
    glimmers: `${glimSeen.size}/${G.glimmers.length}`,
    page: G.page ? pageSeen : "-",
    missing,
    stuck: stuck.map((k) => k.split(":").map(Number)).map(([x, y]) => `(${x / 2},${y})`),
    spots: seen.length,
    states: states.size,
    sims,
    ...(spots ? { list: seen } : {}),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const want = process.argv.slice(2);
  for (const def of LEVELS) {
    if (want.length && !want.includes(def.id)) continue;
    const t0 = Date.now();
    const r = check(def);
    console.log(JSON.stringify({ ...r, secs: Math.round((Date.now() - t0) / 100) / 10 }));
  }
}
