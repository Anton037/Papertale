// The inkfolk as paper puppets that stand upright: a robe of folded card, two legs that walk, a pale paper mask, and
// an arm that holds a blade or a spear. The wardens are the knights among them. Everything a fighter is about to do is
// said by its whole body: the weapon drawn back, the lean, the bent knees, and the flash at the weapon's tip.
import * as GFX from "../engine/index.js";
import { part, creatureMat, damp, clamp } from "./origami.js";
import { paperMat, glow, ellipsePts, shapeOf } from "./paper.js";
import { DUEL } from "../game/duelist.js";

const GOLD = "#ffc94d",
  VIOLET = "#b277ff";
const TELL = { gold: new GFX.Color(GOLD), violet: new GFX.Color(VIOLET) };
const PAPER = "#f4e9d2",
  PAPER_D = "#d9c7a2",
  STEEL = "#eef1f6",
  STEEL_D = "#a9b3c6",
  WOOD = "#7a5433",
  WOOD_D = "#583a24",
  BRASS = "#d9a441",
  RED = "#c8402f",
  RED_D = "#8e2a26";
// each class has its own clothes, so what somebody can do is told from afar: l, m, d are the robe's light, middle and
// dark folds. The plainer the cloth, the weaker the fighter; the elite wear one strong colour each
const DYE = {
  footman: {
    l: "#a08f86",
    m: "#7f6f6d",
    d: "#574a50",
    sash: "#4a3870",
    hat: "#c9a86a",
    hatD: "#9c7c48",
    leg: "#2a2028",
  },
  shield: { l: "#5a7a72", m: "#416058", d: "#2a423f", sash: BRASS, hat: "#33264f", hatD: "#1c1330", leg: "#141d1e" },
  archer: { l: "#7d8a4e", m: "#5d6a3b", d: "#3d4729", sash: BRASS, hat: "#33264f", hatD: "#1c1330", leg: "#1c1a18" },
  archerV: { l: "#8a5fae", m: "#694491", d: "#452a66", sash: VIOLET, hat: "#33264f", hatD: "#1c1330", leg: "#1a1226" },
  shinobi: { l: "#3b3850", m: "#282538", d: "#171522", sash: RED, hat: "#282538", hatD: "#171522", leg: "#12101a" },
  roller: { l: "#8f86b8", m: "#6e6599", d: "#4a4370", sash: VIOLET, hat: "#c9a86a", hatD: "#9c7c48", leg: "#241f38" },
  blade: { l: "#4a3870", m: "#33264f", d: "#1c1330", sash: RED, hat: "#8d6f9e", hatD: "#5d4674", leg: "#120c1e" },
  lancer: { l: "#3f5c8c", m: "#2b3f68", d: "#192644", sash: RED, hat: "#2b3f68", hatD: "#192644", leg: "#10182c" },
  master: { l: "#d2503a", m: "#a8332c", d: "#6d1f22", sash: BRASS, hat: PAPER, hatD: PAPER_D, leg: "#1c0f14" },
  still: { l: "#f1f1ea", m: "#cfd8e2", d: "#8d9cb8", sash: "#2f478c", hat: "#2f478c", hatD: "#1f2f63", leg: "#18203c" },
  shade: { l: "#4b2a5e", m: "#2a1638", d: "#130a1c", sash: "#d8323c", hat: "#2a1638", hatD: "#130a1c", leg: "#0c0712" },
  oni: { l: "#3f8f96", m: "#2b6a78", d: "#1a4452", sash: "#e0a53a", hat: "#241a2c", hatD: "#130d18", leg: "#1d4a56" },
  knight: { l: "#4a3870", m: "#33264f", d: "#1c1330", sash: RED, hat: "#33264f", hatD: "#1c1330", leg: "#120c1e" },
};
/** On the snowy pages the same clothes are washed out with frost. */
const frosted = (P) => {
  const o = {};
  for (const k in P)
    o[k] =
      `#${new GFX.Color(P[k]).lerp(new GFX.Color("#a9cdec"), k === "leg" ? 0.08 : k === "sash" || P === DYE.master ? 0.1 : 0.26).getHexString()}`;
  return o;
};
const ELITE = new Set(["master", "still", "shade", "oni"]);
const SIZE = {
  footman: 0.92,
  shield: 1,
  shinobi: 0.92,
  archer: 0.98,
  archerV: 0.98,
  roller: 1.04,
  master: 1.16,
  still: 1.12,
  oni: 1.46,
  knight: 1.32,
};

/** The bow of light a swing leaves behind, from angle a0 round to a1. */
function crescent(r, thick, a0, a1) {
  const out = [],
    N = 12;
  for (let i = 0; i <= N; i++) {
    const a = a0 + ((a1 - a0) * i) / N;
    out.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  for (let i = N; i >= 0; i--) {
    const k = i / N,
      a = a0 + (a1 - a0) * k,
      q = r - thick * Math.sin(k * Math.PI);
    out.push([Math.cos(a) * q, Math.sin(a) * q]);
  }
  return new GFX.ShapeGeometry(shapeOf(out));
}

const rect = (x0, y0, x1, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
/** What each class carries: its facets along +x from the hand, and how far off the tip is. */
function weapon(kind, mat) {
  const sword = (L, W, hilt = "#3a2430", guard = BRASS) => [
    { p: rect(-0.24, -0.04, 0.04, 0.04), c: hilt },
    { p: rect(0.02, -0.12, 0.08, 0.12), c: guard },
    // (a katana's slight bow: its back is hollow, its edge is the light side)
    {
      p: [
        [0.08, -W],
        [L * 0.55, -W * 0.7],
        [L * 0.94, W * 0.5],
        [L * 0.55, 0],
        [0.08, 0],
      ],
      c: STEEL_D,
    },
    {
      p: [
        [0.08, 0],
        [L * 0.55, W * 0.3],
        [L, W * 1.5],
        [L * 0.9, W * 1.7],
        [L * 0.5, W * 1.4],
        [0.08, W],
      ],
      c: STEEL,
    },
  ];
  const W = {
    footman: [
      0.95,
      [
        { p: rect(-0.18, -0.035, 0.2, 0.035), c: WOOD_D },
        {
          p: [
            [0.2, -0.05],
            [0.95, -0.06],
            [0.98, 0.03],
            [0.2, 0.0],
          ],
          c: WOOD,
        },
        {
          p: [
            [0.2, 0.0],
            [0.98, 0.03],
            [0.9, 0.07],
            [0.2, 0.05],
          ],
          c: "#a5794b",
        },
      ],
    ],
    shield: [0.95, sword(0.95, 0.06)],
    shinobi: [0.85, sword(0.85, 0.05, "#171522", "#54506a")],
    blade: [1.25, sword(1.25, 0.07)],
    master: [1.45, sword(1.45, 0.075, PAPER_D, BRASS)],
    still: [1.35, sword(1.35, 0.055, "#2f478c", PAPER_D)],
    shade: [1.05, sword(1.05, 0.06, "#130a1c", "#d8323c")],
    // an iron club, studded, wider at the end
    oni: [
      1.3,
      [
        { p: rect(-0.2, -0.045, 0.32, 0.045), c: RED_D },
        {
          p: [
            [0.3, -0.09],
            [1.3, -0.19],
            [1.36, 0],
            [0.3, 0],
          ],
          c: "#3a3646",
          d: 0.2,
        },
        {
          p: [
            [0.3, 0],
            [1.36, 0],
            [1.3, 0.19],
            [0.3, 0.09],
          ],
          c: "#5d586e",
          d: 0.2,
        },
        ...[0.5, 0.78, 1.06].flatMap((x) => [
          { p: ellipsePts(x, 0.07, 0.05, 0.05, 5), c: STEEL_D, d: 0.28 },
          { p: ellipsePts(x + 0.13, -0.08, 0.05, 0.05, 5), c: STEEL_D, d: 0.28 },
        ]),
      ],
    ],
    knight: [1.7, sword(1.7, 0.12)],
    lancer: [
      1.75,
      [
        { p: rect(-0.95, -0.03, 1.4, 0.03), c: "#6b4a2f" },
        {
          p: [
            [1.32, -0.11],
            [1.85, 0],
            [1.32, 0],
          ],
          c: STEEL_D,
        },
        {
          p: [
            [1.32, 0],
            [1.85, 0],
            [1.32, 0.11],
          ],
          c: STEEL,
        },
        {
          p: [
            [1.3, -0.02],
            [1.18, -0.3],
            [1.08, -0.02],
          ],
          c: RED,
        },
      ],
    ],
  };
  // an archer's bow, held upright across the arm, taller above the hand than below it
  const limb = [
    [0.02, 0],
    [0.06, 0.35],
    [-0.02, 0.7],
    [-0.2, 1.0],
    [-0.16, 1.04],
    [0.04, 0.73],
    [0.12, 0.36],
    [0.09, 0],
  ];
  const lower = [
    [0.02, 0],
    [0.05, -0.24],
    [-0.04, -0.46],
    [-0.2, -0.62],
    [-0.16, -0.66],
    [0.02, -0.48],
    [0.11, -0.25],
    [0.09, 0],
  ];
  const bow = [
    0.55,
    [
      { p: limb, c: "#a5492f" },
      { p: lower, c: "#7c3524" },
      { p: rect(0.0, -0.09, 0.11, 0.09), c: BRASS },
    ],
  ];
  W.archer = W.archerV = bow;
  // a roller has a snowball ready on its palm
  W.roller = [
    0.2,
    [
      { p: ellipsePts(0.16, 0.14, 0.27, 0.26, 9), c: "#e4ebf6", d: 0.4 },
      { p: ellipsePts(0.13, 0.2, 0.17, 0.15, 7), c: "#ffffff", d: 0.44 },
    ],
  ];
  const [tip, facets] = W[kind];
  return { tip, g: part(facets, mat, { depth: 0.05 }) };
}

/** Everything a class wears on its head, behind and before the mask. */
function headFacets(kind, P, frost) {
  const cone = (y, r, h, c = P.hat, d = P.hatD) => [
    {
      p: [
        [-r, y],
        [-0.02, y + h],
        [0.05, y - 0.03],
      ],
      c,
      d: 0.42,
    },
    {
      p: [
        [-0.02, y + h],
        [r * 1.06, y - 0.04],
        [0.05, y - 0.03],
      ],
      c: d,
      d: 0.42,
    },
  ];
  const band = (c) => [
    { p: rect(-0.24, 0.13, 0.24, 0.21), c, d: 0.36 },
    {
      p: [
        [-0.22, 0.2],
        [-0.5, 0.28],
        [-0.46, 0.18],
        [-0.22, 0.14],
      ],
      c,
      d: 0.04,
    },
  ];
  const hair = (c, d) => [
    {
      p: [
        [-0.26, 0.02],
        [-0.24, 0.26],
        [0.02, 0.36],
        [0.24, 0.24],
        [0.2, 0.14],
        [-0.1, 0.18],
      ],
      c,
      d,
    },
  ];
  switch (kind) {
    case "footman":
      // a flat soldier's hat with a red dot
      return [...cone(0.16, 0.4, 0.2), { p: ellipsePts(0.0, 0.23, 0.05, 0.045, 7), c: RED, z: 0.01, d: 0.44 }];
    case "blade":
      return cone(0.17, 0.5, 0.33);
    case "roller":
      return cone(0.12, 0.46, 0.36);
    case "shield":
      return [
        {
          p: [
            [-0.27, 0.06],
            [-0.24, 0.3],
            [0.02, 0.36],
            [0.25, 0.27],
            [0.25, 0.14],
          ],
          c: P.hat,
          d: 0.42,
        },
        { p: rect(-0.27, 0.08, 0.27, 0.15), c: BRASS, d: 0.44 },
      ];
    case "archer":
    case "archerV":
      // a tall black cap, tied on with the colour of what it shoots
      return [
        {
          p: [
            [-0.24, 0.14],
            [-0.2, 0.44],
            [-0.02, 0.56],
            [0.06, 0.16],
          ],
          c: P.hat,
          d: 0.34,
        },
        {
          p: [
            [-0.02, 0.56],
            [0.2, 0.34],
            [0.24, 0.14],
            [0.06, 0.16],
          ],
          c: P.hatD,
          d: 0.34,
        },
        ...band(kind === "archer" ? GOLD : VIOLET),
      ];
    case "shinobi":
      return [
        {
          p: [
            [-0.27, -0.24],
            [-0.28, 0.2],
            [0.0, 0.34],
            [0.0, 0.12],
            [-0.12, -0.24],
          ],
          c: P.m,
          d: 0.42,
        },
        {
          p: [
            [0.0, 0.34],
            [0.26, 0.2],
            [0.24, 0.12],
            [0.0, 0.12],
          ],
          c: P.l,
          d: 0.42,
        },
        // all but the eyes is wrapped
        {
          p: [
            [-0.18, -0.02],
            [0.23, -0.02],
            [0.18, -0.24],
            [-0.1, -0.24],
          ],
          c: P.d,
          d: 0.44,
        },
      ];
    case "lancer":
      return [
        {
          p: [
            [-0.26, -0.1],
            [-0.3, 0.26],
            [0.02, 0.44],
            [0.0, 0.12],
          ],
          c: P.m,
          d: 0.42,
        },
        {
          p: [
            [0.02, 0.44],
            [0.26, 0.24],
            [0.0, 0.12],
          ],
          c: P.l,
          d: 0.42,
        },
        {
          p: [
            [-0.02, 0.4],
            [-0.42, 0.66],
            [-0.24, 0.34],
          ],
          c: P.sash,
          d: 0.1,
        },
      ];
    case "master":
      // white hair, long down the back and tied up on top, and a red face under it
      return [
        {
          p: [
            [-0.2, 0.2],
            [-0.42, 0.0],
            [-0.5, -0.5],
            [-0.34, -0.42],
            [-0.18, -0.1],
          ],
          c: P.hatD,
          z: -0.12,
          d: 0.1,
        },
        ...hair(P.hat, 0.42),
        {
          p: [
            [-0.06, 0.32],
            [-0.3, 0.5],
            [-0.12, 0.62],
            [0.06, 0.36],
          ],
          c: P.hat,
          d: 0.14,
        },
        { p: rect(-0.1, 0.3, 0.06, 0.37), c: BRASS, d: 0.2 },
        {
          p: [
            [0.05, -0.12],
            [0.2, -0.1],
            [0.14, -0.4],
            [0.02, -0.26],
          ],
          c: P.hat,
          d: 0.44,
        },
      ];
    case "still":
      // a wide hat pulled down over the eyes
      return [...cone(0.1, 0.56, 0.3), { p: rect(-0.18, -0.24, 0.16, -0.17), c: P.sash, d: 0.44 }];
    case "shade":
      // a deep hood, torn at the back, and nothing in it but the eyes
      return [
        {
          p: [
            [-0.3, -0.3],
            [-0.34, 0.16],
            [-0.12, 0.42],
            [0.02, 0.16],
            [-0.12, -0.2],
          ],
          c: P.m,
          d: 0.42,
        },
        {
          p: [
            [-0.12, 0.42],
            [0.3, 0.24],
            [0.26, 0.12],
            [0.02, 0.16],
          ],
          c: P.l,
          d: 0.42,
        },
        {
          p: [
            [-0.3, 0.1],
            [-0.7, 0.02],
            [-0.5, -0.12],
            [-0.64, -0.34],
            [-0.28, -0.26],
          ],
          c: P.d,
          z: -0.12,
          d: 0.06,
        },
      ];
    case "oni":
      // a wild mane and two bone horns
      return [
        {
          p: [
            [-0.26, 0.24],
            [-0.52, 0.2],
            [-0.36, 0.04],
            [-0.52, -0.12],
            [-0.32, -0.16],
            [-0.36, -0.36],
            [-0.14, -0.2],
          ],
          c: P.hat,
          z: -0.1,
          d: 0.16,
        },
        ...hair(P.hat, 0.42),
        {
          p: [
            [-0.16, 0.24],
            [-0.26, 0.48],
            [-0.14, 0.66],
            [0.0, 0.3],
          ],
          c: "#e6d8b4",
          d: 0.12,
        },
        {
          p: [
            [0.1, 0.28],
            [0.22, 0.5],
            [0.38, 0.6],
            [0.26, 0.22],
          ],
          c: "#cdb98c",
          d: 0.12,
        },
      ];
    default: {
      // a warden's helmet: a wide neck guard, a brass crescent and horns
      const horn = frost ? "#cfeefc" : "#e6d8b4",
        hornD = frost ? "#9fd3ee" : "#b8a176";
      return [
        {
          p: [
            [-0.2, 0.12],
            [-0.56, -0.12],
            [-0.4, -0.24],
            [-0.14, -0.06],
          ],
          c: P.l,
          d: 0.4,
        },
        {
          p: [
            [-0.3, 0.0],
            [-0.3, 0.24],
            [0.0, 0.42],
            [0.02, 0.12],
          ],
          c: P.m,
          d: 0.42,
        },
        {
          p: [
            [0.0, 0.42],
            [0.3, 0.22],
            [0.02, 0.12],
          ],
          c: P.l,
          d: 0.42,
        },
        { p: rect(-0.3, 0.1, 0.32, 0.17), c: RED, d: 0.44 },
        {
          p: [
            [0.02, 0.24],
            [-0.32, 0.5],
            [-0.42, 0.88],
            [-0.16, 0.54],
            [0.06, 0.38],
          ],
          c: horn,
          d: 0.1,
        },
        {
          p: [
            [0.1, 0.24],
            [0.4, 0.46],
            [0.54, 0.84],
            [0.28, 0.54],
            [0.08, 0.38],
          ],
          c: hornD,
          d: 0.1,
        },
        { p: ellipsePts(0.08, 0.3, 0.1, 0.1, 8), c: BRASS, d: 0.5 },
      ];
    }
  }
}

/** A sleeve plate of laced rows, as the wardens and the shield bearers wear. */
const plates = (x, w, c, d, rows = 3) =>
  Array.from({ length: rows }, (_, i) => ({
    p: rect(x - w * (1 + i * 0.12), 0.56 - i * 0.12, x + w * (1 + i * 0.12), 0.67 - i * 0.12),
    c: i % 2 ? d : c,
  }));

/** A three-comma crest, `r` across, as the houses wear it. */
const crest = (x, y, r, c, z) => [
  ...[0, 1, 2].map((i) => {
    const a = 0.5 + i * 2.09;
    return { p: ellipsePts(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.46, r * 0.36, 6, a), c, z };
  }),
];
/** The cloth's small work, class by class: hems, pleats, crests, straw, shoulder wings, a sheath at the hip. */
function trimmings(kind, P, w, frost) {
  const pale = frost ? "#eef6ff" : PAPER,
    out = [];
  const pleats = (c) => {
    for (const x of [-0.24, -0.02, 0.22])
      out.push({
        p: [
          [x * 0.6 * w, 0.1],
          [x * 0.6 * w + 0.025, 0.1],
          [x * 1.25 * w + 0.035, -0.12],
          [x * 1.25 * w, -0.12],
        ],
        c,
        z: 0.012,
      });
  };
  // the pale edge of the under-robe, where the chest crosses over
  const collar = (c) =>
    out.push({
      p: [
        [0.0, 0.2],
        [0.05, 0.2],
        [0.17, 0.62],
        [0.09, 0.62],
      ],
      c,
      z: 0.012,
    });
  // stiff shoulder wings, as worn at court
  const wings = (c, d) =>
    out.push(
      {
        p: [
          [-0.08, 0.66],
          [-0.52, 0.6],
          [-0.4, 0.46],
          [-0.1, 0.3],
        ],
        c: d,
        z: -0.02,
        d: 0.36,
      },
      {
        p: [
          [0.14, 0.66],
          [0.46, 0.58],
          [0.36, 0.46],
          [0.14, 0.32],
        ],
        c,
        z: 0.02,
        d: 0.34,
      },
    );
  const sheath = (c) =>
    out.push(
      {
        p: [
          [-0.82, -0.2],
          [-0.77, -0.27],
          [0.16, 0.12],
          [0.13, 0.19],
        ],
        c,
        z: 0.16,
        d: 0.05,
      },
      {
        p: [
          [-0.82, -0.2],
          [-0.77, -0.27],
          [-0.68, -0.23],
          [-0.73, -0.16],
        ],
        c: BRASS,
        z: 0.17,
        d: 0.05,
      },
    );
  // layers of straw over the shoulders, against rain and snow
  const straw = (c, d) => {
    for (let k = 0; k < 2; k++) {
      const y = 0.68 - k * 0.15,
        r = 0.3 * w + k * 0.09,
        pts = [
          [r * 0.6, y],
          [-r * 0.6, y],
        ];
      for (let i = 0; i <= 8; i++) pts.push([-r + (i / 8) * r * 2, y - 0.2 - (i % 2 ? 0.09 : 0)]);
      out.push({ p: pts, c: k ? c : d, z: 0.05 - k * 0.02, d: 0.36 });
    }
  };
  switch (kind) {
    case "footman":
      straw("#c9a86a", "#b08d52");
      break;
    case "roller":
      straw(frost ? "#dfe9f4" : "#c9a86a", frost ? "#c2d2e4" : "#b08d52");
      break;
    case "blade":
      pleats(P.d);
      collar(pale);
      sheath(P.leg);
      out.push(...crest(-0.11, 0.48, 0.085, pale, 0.014));
      break;
    case "lancer":
      collar(pale);
      for (let i = 0; i < 2; i++)
        out.push({ p: rect(-0.24, 0.27 + i * 0.1, 0.2, 0.31 + i * 0.1), c: i ? RED : BRASS, z: 0.014 });
      out.push(...plates(-0.3, 0.12, P.l, P.d));
      break;
    case "archer":
    case "archerV":
      collar(pale);
      // the guard over the bow shoulder
      out.push(...plates(0.28, 0.11, P.l, P.sash, 2).map((q) => ({ ...q, z: 0.04 })));
      break;
    case "master":
      pleats(BRASS);
      wings("#e06a4c", RED_D);
      out.push(...crest(0.33, 0.55, 0.075, BRASS, 0.05));
      break;
    case "still":
      pleats("#a9b7cc");
      wings("#3a56a6", "#22356e");
      out.push(...crest(0.31, 0.55, 0.075, pale, 0.05));
      break;
    case "shinobi":
      // bandages round the middle, and a small pouch
      for (let i = 0; i < 3; i++)
        out.push({ p: rect(-0.17, 0.24 + i * 0.08, 0.17, 0.262 + i * 0.08), c: P.l, z: 0.012 });
      out.push({ p: rect(-0.24, 0.0, -0.08, 0.12), c: WOOD_D, z: 0.03 });
      break;
  }
  return out;
}

/** One of the inkfolk, by class ("knight" is a warden). About 1.6 high before its scale. */
export function buildFighter(kind, frost) {
  const P = frost ? frosted(DYE[kind]) : DYE[kind];
  const mat = creatureMat({ rough: 0.5 });
  const steel = creatureMat({ rough: 0.35 });
  const root = new GFX.Group(),
    fig = new GFX.Group(); // (the figure is scaled inside, since the puppet's own scale turns it round)
  root.add(fig);
  const knight = kind === "knight",
    heavy = knight || kind === "shield" || kind === "roller" || kind === "oni";
  fig.scale.setScalar(SIZE[kind] || 1.06);
  const leg = (z) =>
    part(
      [
        {
          p: [
            [-0.1, 0.05],
            [0.1, 0.05],
            [0.07, -0.52],
            [-0.07, -0.52],
          ],
          c: P.leg,
        },
        { p: rect(-0.08, -0.46, 0.08, -0.26), c: P.d, d: 0.14 },
        {
          p: [
            [-0.08, -0.5],
            [0.2, -0.5],
            [0.16, -0.6],
            [-0.1, -0.6],
          ],
          c: P.d,
        },
      ],
      mat,
      { py: 0.6, pz: z, depth: 0.1 },
    );
  const legN = leg(0.1),
    legF = leg(-0.12);
  fig.add(legN, legF);
  // everything over the hips leans as one
  const torso = new GFX.Group();
  torso.position.y = 0.58;
  fig.add(torso);
  const w = heavy ? (kind === "oni" ? 1.35 : 1.22) : kind === "shinobi" ? 0.86 : 1;
  const hem = kind === "shinobi" || kind === "footman" ? 0.55 : 1; // (the light-footed wear short tunics)
  const body = [
    // the skirt of the robe, in three folds
    {
      p: [
        [-0.38 * w * hem, -0.12],
        [-0.1, -0.18],
        [-0.06, 0.14],
        [-0.2 * w, 0.14],
      ],
      c: P.m,
    },
    {
      p: [
        [-0.1, -0.18],
        [0.16, -0.09],
        [0.1, 0.14],
        [-0.06, 0.14],
      ],
      c: P.d,
    },
    {
      p: [
        [0.16, -0.09],
        [0.38 * w * hem, -0.15],
        [0.2 * w, 0.14],
        [0.1, 0.14],
      ],
      c: P.l,
    },
    // the chest, crossed over
    {
      p: [
        [-0.2 * w, 0.14],
        [0.02, 0.14],
        [0.12, 0.62],
        [-0.24 * w, 0.62],
      ],
      c: P.m,
    },
    {
      p: [
        [0.02, 0.14],
        [0.2 * w, 0.14],
        [0.26 * w, 0.62],
        [0.12, 0.62],
      ],
      c: P.l,
    },
    { p: rect(-0.21 * w, 0.1, 0.21 * w, 0.2), c: P.sash },
  ];
  if (kind === "master")
    // a gold hem, and a second sword through the belt
    body.push(
      {
        p: [
          [0.02, 0.2],
          [0.07, 0.2],
          [0.17, 0.62],
          [0.1, 0.62],
        ],
        c: BRASS,
      },
      {
        p: [
          [-0.72, -0.12],
          [-0.68, -0.18],
          [0.14, 0.16],
          [0.12, 0.22],
        ],
        c: "#241f2b",
        z: 0.14,
      },
    );
  if (kind === "archer" || kind === "archerV")
    // the quiver on its back
    body.push(
      {
        p: [
          [-0.5, 0.62],
          [-0.32, 0.74],
          [-0.12, 0.2],
          [-0.24, 0.12],
        ],
        c: WOOD_D,
        z: -0.16,
        d: 0.12,
      },
      {
        p: [
          [-0.6, 0.9],
          [-0.44, 1.0],
          [-0.34, 0.72],
          [-0.48, 0.64],
        ],
        c: PAPER,
        z: -0.17,
        d: 0.04,
      },
    );
  if (kind === "oni")
    // bare chested, but for a string of beads, and a spotted hide round its hips
    body.push(
      { p: rect(-0.3, -0.02, 0.3, 0.12), c: P.sash, z: 0.02 },
      ...[-0.2, -0.02, 0.17].map((x) => ({ p: ellipsePts(x, 0.05, 0.04, 0.03, 5), c: P.hat, z: 0.04 })),
      ...[-0.2, -0.08, 0.05, 0.18].map((x, i) => ({
        p: ellipsePts(x, i % 3 ? 0.44 : 0.52, 0.055, 0.055, 6),
        c: RED,
        z: 0.03,
      })),
    );
  if (heavy && kind !== "roller" && kind !== "oni") {
    // laced armour: rows across the chest and on the shoulders
    for (let i = 0; i < 3; i++)
      body.push({ p: rect(-0.2 * w, 0.24 + i * 0.12, 0.22 * w, 0.32 + i * 0.12), c: i % 2 ? P.d : P.l, z: 0.01 });
    if (knight)
      body.push(...plates(-0.34, 0.15, P.l, RED_D), ...plates(0.36, 0.15, P.l, RED_D).map((f) => ({ ...f, z: 0.04 })));
  }
  if (kind === "roller")
    body.push({ p: ellipsePts(0, 0.3, 0.3, 0.3, 9), c: P.m }, { p: ellipsePts(0.08, 0.28, 0.2, 0.22, 8), c: P.l });
  body.push(...trimmings(kind, P, w, frost));
  torso.add(part(body, mat, { depth: heavy ? 0.42 : 0.3 }));
  // a standard on its back, with the crest of its house: whoever carries one is worth a duel
  let flag = null;
  if (knight || kind === "lancer") {
    const c = frost ? "#3f6fae" : RED,
      h = knight ? 1.5 : 1.35;
    flag = part(
      [
        { p: rect(-0.025, 0, 0.025, h + 0.06), c: WOOD_D, d: 0.05 },
        { p: rect(-0.44, h - 0.03, 0.03, h + 0.02), c: WOOD_D, d: 0.05 },
        {
          p: [
            [-0.42, h - 0.03],
            [-0.02, h - 0.03],
            [-0.02, h - 0.84],
            [-0.2, h - 0.9],
            [-0.42, h - 0.82],
          ],
          c: PAPER,
          z: -0.01,
        },
        { p: rect(-0.42, h - 0.2, -0.02, h - 0.03), c, z: 0.012 },
        { p: rect(-0.42, h - 0.8, -0.02, h - 0.74), c, z: 0.012 },
        ...crest(-0.22, h - 0.46, 0.15, c, 0.014),
      ],
      mat,
      { px: -0.16, py: 0.2, pz: -0.24, depth: 0.03 },
    );
    torso.add(flag);
  }
  // a sword at rest is in its sheath, through the belt
  if (kind === "still")
    torso.add(
      part(
        [
          {
            p: [
              [0.2, 0.24],
              [-1.06, -0.38],
              [-1.02, -0.46],
              [0.24, 0.14],
            ],
            c: P.hatD,
          },
          { p: rect(0.13, 0.1, 0.25, 0.26), c: BRASS },
        ],
        mat,
        { pz: 0.42, depth: 0.05 },
      ),
    );
  // the ends of the sash stream behind (a shinobi's scarf is longer than it is)
  const long = kind === "shinobi" ? 1.7 : 1;
  const ribbon = part(
    [
      {
        p: [
          [0, 0.04],
          [-0.34 * long, 0.0],
          [-0.62 * long, -0.12],
          [-0.34 * long, -0.09],
          [0, -0.05],
        ],
        c: P.sash,
      },
      {
        p: [
          [0, 0.0],
          [-0.26 * long, -0.14],
          [-0.44 * long, -0.34],
          [-0.2 * long, -0.2],
        ],
        c: P.sash === RED ? RED_D : P.d,
      },
    ],
    mat,
    { px: -0.18, py: kind === "shinobi" ? 0.6 : 0.15, pz: -0.1, depth: 0.03 },
  );
  torso.add(ribbon);
  // the far arm: loose, or a hand on the shaft; a shield bearer's holds its shield before it
  const arm = (z, c, more = []) =>
    part(
      [
        {
          p: [
            [-0.03, -0.09],
            [0.36, -0.07],
            [0.36, 0.06],
            [-0.03, 0.1],
          ],
          c,
        },
        { p: ellipsePts(0.4, 0, 0.075, 0.07, 6), c: P.leg },
        ...more,
      ],
      mat,
      { py: 0.54, pz: z, depth: 0.12 },
    );
  const armF = arm(-0.2, P.d),
    armN = arm(0.24, P.l);
  torso.add(armF, armN);
  let board = null;
  if (kind === "shield") {
    // a tall board with a crest on it, carried in front
    board = part(
      [
        {
          p: [
            [-0.13, -0.62],
            [0.1, -0.62],
            [0.1, 0.6],
            [-0.02, 0.68],
            [-0.13, 0.6],
          ],
          c: WOOD,
          d: 0.5,
        },
        { p: rect(-0.15, 0.38, 0.12, 0.46), c: P.hatD, d: 0.54 },
        { p: rect(-0.15, -0.46, 0.12, -0.38), c: P.hatD, d: 0.54 },
        { p: ellipsePts(-0.01, 0, 0.09, 0.16, 8), c: BRASS, d: 0.56 },
      ],
      mat,
      { px: 0.5, py: 0.12, pz: 0.1 },
    );
    torso.add(board);
  }
  const W = weapon(kind, steel);
  W.g.position.set(0.4, 0, 0.08);
  armN.add(W.g);
  // a nocked arrow and the drawn string
  let nock = null;
  if (kind === "archer" || kind === "archerV") {
    nock = part(
      [
        { p: rect(-0.55, -0.012, 0.35, 0.012), c: WOOD },
        {
          p: [
            [0.33, -0.06],
            [0.5, 0],
            [0.33, 0.06],
          ],
          c: kind === "archer" ? GOLD : VIOLET,
        },
        {
          p: [
            [-0.55, 0],
            [-0.62, 0.07],
            [-0.44, 0.02],
          ],
          c: PAPER,
        },
        {
          p: [
            [-0.55, 0],
            [-0.62, -0.07],
            [-0.44, -0.02],
          ],
          c: PAPER_D,
        },
      ],
      steel,
      { px: 0.1, depth: 0.03 },
    );
    nock.visible = false;
    W.g.add(nock);
  }
  const tip = glow(GOLD, 1.5, 0);
  tip.position.set(W.tip * 0.85, 0, 0.2);
  tip.visible = false;
  W.g.add(tip);

  // the head: a plain paper mask under a hat, a hood or a horned helm
  const head = new GFX.Group();
  head.position.set(0.03, 0.74, 0);
  torso.add(head);
  const face = { master: ["#c23a30", "#8e2a26"], shade: ["#1d1028", "#130a1c"], oni: [P.l, P.m] }[kind] || [
    PAPER,
    PAPER_D,
  ];
  const maskF = [
    {
      p: [
        [-0.2, 0.15],
        [0.04, 0.17],
        [0.03, -0.24],
        [-0.15, -0.1],
      ],
      c: face[0],
    },
    {
      p: [
        [0.04, 0.17],
        [0.2, 0.13],
        [0.17, -0.1],
        [0.03, -0.24],
      ],
      c: face[1],
    },
  ];
  if (kind === "master")
    // a demon's mask: bared teeth
    maskF.push({
      p: [
        [-0.08, -0.08],
        [0.14, -0.07],
        [0.09, -0.15],
        [-0.04, -0.15],
      ],
      c: PAPER,
    });
  if (kind === "oni")
    // tusks from the lower jaw
    maskF.push(
      {
        p: [
          [-0.08, -0.12],
          [-0.02, -0.12],
          [-0.06, 0.0],
        ],
        c: PAPER,
      },
      {
        p: [
          [0.08, -0.13],
          [0.14, -0.12],
          [0.13, 0.0],
        ],
        c: PAPER,
      },
    );
  const skull = { p: ellipsePts(0, 0.06, 0.22, 0.24, 9), c: kind === "master" ? P.hatD : P.d, d: 0.3 };
  const MX = 0.07,
    MY = 0.04,
    MZ = 0.2;
  // a warden's mask is its own piece (it cracks and slips off); everyone else's is one piece with the head
  const inHead = knight ? [] : maskF.map((q) => ({ ...q, p: q.p.map(([x, y]) => [x + MX, y + MY]), z: MZ, d: 0.05 }));
  head.add(part([skull, ...inHead, ...headFacets(kind, P, frost).map((q) => ({ ...q, z: (q.z || 0) + 0.04 }))], mat));
  const mask = new GFX.Group();
  mask.position.set(MX, MY, MZ);
  head.add(mask);
  if (knight) mask.add(part(maskF, creatureMat({ rough: 0.8 }), { depth: 0.05 }));
  // two slits that light up with the colour of what is coming
  const eyeM = paperMat(kind === "shade" ? "#ff4a4a" : "#2a1a3a", { emissive: "#ffffff", emissiveIntensity: 0 });
  const slits = new GFX.Mesh(
    GFX.mergeGeometries(
      [
        [
          [-0.12, 0.06],
          [-0.13, 0.02],
          [-0.03, -0.01],
          [-0.02, 0.03],
        ],
        [
          [0.05, 0.03],
          [0.06, -0.01],
          [0.15, 0.02],
          [0.15, 0.06],
        ],
      ].map((q) => new GFX.ShapeGeometry(shapeOf(q))),
    ),
    eyeM,
  );
  slits.position.z = 0.07;
  mask.add(slits);
  const crackM = new GFX.UnlitMaterial({ color: "#2b1a10" });
  const cracks = (
    knight
      ? [
          [-0.14, 0.15, -0.03, -0.02],
          [0.18, 0.09, 0.03, -0.06],
          [0.02, -0.22, 0.03, 0.02],
        ]
      : []
  ).map(([x0, y0, x1, y1]) => {
    const m = new GFX.Mesh(new GFX.PlaneGeometry(Math.hypot(x1 - x0, y1 - y0), 0.026), crackM);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.08);
    m.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    m.visible = false;
    mask.add(m);
    return m;
  });

  // the light a swing leaves: one bow for a cut, one long streak for a thrust
  const trailM = new GFX.UnlitMaterial({ color: "#fff0c0", transparent: true, opacity: 0, depthWrite: false });
  const trail = new GFX.Mesh(crescent(1.7, 0.55, -0.75, 1.75), trailM);
  trail.position.set(0.05, 0.5, 0.5);
  trail.visible = false;
  const streak = new GFX.Mesh(
    new GFX.ShapeGeometry(
      shapeOf([
        [0, 0],
        [1.4, 0.09],
        [2.9, 0],
        [1.4, -0.09],
      ]),
    ),
    trailM,
  );
  streak.position.set(0.3, 0.52, 0.5);
  streak.visible = false;
  torso.add(trail, streak);

  // how much ink it has left
  const bar = new GFX.Group();
  const bw = knight ? 1.6 : ELITE.has(kind) ? 1.2 : 0.9;
  const back = new GFX.Mesh(new GFX.PlaneGeometry(bw + 0.1, 0.16), new GFX.UnlitMaterial({ color: "#1a1222" }));
  const fill = new GFX.Mesh(
    new GFX.PlaneGeometry(bw, 0.08),
    new GFX.UnlitMaterial({ color: frost ? "#9fd3ee" : "#b48cff" }),
  );
  fill.position.z = 0.01;
  bar.add(back, fill);
  bar.position.set(0, knight ? 2.95 : kind === "oni" ? 2.9 : ELITE.has(kind) ? 2.4 : 2.1, 0.6);
  bar.visible = false;
  root.add(bar);
  // a storm's string: a seal over its head for every blow in it, and each blow that is answered puts one out
  let seals = null;
  if (kind === "master") {
    const on = new GFX.UnlitMaterial({ color: GOLD }),
      off = new GFX.UnlitMaterial({ color: "#3a2430" }),
      seal = new GFX.ShapeGeometry(
        shapeOf([
          [0, -0.15],
          [0.12, 0],
          [0, 0.15],
          [-0.12, 0],
        ]),
      );
    seals = { on, off, list: Array.from({ length: 5 }, () => new GFX.Mesh(seal, on)) };
    for (const m of seals.list) bar.add(m);
  }
  // a shade is smoke before it is anything else, with two eyes that open in it
  let smoke = null;
  if (kind === "shade") {
    const g = new GFX.Group();
    const puffs = [0, 1, 2, 3, 4].map((i) => {
      const m = part([{ p: ellipsePts(0, 0, 0.42, 0.36, 8), c: i % 2 ? P.m : P.l }], mat, { depth: 0.1 });
      g.add(m);
      return m;
    });
    const eyes = [0.02, 0.22].map((x) => {
      const m = glow("#ff4a4a", 0.7, 0);
      m.position.set(x, 1.32, 0.5);
      g.add(m);
      return m;
    });
    g.visible = false;
    root.add(g);
    smoke = { g, puffs, eyes };
  }
  return {
    root,
    fig,
    mat,
    torso,
    head,
    legN,
    legF,
    armN,
    armF,
    weapon: W.g,
    tip,
    mask,
    eyeM,
    seals,
    smoke,
    board,
    nock,
    cracks,
    ribbon,
    flag,
    trail,
    streak,
    trailM,
    bar,
    bw,
    fill,
    type: kind,
    // where every joint is now; each frame they close in on the pose asked for
    j: { arm: -1.2, wpn: -0.9, off: -1.4, lean: 0, dip: 0, n: 0, f: 0, nod: 0 },
    ph: 0,
  };
}

// arm: where the weapon arm points; wpn: where the weapon points (both from straight ahead, up is positive);
// off: the other arm; lean: the body (back is positive); dip: how far the knees bend; n, f: the near and far leg
const at = (arm, wpn, off, lean, dip = 0, n = 0, f = 0, nod = 0) => ({ arm, wpn, off, lean, dip, n, f, nod });
const POSES = {
  blade: {
    idle: at(-1.35, -1.0, -1.5, 0.02),
    guard: at(0.25, 1.25, -0.2, 0.04, 0.05, 0.22, -0.28),
    wind: at(2.1, 2.7, 0.3, 0.2, 0.1, 0.3, -0.4),
    strike: at(-0.35, -0.55, -2.2, -0.32, 0.12, 0.65, -0.6),
    coil: at(2.9, 0.12, 0.35, 0.1, 0.2, 0.45, -0.6),
    lunge: at(0.0, 0.0, -2.8, -0.42, 0.14, 0.85, -0.85),
  },
  lancer: {
    idle: at(-0.2, 1.5, -1.5, 0.02),
    guard: at(-0.35, 0.22, -0.15, 0.05, 0.06, 0.25, -0.3),
    wind: at(3.0, 0.1, 0.1, 0.18, 0.12, 0.35, -0.5),
    strike: at(0.02, 0.0, -2.7, -0.34, 0.14, 0.8, -0.75),
    coil: at(2.9, 0.05, 0.1, 0.12, 0.22, 0.5, -0.65),
    lunge: at(0.02, 0.0, -2.8, -0.42, 0.14, 0.85, -0.85),
  },
  knight: {
    idle: at(-0.9, -1.45, -1.2, 0.02),
    guard: at(0.35, 1.2, 0.2, 0.04, 0.05, 0.25, -0.3),
    wind: at(2.3, 2.75, 1.7, 0.24, 0.14, 0.35, -0.5),
    strike: at(-0.3, -0.45, -0.6, -0.36, 0.16, 0.8, -0.75),
    coil: at(2.7, 2.2, 1.7, 0.2, 0.18, 0.4, -0.55),
    lunge: at(-0.05, -0.1, -0.5, -0.45, 0.14, 0.9, -0.9),
  },
};
// the footman holds its stick low and winds up like a woodcutter; the shield bearer keeps its board up; a master waits
// with the blade drawn back beside its head
POSES.footman = {
  ...POSES.blade,
  idle: at(-0.9, 0.9, -1.4, 0.03),
  guard: at(-0.55, 0.5, -1.1, -0.06, 0.06, 0.25, -0.25),
  wind: at(2.3, 2.9, 1.9, 0.26, 0.08, 0.3, -0.35),
};
POSES.shield = {
  ...POSES.blade,
  idle: at(-1.3, -0.9, -0.5, 0.02),
  guard: at(-0.9, 0.35, 0.0, 0.0, 0.12, 0.3, -0.35),
  wind: at(2.4, 2.8, 0.0, 0.12, 0.14, 0.3, -0.4),
  strike: at(-0.1, -0.35, -0.9, -0.28, 0.12, 0.6, -0.55),
};
POSES.master = {
  ...POSES.blade,
  idle: at(-1.3, -2.6, -1.2, 0.0),
  guard: at(1.15, 0.12, 0.55, 0.06, 0.06, 0.3, -0.35),
  wind: at(1.9, 2.4, 1.2, 0.14, 0.1, 0.35, -0.45),
};
// (one hand on the hilt and nothing else moves, until the cut is already over)
const SHEATHED = at(-1.0, -2.68, 0.1, -0.04, 0.06, 0.2, -0.25);
POSES.still = {
  ...POSES.blade,
  idle: at(-1.0, -2.68, -1.3, 0.02),
  guard: SHEATHED,
  wind: at(-0.95, -2.68, -0.6, -0.24, 0.26, 0.6, -0.7),
  strike: at(0.25, 0.35, -2.6, -0.3, 0.2, 0.95, -0.9),
  rest: at(0.6, 0.9, -1.9, -0.05, 0.14, 0.6, -0.6),
};
POSES.shade = {
  ...POSES.blade,
  idle: at(-1.2, -2.9, -1.4, -0.12, 0.08, 0.2, -0.2),
  guard: at(-0.7, -2.7, 0.5, -0.18, 0.14, 0.35, -0.4),
  wind: at(2.2, 2.9, 0.9, 0.05, 0.12, 0.35, -0.45),
};
POSES.oni = {
  ...POSES.blade,
  idle: at(-0.2, 1.9, -1.2, 0.0, 0.04, 0.2, -0.2),
  guard: at(0.35, 1.95, -0.6, -0.04, 0.1, 0.3, -0.3),
  slam: at(1.75, 2.0, 1.8, 0.3, 0.02, 0.3, -0.45),
  slammed: at(-0.55, -0.42, -0.7, -0.5, 0.26, 0.6, -0.65),
};
POSES.shinobi = { ...POSES.blade, idle: at(-1.0, -2.9, -1.2, -0.1, 0.1, 0.25, -0.3) };
POSES.archer = {
  idle: at(-1.0, -0.6, -1.4, 0.02),
  guard: at(-0.6, -0.4, -1.2, 0.02, 0.02, 0.15, -0.2),
};
POSES.archerV = POSES.archer;
POSES.roller = { idle: at(-0.4, 0, -0.9, 0.02), guard: at(-0.2, 0, -0.4, 0.05, 0.05, 0.2, -0.2) };
const LOW = at(-2.3, -2.75, -0.4, -0.16, 0.24, 0.5, -0.6);
const LOW_CUT = at(-0.75, -0.35, -2.4, -0.2, 0.26, 0.75, -0.6);
const RISE = at(-1.7, -1.3, -0.4, -0.1, 0.24, 0.3, -0.4);
const RISE_CUT = at(1.35, 1.5, -1.9, 0.12, -0.05, 0.1, -0.5);
const THROW = at(2.2, 1.6, 0.2, 0.2, 0.06, 0.25, -0.35);
const THROWN = at(0.05, 1.2, -1.6, -0.22, 0.06, 0.45, -0.4);
const SPENT = at(-1.15, -1.25, -1.9, -0.3, 0.12, 0.35, -0.3, -0.25);
const LOCKED = at(0.75, 1.75, 0.9, -0.3, 0.14, 0.75, -0.75);
const REEL = at(-2.1, -2.5, 2.3, 0.42, 0.16, 0.4, -0.1, 0.35);
const HOP = at(0.2, 1.0, -0.6, -0.12, -0.06, 0.7, 0.3);
const LEAP = at(1.6, 1.75, 1.5, -0.1, -0.08, 0.6, 0.2);
const CROUCH = at(2.0, 2.6, 1.6, 0.1, 0.32, 0.5, -0.6);

/** The poses of those who don't duel: an archer draws, a roller heaves, a shinobi crouches and leaps. */
function simplePose(e, v, look) {
  const S = POSES[v.type];
  if (e.stun > 0) return REEL;
  if (e.stagger > 0) return at(-1.2, -0.8, 1.6, 0.3, 0.06, 0.35, -0.2);
  const w = e.wind > 0 ? clamp(e.wind / (e.windFor || 0.42), 0, 1) : 0;
  if (v.type === "roller") {
    if (w) return at(1.6 + w * 0.6, 0, 1.5 + w * 0.5, 0.1 + w * 0.2, 0.08, 0.3, -0.35);
    return v.loosed > 0 ? at(-0.7, 0, -0.9, -0.35, 0.14, 0.5, -0.5) : Math.abs(look.x) < 13 ? S.guard : S.idle;
  }
  if (v.type === "shinobi") {
    if (e.crouch > 0) return at(2.4, 0.4, -0.6, -0.3, 0.34, 0.7, -0.7);
    if (e.leaping)
      return e.vy > -2 ? at(1.5, 2.4, -2.2, 0.0, -0.05, 1.1, 0.5) : at(-0.2, -0.4, -2.6, -0.4, 0, 0.6, -0.6);
    return Math.abs(look.x) < 9 ? at(-0.4, 2.9, 0.1, -0.12, 0.14, 0.4, -0.4) : S.idle;
  }
  // the bow follows whoever it is for, and the string hand draws back
  const aim = clamp(Math.atan2(look.y - 0.3, Math.max(0.4, look.x)), -0.8, 1.1);
  if (w) return at(aim, aim, aim + 0.12, 0.02 + aim * 0.12, 0.05, 0.3, -0.35);
  return Math.abs(look.x) < 12 ? at(aim * 0.5 - 0.3, aim * 0.5 - 0.2, -0.7, 0.02, 0.03, 0.2, -0.25) : S.idle;
}

function poseOf(e, v, look) {
  const S = POSES[v.type];
  if (!e.mode) return simplePose(e, v, look);
  const m = e.str?.[e.n];
  switch (e.mode) {
    // the duelists
    case "draw":
    case "guard":
    case "stalk":
      return S.guard;
    case "hold":
    case "flash":
      return m?.slam ? S.slam : m?.low ? LOW : m?.up ? RISE : m?.knife ? THROW : m?.dash ? S.coil : S.wind;
    case "strike":
      return m?.slam
        ? S.slammed
        : m?.low
          ? LOW_CUT
          : m?.up
            ? RISE_CUT
            : m?.knife
              ? THROWN
              : m?.dash
                ? S.lunge
                : S.strike;
    case "lock":
      return LOCKED;
    case "hop":
      return HOP;
    // the wardens
    case "wind":
      return S.coil;
    case "lunge":
      return S.lunge;
    case "crouch":
      return CROUCH;
    case "leap":
      return LEAP;
    case "spit":
      return THROW;
    case "rest":
      return S.rest || SPENT;
    case "open":
      return e.stuck ? S.slammed : REEL;
  }
  return S.idle;
}

/** Put a fighter in the pose its mode asks for. `look` is where the hero is, seen from it (ahead is positive). */
export function poseFighter(e, v, R, dt, t, look) {
  const p = poseOf(e, v, look),
    j = v.j;
  const quick = e.mode === "strike" || e.mode === "lunge" || e.mode === "leap" || e.mode === "hop";
  const q = quick ? 34 : e.mode === "open" ? 20 : 13;
  for (const k in j) if (k !== "arm" && k !== "wpn") j[k] = damp(j[k], p[k], q, dt);
  j.arm = damp(j.arm, p.arm, q, dt);
  j.wpn = damp(j.wpn, p.wpn, q, dt);
  // on its feet it breathes; walking, the legs swing with the ground it covers
  const walk =
    !e.mode || e.mode === "idle" || e.mode === "guard" || e.mode === "stalk" ? clamp(Math.abs(e.vx) / 2, 0, 1) : 0;
  v.ph += Math.abs(e.vx) * dt * 3.4;
  const sw = Math.sin(v.ph) * 0.5 * walk,
    breath = Math.sin(t * 2.4 + e.id) * 0.02;
  v.legN.rotation.z = j.n * (1 - walk) + sw;
  v.legF.rotation.z = j.f * (1 - walk) - sw;
  const dip = j.dip + Math.abs(Math.cos(v.ph)) * 0.03 * walk;
  v.legN.position.y = v.legF.position.y = 0.6 - dip * 0.6;
  v.legN.scale.y = v.legF.scale.y = 1 - dip * 0.8;
  v.torso.position.y = 0.58 - dip * 0.7 + breath;
  v.torso.rotation.z = j.lean + (e.mode === "open" ? Math.sin(t * 9) * 0.05 : 0);
  // held long before its flash, the weapon trembles
  const held = e.mode === "lock" || e.mode === "hold" || e.mode === "flash" || e.mode === "wind";
  const shiver = held ? Math.sin(t * 60) * 0.018 : 0;
  // (the arm's angles count from level ground, however far the body leans)
  v.armN.rotation.z = j.arm - v.torso.rotation.z + shiver;
  v.weapon.rotation.z = j.wpn - j.arm + shiver;
  v.armF.rotation.z = j.off;
  v.head.rotation.z = j.nod - j.lean * 0.6 + clamp(look.y * 0.08, -0.25, 0.35);
  v.ribbon.rotation.z = Math.sin(t * 3 + e.id) * 0.12 + clamp(e.vx * (e.face || 1) * -0.03, -0.4, 0.4);
  if (v.flag) v.flag.rotation.z = 0.1 + v.ribbon.rotation.z * 0.35;
  v.ribbon.scale.y = 1 + Math.sin(t * 5 + e.id) * 0.12;
  if (v.board) {
    // the board is up while it stands its guard, and swings aside when it strikes or is beaten open
    const up =
      e.mode === "guard" || e.mode === "draw" || e.mode === "hold" || e.mode === "hop"
        ? 1
        : e.mode === "idle"
          ? 0.5
          : 0;
    v.boardUp = damp(v.boardUp ?? 0.5, up, 18, dt);
    v.board.position.set(-0.05 + v.boardUp * 0.55, 0.06 + v.boardUp * 0.08, v.boardUp > 0.5 ? 0.3 : -0.2);
    v.board.rotation.z = (1 - v.boardUp) * 0.5 - v.torso.rotation.z;
  }
  const drawn = e.wind > 0 ? clamp(e.wind / (e.windFor || 0.42), 0, 1) : 0;
  if (v.nock) {
    v.nock.visible = drawn > 0;
    v.nock.position.x = 0.12 - drawn * 0.3;
  }
  if (v.type === "roller") {
    // the snowball grows in its hands, and is gone for a moment after the throw
    if (v.was > 0 && !drawn) v.loosed = 0.35;
    v.was = drawn;
    v.loosed = Math.max(0, (v.loosed || 0) - dt);
    v.weapon.visible = v.loosed <= 0;
    v.weapon.scale.setScalar(0.8 + drawn * 0.5);
    v.weapon.rotation.z = 0;
  }
  // the flash at the weapon's tip, and the same colour behind the mask
  const tell = e.mode
    ? e.glint || null
    : drawn > 0
      ? v.type === "archer"
        ? "gold"
        : "violet"
      : e.leaping || e.crouch > 0
        ? "gold"
        : null;
  const flash = tell && e.mode !== "guard" ? 1 : 0;
  v.tip.visible = !!flash;
  if (flash) {
    v.tip.material.color.copy(TELL[tell]);
    const pop = e.mode === "flash" ? 1 + 1.6 * (1 - clamp(e.mt / 0.16, 0, 1)) : 1;
    v.tip.material.opacity = 0.95;
    v.tip.scale.setScalar((1.35 + Math.sin(t * 34) * 0.2) * pop);
    v.eyeM.emissive.copy(TELL[tell]);
  } else if (v.type === "shade") v.eyeM.emissive.set("#ff4a4a");
  v.eyeM.emissiveIntensity = damp(v.eyeM.emissiveIntensity, flash || v.type === "shade" ? 1.4 : 0, 25, dt);
  // the bow of light behind the swing
  const cutting = (e.mode === "strike" && !e.str?.[e.n]?.knife) || e.mode === "lunge";
  const len = DUEL.active + (e.dashLen || 0);
  const thrust = v.type === "lancer" || e.mode === "lunge" || !!e.str?.[e.n]?.dash;
  v.trailM.opacity = cutting ? 0.75 * (1 - clamp((e.mt - len) / 0.1, 0, 1)) : damp(v.trailM.opacity, 0, 14, dt);
  const seen = v.trailM.opacity > 0.03;
  if (cutting) v.thrust = thrust;
  v.trail.visible = seen && !v.thrust;
  v.streak.visible = seen && !!v.thrust;
  if (cutting) {
    v.trailM.color.copy(TELL[e.str?.[e.n]?.kind || "gold"]);
    v.trail.rotation.z = (e.str?.[e.n]?.low ? -0.9 : e.str?.[e.n]?.up ? 0.7 : 0) - v.torso.rotation.z;
    v.streak.rotation.z = -v.torso.rotation.z;
  }
  // the bar never turns with the puppet, and only shows once blood is up
  v.bar.visible =
    v.type === "knight" ? e.mode !== "wait" : (e.hp < e.maxHp || ELITE.has(v.type)) && !!e.mode && e.mode !== "idle";
  if (v.seals) {
    const n = e.str?.length >= 3 ? e.str.length : 0;
    v.seals.list.forEach((m, i) => {
      const lit = i >= e.met;
      m.visible = i < n;
      m.position.set((i - (n - 1) / 2) * 0.32, 0.26, 0.02);
      m.material = lit ? v.seals.on : v.seals.off;
      m.scale.setScalar(damp(m.scale.x, lit ? 1 : 0.7, 14, dt));
    });
  }
  // the hilt flashes while the blade is still in its sheath
  if (v.type === "still") v.tip.position.x = e.mode === "strike" || e.mode === "rest" ? 1.15 : 0.02;
  if (v.smoke) {
    const { g, puffs, eyes } = v.smoke;
    const gone = e.mode === "vanish" || e.mode === "gather";
    v.fig.visible = !gone;
    g.visible = e.mode === "gather";
    if (gone) v.bar.visible = false;
    if (g.visible) {
      const k = clamp(e.mt / DUEL.gather, 0, 1);
      puffs.forEach((m, i) => {
        const a = t * 7 + i * 1.26,
          r = 0.5 * (1 - k) + 0.08;
        m.position.set(Math.cos(a) * r, 0.35 + i * 0.27, Math.sin(a) * 0.2);
        m.scale.setScalar(0.75 + k * 0.55);
        m.rotation.z = a;
      });
      // (they open just when there is something there to strike)
      for (const m of eyes) m.material.opacity = e.mt >= DUEL.form && !e.hasty ? 1 : 0;
    }
  }
  v.bar.scale.x = Math.sign(R.scale.x) || 1;
  v.fill.scale.x = damp(v.fill.scale.x, clamp(e.hp / (e.maxHp || e.hp || 1), 0.001, 1), 12, dt);
  v.fill.position.x = (-v.bw / 2) * (1 - v.fill.scale.x);
  if (v.cracks.length) {
    const open = e.mode === "open";
    v.cracks.forEach((m, i) => (m.visible = open || i < Math.ceil((e.guard / e.maxGuard) * 3)));
    v.mask.position.x = damp(v.mask.position.x, open ? 0.3 : 0.07, 12, dt);
    v.mask.position.y = damp(v.mask.position.y, open ? -0.12 : 0.04, 12, dt);
    v.mask.rotation.z = damp(v.mask.rotation.z, open ? -0.9 : 0, 12, dt);
  }
}
