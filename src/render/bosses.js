// The two bosses as big origami puppets. Both are paper creatures the Hush has soaked in ink: the Ink Heron of
// Lantern Pond and the Frost Owl of Snow Ridge. Their tells are drawn on them (gold glints for parries, violet for
// dodges), each parry folds a visible crease into them, and when beaten the ink drains and they turn back to paper.
import { createTell } from "./tells.js";
import { guardianTell } from "../game/moves.js";
import * as GFX from "../engine/index.js";
import { part, creatureMat, damp, clamp } from "./origami.js";
import { paperMat, glow, ellipsePts, card, disposeTree, rng } from "./paper.js";
import { GOLD, VIOLET } from "./foes.js";
import { SUMI } from "./motifs.js";
import { shade } from "./snip.js";
import { createMoments } from "./moments.js";
import { createLastStand } from "./lastStand.js";
import { createLateStrokes } from "./lateStrokes.js";
import { createGreatStrokes } from "./greatStrokes.js";
import { GREAT } from "../game/greatActs.js";
import { ensoGeo, runsGeo, strokeMat } from "./brushwork.js";
import { LATE } from "../game/lateActs.js";
import { feather, fold, lifted, makeDrips, makeFan, shingles } from "./plumage.js";

const TAU = Math.PI * 2;
// tell colours, parsed once (set per frame without re-parsing a CSS string)
const C_GOLD = new GFX.Color(GOLD),
  C_VIOLET = new GFX.Color(VIOLET),
  HERON_EYE = [new GFX.Color("#ffd36a"), new GFX.Color("#b277ff")],
  OWL_EYE = [new GFX.Color("#ffb21f"), new GFX.Color("#c58aff")];
// how far a freed Guardian floats up off the page (the camera makes room for it)
export const FREED_LIFT = { heron: 3.2, owl: 3.6 };
/** One step of a spring towards `to` ({ a, v }): it swings a little past it and settles, as paper does. */
function sway(o, to, k, z, dt) {
  for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
    const d = Math.min(left, 1 / 120);
    o.v += ((to - o.a) * k * k - 2 * z * k * o.v) * d;
    o.a += o.v * d;
  }
  return o.a;
}
const loose = (a = 0) => ({ a, v: 0 });
// the Heron's leg: from hip to knee, from knee to ankle, and the ankle over the ground
const THIGH = 1.4,
  SHANK = 1.44,
  ANKLE = 0.14,
  HIP = 2.75; // (a little under full stretch, so its knees always have some give)
/** Where a heron's leg has to turn to stand at (x, y), seen from its hip: [upper, lower]. The knee points backwards. */
const angles = [0, 0];
function reach(x, y) {
  const down = Math.max(0.1, -y - ANKLE),
    d = clamp(Math.hypot(x, down), 0.3, (THIGH + SHANK) * 0.999),
    hip = Math.acos(clamp((THIGH * THIGH + d * d - SHANK * SHANK) / (2 * THIGH * d), -1, 1)),
    knee = Math.PI - Math.acos(clamp((THIGH * THIGH + SHANK * SHANK - d * d) / (2 * THIGH * SHANK), -1, 1));
  angles[0] = Math.atan2(x, down) - hip;
  angles[1] = knee;
  return angles;
}
// the last stand (game/lastStand.js): how low the Heron crouches, how it leans and how wide its wings are in each pose
const STAND_LOW = { still: 0.5, wind: 0.25, stab: 0.4, down: 0.7, rears: 0.1, snaps: 0, cut: 0.35 },
  STAND_LEAN = { still: -0.12, wind: 0.14, reel: 0.4, down: -0.5, rears: 0.22, snaps: 0.3, cut: 0.12 },
  STAND_WINGS = { still: 0.3, wind: 0.5, stab: 0.75, reel: 0.95, down: 0.55, rears: 0.8, snaps: 1.1, cut: 0.9 };
// lift-off: starts gently (no jump in speed) and eases out into a hover
const liftOff = (u) => u * u * (3 - 2 * u);

// the lacquer of the Guardians' old armour, dull with ink, and the pale cord it is laced with
const LACQUER = "#8e2f2c",
  LACQUER_D = "#5f1f24",
  CORD = "#d8c9a8",
  HORN = "#e9dcc0",
  BRASS = "#d9a441";
/** Rows of laced armour plates between two edges, each a line of points [x, y] from top to bottom. */
function plates(left, right, rows, z = 0) {
  const lie = (k) => ({ at: z + k * 0.012, d: 0.05 });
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
    out.push({ p: [tl, bl, br, tr], c: r % 2 ? LACQUER_D : LACQUER, ...lie(rows - r) });
    const m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    // the cord along the row's foot
    out.push({
      p: [m(tl, bl, 0.62), m(tl, bl, 0.76), m(tr, br, 0.76), m(tr, br, 0.62)],
      c: CORD,
      ...lie(rows - r + 0.5),
    });
    // and the knots it is tied in
    for (const u of [0.25, 0.75])
      out.push({
        p: ellipsePts(tl[0] + (br[0] - tl[0]) * u, m(m(tl, bl, 0.36), m(tr, br, 0.36), u)[1], 0.035, 0.035, 6),
        c: BRASS,
        ...lie(rows - r + 0.6),
      });
  }
  return out;
}

// a rubber-band neck: N card segments laid along a curve from base to head
function makeNeck(mat, n, width, colA, colB, streak) {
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
        // a ruff of small feathers down its throat, and the pale streak herons have there
        {
          p: [
            [0.05, -w0 * 0.42],
            [0.35, -w0 / 2 - 0.13],
            [0.6, -w0 * 0.46],
          ],
          c: colA,
        },
        {
          p: [
            [0.45, -w0 * 0.42],
            [0.8, -w0 / 2 - 0.09],
            [1, -w1 * 0.44],
          ],
          c: colB,
        },
        {
          p: [
            [0.15, -w0 * 0.3],
            [0.7, -w0 * 0.24],
            [0.75, -w0 * 0.14],
            [0.2, -w0 * 0.18],
          ],
          c: streak,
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

/** Gold commas, like those on a drum's skin, circling a dizzy boss (or a dizzy Kit). */
export function makeDizzy(parent) {
  const g = new GFX.Group();
  const commas = [];
  // a round head, and a tail that curls off it and thins out
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * (1 - i / 8) - Math.PI;
    pts.push([0.1 + Math.cos(a) * 0.1, Math.sin(a) * 0.1]);
  }
  pts.push([0.19, 0.09], [0.1, 0.2], [-0.04, 0.27], [-0.2, 0.26], [-0.08, 0.2], [-0.01, 0.1]);
  for (let i = 0; i < 3; i++) {
    const s = card(pts, "#ffe28a", {
      depth: 0.03,
      amp: 0,
      mat: paperMat("#ffe28a", { emissive: "#ffb83a", emissiveIntensity: 0.6 }),
    });
    g.add(s);
    commas.push(s);
  }
  parent.add(g);
  g.visible = false;
  return {
    g,
    update(t) {
      commas.forEach((s, i) => {
        const a = t * 3 + (i / commas.length) * TAU;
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
    l: "#4d4584",
    m: "#383168",
    d: "#221c47",
    wash: "#6b69ad",
    bill: "#e6b441",
    billD: "#b8862a",
    leg: "#2b2545",
  };
  const root = new GFX.Group();
  const legs = [];
  for (const [x, z] of [
    [-0.25, -0.15],
    [0.3, 0.15],
  ]) {
    const upper = fold(
      [
        {
          p: [
            [-0.08, 0],
            [0.08, 0],
            [0.055, -1.4],
            [-0.055, -1.4],
          ],
          c: C.leg,
        },
        // feathered down to the thigh
        ...[-0.13, 0.12, 0].flatMap((dx, i) =>
          feather(dx, 0.18, 0.72 + i * 0.12, -Math.PI / 2 + dx * 0.6, 0.13, i === 2 ? C.l : C.m, {
            tip: C.d,
            rib: null,
            z: 0.03 + i * 0.01,
          }),
        ),
        // the knee
        { p: ellipsePts(0, -1.4, 0.1, 0.12, 8), c: shade(C.leg, 1.5), at: 0.04 },
      ],
      mat,
      { px: x, py: 2.95, pz: z },
    );
    const toe = (dx, len, k) => ({
      p: [
        [dx * 0.2, 0],
        [dx * len * 0.55, -0.03],
        [dx * len, -0.145],
        [dx * len * 0.5, -0.135],
        [0, -ANKLE],
      ],
      c: shade(C.leg, k),
    });
    const lower = fold(
      [
        {
          p: [
            [-0.06, 0],
            [0.06, 0],
            [0.045, -1.48],
            [-0.045, -1.48],
          ],
          c: C.leg,
        },
        // the scales of its shin
        ...[0.95, 1.08, 1.21, 1.34].map((y) => ({
          p: [
            [-0.055, -y],
            [0.055, -y],
            [0.045, -y - 0.06],
            [-0.045, -y - 0.06],
          ],
          c: shade(C.leg, 1.9),
          at: 0.03,
        })),
        // a greave tied on with cord
        ...plates(
          [
            [-0.12, -0.14],
            [-0.08, -0.86],
          ],
          [
            [0.12, -0.14],
            [0.08, -0.86],
          ],
          3,
          0.04,
        ),
      ],
      mat,
      { py: -THIGH },
    );
    // (the toes stay flat on the ground whatever the leg does)
    const foot = fold([toe(1, 0.62, 1.5), toe(0.8, 0.44, 1.25), toe(-1, 0.34, 1.25)], mat, { py: -SHANK, pz: 0.05 });
    lower.add(foot);
    upper.add(lower);
    root.add(upper);
    legs.push({ upper, lower, foot, x, wx: null, from: 0, to: 0, k: 1, y: 0 });
  }
  const body = fold(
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
      // small feathers over its flank, darker towards the belly
      ...shingles(
        [
          [-1.15, 0.36, -0.3, 0.0, 5],
          [-1.05, 0.62, 0.1, 0.2, 6],
          [-0.95, 0.9, 0.25, 0.52, 6],
          [-0.8, 1.16, 0.3, 0.85, 5],
        ],
        (k, j) => ({
          len: 0.46,
          a: Math.PI + 0.32 - j * 0.05,
          w: 0.13,
          c: [C.d, C.m, C.l, C.wash][k],
          tip: k ? C.d : C.leg,
        }),
        0.29,
      ),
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
        5,
        0.42,
      ),
      // its crest: a drop of the pond in a brass ring
      { p: ellipsePts(0.62, 1.12, 0.17, 0.17, 12), c: BRASS, at: 0.52, d: 0.05 },
      { p: ellipsePts(0.62, 1.09, 0.085, 0.085, 10), c: LACQUER_D, at: 0.55, d: 0.05 },
      {
        p: [
          [0.55, 1.12],
          [0.62, 1.24],
          [0.69, 1.12],
        ],
        c: LACQUER_D,
        at: 0.55,
        d: 0.05,
      },
    ],
    mat,
    { py: 3.0, depth: 0.55 },
  );
  root.add(body);
  // a wing: an arm covered in small feathers, and nine long ones that fan out of it when it opens
  const wing = (far) => {
    const g = new GFX.Group(),
      dim = far ? 0.68 : 1;
    g.position.set(0.6, 1.35, far ? -0.45 : 0.47);
    const n = 9;
    const fan = makeFan(
      g,
      mat,
      Array.from({ length: n }, (_, i) => {
        const k = i / (n - 1);
        return {
          x: 0.12 - k * 0.72,
          y: 0.02 + k * 0.24,
          len: 1.15 + Math.sin(k * 2.2) * 0.75,
          w: 0.17,
          c: shade(k < 0.45 ? C.l : C.m, dim),
          tip: shade(C.leg, 0.7 * dim),
          rib: shade(C.wash, 1.35 * dim),
          shut: Math.PI + 0.62 - k * 0.56,
          open: Math.PI + 1.25 - k * 2.1,
        };
      }),
    );
    g.add(
      fold(
        [
          {
            p: [
              [0.34, 0.02],
              [0.3, 0.26],
              [-0.55, 0.52],
              [-0.8, 0.34],
              [-0.5, 0.06],
            ],
            c: shade(C.l, dim),
          },
          ...shingles(
            [
              [0.18, -0.06, -0.62, 0.2, 6],
              [0.2, 0.08, -0.55, 0.36, 5],
              [0.22, 0.2, -0.42, 0.46, 4],
            ],
            (k, j) => ({
              len: 0.52 - k * 0.07,
              a: Math.PI + 0.7 - j * 0.09,
              w: 0.13,
              c: shade([C.m, C.l, C.wash][k], dim),
              tip: shade(C.d, dim),
            }),
            0.04,
          ),
        ],
        mat,
        { pz: 0.13, depth: 0.05 },
      ),
    );
    return { g, fan };
  };
  const wn = wing(false),
    wf = wing(true);
  const wingN = wn.g,
    wingF = wf.g;
  body.add(wingN, wingF);
  // the plates that hang over its shoulder, on a cord of their own
  const sode = fold(
    plates(
      [
        [-0.34, 0.1],
        [-0.4, -0.72],
      ],
      [
        [0.3, 0.14],
        [0.3, -0.66],
      ],
      4,
    ),
    mat,
    { px: 0.62, py: 1.5, pz: 0.72 },
  );
  body.add(sode);
  const tail = makeFan(
    body,
    mat,
    Array.from({ length: 6 }, (_, i) => ({
      x: -1.2,
      y: 0.62 + i * 0.05,
      len: 1.05 + Math.sin(i * 0.7) * 0.25,
      w: 0.13,
      c: i % 2 ? C.m : C.l,
      tip: C.leg,
      rib: C.wash,
      shut: Math.PI + 0.36 - i * 0.09,
      open: Math.PI + 0.75 - i * 0.28,
    })),
    { z: -0.1, stiff: 90 },
  );
  // the long plumes that hang from a heron's breast
  const breast = makeFan(
    body,
    mat,
    Array.from({ length: 5 }, (_, i) => ({
      x: 1.0 + i * 0.03,
      y: 1.42 - i * 0.05,
      len: 0.85 + (i % 2) * 0.25,
      w: 0.06,
      c: i % 2 ? C.wash : lifted(C.wash, 0.25),
      tip: null,
      shut: -Math.PI / 2 - 0.34 + i * 0.13,
      open: -Math.PI / 2 - 0.6 + i * 0.3,
    })),
    { z: 0.3, stiff: 55 },
  );
  const neck = makeNeck(mat, 11, 0.72, C.l, C.m, lifted(C.wash, 0.35));
  root.add(neck.g);
  const head = new GFX.Group();
  root.add(head);
  const plumes = makeFan(
    head,
    mat,
    Array.from({ length: 4 }, (_, i) => ({
      x: -0.3,
      y: 0.2 + i * 0.03,
      len: 1.25 - i * 0.14,
      w: 0.05,
      c: i % 2 ? C.wash : C.d,
      tip: null,
      shut: Math.PI - 0.1 - i * 0.16,
      open: Math.PI - 0.3 - i * 0.34,
    })),
    { z: -0.12, stiff: 45 },
  );
  const skull = fold(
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
        0.17,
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
      // its nostril, and the dark tip
      {
        p: [
          [0.42, 0.03],
          [0.66, 0.0],
          [0.44, 0.0],
        ],
        c: C.billD,
      },
      {
        p: [
          [1.18, -0.095],
          [1.555, -0.121],
          [1.18, -0.035],
        ],
        c: C.leg,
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
  const claw = (x, y, a, k) => {
    // one finger of foam, hooked over at its tip
    const c = Math.cos(a) * k,
      n = Math.sin(a) * k,
      at = (u, v) => [x + c * u - n * v, y + n * u + c * v];
    return {
      p: [at(0, 0.09), at(0.2, 0.12), at(0.36, -0.02), at(0.35, -0.2), at(0.24, -0.06), at(0, -0.09)],
      c: "#e9dcff",
    };
  };
  const wave = part(
    [
      {
        p: [
          [-1.7, 0],
          [1.15, 0],
          [0.85, 0.35],
          [0.8, 0.75],
          [1.1, 1.12],
          [1.32, 1.0],
          [1.2, 1.3],
          [0.75, 1.42],
          [0.1, 1.22],
          [-0.55, 0.72],
          [-1.1, 0.28],
        ],
        c: "#2a1d4a",
      },
      // the ribs of the water, following its curl
      ...[0, 1, 2].map((i) => ({
        p: [
          [-1.2 + i * 0.42, 0.06],
          [-1.0 + i * 0.42, 0.06],
          [-0.3 + i * 0.36, 0.56 + i * 0.1],
          [0.35 + i * 0.22, 1.05 + i * 0.06],
          [0.72 + i * 0.1, 1.24 + i * 0.02],
          [0.2 + i * 0.22, 1.06 + i * 0.06],
          [-0.5 + i * 0.36, 0.56 + i * 0.1],
        ],
        c: ["#4b3488", "#6a47b8", "#8a62dd"][i],
      })),
      // foam along the crest, reaching out in fingers
      {
        p: [
          [0.05, 1.2],
          [0.75, 1.42],
          [1.2, 1.3],
          [1.32, 1.0],
          [1.1, 1.15],
          [0.72, 1.28],
          [0.1, 1.1],
        ],
        c: "#cdb6ff",
      },
      claw(0.35, 1.32, 0.9, 0.62),
      claw(0.72, 1.4, 0.55, 0.8),
      claw(1.05, 1.32, 0.05, 0.9),
      claw(1.18, 1.12, -0.6, 0.8),
      claw(1.02, 1.06, -1.2, 0.6),
      ...[
        [1.55, 1.5, 0.05],
        [1.7, 1.2, 0.035],
        [1.3, 1.65, 0.04],
        [0.9, 1.75, 0.03],
      ].map(([x, y, r]) => ({ p: ellipsePts(x, y, r, r, 7), c: "#e9dcff" })),
    ],
    creatureMat({ rough: 0.25, emissive: "#3a1a6a" }),
    { depth: 0.7 },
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
    eye,
    eyeM,
    glint,
    footGlint,
    creases,
    dizzy,
    wave,
    mat,
    C,
    fans: { wn: wn.fan, wf: wf.fan, tail, breast, plumes },
    sode,
    drips: makeDrips(root, mat, 9, C.leg, () => {
      const y = body.position.y,
        c = Math.cos(body.rotation.z),
        n = Math.sin(body.rotation.z);
      const at = (u, v) => [u * c - v * n, y + u * n + v * c];
      return [at(-1.7, 0.35), at(-1.1, 0.3), at(-0.4, -0.2), at(0.2, 0.05), at(0.62, 0.3), [head.position.x + 0.3, head.position.y - 0.25]]; // prettier-ignore
    }),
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
  const feet = fold(
    [-0.42, 0.42].flatMap((x) => [
      // feathered to the toes, and three hooked talons on each
      ...[-0.13, 0.13, 0].flatMap((dx, i) =>
        feather(x + dx, 0.42, 0.34, -Math.PI / 2 + dx * 0.8, 0.12, i === 2 ? C.l : C.m, {
          rib: null,
          z: 0.02 + i * 0.01,
        }),
      ),
      ...[-0.16, 0, 0.16].map((dx) => ({
        p: [
          [x + dx - 0.07, 0.14],
          [x + dx + 0.07, 0.14],
          [x + dx * 1.35 + 0.06, 0.02],
          [x + dx * 1.5, -0.12],
          [x + dx * 1.35 - 0.05, 0.0],
        ],
        c: C.talon,
        at: 0.07,
      })),
    ]),
    mat,
    { pz: 0.3 },
  );
  root.add(feet);
  const body = fold(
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
      // rows of small feathers down its front, the lowest of them black with ink
      ...shingles(
        [
          [-0.42, 0.34, 0.42, 0.34, 5],
          [-0.72, 0.52, 0.72, 0.52, 8],
          [-0.88, 0.76, 0.88, 0.76, 9],
          [-0.96, 1.02, 0.96, 1.02, 9],
          [-0.98, 1.3, 0.98, 1.3, 9],
          [-0.92, 1.6, 0.92, 1.6, 8],
          [-0.8, 1.88, 0.8, 1.88, 7],
        ],
        (k, j, t) => ({
          len: 0.36,
          a: -Math.PI / 2 + (t - 0.5) * 0.7,
          w: 0.15,
          c: [C.inkD, C.ink, mix(C.ink, C.d, 0.5), C.d, C.m, C.l, C.l][k],
          tip: k < 2 ? C.inkD : k === 2 ? C.ink : C.face,
        }),
        0.46,
      ),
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
        5,
        0.58,
      ),
      // its crest: the full moon over the summit
      { p: ellipsePts(0, 1.36, 0.21, 0.21, 14), c: BRASS, at: 0.68, d: 0.05 },
      { p: ellipsePts(0, 1.36, 0.15, 0.15, 14), c: C.face, at: 0.7, d: 0.05 },
      {
        p: [
          [-0.14, 1.3],
          [-0.05, 1.4],
          [0, 1.35],
          [0.06, 1.42],
          [0.14, 1.3],
          [0, 1.21],
        ],
        c: C.ink,
        at: 0.72,
        d: 0.05,
      },
      // the straw rope tied under it, with paper streamers
      {
        p: [
          [-0.95, 0.66],
          [0, 0.5],
          [0.95, 0.66],
          [0.95, 0.76],
          [0, 0.62],
          [-0.95, 0.76],
        ],
        c: "#cdb27a",
        at: 0.68,
        d: 0.08,
      },
      ...[-0.5, 0, 0.5].map((x) => ({
        p: [
          [x - 0.06, 0.6],
          [x + 0.06, 0.6],
          [x + 0.1, 0.42],
          [x + 0.02, 0.42],
          [x + 0.08, 0.2],
          [x - 0.06, 0.38],
          [x - 0.01, 0.4],
        ],
        c: C.face,
        at: 0.72,
        d: 0.03,
      })),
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
          4,
          0.6,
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
  const skull = fold(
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
      // the disc round each eye: small feathers laid like the rays of a fan
      ...[-0.42, 0.42].flatMap((x) => [
        ...Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * TAU;
          return feather(x + Math.cos(a) * 0.14, 0.05 + Math.sin(a) * 0.14, 0.35, a, 0.085, i % 2 ? C.face : C.m, {
            tip: C.d,
            rib: null,
            z: 0.37 + (i % 2) * 0.008,
          });
        }).flat(),
        { p: ellipsePts(x, 0.05, 0.27, 0.26, 12), c: C.face, at: 0.392, d: 0.03 },
      ]),
      {
        p: [
          [-0.12, 0.0],
          [0.12, 0.0],
          [0.0, -0.35],
        ],
        c: C.beak,
        at: 0.43,
        d: 0.08,
      },
      {
        p: [
          [0, 0],
          [0.12, 0],
          [0, -0.35],
        ],
        c: shade(C.beak, 0.75),
        at: 0.435,
        d: 0.08,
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
  const ears = [-1, 1].map((f) =>
    makeFan(
      head,
      mat,
      [0, 1, 2].map((i) => ({
        x: f * (0.72 + i * 0.09),
        y: 0.42,
        len: 0.82 - i * 0.14,
        w: 0.12,
        c: [C.d, C.m, C.l][i],
        tip: C.ink,
        shut: Math.PI / 2 - f * (0.12 + i * 0.2),
        open: Math.PI / 2 - f * (0.5 + i * 0.3),
      })),
      { z: 0.1, stiff: 220 },
    ),
  );
  // a wing: long feathers that lie shut down its side and fan out, under two rows of short ones
  const wing = (side) => {
    const g = new GFX.Group(),
      n = 8,
      turn = (a) => (side < 0 ? Math.PI - a : a);
    g.position.set(side * 0.95, 2.0, 0.34);
    const fan = makeFan(
      g,
      mat,
      Array.from({ length: n }, (_, i) => {
        const k = i / (n - 1);
        return {
          x: side * (0.02 + k * 0.3),
          y: -0.1 - k * 0.22,
          len: 1.15 + Math.sin(k * 2.4) * 0.35,
          w: 0.15,
          c: side < 0 ? (i % 2 ? C.d : C.m) : i % 2 ? C.m : C.l,
          tip: C.ink,
          rib: C.face,
          shut: turn(-Math.PI / 2 - 0.14 + k * 0.36),
          open: turn(-Math.PI / 2 - 0.05 + k * 1.35),
        };
      }),
    );
    g.add(
      fold(
        shingles(
          [
            [side * -0.02, -0.34, side * 0.42, -0.42, 4],
            [side * -0.02, -0.12, side * 0.36, -0.18, 4],
            [side * 0.0, 0.08, side * 0.26, 0.04, 3],
          ],
          (k, j) => ({
            len: 0.44,
            a: turn(-Math.PI / 2 - 0.05 + j * 0.13),
            w: 0.13,
            c: [C.d, C.m, C.l][k],
            tip: k ? C.face : C.ink,
          }),
        ),
        mat,
        { pz: 0.12 },
      ),
    );
    return { g, fan };
  };
  const wl = wing(-1),
    wr = wing(1);
  const wingL = wl.g,
    wingR = wr.g;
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
  const drips = makeDrips(root, mat, 7, C.inkD, () => {
    const c = Math.cos(body.rotation.z),
      n = Math.sin(body.rotation.z);
    return [[-0.8, 0.5], [-0.45, 0.2], [0, 0.05], [0.4, 0.2], [0.8, 0.5]].map(([u, v]) => [u * c - v * n, body.position.y + u * n + v * c]); // prettier-ignore
  });
  return {
    root,
    body,
    head,
    eyes,
    wingL,
    wingR,
    feet,
    glint,
    creases,
    dizzy,
    mat,
    C,
    drips,
    fans: { wl: wl.fan, wr: wr.fan, ears },
  };
}

const mix = (a, b, k) => "#" + new GFX.Color(a).lerp(new GFX.Color(b), k).getHexString();

export function createBossView(stage, fx) {
  let R = null,
    kind = null;
  // what swings on: the lean of the body, the wings, how tall it stands
  const S = { lean: loose(), wn: loose(), wf: loose(), dip: loose(), sq: loose(1), head: loose() };
  const st = { flash: 0, drain: 0, sq: 1, bob: 0, pale: 0, ruffle: 0 };
  // rain telegraphs: violet ink running down the page where it will fall
  const marks = [];
  for (let i = 0; i < 9; i++) {
    const m = new GFX.Mesh(runsGeo(0.9, 14, rng(i * 7 + 3)), strokeMat(VIOLET));
    m.visible = false;
    stage.scene.add(m);
    marks.push(m);
  }

  // the owl's dive: a dark violet ring and spot on the floor mark where the talons will land (normal blending, so it
  // reads on pale snow as well as on dusk ink; it pulses faster as the owl commits)
  const DIVE_INK = "#5b2a9e";
  const diveMark = new GFX.Group();
  const dmRing = new GFX.Mesh(ensoGeo(0.86, 1.18), strokeMat(DIVE_INK));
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

  const moments = createMoments(stage),
    stand = createLastStand(stage),
    late = createLateStrokes(stage),
    great = createGreatStrokes(stage);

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
          const [cr, cg, cb] = [pa[i], pa[i + 1], pa[i + 2]];
          if (cr > cb * 2.4 && cr > 0.08) {
            // its armour, its bill and its brass come up bright from under the ink
            pa[i] = Math.min(1, cr * 1.45);
            pa[i + 1] = Math.min(1, cg * 1.4);
            pa[i + 2] = cb * 1.3;
            continue;
          }
          const l = 0.3 * cr + 0.59 * cg + 0.11 * cb;
          // paper: warm, bright, and every fold and feather still to be seen in it
          const v = 0.5 + Math.min(1, Math.sqrt(l) * 1.5) * 0.5;
          pa[i] = v;
          pa[i + 1] = v * 0.97;
          pa[i + 2] = v * 0.9;
        }
        o.userData.paper = pa;
      }
    });
    // (what of it goes black when it has swallowed the light)
    st.dyes = new Map();
    R.root.traverse((o) => {
      const m = o.isMesh && o.material;
      if (m?.color && !m.additive) st.dyes.set(m, m.color.clone());
    });
    st.seen = 1;
    great.prepare(b.id);
    stand.prepare(b.id);
    st.drain = 0;
    st.pale = 0;
  }

  /** How much of the Guardian there is to be seen in the dark: 0 is a black shape. */
  function setSeen(k) {
    for (const [m, c] of st.dyes) m.color.setRGB(c.r * k, c.g * k, c.b * k);
  }

  function setDrain(k) {
    // (ink that is only thinned stays cool; the warmth of the paper comes with the last of it)
    const cool = 1 - clamp((k - 0.32) / 0.5, 0, 1);
    R.root.traverse((o) => {
      if (!o.userData.ink) return;
      const a = o.geometry.attributes.color.array,
        ink = o.userData.ink,
        pa = o.userData.paper;
      for (let i = 0; i < a.length; i++) {
        const c =
          i % 3 === 0 ? pa[i] * (1 - 0.3 * cool) : i % 3 === 1 ? pa[i] * (1 - 0.25 * cool) : pa[i] * (1 + 0.15 * cool);
        a[i] = ink[i] + (c - ink[i]) * k;
      }
      o.geometry.attributes.color.changed();
    });
  }

  const tell = createTell(stage.scene);
  /** The sign of what a Guardian is about to do, over its head: the same ones its inkfolk use, only larger. */
  function sign(b, dt) {
    const s = !b || b.dead || b.state !== "fight" || b.mode === "last" ? null : guardianTell(b);
    const heron = b?.id === "heron";
    let x = b ? (b.rx ?? b.x) : 0,
      y = b ? (b.ry ?? b.y) : 0;
    // behind the Heron's head, against the sky (over it there is no room, and before it is the bill), or over its shadow;
    // and beside the Owl's, on the side it looks to
    if (heron && b.mode === "sink") y += 1.9;
    else if (heron) ((x = b.head.x - b.face * 2.3), (y = b.head.y + 0.35));
    else if (b) ((x += b.face * 2.9), (y += 3));
    // (never out of the picture)
    const hw = stage.halfW() - 1.6;
    x = clamp(x, stage.view.x - hw, stage.view.x + hw);
    y = Math.min(y, stage.view.y + stage.halfH() - 1.4);
    tell.show(b || {}, x, y, dt, 1.7, s && { tell: s, kind: b.glint, lit: true });
  }

  function update(G, dt, t) {
    if (G.word)
      tell.g.visible = false; // (only the sign Kit is painting is to be read then)
    else sign(G.boss, dt);
    const b = G.boss;
    moments.update(G, dt, t);
    stand.update(G, dt, t);
    late.update(G, dt, t);
    great.update(G, dt, t);
    if (!b) {
      if (R) R.root.visible = false;
      if (R?.wave) R.wave.visible = false; // (or the one that beat Kit would stand on the pond until the next try)
      marks.forEach((m) => (m.visible = false));
      diveMark.visible = false;
      return;
    }
    ensure(b);
    R.root.visible = !(b.hidden && (b.id === "owl" || b.sunk > 0.98)); // (under the ink, or in the snow)
    const seen = b.eclipse ? 0.02 + 0.98 * b.eclipse.seen : 1;
    if (Math.abs(seen - st.seen) > 0.004 || (seen === 1 && st.seen !== 1)) setSeen((st.seen = seen));
    const flash = clamp(1 - (G.t - b.flash) / 0.1, 0, 1);
    R.mat.emissive.setRGB(flash * 0.9, flash * 0.85, flash * 0.7);
    // the freed boss drains to paper
    st.drain = b.dead ? Math.min(1, st.drain + dt / 2.2) : 0;
    // ...and already pales with every wound: the ink thins, and the paper starts to show through
    const pale = Math.max(st.drain, 0.32 * (1 - clamp(b.hp / b.maxHp, 0, 1)));
    if (Math.abs(pale - st.pale) > 0.015 || (pale === 1 && st.pale !== 1)) setDrain((st.pale = pale));
    // a hit shakes every feather, and they settle one after another
    st.ruffle = flash > 0 ? 1 : damp(st.ruffle || 0, b.mode === "recoil" || b.mode === "downed" ? 0.3 : 0, 5, dt);
    if (b.dead || b.hidden || b.eclipse || (b.sunk || 0) > 0.1 || b.state === "intro") R.drips.hide();
    else
      R.drips.update(clamp(b.hp / b.maxHp, 0.12, 1), G.def.arena.floor - R.root.position.y + 0.1, dt, (x) => {
        if (fx && Math.random() < 0.5)
          fx.blot(R.root.position.x + x * Math.sign(R.root.scale.x || 1), G.def.arena.floor, { n: 1, size: 0.22 });
      });
    R.creases.set(b.dead || seen < 0.5 ? 0 : b.crease, t);
    R.dizzy.g.visible = (b.mode === "folded" || b.mode === "downed" || b.tempest?.dazed > 0) && !b.dead;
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
    for (const k in S) Object.assign(S[k], loose(k === "sq" ? 1 : 0));
    if (R.legs) for (const L of R.legs) L.wx = null;
    R.root.visible = false;
    if (R.wave) R.wave.visible = false;
  }

  /**
   * A blow it has seen coming (game/fend.js): 1 at once, and gone again a moment later. `st.fendDir`: ahead of it (1) or behind.
   */
  function fends(b, dt) {
    if (b.fend && b.fend.t > (st.fendAt ?? -9)) {
      st.fendAt = b.fend.t;
      st.fendT = 0;
      st.fendDir = b.fend.side === -b.face ? -1 : 1;
      st.fendN = b.fend.n;
      S.lean.v += 1.6;
    }
    st.fendT = (st.fendT ?? 9) + dt;
    return b.dead ? 0 : 1 - clamp((st.fendT - 0.16) / 0.26, 0, 1);
  }
  function heronPose(b, G, dt, t, intro) {
    const f = b.face,
      D = b.mode === "last" ? G.duel : null, // (what it does in its last stand: "wind", "stab", "reel", "down"...)
      dp = D?.pose;
    // the jab: the whole bird lunges into it (a stride forward, the body thrown low), so the neck doesn't have to
    // stretch the whole way across the pond on its own
    const jabOut =
      b.head &&
      (dp === "stab" ||
        (b.mode === "jab" && b.jabWind > 0 && b.mt > b.jabWind) ||
        (b.eclipse?.kind === "stab" && b.eclipse.k > 0));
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
    // over Kit's head: crouched before it, legs drawn up on the way, feet first at the end
    const leap = b.mode === "cross" && b.leap?.up && !b.leap.down ? b.leap : null,
      stab = leap && leap.t > LATE.cross.air * LATE.cross.stab && leap.t < LATE.cross.air * LATE.cross.stab + 0.22;
    st.tuck = damp(st.tuck || 0, leap ? (leap.t > LATE.cross.air * 0.72 ? 0.15 : 1) : 0, 14, dt);
    st.crouch = damp(
      st.crouch || 0,
      b.mode === "cross" ? (b.leap?.down ? 0.7 : b.crouch) : D ? (STAND_LOW[dp] ?? 0) : 0,
      16,
      dt,
    );
    const gold = b.script?.gold,
      E = b.eclipse, // (in the dark: drinking the light, thrusting, or thrown back)
      drinks = E && E.t < GREAT.dark.swallow,
      thrust = E?.kind === "stab" && E.k > 0;
    // body: bobs, leans into jabs, folds over when creased five times
    const jabK = b.mode === "jab" && b.jabWind ? clamp((b.mt - b.jabWind) / 0.12, 0, 1) : 0;
    st.bob = Math.sin(t * 2) * 0.06;
    const lean = folded
      ? -0.75
      : D
        ? st.lunge > 0.2
          ? -0.18 - st.lunge * 0.14
          : (STAND_LEAN[dp] ?? 0)
        : leap
          ? stab
            ? -0.62
            : -0.2
          : gold
            ? gold.k < 0.55
              ? 0.3
              : -0.38
            : st.lunge > 0.2
              ? -0.18 - st.lunge * 0.14
              : thrust
                ? -0.3
                : b.mode === "recoil" || E?.reel > 0 || drinks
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
    // each drop it spits throws it forward, out of the breath it took for it
    const spits = b.mode === "volley" || b.mode === "script";
    if (spits && st.breath && !b.glint) S.lean.v -= 2.6;
    st.breath = spits && !!b.glint;
    R.body.rotation.z = sway(S.lean, lean + (st.breath ? 0.14 : 0), 11, 0.55, dt);
    // it sinks into its knees before a jab and in it, and its weight goes from one foot to the other while it waits
    const calm = b.mode === "idle" || b.mode === "volley" ? 1 : 0,
      fend = fends(b, dt),
      shin = calm && st.fendDir > 0 ? fend * 0.6 : 0; // (standing about, it meets the blow with a lifted shin, down where Kit is)
    st.calm = damp(st.calm || 0, calm, 5, dt);
    const winds = b.mode === "jab" && b.jabWind > 0 && b.mt < b.jabWind ? clamp(b.mt / b.jabWind, 0, 1) : 0;
    const down = sway(
      S.dip,
      (folded ? 1.1 : 0) -
        lift * 0.6 +
        st.crouch * 0.8 +
        winds * 0.5 +
        st.lunge * 0.22 +
        (rushing ? 0.3 : 0) +
        fend * 0.35,
      13,
      0.6,
      dt,
    );
    const shift = Math.sin(t * 1.15) * 0.12 * st.calm;
    R.body.position.x = shift;
    R.body.position.y = 3.0 - (2.95 - HIP) + st.bob - Math.abs(shift) * 0.3 - down;
    // Legs. On the ground a foot stays where it was set down while the body goes over it, and is lifted to a new place when
    // that is too far off: first one, then the other. In the air they hang, or are drawn up.
    const flies = !!leap || lift > 0.02 || intro < 1 || (b.dead && st.drain > 0.55);
    st.stands = damp(st.stands ?? 1, flies ? 0 : 1, flies ? 18 : 14, dt);
    const hipY = HIP + (R.body.position.y - (3.0 - (2.95 - HIP))) * 0.98,
      speed = Math.abs(vx) + Math.abs(st.lunge - (st.wasLunge ?? 0)) / Math.max(dt, 1e-3);
    st.wasLunge = st.lunge;
    const up = b.mode === "stamp" && !b.stamped ? Math.sin(Math.min(1, b.stampK || 0) * Math.PI * 0.5) : 0,
      bend = b.mode === "dive" && b.mt < 0.85 ? 0.6 * Math.sin(lift * Math.PI) : 0,
      dives = b.mode === "dive" && b.mt > 0.85;
    R.legs.forEach((L, i) => {
      // (in a lunge the near foot goes ahead, and the far one is left behind to push)
      const home = bx + f * (L.x + (i ? 0.16 : -0.24) * st.lunge) + clamp(vx * 0.13, -1.1, 1.1),
        other = R.legs[1 - i];
      if (L.wx === null || st.stands < 0.3 || Math.abs(L.wx - home) > 5) Object.assign(L, { wx: home, k: 1, y: 0 });
      const off = Math.abs(home - L.wx);
      if (L.k >= 1 && off > 0.4 && (other.k >= 1 || off > 1.5)) Object.assign(L, { k: 0, from: L.wx });
      if (L.k < 1) {
        L.k = Math.min(1, L.k + dt / clamp(0.3 - speed * 0.02, 0.1, 0.3));
        const k = L.k * L.k * (3 - 2 * L.k);
        L.wx = L.from + (home - L.from) * k;
        L.y = Math.sin(L.k * Math.PI) * (rushing ? 0.65 : 0.42);
        if (L.k === 1 && fx && !b.hidden && !((b.sunk || 0) > 0.05))
          fx.scraps(L.wx, b.y + 0.05, { n: 3, colors: ["#383168", "#6b69ad"], speed: 1.8, up: 1.6, size: 0.09, life: 0.45, grav: 14 }); // prettier-ignore
      }
      // hanging: a little bent, drawn up on the way over Kit, stretched out behind in a dive
      L.bu = damp(L.bu ?? 0, bend * 0.9 + (dives ? -1.2 : -0.25), 10, dt);
      L.bl = damp(L.bl ?? 0, dives ? 1.0 : 0.5 + bend * 0.8, 10, dt);
      const hangU = L.bu + st.tuck * (i ? -0.8 : -0.55),
        hangL = L.bl + st.tuck * (i ? 1.3 : 1.05);
      // standing (the near foot is the one that stamps)
      const lifted = i ? up : shin,
        [u, l] = reach((L.wx - bx) * f * (1 - lifted) + 0.95 * lifted - L.x - shift, L.y + lifted * 1.5 - hipY);
      L.upper.position.x = L.x + shift;
      L.upper.position.y = hipY;
      L.upper.rotation.z = hangU + (u - hangU) * st.stands;
      L.lower.rotation.z = hangL + (l - hangL) * st.stands;
      L.foot.rotation.z =
        -(L.upper.rotation.z + L.lower.rotation.z) * (0.4 + 0.6 * st.stands) -
        (0.7 * (1 - st.stands) + 0.5 * lifted + (L.k < 1 ? 0.5 * Math.sin(L.k * Math.PI) : 0));
    });
    R.footGlint.position.set(0.3 + up * 0.95, 0.3 + up * 1.4, 0.6);
    R.footGlint.material.opacity = b.mode === "stamp" && b.glint === "violet" ? 0.9 : 0;
    const air = (b.hop || 0) * 1.4;
    R.root.position.y += air;
    // wings: tucked; flare on recoil, the rain call and the dive
    const spread =
      b.mode === "dive"
        ? 1
        : leap
          ? 0.85 + Math.sin(leap.t * 15) * 0.25
          : b.mode === "script"
            ? gold
              ? gold.k < 0.55
                ? 1
                : 0.25
              : 0.5 + Math.sin(t * 9) * 0.12
            : drinks
              ? 0.9 + Math.sin(t * 7) * 0.1
              : b.mode === "recoil" || E?.reel > 0
                ? 0.6 + Math.sin(b.mt * 30) * 0.2
                : b.mode === "rain"
                  ? 0.8
                  : b.mode === "rush"
                    ? 0.55
                    : b.mode === "hunt"
                      ? 0.45
                      : b.mode === "tide" || b.sinkP?.up
                        ? 0.95
                        : D
                          ? (STAND_WINGS[dp] ?? 0.3) + (dp === "reel" || dp === "rears" ? Math.sin(t * 24) * 0.15 : 0)
                          : b.mode === "rise"
                            ? 0.9 + Math.sin(t * 10) * 0.1
                            : b.dead
                              ? 0.7 + Math.sin(t * 6) * 0.3
                              : 0.05;
    // (one wing is thrown between itself and a blow, in turns: the far one, then the near one)
    const near = fend * (st.fendN % 2 ? 0.35 : 1),
      far = fend * (st.fendN % 2 ? 1 : 0.35),
      guard = st.fendDir > 0 ? 1.95 : 0.4;
    R.wingN.rotation.z = sway(
      S.wn,
      -spread * 1.6 * (1 - near) + guard * near - S.lean.v * 0.03,
      fend ? 26 : 12,
      0.5,
      dt,
    );
    R.wingF.rotation.z = sway(
      S.wf,
      -spread * 1.3 * (1 - far) + guard * far - S.lean.v * 0.03,
      fend ? 24 : 10.5,
      0.5,
      dt,
    );
    R.wingN.rotation.x = damp(R.wingN.rotation.x, spread * 0.9, 10, dt);
    R.wingF.rotation.x = damp(R.wingF.rotation.x, -spread * 0.9, 10, dt);
    const F = R.fans,
      shake = st.ruffle;
    F.wn.update(spread, shake, t, dt);
    F.wf.update(spread, shake, t + 0.2, dt);
    F.tail.update(clamp(spread * 0.8 + Math.abs(R.body.rotation.z) * 0.6, 0, 1), shake * 0.7, t, dt);
    // (what hangs from it swings with its stride and its leaning)
    F.breast.update(0.3 + Math.sin(st.walkPh) * 0.4 * st.walk - R.body.rotation.z * 1.2, shake * 0.8, t, dt);
    F.plumes.update(clamp((b.glint ? 0.8 : 0.1) + Math.abs(vx) * 0.05, 0, 1.2), shake, t, dt);
    R.sode.rotation.z = damp(R.sode.rotation.z, -R.body.rotation.z * 0.7 + shake * Math.sin(t * 38) * 0.12, 9, dt);
    // neck and head follow the game's head point (in local, face-relative space)
    const hx = (b.head.x - b.x) * f - st.lunge,
      hy = b.head.y - b.y + (b.mode === "sink" ? (b.sunk || 0) * 9.5 : 0) - (b.mode === "cross" ? air : 0);
    const base = { x: 0.85 + shift - (folded ? 0.6 : 0), y: R.body.position.y + 1.6 + lift * 0.0 };
    const head = { x: hx, y: hy };
    // (the curve of the neck swings after the body)
    const ctrl = {
      x: (base.x + head.x) * 0.5 - 0.9 + Math.sin(t * 1.15 - 0.9) * 0.16 * st.calm + S.lean.v * 0.12,
      y: Math.max(base.y, head.y) + 0.9,
    };
    R.neck.lay(base, ctrl, head);
    R.head.position.set(head.x, head.y, 0.12);
    const aim = b.feast
      ? b.feast.aim || 0
      : b.mode === "jab" && b.aim
        ? Math.atan2(b.aim.y - b.head.y, (b.aim.x - b.head.x) * f)
        : dp
          ? dp === "down"
            ? -0.75
            : dp === "still"
              ? -0.12
              : dp === "wind"
                ? 0.1
                : Math.atan2(G.hero.y + 0.4 - b.head.y, (G.hero.x - b.head.x) * f || 0.01)
          : leap?.aim
            ? Math.atan2(leap.aim.y - b.head.y, (leap.aim.x - b.head.x) * f || 0.01)
            : thrust
              ? Math.atan2(E.aim.y - b.head.y, (E.aim.x - b.head.x) * f || 0.01)
              : drinks
                ? 0.9
                : b.mode === "script" && !gold
                  ? b.mt < LATE.script.dip
                    ? -1.1
                    : -0.45
                  : b.mode === "rain" || b.mode === "hunt" || b.sinkP?.up
                    ? 1.0
                    : folded
                      ? -0.9
                      : b.mode === "volley"
                        ? -0.25
                        : 0;
    R.head.rotation.z = damp(R.head.rotation.z, clamp(aim, -1.2, 1.2), 14, dt);
    // bill opens to spit and to call the rain
    const open = b.feast
      ? b.feast.open || 0
      : b.mode === "volley" && b.glint
        ? 0.35
        : dp === "reel" || dp === "rears" || dp === "snaps"
          ? 0.6
          : (b.mode === "rain" && b.mt < 1) || b.mode === "hunt" || (b.mode === "tide" && b.rising)
            ? 0.45
            : b.mode === "rise" || drinks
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
      const drop = b.hunt ? b.hunt[i] : null;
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
        m.position.set(x, G.def.arena.floor + 0.1, -0.3);
        m.material.opacity = 0.35 + k * 0.6;
      } else if (m.visible) {
        m.scale.x = 1;
        m.position.set(x, G.def.arena.floor + 0.1, -0.3);
        m.material.opacity = 0.35 + Math.sin(t * 20 + i) * 0.08 + clamp(b.mt / 0.9, 0, 1) * 0.5;
      }
    });
  }

  function owlPose(b, G, dt, t, intro) {
    const f = b.face,
      dp = b.mode === "last" ? G.duel?.pose : null;
    R.root.position.set(b.rx ?? b.x, (b.ry ?? b.y) + (1 - intro) * 9, b.mode === "white" ? -0.1 : -0.4);
    R.root.rotation.y = damp(R.root.rotation.y, f > 0 ? 0.25 : -0.25, 8, dt);
    const folded = b.mode === "folded";
    const flying = b.flying || b.state === "intro";
    const beat = flying ? Math.sin(t * 16) : 0;
    const W = b.tempest,
      limp = (W && (W.dazed > 0 || W.drive)) || dp === "down" || dp === "cut", // (it hangs in the clouds, or goes down through them)
      swoops = (W?.kind === "swoop" && W.t > W.at) || dp === "swoop",
      drops = W?.kind === "drop" && W.t > W.at;
    let wl = 0,
      wr = 0;
    if (dp === "still" && !flying) wl = wr = 0.55;
    else if (dp === "reel" || dp === "snaps") wl = wr = 2 + Math.sin(t * 34) * 0.3;
    else if (dp === "rears") wl = wr = 1.5 + Math.sin(t * 20) * 0.6;
    else if (limp) wl = wr = W?.drive || dp === "cut" ? 2.3 : 0.75 + Math.sin(t * 5) * 0.18;
    else if (swoops) wl = wr = 1.55 + Math.sin(t * 30) * 0.1;
    else if (drops) wl = wr = 2.2;
    else if (W && W.t < GREAT.storm.call + GREAT.storm.rise) wl = wr = 1.45 + Math.sin(t * 11) * 0.75;
    else if (flying) wl = wr = 1.2 + beat * 0.8;
    else if (b.mode === "foot" && b.bout?.str) {
      // the wing that is to cut goes up and back, and comes round flat; for the slam both go up
      const s = b.bout,
        up = 0.5 + 2 * clamp(s.t / (s.wind * 0.7), 0, 1),
        hit = s.t >= s.wind,
        rest = 0.45;
      if (s.kind === "v") wl = wr = hit ? 0.1 : up;
      else if (s.wing * f > 0) [wr, wl] = f > 0 ? [hit ? 0.9 : up, rest] : [rest, hit ? 0.9 : up];
      else [wr, wl] = f > 0 ? [hit ? 1.5 : 0.2, up * 0.8] : [up * 0.8, hit ? 1.5 : 0.2];
    } else if (b.mode === "ring")
      // it leads its feathers: a flick of the wings for each that flies
      wl = wr = b.cage ? 0.7 + (b.cage.shots.some((s) => s.hold && s.lit) ? 1 : 0) : clamp(b.mt / 0.45, 0, 1) * 1.7;
    else if (b.mode === "rake") wl = wr = 0.9 + clamp(b.mt / 0.5, 0, 1) * 0.9;
    else if (b.mode === "downed") wl = wr = 1.1 + Math.sin(t * 9) * 0.15;
    else if ((b.mode === "feathers" || b.mode === "hang") && !b.fired) wl = wr = clamp(b.mt / 0.6, 0, 1) * 1.6;
    else if (b.mode === "gale" && b.mt > 0.6) wl = wr = 1.3 + Math.sin(t * 22) * 0.7;
    else if (b.mode === "bolt") wl = wr = 0.6;
    else if (b.dead) wl = wr = 1 + Math.sin(t * 10) * 0.6;
    const foot = b.mode === "foot" && b.bout?.str ? b.bout : null,
      cut = foot && foot.t >= foot.wind,
      quick = cut ? 38 : 16;
    // (a cut goes past its end and comes back; sitting, the wings are shrugged into place now and then)
    const shrug =
      !flying && !wl && !wr ? Math.max(0, Math.sin(t * 0.77) - 0.9) * 2.6 * (1 + 0.3 * Math.sin(t * 26)) : 0;
    // (the wing on Kit's side is thrown up like a shield against a blow it has seen coming)
    const fend = foot ? 0 : fends(b, dt),
      onRight = f * (st.fendDir || 1) > 0,
      shieldL = onRight ? 0 : fend * 1.25,
      shieldR = onRight ? fend * 1.25 : 0,
      pull = fend ? 30 : quick;
    wl = Math.max(wl, shieldL);
    wr = Math.max(wr, shieldR);
    R.wingL.rotation.z = sway(S.wn, -wl - shrug, pull, cut ? 0.6 : 0.62, dt);
    R.wingR.rotation.z = sway(S.wf, wr + shrug, pull, cut ? 0.6 : 0.62, dt);
    // on foot it waddles, one leg after the other, and goes into each blow with all of itself
    const vx = st.lastX === undefined || dt <= 0 ? 0 : ((b.rx ?? b.x) - st.lastX) / dt;
    st.lastX = b.rx ?? b.x;
    st.walk = damp(st.walk || 0, foot && Math.abs(vx) > 0.4 ? 1 : 0, 12, dt);
    st.walkPh = (st.walkPh || 0) + dt * 17;
    R.root.position.y += Math.abs(Math.sin(st.walkPh)) * 0.16 * st.walk;
    // (in the air every beat of its wings lifts it, and it leans into the way it flies)
    if (flying && !limp && !swoops && !drops) R.root.position.y += Math.cos(t * 16) * 0.09;
    const bank = flying && !limp && !swoops ? clamp(-vx * 0.035, -0.4, 0.4) : 0;
    // the feathers open as the wings do, and close up a beat behind them
    R.fans.wl.update(clamp(wl / 1.4, 0, 1.15), st.ruffle, t, dt);
    R.fans.wr.update(clamp(wr / 1.4, 0, 1.15), st.ruffle, t + 0.3, dt);
    for (const e of R.fans.ears)
      e.update(
        folded || limp || b.mode === "downed" ? 1 : b.glint ? -0.3 : Math.max(0, Math.sin(t * 0.9) - 0.93) * 9,
        st.ruffle * 0.6,
        t,
        dt,
      );
    R.body.rotation.z = sway(
      S.lean,
      folded
        ? 1.3 * f
        : limp
          ? (W?.drive ? 1.5 : dp === "cut" ? 0.95 : 0.35 + Math.sin(t * 3.1) * 0.16) * f
          : swoops
            ? -0.75 * f
            : W?.kind === "swoop"
              ? 0.25 * f
              : foot
                ? (cut ? (foot.kind === "v" ? 0 : -0.42) : foot.kind === "v" ? 0 : 0.2) * f +
                  Math.sin(st.walkPh) * 0.1 * st.walk
                : b.mode === "downed"
                  ? 0.8 * f
                  : b.mode === "rake"
                    ? (b.glideP ? -0.75 : 0.25) * f
                    : b.mode === "dive" && b.mt > 0.6 && !b.landed
                      ? -0.5 * f
                      : bank,
      cut ? 17 : 11,
      0.55,
      dt,
    );
    R.body.position.y = 0.15 + (folded ? -0.4 : 0) + (b.landed ? Math.sin(b.mt * 4) * 0.04 : Math.sin(t * 1.8) * 0.05);
    // (drawn up tall for the slam, and flat behind it)
    const sq = foot?.kind === "v" ? (cut ? 0.72 : 1.14) : (b.landed && b.mt < 1.4) || b.mode === "downed" ? 0.85 : 1;
    // a landing drives it down into its feathers, and it comes up again past its height; drawn out long on the way down
    if (b.landed && !st.wasDown && b.mode === "dive") S.sq.v = -5.5;
    st.wasDown = !!b.landed;
    const falls = (b.mode === "dive" && b.mt > 0.75 && !b.landed) || drops ? 0.14 : 0,
      breath = flying ? 0 : Math.sin(t * 1.8) * 0.018;
    const tall = clamp(sway(S.sq, sq + falls, cut ? 26 : 15, 0.45, dt), 0.6, 1.3) + breath;
    R.body.scale.set(1 / Math.sqrt(tall), tall, 1);
    // its head follows Kit, stays level while the body leans, and tips over to one side now and then, as owls do
    const H = G.hero;
    st.tipT = (st.tipT ?? 2) - dt;
    if (st.tipT < 0) {
      st.tip = st.tip ? 0 : Math.random() < 0.5 ? 0.42 : -0.36;
      st.tipT = st.tip ? 0.7 + Math.random() * 0.6 : 1.6 + Math.random() * 2.5;
    }
    const tips = b.glint || flying || foot || folded || limp ? 0 : st.tip || 0;
    R.head.rotation.z =
      b.mode === "dive" && b.mt < 0.75
        ? sway(S.head, Math.sin(t * 40) * 0.12, 30, 0.8, dt)
        : sway(
            S.head,
            clamp((H.y - b.y - 2) * 0.05, -0.3, 0.3) * f + tips - (folded || limp ? 0 : R.body.rotation.z * 0.45),
            15,
            0.5,
            dt,
          );
    for (const e of R.eyes) {
      const dx = H.x - b.x,
        dy = H.y - b.y - 2;
      const d = Math.hypot(dx, dy) || 1;
      e.pupil.position.set((dx / d) * 0.07, (dy / d) * 0.07, 0.005);
      e.iris.scale.setScalar(b.landed || folded || limp ? 0.6 : 1);
      e.iris.material.emissive.copy(OWL_EYE[b.phase === 2 ? 1 : 0]);
      e.iris.material.emissiveIntensity = 0.4 + (b.glint ? 0.9 : 0);
    }
    const g = b.glint === "gold" ? C_GOLD : b.glint === "violet" ? C_VIOLET : null;
    R.glint.material.opacity = damp(R.glint.material.opacity, g ? 0.95 : 0, 25, dt);
    if (g) R.glint.material.color.copy(g);
    R.glint.scale.setScalar(2.4 + Math.sin(t * 28) * 0.35);
    R.feet.position.x = Math.sin(st.walkPh) * 0.08 * st.walk;
    R.feet.position.y =
      (b.mode === "dive" && b.mt > 0.6 && !b.landed) || b.glideP || b.feast || swoops || drops ? -0.3 : 0;
    R.feet.rotation.z = (b.mode === "dive" && !b.landed) || b.glideP || b.feast || swoops || drops ? 0.6 * f : 0;
    // (in its last stand it tumbles and dives as one piece, feet and all)
    if (dp) {
      R.feet.rotation.z = R.body.rotation.z;
      R.feet.position.y = 0;
    }
    marks.forEach((m) => (m.visible = false));
  }

  return {
    update,
    prepare,
    onEvent(e) {
      moments.onEvent(e);
      stand.onEvent(e);
      great.onEvent(e);
    },
    /** Where it looks out of on the page, as [x, y], and how large its eyes are next to Kit's. */
    eyeAt() {
      if (!R) return null;
      const p = (R.eye || R.head).getWorldPosition(new GFX.Vector3());
      return [p.x, p.y, R.eyes ? 3 : 1.6];
    },
    get rig() {
      return R;
    },
  };
}
