// Cut-paper pictures for the storybook's own pages: the story cards, the lost pages and the picture of every page in
// the book. Each is a small layered scene in SVG, built from the same sights the page itself has (landmarks.js) and a
// cast of folded figures. Nothing is loaded: a picture is a few kilobytes of polygons.
import { buildSight } from "../render/landmarks.js";
import { ellipsePts, rectPts, rng } from "../render/paper.js";
import { KIN, LEAVES, SHU, SHU_D, SUMI, shadeHex } from "../render/motifs.js";
import { lobes } from "../render/snip.js";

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
// a war helmet for the Guardians, its brow at (x, y), `k` times as big
const helmet = (x, y, k, bowl, horn) => {
  const at = (pts) => pts.map(([a, b]) => [x + a * k, y + b * k]);
  return [
    [
      at([
        [-3.4, 0],
        [3, 0],
        [2.6, 1.8],
        [0.6, 2.9],
        [-1.8, 2.8],
        [-3.2, 1.6],
      ]),
      bowl,
    ],
    [
      at([
        [-3.8, -0.4],
        [3.8, -0.4],
        [3.2, 0.5],
        [-3.6, 0.5],
      ]),
      SUMI,
    ],
    [
      at([
        [-0.5, 0.3],
        [1.1, 0.3],
        [2.9, 2.4],
        [3, 5.2],
        [1.6, 2.8],
        [0.3, 1.5],
        [-1, 2.8],
        [-2.4, 5.2],
        [-2.3, 2.4],
      ]),
      horn,
    ],
  ];
};

// ---------- the cast, facing right, standing on (0, 0), about 18 units tall ----------
const eye = (x, y, r = 0.7) => [ellipsePts(x, y, r, r, 8), "#2b1b26"];
const FOX = { l: "#f39a4a", m: "#de7430", d: "#b65622", cream: "#fff1dc", ear: "#6b2f22" };
/** One stroke of Kit's brush: from (x, y) towards angle `a`, `len` long, `w` wide, bending by `curl` (heroInk.js). */
const stroke = (x, y, a, len, w, curl, c, blunt = false) => {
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
/** A wing of them, fanned out from a0 to a1. */
const feathers = (x, y, a0, a1, n, len, c) =>
  Array.from({ length: n }, (_, i) => {
    const f = i / (n - 1);
    return stroke(x, y, a0 + (a1 - a0) * f, len * (1 - f * 0.4), 3.4, 0.45, c);
  }).reverse();
// what Kit wears right now: the pictures show the same fox as the page does
let wears = {};
export const setKit = (look) => void (wears = look || {});
const CAST = {
  fox: (c = {}) => {
    const p = { ...FOX, ...wears, ...c };
    return [
      ...(c.wings ? feathers(-2, 9, 1.2, 2.2, 5, 15, "#3a5cb0") : []),
      ...(c.ears ? [stroke(-1, 17, 2.1, 11, 3, 0.4, "#3a5cb0"), stroke(1.6, 17, 1.75, 12, 3, 0.4, "#1f3074")] : []),
      ...(c.legs ? [stroke(-3, 6, -2.7, 8, 6, -0.4, "#1f3074"), stroke(-9, 1, 0, 11, 2.4, 0, "#1f3074")] : []),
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
      // the headband, its knot streaming behind, and the sword at the hip
      ...band(p),
      eye(3.5, 11.9),
      eye(8.8, 10.1, 0.6),
      [
        [
          [-9.4, 2.2],
          [-9.6, 3.1],
          [-4, 3.4],
          [2, 4.4],
          [2.2, 3.5],
          [-3.6, 2.4],
        ],
        SUMI,
      ],
      [
        [
          [2.6, 3.6],
          [2.4, 4.6],
          [6, 5.2],
          [6.2, 4.3],
        ],
        "#3c4f86",
      ],
      [
        [
          [2, 2.9],
          [2.8, 3],
          [2.5, 5.2],
          [1.7, 5.1],
        ],
        KIN,
      ],
      ...(c.wings ? feathers(-3, 8.6, 1.95, 3.3, 6, 18, "#1f3074") : []),
      ...(c.mallet
        ? [
            stroke(2, 7, 0.95, 17, 1.6, 0, "#6f86c8", true),
            stroke(7.2, 24.6, -0.62, 11, 7.4, 0, "#1f3074", true),
            stroke(8.4, 26, -0.62, 10, 1.6, 0, "#a9d4ff", true),
          ]
        : []),
    ];
  },
  moth: () => [
    [
      [
        [0, 8],
        [-9, 17],
        [-13, 14],
        [-12, 8],
        [-4, 5],
      ],
      "#cbb489",
    ],
    [
      [
        [0, 8],
        [9, 17],
        [13, 14],
        [12, 8],
        [4, 5],
      ],
      "#dcc79c",
    ],
    [
      [
        [-3, 6.5],
        [-9, 5],
        [-9, 0.5],
        [-3.4, 2],
      ],
      "#b59d74",
    ],
    [
      [
        [3, 6.5],
        [9, 5],
        [9, 0.5],
        [3.4, 2],
      ],
      "#c4ad82",
    ],
    [ellipsePts(-8.4, 12, 1.7, 1.9, 10), "#7d6a58"],
    [ellipsePts(8.4, 12, 1.7, 1.9, 10), "#7d6a58"],
    [
      [
        [-2, 1],
        [2, 1],
        [2.6, 8],
        [1.6, 11],
        [-1.6, 11],
        [-2.6, 8],
      ],
      "#8a765f",
    ],
    [
      [
        [-2.4, 7.4],
        [2.4, 7.4],
        [3, 10],
        [-3, 10],
      ],
      "#f3e8d2",
    ],
    [ellipsePts(0, 12.6, 2.7, 2.5, 12), "#a18c72"],
    [ellipsePts(-1.2, 12.8, 1.15, 1.15, 10), "#fdf6e4"],
    [ellipsePts(1.3, 12.8, 1.15, 1.15, 10), "#fdf6e4"],
    eye(-1.1, 12.7, 0.5),
    eye(1.4, 12.7, 0.5),
    [
      [
        [-1, 14.8],
        [-3.4, 19],
        [-2.8, 19.2],
        [-0.5, 15],
      ],
      "#7d6a58",
    ],
    [
      [
        [1, 14.8],
        [3.4, 19],
        [2.8, 19.2],
        [0.5, 15],
      ],
      "#7d6a58",
    ],
    // the wide straw hat of a travelling teacher
    [
      [
        [-6.6, 14.2],
        [6.6, 14.2],
        [3, 16.6],
        [0, 18.4],
        [-3, 16.6],
      ],
      "#d9b878",
    ],
    [
      [
        [0.6, 14.2],
        [6.6, 14.2],
        [3, 16.6],
        [0, 18.4],
      ],
      "#b99557",
    ],
    [rectPts(-4.4, 14.9, 8.8, 0.5), SHU],
  ],
  heron: ({ ink = false } = {}) => {
    const a = ink ? "#352a4e" : "#fbf6ea",
      b = ink ? "#241b38" : "#dfd3bc",
      c = ink ? "#4a3b6c" : "#ffffff";
    return [
      [rectPts(-1.4, 0, 0.7, 14), ink ? "#6a5a3a" : "#d9a24a"],
      [rectPts(1.6, 0, 0.7, 14), ink ? "#6a5a3a" : "#d9a24a"],
      [
        [
          [-13, 13],
          [-4, 21],
          [5, 21],
          [6, 15],
          [0, 12],
        ],
        a,
      ],
      [
        [
          [-13, 13],
          [-3, 18],
          [3, 14],
          [0, 12],
        ],
        b,
      ],
      [
        [
          [2, 20],
          [5.6, 20],
          [4.6, 27],
          [8.6, 33],
          [6.4, 35],
          [1.8, 28],
        ],
        c,
      ],
      [
        [
          [5.6, 32],
          [9.8, 32.4],
          [10.4, 35],
          [6, 36.4],
        ],
        a,
      ],
      [
        [
          [10, 32.6],
          [20, 31.2],
          [10.4, 35],
        ],
        ink ? "#ffc94d" : "#e9a13b",
      ],
      [
        [
          [6.4, 36],
          [-1, 38.6],
          [6, 34.6],
        ],
        ink ? "#7a5cc0" : "#d9503f",
      ],
      ...helmet(7, 35.4, 0.82, ink ? "#8e2f2c" : "#e9dfcc", ink ? "#e9dcc0" : KIN),
      [ellipsePts(8.4, 34, 0.6, 0.6, 8), ink ? "#ffd25e" : "#2b1b26"],
    ];
  },
  owl: ({ ink = false } = {}) => {
    const a = ink ? "#3a4c78" : "#f4f7fc",
      b = ink ? "#2a385c" : "#cfdcec",
      c = ink ? "#5a72a8" : "#ffffff";
    return [
      [
        [
          [-5, 14],
          [-22, 22],
          [-20, 13],
          [-14, 9],
          [-5, 7],
        ],
        b,
      ],
      [
        [
          [5, 14],
          [22, 22],
          [20, 13],
          [14, 9],
          [5, 7],
        ],
        a,
      ],
      [
        [
          [-6, 3],
          [0, 0],
          [6, 3],
          [7, 12],
          [4, 18],
          [-4, 18],
          [-7, 12],
        ],
        a,
      ],
      [
        [
          [-3.6, 4],
          [3.6, 4],
          [4, 10],
          [0, 12.4],
          [-4, 10],
        ],
        c,
      ],
      [
        [
          [-5, 16.4],
          [-6.4, 22],
          [-1.6, 18.4],
        ],
        b,
      ],
      [
        [
          [5, 16.4],
          [6.4, 22],
          [1.6, 18.4],
        ],
        b,
      ],
      [ellipsePts(-2.4, 14.6, 2.2, 2.2, 12), "#fff3cf"],
      [ellipsePts(2.4, 14.6, 2.2, 2.2, 12), "#fff3cf"],
      eye(-2.2, 14.6, 1),
      eye(2.2, 14.6, 1),
      [
        [
          [-0.9, 13],
          [0.9, 13],
          [0, 10.8],
        ],
        "#e9a13b",
      ],
      ...helmet(0, 17.2, 1.35, ink ? "#8e2f2c" : "#e9dfcc", ink ? "#e9dcc0" : KIN),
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
  // one of the Lanternfolk: a cloak with a lit paper lantern for a head
  wick: ({ coat = "#8a5a6c", dark = false } = {}) => [
    [
      [
        [-4.6, 0],
        [4.6, 0],
        [2.4, 8.8],
        [-2.4, 8.8],
      ],
      coat,
    ],
    [
      [
        [0.6, 0],
        [4.6, 0],
        [2.4, 8.8],
        [0.9, 8.8],
      ],
      "#5d3c4c",
    ],
    [
      [
        [-3.6, 6.8],
        [3.6, 6.8],
        [2.6, 9.4],
        [-2.6, 9.4],
      ],
      "#c9763f",
    ],
    [rectPts(-3.6, 3.6, 7.2, 1.5), SHU],
    [
      [
        [-1.4, 9],
        [0.4, 5.1],
        [1.3, 5.1],
        [-0.3, 9],
      ],
      "#f7ecd6",
    ],
    [
      [
        [-2.8, 9.2],
        [2.8, 9.2],
        [4.4, 13],
        [2.6, 16.8],
        [-2.6, 16.8],
        [-4.4, 13],
      ],
      dark ? "#7d7488" : "#f6a94a",
      dark ? "" : "lamp",
    ],
    [
      [
        [-1.6, 9.2],
        [1.6, 9.2],
        [2.5, 13],
        [1.5, 16.8],
        [-1.5, 16.8],
        [-2.5, 13],
      ],
      dark ? "#8f8699" : "#ffd98a",
      dark ? "" : "lamp",
    ],
    [rectPts(-3, 16.6, 6, 1), "#6d4a36"],
    [rectPts(-0.35, 17.4, 0.7, 1.7), "#6d4a36"],
    eye(-0.3, 12.6, 0.62),
    eye(2, 12.6, 0.62),
  ],
  lantern: () => [
    [
      [
        [-2.6, 0],
        [2.6, 0],
        [3.8, 4],
        [2, 7.4],
        [-2, 7.4],
        [-3.8, 4],
      ],
      "#ffcf6b",
      "lamp",
    ],
    [rectPts(-2.1, 7.2, 4.2, 0.9), "#6d4a36"],
    [rectPts(-2.1, -0.7, 4.2, 0.8), "#6d4a36"],
  ],
  // the Hush: spilled ink with more in it than there should be
  hush: ({ eyes = true } = {}) => {
    const pts = [[-34, 0]];
    for (let i = 0; i <= 26; i++) {
      const u = i / 26;
      pts.push([-34 + u * 68, 3 + Math.sin(u * Math.PI) * 15 + Math.sin(i * 2.1) * 3.4 + (i % 5 === 2 ? 5 : 0)]);
    }
    pts.push([34, 0]);
    return [
      [pts, "#2b2140"],
      [pts.map(([x, y]) => [x * 0.8 + 2, y * 0.68]), "#1d1530"],
      ...(eyes
        ? [
            [ellipsePts(-3.6, 9.6, 1.9, 2.5, 12), "#f3e8ff"],
            [ellipsePts(3.8, 9.6, 1.9, 2.5, 12), "#f3e8ff"],
            eye(-3.2, 9.2, 0.9),
            eye(4.2, 9.2, 0.9),
          ]
        : []),
    ];
  },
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
  inkpot: ({ spilt = true } = {}) => [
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
        [-6, 0],
        [2, 0],
        [2.6, 5],
        [0.4, 7],
        [-4.4, 7],
        [-6.6, 5],
      ],
      "#6f86ad",
    ],
    [
      [
        [-4.6, 7],
        [0.6, 7],
        [1, 8.6],
        [-5, 8.6],
      ],
      "#8ea6c8",
    ],
    [
      [
        [-6, 0.6],
        [2, 0.6],
        [2.3, 3.6],
        [-6.3, 3.6],
      ],
      "#2b2140",
    ],
    [
      [
        [-1.4, 8],
        [8, 21],
        [10.4, 25],
        [5.4, 21.6],
        [-2.2, 8.4],
      ],
      "#fbf6ea",
    ],
    [
      [
        [-1.4, 8],
        [8, 21],
        [10.4, 25],
        [7, 21],
      ],
      "#dfd3bc",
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
  green: { sky: ["#74b6b2", "#e8f1ca"], light: "#f1f8ea", mist: "#deecce", orb: "#fff3b4", stars: 0 },
  dusk: { sky: ["#3f3468", "#ea9f88"], light: "#a08cc0", mist: "#c58a98", orb: "#ffc08c", stars: 0.5 },
  snow: { sky: ["#a4c5e6", "#f8f0e6"], light: "#f4f7fc", mist: "#eef2f7", orb: "#e8705c", stars: 0 },
  rose: { sky: ["#a2b6de", "#fcdccd"], light: "#fdeff0", mist: "#f8e0d8", orb: "#ee7f6c", stars: 0 },
  blue: { sky: ["#6ba4d6", "#dceff7"], light: "#ebf5fd", mist: "#dcedf5", orb: "#ffffff", stars: 0 },
  amber: { sky: ["#959bb4", "#f6dcb2"], light: "#efe8e2", mist: "#ecdcc4", orb: "#ffe4ac", stars: 0 },
  night: { sky: ["#141d3e", "#5a78a0"], light: "#7084b4", mist: "#6c82b0", orb: "#f1f5ff", stars: 1 },
  cave: { sky: ["#262c42", "#3a4360"], light: "#8b96b8", mist: "#2c3450", orb: null, stars: 0 },
  room: { sky: ["#3a2a3c", "#6d4a4c"], light: "#d8b8a0", mist: "#4a3440", orb: null, stars: 0 },
};
let uid = 0;

/**
 * Draw a scene. `sights`: [name, x, y, size]; `cast`: [figure, x, y, size, facing, options]; `lamps`: [x, y, size]
 * hung lanterns; `ground`: the colour of the near ground (null for none).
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
      `<circle cx="${ox}" cy="${H - oy}" r="26" fill="${h.orb}" opacity=".16"/><circle cx="${ox}" cy="${H - oy}" r="19" fill="${h.orb}" opacity=".22"/><circle cx="${ox}" cy="${H - oy}" r="12" fill="${h.orb}"/>`,
    );
  }
  const ridge = (base, amp, k, ph) => {
    const p = [[-4, -4]];
    for (let x = -4; x <= W + 4; x += 6)
      p.push([x, base + Math.sin(x * k + ph) * amp + Math.sin(x * k * 2.6 + ph * 2) * amp * 0.4]);
    p.push([W + 4, -4]);
    return p;
  };
  const layer = (pts, fill) => {
    // each sheet of paper: its shadow on the one behind, a pale cut edge, and its own colour
    out.push(
      poly(
        pts.map(([x, y]) => [x + 0.8, y + 2.2]),
        "#3a2a3c",
        ' opacity=".16"',
      ),
    );
    out.push(poly(pts, "#fffaf0", ' opacity=".85"'));
    out.push(
      poly(
        pts.map(([x, y]) => [x, y - 0.8]),
        fill,
      ),
    );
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
    out.push(poly([...up.map(([a, b]) => [mx + a, b]), ...up.map(([a, b]) => [mx - a, b]).reverse()], rock));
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
      out.push(
        `<rect x="${f1(cx - cw / 2)}" y="${f1(H - cy)}" width="${cw}" height="4.6" rx="2.3" fill="${ink("#fffaf0", 0.25)}" opacity=".9"/>`,
      );
    layer(ridge(52, 8, 0.045, seed), ink(cols[0], air[0]));
    const near = ridge(38, 5, 0.05, seed * 2.3);
    const grove = snow
      ? ["pine"]
      : hour === "gold"
        ? ["maple", "gold"]
        : hour === "green"
          ? ["leaf", "matsu"]
          : ["cherry"];
    for (let i = 0; i < 7; i++) {
      const [x, y] = near[2 + Math.floor(((i + r() * 0.8) / 7) * (near.length - 4))],
        k = 5 + r() * 3,
        kind = grove[i % grove.length],
        c = kind === "pine" ? "#6b8f84" : LEAVES[kind][i % 4];
      if (kind === "pine")
        for (let t = 0; t < 3; t++) {
          const w = k * (0.85 - t * 0.2),
            b = y + t * k * 0.55;
          out.push(
            poly(
              [
                [x - w, b],
                [x + w, b],
                [x, b + k],
              ],
              ink(c, 0.2),
            ),
          );
          out.push(
            poly(
              [
                [x - w * 0.5, b + k * 0.5],
                [x + w * 0.5, b + k * 0.5],
                [x, b + k],
              ],
              ink("#f4f8fd", 0.1),
            ),
          );
        }
      else {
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
    const day = !h.stars && hour !== "cave" && hour !== "room";
    for (const [pts] of parts)
      out.push(
        poly(
          at(pts).map(([a, b]) => [a + 0.7 * s, b - 0.5 * s]),
          "#2b1b26",
          ' opacity=".13"',
        ),
      );
    for (const [pts, c, k] of parts) {
      out.push(
        poly(at(pts), k === "lamp" ? c : lit(c, day ? h.light : lit("#ffffff", h.light, "#ffffff", 0.55), h.mist, 0)),
      );
      if (k === "lamp") halo(x, y + 12 * s, 16 * s);
    }
    if (name === "fox") halo(x + 2.4 * s * face, y + 4.6 * s, 6 * s);
  }
  return `<svg class="art${dim ? " dim" : ""}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${h.sky[0]}"/><stop offset=".75" stop-color="${h.sky[1]}"/></linearGradient><radialGradient id="${id}g"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".75"/><stop offset="1" stop-color="#ffb85a" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#${id}s)"/>${out.join("")}${glows.join("")}</svg>`;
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
    hour: "green",
    seed: 2,
    sights: [["mushrooms", 84, 36, 11]],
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
    seed: 4,
    sights: [
      ["lotus", 160, 34, 5.4],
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
      ["frogKing", 78, 34, 11],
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
      ["spires", 66, 34, 8.6],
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
      ["mushrooms", 56, 26, 6],
      ["spires", 140, 26, 6.4],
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
    seed: 4,
    sights: [["lotus", 160, 34, 5]],
    cast: [
      ["crane", 116, 58, 2.1],
      ["fox", 48, 14, 1.8],
    ],
    orbAt: [36, 104],
  },
  wings: {
    hour: "day",
    seed: 4,
    sights: [["lotus", 160, 34, 5]],
    cast: [["fox", 92, 52, 2.2, 1, { wings: true }]],
    orbAt: [36, 104],
  },
  heron: {
    hour: "dusk",
    seed: 7,
    ground: "#3a2c58",
    cast: [
      ["heron", 78, 8, 3, 1, { ink: true }],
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
      ["heron", 52, 8, 3],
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
    hour: "green",
    seed: 2,
    sights: [["mushrooms", 130, 34, 9]],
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
    sights: [["frogKing", 134, 32, 10]],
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
      ["inkpot", 74, 20, 3.4],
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
    sights: [["spires", 160, 26, 6]],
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
export function foxArt(c) {
  // (a portrait of one paper shows that paper; without one, what Kit wears)
  const pts = CAST.fox(c === undefined ? {} : { ...FOX, scarf: null, ...c });
  return `<svg class="kit" viewBox="-16 -21.5 28 24" aria-hidden="true">${pts.map(([p, col]) => `<path d="M${p.map(([x, y]) => `${f1(x)} ${f1(-y)}`).join("L")}Z" fill="${col}"/>`).join("")}</svg>`;
}
export const ART_IDS = { pages: Object.keys(PAGES), story: Object.keys(PLAY) };
