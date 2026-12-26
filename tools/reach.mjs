// Can every page be finished, from everywhere the hero can get to, and can every glimmer and lost page be reached?
// A search over standing spots: from each spot, Kit tries a set of moves (walks, jumps of several lengths,
// glides, charged leaps, pounds, dashes, wings opened late) through the real game physics, without enemies or wind.
// Usage: node tools/reach.mjs [level-id ...]
import { createGame, STEP } from "../src/game/game.js";
import { makeHero } from "../src/game/hero.js";
import { patrol } from "../src/game/foes.js";
import { cellAt, floorBelow, touching } from "../src/game/world.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { pathToFileURL } from "node:url";

export const LEVELS = [...CHAPTER1.levels, ...CHAPTER2.levels];
const base = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };

const spotKey = (x, y) => `${Math.round(x * 2)}:${Math.round(y)}`;

/** Move plans: functions of time (s) returning input, for what Kit can do on the page. */
function plans(arts, dash, { straw, frost }) {
  const P = [];
  const wings = arts.includes("wings"),
    moon = arts.includes("moon");
  for (const dir of [-1, 1]) {
    for (const len of [0.12, 0.35, 0.8]) P.push((t) => ({ x: t < len ? dir : 0 }));
    // (held through the fall, a jump goes on as a glide where Kit has wings; let go at 0.35 s it is the plain jump)
    for (const hold of wings ? [0.04, 0.12, 0.22, 0.35, 9] : [0.04, 0.12, 0.22, 9]) {
      P.push((t) => ({ x: dir, jump: t < 1 / 60, jumpHeld: t < hold }));
      // a run-up, then the jump
      P.push((t) => ({ x: dir, jump: t > 0.25 && t < 0.25 + 1 / 60, jumpHeld: t > 0.25 && t < 0.25 + hold }));
    }
    // off an edge and straight back in under it
    P.push((t, G, st) => {
      if (!G.hero.ground) st.off ??= t;
      return { x: st.off === undefined ? dir : t - st.off < 0.06 ? 0 : -dir };
    });
    // jump straight up then drift
    P.push((t) => ({ x: t > 0.15 ? dir : 0, jump: t < 1 / 60, jumpHeld: t < 0.35 }));
    if (wings) P.push((t) => ({ x: t > 0.15 ? dir : 0, jump: t < 1 / 60, jumpHeld: true }));
    if (moon)
      for (const c of [0.25, 0.6])
        for (const glide of [false, true])
          P.push((t) => ({
            down: t < c,
            x: t < c ? 0 : dir,
            jump: t >= c && t < c + 1 / 60,
            jumpHeld: glide || t < c + 0.5,
          }));
    if (dash) {
      for (const at of [0.2, 0.35])
        P.push((t) => ({ x: dir, jump: t < 1 / 60, jumpHeld: t < 0.4, act: t > at && t < at + 1 / 60 }));
      // a short hop and a low dash (through ice at the ground)
      P.push((t) => ({ x: dir, jump: t < 1 / 60, jumpHeld: t < 0.05, act: t > 0.1 && t < 0.1 + 1 / 60 }));
      // from the edge, one dash after another: each bloom of ice gone through lets Kit dash again
      if (frost)
        for (const glide of [false, true])
          P.push((t, G, st) => {
            const h = G.hero;
            if (st.at === undefined) {
              if (h.ground && floorBelow(G.L, h.x + dir * (0.45 + (st.early ?? 0)), h.y + 0.01, 1)) return { x: dir };
              st.at = t;
            }
            const k = t - st.at,
              ice = [1, 2, 3].some((d) => cellAt(G.L, Math.floor(h.x + dir * d), Math.floor(h.y + 0.5)) === "X");
            return {
              x: dir,
              jump: k < 1 / 60,
              jumpHeld: glide || k < 0.4,
              act: k > 0.12 && ice && !h.dash && !h.dashUsed,
            };
          });
    }
  }
  // the great stroke, where there is straw to fell
  if (straw)
    for (const x of [-1, 1])
      P.push((t) => ({ x: t < 0.03 ? x : 0, act: t > 0.1 && t < 0.12, actHeld: t > 0.1 && t < 0.8 }));
  if (moon) {
    const pound = (at) => (t) => ({ down: t > at - 0.05, act: t > at && t < at + 1 / 60 });
    P.push((t) => ({ jump: t < 1 / 60, jumpHeld: t < 0.3, ...pound(0.3)(t) }));
    P.push((t) => ({
      jump: t >= 0.5 && t < 0.5 + 1 / 60,
      jumpHeld: t < 0.95,
      ...pound(0.95)(t),
      down: t < 0.5 || t > 0.9,
    }));
  }
  P.push((t) => ({ down: t < 0.1, jump: t > 0.04 && t < 0.04 + STEP * 0.9 })); // drop through a ledge
  // strike where it stands, and a jump with a strike at the top (lanterns open their gates)
  P.push((t) => ({ act: t < 1 / 60 }));
  P.push((t) => ({ jump: t < 1 / 60, jumpHeld: t < 0.3, act: t > 0.22 && t < 0.22 + 1 / 60 }));
  // reed walls: jump at a wall, cling, kick off; then either steer back to the same wall (climbing it)
  // or carry on across to the wall opposite (climbing between the two)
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
        if (st.ta === undefined) return { x: dir, jump: t < 1 / 60, jumpHeld: t < 0.4 };
        const k = t - st.ta;
        return { x: k < away ? -st.from : back ? st.from : -st.from, jumpHeld: k < 0.4 };
      });
  // run to the very edge, then jump (as a player would), in every way there is
  for (const dir of [-1, 1])
    for (const extra of ["plain", "glide", "leap", "dash", "leapGlide"]) {
      if (
        (extra === "glide" && !wings) ||
        (extra.startsWith("leap") && !moon) ||
        (extra === "leapGlide" && !wings) ||
        (extra === "dash" && !dash)
      )
        continue;
      P.push((t, G, st) => {
        const h = G.hero;
        if (st.at === undefined) {
          if (h.ground && floorBelow(G.L, h.x + dir * (0.45 + (st.early ?? 0)), h.y + 0.01, 1)) return { x: dir };
          st.at = t;
        }
        const k = t - st.at;
        if (extra.startsWith("leap"))
          return {
            down: k < 0.6,
            x: k < 0.6 ? 0 : dir,
            jump: k >= 0.6 && k < 0.6 + 1 / 60,
            jumpHeld: k < 1 || extra === "leapGlide",
          };
        return {
          x: dir,
          jump: k < 1 / 60,
          jumpHeld: k < 0.4 || extra === "glide",
          act: extra === "dash" && k > 0.25 && k < 0.25 + 1 / 60,
        };
      });
    }
  // riding an updraft: glide into it, hover there, then glide on
  if (wings)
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
export function check(def, { spots = false, marks = true, routes = null, foes = false, ease = null } = {}) {
  // (a wind at Kit's back is a way over, so in the air it blows whenever it is wanted; one against Kit can be waited out)
  let G = null;
  const back = (def.winds || []).filter((z) => z.power > 0);
  const tail = (t, x) => (G && !G.hero.ground && back.find((z) => x > z.x0 && x < z.x1)?.power) || 0;
  const flat = { ...def, wind: back.length ? tail : null, rings: null };
  const dash = def.chapter >= 2;
  G = createGame(flat, { unlocks: { dash } });
  G.steady = true; // (whoever waits a beat has either paint underfoot, and any vent blowing)
  // (asked for with `foes`: whose reach each move comes into, one bit for each fighter, to find the ways past them)
  const zones = foes
    ? G.foes.filter((e) => e.ring === undefined && !["warden", "icicle"].includes(e.kind)).map((e) => zoneOf(G, e))
    : [];
  G.foes = [];
  // a bell can be struck again and again, a ferry comes back for whoever waits
  G.ringFor = Infinity;
  for (const p of G.platforms) if (p.ferry) Object.assign(p, { x0: p.lo, x1: p.hi, moored: true });
  for (const c of G.curtains) c.open = true; // (the wardens are taken as beaten)
  const glimmers = G.glimmers; // (one that has been reached is taken off the page: every step asks after each that is left)
  const glimSeen = new Set();
  let pageSeen = false,
    charmSeen = false;
  let sims = 0;
  // What has been opened, as a sorted list of cells. Snow bridges grow back by themselves, so they never count.
  const openNow = () => [...G.L.broken].filter((k) => !"Sk".includes(G.L.cells[k])).sort((a, b) => a - b);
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
  function tryMove(n, open, plan, hand = null) {
    // reset the world to this spot
    G.L.broken = new Set(open);
    for (const l of G.lanterns) l.lit = l.cells.length > 0 && l.cells.every((k) => G.L.broken.has(k));
    for (const b of G.bells) b.t = 0;
    G.frost.length = 0;
    G.crumbles.length = 0; // snow bridges stand whole again
    G.hero = makeHero(n.x + (hand?.dx ?? 0), n.y);
    G.hero.ground = "#";
    if (ease) G.glimmers = glimmers;
    G.state = "play";
    G.t = 0;
    G.hitstop = 0;
    G.boss = null;
    G.shots.length = 0; // (a Guardian woken by an earlier move may have left some)
    if (G.door) G.door.closed = false;
    for (const p of G.platforms) ((p.y = p.baseY), (p.load = 0));
    for (const g of G.glimmers) ((g.taken = g.drawn = false), (g.x = g.hx), (g.y = g.hy), (g.v = 0));
    if (G.page) G.page.taken = false;
    if (G.keepsake) G.keepsake.taken = false;
    G.charm = null;
    G.events.length = 0;
    sims++;
    const to = [];
    let x0 = n.x,
      x1 = n.x,
      left = false,
      met = 0,
      t = 0;
    const added = () => openNow().filter((k) => !open.includes(k));
    // (thorns are no place to stand: they throw the hero off again)
    const land = () =>
      touching(G.L, G.hero, ["x"]).size ||
      to.push({ x: G.hero.x, y: G.hero.y, added: added(), t, on: G.hero.platform });
    const st = hand ? { early: hand.early } : {},
      pace = hand?.pace ?? 1;
    for (let i = 0; i < (hand ? 8 : 5.5) / STEP; i++) {
      t += STEP;
      G.step(STEP, { ...base, ...plan(t * pace, G, st) });
      const h = G.hero;
      x0 = Math.min(x0, h.x);
      x1 = Math.max(x1, h.x);
      zones.forEach((z, i) => h.x > z.x0 && h.x < z.x1 && h.y > z.y0 && h.y < z.y1 && (met |= 1 << i));
      if (G.events.length) {
        const fell = G.events.some((e) => e.type === "pit");
        if (fell || G.events.some((e) => e.type === "hurt" || e.type === "die")) {
          // a lantern struck on the way into the ink stays lit
          if (fell && added().length) land();
          break;
        }
        G.events.length = 0;
      }
      if (!h.ground) left = true;
      if (!ease && G.glimmers.some((g) => g.taken)) {
        for (const g of G.glimmers) if (g.taken) glimSeen.add(g);
        G.glimmers = glimmers.filter((g) => !glimSeen.has(g));
      }
      if (G.page?.taken) pageSeen = true;
      if (G.keepsake?.taken) charmSeen = true;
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
    return {
      x0: Math.floor(x0) - 3,
      x1: Math.floor(x1) + 3,
      done: G.state === "done",
      met,
      to,
      ...(ease ? { got: found() } : {}),
    };
  }
  /** What this move has picked up. */
  const found = () => [
    ...glimmers.flatMap((g, i) => (g.taken ? [`star ${i} (${Math.floor(g.hx)},${Math.floor(g.hy)})`] : [])),
    ...(G.page?.taken ? ["page"] : []),
    ...(G.keepsake?.taken ? ["charm"] : []),
  ];

  // a move from a spot is tried again only when something near its path has been opened since
  const all = plans(G.arts, dash, { straw: G.L.cells.includes("u"), frost: G.L.cells.includes("k") });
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
        m = { ...tryMove(n, open, all[i]), plan: i };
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
      s = { x, y, open, from: new Set(), ok: false, out: [] };
      states.set(k, s);
      queue.push(s);
    }
    if (from) s.from.add(from);
    return s;
  };
  push(G.start.x, G.start.y, opening([]));
  // carrying on from a page mark in a later visit: the lanterns before it are lit, but ice and cracks are whole again
  for (const m of marks ? G.marks : []) {
    push(m.x, m.y, opening(G.lanterns.filter((l) => l.x <= m.x).flatMap((l) => l.cells)));
  }
  const ends = [];
  for (let i = 0; i < queue.length; i++) {
    const s = queue[i];
    for (const m of movesFrom(s, s.open)) {
      if (m.done && ends.at(-1) !== s) ends.push(s);
      for (const to of m.to) {
        const open = to.added.length ? opening([...s.open, ...to.added]) : s.open;
        const next = push(to.x, to.y, open, s);
        if (routes) s.out.push({ to: next, plan: m.plan, t: to.t });
        if (foes) s.out.push({ to: next, met: m.met });
        if (ease) s.out.push({ to: next, plan: all[m.plan], land: to, got: m.got });
      }
      if (ease && m.done) s.out.push({ to: null, plan: all[m.plan], got: m.got });
      if (foes && m.done) s.out.push({ to: null, met: m.met });
    }
    if (states.size > 60000) throw new Error(`${def.id}: too many states to search`);
  }
  if (routes) return routes.map((r) => quickest(queue, r, all));
  if (ease) return ease({ G, states: queue, tryMove });
  if (foes) return zones.map((z, i) => ({ ...z, past: wayPast(queue[0], 1 << i) }));
  // back from the finish: whatever isn't found this way can never get there
  for (const s of ends) s.ok = true;
  for (const s of ends) for (const f of s.from) if (!f.ok) ((f.ok = true), ends.push(f));
  const stuck = def.boss ? [] : [...new Set(queue.filter((s) => !s.ok).map((s) => spotKey(s.x, s.y)))];

  const missing = glimmers.filter((g) => !glimSeen.has(g)).map((g) => `(${g.hx - 0.5},${Math.floor(g.hy)})`);
  const seen = [...known.keys()].map((k) => k.split(":").map(Number)).map(([x, y]) => [x / 2, y]);
  const far = seen.reduce((a, b) => (b[0] > a[0] ? b : a), [0, 0]);
  return {
    id: def.id,
    far: far.join(),
    finished: def.boss ? "boss" : queue[0].ok,
    glimmers: `${glimSeen.size}/${glimmers.length}`,
    page: G.page ? pageSeen : "-",
    charm: G.keepsake ? charmSeen : "-",
    missing,
    stuck: stuck.map((k) => k.split(":").map(Number)).map(([x, y]) => `(${x / 2},${y})`),
    spots: seen.length,
    states: states.size,
    sims,
    ...(spots ? { list: seen } : {}),
  };
}

/** Where a fighter can get at Kit without leaving its ground: its whole beat, a blow's length more, a jump's height up. */
function zoneOf(G, e) {
  const { lo, hi } = e.speed ? patrol(G, e) : { lo: e.x, hi: e.x };
  return { kind: e.kind, x: e.home.x, y: e.home.y, x0: lo - 2.5, x1: hi + 2.5, y0: e.y - 1.5, y1: e.y + 3.6 };
}
/** Is there a way from here to the finish that never comes into the reach of the fighter with this bit? */
function wayPast(first, bit) {
  const seen = new Set([first]);
  for (const s of seen)
    for (const e of s.out) {
      if (e.met & bit) continue;
      if (!e.to) return true;
      seen.add(e.to);
    }
  return false;
}

/**
 * The quickest way over the page this search knows, from the first standing spot `from(x, y)` holds for to the first
 * `to(x, y)` does: a list of { x, y, open, plan, t }, each the spot a move starts from, the move, and how long it takes.
 */
function quickest(states, { from, to }, all) {
  const best = new Map(),
    todo = [];
  for (const s of states) if (from(s.x, s.y) && !todo.length) (best.set(s, { t: 0, way: [] }), todo.push(s));
  const done = new Set();
  while (todo.length) {
    let i = 0;
    for (let k = 1; k < todo.length; k++) if (best.get(todo[k]).t < best.get(todo[i]).t) i = k;
    const [s] = todo.splice(i, 1);
    if (done.has(s)) continue;
    done.add(s);
    const b = best.get(s);
    if (to(s.x, s.y)) return { t: b.t, way: b.way };
    for (const e of s.out) {
      const t = b.t + e.t;
      if (best.has(e.to) && best.get(e.to).t <= t) continue;
      best.set(e.to, { t, way: [...b.way, { x: s.x, y: s.y, open: s.open, plan: all[e.plan], t: e.t }] });
      todo.push(e.to);
    }
  }
  return null;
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
