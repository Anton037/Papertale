// The Hush's creatures as folded ink-paper puppets (blots, spitters, crows, icicles, snow puffs), and every shot in
// flight. Gold always means "parry me", violet always means "get out of the way".
import { PACE } from "../game/foes.js";
import { unfoldAt } from "./unfold.js";
import * as GFX from "../engine/index.js";
import { part, creatureMat, damp, clamp } from "./origami.js";
import { paperMat, glow, ellipsePts, disposeTree } from "./paper.js";

const INK = { l: "#3a2d57", m: "#271d3e", d: "#160f26", gloss: "#5b4a86" };
const FROST = { l: "#4f6c9e", m: "#36507c", d: "#22355a", ice: "#cfeefc", iceD: "#9fd3ee" };
export const GOLD = "#ffc94d";
export const VIOLET = "#b277ff";
const REFLECTED = new GFX.Color("#fff2b0");
const INK_DROPS = ["#2b2140", "#160f26", "#3a2d57"],
  FROST_DROPS = ["#22355a", "#36507c", "#1a2440"];
const SHOT_KINDS = ["gold", "violet", "counter", "feather", "shard", "snow", "pellet"];

/** Facets of a dome cut into wedges, lit from the top left. */
function dome(rx, ry, cols, { y0 = 0, n = 6 } = {}) {
  const f = [];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI,
      a1 = ((i + 1) / n) * Math.PI;
    f.push({
      p: [
        [0, y0 + ry * 0.25],
        [Math.cos(a0) * rx, y0 + Math.sin(a0) * ry],
        [Math.cos(a1) * rx, y0 + Math.sin(a1) * ry],
      ],
      c: cols[(i + (i > n / 2 ? 1 : 0)) % cols.length],
    });
  }
  f.push({
    p: [
      [-rx, y0],
      [rx, y0],
      [0, y0 + ry * 0.25],
    ],
    c: cols[cols.length - 1],
  });
  return f;
}

/** A pair of paper eyes that look toward a point. */
function eyes(parent, positions, size = 0.085) {
  const white = paperMat("#fbf5e8");
  const pupilM = paperMat("#1a1222");
  const list = positions.map(([x, y, z = 0.12]) => {
    const g = new GFX.Group();
    const w = new GFX.Mesh(new GFX.CircleGeometry(size, 12), white);
    w.scale.y = 1.25;
    const p = new GFX.Mesh(new GFX.CircleGeometry(size * 0.5, 10), pupilM);
    p.position.z = 0.005;
    g.add(w, p);
    g.position.set(x, y, z);
    parent.add(g);
    return { g, w, p };
  });
  return {
    list,
    look(dx, dy, blink) {
      for (const e of list) {
        const d = Math.hypot(dx, dy) || 1;
        e.p.position.x = (dx / d) * 0.035;
        e.p.position.y = (dy / d) * 0.04;
        e.g.scale.y = blink ? 0.12 : 1;
      }
    },
    tint(hex) {
      for (const e of list) e.p.material = paperMat(hex, { emissive: hex, emissiveIntensity: 0.9 });
    },
  };
}

function buildBlot(frost) {
  const P = frost ? FROST : INK;
  const mat = creatureMat({ rough: 0.35 });
  const root = new GFX.Group();
  const body = part(
    [
      ...dome(0.5, 0.62, [P.l, P.m, P.l, P.m, P.d, P.d]),
      {
        p: [
          [-0.36, 0.0],
          [-0.26, -0.13],
          [-0.18, 0.0],
        ],
        c: P.d,
      },
      {
        p: [
          [0.08, 0],
          [0.16, -0.1],
          [0.24, 0],
        ],
        c: P.d,
      },
      {
        p: [
          [0.22, 0.42],
          [0.3, 0.38],
          [0.2, 0.5],
        ],
        c: P.gloss || "#7a96c8",
      },
    ],
    mat,
    { py: 0.05, depth: 0.5 },
  );
  root.add(body);
  if (frost) {
    const spikes = part(
      [
        {
          p: [
            [-0.3, 0.42],
            [-0.16, 0.5],
            [-0.3, 0.82],
          ],
          c: P.ice,
        },
        {
          p: [
            [-0.08, 0.56],
            [0.08, 0.56],
            [0.0, 1.0],
          ],
          c: P.ice,
        },
        {
          p: [
            [0.0, 0.56],
            [0.08, 0.56],
            [0.0, 1.0],
          ],
          c: P.iceD,
        },
        {
          p: [
            [0.16, 0.5],
            [0.3, 0.42],
            [0.32, 0.78],
          ],
          c: P.iceD,
        },
      ],
      mat,
      { pz: 0.05 },
    );
    body.add(spikes);
  }
  const E = eyes(body, [
    [0.12, 0.34, 0.28],
    [-0.1, 0.36, 0.28],
  ]);
  return { root, body, E, mat };
}

function buildSpitter(violet) {
  const mat = creatureMat({ rough: 0.4 });
  const root = new GFX.Group();
  const lipC = violet ? VIOLET : GOLD;
  const stem = part(
    [
      {
        p: [
          [-0.07, 0],
          [0.07, 0],
          [0.05, 0.75],
          [-0.05, 0.75],
        ],
        c: "#2f3b2a",
      },
      {
        p: [
          [0.03, 0.25],
          [0.3, 0.38],
          [0.04, 0.34],
        ],
        c: "#3d5236",
      },
      {
        p: [
          [-0.03, 0.12],
          [-0.32, 0.2],
          [-0.04, 0.24],
        ],
        c: "#2f3b2a",
      },
    ],
    mat,
  );
  root.add(stem);
  const head = new GFX.Group();
  head.position.set(0, 0.98, 0);
  root.add(head);
  const bulb = part(
    [
      { p: ellipsePts(0, 0, 0.42, 0.38, 8), c: INK.m },
      {
        p: [
          [-0.3, 0.26],
          [0.0, 0.38],
          [0.1, 0.1],
          [-0.2, 0.05],
        ],
        c: INK.l,
      },
      {
        p: [
          [-0.42, 0],
          [-0.2, 0.05],
          [0.1, 0.1],
          [0.3, -0.27],
          [0, -0.38],
        ],
        c: INK.d,
      },
    ],
    mat,
    { depth: 0.5 },
  );
  head.add(bulb);
  const lipMat = paperMat(lipC, { emissive: lipC, emissiveIntensity: 0.25 });
  const lip = new GFX.Mesh(new GFX.TorusGeometry(0.17, 0.05, 6, 12), lipMat);
  lip.position.set(0.36, -0.02, 0.0);
  lip.rotation.y = Math.PI / 2;
  head.add(lip);
  const mouth = new GFX.Mesh(new GFX.CircleGeometry(0.14, 12), paperMat("#0b0712"));
  mouth.position.set(0.38, -0.02, 0);
  mouth.rotation.y = Math.PI / 2;
  head.add(mouth);
  const E = eyes(
    head,
    [
      [0.12, 0.18, 0.27],
      [-0.08, 0.2, 0.27],
    ],
    0.075,
  );
  const g = glow(lipC, 1.6, 0);
  g.position.set(0.4, 0, 0.3);
  head.add(g);
  return { root, head, lip, lipMat, glow: g, E, mat, stem };
}

function buildCrow() {
  const mat = creatureMat({ rough: 0.55 });
  const root = new GFX.Group();
  const body = part(
    [
      {
        p: [
          [-0.45, 0.05],
          [0.0, -0.12],
          [0.2, 0.18],
          [-0.1, 0.25],
        ],
        c: "#2a2433",
      },
      {
        p: [
          [-0.45, 0.05],
          [-0.1, 0.25],
          [-0.7, 0.22],
        ],
        c: "#1b1722",
      },
      {
        p: [
          [0.0, -0.12],
          [0.34, 0.08],
          [0.2, 0.18],
        ],
        c: "#352e40",
      },
    ],
    mat,
    { py: 0.3 },
  );
  root.add(body);
  const head = part(
    [
      {
        p: [
          [-0.06, -0.08],
          [0.16, -0.06],
          [0.14, 0.14],
          [-0.04, 0.12],
        ],
        c: "#2a2433",
      },
      {
        p: [
          [0.14, -0.02],
          [0.4, -0.06],
          [0.14, 0.08],
        ],
        c: "#d9a441",
      },
    ],
    mat,
    { px: 0.26, py: 0.22, pz: 0.02 },
  );
  body.add(head);
  const eyeM = paperMat("#ffd86b", { emissive: "#ffb21f", emissiveIntensity: 0.4 });
  const eye = new GFX.Mesh(new GFX.CircleGeometry(0.035, 8), eyeM);
  eye.position.set(0.08, 0.05, 0.06);
  head.add(eye);
  const wing = (far) =>
    part(
      [
        {
          p: [
            [-0.1, 0],
            [0.18, 0.0],
            [-0.2, 0.62],
          ],
          c: far ? "#15111b" : "#3a3346",
        },
        {
          p: [
            [0.18, 0],
            [-0.2, 0.62],
            [0.05, 0.4],
          ],
          c: far ? "#1b1722" : "#2a2433",
        },
      ],
      mat,
      { px: 0.0, py: 0.12, pz: far ? -0.1 : 0.1 },
    );
  const wn = wing(false),
    wf = wing(true);
  body.add(wn, wf);
  const g = glow(GOLD, 1.8, 0);
  g.position.set(0.2, 0.35, 0.3);
  root.add(g);
  return { root, body, head, wn, wf, eyeM, glow: g, mat };
}

function buildIcicle() {
  const mat = creatureMat({ rough: 0.3 });
  const root = new GFX.Group();
  const P = FROST;
  const body = part(
    [
      {
        p: [
          [-0.26, 1.2],
          [0.0, 1.2],
          [0.0, 0.0],
        ],
        c: P.ice,
      },
      {
        p: [
          [0.0, 1.2],
          [0.26, 1.2],
          [0.0, 0.0],
        ],
        c: P.iceD,
      },
      {
        p: [
          [-0.14, 1.2],
          [0.0, 1.2],
          [-0.04, 0.5],
        ],
        c: "#ffffff",
      },
    ],
    mat,
    { depth: 0.3 },
  );
  root.add(body);
  mat.emissive = new GFX.Color("#3d8fc4");
  mat.emissiveIntensity = 0.18;
  return { root, body, mat };
}

function buildPuff() {
  const mat = creatureMat({ rough: 0.9 });
  const root = new GFX.Group();
  const body = part(
    [
      { p: ellipsePts(0, 0.45, 0.55, 0.42, 9), c: "#eef3fb" },
      { p: ellipsePts(-0.36, 0.3, 0.3, 0.26, 7), c: "#dfe7f3" },
      { p: ellipsePts(0.38, 0.32, 0.28, 0.25, 7), c: "#e6edf7" },
      { p: ellipsePts(-0.08, 0.78, 0.3, 0.22, 7), c: "#ffffff" },
      { p: ellipsePts(0.25, 0.25, 0.08, 0.05, 6), c: "#b9c8f2" },
      { p: ellipsePts(-0.2, 0.25, 0.08, 0.05, 6), c: "#b9c8f2" },
    ],
    mat,
    { depth: 0.6 },
  );
  root.add(body);
  const E = eyes(
    body,
    [
      [0.14, 0.46, 0.36],
      [-0.12, 0.48, 0.36],
    ],
    0.07,
  );
  E.tint("#7a4fd0");
  return { root, body, E, mat };
}

/** An ink frog: a squat dome with bulging eyes on top, folded legs at the back, a pale throat that swells. */
function buildFrog() {
  const P = INK;
  const mat = creatureMat({ rough: 0.35 });
  const root = new GFX.Group();
  const body = part(
    [
      ...dome(0.52, 0.46, [P.l, P.m, P.l, P.m, P.d, P.d]),
      // the folded back leg and the front foot
      {
        p: [
          [-0.52, 0.0],
          [-0.2, 0.0],
          [-0.42, 0.3],
        ],
        c: P.d,
      },
      {
        p: [
          [0.18, 0.0],
          [0.42, 0.0],
          [0.3, 0.12],
        ],
        c: P.d,
      },
      {
        p: [
          [0.18, 0.38],
          [0.28, 0.34],
          [0.2, 0.44],
        ],
        c: P.gloss,
      },
    ],
    mat,
    { py: 0.02, depth: 0.55 },
  );
  root.add(body);
  // the eye bumps, then the eyes on them
  const bumps = part(
    [
      ...dome(0.13, 0.13, [P.m, P.l], { y0: 0.4, n: 4 }).map((f) => ({ ...f, p: f.p.map(([x, y]) => [x + 0.2, y]) })),
      ...dome(0.13, 0.13, [P.m, P.l], { y0: 0.4, n: 4 }).map((f) => ({ ...f, p: f.p.map(([x, y]) => [x - 0.1, y]) })),
    ],
    mat,
    { pz: 0.02 },
  );
  body.add(bumps);
  const E = eyes(body, [
    [0.2, 0.47, 0.3],
    [-0.1, 0.47, 0.3],
  ]);
  const throat = part(
    [
      {
        p: [
          [0.12, 0.08],
          [0.46, 0.08],
          [0.4, 0.24],
          [0.18, 0.26],
        ],
        c: "#8a73b8",
      },
    ],
    mat,
    { pz: 0.29 },
  );
  body.add(throat);
  return { root, body, E, mat, throat };
}

/**
 * A warden: a hunched knot of ink with torn horns, behind a pale paper mask. The mask is its guard: every parry cracks
 * it, and it swings off its face when the guard breaks. Over its head, a small bar shows how much ink it has left.
 */
function buildWarden(frost) {
  const P = frost ? FROST : INK;
  const mat = creatureMat({ rough: 0.35 });
  const root = new GFX.Group();
  const horn = (s) => ({
    p: [
      [s * 0.3, 1.2],
      [s * 0.62, 1.05],
      [s * 0.86, 1.95],
    ],
    c: frost ? P.ice : P.gloss,
  });
  const hornIn = (s) => ({
    p: [
      [s * 0.3, 1.2],
      [s * 0.46, 1.13],
      [s * 0.86, 1.95],
    ],
    c: frost ? P.iceD : P.l,
  });
  const drip = (x) => ({
    p: [
      [x - 0.14, 0],
      [x, -0.18],
      [x + 0.12, 0],
    ],
    c: P.d,
  });
  const body = part(
    [
      ...dome(0.88, 1.45, [P.l, P.m, P.l, P.m, P.d, P.d], { n: 8 }),
      horn(-1),
      hornIn(-1),
      horn(1),
      hornIn(1),
      drip(-0.6),
      drip(-0.1),
      drip(0.5),
    ],
    mat,
    { py: 0.1, depth: 0.8 },
  );
  root.add(body);
  // two heavy fists, drawn back for a lunge and thrown ahead in it
  const fist = (x, z) => {
    const m = part(
      [
        { p: ellipsePts(0, 0, 0.3, 0.26, 7), c: P.l },
        { p: ellipsePts(-0.05, -0.08, 0.2, 0.14, 6), c: P.d },
      ],
      mat,
      {
        px: x,
        py: 0.42,
        pz: z,
        depth: 0.3,
      },
    );
    root.add(m);
    return m;
  };
  const fists = [fist(0.72, 0.5), fist(-0.62, 0.5)];
  // under the mask: eyes that burn in the colour of what is coming
  const E = eyes(
    body,
    [
      [0.3, 0.88, 0.46],
      [-0.08, 0.9, 0.46],
    ],
    0.13,
  );
  const maskM = creatureMat({ rough: 0.8 });
  const mask = new GFX.Group();
  mask.position.set(0.12, 0.86, 0.5);
  body.add(mask);
  const socket = (x) => ({ p: ellipsePts(x, 0.03, 0.12, 0.09, 7), c: "#1a1222" });
  mask.add(
    part(
      [
        {
          p: [
            [-0.42, 0.34],
            [0.4, 0.36],
            [0.36, -0.12],
            [0.02, -0.5],
            [-0.36, -0.14],
          ],
          c: "#f2e6cc",
        },
        {
          p: [
            [0.0, 0.35],
            [0.4, 0.36],
            [0.36, -0.12],
            [0.02, -0.5],
          ],
          c: "#dccba6",
        },
        socket(-0.18),
        socket(0.2),
      ],
      maskM,
      { depth: 0.06 },
    ),
  );
  const crackM = new GFX.UnlitMaterial({ color: "#2b1a10" });
  const cracks = [
    [-0.3, 0.32, -0.08, -0.02],
    [0.36, 0.2, 0.04, -0.12],
    [0.02, -0.46, 0.06, 0.1],
  ].map(([x0, y0, x1, y1]) => {
    const m = new GFX.Mesh(new GFX.PlaneGeometry(Math.hypot(x1 - x0, y1 - y0), 0.045), crackM);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.09);
    m.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    m.visible = false;
    mask.add(m);
    return m;
  });
  const g = glow(GOLD, 3, 0);
  g.position.set(0.2, 1, 0.8);
  root.add(g);
  // the ink it has left
  const bar = new GFX.Group();
  const back = new GFX.Mesh(new GFX.PlaneGeometry(1.7, 0.2), new GFX.UnlitMaterial({ color: "#1a1222" }));
  const fill = new GFX.Mesh(
    new GFX.PlaneGeometry(1.6, 0.11),
    new GFX.UnlitMaterial({ color: frost ? "#9fd3ee" : "#b48cff" }),
  );
  fill.position.z = 0.01;
  bar.add(back, fill);
  bar.position.set(0, 2.35, 0.6);
  root.add(bar);
  return { root, body, E, mat, fists, mask, cracks, glow: g, bar, fill };
}

/** The gold (or violet) flash a creature shows before it throws itself at Kit. */
function withGlint(v, y) {
  v.glint = glow(GOLD, 1.8, 0);
  v.glint.position.set(0.1, y, 0.5);
  v.glint.visible = false;
  v.root.add(v.glint);
  return v;
}

const BUILD = {
  frog: () => withGlint(buildFrog(), 0.35),
  warden: buildWarden,
  blot: () => withGlint(buildBlot(false), 0.4),
  frostblot: () => withGlint(buildBlot(true), 0.45),
  spitter: () => buildSpitter(false),
  spitterV: () => buildSpitter(true),
  crow: buildCrow,
  icicle: buildIcicle,
  puff: buildPuff,
};

// ---------- shots ----------
function buildShot(kind) {
  const g = new GFX.Group();
  let core;
  if (kind === "feather") {
    const shape = [
      [-0.42, 0],
      [-0.2, 0.08],
      [0.25, 0.07],
      [0.42, 0],
      [0.25, -0.07],
      [-0.2, -0.08],
    ];
    core = part(
      [
        { p: shape, c: "#fdf7e6" },
        {
          p: [
            [-0.42, 0],
            [0.42, 0],
            [0.25, -0.07],
            [-0.2, -0.08],
          ],
          c: "#f0d48a",
        },
        {
          p: [
            [-0.46, -0.01],
            [0.3, -0.01],
            [0.3, 0.01],
            [-0.46, 0.01],
          ],
          c: "#b88a2c",
        },
      ],
      creatureMat({ emissive: "#5a4210" }),
      { depth: 0.02 },
    );
  } else if (kind === "counter") {
    // the Counter-fold: a gold paper dart, nose first, with a bright crease down its middle
    core = part(
      [
        {
          p: [
            [0.62, 0],
            [-0.5, 0.3],
            [-0.32, 0.02],
          ],
          c: "#ffe08a",
        },
        {
          p: [
            [0.62, 0],
            [-0.32, -0.02],
            [-0.5, -0.26],
          ],
          c: "#f2b63c",
        },
        {
          p: [
            [0.6, 0.012],
            [-0.36, 0.012],
            [-0.36, -0.012],
            [0.6, -0.012],
          ],
          c: "#fff6d6",
        },
      ],
      creatureMat({ emissive: "#b8700f" }),
      { depth: 0.03 },
    );
    core.scale.setScalar(1.25);
  } else if (kind === "shard") {
    core = new GFX.Mesh(
      new GFX.OctahedronGeometry(0.22, 0),
      paperMat("#dff6ff", { emissive: "#ffd36a", emissiveIntensity: 0.45, rough: 0.3, flat: true }),
    );
    core.scale.set(2.0, 0.6, 0.6);
  } else if (kind === "snow") {
    core = new GFX.Mesh(
      new GFX.IcosahedronGeometry(0.36, 1),
      paperMat("#f5f8ff", { flat: true, emissive: "#8a5ad8", emissiveIntensity: 0.12 }),
    );
  } else if (kind === "pellet") {
    core = new GFX.Mesh(
      new GFX.IcosahedronGeometry(0.2, 0),
      paperMat("#eef2ff", { flat: true, emissive: "#9c6af0", emissiveIntensity: 0.3 }),
    );
  } else {
    const gold = kind === "gold";
    core = new GFX.Mesh(
      new GFX.IcosahedronGeometry(0.3, 0),
      paperMat(gold ? "#ffd25e" : "#5a2c99", {
        flat: true,
        emissive: gold ? "#ff9d1f" : "#7a3cff",
        emissiveIntensity: gold ? 0.75 : 0.55,
        rough: 0.35,
      }),
    );
  }
  g.add(core);
  if (kind === "gold") {
    // a ring of dark ink round the gold drop: it reads as a shot, never as one of the pond's fireflies
    const ink = new GFX.Mesh(
      new GFX.CircleGeometry(0.46, 20),
      new GFX.UnlitMaterial({ color: "#2b2140", transparent: true, opacity: 0.85, depthWrite: false }),
    );
    ink.position.z = -0.12;
    g.add(ink);
  }
  const col = kind === "violet" || kind === "snow" || kind === "pellet" ? VIOLET : GOLD;
  const halo = glow(col, kind === "pellet" ? 0.9 : 1.5, kind === "counter" ? 0.95 : 0.75);
  g.add(halo);
  const trail = [];
  for (let i = 0; i < 4; i++) {
    const s = glow(col, 0.7 - i * 0.12, 0.45 - i * 0.09);
    trail.push(s);
  }
  return { g, core, halo, trail, kind, col: new GFX.Color(col), tint: null };
}

function setGlint(v, k, t) {
  v.glint.visible = k > 0.01;
  if (!v.glint.visible) return;
  v.glint.material.opacity = k * 0.9;
  v.glint.scale.setScalar(1.5 + k * 0.5 + Math.sin(t * 30) * 0.2);
}

const TELL = { gold: new GFX.Color(GOLD), violet: new GFX.Color(VIOLET) };
/** How a warden stands in each part of its duel: everything it is about to do shows in its whole body. */
function wardenPose(e, v, R, dt, t, lookX, lookY, blink) {
  let sx = 1 + Math.sin(t * 2.4 + e.id) * 0.02,
    sy = 1 - Math.sin(t * 2.4 + e.id) * 0.03,
    lean = -0.05,
    near = [0.72, 0.42],
    far = [-0.62, 0.42];
  if (e.mode === "stalk") {
    lean = -0.08 + Math.sin(t * 5) * 0.05;
    near = [0.74, 0.5 + Math.sin(t * 5) * 0.08];
    far = [-0.6, 0.5 - Math.sin(t * 5) * 0.08];
  } else if (e.mode === "wind") {
    // it draws its fists back and sinks: the longer it holds, the further it leans away
    const k = clamp(e.mt / e.str[e.n], 0, 1);
    sx = 1 + k * 0.14;
    sy = 1 - k * 0.2;
    lean = 0.12 + k * 0.2;
    near = [-0.1 - k * 0.5, 0.7 + k * 0.25];
    far = [-0.8 - k * 0.3, 0.6 + k * 0.2];
  } else if (e.mode === "lunge") {
    sx = 1.2;
    sy = 0.86;
    lean = -0.38;
    near = [1.25, 0.75];
    far = [1.0, 0.95];
  } else if (e.mode === "crouch") {
    const k = clamp(e.mt / 0.4, 0, 1);
    sx = 1 + k * 0.3;
    sy = 1 - k * 0.38;
    near = [0.95, 0.3];
    far = [-0.9, 0.3];
  } else if (e.mode === "leap") {
    sx = 0.88;
    sy = 1.18;
    near = [0.7, 1.9];
    far = [-0.6, 1.9];
  } else if (e.mode === "spit") {
    sx = 1.08;
    sy = 1.05;
    near = [0.95, 0.9];
    far = [-0.2, 1.0];
  } else if (e.mode === "rest") {
    sx = 1.08;
    sy = 0.88 + Math.sin(t * 7) * 0.03;
    lean = -0.16;
    near = [0.8, 0.22];
    far = [-0.7, 0.22];
  } else if (e.mode === "open") {
    sx = 1.16;
    sy = 0.7 + Math.sin(t * 8) * 0.03;
    lean = 0.2 + Math.sin(t * 8) * 0.06;
    near = [0.95, 0.16];
    far = [-0.95, 0.16];
  }
  const q = e.mode === "lunge" || e.mode === "leap" ? 30 : 14;
  v.sx = damp(v.sx ?? 1, sx, q, dt);
  v.sy = damp(v.sy ?? 1, sy, q, dt);
  v.body.scale.set(v.sx, v.sy, 1);
  v.body.rotation.z = damp(v.body.rotation.z, lean, q, dt);
  v.fists.forEach((m, i) => {
    const [x, y] = i ? far : near;
    m.position.x = damp(m.position.x, x, q, dt);
    m.position.y = damp(m.position.y, y, q, dt);
  });
  const open = e.mode === "open";
  // the mask: cracked by each parry, and hanging off its face while it stands open
  v.cracks.forEach((m, i) => (m.visible = open || i < Math.ceil((e.guard / e.maxGuard) * 3)));
  v.mask.position.x = damp(v.mask.position.x, open ? 0.62 : 0.12, 12, dt);
  v.mask.position.y = damp(v.mask.position.y, open ? 0.42 : 0.86, 12, dt);
  v.mask.rotation.z = damp(v.mask.rotation.z, open ? -1.1 : 0, 12, dt);
  v.E.look(lookX, lookY, blink || (open && Math.sin(t * 6) > 0.3));
  // the tell burns gold or violet through the wind-up and the move itself
  const tell =
    e.mode === "wind" || e.mode === "lunge" || e.mode === "spit"
      ? "gold"
      : e.mode === "crouch" || e.mode === "leap"
        ? "violet"
        : null;
  v.glow.visible = !!tell;
  if (tell) {
    v.glow.material.color.copy(TELL[tell]);
    v.glow.material.opacity = e.mode === "wind" ? 0.35 + 0.6 * clamp(e.mt / e.str[e.n], 0, 1) : 0.85;
    v.glow.scale.setScalar(2.7 + Math.sin(t * 28) * 0.35);
  }
  // (the bar never turns with the puppet, and only shows once the duel is on)
  v.bar.visible = e.mode !== "wait";
  v.bar.scale.x = Math.sign(R.scale.x) || 1;
  const k = clamp(e.hp / e.maxHp, 0.001, 1);
  v.fill.scale.x = damp(v.fill.scale.x, k, 12, dt);
  v.fill.position.x = -0.8 * (1 - v.fill.scale.x);
}

export function createFoesView(stage, fx = null) {
  const root = new GFX.Group();
  stage.scene.add(root);
  let views = [],
    bound = null;
  const shotPool = {}; // kind -> []
  const live = new Map(); // shot -> view
  // one shot of every kind is built up front (hidden), so its shaders are compiled with the page, not mid-fight
  for (const k of SHOT_KINDS) {
    const sv = buildShot(k);
    sv.g.visible = false;
    root.add(sv.g);
    sv.trail.forEach((p) => ((p.visible = false), root.add(p)));
    shotPool[k] = [sv];
  }
  const shotKind = (s) => (s.feather ? "feather" : s.shard ? "shard" : s.roll ? "snow" : s.pellet ? "pellet" : s.kind);

  function bind(G) {
    if (bound === G.foes) return;
    // the same creatures come back after a respawn: reuse the puppets by index
    G.foes.forEach((e, i) => {
      if (!views[i] || views[i].kind !== e.kind) {
        if (views[i]) drop(views[i]);
        views[i] = { kind: e.kind, ...BUILD[e.kind](G.def.chapter > 1), sq: 1, blink: Math.random() * 3, grow: 1 };
        root.add(views[i].root);
      }
      views[i].root.visible = true;
    });
    for (let i = G.foes.length; i < views.length; i++) drop(views[i]);
    views.length = G.foes.length;
    bound = G.foes;
  }
  // a puppet no page needs any more: off the stage, and its own geometry and materials freed
  function drop(v) {
    root.remove(v.root);
    disposeTree(v.root);
  }

  // a creature beaten close by makes the others start; a hero who falls gets a little bounce of glee
  let down = null,
    lastT = 0;
  function onEvent(e) {
    if (e.type === "foeDown") down = { x: e.x, y: e.y, t: lastT };
  }

  function update(G, dt, t) {
    bind(G);
    lastT = G.t;
    const glee = G.state === "dead";
    const hx = G.hero.x,
      hy = G.hero.y + 0.6;
    const hw = stage.halfW() + 4;
    G.foes.forEach((e, i) => {
      const v = views[i];
      const R = v.root;
      // (and none stands in the air before its bit of the page has stood up as the page opens)
      if (Math.abs(e.x - stage.view.x) > hw || unfoldAt(e.x) < 0.9) {
        R.visible = false;
        return;
      }
      const ex = e.rx ?? e.x,
        ey = e.ry ?? e.y;
      // dying: a white blink as the blow lands, a squash, then the ink sinks into the page and spreads flat
      if (e.dead) {
        const k = clamp((G.t - e.deadT) / 0.45, 0, 1);
        R.visible = k < 1;
        const pop = k < 0.25 ? Math.sin((k / 0.25) * Math.PI) : 0; // a quick swell before it gives way
        const sink = clamp((k - 0.2) / 0.8, 0, 1);
        const sy = Math.max(0.01, (1 + pop * 0.25) * (1 - sink * sink * (3 - 2 * sink)));
        R.scale.set((1 + pop * 0.1 + sink * 0.9) * (Math.sign(R.scale.x) || 1), sy, 1);
        R.position.set(ex, ey - sink * 0.25, 0);
        const w = k < 0.13 ? 0.6 : 0;
        v.mat.emissive.setRGB(w, w, w);
        if (k >= 0.5 && !v.spilt) {
          v.spilt = true;
          if (fx && Math.abs(e.x - stage.view.x) < stage.halfW() + 2)
            fx.scraps(e.x, e.y + 0.08, {
              n: 4,
              colors: e.kind === "frostblot" || e.kind === "puff" || e.kind === "icicle" ? FROST_DROPS : INK_DROPS,
              speed: 2.4,
              up: 0.6,
              size: 0.11,
              life: 0.55,
              grav: 12,
              dir: Math.PI / 2,
              spread: 2.6,
              flutter: 0.2,
            });
        }
        return;
      }
      v.spilt = false;
      R.visible = true;
      // turning round: the paper puppet flips like a card (mirrored, so its face and eyes stay towards the player).
      // This also brings a creature that sank away as ink back whole after the hero respawns (puppets are reused).
      v.turn = damp(v.turn ?? (e.face > 0 ? 0 : Math.PI), e.face > 0 ? 0 : Math.PI, 14, dt);
      const cx = Math.cos(v.turn);
      R.scale.set(Math.sign(cx || 1) * Math.max(0.04, Math.abs(cx)), 1, 1);
      R.rotation.y = 0;
      const flash = clamp(1 - (G.t - e.flash) / 0.12, 0, 1);
      v.mat.emissive.setRGB(flash, flash * 0.95, flash * 0.85);
      v.blink -= dt;
      if (v.blink < 0) v.blink = 2 + Math.random() * 3;
      const blink = v.blink < 0.1;
      const lookX = (hx - e.x) * (e.face || 1),
        lookY = hy - (e.y + e.h * 0.6);
      R.position.set(ex, ey, 0);
      switch (e.kind) {
        case "blot":
        case "frostblot": {
          const ph = t * (e.kind === "frostblot" ? 9 : 7) + e.id;
          const near = (x, y, d) => Math.abs(x - e.x) < d && Math.abs(y - e.y) < 3;
          // startled: a friend just went down nearby, so it jumps tall and stares at the spot
          const jolt = down && down.x !== e.x && near(down.x, down.y, 6) ? clamp(1 - (G.t - down.t) / 0.6, 0, 1) : 0;
          const hop = glee && near(hx, hy, 8) ? Math.abs(Math.sin(t * 9 + e.id)) : 0;
          v.body.scale.set(1 + Math.sin(ph) * 0.06 - jolt * 0.12, 1 - Math.sin(ph) * 0.07 + jolt * 0.22, 1);
          v.body.rotation.z = -0.08 + Math.sin(ph * 0.5) * 0.04;
          R.position.y += hop * 0.18;
          // a lunge: it squeezes down with a gold flash, stretches out flat as it flies, and slumps when it is spent
          const l = e.lunge;
          const gather = l && !l.going ? clamp(l.t / l.wind, 0, 1) : 0;
          if (gather) {
            v.body.scale.set(1 + gather * 0.28, 1 - gather * 0.34, 1);
            v.body.rotation.z = gather * 0.22;
            R.position.x += Math.sin(t * 70) * 0.025 * gather;
          } else if (l?.going) {
            v.body.scale.set(1.4, 0.72, 1);
            v.body.rotation.z = -0.12;
          } else if (e.stun > 0) {
            v.body.scale.set(1.25, 0.55 + Math.sin(t * 9) * 0.03, 1);
            v.body.rotation.z = Math.sin(t * 9) * 0.1;
          }
          setGlint(v, l ? (l.going ? 1 : 0.35 + gather * 0.65) : 0, t);
          if (jolt > 0) v.E.look((down.x - e.x) * (e.face || 1), down.y - (e.y + e.h * 0.6), false);
          else v.E.look(lookX, lookY, blink && !hop);
          break;
        }
        case "frog": {
          // squats and swells its throat before a leap, stretches out in the air, squashes as it lands
          const c = e.crouch > 0 ? clamp(e.crouch / PACE.frog.crouch, 0, 1) : 0;
          const air = !e.ground ? clamp(e.vy / 12, -1, 1) : 0;
          v.squash = damp(v.squash ?? 0, e.ground ? 0 : 1, 10, dt);
          v.body.scale.set(1 + c * 0.18 - Math.abs(air) * 0.15, 1 - c * 0.28 + Math.abs(air) * 0.25, 1);
          v.body.rotation.z = air * 0.35;
          v.throat.scale.set(1 + c * 0.6 + Math.sin(t * 5 + e.id) * 0.06, 1 + c * 0.8, 1);
          setGlint(v, e.leaping ? 0.9 : c * 0.8, t);
          v.E.look(lookX, lookY, (blink && !c) || e.stun > 0);
          if (e.stun > 0) v.body.scale.set(1.25, 0.6, 1);
          break;
        }
        case "warden": {
          wardenPose(e, v, R, dt, t, lookX, lookY, blink);
          break;
        }
        case "spitter":
        case "spitterV": {
          const w = e.wind > 0 ? clamp(e.wind / e.windFor, 0, 1) : 0;
          v.head.scale.setScalar(1 + w * 0.32 + Math.sin(t * 2 + e.id) * 0.02);
          const ang = Math.atan2(hy - (e.y + 1), Math.abs(hx - e.x));
          v.head.rotation.z = damp(v.head.rotation.z, clamp(ang, -0.7, 0.7), 8, dt);
          v.lipMat.emissiveIntensity = 0.25 + w * 1.2;
          v.glow.material.opacity = w * 0.9;
          v.stem.rotation.z = Math.sin(t * 1.4 + e.id) * 0.05;
          v.E.look(1, lookY, blink);
          break;
        }
        case "crow": {
          let flap = Math.sin(t * 14 + e.id) * 0.9;
          let glint = 0;
          if (e.mode === "aim") {
            glint = clamp(e.mt / (e.aimFor || PACE.crow.aim), 0, 1);
            R.position.x += Math.sin(t * 60) * 0.03 * glint;
            flap = Math.sin(t * 22) * 1.1;
          } else if (e.mode === "swoop") {
            flap = 1.2;
            glint = 1;
            v.body.rotation.z = Math.atan2(e.vy, Math.abs(e.vx));
          } else if (e.mode === "stunned") {
            v.body.rotation.z += dt * 12;
            flap = 0.3;
          } else v.body.rotation.z = damp(v.body.rotation.z, 0, 8, dt);
          v.wn.rotation.z = -0.4 + flap * 0.6;
          v.wf.rotation.z = -0.4 + flap * 0.55;
          v.wn.rotation.x = 0.5;
          v.wf.rotation.x = -0.5;
          v.eyeM.emissiveIntensity = 0.4 + glint * 1.5;
          v.glow.material.opacity = glint * 0.85;
          v.glow.scale.setScalar(1.4 + Math.sin(t * 30) * 0.2);
          break;
        }
        case "icicle": {
          R.rotation.y = 0;
          if (e.mode === "gone") {
            R.visible = false;
            v.grow = 0;
          } else {
            v.grow = Math.min(1, v.grow + dt * 2.5);
            R.scale.set(1, v.grow, 1);
            R.position.y = ey + 1.2 * (1 - v.grow);
            if (e.mode === "shake") {
              R.position.x += Math.sin(t * 80) * 0.05;
              // a shaking icicle sheds a little frost from where it hangs
              if (fx && Math.random() < dt * 14)
                fx.scraps(e.x + (Math.random() - 0.5) * 0.4, e.y + (e.h || 1.2), {
                  n: 2,
                  colors: ["#ffffff", "#dfe7f2"],
                  speed: 0.6,
                  up: 0,
                  size: 0.06,
                  life: 0.7,
                  grav: 9,
                  dir: -Math.PI / 2,
                  spread: 0.6,
                });
            }
            v.mat.emissiveIntensity = e.mode === "shake" ? 0.5 : 0.18;
          }
          break;
        }
        case "puff": {
          const w = e.wind > 0 ? clamp(e.wind / PACE.puff.wind, 0, 1) : 0;
          v.body.scale.set(
            1 + w * 0.22 + Math.sin(t * 2.5 + e.id) * 0.03,
            1 + w * 0.18 - Math.sin(t * 2.5 + e.id) * 0.03,
            1,
          );
          R.position.y = ey + Math.sin(t * 2 + e.id) * 0.06;
          v.E.look(lookX, lookY, blink);
          break;
        }
      }
    });

    // shots
    for (const [s, sv] of live)
      if (!G.shots.includes(s)) {
        sv.g.visible = false;
        sv.trail.forEach((p) => (p.visible = false));
        shotPool[sv.kind].push(sv);
        live.delete(s);
      }
    for (const s of G.shots) {
      let sv = live.get(s);
      if (!sv) {
        const k = shotKind(s);
        shotPool[k] ||= [];
        sv = shotPool[k].pop() || buildShot(k);
        if (!sv.g.parent) {
          root.add(sv.g);
          sv.trail.forEach((p) => root.add(p));
        }
        sv.hist ||= [];
        sv.hist.length = 0;
        sv.g.visible = true;
        live.set(s, sv);
      }
      const sx = s.rx ?? s.x,
        sy = s.ry ?? s.y;
      sv.g.position.set(sx, sy, 0.2);
      const reflected = s.owner === "hero";
      if (sv.kind === "feather" || sv.kind === "shard" || sv.kind === "counter")
        // (a feather hanging in the air already points where it will go)
        sv.g.rotation.z = s.hold ? Math.atan2(hy - sy, hx - sx) : Math.atan2(s.vy, s.vx);
      if (sv.kind === "counter")
        sv.core.rotation.x = Math.sin(t * 22) * 0.35; // the dart's wings rock as it flies
      else if (sv.kind === "snow") sv.core.rotation.z = s.spin || 0;
      else sv.core.rotation.set(t * 5, t * 7, 0);
      const pulse = 1 + Math.sin(t * 18 + s.born * 7) * 0.12;
      sv.halo.scale.setScalar(
        (sv.kind === "counter" ? 3.2 : reflected ? 2.4 : sv.kind === "pellet" ? 0.9 : 1.5) * pulse,
      );
      // the trail keeps the last 12 drawn points (recycled pairs, no garbage per frame)
      const old = sv.hist.length >= 12 ? sv.hist.pop() : [0, 0];
      old[0] = sx;
      old[1] = sy;
      sv.hist.unshift(old);
      const tint = reflected ? REFLECTED : sv.col;
      if (sv.tint !== tint) {
        sv.tint = tint;
        sv.halo.material.color.copy(tint);
        for (const p of sv.trail) p.material.color.copy(tint);
      }
      sv.trail.forEach((p, i) => {
        const hp = sv.hist[Math.min(sv.hist.length - 1, (i + 1) * 2)];
        p.visible = true;
        p.position.set(hp[0], hp[1], 0.15);
      });
    }
  }
  return { root, update, onEvent };
}
