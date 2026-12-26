// What lies below the nearest hill, where a gap in the path or a high platform lets one look down: fields in steps, each
// a sheet of paper on the one behind it, worked by whoever lives there in this season. It is all part of that hill's own
// mesh (backdrop.js) but for a few folk who move, so a page pays next to nothing for it.
import * as GFX from "../engine/index.js";
import { ellipsePts } from "./paper.js";
import { lobes, shade } from "./snip.js";

// how far below the ridge each step lies, in halves of the picture's height
const STEPS = [0.36, 0.56, 0.8, 1.1, 1.5, 2.05];
/** What the valley of each page grows. `folk`: who stands in it. `lamps`: its stone lanterns light as Kit passes. */
const VALLEYS = {
  "1-1": { kind: "paddy", folk: ["farmer", "heron", "heron"] },
  "1-2": { kind: "pond", folk: ["heron"], lamps: true, water: "#9fc6cf" },
  "1-3": { kind: "marsh", folk: ["scarecrow", "scarecrow", "heron"], water: "#c9bfa4" },
  "1-4": { kind: "pond", folk: ["heron", "farmer"], bridge: true, bloom: ["#7d86d6", "#a08fdc", "#f3e6f4"] },
  "1-5": { kind: "harvest", folk: ["farmer", "scarecrow"] },
  "1-6": { kind: "tea", folk: ["farmer"], lamps: true, leaf: ["#7488b4", "#667aa6"], tip: ["#a9bde0", "#98add4"] }, // (in the last light green turns to mud) prettier-ignore
  "1-B": { kind: "pond", folk: [], water: "#9fb0c0" },
  "2-1": { kind: "snow", folk: ["hare"] },
  "2-2": { kind: "snow", folk: ["hare", "heron"], ice: true },
  "2-3": { kind: "snow", folk: [], ice: true, rocks: true },
  "2-4": { kind: "snow", folk: ["hare", "scarecrow"], stacks: true },
  "2-5": { kind: "snow", folk: ["hare"], rocks: true },
  "2-6": { kind: "snow", folk: [], lamps: true, stacks: true },
  "2-B": { kind: "snow", folk: [], rocks: true },
  "3-1": { kind: "paddy", folk: ["heron"] },
};
export const VALLEY_PAGES = Object.keys(VALLEYS);

const mix = (a, b, k) => "#" + new GFX.Color(a).lerp(new GFX.Color(b), k).getHexString();
const at = (pts, x, y, s, f = 1) => {
  const p = pts.map(([a, b]) => [x + a * s * f, y + b * s]);
  return f < 0 ? p.reverse() : p;
};

// ---------- who stands in the fields ----------
// (feet at the origin; `move` sways them round it)
const FOLK = {
  /** A white heron, fishing: it looks about, and dips. */
  heron(c) {
    for (const x of [-0.06, 0.08]) c.add([[x - 0.02, -0.1], [x + 0.02, -0.1], [x + 0.02, 0.62], [x - 0.02, 0.62]], "#7a6a58", 0, 0); // prettier-ignore
    c.add([[-0.62, 0.62], [-0.1, 0.5], [0.3, 0.7], [0.22, 0.98], [-0.14, 1]], "#f6f1e6", 0.01, 0); // prettier-ignore
    c.add([[-0.62, 0.62], [-0.1, 0.5], [0.06, 0.62], [-0.2, 0.8]], "#cfd2d2", 0.02, 0); // prettier-ignore
    c.add([[0.12, 0.9], [0.27, 0.8], [0.36, 1.2], [0.26, 1.42], [0.16, 1.4], [0.24, 1.2]], "#f6f1e6", 0.015, 0); // prettier-ignore
    c.add(
      [
        [0.15, 1.36],
        [0.36, 1.36],
        [0.3, 1.52],
        [0.18, 1.52],
      ],
      "#f6f1e6",
      0.02,
      0,
    );
    c.add(
      [
        [0.33, 1.37],
        [0.68, 1.36],
        [0.34, 1.46],
      ],
      "#d8a04a",
      0.018,
      0,
    );
    c.add(
      [
        [0.02, 1.5],
        [0.2, 1.45],
        [0.3, 1.53],
      ],
      "#4a4a58",
      0.025,
      0,
    );
    return (t, m, p) => {
      const u = (t * 0.13 + p) % 1;
      const dip = u < 0.12 ? Math.sin((u / 0.12) * Math.PI) ** 2 : 0;
      m.rotation.z = -dip * 0.55 + Math.sin(t * 0.7 + p * 9) * 0.02;
    };
  },
  /** Somebody in a straw hat, bent over the row. */
  farmer(c) {
    c.add([[-0.3, -0.1], [-0.12, -0.1], [-0.02, 0.5], [-0.26, 0.55]], "#5b6a86", 0, 0); // prettier-ignore
    c.add([[0, -0.1], [0.16, -0.1], [0.04, 0.55], [-0.2, 0.5]], "#4c5a75", 0.004, 0); // prettier-ignore
    c.add([[-0.34, 0.46], [0, 0.4], [0.5, 0.72], [0.36, 1.02], [-0.16, 0.86]], "#3f5688", 0.01, 0); // prettier-ignore
    c.add(
      [
        [0.3, 0.76],
        [0.44, 0.7],
        [0.62, 0.22],
        [0.5, 0.2],
      ],
      "#e6c4a0",
      0.02,
      0,
    );
    c.add(
      [
        [0.16, 0.92],
        [0.42, 1.24],
        [0.86, 0.72],
      ],
      "#e2c47e",
      0.03,
      0,
    );
    c.add(
      [
        [0.36, 1],
        [0.42, 1.24],
        [0.86, 0.72],
      ],
      "#c9a65e",
      0.032,
      0,
    );
    return (t, m, p) => {
      m.rotation.z = Math.sin(t * 1.1 + p * 7) * 0.05 - 0.03;
    };
  },
  /** A scarecrow in an old coat: nobody is fooled by it but the wind. */
  scarecrow(c) {
    c.add(
      [
        [-0.05, -0.2],
        [0.05, -0.2],
        [0.05, 1.3],
        [-0.05, 1.3],
      ],
      "#7a5c40",
      0,
      0,
    );
    c.add(
      [
        [-0.78, 0.94],
        [0.78, 1],
        [0.78, 1.07],
        [-0.78, 1.02],
      ],
      "#7a5c40",
      0.002,
      0,
    );
    c.add([[-0.74, 0.72], [-0.66, 1.1], [0.66, 1.12], [0.76, 0.76], [0.3, 0.84], [0.34, 0.3], [0.1, 0.4], [-0.08, 0.28], [-0.34, 0.36], [-0.3, 0.82]], "#8a4a40", 0.01, 0); // prettier-ignore
    c.add(
      [
        [-0.08, 1.1],
        [0.08, 1.1],
        [0.02, 0.36],
        [-0.04, 0.36],
      ],
      "#d9c08c",
      0.014,
      0,
    );
    c.add(ellipsePts(0, 1.3, 0.2, 0.2, 10), "#efe0bd", 0.016, 0);
    c.add(
      [
        [-0.46, 1.34],
        [0.46, 1.38],
        [0.02, 1.76],
      ],
      "#cfaa62",
      0.02,
      0,
    );
    return (t, m, p) => {
      m.rotation.z = Math.sin(t * 0.9 + p * 8) * 0.05 + Math.sin(t * 2.3 + p) * 0.02;
    };
  },
  /** A hare in its winter coat, up on its hind legs to listen. */
  hare(c) {
    c.add(
      lobes(-0.05, 0.28, 0.32, 0.3, 6, 0.06, () => 0.4),
      "#c9d2e4",
      0,
      0,
    );
    c.add([[-0.12, 0.3], [0.2, 0.24], [0.24, 0.78], [0, 0.8]], "#dfe5f0", 0.01, 0); // prettier-ignore
    c.add(
      lobes(0.16, 0.86, 0.2, 0.16, 6, 0.04, () => 0.4),
      "#e6ebf4",
      0.015,
      0,
    );
    c.add([[0.02, 0.94], [0.14, 0.96], [0.06, 1.4], [-0.04, 1.36]], "#d3dbea", 0.02, 0); // prettier-ignore
    c.add([[0.12, 0.96], [0.22, 0.94], [0.24, 1.42], [0.14, 1.42]], "#e6ebf4", 0.022, 0); // prettier-ignore
    c.add(ellipsePts(0.24, 0.89, 0.03, 0.03, 6), "#3a4260", 0.024, 0);
    return (t, m, p) => {
      const u = (t * 0.17 + p) % 1;
      m.scale.y = 1 - (u > 0.8 ? Math.sin(((u - 0.8) / 0.2) * Math.PI) * 0.28 : 0);
    };
  },
};

/**
 * Lay the valley of page `id` into the nearest hill's `cut`. `x0`..`x1` is how far the hill reaches, `ridge(x)` its edge,
 * `unit` half the picture's height at that depth. `o.piece` and `o.lights` take what moves and what lights up.
 */
export function layValley(o, { id, x0, x1, ridge, unit, scale, color, snow, q }) {
  const V = VALLEYS[id];
  if (!V) return;
  const { cut } = o,
    ph = STEPS.map(() => q() * 40),
    lip = 0.05 * scale;
  // each step's edge waves on its own: where two meet, one runs out behind the other, as the lines of a slope do
  const edge = (k, x) => {
    const u = x * 0.1 + ph[k];
    return ridge(x) * 0.4 + ridge(x0) * 0.6 - unit * (STEPS[k] + 0.075 * Math.sin(u) + 0.05 * Math.sin(u * 2.7 + 1.3) + 0.02 * Math.sin(u * 6.1)); // prettier-ignore
  };
  const tone = STEPS.map((_, k) => shade(color, (k % 2 ? 0.985 : 0.93) - k * 0.022));
  const z = (k) => 0.3 + k * 0.05;
  // a piece of step k from xa to xb: its top follows the edge `a` below it, its foot `b`
  const field = (k, xa, xb, a, b, col, dz, round = 0) => {
    const n = round ? 14 : Math.max(3, Math.ceil((xb - xa) / 2.3)),
      top = [],
      foot = [];
    for (let i = 0; i <= n; i++) {
      // (a round one is drawn closer at its ends, where it bends)
      const u = round ? -Math.cos((i / n) * Math.PI) : (i / n) * 2 - 1,
        x = xa + ((xb - xa) * (u + 1)) / 2,
        e = round ? (1 - Math.abs(u) ** round) ** (1 / 2) : 1,
        mid = a + (b - a) * 0.3;
      top.push([x, edge(k, x) - mid + (mid - a) * e]);
      foot.push([x, edge(k, x) - mid - (b - mid) * e]);
    }
    if (round) (top.pop(), top.shift()); // (its two ends are one corner each)
    cut.add([...foot, ...top.reverse()], col, z(k) + dz, 0);
  };
  const spare = () => 0.75 + q() * 0.5;
  const step = 12 * scale;
  const dry = V.kind === "marsh" || V.kind === "harvest";

  for (let k = 0; k < STEPS.length; k++) {
    const shelf = ((STEPS[k + 1] ?? STEPS[k] + 0.6) - STEPS[k]) * unit,
      big = scale * (0.62 + k * 0.1); // (what stands lower stands nearer)
    for (let x = x0; x < x1; x += step) {
      const xb = Math.min(x1, x + step);
      field(k, x, xb, -0.05 * unit, 0, shade(tone[Math.max(0, k - 1)], 0.93), -0.01); // its shadow on the step behind
      field(k, x, xb, 0, lip, mix(tone[k], "#fffaf0", 0.62), 0);
      field(k, x, xb, lip, k < STEPS.length - 1 ? shelf + 0.3 * unit : 1.6 * unit, tone[k], 0);
    }
    for (let x = x0 + q() * 6; x < x1;) {
      const w = (3.4 + q() * 5) * scale,
        y = (a) => edge(k, a);
      grow[V.kind](o, { V, k, x, w, y, z: z(k), big, shelf, field, q, tone: tone[k], spare, unit });
      x += w + (V.kind === "paddy" ? 0.35 + q() * 0.5 : 2 + q() * 7) * scale;
    }
    // a bush or a stone here and there, and reeds where it is wet
    for (let x = x0 + q() * 9; x < x1; x += (5 + q() * 14) * scale) {
      const y = edge(k, x) - lip;
      if (q() < 0.4) stone(cut, x, y - 0.1, big * spare(), snow, z(k) + 0.03);
      else if (snow) mound(cut, x, y, big * spare(), z(k) + 0.03, q);
      else if (dry) reeds(cut, x, y, big * spare(), z(k) + 0.03, ["#b59a5c", "#a08548", "#c9b070"], q);
      else reeds(cut, x, y, big * spare(), z(k) + 0.03, ["#6f9a5a", "#83ad64", "#5d8650"], q);
    }
  }
  // who is about: spread along the page on the upper steps, where a gap in the path shows them
  const reach = x1 - x0;
  const n = V.folk.length ? Math.round(reach / (26 * scale)) : 0;
  for (let i = 0; i < n; i++) {
    const kind = V.folk[i % V.folk.length],
      k = 1 + ((i * 2 + (q() < 0.5 ? 1 : 0)) % 3),
      x = x0 + ((i + 0.2 + q() * 0.6) / n) * reach,
      size = scale * (0.62 + k * 0.1),
      p = o.piece(x, edge(k, x) - lip * 2 - 0.12 * unit * q(), z(k) + 0.04),
      phase = q(),
      f = q() < 0.5 ? 1 : -1;
    const sway = FOLK[kind](p.cut);
    for (let j = 0; j < p.cut.pos.length; j += 3) ((p.cut.pos[j] *= size), (p.cut.pos[j + 1] *= size));
    p.flip = f;
    p.move = (t, m) => sway(t, m, phase);
  }
}

/** A round stone, lit from the left, half a cap of snow on it. */
export function stone(cut, x, y, s, snow, z) {
  const w = 0.42 * s;
  cut.add(at([[-1, 0], [1, 0], [0.94, 0.36], [0.58, 0.68], [0, 0.78], [-0.6, 0.64], [-0.95, 0.32]], x, y, w), snow ? "#a3afc4" : "#a39888", z, 0); // prettier-ignore
  cut.add(at([[0.3, 0], [1, 0], [0.94, 0.36], [0.58, 0.68], [0.12, 0.42]], x, y, w), snow ? "#8b98b2" : "#8b8072", z + 0.004, 0); // prettier-ignore
  if (snow) cut.add(at([[-0.9, 0.42], [-0.3, 0.54], [0.2, 0.46], [0.84, 0.52], [0.6, 0.76], [0, 0.9], [-0.62, 0.74]], x, y, w), "#f6f9fd", z + 0.008, 0); // prettier-ignore
}
/** A bush with the snow lying on it. */
function mound(cut, x, y, s, z, q) {
  // (a dome that sits on the slope with a flat foot, and the snow only on its crown)
  const dome = (k, low, jag) => {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI,
        e = 1 + (i % 2 ? 0.05 : -0.04) - k;
      pts.push([Math.cos(a) * 0.62 * e, low + Math.sin(a) * (0.6 * e - low)]);
    }
    for (let i = 1; i < jag; i++) pts.push([-0.62 * (1 - k) * (1 - (i / jag) * 2), low + (i % 2 ? 0.12 : -0.03)]);
    return at(pts, x, y, s);
  };
  cut.add(dome(0, 0, 0), "#8ea79f", z, 0);
  for (let i = 0; i < 3; i++)
    cut.add(ellipsePts(x + (i - 1) * 0.3 * s + (q() - 0.5) * 0.1 * s, y + 0.16 * s, 0.09 * s, 0.07 * s, 6), "#7b958d", z + 0.002, 0); // prettier-ignore
  cut.add(dome(0.12, 0.3, 6), "#f2f6fb", z + 0.005, 0);
}
function reeds(cut, x, y, s, z, cols, q) {
  for (let i = 0; i < 6; i++) {
    const a = x + (i - 2.5) * 0.13 * s,
      h = (0.6 + q() * 0.7) * s,
      l = (q() - 0.4) * 0.4 * s;
    cut.add([[a - 0.035 * s, y - 0.15], [a + 0.035 * s, y - 0.15], [a + l + 0.012, y + h], [a + l - 0.012, y + h]], cols[i % 3], z + i * 0.001, 0); // prettier-ignore
  }
}
/** A stone lantern no bigger than a hand, and its window. */
function lamp(o, x, y, s, z, snow) {
  const add = (pts, c, dz = 0) => o.cut.add(at(pts, x, y, s), c, z + dz, 0);
  add([[-0.3, -0.1], [0.3, -0.1], [0.24, 0.12], [-0.24, 0.12]], "#8d8a86"); // prettier-ignore
  add([[-0.1, 0.1], [0.1, 0.1], [0.09, 0.62], [-0.09, 0.62]], "#a09c96", 0.002); // prettier-ignore
  add([[-0.24, 0.6], [0.24, 0.6], [0.2, 1.04], [-0.2, 1.04]], "#8d8a86", 0.004); // prettier-ignore
  add([[-0.46, 1], [0.46, 1], [0.12, 1.34], [-0.12, 1.34]], snow ? "#eef3fa" : "#7b7a80", 0.006); // prettier-ignore
  o.lights.push({
    z: z + 0.01,
    x,
    y: y + 0.82 * s,
    halo: 0.55 * s,
    pts: at(
      [
        [-0.12, 0.68],
        [0.12, 0.68],
        [0.12, 0.95],
        [-0.12, 0.95],
      ],
      x,
      y,
      s,
    ),
  });
}

const ripples = (cut, x, w, y, z, col, q) => {
  for (let i = 0; i < 2; i++) {
    const a = x + w * (0.2 + q() * 0.45),
      l = w * (0.1 + q() * 0.12),
      b = y(a) - 0.5 - i * 0.55 - q() * 0.2;
    cut.add(
      [
        [a - l, b],
        [a, b - 0.045],
        [a + l, b],
        [a, b + 0.045],
      ],
      col,
      z,
      0,
    );
  }
};

/** What is on a stretch `w` wide of one step, from x on, by the kind of valley it is. */
const grow = {
  /** Rice just planted: water up to the dikes, and the seedlings in rows. */
  paddy(o, { k, x, w, z, big, shelf, field, q, y }) {
    const { cut } = o;
    field(k, x, x + w, 0.2, Math.min(shelf + 0.4, 3.2), q() < 0.5 ? "#d3e2df" : "#c5dadd", 0.012, 5);
    ripples(cut, x, w, y, z + 0.016, "#f1f6f0", q);
    for (let r = 0; r < 3; r++)
      for (let a = x + 0.8; a < x + w - 0.7; a += 0.72 * big) {
        const b = y(a) - 0.52 - r * 0.62 * big,
          h = (0.24 + q() * 0.08) * big;
        cut.add([[a - 0.05 * big, b], [a + 0.05 * big, b], [a + 0.13 * big, b + h], [a, b + h * 0.55], [a - 0.12 * big, b + h]], r % 2 ? "#6fa257" : "#7fb163", z + 0.02 + r * 0.001, 0); // prettier-ignore
      }
  },
  /** Pools with lily pads, reeds at their ends, and sometimes planks laid across in a zigzag. */
  pond(o, { V, k, x, w, z, big, shelf, field, q, y, tone }) {
    const { cut } = o,
      deep = Math.min(shelf, 2.6);
    field(k, x, x + w, 0.16, deep + 0.1, shade(tone, 0.86), 0.01, 2.6);
    field(k, x + 0.15, x + w - 0.15, 0.24, deep, V.water || "#b4d8de", 0.012, 2.6);
    ripples(cut, x, w, y, z + 0.016, "#eef6f4", q);
    for (let i = 0; i < 3; i++) {
      const a = x + w * (0.22 + q() * 0.56),
        b = y(a) - 0.45 - q() * deep * 0.4,
        s = (0.22 + q() * 0.14) * big;
      cut.add(ellipsePts(a, b, s, s * 0.36, 10), i % 2 ? "#6c9f63" : "#7fb070", z + 0.02 + i * 0.001, 0);
      if (V.bloom && q() < 0.6) cut.add(at([[-0.5, 0.1], [0, 0], [0.5, 0.1], [0.3, 0.6], [0, 0.85], [-0.3, 0.6]], a, b, s * 0.9), "#f2b9cc", z + 0.024, 0); // prettier-ignore
    }
    if (V.bloom)
      for (const e of [x + 0.2, x + w - 0.2])
        for (let i = 0; i < 4; i++) {
          const a = e + (i - 1.5) * 0.24 * big,
            h = (0.55 + q() * 0.35) * big,
            b = y(a) - 0.3;
          cut.add(
            [
              [a - 0.03, b],
              [a + 0.03, b],
              [a + 0.02, b + h],
              [a - 0.02, b + h],
            ],
            "#5f9455",
            z + 0.026,
            0,
          );
          cut.add(at([[-0.6, 0.5], [0, -0.2], [0.6, 0.5], [0.2, 0.55], [0, 1], [-0.2, 0.55]], a, b + h, 0.24 * big), V.bloom[i % 3], z + 0.028, 0); // prettier-ignore
        }
    else reeds(cut, x + 0.2, y(x + 0.2) - 0.35, big, z + 0.026, ["#5d8f62", "#6fa371", "#4f7f58"], q);
    if (V.bridge && w > 6.5 && q() < 0.75) {
      const mid = x + w * 0.5;
      for (let i = 0; i < 4; i++) {
        const a = mid + (i - 2) * 1.05 * big,
          b = y(mid) - 0.55 - (i % 2) * 0.34 * big;
        for (const c of [a + 0.12, a + 1.05 * big])
          cut.add([[c - 0.04, b - 0.4 * big], [c + 0.04, b - 0.4 * big], [c + 0.04, b], [c - 0.04, b]], "#7d5f43", z + 0.03, 0); // prettier-ignore
        cut.add([[a, b - 0.06], [a + 1.16 * big, b - 0.06], [a + 1.16 * big, b + 0.08], [a, b + 0.08]], i % 2 ? "#a9825a" : "#bb946a", z + 0.032, 0); // prettier-ignore
      }
    }
    if (V.lamps && k < 4 && q() < 0.5) lamp(o, x + w + 0.7, y(x + w + 0.7) - 0.15, big * 0.95, z + 0.034);
  },
  /** Still, dull water between dead reeds, with old posts leaning in it. */
  marsh(o, { V, k, x, w, z, big, shelf, field, q, y, tone }) {
    const { cut } = o,
      deep = Math.min(shelf, 2);
    field(k, x, x + w, 0.18, deep + 0.08, shade(tone, 0.84), 0.01, 1.7);
    field(k, x + 0.2, x + w - 0.2, 0.26, deep, V.water, 0.012, 1.7);
    ripples(cut, x, w, y, z + 0.016, "#e6dcc2", q);
    for (const e of [0.05, 0.5, 0.92])
      if (q() < 0.8) reeds(cut, x + w * e, y(x + w * e) - 0.4, big * (0.9 + q() * 0.6), z + 0.02, ["#a68b52", "#8f7542", "#bfa566"], q); // prettier-ignore
    if (q() < 0.45)
      for (let i = 0; i < 3; i++) {
        const a = x + w * (0.3 + i * 0.17),
          b = y(a) - 0.6,
          l = (q() - 0.5) * 0.3;
        cut.add([[a - 0.06, b - 0.3], [a + 0.06, b - 0.3], [a + l + 0.05, b + 0.8 * big], [a + l - 0.05, b + 0.74 * big]], "#7a664c", z + 0.028, 0); // prettier-ignore
      }
  },
  /** After the harvest: stubble in rows, and the rice hung over poles to dry. */
  harvest(o, { k, x, w, z, big, shelf, field, q, y, spare }) {
    const { cut } = o;
    field(k, x, x + w, 0.2, Math.min(shelf + 0.2, 2.8), q() < 0.5 ? "#d9bf7c" : "#cfae6a", 0.012, 6);
    for (let r = 0; r < 2; r++)
      for (let a = x + 0.7; a < x + w - 0.6; a += 0.55 * big) {
        const b = y(a) - 0.5 - r * 0.6 * big;
        cut.add([[a - 0.08 * big, b], [a + 0.08 * big, b], [a + 0.05 * big, b + 0.17 * big], [a - 0.06 * big, b + 0.15 * big]], "#a98a4a", z + 0.016, 0); // prettier-ignore
      }
    if (q() < 0.55) {
      // a rack: three trestles, one long pole, and the sheaves astride it
      const s = big * spare(),
        a = x + w * 0.5,
        b = y(a) - 0.35,
        l = 1.7 * s;
      for (const f of [-1, 0, 1])
        for (const g of [-1, 1])
          cut.add([[a + f * l * 0.86 + g * 0.22 * s - 0.04, b - 0.2], [a + f * l * 0.86 + g * 0.22 * s + 0.04, b - 0.2], [a + f * l * 0.86 + 0.04, b + 1.1 * s], [a + f * l * 0.86 - 0.04, b + 1.1 * s]], "#7a5c40", z + 0.02, 0); // prettier-ignore
      cut.add([[a - l, b + s], [a + l, b + 1.02 * s], [a + l, b + 1.1 * s], [a - l, b + 1.08 * s]], "#8d6b48", z + 0.022, 0); // prettier-ignore
      for (let i = 0; i < 9; i++) {
        const c = a - l * 0.88 + (i / 8) * l * 1.76,
          d = (0.52 + q() * 0.12) * s;
        cut.add([[c - 0.1 * s, b + 1.14 * s], [c + 0.1 * s, b + 1.14 * s], [c + 0.21 * s, b + 1.06 * s - d], [c - 0.2 * s, b + 1.03 * s - d]], i % 2 ? "#e6c670" : "#d6b158", z + 0.024 + (i % 2) * 0.002, 0); // prettier-ignore
      }
    } else if (q() < 0.6) sheaf(cut, x + w * 0.4, y(x + w * 0.4) - 0.4, big * spare(), z + 0.02);
  },
  /** Tea: long clipped hedges, one behind the other. */
  tea(o, { V, k, x, w, z, big, q, y }) {
    const { cut } = o;
    for (let r = 0; r < 3; r++) {
      const pts = [],
        n = Math.ceil(w / (0.42 * big)),
        drop = 0.3 + r * 0.6 * big;
      // (one round bush beside the other, and a full round one at each end)
      for (let i = 0; i <= n; i++) {
        const a = x + r * 0.5 + (w * i) / n,
          e = i % n ? 1 : 0.25;
        pts.push([a, y(a) - drop + (i % 3 ? 0.38 : 0.24) * big * e]);
      }
      const foot = [...pts].reverse().map(([a]) => [a, y(a) - drop - 0.22 * big]);
      cut.add(
        [...foot.reverse(), ...[...pts].reverse()],
        (V.leaf || ["#6d9c5e", "#5f8f58"])[r % 2],
        z + 0.012 + r * 0.004,
        0,
      );
      const light = pts.map(([a, b]) => [a, b - 0.1 * big]);
      cut.add([...light, ...[...pts].reverse()], (V.tip || ["#94bd74", "#86b06a"])[r % 2], z + 0.014 + r * 0.004, 0);
    }
    if (V.lamps && k < 4 && q() < 0.55) lamp(o, x + w + 0.8, y(x + w + 0.8) - 0.15, big * 0.95, z + 0.03);
  },
  /** Fields asleep: a low fence, somebody's tracks, a stack under its cap of snow, a frozen pool. */
  snow(o, { V, k, x, w, z, big, shelf, field, q, y, spare }) {
    const { cut } = o,
      deep = Math.min(shelf, 2);
    const what = q();
    if (what < (V.ice ? 0.5 : 0.2)) {
      field(k, x, x + w, 0.22, deep, "#a9c7de", 0.012, 2.4);
      field(k, x + 0.4, x + w - 0.5, 0.36, deep * 0.8, "#bfd8ea", 0.014, 2.4);
      for (let i = 0; i < 3; i++) {
        const a = x + w * (0.25 + q() * 0.4),
          b = y(a) - 0.45 - q() * 0.5;
        cut.add([[a, b], [a + 0.5 * big, b + 0.26 * big], [a + 0.62 * big, b + 0.26 * big], [a + 0.1 * big, b]], "#f3f9fd", z + 0.018, 0); // prettier-ignore
      }
    } else if (what < 0.5) {
      // tracks: two long feet, two short ones, and so on over the hill
      for (let a = x; a < x + w; a += 0.95 * big) {
        const b = y(a) - 0.5 - 0.35 * Math.sin((a - x) * 0.5) - 0.3;
        for (const [dx, dy, l] of [
          [0, 0, 0.13],
          [0.06, 0.13, 0.13],
          [0.34, 0.03, 0.07],
          [0.46, 0.09, 0.07],
        ])
          // prettier-ignore
          cut.add(ellipsePts(a + dx * big, b + dy * big, l * big, 0.055 * big, 4), "#9fb2d0", z + 0.012, 0);
      }
    } else if (what < 0.72) {
      // a fence, half under
      for (let i = 0, a = x; a < x + w * 0.8; a += 0.8 * big, i++) {
        const b = y(a) - 0.2,
          h = (0.5 + q() * 0.12) * big;
        cut.add([[a - 0.05 * big, b - 0.2], [a + 0.05 * big, b - 0.2], [a + 0.05 * big, b + h], [a - 0.05 * big, b + h]], "#8a7a72", z + 0.014, 0); // prettier-ignore
        cut.add([[a - 0.09 * big, b + h - 0.03], [a + 0.09 * big, b + h - 0.03], [a, b + h + 0.12 * big]], "#fbfdff", z + 0.018, 0); // prettier-ignore
        if (a + 0.8 * big < x + w * 0.8) {
          const c = y(a + 0.8 * big) - 0.2;
          cut.add([[a, b + 0.3 * big], [a + 0.8 * big, c + 0.3 * big], [a + 0.8 * big, c + 0.38 * big], [a, b + 0.38 * big]], "#9a8980", z + 0.012, 0); // prettier-ignore
        }
      }
    } else if (V.stacks) sheaf(cut, x + w * 0.4, y(x + w * 0.4) - 0.3, big * spare() * 1.25, z + 0.02, true);
    else if (V.rocks) {
      for (let i = 0; i < 3; i++) stone(cut, x + (i - 1) * 0.8 * big, y(x) - 0.3 - (i % 2) * 0.12, big * (1.3 + q()), true, z + 0.016 + i * 0.01); // prettier-ignore
    }
    if (V.lamps && k < 4 && q() < 0.45) lamp(o, x + w + 0.8, y(x + w + 0.8) - 0.15, big * 0.95, z + 0.03, true);
  },
};
/** A stack of straw tied round its middle. */
function sheaf(cut, x, y, s, z, snow = false) {
  cut.add(at([[-0.5, -0.1], [0.5, -0.1], [0.34, 0.62], [0.12, 1.02], [-0.12, 1.02], [-0.34, 0.62]], x, y, s), "#d3b05c", z, 0); // prettier-ignore
  cut.add(at([[0.06, -0.1], [0.5, -0.1], [0.34, 0.62], [0.12, 1.02], [0.02, 1.02]], x, y, s), "#b8944a", z + 0.003, 0); // prettier-ignore
  cut.add(
    at(
      [
        [-0.38, 0.56],
        [0.38, 0.56],
        [0.35, 0.66],
        [-0.35, 0.66],
      ],
      x,
      y,
      s,
    ),
    "#8a6a3c",
    z + 0.006,
    0,
  );
  if (snow) cut.add(at([[-0.4, 0.72], [-0.2, 0.62], [0.05, 0.74], [0.22, 0.62], [0.4, 0.74], [0.16, 1.14], [-0.16, 1.14]], x, y, s), "#fbfdff", z + 0.009, 0); // prettier-ignore
}
