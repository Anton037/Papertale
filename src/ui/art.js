// Cut-paper pictures for the storybook's own pages: the story cards, the lost pages and the picture of every page in
// the book. Each is a small layered scene in SVG, built from the same sights the page itself has (landmarks.js) and a
// cast of folded figures. Nothing is loaded: a picture is a few kilobytes of polygons.
import { buildSight } from "../render/landmarks.js";
import { ellipsePts, rectPts, rng } from "../render/paper.js";
import { LEAVES, SHU, SHU_D, SUMI, shadeHex } from "../render/motifs.js";
import { lobes } from "../render/snip.js";
import { FIGURES, brushLine, stroke } from "./figures.js";

const W = 200,
  H = 130;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) =>
  "#" +
  c
    .map((v) =>
      Math.max(0, Math.min(255, Math.round(v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
/** A colour as it looks in a scene's light, through some of its air. */
const lit = (h, light, mist, haze) => {
  const c = rgb(h),
    l = rgb(light),
    m = rgb(mist);
  return hex(c.map((v, i) => ((v * l[i]) / 255) * (1 - haze) + m[i] * haze));
};
const f1 = (v) => +v.toFixed(1);
const poly = (pts, fill, extra = "") =>
  `<path d="M${pts.map(([x, y]) => `${f1(x)} ${f1(H - y)}`).join("L")}Z" fill="${fill}"${extra}/>`;

/** An outline gone over by hand: every corner up to `d` off its place. */
const rough = (pts, d, r) => pts.map(([x, y]) => [x + (r() - 0.5) * 2 * d, y + (r() - 0.5) * 2 * d]);
/** A bar of mist about (x, y): one stroke of a dry brush, its ends run out into hairs. */
const bar = (x, y, w, h, r) => {
  const end = (f) =>
    Array.from({ length: 7 }, (_, i) => [
      x + f * (w / 2 - (i % 2 ? r() * 9 : 0) - Math.abs(i - 3) * 0.7),
      y + f * (h / 2 - (h * i) / 6),
    ]);
  return [...end(1), ...end(-1)];
};

const area = (p) =>
  p.reduce((a, [x, y], i) => a + (x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y) / 2, 0);

/** Kit's headband: white, or red on a paper too pale to show it. */
const band = (p) => {
  const [a, b, c] = rgb(p.l),
    pale = 0.3 * a + 0.59 * b + 0.11 * c > 218,
    c1 = pale ? SHU : "#fffaf0",
    c2 = pale ? SHU_D : "#ddd0ba";
  return [
    [
      [
        [-1.6, 13],
        [-6.4, 11.4],
        [-8.4, 12],
        [-7.6, 10.6],
        [-6, 10.4],
        [-1.6, 12.2],
      ],
      c2,
    ],
    [
      [
        [-1.6, 13.4],
        [-5.4, 13.6],
        [-8, 13],
        [-7.4, 14.6],
        [-5.2, 14.8],
        [-1.6, 14],
      ],
      c1,
    ],
    [
      [
        [-1.8, 12.4],
        [5.6, 12.8],
        [4.6, 14],
        [-1.8, 13.9],
      ],
      c1,
    ],
    [ellipsePts(3.6, 13.35, 0.55, 0.5, 8), pale ? "#fffaf0" : SHU],
  ];
};
// ---------- the cast, facing right, standing on (0, 0), about 18 units tall ----------
const eye = (x, y, r = 0.7) => [ellipsePts(x, y, r, r, 8), "#2b1b26"];
const FOX = { l: "#f39a4a", m: "#de7430", d: "#b65622", cream: "#fff1dc", ear: "#6b2f22" };
/** A wing of them, fanned out from a0 to a1. */
const feathers = (x, y, a0, a1, n, len, c) =>
  Array.from({ length: n }, (_, i) => {
    const f = i / (n - 1);
    return stroke(x, y, a0 + (a1 - a0) * f, len * (1 - f * 0.4), 3.4, 0.45, c);
  }).reverse();
// what Kit wears right now: the pictures show the same fox as the page does
let wears = {};
export const setKit = (look) => void (wears = look || {});
export const worn = () => wears;
/** Hairs drawn over the fox: x, y, angle, length, bend, and which of its papers. */
/* prettier-ignore */
const FUR = [
  [-5.4, 3, 2.7, 5, -0.6, "d"], [-6.4, 4.6, 2.5, 5, -0.7, "l"], [-8.6, 4, 2.3, 4.6, -0.6, "d"], [-9.6, 5.6, 2, 3.6, -0.3, "d"],
  [-12.6, 8.4, 1.3, 3, 0.2, "m"], [-11, 8.6, 1.35, 2.4, 0.2, "m"], [-3.4, 8, -2, 3.6, 0.3, "l"], [-2.2, 7, -1.8, 3.4, 0.2, "d"],
  [1.6, 6.6, -1.4, 2, 0, "l"], [2.7, 6.2, -1.5, 2.2, 0, "l"], [2, 4, -1.4, 1.8, 0, "l"], [3, 3.4, -1.5, 1.6, 0, "l"],
  [0.6, 10.2, 2.7, 2.2, 0.3, "m"], [0.4, 11, 2.9, 2.2, 0.3, "m"], [-0.4, 9.9, 2.6, 1.6, 0.3, "d"],
];
const CAST = {
  ...FIGURES,
  fox: (c = {}) => {
    const p = { ...FOX, ...wears, ...c },
      wet = p.wet || ["#1f3074", "#3a5cb0"]; // (what its tail is dipped in)
    return [
      ...(c.wings ? feathers(-2, 9, 1.2, 2.2, 5, 15, wet[1]) : []),
      ...(c.ears ? [stroke(-1, 17, 2.1, 11, 3, 0.4, wet[1]), stroke(1.6, 17, 1.75, 12, 3, 0.4, wet[0])] : []),
      ...(c.legs ? [stroke(-3, 6, -2.7, 8, 6, -0.4, wet[0]), stroke(-9, 1, 0, 11, 2.4, 0, wet[0])] : []),
      [
        [
          [-5, 0.5],
          [-10, 2],
          [-13.5, 8],
          [-11.5, 14],
          [-7, 8],
          [-3.5, 4],
        ],
        p.m,
      ],
      [
        [
          [-13.5, 8],
          [-11.5, 14],
          [-9.4, 11],
          [-10.8, 7.6],
        ],
        p.cream,
      ],
      // (the tip of the tail, wet with ink)
      stroke(-12.3, 10.4, 1.45, 6.4, 3.3, 0.35, wet[0]),
      stroke(-11.7, 11, 1.5, 4.4, 1.1, 0.35, wet[1]),
      [
        [
          [-5.5, 0],
          [4.5, 0],
          [3.4, 8],
          [-1, 10.5],
          [-5, 6],
        ],
        p.m,
      ],
      [
        [
          [-5.5, 0],
          [-0.5, 0],
          [-1.6, 5.4],
          [-5, 6],
        ],
        p.d,
      ],
      [
        [
          [0.6, 1],
          [4.4, 0.6],
          [3.6, 8],
          [0.8, 7],
        ],
        p.cream,
      ],
      ...(p.scarf
        ? [
            [
              [
                [-1.8, 9.6],
                [4, 8],
                [4.2, 6.4],
                [-2, 7.6],
              ],
              p.scarf,
            ],
            [
              [
                [-1.8, 9.2],
                [-7.5, 8.2],
                [-6.6, 10.4],
              ],
              p.scarfD,
            ],
          ]
        : []),
      [
        [
          [-1.6, 13.6],
          [-2.2, 19],
          [1.2, 14.6],
        ],
        p.d,
      ],
      [
        [
          [1.6, 14.4],
          [3, 19.4],
          [4.6, 13.4],
        ],
        p.l,
      ],
      [
        [
          [2.1, 14.4],
          [3, 17.6],
          [3.9, 13.8],
        ],
        p.ear,
      ],
      [
        [
          [-1.6, 9.8],
          [2, 8.4],
          [9, 10],
          [4.2, 14.4],
          [-1.8, 14.2],
        ],
        p.l,
      ],
      [
        [
          [2, 8.4],
          [9, 10],
          [3.4, 11.4],
        ],
        p.cream,
      ],
      // the brush went over its fur last: tail, breast, back and cheek
      ...FUR.map(([x, y, a, l, k, c]) => [...stroke(x, y, a, l, 0.55, k, p[c]), "ink"]),
      // the headband, its knot streaming behind, and the gourd of ink at the hip
      ...band(p),
      eye(3.5, 11.9),
      eye(8.8, 10.1, 0.6),
      [ellipsePts(-0.6, 2.6, 1.5, 1.5, 9), SUMI],
      [ellipsePts(-0.6, 4.5, 0.95, 0.95, 8), SUMI],
      [
        [
          [-1.6, 3.5],
          [0.4, 3.7],
          [0.4, 4.1],
          [-1.6, 3.9],
        ],
        SHU,
      ],
      ...(c.wings ? feathers(-3, 8.6, 1.95, 3.3, 6, 18, "#1f3074") : []),
      ...(c.mallet
        ? [
            stroke(2, 7, 0.95, 17, 1.6, 0, "#8a5a35", true),
            stroke(6.4, 25.2, -0.62, 13, 6.4, 0, "#c08a52", true),
            stroke(7.6, 26.6, -0.62, 11, 1.4, 0, "#e6c08a", true),
          ]
        : []),
    ];
  },
  crane: () => [
    [
      [
        [-14, 20],
        [-2, 11],
        [1, 7],
        [-6, 8],
      ],
      "#64b3ae",
    ],
    [
      [
        [0, 10],
        [9, 25],
        [7, 9],
      ],
      "#8fd0c9",
    ],
    [
      [
        [-3, 10],
        [-9, 24],
        [3, 10],
      ],
      "#3f8a8a",
    ],
    [
      [
        [-6, 8],
        [2, 4],
        [8, 7],
        [6, 11],
        [-1, 12],
      ],
      "#8fd0c9",
    ],
    [
      [
        [6, 8],
        [14, 19],
        [15.6, 18.4],
        [9, 7],
      ],
      "#fbf6ea",
    ],
    [
      [
        [14, 19],
        [21, 16.6],
        [15.4, 17.6],
      ],
      "#f2bd52",
    ],
  ],
  hare: () => [
    [
      [
        [-6, 0],
        [5, 0],
        [5, 7],
        [0, 10.4],
        [-5.4, 7],
      ],
      "#bba5d3",
    ],
    [
      [
        [-6, 0],
        [-1, 0],
        [-1, 5],
        [-5.4, 7],
      ],
      "#9580b1",
    ],
    [
      [
        [0.6, 1],
        [5, 0],
        [4.8, 7],
        [1.4, 7],
      ],
      "#fbf3ff",
    ],
    [ellipsePts(-6.4, 3, 1.9, 1.8, 10), "#fbf3ff"],
    [
      [
        [0, 13],
        [-3.4, 23],
        [-0.6, 23.6],
        [2.4, 14],
      ],
      "#9580b1",
    ],
    [
      [
        [1.8, 13.6],
        [1, 24.4],
        [3.8, 24],
        [4.6, 13.6],
      ],
      "#d9c8ea",
    ],
    [
      [
        [2.4, 14],
        [2, 22],
        [3.2, 21.8],
        [3.8, 14],
      ],
      "#f3b3c4",
    ],
    [
      [
        [-1, 9.4],
        [3, 8.4],
        [7.4, 10.4],
        [4.8, 14.4],
        [0, 14.4],
      ],
      "#d9c8ea",
    ],
    eye(4, 12),
  ],
  book: ({ dark = false } = {}) => [
    [
      [
        [-36, 2],
        [0, -1.5],
        [36, 2],
        [36, 0.4],
        [0, -4],
        [-36, 0.4],
      ],
      "#7d3d30",
    ],
    [
      [
        [-34, 3],
        [-1, 0],
        [0, 7],
        [-10, 9.4],
        [-34, 8],
      ],
      dark ? "#c9bca4" : "#fbf3df",
    ],
    [
      [
        [34, 3],
        [1, 0],
        [0, 7],
        [10, 9.4],
        [34, 8],
      ],
      dark ? "#b8aa90" : "#efe2c4",
    ],
    ...[0, 1, 2].flatMap((i) => [
      [
        [
          [-29 + i, 6.8 - i * 1.5],
          [-9, 7.6 - i * 1.9],
          [-9, 7 - i * 1.9],
          [-29 + i, 6.2 - i * 1.5],
        ],
        "#b9a47e",
      ],
      [
        [
          [29 - i, 6.8 - i * 1.5],
          [9, 7.6 - i * 1.9],
          [9, 7 - i * 1.9],
          [29 - i, 6.2 - i * 1.5],
        ],
        "#ab956e",
      ],
    ]),
  ],
  // a brush resting on its ink stone, and the ink that ran out of it
  inkstone: ({ spilt = true } = {}) => [
    ...(spilt
      ? [
          [
            [
              [-2, 0],
              [6, 2.6],
              [18, 1.6],
              [26, 0],
              [18, -2],
              [4, -2.4],
            ],
            "#2b2140",
          ],
        ]
      : []),
    [
      [
        [-10, 0],
        [6, 0],
        [7.4, 2],
        [6.4, 4.6],
        [-8.6, 4.6],
        [-11, 2.2],
      ],
      "#4a4658",
    ],
    [
      [
        [-8.6, 4.6],
        [6.4, 4.6],
        [4.6, 6],
        [-6.8, 6],
      ],
      "#7b768c",
    ],
    [
      [
        [-6.6, 5],
        [3.6, 5],
        [3, 5.7],
        [-5.8, 5.7],
      ],
      "#1d1630",
    ],
    // the brush: bamboo, a dark collar, and a full wet tip that rests on the stone
    [
      [
        [-1.5, 10.6],
        [0.4, 9.6],
        [10.4, 26.4],
        [9, 27.2],
      ],
      "#d9b778",
    ],
    [
      [
        [-0.5, 10.1],
        [0.4, 9.6],
        [10.4, 26.4],
        [9.7, 26.8],
      ],
      "#b08c4e",
    ],
    [
      [
        [-2, 9.8],
        [0.1, 8.6],
        [1, 10.2],
        [-1.1, 11.4],
      ],
      SHU,
    ],
    [
      [
        [-2, 9.8],
        [0.1, 8.6],
        [-0.6, 6.4],
        [-3.6, 4.8],
        [-3, 7.8],
      ],
      "#fbf6ea",
    ],
    [
      [
        [-2.9, 7.9],
        [-0.3, 7],
        [-0.9, 6],
        [-3.8, 4.6],
      ],
      "#2b2140",
    ],
  ],
  page: ({ blank = false } = {}) => [
    [
      [
        [-8, 0],
        [7, 1],
        [8, 20],
        [3, 22.6],
        [-7, 21.6],
      ],
      "#fbf3df",
    ],
    [
      [
        [3, 22.6],
        [8, 20],
        [3.6, 19.2],
      ],
      "#d8c7a2",
    ],
    ...(blank ? [] : [0, 1, 2, 3, 4].map((i) => [rectPts(-5, 4 + i * 3, 10 - (i % 3) * 2, 0.7), "#b9a47e"])),
  ],
  frog: () => [
    [
      [
        [-5, 0],
        [5, 0],
        [6, 3],
        [2, 7],
        [-3, 6.4],
        [-6, 3],
      ],
      "#8cbf5a",
    ],
    [
      [
        [-1, 0],
        [5, 0],
        [6, 3],
        [1, 3.6],
      ],
      "#b7dc84",
    ],
    [ellipsePts(3, 7, 1.5, 1.5, 10), "#b7dc84"],
    eye(3.4, 7.1, 0.7),
  ],
  bird: ({ c = "#fbf6ea" } = {}) => [
    [
      [
        [-7, 5],
        [0, 4],
        [6, 6],
        [0, 7.4],
      ],
      c,
    ],
    [
      [
        [-1, 6],
        [-5, 14],
        [3, 7],
      ],
      "#d8cbb0",
    ],
    [
      [
        [0, 6],
        [5, 14],
        [4, 6.6],
      ],
      c,
    ],
    [
      [
        [6, 6],
        [9, 6.2],
        [5.8, 7],
      ],
      "#e9a13b",
    ],
  ],
};

/** The hour a scene is set in: sky top, sky foot, light on the paper, the air, the sun or moon, stars. */
const HOURS = {
  day: { sky: ["#5d9cc4", "#fdeccb"], light: "#ffffff", mist: "#f7e9cd", orb: "#e8654a", stars: 0 },
  gold: { sky: ["#eebd7a", "#fdeebc"], light: "#fff0cf", mist: "#fbe0a6", orb: "#ee6a3c", stars: 0 },
  mist: { sky: ["#cbbf9f", "#f6e4bd"], light: "#f1e2c6", mist: "#eddcb4", orb: "#e2765a", stars: 0 },
  firefly: { sky: ["#10303e", "#4f9084"], light: "#86b0a4", mist: "#578c86", orb: "#f2f6d8", stars: 0.6 },
  dusk: { sky: ["#3f3468", "#ea9f88"], light: "#a08cc0", mist: "#c58a98", orb: "#ffc08c", stars: 0.5 },
  snow: { sky: ["#a4c5e6", "#f8f0e6"], light: "#f4f7fc", mist: "#eef2f7", orb: "#e8705c", stars: 0 },
  rose: { sky: ["#a2b6de", "#fcdccd"], light: "#fdeff0", mist: "#f8e0d8", orb: "#ee7f6c", stars: 0 },
  blue: { sky: ["#6ba4d6", "#dceff7"], light: "#ebf5fd", mist: "#dcedf5", orb: "#ffffff", stars: 0 },
  amber: { sky: ["#959bb4", "#f6dcb2"], light: "#efe8e2", mist: "#ecdcc4", orb: "#ffe4ac", stars: 0 },
  night: { sky: ["#141d3e", "#5a78a0"], light: "#7084b4", mist: "#6c82b0", orb: "#f1f5ff", stars: 1 },
  cave: { sky: ["#3a2f36", "#5e4c48"], light: "#b8a294", mist: "#4a3c40", orb: null, stars: 0 },
  blank: { sky: ["#efe6d2", "#fffaf0"], light: "#fffdf8", mist: "#f8f0de", orb: null, stars: 0 },
  room: { sky: ["#3a2a3c", "#6d4a4c"], light: "#d8b8a0", mist: "#4a3440", orb: null, stars: 0 },
};
let uid = 0;

/**
 * Draw a scene. `sights`: [name, x, y, size]; `cast`: [figure, x, y, size, facing, options]; `lamps`: [x, y, size]
 * hung lanterns; `ground`: the colour of the near ground (null for none);
 * `trees`: what grows on the hills, if not what the hour has there.
 */
export function scene({
  hour = "day",
  land = "pond",
  hills = true,
  sights = [],
  cast = [],
  lamps = [],
  ground,
  orbAt = [150, 100],
  seed = 1,
  dim = false,
  trees = null,
}) {
  const h = HOURS[hour],
    snow = land === "snow",
    id = `a${++uid}`,
    r = rng(seed * 7 + 3);
  const out = [];
  const glows = [];
  const ink = (c, haze = 0) => lit(c, h.light, h.mist, haze);
  const halo = (x, y, s) => glows.push(`<circle cx="${f1(x)}" cy="${f1(H - y)}" r="${f1(s)}" fill="url(#${id}g)"/>`);
  if (h.stars)
    for (let i = 0; i < 34; i++)
      out.push(
        `<circle cx="${f1(r() * W)}" cy="${f1(r() * 70)}" r="${f1(0.3 + r() * 0.6)}" fill="#fff6dc" opacity="${f1((0.3 + r() * 0.7) * h.stars)}"/>`,
      );
  if (h.orb) {
    const [ox, oy] = orbAt;
    out.push(
      `<circle cx="${ox}" cy="${H - oy}" r="25" fill="${h.orb}" opacity=".17"/><circle cx="${ox}" cy="${H - oy}" r="18" fill="${h.orb}" opacity=".2"/>`,
      poly(rough(ellipsePts(ox, oy, 12, 12, 40), 0.28, r), h.orb),
    );
    // (dry hairs of the brush where its turn ends)
    for (let i = 0; i < 4; i++) {
      const rr = 8.2 + i * 1.5,
        a0 = 3.5 + r() * 0.3;
      out.push(
        poly(
          brushLine(
            Array.from({ length: 9 }, (_, k) => [ox + Math.cos(a0 + k * 0.13) * rr, oy + Math.sin(a0 + k * 0.13) * rr]),
            0.55,
          )[0],
          h.sky[1],
          ' opacity=".55"',
        ),
      );
    }
  }
  const ridge = (base, amp, k, ph) => {
    const p = [[-4, -4]];
    for (let x = -4; x <= W + 4; x += 6)
      p.push([x, base + Math.sin(x * k + ph) * amp + Math.sin(x * k * 2.6 + ph * 2) * amp * 0.4]);
    p.push([W + 4, -4]);
    return p;
  };
  let layers = 0;
  /** A stretch of land: a wash of colour that thins out downwards, under one long line of the brush. */
  const layer = (pts, fill) => {
    const id2 = `${id}l${layers++}`,
      top = pts.slice(1, -1);
    out.push(
      `<linearGradient id="${id2}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shadeHex(fill, 0.9)}"/><stop offset=".22" stop-color="${fill}"/><stop offset="1" stop-color="${lit(fill, "#ffffff", h.mist, 0.5)}"/></linearGradient>`,
      poly(
        pts.map(([x, y]) => [x + 0.8, y + 1.8]),
        "#3a2a3c",
        ' opacity=".13"',
      ),
      poly(pts, `url(#${id2})`),
    );
    const line = shadeHex(fill, h.stars ? 0.5 : 0.62);
    for (let i = 0; i < top.length - 6;) {
      const n = Math.min(top.length - i, 8 + Math.floor(r() * 9));
      out.push(poly(brushLine(top.slice(i, i + n), 0.9 + r() * 0.8, "", 0.15)[0], line, ' opacity=".75"'));
      i += n - 1 - Math.floor(r() * 2);
    }
    // folds in it, drawn with a nearly dry brush
    for (let i = 0; i < 9; i++) {
      const k = 2 + Math.floor(r() * (top.length - 4)),
        [x, y] = top[k],
        d = 3 + r() * 9,
        l = 5 + r() * 12;
      out.push(
        poly(
          brushLine([[x, y - d], [x + l * 0.5, y - d - 0.7 + r()], [x + l, y - d - 1.4 + r() * 1.6]], 0.7, "", 0.1)[0], // prettier-ignore
          line,
          ' opacity=".28"',
        ),
      );
    }
  };
  const cols = snow ? ["#a9bad6", "#c4d2e6", "#dfe8f3"] : ["#a9bcae", "#9ab892", "#8dae78"];
  const air = [0.55, 0.3, 0.1];
  const stand = (list) => {
    for (const [name, x, y, s] of list) {
      const parts = [],
        lights = [];
      const cut = { add: (pts, c, z = 0) => parts.push([pts, c, z]) };
      const o = {
        cut,
        lights,
        piece(px, py) {
          const p = {
            cut: { add: (pts, c, z = 0) => parts.push([pts.map(([a, b]) => [a + px, b + py]), c, 0.2 + z]) },
            move: null,
          };
          return p;
        },
      };
      buildSight(name, o, 0, 0, 1, rng(seed + x), snow);
      parts.sort((a, b) => a[2] - b[2]);
      const at = (pts) => pts.map(([a, b]) => [x + a * s, y + b * s]);
      for (const [pts, c] of parts) out.push(poly(at(pts), ink(c, 0.08)));
      for (const l of lights) {
        out.push(poly(at(l.pts), "#ffd98a"));
        if (h.stars || hour === "cave" || hour === "room") halo(x + l.x * s, y + l.y * s, 1.7 * s * l.halo);
      }
    }
  };
  if (hour === "room") {
    // an old house by lamplight: paper screens, a beam, the grain of a wall
    for (const [x0, x1] of [
      [58, 98],
      [102, 142],
    ]) {
      out.push(poly(rectPts(x0, 34, x1 - x0, 82), "#8d6a5c", ' opacity=".55"'));
      out.push(poly(rectPts(x0 + 2, 36, x1 - x0 - 4, 78), "#d9b48c", ' opacity=".34"'));
      for (let i = 1; i < 4; i++) out.push(poly(rectPts(x0 + (i * (x1 - x0)) / 4 - 0.4, 34, 0.8, 82), "#4a3036", ' opacity=".7"')); // prettier-ignore
      for (let i = 1; i < 6; i++) out.push(poly(rectPts(x0, 34 + i * 13.6, x1 - x0, 0.8), "#4a3036", ' opacity=".7"'));
    }
    for (const [x, y, w, hh] of [
      [-4, 116, 208, 6],
      [48, 20, 5, 98],
      [147, 20, 5, 98],
    ])
      out.push(
        poly(rough(rectPts(x, y, w, hh), 0.3, r), "#38242c"),
        poly(rectPts(x, y, w, Math.min(1, hh)), "#6b4a45"),
      );
    for (let i = 0; i < 14; i++) {
      const x = i % 2 ? 156 + r() * 34 : 2 + r() * 32,
        y = 30 + r() * 80;
      out.push(poly(brushLine([[x, y], [x + 5, y + 0.6], [x + 9 + r() * 6, y]], 0.7, "", 0.1)[0], "#2f1f28", ' opacity=".35"')); // prettier-ignore
    }
  }
  if (hills) {
    // the great mountain, bars of mist across it
    const mx = orbAt[0] > 100 ? 52 : 150,
      rock = ink(snow ? "#7f92bd" : "#7f8fb4", 0.4);
    const up = [
      [62, 40],
      [36, 58],
      [19, 77],
      [10, 92],
      [5.4, 101],
    ];
    const slope = [...up.map(([a, b]) => [mx + a, b]), ...up.map(([a, b]) => [mx - a, b]).reverse()];
    out.push(
      `<linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shadeHex(rock, 0.86)}"/><stop offset="1" stop-color="${h.mist}" stop-opacity=".25"/></linearGradient>`,
      poly(slope, `url(#${id}m)`),
    );
    // (its two sides in one stroke each, and creases down them)
    for (const f of [1, -1]) {
      out.push(poly(brushLine(up.map(([a, b]) => [mx + a * f, b]), 1.3, "", 0.1)[0], shadeHex(rock, 0.62), ' opacity=".7"')); // prettier-ignore
      for (let i = 0; i < 6; i++) {
        const y0 = 82 - i * 5 - r() * 3,
          x0 = mx + f * (100 - y0) * (0.25 + r() * 0.55);
        out.push(poly(brushLine([[x0, y0], [x0 + f * 2.6, y0 - 5], [x0 + f * 6.5, y0 - 10 - r() * 3]], 0.9, "", 0.1)[0], shadeHex(rock, 0.7), ' opacity=".38"')); // prettier-ignore
      }
    }
    out.push(
      poly(
        [
          [5.4, 101],
          [10, 92],
          [15, 83],
          [11, 85],
          [8, 79],
          [4, 86],
          [0, 78],
          [-4, 86],
          [-8, 80],
          [-11, 85],
          [-15, 83],
          [-10, 92],
          [-5.4, 101],
        ].map(([a, b]) => [mx + a, b]),
        ink("#fffaf2", 0.1),
      ),
    );
    for (const [cx, cy, cw] of [
      [mx - 22, 72, 44],
      [mx + 6, 66, 52],
      [200 - mx, 112, 46],
      [216 - mx, 106, 40],
    ])
      // a bar of mist in three passes of a dry brush
      for (const [dy, k, hh, dx] of [
        [0, 1, 4.4, 0],
        [2.3, 0.62, 2, 5],
        [-2.6, 0.7, 1.7, -6],
      ])
        out.push(poly(bar(cx + dx, cy - 2.3 + dy, cw * k, hh, r), ink("#fffaf0", 0.25), ' opacity=".82"'));
    layer(ridge(52, 8, 0.045, seed), ink(cols[0], air[0]));
    const near = ridge(38, 5, 0.05, seed * 2.3);
    const grove = trees || (snow ? ["pine"] : { gold: ["maple", "gold"], firefly: ["leaf", "matsu"], mist: ["rust", "matsu"] }[hour] || ["cherry"]); // prettier-ignore
    for (let i = 0; i < 7; i++) {
      const [x, y] = near[2 + Math.floor(((i + r() * 0.8) / 7) * (near.length - 4))],
        k = 5 + r() * 3,
        kind = grove[i % grove.length],
        c = kind === "pine" ? "#6b8f84" : LEAVES[kind][i % 4];
      if (kind === "pine") {
        // an old bent pine under its snow
        const f = i % 2 ? 1 : -1;
        out.push(
          poly(
            [
              [x - 0.6, y - 2],
              [x + 0.6, y - 2],
              [x + f * k * 0.22 + 0.4, y + k * 0.9],
              [x + 0.3, y + k * 1.9],
              [x - 0.3, y + k * 1.9],
              [x + f * k * 0.22 - 0.4, y + k * 0.9],
            ],
            ink("#6d4a3a", 0.2),
          ),
        );
        for (const [a, b, w] of [
          [0.62, 0.95, 0.62],
          [-0.5, 1.35, 0.6],
          [0.26, 1.7, 0.52],
          [-0.06, 2.1, 0.4],
        ]) {
          const cx = x + f * a * k,
            cy = y + b * k;
          out.push(poly(lobes(cx, cy, w * k, k * 0.21, 7, 0.2, r, 3), ink(shadeHex(c, 0.92), 0.18)));
          out.push(poly(lobes(cx - 0.1, cy + k * 0.11, w * k * 0.8, k * 0.11, 6, 0.16, r, 3), ink("#f4f8fd", 0.1)));
        }
      } else {
        out.push(poly(rectPts(x - 0.6, y - 3, 1.2, k), ink("#6d4a3a", 0.15)));
        out.push(poly(lobes(x, y + k * 1.2, k, k * 0.8, 8, 0.14, r, 3), ink(shadeHex(c, 0.92), 0.12)));
        out.push(
          poly(lobes(x - k * 0.15, y + k * 1.4, k * 0.62, k * 0.46, 7, 0.16, r, 3), ink(shadeHex(c, 1.08), 0.08)),
        );
      }
    }
    layer(near, ink(cols[1], air[1]));
  }
  stand(sights);
  if (ground !== null) {
    const g = ridge(20, 2, 0.03, seed * 1.7);
    layer(g, ink(ground || cols[2], 0));
    if (hills)
      for (let i = 0; i < 9; i++) {
        const x = 6 + i * 23 + r() * 10,
          s = 0.7 + r() * 0.6;
        for (let k = -1; k <= 1; k++)
          out.push(
            poly(
              [
                [x + k * 1.2 - 0.4, 17],
                [x + k * 1.2 + 0.4, 17],
                [x + k * 2.6, 17 + 6 * s],
              ],
              ink(snow ? "#9fb6c4" : "#6f9a52", 0),
            ),
          );
      }
  }
  for (const [x, y, s = 1] of lamps) {
    out.push(`<path d="M${x} 0V${f1(H - y - 8 * s)}" stroke="#5a4030" stroke-width=".5"/>`);
    for (const [pts, c] of CAST.lantern())
      out.push(
        poly(
          pts.map(([a, b]) => [x + a * s, y + b * s]),
          c,
        ),
      );
    halo(x, y + 3.6 * s, 15 * s);
  }
  for (const [name, x, y, s = 1, face = 1, o] of cast) {
    const at = (pts) => pts.map(([a, b]) => [x + a * s * face, y + b * s]);
    const parts = CAST[name](o);
    const day = !h.stars && hour !== "cave" && hour !== "room",
      soft = day ? h.light : lit("#ffffff", h.light, "#ffffff", 0.55);
    // (a lamp's light lies behind who carries it, so that they are seen in it)
    if (parts.some((p) => p[2] === "lamp"))
      out.push(`<circle cx="${f1(x)}" cy="${f1(H - y - 13 * s)}" r="${f1(17 * s)}" fill="url(#${id}g)"/>`);
    // the contour: one line of ink round the whole figure, heavier below and to the right, and its shadow
    const all = parts.filter((p) => p[2] !== "ink").map(([pts]) => poly(at(pts), "").match(/ d="([^"]+)"/)[1]).join(""); // prettier-ignore
    out.push(
      `<path d="${all}" fill="#2b1b26" opacity=".15" transform="translate(${f1(1.3 * s)} ${f1(0.8 * s)})"/>`,
      `<path d="${all}" fill="#2a1d2c" stroke="#2a1d2c" stroke-width="${f1(0.42 * s + 0.35)}" stroke-linejoin="round" transform="translate(${f1(0.14 * s)} ${f1(0.17 * s)})"/>`,
    );
    for (const [pts, c, k] of parts) {
      const d = at(pts);
      out.push(poly(d, k === "lamp" ? c : lit(c, soft, h.mist, 0)));
      // the colour is laid on wet: it pools towards the foot of every larger piece
      if (!k && Math.abs(area(pts)) > 5) out.push(poly(d, `url(#${id}w)`));
    }
    if (name === "fox") halo(x + 2.4 * s * face, y + 4.6 * s, 6 * s);
  }
  return `<svg class="art${dim ? " dim" : ""}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${h.sky[0]}"/><stop offset=".75" stop-color="${h.sky[1]}"/></linearGradient><radialGradient id="${id}g"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".75"/><stop offset="1" stop-color="#ffb85a" stop-opacity="0"/></radialGradient><linearGradient id="${id}w" x1=".2" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#fff6e0" stop-opacity=".26"/><stop offset=".45" stop-color="#fff6e0" stop-opacity="0"/><stop offset="1" stop-color="#2a1433" stop-opacity=".24"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id}s)"/>${out.join("")}${glows.join("")}</svg>`;
}

// ---------- the picture of every page ----------
const PAGES = {
  "1-1": {
    hour: "day",
    sights: [
      ["castle", 66, 42, 9.5],
      ["hamlet", 150, 32, 5],
    ],
    cast: [["fox", 112, 15, 1.5]],
    orbAt: [160, 104],
  },
  "1-2": {
    hour: "firefly",
    seed: 2,
    sights: [["mill", 88, 36, 11]],
    cast: [["fox", 150, 14, 1.5, -1]],
    orbAt: [170, 106],
  },
  "1-3": {
    hour: "mist",
    seed: 3,
    sights: [
      ["deadTrees", 74, 32, 11],
      ["gate", 158, 40, 6],
    ],
    cast: [
      ["bird", 112, 88, 1.5, 1, { c: "#4a3b6c" }],
      ["bird", 142, 100, 1.1, -1, { c: "#4a3b6c" }],
    ],
    orbAt: [40, 96],
  },
  "1-4": {
    hour: "day",
    trees: ["willow", "matsu"],
    seed: 4,
    sights: [
      ["pavilion", 158, 36, 6],
      ["boat", 82, 34, 9.5],
    ],
    ground: "#4a3568",
    cast: [["crane", 150, 74, 1.1, -1]],
    orbAt: [30, 106],
  },
  "1-5": {
    hour: "gold",
    seed: 5,
    sights: [
      ["waterfall", 158, 36, 8],
      ["frogLord", 78, 34, 11],
    ],
    cast: [["frog", 128, 15, 1.5, -1]],
    orbAt: [126, 106],
  },
  "1-6": {
    hour: "dusk",
    seed: 6,
    sights: [
      ["lanternTree", 76, 32, 11],
      ["stilts", 160, 34, 6],
    ],
    cast: [["fox", 118, 14, 1.4]],
    orbAt: [136, 78],
  },
  "1-B": {
    hour: "dusk",
    seed: 7,
    sights: [["gate", 48, 40, 7]],
    ground: "#4a4a78",
    cast: [["heron", 112, 14, 2.2, 1, { ink: true }]],
    orbAt: [108, 78],
  },
  "2-1": {
    hour: "snow",
    land: "snow",
    seed: 8,
    sights: [["banners", 84, 36, 10]],
    cast: [["hare", 146, 14, 1.4, -1]],
    orbAt: [168, 104],
  },
  "2-2": {
    hour: "rose",
    land: "snow",
    trees: ["pine", "plum"],
    seed: 9,
    sights: [
      ["bridge", 160, 46, 6],
      ["icefall", 70, 36, 9],
    ],
    cast: [["fox", 136, 14, 1.4, -1]],
    orbAt: [128, 104],
  },
  "2-3": {
    hour: "blue",
    land: "snow",
    seed: 10,
    sights: [
      ["cliffTemple", 66, 40, 6.2],
      ["ropeBridge", 152, 38, 6.2],
    ],
    cast: [["crane", 104, 92, 0.9]],
    orbAt: [178, 108],
  },
  "2-4": {
    hour: "amber",
    land: "snow",
    seed: 11,
    sights: [["buried", 94, 34, 9.5]],
    cast: [["hare", 160, 14, 1.4, -1]],
    orbAt: [40, 98],
  },
  "2-5": {
    hour: "cave",
    land: "snow",
    seed: 12,
    sights: [
      ["gate", 52, 26, 6],
      ["cliffTemple", 146, 30, 5],
    ],
    cast: [["fox", 98, 14, 1.4]],
    lamps: [[98, 84, 1.1]],
  },
  "2-6": {
    hour: "night",
    land: "snow",
    seed: 13,
    sights: [
      ["snowKeep", 76, 36, 10.5],
      ["pagoda", 160, 38, 5],
    ],
    cast: [["fox", 122, 14, 1.3, -1]],
    orbAt: [146, 100],
  },
  "2-B": {
    hour: "night",
    land: "snow",
    seed: 14,
    sights: [["pagoda", 34, 38, 6]],
    cast: [["owl", 116, 44, 2.6, 1, { ink: true }]],
    orbAt: [116, 82],
  },
};
PAGES["3-1"] = {
  hour: "rose",
  trees: ["cherry", "matsu"],
  seed: 15,
  sights: [
    ["castle", 158, 40, 7],
    ["mill", 40, 34, 7],
  ],
  cast: [
    ["hush", 112, 12, 0.9, 1, { calm: true }],
    ["fox", 74, 13, 1.6],
  ],
  orbAt: [100, 102],
};
export const pageArt = (id, dim = false) => (PAGES[id] ? scene({ ...PAGES[id], dim }) : "");

// ---------- the pictures of the story ----------
const PLAY = {
  lamplight: {
    hour: "room",
    hills: false,
    ground: "#8a5a48",
    lamps: [
      [46, 84, 1.4],
      [154, 90, 1.2],
    ],
    cast: [
      ["book", 100, 30, 1.6],
      ["wick", 40, 16, 1.7],
      ["wick", 164, 15, 1.9, -1, { coat: "#5f7a8a" }],
      ["wick", 186, 12, 1.4, -1, { coat: "#8a7a4a" }],
      ["bird", 100, 62, 1.6],
      ["crane", 126, 52, 0.7, -1],
    ],
  },
  hush: {
    hour: "dusk",
    seed: 5,
    sights: [["castle", 24, 40, 6]],
    ground: "#4a3a58",
    cast: [
      ["hush", 104, 12, 2.4],
      ["bird", 40, 78, 1.1, -1, { c: "#4a3b6c" }],
    ],
    orbAt: [160, 92],
  },
  slip: {
    hour: "room",
    hills: false,
    ground: "#7a4e44",
    lamps: [[164, 92, 1.3]],
    cast: [
      ["book", 104, 20, 2],
      ["fox", 98, 40, 2.4],
    ],
  },
  inks: {
    hour: "dusk",
    seed: 8,
    ground: "#5a4a5c",
    cast: [
      ["fox", 60, 14, 2],
      ["moth", 142, 56, 2],
    ],
    orbAt: [96, 92],
  },
  pond: {
    hour: "dusk",
    seed: 4,
    sights: [["stilts", 46, 36, 6.4]],
    ground: "#3a2c58",
    cast: [
      ["heron", 138, 10, 2.2, -1, { ink: true }],
      ["fox", 64, 13, 1.2],
    ],
    orbAt: [104, 84],
  },
  crane: {
    hour: "day",
    trees: ["willow", "matsu"],
    seed: 4,
    sights: [["pavilion", 158, 36, 5.6]],
    cast: [
      ["crane", 116, 58, 2.1],
      ["fox", 48, 14, 1.8],
    ],
    orbAt: [36, 104],
  },
  wings: {
    hour: "day",
    trees: ["willow", "matsu"],
    seed: 4,
    sights: [["pavilion", 158, 36, 5.6]],
    cast: [["fox", 92, 52, 2.2, 1, { wings: true }]],
    orbAt: [36, 104],
  },
  heron: {
    hour: "dusk",
    seed: 7,
    ground: "#3a2c58",
    cast: [
      ["heron", 78, 8, 2.8, 1, { ink: true }],
      ["fox", 168, 12, 1.6, -1],
    ],
    orbAt: [84, 86],
  },
  heronFree: {
    hour: "gold",
    seed: 7,
    sights: [["lanternTree", 152, 34, 8]],
    cast: [
      ["heron", 70, 12, 2.7],
      ["fox", 134, 13, 1.6, -1],
    ],
    orbAt: [84, 96],
  },
  heronGift: {
    hour: "gold",
    seed: 3,
    cast: [
      ["heron", 52, 8, 2.75],
      ["fox", 138, 14, 2.4, -1],
    ],
    orbAt: [120, 98],
  },
  scarf: {
    hour: "rose",
    land: "snow",
    seed: 6,
    sights: [["pagoda", 156, 44, 5.4]],
    cast: [["fox", 76, 13, 2.9, 1, { scarf: "#3fb4a8", scarfD: "#2a857f" }]],
    orbAt: [120, 104],
  },
  ridge: {
    hour: "snow",
    land: "snow",
    seed: 9,
    sights: [
      ["banners", 54, 38, 8],
      ["pagoda", 154, 46, 5.4],
    ],
    cast: [["fox", 106, 13, 1.5]],
    orbAt: [120, 106],
  },
  hare: {
    hour: "snow",
    land: "snow",
    seed: 8,
    cast: [
      ["hare", 132, 13, 2.8, -1],
      ["fox", 62, 13, 2, 1, { ears: true, legs: true }],
    ],
    orbAt: [160, 106],
  },
  mallet: {
    hour: "night",
    land: "snow",
    seed: 8,
    cast: [
      ["fox", 74, 13, 2.3, 1, { mallet: true }],
      ["hare", 154, 13, 1.7, -1],
    ],
    orbAt: [150, 98],
  },
  owl: {
    hour: "night",
    land: "snow",
    seed: 14,
    cast: [
      ["owl", 96, 40, 3.3, 1, { ink: true }],
      ["fox", 160, 13, 1.5, -1],
    ],
    orbAt: [96, 80],
  },
  owlFree: {
    hour: "rose",
    land: "snow",
    seed: 14,
    sights: [["snowKeep", 160, 40, 6]],
    cast: [
      ["owl", 82, 46, 3],
      ["fox", 130, 13, 1.6, -1],
    ],
    orbAt: [82, 88],
  },
  sleep: {
    hour: "night",
    seed: 3,
    hills: false,
    ground: "#4a3a48",
    cast: [
      ["book", 92, 18, 1.9],
      ["fox", 60, 30, 1.5],
      ["moth", 142, 54, 2.1],
    ],
    orbAt: [40, 98],
  },
  // the last page, and how the story ends
  allPages: {
    hour: "room",
    hills: false,
    ground: "#7a4e44",
    lamps: [[44, 92, 1.3]],
    cast: [
      ["page", 70, 20, 2],
      ["page", 100, 17, 2.4],
      ["page", 130, 20, 2, -1],
      ["fox", 44, 15, 2],
      ["moth", 160, 58, 2],
    ],
  },
  blankPage: {
    hour: "blank",
    hills: false,
    ground: "#efe4cb",
    cast: [
      ["hush", 142, 16, 0.85, -1],
      ["fox", 42, 15, 1.7],
    ],
  },
  heldHand: {
    hour: "rose",
    hills: false,
    ground: "#d8b8a4",
    cast: [
      ["hush", 128, 10, 2.2, -1, { calm: true }],
      ["fox", 50, 14, 2.5],
    ],
    orbAt: [70, 100],
  },
  andThen: {
    hour: "rose",
    trees: ["cherry", "matsu"],
    seed: 15,
    sights: [["castle", 158, 42, 6]],
    cast: [
      ["written", 96, 66, 2.1],
      ["fox", 60, 14, 1.7],
    ],
    orbAt: [166, 106],
  },
  ladders: {
    hour: "dusk",
    land: "snow",
    seed: 9,
    sights: [["ropeBridge", 100, 48, 7]],
    lamps: [
      [150, 96, 0.9],
      [178, 90, 0.9],
    ],
    cast: [
      ["wick", 166, 13, 1.7, -1, { coat: "#5f7a8a" }],
      ["wick", 142, 12, 1.6, -1, { coat: "#8a7a4a" }],
      ["wick", 92, 13, 1.6, -1, { dark: true }],
      ["fox", 40, 13, 1.7],
    ],
    orbAt: [60, 100],
  },
  twoLights: {
    hour: "night",
    land: "snow",
    seed: 13,
    cast: [
      ["fox", 74, 13, 2.8],
      ["wick", 124, 13, 2.7, -1],
    ],
    orbAt: [100, 108],
  },
  readAgain: {
    hour: "room",
    hills: false,
    ground: "#8a5a48",
    lamps: [
      [40, 88, 1.3],
      [168, 94, 1.1],
    ],
    cast: [
      ["book", 104, 28, 1.7],
      ["wick", 40, 16, 1.9],
      ["fox", 66, 15, 1.5],
      ["wick", 176, 14, 1.7, -1, { coat: "#5f7a8a" }],
      ["hush", 150, 13, 0.32, -1, { calm: true }],
    ],
  },
  // the lost pages
  wick1: {
    hour: "room",
    hills: false,
    ground: "#8a5a48",
    lamps: [[150, 88, 1.3]],
    cast: [
      ["wick", 84, 14, 3.4],
      ["lantern", 128, 20, 1.6],
    ],
  },
  wick2: {
    hour: "firefly",
    seed: 2,
    sights: [["mill", 132, 34, 8.6]],
    cast: [["wick", 58, 14, 2.4]],
    orbAt: [40, 104],
  },
  wick3: {
    hour: "mist",
    seed: 3,
    sights: [["bridge", 100, 48, 6.6]],
    cast: [
      ["bird", 70, 88, 1.6, 1, { c: "#7d6a58" }],
      ["bird", 98, 100, 1.2, 1, { c: "#7d6a58" }],
      ["wick", 146, 14, 2, -1],
    ],
    orbAt: [150, 100],
  },
  wick4: {
    hour: "dusk",
    seed: 4,
    sights: [["boat", 96, 32, 8.6]],
    ground: "#4a3568",
    cast: [["wick", 158, 15, 1.9, -1]],
    lamps: [],
    orbAt: [40, 92],
  },
  wick5: {
    hour: "gold",
    seed: 5,
    sights: [["frogLord", 134, 32, 10]],
    cast: [
      ["wick", 56, 14, 2.3],
      ["frog", 84, 14, 1.4],
    ],
    orbAt: [40, 102],
  },
  wick6: {
    hour: "room",
    hills: false,
    ground: "#5a3e42",
    cast: [
      ["page", 84, 22, 3, 1, { blank: true }],
      ["wick", 154, 14, 2.6, -1],
    ],
    lamps: [[36, 90, 1.2]],
  },
  wick7: {
    hour: "room",
    hills: false,
    ground: "#5a3e42",
    cast: [
      ["page", 146, 26, 2.6, 1, { blank: true }],
      ["inkstone", 74, 22, 3],
    ],
  },
  wick8: {
    hour: "night",
    seed: 5,
    hills: false,
    ground: "#2f2844",
    cast: [
      ["hush", 108, 14, 2.6],
      ["wick", 32, 14, 1.9],
    ],
    orbAt: [170, 104],
  },
  wick9: {
    hour: "night",
    land: "snow",
    seed: 9,
    sights: [["ropeBridge", 100, 42, 7]],
    cast: [
      ["wick", 60, 13, 1.7],
      ["wick", 86, 12, 1.4, 1, { coat: "#5f7a8a" }],
      ["wick", 110, 13, 1.6, 1, { coat: "#8a7a4a" }],
    ],
    orbAt: [150, 102],
  },
  wick10: {
    hour: "dusk",
    land: "snow",
    seed: 10,
    cast: [
      ["owl", 136, 48, 2.6],
      ["heron", 58, 10, 2.4],
      ["hush", 102, 0, 1.9],
    ],
    orbAt: [100, 92],
  },
  wick11: {
    hour: "cave",
    land: "snow",
    seed: 12,
    sights: [["cliffTemple", 160, 30, 4.8]],
    cast: [
      ["wick", 60, 13, 2.6],
      ["page", 106, 14, 2, 1, { blank: true }],
    ],
    lamps: [[60, 92, 1.1]],
  },
  wick12: {
    hour: "night",
    land: "snow",
    seed: 13,
    sights: [["snowKeep", 156, 38, 7.4]],
    cast: [
      ["wick", 52, 13, 2.4, 1, { dark: true }],
      ["fox", 100, 13, 2.2, -1],
    ],
    orbAt: [96, 102],
  },
};
export const storyArt = (id) => (PLAY[id] ? scene(PLAY[id]) : "");
/** Kit's portrait in a paper of its own (see papers.js). */

/** Which part of the fox a piece belongs to, by where it lies: on the title its tail, ears and eye move (portrait.js). */
function limb(p) {
  const x = p.reduce((n, q) => n + q[0], 0) / p.length,
    top = Math.max(...p.map((q) => q[1])),
    y = p.reduce((n, q) => n + q[1], 0) / p.length;
  if (x < -6.5) return "tail";
  if (top > 17 && y > 14 && y < 18 && x < 4) return x < 1 ? "far" : "ear";
  return Math.hypot(x - 3.5, y - 11.9) < 0.2 ? "eye" : "";
}
const outline = (p) => `M${p.map(([x, y]) => `${f1(x)} ${f1(-y)}`).join("L")}Z`;
export function foxArt(c) {
  // (a portrait of one paper shows that paper; without one, what Kit wears)
  const pts = CAST.fox(c === undefined ? {} : { ...FOX, scarf: null, ...c });
  return `<svg class="kit" viewBox="-16 -21.5 28 24" aria-hidden="true">${pts.map(([p, col]) => `<path d="${outline(p)}" fill="${col}"/>`).join("")}</svg>`;
}
/** The same portrait in what Kit wears, piece by piece, back to front: its path, its colour and which limb it is of. */
export const foxParts = () => CAST.fox({}).map(([p, color]) => ({ d: outline(p), color, limb: limb(p) }));
export const ART_IDS = { pages: Object.keys(PAGES), story: Object.keys(PLAY) };
