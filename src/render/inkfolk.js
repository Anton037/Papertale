// The inkfolk as paper puppets that stand upright: a robe of folded card, two legs that walk, a pale paper mask, and
// an arm that holds a blade or a spear. The wardens are the knights among them. Everything a fighter is about to do is
// said by its whole body: the weapon drawn back, the lean, the bent knees, and the flash at the weapon's tip.
import * as GFX from "../engine/index.js";
import { part, creatureMat, damp, clamp } from "./origami.js";
import { paperMat, glow, ellipsePts, keep, shapeOf } from "./paper.js";
import { dash, strokeMat, swingGeo, thrustGeo } from "./brushwork.js";
import { SUMI } from "./motifs.js";
import { DUEL, flashOf } from "../game/duelist.js";
import { COUNTER } from "../game/counter.js";
import { signOf } from "../game/moves.js";
import { WHIRL } from "../game/kits.js";

const NAMED = 0.9; // seconds a warden's name is over its head (fx.word)
const GOLD = "#ffc94d",
  VIOLET = "#b277ff";
export const DUST = ["#d8c7a0", "#b9a67e", "#efe2c2"];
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
  monk: { l: "#454055", m: "#302c40", d: "#1d1a29", sash: "#c9822e", hat: "#f3ecdc", hatD: "#d3c6ad", leg: "#e9dfc9" },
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
  monk: 1.34,
};

let CUT = null,
  THRUST = null; // (the strokes every fighter shares)

const rect = (x0, y0, x1, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
// a leg from hip to knee to ankle, how high the ankle is over the sole, and an arm from shoulder to elbow to hand
const THIGH = 0.27,
  SHIN = 0.27,
  ANKLE = 0.06,
  HIP = THIGH + SHIN + ANKLE,
  UPPER = 0.22,
  FORE = 0.22;
/** Who wears a straw hat, and how many of the head's first pieces it is folded from. */
const STRAW = { footman: 3, blade: 2, roller: 2, still: 2 };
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
  // a war bow as tall as its archer, a drumstick, and a sickle (its weight hangs on a chain of its own)
  W.warbow = [0.6, bow[1].map((q) => ({ ...q, p: q.p.map(([x, y]) => [x * 1.25, y * 1.35]) }))];
  W.stick = [
    0.62,
    [
      { p: rect(-0.12, -0.035, 0.58, 0.035), c: "#c08a55" },
      { p: ellipsePts(0.62, 0, 0.09, 0.08, 7), c: PAPER, d: 0.14 },
    ],
  ];
  W.sickle = [
    0.7,
    [
      { p: rect(-0.25, -0.04, 0.62, 0.04), c: WOOD_D },
      {
        p: [
          [0.52, -0.02],
          [0.66, -0.02],
          [0.74, 0.34],
          [0.62, 0.62],
          [0.34, 0.76],
          [0.54, 0.5],
          [0.58, 0.28],
        ],
        c: STEEL,
      },
    ],
  ];
  // a pilgrim's staff as tall as its monk: iron-shod, with a ring at its head and smaller rings that jingle in it
  W.monk = [
    1.1,
    [
      { p: rect(-0.92, -0.04, 0.92, 0.04), c: "#7b4a2c" },
      { p: rect(-0.92, 0.0, 0.92, 0.04), c: "#a5693d" },
      { p: rect(-0.98, -0.055, -0.78, 0.055), c: BRASS },
      { p: rect(0.78, -0.06, 0.94, 0.06), c: BRASS },
      ...[1, -1].map((f) => ({
        p: [
          [0.92, 0.03 * f],
          [1.0, 0.2 * f],
          [1.18, 0.27 * f],
          [1.36, 0.17 * f],
          [1.48, 0],
          [1.34, 0],
          [1.28, 0.1 * f],
          [1.17, 0.17 * f],
          [1.06, 0.12 * f],
          [1.0, 0],
        ],
        c: f > 0 ? "#f0c566" : BRASS,
        d: 0.08,
      })),
      ...[0.19, -0.19].flatMap((y) => [
        { p: ellipsePts(1.12, y, 0.1, 0.1, 9), c: "#f0c566", d: 0.1 },
        { p: ellipsePts(1.12, y, 0.055, 0.055, 7), c: WOOD_D, d: 0.11 },
      ]),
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
    case "monk":
      // a white cowl wound round the whole head and down over the shoulders: only the mask looks out of it
      return [
        {
          p: [
            [-0.3, 0.2],
            [-0.12, 0.44],
            [0.12, 0.46],
            [0.32, 0.26],
            [0.33, 0.13],
            [-0.12, 0.17],
          ],
          c: P.hat,
          d: 0.5,
        },
        {
          p: [
            [-0.3, 0.2],
            [-0.12, 0.17],
            [-0.13, -0.12],
            [-0.02, -0.26],
            [-0.24, -0.4],
            [-0.46, -0.28],
          ],
          c: P.hatD,
          d: 0.5,
        },
        {
          p: [
            [-0.13, -0.1],
            [0.02, -0.2],
            [0.27, -0.09],
            [0.34, -0.3],
            [0.06, -0.42],
            [-0.24, -0.38],
          ],
          c: P.hat,
          d: 0.52,
        },
        // the knot behind, and a fold across the brow
        {
          p: [
            [-0.28, 0.12],
            [-0.52, 0.2],
            [-0.6, 0.02],
            [-0.3, 0.02],
          ],
          c: P.hat,
          d: 0.2,
        },
        {
          p: [
            [-0.12, 0.25],
            [0.32, 0.2],
            [0.33, 0.13],
            [-0.12, 0.17],
          ],
          c: P.hatD,
          d: 0.53,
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
        pleat: x < -0.1 ? -1 : x > 0.1 ? 1 : 0,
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

// the colour of a warden's standard says what it fights with
const HOUSE = { archer: "#3f7a4c", chain: "#4a4a5c", twin: "#b0483a", general: "#c08a1e" };
const ARMS = { archer: "warbow", drummer: "stick", chain: "sickle" };

/** A lump of the ground, as an oni tears it out: grey, broken edges, a bit of moss still on it. */
export const stoneOf = () =>
  part(
    [
      { p: [[-0.3, -0.16], [-0.06, -0.3], [0.24, -0.22], [0.34, 0.06], [0.14, 0.3], [-0.18, 0.27], [-0.35, 0.08]], c: "#6d6a78" },
      { p: [[-0.18, 0.27], [-0.35, 0.08], [-0.06, 0.02], [0.14, 0.3]], c: "#918d9c", z: 0.05 },
      { p: [[-0.18, 0.27], [0.14, 0.3], [0.05, 0.19], [-0.12, 0.17]], c: "#7f9a4e", z: 0.08 },
    ],
    creatureMat({ emissive: "#5a3a08" }),
    { depth: 0.22 },
  ); // prettier-ignore

/** One of the inkfolk, by class ("knight" is a warden, and `style` what it fights with). About 1.6 high before its scale. */
export function buildFighter(kind, frost, style = null) {
  const P = frost ? frosted(DYE[kind]) : DYE[kind];
  const mat = creatureMat({ rough: 0.5 });
  const steel = creatureMat({ rough: 0.35 });
  const root = new GFX.Group(),
    fig = new GFX.Group(); // (the figure is scaled inside, since the puppet's own scale turns it round)
  root.add(fig);
  const knight = kind === "knight",
    heavy = knight || kind === "shield" || kind === "roller" || kind === "oni" || kind === "monk";
  const warden = knight || kind === "monk";
  fig.scale.setScalar((SIZE[kind] || 1.06) * (style === "twin" ? 0.9 : style === "general" ? 1.1 : 1));
  // (a leg is a thigh, a shin and a foot, so it can bend its knee and set the foot down flat: see `stand`)
  const leg = (z) => {
    const thigh = part(
      [
        {
          p: [
            [-0.1, 0.05],
            [0.1, 0.05],
            [0.085, -THIGH - 0.02],
            [-0.085, -THIGH - 0.02],
          ],
          c: P.leg,
        },
      ],
      mat,
      { py: HIP, pz: z, depth: 0.1 },
    );
    thigh.shin = part(
      [
        {
          p: [
            [-0.088, 0.03],
            [0.088, 0.03],
            [0.068, -SHIN],
            [-0.068, -SHIN],
          ],
          c: P.leg,
        },
        { p: rect(-0.085, -SHIN + 0.03, 0.085, -0.02), c: P.d, d: 0.14 },
      ],
      mat,
      { py: -THIGH, depth: 0.1 },
    );
    thigh.foot = part(
      [
        {
          p: [
            [-0.08, 0.035],
            [0.09, 0.035],
            [0.2, -0.02],
            [0.17, -ANKLE],
            [-0.1, -ANKLE],
          ],
          c: P.d,
        },
      ],
      mat,
      { py: -SHIN, pz: 0.004, depth: 0.11 },
    );
    thigh.add(thigh.shin);
    thigh.shin.add(thigh.foot);
    return thigh;
  };
  const legN = leg(0.1),
    legF = leg(-0.12);
  fig.add(legN, legF);
  // everything over the hips leans as one
  const torso = new GFX.Group();
  torso.position.y = 0.58;
  fig.add(torso);
  const w = heavy ? (kind === "monk" ? 1.4 : kind === "oni" ? 1.35 : 1.22) : kind === "shinobi" ? 0.86 : 1;
  const hem = kind === "shinobi" || kind === "footman" ? 0.55 : 1; // (the light-footed wear short tunics)
  const body = [
    // the skirt of the robe: its middle fold (the two outer ones hang from the belt and go with the legs, see `skirt`)
    {
      p: [
        [-0.17, -0.17],
        [0.2, -0.13],
        [0.13, 0.14],
        [-0.12, 0.14],
      ],
      c: P.d,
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
  if (kind === "monk")
    // a surplice over one shoulder, a rope belt, and prayer beads as big as plums
    body.push(
      {
        p: [
          [-0.34, 0.64],
          [-0.08, 0.64],
          [0.32, 0.12],
          [0.36, -0.12],
          [0.06, -0.1],
        ],
        c: P.sash,
        z: 0.02,
      },
      {
        p: [
          [-0.17, 0.64],
          [-0.08, 0.64],
          [0.32, 0.12],
          [0.24, 0.1],
        ],
        c: "#e8ab55",
        z: 0.03,
      },
      { p: rect(-0.06, 0.24, 0.14, 0.29), c: "#8f5420", z: 0.035 },
      { p: rect(-0.31, 0.08, 0.31, 0.16), c: PAPER_D, z: 0.04 },
      ...Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * (1.08 + (i / 8) * 0.84);
        return {
          p: ellipsePts(0.03 + Math.cos(a) * 0.3, 0.6 + Math.sin(a) * 0.3, 0.06, 0.06, 7),
          c: i === 4 ? BRASS : i % 2 ? "#7d2b24" : "#9c3a2f",
          z: 0.06,
        };
      }),
      { p: rect(0.01, 0.1, 0.05, 0.25), c: RED, z: 0.055 },
    );
  if (heavy && kind !== "roller" && kind !== "oni" && kind !== "monk") {
    // laced armour: rows across the chest and on the shoulders
    for (let i = 0; i < 3; i++)
      body.push({ p: rect(-0.2 * w, 0.24 + i * 0.12, 0.22 * w, 0.32 + i * 0.12), c: i % 2 ? P.d : P.l, z: 0.01 });
    if (knight)
      body.push(...plates(-0.34, 0.15, P.l, RED_D), ...plates(0.36, 0.15, P.l, RED_D).map((f) => ({ ...f, z: 0.04 })));
  }
  if (kind === "roller")
    body.push({ p: ellipsePts(0, 0.3, 0.3, 0.3, 9), c: P.m }, { p: ellipsePts(0.08, 0.28, 0.2, 0.22, 8), c: P.l });
  const trims = trimmings(kind, P, w, frost);
  body.push(...trims.filter((q) => !q.pleat));
  torso.add(part(body, mat, { depth: heavy ? 0.42 : 0.3 }));
  // the outer folds of the skirt, each on a hinge at the belt: a stride throws them open
  const fold = (side, p, c) => {
    const down = (pts) => pts.map(([x, y]) => [x, y - 0.14]);
    const more = trims.filter((q) => q.pleat === side).map((q) => ({ ...q, p: down(q.p) }));
    const g = part([{ p: down(p), c }, ...more], mat, { py: 0.14, pz: side * 0.004, depth: heavy ? 0.4 : 0.28 });
    torso.add(g);
    return g;
  };
  const skirt = [
    fold(-1, [[-0.38 * w * hem, -0.12], [-0.1, -0.18], [-0.04, 0.14], [-0.2 * w, 0.14]], P.m), // prettier-ignore
    fold(1, [[0.12, -0.12], [0.38 * w * hem, -0.15], [0.2 * w, 0.14], [0.06, 0.14]], P.l), // prettier-ignore
  ];
  // a standard on its back, with the crest of its house: whoever carries one is worth a duel
  let flag = null;
  if ((knight && style !== "drummer") || kind === "lancer") {
    const c = HOUSE[style] || (frost ? "#3f6fae" : RED),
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
  // (upper arm and forearm: `hand` is the forearm, and what is held hangs on it)
  const arm = (z, c) => {
    const upper = part(
      [
        {
          p: [
            [-0.04, -0.09],
            [UPPER, -0.085],
            [UPPER + 0.03, 0.0],
            [UPPER, 0.07],
            [-0.03, 0.1],
          ],
          c,
        },
      ],
      mat,
      { py: 0.54, pz: z, depth: 0.12 },
    );
    upper.hand = part(
      [
        {
          p: [
            [-0.03, -0.075],
            [FORE * 0.72, -0.1],
            [FORE * 0.82, 0.055],
            [-0.03, 0.07],
          ],
          c,
        },
        { p: ellipsePts(FORE, 0, 0.075, 0.07, 6), c: P.leg },
      ],
      mat,
      { px: UPPER, pz: 0.003, depth: 0.12 },
    );
    upper.add(upper.hand);
    return upper;
  };
  const armF = arm(-0.2, P.d),
    armN = arm(0.24, P.l);
  torso.add(armF, armN);
  // what an oni tears out of the ground, in its free fist
  let stone = null;
  if (kind === "oni") {
    stone = stoneOf();
    stone.position.set(FORE + 0.1, 0, 0.1);
    stone.visible = false;
    armF.hand.add(stone);
  }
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
  const W = weapon(ARMS[style] || kind, steel);
  W.g.position.set(FORE, 0, 0.08);
  armN.hand.add(W.g);
  // a drum before its belly, and a stick in the other hand too
  let drum = null;
  if (style === "drummer") {
    drum = part(
      [
        { p: ellipsePts(0, 0, 0.42, 0.44, 12), c: "#8e2a26", d: 0.5 },
        { p: ellipsePts(0.02, 0, 0.35, 0.37, 12), c: PAPER, z: 0.02, d: 0.52 },
        { p: ellipsePts(0.02, 0.09, 0.09, 0.09, 8), c: "#1c1330", z: 0.03, d: 0.53 },
        { p: ellipsePts(-0.07, -0.08, 0.09, 0.09, 8), c: RED, z: 0.03, d: 0.53 },
        { p: ellipsePts(0.11, -0.08, 0.09, 0.09, 8), c: BRASS, z: 0.03, d: 0.53 },
      ],
      mat,
      { px: 0.46, py: 0.18, pz: 0.05 },
    );
    torso.add(drum);
    const other = weapon("stick", steel).g;
    other.position.set(FORE, 0, 0.02);
    armF.hand.add(other);
  }
  // the iron weight on its chain: links that hang, whirl or fly out straight (the general takes them up halfway)
  let chain = null;
  if (style === "chain" || style === "general") {
    const g = new GFX.Group(),
      iron = creatureMat({ rough: 0.35 });
    const links = Array.from({ length: 9 }, () => {
      const m = part([{ p: ellipsePts(0, 0, 0.1, 0.05, 6), c: STEEL_D }], iron, { depth: 0.05 });
      g.add(m);
      return m;
    });
    const ball = part(
      [
        { p: ellipsePts(0, 0, 0.21, 0.21, 7), c: "#3a3646", d: 0.3 },
        { p: ellipsePts(0.04, 0.05, 0.1, 0.1, 6), c: "#77718c", d: 0.34 },
      ],
      iron,
    );
    const lit = glow(GOLD, 1.6, 0);
    lit.position.z = 0.25;
    ball.add(lit);
    g.add(ball);
    root.add(g);
    const hook = style === "general" ? weapon("sickle", steel).g : null;
    if (hook) {
      hook.position.copy(W.g.position);
      hook.visible = false;
      armN.hand.add(hook);
    }
    chain = { g, links, ball, lit, hook, a: 0 };
  }
  // a nocked arrow and the drawn string
  let nock = null;
  if (kind === "archer" || kind === "archerV" || style === "archer") {
    nock = part(
      [
        { p: rect(-0.55, -0.012, 0.35, 0.012), c: WOOD },
        {
          p: [
            [0.33, -0.06],
            [0.5, 0],
            [0.33, 0.06],
          ],
          c: kind === "archerV" ? VIOLET : GOLD,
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
  const inHead = warden ? [] : maskF.map((q) => ({ ...q, p: q.p.map(([x, y]) => [x + MX, y + MY]), z: MZ, d: 0.05 }));
  const worn = headFacets(kind, P, frost).map((q) => ({ ...q, z: (q.z || 0) + 0.04 })),
    straw = STRAW[kind] || 0; // (a straw hat is a piece of its own: it comes off in a fall)
  head.add(part([skull, ...inHead, ...worn.slice(straw)], mat));
  const hat = straw ? part(worn.slice(0, straw), mat) : null;
  if (hat) head.add(hat);
  const mask = new GFX.Group();
  mask.position.set(MX, MY, MZ);
  head.add(mask);
  if (warden) mask.add(part(maskF, creatureMat({ rough: 0.8 }), { depth: 0.05 }));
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
    warden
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

  // the stroke a swing leaves, one bow for a cut and one long pull for a thrust: its own ink (gold or violet) laid
  // over dark ink, wet where the blade is going
  const trailM = strokeMat("#fff0c0"),
    trailInk = strokeMat(SUMI);
  const brushed = (geo, x, y) => {
    const g = new GFX.Group(),
      under = new GFX.Mesh(geo, trailInk),
      over = new GFX.Mesh(geo, trailM);
    under.scale.setScalar(1.05);
    under.position.z = -0.02;
    g.add(under, over);
    g.position.set(x, y, 0.5);
    g.visible = false;
    return g;
  };
  const trail = brushed((CUT ||= keep(swingGeo(1.72, 0.6, 1.75, -0.8))), 0.05, 0.5);
  const streak = brushed((THRUST ||= keep(thrustGeo(3, 0.13))), 0.3, 0.52);
  torso.add(trail, streak);

  // how much ink it has left: one stroke of it over a broader dark one
  const bar = new GFX.Group();
  const bw = warden ? 1.6 : ELITE.has(kind) ? 1.2 : 0.9;
  const back = new GFX.Mesh(dash(bw + 0.24, 0.23, 7), new GFX.UnlitMaterial({ color: "#1a1222" }));
  const fill = new GFX.Mesh(dash(bw, 0.105, 4), new GFX.UnlitMaterial({ color: frost ? "#9fd3ee" : "#b48cff" }));
  fill.position.z = 0.01;
  bar.add(back, fill);
  bar.position.set(0, warden ? 2.95 : kind === "oni" ? 2.9 : ELITE.has(kind) ? 2.4 : 2.1, 0.6);
  bar.visible = false;
  root.add(bar);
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
    hat,
    len: W.tip,
    legN,
    legF,
    armN,
    armF,
    skirt,
    weapon: W.g,
    tip,
    mask,
    eyeM,
    slits,
    smoke,
    board,
    stone,
    nock,
    cracks,
    ribbon,
    flag,
    drum,
    chain,
    style,
    warden,
    trail,
    streak,
    trailM,
    trailInk,
    bar,
    bw,
    fill,
    type: kind,
    pose: style === "archer" ? "archerWarden" : POSES[style] ? style : kind,
    // where every joint is now, and how fast it is moving: each is a spring that closes in on the pose asked for
    j: { arm: -1.2, wpn: -0.9, off: -1.4, lean: 0, dip: 0, n: 0, f: 0, nod: 0 },
    jv: { arm: 0, wpn: 0, off: 0, lean: 0, dip: 0, n: 0, f: 0, nod: 0 },
    cloth: { a: 0, v: 0 }, // the sash and the standard, which come along late
    squash: { a: 0, v: 0 },
    fold: [
      { a: 0, v: 0 },
      { a: 0, v: 0 },
    ],
    step: [0, 0], // where each foot was, to see it move
    off: 0, // how far it is off the ground, eased
    reach: [0.8, 0.7], // how far each arm is stretched out
    ph: 0,
    foot: 0,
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
  tear: at(-0.3, 1.5, -1.25, -0.62, 0.42, 0.55, -0.6, -0.1), // the free fist in the ground...
  heft: at(0.1, 2.1, 2.3, 0.26, 0.02, 0.3, -0.45, 0.2), // ...and up over its head with what comes out
  hurl: at(-0.7, 1.2, -0.15, -0.5, 0.2, 0.75, -0.65),
  slammed: at(-0.55, -0.42, -0.7, -0.5, 0.26, 0.6, -0.65),
};
// the monk stands its staff beside it, and shoves with the whole length of it, both hands on the shaft
POSES.monk = {
  ...POSES.knight,
  idle: at(-0.3, 1.52, -1.2, 0.0, 0.03, 0.2, -0.2),
  guard: at(0.1, 1.2, -0.05, -0.04, 0.12, 0.35, -0.35),
  coil: at(2.5, 1.95, 2.2, 0.2, 0.2, 0.4, -0.55),
  lunge: at(0.08, 1.42, 0.12, -0.42, 0.16, 0.95, -0.9),
  stamp: at(1.25, 1.6, 1.1, 0.12, -0.04, 1.2, -0.12), // up goes the staff, to come down on its butt
  stamped: at(0.35, 1.5, 0.4, -0.14, 0.2, 0.35, -0.4, -0.15),
  brace: at(0.3, 0.1, -0.5, -0.3, 0.34, 0.8, -0.8),
  charge: at(0.02, 0.04, -0.6, -0.5, 0.2, 0.9, -0.9),
  reap: at(-2.2, -2.95, -1.7, -0.22, 0.42, 1.05, -0.95, 0.25), // on one knee, the staff behind it along the boards
  reaped: at(-0.55, -0.2, -2.3, -0.16, 0.38, 0.95, -0.95, 0.1),
};
POSES.archerWarden = {
  ...POSES.knight,
  idle: at(-0.9, -0.5, -1.3, 0.02),
  guard: at(-0.35, -0.2, -1.0, 0.03, 0.04, 0.25, -0.3),
};
POSES.drummer = {
  ...POSES.knight,
  idle: at(-0.7, -0.4, -0.8, 0.02),
  guard: at(0.5, 0.95, 0.3, 0.03, 0.06, 0.25, -0.25),
};
POSES.chain = {
  ...POSES.knight,
  idle: at(-0.9, 0.6, -1.1, 0.02),
  guard: at(0.2, 1.1, 0.75, 0.05, 0.08, 0.3, -0.35),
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
// a quick step: low, the weapon trailing; in it leans, back it sits on its heels
const DART_IN = at(-0.9, -2.4, -1.4, -0.42, 0.26, 0.95, -0.95, 0.15);
const DART_OUT = at(0.35, 0.7, 0.6, 0.3, 0.22, 0.95, -0.6, -0.1);
const SKIP = at(1.4, 1.9, 1.2, -0.05, -0.04, 1.15, 0.7);
const RAM = at(-0.5, 0.2, 0.05, -0.5, 0.2, 0.9, -0.95);
const LEAPUP = at(2.5, 2.7, 1.5, 0.18, -0.02, 0.9, -0.9);
const DOWN = at(-1.9, -2.9, -2.0, 0.55, 0.42, 0.9, 0.5, 0.4);
const STAMP = at(-0.6, -0.6, -0.7, 0.3, 0.02, 1.5, -0.12);
const BRACE = at(-0.45, 0.06, -0.9, -0.5, 0.36, 0.8, -0.8);
const BUTT = at(-0.2, -0.2, -0.4, -0.75, 0.2, 0.9, -0.9);
const SWEEP = at(-0.35, 0.1, -0.7, -0.22, 0.24, 0.7, -0.6);
const CROUCH = at(2.0, 2.6, 1.6, 0.1, 0.32, 0.5, -0.6);

// a leap that found nobody: it skids on wide feet, folded over, one arm flung up behind it to keep from falling
const SKID = at(-1.5, -2.2, 2.5, -0.62, 0.3, 1.05, -0.95, 0.35);
const HEAVE = at(1.95, 0, 1.85, 0.3, 0.02, 0.2, -0.45, 0.2);
const SLAM = at(-1.0, 0, -0.8, -0.62, 0.34, 0.6, -0.65, -0.2);

/** The poses of those who don't duel: an archer draws, a roller heaves, a shinobi crouches and leaps. */
function simplePose(e, v, look) {
  const S = POSES[v.type];
  if (e.stun > 0) return REEL;
  // up close: the bow (or the snowball) goes up over the shoulder, shakes there, and comes down
  if (e.butt > 0) return v.type === "roller" ? HEAVE : THROW;
  if (v.swung < 0.22) return v.type === "roller" ? SLAM : THROWN;
  if (e.stagger > 0) return at(-1.2, -0.8, 1.6, 0.3, 0.06, 0.35, -0.2);
  if (e.hopFor > 0) return e.hopV * (e.face || 1) > 0 ? DART_IN : DART_OUT;
  const w = e.wind > 0 ? clamp(e.wind / (e.windFor || 0.42), 0, 1) : 0;
  if (v.type === "roller") {
    if (w) return at(1.6 + w * 0.6, 0, 1.5 + w * 0.5, 0.1 + w * 0.2, 0.08, 0.3, -0.35);
    return v.loosed > 0 ? at(-0.7, 0, -0.9, -0.35, 0.14, 0.5, -0.5) : Math.abs(look.x) < 13 ? S.guard : S.idle;
  }
  if (v.type === "shinobi") {
    if (e.crouch > 0 && e.star) return THROW;
    if (e.skids) return SKID;
    if (e.crouch > 0) return at(2.4, 0.4, -0.6, -0.3, 0.34, 0.7, -0.7);
    if (e.leaping)
      return e.vy > -2 ? at(1.5, 2.4, -2.2, 0.0, -0.05, 1.1, 0.5) : at(-0.2, -0.4, -2.6, -0.4, 0, 0.6, -0.6);
    return Math.abs(look.x) < 9 ? at(-0.4, 2.9, 0.1, -0.12, 0.14, 0.4, -0.4) : S.idle;
  }
  // the bow follows whoever it is for, and the string hand draws back
  const aim = clamp(Math.atan2(look.y - 0.3, Math.max(0.4, look.x)), -0.8, 1.1);
  // about to spring: down on its haunches; in the air the knees come up
  if (e.spring)
    return e.spring.up ? at(aim, aim, aim + 0.12, 0.1, -0.05, 0.95, 0.35) : at(aim, aim, aim, -0.2, 0.42, 0.75, -0.8);
  if (w) return at(aim, aim, aim + 0.12, 0.02 + aim * 0.12, 0.05, 0.3, -0.35);
  return Math.abs(look.x) < 12 ? at(aim * 0.5 - 0.3, aim * 0.5 - 0.2, -0.7, 0.02, 0.03, 0.2, -0.25) : S.idle;
}

/** What somebody does with its hands while nothing is happening: now and then, for a moment, and each class its own. */
const FIDGET = {
  footman: (k) => at(1.2 * k - 0.9, 0.9 + 0.5 * k, -1.4 + 3.2 * k, 0.03 + 0.22 * k, 0, 0, 0, 0.3 * k), // a long stretch
  shield: (k, s) => at(-0.5, 0.2 + s * 0.25, -0.5, -0.04 * k), // it knocks on its own board
  archer: (k, s) => at(0.1 * k - 0.6, -0.2, 0.2 * k, 0.04, 0, 0, 0, s * 0.05), // it tries the string
  archerV: (k, s) => at(0.1 * k - 0.6, -0.2, 0.2 * k, 0.04, 0, 0, 0, s * 0.05),
  roller: (k, s) => at(0.5 * k, 0, 0.5 * k, 0.05, 0.06 * Math.abs(s)), // it tosses the snowball
  shinobi: (k, s) => at(-0.7, -2.6, 0.3, -0.16, 0.18, 0.4, -0.4, s * 0.3), // it looks over its shoulder
  blade: (k) => at(-0.6 * k - 0.7, 0.4 * k - 1.0, -1.5 + 1.9 * k, 0.02, 0, 0, 0, -0.2 * k), // it looks along the edge
  lancer: (k, s) => at(-0.2 + 0.12 * s, 1.5, -1.5, 0.02, 0.03 * Math.abs(s)), // the butt of the spear taps the ground
  monk: (k, s) => at(-0.3 + 0.1 * Math.abs(s) * k, 1.52, -1.2 + 1.5 * k, 0.02, 0, 0, 0, -0.18 * k), // it rings its staff, and bows
  oni: (k, s) => at(-0.2, 1.9, 2.3 * k - 0.9, 0.06, 0.04, 0.2, -0.2, 0.12 * s), // it scratches its head
  master: (k) => at(-1.3, -2.6, -1.2 + 2.6 * k, 0.05 * k, 0, 0, 0, 0.12 * k), // it strokes its beard
  shade: (k, s) => at(-1.2, -2.9 + s * 0.4, -1.4, -0.12, 0.08, 0.2, -0.2, 0.1 * s),
};
// ...and what anybody does by night, or in the cold
let hour = "";
/** The page's hour: "night", "cold" or neither. */
export const setHour = (h) => void (hour = h);
const YAWN = 3.4; // seconds
const OF_HOUR = {
  // the head sinks, lower and lower, and comes up with a start
  night: (S, u) => {
    const k = Math.min(1, u / 0.72) ** 1.6,
      up = u > 0.72 ? 1 : 0,
      jolt = up * Math.exp(-(u - 0.72) * 14);
    return { ...S.idle, nod: up ? 0.22 * jolt : -0.5 * k, lean: S.idle.lean - (up ? -0.07 * jolt : 0.09 * k), dip: up ? 0 : 0.07 * k };
  },
  // the free hand is breathed on, and both feet stamp
  cold: (S, u, t) => {
    const k = Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.5 || 0,
      s = Math.sin(t * 15) * k;
    return { ...S.idle, off: S.idle.off + (1.5 - S.idle.off) * k * 0.9 + s * 0.08, nod: -0.2 * k, lean: S.idle.lean - 0.05 * k, dip: 0.05 * k + Math.abs(s) * 0.03 };
  },
}; // prettier-ignore
function idling(e, v, t, S) {
  // (in turns with its own habit; whoever has something to say is awake)
  if (e.says) return S.idle;
  const turn = (t + e.id * 3.71) / 7.3,
    into = (turn % 1) * 7.3;
  if (OF_HOUR[hour] && Math.floor(turn) % 2 && into < YAWN) return OF_HOUR[hour](S, into / YAWN, t);
  const F = FIDGET[v.pose];
  // (each has its own rhythm: about once in six seconds, for a second and a half)
  const at0 = (t + e.id * 2.37) % (5.2 + (e.id % 4) * 0.7);
  if (!F || at0 > 1.5) return S.idle;
  return F(Math.sin((at0 / 1.5) * Math.PI), Math.sin(at0 * 13));
}

/**
 * What goes with a few words (taunts.js): the free hand and the head move, the weapon stays where it was, so whoever is on
 * guard still looks it. `k` swells and ebbs once over the gesture, `t` is how long it has been talking.
 */
const GESTURE = {
  // come on, then: the palm up, two waves of the fingers
  spot: (S, k, t) => ({ ...S, off: S.off + (0.35 + Math.sin(t * 11) * 0.45 - S.off) * k, nod: S.nod + 0.14 * k }),
  // a laugh from the belly: it leans back and its shoulders shake
  hit: (S, k, t) => ({
    ...S,
    lean: S.lean + (0.16 + Math.sin(t * 19) * 0.045) * k,
    nod: S.nod + (0.2 + Math.sin(t * 19 + 0.6) * 0.12) * k,
    off: S.off + (-0.7 - S.off) * k * 0.7,
    dip: S.dip + Math.abs(Math.sin(t * 9.5)) * 0.05 * k,
  }),
  // no, no: a shake of the head
  block: (S, k, t) => ({ ...S, nod: S.nod + Math.sin(t * 13) * 0.2 * k, off: S.off + (0.9 - S.off) * k * 0.5 }),
  // looking down at where a friend was, then up, with its knees not quite steady
  last: (S, k, t) => ({
    ...S,
    nod: S.nod - 0.3 * k,
    dip: S.dip + (0.07 + Math.sin(t * 38) * 0.02) * k,
    off: S.off + Math.sin(t * 34) * 0.07 * k,
  }),
  // a fist for whoever runs
  flee: (S, k, t) => ({ ...S, off: S.off + (1.5 + Math.sin(t * 15) * 0.35 - S.off) * k, lean: S.lean - 0.06 * k }),
};
Object.assign(GESTURE, { wait: GESTURE.spot, wake: GESTURE.spot, again: GESTURE.hit, win: GESTURE.hit });
Object.assign(GESTURE, { ally: GESTURE.last, parried: GESTURE.block, fury: GESTURE.flee });
const SAYS = 1.3; // how long the hands talk along

/**
 * Turning a blow aside (game/fend.js): the weapon is thrown across to where it comes from, `side` ahead or behind, and
 * somewhere else for each blow of a flurry. By what is in the hands: a blade or a pole crosses it, a bow is held in its
 * way, a snowball takes it.
 */
const FEND = {
  blade: {
    mid: at(0.42, 1.6, 0.75, 0.14, 0.14, 0.55, -0.7, 0.05),
    high: at(0.95, 2.3, 1.2, 0.2, 0.12, 0.45, -0.7, 0.18),
    low: at(-0.45, -0.3, -0.2, -0.12, 0.26, 0.75, -0.7, -0.22),
    over: at(1.3, 2.75, 1.75, 0.08, 0.24, 0.6, -0.6, 0.45),
    back: at(2.35, 3.2, -0.9, 0.3, 0.12, 0.7, -0.4, 0.25),
  },
  bow: {
    mid: at(0.35, 0.12, -0.5, 0.16, 0.14, 0.55, -0.7, 0.05),
    high: at(0.85, 0.75, -0.3, 0.2, 0.12, 0.45, -0.7, 0.18),
    low: at(-0.4, -0.6, -0.8, -0.1, 0.24, 0.7, -0.7, -0.2),
    over: at(1.4, 1.55, 1.3, 0.08, 0.24, 0.6, -0.6, 0.45),
    back: at(2.5, 2.9, -0.9, 0.28, 0.12, 0.7, -0.4, 0.25),
  },
  ball: {
    mid: at(0.25, 0, 0.35, 0.16, 0.14, 0.55, -0.7),
    high: at(0.85, 0, 0.95, 0.2, 0.12, 0.45, -0.7, 0.15),
    low: at(-0.4, 0, -0.3, -0.16, 0.26, 0.7, -0.7, -0.2),
    over: at(1.45, 0, 1.6, 0.05, 0.26, 0.6, -0.6, 0.4),
    back: at(2.4, 0, 2.2, 0.3, 0.12, 0.7, -0.4, 0.2),
  },
};
// ...and where the free forearm goes, in its bracer, when the weapon is busy with a blow of its own
const BRACER = { mid: 0.55, high: 1.15, low: -0.35, over: 1.8, back: 2.75 };
const BOARD = { mid: [0.6, 0.14, 0], high: [0.55, 0.42, 0.35], low: [0.6, -0.16, -0.2], over: [0.12, 0.98, 1.45], back: [-0.62, 0.2, 0.1] }; // prettier-ignore
const GLINT = new GFX.Color("#f4f7ff");
const SURE = new GFX.Color("#ff5a48");
const BLOCK = { holds: 0.13, len: 0.36 }, // seconds
  FLICK = { holds: 0.06, len: 0.24, share: 0.4 }; // ...out of a blow it is already drawing back for, and back to it
const STRIKES = new Set(["strike", "lock", "lunge", "leap", "charge", "sweep", "cast", "reaped", "drum"]);
const DRAWS = new Set(["flash", "wind", "crouch", "spit", "aim", "volley", "rain", "stamp", "reap"]);
/** Is the weapon out of its hands, so to speak: in the middle of a blow of its own? */
const busy = (e) => STRIKES.has(e.mode) || e.leaping === true;
/** ...or only on its way back for one? */
const drawing = (e) => DRAWS.has(e.mode) || e.butt > 0.1 || e.wind > 0 || e.crouch > 0;

/** Starts, runs and ends the block, and lays it over the pose `p`. */
function fending(e, v, p, dt) {
  const f = e.fend;
  if (f && f.t > (v.fendAt ?? -9)) {
    v.fendAt = f.t;
    const back = f.side === -(e.face || 1);
    const b = (v.block ||= { t: 9, w: 0, pose: {} });
    b.t = 0;
    b.dir = back ? -1 : 1;
    b.at = f.at === "over" ? "over" : back ? "back" : f.at;
    b.high = f.at;
    // (it is there on the very frame of the blow, and the blow is felt in it: the arm gives, the body is pushed back)
    const j = v.j,
      jv = v.jv;
    b.arm = busy(e);
    b.of = drawing(e) && !(e.mt < 0.05) ? FLICK : BLOCK; // (time enough, if it has only just begun)
    if (b.arm) j.off = mix(j.off, BRACER[b.at], 0.6);
    else {
      // (a start on the way there, never a leap: what is long in the hand would be seen to jump)
      const to = guardOf(v)[b.at],
        k = b.of === FLICK ? FLICK.share : 1;
      for (const q of ["arm", "wpn", "off"]) j[q] += clamp((to[q] - j[q]) * 0.5 * k, -0.45 / v.len, 0.45 / v.len);
    }
    jv.off += 4;
    jv.lean += 2.6 * b.dir;
    jv.nod += 4 * b.dir;
    v.jolt = 1;
    v.squash.v -= f.at === "over" ? 2.2 : 0.9;
  }
  const b = v.block;
  if (!b || b.t >= b.of.len) return p;
  b.t += dt;
  const { holds, len } = b.of;
  let w = (1 - clamp((b.t - holds) / (len - holds), 0, 1) ** 2) * (b.of.share || 1);
  // (what it strikes back with comes first)
  if (!b.arm && busy(e)) w = 0;
  if (e.ctr) w = Math.min(w, clamp((CTR_BACK - e.ctr.t) / 0.05 + 1, 0, 1));
  if (e.dead || e.mode === "open") w = 0;
  b.w = w;
  if (!w) return p;
  const q = b.pose;
  if (b.arm) {
    for (const k in p) q[k] = p[k];
    q.off = mix(p.off, BRACER[b.at], w);
    q.lean = p.lean + 0.07 * b.dir * w;
    q.dip = p.dip + 0.04 * w;
    q.nod = p.nod + (b.at === "back" ? 0.25 : b.at === "over" ? 0.35 : 0) * w;
  } else {
    const to = guardOf(v)[b.at];
    // (the last blow of a flurry is let go of slowly, and the pose that comes next takes over from there)
    for (const k in p) q[k] = mix(p[k], to[k], w);
  }
  return q;
}
const mix = (a, b, k) => a + (b - a) * k;
const guardOf = (v) => (v.nock ? FEND.bow : v.type === "roller" ? FEND.ball : FEND.blade);

/** The pose of its mode, and over it, while it stands, what its hands do as it talks. */
function poseOf(e, v, look, t) {
  const p = modePose(e, v, look, t),
    s = e.says,
    still = !e.mode ? !(e.wind > 0 || e.butt > 0 || e.stun > 0) : ["guard", "stalk", "idle", "wait"].includes(e.mode);
  const g = s && s.t < SAYS && still && !e.dead && GESTURE[s.what];
  if (!g) return p;
  const u = s.t / SAYS;
  return g(p, Math.min(1, u * 6, (1 - u) * 4), s.t);
}

function modePose(e, v, look, t) {
  const S = POSES[e.style === "chain" ? "chain" : v.pose];
  // (cut through by a great stroke, it goes on standing there)
  if (e.dead) return e.fall?.way === "cut" ? S.guard || S.idle : e.fall?.way === "thrown" ? REEL : DOWN;
  if (e.ctr) return counterPose(e, v, S);
  if (!e.mode) {
    const p = simplePose(e, v, look);
    return p === S.idle ? idling(e, v, t, S) : p;
  }
  const m = e.str?.[e.n];
  switch (e.mode) {
    // the duelists
    case "draw":
      // (the hand goes to the hilt before the blade comes out)
      return e.mt < 0.1 && S.idle.wpn < 0 ? at(-1.0, -2.5, -0.3, 0.1, 0.12, 0.3, -0.3) : S.guard;
    case "guard":
    case "stalk":
      return S.guard;
    case "dart": {
      // (a long weapon stays where it was: only the body and the legs are thrown about)
      const D = e.dartV * (e.face || 1) > 0 ? DART_IN : DART_OUT;
      return v.len < 1.3 ? D : { ...D, arm: S.guard.arm, wpn: S.guard.wpn };
    }
    case "skip":
    case "over":
      return SKIP;
    case "fake":
      // everything but the flash
      return e.mt < 0.24 ? S.wind : S.guard;
    // what only some wardens do
    case "vault": {
      if (!e.glint) return LEAP;
      // (over Kit's head with the bow already bent)
      const aim = clamp(Math.atan2(look.y - 0.6, Math.max(0.4, look.x)), -1.3, 1.1);
      return at(aim, aim, aim + 0.12, 0.05, -0.05, 0.95, 0.35);
    }
    case "volley": {
      const aim = clamp(Math.atan2(look.y - 0.6, Math.max(0.4, look.x)), -0.8, 1.1);
      return at(aim, aim, aim + 0.12, 0.05 + aim * 0.12, 0.08, 0.35, -0.4);
    }
    case "rain":
      return at(1.35, 1.35, 1.45, 0.22, 0.1, 0.35, -0.4, 0.3);
    case "drum": {
      // the near stick goes up in the colour of the beat and comes down with it; the other one keeps time in between
      const since = t - (v.beatAt ?? -9),
        down = clamp(1 - since / 0.16, 0, 1),
        up = e.glint ? 1.55 * clamp(since / 0.2, 0, 1) : 0.5,
        a = up * (1 - down) - 0.5 * down,
        b = 0.35 + 0.45 * Math.sin(clamp((since - 0.1) / 0.25, 0, 1) * Math.PI);
      return at(a, a + 0.2, b, 0.12 * (1 - down) - 0.16 * down, 0.06 + 0.1 * down, 0.3, -0.3, -0.14 * down);
    }
    case "aim":
      return at(-0.2, 0.9, 1.9, 0.2, 0.1, 0.35, -0.45);
    case "cast":
      return at(-0.7, 0.4, 0.05, -0.34, 0.14, 0.75, -0.7);
    case "yanked":
      return at(0.3, 0.8, 0.25, -0.6, -0.02, 0.9, 0.3);
    case "whirl":
      return at(-0.6, 0.6, 2.2 + Math.sin(t * 22) * 0.2, 0.1, 0.2, 0.45, -0.5);
    case "sweep":
      return SWEEP;
    case "stamp":
      return S.stamp || STAMP;
    case "brace":
      return S.brace || BRACE;
    case "charge":
      return S.charge || BUTT;
    case "reap":
      return S.reap || LOW;
    case "reaped":
      return S.reaped || LOW_CUT;
    case "swap":
      return e.mt < 0.45 ? at(1.7, 2.6, 1.2, 0.25, 0.02, 0.2, -0.3, 0.2) : POSES.chain.guard;
    case "hold":
    case "flash":
      if (m?.stone) return e.mode === "hold" ? S.tear : S.heft;
      // (once the sword is out of its sheath, what follows is swung like any other)
      if (v.type === "still" && e.n > 0 && !m.low) return m.through ? S.coil : POSES.blade.wind;
      if (m?.crescent || (v.type === "still" && m?.through)) return S.wind;
      return m?.slam ? S.slam : m?.low ? LOW : m?.up ? RISE : m?.knife ? THROW : m?.dash ? S.coil : S.wind;
    case "strike":
      if (m?.leap && !e.ground) return m.slam ? S.slam : e.mt < LEAP_UP ? LEAPUP : S.strike;
      if (m?.bash) return RAM;
      if (m?.stone) return S.hurl;
      if (m?.crescent) return RISE_CUT;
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
      return e.last === "stamp" && S.stamped && e.mt < 0.17 ? S.stamped : S.rest || SPENT;
    case "open":
      return e.stuck ? S.slammed : REEL;
    // Kit's last heart: what is done about it, and afterwards (game/lastFall.js)
    case "kata":
      return kataPose(e, S);
  }
  return idling(e, v, t, S);
}

const CTR_BACK = 0.12; // how long the block stands before the weapon is drawn back for what follows it (game/counter.js)
/** The answer to a blow at a raised guard: out of the block straight into the cut, and through Kit with the whole body. */
function counterPose(e, v, S) {
  const { t } = e.ctr;
  // (the still one has its blade out already, from the block: it isn't put away first)
  if (v.type === "still" && t < COUNTER.swing) return t < CTR_BACK ? POSES.blade.guard : POSES.blade.wind;
  if (t < CTR_BACK) return S.guard || THROW;
  // (who has no blade swings what there is: the bow, a snowball, a fist)
  if (t < COUNTER.swing) return v.type === "roller" ? HEAVE : S.wind || THROW;
  if (v.type === "roller") return SLAM;
  return S.strike || THROWN;
}

const AT_REST = at(-1.05, -2.55, 0.05, 0.02, 0.03, 0.14, -0.18, -0.08); // the hand on the hilt, the blade put away
const LOOKS_OFF = at(-1.0, -0.9, 1.75, 0.16, 0.02, 0.12, -0.22, 0.34); // a hand over its eyes
const BACK_CUT = at(-2.2, -2.5, 0.6, -0.3, 0.2, 0.8, -0.8);
function kataPose(e, S) {
  switch (e.kata) {
    case "draw":
      return S.coil || S.wind || THROW;
    case "wind":
      return S.wind || THROW;
    case "raise":
      return S.slam || S.stamp || S.wind || HEAVE;
    case "slammed":
      return S.slammed || S.stamped || S.strike || SLAM;
    case "through":
    case "through3":
      return S.lunge || S.strike || THROWN;
    case "through2":
      return BACK_CUT;
    case "sheathing": {
      // (nobody is in a hurry now)
      const k = clamp(e.mt / 0.4, 0, 1),
        a = S.lunge || AT_REST,
        q = {};
      for (const j in AT_REST) q[j] = a[j] + (AT_REST[j] - a[j]) * k * k * (3 - 2 * k);
      return q;
    }
    case "sheathe":
      return AT_REST;
    case "lift":
      return at(e.lift, e.lift, e.lift + 0.15, 0.06 + e.lift * 0.14, 0.1, 0.5, -0.6);
    case "look":
      return LOOKS_OFF;
  }
  return S.guard;
}

const LEAP_UP = 0.2; // seconds a leaping blow is held over its head
const COIL = { arm: 0.16, wpn: 0.14, off: 0.12, lean: 0.05, dip: 0.05, n: 0.06, f: -0.08, nod: -0.05 };

/** One step of a spring towards `to`: `k` is how hard it pulls, `z` how little it swings past (1: not at all). */
function spring(o, a, v, to, k, z, dt) {
  // (in small steps, so a slow frame can't blow it up)
  const n = Math.ceil(dt / 0.008);
  for (let i = 0, d = dt / n; i < n; i++) {
    o.vel = v = v + ((to - a) * k * k - 2 * z * k * v) * d;
    a += v * d;
  }
  return a;
}
const step = { vel: 0 };
const springTo = (o, to, k, z, dt) => ((o.a = spring(step, o.a, o.v, to, k, z, dt)), (o.v = step.vel));

/**
 * A cut out of a whole turn of the body: the paper figure goes once round, back to Kit and front again, and the blow lands
 * as it comes about. (How wide the figure is seen: 1 from the front, -1 from the back.)
 */
function turning(e) {
  const m = e.str?.[e.n];
  let u = 0;
  if (e.mode === "reap") u = (e.mt - e.windFor + 0.18) / 0.24;
  else if (e.mode === "reaped") u = (e.mt + 0.18) / 0.24;
  else if (m?.spin || m?.wide) {
    const lead = 0.2,
      left = e.mode === "flash" ? flashOf(e, m) - e.mt : 0;
    if (e.mode === "strike") u = (lead + e.mt) / (lead + 0.06);
    else if (e.mode === "flash" && left < lead) u = (lead - left) / (lead + 0.06);
  }
  if (u <= 0 || u >= 1) return 1;
  const c = Math.cos(u * Math.PI * 2);
  return Math.abs(c) < 0.08 ? 0.08 * (Math.sign(c) || 1) : c;
}

/** How far a pole reaches behind the hand that holds it (a hilt is too short to matter). */
const BUTTS = { lancer: 0.95, monk: 0.98 };
/**
 * The nearest way to `a` a weapon can point with its hand `y` over the ground and nothing of it in the ground: a blade too
 * long to hang down lies with its point on the floor instead, ahead or behind.
 */
function clearOf(a, y, tip, butt) {
  const k = Math.PI * 2 * Math.round(a / (Math.PI * 2)),
    u = a - k,
    L = u < 0 ? tip : butt;
  y = Math.max(0.04, y);
  if (!L || Math.abs(Math.sin(u)) * L <= y) return a;
  const most = Math.asin(y / L) * Math.sign(u);
  return k + (Math.abs(u) < Math.PI / 2 ? most : Math.sign(u) * Math.PI - most);
}
/** How far over the ground the weapon hand is, for a body bent by `dip` and `lean` and an arm that points to `arm`. */
const handAt = (v, dip, lean, arm, reach) =>
  HIP -
  clamp(dip * 0.75 + 0.03, -0.05, 0.4) +
  v.armN.position.y * Math.cos(lean) +
  v.armN.position.x * Math.sin(lean) +
  (UPPER + FORE) * reach * Math.sin(arm);

/** How far a bow (or a throw) is drawn, 0 .. 1. */
const drawnOf = (e) =>
  e.wind > 0
    ? clamp(e.wind / (e.windFor || 0.42), 0, 1)
    : e.mode === "volley" || e.mode === "rain" || (e.mode === "vault" && e.glint)
      ? clamp(e.mt / (e.windFor || 0.45), 0.05, 1)
      : 0;
/**
 * Set a leg down: from a hip at (hx, hy) to a sole at (x, y), the knee forward. A stride a little too long for it
 * stretches the paper. `tip` turns the foot, toes down.
 */
function stand(leg, hx, hy, x, y, tip) {
  const dx = x - hx,
    down = Math.max(0.05, hy - y - ANKLE),
    d = Math.hypot(dx, down),
    long = clamp(d / ((THIGH + SHIN) * 0.995), 1, 1.35),
    a = THIGH * long,
    b = SHIN * long,
    q = clamp(d, 0.08, (a + b) * 0.998);
  const hip = Math.acos(clamp((a * a + q * q - b * b) / (2 * a * q), -1, 1)),
    knee = Math.PI - Math.acos(clamp((a * a + b * b - q * q) / (2 * a * b), -1, 1));
  leg.position.x = hx;
  leg.position.y = hy;
  leg.scale.y = long;
  leg.rotation.z = Math.atan2(dx, down) + hip;
  leg.shin.rotation.z = -knee;
  leg.foot.rotation.z = -leg.rotation.z + knee - tip;
}
/** Bend an arm so that its hand is `reach` (0 .. 1) of its length from the shoulder, in the direction `to`. */
function bend(arm, to, reach) {
  const e = Math.acos(clamp(reach, 0.3, 1));
  arm.rotation.z = to - e;
  arm.hand.rotation.z = 2 * e;
  return e;
}
const FASTEST = 17; // what a foot can do in a second
/** Where a foot is in its step, `u` through it: on the ground it goes back under the body, then it is swung forward. */
const TREAD = 0.56; // the share of a step a foot is on the ground
function tread(u, len, out) {
  u -= Math.floor(u);
  if (u < TREAD) {
    out.x = len * (1 - (2 * u) / TREAD);
    out.y = 0;
    out.tip = u > TREAD * 0.75 ? (u / TREAD - 0.75) * 1.6 : 0; // (the heel comes up first)
  } else {
    const k = (u - TREAD) / (1 - TREAD);
    out.x = len * (2 * k * k * (3 - 2 * k) - 1);
    out.y = Math.sin(k * Math.PI) * 0.12;
    out.tip = 0.4 * (1 - k) - 0.3 * k * Math.sin(k * Math.PI);
  }
  return out;
}
const sole = { x: 0, y: 0, tip: 0 };

/** Put a fighter in the pose its mode asks for. `look` is where the hero is, seen from it (ahead is positive). */
export function poseFighter(e, v, R, dt, t, look, fx = null) {
  if (e.beatT !== v.lastBeat) {
    v.lastBeat = e.beatT;
    v.beatAt = t;
    v.beatN = (v.beatN || 0) + 1;
  }
  // (how long ago an archer or a roller struck at arm's length)
  if (e.swung === v.swungAt) v.swung = (v.swung ?? 9) + dt;
  else {
    v.swungAt = e.swung;
    v.swung = 0;
    v.squash.v -= 1.6;
  }
  const p = fending(e, v, poseOf(e, v, look, t), dt),
    fends = v.block && v.block.t < v.block.of.len ? v.block.w : 0,
    j = v.j,
    jv = v.jv;
  // a blow goes through the whole body: the chest gives, the head snaps after it, the weapon is knocked out of line
  if (e.flash > (v.hitAt ?? -9)) {
    v.hitAt = e.flash;
    const back = look.x > 0 ? 1 : -1;
    jv.lean += 5 * back;
    jv.nod += 9 * back;
    jv.wpn -= 6;
    jv.off += 7;
    v.squash.v -= 2.4;
  }
  v.jolt = damp(v.jolt || 0, 0, 14, dt);
  const answers = e.ctr && !e.dead ? e.ctr.t : -1; // (how far into its counter-blow it is)
  const quick =
    answers > CTR_BACK ||
    ["strike", "lunge", "leap", "hop", "cast", "sweep", "charge", "reaped", "drum", "dart", "skip"].includes(e.mode) ||
    (e.mode === "kata" && /^(through|slammed)/.test(e.kata));
  // (a block is as quick as the weapon is light: a long blade would be seen to jump)
  const parries = fends > 0.1 && !quick,
    most = 21 / v.len; // (how fast it may turn in the hand then)
  const k = quick ? 48 : parries ? 40 : e.mode === "open" || e.dead ? 26 : e.mode === "rest" ? 15 : 21;
  // (a swing goes a little past its end and comes back, a guard settles, and held blows stand like stone)
  const z = quick ? 0.72 : e.mode === "hold" || e.mode === "flash" || e.mode === "wind" ? 0.95 : 0.62;
  // (a blow held back is drawn on a little further all the while: the coil gets tighter until it lets go)
  const coil =
    e.mode === "flash" || (e.mode === "wind" && !e.dead) ? clamp(e.mt / (e.windFor || DUEL.flash), 0, 1) ** 2 : 0;
  // (what is long in the hand never points into the ground: there it lies on it)
  const butt = BUTTS[v.type] || 0,
    lies = !v.nock && v.type !== "roller" && !e.dead && v.off < 0.5,
    rests = lies ? clearOf(p.wpn, handAt(v, p.dip, p.lean, p.arm, 0.85) - 0.04, v.len, butt) : p.wpn;
  for (const q in j) {
    const to =
      q === "wpn" && rests !== p.wpn
        ? rests
        : coil
          ? p[q] + coil * COIL[q] * (q === "arm" || q === "wpn" ? Math.sign(p[q]) : 1)
          : p[q];
    if (parries && (q === "arm" || q === "wpn")) jv[q] = clamp(jv[q], -most, most);
    const was = j[q];
    j[q] = spring(step, was, jv[q], to, q === "nod" || q === "off" ? k * 0.8 : k, z, dt);
    jv[q] = step.vel;
    if (parries && (q === "arm" || q === "wpn")) j[q] = clamp(j[q], was - most * dt, was + most * dt);
  }
  // on its feet it breathes; walking, each foot is set down and stays where it is while the body goes over it
  const strides = !e.mode || ["idle", "guard", "stalk", "vanish"].includes(e.mode);
  v.size ??= v.fig.scale.x;
  const pace = Math.abs(e.vx) / v.size,
    // (out of a quick step or a blow the feet find their stride again, they are not simply in it)
    walk = (v.walk = damp(v.walk || 0, strides ? clamp(pace / 1.4, 0, 1) : 0, strides ? 16 : 40, dt)),
    stride = clamp(0.17 + pace * 0.05, 0, 0.34);
  const ahead = Math.sign(e.vx) * (e.face || 1); // (backing off, it leans back and the legs go round the other way)
  v.ph += Math.min((pace * TREAD * Math.PI) / stride, 24) * dt * (ahead || 1);
  const tired = e.mode === "rest" || e.stun > 0 ? 1 : 0,
    breath = Math.sin(t * (tired ? 8 : 2.4) + e.id) * (tired ? 0.035 : 0.02);
  // a foot comes down twice a stride; the heavy ones raise dust with it
  const foot = Math.floor(v.ph / Math.PI);
  if (foot !== v.foot && walk > 0.5) {
    v.foot = foot;
    v.squash.v -= v.warden || v.type === "oni" ? 0.9 : 0.4;
    if (fx && (v.warden || v.type === "oni"))
      fx.scraps(e.x, e.y + 0.05, { n: 2, colors: DUST, speed: 1.4, up: 0.8, size: 0.09, life: 0.4 });
  }
  // feet that leave the ground stretch the figure, and landing squashes it
  const air = e.landed === false || e.ground === false;
  if (v.air && !air) v.squash.v -= v.warden ? 4.5 : 3.2;
  v.air = air;
  springTo(v.squash, air ? clamp(Math.abs(e.vy) * 0.006, 0, 0.09) : 0, 24, 0.42, dt);
  const sq = clamp(v.squash.a, -0.2, 0.2);
  v.fig.scale.set(v.size * (1 - sq * 0.6) * turning(e), v.size * (1 + sq), v.size);
  // the weight goes back before a blow and forward with it, and on guard it shifts from foot to foot
  const held0 = e.mode === "hold" || e.mode === "flash" || e.mode === "wind" || e.mode === "aim" || e.mode === "volley";
  const lead = e.mode === "strike" || e.mode === "cast" ? 0.16 : held0 ? -0.12 : 0;
  v.weight = damp(v.weight || 0, lead, lead > 0 ? 30 : 9, dt);
  const sway = strides && !walk && e.mode !== "idle" ? Math.sin(t * 3.1 + e.id * 1.7) : 0;
  // (the feet stay where they are, and the hips go from one to the other)
  const hipX = v.weight * 0.8 + sway * 0.04 - (fends ? 0.11 * v.jolt * v.block.dir : 0);
  v.off = damp(v.off, air ? 1 : 0, air ? 30 : 45, dt);
  const wide = Math.max(Math.abs(Math.sin(j.n)), Math.abs(Math.sin(j.f)));
  const dip =
    j.dip * 0.75 +
    (0.12 * wide * wide * (1 - walk) + (0.045 + 0.02 * Math.cos(v.ph * 2)) * walk) * (1 - v.off) +
    Math.abs(sway) * 0.012;
  const hipY = HIP - clamp(dip, -0.05, 0.4);
  [v.legN, v.legF].forEach((leg, i) => {
    const a = i ? j.f : j.n,
      s = tread(v.ph / (Math.PI * 2) + i * 0.5, stride, sole);
    // where the pose wants the foot: on the ground, unless the leg is thrown up high or there is no ground under it
    let x = HIP * Math.sin(a),
      y = Math.max(0, HIP * (1 - Math.cos(a)) - 0.2 * (1 - v.off)) + 0.1 * v.off,
      tip = 0.5 * v.off;
    // a foot that has to go somewhere else is lifted there
    const moved = dt > 0 ? Math.abs(x - v.step[i]) / dt : 0;
    v.step[i] = x;
    y += clamp(moved * 0.035 - 0.015, 0, 0.13) * (1 - v.off) * (1 - walk);
    x += (s.x + (i ? -0.04 : 0.04) - x) * walk;
    y += (s.y - y) * walk;
    tip += (s.tip - tip) * walk;
    // (and no foot is ever faster than an eye can follow)
    const at = (v.feet ||= [{}, {}])[i],
      go = FASTEST * dt,
      far = Math.hypot(x - (at.x ?? x), y - (at.y ?? y));
    if (far > go) {
      x = at.x + ((x - at.x) * go) / far;
      y = at.y + ((y - at.y) * go) / far;
    }
    at.x = x;
    at.y = y;
    stand(leg, hipX + (i ? -0.02 : 0.02), hipY, x, y, tip);
  });
  v.torso.position.x = hipX;
  v.torso.position.y = hipY - 0.02 + breath;
  const lean = j.lean - ahead * walk * 0.09 + Math.sin(v.ph * 2) * 0.02 * walk;
  v.torso.rotation.z = lean + (e.mode === "open" ? Math.sin(t * 9) * 0.05 : 0) + (tired ? breath : 0);
  // the folds of the skirt go with the thighs, a little late, and swing on when they stop
  {
    const a = v.legN.rotation.z,
      b = v.legF.rotation.z;
    springTo(v.fold[0], clamp(Math.min(a, b) * 0.5 - v.torso.rotation.z * 0.6, -0.75, 0.12), 17, 0.4, dt);
    springTo(v.fold[1], clamp(Math.max(a, b) * 0.45 - v.torso.rotation.z * 0.6, -0.1, 0.75), 17, 0.4, dt);
    v.skirt[0].rotation.z = v.fold[0].a;
    v.skirt[1].rotation.z = v.fold[1].a;
  }
  v.torso.scale.y = 1 + breath * 0.6;
  // held long before its flash, the weapon trembles
  const held = e.mode === "lock" || e.mode === "hold" || e.mode === "flash" || e.mode === "wind";
  const shiver = held ? Math.sin(t * 60) * 0.018 : 0;
  // (the arm's angles count from level ground, however far the body leans)
  // on guard an arm is bent, a blow goes out at full stretch, and drawn back for one the elbow folds
  const out = quick || e.mode === "open" || e.dead ? 1 : held ? 0.68 : 0.8,
    aims = drawnOf(e) > 0;
  v.reach[0] = damp(v.reach[0], aims ? 1 : out, quick ? 40 : 16, dt);
  v.reach[1] = damp(v.reach[1], aims ? 1 - 0.55 * drawnOf(e) : quick ? 0.92 : 0.74, quick ? 30 : 14, dt);
  const elbow = bend(v.armN, j.arm - v.torso.rotation.z + shiver, v.reach[0]);
  v.weapon.rotation.z = j.wpn - j.arm - elbow + shiver;
  if (v.type !== "roller") {
    // (swung past the ground, it is turned out of the way: seen shorter, never through the floor)
    let seen = 1;
    if (lies) {
      const y = Math.max(0.05, handAt(v, j.dip, v.torso.rotation.z, j.arm, v.reach[0])),
        n = Math.sin(j.wpn),
        deep = n < 0 ? -n * v.len : n * butt;
      if (deep > y) seen = Math.max(0.3, y / deep);
    }
    v.weapon.scale.x = seen;
  }
  bend(v.armF, j.off, v.reach[1]);
  v.head.rotation.z = j.nod - j.lean * 0.6 + clamp(look.y * 0.08, -0.25, 0.35) - Math.sin(v.ph * 2) * 0.025 * walk;
  // cloth comes along late: it streams behind a step or a leap, and swings on when the body has stopped
  const pull = clamp(e.vx * (e.face || 1) * -0.045 - (e.vy || 0) * (air ? 0.03 : 0) - jv.lean * 0.05, -0.9, 0.9);
  springTo(v.cloth, pull, 9, 0.3, dt);
  v.ribbon.rotation.z = Math.sin(t * 3 + e.id) * 0.1 + clamp(v.cloth.a, -1.1, 1.1);
  if (v.flag) v.flag.rotation.z = 0.1 + v.ribbon.rotation.z * 0.3 - j.lean * 0.3;
  if (v.drum) v.drum.scale.setScalar(1 + 0.09 * clamp(1 - (t - (v.beatAt ?? -9)) / 0.18, 0, 1));
  // everybody blinks (unless something is burning behind the mask)
  const blink = (t + e.id * 1.31) % (3.1 + (e.id % 3)) < 0.11 && !e.glint;
  v.slits.scale.y = blink ? 0.15 : 1;
  v.ribbon.scale.y = 1 + Math.sin(t * 5 + e.id) * 0.12;
  if (v.board) {
    // the board is up while it stands its guard, and swings aside when it strikes or is beaten open
    const up =
      e.mode === "guard" || e.mode === "draw" || e.mode === "hold" || e.mode === "hop" || e.str?.[e.n]?.bash
        ? 1
        : e.mode === "idle"
          ? 0.5
          : 0;
    v.boardUp = damp(v.boardUp ?? 0.5, up, 18, dt);
    const b = v.board;
    let bx = -0.05 + v.boardUp * 0.55,
      by = 0.06 + v.boardUp * 0.08,
      ba = (1 - v.boardUp) * 0.5;
    if (fends) {
      // the board goes to where the blow comes from, whatever its other hand is doing
      const to = BOARD[v.block.at];
      bx = mix(bx, to[0], fends);
      by = mix(by, to[1], fends);
      ba = mix(ba, to[2], fends);
    }
    const at = (v.boardAt ||= { x: bx, y: by, a: ba }),
      pull = fends ? 34 : 20;
    at.x = damp(at.x, bx, pull, dt);
    at.y = damp(at.y, by, pull, dt);
    at.a = damp(at.a, ba, pull, dt);
    b.position.set(at.x - v.jolt * 0.13, at.y, fends || v.boardUp > 0.5 ? 0.3 : -0.2);
    b.rotation.z = at.a - v.torso.rotation.z + v.jolt * 0.14;
  }
  const drawn = drawnOf(e);
  // the string let go: the hand flies back past the ear, and the bow arm gives
  if (v.nock && v.drew > 0.6 && !drawn && !e.dead) {
    jv.off += 11;
    jv.arm += 3.5;
    jv.lean += 1.6;
    v.reach[1] = 1;
  }
  v.drew = drawn;
  if (v.nock) {
    v.nock.visible = drawn > 0;
    v.nock.position.x = 0.12 - drawn * 0.3;
  }
  if (v.type === "roller") {
    // the snowball grows in its hands, and is gone for a moment after the throw
    if ((v.was > 0 && !drawn && !(e.butt > 0)) || (v.swung < 0.05 && v.loosed <= 0)) v.loosed = 0.35;
    v.was = drawn;
    v.loosed = Math.max(0, (v.loosed || 0) - dt);
    v.weapon.visible = v.loosed <= 0;
    v.weapon.scale.setScalar(0.8 + Math.max(drawn, e.butt > 0 ? 1 : 0) * 0.5);
    v.weapon.rotation.z = 0;
  }
  // the flash at the weapon's tip, and the same colour behind the mask
  // (only once the blow is really on its way: the same moment as the sign over its head, see game/moves.js)
  const sign = signOf(e);
  const tell = e.dead
    ? null
    : e.mode
      ? v.warden
        ? (sign?.lit && e.glint) || null
        : e.glint || null
      : e.butt > 0
        ? v.type === "roller"
          ? "violet"
          : "gold"
        : drawn > 0 && sign?.lit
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
  } else if (v.type === "shade" || e.fury) v.eyeM.emissive.set("#ff4a4a");
  v.eyeM.emissiveIntensity = damp(v.eyeM.emissiveIntensity, flash || v.type === "shade" || e.fury ? 1.4 : 0, 25, dt);
  // the bow of light behind the swing
  const bow = !e.mode && !e.ctr && v.type !== "roller" && v.swung < 0.16;
  const cutFor = answers >= 0 ? answers - COUNTER.swing : bow ? v.swung : e.mt; // (for how long it has been cutting)
  const cutting =
    !e.dead &&
    (bow ||
      (answers >= COUNTER.swing && answers < COUNTER.swing + 0.2) ||
      // (a leap is all wind-up until it comes down)
      (e.mode === "strike" && !e.str?.[e.n]?.knife && !(e.str?.[e.n]?.leap && e.mt < LEAP_UP)) ||
      e.mode === "lunge" ||
      e.mode === "charge" ||
      (e.mode === "kata" && e.mt < 0.12 && e.kata.startsWith("through")) ||
      (e.mode === "reaped" && e.mt < 0.2));
  const swept = e.mode === "reaped" || !!e.str?.[e.n]?.low;
  const len = DUEL.active + (e.dashLen || 0);
  const thrust = v.type === "lancer" || e.mode === "lunge" || e.mode === "charge" || !!e.str?.[e.n]?.dash;
  if (v.chain) poseChain(e, v, dt, t);
  // (a blow turned aside leaves a short pale stroke where the weapon went to meet it)
  const met = !cutting && fends && !v.block.arm && v.block.t < 0.1;
  if (met) {
    const { at, high, dir } = v.block;
    v.trailM.opacity = 0.9;
    v.trailM.color.copy(GLINT);
    v.thrust = false;
    v.trail.position.y = at === "over" ? 0.75 : 0.5;
    v.trail.scale.set(0.62 * dir, high === "low" ? -0.62 : 0.62, 1);
    v.trail.rotation.z =
      (at === "over" ? 1.1 : high === "high" ? 0.45 : high === "low" ? -0.35 : 0) * dir - v.torso.rotation.z;
  }
  v.trailM.opacity = met
    ? 0.9
    : cutting
      ? 0.95 * (1 - clamp((cutFor - len) / 0.1, 0, 1))
      : damp(v.trailM.opacity, 0, 14, dt);
  v.trailInk.opacity = v.trailM.opacity * 0.6;
  const seen = v.trailM.opacity > 0.03;
  if (cutting) v.thrust = thrust;
  v.trail.visible = seen && !v.thrust;
  v.streak.visible = seen && !!v.thrust;
  if (cutting) {
    // (the counter-blow is red: there was nothing to answer it with)
    if (answers >= 0) v.trailM.color.copy(SURE);
    else v.trailM.color.copy(TELL[e.mode === "reaped" ? "violet" : e.str?.[e.n]?.kind || "gold"]);
    // (a rising cut is painted from below)
    const up = !!e.str?.[e.n]?.up && !e.str[e.n].low;
    // (the brush comes round with the blade: the stroke is swept into its place, not simply there)
    const since = cutFor - (e.str?.[e.n]?.leap ? LEAP_UP : 0),
      late = 1 - clamp(since / 0.07, 0, 1);
    // (a sweep runs flat over the ground from behind the feet)
    v.trail.scale.set(swept ? 1.05 - 0.5 * late : 1, up ? -1 : swept ? 0.55 : 1, 1);
    v.trail.position.y = swept ? 0.3 : 0.5;
    v.trail.rotation.z =
      (swept ? -0.75 - 0.5 * late : up ? 1.65 - 1.3 * late * late : 1.3 * late * late) - v.torso.rotation.z;
    v.streak.scale.x = 1 - 0.7 * late * late;
    v.streak.rotation.z = -v.torso.rotation.z;
  }
  // the bar never turns with the puppet, and only shows once blood is up
  // (a warden's name stands where its bar will be: the bar comes once that has been read)
  v.up = e.mode === "wait" ? 0 : (v.up || 0) + dt;
  v.bar.visible = v.warden
    ? v.up > NAMED && !e.dead
    : (e.hp < e.maxHp || ELITE.has(v.type)) && !e.dead && !!e.mode && e.mode !== "idle";
  // the hilt flashes while the blade is still in its sheath
  if (v.type === "still") v.tip.position.x = e.mode === "strike" || e.mode === "rest" ? 1.15 : 0.02;
  if (v.stone) {
    // (it comes out of the ground as the fist closes, and is gone from it with the throw)
    const held = e.str?.[e.n]?.stone && !e.dead && (e.mode === "flash" || (e.mode === "hold" && e.mt > 0.12));
    v.stone.visible = !!held;
    if (held) v.stone.scale.setScalar(e.mode === "flash" ? 1 : clamp((e.mt - 0.12) / 0.15, 0.2, 1));
  }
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
      for (const m of eyes) m.material.opacity = e.mt >= DUEL.form ? 1 : 0;
    }
  }
  v.bar.scale.x = Math.sign(R.scale.x) || 1;
  v.fill.scale.x = damp(v.fill.scale.x, clamp(e.hp / (e.maxHp || e.hp || 1), 0.001, 1), 12, dt);
  v.fill.position.x = (-v.bw / 2) * (1 - v.fill.scale.x);
  if (v.cracks.length) {
    const open = e.mode === "open";
    const worn = Math.ceil((e.guard / e.maxGuard) * 3);
    v.cracks.forEach((m, i) => (m.visible = open || i < worn));
    v.mask.position.x = damp(v.mask.position.x, open ? 0.3 : 0.07, 12, dt);
    v.mask.position.y = damp(v.mask.position.y, open ? -0.12 : 0.04, 12, dt);
    v.mask.rotation.z = damp(v.mask.rotation.z, open ? -0.9 : 0, 12, dt);
  }
}

/** The weight on its chain: hanging, whirled round overhead, swept over the ground, or cast out and drawn back. */
function poseChain(e, v, dt, t) {
  const c = v.chain;
  const on = e.style === "chain" || (e.mode === "swap" && e.mt > 0.45);
  c.g.visible = on && !e.dead;
  if (c.hook) {
    c.hook.visible = on;
    v.weapon.visible = !on;
  }
  if (!on) return;
  const hand = { x: 0.45, y: 1.05 };
  let x = 0.62 + Math.sin(t * 2.2 + e.id) * 0.06,
    y = 0.42,
    slack = 0.14;
  if (e.mode === "aim" || e.mode === "stalk" || e.mode === "swap") {
    // it is never quite still while the duel is on, and turns faster as the cast comes
    c.a += dt * (e.mode === "aim" ? 24 : 9);
    x = hand.x - 0.1 + Math.cos(c.a) * 0.55;
    y = hand.y + 0.95 + Math.sin(c.a) * 0.3;
    slack = 0;
  } else if (e.mode === "cast") {
    x = 0.6 + (e.out || 0);
    y = 0.8;
    slack = e.back ? 0.3 : 0.05;
  } else if (e.mode === "whirl") {
    c.a += dt * 20;
    x = Math.cos(c.a) * (0.8 + e.mt);
    y = 0.75 + Math.sin(c.a) * 0.12;
    slack = 0;
  } else if (e.mode === "sweep") {
    const k = clamp(e.mt / 0.24, 0, 1);
    x = Math.cos(k * Math.PI) * WHIRL;
    y = 0.28;
    slack = 0;
  }
  c.x = damp(c.x ?? x, x, e.mode === "cast" || e.mode === "sweep" ? 60 : 22, dt);
  c.y = damp(c.y ?? y, y, 22, dt);
  c.ball.position.set(c.x, c.y, 0.3);
  c.ball.rotation.z = t * 6;
  c.links.forEach((m, i) => {
    const k = (i + 0.5) / c.links.length;
    m.position.set(hand.x + (c.x - hand.x) * k, hand.y + (c.y - hand.y) * k - Math.sin(k * Math.PI) * slack, 0.28);
    m.rotation.z = Math.atan2(c.y - hand.y, c.x - hand.x);
    m.scale.x = clamp(Math.hypot(c.x - hand.x, c.y - hand.y) * 0.55, 0.6, 2.8);
  });
  c.lit.material.opacity = e.glint ? 0.95 : 0;
  if (e.glint) c.lit.material.color.copy(TELL[e.glint]);
}
