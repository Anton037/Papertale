// The sights of the pop-up book: big cut-paper set pieces that stand on the backdrop's hills and give every page a
// place of its own (a castle over the Reed Path, a wrecked paper boat on the Ink Pond, a snowed-in keep on the summit).
// Each is drawn into a `Cut` (see backdrop.js) standing at (x, y), about `s` times its natural size. Pieces that move
// (carp streamers, banners) are returned as { cut, x, y, move }, and windows and lamps go into the layer's lights, which come on
// as Kit passes below.
import { ellipsePts, rectPts } from "./paper.js";
import { lobes } from "./snip.js";
import { AI, KIN, LEAVES, SHU, SHU_D, SNOW, SUMI, WASHI, chochinPts, crest, roof, torii } from "./motifs.js";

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
/** A lamp on a string, or a lit window: a warm shape and its soft halo. */
const lamp = (o, P, pts, halo = 1) => {
  const q = P(pts);
  let cx = 0,
    cy = 0;
  for (const [a, b] of q) ((cx += a / q.length), (cy += b / q.length));
  o.lights.push({ pts: q, x: cx, y: cy, halo });
};

/** A round paper lantern hung at (cx, y0 to y1), lit when Kit comes by. */
function hung(o, P, cx, y0, y1, w, halo, z = 0.05) {
  lamp(o, P, chochinPts(cx, y0, y1, w), halo);
  const add = (pts, c, dz) => o.cut.add(P(pts), c, dz, 0);
  add(rectPts(cx - w * 0.6, y0 - w * 0.12, w * 1.2, w * 0.26), SUMI, z);
  add(rectPts(cx - w * 0.6, y1 - w * 0.1, w * 1.2, w * 0.26), SUMI, z);
}
/** A farmhouse: plaster and dark timber under a deep roof, thatched or tiled. */
function cottage(o, P, x, y, s, wall, top, r, snow = false) {
  const Q = (pts) => P(pts.map(([a, b]) => [x + a * s, y + b * s]));
  const add = (pts, c, z) => o.cut.add(Q(pts), c, z);
  const wood = "#5d4030";
  add(rectPts(-1.05, -0.6, 2.1, 1.75), wall, 0.02);
  add(rectPts(0.45, -0.6, 0.6, 1.75), "#d6c3a0", 0.022);
  for (const a of [-1.05, -0.36, 0.34, 0.95]) add(rectPts(a, -0.6, 0.1, 1.75), wood, 0.03);
  add(rectPts(-1.05, 0.72, 2.1, 0.09), wood, 0.031);
  add(rectPts(-1.35, -0.2, 2.7, 0.12), "#8a6446", 0.04);
  lamp(o, Q, rectPts(-0.24, -0.06, 0.56, 0.76), 0.8);
  // (the paper door's lattice, over its light)
  roof((pts, c, z) => o.cut.add(Q(pts), c, z, 0), 0, 1.05, 1.75, 1.25, { color: top, z: 0.05, snow, ribs: 3 });
  if (r() < 0.5) hung(o, Q, -1.35, 0.3, 0.75, 0.17, 0.5, 0.07);
}
/** One storey of a keep: white walls, slatted windows, and its roof with a pointed gable. */
function storey(o, P, y, w, h, z, { snow, color = AI, gable = true, r1 = 1.1 }) {
  const add = (pts, c, dz) => o.cut.add(P(pts), c, dz, 0);
  add(rectPts(-w, y, w * 2, h + 0.1), "#f6efe0", z);
  add(rectPts(w * 0.36, y, w * 0.64, h + 0.1), "#d9d0c2", z + 0.002);
  add(rectPts(-w, y, w * 2, h * 0.3), "#4d4148", z + 0.004);
  const n = Math.max(2, Math.round(w * 1.3));
  for (let i = 0; i < n; i++) {
    const cx = -w + ((i + 0.5) / n) * w * 2;
    lamp(o, P, rectPts(cx - 0.17, y + h * 0.42, 0.34, h * 0.36), 0.55);
  }
  roof(add, 0, y + h, w + r1, 0.95, { color, z: z + 0.006, snow, top: 0.62, ribs: 5 });
  if (gable) {
    add(tri(0, y + h + 0.12, w * 0.6, 0.86), snow ? SNOW : WASHI, z + 0.017);
    add(tri(0, y + h + 0.12, w * 0.46, 0.64), "#54607f", z + 0.018);
    add(ellipsePts(0, y + h + 0.32, 0.1, 0.1, 8), KIN, z + 0.019);
  }
}
/** A castle keep on its curved stone base. */
function keep(o, P, snow, tiers = 3) {
  const add = (pts, c, z) => o.cut.add(P(pts), c, z);
  const st = snow ? "#a4b0c6" : "#b9ab95",
    dk = snow ? "#8593ae" : "#9a8b76";
  const side = [
    [4.1, -1.5],
    [3.4, 0.1],
    [2.95, 1.5],
  ];
  add([...side, ...side.map(([a, b]) => [-a, b]).reverse()], st, 0.005);
  add([[1.4, -1.5], ...side, [1.1, 1.5]], dk, 0.008);
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 5; i++)
      add(rectPts(-3 + i * 1.25 + (row % 2) * 0.5, -0.8 + row * 0.75, 0.75, 0.1), i > 2 ? "#7f7466" : dk, 0.01);
  let y = 1.5,
    w = 2.55;
  for (let i = 0; i < tiers; i++) {
    storey(o, P, y, w, 1.05, 0.02 + i * 0.03, { snow, gable: i < tiers - 1, r1: 0.85 - i * 0.08 });
    y += 1.72;
    w *= 0.72;
  }
  // the golden fish on the ridge
  const e = w / 0.72 + 0.7,
    ry = y - 1.72 + 1.05 + 0.92;
  for (const f of [-1, 1])
    add(
      [
        [f * e * 0.6, ry],
        [f * e * 0.42, ry + 0.1],
        [f * e * 0.5, ry + 0.4],
        [f * e * 0.78, ry + 0.72],
        [f * e * 0.68, ry + 0.3],
      ],
      KIN,
      0.13,
    );
}

const S = {
  /** The castle over the reeds, with farmhouses at its foot. */
  castle(o, x, y, s, r, snow) {
    const P = put(x, y, s);
    cottage(o, P, -5.1, 0, 0.85, "#efe3cb", "#8a6d4c", r, snow);
    cottage(o, P, 5.2, -0.3, 0.7, "#e9dcc2", AI, r, snow);
    keep(o, P, snow, 3);
  },
  /** Carp streamers on a tall pole, swimming in the wind, for the children of the house. */
  koinobori(o, x, y, s, r, snow) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    cottage(o, P, -2.5, 0, 1, "#efe3cb", AI, r, snow);
    add(rectPts(-0.08, -1, 0.16, 9), "#6d4a36", 0.02);
    add(ellipsePts(0, 8.1, 0.24, 0.24, 10), KIN, 0.03);
    [
      [7.3, 1, SUMI, "#5a5168"],
      [6, 0.86, SHU, "#e58a6a"],
      [4.9, 0.68, "#3f6fa6", "#8fb6d8"],
    ].forEach(([h, k, c, scale], i) => {
      const f = o.piece(x + 0.12 * s, y + h * s, 0.06);
      const K = (pts) => pts.map(([a, b]) => [a * k * s, b * k * s]);
      f.cut.add(
        K([
          [0, 0.42],
          [1.2, 0.5],
          [2.7, 0.24],
          [3.6, 0.58],
          [3.35, 0],
          [3.6, -0.5],
          [2.7, -0.2],
          [1.2, -0.46],
          [0, -0.4],
        ]),
        c,
        0,
      );
      f.cut.add(
        K([
          [0.9, -0.12],
          [2.6, -0.06],
          [2.7, -0.2],
          [1.2, -0.46],
          [0, -0.4],
          [0, -0.2],
        ]),
        WASHI,
        0.01,
        0,
      );
      for (let a = 0; a < 3; a++)
        f.cut.add(K(ellipsePts(1.05 + a * 0.55, 0.14 - a * 0.02, 0.2, 0.2 - a * 0.03, 9)), scale, 0.012, 0);
      f.cut.add(K(ellipsePts(0.42, 0.12, 0.2, 0.2, 10)), WASHI, 0.014, 0);
      f.cut.add(K(ellipsePts(0.42, 0.12, 0.1, 0.1, 8)), SUMI, 0.016, 0);
      f.move = (t, g) => {
        g.rotation.y = Math.sin(t * 1.9 + i) * 0.3;
        g.rotation.z = -0.1 + Math.sin(t * 2.7 + i * 1.4) * 0.09;
      };
    });
  },
  hamlet(o, x, y, s, r, snow) {
    const P = put(x, y, s);
    const walls = ["#efe3cb", "#e6d8ba", "#f3ead6"],
      tops = [AI, "#8a6d4c", "#54607f", "#7d5a42"];
    const n = 4;
    for (let i = 0; i < n; i++)
      cottage(
        o,
        P,
        (i - 1.5) * 3 + r() * 0.6,
        -0.3 + r() * 0.5,
        0.8 + r() * 0.4,
        walls[i % 3],
        tops[(i + (x | 0)) & 3],
        r,
        snow,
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
    crest((pts, c, z) => o.cut.add(P(pts), c, z, 0), 1.15, 4.4, 0.72, SHU, 0.03);
    hung(o, P, -4.1, 2.95, 3.75, 0.32, 1.2, 0.07);
    hung(o, P, 4.1, 2.95, 3.75, 0.32, 1.2, 0.07);
    const flag = o.piece(x, y + 7.8 * s, 0.05);
    flag.cut.add(
      [
        [0, 0],
        [1.5 * s, -0.4 * s],
        [0, -0.8 * s],
      ],
      SHU,
      0,
    );
    flag.move = (t, g) => (g.rotation.y = Math.sin(t * 2.1) * 0.5);
  },
  /** A long red bridge on many legs, bowed in the middle, with lamps along it. */
  bridge(o, x, y, s, r, snow) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z, 0);
    const deck = (u) => 3.1 + Math.cos((u / 10.4) * (Math.PI / 2)) * 1.5; // its height at u from the middle
    for (let i = -3; i <= 3; i++) {
      const u = i * 3;
      for (const d of [-0.42, 0.24]) add(rectPts(u + d, -4, 0.2, deck(u) + 4), d > 0 ? SHU_D : SHU, 0.01);
      add(rectPts(u - 0.62, deck(u) - 1.5, 1.24, 0.16), SHU_D, 0.02);
    }
    const band = (lo, hi, c, z) => {
      const a = [],
        b = [];
      for (let i = 0; i <= 16; i++) {
        const u = -10.4 + (i / 16) * 20.8;
        a.push([u, deck(u) + lo]);
        b.unshift([u, deck(u) + hi]);
      }
      add([...a, ...b], c, z);
    };
    band(-0.34, 0.08, SHU, 0.04);
    band(-0.34, -0.2, SHU_D, 0.045);
    band(0.08, 0.22, snow ? SNOW : "#e9d3a8", 0.05);
    band(0.72, 0.84, SHU, 0.04);
    band(0.44, 0.5, SHU_D, 0.035);
    for (let i = -7; i <= 7; i++) {
      const u = i * 1.45;
      add(rectPts(u - 0.07, deck(u) + 0.1, 0.14, 0.86), i % 2 ? SHU_D : SHU, 0.055);
      if (i % 2 === 0) {
        add(ellipsePts(u, deck(u) + 1.06, 0.15, 0.2, 8), snow ? SNOW : KIN, 0.06);
        continue;
      }
      add(rectPts(u - 0.04, deck(u) + 0.9, 0.08, 1.1), SUMI, 0.03);
      hung(o, P, u, deck(u) + 1.45, deck(u) + 2.05, 0.22, 0.8, 0.07);
    }
  },
  /** The Lanternfolk's tea houses on stilts, with lanterns strung between them. */
  stilts(o, x, y, s, r) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    const tops = [];
    [-4, 0, 3.8].forEach((cx, i) => {
      const h = 2.2 + ((i * 1.3) % 2);
      for (const dx of [-0.9, -0.2, 0.7]) add(rectPts(cx + dx, -2, 0.16, h + 2.2), "#7a5638", 0);
      add(rectPts(cx - 1.5, h, 3, 0.2), "#9a7348", 0.02);
      cottage(o, P, cx, h + 0.8, 1, i === 1 ? "#f0e2c2" : "#e4d0ac", [AI, "#8a6d4c", "#54607f"][i], r);
      tops.push([cx, h + 2.6]);
    });
    for (let i = 0; i < 2; i++) {
      const [ax, ay] = tops[i],
        [bx, by] = tops[i + 1];
      for (let k = 1; k < 5; k++) {
        const t = k / 5,
          lx = ax + (bx - ax) * t,
          ly = ay + (by - ay) * t - Math.sin(t * Math.PI) * 0.9;
        hung(o, P, lx, ly - 0.24, ly + 0.24, 0.2, 0.7);
      }
    }
  },
  /** The great lantern tree: an old cherry in full blossom, hung with dozens of lanterns. */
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
    const leaf = LEAVES.cherry;
    crown.forEach(([cx, cy, rx, ry], i) => {
      const z = i < 3 ? 0 : 0.04;
      add(lobes(cx, cy, rx, ry, 11, 0.12, r), leaf[i % 4], z);
      add(lobes(cx - rx * 0.12, cy + ry * 0.2, rx * 0.66, ry * 0.6, 9, 0.16, r), "#f8cdd8", z + 0.004);
      for (let k = 0; k < 9; k++) {
        const a = r() * TAU,
          d = Math.sqrt(r()) * 0.8;
        add(ellipsePts(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, 0.13, 0.11, 6), "#fff1f3", z + 0.008);
      }
    });
    for (let i = 0; i < 11; i++) {
      const lx = -4.6 + i * 0.92,
        top = 6.1 - Math.abs(lx) * 0.12,
        len = 0.5 + r() * 1.4;
      add(rectPts(lx - 0.02, top - len, 0.04, len), "#5a4030", 0.05);
      hung(o, P, lx, top - len - 0.52, top - len, 0.21, 1, 0.055);
    }
  },
  /** A great torii, its straw rope hung with folded paper, a lantern under it. */
  gate(o, x, y, s, r, snow) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z, 0);
    torii(add, 0, 0, 5.6, 7.6, { z: 0.02, snow, deep: 1 });
    add(rectPts(-0.03, 4.1, 0.06, 1), SUMI, 0.03);
    hung(o, P, 0, 2.7, 4.1, 0.62, 2, 0.05);
    // two stone lanterns by the way in
    for (const f of [-1, 1]) {
      const c = snow ? "#a4b0c6" : "#a99f90";
      add(taper(f * 4.9, -0.8, 0.42, 0.26, 1.9), c, 0.02);
      add(rectPts(f * 4.9 - 0.5, 1.1, 1, 0.2), c, 0.025);
      add(rectPts(f * 4.9 - 0.34, 1.3, 0.68, 0.62), snow ? "#8593ae" : "#8b8173", 0.02);
      lamp(o, P, rectPts(f * 4.9 - 0.18, 1.4, 0.36, 0.42), 0.8);
      add(taper(f * 4.9, 1.9, 0.72, 0.16, 0.5), snow ? SNOW : c, 0.03);
    }
  },
  /** The Lanternfolk's mill: a great wooden wheel turning under its flume, lanterns along the eaves. */
  mill(o, x, y, s, r) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    const wood = "#7a5638",
      dark = "#5d4030",
      stone = "#a79a84";
    // the bank it stands on, and the pool under the wheel
    add([[-1.6, -1.6], [4.6, -1.6], [4.3, 1.3], [-1.3, 1.3]], stone, 0.004); // prettier-ignore
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 4; i++)
        add(rectPts(-1 + i * 1.35 + (row % 2) * 0.55, -0.7 + row * 0.7, 0.8, 0.09), "#887b68", 0.006);
    add(ellipsePts(-3, -0.95, 2.9, 0.42, 18), "#8fc0c4", 0.05);
    add(ellipsePts(-3.2, -0.9, 1.9, 0.2, 14), "#d6ecec", 0.052);
    cottage(o, P, 1.6, 2.2, 1.75, "#efe3cb", "#8a6d4c", r);
    // the flume on its trestles brings the brook in over the wheel
    for (const cx of [-6.4, -4.9]) {
      add(taper(cx, -1.4, 0.16, 0.12, 6.7), dark, 0.0);
      add(rectPts(cx - 0.5, 3.4, 1, 0.13), wood, 0.002);
    }
    add([[-7.4, 5.35], [-2.5, 5.05], [-2.5, 5.4], [-7.4, 5.75]], wood, 0.012); // prettier-ignore
    add([[-7.4, 5.72], [-2.5, 5.37], [-2.5, 5.48], [-7.4, 5.86]], "#bfe0e4", 0.014); // prettier-ignore
    add([[-2.55, 5.45], [-2.1, 5.2], [-1.75, 4.3], [-1.95, 4.3], [-2.3, 5.0], [-2.55, 5.1]], "#e4f4f4", 0.075); // prettier-ignore
    // the wheel: two rims, eight spokes, sixteen paddles
    const f = o.piece(x - 3 * s, y + 2 * s, 0.06);
    const K = (pts) => pts.map(([a, b]) => [a * s, b * s]);
    const ring = (r0, r1, c, z, n = 16) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          b = ((i + 1.04) / n) * TAU;
        f.cut.add(
          K([
            [Math.cos(a) * r0, Math.sin(a) * r0],
            [Math.cos(a) * r1, Math.sin(a) * r1],
            [Math.cos(b) * r1, Math.sin(b) * r1],
            [Math.cos(b) * r0, Math.sin(b) * r0],
          ]),
          i % 2 ? c : "#8a6446",
          z,
          0,
        );
      }
    };
    const beam = (a, r0, r1, w, c, z) => {
      const ca = Math.cos(a),
        sa = Math.sin(a);
      f.cut.add(
        K([
          [ca * r0 - sa * w, sa * r0 + ca * w],
          [ca * r0 + sa * w, sa * r0 - ca * w],
          [ca * r1 + sa * w, sa * r1 - ca * w],
          [ca * r1 - sa * w, sa * r1 + ca * w],
        ]),
        c,
        z,
        0,
      );
    };
    for (let i = 0; i < 16; i++) beam((i / 16) * TAU, 2.1, 2.95, 0.1, "#a57b50", 0);
    for (let i = 0; i < 8; i++) beam((i / 8) * TAU, 0, 2.4, 0.09, dark, 0.006);
    ring(2.2, 2.5, wood, 0.012);
    ring(1.15, 1.32, wood, 0.012, 12);
    f.cut.add(K(ellipsePts(0, 0, 0.34, 0.34, 10)), SUMI, 0.018, 0);
    f.cut.add(K(ellipsePts(0, 0, 0.16, 0.16, 8)), KIN, 0.02, 0);
    f.move = (t, g) => {
      g.rotation.z = -t * 0.35;
    };
    for (const cx of [-0.6, 0.9, 2.4, 3.9]) hung(o, P, cx, 2.6, 3.25, 0.26, 0.8, 0.1);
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
  /** A tea house standing in the water on its stilts, a covered walk leading out to it, lotus all round. */
  pavilion(o, x, y, s) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    add(ellipsePts(0, -0.7, 8.4, 0.8, 26), "#8fc4c6", 0);
    add(ellipsePts(-0.6, -0.62, 6.6, 0.42, 22), "#aed8d4", 0.004);
    for (const [px, w] of [[-6.4, 0.9], [-4.4, 0.6], [3.6, 0.8], [6.3, 1], [1, 0.6]]) add(ellipsePts(px, -0.75, w, 0.17, 12), "#6fa062", 0.06); // prettier-ignore
    // the walk out from the shore
    for (let i = 0; i < 6; i++) add(rectPts(3 + i * 0.95, -0.9, 0.12, 1.5), "#7a5638", 0.01);
    add(rectPts(2.6, 0.5, 5.7, 0.2), "#9a7348", 0.02);
    for (let i = 0; i < 7; i++) add(rectPts(2.8 + i * 0.88, 0.7, 0.08, 0.6), SHU_D, 0.022);
    add(rectPts(2.6, 1.22, 5.7, 0.1), SHU, 0.024);
    // the house: open to the water, blinds half down, two roofs
    for (const px of [-2.4, -1.2, 0, 1.2, 2.3]) add(rectPts(px - 0.08, -1, 0.18, 2), "#6b4a30", 0.01);
    add(rectPts(-3.1, 0.85, 6.2, 0.24), "#9a7348", 0.03);
    add(rectPts(-3.1, 1.09, 6.2, 0.08), "#c79a62", 0.031);
    add(rectPts(-2.4, 1.1, 4.8, 2.2), "#f3ead6", 0.026);
    lamp(o, P, rectPts(-1.05, 1.25, 2.1, 1.5), 1.5);
    for (const px of [-2.42, -1.2, 1.06, 2.28]) add(rectPts(px, 1.1, 0.15, 2.25), "#5d4030", 0.04);
    for (const px of [-1.75, 1.72]) add(rectPts(px - 0.55, 2.2, 1.1, 1.1), "#a9b06a", 0.036);
    for (const f of [-1, 1]) add(rectPts(f * 2.95 - 0.05, 1.1, 0.1, 0.62), SHU_D, 0.05);
    add(rectPts(-3, 1.66, 1.6, 0.09), SHU, 0.052);
    add(rectPts(1.4, 1.66, 1.6, 0.09), SHU, 0.052);
    const top = (pts, c, z) => o.cut.add(P(pts), c, z, 0);
    roof(top, 0, 3.2, 3.9, 1.2, { color: AI, z: 0.06, top: 0.55 });
    add(rectPts(-1.35, 4.35, 2.7, 0.8), "#f3ead6", 0.056);
    lamp(o, P, rectPts(-0.5, 4.5, 1, 0.42), 0.7);
    roof(top, 0, 5.05, 2.3, 1.5, { color: AI, z: 0.08, top: 0.1, ribs: 3 });
    add(ellipsePts(0, 6.7, 0.16, 0.24, 8), KIN, 0.09);
    hung(o, P, -3.3, 2.2, 2.85, 0.24, 0.6, 0.09);
    hung(o, P, 3.3, 2.2, 2.85, 0.24, 0.6, 0.09);
    // lotus between the pads
    for (const [cx, k] of [
      [-5.6, 1],
      [-3.7, 0.7],
      [4.6, 0.75],
      [6.9, 0.95],
    ])
      // prettier-ignore
      for (const [a, c, z] of [[0.35, "#e8a9b8", 0.062], [2.8, "#e8a9b8", 0.062], [0.95, "#f1bfca", 0.066], [2.2, "#f1bfca", 0.066], [1.57, "#fbe0e4", 0.07]]) { // prettier-ignore
        const dx = Math.cos(a) * k,
          dy = Math.sin(a) * k;
        add([[cx, -0.65], [cx + dx * 0.5 - dy * 0.24, -0.65 + dy * 0.5 + dx * 0.24], [cx + dx, -0.65 + dy], [cx + dx * 0.5 + dy * 0.24, -0.65 + dy * 0.5 - dx * 0.24]], c, z); // prettier-ignore
      }
  },
  /** The Frog Lord: a mossy statue on a plinth, in the helmet of the old wars. */
  frogLord(o, x, y, s) {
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
    // his war helmet, with a neck guard, a gold rim and horns like a crescent moon
    add(
      [
        [-2.3, 5.75],
        [2.3, 5.75],
        [1.7, 6.5],
        [0.8, 7.2],
        [-0.8, 7.2],
        [-1.7, 6.5],
      ],
      AI,
      0.07,
    );
    add(
      [
        [0.4, 5.75],
        [2.3, 5.75],
        [1.7, 6.5],
        [0.8, 7.2],
        [0.3, 7.2],
      ],
      "#25335a",
      0.075,
    );
    for (const a of [-1.1, -0.4, 0.4, 1.1]) add(taper(a, 6, 0.05, 0.03, 1.1 - Math.abs(a) * 0.35), KIN, 0.08);
    add(rectPts(-2.45, 5.62, 4.9, 0.24), KIN, 0.085);
    for (const f of [-1, 1]) {
      add(
        [
          [f * 0.2, 6.1],
          [f * 0.5, 5.95],
          [f * 1.75, 7.4],
          [f * 1.9, 8.9],
          [f * 1.3, 7.6],
        ],
        "#ecc56a",
        0.09,
      );
      for (let k = 0; k < 3; k++)
        add(rectPts(f > 0 ? 2.05 + k * 0.14 : -2.85 - k * 0.14, 5.3 - k * 0.42, 0.8, 0.34), k % 2 ? SHU_D : SHU, 0.065);
    }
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
  /** War banners on tall poles, streaming in the wind, up a flight of steps to a shrine's gate. */
  banners(o, x, y, s) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    for (let i = 0; i < 5; i++)
      add(rectPts(-2 + i * 0.35, -1 + i * 0.4, 4 - i * 0.7, 0.42), i % 2 ? "#aab7cc" : "#c3cede", 0.01 + i * 0.01);
    torii((pts, c, z) => o.cut.add(P(pts), c, z, 0), 0, 0.9, 2.3, 2.9, { z: 0.07, snow: true });
    lamp(o, P, ellipsePts(0, 1.7, 0.25, 0.34, 10), 1.4);
    [
      [-4.4, 6.8, SHU],
      [-2.8, 5.4, AI],
      [2.9, 5.8, AI],
      [4.6, 7.4, SHU],
    ].forEach(([px, h, c], i) => {
      add(rectPts(px - 0.07, -1, 0.14, h + 1), "#6d5240", 0.02);
      const f = o.piece(x + px * s, y + h * s, 0.04);
      // a nobori: a long upright banner held out by a bar along its top, a crest over its stripes
      const F = (pts) => pts.map(([a, b]) => [a * s, b * s]);
      f.cut.add(F(rectPts(-0.1, -0.02, 1.3, 0.09)), "#6d5240", 0.01, 0);
      f.cut.add(F(rectPts(0, -3.6, 1.1, 3.58)), WASHI, 0);
      f.cut.add(F(rectPts(0, -3.6, 1.1, 1.05)), c, 0.004, 0);
      f.cut.add(F(rectPts(0, -2.35, 1.1, 0.2)), c, 0.004, 0);
      crest((pts, col, z) => f.cut.add(F(pts), col, z, 0), 0.55, -1.05, 0.42, c, 0.006);
      f.move = (t, g) => {
        g.rotation.y = Math.sin(t * 2.3 + i) * 0.4;
        g.rotation.z = Math.sin(t * 3.1 + i * 2) * 0.03;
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
  /** A temple built out over the drop: a hall on a tall frame of red timber, leaning against its cliff. */
  cliffTemple(o, x, y, s) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    const flat = (pts, c, z) => o.cut.add(P(pts), c, z, 0);
    // the cliff, and snow on its steps
    add([[-6.6, -3], [6.4, -3], [6, 0.6], [5.1, 3.4], [5.6, 6.8], [4.2, 10.4], [2.6, 11.2], [1.9, 9], [0.4, 6.2], [-1.2, 4], [-3.6, 1.9], [-5.2, 0.8]], "#8d9bb4", 0); // prettier-ignore
    add([[2.4, -3], [6.4, -3], [6, 0.6], [5.1, 3.4], [5.6, 6.8], [4.2, 10.4], [3.6, 8], [4, 5], [3, 2]], "#74829d", 0.004); // prettier-ignore
    for (const [cx, cy, w] of [[3.4, 10.6, 1.4], [5.1, 6.9, 0.9], [-4.7, 0.95, 1.3], [5.5, 0.9, 0.8]]) add(lobes(cx, cy, w, 0.32, 7, 0.16, () => 0.5), SNOW, 0.012); // prettier-ignore
    // the frame: posts down the face, and rails through them
    const foot = [0.9, 1.7, 2.6, 3.4, 4.2, 4.6];
    for (let i = 0; i < 6; i++) {
      const px = -3.6 + i * 1.12,
        y0 = i < 2 ? 0.6 + i * 1 : foot[i] - 0.5;
      flat(rectPts(px, y0, 0.2, 5.1 - y0), i % 2 ? SHU_D : SHU, 0.02);
    }
    for (const [cy, x0, x1] of [
      [2.1, -3.8, -1.5],
      [3.1, -3.8, -0.3],
      [4.1, -3.8, 1.1],
    ]) {
      // prettier-ignore
      flat(rectPts(x0, cy, x1 - x0, 0.15), "#8f2c22", 0.024);
      flat(rectPts(x0, cy + 0.15, x1 - x0, 0.06), SNOW, 0.026);
    }
    // the stage they carry, with its railing
    flat(rectPts(-4.6, 5, 7.6, 0.3), "#7a5638", 0.03);
    flat(rectPts(-4.6, 5.3, 7.6, 0.1), SNOW, 0.032);
    for (let i = 0; i < 7; i++) flat(rectPts(-4.5 + i * 0.6, 5.4, 0.09, 0.6), SHU_D, 0.05);
    flat(rectPts(-4.7, 5.92, 3.95, 0.11), SHU, 0.052);
    flat(rectPts(-4.7, 6.03, 3.95, 0.05), SNOW, 0.053);
    // the hall
    add(rectPts(-3, 5.3, 5.4, 2.4), "#f2e8d8", 0.036);
    for (const px of [-3, -1.7, -0.36, 0.98, 2.24]) flat(rectPts(px, 5.3, 0.17, 2.4), SHU_D, 0.044);
    lamp(o, P, rectPts(-1.45, 5.45, 1, 1.5), 1.4);
    lamp(o, P, rectPts(-0.1, 5.45, 1, 1.5), 1.4);
    flat(rectPts(-3, 7.15, 5.4, 0.12), SHU_D, 0.045);
    roof(flat, -0.3, 7.6, 4.3, 2.3, { color: AI, z: 0.06, snow: true, top: 0.42, ribs: 5 });
    flat(tri(-0.3, 7.75, 1.5, 1.2), SNOW, 0.09);
    flat(tri(-0.3, 7.75, 1.15, 0.85), "#54607f", 0.092);
    hung(o, P, -3.9, 6.5, 7.15, 0.25, 0.7, 0.07);
    hung(o, P, 3.2, 6.5, 7.15, 0.25, 0.7, 0.07);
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
      if (k % 3 === 1) hung(o, P, ax, ay + 0.45, ay + 0.98, 0.2, 0.8, 0.06);
    }
  },
  /** A village the drifts have half swallowed: roofs, and a leaning watchtower with its fire bell. */
  buried(o, x, y, s, r) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z);
    const lean = (pts) => pts.map(([a, b]) => [a + b * 0.1, b]);
    const L = (pts, c, z) => o.cut.add(P(lean(pts)), c, z, 0);
    for (const a of [-0.95, 0.75]) add(lean(rectPts(a, -2, 0.2, 6.4)), "#6d5240", 0.01);
    for (let k = 0; k < 3; k++) {
      L(
        [
          [-0.9, -0.4 + k * 1.5],
          [-0.75, -0.4 + k * 1.5],
          [0.9, 0.95 + k * 1.5],
          [0.75, 0.95 + k * 1.5],
        ],
        "#7d6048",
        0,
      );
      L(rectPts(-0.95, 0.95 + k * 1.5, 1.9, 0.14), "#5d4030", 0.012);
    }
    L(rectPts(-1.3, 4.1, 2.6, 0.2), "#8a6446", 0.02);
    for (const a of [-1.2, 1.1]) L(rectPts(a, 4.2, 0.12, 1.5), "#5d4030", 0.02);
    L(taper(0, 4.7, 0.34, 0.2, 0.62), "#a8803a", 0.03);
    lamp(o, P, lean(chochinPts(0.72, 4.6, 5.2, 0.22)), 1.2);
    roof((pts, c, z) => L(pts, c, z), 0, 5.6, 1.9, 1.4, { z: 0.04, snow: true, top: 0.2, ribs: 3 });
    [
      [-4.6, 0.2, 1.25, "#6b4a3a"],
      [3.7, -0.1, 1.4, AI],
      [-2.6, -0.5, 0.9, "#54607f"],
    ].forEach(([cx, cy, k, c]) => {
      add(rectPts(cx - 1.2 * k, cy - 1, 2.4 * k, 1.5), "#e6dcc8", 0.03);
      roof((pts, col, z) => o.cut.add(P(pts), col, z, 0), cx, cy + 0.3, 2 * k, 1.5 * k, {
        color: c,
        z: 0.04,
        snow: true,
      });
      lamp(o, P, rectPts(cx - 0.3 * k, cy - 0.32, 0.6 * k, 0.5 * k), 0.7);
    });
  },
  /** The keep on the summit, snow on its roofs. */
  snowKeep(o, x, y, s) {
    keep(o, put(x, y, s), true, 4);
  },
  /** A temple of stacked roofs. */
  pagoda(o, x, y, s, r, snow) {
    const P = put(x, y, s);
    const add = (pts, c, z) => o.cut.add(P(pts), c, z, 0);
    add(rectPts(-2.7, -1.2, 5.4, 0.7), snow ? "#a4b0c6" : "#b9ab95", 0);
    let yy = -0.6;
    for (let i = 0; i < 5; i++) {
      const w = 1.75 - i * 0.24,
        z = 0.01 + i * 0.02;
      add(rectPts(-w, yy, w * 2, 1.35), "#efe3cb", z);
      add(rectPts(w * 0.35, yy, w * 0.65, 1.35), "#d2c2a4", z + 0.002);
      for (const a of [-1, -0.34, 0.26, 0.92])
        add(rectPts(w * a - (a > 0.9 ? 0.02 : 0), yy, 0.13, 1.35), SHU, z + 0.004);
      add(rectPts(-w * 1.12, yy + 0.02, w * 2.24, 0.12), SHU_D, z + 0.005);
      add(rectPts(-w * 1.12, yy + 0.36, w * 2.24, 0.07), SHU, z + 0.005);
      lamp(o, P, rectPts(-w * 0.2, yy + 0.45, w * 0.42, 0.62), 0.7);
      roof(add, 0, yy + 1.25, w + 1.15, 0.82, { color: snow ? "#54607f" : AI, z: z + 0.006, snow, top: 0.55 });
      yy += 1.85;
    }
    add(rectPts(-0.07, yy - 0.1, 0.14, 2.1), KIN, 0.13);
    for (let k = 0; k < 4; k++) add(ellipsePts(0, yy + 0.35 + k * 0.32, 0.36 - k * 0.05, 0.09, 10), "#ecc56a", 0.135);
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
        [5.1, 4.2],
        [4.1, 5.3],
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
    // a small gate standing in the pool
    torii((pts, c, z) => o.cut.add(P(pts), c, z, 0), -3.4, -0.9, 2, 2.6, { z: 0.06 });
  },
};

// what stands along each page, from its start to its end: [sight, share of the page's width, hill layer, size]
// (layer 0 is the nearest hill, 2 the farthest a sight stands on)
export const SIGHTS = {
  "1-1": [
    ["castle", 0.07, 1, 1.1],
    ["koinobori", 0.29, 1, 1],
    ["gate", 0.5, 1, 1],
    ["castle", 0.72, 2, 1.7],
    ["koinobori", 0.93, 1, 1],
  ],
  "1-2": [
    ["mill", 0.07, 0, 0.75],
    ["mill", 0.34, 1, 1.3],
    ["stilts", 0.58, 1, 0.9],
    ["mill", 0.8, 0, 0.8],
    ["gate", 0.96, 1, 1],
  ],
  "1-3": [
    ["deadTrees", 0.05, 0, 0.75],
    ["gate", 0.26, 1, 1],
    ["bridge", 0.5, 2, 1.7],
    ["deadTrees", 0.7, 0, 0.8],
    ["stilts", 0.92, 1, 0.9],
  ],
  "1-4": [
    ["boat", 0.08, 1, 1.05],
    ["pavilion", 0.32, 1, 0.9],
    ["boat", 0.56, 0, 0.75],
    ["bridge", 0.76, 2, 1.7],
    ["pavilion", 0.95, 0, 0.6],
  ],
  "1-5": [
    ["frogLord", 0.08, 1, 1.05],
    ["waterfall", 0.34, 1, 1.1],
    ["stilts", 0.58, 0, 0.6],
    ["waterfall", 0.76, 2, 1.8],
    ["frogLord", 0.94, 0, 0.75],
  ],
  "1-6": [
    ["stilts", 0.06, 0, 0.65],
    ["lanternTree", 0.28, 1, 1.05],
    ["bridge", 0.52, 2, 1.7],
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
    ["bridge", 0.78, 2, 1.7],
    ["banners", 0.96, 0, 0.75],
  ],
  "2-2": [
    ["icefall", 0.04, 1, 1.15],
    ["bridge", 0.32, 1, 0.9],
    ["hamlet", 0.6, 1, 1],
    ["icefall", 0.76, 2, 1.9],
    ["gate", 0.97, 1, 0.9],
  ],
  "2-3": [
    ["cliffTemple", 0.05, 1, 1],
    ["ropeBridge", 0.42, 1, 0.95],
    ["cliffTemple", 0.72, 2, 1.8],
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
    ["cliffTemple", 0.6, 0, 0.6],
  ],
  "2-6": [
    ["snowKeep", 0.08, 1, 1.05],
    ["pagoda", 0.34, 1, 1],
    ["ropeBridge", 0.56, 2, 1.6],
    ["snowKeep", 0.78, 0, 0.8],
    ["pagoda", 0.95, 2, 1.5],
  ],
  // a little of the whole book
  "3-1": [
    ["mill", 0.06, 1, 1.1],
    ["gate", 0.26, 1, 1],
    ["koinobori", 0.44, 1, 1],
    ["pagoda", 0.6, 1, 1.05],
    ["castle", 0.8, 2, 1.8],
    ["gate", 0.96, 1, 0.9],
  ],
  "2-B": [
    ["snowKeep", 0.12, 2, 1.7],
    ["pagoda", 0.85, 1, 1.05],
  ],
};
/** Stand one sight on the page. `o` gathers what it is made of: { cut, lights, piece() }. */
export function buildSight(name, o, x, y, s, r, snow) {
  S[name](o, x, y, s * 0.78, r, snow);
}
export const SIGHT_NAMES = Object.keys(S);
