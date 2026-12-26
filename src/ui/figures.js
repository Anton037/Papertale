// The cast of the storybook's pictures that take the most drawing: the Lanternfolk, the two Guardians, the Hush, and
// Master Moth. Each is a list of [points, colour, how], facing right, standing on (0, 0), y up. `how`: "lamp" shines by
// itself; "ink" is a brush line laid on top, which gets no contour of its own.
import { ellipsePts, rng } from "../render/paper.js";
import { KIN, SHU, SHU_D, SUMI, shadeHex } from "../render/motifs.js";

/** One stroke of a brush: from (x, y) towards angle `a`, `len` long, `w` wide, bending by `curl` (heroInk.js). */
export const stroke = (x, y, a, len, w, curl, c, blunt = false) => {
  const up = [],
    down = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8,
      b = a + curl * t * t,
      s = ((blunt ? 1 : Math.min(1, 0.3 + t * 3.2) * (1 - t) ** 0.62) * w) / 2;
    up.push([x - Math.sin(b) * s, y + Math.cos(b) * s]);
    down.unshift([x + Math.sin(b) * s, y - Math.cos(b) * s]);
    x += (Math.cos(b) * len) / 8;
    y += (Math.sin(b) * len) / 8;
  }
  return [[...up, ...down], c];
};
/** A brush line through `pts`: it swells to `w` and runs out thin at both ends. */
export function brushLine(pts, w, c, dry = 0.2) {
  const up = [],
    down = [],
    n = pts.length - 1;
  pts.forEach(([x, y], i) => {
    const [ax, ay] = pts[Math.max(0, i - 1)],
      [bx, by] = pts[Math.min(n, i + 1)],
      l = Math.hypot(bx - ax, by - ay) || 1,
      s = (w / 2) * (dry + (1 - dry) * Math.sin(Math.PI * Math.min(1, (0.12 + i) / (n + 0.12))) ** 0.6);
    up.push([x - ((by - ay) / l) * s, y + ((bx - ax) / l) * s]);
    down.unshift([x + ((by - ay) / l) * s, y - ((bx - ax) / l) * s]);
  });
  return [[...up, ...down], c, "ink"];
}
const inked = ([p, c]) => [p, c, "ink"];
/** A cut feather: its two halves either side of the rib, and the dark tip. */
const quill = (x, y, a, len, w, c, tip = shadeHex(c, 0.6)) => {
  const cos = Math.cos(a),
    sin = Math.sin(a),
    at = (u, v) => [x + cos * u * len - sin * v * w, y + sin * u * len + cos * v * w];
  return [
    [[at(0, -0.3), at(0.25, -0.9), at(0.75, -1), at(1, -0.1), at(0.8, 0.9), at(0.25, 0.8), at(0, 0.3)], c],
    [[at(0.72, -1), at(1, -0.1), at(0.8, 0.9), at(0.84, 0)], tip, "ink"],
    [[at(0.02, -0.09), at(0.9, -0.05), at(0.9, 0.05), at(0.02, 0.12)], shadeHex(c, 0.72), "ink"],
  ];
};
/** Rows of laced armour plates between two edges, each [left, right] from the top down. */
const laced = (rows, plate, cord) =>
  rows.slice(0, -1).flatMap(([l, r], i) => {
    const [l2, r2] = rows[i + 1],
      mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const out = [[[l, r, mix(r, r2, 0.92), mix(l, l2, 0.92)], i % 2 ? shadeHex(plate, 1.18) : plate]];
    for (let k = 1; k < 6; k++) {
      const a = mix(l, r, k / 6),
        b = mix(mix(l, l2, 0.6), mix(r, r2, 0.6), k / 6);
      out.push([[[a[0] - 0.13, a[1]], [a[0] + 0.13, a[1]], [b[0] + 0.13, b[1]], [b[0] - 0.13, b[1]]], cord, "ink"]); // prettier-ignore
    }
    return out;
  });
const helmet = (x, y, k, bowl, horn, guard = true) => {
  const at = (pts) => pts.map(([a, b]) => [x + a * k, y + b * k]);
  /* prettier-ignore */
  return [
    ...(guard ? [[at([[-4.4, -2.2], [-3, 0.4], [-1.4, 0.2], [-2.6, -2.8]]), shadeHex(bowl, 0.8)]] : []),
    [at([[-3.4, 0], [3, 0], [2.6, 1.8], [0.6, 2.9], [-1.8, 2.8], [-3.2, 1.6]]), bowl],
    ...[-1.8, -0.4, 1].map((a) => inked([at([[a - 0.12, 0.4], [a + 0.12, 0.4], [a * 0.5 + 0.1, 2.6], [a * 0.5 - 0.1, 2.6]]), shadeHex(bowl, 0.68)])),
    [at([[-3.8, -0.4], [3.8, -0.4], [3.2, 0.5], [-3.6, 0.5]]), SUMI],
    [at([[-0.5, 0.3], [1.1, 0.3], [2.9, 2.4], [3, 5.2], [1.6, 2.8], [0.3, 1.5], [-1, 2.8], [-2.4, 5.2], [-2.3, 2.4]]), horn],
    [at(ellipsePts(0.3, 1, 0.62, 0.62, 9)), SHU, "ink"],
  ];
};
/** Ink running down from (x, y): a thread and the drop at its end. */
const drip = (x, y, len, c) => [
  inked([[[x - 0.35, y], [x + 0.35, y], [x + 0.1, y - len], [x - 0.1, y - len]], c]), // prettier-ignore
  inked([ellipsePts(x, y - len - 0.4, 0.42, 0.7, 8), c]),
];

/* prettier-ignore */
export const FIGURES = {
  /** What the ink became: a line of writing with a bird's flight in it. */
  written() {
    const out = [];
    for (let i = 0; i < 26; i++) {
      const u = i / 25, x = -36 + u * 72, y = Math.sin(u * 6.5) * 5 + u * 7;
      const tall = 2.2 + Math.abs(Math.sin(i * 2.3)) * 3;
      out.push(inked(stroke(x, y, 1.1 + Math.sin(i * 1.7) * 0.5, tall, 1.5, Math.sin(i * 3.1) * 1.6, i % 4 ? "#2b2140" : "#6b3fc0")));
      if (i % 5 !== 4) out.push(inked(brushLine([[x, y], [x + 1.5, y - 0.7], [x + 3, y + 0.3]], 0.6, "#2b2140")));
    }
    return out;
  },
  // one of the Lanternfolk: a travelling cloak, and a lit paper lantern for a head
  wick({ coat = "#8a5a6c", dark = false } = {}) {
    const deep = shadeHex(coat, 0.66), light = shadeHex(coat, 1.2), paper = dark ? "#a39bb0" : "#ffe7ae",
      side = dark ? "#857d95" : "#fbbf62", rim = dark ? "#6d667c" : "#ee9140", rib = dark ? "#6a6379" : "#c9762f", how = dark ? "" : "lamp";
    const out = [
      // the far sleeve, the cloak and its folds
      [[[-1.6, 8.8], [-5.2, 5.4], [-5.6, 3.2], [-3.6, 3.4], [-1, 6.4]], deep],
      [[[-5.4, 0], [-3.4, 0.5], [-1.2, 0], [1.2, 0.5], [3.4, 0], [5.4, 0.3], [3.8, 5], [2.4, 9], [-2.4, 9], [-3.8, 5]], coat],
      [[[1, 0.4], [3.4, 0], [5.4, 0.3], [3.8, 5], [2.4, 9], [1.4, 9]], deep, "ink"],
      [[[-5.4, 0], [-4.3, 0.3], [-2.6, 6], [-2.2, 9], [-2.4, 9], [-3.8, 5]], light, "ink"],
      ...[[-3, 0.8, 1.5, 5.4], [-0.6, 0.6, 1.55, 6], [2.6, 0.7, 1.75, 5]].map(([x, y, a, l]) => inked(stroke(x, y, a, l, 0.36, 0.1, shadeHex(coat, 0.5)))),
    ];
    // a border of white teeth round its hem
    for (let i = 0; i < 9; i++) out.push([[[-4.9 + i * 1.12, 0.35], [-3.9 + i * 1.12, 0.35], [-4.4 + i * 1.12, 1.35]], "#f3e6cc", "ink"]);
    out.push(
      [[[-3.7, 3.6], [3.8, 3.4], [3.6, 5.1], [-3.5, 5.2]], SHU],
      inked(stroke(-3.4, 4.6, 0, 6.8, 0.3, -0.05, SHU_D)),
      [[[-1.7, 9.2], [-0.4, 9.2], [1.6, 5.2], [0.4, 5.1]], "#f7ecd6", "ink"],
      [[[1.8, 9.2], [0.7, 9.2], [0.2, 7.4], [0.9, 6.2]], "#e2d2b4", "ink"],
      // the near sleeve, and the brush it carries
      [[[1.4, 8.6], [5.4, 6.4], [6.8, 4], [5.2, 2.6], [3.6, 4], [0.8, 6]], light],
      [[[6.8, 4], [5.2, 2.6], [4.9, 3.2], [6.4, 4.6]], "#f3e6cc", "ink"],
      [ellipsePts(6.5, 3.4, 0.75, 0.7, 8), "#f0c795"],
      inked(stroke(5.6, 0.9, 1.25, 9.4, 0.55, 0, "#9a6a3c", true)),
      [[[8.2, 9.6], [9, 9.3], [9.3, 10.6], [8.9, 12.2], [8.2, 10.8]], SUMI, "ink"],
      // the lantern: its paper, the shade round its sides, hoops, caps and the hook it hung from
      [[[-2.5, 9.6], [2.5, 9.6], [4.5, 11.4], [4.9, 13.4], [4.5, 15.4], [2.5, 17.2], [-2.5, 17.2], [-4.5, 15.4], [-4.9, 13.4], [-4.5, 11.4]], side, how],
      [[[-2.5, 9.6], [-1.6, 9.6], [-3.6, 11.6], [-4, 13.4], [-3.6, 15.2], [-1.6, 17.2], [-2.5, 17.2], [-4.5, 15.4], [-4.9, 13.4], [-4.5, 11.4]], rim, how || "ink"],
      [ellipsePts(0.8, 13.4, 3.4, 3.3, 14), paper, how || "ink"],
    );
    for (const [y, w] of [[10.9, 4], [12.2, 4.7], [14.7, 4.7], [16, 4]]) out.push([[[-w, y - 0.09], [0, y - 0.24], [w, y - 0.09], [w, y + 0.06], [0, y - 0.06], [-w, y + 0.06]], rib, "ink"]);
    out.push(
      [[[-2.9, 9], [2.9, 9], [2.6, 10], [-2.6, 10]], SUMI],
      [[[-2.7, 16.9], [2.7, 16.9], [3, 17.9], [-3, 17.9]], SUMI],
      inked(stroke(-1.4, 17.8, 1.2, 2, 0.4, 0.9, "#5b4433")), inked(stroke(1.4, 17.8, 1.94, 2, 0.4, -0.9, "#5b4433")),
    );
    // its face, in ink on the paper
    if (dark) out.push(inked(brushLine([[-0.9, 13.4], [-0.3, 13.1], [0.3, 13.4]], 0.35, SUMI)), inked(brushLine([[1.8, 13.4], [2.4, 13.1], [3, 13.4]], 0.35, SUMI)));
    else out.push(
      [ellipsePts(-0.3, 13.5, 0.55, 0.82, 10), "#33202a", "ink"], [ellipsePts(2.4, 13.5, 0.55, 0.82, 10), "#33202a", "ink"],
      [ellipsePts(-0.1, 13.85, 0.17, 0.2, 6), "#fffaf0", "ink"], [ellipsePts(2.6, 13.85, 0.17, 0.2, 6), "#fffaf0", "ink"],
      [ellipsePts(-1.5, 12.5, 0.6, 0.36, 8), "#f08a52", "ink"], [ellipsePts(3.5, 12.5, 0.5, 0.36, 8), "#f08a52", "ink"],
      inked(brushLine([[0.4, 12.4], [1.05, 12], [1.7, 12.4]], 0.32, "#33202a")),
    );
    return out;
  },
  // a hanging paper lantern
  lantern() {
    const out = [
      [[[-2.2, 0], [2.2, 0], [3.7, 1.8], [4, 3.6], [3.7, 5.4], [2.2, 7.2], [-2.2, 7.2], [-3.7, 5.4], [-4, 3.6], [-3.7, 1.8]], "#f8b456", "lamp"],
      [ellipsePts(0.3, 3.6, 2.7, 3.1, 12), "#ffe9b4", "lamp"],
    ];
    for (const [y, w] of [[1.4, 3.4], [2.8, 3.9], [4.4, 3.9], [5.8, 3.4]]) out.push([[[-w, y - 0.06], [0, y - 0.2], [w, y - 0.06], [w, y + 0.08], [0, y - 0.04], [-w, y + 0.08]], "#c9762f", "ink"]);
    for (let i = 0; i < 5; i++) out.push(inked(stroke(0, 3.6, Math.PI / 2 + (i / 5) * Math.PI * 2, 1.5, 1, 0, SHU)));
    out.push([[[-2.3, -0.7], [2.3, -0.7], [2.1, 0.3], [-2.1, 0.3]], SUMI], [[[-2.1, 6.9], [2.1, 6.9], [2.3, 7.9], [-2.3, 7.9]], SUMI]);
    out.push([[[-0.25, -0.7], [0.25, -0.7], [0.6, -3.2], [-0.6, -3.2]], SHU]);
    return out;
  },
  heron({ ink = false } = {}) {
    const a = ink ? "#3f3260" : "#fbf6ea", b = ink ? "#2a2042" : "#dfd3bc", c = ink ? "#58477f" : "#ffffff",
      tip = ink ? "#17102a" : "#6d7690", leg = ink ? "#8a7446" : "#d9a24a", plate = ink ? "#7d2a2a" : "#c8503c", cord = ink ? "#c9a24e" : "#f3dfae";
    const out = [];
    // long legs with a knee and three toes each
    for (const [x, d] of [[-1.6, -0.3], [2, 0.3]]) {
      out.push(stroke(x, 14, -1.62 + d * 0.3, 7.4, 1.05, 0, shadeHex(leg, 0.85), true), stroke(x + d * 0.4, 7, -1.5, 6.8, 0.8, 0, leg, true), [ellipsePts(x + d * 0.4, 7, 0.72, 0.8, 8), shadeHex(leg, 0.8), "ink"]);
      for (const t of [-0.25, -0.02, 0.3]) out.push(inked(stroke(x + 0.7, 0.5, t, 2.8, 0.6, -0.2, leg)));
      out.push(inked(stroke(x + 0.5, 0.5, Math.PI, 1.6, 0.5, 0.2, leg)));
      out.push([[[x - 0.85, 12.6], [x + 0.85, 12.6], [x + 0.7, 9], [x - 0.7, 9]], plate], [[[x - 0.8, 11.6], [x + 0.8, 11.6], [x + 0.78, 11.2], [x - 0.78, 11.2]], cord, "ink"], [[[x - 0.76, 10.3], [x + 0.76, 10.3], [x + 0.74, 9.9], [x - 0.74, 9.9]], cord, "ink"]);
    }
    // the tail, then the body, then the folded wing over both
    for (let i = 0; i < 6; i++) out.push(...quill(-5 + i * 0.4, 15.4 - i * 0.5, Math.PI + 0.42 - i * 0.12, 11 - i * 0.5, 0.95, i % 2 ? b : a, tip));
    out.push([[[-8, 14.6], [-5, 19.4], [1, 22.4], [6, 21.6], [7.4, 17.6], [4.6, 13.6], [0, 12], [-5, 12.4]], a]);
    for (let i = 0; i < 7; i++) out.push(...quill(2.6 - i * 0.75, 20.4 - i * 0.32, Math.PI + 0.62 - i * 0.03, 13.4 - i * 0.7, 1, i % 2 ? c : b, tip));
    for (let i = 0; i < 6; i++) out.push(...quill(4 - i * 1.15, 21 - i * 0.35, Math.PI + 0.75, 4.6, 0.95, i % 2 ? a : c, shadeHex(b, 0.9)));
    // the neck in two bends, the plumes hanging at its foot
    out.push([[[2, 20], [6.8, 19.4], [6.2, 23], [4.9, 26], [5.6, 28.4], [8.6, 31.4], [8.8, 34.4], [6.2, 35], [3.4, 31.6], [1.6, 28], [1.7, 24]], c]);
    out.push([[[5.2, 20], [6.8, 19.4], [6.2, 23], [4.9, 26], [5.6, 28.4], [8.6, 31.4], [7.6, 31.6], [4.6, 29], [3.8, 26]], b, "ink"]);
    for (let i = 0; i < 5; i++) out.push(inked(stroke(5.6 - i * 0.7, 21.4, -1.3 - i * 0.12, 6.4 - i * 0.5, 0.75, -0.15, i % 2 ? c : a)));
    // the breastplate and a shoulder guard, laced
    out.push(...laced([[[2.4, 21.4], [6.6, 20.8]], [[2.2, 19.4], [7.2, 19]], [[2, 17.4], [7, 17.2]], [[2, 15.6], [6, 15.4]]], plate, cord));
    out.push(...laced([[[-2.4, 21.8], [2, 22.8]], [[-3, 20], [1.8, 20.8]], [[-3.4, 18.4], [1.4, 19]]], shadeHex(plate, 0.82), cord));
    // the head: cheek, long bill, the plume behind, the helmet
    out.push(stroke(6.6, 35.6, 2.72, 12, 1, 0.5, ink ? "#7a5cc0" : "#d9503f"), stroke(6.4, 35, 2.95, 9.4, 0.8, 0.55, ink ? "#4e3a86" : "#a33a2f"));
    out.push([[[5.2, 32.6], [9.6, 32], [10.8, 33.6], [10.2, 35.6], [6.2, 36.4], [5, 34.6]], a]);
    out.push([[[10.3, 33], [21.6, 31.4], [10.4, 34.8]], ink ? "#ffc94d" : "#e9a13b"], [[[9.8, 32.2], [21.6, 31.4], [10.3, 33.2]], ink ? "#b9822c" : "#bd7424", "ink"]);
    out.push(inked(brushLine([[7.2, 34.9], [8.6, 34.9], [10.2, 34.2]], 0.7, tip)), [ellipsePts(8.6, 34.1, 0.72, 0.68, 9), ink ? "#ffd25e" : "#fffaf0", "ink"], [ellipsePts(8.75, 34.1, 0.4, 0.42, 7), "#2b1b26", "ink"]);
    out.push(...helmet(7, 35.6, 0.86, ink ? "#8e2f2c" : "#e9dfcc", ink ? "#e9dcc0" : KIN));
    if (ink) out.push(...drip(-7, 13, 3.4, "#1d1433"), ...drip(-3.6, 12.4, 5.6, "#1d1433"), ...drip(3.8, 14, 2.6, "#1d1433"), ...drip(-12.4, 12.6, 2.4, "#1d1433"));
    return out;
  },
  owl({ ink = false } = {}) {
    const a = ink ? "#435689" : "#f4f7fc", b = ink ? "#2a385c" : "#cfdcec", c = ink ? "#6a83bb" : "#ffffff",
      tip = ink ? "#151d38" : "#8a9cbc", plate = ink ? "#7d2a2a" : "#3f5d92", cord = ink ? "#c9a24e" : "#f0e2b8";
    const out = [];
    for (const s of [-1, 1]) {
      const m = (list) => list.map(([p, col, how]) => [p.map(([x, y]) => [x * s, y]), col, how]);
      // the long feathers of the wing, spread like fingers, and two rows of short ones over their roots
      for (let i = 7; i >= 0; i--) out.push(...m(quill(6 + (7 - i) * 0.9, 12.6 + (7 - i) * 0.5, 0.62 - i * 0.2, 17.5 - i * 1.25, 1.35, i % 2 ? a : b, tip)));
      out.push(...m([[[[3.6, 7.6], [4.6, 15.4], [9, 17.4], [15.6, 18.6], [14.4, 15.4], [10.4, 11], [6.6, 7.4]], a]]));
      for (let i = 0; i < 6; i++) out.push(...m(quill(5.4 + i * 1.5, 11 + i * 1.05, 0.05 - (5 - i) * 0.17, 6, 1.05, i % 2 ? c : b, shadeHex(b, 0.86))));
      for (let i = 0; i < 5; i++) out.push(...m(quill(5 + i * 1.7, 14 + i * 0.75, -0.12 - (4 - i) * 0.12, 4.6, 0.95, i % 2 ? a : c, shadeHex(b, 0.92))));
      // feathered legs, talons
      out.push(...m([[[[1.4, 3], [4.4, 3.4], [3.8, 0], [1.8, 0]], b]]));
      for (const t of [-1.9, -1.5, -1.1]) out.push(...m([inked(stroke(2.8, 0.4, t, 2.6, 0.7, 0.2, ink ? "#c9a24e" : "#e3a63c"))]));
    }
    for (let i = 0; i < 5; i++) out.push(...quill((i - 2) * 1.3, 4, -Math.PI / 2 + (i - 2) * 0.12, 6.4 - Math.abs(i - 2) * 0.5, 0.95, i % 2 ? a : b, tip));
    out.push([[[-5.6, 3.6], [0, 1.4], [5.6, 3.6], [7, 9], [6, 14.6], [3.4, 17.4], [-3.4, 17.4], [-6, 14.6], [-7, 9]], a]);
    // the breast: rows of small feathers, laid like tiles
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 6 - (row % 2); i++) {
        const x = -4.4 + (row % 2) * 0.85 + i * 1.75, y = 9 - row * 1.75;
        if (Math.abs(x) < 5.4 - row * 0.5) out.push([[[x - 0.85, y + 1.5], [x + 0.85, y + 1.5], [x + 0.7, y + 0.4], [x, y - 0.5], [x - 0.7, y + 0.4]], (row + i) % 2 ? c : b, "ink"], inked(stroke(x, y + 1, -Math.PI / 2, 1.2, 0.28, 0, tip)));
      }
    out.push(...laced([[[-5.4, 13.4], [5.4, 13.4]], [[-5.8, 11.6], [5.8, 11.6]], [[-5, 9.8], [5, 9.8]]], plate, cord));
    out.push([[[-1.6, 11.8], [-0.4, 10.4], [1.2, 10.6], [2, 12.2], [0.6, 11.2], [-0.6, 11.4]], cord, "ink"]);
    // the face: a ring of fine feathers round each eye, the bill, the ears
    for (const s of [-1, 1]) {
      out.push(...[0, 1, 2].map((i) => inked(stroke(s * (3.4 + i * 0.6), 17 - i * 0.4, Math.PI / 2 - s * (0.16 + i * 0.22), 6.4 - i * 1.2, 1.2, -s * 0.2, i % 2 ? c : b))));
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * Math.PI * 2;
        out.push(inked(stroke(s * 2.5 + Math.cos(t) * 1.6, 15 + Math.sin(t) * 1.6, t, 1.9, 0.95, 0, i % 2 ? c : b)));
      }
      out.push([ellipsePts(s * 2.5, 15, 1.95, 1.95, 14), ink ? "#ffdf8a" : "#fff3cf"], [ellipsePts(s * 2.4, 15, 1.15, 1.2, 12), "#2b1b26", "ink"], [ellipsePts(s * 2.4 + 0.4, 15.5, 0.34, 0.34, 7), "#ffffff", "ink"]);
      out.push(inked(brushLine([[s * 0.7, 16.1], [s * 2.4, 17.3], [s * 4.6, 17.7]], 0.9, tip)));
    }
    out.push([[[-0.95, 14.2], [0.95, 14.2], [0.5, 12.2], [0, 11.6], [-0.5, 12.2]], "#e9a13b"], [[[0.1, 14.2], [0.95, 14.2], [0.5, 12.2], [0, 11.6]], "#b9742a", "ink"]);
    out.push(...helmet(0, 17.8, 1.35, ink ? "#8e2f2c" : "#e9dfcc", ink ? "#e9dcc0" : KIN, false));
    if (ink) for (const [x, y, l] of [[-15, 9.5, 3], [-10, 7, 4.6], [9, 6.6, 3.4], [14, 9, 4.8], [-3.6, 2.6, 2.6]]) out.push(...drip(x, y, l, "#121a35"));
    return out;
  },
  // the Hush: spilled ink that has got up, more in it than there should be
  // (`calm`: once it has been read to: round, its arms drawn in, its eyes shut, and lines of writing in it)
  hush({ eyes = true, calm = false } = {}) {
    if (calm) return calmed();
    const q = rng(9), out = [];
    const hump = (u) => Math.sin(u * Math.PI) ** 0.75;
    const body = (k, c, up) => {
      const pts = [[-35 * k, 0]];
      for (let i = 0; i <= 60; i++) {
        const u = i / 60;
        pts.push([(-34 + u * 68) * k, up + 1 + hump(u) * 16 * k + (Math.sin(i * 0.9) + Math.sin(i * 0.37 + 1) * 1.6) * k * hump(u)]);
      }
      pts.push([35 * k, 0]);
      return [pts, c];
    };
    // a few long arms of ink thrown up out of it, curling over, no two alike, and short licks between them
    for (const [x, y, a, l, w, curl] of [[-17, 9, 2.3, 17, 7, -1.5], [-7, 15, 1.75, 15, 6.4, 1], [4, 16, 1.35, 18, 7, 0.9], [15, 12, 1, 14, 6, -1.3], [23, 6, 0.6, 14, 6, 1.1], [-25, 5, 2.7, 13, 6, 1.1]])
      out.push(stroke(x, y, a, l, w, curl, "#2b2140"));
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.7) / 9.5;
      out.push(stroke(-32 + u * 64, hump(u) * 13, Math.PI / 2 - (u - 0.5) * 1.6, 5 + q() * 6, 4, (q() - 0.5) * 2.4, "#382b55"));
    }
    out.push(body(1, "#2b2140", 0));
    // light on the wet ink, and the deeper dark inside it
    for (let i = 0; i < 7; i++) {
      const u = 0.12 + i * 0.11, n = 0.09 + q() * 0.05;
      out.push(inked(brushLine([0, 1, 2, 3, 4].map((k) => [-34 + (u + (k / 4) * n) * 68, hump(u + (k / 4) * n) * 16 - 1.4 - (i % 3) * 1.5]), 0.8, i % 2 ? "#5b4a86" : "#46376a")));
    }
    out.push([body(0.72, "", -1.5)[0], "#191129", "ink"]);
    for (const [x, y, d] of [[-20, 5.4, -1], [20, 5.4, 1]]) {
      // two hands reaching out over the ground
      for (let i = 0; i < 4; i++) out.push(inked(stroke(x + d * 2, y, (d > 0 ? 0 : Math.PI) + d * (0.55 - i * 0.42), 8.5 - Math.abs(i - 1.5), 1.7, -d * 0.7, "#191129")));
      out.push([ellipsePts(x + d * 1.4, y, 3, 2.4, 12), "#191129", "ink"]);
    }
    for (let i = 0; i < 12; i++) out.push(inked([ellipsePts(-31 + q() * 62, 20 + q() * 12, 0.3 + q() * 0.6, 0.35 + q() * 0.7, 8), "#2b2140"]));
    if (eyes) for (const s of [-1, 1]) out.push(
      [[[s * 1.4, 9.3], [s * 3, 12.2], [s * 5.4, 12.6], [s * 6.9, 10.4], [s * 5.2, 7.6], [s * 2.6, 7.3]], "#f3e8ff", "ink"],
      [ellipsePts(s * 3.9 + 0.4, 9.7, 1, 1.5, 10), "#6b3fc0", "ink"], [ellipsePts(s * 3.9 + 0.4, 9.7, 0.5, 1.1, 8), "#160f26", "ink"],
      inked(brushLine([[s * 1, 11.2], [s * 3.4, 13.4], [s * 7.4, 13.2]], 0.9, "#0f0a1c")));
    return out;
  },
  // Master Moth: wings painted with eyes, a grey ruff, the wide straw hat of a travelling teacher
  moth() {
    const out = [];
    for (const s of [-1, 1]) {
      const m = (p) => p.map(([x, y]) => [x * s, y]), k = s < 0 ? 0.92 : 1.04, t = (c) => shadeHex(c, k);
      out.push([m([[2.6, 6.8], [9.4, 5.4], [10.2, 2.6], [8.4, -0.4], [6.6, 0.6], [5.6, -0.6], [3, 2]]), t("#bfa679")]);
      out.push([m([[4, 4.6], [8.6, 4], [8.8, 2.4], [5, 2]]), t("#8d7655"), "ink"]);
      out.push([m([[0, 8], [4, 5], [9, 6.2], [12.8, 8], [14, 11.4], [13.4, 15], [9.4, 17.6], [4.6, 13.4]]), t("#d8c295")]);
      out.push([m([[12.8, 8], [14, 11.4], [13.4, 15], [9.4, 17.6], [8.8, 16.8], [12, 14.4], [12.6, 11.4], [11.4, 8.6]]), t("#8d7655"), "ink"]);
      for (let i = 0; i < 6; i++) out.push(inked(stroke(s * 2.4, 8.4, s > 0 ? 0.02 + i * 0.16 : Math.PI - 0.02 - i * 0.16, 9.6, 0.3, 0, "#a58c62")));
      for (const [r, c] of [[2.3, "#5b4a3c"], [1.7, "#e9c46a"], [1.05, "#3b2c34"]]) out.push([ellipsePts(s * 8.7, 12, r, r * 1.08, 14), c, "ink"]);
      out.push([ellipsePts(s * 8.7 + 0.35, 12.5, 0.34, 0.34, 6), "#fffaf0", "ink"]);
      out.push(inked(stroke(s * 1, 15, Math.PI / 2 - s * 0.5, 5.4, 0.5, -s * 0.5, "#7d6a58")));
      for (let i = 1; i < 5; i++) out.push(inked(stroke(s * (1.4 + i * 0.55), 15.4 + i * 0.75, s > 0 ? 0.1 : Math.PI - 0.1, 1.2, 0.26, 0, "#7d6a58")));
    }
    out.push([[[-2, 0.6], [0, -0.6], [2, 0.6], [2.8, 8], [1.6, 11], [-1.6, 11], [-2.8, 8]], "#8a765f"]);
    for (let i = 0; i < 4; i++) out.push(inked(brushLine([[-2.3, 6 - i * 1.5], [0, 5.4 - i * 1.5], [2.3, 6 - i * 1.5]], 0.5, "#6a5846")));
    for (let i = 0; i < 9; i++) out.push(stroke((i - 4) * 0.55, 10.4, -Math.PI / 2 + (i - 4) * 0.2, 3.4, 1.3, 0, i % 2 ? "#f3e8d2" : "#e2d3b6"));
    out.push([ellipsePts(0, 12.6, 2.8, 2.6, 14), "#a18c72"]);
    for (const x of [-1.25, 1.35]) out.push([ellipsePts(x, 12.8, 1.25, 1.25, 12), "#fdf6e4", "ink"], [ellipsePts(x + 0.12, 12.7, 0.6, 0.62, 8), "#2b1b26", "ink"], [ellipsePts(x + 0.32, 12.95, 0.2, 0.2, 6), "#ffffff", "ink"]);
    out.push(inked(stroke(-0.5, 11.2, -2, 2.4, 0.5, -0.4, "#f7efdc")), inked(stroke(0.5, 11.2, -1.14, 2.4, 0.5, 0.4, "#f7efdc")));
    out.push([[[-7.2, 13.9], [0, 13.3], [7.2, 13.9], [3.2, 16.5], [0, 18.6], [-3.2, 16.5]], "#d9b878"], [[[0.6, 13.4], [7.2, 13.9], [3.2, 16.5], [0, 18.6]], "#bd9a5c", "ink"]);
    for (const x of [-5, -2.6, 0, 2.6, 5]) out.push(inked(brushLine([[x, 13.9], [x * 0.5, 16], [0, 18.3]], 0.24, "#8d6c38")));
    out.push([[[-5.4, 14.9], [0, 14.3], [5.4, 14.9], [4.9, 15.4], [0, 14.9], [-4.9, 15.4]], SHU, "ink"]);
    return out;
  },
};

/** The Hush after its last page. */
// prettier-ignore
function calmed() {
  const out = [];
  const hump = (k, up) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = Math.PI * (1 - i / 40), y = Math.sin(a);
      pts.push([(Math.cos(a) * 15.5 * (1 + 0.1 * y) + Math.sign(Math.cos(a)) * 5 * (1 - y) ** 6) * k, up + (y ** 0.9 * 25 + Math.sin(i * 0.9) * 0.35) * k]);
    }
    return pts;
  };
  out.push(stroke(-3, 23, 1.9, 7, 5, 0.9, "#2b2140"), stroke(5, 23, 1.2, 5.5, 4, -0.9, "#382b55"));
  out.push([hump(1, 0), "#2b2140"], [hump(0.8, 0), "#191129", "ink"]);
  out.push(inked(brushLine([[-13, 10], [-11.6, 16], [-8, 20.6]], 1.2, "#5b4a86")));
  for (let i = 0; i < 9; i++) {
    const y = 3 + Math.floor(i / 3) * 2.7, x = -7.4 + (i % 3) * 5.4;
    for (let k = 0; k < 3; k++) out.push([[[x + k * 1.5, y], [x + 1 + k * 1.5, y + 0.2], [x + 1 + k * 1.5, y + 0.8], [x + k * 1.5, y + 0.6]], "#ffd98a", "ink"]);
  }
  for (const s of [-1, 1]) out.push(inked(brushLine([[s * 4.4 - 2.4 + 1, 14.4], [s * 4.4 + 1, 16.4], [s * 4.4 + 2.4 + 1, 14.4]], 1.1, "#f3e8ff")));
  // a hand held out
  out.push(stroke(12, 9, -0.05, 15, 5, 0.25, "#382b55"));
  return out;
}
