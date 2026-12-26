// The shapes the whole book shares, cut the way an old Japanese print would cut them: tiled roofs with lifted eaves,
// torii, round paper lanterns, crests and Kit's own mark. Each hands its pieces to `add(points, colour, depth)`, so
// the same roof goes on a castle in the hills (a Cut), on a sign by the path (a Snip) and into a picture in the menus.
import { ellipsePts, rectPts } from "./paper.js";

const TAU = Math.PI * 2;
export const SHU = "#c8402f", // vermilion
  SHU_D = "#96281f",
  SUMI = "#2b2430", // ink black
  AI = "#33456f", // indigo
  KIN = "#d9a53a", // gold leaf
  WASHI = "#f7ecd6",
  SNOW = "#f6f9fd";

/** What grows on each page: the kinds of trees along the path and on the hills. */
const FLORA = {
  "1-1": ["cherry", "cherry", "matsu"],
  "1-2": ["bamboo", "bamboo", "leaf"],
  "1-3": ["matsu", "rust", "bare"],
  "1-4": ["willow", "willow", "matsu"],
  "1-5": ["maple", "maple", "gold"],
  "1-6": ["cherry", "matsu"],
  "1-B": ["cherry", "matsu"],
  "3-1": ["cherry", "matsu", "maple"], // (something from everywhere)
  // (on the ridge everything is pine and bamboo under snow, but for the plums along the brook)
  "2-2": ["plum", "matsu"],
};
export const floraOf = (id) => FLORA[id] || FLORA["1-1"];
/** The leaves of each kind, from the shade to the light. */
export const LEAVES = {
  cherry: ["#f0aabf", "#f6bccb", "#ea9ab2", "#f9cdd8"],
  maple: ["#c23f2b", "#d65a31", "#b13327", "#e07b38"],
  gold: ["#d99a34", "#e2ad45", "#c9852c", "#ecc063"],
  rust: ["#a8633a", "#b97845", "#96532f", "#c58c52"],
  bare: ["#8a7458", "#9c8464", "#79654c", "#a8906c"],
  leaf: ["#5f9148", "#6fa354", "#4f8040", "#7aa95a"],
  willow: ["#7fae52", "#93bf62", "#6c9c48", "#a6cc74"],
  plum: ["#d8486a", "#ea7f98", "#f3a9bb", "#fbd3dc"],
  bamboo: ["#6f9a4a", "#83ad58", "#5b8540", "#98bd6a"],
  matsu: ["#3f6b4c", "#4b7a57", "#356041", "#5a8a62"],
};

const mirror = (pts) => [...pts, ...pts.map(([x, y]) => [-x, y]).reverse()];
const at = (pts, cx, y) => pts.map(([a, b]) => [cx + a, y + b]);

/**
 * A tiled roof on the wall top at height y, `w` from its middle to the tip of an eave and `h` high. Its eaves sweep up
 * at the ends. `top`: how much of its width the ridge keeps (0 for a pointed roof).
 */
export function roof(add, cx, y, w, h, { color = AI, z = 0, snow = false, top = 0.5, ribs = 4, gold = false } = {}) {
  const lift = Math.min(h * 0.34, w * 0.2),
    t = Math.max(0.05, w * top);
  const side = [
    [w * 0.72, 0],
    [w * 0.92, lift * 0.34],
    [w, lift],
    [w * 0.84, lift * 0.86],
    [t + (w - t) * 0.42, h * 0.5],
    [t + (w - t) * 0.12, h * 0.84],
    [t, h],
  ];
  add(at(mirror(side), cx, y), color, z);
  // the half turned from the light
  add(at([[0, 0], ...side, [0, h]], cx, y), shadeHex(color, 0.82), z + 0.002);
  // the rows of round tiles, running down to the eave
  for (let i = -ribs; i <= ribs; i++) {
    const u = i / (ribs + 0.6);
    add(
      at(
        [
          [u * t - 0.02 * w, h],
          [u * t + 0.02 * w, h],
          [u * w * 0.8 + 0.022 * w, h * 0.13],
          [u * w * 0.8 - 0.022 * w, h * 0.13],
        ],
        cx,
        y,
      ),
      shadeHex(color, i > 0 ? 0.68 : 1.24),
      z + 0.004,
    );
  }
  if (snow)
    add(
      at(
        mirror([
          [w * 0.6, h * 0.24],
          [w * 0.74, h * 0.2],
          [w * 0.98, lift * 1.05],
          [w * 0.84, lift * 1.1],
          [t + (w - t) * 0.42, h * 0.62],
          [t, h * 1.12],
        ]),
        cx,
        y,
      ),
      SNOW,
      z + 0.006,
    );
  // the pale line of the eave, and the ridge with its end tiles
  add(
    at(
      mirror([
        [w * 0.72, -0.05 * h],
        [w * 0.93, lift * 0.28],
        [w * 1.02, lift],
        [w * 0.9, lift * 0.46],
        [w * 0.7, h * 0.07],
      ]),
      cx,
      y,
    ),
    snow ? "#dfe8f4" : WASHI,
    z + 0.007,
  );
  if (top > 0.08) {
    add(rectPts(cx - t * 1.08, y + h * 0.94, t * 2.16, h * 0.14), snow ? SNOW : shadeHex(color, 0.6), z + 0.008);
    for (const f of [-1, 1])
      add(
        [
          [cx + f * t * 0.92, y + h * 0.94],
          [cx + f * t * 1.2, y + h * 0.94],
          [cx + f * t * 1.24, y + h * 1.36],
          [cx + f * t * 1.02, y + h * 1.14],
        ],
        gold ? KIN : shadeHex(color, 0.6),
        z + 0.009,
      );
  }
}

/** A torii, `w` between its posts' middles and `h` to the top of its lintel. `rope`: a straw rope with paper folds. */
export function torii(add, cx, y, w, h, { z = 0, snow = false, color = SHU, rope = true, deep = 0 } = {}) {
  const dark = shadeHex(color, 0.74),
    p = w * 0.075,
    X = w / 2;
  for (const f of [-1, 1]) {
    // the posts lean in a little, on black feet
    const post = [
      [cx + f * X * 1.08 - p, y - deep],
      [cx + f * X * 1.08 + p, y - deep],
      [cx + f * X + p * 0.86, y + h * 0.9],
      [cx + f * X - p * 0.86, y + h * 0.9],
    ];
    add(post, color, z);
    add(
      [[(post[0][0] + post[1][0]) / 2 + p * 0.25, y - deep], post[1], post[2], [post[2][0] - p * 0.6, post[2][1]]],
      dark,
      z + 0.002,
    );
    add(
      [
        [cx + f * X * 1.08 - p * 1.25, y - deep],
        [cx + f * X * 1.08 + p * 1.25, y - deep],
        [cx + f * X * 1.07 + p * 1.15, y + h * 0.1],
        [cx + f * X * 1.07 - p * 1.15, y + h * 0.1],
      ],
      SUMI,
      z + 0.004,
    );
  }
  add(rectPts(cx - X * 1.24, y + h * 0.68, X * 2.48, h * 0.075), color, z + 0.006);
  add(rectPts(cx - X * 1.24, y + h * 0.68, X * 2.48, h * 0.022), dark, z + 0.007);
  add(rectPts(cx - p * 0.7, y + h * 0.75, p * 1.4, h * 0.12), dark, z + 0.005);
  // the two lintels, bowed up at their ends, the upper one black
  const bow = (k, y0, y1, up) =>
    mirror([
      [0, y0],
      [X * k * 0.6, y0 + up * 0.25],
      [X * k, y0 + up],
      [X * k * 1.03, y1 + up],
      [X * k * 0.6, y1 + up * 0.25],
      [0, y1],
    ]);
  add(at(bow(1.36, h * 0.85, h * 0.92, h * 0.035), cx, y), color, z + 0.008);
  add(at(bow(1.48, h * 0.915, h * 0.98, h * 0.045), cx, y), SUMI, z + 0.009);
  if (snow) add(at(bow(1.46, h * 0.975, h * 1.02, h * 0.045), cx, y), SNOW, z + 0.01);
  if (!rope) return;
  const n = 8;
  for (let i = 0; i < n; i++) {
    const q = (t) => [cx - X * 0.98 + t * X * 1.96, y + h * (0.655 - Math.sin(t * Math.PI) * 0.09)];
    const [ax, ay] = q(i / n),
      [bx, by] = q((i + 1) / n),
      r = h * 0.017;
    add(
      [
        [ax, ay - r],
        [bx, by - r],
        [bx, by + r],
        [ax, ay + r],
      ],
      i % 2 ? "#d9bd80" : "#c6a462",
      z + 0.011,
    );
    if (i % 2) shide(add, ax, ay - r, h * 0.12, z + 0.012);
  }
}
/** A strip of white paper folded in a zigzag, as it hangs from a shrine's rope. */
export function shide(add, x, y, h, z = 0) {
  const w = h * 0.3,
    s = h / 3;
  for (let i = 0; i < 3; i++) {
    const o = (i % 2 ? 0.45 : 0) * w;
    add(
      [
        [x + o - w / 2, y - i * s],
        [x + o + w / 2, y - i * s + s * 0.14],
        [x + o + w / 2, y - (i + 1) * s + s * 0.14],
        [x + o - w / 2, y - (i + 1) * s],
      ],
      i % 2 ? "#e4dccb" : "#fffdf6",
      z + i * 0.0006,
    );
  }
}

/** The outline of a round paper lantern standing from y0 to y1, `w` from its middle to its side. */
export function chochinPts(cx, y0, y1, w) {
  const pts = [],
    n = 7,
    my = (y0 + y1) / 2,
    hh = (y1 - y0) / 2;
  for (const f of [1, -1])
    for (let i = 0; i <= n; i++) {
      const v = f * (-1 + (i / n) * 2);
      pts.push([cx + f * w * (0.62 + 0.38 * Math.sqrt(Math.max(0, 1 - v * v * 0.94))), my + v * hh]);
    }
  return pts;
}
/** What goes over a lantern's lit body: its bamboo hoops, black caps, tassel and a crest. */
export function chochin(add, cx, y0, y1, w, z, { mon = SHU, tassel = true } = {}) {
  const h = y1 - y0,
    my = (y0 + y1) / 2;
  for (let i = 1; i < 6; i++) {
    const v = -1 + (i / 6) * 2,
      ww = w * (0.62 + 0.38 * Math.sqrt(1 - v * v * 0.94));
    add(rectPts(cx - ww, my + (v * h) / 2 - h * 0.009, ww * 2, h * 0.018), "#9a5a3a", z);
  }
  if (mon) crest(add, cx, my, w * 0.42, mon, z + 0.002);
  for (const [y, k] of [
    [y0 - h * 0.05, 0.66],
    [y1 - h * 0.04, 0.66],
  ])
    add(rectPts(cx - w * k, y, w * k * 2, h * 0.1), SUMI, z + 0.004);
  if (tassel) {
    add(rectPts(cx - w * 0.04, y0 - h * 0.24, w * 0.08, h * 0.2), SHU, z + 0.003);
    add(
      [
        [cx - w * 0.13, y0 - h * 0.38],
        [cx + w * 0.13, y0 - h * 0.38],
        [cx + w * 0.07, y0 - h * 0.18],
        [cx - w * 0.07, y0 - h * 0.18],
      ],
      SHU,
      z + 0.005,
    );
  }
}

/** Kit's crest: a five-petalled blossom with a spark cut out of its heart. */
export function crest(add, cx, cy, r, color, z = 0, heart = WASHI) {
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 2 + (i / 5) * TAU,
      c = Math.cos(a),
      s = Math.sin(a);
    const P = (u, v) => [cx + (c * u - s * v) * r, cy + (s * u + c * v) * r];
    add(
      [P(0.08, 0), P(0.42, -0.36), P(0.86, -0.3), P(1, -0.1), P(0.9, 0), P(1, 0.1), P(0.86, 0.3), P(0.42, 0.36)],
      color,
      z,
    );
  }
  add(ellipsePts(cx, cy, r * 0.2, r * 0.2, 8), heart, z + 0.001);
}

/** A colour, darker or lighter by `k` (kept here so the menus' pictures need nothing of the engine). */
export function shadeHex(hex, k) {
  return (
    "#" +
    [1, 3, 5]
      .map((i) =>
        Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
