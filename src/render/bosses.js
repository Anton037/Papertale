// The two bosses as big origami puppets. Both are paper creatures the Hush has soaked in ink: the Ink Heron of
// Lantern Pond and the Frost Owl of Snow Ridge. Their tells are drawn on them (gold glints for parries, violet for
// dodges), each parry folds a visible crease into them, and when beaten the ink drains and they turn back to paper.
import * as GFX from "../engine/index.js";
import { part, creatureMat, damp, clamp } from "./origami.js";
import { paperMat, glow, ellipsePts, card, disposeTree } from "./paper.js";
import { GOLD, VIOLET } from "./foes.js";
import { SUMI } from "./motifs.js";
import { createMoments } from "./moments.js";

const TAU = Math.PI * 2;
// tell colours, parsed once (set per frame without re-parsing a CSS string)
const C_GOLD = new GFX.Color(GOLD),
  C_VIOLET = new GFX.Color(VIOLET),
  HERON_EYE = [new GFX.Color("#ffd36a"), new GFX.Color("#b277ff")],
  OWL_EYE = [new GFX.Color("#ffb21f"), new GFX.Color("#c58aff")];
// how far a freed Guardian floats up off the page (the camera makes room for it)
export const FREED_LIFT = { heron: 3.2, owl: 3.6 };
// lift-off: starts gently (no jump in speed) and eases out into a hover
const liftOff = (u) => u * u * (3 - 2 * u);

// the lacquer of the Guardians' old armour, dull with ink, and the pale cord it is laced with
const LACQUER = "#8e2f2c",
  LACQUER_D = "#5f1f24",
  CORD = "#d8c9a8",
  HORN = "#e9dcc0";
/** Rows of laced armour plates between two edges, each a line of points [x, y] from top to bottom. */
function plates(left, right, rows, z = 0) {
  const at = (line, t) => {
    const u = t * (line.length - 1),
      i = Math.min(line.length - 2, Math.floor(u)),
      k = u - i;
    return [line[i][0] + (line[i + 1][0] - line[i][0]) * k, line[i][1] + (line[i + 1][1] - line[i][1]) * k];
  };
  const out = [];
  for (let r = rows - 1; r >= 0; r--) {
    const a = r / rows,
      b = Math.min(1, (r + 1.12) / rows);
    const [tl, tr, bl, br] = [at(left, a), at(right, a), at(left, b), at(right, b)];
    out.push({ p: [tl, bl, br, tr], c: r % 2 ? LACQUER_D : LACQUER, z });
    const m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    // the cord along the row's foot
    out.push({ p: [m(tl, bl, 0.62), m(tl, bl, 0.76), m(tr, br, 0.76), m(tr, br, 0.62)], c: CORD, z });
  }
  return out;
}

// a rubber-band neck: N card segments laid along a curve from base to head
function makeNeck(mat, n, width, colA, colB) {
  const g = new GFX.Group();
  const segs = [];
  for (let i = 0; i < n; i++) {
    const w0 = width * (1 - (i / n) * 0.45),
      w1 = width * (1 - ((i + 1) / n) * 0.45);
    const s = part(
      [
        {
          p: [
            [0, -w0 / 2],
            [1, -w1 / 2],
            [1, w1 / 2],
            [0, w0 / 2],
          ],
          c: i % 2 ? colA : colB,
        },
        {
          p: [
            [0, -w0 / 2],
            [1, -w1 / 2],
            [1, 0],
            [0, 0],
          ],
          c: colB,
        },
      ],
      mat,
      { depth: 0.18 },
    );
    g.add(s);
    segs.push(s);
  }
  const pts = Array.from({ length: n + 1 }, () => new GFX.Vector2());
  return {
    g,
    /** Lay the neck along a quadratic curve from a to b bending through c. */
    lay(a, c, b) {
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          u = 1 - t;
        pts[i].set(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y);
      }
      for (let i = 0; i < n; i++) {
        const p = pts[i],
          q = pts[i + 1];
        const s = segs[i];
        s.position.set(p.x, p.y, 0.05 + i * 0.01);
        s.rotation.z = Math.atan2(q.y - p.y, q.x - p.x);
        s.scale.x = Math.max(0.01, p.distanceTo(q) * 1.08);
      }
    },
  };
}

/** Gold crease lines folded into the boss, one per parry; five fold it over. */
function makeCreases(parent, lines) {
  const out = lines.map(([x0, y0, x1, y1]) => {
    const L = Math.hypot(x1 - x0, y1 - y0);
    const m = new GFX.Mesh(
      new GFX.PlaneGeometry(L, 0.07),
      new GFX.UnlitMaterial({ color: "#ffe08a", transparent: true, opacity: 0 }),
    );
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.62);
    m.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    parent.add(m);
    return m;
  });
  return {
    set(n, t) {
      out.forEach(
        (m, i) =>
          (m.material.opacity = i < n ? 0.75 + Math.sin(t * 6 + i) * 0.2 : damp(m.material.opacity, 0, 6, 1 / 60)),
      );
    },
  };
}

/** Little paper stars circling a dizzy boss (or a dizzy Kit). */
export function makeDizzy(parent) {
  const g = new GFX.Group();
  const stars = [];
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + Math.PI / 2,
      r = i % 2 ? 0.08 : 0.2;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  for (let i = 0; i < 4; i++) {
    const s = card(pts, "#ffe28a", {
      depth: 0.03,
      amp: 0,
      mat: paperMat("#ffe28a", { emissive: "#ffb83a", emissiveIntensity: 0.6 }),
    });
    g.add(s);
    stars.push(s);
  }
  parent.add(g);
  g.visible = false;
  return {
    g,
    update(t) {
      stars.forEach((s, i) => {
        const a = t * 3 + (i / stars.length) * TAU;
        s.position.set(Math.cos(a) * 0.9, Math.sin(a) * 0.25, Math.sin(a) * 0.6);
        s.rotation.z = t * 4;
      });
    },
  };
}

// ======================================================================== the Ink Heron
function buildHeron() {
  const mat = creatureMat({ rough: 0.45 });
  const C = {
    l: "#3b3466",
    m: "#2a2450",
    d: "#191536",
    wash: "#4b4a86",
    bill: "#e6b441",
    billD: "#b8862a",
    leg: "#1b1730",
  };
  const root = new GFX.Group();
  const legs = [];
  for (const [x, z] of [
    [-0.25, -0.15],
    [0.3, 0.15],
  ]) {
    const upper = part(
      [
        {
          p: [
            [-0.07, 0],
            [0.07, 0],
            [0.05, -1.4],
            [-0.05, -1.4],
          ],
          c: C.leg,
        },
      ],
      mat,
      { px: x, py: 2.95, pz: z },
    );
    const lower = part(
      [
        {
          p: [
            [-0.05, 0],
            [0.05, 0],
            [0.04, -1.5],
            [-0.04, -1.5],
          ],
          c: C.leg,
        },
        {
          p: [
            [-0.05, -1.48],
            [0.55, -1.5],
            [0.5, -1.58],
            [-0.35, -1.58],
          ],
          c: C.leg,
        },
      ],
      mat,
      { py: -1.4 },
    );
    upper.add(lower);
    root.add(upper);
    legs.push({ upper, lower });
  }
  const body = part(
    [
      {
        p: [
          [-1.6, 0.6],
          [-0.4, -0.2],
          [0.9, 0.5],
          [1.2, 1.4],
          [0.2, 1.8],
          [-1.0, 1.3],
        ],
        c: C.m,
      },
      {
        p: [
          [-1.0, 1.3],
          [0.2, 1.8],
          [1.2, 1.4],
          [0.3, 0.9],
        ],
        c: C.l,
      },
      {
        p: [
          [-1.6, 0.6],
          [-0.4, -0.2],
          [0.3, 0.9],
          [-1.0, 1.3],
        ],
        c: C.d,
      },
      {
        p: [
          [0.3, 0.9],
          [0.9, 0.5],
          [1.2, 1.4],
        ],
        c: C.wash,
      },
      // tail plumes
      {
        p: [
          [-1.4, 0.7],
          [-2.5, 0.2],
          [-1.6, 0.95],
        ],
        c: C.d,
      },
      {
        p: [
          [-1.3, 0.9],
          [-2.4, 0.75],
          [-1.5, 1.15],
        ],
        c: C.l,
      },
      // the breastplate it wore when it stood guard over the pond
      ...plates(
        [
          [0.3, 1.72],
          [0.12, 1.05],
          [-0.12, 0.2],
        ],
        [
          [1.18, 1.42],
          [1.08, 0.95],
          [0.62, 0.32],
        ],
        4,
      ),
    ],
    mat,
    { py: 3.0, depth: 0.55 },
  );
  root.add(body);
  const wing = (far) =>
    part(
      [
        {
          p: [
            [0, 0],
            [0.6, 0.15],
            [-0.2, 1.1],
            [-1.6, 0.6],
          ],
          c: far ? C.d : C.l,
        },
        {
          p: [
            [0, 0],
            [-1.6, 0.6],
            [-1.3, -0.1],
          ],
          c: far ? C.d : C.m,
        },
        {
          p: [
            [-1.6, 0.6],
            [-0.2, 1.1],
            [-2.0, 1.5],
          ],
          c: far ? C.m : C.wash,
        },
      ],
      mat,
      { px: 0.6, py: 1.35, pz: far ? -0.45 : 0.45, depth: 0.06 },
    );
  const wingN = wing(false),
    wingF = wing(true);
  body.add(wingN, wingF);
  const neck = makeNeck(mat, 11, 0.72, C.l, C.m);
  root.add(neck.g);
  const head = new GFX.Group();
  root.add(head);
  const skull = part(
    [
      {
        p: [
          [-0.42, -0.22],
          [0.25, -0.25],
          [0.35, 0.12],
          [-0.1, 0.32],
          [-0.45, 0.1],
        ],
        c: C.l,
      },
      {
        p: [
          [-0.42, -0.22],
          [0.25, -0.25],
          [-0.05, -0.02],
        ],
        c: C.d,
      },
      // crest plumes
      {
        p: [
          [-0.3, 0.2],
          [-1.25, 0.55],
          [-0.4, 0.32],
        ],
        c: C.d,
      },
      {
        p: [
          [-0.25, 0.26],
          [-1.05, 0.82],
          [-0.3, 0.36],
        ],
        c: C.wash,
      },
      // its helmet: the neck guard, the bowl with its ribs, the brim and the horns
      ...plates(
        [
          [-0.4, 0.2],
          [-0.78, -0.24],
        ],
        [
          [-0.1, 0.2],
          [-0.3, -0.28],
        ],
        3,
      ),
      {
        p: [
          [-0.46, 0.14],
          [0.28, 0.15],
          [0.22, 0.36],
          [0.02, 0.5],
          [-0.26, 0.48],
          [-0.44, 0.32],
        ],
        c: LACQUER,
      },
      {
        p: [
          [-0.46, 0.14],
          [-0.1, 0.14],
          [-0.14, 0.5],
          [-0.26, 0.48],
          [-0.44, 0.32],
        ],
        c: LACQUER_D,
      },
      {
        p: [
          [-0.5, 0.12],
          [0.42, 0.14],
          [0.3, 0.23],
          [-0.48, 0.21],
        ],
        c: SUMI,
      },
      {
        p: [
          [0.1, 0.22],
          [0.22, 0.22],
          [0.44, 0.52],
          [0.4, 0.92],
          [0.26, 0.56],
        ],
        c: HORN,
      },
      {
        p: [
          [0.1, 0.22],
          [0.18, 0.24],
          [0.06, 0.55],
          [-0.14, 0.86],
          [-0.02, 0.5],
        ],
        c: HORN,
      },
    ],
    mat,
    { depth: 0.32 },
  );
  head.add(skull);
  const billTop = part(
    [
      {
        p: [
          [0.25, -0.05],
          [1.55, -0.12],
          [0.3, 0.12],
        ],
        c: C.bill,
      },
    ],
    mat,
    { depth: 0.16 },
  );
  const billBot = part(
    [
      {
        p: [
          [0.25, -0.05],
          [1.45, -0.14],
          [0.25, -0.22],
        ],
        c: C.billD,
      },
    ],
    mat,
    { depth: 0.14 },
  );
  head.add(billTop, billBot);
  const eyeM = paperMat("#fff1c2", { emissive: "#ffd36a", emissiveIntensity: 0.5 });
  const eye = new GFX.Mesh(new GFX.CircleGeometry(0.085, 12), eyeM);
  eye.position.set(0.02, 0.07, 0.2);
  head.add(eye);
  const pupil = new GFX.Mesh(new GFX.CircleGeometry(0.04, 10), paperMat("#140f22"));
  pupil.position.set(0.035, 0.07, 0.205);
  head.add(pupil);
  const glint = glow(GOLD, 2.2, 0);
  glint.position.set(1.4, -0.1, 0.4);
  head.add(glint);
  const footGlint = glow(VIOLET, 2.4, 0);
  root.add(footGlint);
  const creases = makeCreases(body, [
    [-1.2, 0.5, 0.6, 1.5],
    [-1.4, 1.0, 0.8, 0.6],
    [-0.6, -0.05, -0.2, 1.7],
    [-1.0, 1.25, 1.0, 1.1],
    [0.2, 0.2, 0.9, 1.3],
  ]);
  const dizzy = makeDizzy(head);
  dizzy.g.position.set(0, 0.6, 0);
  // the ink wave of the sweep
  const wave = part(
    [
      {
        p: [
          [-1.4, 0],
          [1.4, 0],
          [1.2, 0.5],
          [0.6, 1.15],
          [0.95, 0.75],
          [0.3, 1.0],
          [-0.6, 0.6],
        ],
        c: "#2a1d4a",
      },
      {
        p: [
          [0.6, 1.15],
          [1.2, 0.5],
          [0.95, 0.75],
        ],
        c: "#7d55c9",
      },
      {
        p: [
          [-0.6, 0.6],
          [0.3, 1.0],
          [-0.1, 0.55],
        ],
        c: "#3c2a66",
      },
    ],
    creatureMat({ rough: 0.25, emissive: "#3a1a6a" }),
    { depth: 1.0 },
  );
  const waveGlow = glow(VIOLET, 3.2, 0.5);
  waveGlow.position.set(0.5, 0.7, 0.7);
  wave.add(waveGlow);
  wave.visible = false;
  return {
    root,
    body,
    legs,
    wingN,
    wingF,
    neck,
    head,
    billTop,
    billBot,
    eyeM,
    glint,
    footGlint,
    creases,
    dizzy,
    wave,
    mat,
    C,
  };
}

// ======================================================================== the Frost Owl
function buildOwl() {
  const mat = creatureMat({ rough: 0.7 });
  const C = {
    l: "#c9d8ee",
    m: "#a5b8d8",
    d: "#7c90b8",
    ink: "#3b3f73",
    inkD: "#272a52",
    face: "#eef3fb",
    beak: "#e7b24b",
    talon: "#4c3e5a",
  };
  const root = new GFX.Group();
  const feet = part(
    [
      {
        p: [
          [-0.5, 0.25],
          [-0.25, 0.25],
          [-0.3, 0],
          [-0.55, -0.05],
        ],
        c: C.talon,
      },
      {
        p: [
          [0.25, 0.25],
          [0.5, 0.25],
          [0.55, -0.05],
          [0.3, 0],
        ],
        c: C.talon,
      },
    ],
    mat,
    { pz: 0.3 },
  );
  root.add(feet);
  const body = part(
    [
      { p: ellipsePts(0, 1.25, 1.15, 1.25, 10), c: C.m },
      {
        p: [
          [-1.1, 1.6],
          [-0.2, 2.45],
          [0.3, 1.2],
          [-0.6, 0.4],
        ],
        c: C.l,
      },
      {
        p: [
          [0.3, 1.2],
          [1.1, 1.5],
          [0.8, 0.4],
          [0.0, 0.05],
        ],
        c: C.d,
      },
      {
        p: [
          [-0.55, 0.35],
          [0.0, 0.05],
          [0.55, 0.3],
          [0.45, 1.1],
          [-0.4, 1.1],
        ],
        c: C.face,
      },
      // ink soaking up from below: the Hush's stain
      {
        p: [
          [-1.05, 0.9],
          [-0.6, 0.15],
          [0.0, 0.0],
          [0.7, 0.2],
          [1.1, 0.85],
          [0.6, 0.55],
          [0.1, 0.75],
          [-0.5, 0.5],
        ],
        c: C.ink,
      },
      // chest chevrons
      {
        p: [
          [-0.3, 0.8],
          [-0.15, 0.65],
          [0.0, 0.8],
        ],
        c: C.m,
      },
      {
        p: [
          [0.05, 0.8],
          [0.2, 0.65],
          [0.35, 0.8],
        ],
        c: C.m,
      },
      {
        p: [
          [-0.15, 0.55],
          [0.0, 0.4],
          [0.15, 0.55],
        ],
        c: C.m,
      },
      // its breastplate, and the plates on its shoulders
      ...plates(
        [
          [-0.62, 1.75],
          [-0.66, 1.2],
          [-0.42, 0.72],
        ],
        [
          [0.62, 1.75],
          [0.66, 1.2],
          [0.42, 0.72],
        ],
        4,
      ),
      ...[-1, 1].flatMap((f) =>
        plates(
          [
            [f * 0.66, 1.98],
            [f * 0.74, 1.25],
          ],
          [
            [f * 1.14, 1.86],
            [f * 1.32, 1.18],
          ],
          3,
          0.06,
        ),
      ),
    ],
    mat,
    { py: 0.15, depth: 0.9 },
  );
  root.add(body);
  const head = new GFX.Group();
  head.position.set(0, 2.25, 0.1);
  body.add(head);
  const skull = part(
    [
      {
        p: [
          [-0.95, -0.35],
          [0.95, -0.35],
          [1.0, 0.35],
          [0.7, 0.6],
          [-0.7, 0.6],
          [-1.0, 0.35],
        ],
        c: C.l,
      },
      {
        p: [
          [-0.7, 0.6],
          [-1.0, 0.35],
          [-1.0, 1.15],
        ],
        c: C.d,
      },
      {
        p: [
          [0.7, 0.6],
          [1.0, 0.35],
          [1.0, 1.15],
        ],
        c: C.m,
      },
      { p: ellipsePts(-0.42, 0.05, 0.4, 0.38, 9), c: C.face },
      { p: ellipsePts(0.42, 0.05, 0.4, 0.38, 9), c: C.face },
      {
        p: [
          [-0.12, 0.0],
          [0.12, 0.0],
          [0.0, -0.35],
        ],
        c: C.beak,
      },
      // the helmet over its brow, a crescent moon standing on it
      {
        p: [
          [-0.98, 0.4],
          [0.98, 0.4],
          [0.78, 0.74],
          [0.3, 0.96],
          [-0.3, 0.96],
          [-0.78, 0.74],
        ],
        c: LACQUER,
      },
      {
        p: [
          [0.25, 0.4],
          [0.98, 0.4],
          [0.78, 0.74],
          [0.3, 0.96],
          [0.15, 0.96],
        ],
        c: LACQUER_D,
      },
      ...[-0.5, -0.18, 0.18, 0.5].map((x) => ({
        p: [
          [x - 0.025, 0.42],
          [x + 0.025, 0.42],
          [x * 0.7 + 0.02, 0.92 - Math.abs(x) * 0.12],
          [x * 0.7 - 0.02, 0.92 - Math.abs(x) * 0.12],
        ],
        c: CORD,
      })),
      {
        p: [
          [-1.08, 0.36],
          [0, 0.3],
          [1.08, 0.36],
          [1.0, 0.5],
          [0, 0.45],
          [-1.0, 0.5],
        ],
        c: SUMI,
      },
      {
        p: [
          [0, 0.42],
          [0.34, 0.56],
          [0.6, 0.92],
          [0.62, 1.42],
          [0.36, 0.98],
          [0, 0.72],
          [-0.36, 0.98],
          [-0.62, 1.42],
          [-0.6, 0.92],
          [-0.34, 0.56],
        ],
        c: HORN,
      },
    ],
    mat,
    { depth: 0.7 },
  );
  head.add(skull);
  const eyes = [-0.42, 0.42].map((x) => {
    const iris = new GFX.Mesh(
      new GFX.CircleGeometry(0.2, 14),
      paperMat("#ffd65a", { emissive: "#ffb21f", emissiveIntensity: 0.4 }),
    );
    iris.position.set(x, 0.05, 0.42);
    const pupil = new GFX.Mesh(new GFX.CircleGeometry(0.1, 12), paperMat("#140f22"));
    pupil.position.z = 0.005;
    iris.add(pupil);
    head.add(iris);
    return { iris, pupil };
  });
  const wing = (side) =>
    part(
      [
        {
          p: [
            [0, 0],
            [side * 0.35, -0.15],
            [side * 0.6, -1.5],
            [side * 0.15, -1.2],
          ],
          c: side < 0 ? C.d : C.m,
        },
        {
          p: [
            [0, 0],
            [side * 0.15, -1.2],
            [side * -0.1, -1.35],
          ],
          c: C.ink,
        },
        {
          p: [
            [side * 0.35, -0.15],
            [side * 0.6, -1.5],
            [side * 0.55, -0.5],
          ],
          c: C.l,
        },
      ],
      mat,
      { px: side * 0.95, py: 2.0, pz: 0.25, depth: 0.1 },
    );
  const wingL = wing(-1),
    wingR = wing(1);
  body.add(wingL, wingR);
  const glint = glow(GOLD, 2.6, 0);
  glint.position.set(0, 0.1, 0.8);
  head.add(glint);
  const creases = makeCreases(body, [
    [-0.9, 1.6, 0.6, 2.2],
    [-0.8, 0.6, 0.9, 1.4],
    [-0.2, 0.2, 0.3, 2.1],
    [-1.0, 1.2, 1.0, 0.9],
    [0.2, 0.4, 0.9, 2.0],
  ]);
  const dizzy = makeDizzy(head);
  dizzy.g.position.set(0, 0.9, 0);
  return { root, body, head, eyes, wingL, wingR, feet, glint, creases, dizzy, mat, C };
}

export function createBossView(stage, fx) {
  let R = null,
    kind = null;
  const st = { flash: 0, drain: 0, sq: 1, bob: 0 };
  // rain telegraphs: violet shimmer strips where the ink will fall
  const marks = [];
  for (let i = 0; i < 9; i++) {
    const m = new GFX.Mesh(
      new GFX.PlaneGeometry(0.9, 14),
      new GFX.UnlitMaterial({
        color: VIOLET,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        additive: true,
      }),
    );
    m.visible = false;
    stage.scene.add(m);
    marks.push(m);
  }

  // the owl's dive: a dark violet ring and spot on the floor mark where the talons will land (normal blending, so it
  // reads on pale snow as well as on dusk ink; it pulses faster as the owl commits)
  const DIVE_INK = "#5b2a9e";
  const diveMark = new GFX.Group();
  const dmRing = new GFX.Mesh(
    new GFX.RingGeometry(0.9, 1.15, 36),
    new GFX.UnlitMaterial({ color: DIVE_INK, transparent: true, opacity: 0, depthWrite: false }),
  );
  const dmSpot = new GFX.Mesh(
    new GFX.CircleGeometry(1.25, 36),
    new GFX.UnlitMaterial({ color: DIVE_INK, transparent: true, opacity: 0, depthWrite: false }),
  );
  dmRing.rotation.x = dmSpot.rotation.x = -Math.PI / 2;
  dmSpot.position.y = 0.01;
  dmRing.renderOrder = dmSpot.renderOrder = 2;
  diveMark.add(dmRing, dmSpot);
  diveMark.visible = false;
  stage.scene.add(diveMark);

  const moments = createMoments(stage);

  function ensure(b) {
    if (kind === b.id) return;
    if (R) {
      // the other Guardian's puppet: off the stage and its own geometry and materials freed (shared caches stay)
      stage.scene.remove(R.root);
      disposeTree(R.root);
      if (R.wave) (stage.scene.remove(R.wave), disposeTree(R.wave));
    }
    R = b.id === "heron" ? buildHeron() : buildOwl();
    kind = b.id;
    stage.scene.add(R.root);
    if (R.wave) stage.scene.add(R.wave);
    // remember each vertex colour so the ink can drain into plain paper when the boss is freed
    R.root.traverse((o) => {
      if (o.isMesh && o.geometry.attributes.color && !o.userData.ink) {
        o.userData.ink = o.geometry.attributes.color.array.slice();
        const pa = o.userData.ink.slice();
        for (let i = 0; i < pa.length; i += 3) {
          const l = 0.3 * pa[i] + 0.59 * pa[i + 1] + 0.11 * pa[i + 2];
          // paper: warm, bright, keeps a ghost of the old shading
          const v = 0.72 + Math.min(1, l * 3) * 0.28;
          pa[i] = v;
          pa[i + 1] = v * 0.97;
          pa[i + 2] = v * 0.9;
        }
        o.userData.paper = pa;
      }
    });
    st.drain = 0;
  }

  function setDrain(k) {
    R.root.traverse((o) => {
      if (!o.userData.ink) return;
      const a = o.geometry.attributes.color.array,
        ink = o.userData.ink,
        pa = o.userData.paper;
      for (let i = 0; i < a.length; i++) a[i] = ink[i] + (pa[i] - ink[i]) * k;
      o.geometry.attributes.color.changed();
    });
  }

  function update(G, dt, t) {
    const b = G.boss;
    moments.update(G, dt, t);
    if (!b) {
      if (R) R.root.visible = false;
      marks.forEach((m) => (m.visible = false));
      diveMark.visible = false;
      return;
    }
    ensure(b);
    R.root.visible = !(b.hidden && (b.id === "owl" || b.sunk > 0.98)); // (under the ink, or in the snow)
    const flash = clamp(1 - (G.t - b.flash) / 0.1, 0, 1);
    R.mat.emissive.setRGB(flash * 0.9, flash * 0.85, flash * 0.7);
    // the freed boss drains to paper
    if (b.dead) {
      st.drain = Math.min(1, st.drain + dt / 2.2);
      setDrain(st.drain);
    } else if (st.drain > 0) {
      st.drain = 0;
      setDrain(0);
    }
    R.creases.set(b.dead ? 0 : b.crease, t);
    R.dizzy.g.visible = (b.mode === "folded" || b.mode === "downed") && !b.dead;
    if (R.dizzy.g.visible) R.dizzy.update(t);
    const intro = b.state === "intro" ? b.intro || 0 : 1;
    if (kind === "heron") heronPose(b, G, dt, t, intro);
    else owlPose(b, G, dt, t, intro);
    // dive marker: tightens, darkens and pulses faster as the owl commits
    const diving = b.id === "owl" && b.mode === "dive" && b.diveP && !b.landed && !b.dead;
    diveMark.visible = !!diving;
    if (diving) {
      const k = clamp(b.mt / 0.75, 0, 1);
      const pulse = 0.5 + 0.5 * Math.sin(t * (8 + k * 14));
      diveMark.position.set(b.diveP.tx, G.def.arena.floor + 0.08, -0.1);
      dmRing.scale.setScalar(1.8 - k * 0.8 + pulse * 0.06);
      dmRing.material.opacity = 0.45 + k * 0.4 + pulse * 0.1;
      dmSpot.material.opacity = 0.14 + k * 0.2 + pulse * 0.06;
    }
    // freed: lifts off the page and eases out into a gentle hover, wings still moving
    if (b.dead && st.drain > 0.6) {
      const u = liftOff(clamp((st.drain - 0.6) / 0.4, 0, 1));
      R.root.position.y += u * FREED_LIFT[kind] + Math.sin(t * 1.6) * 0.08 * u;
    }
    // risen and whole again, it bows once to Kit, and the page's colour comes back in what falls from its wings:
    // pale petals over the pond, glittering snow over the summit
    R.root.rotation.z = 0;
    if (b.dead && st.drain >= 1) {
      st.freedT = (st.freedT || 0) + dt;
      const bow = Math.sin(clamp((st.freedT - 0.3) / 1.5, 0, 1) * Math.PI);
      R.root.rotation.z = -(Math.sign(G.hero.x - b.x) || 1) * 0.32 * bow;
      if (fx && st.freedT < 5 && Math.random() < dt * 9)
        fx.scraps(R.root.position.x + (Math.random() - 0.5) * 3, R.root.position.y + 2.5, {
          n: 1,
          colors: kind === "heron" ? ["#f6b8c8", "#fff1f4", "#ffe08a"] : ["#ffffff", "#d8ecff", "#fff6dc"],
          speed: 0.8,
          up: 0.3,
          size: 0.12,
          life: 2.6,
          grav: 1.6,
          dir: -Math.PI / 2,
          spread: 2,
          flutter: 0.5,
        });
    } else st.freedT = 0;
  }

  /** Build a Guardian's puppet ahead of its fight (on the page's open, behind the page turn), hidden until it comes. */
  function prepare(id) {
    ensure({ id });
    st.lastX = undefined;
    st.lunge = st.walk = 0;
    R.root.visible = false;
    if (R.wave) R.wave.visible = false;
  }

  function heronPose(b, G, dt, t, intro) {
    const f = b.face;
    // the jab: the whole bird lunges into it (a stride forward, the body thrown low), so the neck doesn't have to
    // stretch the whole way across the pond on its own
    const jabOut = b.mode === "jab" && b.jabWind > 0 && b.mt > b.jabWind && b.head;
    const reachX = jabOut ? Math.max(0, (b.head.x - b.x) * f - 2) : 0;
    st.lunge = damp(st.lunge || 0, Math.min(3.2, reachX * 0.35), jabOut ? 16 : 7, dt);
    const bx = (b.rx ?? b.x) + f * st.lunge;
    // walking: the legs stride with the ground it covers instead of the bird sliding along
    const vx = st.lastX === undefined || dt <= 0 ? 0 : ((b.rx ?? b.x) - st.lastX) / dt;
    st.lastX = b.rx ?? b.x;
    const rushing = b.mode === "rush" && !!b.rushP;
    st.walk = damp(st.walk || 0, rushing ? 2.1 : b.mode === "idle" && Math.abs(vx) > 0.2 ? 1 : 0, rushing ? 20 : 8, dt);
    st.walkPh = (st.walkPh || 0) + Math.min(Math.abs(vx), rushing ? 13 : 6) * dt * 2.4;
    R.root.position.set(bx, (b.ry ?? b.y) - (1 - intro) * 7 - (b.sunk || 0) * 9.5, -0.6);
    // turning round, the Heron flips like a card on its hinge (as the hero and the ink creatures do)
    const want = f > 0 ? 0 : Math.PI;
    st.turn = intro < 1 || st.turn === undefined ? want : damp(st.turn, want, 12, dt);
    const cx = Math.cos(st.turn);
    R.root.scale.set(Math.sign(cx || 1) * Math.max(0.04, Math.abs(cx)), 1, 1);
    const folded = b.mode === "folded";
    const lift = b.mode === "dive" ? (b.lift ?? 1) : 0;
    // body: bobs, leans into jabs, folds over when creased five times
    const jabK = b.mode === "jab" && b.jabWind ? clamp((b.mt - b.jabWind) / 0.12, 0, 1) : 0;
    st.bob = Math.sin(t * 2) * 0.06;
    const lean = folded
      ? -0.75
      : st.lunge > 0.2
        ? -0.18 - st.lunge * 0.14
        : b.mode === "recoil"
          ? 0.25
          : b.mode === "jab"
            ? jabK > 0
              ? -0.18
              : 0.1
            : b.mode === "rain" || b.mode === "hunt"
              ? 0.15
              : b.mode === "rush"
                ? rushing
                  ? -0.42
                  : 0.12
                : 0;
    R.body.rotation.z = damp(R.body.rotation.z, lean, 10, dt);
    R.body.position.y = 3.0 + st.bob - (folded ? 1.1 : 0) + lift * 0.6;
    // legs: knees bend when folded or crouching for the dive
    const bend = folded ? 1.2 : b.mode === "dive" && b.mt < 0.85 ? 0.6 * Math.sin(lift * Math.PI) : 0;
    R.legs.forEach((L, i) => {
      L.bu = damp(L.bu ?? 0, bend * 0.9 + (b.mode === "dive" && b.mt > 0.85 ? -1.2 : 0), 10, dt);
      L.bl = damp(L.bl ?? 0, -bend * 1.6 + (b.mode === "dive" && b.mt > 0.85 ? 1.0 : 0), 10, dt);
      L.upper.rotation.z = L.bu;
      L.lower.rotation.z = L.bl;
      L.upper.position.y = 2.95 - (folded ? 1.1 : 0) + lift * 0.6;
      // a stride: in the lunge the near leg reaches forward and the far one pushes back; walking, they swing in turn
      const sw = Math.sin(st.walkPh + i * Math.PI);
      L.upper.rotation.z += (i ? -0.22 : 0.2) * st.lunge + sw * 0.32 * st.walk;
      L.lower.rotation.z += Math.max(0, -sw) * 0.55 * st.walk;
    });
    // the stamp: the near foot lifts high with a violet glint, then slams
    if (b.mode === "stamp") {
      const L = R.legs[1];
      const up = b.stamped ? 0 : Math.sin(Math.min(1, b.stampK || 0) * Math.PI * 0.5);
      L.upper.rotation.z = -1.1 * up;
      L.lower.rotation.z = 1.9 * up;
      R.footGlint.position.set(0.3 + up * 1.2, 1.2 + up * 0.8, 0.6);
      R.footGlint.material.opacity = b.glint === "violet" ? 0.9 : 0;
    } else R.footGlint.material.opacity = 0;
    R.root.position.y += (b.hop || 0) * 1.4;
    // wings: tucked; flare on recoil, the rain call and the dive
    const spread =
      b.mode === "dive"
        ? 1
        : b.mode === "recoil"
          ? 0.6 + Math.sin(b.mt * 30) * 0.2
          : b.mode === "rain"
            ? 0.8
            : b.mode === "rush"
              ? 0.55
              : b.mode === "hunt"
                ? 0.45
                : b.mode === "tide" || b.sinkP?.up
                  ? 0.95
                  : b.mode === "last"
                    ? 0.3
                    : b.mode === "rise"
                      ? 0.9 + Math.sin(t * 10) * 0.1
                      : b.dead
                        ? 0.7 + Math.sin(t * 6) * 0.3
                        : 0.05;
    R.wingN.rotation.z = damp(R.wingN.rotation.z, -spread * 1.6, 10, dt);
    R.wingF.rotation.z = damp(R.wingF.rotation.z, -spread * 1.3, 10, dt);
    R.wingN.rotation.x = damp(R.wingN.rotation.x, spread * 0.9, 10, dt);
    R.wingF.rotation.x = damp(R.wingF.rotation.x, -spread * 0.9, 10, dt);
    // neck and head follow the game's head point (in local, face-relative space)
    const hx = (b.head.x - b.x) * f - st.lunge,
      hy = b.head.y - b.y + (b.mode === "sink" ? (b.sunk || 0) * 9.5 : 0);
    const base = { x: 0.85 - (folded ? 0.6 : 0), y: R.body.position.y + 1.6 + lift * 0.0 };
    const head = { x: hx, y: hy };
    const ctrl = { x: (base.x + head.x) * 0.5 - 0.9, y: Math.max(base.y, head.y) + 0.9 };
    R.neck.lay(base, ctrl, head);
    R.head.position.set(head.x, head.y, 0.12);
    const aim =
      b.mode === "jab" && b.aim
        ? Math.atan2(b.aim.y - b.head.y, (b.aim.x - b.head.x) * f)
        : b.mode === "rain" || b.mode === "hunt" || b.sinkP?.up
          ? 1.0
          : folded
            ? -0.9
            : b.mode === "volley"
              ? -0.25
              : 0;
    R.head.rotation.z = damp(R.head.rotation.z, clamp(aim, -1.2, 1.2), 14, dt);
    // bill opens to spit and to call the rain
    const open =
      b.mode === "volley" && b.glint
        ? 0.35
        : (b.mode === "rain" && b.mt < 1) || b.mode === "hunt" || (b.mode === "tide" && b.rising)
          ? 0.45
          : b.mode === "rise"
            ? 0.5
            : 0;
    R.billBot.rotation.z = damp(R.billBot.rotation.z, -open, 20, dt);
    R.billTop.rotation.z = damp(R.billTop.rotation.z, open * 0.3, 20, dt);
    // tells
    const g = b.glint === "gold" ? C_GOLD : b.glint === "violet" ? C_VIOLET : null;
    R.glint.material.opacity = damp(R.glint.material.opacity, g ? 0.95 : 0, 25, dt);
    if (g) R.glint.material.color.copy(g);
    R.glint.scale.setScalar(2 + Math.sin(t * 28) * 0.35);
    R.eyeM.emissive.copy(HERON_EYE[b.phase === 2 ? 1 : 0]);
    R.eyeM.emissiveIntensity = 0.5 + (b.phase === 2 ? 0.6 : 0) + (b.glint ? 0.6 : 0);
    // the sweep's wave runs along the floor
    if (b.sweep && b.sweep.wind >= 1 && b.sweep.k < 1) {
      const front = b.x + b.face * (1 + 16 * b.sweep.k);
      R.wave.visible = true;
      R.wave.position.set(front - b.face * 1.4, b.y, 0.2);
      R.wave.scale.set(b.face, 1 + Math.sin(t * 20) * 0.06, 1);
    } else R.wave.visible = false;
    // rain telegraph
    marks.forEach((m, i) => {
      const drop = b.mode === "hunt" && b.hunt ? b.hunt[i] : null;
      const x = drop
        ? drop.done
          ? undefined
          : drop.x
        : b.mode === "rain" && b.cols && !b.rained
          ? b.cols[i]
          : undefined;
      m.visible = x !== undefined;
      if (drop && m.visible) {
        // one of the drops that hunt Kit: its strip closes in and brightens as it is about to fall
        const k = clamp(1 - (drop.at - b.mt) / 0.5, 0, 1);
        m.scale.x = 1.5 - k * 0.7;
        m.position.set(x, G.def.arena.floor + 7, -0.3);
        m.material.opacity = 0.14 + k * 0.3;
      } else if (m.visible) {
        m.scale.x = 1;
        m.position.set(x, G.def.arena.floor + 7, -0.3);
        m.material.opacity = 0.12 + Math.sin(t * 20 + i) * 0.06 + clamp(b.mt / 0.9, 0, 1) * 0.15;
      }
    });
  }

  function owlPose(b, G, dt, t, intro) {
    const f = b.face;
    R.root.position.set(b.rx ?? b.x, (b.ry ?? b.y) + (1 - intro) * 9, b.mode === "white" ? -0.1 : -0.4);
    R.root.rotation.y = damp(R.root.rotation.y, f > 0 ? 0.25 : -0.25, 8, dt);
    const folded = b.mode === "folded";
    const flying = b.flying || b.state === "intro";
    const beat = flying ? Math.sin(t * 16) : 0;
    let wl = 0,
      wr = 0;
    if (flying) wl = wr = 1.2 + beat * 0.8;
    else if (b.mode === "rake") wl = wr = 0.9 + clamp(b.mt / 0.5, 0, 1) * 0.9;
    else if (b.mode === "downed") wl = wr = 1.1 + Math.sin(t * 9) * 0.15;
    else if ((b.mode === "feathers" || b.mode === "hang") && !b.fired) wl = wr = clamp(b.mt / 0.6, 0, 1) * 1.6;
    else if (b.mode === "gale" && b.mt > 0.6) wl = wr = 1.3 + Math.sin(t * 22) * 0.7;
    else if (b.mode === "bolt") wl = wr = 0.6;
    else if (b.dead) wl = wr = 1 + Math.sin(t * 10) * 0.6;
    R.wingL.rotation.z = damp(R.wingL.rotation.z, -wl, 16, dt);
    R.wingR.rotation.z = damp(R.wingR.rotation.z, wr, 16, dt);
    R.body.rotation.z = damp(
      R.body.rotation.z,
      folded
        ? 1.3 * f
        : b.mode === "downed"
          ? 0.8 * f
          : b.mode === "rake"
            ? (b.glideP ? -0.75 : 0.25) * f
            : b.mode === "dive" && b.mt > 0.6 && !b.landed
              ? -0.5 * f
              : 0,
      10,
      dt,
    );
    R.body.position.y = 0.15 + (folded ? -0.4 : 0) + (b.landed ? Math.sin(b.mt * 4) * 0.04 : Math.sin(t * 1.8) * 0.05);
    st.sq = damp(st.sq, (b.landed && b.mt < 1.4) || b.mode === "downed" ? 0.85 : 1, 12, dt);
    R.body.scale.set(1 / Math.sqrt(st.sq), st.sq, 1);
    // head swivels to watch you, and snaps around on a screech
    const H = G.hero;
    R.head.rotation.z = damp(
      R.head.rotation.z,
      b.mode === "dive" && b.mt < 0.75 ? Math.sin(t * 40) * 0.12 : clamp((H.y - b.y - 2) * 0.05, -0.3, 0.3) * f,
      12,
      dt,
    );
    for (const e of R.eyes) {
      const dx = H.x - b.x,
        dy = H.y - b.y - 2;
      const d = Math.hypot(dx, dy) || 1;
      e.pupil.position.set((dx / d) * 0.07, (dy / d) * 0.07, 0.005);
      e.iris.scale.setScalar(b.landed || folded ? 0.6 : 1);
      e.iris.material.emissive.copy(OWL_EYE[b.phase === 2 ? 1 : 0]);
      e.iris.material.emissiveIntensity = 0.4 + (b.glint ? 0.9 : 0);
    }
    const g = b.glint === "gold" ? C_GOLD : b.glint === "violet" ? C_VIOLET : null;
    R.glint.material.opacity = damp(R.glint.material.opacity, g ? 0.95 : 0, 25, dt);
    if (g) R.glint.material.color.copy(g);
    R.glint.scale.setScalar(2.4 + Math.sin(t * 28) * 0.35);
    R.feet.position.y = (b.mode === "dive" && b.mt > 0.6 && !b.landed) || b.glideP ? -0.3 : 0;
    R.feet.rotation.z = (b.mode === "dive" && !b.landed) || b.glideP ? 0.6 * f : 0;
    marks.forEach((m) => (m.visible = false));
  }

  return {
    update,
    prepare,
    onEvent: moments.onEvent,
    get rig() {
      return R;
    },
  };
}
