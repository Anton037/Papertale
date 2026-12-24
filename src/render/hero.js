// The hero as a folded paper puppet: Fox, Crane and Hare are each built from origami facets on hinged parts, and
// every pose is animated from the game state (run cycles, jumps, attacks, glide, crouch-charge, the fan, the slip
// flat into the page, hurt, and the refold between forms).
import * as GFX from "../engine/index.js";
import { part, creatureMat, damp, clamp } from "./origami.js";
import { paperMat, glow, card } from "./paper.js";
import { Snip } from "./snip.js";
import { C } from "../game/hero.js";
import { cellAt } from "../game/world.js";
import { makeDizzy } from "./bosses.js";
import { SHU, SHU_D, SUMI, KIN } from "./motifs.js";

const TAU = Math.PI * 2;
const PLAIN = {
  fox: {
    l: "#f39a4a",
    m: "#de7430",
    d: "#b65622",
    cream: "#fff1dc",
    creamD: "#ecd7bb",
    ink: "#2b1b16",
    ear: "#6b2f22",
  },
  crane: {
    l: "#8fd0c9",
    m: "#64b3ae",
    d: "#3f8a8a",
    w: "#fbf6ea",
    wD: "#e5dccb",
    beak: "#f2bd52",
    crest: "#d9503f",
    ink: "#1f2a2c",
  },
  hare: { l: "#d9c8ea", m: "#bba5d3", d: "#9580b1", cream: "#fbf3ff", pink: "#f3b3c4", ink: "#2b2238" },
};
// Kit's look after freeing the Heron (10.1): deeper ember fur, a dusk-blue crane, and the lantern-keeper's teal
// scarf on every form, so the three puppets still read as one hero.
const SCARF = { scarf: "#3fb4a8", scarfD: "#2a857f", scarfL: "#7fd8cc" };
const LOOKS = {
  plain: PLAIN,
  lantern: {
    fox: {
      ...PLAIN.fox,
      l: "#ec7a3c",
      m: "#c9532b",
      d: "#93361d",
      cream: "#fff6e4",
      creamD: "#efd9b8",
      ear: "#4a1f18",
      ...SCARF,
    },
    crane: { ...PLAIN.crane, l: "#a9c9ec", m: "#7aa5d6", d: "#4f78ad", crest: "#f2b33d", ...SCARF },
    hare: { ...PLAIN.hare, l: "#cdb6ea", m: "#a98fd0", d: "#7f66ad", cream: "#fff7ff", pink: "#f7a6bd", ...SCARF },
  },
};
let PAL = PLAIN;

/** The scarf knotted at a puppet's neck (only in a look that has one): a band and a flap that streams behind. */
function scarf(P, mat, parent, x, y, s = 1) {
  if (!P.scarf) return null;
  const k = (pts) => pts.map(([a, b]) => [a * s, b * s]);
  const band = part(
    [
      {
        p: k([
          [-0.13, -0.05],
          [0.15, -0.09],
          [0.17, 0.02],
          [-0.11, 0.06],
        ]),
        c: P.scarf,
      },
      {
        p: k([
          [-0.11, 0.06],
          [0.17, 0.02],
          [0.14, 0.05],
          [-0.1, 0.08],
        ]),
        c: P.scarfL,
      },
    ],
    mat,
    { px: x, py: y, pz: 0.075 * s },
  );
  const flap = part(
    [
      {
        p: k([
          [0, 0.02],
          [-0.3, -0.05],
          [-0.26, 0.05],
        ]),
        c: P.scarfD,
      },
      {
        p: k([
          [0, 0.02],
          [-0.26, 0.05],
          [-0.4, 0.12],
          [-0.06, 0.07],
        ]),
        c: P.scarf,
      },
    ],
    mat,
    { px: -0.11 * s, py: 0, pz: -0.03 * s },
  );
  band.add(flap);
  parent.add(band);
  return flap;
}

/**
 * The headband every fold wears: facets for the head (so they cost no draw of their own), from its back (x0, y0) to the
 * brow (x1, y1), `w` wide, with a red blossom's dot over the eye. White, or red on a paper too pale to show it.
 */
function headband(P, x0, y0, x1, y1, w) {
  const pale = new GFX.Color(P.l).lightness() > 0.8;
  const c = pale ? SHU : "#fffaf0",
    dark = pale ? SHU_D : "#e3d6c0";
  const at = (t, v) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + v * w];
  const dot = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU,
      [cx, cy] = at(0.74, 0.5);
    dot.push([cx + Math.cos(a) * w * 0.4, cy + Math.sin(a) * w * 0.4]);
  }
  return [
    { p: [at(0, 0), at(1, 0), at(0.97, 1), at(0.03, 1)], c, d: 0.05 },
    { p: [at(0, 0), at(1, 0), at(1, 0.28), at(0, 0.28)], c: dark, d: 0.05 },
    { p: dot, c: pale ? "#fffaf0" : SHU, d: 0.05 },
  ];
}
/** The band's knot at the back of the head, its two ends streaming behind. */
function knot(P, mat, head, x, y, s = 1) {
  const pale = new GFX.Color(P.l).lightness() > 0.8;
  const c = pale ? SHU : "#fffaf0",
    dark = pale ? SHU_D : "#dccfb8";
  const k = (pts) => pts.map(([a, b]) => [a * s, b * s]);
  const tails = part(
    [
      {
        p: k([
          [0.02, -0.02],
          [-0.2, -0.1],
          [-0.36, -0.08],
          [-0.33, -0.16],
          [-0.18, -0.17],
          [0.01, -0.06],
        ]),
        c: dark,
      },
      {
        p: k([
          [0.02, 0.04],
          [-0.22, 0.06],
          [-0.42, 0],
          [-0.4, 0.09],
          [-0.21, 0.14],
          [0.01, 0.08],
        ]),
        c,
      },
      {
        p: k([
          [-0.05, -0.05],
          [0.04, -0.05],
          [0.05, 0.08],
          [-0.05, 0.08],
        ]),
        c,
      },
    ],
    mat,
    { px: x, py: y, pz: 0.02 },
  );
  head.add(tails);
  return tails;
}
/** A sheathed sword at the hip: black lacquer, a gold guard and a wrapped hilt. Facets for the body. */
const sheath = (x, y, s = 1, a = 0.16) => {
  const c = Math.cos(a),
    n = Math.sin(a);
  const k = (pts) => pts.map(([u, v]) => [x + (u * c - v * n) * s, y + (u * n + v * c) * s]);
  return [
    {
      p: k([
        [0, -0.035],
        [0, 0.035],
        [-0.4, 0.05],
        [-0.66, 0.1],
        [-0.68, 0.05],
        [-0.42, -0.02],
      ]),
      c: SUMI,
      z: 0.09,
    },
    {
      p: k([
        [-0.16, -0.034],
        [-0.11, -0.034],
        [-0.12, 0.045],
        [-0.17, 0.045],
      ]),
      c: SHU,
      z: 0.09,
    },
    {
      p: k([
        [0.02, -0.03],
        [0.24, -0.02],
        [0.24, 0.035],
        [0.02, 0.03],
      ]),
      c: "#3c4f86",
      z: 0.09,
    },
    {
      p: k([
        [0.06, 0],
        [0.09, 0.025],
        [0.12, 0],
        [0.09, -0.025],
      ]),
      c: "#f3e4c6",
      z: 0.09,
    },
    {
      p: k([
        [0.14, 0],
        [0.17, 0.025],
        [0.2, 0],
        [0.17, -0.025],
      ]),
      c: "#f3e4c6",
      z: 0.09,
    },
    {
      p: k([
        [-0.02, -0.065],
        [0.03, -0.065],
        [0.03, 0.065],
        [-0.02, 0.065],
      ]),
      c: KIN,
      z: 0.09,
    },
  ];
};
/** The drawn sword: a long curved blade of white paper with a line of light down its edge, in the Fox's paw. */
function buildBlade() {
  const g = new GFX.Group();
  const edge = [],
    back = [],
    ridge = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8,
      x = 0.12 + t * 0.92,
      y = t * t * 0.13;
    edge.push([x, y - 0.045 * (1 - t ** 6)]);
    ridge.push([x, y - 0.008 * (1 - t ** 6)]);
    back.unshift([x, y + 0.034 * (1 - t ** 8)]);
  }
  const steel = creatureMat({ rough: 0.35, emissive: "#8a8272" });
  const m = part(
    [
      { p: [...edge, ...back], c: "#cdd6e2" },
      { p: [...edge, ...[...ridge].reverse()], c: "#ffffff" },
      {
        p: [
          [-0.16, -0.032],
          [0.1, -0.032],
          [0.1, 0.032],
          [-0.16, 0.032],
        ],
        c: "#3c4f86",
      },
      {
        p: [
          [0.085, -0.08],
          [0.125, -0.08],
          [0.125, 0.08],
          [0.085, 0.08],
        ],
        c: KIN,
      },
    ],
    steel,
    { depth: 0.02, cast: false },
  );
  g.add(m);
  g.visible = false;
  return g;
}

// ---------- Fox: a small upright fox with a big plume tail ----------
function buildFox(mat) {
  const P = PAL.fox;
  const root = new GFX.Group();
  const legs = [];
  const leg = (x, z, far) =>
    part(
      [
        {
          p: [
            [-0.06, 0.02],
            [0.06, 0.02],
            [0.05, -0.24],
            [-0.05, -0.24],
          ],
          c: far ? P.d : P.m,
        },
        {
          p: [
            [-0.055, -0.2],
            [0.07, -0.2],
            [0.08, -0.3],
            [-0.06, -0.3],
          ],
          c: P.ink,
        },
      ],
      mat,
      { px: x, py: 0.3, pz: z },
    );
  for (const [x, z, far] of [
    [0.12, -0.09, 1],
    [-0.12, -0.09, 1],
    [0.12, 0.09, 0],
    [-0.12, 0.09, 0],
  ]) {
    const l = leg(x, z, far);
    legs.push(l);
    root.add(l);
  }
  const body = part(
    [
      {
        p: [
          [-0.25, 0],
          [0.21, 0],
          [0.27, 0.3],
          [0.02, 0.2],
        ],
        c: P.d,
      },
      {
        p: [
          [-0.25, 0],
          [0.02, 0.2],
          [-0.21, 0.4],
        ],
        c: P.m,
      },
      {
        p: [
          [-0.21, 0.4],
          [0.02, 0.2],
          [0.27, 0.3],
          [0.02, 0.5],
        ],
        c: P.l,
      },
      {
        p: [
          [0.08, 0.04],
          [0.22, 0.04],
          [0.28, 0.3],
          [0.14, 0.38],
          [0.08, 0.2],
        ],
        c: P.cream,
      },
      ...sheath(0.12, 0.09),
    ],
    mat,
    { px: 0, py: 0.28 },
  );
  root.add(body);
  const tail = part(
    [
      {
        p: [
          [0, 0],
          [-0.36, 0.02],
          [-0.44, 0.3],
        ],
        c: P.l,
      },
      {
        p: [
          [0, 0],
          [-0.44, 0.3],
          [-0.12, 0.24],
        ],
        c: P.d,
      },
      {
        p: [
          [-0.36, 0.02],
          [-0.62, 0.38],
          [-0.44, 0.3],
        ],
        c: P.cream,
      },
      {
        p: [
          [-0.44, 0.3],
          [-0.62, 0.38],
          [-0.4, 0.48],
        ],
        c: P.creamD,
      },
    ],
    mat,
    { px: -0.2, py: 0.12, pz: -0.05 },
  );
  body.add(tail);
  const head = part(
    [
      {
        p: [
          [-0.22, 0],
          [0.04, 0.0],
          [-0.06, 0.34],
          [-0.25, 0.18],
        ],
        c: P.m,
      },
      {
        p: [
          [0.04, 0.0],
          [0.2, 0.3],
          [-0.06, 0.36],
        ],
        c: P.l,
      },
      {
        p: [
          [0.04, 0.0],
          [0.2, -0.04],
          [0.44, 0.07],
          [0.2, 0.3],
        ],
        c: P.l,
      },
      {
        p: [
          [0.04, 0.0],
          [0.44, 0.07],
          [0.22, -0.06],
          [0.0, -0.07],
        ],
        c: P.cream,
      },
      {
        p: [
          [-0.16, -0.07],
          [0.06, -0.07],
          [-0.04, 0.1],
        ],
        c: P.creamD,
      },
      {
        p: [
          [0.39, 0.04],
          [0.47, 0.075],
          [0.4, 0.11],
        ],
        c: P.ink,
      },
      ...headband(P, -0.25, 0.205, 0.27, 0.225, 0.075),
    ],
    mat,
    { px: 0.06, py: 0.44, pz: 0.01 },
  );
  body.add(head);
  const earN = part(
    [
      {
        p: [
          [-0.13, 0.3],
          [0.05, 0.33],
          [-0.1, 0.64],
        ],
        c: P.l,
      },
      {
        p: [
          [-0.09, 0.34],
          [0.0, 0.35],
          [-0.09, 0.53],
        ],
        c: P.ear,
      },
    ],
    mat,
    { pz: 0.04 },
  );
  const earF = part(
    [
      {
        p: [
          [-0.25, 0.26],
          [-0.08, 0.31],
          [-0.25, 0.6],
        ],
        c: P.d,
      },
    ],
    mat,
    { pz: -0.05 },
  );
  head.add(earN, earF);
  const eye = new GFX.Mesh(new GFX.CircleGeometry(0.042, 10), paperMat(P.ink));
  eye.scale.y = 1.25;
  eye.position.set(0.12, 0.17, 0.06);
  head.add(eye);
  const shine = new GFX.Mesh(new GFX.CircleGeometry(0.013, 6), paperMat("#ffffff"));
  shine.position.set(0.128, 0.19, 0.062);
  head.add(shine);
  const flap = scarf(P, mat, body, 0.06, 0.43, 1.25);
  const tails = knot(P, mat, head, -0.25, 0.235);
  return { root, body, head, tail, legs, eye, ears: [earN, earF], spark: [0.18, 0.5], scarf: flap, tails };
}

// ---------- Crane: a folded crane with a long neck and two big wings ----------
function buildCrane(mat) {
  const P = PAL.crane;
  const root = new GFX.Group();
  const legs = [];
  for (const [x, z] of [
    [0.04, -0.05],
    [-0.06, 0.05],
  ]) {
    const l = part(
      [
        {
          p: [
            [-0.018, 0],
            [0.018, 0],
            [0.015, -0.36],
            [-0.015, -0.36],
          ],
          c: "#c0773a",
        },
        {
          p: [
            [-0.02, -0.34],
            [0.1, -0.34],
            [0.1, -0.37],
            [-0.02, -0.37],
          ],
          c: "#9a5a2a",
        },
      ],
      mat,
      { px: x, py: 0.37, pz: z },
    );
    legs.push(l);
    root.add(l);
  }
  const body = part(
    [
      {
        p: [
          [-0.34, 0.1],
          [0.0, -0.04],
          [0.0, 0.32],
        ],
        c: P.m,
      },
      {
        p: [
          [0.0, -0.04],
          [0.26, 0.12],
          [0.0, 0.32],
        ],
        c: P.l,
      },
      {
        p: [
          [-0.34, 0.1],
          [0.26, 0.12],
          [0.0, -0.04],
        ],
        c: P.d,
      },
    ],
    mat,
    { px: 0, py: 0.36 },
  );
  root.add(body);
  const tail = part(
    [
      {
        p: [
          [0, 0],
          [-0.12, 0.02],
          [-0.44, 0.42],
        ],
        c: P.l,
      },
      {
        p: [
          [0, 0],
          [-0.44, 0.42],
          [-0.04, 0.1],
        ],
        c: P.d,
      },
    ],
    mat,
    { px: -0.22, py: 0.1, pz: -0.02 },
  );
  body.add(tail);
  const neck = part(
    [
      {
        p: [
          [0, 0],
          [0.09, 0.04],
          [0.26, 0.46],
          [0.2, 0.46],
        ],
        c: P.w,
      },
      {
        p: [
          [0.09, 0.04],
          [0.14, 0.12],
          [0.26, 0.46],
        ],
        c: P.wD,
      },
    ],
    mat,
    { px: 0.14, py: 0.12, pz: 0.03 },
  );
  body.add(neck);
  const head = part(
    [
      {
        p: [
          [-0.05, -0.04],
          [0.08, -0.02],
          [0.06, 0.08],
          [-0.04, 0.07],
        ],
        c: P.w,
      },
      {
        p: [
          [0.06, -0.02],
          [0.24, -0.05],
          [0.06, 0.05],
        ],
        c: P.beak,
      },
      {
        p: [
          [-0.03, 0.06],
          [0.04, 0.07],
          [0.0, 0.12],
        ],
        c: P.crest,
      },
      ...headband({ l: "#444444" }, -0.045, 0.045, 0.062, 0.045, 0.026).map((f) => ({
        ...f,
        c: f.c === SHU ? f.c : SHU,
      })),
    ],
    mat,
    { px: 0.23, py: 0.47, pz: 0.01 },
  );
  neck.add(head);
  const eye = new GFX.Mesh(new GFX.CircleGeometry(0.025, 8), paperMat(P.ink));
  eye.position.set(0.03, 0.025, 0.05);
  head.add(eye);
  const wing = (far) =>
    part(
      [
        {
          p: [
            [-0.06, 0],
            [0.12, 0.02],
            [0.04, 0.56],
          ],
          c: far ? P.m : P.w,
        },
        {
          p: [
            [-0.06, 0],
            [0.04, 0.56],
            [-0.3, 0.66],
          ],
          c: far ? P.d : P.wD,
        },
        {
          p: [
            [0.04, 0.56],
            [-0.3, 0.66],
            [-0.08, 0.74],
          ],
          c: far ? P.d : P.l,
        },
      ],
      mat,
      { px: 0.0, py: 0.22, pz: far ? -0.12 : 0.1 },
    );
  const wingN = wing(false),
    wingF = wing(true);
  body.add(wingN, wingF);
  const flap = scarf(P, mat, body, 0.15, 0.15, 0.9);
  const tails = knot({ l: "#ffffff" }, mat, head, -0.045, 0.058, 0.5);
  return { root, body, head, neck, tail, legs, eye, wings: [wingN, wingF], spark: [0.08, 0.6], scarf: flap, tails };
}

// ---------- Hare: a sturdy hare with long ears and a big hind foot ----------
function buildHare(mat) {
  const P = PAL.hare;
  const root = new GFX.Group();
  const foot = (far) =>
    part(
      [
        {
          p: [
            [-0.1, 0.06],
            [0.06, 0.08],
            [0.04, -0.14],
            [-0.12, -0.1],
          ],
          c: far ? P.d : P.m,
        },
        {
          p: [
            [-0.12, -0.1],
            [0.04, -0.14],
            [0.24, -0.23],
            [-0.1, -0.23],
          ],
          c: far ? P.m : P.l,
        },
      ],
      mat,
      { px: -0.1, py: 0.23, pz: far ? -0.1 : 0.09 },
    );
  const footF = foot(true),
    footN = foot(false);
  root.add(footF, footN);
  const paw = (far) =>
    part(
      [
        {
          p: [
            [-0.04, 0],
            [0.05, 0],
            [0.06, -0.18],
            [-0.03, -0.18],
          ],
          c: far ? P.m : P.cream,
        },
      ],
      mat,
      { px: 0.14, py: 0.3, pz: far ? -0.08 : 0.1 },
    );
  const pawF = paw(true),
    pawN = paw(false);
  root.add(pawF, pawN);
  const body = part(
    [
      {
        p: [
          [-0.3, 0.0],
          [0.2, 0.0],
          [0.27, 0.24],
          [-0.02, 0.2],
        ],
        c: P.d,
      },
      {
        p: [
          [-0.3, 0.0],
          [-0.02, 0.2],
          [-0.22, 0.44],
          [-0.34, 0.22],
        ],
        c: P.m,
      },
      {
        p: [
          [-0.22, 0.44],
          [-0.02, 0.2],
          [0.27, 0.24],
          [0.08, 0.48],
        ],
        c: P.l,
      },
      {
        p: [
          [0.12, 0.02],
          [0.22, 0.02],
          [0.27, 0.24],
          [0.14, 0.3],
        ],
        c: P.cream,
      },
    ],
    mat,
    { px: 0, py: 0.16 },
  );
  root.add(body);
  const tail = part(
    [
      {
        p: [
          [-0.07, -0.05],
          [0.06, -0.06],
          [0.07, 0.07],
          [-0.02, 0.1],
          [-0.09, 0.04],
        ],
        c: P.cream,
      },
    ],
    mat,
    { px: -0.32, py: 0.2, pz: -0.03 },
  );
  body.add(tail);
  const head = part(
    [
      {
        p: [
          [-0.16, 0],
          [0.06, 0.0],
          [-0.02, 0.3],
          [-0.14, 0.26],
        ],
        c: P.m,
      },
      {
        p: [
          [0.06, 0.0],
          [0.26, 0.08],
          [0.2, 0.2],
          [-0.02, 0.3],
        ],
        c: P.l,
      },
      {
        p: [
          [0.06, 0.0],
          [0.26, 0.08],
          [0.12, -0.04],
        ],
        c: P.cream,
      },
      {
        p: [
          [0.24, 0.07],
          [0.29, 0.1],
          [0.25, 0.13],
        ],
        c: P.pink,
      },
      ...headband({ l: "#ffffff" }, -0.165, 0.19, 0.2, 0.19, 0.065),
    ],
    mat,
    { px: 0.08, py: 0.42, pz: 0.01 },
  );
  body.add(head);
  const ear = (far) =>
    part(
      far
        ? [
            {
              p: [
                [-0.05, 0],
                [0.05, 0],
                [0.0, 0.56],
                [-0.1, 0.5],
              ],
              c: P.d,
            },
          ]
        : [
            {
              p: [
                [-0.05, 0],
                [0.06, 0],
                [0.02, 0.58],
                [-0.09, 0.52],
              ],
              c: P.l,
            },
            {
              p: [
                [-0.025, 0.06],
                [0.03, 0.06],
                [0.0, 0.48],
                [-0.06, 0.44],
              ],
              c: P.pink,
            },
          ],
      mat,
      { px: far ? -0.1 : -0.02, py: 0.26, pz: far ? -0.06 : 0.04 },
    );
  const earN = ear(false),
    earF = ear(true);
  head.add(earN, earF);
  const eye = new GFX.Mesh(new GFX.CircleGeometry(0.04, 10), paperMat(P.ink));
  eye.scale.y = 1.2;
  eye.position.set(0.1, 0.15, 0.06);
  head.add(eye);
  const shine = new GFX.Mesh(new GFX.CircleGeometry(0.012, 6), paperMat("#ffffff"));
  shine.position.set(0.108, 0.17, 0.062);
  head.add(shine);
  const flap = scarf(P, mat, body, 0.08, 0.41, 1.1);
  return {
    root,
    body,
    head,
    tail,
    scarf: flap,
    tails: knot({ l: "#ffffff" }, mat, head, -0.16, 0.215, 0.95),
    feet: [footN, footF],
    paws: [pawN, pawF],
    legs: [],
    eye,
    ears: [earN, earF],
    spark: [0.2, 0.34],
  };
}

// ---------- the war fan used to parry: gold and white paper on black ribs, a red sun across it ----------
function buildFan() {
  const g = new GFX.Group();
  const ribs = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const pivot = new GFX.Group();
    const w = 0.13;
    const blade = card(
      [
        [0, 0],
        [-w * 0.25, 0.08],
        [-w, 0.72],
        [w, 0.72],
        [w * 0.25, 0.08],
      ],
      i % 2 ? "#fff3d8" : "#f6c96a",
      {
        depth: 0.012,
        amp: 0,
        cast: false,
        mat: paperMat(i % 2 ? "#fff3d8" : "#f6c96a", { emissive: "#ffcf6a", emissiveIntensity: 0.12 }),
      },
    );
    blade.position.z = i * 0.004;
    pivot.add(blade);
    // each rib carries its own strip of the sun, and a black stick
    const f = new Snip(),
      off = Math.abs(i - (n - 1) / 2) * 0.146,
      half = Math.sqrt(Math.max(0, 0.19 ** 2 - off ** 2));
    f.strip(0, 0, 0, 0.72, 0.022, SUMI, 0.0135);
    if (half)
      f.flat(
        [
          [-w * 0.62 * (0.45 - half) * 1.5, 0.45 - half],
          [w * 0.62 * (0.45 - half) * 1.5, 0.45 - half],
          [w * 0.62 * (0.45 + half) * 1.5, 0.45 + half],
          [-w * 0.62 * (0.45 + half) * 1.5, 0.45 + half],
        ],
        SHU,
        0.014,
      );
    if (i === 0 || i === n - 1) f.strip(0, 0, 0, 0.74, 0.05, SUMI, 0.0145);
    const strip = f.mesh();
    strip.position.z = blade.position.z;
    pivot.add(strip);
    g.add(pivot);
    ribs.push(pivot);
  }
  const flash = glow("#ffd76a", 2.2, 0);
  flash.position.set(0, 0.4, 0.1);
  g.add(flash);
  g.visible = false;
  return { g, ribs, flash };
}

/**
 * The hero view. update() reads the game's hero every frame; events() reacts to the frame's game events
 * (refold, parry, hurt) for one-shot flourishes.
 */
export function createHeroView(stage) {
  const root = new GFX.Group();
  stage.scene.add(root);
  const mats = { fox: creatureMat(), crane: creatureMat({ rough: 0.8 }), hare: creatureMat() };
  // The three puppets are built when first needed (the Fox at once, the others a moment after the page opens,
  // while the browser is idle), so opening the game doesn't wait for forms the first pages never use.
  const BUILD = { fox: buildFox, crane: buildCrane, hare: buildHare };
  const rigs = {};
  const flip = new GFX.Group(); // turns to face left or right like a card turning
  const lean = new GFX.Group(); // tilts the whole puppet (dives, slips)
  root.add(flip);
  flip.add(lean);
  // the lantern spark every form carries on its chest
  const sparkMat = new GFX.UnlitMaterial({ color: "#ffe28a" });
  const spark = new GFX.Mesh(new GFX.OctahedronGeometry(0.05, 0), sparkMat);
  const sparkGlow = glow("#ffcc55", 0.55, 0.55);
  sparkGlow.material.reach = 11; // (small to look at, but it is the lantern Kit carries)
  spark.add(sparkGlow);
  lean.add(spark);
  const fan = buildFan();
  const blade = buildBlade();
  lean.add(blade);
  const hilt = glow("#ffd76a", 1.1, 0);
  hilt.position.set(0.16, 0.4, 0.22);
  hilt.visible = false;
  lean.add(hilt);
  // stars round the head while Kit reels from a parried blow
  const dizzy = makeDizzy(lean);
  dizzy.g.position.y = 1.15;
  dizzy.g.scale.setScalar(0.55);
  root.add(fan.g);

  // a soft contact shadow on the floor under the puppet
  const blob = new GFX.Mesh(
    new GFX.CircleGeometry(0.42, 20),
    new GFX.UnlitMaterial({ color: "#000000", transparent: true, opacity: 0.22, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.renderOrder = 1;
  stage.scene.add(blob);

  // afterimages for the slip and the dash: translucent copies of the puppet that hold the pose they were left in
  const ghosts = [];
  const nodesOf = (o) => {
    const a = [];
    o.traverse((n) => a.push(n));
    return a;
  };
  const liveNodes = {};
  for (let i = 0; i < 4; i++) {
    const g = new GFX.Group(),
      gf = new GFX.Group(),
      gl = new GFX.Group();
    g.add(gf);
    gf.add(gl);
    const mat = new GFX.UnlitMaterial({ color: "#fff4dc", transparent: true, opacity: 0.35, depthWrite: false });
    g.visible = false;
    stage.scene.add(g);
    ghosts.push({ g, gf, gl, mat, forms: {}, t: 0, life: 0.24, op: 0.4, sink: false, sy: 1 });
  }
  /** The puppet for a form, built (with its afterimage copies) the first time it is asked for. */
  function rig(k) {
    if (rigs[k]) return rigs[k];
    const r = (rigs[k] = BUILD[k](mats[k]));
    r.root.visible = false;
    lean.add(r.root);
    liveNodes[k] = nodesOf(r.root);
    for (const gh of ghosts) {
      const c = r.root.clone(true);
      c.traverse((n) => {
        if (n.isMesh) {
          n.material = gh.mat;
          n.castShadow = false;
        }
      });
      c.visible = false;
      gh.gl.add(c);
      gh.forms[k] = { root: c, nodes: nodesOf(c) };
    }
    return r;
  }
  rig("fox");
  const later = globalThis.requestIdleCallback || ((f) => setTimeout(f, 200));
  for (const k of ["crane", "hare"]) later(() => rig(k));
  let ghostT = 0,
    ghostI = 0;
  /** Leave a copy of the puppet, in its current pose, at (x, y, z). A sinking one drops and flattens into the ink. */
  function ghost(x, y, z, color, { life = 0.24, op = 0.4, sink = false } = {}) {
    const g = ghosts[ghostI++ % ghosts.length];
    Object.assign(g, { t: life, life, op, sink });
    g.g.position.set(x, y, z);
    g.gf.rotation.copy(flip.rotation);
    g.gf.scale.copy(flip.scale);
    g.gl.position.copy(lean.position);
    g.gl.rotation.copy(lean.rotation);
    g.gl.scale.copy(lean.scale);
    g.sy = lean.scale.y;
    for (const k in g.forms) g.forms[k].root.visible = k === st.shown;
    const src = liveNodes[st.shown],
      dst = g.forms[st.shown].nodes;
    for (let i = 0; i < src.length; i++) {
      dst[i].position.copy(src[i].position);
      dst[i].rotation.copy(src[i].rotation);
      dst[i].scale.copy(src[i].scale);
    }
    g.mat.color.set(color);
    g.mat.opacity = op;
    g.g.visible = true;
  }

  const st = {
    face: 1,
    turn: 0,
    shown: null,
    bob: 0,
    blink: 2,
    idle: 0,
    tilt: 0,
    sq: 1,
    flash: 0,
    parryFlash: 0,
    throwT: 0,
    fold: 0,
    crumple: 0,
    earFlop: 0,
    earV: 0,
    lastForm: null,
    tailV: 0,
    tail: 0,
    sit: 0,
    sx: 1, // eased width, like st.sq for height
    takeoff: 0, // a short stretch as the feet leave the ground
    stompLand: 0, // a Hare stomp lands harder than a jump
    tuck: 0, // the Hare tucks in for a moment as a stomp starts
    stomping: false,
    stompA: 0, // the stomp spin, counted from its own start
    spinRest: 0, // what is left of a spin, eased back to upright
    hurtInv: 0, // blinking is for damage only, not the parry's brief safety
    hurtDir: 0, // +1: the blow came from in front
    popIn: 0, // unfolding back onto the page after an ink pit or a respawn
    popLen: 0.2,
    parryOn: false,
    parrySide: 1, // the fan opens towards the ink it meets
    snow: false,
    teeter: 0, // standing still with the toes over a drop: Kit wobbles at the edge
    cheer: 0, // the finish lantern lit: a happy hop and a spin
    wet: false, // out of an ink pool: Kit shakes itself dry as soon as it stands still
    still: 0, // how long it has stood
    shake: 0,
    read: 0, // standing by a sign: the head tips up to read it
  };

  // the top of the shown puppet's head: what comes to rest on Kit sits there (life.js)
  const crown = new GFX.Object3D();
  const CROWN = { fox: [-0.06, 0.35, 0.05], crane: [0.02, 0.1, 0.03], hare: [0.04, 0.29, 0.05] };

  function show(form) {
    if (st.shown === form) return;
    const r = rig(form);
    for (const k in rigs) rigs[k].root.visible = k === form;
    st.shown = form;
    spark.position.set(r.spark[0], r.spark[1], 0.09);
    r.head.add(crown);
    crown.position.set(...CROWN[form]);
  }

  function floorY(G, x, y) {
    const L = G.L;
    const cx = Math.floor(x);
    for (let cy = Math.floor(y); cy >= Math.max(0, Math.floor(y) - 14); cy--) {
      const ch = cellAt(L, cx, cy);
      if ("#CIR=YH".includes(ch) && ch !== " ") return cy + 1;
    }
    return null;
  }

  function update(G, dt, t) {
    const h = G.hero;
    lastHero = h;
    st.snow = G.def?.theme === "snow";
    const dead = G.state === "dead";
    // refold: the old form folds edge-on, the new one unfolds with a little overshoot
    const k = h.refold > 0 ? 1 - h.refold / 0.16 : 1;
    const folding = h.refold > 0 && k < 0.45 && h.refoldFrom;
    show(folding ? h.refoldFrom : h.form);
    const R = rigs[st.shown];
    const unfold = folding ? 1 - k / 0.45 : h.refold > 0 ? (k - 0.45) / 0.55 : 1;
    const pop = h.refold > 0 && !folding ? 1 + Math.sin(unfold * Math.PI) * 0.18 : 1;

    // facing: turn like a card on its hinge
    st.face = h.face;
    st.turn = damp(st.turn, h.face > 0 ? 0 : Math.PI, 26, dt);
    // turning round, the puppet flips like a card: mirrored, so its face, eyes and chest spark stay towards the player
    const fx = Math.cos(st.turn);
    flip.scale.x = Math.sign(fx || 1) * Math.max(0.04, Math.abs(fx));
    flip.rotation.y = folding ? (1 - unfold) * 1.4 : h.refold > 0 ? (1 - unfold) * -1.2 : 0;
    // drawn between the last two game steps, so motion stays smooth whatever the screen's refresh rate
    const rx = h.rx ?? h.x,
      ry = h.ry ?? h.y;
    root.position.set(rx, ry, 0);

    // squash and stretch
    // squash and stretch, eased over a few frames in both directions so the outline never pops
    let sx = 1,
      sy = 1;
    st.stompLand = Math.max(0, st.stompLand - dt);
    st.takeoff = Math.max(0, st.takeoff - dt);
    st.tuck = Math.max(0, st.tuck - dt);
    if (h.landT > 0) {
      const q = h.landT / 0.18;
      const hard = st.stompLand > 0 ? 1.5 : 1;
      sy = 1 - q * 0.22 * hard;
      sx = 1 + q * 0.16 * hard;
    } else if (!h.ground) {
      const s = clamp(h.vy / 30, -0.4, 0.5);
      sy = 1 + Math.abs(s) * 0.18;
      sx = 1 - Math.abs(s) * 0.1;
    }
    if (h.form === "hare" && h.ground && h.charge > 0) {
      const q = h.charge / C.hareChargeMax;
      sy *= 1 - q * 0.28;
      sx *= 1 + q * 0.14;
    }
    if (st.takeoff > 0) {
      const q = st.takeoff / 0.1;
      sy *= 1 + 0.25 * q;
      sx *= 1 - 0.15 * q;
    }
    if (st.tuck > 0) sy *= 0.85;
    // hurt: knocked squat for a moment
    const hq = h.hurtT > 0 && !dead ? h.hurtT / 0.35 : 0;
    if (hq > 0) {
      sy *= 1 - 0.18 * hq;
      sx *= 1 + 0.12 * hq;
    }
    st.sq = damp(st.sq, sy, 30, dt);
    st.sx = damp(st.sx, sx, 30, dt);
    lean.scale.set(st.sx * pop * (folding ? unfold : 1), st.sq * pop, pop);

    // tilt the whole puppet
    let tilt = 0,
      flat = 0;
    if (h.dodge) flat = 1;
    if (h.dive) tilt = -1.05;
    else if (h.dash || h.draw) tilt = -0.25;
    else if (!h.ground && h.form !== "hare") tilt = clamp(h.vy * 0.012, -0.2, 0.18);
    else if (h.ground && Math.abs(h.vx) > 1) tilt = -0.06 * Math.sign(h.vx) * h.face;
    st.tilt = damp(st.tilt, tilt, 18, dt);
    st.fold = damp(st.fold, flat, flat ? 40 : 18, dt);
    lean.rotation.z = st.tilt;
    // the toes over a drop with nothing under them: Kit teeters, rocking forward and back (never on a lily pad,
    // whose floor isn't in the grid)
    let edge = 0;
    if (G.state === "play" && h.ground && Math.abs(h.vx) < 0.3 && !h.atk && !h.dodge && !h.parry && h.hurtT <= 0) {
      const onPad = G.platforms.some((p) => h.x > p.x0 - 0.2 && h.x < p.x1 + 0.2 && Math.abs(h.y - p.y) < 0.1);
      const ahead = floorY(G, h.x + h.face * (h.w / 2 + 0.08), h.y + 0.2);
      if (!onPad && (ahead === null || ahead < h.y - 1.5)) edge = 1;
    }
    st.teeter = damp(st.teeter, edge, edge ? 5 : 12, dt);
    if (st.teeter > 0.01) lean.rotation.z += st.teeter * (-0.12 + Math.sin(t * 9) * 0.1);
    // the finish lantern lit: a hop and a full turn, once
    if (st.cheer > 0) {
      st.cheer = Math.max(0, st.cheer - dt);
      const u = 1 - st.cheer / 0.7;
      lean.position.y += Math.sin(Math.min(1, u * 1.4) * Math.PI) * 0.45;
      flip.rotation.y += u < 0.75 ? (u / 0.75) * TAU : 0;
    }
    lean.rotation.x = -st.fold * 1.42; // fold flat back into the page
    lean.position.y = st.fold * 0.05;
    // recoil away from the blow
    if (hq > 0) lean.rotation.z += 0.45 * hq * st.hurtDir;
    // its own blow turned aside: thrown back on the heels, then swaying upright again
    const reel = h.stunT > 0 && !dead ? h.stunT / C.stun : 0;
    if (reel > 0) lean.rotation.z += 0.5 * reel + Math.sin(t * 22) * 0.09;
    dizzy.g.visible = reel > 0;
    if (reel > 0) dizzy.update(t * 2);
    // spins (the Hare's stomp, the third combo hit) turn about the middle of the body, so the head never swings
    // through the floor. The stomp spin counts from its own start and eases back upright when it ends.
    if (h.stomp) {
      if (!st.stomping) st.stompA = 0;
      st.stompA -= dt * 22;
      st.spinRest = 0;
    } else if (st.stomping) {
      let a = st.stompA % TAU;
      if (a < -Math.PI) a += TAU;
      else if (a > Math.PI) a -= TAU;
      st.spinRest = a;
    }
    st.stomping = !!h.stomp;
    st.spinRest = damp(st.spinRest, 0, 18, dt);
    let spin = h.stomp ? st.stompA : st.spinRest;
    if (h.atk && h.atk.kind === "slash" && h.atk.n === 3) spin += -Math.min(1, h.atk.t / 0.22) * TAU;
    lean.position.x = 0;
    if (Math.abs(spin) > 1e-4) {
      const c = (h.h || 0.9) * 0.5 * lean.scale.y;
      lean.rotation.z += spin;
      lean.position.x = c * Math.sin(spin);
      lean.position.y += c * (1 - Math.cos(spin));
    }

    // standing about in the snow, Kit shivers now and then (until it settles down and tucks in)
    const idle = h.idleT || 0;
    if (st.snow && idle > 1.2 && idle < 4 && h.form !== "crane" && t % 3.1 < 0.45)
      lean.position.x += Math.sin(t * 70) * 0.014;

    // out of the ink and standing still for a moment, Kit shakes itself dry, from the nose down
    st.still = h.ground && Math.abs(h.vx) < 0.3 && !h.atk && !h.dodge && !h.parry && st.popIn <= 0 ? st.still + dt : 0;
    if (st.wet && st.still > 0.45) {
      st.wet = false;
      st.shake = 0.55;
      view.onShake?.(rx, ry + 0.5);
    }
    if (st.shake > 0) {
      st.shake = st.still > 0 ? Math.max(0, st.shake - dt) : 0;
      const u = Math.sin((st.shake / 0.55) * Math.PI);
      lean.rotation.z += Math.sin(t * 52) * 0.13 * u;
      lean.scale.x *= 1 + Math.sin(t * 52 + 1) * 0.08 * u;
    }

    // back onto the page after an ink pit or a respawn: the puppet unfolds from edge-on with a little overshoot
    if (dead) st.popIn = 0;
    if (st.popIn > 0) {
      st.popIn = Math.max(0, st.popIn - dt);
      const u = clamp(1 - st.popIn / st.popLen, 0, 1);
      const b = u - 1;
      const s = Math.max(0.001, 1 + 2.2 * b * b * b + 1.2 * b * b); // ease out with a small overshoot
      lean.scale.set(lean.scale.x * s, lean.scale.y * Math.max(0.001, 0.4 + 0.6 * s), lean.scale.z);
      flip.rotation.y += (1 - u) * -1.2;
    }

    // death: crumple into a ball
    st.crumple = damp(st.crumple, dead ? 1 : 0, dead ? 8 : 30, dt);
    if (st.crumple > 0.01) {
      const c = st.crumple;
      lean.scale.multiplyScalar(1 - c * 0.55);
      lean.rotation.z += c * 3.2;
    }

    // hurt: blink and flash
    st.flash = Math.max(0, st.flash - dt * 4);
    const m = mats[st.shown];
    m.emissive.setRGB(st.flash * 1.1, st.flash * 0.45, st.flash * 0.3);
    st.hurtInv = Math.max(0, st.hurtInv - dt);
    root.visible = !(st.hurtInv > 0 && h.inv > 0 && !h.dodge && Math.floor(t * 20) % 2 === 0 && h.hurtT <= 0) || dead;

    // left alone, Kit settles down (sits, tucks in, loafs) and after a while dozes off
    const settleK = clamp(((h.idleT || 0) - 4) / 0.6, 0, 1);
    const sit = settleK * settleK * (3 - 2 * settleK);
    const doze = clamp(((h.idleT || 0) - 11) / 1.2, 0, 1);
    st.sit = damp(st.sit, sit, sit > st.sit ? 6 : 22, dt);
    // breathing, blinking
    st.blink -= dt;
    if (st.blink < 0) st.blink = 2 + Math.random() * 3;
    R.eye.scale.y = (st.blink < 0.12 || doze > 0.5 ? 0.15 : 1 - st.sit * 0.25) * (st.shown === "crane" ? 1 : 1.25);
    const moving = h.ground && Math.abs(h.vx) > 0.6;
    const ph = h.runPhase * TAU * 0.85;
    const breathe = Math.sin(t * (2.6 - doze * 1.3)) * (0.012 + doze * 0.01);

    // ---- per-form poses ----
    const atk = h.atk;
    if (st.shown === "fox") {
      const legs = R.legs;
      if (moving) {
        // eased a little so the first stride does not pop out of the standing pose
        const a = Math.sin(ph) * 0.9;
        legs[0].rotation.z = damp(legs[0].rotation.z, a, 30, dt);
        legs[1].rotation.z = damp(legs[1].rotation.z, -a, 30, dt);
        legs[2].rotation.z = damp(legs[2].rotation.z, -a, 30, dt);
        legs[3].rotation.z = damp(legs[3].rotation.z, a, 30, dt);
        R.body.position.y = damp(R.body.position.y, 0.28 + Math.abs(Math.sin(ph)) * 0.05, 30, dt);
        R.body.rotation.z = damp(R.body.rotation.z, -0.08, 20, dt);
      } else if (!h.ground) {
        // rising legs tuck forward, falling legs reach down; blended through the apex rather than snapped
        const w = (clamp(h.vy / 6, -1, 1) + 1) / 2;
        legs[0].rotation.z = legs[2].rotation.z = damp(legs[0].rotation.z, 0.3 + 0.6 * w, 18, dt);
        legs[1].rotation.z = legs[3].rotation.z = damp(legs[1].rotation.z, -0.2 - 0.5 * w, 18, dt);
        R.body.position.y = damp(R.body.position.y, 0.28, 20, dt);
        R.body.rotation.z = damp(R.body.rotation.z, 0, 18, dt);
      } else {
        // standing; sitting, the hind legs fold forward under a raised chest
        legs.forEach((l, i) => (l.rotation.z = damp(l.rotation.z, i % 2 ? st.sit * 1.35 : 0, 14, dt)));
        R.body.position.y = 0.28 - st.sit * 0.08 + breathe;
        R.body.rotation.z = damp(R.body.rotation.z, st.sit * 0.32, 10, dt);
      }
      // tail: springy, trails the motion
      const want = moving
        ? -0.25 + Math.sin(ph * 0.5) * 0.15
        : !h.ground
          ? h.vy > 0
            ? -0.5
            : 0.35
          : Math.sin(t * 1.7) * 0.12 * (1 - st.sit) + st.sit * 0.95; // curled round the paws when sitting
      st.tailV += (want - st.tail) * 140 * dt - st.tailV * 12 * dt;
      st.tail += st.tailV * dt;
      R.tail.rotation.z = st.tail;
      R.head.rotation.z = moving ? 0.04 : Math.sin(t * 0.9) * 0.04 * (1 - doze) - st.sit * 0.22 - doze * 0.25;
      // slashes: the fox lunges and the head and front legs lead the swipe
      if (atk && atk.kind === "slash") {
        const q = clamp(atk.t / 0.12, 0, 1);
        const sw = atk.n === 2 ? -1 : 1;
        R.body.rotation.z = (-0.3 + q * 0.55) * sw;
        legs[2].rotation.z = legs[0].rotation.z = -1.4 * (1 - q) + 0.4;
        R.tail.rotation.z = 0.6 * sw;
        R.body.position.x = Math.sin(q * Math.PI) * 0.16;
      } else R.body.position.x = damp(R.body.position.x, 0, 20, dt);
      if (h.dash) {
        R.body.rotation.z = -0.2;
        for (const l of legs) l.rotation.z = 1.1;
        R.tail.rotation.z = -0.9;
      }
      // the draw cut: down on its haunches, the hand on the hilt, the tail up; then one long lunge through
      st.draw = damp(st.draw || 0, h.hold > C.drawFrom - 0.08 || G.duel ? 1 : 0, h.hold > 0 ? 16 : 24, dt);
      if (st.draw > 0.02 && !h.draw) {
        const q = st.draw,
          set = h.hold >= C.drawReady ? 1 : 0;
        R.body.position.y -= 0.09 * q;
        R.body.rotation.z += (-0.34 - R.body.rotation.z) * q;
        legs[0].rotation.z += (0.75 - legs[0].rotation.z) * q;
        legs[2].rotation.z += (0.6 - legs[2].rotation.z) * q;
        legs[1].rotation.z += (-0.7 - legs[1].rotation.z) * q;
        legs[3].rotation.z += (-0.55 - legs[3].rotation.z) * q;
        R.head.rotation.z += 0.3 * q;
        R.tail.rotation.z += (0.75 + Math.sin(t * 16) * 0.08 * set - R.tail.rotation.z) * q;
      }
      if (h.draw) {
        R.body.rotation.z = -0.32;
        for (const l of legs) l.rotation.z = 1.25;
        R.tail.rotation.z = -1.05;
      }
      if (hq > 0) R.tail.rotation.z = Math.max(R.tail.rotation.z, 0.7 * hq);
      // an ink creature close by: the ears prick up and turn forward, wary
      const earW = hq > 0 ? -0.6 : moving ? -0.18 : !h.ground ? -0.3 : (st.wary || 0) * 0.3;
      R.ears[0].rotation.z = damp(R.ears[0].rotation.z, earW, 12, dt);
      R.ears[1].rotation.z = R.ears[0].rotation.z * 0.8;
    } else if (st.shown === "crane") {
      const [wn, wf] = R.wings;
      let wa,
        wx = 0;
      if (hq > 0) {
        wa = -1.0;
        wx = 0.6;
      } else if (h.parry?.wings) {
        // the wing beat: up and hard down over the fan
        const q = clamp(h.parry.t / 0.2, 0, 1);
        wa = -1.1 + Math.sin(q * Math.PI) * 1.7;
        wx = 0.9;
      } else if (h.gliding) {
        wa = -0.55 + Math.sin(t * 5) * 0.08;
        wx = 1.05;
      } else if (h.dive) {
        wa = 0.6;
        wx = 0;
      } else if (atk && atk.kind === "flap") {
        const q = clamp(atk.t / atk.dur, 0, 1);
        wa = -1.2 + Math.sin(q * Math.PI) * 2.0;
        wx = 0.8;
      } else if (!h.ground) {
        wa = -0.5 + Math.sin(t * 16) * 0.7;
        wx = 0.7 + Math.sin(t * 16) * 0.3;
      } else if (moving) {
        wa = 0.35 + Math.sin(ph * 2) * 0.12;
      } else wa = 0.25 + Math.sin(t * 2.2) * 0.05;
      wn.rotation.z = damp(wn.rotation.z, wa, 28, dt);
      wf.rotation.z = damp(wf.rotation.z, wa * 0.92, 28, dt);
      wn.rotation.x = damp(wn.rotation.x, wx, 14, dt);
      wf.rotation.x = damp(wf.rotation.x, -wx, 14, dt);
      const legsUp = !h.ground;
      R.legs.forEach((l, i) => {
        const a = moving ? Math.sin(ph + i * Math.PI) * 0.6 : legsUp ? 1.25 : 0;
        l.rotation.z = damp(l.rotation.z, a, 20, dt);
      });
      R.neck.rotation.z = damp(
        R.neck.rotation.z,
        h.dive
          ? 0.5
          : h.gliding
            ? -0.55
            : moving
              ? -0.15 + Math.sin(ph * 2) * 0.08
              : Math.sin(t * 1.4) * 0.06 * (1 - st.sit) + st.sit * (0.55 + doze * 0.25), // head tucked down to rest
        12,
        dt,
      );
      R.head.rotation.z = h.gliding ? 0.4 : 0;
      R.body.position.y = 0.36 + (moving ? Math.abs(Math.sin(ph)) * 0.04 : breathe - st.sit * 0.06);
      R.tail.rotation.z = Math.sin(t * 3) * 0.05 + (h.gliding ? -0.25 : 0);
    } else {
      // hare
      const [fn, ff] = R.feet,
        [pn, pf] = R.paws;
      const crouch = (h.ground && h.charge > 0) || st.sit > 0.5;
      if (h.stomp) {
        fn.rotation.z = ff.rotation.z = 1.2;
        pn.rotation.z = pf.rotation.z = -1;
      } else if (atk && atk.kind === "kick") {
        const q = clamp(atk.t / 0.14, 0, 1);
        fn.rotation.z = -2.2 * Math.sin(Math.min(1, q) * Math.PI * 0.5) * (1 - clamp((atk.t - 0.14) / 0.14, 0, 1));
        R.body.rotation.z = 0.35 * Math.sin(q * Math.PI * 0.5);
      } else if (moving) {
        // a hopping gait: both feet together, body arcs
        const s = Math.sin(ph);
        fn.rotation.z = ff.rotation.z = damp(fn.rotation.z, s * 0.8, 30, dt);
        pn.rotation.z = pf.rotation.z = damp(pn.rotation.z, -s * 0.7, 30, dt);
        R.body.position.y = damp(R.body.position.y, 0.16 + Math.max(0, s) * 0.1, 30, dt);
        R.body.rotation.z = damp(R.body.rotation.z, -s * 0.12, 30, dt);
      } else if (!h.ground) {
        const w = (clamp(h.vy / 6, -1, 1) + 1) / 2;
        fn.rotation.z = ff.rotation.z = damp(fn.rotation.z, 0.4 - 1.3 * w, 18, dt);
        pn.rotation.z = pf.rotation.z = damp(pn.rotation.z, -0.4 + 1.0 * w, 18, dt);
        R.body.rotation.z = damp(R.body.rotation.z, -0.1 + 0.25 * w, 18, dt);
      } else {
        for (const p of [fn, ff, pn, pf]) p.rotation.z = damp(p.rotation.z, crouch ? 0.3 : 0, 14, dt);
        R.body.rotation.z = damp(R.body.rotation.z, crouch ? -0.2 : 0, 14, dt);
        R.body.position.y = 0.16 + breathe;
      }
      // ears flop on a spring: they lag behind every jump and land
      const target =
        hq > 0 ? 1.2 : crouch ? 1.1 : !h.ground ? (h.vy > 0 ? 0.6 : -0.35) : moving ? 0.35 : Math.sin(t * 1.3) * 0.06;
      st.earV += (target - st.earFlop) * 160 * dt - st.earV * 9 * dt;
      st.earFlop += st.earV * dt;
      R.ears[0].rotation.z = st.earFlop;
      R.ears[1].rotation.z = st.earFlop * 0.85 + 0.12;
      R.tail.rotation.z = Math.sin(t * 6) * 0.1;
    }

    // the sword: drawn for the length of a strike, its tip riding the crescent the strike leaves (fx.js), and held out
    // ahead in a dash
    const cut =
      st.shown === "fox" &&
      !dead &&
      ((atk && (atk.kind === "slash" || atk.kind === "sheathe" || atk.kind === "throw")) || !!h.dash || !!h.draw);
    if (cut) {
      const through = h.dash || h.draw,
        q = through ? 1 : clamp(atk.t / 0.12, 0, 1),
        e = 1 - (1 - q) * (1 - q);
      blade.rotation.z = through
        ? 0.04
        : atk.kind === "sheathe" // (held out a moment, then turned over and home)
          ? 0.04 + clamp((atk.t - 0.08) / 0.16, 0, 1) * 2.9
          : atk.kind === "throw"
            ? 1.9 - 2.4 * e
            : atk.n === 1
              ? 1.9 - 2.8 * e
              : atk.n === 2
                ? -1.6 + 3 * e
                : -0.05;
      // (its edge leads the way it is going)
      blade.scale.y = atk?.n === 2 && !through ? -1 : 1;
      blade.position.set(0.2, through ? 0.44 : 0.52, 0.16);
    }
    blade.visible = cut;
    // light on the hilt: gold once the draw cut is ready, violet while the blade is wet with ink
    {
      const set = h.hold >= C.drawReady && !dead,
        wet = h.soak > 0 && !dead;
      hilt.visible = set || wet;
      if (hilt.visible) {
        hilt.material.color.set(set ? "#ffd76a" : "#a35cff");
        // (it gutters before it dries)
        hilt.material.opacity =
          (wet && !set && h.soak < 1.2 ? 0.35 + 0.35 * (Math.sin(t * 22) > 0) : 0.8) - 0.1 * Math.sin(t * 9);
        hilt.scale.setScalar((set ? 1.1 : 1.35) + Math.sin(t * 12) * 0.12);
      }
    }

    // curiosity: near a glimmer it hasn't taken (or the page's lost page, from a little further off) Kit tips its
    // head towards it, and the chest spark warms, a quiet hint that something is hidden close by
    let cur = 0,
      lookA = 0,
      wary = 0;
    if (G.state === "play" && !dead) {
      const hy = h.y + 0.6;
      const near = (o, range, w) => {
        if (!o || o.taken) return;
        const dx = o.x - h.x,
          dy = o.y - hy,
          d = Math.hypot(dx, dy);
        const k = d < range ? (1 - d / range) * w : 0;
        if (k <= cur) return;
        cur = k;
        // only a thing ahead of the hero turns its head; one behind just warms the spark
        lookA = dx * h.face > -0.3 ? clamp(Math.atan2(dy, Math.abs(dx) + 0.6), -0.3, 0.45) : 0;
      };
      for (const g of G.glimmers) near(g, 4.5, 0.8);
      near(G.page, 7, 1);
      for (const f of G.foes) if (!f.dead && Math.abs(f.x - h.x) < 5 && Math.abs(f.y - h.y) < 3) wary = 1;
    }
    // standing still by a sign, Kit looks up at it as if reading
    let read = 0;
    if (G.state === "play" && h.ground && Math.abs(h.vx) < 0.5 && !wary)
      for (const sg of G.signs) if (Math.abs(sg.x - h.x) < 1.6) read = 1;
    // a freed Guardian rising over the page: Kit looks up at it
    if (G.boss?.dead) read = 1.6;
    st.read = damp(st.read, read, 4, dt);
    st.wary = damp(st.wary || 0, wary, 5, dt);
    st.curious = damp(st.curious || 0, Math.min(1, cur * 1.6), 4, dt);
    st.lookA = damp(st.lookA || 0, lookA, 6, dt);
    if (st.shown === "hare") R.head.rotation.z = 0;
    if (!atk && !h.dive && !h.gliding) R.head.rotation.z += st.curious * st.lookA + st.read * 0.32 * (1 - st.curious);

    // the spark glows brighter as hearts run low
    const low = h.hp <= 1 ? 1 : h.hp <= 2 ? 0.5 : 0;
    sparkGlow.material.opacity = Math.min(
      1,
      0.45 + Math.sin(t * (low ? 9 : 3)) * (0.15 + low * 0.2) + st.curious * (0.25 + Math.sin(t * 5) * 0.1),
    );
    spark.rotation.y = t * 2;

    // the scarf flap streams back with speed and in the air, and flutters in the wind of a run
    if (R.scarf) {
      const sp = Math.min(1, Math.abs(h.vx || 0) / 7);
      const air = h.ground ? 0 : h.vy < 0 ? 0.5 : 0.25;
      const want = -0.12 - sp * 0.75 - air * 0.6 + Math.sin(t * (6 + sp * 10)) * (0.05 + sp * 0.12);
      R.scarf.rotation.z = damp(R.scarf.rotation.z, want, 10, dt);
    }

    // the headband's ends stream behind in the same wind
    {
      const sp = Math.min(1, Math.abs(h.vx || 0) / 7);
      const want =
        0.35 -
        sp * 0.4 -
        (h.ground ? 0 : clamp(h.vy * 0.05, -0.6, 0.5)) +
        Math.sin(t * (5 + sp * 11)) * (0.06 + sp * 0.13);
      R.tails.rotation.z = damp(R.tails.rotation.z, want, 11, dt);
    }

    // the fan: snaps open in the perfect window, then folds away. Charged by three perfect parries in a row, it
    // hangs half open over the hero's shoulder, glowing (flickering as the charge runs out), until the Counter-fold
    // snaps it shut and throws.
    const p = h.parry;
    const charged = h.counter > 0 && !dead;
    // as the fan opens it turns towards the nearest ink coming at the hero, when there is one
    if (p && !st.parryOn) st.parrySide = threatSide(G, h);
    st.parryOn = !!p;
    st.throwT = Math.max(0, st.throwT - dt);
    if (p || st.parryFlash > 0 || charged || st.throwT > 0) {
      fan.g.visible = true;
      let spread;
      if (p) {
        const open = clamp(p.t / 0.045, 0, 1);
        const close = clamp((p.t - p.win) / (C.parryLen - p.win), 0, 1);
        spread = open * (1 - close * 0.9);
      } else if (st.throwT > 0) spread = (st.throwT / 0.22) * 0.55;
      else if (charged) spread = 0.62 + Math.sin(t * 3) * 0.05;
      else spread = 0;
      const n = fan.ribs.length;
      fan.ribs.forEach((r, i) => (r.rotation.z = (i / (n - 1) - 0.5) * 2.6 * spread - 0.25));
      // the fan hangs in the hero's own group, which follows the hero
      if (charged && !p) {
        // over the shoulder, behind the puppet
        fan.g.position.set(-h.face * 0.28, h.h * 0.78 + Math.sin(t * 2.4) * 0.04, -0.14);
        fan.g.scale.set(h.face * 1.05, 1.05, 1);
        fan.g.rotation.z = h.face * 0.35;
      } else {
        const side = p || st.parryFlash > 0 ? st.parrySide : h.face;
        fan.g.position.set(side * 0.42, 0.5, 0.3);
        fan.g.scale.set(side * 0.95, 0.95, 1);
        fan.g.rotation.z = -side * 0.5;
      }
      st.parryFlash = Math.max(0, st.parryFlash - dt * 3);
      const ember = charged ? (h.counter < 1 ? 0.3 + 0.3 * (Math.sin(t * 24) > 0) : 0.38 + Math.sin(t * 6) * 0.12) : 0;
      fan.flash.material.opacity = Math.max(st.parryFlash, ember);
      fan.flash.scale.setScalar(st.parryFlash > ember ? 1.5 + (1 - st.parryFlash) * 2.5 : 1.6);
      if (!p && st.parryFlash <= 0 && !charged && st.throwT <= 0) fan.g.visible = false;
    }
    // the chest spark burns gold while the fan is charged
    sparkMat.color.set(charged ? "#fff0a8" : "#ffe28a");
    sparkGlow.scale.setScalar(charged ? 0.95 + Math.sin(t * 6) * 0.12 : 0.55 + st.curious * 0.22);

    // afterimages
    ghostT -= dt;
    if ((h.dodge || h.dash || h.draw || (h.dive && h.dive.t < 0.3)) && ghostT <= 0) {
      ghostT = h.draw ? 0.025 : h.dive && !h.dodge && !h.dash ? 0.06 : 0.04;
      // the slip's pale blue would vanish on snow; the crane's dive leaves a short teal streak
      const col = h.dash || h.draw ? "#ffd98a" : h.dodge ? (st.snow ? "#7fa3d6" : "#dcecff") : "#64b3ae";
      ghost(root.position.x, root.position.y, -0.08, col);
    }
    for (const g of ghosts) {
      if (!g.g.visible) continue;
      g.t -= dt;
      const k = Math.max(0, g.t / g.life);
      g.mat.opacity = k * g.op;
      if (g.sink) {
        // sinking into the ink: drops and flattens as it goes under
        g.g.position.y -= 2 * dt;
        g.gl.scale.y = g.sy * k;
      }
      if (g.t <= 0) g.g.visible = false;
    }

    // contact shadow
    const fy = floorY(G, rx, ry + 0.2);
    if (fy !== null && !dead) {
      const dist = ry - fy;
      blob.visible = true;
      blob.position.set(rx, fy + 0.02, 0);
      const s = clamp(1 - dist / 8, 0.25, 1);
      blob.scale.setScalar(s);
      blob.material.opacity = 0.24 * s;
    } else blob.visible = false;
  }

  /** Which side the nearest foe ink is coming from (or the facing side when nothing is on its way). */
  function threatSide(G, h) {
    let best = 7,
      side = h.face;
    const cy = h.y + h.h / 2;
    for (const s of G.shots) {
      if (s.owner !== "foe") continue;
      const dx = s.x - h.x,
        d = Math.hypot(dx, s.y - cy);
      if (d < best && dx * s.vx <= 0) {
        best = d;
        side = Math.sign(dx) || h.face;
      }
    }
    return side;
  }

  let lastHero = null;
  function onEvent(e) {
    const h = lastHero;
    if (e.type === "hurt") {
      st.flash = 1;
      st.hurtInv = e.pit ? 0.8 : C.invHurt;
      st.hurtDir = e.fromX === undefined || !h ? 0 : Math.sign(e.fromX - e.x) * h.face;
    } else if (e.type === "parry") {
      st.parryFlash = 1;
      if (h) st.parrySide = Math.sign(e.x - h.x) || h.face;
    } else if (e.type === "counter") st.throwT = 0.22;
    else if (e.type === "jump" || e.type === "bigJump") st.takeoff = 0.1;
    else if (e.type === "stomp") st.stompLand = 0.18;
    else if (e.type === "stompStart") st.tuck = 0.06;
    else if (e.type === "finish") st.cheer = 0.7;
    else if (e.type === "pit") {
      // the puppet sinks into the ink where it fell, and unfolds again on the safe spot
      ghost(e.x, e.y, 0, "#2b2140", { life: 0.32, op: 0.85, sink: true });
      st.popIn = st.popLen = 0.2;
      st.wet = true;
    } else if (e.type === "newLook") {
      st.popIn = st.popLen = 0.35;
    } else if (e.type === "respawn") {
      // after the ink drains (0.5 s), the hero unfolds onto the page
      st.popLen = 0.22;
      st.popIn = 0.22 + 0.3;
      st.hurtInv = 0;
      st.wet = false;
    }
  }

  let lookKey = "plain|";
  /** Dress the hero in a look ("plain", or "lantern" once the Heron is freed): the puppets are rebuilt in it. */
  function setLook(name, paper = null) {
    const key = name + "|" + (paper?.id || "");
    if (key === lookKey) return PAL;
    lookKey = key;
    PAL = LOOKS[name] || PLAIN;
    if (paper?.look) {
      // a paper of the player's choosing, with the scarf over it once Kit has one
      const own = PAL.fox.scarf ? SCARF : {};
      PAL = Object.fromEntries(Object.entries(paper.look).map(([f, p]) => [f, { ...p, ...own }]));
    }
    const built = Object.keys(rigs);
    for (const k of built) {
      lean.remove(rigs[k].root);
      rigs[k].root.traverse((n) => n.isMesh && n.geometry.dispose()); // the afterimage copies share these
      for (const gh of ghosts) {
        gh.gl.remove(gh.forms[k].root);
        delete gh.forms[k];
      }
      delete rigs[k];
      delete liveNodes[k];
    }
    const shown = st.shown;
    st.shown = null;
    for (const k of built) rig(k);
    if (shown) show(shown);
    return PAL;
  }

  const view = { root, update, onEvent, rigs, setLook, crown, onShake: null };
  return view;
}
