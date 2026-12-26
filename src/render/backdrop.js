// What lies behind the page: a sky with a paper sun or moon, bars of cloud, and four layers of cut-paper hills
// with trees and the page's own sights on them (landmarks.js). It is built like a papercut light box: every layer has
// a pale cut edge and throws a soft shadow on the layer behind it, and the farther a layer is, the more it takes on
// the colour of the air. Each layer is one mesh, unlit and coloured by the light of the hour (stage.js moods), so the
// whole view costs less to draw than the lit hills it replaced.
import { createSkyfolk } from "./skyfolk.js";
import * as GFX from "../engine/index.js";
import { card, ellipsePts, glow, glowTexture, grain, keep, rng, shapeOf, wobble } from "./paper.js";
import { lobes, shade } from "./snip.js";
import { SIGHTS, buildSight } from "./landmarks.js";
import { landOf } from "./lands.js";
import { flyKite } from "./kite.js";
import { layValley, stone } from "./valley.js";
import { LEAVES, floraOf } from "./motifs.js";

const TAU = Math.PI * 2;

/** Gathers flat pieces of coloured paper into one geometry. */
export class Cut {
  constructor(seed = 1) {
    this.pos = [];
    this.col = [];
    this.ix = [];
    this.seed = seed;
  }
  add(pts, color, z = 0, wob = 0.035) {
    const c = new GFX.Color(color);
    const g = new GFX.ShapeGeometry(shapeOf(wob ? wobble(pts, { seed: this.seed++, amp: wob, step: 0.9 }) : pts), 1);
    const p = g.attributes.position,
      at = this.pos.length / 3;
    for (let v = 0; v < p.count; v++) {
      this.pos.push(p.getX(v), p.getY(v), z);
      this.col.push(c.r, c.g, c.b);
    }
    for (const v of g.index) this.ix.push(at + v);
    g.dispose();
  }
  geometry() {
    const g = new GFX.Geometry();
    g.setAttribute("position", new GFX.Attribute(this.pos, 3));
    g.setAttribute("color", new GFX.Attribute(this.col, 3));
    return g.setIndex(this.ix);
  }
  /** The same in slices `wide` across, side by side, so only those in view need drawing. */
  slices(wide) {
    const { pos, col, ix } = this,
      slices = new Map();
    for (let i = 0; i < ix.length; i += 3) {
      const at = Math.floor((pos[ix[i] * 3] + pos[ix[i + 1] * 3] + pos[ix[i + 2] * 3]) / 3 / wide);
      let s = slices.get(at);
      if (!s) slices.set(at, (s = { cut: new Cut(), went: new Map() }));
      for (let k = i; k < i + 3; k++) {
        const v = ix[k];
        let to = s.went.get(v);
        if (to === undefined) {
          s.went.set(v, (to = s.went.size));
          for (let j = v * 3; j < v * 3 + 3; j++) (s.cut.pos.push(pos[j]), s.cut.col.push(col[j]));
        }
        s.cut.ix.push(to);
      }
    }
    return [...slices.keys()].sort((a, b) => a - b).map((k) => slices.get(k).cut.geometry());
  }
}

// the hills, near to far: depth, where the ridge runs on screen (-1 bottom .. 1 top), how it rolls, and how much air
// lies in front of it
const LAYERS = [
  { z: -9, s: 0.02, roll: 0.11, f: 0.085, haze: 0.1 },
  { z: -17, s: 0.2, roll: 0.13, f: 0.055, haze: 0.26 },
  { z: -29, s: 0.36, roll: 0.15, f: 0.036, haze: 0.48 },
  { z: -47, s: 0.5, roll: 0.24, f: 0.024, haze: 0.7 },
];
const RIME = ["#8fa99c", "#a3baad", "#7f9b8e", "#b8cbc0"]; // (bamboo in the frost)
const DRY = ["#a59c5c", "#b5aa6a", "#938a4e", "#c2b87e"]; // (and where the year is over)
const PINES = ["#5f8478", "#6b8f84", "#54786e", "#7a9a90"];

/** An old pine: a bent trunk holding out flat clouds of needles, with `snow` on them up on the ridge. */
function bentPine(cut, P, c, q, snow = null) {
  const f = q() < 0.5 ? 1 : -1;
  cut.add(
    P([
      [-0.13, -0.5],
      [0.13, -0.5],
      [0.1 + f * 0.24, 1.1],
      [0.05 - f * 0.05, 2.3],
      [-0.05 - f * 0.05, 2.3],
      [-0.1 + f * 0.2, 1.1],
    ]),
    "#7a5a48",
    -0.03,
    0,
  );
  for (const [cx, cy, w] of [
    [f * 0.72, 1.12, 0.72],
    [-f * 0.6, 1.62, 0.74],
    [f * 0.34, 2.05, 0.66],
    [-f * 0.1, 2.5, 0.5],
  ]) {
    cut.add(P(lobes(cx, cy, w, 0.27, 8, 0.2, q)), shade(c, 0.86), 0.02, 0);
    cut.add(P(lobes(cx - 0.05, cy + 0.08, w * 0.78, 0.17, 7, 0.2, q)), shade(c, 1.12), 0.024, 0);
    if (snow) cut.add(P(lobes(cx - 0.03, cy + 0.15, w * 0.8, 0.13, 7, 0.18, q, 3)), snow, 0.028, 0);
  }
}
function tree(cut, x, y, s, snow, r, q, flora, dry) {
  const kind = snow ? "pine" : flora[Math.floor(q() * flora.length)],
    pal = snow ? PINES : LEAVES[kind],
    c = pal[Math.floor(r() * pal.length)];
  const P = (pts) => pts.map(([a, b]) => [x + a * s, y + b * s]);
  // (a trunk's foot goes behind the hill's paper, which hides it)
  const trunk = (w, top, col) =>
    cut.add(
      P([
        [-w, -0.5],
        [w, -0.5],
        [w * 0.8, top],
        [-w * 0.8, top],
      ]),
      col,
      -0.03,
      0,
    );
  const cane = snow ? q() < 0.22 : false;
  if (snow && flora.includes("plum") && q() < 0.3) {
    // a plum in blossom among the pines: dark wood, and clouds of small flowers
    const wood = "#5a454a",
      pink = LEAVES.plum[Math.floor(q() * 3)];
    trunk(0.09, 1.3, wood);
    for (const [a, b, c0, d] of [[0, 0.9, 0.9, 1.7], [0, 1.1, -0.85, 1.6], [0, 1.2, 0.2, 2.3]]) // prettier-ignore
      cut.add(P([[a - 0.06, b], [a + 0.06, b], [c0 + 0.03, d], [c0 - 0.03, d]]), wood, 0.018, 0); // prettier-ignore
    for (const [a, b, w] of [
      [0.85, 1.7, 0.42],
      [-0.8, 1.65, 0.45],
      [0.2, 2.3, 0.46],
      [-0.25, 1.95, 0.4],
      [0.45, 2.05, 0.34],
    ]) {
      // prettier-ignore
      cut.add(P(lobes(a, b, w, w * 0.62, 8, 0.22, q)), pink, 0.024, 0);
      cut.add(P(lobes(a - 0.06, b + 0.1, w * 0.62, w * 0.34, 7, 0.24, q)), LEAVES.plum[3], 0.028, 0);
    }
  } else if (snow && !cane) {
    bentPine(cut, P, c, q, "#e9f0f8");
  } else if (cane || r() < 0.2 || kind === "bamboo") {
    // a clump of bamboo, for a break in the skyline
    const leaf = snow ? RIME : dry ? DRY : LEAVES.bamboo;
    for (let i = 0; i < 4; i++) {
      const bx = (i - 1.5) * 0.34 + (q() - 0.5) * 0.16,
        h = 2.5 + q() * 1.4,
        lean = (q() - 0.5) * 0.5,
        col = leaf[i % 4];
      cut.add(
        P([
          [bx - 0.07, -0.5],
          [bx + 0.07, -0.5],
          [bx + lean + 0.04, h],
          [bx + lean - 0.04, h],
        ]),
        shade(col, 0.82),
        -0.03 + i * 0.001,
        0,
      );
      for (let k = 0; k < 7; k++) {
        const t = 0.42 + k * 0.095,
          f = k % 2 ? 1 : -1,
          lx = bx + lean * t,
          ly = h * t,
          len = 0.55 + q() * 0.35;
        cut.add(
          P([
            [lx, ly],
            [lx + f * len * 0.5, ly + 0.14],
            [lx + f * len, ly - 0.24],
            [lx + f * len * 0.45, ly - 0.09],
          ]),
          shade(col, 0.95 + q() * 0.25),
          0.022 + k * 0.0005,
          0,
        );
      }
    }
  } else if (kind === "willow") {
    // long strings of leaves let down all round
    trunk(0.1, 1.9, "#7d6848");
    cut.add(P(lobes(0, 2.1, 1.05, 0.5, 9, 0.16, q)), shade(c, 0.9), 0.02, 0);
    for (let i = 0; i < 9; i++) {
      const u = i / 4 - 1,
        l = 1.1 + q() * 0.7,
        y0 = 2.2 - u * u * 0.35;
      cut.add(P([[u - 0.1, y0], [u + 0.1, y0], [u * 1.16 + 0.07, y0 - l * 0.7], [u * 1.2, y0 - l], [u * 1.14 - 0.08, y0 - l * 0.6]]), shade(pal[i % pal.length], i % 2 ? 1.06 : 0.92), 0.024 + (i % 3) * 0.002, 0); // prettier-ignore
    }
  } else if (kind === "bare") {
    // dead wood: a few crooked limbs and no leaf on them
    trunk(0.09, 1.2, c);
    for (const [a, b, d, e] of [[0, 1, 0.8, 2.1], [0, 1.1, -0.7, 2.3], [0.4, 1.5, 1.05, 1.6], [-0.34, 1.65, -0.95, 1.75], [0, 1.15, 0.1, 2.7]]) // prettier-ignore
      cut.add(P([[a - 0.05, b], [a + 0.05, b], [d + 0.02, e], [d - 0.02, e]]), shade(c, 0.94), 0.02, 0); // prettier-ignore
  } else if (kind === "matsu") {
    bentPine(cut, P, c, q);
  } else {
    trunk(0.1, 1, "#8a6a50");
    const c2 = pal[(pal.indexOf(c) + 1) % pal.length];
    cut.add(P(lobes(0, 1.6, 0.98, 0.93, 9, 0.13, q)), shade(c, 0.9), 0.02, 0);
    cut.add(P(lobes(-0.07, 1.7, 0.76, 0.7, 8, 0.14, q)), c, 0.025, 0);
    cut.add(P(lobes(-0.2, 1.92, 0.42, 0.36, 6, 0.16, q)), shade(c2, 1.12), 0.03, 0);
  }
}
/** Small things on the near hills: tufts of cut grass or snowed-in shrubs, and a stone here and there. */
function litter(cut, x, y, s, snow, color, q) {
  const dark = shade(color, snow ? 0.88 : 0.82);
  if (q() < 0.25) {
    stone(cut, x, y, (0.5 + q() * 0.4) * s, snow, 0.05);
    return;
  }
  // (thin blades of all lengths; what stands out of the snow is a few dry ones)
  const n = snow ? 3 : 5;
  for (let k = 0; k < n; k++) {
    const u = k - (n - 1) / 2,
      h = (0.2 + q() * 0.24) * s,
      w = 0.02 * s,
      a = x + u * 0.07 * s,
      tip = a + (u * 0.05 + (q() - 0.5) * 0.08) * s;
    cut.add([[a - w, y], [a + w, y], [tip, y + h]], snow ? "#a99f94" : k % 2 ? dark : shade(color, 0.9), 0.05, 0); // prettier-ignore
  }
}

/**
 * A fold of the hill in front of a sight's foot, so that it stands in the ground and never hangs over the slope with
 * its cut-off foot showing. `from`: where the sight's own corners begin in the cut.
 */
function bank(cut, from, s, color) {
  const { pos } = cut;
  let foot = Infinity,
    x0 = Infinity,
    x1 = -Infinity;
  for (let i = from; i < pos.length; i += 3) foot = Math.min(foot, pos[i + 1]);
  for (let i = from; i < pos.length; i += 3)
    if (pos[i + 1] < foot + 0.9 * s) ((x0 = Math.min(x0, pos[i])), (x1 = Math.max(x1, pos[i])));
  const cx = (x0 + x1) / 2,
    w = (x1 - x0) / 2 + 1.8 * s,
    n = 24,
    top = [],
    lip = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1,
      y = foot + s * (0.6 - 1.1 * u ** 4 + Math.sin(u * 5 + from) * 0.07);
    top.push([cx + u * w, y]);
    lip.push([cx + u * w, y + 0.11 * s * (1 - u * u)]);
  }
  // (before the lit windows, too: a door never reaches below its doorstep)
  cut.add([...top].reverse(), color, 0.24, 0);
  cut.add([...top, ...lip.slice(1, -1).reverse()], "#fffaf0", 0.24, 0);
}

/** A mountain lower than the great one: two or three broken tops, with snow in the hollows below them. */
function lesserPeak(seed, rock, q) {
  const cut = new Cut(seed),
    f = q() < 0.5 ? 1 : -1,
    tall = 9.5 + q() * 2,
    P = (pts) => (f > 0 ? pts.map(([a, b]) => [a, b * tall]) : pts.map(([a, b]) => [-a, b * tall]).reverse());
  cut.add(P([[-25, -1.4], [27, -1.4], [27, 0], [19, 0.16], [13.5, 0.36], [9.6, 0.62], [7.4, 0.66], [4.6, 0.52], [1.4, 0.78], [-1.6, 1], [-3.2, 0.94], [-6.5, 0.62], [-11, 0.33], [-17, 0.12], [-25, 0]]), rock, 0, 0.1); // prettier-ignore
  cut.add(P([[-1.6, 1], [0.4, 0.62], [-0.8, 0.4], [2.6, 0], [27, 0], [19, 0.16], [13.5, 0.36], [9.6, 0.62], [7.4, 0.66], [4.6, 0.52], [1.4, 0.78]]), shade(rock, 0.88), 0.05, 0.1); // prettier-ignore
  cut.add(P([[-1.6, 1], [-3.2, 0.94], [-5.4, 0.72], [-4.2, 0.74], [-3.5, 0.6], [-2.4, 0.76], [-1.2, 0.56], [-0.1, 0.72]]), "#fffaf2", 0.1, 0.05); // prettier-ignore
  cut.add(P([[-1.6, 1], [-0.1, 0.72], [0.6, 0.62], [1.4, 0.7], [2.5, 0.68], [1.4, 0.78]]), "#d9dfee", 0.12, 0); // prettier-ignore
  cut.add(P([[9.6, 0.62], [7.4, 0.66], [5.9, 0.585], [6.9, 0.53], [7.7, 0.58], [8.6, 0.46], [9.4, 0.54], [10.6, 0.5], [10.9, 0.53]]), "#d9dfee", 0.12, 0); // prettier-ignore
  return cut;
}

/**
 * Whatever is far away has a place in the world and stays there: Kit runs past it, the near things fast and the far ones
 * slowly, and nothing goes along with the camera (but for the sun, the moon and the stars). Only on a page that climbs
 * high are the layers let up or down a little, so that there are still hills in the picture at its foot and at its top.
 * How much of a climb a layer stands still for (1: all of it), where `unit` is half the view's height at its depth and
 * `climb` the farthest the camera gets from its usual height.
 */
export const steady = (unit, climb) => Math.min(1, (0.5 * unit) / Math.max(climb, 0.01));

/** One step of `dt` seconds from the height `level` toward `over`: slow, but never more than a storey behind. */
export function settle(level, over, dt) {
  const to = level + (over - level) * (1 - Math.exp(-dt / 5));
  return Math.max(over - 7, Math.min(over + 7, to));
}

/**
 * The lie of the land: how high the ground runs around each part of the page (`at(x)`, over the page's usual ground
 * `yref`), smoothed over a good stretch. The layers rise with the land, not with Kit, so a jump or a stair leaves them be.
 * `climb`: the most Kit's ways leave the land.
 */
export function lieOf(grounds, W, yref) {
  const STEP = 4,
    WIDE = 18,
    n = Math.max(1, Math.ceil(W / STEP));
  // how high each floor runs at every step of the page
  const floors = Array.from({ length: n + 1 }, (_, i) =>
    grounds.filter((t) => t.x0 <= i * STEP + 2 && t.x1 >= i * STEP - 2).map((t) => t.y + 1.8 - yref),
  );
  const table = floors.map((_, i) => {
    let sum = 0,
      weight = 0;
    floors.forEach((ys, k) => {
      if (!ys.length) return; // (a gap)
      const w = Math.exp(-((((k - i) * STEP) / WIDE) ** 2) / 2) + 1e-9;
      sum += (w * ys.reduce((a, y) => a + y, 0)) / ys.length;
      weight += w;
    });
    return weight ? sum / weight : 0;
  });
  const at = (x) => {
    const u = Math.max(0, Math.min(n, x / STEP)),
      i = Math.min(n - 1, Math.floor(u)),
      k = u - i;
    return table[i] + (table[i + 1] - table[i]) * k * k * (3 - 2 * k);
  };
  return { at, climb: Math.max(0, ...floors.flatMap((ys, i) => ys.map((y) => Math.abs(y - table[i])))) + 2 };
}

export function createBackdrop({ root, stage, G, snow, r, anims, id, yref, grounds = [], won = false }) {
  const W = G.L.w,
    q = rng(G.L.w + 3), // (for looks only: r places things)
    seed = [...(id || "x")].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 997;
  const flora = floraOf(id),
    lie = lieOf(grounds, G.L.w, yref);
  /** A layer at rest at height `y` over the land, and how much of Kit's climbs over that land it makes. */
  const hold = (unit, y = 0) => ({ y, kit: 1 - steady(unit, lie.climb) });
  const D = stage.viewH / 2 / Math.tan((15 * Math.PI) / 180),
    HH = stage.viewH / 2;
  // where a height on screen lies at a depth, with the camera over the page's usual ground
  const atScreen = (s, z) => yref - (2.3 * -z) / D + s * HH * (1 + -z / D);
  const blank = !!G.def?.hush; // (nothing on this page has been painted yet, neither its lamps nor its sun)
  const lights = []; // { x, m: material index, k } windows and lamps that come on as Kit passes
  const layers = [];
  const air = (haze, y0, y1) => new GFX.AirMaterial(haze, y0, y1);
  const land = landOf(id, snow),
    colors = land.hills;
  const lampMat = (z) => {
    const m = new GFX.UnlitMaterial({ vertexColors: true, fog: false, side: GFX.DOUBLE });
    m.color.setScalar(1 - Math.min(0.3, -z * 0.006));
    m.painted = blank;
    return m;
  };

  LAYERS.forEach((L, li) => {
    const g = new GFX.Group();
    const scale = 1 + -L.z / D; // how much wider the view is at this depth
    const reach = stage.viewH * 1.35 * scale + 6;
    const x0 = -reach,
      x1 = W + reach;
    const unit = HH * scale;
    const ph = (k) => (((seed * (k + 3) * 0.618) % 1) + 1) * TAU;
    const base = atScreen(L.s, L.z);
    const ridge = (x) => {
      const u = x * L.f + ph(li);
      let y = Math.sin(u) * 0.62 + Math.sin(u * 2.3 + ph(li + 4)) * 0.3;
      if (li === 3) {
        // the far range: peaks
        const v = x * 0.05 + ph(9);
        y += (1 - Math.abs((((v % 2) + 2) % 2) - 1)) * 1.1 + Math.abs(Math.sin(v * 2.7)) * 0.35 - 0.6;
      }
      return base + y * L.roll * unit;
    };
    const cut = new Cut(seed + li * 100);
    const step = li === 3 ? 1.6 : 2.2;
    const line = [];
    for (let x = x0; x <= x1 + step; x += step) line.push([x, ridge(x)]);
    const edge = wobble(line, { seed: seed + li, amp: 0.05 * scale, step: 0.8, closed: false });
    const foot = base - unit * 3.4;
    const strip = (lo, hi, color, z, op) => {
      const c = new GFX.Color(color);
      for (let i = 0; i < edge.length - 1; i++) {
        const [ax, ay] = edge[i],
          [bx, by] = edge[i + 1];
        const at = op.pos.length / 3;
        op.ix.push(at, at + 1, at + 2, at, at + 2, at + 3);
        op.pos.push(ax, lo(ay), z, bx, lo(by), z, bx, hi(by), z, ax, hi(ay), z);
        for (let k = 0; k < 4; k++) op.col.push(c.r, c.g, c.b);
        if (op.al) op.al.push(0.34, 0.34, 0, 0);
      }
    };
    const lip = 0.075 * scale;
    strip(
      () => foot,
      (y) => y - lip,
      colors[li],
      0,
      cut,
    );
    strip(
      (y) => y - lip,
      (y) => y,
      "#fffaf0",
      0,
      cut,
    );
    // a second sheet a little down the slope, a shade darker: the hill is a stack of paper
    if (li < 3) {
      const c2 = "#" + new GFX.Color(colors[li]).multiplyScalar(snow ? 0.93 : 0.9).getHexString();
      const drop = 0.17 * unit,
        top = (x) => ridge(x + 7) - drop - Math.sin(x * L.f * 3) * 0.04 * unit;
      // (in upright pieces: one that ran the whole page would keep its slice in view from everywhere)
      for (let x = x0; x <= x1; x += step)
        cut.add([[x, foot], [x + step, foot], [x + step, top(x + step)], [x, top(x)]], c2, 0.03, 0); // prettier-ignore
    } else if (snow) {
      for (let x = x0; x < x1; x += 1.6) {
        // snow lies thick on the far peaks
        const hi = ridge(x) - base;
        if (hi > 0.2 * L.roll * unit)
          cut.add(
            [
              [x - 1, ridge(x - 1) - lip],
              [x, ridge(x) - lip],
              [x + 1, ridge(x + 1) - lip],
              [x + 0.9, ridge(x + 1) - 0.1 * unit],
              [x, ridge(x) - 0.17 * unit],
              [x - 0.9, ridge(x - 1) - 0.1 * unit],
            ],
            "#fbfdff",
            0.02,
            0.05,
          );
      }
    }
    // the sights that stand on this hill
    const o = {
      cut,
      lights: [],
      piece(px, py, pz) {
        const p = { cut: new Cut(seed + px), x: px, y: py, z: pz, move: null };
        moving.push(p);
        return p;
      },
    };
    const moving = [];
    const taken = [];
    for (const [name, at, layer, size] of SIGHTS[id] || []) {
      if (layer !== li) continue;
      const x = at * W;
      const before = cut.pos.length;
      buildSight(name, o, x, ridge(x) - 0.4 * size, size, r, snow);
      // (in front of the hill's own paper)
      for (let i = before + 2; i < cut.pos.length; i += 3) cut.pos[i] += 0.06;
      bank(cut, before, size, "#" + new GFX.Color(colors[li]).multiplyScalar(snow ? 0.93 : 0.9).getHexString());
      taken.push([x, size * 7]);
    }
    const woods = []; // where the trees are
    // woods in clumps with open ground between them, and none in front of a sight
    if (li < 3) {
      let x = x0;
      while (x < x1) {
        const n = 2 + Math.floor(r() * 5);
        for (let i = 0; i < n; i++) {
          x += (0.7 + r() * 1.1) * (0.8 + li * 0.35);
          if (taken.some(([tx, w]) => Math.abs(tx - x) < w)) continue;
          tree(cut, x, ridge(x) - 0.25, (0.62 + r() * 0.42) * (0.8 + li * 0.35), snow, r, q, flora, land.dry);
          woods.push(x);
        }
        x += (5 + r() * 11) * (0.8 + li * 0.3);
      }
    }
    if (li === 1) flyKite(o, { id, W, ridge, clear: (x) => Math.min(...woods.map((a) => Math.abs(a - x)), ...taken.map(([a, w]) => Math.abs(a - x) - w)) }); // prettier-ignore
    if (li < 2)
      for (let x = x0; x < x1; x += (0.9 + q() * 2.4) * scale)
        litter(cut, x, ridge(x) - (0.12 + q() * 0.75) * 0.5 * unit, (0.8 + q() * 0.5) * scale, snow, colors[li], q);
    if (!li) layValley(o, { id, x0, x1, ridge, unit, scale, color: colors[0], snow, q: rng(seed + 31) });
    // (the mist lies low; the valley under the nearest hill shows through it for a good way down)
    const paper = air(L.haze, base - unit * (li ? 0.55 : 1.9), base + unit * 0.2);
    for (const slice of cut.slices((li ? 16 : 9) * scale)) g.add(new GFX.Mesh(slice, paper));
    // its shadow on the layer behind
    const sh = { pos: [], col: [], al: [], ix: [] };
    strip(
      (y) => y - 0.2,
      (y) => y + 0.13 * unit,
      snow ? "#5a6c94" : "#6a5a62",
      -0.4,
      sh,
    );
    const sg = new GFX.Geometry();
    sg.setAttribute("position", new GFX.Attribute(sh.pos, 3));
    const rgba = [];
    for (let i = 0; i < sh.al.length; i++)
      rgba.push(sh.col[i * 3], sh.col[i * 3 + 1], sh.col[i * 3 + 2], sh.al[i] * (1 - L.haze));
    sg.setAttribute("color", new GFX.Attribute(rgba, 4));
    sg.setIndex(sh.ix);
    if (li < 3)
      g.add(
        new GFX.Mesh(
          sg,
          new GFX.UnlitMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false }),
        ),
      );
    // moving pieces: sails and flags
    for (const p of moving) {
      const m = new GFX.Mesh(p.cut.geometry(), air(L.haze, base - unit * 9, base - unit * 8));
      m.position.set(p.x, p.y, p.z + 0.1);
      m.userData.x = p.x;
      m.scale.x = p.flip || 1;
      g.add(m);
      if (p.move) anims.push((t) => m.visible && p.move(t, m));
    }
    // windows and lamps
    if (o.lights.length) {
      const lc = new Cut(seed);
      const spans = [];
      for (const l of o.lights) {
        const from = lc.pos.length / 3;
        lc.add(l.pts, "#ffffff", l.z || 0.2, 0);
        spans.push({ x: l.x, from, to: lc.pos.length / 3, k: 0 });
        const h = glow("#ffb85a", 2.6 * l.halo, 0);
        h.material.fog = false;
        h.position.set(l.x, l.y, (l.z || 0.2) + 0.1);
        h.visible = false;
        g.add(h);
        spans.at(-1).halo = h;
      }
      const lg = lc.geometry();
      g.add(new GFX.Mesh(lg, lampMat(L.z)));
      lights.push(...spans.map((s) => ({ ...s, haze: L.haze, attr: lg.attributes.color, seen: -1 })));
    }
    g.position.z = L.z;
    root.add(g);
    layers.push({ g, ...hold(unit) });
  });

  // ---------- the mountains behind the hills: the great one, and lesser ones farther along ----------
  const peak = new Cut(seed + 7);
  {
    // both sides sweep up to a flat, notched top
    const slope = (f) =>
      [
        [1, 0],
        [0.7, 0.13],
        [0.46, 0.3],
        [0.28, 0.52],
        [0.16, 0.76],
        [0.085, 0.985],
      ].map(([u, v]) => [f * u * 26, v * 17]);
    const rock = snow ? "#7f92bd" : "#7f8fb4";
    peak.add([...slope(1), [0.6, 16.4], [-0.7, 16.9], ...slope(-1).reverse()], rock, 0, 0.1);
    peak.add(
      [
        [-26, -14],
        [26, -14],
        [26, 0.02],
        [-26, 0.02],
      ],
      rock,
      0,
      0,
    ); // (its foot, for whoever climbs high)
    peak.add([[2, 0], ...slope(1), [0.6, 16.4], [1.6, 11], [4.5, 6]], shade(rock, 0.88), 0.05, 0.1);
    // its snow, running down in tongues
    const cap = [
      [2.21, 16.7],
      [0.6, 16.4],
      [-0.7, 16.9],
      [-2.21, 16.7],
      [-4.2, 12.9],
      [-6, 10.4],
      [-4.9, 10.8],
      [-4.2, 9.2],
      [-3.1, 11.1],
      [-1.9, 8.4],
      [-0.7, 11],
      [0.5, 9],
      [1.5, 11.3],
      [2.8, 8.6],
      [3.7, 10.9],
      [5, 9.6],
      [6, 10.4],
      [4.2, 12.9],
    ];
    peak.add(cap, "#fffaf2", 0.1, 0.05);
    peak.add(
      [
        [2.21, 16.7],
        [0.6, 16.4],
        [1.6, 13],
        [1.5, 11.3],
        [2.8, 8.6],
        [3.7, 10.9],
        [5, 9.6],
        [6, 10.4],
        [4.2, 12.9],
      ],
      "#d9dfee",
      0.12,
      0,
    );
  }
  {
    const z = -66,
      sc = 1 + -z / D,
      view = stage.viewH * 1.1 * sc, // (about half of what a wide phone sees at that depth)
      foot = atScreen(0.13, z),
      gap = view * 1.75,
      n = Math.max(1, Math.round((W + view * 0.7) / gap)),
      // (the great one is there where the page begins on some pages, and in the middle or at the end of others)
      great = seed % n;
    const rock = snow ? "#7f92bd" : "#7f8fb4";
    for (let i = 0; i < n; i++) {
      const cut = i === great ? peak : lesserPeak(seed + i * 13, rock, q);
      const m = new GFX.Mesh(cut.geometry(), air(0.42, -4, 9));
      const x = n > 1 ? -view * 0.3 + i * gap + (q() - 0.5) * gap * 0.2 : W * 0.5 - view * 0.4;
      m.position.set(x, foot, z);
      root.add(m);
      layers.push({ g: m, ...hold(HH * sc, foot) });
    }
  }

  // ---------- clouds ----------
  const sky = new GFX.Group();
  root.add(sky);
  layers.push({ g: sky, ...hold(HH * (1 + 30 / D)) });
  const n = Math.ceil((W + 60) / 17);
  for (let i = 0; i < n; i++) {
    const z = -20 - r() * 20,
      sc = 1 + -z / D,
      s = (0.7 + r() * 0.6) * sc * 0.55;
    const c = new Cut(seed + i);
    const back = snow ? "#dde6f2" : "#f0dfc4",
      front = snow ? "#ffffff" : "#fffaf0";
    // long bars of mist with round ends, stacked as a woodblock print stacks them
    const bar = (cx, cy, w, h, col, z2) => {
      const pts = [];
      for (const f of [1, -1])
        for (let k = 0; k <= 8; k++) {
          const a = -Math.PI / 2 + (k / 8) * Math.PI;
          pts.push([(cx + f * (w - h + Math.cos(a) * h)) * s, (cy + f * Math.sin(a) * h) * s]);
        }
      c.add(pts, col, z2, 0);
    };
    const f = i % 2 ? 1 : -1;
    bar(f * 0.7, 1.06, 2.1, 0.33, back, 0);
    bar(-f * 0.5, 0.5, 3, 0.33, front, 0.1);
    bar(f * 1.1, -0.04, 2.5, 0.31, back, 0.05);
    bar(-f * 1.5, 1.5, 1.1, 0.24, front, 0.08);
    const g = new GFX.Group();
    g.add(new GFX.Mesh(c.geometry(), air(snow ? 0.15 : 0.12, -99, -98)));
    const x = -26 + i * 17 + r() * 9,
      y = atScreen(0.5 + r() * 0.42, z);
    g.position.set(x, y, z);
    const p = r() * 6;
    anims.push((t) => {
      g.position.y = y + Math.sin(t * 0.5 + p) * 0.22;
      g.position.x = x + Math.sin(t * 0.045 + p) * 2.4;
      g.rotation.z = Math.sin(t * 0.4 + p) * 0.012;
    });
    sky.add(g);
  }

  // ---------- the sun or moon: a paper disc in rings, with a soft halo ----------
  const orb = new GFX.Group();
  const orbMat = new GFX.UnlitMaterial({ color: "#ffffff", map: grain(), fog: false });
  orb.add(
    card(ellipsePts(0, 0, 4, 4, 40), "#ffffff", { depth: 0.2, cast: false, receive: false, mat: orbMat, edge: false }),
  );
  const ringMat = new GFX.UnlitMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    fog: false,
  });
  orbMat.painted = ringMat.painted = blank;
  for (const rr of [5.4, 7.2]) {
    const m = new GFX.Mesh(new GFX.CircleGeometry(rr, 48), ringMat);
    m.position.z = -0.4 - rr * 0.05;
    orb.add(m);
  }
  const craterMat = new GFX.UnlitMaterial({
    color: "#b9c4dc",
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const craters = [];
  for (const [cx, cy, cr] of [
    [-1.2, 1.1, 0.9],
    [1.4, -0.6, 0.7],
    [0.2, -1.8, 0.5],
    [-1.8, -1, 0.4],
  ]) {
    const cm = new GFX.Mesh(new GFX.CircleGeometry(cr, 18), craterMat);
    cm.position.set(cx, cy, 0.22);
    craters.push(cm);
    orb.add(cm);
  }
  const orbGlow = glow("#ffffff", 26, 0.35);
  orbGlow.position.z = 1.2; // (it faces the camera, so it leans: far enough out not to cut into the disc)
  orbGlow.material.fog = false;
  orb.add(orbGlow);
  root.add(orb);
  const starMat = new GFX.SpriteMaterial({
    map: glowTexture(),
    size: 0.4,
    color: "#fff6dc",
    transparent: true,
    opacity: 0,
    depthWrite: false,
    additive: true,
    fog: false,
  });
  const starGeo = new GFX.Geometry();
  const sp = [];
  for (let i = 0; i < 90; i++) sp.push((r() - 0.5) * 150, (r() - 0.35) * 46, 0);
  starGeo.setAttribute("position", new GFX.Attribute(sp, 3));
  const stars = new GFX.Points(starGeo, starMat);
  root.add(stars);
  // now and then one falls (not over a Guardian's fight, where every light means something)
  const fallMat = new GFX.UnlitMaterial({ map: glowTexture(), color: "#fff6dc", transparent: true, opacity: 0, depthWrite: false, additive: true, fog: false }); // prettier-ignore
  const falling = new GFX.Mesh(new GFX.PlaneGeometry(1, 1), fallMat);
  falling.visible = false;
  falling.everywhere = true;
  root.add(falling);
  const fall = { wait: 6, t: 1, x: 0, y: 0, dir: 1 };
  function fallingStar(dt, v, hw) {
    if (fall.t < 1) {
      fall.t += dt / 1.1;
      const k = Math.min(1, fall.t),
        a = -0.3;
      falling.visible = k < 1;
      falling.position.set(fall.x + fall.dir * k * 0.45 * hw, fall.y - k * 0.45 * hw * Math.tan(-a), -77);
      falling.rotation.z = a * fall.dir;
      falling.scale.set(15 * Math.sin(k * Math.PI) + 0.5, 1, 1);
      fallMat.opacity = Math.min(1, 2.2 * Math.sin(k * Math.PI)) * starMat.opacity;
    } else if (stars.visible && !G.def?.arena && (fall.wait -= dt) < 0) {
      fall.wait = 9 + Math.random() * 14;
      fall.t = 0;
      fall.dir = Math.random() < 0.5 ? 1 : -1;
      fall.x = v.x - fall.dir * (0.1 + Math.random() * 0.6) * hw;
      fall.y = v.y + HH * (1 + 77 / D) * (0.5 + Math.random() * 0.16);
    }
  }

  // ---------- shafts of light slanting through the page by day ----------
  const shaftMat = new GFX.UnlitMaterial({
    map: beamTexture(),
    color: "#fff0c4",
    transparent: true,
    opacity: 0,
    depthWrite: false,
    additive: true,
    fog: false,
  });
  const beams = [0, 1, 2].map((i) => {
    const m = new GFX.Mesh(new GFX.PlaneGeometry(2.6 + i * 1.3, 26), shaftMat);
    m.rotation.z = -0.42;
    root.add(m);
    return m;
  });

  const skyfolk = createSkyfolk(root, stage, id, { D, halfH: HH, won });

  let level = null, // the height over the land that the layers have settled to
    lastMood = null,
    orbS = 0.5,
    glowed = -1;
  const c = new GFX.Color();
  function relight(M) {
    lastMood = M;
    stage.scene.air.light.set(M.light);
    stage.scene.air.mist.set(M.mist);
    ringMat.color.set(M.orb[0]);
    ringMat.opacity = 0.1 + M.orb[1] * 0.08;
    orbMat.color.set(M.orb[0]);
    orbGlow.material.color.set(M.orb[0]);
    glowed = -1;
    // (what the hour doesn't show isn't drawn at all)
    craterMat.opacity = Math.max(0, (M.orb[2] - 0.6) / 0.4) * 0.5; // craters only on a night moon
    starMat.opacity = M.orb[2];
    for (const m of craters) m.visible = craterMat.opacity > 0.005;
    stars.visible = starMat.opacity > 0.005;
    orbS = M.orb[3];
    shaftMat.opacity = M.beams ?? 0;
    shaftMat.color.set(M.sun[0]);
  }
  /** `lit(x)`: how far the page has woken at x (0 or 1), for the windows. */
  function update(dt, t, woken) {
    const M = stage.mood,
      v = stage.view;
    if (M && M !== lastMood) relight(M);
    // (the Heron swallows its light, too)
    const night = G.boss?.night || 0;
    if (M && night !== glowed) {
      glowed = night;
      const k = 1 - 0.93 * night;
      orbGlow.material.opacity = (0.2 + M.orb[1] * 0.3) * (1 - night);
      c.set(M.orb[0]);
      orbMat.color.setRGB(c.r * k, c.g * k, c.b * k);
      ringMat.opacity = (0.1 + M.orb[1] * 0.08) * (1 - night);
    }
    const rise = lie.at(v.x),
      over = v.y - yref - rise;
    // (up and down a tall shaft the hills come after slowly: a jump is over before they have stirred)
    level = settle(level ?? over, over, dt);
    for (const l of layers) l.g.position.y = l.y + rise + level * l.kit;
    // only the lights of the sky keep their place in the frame, sliding a little as Kit crosses the page
    const u = W > 1 ? v.x / W - 0.5 : 0;
    const oz = -70,
      hw = stage.halfW() * (1 + -oz / D);
    orb.position.set(v.x + hw * (0.42 - u * 0.5), v.y - (2.3 * -oz) / D + orbS * HH * (1 + -oz / D), oz);
    skyfolk.update(t);
    stars.position.set(v.x - hw * u * 0.5, v.y + 4, -78); // (they turn with the moon)
    fallingStar(dt, v, hw);
    starMat.size = 0.362 + Math.sin(t * 1.3) * 0.054;
    beams.forEach((b, i) => {
      b.visible = shaftMat.opacity > 0.005;
      if (!b.visible) return;
      // (up and down they slide along their own slant, which nobody can see)
      // (they stand on the page: one that is left behind comes in again ahead, well outside the picture)
      const span = stage.halfW() * 3.4 + 14,
        x = (((i * 0.37 * span + t * 0.12 - v.x + v.y * Math.tan(0.42)) % span) + span) % span;
      b.position.set(v.x - span / 2 + x, v.y + 1.5, -4.2 - i * 2.2);
    });
    const dark = M ? 1.15 - c2.set(M.light).lightness() * 0.75 : 1; // lamps glow softly by day
    // windows light up as Kit comes level with them, one after another
    for (const l of lights) {
      const to = woken(l.x) ? 1 : 0;
      if (l.k !== to) l.k = to ? Math.min(1, l.k + dt * 1.4) : 0;
      const near = Math.abs(l.x - v.x) < 70;
      if (l.halo) {
        l.halo.visible = near && l.k > 0.01;
        l.halo.material.opacity = l.k * dark * (0.5 + Math.sin(t * 2.2 + l.x) * 0.06);
      }
      if (l.seen === l.k && l.mood === M) continue;
      l.seen = l.k;
      l.mood = M;
      // (one that is out is plain paper in the same air as the hill it hangs on, never a black hole in the picture)
      c.set("#a3917f")
        .multiply(c2.set(M?.light || "#ffffff"))
        .lerp(c2.set(M?.mist || "#ffffff"), l.haze)
        .lerp(c2.set("#ffd98a"), l.k);
      for (let i = l.from; i < l.to; i++) l.attr.setXYZ(i, c.r, c.g, c.b);
      l.attr.changed();
    }
  }
  const c2 = new GFX.Color();
  return { update, layers, lights };
}

let beamTex = null;
/** A shaft of light: soft at its sides, fading out toward the ground. */
function beamTexture() {
  if (beamTex) return beamTex;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const g = c.getContext("2d");
  const img = g.createImageData(64, 128);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 64; x++) {
      const u = Math.sin((x / 63) * Math.PI) ** 2,
        v = Math.sin(Math.min(1, (y / 127) * 1.15) * Math.PI) ** 0.8 || 0,
        i = (y * 64 + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = 255 * u * v;
    }
  g.putImageData(img, 0, 0);
  beamTex = new GFX.Texture(c);
  return keep(beamTex);
}
