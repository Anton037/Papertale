// The things along the way that Kit can set going: temple bells that wake painted bridges, straw walls for the great stroke,
// the ferry, the avalanche, and the hidden fox shrines. (Map letters: t bell, e painted bridge, u straw wall, m ferry,
// q and Q where an avalanche starts and where it is spent, h fox shrine.)
import { cellAt } from "./world.js";

export const RING = 8; // how long a bell's bridges hold
const FERRY = 4.2; // cells a second
const FERRY_W = 3.4;
const BOW = 0.8; // stand still this long by a shrine
export const SLIDE = { start: 8, speed: 7.1, faster: 0.3, chase: 15, near: 5.5, far: 11.5, warn: 0.5 }; // the avalanche (see avalanche())

export function makeWonders(G, L) {
  const at = (ch) => L.ents.filter((e) => e.ch === ch);
  G.ringFor = RING;
  G.bells = at("t").map((e) => ({
    x: e.x,
    y: e.y,
    t: 0,
    cells: [],
    box: { x0: e.x - 0.65, x1: e.x + 0.65, y0: e.y + 0.4, y1: e.y + 2.2 },
  }));
  // each stroke of paint wakes to the bell nearest to it
  for (let k = 0; k < L.cells.length; k++) {
    if (L.cells[k] !== "e") continue;
    const x = (k % L.w) + 0.5,
      y = Math.floor(k / L.w);
    const far = (b) => Math.abs(b.x - x) + Math.abs(b.y - y) * 0.1;
    // (the last bell before it, that is: a bell wakes the way on. Steps up behind the first one are that one's too)
    const before = G.bells.filter((b) => b.x <= x);
    const bell = before.length
      ? before.reduce((a, b) => (b.x > a.x ? b : a))
      : G.bells.reduce((a, b) => (!a || far(b) < far(a) ? b : a), null);
    bell?.cells.push(k);
  }
  for (const e of at("m")) {
    // the ferry sails its whole pool, from bank to bank, level with the lower one
    let lo = e.cx,
      hi = e.cx + 1;
    while (cellAt(L, lo - 1, 0) === "w") lo--;
    while (cellAt(L, hi, 0) === "w") hi++;
    G.platforms.push({
      x0: lo + 0.1,
      x1: lo + 0.1 + FERRY_W,
      y: e.y,
      baseY: e.y,
      load: 0,
      dx: 0,
      ferry: true,
      lo: lo + 0.1,
      hi: hi - 0.1,
      v: 0,
      dir: 1,
      empty: 0,
    });
  }
  G.shrines = at("h").map((e) => ({ x: e.x, y: e.y, t: 0, found: !!G.shrineFound }));
  // (a slope may let go more than once along a page: each start has its own end, and G.slide is the one to run from now)
  const ends = at("Q").sort((a, b) => a.x - b.x);
  G.slides = at("q")
    .sort((a, b) => a.x - b.x)
    .map((e, i) => ({ from: e.x, to: ends[i].x, y: e.y, x: null, t: 0, over: false, back: null }));
  G.slide = G.slides[0] || null;
  /** A straw wall met by the great stroke: the whole of it falls in two. */
  G.fell = (cx, cy) => {
    if (cellAt(L, cx, cy) !== "u") return;
    let y0 = cy,
      y1 = cy;
    while (cellAt(L, cx, y0 - 1) === "u") y0--;
    while (cellAt(L, cx, y1 + 1) === "u") y1++;
    for (let y = y0; y <= y1; y++) L.broken.add(y * L.w + cx);
    G.emit("strawCut", { x: cx + 0.5, y0, y1: y1 + 1 });
  };
}

export function strikeBell(G, b) {
  if (b.t > G.ringFor - 0.4) return;
  b.t = G.ringFor;
  for (const k of b.cells) G.L.broken.add(k);
  G.hitstop = Math.max(G.hitstop, 0.05);
  G.emit("bell", { x: b.x, y: b.y + 1.4 });
}

/** A try after a fall: the bells are still, the ferry is home, the snow lies where it lay. */
export function resetWonders(G) {
  for (const b of G.bells) hush(G, b);
  for (const p of G.platforms)
    if (p.ferry) Object.assign(p, { x0: p.lo, x1: p.lo + FERRY_W, v: 0, dx: 0, dir: 1, empty: 0 });
  for (const s of G.slides) if (!s.over) s.x = null;
}
function hush(G, b) {
  b.t = 0;
  for (const k of b.cells) G.L.broken.delete(k);
}

/** Before the hero moves: what it may be standing on. */
export function moveFerries(G, dt) {
  const h = G.hero;
  for (const p of G.platforms) {
    if (!p.ferry || p.moored) continue;
    const on = h.platform === p && !!h.ground;
    const end = p.hi - FERRY_W;
    if (on) {
      // it sets off for the bank ahead of whoever steps aboard
      if (!p.rode && (p.x0 <= p.lo + 0.01 || p.x0 >= end - 0.01)) {
        p.dir = p.x0 < (p.lo + end) / 2 ? 1 : -1;
        G.emit("ferry", { x: h.x, y: p.y });
      }
      p.empty = 0;
    } else {
      // left alone (a hop doesn't count), it drifts to the bank the hero is on
      p.empty += dt;
      if (p.empty > 1.2) p.dir = h.x < (p.lo + p.hi) / 2 ? -1 : 1;
    }
    p.on = on || p.empty < 1.2;
    p.rode = p.on && (on || !!p.rode);
    p.v += (p.dir * FERRY - p.v) * Math.min(1, dt * 2.5);
    const was = p.x0;
    // (it only moves with somebody aboard, or to fetch somebody)
    p.x0 = Math.max(p.lo, Math.min(end, p.x0 + (p.on || p.empty > 1.2 ? p.v * dt : 0)));
    p.x1 = p.x0 + FERRY_W;
    p.dx = p.x0 - was;
    if (!p.dx) p.v = 0;
  }
}

/**
 * The avalanche: past its mark the slope lets go behind the hero. Close up it is a little slower than a run, and the
 * further it is left behind the faster it comes, so it settles some six cells behind a runner, in plain sight; whoever it
 * catches is carried back to where it began.
 */
function avalanche(G, dt) {
  const h = G.hero;
  // (one that is done with, or was climbed round, hands over to the next)
  if (G.slide?.x === null || G.slide?.over) G.slide = G.slides.find((q) => h.x < q.to && !q.over) || G.slides.at(-1);
  const s = G.slide;
  if (!s || s.over) return;
  if (s.x === null) {
    if (h.x < s.from || h.x > s.to || Math.abs(h.y - s.y) > 6) return;
    s.x = s.from - SLIDE.start;
    s.t = 0;
    s.missed = false;
    s.back = { x: s.from - 2.5, y: s.y };
    G.emit("avalanche", { x: h.x, y: h.y });
  }
  s.t += dt;
  if (s.t < SLIDE.warn) return;
  const gap = h.x - s.x;
  const behind = Math.min(1, Math.max(0, (gap - SLIDE.near) / (SLIDE.far - SLIDE.near)));
  const speed = SLIDE.speed + SLIDE.faster * G.slides.indexOf(s);
  s.x += (speed + (SLIDE.chase - speed) * behind) * dt;
  // (it takes whoever stands on the slope with it)
  for (const e of G.foes)
    if (!e.dead && e.x > s.from && e.x < s.x && e.y < s.y + 6) Object.assign(e, { dead: true, deadT: G.t });
  if (s.x >= s.to) {
    s.over = true;
    s.x = s.to;
    G.emit("slideOver", { x: s.to, y: h.y });
    return;
  }
  // (a hollow in the slope is out of its way: it goes over, and has missed whoever sat there)
  if (G.den && h.x < s.x + 1.5) s.missed = true;
  if (h.x - h.w / 2 < s.x && !s.missed) {
    G.emit("buried", { x: h.x, y: h.y });
    h.inv = 0;
    G.pit("avalanche"); // (which begins the run again)
  }
}

/** After the hero has moved. */
export function updateWonders(G, dt, bow) {
  const h = G.hero;
  for (const b of G.bells) {
    if (b.t <= 0) continue;
    const was = b.t;
    b.t -= dt;
    if (was > 2 && b.t <= 2) G.emit("bellFades", { x: b.x, y: b.y + 1.4 });
    if (b.t <= 0) hush(G, b);
  }
  avalanche(G, dt);
  for (const s of G.shrines) {
    const by = !s.found && !!h.ground && Math.abs(h.x - s.x) < 1.1 && Math.abs(h.y - s.y) < 0.6;
    s.t = by && Math.abs(h.vx) < 0.5 && !h.atk ? s.t + dt : 0;
    if (s.t > BOW) {
      s.found = true;
      bow(s);
    }
  }
}
