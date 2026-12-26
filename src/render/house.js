// Under a roof the page answers too. Paper screens tear where a blow goes through them, and the draw cut takes them clean
// in two; strings of folded cranes swing out of the way; the tower's floor of boards sings underfoot, its tiled roof
// rattles under a landing and lets a loose tile go; and whoever is behind the lit windows watches, and ducks.
// createHouse builds it all; strike() and onEvent() are what it hears of the play, and wire() what it answers through.
import * as GFX from "../engine/index.js";
import { ellipsePts, rectPts, rng } from "./paper.js";
import { hinge } from "./batch.js";
import { KIN, SHU, SHU_D, SUMI, WASHI } from "./motifs.js";
import { Snip, shade } from "./snip.js";
import { clamp } from "./origami.js";

// ---------- paper screens ----------
/** The old temple floor under a monk's post: as far as its boards reach (or as far as its ground does). */
export const floorOf = (e) => ({
  lo: Math.max(e.range.lo + 2, e.home.x - 4.5),
  hi: Math.min(e.range.hi - 2, e.home.x + 4.5),
});

export const SCREEN = { w: 2.1, h: 1.94 };
const HALF = SCREEN.w / 2, // one leaf
  STILE = 0.055,
  ROWS = [0.46, 0.9, 1.36, 1.82]; // (the edges between its three rows of paper)
/** The line a draw cut takes across a whole screen, through its middle row. */
export const cutAt = (x) => 0.97 + (x / SCREEN.w) * 0.3;

/** What of the convex piece `pts` lies inside the convex outline `by` (both counterclockwise). */
export function clip(pts, by) {
  let out = pts;
  for (let i = 0; i < by.length && out.length; i++) {
    const [ax, ay] = by[i],
      [bx, by1] = by[(i + 1) % by.length],
      side = ([x, y]) => (bx - ax) * (y - ay) - (by1 - ay) * (x - ax),
      from = out;
    out = [];
    from.forEach((p, k) => {
      const q = from[(k + 1) % from.length],
        a = side(p),
        b = side(q);
      if (a >= 0) out.push(p);
      if (a >= 0 !== b >= 0) out.push([p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]);
    });
  }
  return out.length > 2 ? out : [];
}
const ccw = (pts) => {
  let area = 0;
  pts.forEach(([x, y], i) => {
    const [u, v] = pts[(i + 1) % pts.length];
    area += x * v - u * y;
  });
  return area < 0 ? [...pts].reverse() : pts;
};
const line = (x0, y0, x1, y1, w, w1 = w) => {
  const l = Math.hypot(x1 - x0, y1 - y0) || 1,
    nx = -(y1 - y0) / l / 2,
    ny = (x1 - x0) / l / 2;
  return ccw([[x0 - nx * w, y0 - ny * w], [x1 - nx * w1, y1 - ny * w1], [x1 + nx * w1, y1 + ny * w1], [x0 + nx * w, y0 + ny * w]]); // prettier-ignore
};
const leaf = (x, y, l, a) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return ccw([[0, 0], [0.4, 0.13], [1, 0], [0.4, -0.13]].map(([u, v]) => [x + (c * u - s * v) * l, y + (s * u + c * v) * l])); // prettier-ignore
};

/** The pictures brushed across a screen: lists of [convex outline, colour], in the screen's own measure. */
const PICTURES = {
  bamboo(q) {
    const out = [];
    for (const [x, lean, w, c] of [
      [0.42, 0.1, 0.075, "#5d6650"],
      [0.72, 0.05, 0.05, "#8b9078"],
      [1.62, -0.12, 0.07, "#5d6650"],
    ]) {
      for (let k = 0; k < 4; k++) {
        const y = 0.4 + k * 0.38;
        out.push([line(x + lean * k * 0.3, y, x + lean * (k + 0.92) * 0.3, y + 0.35, w), c]);
        if (k)
          for (let j = 0; j < 3; j++) {
            const a = -0.5 - j * 0.45;
            out.push([leaf(x + lean * k * 0.3, y, 0.26 + q() * 0.12, k % 2 ? a : Math.PI - a), j ? "#4c5646" : "#737c62"]); // prettier-ignore
          }
      }
    }
    return out;
  },
  sun() {
    const out = [[ellipsePts(1.42, 1.38, 0.27, 0.27, 18), SHU]];
    // hills in three washes of ink, and geese going home
    out.push([[[0.1, 0.4], [1.3, 0.4], [0.86, 0.98], [0.6, 1.08], [0.4, 0.9]], "#c3b9a0"]); // prettier-ignore
    out.push([[[0.8, 0.4], [2.1, 0.4], [2.1, 0.8], [1.8, 0.92], [1.4, 0.76]], "#9b957f"]); // prettier-ignore
    out.push([[[0, 0.4], [1, 0.4], [0.5, 0.66], [0, 0.78]], "#6d6a5c"]); // prettier-ignore
    for (const [x, y] of [
      [0.4, 1.5],
      [0.62, 1.6],
      [0.86, 1.53],
    ])
      // prettier-ignore
      for (const f of [-1, 1]) out.push([line(x, y, x + f * 0.09, y + 0.05, 0.03, 0.008), SUMI]);
    return out;
  },
  moon(q) {
    const out = [
      [ellipsePts(0.6, 1.42, 0.25, 0.25, 18), "#e2b85a"],
      [line(0.2, 1.3, 1.1, 1.32, 0.05, 0.02), "#d8c8a4"],
    ];
    for (let i = 0; i < 9; i++) {
      const x = 0.9 + i * 0.13,
        lean = 0.1 + q() * 0.3,
        h = 0.5 + q() * 0.55;
      out.push([line(x, 0.42, x + lean * 0.4, 0.42 + h * 0.6, 0.03, 0.022), "#6b6d58"]);
      out.push([line(x + lean * 0.4, 0.42 + h * 0.6, x + lean, 0.42 + h, 0.022, 0.008), "#6b6d58"]);
      if (i % 2) out.push([leaf(x + lean * 0.9, 0.38 + h, 0.2, 1.1 - lean), "#a08a5c"]);
    }
    return out;
  },
};

/**
 * A folding screen of two leaves, its left foot at (x, y). Every pane is two flaps that meet along the line it would tear
 * on. A pane is whole (0), torn (1: its flaps hang from their edges) or gone (2).
 */
function buildScreen({ x, y, z, picture, red, seed }) {
  const q = rng(seed),
    g = hinge(new GFX.Group()),
    wood = red ? SHU_D : "#43293a",
    light = shade(wood, 1.45),
    panes = [],
    leaves = [],
    painting = PICTURES[picture](q).map(([pts, c]) => [ccw(pts), c]);
  g.position.set(x, y, z);
  for (const side of [0, 1]) {
    const o = side * HALF, // (its left edge along the screen)
      turn = hinge(new GFX.Group()),
      low = new Snip(),
      up = new Snip(),
      top = hinge(new GFX.Group());
    // the two leaves meet in a fold that points away from the eye
    turn.position.set(side ? SCREEN.w : 0, 0, 0);
    turn.rotation.y = side ? -0.2 : 0.2;
    const X = (a) => a - (side ? SCREEN.w : 0);
    const bar = (s, pts, c, d = 0) => s.flat(pts.map(([a, b]) => [X(a), b]), c, d); // prettier-ignore
    // the foot: a lacquered board with a gold line, between the stiles
    bar(low, rectPts(o, 0.05, HALF, 0.42), red ? "#5d2620" : "#6b2f3a", 0);
    bar(low, rectPts(o + 0.12, 0.12, HALF - 0.24, 0.022), KIN, 0.004);
    bar(low, rectPts(o + 0.12, 0.38, HALF - 0.24, 0.022), KIN, 0.004);
    for (const u of [0.3, 0.5, 0.7]) bar(low, ellipsePts(o + HALF * u, 0.26, 0.055, 0.055, 10), KIN, 0.004);
    for (const e of [o, o + HALF - STILE]) {
      const f = e + STILE;
      bar(low, [[e, 0], [f, 0], [f, cutAt(f)], [e, cutAt(e)]], wood, 0.03); // prettier-ignore
      bar(up, [[e, cutAt(e)], [f, cutAt(f)], [f, SCREEN.h], [e, SCREEN.h]], wood, 0.03); // prettier-ignore
      bar(low, [[e, 0], [e + 0.014, 0], [e + 0.014, cutAt(e)], [e, cutAt(e)]], light, 0.032); // prettier-ignore
      bar(up, [[e, cutAt(e)], [e + 0.014, cutAt(e)], [e + 0.014, SCREEN.h], [e, SCREEN.h]], light, 0.032); // prettier-ignore
    }
    bar(up, rectPts(o, 1.82, HALF, 0.09), wood, 0.034);
    bar(up, rectPts(o, 1.89, HALF, 0.02), light, 0.036);
    // the lattice: one bar up its middle, one between every two rows
    const m = o + HALF / 2,
      c0 = cutAt(m);
    bar(low, rectPts(m - 0.016, 0.44, 0.032, c0 - 0.44), wood, 0.026);
    bar(up, rectPts(m - 0.016, c0, 0.032, 1.84 - c0), wood, 0.026);
    bar(low, rectPts(o, ROWS[0] - 0.03, HALF, 0.045), wood, 0.028);
    bar(low, rectPts(o, ROWS[1] - 0.014, HALF, 0.028), wood, 0.026);
    bar(up, rectPts(o, ROWS[2] - 0.014, HALF, 0.028), wood, 0.026);
    turn.add(low.mesh());
    top.add(up.mesh());
    turn.add(top);
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < 2; col++) {
        const x0 = o + (col * HALF) / 2,
          x1 = x0 + HALF / 2,
          y0 = ROWS[row],
          y1 = ROWS[row + 1],
          fall = q() < 0.5 ? 1 : -1,
          tear =
            row === 1
              ? cutAt
              : (a) =>
                  (y0 + y1) / 2 + ((fall * (a - (x0 + x1) / 2)) / (x1 - x0)) * (y1 - y0) * (0.6 + 0.25 * (col % 2));
        const paper = ["#f6e9cb", "#f1e1bd", "#f8edd3"][Math.floor(q() * 3)];
        const flaps = [1, 0].map((upper) => {
          const f = hinge(new GFX.Group()),
            s = new Snip(),
            edge = upper ? y1 : y0,
            shape = upper
              ? [[x0, tear(x0)], [x1, tear(x1)], [x1, y1], [x0, y1]] // prettier-ignore
              : [[x0, y0], [x1, y0], [x1, tear(x1)], [x0, tear(x0)]]; // prettier-ignore
          const put = (pts, c, d) => s.flat(pts.map(([a, b]) => [X(a), b - edge]), c, d, 0, 0.15); // prettier-ignore
          put(shape, paper, 0);
          painting.forEach(([pts, c], i) => {
            const in_ = clip(pts, shape);
            if (in_.length) put(in_, c, 0.002 + i * 0.0003);
          });
          // the fibres of the torn edge (under the other flap as long as it is whole)
          for (let a = x0; a < x1 - 0.01;) {
            const b = Math.min(x1, a + 0.05 + q() * 0.13),
              c = a + (b - a) * (0.2 + q() * 0.6);
            put([[a, tear(a)], [b, tear(b)], [c, tear(c) + (upper ? -1 : 1) * (0.015 + q() * q() * 0.12)]], "#fffaf0", -0.004); // prettier-ignore
            a = b;
          }
          f.add(s.mesh());
          f.position.set(0, edge, 0.012);
          (row === 2 || (row === 1 && upper) ? top : turn).add(f);
          return {
            f,
            upper: !!upper,
            a: 0,
            v: 0,
            rest: (upper ? 0.75 : -1) * (0.8 + q() * 0.45),
            z: (q() - 0.5) * 0.16,
          };
        });
        panes.push({ x: x + (x0 + x1) / 2, y: y + (y0 + y1) / 2, state: 0, flaps, top: row === 2, mid: row === 1 });
      }
    g.add(turn);
    leaves.push({ top, k: -1, dir: 1, x: x + o + HALF / 2 });
  }
  return { g, x, y, z, panes, leaves, sw: 0, swv: 0, cut: false, moving: false };
}

// ---------- strings of folded cranes ----------
const CRANES = [SHU, WASHI, KIN, "#8fa6d0", "#e88aa0", WASHI];
function crane(s, x, y, k, c, f) {
  const at = (pts) => pts.map(([a, b]) => [x + a * k * f, y + b * k]);
  s.flat(at([[-0.1, 0], [0.02, 0.05], [-0.16, 0.3]]), shade(c, 0.8), 0.002); // prettier-ignore
  s.flat(at([[-0.05, 0], [-0.32, 0.13], [0, 0.07]]), shade(c, 0.9), 0.004); // prettier-ignore
  s.flat(at([[-0.12, 0.02], [0, -0.09], [0.13, 0.02], [0, 0.09]]), c, 0.006); // prettier-ignore
  s.flat(at([[0.06, 0.02], [0.1, -0.02], [0.27, 0.19], [0.24, 0.2]]), shade(c, 0.9), 0.004); // prettier-ignore
  s.flat(at([[0.24, 0.2], [0.27, 0.19], [0.34, 0.13]]), c === SHU ? KIN : SHU, 0.005); // prettier-ignore
  s.flat(at([[-0.05, 0.02], [0.08, 0.03], [0.06, 0.33]]), shade(c, 1.12), 0.008); // prettier-ignore
}
function buildString({ x, y, z, n }) {
  const g = hinge(new GFX.Group()),
    low = hinge(new GFX.Group()),
    half = Math.ceil(n / 2),
    GAP = 0.4;
  const draw = (from, to) => {
    const s = new Snip();
    s.strip(0, 0, 0, -(to - from) * GAP - (to === n ? 0.2 : 0), 0.018, "#c9b48a", 0);
    for (let i = from; i < to; i++)
      crane(s, 0, -(i - from + 0.75) * GAP, 1, CRANES[(i + Math.floor(x)) % CRANES.length], i % 2 ? 1 : -1);
    if (to === n) {
      const e = -(to - from) * GAP - 0.16;
      s.dot(0, e, 0.04, KIN, 0.004, 0.04, 8);
      s.flat([[-0.03, e], [0.03, e], [0.055, e - 0.26], [-0.055, e - 0.26]], SHU, 0.002); // prettier-ignore
    }
    return s.mesh();
  };
  g.add(draw(0, half));
  low.add(draw(half, n));
  low.position.y = -half * GAP;
  g.add(low);
  g.position.set(x, y, z);
  return { g, low, x, y, h: n * GAP + 0.4, a: 0, v: 0, b: 0, w: 0 };
}

// ---------- the tower ----------
/** Its storeys and windows, see trials.js. */
export const STOREY = 7,
  WALL = -4.4; // how far behind the play its back wall stands
/** Its windows, one to a bay on every full storey: is it lit, and where does somebody stand behind it (or null)? */
export function windowsOf(tower) {
  const q = rng(57),
    bay = (tower.x1 - tower.x0) / 5,
    out = [];
  for (let y = Math.floor(tower.start.y), n = 0; y + STOREY <= tower.to + 1; y += STOREY, n++)
    for (let i = 0; i < 5; i++) {
      const x = tower.x0 + i * bay,
        lit = q() < 0.45;
      out.push({
        x0: x + 1.5,
        x1: x + bay - 1.5,
        y: y + 1.9,
        lit,
        person: lit && (i + n) % 2 ? x + bay / 2 + q() - 0.5 : null,
      });
    }
  return out;
}
const TILE = 0.65, // a column of roof tiles
  RUN = 17; // cells a second a rattle travels
const TILE_COLORS = ["#4a5c8c", "#41527f", "#526596"];
/** The furniture, in columns from the tower's left wall: [column, floor, picture]. */
export const TOWER_SCREENS = [
  [13, 4, "bamboo"],
  [25.4, 4, "sun"],
  [36.2, 4, "moon"],
  [14.2, 19, "sun"],
  [20.4, 25, "moon"],
  [23.2, 37, "bamboo"],
  [9.1, 41, "sun"],
  [21.4, 44, "moon"],
];
/** [column, the ledge it hangs under, cranes] */
export const TOWER_STRINGS = [
  [21.2, 9, 5],
  [23.9, 9, 4],
  [29.4, 12, 6],
  [33.6, 12, 5],
  [21.3, 15, 5],
  [9.1, 18, 6],
  [15.8, 18, 5],
  [18.2, 24, 4],
  [31.3, 35, 6],
  [36.8, 35, 5],
  [22.4, 43, 4],
];

/** Is this top surface the tower's tiled roof? */
export const isRoof = (tower, t) => !!tower && t.y === tower.to + 1 && t.x0 === tower.x1;

export function createHouse({ G, still, root, anims, front, roof, temples, dens = G.dens || [] }) {
  const shutters = [];
  const T = G.tower;
  let out = null; // { fx, sfx, panAt }, see wire()
  const say = (name, x, data) => out?.sfx.play(name, { ...data, pan: out.panAt(x) });
  const add = (o) => (root.add(o), o);

  // ---------- paper screens ----------
  const screens = [];
  const place = (s) => (screens.push(buildScreen({ seed: screens.length * 31 + s.x, ...s })), add(screens.at(-1).g));
  if (T) for (const [c, y, picture] of TOWER_SCREENS) place({ x: T.x0 + c, y, z: y > 4 ? -0.78 : -1.5, picture });
  temples.forEach((f, i) => {
    // two of them behind the monk, on either side of its temple's floor
    const m = (f.lo + f.hi) / 2,
      d = (f.hi - f.lo) / 4;
    for (const k of [-1, 1])
      place({ x: m + k * d - HALF, y: f.y + 0.125, z: -1.45, picture: (k < 0) === (i % 2 > 0) ? "sun" : "bamboo", red: true }); // prettier-ignore
  });

  const SCRAPS = ["#f6e9cb", "#fffaf0", "#e6d3a8"];
  /** Tear one pane, or knock out what is left of it. */
  function tear(s, p, dir, hard = false) {
    if (p.state === 2) return 0;
    p.state = hard ? 2 : p.state + 1;
    s.moving = true;
    for (const f of p.flaps) {
      f.v += (f.upper ? 1 : -1) * (9 + Math.random() * 6);
      if (p.state === 2) f.f.visible = false;
    }
    out?.fx.scraps(p.x, p.y, {
      n: p.state === 2 ? 7 : 3,
      colors: SCRAPS,
      speed: 2.4,
      up: 0.7,
      size: p.state === 2 ? 0.17 : 0.1,
      life: 1.9,
      grav: 1.7,
      drag: 1.8,
      flutter: 1.8,
      z: s.z + 0.3,
      dir: dir < 0 ? Math.PI : 0,
      spread: 1.8,
    });
    return 1;
  }
  /** A blow goes through x0..x1, y0..y1 of whatever screen stands there. Returns how many panes it caught. */
  function rip(x0, x1, y0, y1, dir, hard = false) {
    let n = 0,
      at = 0;
    for (const s of screens) {
      if (x1 < s.x || x0 > s.x + SCREEN.w || y1 < s.y || y0 > s.y + SCREEN.h) continue;
      let m = 0;
      for (const p of s.panes) {
        if (s.cut && (p.top || p.mid)) continue;
        if (Math.abs(p.x - clamp(p.x, x0, x1)) < 0.2 && Math.abs(p.y - clamp(p.y, y0, y1)) < 0.18) m += tear(s, p, dir, hard); // prettier-ignore
      }
      s.swv -= dir * (m ? 1.1 : 0.5);
      if (m) ((n += m), (at = s.x + HALF));
    }
    if (n) say("tearScreen", at, { k: Math.min(1, n / 4) });
    return n;
  }
  /** The draw cut: every screen it runs through is cut in two, and the upper half slides off. */
  function slice(x0, x1, y, dir) {
    for (const s of screens) {
      if (s.cut || x1 < s.x + 0.3 || x0 > s.x + SCREEN.w - 0.3 || y < s.y || y > s.y + SCREEN.h) continue;
      s.cut = s.moving = true;
      for (const l of s.leaves) {
        l.dir = dir;
        l.k = -Math.max(0, (l.x - (dir > 0 ? x0 : x1)) * dir) * 0.02 - 0.1; // (nothing moves for a breath, then it goes)
      }
      say("sliceScreen", s.x + HALF);
    }
  }
  const moveScreen = (s, dt) => {
    const h = G.hero,
      near = Math.abs(h.x - s.x - HALF) < 2.2 && h.y > s.y - 1 && h.y < s.y + 2;
    if (s.sw || s.swv) {
      s.swv += (-s.sw * 170 - s.swv * 9) * dt;
      s.sw += s.swv * dt;
      if (Math.abs(s.sw) < 0.0004 && Math.abs(s.swv) < 0.004) s.sw = s.swv = 0;
      s.g.rotation.z = clamp(s.sw, -0.12, 0.12);
    }
    if (!s.moving && !near) return;
    let busy = false;
    for (const p of s.panes) {
      if (p.state !== 1) continue;
      for (const f of p.flaps) {
        // the torn paper hangs from its edge, and Kit's going by lifts it
        if (near && Math.abs(p.x - h.x) < 0.9) f.v += (f.upper ? 1 : -1) * Math.min(12, Math.abs(h.vx)) * 1.6 * dt;
        f.v += ((f.rest - f.a) * 60 - f.v * 4) * dt;
        f.a = clamp(f.a + f.v * dt, -1.45, 1.45);
        f.f.rotation.x = f.a;
        f.f.rotation.z = (f.z * f.a) / 1.2;
        busy ||= Math.abs(f.v) > 0.01 || Math.abs(f.rest - f.a) > 0.005;
      }
    }
    if (s.cut)
      for (const l of s.leaves) {
        if (l.k >= 1.2) continue;
        busy = true;
        const was = l.k;
        l.k += dt;
        const t = Math.max(0, l.k),
          slide = Math.min(1, t / 0.28),
          drop = Math.max(0, t - 0.2),
          y = Math.max(-0.99, slide * slide * 0.05 * l.dir - drop * drop * 11),
          down = clamp(-y / 0.99, 0, 1);
        // it comes down on its cut edge, rocks once and leans there
        l.top.position.set(l.dir * (slide * slide * 0.26 + down * 0.14), y, down * 0.34);
        const rock = down === 1 ? Math.exp(-(t - 0.5) * 7) * Math.sin((t - 0.5) * 22) * 0.09 : 0;
        l.top.rotation.z = -l.dir * (0.05 * slide + 0.09 * down) + rock;
        if (was < 0.5 && l.k >= 0.5) {
          say("screenFalls", l.x);
          out?.fx.scraps(l.x + l.dir * 0.3, s.y + 0.1, { n: 5, colors: SCRAPS, speed: 2.4, up: 1, size: 0.1, life: 0.7, z: s.z + 0.5 }); // prettier-ignore
        }
      }
    s.moving = busy;
  };

  // ---------- strings of cranes ----------
  const strings = T
    ? TOWER_STRINGS.map(([c, y, n]) => buildString({ x: T.x0 + c, y: y + 0.62, z: -0.62, n })).map((s) => (add(s.g), s))
    : [];
  function swing(s, k) {
    s.v += k;
    s.w -= k * 0.5;
  }
  const moveString = (s, dt) => {
    const h = G.hero;
    if (G.state === "play" && Math.abs(h.x - s.x) < 0.5 && h.y + h.h > s.y - s.h && h.y < s.y) {
      s.v += (h.vx * 2.4 + Math.sign(h.vx) * Math.abs(h.vy) * 0.5) * dt;
      if (!s.met && Math.hypot(h.vx, h.vy) > 3) say("rustle", s.x, { k: 0.5 });
      s.met = true;
    } else s.met = false;
    if (!s.a && !s.v && !s.b && !s.w) return;
    // two pieces of thread, the lower one trailing the upper
    s.v += (-s.a * 16 - s.v * 1.5) * dt;
    s.a = clamp(s.a + s.v * dt, -0.9, 0.9);
    s.w += ((-s.a * 0.9 - s.b) * 30 - s.w * 1.9) * dt;
    s.b = clamp(s.b + s.w * dt, -1.1, 1.1);
    if (Math.abs(s.a) + Math.abs(s.b) < 0.002 && Math.abs(s.v) + Math.abs(s.w) < 0.01) s.a = s.v = s.b = s.w = 0;
    s.g.rotation.z = s.a;
    s.low.rotation.z = s.b;
  };

  // ---------- the floor that sings: boards from wall to wall, each giving a little on its nails ----------
  const BOARD = 2.5;
  const boards = [];
  if (T) {
    const y = Math.floor(T.start.y),
      q = rng(23),
      z = front + 0.2;
    for (let x = T.x0; x < T.x1; x += BOARD) {
      const g = hinge(new GFX.Group()),
        c = new Snip(),
        k = 0.94 + q() * 0.12,
        w = BOARD / 2;
      // (from their front edge to the wall, in three planks one behind the other)
      for (let i = 0; i < 3; i++) {
        const a = z - ((z + 2.3) * i) / 3,
          b = z - ((z + 2.3) * (i + 1)) / 3 + 0.03,
          col = shade("#a06b47", k * (1 - i * 0.05));
        c.face([-w, 0.13, a], [w - 0.03, 0.13, a], [w - 0.03, 0.13, b], col);
        c.face([-w, 0.13, a], [w - 0.03, 0.13, b], [-w, 0.13, b], col);
      }
      c.flat(rectPts(-w, -0.5, BOARD - 0.07, 0.63), shade("#8a5a3c", k), z);
      c.flat(rectPts(-w, 0.09, BOARD - 0.07, 0.04), "#b98058", z + 0.01);
      c.strip(-w + 0.3, -0.18, -w + 1 + q(), -0.17, 0.03, "#6d4430", z + 0.01);
      c.strip(-w + 0.9, -0.34, -w + 1.9 + q() * 0.3, -0.35, 0.03, "#6d4430", z + 0.01);
      for (const e of [0.14, 2.28]) c.dot(-w + e, -0.02, 0.045, "#d9a55c", z + 0.015, 0.045, 7);
      g.add(c.mesh());
      g.position.set(x + w, y, 0);
      boards.push({ g: add(g), x: x + w, y, d: 0, v: 0, a: 0 });
    }
    // what they lie on
    const c = new Snip();
    c.flat(rectPts(T.x0, y - 0.62, T.x1 - T.x0, 0.75), "#2f1c2c", z - 0.02);
    c.flat(rectPts(T.x0, y - 0.62, T.x1 - T.x0, 0.14), "#38233d", z + 0.03);
    c.face([T.x0, y + 0.02, z], [T.x1, y + 0.02, z], [T.x1, y + 0.02, -2.3], "#2f1c2c");
    c.face([T.x0, y + 0.02, z], [T.x1, y + 0.02, -2.3], [T.x0, y + 0.02, -2.3], "#2f1c2c");
    still(c.mesh());
  }
  let lastBoard = null,
    sang = -9,
    note = 0;
  const moveBoards = (dt) => {
    const h = G.hero,
      on = G.state === "play" && h.ground && boards.length && Math.abs(h.y - boards[0].y) < 0.1;
    const b = on ? boards[Math.floor((h.x - T.x0) / BOARD)] : null;
    if (b && b !== lastBoard) {
      b.v -= 0.5;
      if (Math.abs(h.vx) > 1.5 && G.t - sang > 0.34) {
        sang = G.t;
        say("nightingale", h.x, { n: note++ });
      }
    }
    lastBoard = b;
    for (const p of boards) {
      const want = p === b ? -0.035 : 0,
        lean = p === b ? -clamp((h.x - p.x) / BOARD, -0.5, 0.5) * 0.02 : 0;
      if (p.d === want && !p.v && p.a === lean) continue;
      p.v += ((want - p.d) * 420 - p.v * 16) * dt;
      p.d += p.v * dt;
      p.a += (lean - p.a) * Math.min(1, dt * 14);
      if (Math.abs(p.d - want) + Math.abs(p.a - lean) < 0.0003 && Math.abs(p.v) < 0.003) {
        p.d = want;
        p.v = 0;
        p.a = lean;
      }
      p.g.position.y = p.y + p.d;
      p.g.rotation.z = p.a;
    }
  };

  // ---------- whoever is behind the lit windows ----------
  const people = [],
    holes = [],
    windows = [];
  if (T) {
    const q = rng(31),
      foot = Math.floor(T.start.y);
    for (const { x0, x1, y, person } of windowsOf(T)) {
      windows.push({ x0, x1, y0: y, y1: y + 3 });
      if (person === null) continue;
      const g = hinge(new GFX.Group()),
        c = new Snip();
      c.flat([[-0.75, 0], [0.75, 0], [0.5, 1.1], [-0.5, 1.1]], "#a8683f", 0); // prettier-ignore
      c.dot(0, 1.45, 0.38, "#a8683f", 0, 0.42, 10);
      c.flat([[-0.85, 1.6], [0.85, 1.6], [0, 2.25]], "#a8683f", 0.005); // prettier-ignore
      g.add(c.mesh());
      g.position.set(person, y, WALL + 0.07);
      people.push({ g: add(g), x: person, y, dx: 0, k: 1, fright: 0, joy: 0 });
    }
    // holes in their paper, put where something goes through it; the oldest is mended first
    for (let i = 0; i < 10; i++) {
      const g = hinge(new GFX.Group(), [T.x0, T.x1]),
        c = new Snip(),
        star = [],
        n = 7;
      for (let k = 0; k < n * 2; k++) {
        const a = (k / (n * 2)) * Math.PI * 2,
          r = k % 2 ? 0.1 + q() * 0.05 : 0.22 + q() * 0.12;
        star.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      c.cut(star.map(([a, b]) => [a * 1.25, b * 1.25]), "#f6dfb0", 0); // prettier-ignore
      c.cut(star, "#24152b", 0.003);
      // a flap of it still hanging
      c.flat([[-0.1, -0.12], [0.12, -0.14], [0.06, -0.36]], "#e2c48c", 0.006); // prettier-ignore
      g.add(c.mesh());
      g.position.set(T.x0 + 2, foot + 3, WALL + 0.08);
      g.visible = false;
      holes.push(add(g));
    }
  }
  let nextHole = 0;
  /** Something flies on past (x, y) into the wall behind: if there is a window there as the eye sees it, it goes through. */
  function pierce(x, y, wide = 1) {
    if (!out || !holes.length) return false;
    const e = out.eye(),
      k = (e.z - WALL) / e.z,
      wx = e.x + (x - e.x) * k,
      wy = e.y + (y - e.y) * k;
    const w = windows.find((v) => wx > v.x0 + 0.3 && wx < v.x1 - 0.3 && wy > v.y0 + 0.3 && wy < v.y1 - 0.3);
    if (!w) return false;
    const g = holes[nextHole++ % holes.length];
    g.visible = true;
    g.position.set(wx, wy, WALL + 0.08);
    g.scale.set(wide, wide > 1 ? 0.55 : 1, 1);
    g.rotation.z = wide > 1 ? 0.12 : (Math.random() - 0.5) * 0.8;
    return true;
  }
  const scare = (x, y, r) => {
    for (const p of people)
      if (Math.abs(p.x - x) < r && Math.abs(p.y + 1 - y) < 5) p.fright = 1.3 + Math.random() * 0.7;
  };
  const movePeople = (dt, t) => {
    const h = G.hero;
    for (const p of people) {
      p.fright = Math.max(0, p.fright - dt);
      p.joy = Math.max(0, p.joy - dt);
      const near = Math.abs(h.x - p.x) < 13 && Math.abs(h.y - p.y) < 8,
        drowned = T.y !== null && !T.over && T.y > p.y + 0.6;
      // they follow Kit with their eyes, duck out of a fight, come up to the hat's brim to look, and leave when the ink comes
      const want = drowned ? 0.02 : p.fright > 0.5 ? 0.3 : p.fright > 0 ? 0.62 : 1,
        lean = near && !drowned ? clamp((h.x - p.x) * 0.14, -1.1, 1.1) : 0;
      p.k += (want - p.k) * Math.min(1, dt * (want < p.k ? 16 : 5));
      p.dx += (lean - p.dx) * Math.min(1, dt * 2.2);
      p.g.scale.y = Math.max(
        0.02,
        p.k + (p.joy > 0 ? Math.abs(Math.sin(p.joy * 9)) * 0.12 : Math.sin(t * 1.3 + p.x) * 0.012),
      );
      p.g.position.x = p.x + p.dx;
      p.g.rotation.z = -p.dx * 0.05;
    }
  };

  // ---------- the tiled roof ----------
  const columns = [],
    loose = [],
    shocks = [];
  if (roof) {
    const q = rng(77),
      { x0, x1, y } = roof,
      zf = front + 0.42,
      zb = -2.35,
      n = Math.round((x1 - x0 + 0.3) / TILE),
      w = (x1 - x0 + 0.3) / n;
    for (let i = 0; i < n; i++) {
      const g = hinge(new GFX.Group()),
        s = new Snip(),
        c = shade(TILE_COLORS[i % 3], 0.94 + q() * 0.12),
        R = w * 0.27,
        rows = 4;
      for (let k = 0; k < rows; k++) {
        // each tile lies over the one before it
        const a = zf - ((zf - zb) * k) / rows,
          b = zf - ((zf - zb) * (k + 1)) / rows,
          up = 0.03, // (it slopes a little towards the eye, or none of it would be seen)
          back = 0.05,
          col = shade(c, 1 - k * 0.05);
        const quad = (xa, ya, xb, yb, tone) => {
          const u = shade(col, tone);
          s.face([xa, ya + up, a], [xb, yb + up, a], [xb, yb + back, b], u);
          s.face([xa, ya + up, a], [xb, yb + back, b], [xa, ya + back, b], u);
        };
        quad(-w / 2, 0.012, -R, 0.012, 0.72);
        quad(-R, 0.012, -R * 0.5, 0.08, 1.12);
        quad(-R * 0.5, 0.08, R * 0.5, 0.08, 1.32);
        quad(R * 0.5, 0.08, R, 0.012, 0.88);
        quad(R, 0.012, w / 2, 0.012, 0.72);
        if (k) s.strip(-w / 2, 0.055, w / 2, 0.055, 0.035, shade(col, 0.5), a + 0.004);
      }
      // the eave: a hanging lip between two round ends, each with its crest
      s.flat([[-w / 2, 0.02], [w / 2, 0.02], [w / 2, -0.13], [w * 0.2, -0.24], [-w * 0.2, -0.24], [-w / 2, -0.13]], shade(c, 0.78), zf); // prettier-ignore
      s.strip(-w / 2, -0.02, w / 2, -0.02, 0.03, shade(c, 1.35), zf + 0.004);
      s.dot(0, -0.02, R * 1.12, shade(c, 0.62), zf + 0.01, R * 1.12, 14);
      s.dot(0, -0.02, R * 0.92, shade(c, 1.3), zf + 0.013, R * 0.92, 14);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + 0.4;
        s.dot(
          Math.cos(a) * R * 0.42,
          -0.02 + Math.sin(a) * R * 0.42,
          R * 0.24,
          shade(c, 0.62),
          zf + 0.016,
          R * 0.24,
          7,
        );
      }
      g.add(s.mesh());
      const x = x0 + (i + 0.5) * w;
      g.position.set(x, y, 0);
      add(g);
      const col = { g, x, y, d: 0, v: 0, a: 0, tile: null };
      columns.push(col);
      // here and there one has worked loose, and lies crooked on the eave
      if (i % 6 === 3) {
        const o = hinge(new GFX.Group()),
          l = new Snip(),
          k = shade(c, 1.14);
        // (a bent plate of clay: its raised middle in the light, one side turned away)
        l.flat([[-0.25, 0.1], [-0.12, 0.1], [-0.12, -0.27], [-0.25, -0.22]], shade(k, 0.9), 0.02); // prettier-ignore
        l.flat([[-0.12, 0.1], [0.12, 0.1], [0.12, -0.27], [-0.12, -0.27]], shade(k, 1.2), 0.02); // prettier-ignore
        l.flat([[0.12, 0.1], [0.25, 0.1], [0.25, -0.22], [0.12, -0.27]], shade(k, 0.72), 0.02); // prettier-ignore
        l.strip(-0.25, 0.09, 0.25, 0.09, 0.03, shade(k, 1.4), 0.024);
        o.add(l.mesh());
        const at = { o, x: x + 0.12, y: y + 0.09, z: zf + 0.03, a: (q() - 0.5) * 0.5, fall: 0, vx: 0, w: 0 };
        o.position.set(at.x, at.y, at.z);
        o.rotation.z = at.a;
        add(o);
        loose.push(at);
        col.tile = at;
      }
    }
    // the boards they lie on
    const under = new Snip();
    under.face([x0, y + 0.015, zf - 0.05], [x1, y + 0.015, zf - 0.05], [x1, y + 0.02, zb], "#2b2238");
    under.face([x0, y + 0.015, zf - 0.05], [x1, y + 0.02, zb], [x0, y + 0.02, zb], "#2b2238");
    still(under.mesh());
    face(x0 + 3, x1, 4, y);
  }
  /** The house under the roof, seen from outside: rafters, white plaster between dark posts, slatted windows. */
  function face(x0, x1, y0, y1) {
    // (what lies over a hollow in the house, see secrets.js, is cut out of the front: a shutter for every column of it)
    const den = dens.map((d) => d.rects[0]).find((r) => r[0] >= x0 && r[0] < x1),
      cover = new Map();
    const lay = (c, pts, color, d) => {
      if (!den) return c.flat(pts, color, d);
      const [a, b, a1, b1] = den,
        P = ccw(pts),
        far = 999;
      const cut = (to, l, lo, r, hi) => {
        const q = clip(P, [[l, lo], [r, lo], [r, hi], [l, hi]]); // prettier-ignore
        if (q.length) to().flat(q, color, d);
      };
      cut(() => c, -far, -far, a, far);
      cut(() => c, a1, -far, far, far);
      cut(() => c, a, -far, a1, b);
      cut(() => c, a, b1, a1, far);
      for (let x = a; x < a1; x++)
        cut(() => (cover.has(x) || cover.set(x, new Snip()), cover.get(x)), x, b, x + (x === a1 - 1 ? 1 : 1.02), b1);
    };
    const z = front + 0.22,
      q = rng(19);
    for (let y = y1 - STOREY, n = 0; y > y0 - STOREY; y -= STOREY, n++) {
      const c = new Snip(),
        lo = Math.max(y, y0),
        h = y + STOREY - lo;
      for (let x = x0; x < x1 - 0.1; x += 4.5) {
        const w = Math.min(4.5, x1 - x);
        lay(c, rectPts(x, lo, w, h), shade("#cdb9a4", 0.95 + q() * 0.08), z);
        if (h < STOREY) continue;
        lay(c, rectPts(x, y, w, 1.5), "#5a3b41", z + 0.004);
        for (let k = 1; k < 6; k++) lay(c, rectPts(x + (k * w) / 6, y, 0.05, 1.5), "#412a34", z + 0.006);
        if (w > 4 && (Math.round(x / 4.5) + n) % 2) {
          lay(c, rectPts(x + 1.15, y + 2.4, 2.2, 1.9), "#38233d", z + 0.006);
          lay(c, rectPts(x + 1.3, y + 2.55, 1.9, 1.6), q() < 0.6 ? "#f0b868" : "#84708c", z + 0.008);
          for (let k = 1; k < 7; k++) lay(c, rectPts(x + 1.3 + (k * 1.9) / 7 - 0.05, y + 2.55, 0.1, 1.6), "#38233d", z + 0.01); // prettier-ignore
        }
        lay(c, rectPts(x, y + 5.2, w, 0.16), "#5a3b41", z + 0.012);
      }
      for (let x = x0; x <= x1; x += 4.5) {
        const p = Math.min(x, x1 - 0.34);
        lay(c, rectPts(p, lo, 0.34, h), "#4a2f3a", z + 0.014);
        lay(c, rectPts(p, lo, 0.07, h), "#7a5560", z + 0.016);
      }
      lay(c, rectPts(x0, y + STOREY - 0.36, x1 - x0, 0.36), "#38233d", z + 0.018);
      lay(c, rectPts(x0, y + STOREY - 0.42, x1 - x0, 0.06), "#7a5560", z + 0.02);
      still(c.mesh());
    }
    // the rafters' white ends under the eave
    const c = new Snip();
    for (let x = roof.x0 + 0.2; x < x1; x += 0.65) {
      lay(c, rectPts(x, y1 - 0.5, 0.2, 0.36), "#4a2f3a", front + 0.36);
      lay(c, rectPts(x + 0.02, y1 - 0.48, 0.16, 0.17), "#efe3cf", front + 0.365);
    }
    lay(c, rectPts(roof.x0, y1 - 0.26, roof.x1 - roof.x0 + 0.2, 0.24), "#2b1c2c", front + 0.34);
    still(c.mesh());
    for (const [x, s] of cover) shutters.push({ x, y: den[1], mesh: s.mesh() });
  }
  /** Something lands on the roof at x: the tiles jump and clack, further and further out. `k`: 1 is a hard landing. */
  function rattle(x, k) {
    if (!columns.length) return;
    shocks.push({ x, k, r: 0, to: 1.5 + k * 5 });
    if (k > 0.3) say("tiles", x, { k });
  }
  const onRoof = (x, y) => !!roof && x > roof.x0 - 0.3 && x < roof.x1 + 0.3 && Math.abs(y - roof.y) < 0.4;
  let lastCol = null;
  const moveRoof = (dt) => {
    if (!columns.length) return;
    const h = G.hero;
    // a run over it makes each column click as the paw comes off it
    const on = G.state === "play" && h.ground && onRoof(h.x, h.y) ? columns.findIndex((c) => Math.abs(c.x - h.x) < TILE / 2 + 0.01) : -1; // prettier-ignore
    if (lastCol !== null && lastCol !== on && lastCol >= 0)
      columns[lastCol].v += 0.35 + Math.min(0.5, Math.abs(h.vx) * 0.05);
    lastCol = on;
    for (let i = shocks.length - 1; i >= 0; i--) {
      const s = shocks[i],
        was = s.r;
      s.r += RUN * dt;
      for (const c of columns) {
        const d = Math.abs(c.x - s.x);
        if (d < was || d >= s.r || d > s.to) continue;
        const k = s.k * (1 - d / s.to);
        c.v += (0.9 + Math.random() * 0.5) * k * 2.1;
        // a loose one slips over the eave
        if (c.tile && !c.tile.fall && k > 0.42) {
          c.tile.fall = 0.001;
          c.tile.vx = (Math.random() - 0.5) * 0.8;
          c.tile.w = (Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 3);
          say("tileSlips", c.x);
        }
      }
      if (s.r > s.to) shocks.splice(i, 1);
    }
    for (const c of columns) {
      if (!c.d && !c.v) continue;
      // up it hops, down it comes, and clacks on the boards until it lies still
      c.v -= 24 * dt;
      c.d += c.v * dt;
      if (c.d <= 0) {
        c.d = 0;
        c.v = c.v < -0.35 ? -c.v * 0.42 : 0;
        c.a = -c.a * 0.7;
        if (!c.v) c.a = 0;
        else if (!c.a) c.a = (Math.random() < 0.5 ? -1 : 1) * 0.6;
      }
      c.g.position.y = c.y + c.d;
      c.g.rotation.z = c.a * c.d;
      if (c.tile && !c.tile.fall) {
        c.tile.o.position.y = c.tile.y + c.d * 1.3;
        c.tile.o.rotation.z = c.tile.a + c.a * c.d * 2;
      }
    }
    for (const l of loose) {
      if (!l.fall || l.fall > 2.4) continue;
      l.fall += dt;
      const t = l.fall,
        off = Math.max(0, t - 0.22);
      l.o.position.set(l.x + l.vx * t, l.y - 0.1 * Math.min(1, t / 0.22) - off * off * 9, l.z + Math.min(0.5, t * 0.9));
      l.o.rotation.z = l.a + l.w * off;
      if (l.fall > 2.4) {
        l.o.visible = false;
        say("tileBreaks", l.x);
      }
    }
  };

  anims.push((t, dt) => {
    for (const s of screens) moveScreen(s, dt);
    for (const s of strings) moveString(s, dt);
    if (T) {
      moveBoards(dt);
      movePeople(dt, t);
    }
    moveRoof(dt);
  });

  // ---------- what it hears of the play ----------
  /** Kit's blow sweeps x0..x1 at height y (see levelView.strike). */
  function strike(x0, x1, y) {
    const dir = Math.sign(x0 + x1 - 2 * G.hero.x) || 1;
    rip(x0, x1, y - 0.25, y + 0.55, dir);
    for (const s of strings) {
      if (s.x < x0 - 0.2 || s.x > x1 + 0.2 || y + 0.7 < s.y - s.h || y > s.y) continue;
      swing(s, dir * 3.4);
      say("rustle", s.x, { k: 0.8 });
      out?.fx.scraps(s.x, y + 0.4, { n: 3, colors: CRANES, speed: 1.8, up: 1.2, size: 0.13, life: 2.2, grav: 1.2, drag: 1.8, flutter: 2.2, z: 0 }); // prettier-ignore
    }
  }
  function onEvent(e) {
    if (!screens.length && !T) return;
    switch (e.type) {
      case "land":
        if (onRoof(e.x, e.y) && e.v > 5) rattle(e.x, Math.min(0.9, e.v / 30));
        break;
      case "stomp":
        if (onRoof(e.x, e.y)) rattle(e.x, 1.5);
        for (const s of strings)
          if (Math.abs(s.x - e.x) < 5 && Math.abs(s.y - e.y) < 7) swing(s, (Math.random() - 0.5) * 2);
        for (const s of screens) if (Math.abs(s.x + HALF - e.x) < 3.5 && Math.abs(s.y - e.y) < 0.6) s.swv += 0.9;
        scare(e.x, e.y, 8);
        break;
      case "slam":
        if (onRoof(e.x, e.y)) rattle(e.x, 1.4);
        rip(e.x - 1.4, e.x + 1.4, e.y, e.y + 1.4, 1);
        scare(e.x, e.y, 8);
        break;
      case "slashFoe":
        rip(Math.min(e.x, e.x + e.dir * 1.9), Math.max(e.x, e.x + e.dir * 1.9), e.y - (e.low ? 0.8 : 0.3), e.y + (e.low ? -0.2 : 0.5), e.dir); // prettier-ignore
        break;
      case "lunge":
        if (onRoof(e.x, e.y)) rattle(e.x, 0.6);
        rip(Math.min(e.x, e.x + e.dir * 2.6), Math.max(e.x, e.x + e.dir * 2.6), e.y + 0.5, e.y + 1.1, e.dir);
        break;
      case "chainSweep":
        if (onRoof(e.x, e.y - 0.3)) rattle(e.x, 0.9);
        break;
      case "wardenWake":
        if (onRoof(e.x, e.y - 1.6) || onRoof(G.hero.x, G.hero.y)) rattle(e.x, 1.1);
        break;
      case "drawCut": {
        const a = Math.min(e.x, e.x + e.face * 6),
          b = Math.max(e.x, e.x + e.face * 6);
        slice(a, b, e.y, e.face);
        pierce(e.x + e.face * 3, e.y + 0.5, 3.4);
        scare(e.x + e.face * 3, e.y, 9);
        break;
      }
      case "hurt":
        // thrown against a screen, Kit goes half through it
        rip(e.x - 0.35, e.x + 0.35, e.y - 0.3, e.y + 0.3, Math.sign(e.x - (e.fromX ?? e.x)) || 1, true);
        scare(e.x, e.y, 7);
        break;
      case "foeDown": {
        rip(e.x - 0.5, e.x + 0.5, e.y - 0.4, e.y + 0.5, Math.sign(e.x - G.hero.x) || 1, true);
        const dir = Math.sign(e.x - G.hero.x) || 1;
        if (pierce(e.x + dir * 0.7, e.y + 1) | pierce(e.x + dir * 1.8, e.y + 0.4)) say("tearScreen", e.x, { k: 0.3 });
        scare(e.x, e.y, 9);
        break;
      }
      case "splat":
        if (pierce(e.x, e.y)) say("tearScreen", e.x, { k: 0.2 });
        break;
      case "clash":
      case "parry":
      case "foeParry":
        scare(e.x, e.y, 6);
        break;
      case "lantern":
        // the ink goes down: up they come, and jump for joy
        for (const p of people) ((p.fright = 0), (p.joy = 2.1));
        break;
    }
  }
  /** What is underfoot at (x, y), where it isn't what the grid says: the tiled roof, the boards. */
  function ground(x, y) {
    if (onRoof(x, y)) return "tile";
    return T && x > T.x0 && x < T.x1 && Math.abs(y - boards[0].y) < 0.2 ? "=" : null;
  }
  return {
    shutters,
    screens,
    strings,
    boards,
    people,
    columns,
    loose,
    holes,
    strike,
    onEvent,
    ground,
    /** `eye()`: where the camera is, to find what lies behind a thing as it is seen. */
    wire: (w) => (out = w),
  };
}
