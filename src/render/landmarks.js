// The sights of the pop-up book: big cut-paper set pieces that stand on the backdrop's hills and give every page a
// place of its own (a windmill over the Reed Path, a wrecked paper boat on the Ink Pond, an observatory on the summit).
// Each is drawn into a `Cut` (see backdrop.js) standing at (x, y), about `s` times its natural size. Pieces that move
// (sails, flags) are returned as { cut, x, y, move }, and windows and lamps go into the layer's lights, which come on
// as Kit passes below.
import { ellipsePts, rectPts } from "./paper.js";

const TAU = Math.PI * 2;
/** Points in a sight's own units, placed on the page. */
const put =
  (x, y, s, flip = 1) =>
  (pts) =>
    pts.map(([a, b]) => [x + a * s * flip, y + b * s]);
const tri = (cx, y, w, h) => [
  [cx - w, y],
  [cx + w, y],
  [cx, y + h],
];
const taper = (cx, y, w0, w1, h) => [
  [cx - w0, y],
  [cx + w0, y],
  [cx + w1, y + h],
  [cx - w1, y + h],
];
/** A round-topped opening, for doors, windows and arches. */
function archPts(cx, y, w, h, n = 8) {
  const pts = [
    [cx - w, y],
    [cx + w, y],
  ];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI;
    pts.push([cx + Math.cos(a) * w, y + h - w + Math.sin(a) * w]);
  }
  return pts;
}
/** A lamp on a string, or a lit window: a warm shape and its soft halo. */
const lamp = (o, P, pts, halo = 1) => {
  const q = P(pts);
  let cx = 0,
    cy = 0;
  for (const [a, b] of q) ((cx += a / q.length), (cy += b / q.length));
  o.lights.push({ pts: q, x: cx, y: cy, halo });
};

function cottage(o, P, x, y, s, wall, roof, r) {
  const Q = (pts) => P(pts.map(([a, b]) => [x + a * s, y + b * s]));
  const add = (pts, c, z) => o.cut.add(Q(pts), c, z);
  add(rectPts(0.45, 1.5, 0.28, 0.9), "#8a6a58", 0);
  add(rectPts(-1, -0.6, 2, 1.8), wall, 0.02);
  add(rectPts(-1, -0.6, 0.35, 1.8), "#c9ab84", 0.03);
  add(
    [
      [-1.35, 1.05],
      [1.35, 1.05],
      [0.75, 2.2],
      [-0.75, 2.2],
    ],
    roof,
    0.05,
  );
  add(rectPts(-1.35, 0.98, 2.7, 0.14), "#6d4436", 0.06);
  add(archPts(-0.35, -0.1, 0.2, 0.8), "#6d4a36", 0.06);
  lamp(o, Q, rectPts(0.2, 0.3, 0.42, 0.42), 0.8);
  if (r() < 0.5) lamp(o, Q, rectPts(-0.12, 1.45, 0.24, 0.3), 0.5);
}

const S = {
  /** A windmill with slow paper sails, and a cottage or two by it. */
  windmill(o, x, y, s, r) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    cottage(o, P, -3.4, 0.1, 0.8, "#efe0c0", "#b0644a", r);
    cottage(o, P, 3.6, -0.2, 0.65, "#e6d4b4", "#8f6f8c", r);
    add(taper(0, -0.8, 1.7, 1.05, 6.4), "#efe3c8", 0.02);
    add(
      [
        [0.35, -0.8],
        [1.7, -0.8],
        [1.05, 5.6],
        [0.5, 5.6],
      ],
      "#d9c49c",
      0.03,
    );
    add(rectPts(-1.55, 1.9, 3.1, 0.2), "#a57b52", 0.04);
    add(ellipsePts(0, 5.6, 1.35, 1.25, 16), "#a9543f", 0.05);
    add(rectPts(-1.35, 5.35, 2.7, 0.3), "#7d3d30", 0.06);
    add(archPts(0, -0.4, 0.42, 1.7), "#6d4a36", 0.06);
    lamp(o, P, archPts(0, 3.2, 0.26, 0.8));
    lamp(o, P, archPts(-0.7, 2.4, 0.18, 0.55), 0.6);
    const sail = o.piece(x, y + 5.7 * s, 0.12);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU,
        c = Math.cos(a) * s,
        q = Math.sin(a) * s;
      const T = (pts) => pts.map(([u, v]) => [u * c - v * q, u * q + v * c]);
      sail.cut.add(T(rectPts(0, -0.07, 4.2, 0.14)), "#7a5638", 0);
      sail.cut.add(T(rectPts(0.9, 0.05, 3.2, 0.85)), i % 2 ? "#fbf0d6" : "#f0dcb4", 0.02);
      for (let k = 0; k < 4; k++) sail.cut.add(T(rectPts(1.4 + k * 0.75, 0.05, 0.06, 0.85)), "#a98158", 0.03);
    }
    sail.cut.add(ellipsePts(0, 0, 0.28 * s, 0.28 * s, 10), "#6d4a36", 0.05);
    sail.move = (t, g) => (g.rotation.z = -t * 0.35);
  },
  hamlet(o, x, y, s, r) {
    const P = put(x, y, s);
    const walls = ["#efe0c0", "#e6d4b4", "#f3e8d0"],
      roofs = ["#b0644a", "#8f6f8c", "#6f8f8a", "#c08a4a"];
    const n = 4;
    for (let i = 0; i < n; i++)
      cottage(
        o,
        P,
        (i - 1.5) * 2.7 + r() * 0.6,
        -0.3 + r() * 0.5,
        0.8 + r() * 0.5,
        walls[i % 3],
        roofs[(i + (x | 0)) & 3],
        r,
      );
  },
  /** A paper boat as big as a house, run aground: folded from a page of print. */
  boat(o, x, y, s) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    add(rectPts(-0.12, 1.6, 0.24, 6.2), "#7a5638", 0);
    add(
      [
        [0.25, 2.6],
        [3.1, 2.9],
        [0.25, 7.4],
      ],
      "#f8efd8",
      0.02,
    );
    add(
      [
        [-0.25, 2.9],
        [-2.2, 3.1],
        [-0.25, 6.6],
      ],
      "#e8d5ae",
      0.02,
    );
    add(
      [
        [-5.2, 2.7],
        [5.2, 2.7],
        [3.5, -0.4],
        [-3.5, -0.4],
      ],
      "#f6ebcf",
      0.04,
    );
    add(
      [
        [-5.2, 2.7],
        [0, 1.2],
        [0, -0.4],
        [-3.5, -0.4],
      ],
      "#e2cda2",
      0.05,
    );
    for (let i = 0; i < 4; i++) add(rectPts(0.7, 0.35 + i * 0.45, 2.6 + i * 0.25, 0.09), "#c3ab86", 0.06);
    add(tri(0, 2.7, 1.7, 1.9), "#fff7e2", 0.03);
    lamp(o, P, ellipsePts(-3.9, 3.1, 0.24, 0.32, 8), 1.2);
    lamp(o, P, ellipsePts(3.9, 3.1, 0.24, 0.32, 8), 1.2);
    const flag = o.piece(x, y + 7.8 * s, 0.05);
    flag.cut.add(
      [
        [0, 0],
        [1.5 * s, -0.4 * s],
        [0, -0.8 * s],
      ],
      "#d9583f",
      0,
    );
    flag.move = (t, g) => (g.rotation.y = Math.sin(t * 2.1) * 0.5);
  },
  /** A long stone bridge with lamps along it. */
  viaduct(o, x, y, s, r, snow) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    const stone = snow ? "#b9c4d6" : "#d8c6a6",
      dark = snow ? "#94a3bd" : "#b79f7c";
    for (let i = -3; i <= 3; i++) {
      add(rectPts(i * 3 - 0.45, -4, 0.9, 7.6), stone, 0.02);
      add(rectPts(i * 3 + 0.1, -4, 0.35, 7.6), dark, 0.03);
      if (i < 3) {
        // the spandrel over each arch
        const pts = [[i * 3 + 0.4, 3.6]];
        for (let k = 0; k <= 8; k++) {
          const a = Math.PI - (k / 8) * Math.PI;
          pts.push([i * 3 + 1.5 + Math.cos(a) * 1.1, 2.1 + Math.sin(a) * 1.1]);
        }
        pts.push([i * 3 + 2.6, 3.6]);
        add(pts, dark, 0.02);
      }
    }
    add(rectPts(-10.2, 3.4, 20.4, 0.55), stone, 0.04);
    add(rectPts(-10.4, 3.9, 20.8, 0.2), snow ? "#f4f8fd" : "#efe0c0", 0.05);
    for (let i = -3; i <= 3; i++) {
      add(rectPts(i * 3 - 0.05, 4.1, 0.1, 1.1), "#6d5240", 0.03);
      lamp(o, P, ellipsePts(i * 3, 5.35, 0.2, 0.26, 8), 0.9);
      if (snow) add(tri(i * 3 + 1.2, 3.42, 0.14, -0.9), "#dff1fb", 0.06);
    }
  },
  /** The Lanternfolk's houses on stilts, with lanterns strung between them. */
  stilts(o, x, y, s, r) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    const tops = [];
    [-4, 0, 3.8].forEach((cx, i) => {
      const h = 2.2 + ((i * 1.3) % 2);
      for (const dx of [-0.9, -0.2, 0.7]) add(rectPts(cx + dx, -2, 0.16, h + 2.2), "#7a5638", 0);
      add(rectPts(cx - 1.5, h, 3, 0.2), "#9a7348", 0.02);
      cottage(o, P, cx, h + 0.8, 1, i === 1 ? "#f0e2c2" : "#e4d0ac", ["#b0644a", "#7f8f6a", "#c08a4a"][i], r);
      tops.push([cx, h + 2.6]);
    });
    for (let i = 0; i < 2; i++) {
      const [ax, ay] = tops[i],
        [bx, by] = tops[i + 1];
      for (let k = 1; k < 5; k++) {
        const t = k / 5,
          lx = ax + (bx - ax) * t,
          ly = ay + (by - ay) * t - Math.sin(t * Math.PI) * 0.9;
        lamp(o, P, ellipsePts(lx, ly, 0.16, 0.22, 8), 0.7);
      }
    }
  },
  /** The great lantern tree: a broad old crown hung with dozens of lanterns. */
  lanternTree(o, x, y, s, r) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    add(
      [
        [-1.4, -1],
        [1.5, -1],
        [0.8, 1],
        [0.65, 4],
        [2.6, 6],
        [2.2, 6.3],
        [0.2, 4.9],
        [-2.2, 6.4],
        [-2.6, 6.1],
        [-0.6, 4],
        [-0.7, 1],
      ],
      "#6d4a38",
      0.02,
    );
    const crown = [
      [0, 8.2, 3.6, 2.2],
      [-3, 7, 2.6, 1.7],
      [3.1, 7.1, 2.7, 1.7],
      [-1.2, 6.6, 2.4, 1.3],
      [1.6, 6.5, 2.2, 1.2],
    ];
    const leaf = ["#7d9a5c", "#6c8c50", "#749456", "#8fae68", "#9dba74"];
    crown.forEach(([cx, cy, rx, ry], i) => add(ellipsePts(cx, cy, rx, ry, 20), leaf[i], i < 3 ? 0 : 0.04));
    for (let i = 0; i < 11; i++) {
      const lx = -4.6 + i * 0.92,
        top = 6.1 - Math.abs(lx) * 0.12,
        len = 0.5 + r() * 1.4;
      add(rectPts(lx - 0.02, top - len, 0.04, len), "#5a4030", 0.05);
      lamp(o, P, ellipsePts(lx, top - len - 0.2, 0.2, 0.27, 8), 1);
    }
  },
  /** An old gate the Lanternfolk built, broken on one side, with their lantern sign in the keystone. */
  gate(o, x, y, s, r, snow) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    const st = snow ? "#aab7cc" : "#cbb894",
      dk = snow ? "#8495b2" : "#a8926c";
    add(rectPts(-3.4, -1, 1.5, 7.4), st, 0.02);
    add(rectPts(-2.4, -1, 0.5, 7.4), dk, 0.03);
    add(
      [
        [1.9, -1],
        [3.4, -1],
        [3.4, 4.4],
        [2.9, 5.2],
        [2.4, 4.7],
        [1.9, 5.5],
      ],
      st,
      0.02,
    );
    add(rectPts(2.9, -1, 0.5, 5.3), dk, 0.03);
    // the lintel, snapped short of the far pillar
    add(
      [
        [-4, 6.2],
        [1.1, 6.2],
        [0.7, 6.8],
        [1.4, 7.2],
        [-4, 7.2],
      ],
      st,
      0.04,
    );
    add(
      [
        [-4.4, 7.2],
        [1.0, 7.2],
        [0.6, 7.7],
        [-4.1, 7.7],
      ],
      snow ? "#f4f8fd" : "#a9543f",
      0.05,
    );
    add(rectPts(1.6, -0.9, 1.9, 0.9), dk, 0.05);
    for (let i = 0; i < 5; i++) add(rectPts(-3.3 + (i % 2) * 0.5, 0.3 + i * 1.2, 0.7, 0.1), dk, 0.05);
    add(rectPts(-1.32, 4.9, 0.05, 1.3), "#5a4030", 0.04);
    lamp(
      o,
      P,
      [
        [-1.75, 3.9],
        [-0.85, 3.9],
        [-0.7, 4.5],
        [-1.3, 5.1],
        [-1.9, 4.5],
      ],
      2,
    );
  },
  /** Mushrooms as tall as houses, with glowing spots. */
  mushrooms(o, x, y, s, r) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    const one = (cx, h, w, cap, dark) => {
      add(taper(cx, -1, 0.42 * w, 0.24 * w, h + 1), "#efe2c6", 0.02);
      add(rectPts(cx + 0.06 * w, -1, 0.2 * w, h + 1), "#d8c5a0", 0.03);
      const dome = [];
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * Math.PI;
        dome.push([cx + Math.cos(a) * 1.7 * w, h + Math.sin(a) * 1.35 * w]);
      }
      add(
        [
          [cx - 1.7 * w, h],
          [cx - 1.1 * w, h - 0.3 * w],
          [cx + 1.1 * w, h - 0.3 * w],
          [cx + 1.7 * w, h],
        ],
        dark,
        0.04,
      );
      add(dome, cap, 0.05);
      for (const [u, v, q] of [
        [-0.8, 0.55, 0.2],
        [0.1, 0.9, 0.26],
        [0.9, 0.45, 0.17],
        [-0.2, 0.35, 0.13],
      ])
        lamp(o, P, ellipsePts(cx + u * w, h + v * w, q * w, q * w * 0.85, 10), 0.8);
    };
    one(-3.2, 3, 1.05, "#7f8fb8", "#5d6b95");
    one(0.4, 5.6, 1.6, "#c0705c", "#8f4c40");
    one(4.3, 2.4, 0.9, "#d09a5a", "#a27242");
    one(2.4, 1.1, 0.5, "#c0705c", "#8f4c40");
  },
  /** Bare, twisted marsh trees with crows' nests. */
  deadTrees(o, x, y, s) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    const limb = (x0, y0, x1, y1, w0, w1, c) => {
      const L = Math.hypot(x1 - x0, y1 - y0),
        nx = (-(y1 - y0) / L) * 0.5,
        ny = ((x1 - x0) / L) * 0.5;
      add(
        [
          [x0 - nx * w0, y0 - ny * w0],
          [x1 - nx * w1, y1 - ny * w1],
          [x1 + nx * w1, y1 + ny * w1],
          [x0 + nx * w0, y0 + ny * w0],
        ],
        c,
        0.02,
      );
    };
    const tree = (cx, k, f) => {
      const c = k > 1 ? "#6f5a50" : "#836c5c";
      const J = (a, b, a2, b2, w, w2) => limb(cx + a * k * f, b * k, cx + a2 * k * f, b2 * k, w * k, w2 * k, c);
      J(0, -1, 0.3, 2.6, 1, 0.65);
      J(0.3, 2.5, -0.2, 4.8, 0.65, 0.4);
      J(0.2, 2.4, 2, 4, 0.45, 0.24);
      J(2, 4, 2.4, 5.6, 0.24, 0.07);
      J(1.9, 3.9, 3.4, 4.2, 0.2, 0.06);
      J(-0.15, 4.6, 0.7, 6.6, 0.32, 0.07);
      J(-0.15, 4.6, -1.7, 5.8, 0.36, 0.16);
      J(-1.7, 5.8, -1.9, 7, 0.16, 0.05);
      J(-1.6, 5.7, -2.9, 5.9, 0.16, 0.05);
      J(0.1, 3.4, -1.3, 4, 0.26, 0.06);
      add(ellipsePts(cx + 1.95 * k * f, 4.25 * k, 0.62 * k, 0.3 * k, 10), "#5d4638", 0.05);
    };
    tree(-2.4, 0.85, -1);
    tree(2.2, 1.15, 1);
  },
  /** A lotus as wide as a pond. */
  lotus(o, x, y, s) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    const petal = (a, len, w, c, z) => {
      const dx = Math.cos(a),
        dy = Math.sin(a);
      const at = (u, v) => [dx * u - dy * v, dy * u + dx * v];
      add(
        [
          at(0, 0),
          at(len * 0.35, w),
          at(len * 0.75, w * 0.75),
          at(len, 0),
          at(len * 0.75, -w * 0.75),
          at(len * 0.35, -w),
        ],
        c,
        z,
      );
    };
    add(ellipsePts(0, -0.35, 6.2, 0.9, 24), "#7fa06a", 0);
    for (const a of [0.2, 0.5, Math.PI - 0.5, Math.PI - 0.2]) petal(a, 4.6, 0.8, "#e8a9b8", 0.02);
    for (const a of [0.75, 1.1, Math.PI - 1.1, Math.PI - 0.75]) petal(a, 4.9, 0.95, "#f1bfca", 0.03);
    for (const a of [1.57, 1.28, Math.PI - 1.28]) petal(a, 4.6, 0.95, "#f8d6da", 0.04);
    for (const a of [1.0, Math.PI - 1.0]) petal(a, 3, 0.8, "#fbe6e4", 0.06);
    lamp(o, P, ellipsePts(0, 1.1, 0.75, 0.6, 12), 2.6);
  },
  /** The Frog King: a mossy statue on a plinth, with a lily for a crown. */
  frogKing(o, x, y, s) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    const st = "#a9ae8c",
      dk = "#878d6c",
      lt = "#c2c5a4";
    add(rectPts(-3.2, -1.2, 6.4, 1.6), "#c2b08c", 0);
    add(rectPts(-3.6, 0.3, 7.2, 0.4), "#d6c6a2", 0.01);
    add(ellipsePts(0, 2.4, 2.4, 2.1, 20), st, 0.02);
    add(ellipsePts(0, 1.9, 1.6, 1.3, 18), lt, 0.03);
    for (const f of [-1, 1]) {
      add(ellipsePts(2 * f, 1.5, 1, 1.1, 14), dk, 0.04);
      add(
        [
          [1.1 * f, 0.6],
          [3 * f, 0.6],
          [2.8 * f, 1.05],
          [1.4 * f, 1.05],
        ],
        st,
        0.05,
      );
      add(ellipsePts(1.05 * f, 5.4, 0.72, 0.75, 14), st, 0.03);
      add(ellipsePts(1.05 * f, 5.45, 0.42, 0.44, 12), "#f0e8cc", 0.05);
      add(rectPts(1.05 * f - 0.3, 5.36, 0.6, 0.12), "#5c6048", 0.06);
    }
    add(ellipsePts(0, 4.5, 1.95, 1.2, 18), st, 0.04);
    add(
      [
        [-1.4, 4.35],
        [0, 4.0],
        [1.4, 4.35],
        [0, 4.16],
      ],
      "#5c6048",
      0.05,
    );
    for (const [px, h] of [
      [-0.7, 0.8],
      [0, 1.15],
      [0.7, 0.8],
    ])
      add(tri(px, 5.7, 0.42, h), "#f1bfca", 0.05);
    add(ellipsePts(-1.5, 3.4, 0.7, 0.25, 10), "#7d9a5c", 0.06);
    add(ellipsePts(1.7, 2.6, 0.5, 0.2, 10), "#7d9a5c", 0.06);
    lamp(
      o,
      P,
      [
        [-0.35, 1.1],
        [0.35, 1.1],
        [0.45, 1.7],
        [0, 2.1],
        [-0.45, 1.7],
      ],
      1.8,
    );
  },
  /** Tall poles with long banners streaming in the wind, up a flight of steps to a shrine. */
  banners(o, x, y, s) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    for (let i = 0; i < 5; i++)
      add(rectPts(-2 + i * 0.35, -1 + i * 0.4, 4 - i * 0.7, 0.42), i % 2 ? "#aab7cc" : "#c3cede", 0.01 + i * 0.01);
    add(rectPts(-0.75, 1, 0.22, 1.7), "#a9543f", 0.07);
    add(rectPts(0.53, 1, 0.22, 1.7), "#a9543f", 0.07);
    add(
      [
        [-1.3, 2.6],
        [1.3, 2.6],
        [1.6, 3],
        [0, 3.35],
        [-1.6, 3],
      ],
      "#7d3d30",
      0.08,
    );
    add(
      [
        [-1.5, 2.98],
        [1.5, 2.98],
        [0, 3.5],
      ],
      "#f4f8fd",
      0.09,
    );
    lamp(o, P, ellipsePts(0, 1.7, 0.25, 0.34, 10), 1.4);
    [
      [-4.2, 6.4, "#d9583f"],
      [-2.7, 5, "#e0a93a"],
      [3, 5.4, "#4f8f9c"],
      [4.6, 7, "#d9583f"],
    ].forEach(([px, h, c], i) => {
      add(rectPts(px - 0.07, -1, 0.14, h + 1), "#6d5240", 0.02);
      const f = o.piece(x + px * s, y + h * s, 0.04);
      for (let k = 0; k < 5; k++) {
        const u0 = k * 0.62,
          u1 = (k + 1) * 0.62,
          w = 0.7 - k * 0.09;
        f.cut.add(
          [
            [u0 * s, -w * s],
            [u1 * s, (-w + 0.09) * s],
            [u1 * s, 0],
            [u0 * s, 0],
          ],
          k % 2 ? "#fbf0dc" : c,
          0,
        );
      }
      f.move = (t, g) => {
        g.rotation.y = Math.sin(t * 2.3 + i) * 0.35;
        g.rotation.z = -0.12 + Math.sin(t * 3.1 + i * 2) * 0.07;
      };
    });
  },
  /** A cliff with a frozen waterfall. */
  icefall(o, x, y, s) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    add(
      [
        [-6, -2],
        [6, -2],
        [5, 3.4],
        [3.2, 7.4],
        [1.4, 8.2],
        [-1.6, 8],
        [-3.4, 6.2],
        [-4.8, 3],
      ],
      "#94a3bd",
      0,
    );
    add(
      [
        [1.4, -2],
        [6, -2],
        [5, 3.4],
        [3.2, 7.4],
        [1.6, 8],
      ],
      "#7f8fac",
      0.01,
    );
    add(
      [
        [-3.7, 5.8],
        [-1.6, 8.3],
        [1.4, 8.5],
        [3.4, 7.3],
        [2.4, 7.3],
        [1.2, 7.8],
        [-1.4, 7.6],
        [-2.6, 6.2],
      ],
      "#f4f8fd",
      0.05,
    );
    add(
      [
        [-1.3, 7.8],
        [1.1, 7.9],
        [1.3, 4],
        [1.9, -1],
        [-2, -1],
        [-1.5, 3.6],
      ],
      "#cdeaf7",
      0.02,
    );
    for (const [a, w, y0] of [
      [-0.9, 0.22, -0.4],
      [-0.2, 0.3, 0.6],
      [0.6, 0.2, -0.2],
      [1.1, 0.14, 1.4],
    ])
      add(
        [
          [a - w, 7.7],
          [a + w, 7.7],
          [a + w * 0.4, y0],
          [a, y0 - 0.8],
          [a - w * 0.4, y0],
        ],
        "#eefaff",
        0.03,
      );
    add(ellipsePts(0, -1, 3, 0.7, 16), "#e2f3fb", 0.04);
  },
  /** Spires of blue ice. */
  spires(o, x, y, s, r) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    [
      [-3.6, 5, 0.9, -0.5],
      [-1.9, 7.8, 1.1, -0.2],
      [0.4, 10, 1.4, 0.2],
      [2.6, 6.6, 1, 0.5],
      [4.2, 4, 0.8, 0.9],
    ].forEach(([cx, h, w, l], i) => {
      add(
        [
          [cx - w, -1.5],
          [cx + w, -1.5],
          [cx + w * 0.7 + l * 0.7, h * 0.72],
          [cx + l, h],
          [cx - w * 0.6 + l * 0.7, h * 0.66],
        ],
        i % 2 ? "#a7d3ea" : "#bfe2f2",
        i * 0.01,
      );
      add(
        [
          [cx + w * 0.1, -1.5],
          [cx + w, -1.5],
          [cx + w * 0.7 + l * 0.7, h * 0.72],
          [cx + l, h],
        ],
        i % 2 ? "#84b6d6" : "#97c6e0",
        i * 0.01 + 0.005,
      );
    });
    lamp(o, P, tri(0.35, 1, 0.3, 1.2), 2.2);
  },
  /** Two crags and the rope bridge between them, lamps along it. */
  ropeBridge(o, x, y, s) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    for (const f of [-1, 1]) {
      add(
        [
          [f * 4.2, -3],
          [f * 11, -3],
          [f * 10, 4],
          [f * 8, 6.6],
          [f * 6.2, 6.4],
          [f * 5, 5.2],
        ],
        "#94a3bd",
        0,
      );
      add(
        [
          [f * 4.9, 5],
          [f * 6.2, 6.8],
          [f * 8, 7.1],
          [f * 10, 4.2],
          [f * 8.6, 5.4],
          [f * 6.8, 5.8],
        ],
        "#f4f8fd",
        0.02,
      );
      add(rectPts(f * 5.5 - 0.1, 5, 0.2, 2.4), "#6d5240", 0.03);
    }
    for (let k = 0; k < 14; k++) {
      const t0 = k / 14,
        t1 = (k + 0.86) / 14,
        q = (t) => [-5.4 + t * 10.8, 5.3 - Math.sin(t * Math.PI) * 1.5];
      const [ax, ay] = q(t0),
        [bx, by] = q(t1);
      add(
        [
          [ax, ay - 0.16],
          [bx, by - 0.16],
          [bx, by],
          [ax, ay],
        ],
        "#8a6a4a",
        0.03,
      );
      add(
        [
          [ax, ay + 1.02],
          [bx, by + 1.02],
          [bx, by + 1.08],
          [ax, ay + 1.08],
        ],
        "#6d5240",
        0.03,
      );
      if (k % 3 === 1) lamp(o, P, ellipsePts(ax, ay + 0.72, 0.17, 0.24, 8), 0.8);
    }
  },
  /** A village the drifts have half swallowed: roofs, chimneys and the tip of a clock tower. */
  buried(o, x, y, s, r) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    // the clock tower, leaning
    const lean = (pts) => pts.map(([a, b]) => [a + b * 0.1, b]);
    add(lean(rectPts(-0.95, -2, 1.9, 7.2)), "#cfc0a4", 0);
    add(lean(rectPts(0.3, -2, 0.65, 7.2)), "#b09f80", 0.01);
    add(
      lean([
        [-1.3, 5.2],
        [1.3, 5.2],
        [0, 7.8],
      ]),
      "#7d5a6c",
      0.02,
    );
    add(
      lean([
        [-0.75, 6.25],
        [0.75, 6.25],
        [0, 7.95],
      ]),
      "#f4f8fd",
      0.03,
    );
    lamp(o, P, lean(ellipsePts(0, 4.2, 0.62, 0.62, 16)), 1.4);
    add(lean(rectPts(-0.04, 4.2, 0.08, 0.46)), "#4a382c", 0.09);
    add(lean(rectPts(0, 4.16, 0.34, 0.08)), "#4a382c", 0.09);
    [
      [-4.6, 0.2, 1.25, "#a9543f"],
      [3.7, -0.1, 1.4, "#6f8f8a"],
      [-2.6, -0.5, 0.9, "#c08a4a"],
    ].forEach(([cx, cy, k, c]) => {
      add(rectPts(cx + 0.4 * k, cy + 1, 0.34 * k, 1.5 * k), "#8a6a58", 0.03);
      add(
        [
          [cx - 1.7 * k, cy - 0.4],
          [cx + 1.7 * k, cy - 0.4],
          [cx + 0.9 * k, cy + 1.5 * k],
          [cx - 0.9 * k, cy + 1.5 * k],
        ],
        c,
        0.04,
      );
      add(
        [
          [cx - 1.25 * k, cy + 0.75 * k],
          [cx + 1.25 * k, cy + 0.75 * k],
          [cx + 0.95 * k, cy + 1.65 * k],
          [cx - 0.95 * k, cy + 1.65 * k],
        ],
        "#f4f8fd",
        0.05,
      );
      lamp(o, P, rectPts(cx - 0.2 * k, cy + 0.05, 0.4 * k, 0.42 * k), 0.7);
    });
    const drift = [[-8, -3]];
    for (let k = 0; k <= 16; k++) drift.push([-8 + k, 0.05 + Math.sin(k * 0.9) * 0.35 - Math.abs(k - 8) * 0.08]);
    drift.push([8, -3]);
    add(drift, "#e9f0f8", 0.1);
  },
  /** The observatory: a dome with its great telescope trained on the moon. */
  observatory(o, x, y, s) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    add(taper(0, -1.5, 3, 2.6, 4.7), "#c3cede", 0.02);
    add(
      [
        [0.9, -1.5],
        [3, -1.5],
        [2.6, 3.2],
        [1.1, 3.2],
      ],
      "#a3b1c8",
      0.03,
    );
    add(rectPts(-3, 3, 6, 0.4), "#dfe7f2", 0.04);
    add(
      [
        [0.1, 5.2],
        [3.7, 8.2],
        [4.3, 7.4],
        [0.9, 4.5],
      ],
      "#c79a4e",
      0.03,
    );
    add(
      [
        [3.4, 8.2],
        [4.1, 8.8],
        [4.9, 7.8],
        [4.2, 7.2],
      ],
      "#e6c27a",
      0.04,
    );
    const dome = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI;
      dome.push([Math.cos(a) * 2.7, 3.4 + Math.sin(a) * 2.7]);
    }
    add(dome, "#6f86ad", 0.045);
    add(
      [
        [1, 3.4],
        [2.7, 3.4],
        [2.5, 4.6],
        [1.9, 5.3],
        [1.2, 5.8],
      ],
      "#59709a",
      0.05,
    );
    add(
      [
        [0.2, 3.4],
        [0.8, 3.4],
        [1.5, 5.6],
        [0.6, 6.1],
      ],
      "#2f3d5e",
      0.055,
    );
    for (const a of [-1.8, 0, 1.7]) lamp(o, P, archPts(a, 0.7, 0.32, 1.2), 1);
    add(archPts(0, -1.5, 0.5, 1.7), "#6d4a36", 0.06);
  },
  /** A temple of stacked roofs. */
  pagoda(o, x, y, s, r, snow) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    let yy = -0.8;
    for (let i = 0; i < 4; i++) {
      const w = 2.1 - i * 0.38;
      add(rectPts(-w, yy, w * 2, 1.7), i % 2 ? "#e2d3b4" : "#d6c4a0", i * 0.02);
      add(rectPts(w * 0.35, yy, w * 0.65, 1.7), "#bfa983", i * 0.02 + 0.005);
      for (const f of [-0.5, 0.42]) lamp(o, P, rectPts(w * f - 0.17, yy + 0.55, 0.34, 0.6), 0.6);
      const e = yy + 1.6;
      add(
        [
          [-w - 1.1, e + 0.35],
          [-w - 0.7, e],
          [w + 0.7, e],
          [w + 1.1, e + 0.35],
          [w * 0.7, e + 0.85],
          [-w * 0.7, e + 0.85],
        ],
        "#8f4f48",
        i * 0.02 + 0.01,
      );
      if (snow)
        add(
          [
            [-w - 1.05, e + 0.4],
            [-w * 0.7, e + 0.62],
            [w * 0.7, e + 0.62],
            [w + 1.05, e + 0.4],
            [w * 0.7, e + 0.95],
            [-w * 0.7, e + 0.95],
          ],
          "#f4f8fd",
          i * 0.02 + 0.015,
        );
      yy += 2.35;
    }
    add(rectPts(-0.08, yy - 0.2, 0.16, 1.7), "#c79a4e", 0.09);
    add(ellipsePts(0, yy + 0.5, 0.26, 0.26, 8), "#e6c27a", 0.1);
  },
  /** Cliffs with their own waterfall, for the green hollow. */
  waterfall(o, x, y, s) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    add(
      [
        [-6, -2],
        [6, -2],
        [5.2, 4],
        [3, 7],
        [-0.5, 7.4],
        [-3.6, 6.2],
        [-5.4, 3],
      ],
      "#b4a98a",
      0,
    );
    add(
      [
        [2, -2],
        [6, -2],
        [5.2, 4],
        [3, 7],
        [1.6, 7.2],
      ],
      "#998d6e",
      0.01,
    );
    add(
      [
        [-3.9, 6],
        [-0.5, 7.9],
        [3.2, 7.3],
        [5.5, 4],
        [4.2, 5.4],
        [2.4, 6.4],
        [-0.4, 6.9],
        [-2.6, 5.9],
      ],
      "#8fae68",
      0.05,
    );
    add(
      [
        [-1.2, 7.2],
        [0.9, 7.3],
        [1.2, 3],
        [1.6, -1],
        [-1.9, -1],
        [-1.4, 3],
      ],
      "#dcebf0",
      0.02,
    );
    for (const a of [-0.8, 0, 0.7]) add(rectPts(a, -0.6, 0.16, 7.6), "#ffffff", 0.03);
    add(ellipsePts(0, -0.9, 2.8, 0.7, 16), "#f4f8f6", 0.04);
  },
};

// what stands along each page, from its start to its end: [sight, share of the page's width, hill layer, size]
// (layer 0 is the nearest hill, 2 the farthest a sight stands on)
export const SIGHTS = {
  "1-1": [
    ["windmill", 0.06, 1, 1.15],
    ["hamlet", 0.3, 0, 0.8],
    ["gate", 0.5, 1, 1],
    ["windmill", 0.72, 2, 1.7],
    ["hamlet", 0.93, 1, 1],
  ],
  "1-2": [
    ["mushrooms", 0.07, 0, 0.75],
    ["mushrooms", 0.34, 1, 1.3],
    ["stilts", 0.58, 1, 0.9],
    ["mushrooms", 0.8, 0, 0.8],
    ["gate", 0.96, 1, 1],
  ],
  "1-3": [
    ["deadTrees", 0.05, 0, 0.75],
    ["gate", 0.26, 1, 1],
    ["viaduct", 0.5, 2, 1.7],
    ["deadTrees", 0.7, 0, 0.8],
    ["stilts", 0.92, 1, 0.9],
  ],
  "1-4": [
    ["boat", 0.08, 1, 1.05],
    ["lotus", 0.32, 1, 0.9],
    ["boat", 0.56, 0, 0.75],
    ["viaduct", 0.76, 2, 1.7],
    ["lotus", 0.95, 0, 0.6],
  ],
  "1-5": [
    ["frogKing", 0.08, 1, 1.05],
    ["waterfall", 0.34, 1, 1.1],
    ["stilts", 0.58, 0, 0.6],
    ["waterfall", 0.76, 2, 1.8],
    ["frogKing", 0.94, 0, 0.75],
  ],
  "1-6": [
    ["stilts", 0.06, 0, 0.65],
    ["lanternTree", 0.28, 1, 1.05],
    ["viaduct", 0.52, 2, 1.7],
    ["hamlet", 0.72, 0, 0.8],
    ["lanternTree", 0.94, 0, 0.8],
  ],
  "1-B": [
    ["lanternTree", 0.1, 1, 1.1],
    ["gate", 0.5, 2, 1.9],
    ["stilts", 0.92, 1, 0.9],
  ],
  "2-1": [
    ["banners", 0.05, 0, 0.75],
    ["pagoda", 0.3, 2, 1.5],
    ["banners", 0.55, 1, 1.1],
    ["viaduct", 0.78, 2, 1.7],
    ["banners", 0.96, 0, 0.75],
  ],
  "2-2": [
    ["icefall", 0.04, 1, 1.15],
    ["viaduct", 0.32, 1, 0.9],
    ["hamlet", 0.6, 1, 1],
    ["icefall", 0.76, 2, 1.9],
    ["gate", 0.97, 1, 0.9],
  ],
  "2-3": [
    ["spires", 0.05, 1, 1],
    ["ropeBridge", 0.42, 1, 0.95],
    ["spires", 0.72, 2, 1.8],
    ["ropeBridge", 0.9, 1, 0.9],
  ],
  "2-4": [
    ["buried", 0.07, 0, 0.75],
    ["gate", 0.3, 1, 1],
    ["buried", 0.52, 1, 1.15],
    ["pagoda", 0.76, 2, 1.5],
    ["buried", 0.94, 0, 0.75],
  ],
  "2-5": [
    ["icefall", 0.2, 1, 1.1],
    ["pagoda", 0.54, 1, 0.9],
    ["spires", 0.6, 0, 0.7],
  ],
  "2-6": [
    ["observatory", 0.08, 1, 1.05],
    ["pagoda", 0.34, 1, 1],
    ["ropeBridge", 0.56, 2, 1.6],
    ["observatory", 0.78, 0, 0.8],
    ["pagoda", 0.95, 2, 1.5],
  ],
  "2-B": [
    ["observatory", 0.12, 2, 1.7],
    ["pagoda", 0.85, 1, 1.05],
  ],
};
/** Stand one sight on the page. `o` gathers what it is made of: { cut, lights, piece() }. */
export function buildSight(name, o, x, y, s, r, snow) {
  S[name](o, x, y, s * 0.78, r, snow);
}
export const SIGHT_NAMES = Object.keys(S);
