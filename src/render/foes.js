// The Hush's creatures as folded ink-paper puppets (the crows and the ice; its fighters are in inkfolk.js), and every shot in
// flight. Gold always means "parry me", violet always means "get out of the way".
import { takenLook } from "./takes.js";
import { landOf } from "./lands.js";
import { unfoldAt, folkAt } from "./unfold.js";
import * as GFX from "../engine/index.js";
import { part, creatureMat, damp, clamp, throwingStar } from "./origami.js";
import { paperMat, glow, ellipsePts, disposeTree } from "./paper.js";
import { floorOf } from "./house.js";
import { DUEL } from "../game/duelist.js";
import { C } from "../game/hero.js";
import { poseFall, whole } from "./falls.js";
import { createTell } from "./tells.js";
import { buildFighter, poseFighter, setHour, stoneOf } from "./inkfolk.js";

const FROST = { l: "#4f6c9e", m: "#36507c", d: "#22355a", ice: "#cfeefc", iceD: "#9fd3ee" };
export const GOLD = "#ffc94d";
export const VIOLET = "#b277ff";
const REFLECTED = new GFX.Color("#fff2b0");
const INK_DROPS = ["#2b2140", "#160f26", "#3a2d57"],
  FROST_DROPS = ["#22355a", "#36507c", "#1a2440"];
const SHOT_KINDS = [
  "gold",
  "violet",
  "counter",
  "feather",
  "featherV",
  "shard",
  "snow",
  "pellet",
  "arrow",
  "arrowV",
  "beat",
  "beatV",
  "quill",
  "bird",
  "crescent",
  "stone",
  "star",
];

const P2 = (...n) => Array.from({ length: n.length / 2 }, (_, i) => [n[i * 2], n[i * 2 + 1]]);
/** A crow of black card with a blue sheen: layered feathers, a fanned tail, and a red cord with a bell at its throat. */
function buildCrow() {
  const mat = creatureMat({ rough: 0.42 });
  const root = new GFX.Group();
  const C = { k: "#17131f", d: "#231d30", m: "#322a45", l: "#46406a", sheen: "#5d6fa0" };
  const body = part(
    [
      // the tail, fanned
      { p: P2(-0.34, 0.06, -0.98, 0.3, -0.86, 0.12), c: C.k, d: 0.03 },
      { p: P2(-0.34, 0.04, -1.04, 0.12, -0.86, -0.02), c: C.d, d: 0.03 },
      { p: P2(-0.34, 0.0, -0.96, -0.08, -0.7, -0.14), c: C.m, d: 0.03 },
      // the belly, the back, and the gloss along it
      { p: P2(-0.5, 0.06, -0.12, -0.18, 0.24, -0.08, 0.36, 0.12, 0.0, 0.1), c: C.d, d: 0.24 },
      { p: P2(-0.5, 0.06, 0.0, 0.1, 0.36, 0.12, 0.26, 0.26, -0.1, 0.27), c: C.m, d: 0.24 },
      { p: P2(-0.3, 0.14, 0.0, 0.14, 0.24, 0.22, -0.06, 0.24), c: C.sheen, d: 0.26 },
      // the feet, drawn up
      { p: P2(-0.12, -0.14, -0.04, -0.15, -0.16, -0.32, -0.22, -0.3), c: "#d9a441", d: 0.06 },
    ],
    mat,
    { py: 0.3 },
  );
  root.add(body);
  const head = part(
    [
      { p: P2(-0.12, -0.14, 0.12, -0.12, 0.2, 0.04, 0.12, 0.17, -0.06, 0.16), c: C.m, d: 0.2 },
      { p: P2(-0.06, 0.16, -0.2, 0.24, -0.12, 0.08, 0.06, 0.12), c: C.l, d: 0.16 },
      { p: P2(0.14, 0.09, 0.3, 0.07, 0.5, -0.06, 0.16, 0.0), c: "#f0c25a", d: 0.1 },
      { p: P2(0.16, 0.0, 0.38, -0.03, 0.14, -0.08), c: "#b57a2a", d: 0.1 },
      // the cord and its bell
      { p: P2(-0.16, -0.08, -0.1, -0.14, 0.13, -0.13, 0.12, -0.07), c: "#c8402f", d: 0.24 },
      { p: ellipsePts(0.04, -0.18, 0.05, 0.05, 7), c: "#f2b33d", d: 0.28 },
    ],
    mat,
    { px: 0.3, py: 0.22, pz: 0.02 },
  );
  body.add(head);
  const eyeM = paperMat("#ffd86b", { emissive: "#ffb21f", emissiveIntensity: 0.4 });
  const eye = new GFX.Mesh(new GFX.CircleGeometry(0.04, 8), eyeM);
  eye.position.set(0.08, 0.05, 0.13);
  head.add(eye);
  // a wing in two rows: long flight feathers with cut tips, and the short ones that cover them
  const wing = (far) => {
    const c = far ? [C.k, "#1d1828", C.d] : [C.d, C.m, C.l];
    const quills = [0, 1, 2, 3, 4].map((i) => {
      const x = 0.14 - i * 0.11,
        len = 0.92 - i * 0.12;
      return { p: P2(x, 0.1, x + 0.1, 0.12, x - 0.16, len, x - 0.24, len - 0.1), c: c[i % 2], d: 0.02 };
    });
    return part(
      [
        ...quills,
        { p: P2(-0.38, 0.06, 0.2, 0.0, 0.1, 0.44, -0.18, 0.38), c: c[1], d: 0.04 },
        { p: P2(-0.1, 0.0, 0.24, 0.0, 0.08, 0.46, 0.0, 0.3), c: c[2], d: 0.05 },
      ],
      mat,
      { px: 0.0, py: 0.14, pz: far ? -0.12 : 0.14 },
    );
  };
  const wn = wing(false),
    wf = wing(true);
  body.add(wn, wf);
  const g = glow(GOLD, 1.8, 0);
  g.position.set(0.2, 0.35, 0.3);
  root.add(g);
  return { root, body, head, wn, wf, eyeM, glow: g, mat };
}

/** A heap of snow on the move: what there is to see of a roller that has dug itself in. */
function buildMound() {
  return part(
    [
      { p: P2(-0.95, -0.02, -0.7, 0.16, -0.3, 0.4, 0.12, 0.46, 0.5, 0.3, 0.95, -0.02), c: "#f4f8ff", d: 0.7 },
      { p: P2(0.95, -0.02, 0.5, 0.3, 0.12, 0.46, 0.2, 0.2, 0.1, -0.02), c: "#cfdcee", d: 0.72 },
      { p: P2(-1.25, -0.02, -1.0, 0.13, -0.72, -0.02), c: "#e2ebf6", d: 0.5, z: 0.12 },
    ],
    creatureMat({ rough: 0.9 }),
  );
}
function heapFor(v, root) {
  v.mound = buildMound();
  v.mound.add((v.lit = glow(VIOLET, 1.9, 0)));
  v.lit.position.set(0, 0.35, 0.5);
  v.mound.visible = false;
  root.add(v.mound);
}
const SNOW_BITS = ["#ffffff", "#e6eef8", "#cdbdf0"];
function poseMound(e, v, R, dt, t, fx) {
  if (!e.dig) {
    if (v.mound) v.mound.visible = false;
    return;
  }
  if (!v.mound) heapFor(v, R.parent);
  const k = e.digT;
  let under = 0,
    heap = 0;
  if (e.dig === "in") {
    // it winds itself into the snow like a screw
    const q = clamp(k / 0.32, 0, 1);
    under = q * q;
    heap = q;
    R.rotation.y = q * 9;
    if (fx && Math.random() < dt * 50)
      fx.scraps(e.x, e.y + 0.1, { n: 2, colors: SNOW_BITS, speed: 4, up: 2, size: 0.11, life: 0.45, grav: 9 });
  } else if (e.dig === "out") {
    const q = clamp(k / 0.42, 0, 1);
    under = Math.max(0, 1 - q * 4);
    heap = Math.max(0, 1 - q * 2.5);
    R.position.y += Math.sin(q * Math.PI) * 0.75;
    R.rotation.z = Math.sin(q * Math.PI) * 0.12 * -(e.face || 1);
  } else {
    under = heap = 1;
    if (fx && e.dig === "run" && Math.random() < dt * 26)
      fx.scraps(e.x - e.face * 0.7, e.y + 0.08, { n: 2, colors: SNOW_BITS, speed: 1.8, up: 1.3, size: 0.1, life: 0.4 });
  }
  R.visible = under < 0.97;
  R.position.y -= under * 1.9;
  const lit = e.dig === "lit" && !e.calm ? 0.35 + 0.65 * clamp(k / 0.5, 0, 1) : 0;
  const m = v.mound;
  m.visible = heap > 0.02;
  m.position.set(e.rx ?? e.x, e.y, 0);
  m.position.x += Math.sin(t * 70) * 0.05 * lit;
  // (it rolls along in waves, and swells before it opens)
  const wave = e.dig === "run" ? Math.sin(t * 19) * 0.12 : 0;
  m.scale.set((e.face || 1) * (1 + wave * 0.5 + lit * 0.12), Math.max(0.02, heap * (1 + wave + lit * 0.4)), 1);
  v.lit.material.opacity = lit * 0.5;
}

const BLACK_DOWN = ["#2b2633", "#4a4256", "#17131f"];
const OVER = (2 * DUEL.overVy) / C.G; // how long a leap over Kit's head takes
const fold = (x) => x * x * (3 - 2 * x);

/** A crow in every mood it has. `look`: where Kit is, seen from it (ahead is positive). */
function poseCrow(e, v, R, dt, t, G, look, fx) {
  if (v.mode !== e.mode) {
    v.was = v.mode;
    v.mode = e.mode;
    v.since = 0;
    // coming out of a dive it throws its wings wide to brake
    if (v.was === "swoop" && e.mode !== "down") v.brake = 0.3;
  }
  v.since += dt;
  v.brake = Math.max(0, (v.brake || 0) - dt);
  const w = t * (e.wild ? 15 : 12.5) + e.id;
  // (the way down is quicker than the way up, and the body rises on it while the head stays where it is)
  let flap = Math.sin(w + Math.sin(w) * 0.45) * 0.9,
    spread = 1,
    tilt = clamp(e.vx * (e.face || 1) * -0.05, -0.35, 0.35),
    lean = clamp(e.vy * 0.03, -0.25, 0.3),
    bob = Math.cos(w) * 0.05,
    nod = clamp(Math.atan2(look.y, Math.abs(look.x) + 0.5) * 0.45, -0.6, 0.4),
    quick = 9,
    squash = 0,
    roll = 0;
  const lit = e.lit || 0;
  switch (e.mode) {
    case "perch": {
      // wings folded; it pecks at something, tips its head, hops, and looks up again
      const beat = (t * 0.55 + e.id * 0.37) % 4;
      flap = 1.95;
      spread = 0.62;
      tilt = 0.22;
      lean = 0;
      bob = -0.02;
      if (beat < 0.5) {
        const k = Math.abs(Math.sin(beat * Math.PI * 4));
        tilt = 0.22 - 0.5 * k;
        nod = -0.75 * k;
      } else if (beat < 1.6) nod = 0.12;
      else if (beat < 2.5) nod = -0.28;
      else if (beat < 2.7) {
        bob = Math.sin(((beat - 2.5) / 0.2) * Math.PI) * 0.16;
        nod = 0.1;
      } else nod = 0.2 + Math.sin(t * 1.3 + e.id) * 0.06;
      // (now and then it settles its feathers)
      if (beat > 3.5 && beat < 3.75) spread = 0.62 + Math.abs(Math.sin(t * 40)) * 0.1;
      break;
    }
    case "aim":
      R.position.x += Math.sin(t * 60) * 0.03 * lit;
      flap = -0.75 + Math.sin(t * 24) * 0.35; // (both wings up and back, and shaking)
      spread = 1 + 0.15 * lit;
      tilt = 0.35 * lit;
      quick = 14;
      break;
    case "swoop":
      // wings folded back, and only their tips shiver
      flap = 1.75 + Math.sin(t * 60) * 0.05;
      spread = 0.72;
      tilt = Math.atan2(e.vy, Math.abs(e.vx));
      lean = nod = bob = 0;
      quick = 26;
      break;
    case "bank":
      // up on one wing
      flap = -0.2;
      spread = 1.2;
      roll = Math.sin(clamp(v.since / 0.34, 0, 1) * Math.PI) * 1.1;
      quick = 16;
      break;
    case "bluff":
      flap = e.pull ? -0.5 + Math.sin(t * 40) * 0.2 : 1.3 + Math.sin(t * 50) * 0.08;
      spread = e.pull ? 1.2 : 0.8;
      tilt = clamp(Math.atan2(e.vy, Math.abs(e.vx)), -0.8, 0.9);
      quick = 20;
      break;
    case "ruffle":
      // every feather on end
      flap = -0.55 + Math.sin(t * 46) * 0.1 * (0.4 + lit);
      spread = 1 + 0.4 * fold(lit);
      tilt = 0.45 * lit;
      R.position.x += Math.sin(t * 55) * 0.035 * lit;
      quick = 14;
      break;
    case "call": {
      // it throws back its head for each caw
      const k = e.cried ? 0 : Math.max(0, 1 - (e.mt - (e.caws - 1) * 0.3) / 0.22);
      tilt = 0.25 + 0.35 * k;
      nod = 0.55 * k;
      squash = -0.12 * k;
      quick = 20;
      break;
    }
    case "stall":
      flap = -0.3 + Math.sin(t * 34) * 0.55;
      spread = 1.2;
      tilt = 0.6 + Math.sin(t * 17) * 0.12;
      nod = -0.4;
      quick = 16;
      break;
    case "down":
      if (!e.landed) {
        // end over end, one wing flung wide
        v.body.rotation.z += dt * 13;
        flap = 0.3 + Math.sin(t * 31) * 0.5;
      } else {
        // on its back foot: it beats the ground with its wings, tries to get up, and falls over again
        const k = e.mt;
        const again = Math.abs(Math.sin(k * 7));
        squash = 0.34 * Math.exp(-k * 9) * Math.cos(k * 30);
        flap = 2.3 + Math.sin(t * 27) * 0.55 * again;
        spread = 0.95;
        tilt = Math.sin(k * 7) * 0.34; // (it rocks from side to side, trying to turn over)
        nod = Math.sin(t * 11) * 0.35;
        bob = 0.06 + again * 0.09;
        quick = 18;
      }
      break;
    case "up":
      flap = Math.sin(t * 38) * 1.15;
      spread = 1.15;
      tilt = 0.5;
      quick = 18;
      break;
  }
  if (v.brake > 0 && e.mode !== "down") {
    flap = -0.35 + Math.sin(t * 40) * 0.12;
    spread = 1.15;
  }
  // a blow it rolls over
  const r = clamp((G.t - (e.rolled ?? -9)) / 0.34, 0, 1);
  if (r < 1) roll = fold(r) * Math.PI * 2;
  if (e.mode !== "down" || e.landed) {
    // (the short way round, after however many turns it has fallen)
    const turn = Math.PI * 2;
    v.body.rotation.z = ((((v.body.rotation.z + Math.PI) % turn) + turn) % turn) - Math.PI;
    v.body.rotation.z = damp(
      v.body.rotation.z,
      tilt + (e.mode === "stalk" || e.mode === "hover" ? lean : 0),
      quick,
      dt,
    );
  }
  // fallen, it lies on its back with its feet in the air, and is the right way up again as soon as it is up
  if (e.mode === "down" && e.landed) roll = Math.PI;
  v.body.rotation.x = r < 1 ? roll : damp(v.body.rotation.x % (Math.PI * 2), roll, 18, dt);
  R.position.y += bob;
  const s = clamp(squash, -0.2, 0.34);
  R.scale.x *= 1 + s * 0.7;
  R.scale.y = 1 - s;
  v.head.rotation.z = damp(v.head.rotation.z, nod - (e.mode === "swoop" ? 0 : v.body.rotation.z * 0.6), 20, dt);
  v.head.position.y = 0.22 - bob * 0.7;
  v.spread = damp(v.spread ?? 1, spread, 18, dt);
  v.flap = e.mode === "stalk" || e.mode === "hover" || e.mode === "up" ? flap : damp(v.flap ?? flap, flap, 30, dt);
  v.wn.scale.y = v.wf.scale.y = v.spread;
  v.wn.rotation.z = -0.4 + v.flap * 0.6;
  v.splay = damp(v.splay || 0, e.mode === "down" && e.landed ? 1 : 0, 16, dt);
  v.wf.rotation.z = -0.4 + v.flap * 0.55 - v.splay * 2.6; // (on its back, one wing lies to each side)
  v.wn.rotation.x = 0.5;
  v.wf.rotation.x = -0.5;
  // the ink washes out of it blow by blow: the paper bird it was shows through
  const worn = e.maxHp ? 1 - e.hp / e.maxHp : 0;
  v.pale = damp(v.pale ?? 0, worn, 5, dt);
  const f = v.mat.emissive;
  f.setRGB(Math.min(1, f.r + v.pale * 0.2), Math.min(1, f.g + v.pale * 0.18), Math.min(1, f.b + v.pale * 0.16));
  // ...and a wild one loses a feather now and then
  if (fx && e.wild && e.mode !== "perch" && Math.random() < dt * 1.6)
    fx.scraps(e.x, e.y + 0.3, {
      n: 1,
      colors: BLACK_DOWN,
      speed: 0.6,
      up: 0.2,
      size: 0.13,
      life: 1.3,
      grav: 1.2,
      flutter: 1.6,
    });
  v.eyeM.emissive.set(e.wild && lit < 0.05 ? "#ff4a3a" : "#ffb21f");
  v.eyeM.emissiveIntensity = (e.wild ? 1.1 : 0.4) + lit * 1.5;
  v.glow.material.opacity = lit * 0.85;
  v.glow.scale.setScalar(1.4 + Math.sin(t * 30) * 0.2);
}

/** The old temple floor a monk keeps, `w` to either side of its middle: worn boards on a beam. */
function buildFloor(w) {
  const facets = [],
    N = Math.round(w / 0.75) * 2,
    b = (2 * w) / N;
  const box = (x0, y0, x1, y1, c, z, d) => facets.push({ p: P2(x0, y0, x1, y0, x1, y1, x0, y1), c, z, d });
  for (let i = 0; i < N; i++) {
    const x = -w + i * b;
    box(x, -0.13, x + b - 0.035, 0.125, ["#a9764c", "#9b6942", "#b28157"][i % 3], -0.42, 3.56);
  }
  box(-w + 0.1, -0.3, w - 0.1, -0.13, "#5d3b2a", -0.45, 3.4);
  return part(facets, creatureMat({ rough: 0.9 }));
}

/** What hangs from a cave's roof and lets go: ice, or in the hot springs' caves stone with a drop at its tip. */
function buildIcicle(frost, style, warm) {
  const mat = creatureMat({ rough: 0.3 });
  const root = new GFX.Group();
  const [light, dark, edge] = warm ? ["#b8aa98", "#8c7e70", "#d9cdbb"] : [FROST.ice, FROST.iceD, "#ffffff"];
  const body = part(
    [
      {
        p: [
          [-0.26, 1.2],
          [0.0, 1.2],
          [0.0, 0.0],
        ],
        c: light,
      },
      {
        p: [
          [0.0, 1.2],
          [0.26, 1.2],
          [0.0, 0.0],
        ],
        c: dark,
      },
      {
        p: [
          [-0.14, 1.2],
          [0.0, 1.2],
          [-0.04, 0.5],
        ],
        c: edge,
      },
    ],
    mat,
    { depth: 0.3 },
  );
  root.add(body);
  mat.emissive = new GFX.Color(warm ? "#a8683c" : "#3d8fc4");
  mat.emissiveIntensity = 0.18;
  return { root, body, mat };
}

const FIGHTERS = [
  "footman",
  "shield",
  "archer",
  "archerV",
  "shinobi",
  "roller",
  "blade",
  "lancer",
  "master",
  "still",
  "shade",
  "oni",
];
const BUILD = {
  warden: (frost, style) => (style === "monk" ? buildFighter(style, frost) : buildFighter("knight", frost, style)),
  crow: buildCrow,
  icicle: buildIcicle,
};
for (const kind of FIGHTERS) BUILD[kind] = (frost) => buildFighter(kind, frost);

// ---------- shots ----------
function buildShot(kind) {
  const g = new GFX.Group();
  let core,
    wings = null;
  if (kind === "feather" || kind === "featherV") {
    // (the violet one is darker and barbed: it has to be told from the gold ones at a glance)
    const violet = kind === "featherV";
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
        { p: shape, c: violet ? "#b79aff" : "#fdf7e6" },
        {
          p: [
            [-0.42, 0],
            [0.42, 0],
            [0.25, -0.07],
            [-0.2, -0.08],
          ],
          c: violet ? "#5a2fb0" : "#f0d48a",
        },
        ...(violet
          ? [
              {
                p: [
                  [-0.5, 0.2],
                  [-0.12, 0.07],
                  [0.1, 0.07],
                ],
                c: "#3b1f7a",
              },
              {
                p: [
                  [-0.5, -0.2],
                  [0.1, -0.07],
                  [-0.12, -0.07],
                ],
                c: "#3b1f7a",
              },
            ]
          : []),
        {
          p: [
            [-0.46, -0.01],
            [0.3, -0.01],
            [0.3, 0.01],
            [-0.46, 0.01],
          ],
          c: violet ? "#e6d4ff" : "#b88a2c",
        },
      ],
      creatureMat({ emissive: violet ? "#3a1a7a" : "#5a4210" }),
      { depth: 0.02 },
    );
  } else if (kind === "quill") {
    // a crow's: black, with the gold running along its shaft
    core = part(
      [
        { p: P2(-0.5, 0, -0.3, 0.13, 0.22, 0.09, 0.5, 0, 0.22, -0.03, -0.26, -0.04), c: "#2c2539" },
        { p: P2(-0.5, 0, -0.26, -0.04, 0.22, -0.03, 0.5, 0, 0.16, -0.1, -0.22, -0.12), c: "#17131f" },
        { p: P2(-0.66, -0.02, 0.44, -0.015, 0.44, 0.015, -0.66, 0.02), c: "#ffc94d", z: 0.02 },
      ],
      creatureMat({ emissive: "#4a340c" }),
      { depth: 0.025 },
    );
  } else if (kind === "bird") {
    // one of the flock: a crow in three folds
    const mat = creatureMat({ emissive: "#1a1208" });
    core = part(
      [
        { p: P2(-0.62, 0.1, -0.2, -0.1, 0.24, -0.06, 0.34, 0.08, -0.1, 0.12), c: "#231d30" },
        { p: P2(0.2, -0.06, 0.42, -0.02, 0.46, 0.1, 0.3, 0.16, 0.18, 0.08), c: "#322a45" },
        { p: P2(0.44, 0.09, 0.66, 0.0, 0.42, 0.0), c: "#f0c25a" },
      ],
      mat,
      { depth: 0.08 },
    );
    const wing = (c, pz) =>
      part([{ p: P2(0.16, 0.04, -0.2, 0.04, -0.46, 0.62, -0.1, 0.44, 0.02, 0.5), c }], mat, { depth: 0.02, pz });
    wings = [wing("#46406a", 0.08), wing("#17131f", -0.08)];
    core.add(...wings);
    core.scale.setScalar(1.15);
  } else if (kind === "counter") {
    // the gold ring, thrown: one stroke of the brush round, thick where it began and dry where it ends
    const band = (r0, r1, thin) => {
      const pts = [];
      for (let i = 0; i <= 18; i++) pts.push([Math.cos(i * 0.33) * r1, Math.sin(i * 0.33) * r1]);
      for (let i = 18; i >= 0; i--) {
        const r = r0 + (r1 - r0) * (i / 18) * thin;
        pts.push([Math.cos(i * 0.33) * r, Math.sin(i * 0.33) * r]);
      }
      return pts;
    };
    core = part(
      [
        { p: band(0.27, 0.46, 0.8), c: "#f2b63c" },
        { p: band(0.38, 0.45, 0.4), c: "#fff0b8", z: 0.02 },
      ],
      creatureMat({ emissive: "#b8700f" }),
      { depth: 0.03 },
    );
    core.scale.setScalar(1.25);
  } else if (kind === "crescent") {
    // the draw that flies: one thin new moon of light, gold with a white edge
    const moon = (r0, r1, tip) => {
      const pts = [];
      for (let i = 0; i <= 10; i++)
        pts.push([Math.cos((i / 5 - 1) * tip) * r1 - 0.4, Math.sin((i / 5 - 1) * tip) * 0.72]);
      for (let i = 10; i >= 0; i--)
        pts.push([Math.cos((i / 5 - 1) * tip) * r0 - 0.4, Math.sin((i / 5 - 1) * tip) * 0.715]);
      return pts;
    };
    core = part(
      [
        { p: moon(0.42, 0.74, 1.35), c: "#e8a92e" },
        { p: moon(0.62, 0.75, 1.35), c: "#fff6d6", z: 0.03 },
      ],
      creatureMat({ emissive: "#c07a10" }),
      { depth: 0.04 },
    );
  } else if (kind === "stone") {
    core = stoneOf();
  } else if (kind === "star") {
    core = part(throwingStar(0.34), creatureMat({ emissive: "#5a3a08", rough: 0.4 }), { depth: 0.04 });
  } else if (kind === "wave") {
    // the violet ink off Kit's tail: a tall crescent, bent forward, pale along its edge
    const arc = (r0, r1, k) => {
      const pts = [];
      for (let i = 0; i <= 12; i++)
        pts.push([Math.cos((i / 6 - 1) * 1.25) * r1 - 0.6, Math.sin((i / 6 - 1) * 1.25) * r1]);
      for (let i = 12; i >= 0; i--)
        pts.push([Math.cos((i / 6 - 1) * 1.25) * r0 - 0.6 - k, Math.sin((i / 6 - 1) * 1.25) * r1 * 0.99]);
      return pts;
    };
    core = part(
      [
        { p: arc(0.5, 1.05, 0), c: "#6a35c9" },
        { p: arc(0.86, 1.06, 0), c: "#e6d4ff" },
      ],
      creatureMat({ emissive: "#5a28b0" }),
      { depth: 0.05 },
    );
  } else if (kind === "beat" || kind === "beatV") {
    // a drum beat rolls out as a bow of light: a tall one to parry, a low one to jump
    const [w, h, c, c2] = kind === "beat" ? [0.3, 0.62, "#ffd25e", "#fff3c4"] : [0.34, 0.34, "#7a3cff", "#d9c0ff"];
    const bow = (k, a) => [
      [-w * a, h * k],
      [w * 0.55, h * 0.55 * k],
      [w, 0],
      [w * 0.55, -h * 0.55 * k],
      [-w * a, -h * k],
      [w * 0.15, -h * 0.4 * k],
      [w * 0.45, 0],
      [w * 0.15, h * 0.4 * k],
    ];
    core = part(
      [
        { p: bow(1, 1), c },
        { p: bow(0.7, 0.3), c: c2, z: 0.03 },
      ],
      creatureMat({ emissive: kind === "beat" ? "#c07a10" : "#5a28b0" }),
      { depth: 0.05 },
    );
  } else if (kind === "shard") {
    core = new GFX.Mesh(
      new GFX.OctahedronGeometry(0.22, 0),
      paperMat("#dff6ff", { emissive: "#ffd36a", emissiveIntensity: 0.45, rough: 0.3, flat: true }),
    );
    core.scale.set(2.0, 0.6, 0.6);
  } else if (kind === "arrow" || kind === "arrowV") {
    const c = kind === "arrow" ? "#ffd25e" : "#9c6af0";
    core = part(
      [
        {
          p: [
            [-0.6, -0.025],
            [0.35, -0.025],
            [0.35, 0.025],
            [-0.6, 0.025],
          ],
          c: "#4a3324",
        },
        {
          p: [
            [0.3, -0.13],
            [0.68, 0],
            [0.3, 0.13],
            [0.38, 0],
          ],
          c,
        },
        {
          p: [
            [-0.62, 0],
            [-0.78, 0.14],
            [-0.42, 0.03],
          ],
          c: "#f4e9d2",
        },
        {
          p: [
            [-0.62, 0],
            [-0.78, -0.14],
            [-0.42, -0.03],
          ],
          c: "#d9c7a2",
        },
      ],
      creatureMat({ emissive: kind === "arrow" ? "#8a5410" : "#4a1f99" }),
      { depth: 0.05 },
    );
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
    // a drop of ink on its way: round and heavy in front, drawn out into licks behind, in a dark rim that keeps it apart from
    // the pond's fireflies and from the snow
    const gold = kind === "gold",
      [body, light, dark, rim] = gold
        ? ["#ffd23f", "#fff7d6", "#eda51f", "#2b2140"]
        : ["#7a3cff", "#dcc6ff", "#4a1fa8", "#1c1036"];
    const drop = (r, tail, cut) => {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12 - 0.5) * Math.PI * 1.25;
        pts.push([Math.cos(a) * r + 0.04, Math.sin(a) * r]);
      }
      // (three licks, the middle one longest)
      return [...pts, [-tail * 0.62, r * 0.62], [-tail * 0.42, r * 0.26], [-tail, 0.02], [-tail * 0.42, -r * 0.24], [-tail * cut, -r * 0.66]]; // prettier-ignore
    };
    core = part(
      [
        { p: drop(0.4, 0.98, 0.74), c: rim, z: -0.09, d: 0.05 },
        { p: drop(0.3, 0.78, 0.6), c: body, d: 0.14 },
        { p: P2(0.34, 0, 0.12, -0.28, -0.14, -0.24, -0.5, -0.02, -0.05, -0.04), c: dark, z: 0.012, d: 0.14 },
        { p: ellipsePts(0.09, 0.08, 0.13, 0.1, 8), c: light, z: 0.03, d: 0.14 },
      ],
      creatureMat({ rough: 0.35, emissive: gold ? "#7d5c06" : "#4a1fb0" }),
    );
  }
  g.add(core);
  const col =
    kind === "violet" ||
    kind === "wave" ||
    kind === "arrowV" ||
    kind === "featherV" ||
    kind === "beatV" ||
    kind === "snow" ||
    kind === "pellet"
      ? VIOLET
      : GOLD;
  const halo = glow(col, kind === "pellet" ? 0.9 : 1.5, kind === "counter" ? 0.95 : 0.75);
  g.add(halo);
  const trail = [];
  for (let i = 0; i < 4; i++) {
    const s = glow(col, 0.7 - i * 0.12, 0.45 - i * 0.09);
    trail.push(s);
  }
  return { g, core, wings, halo, trail, kind, col: new GFX.Color(col), tint: null };
}

export function createFoesView(stage, fx = null) {
  const root = new GFX.Group();
  stage.scene.add(root);
  let views = [],
    bound = null;
  const heard = { weapon: null }; // what play.js wants to be told of, for its sound: (x, whether it was a blade, whose)
  const shotPool = {}; // kind -> []
  const live = new Map(); // shot -> view
  // a few shots of every kind are built up front (hidden), so none has to be folded in the middle of a fight
  for (const k of SHOT_KINDS) {
    shotPool[k] = [];
    for (let i = 0; i < 4; i++) {
      const sv = buildShot(k);
      sv.g.visible = false;
      root.add(sv.g);
      sv.trail.forEach((p) => ((p.visible = false), root.add(p)));
      shotPool[k].push(sv);
    }
  }
  const shotKind = (s) =>
    s.bird
      ? "bird"
      : s.feather
        ? s.kind === "violet"
          ? "featherV"
          : s.src?.kind === "crow"
            ? "quill"
            : "feather"
        : s.wave
          ? "wave"
          : s.beat
            ? s.kind === "violet"
              ? "beatV"
              : "beat"
            : s.arrow
              ? s.kind === "violet"
                ? "arrowV"
                : "arrow"
              : s.crescent
                ? "crescent"
                : s.stone
                  ? "stone"
                  : s.star
                    ? "star"
                    : s.shard
                      ? "shard"
                      : s.roll || s.ball
                        ? "snow"
                        : s.pellet
                          ? "pellet"
                          : s.kind;

  let warm = false; // (a page of hot springs: see lands.js)
  function bind(G) {
    if (bound === G.foes) return;
    warm = !!landOf(G.def.id, G.def.theme === "snow").warm;
    // the same creatures come back after a respawn: reuse the puppets by index
    G.foes.forEach((e, i) => {
      if (!views[i] || views[i].kind !== e.kind || views[i].style !== (e.first || null)) {
        if (views[i]) drop(views[i]);
        views[i] = {
          ...BUILD[e.kind](G.def.chapter > 1, e.first, warm),
          kind: e.kind,
          style: e.first || null,
          grow: 1,
        };
        root.add(views[i].root);
        if (e.kind !== "icicle") views[i].tell = createTell(root);
        if (e.kind === "roller") heapFor(views[i], root);
        if (e.first === "monk") {
          const own = floorOf(e);
          views[i].floor = buildFloor((own.hi - own.lo) / 2 + 0.3);
          views[i].floor.position.set((own.hi + own.lo) / 2, e.home.y, 0);
          root.add(views[i].floor);
        }
      }
      whole(views[i]); // (what it lost in a fall is back in its hands)
      views[i].root.visible = true;
      // (a new life starts its clock again: nothing this one has felt so far counts)
      views[i].hitAt = views[i].fendAt = undefined;
    });
    for (let i = G.foes.length; i < views.length; i++) drop(views[i]);
    views.length = G.foes.length;
    bound = G.foes;
  }
  // a puppet no page needs any more: off the stage, and its own geometry and materials freed
  function drop(v) {
    v.tell?.drop();
    whole(v);
    for (const g of [v.root, v.floor, v.mound]) {
      if (!g) continue;
      root.remove(g);
      disposeTree(g);
    }
  }

  // the last of a creature runs into the page
  function spill(e, v, x) {
    if (v.spilt) return;
    v.spilt = true;
    if (fx && Math.abs(e.x - stage.view.x) < stage.halfW() + 2)
      fx.scraps(x, e.y + 0.08, {
        n: 4,
        colors: e.kind === "shield" || e.kind === "roller" || e.kind === "icicle" ? FROST_DROPS : INK_DROPS,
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

  /**
   * The last word was had about this one: it stands there for a moment as if nothing had happened, and then it goes up like
   * ink off a hot stone, from the head down, in long wisps and loose flakes.
   */
  function evaporate(e, v, R, x, y, dt, age) {
    const k = clamp((age - 0.1) / 0.85, 0, 1),
      q = k * k * (3 - 2 * k);
    R.visible = k < 1;
    if (k >= 1) return;
    const side = Math.sign(R.scale.x) || 1;
    // (it is drawn out into a thread, swaying as it thins, and lifts off the page)
    R.scale.set(side * Math.max(0.02, (1 - q) ** 1.3 * (1 + 0.16 * Math.sin(age * 34) * k)), 1 + 0.75 * q, 1);
    R.position.set(x + Math.sin(age * 11) * 0.12 * q, y + 1.5 * q * q, 0);
    R.rotation.z = Math.sin(age * 9) * 0.07 * q;
    v.mat.emissive.setRGB(0, 0, 0);
    if (!fx || Math.abs(x - stage.view.x) > stage.halfW() + 2) return;
    // (`flakes`, not `smoke`: that is what a shade is made of, and the puppet may be needed again after a fall)
    v.flakes = (v.flakes || 0) + dt * (k < 0.75 ? 85 : 25);
    while (v.flakes > 1) {
      v.flakes -= 1;
      const up = Math.random();
      fx.scraps(x + (Math.random() - 0.5) * e.w * (1.1 - q), y + 1.5 * q * q + up * e.h * (1 + 0.6 * q), {
        n: 1,
        colors: INK_DROPS,
        speed: 0.9,
        up: 1.6 + 1.6 * up,
        size: 0.07 + 0.12 * Math.random(),
        life: 0.9 + 0.5 * Math.random(),
        grav: -3.2, // (it rises)
        drag: 1.1,
        flutter: 1.6,
        long: 0.5,
      });
    }
  }

  /** `real`: how long the frame was, while the page itself stands still for a last word or somebody's end. */
  function update(G, held, t, real = held) {
    const T = G.take?.begun ? G.take : null;
    setHour(landOf(G.def?.id, G.def?.theme === "snow").snowy ? "cold" : G.def?.dusk ? "night" : "");
    bind(G);
    const hx = G.hero.x,
      hy = G.hero.y + 0.6;
    const hw = stage.halfW() + 4;
    G.foes.forEach((e, i) => {
      const v = views[i];
      const R = v.root;
      const dt = T?.e === e ? real : held;
      if (v.floor)
        v.floor.visible = unfoldAt(v.floor.position.x) >= 0.9 && Math.abs(v.floor.position.x - stage.view.x) < hw + 5;
      // (as the page opens, each pops up last of all, once its ground and all that stands on it are there)
      const up = folkAt(e.x);
      if (Math.abs(e.x - stage.view.x) > hw || up <= 0) {
        R.visible = false;
        if (v.tell) v.tell.g.visible = false;
        return;
      }
      const ex = e.rx ?? e.x,
        ey = e.ry ?? e.y;
      // dying: a white blink as the blow lands, a squash, then the ink sinks into the page and spreads flat
      if (e.dead) {
        if (v.tell) v.tell.g.visible = false;
        if (v.mound) v.mound.visible = false;
        const fighter = !!v.torso;
        if (e.sunk) return void (R.visible = false); // (nothing of it is left, nor of what it held)
        if (e.worded) return evaporate(e, v, R, ex, ey, dt, G.t - e.deadT);
        if (fighter) {
          poseFall(e, v, R, {
            x: ex,
            y: ey,
            age: G.t - e.deadT,
            dt,
            L: G.L,
            root,
            fx,
            pose: () => poseFighter(e, v, R, dt, t, { x: 1, y: 0 }, fx),
            spill: (x) => spill(e, v, x),
            landed: (x, blade) => heard.weapon?.(x, blade, e),
            near: Math.abs(ex - stage.view.x) < stage.halfW() + 2,
          });
          return;
        }
        const k = clamp((G.t - e.deadT) / 0.45, 0, 1);
        R.visible = k < 1;
        const pop = k < 0.25 ? Math.sin((k / 0.25) * Math.PI) : 0; // a quick swell before it gives way
        const sink = clamp((k - 0.2) / 0.8, 0, 1);
        const sy = Math.max(0.01, (1 + pop * 0.25) * (1 - sink * sink * (3 - 2 * sink)));
        R.scale.set((1 + pop * 0.1 + sink * 0.9) * (Math.sign(R.scale.x) || 1), sy, 1);
        R.position.set(ex, ey - sink * 0.25, 0);
        const w = k < 0.13 ? 0.6 : 0;
        v.mat.emissive.setRGB(w, w, w);
        if (k >= 0.5) spill(e, v, e.x);
        return;
      }
      v.spilt = false;
      if (v.fallen) whole(v);
      R.rotation.z = 0;
      R.visible = true;
      // turning round: the paper puppet flips like a card (mirrored, so its face and eyes stay towards the player).
      // This also brings a creature that sank away as ink back whole after the hero respawns (puppets are reused).
      v.turn = damp(v.turn ?? (e.face > 0 ? 0 : Math.PI), e.face > 0 ? 0 : Math.PI, 14, dt);
      const cx = Math.cos(v.turn);
      R.scale.set(Math.sign(cx || 1) * Math.max(0.04, Math.abs(cx)), 1, 1);
      R.rotation.y = 0;
      const flash = clamp(1 - (G.t - e.flash) / 0.12, 0, 1);
      v.mat.emissive.setRGB(flash, flash * 0.95, flash * 0.85);
      const lookX = (hx - e.x) * (e.face || 1),
        lookY = hy - (e.y + e.h * 0.6);
      R.position.set(ex, ey, 0);
      switch (e.kind) {
        case "warden":
        case "footman":
        case "shield":
        case "archer":
        case "archerV":
        case "shinobi":
        case "roller":
        case "blade":
        case "lancer":
        case "master":
        case "still":
        case "shade":
        case "oni":
          poseFighter(e, v, R, dt, t, { x: lookX, y: lookY }, fx);
          if (e.mode === "over") {
            // head over heels, about its own middle
            v.bar.visible = false;
            const k = clamp(e.mt / OVER, 0, 1),
              a = -(e.overDir || 1) * fold(k) * Math.PI * 2,
              mid = e.h * 0.55;
            R.rotation.z = a;
            R.position.x += Math.sin(a) * mid;
            R.position.y += mid - Math.cos(a) * mid;
          }
          if (G.fall || T || e.mode === "bare") v.bar.visible = false;
          if (G.word || T)
            v.tell.g.visible = false; // (nothing but the sign Kit is painting is to be read then)
          else v.tell.show(e, e.dig ? (e.rx ?? e.x) : ex, e.dig ? ey + 1.1 : ey + v.bar.position.y + 0.72, dt);
          if (e.kind === "roller") poseMound(e, v, R, dt, t, fx);
          if (T?.e === e) takenLook(T, e, v, R, ex, ey);
          break;
        case "crow": {
          poseCrow(e, v, R, dt, t, G, { x: lookX, y: lookY }, fx);
          if (G.word || T) v.tell.g.visible = false;
          else v.tell.show(e, ex, ey + 1.35, dt, 0.8);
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
            if (e.mode === "stuck") {
              // it stands in the ground by its point, humming until it is still
              R.position.y = ey - 0.22;
              R.rotation.z =
                Math.sin(e.mt * 55) * 0.13 * Math.exp(-e.mt * 6) + (e.mt > 1.35 ? Math.sin(t * 70) * 0.03 : 0);
            }
            if (e.mode === "shake") {
              R.position.x += Math.sin(t * 80) * 0.05;
              // a shaking icicle sheds a little frost from where it hangs
              if (fx && Math.random() < dt * 14)
                fx.scraps(e.x + (Math.random() - 0.5) * 0.4, e.y + (e.h || 1.2), {
                  n: 2,
                  colors: warm ? ["#d9cdbb", "#8c7e70"] : ["#ffffff", "#dfe7f2"],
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
      }
      if (up !== 1) R.scale.y *= up;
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
      const reflected = s.owner === "hero" && !s.wave;
      if (
        sv.kind.startsWith("feather") ||
        sv.kind === "quill" ||
        sv.kind === "shard" ||
        sv.kind === "wave" ||
        sv.kind === "crescent" ||
        sv.kind.startsWith("arrow") ||
        sv.kind.startsWith("beat") ||
        sv.kind === "counter" ||
        sv.kind === "gold" ||
        sv.kind === "violet"
      )
        // (a feather hanging in the air already points where it will go)
        sv.g.rotation.z = s.hold ? Math.atan2(hy - sy, hx - sx) : Math.atan2(s.vy, s.vx);
      if (sv.kind === "bird") {
        // (it flies upright, whichever way it is going)
        const dir = (s.hold ? hx - sx : s.vx) < 0 ? -1 : 1;
        sv.g.scale.x = dir;
        sv.g.rotation.z = s.hold ? 0 : Math.atan2(s.vy, Math.abs(s.vx)) * dir;
        if (s.hold) sv.g.position.y += Math.sin(t * 5 + s.n * 1.4) * 0.12;
        const f = Math.sin(t * (s.hold ? 17 : 26) + s.n * 2);
        sv.wings[0].rotation.set(0.5, 0, -0.2 + f * 0.8);
        sv.wings[1].rotation.set(-0.5, 0, -0.2 + f * 0.7);
      } else if (sv.kind === "quill") {
        // held up, it trembles; let go, it spins about its own shaft
        sv.core.rotation.set(s.hold ? 0 : t * 11, 0, s.hold ? Math.sin(t * 50 + s.born) * 0.05 : 0);
      } else if (sv.kind === "counter")
        sv.core.rotation.z = -t * 20; // the ring rolls as it flies
      else if (sv.kind.startsWith("arrow")) sv.core.rotation.x = t * 9;
      else if (sv.kind.startsWith("beat")) sv.core.scale.setScalar(1 + Math.sin((G.t - s.born) * 22) * 0.12);
      else if (sv.kind === "crescent") sv.core.scale.setScalar(Math.min(1.15, 0.4 + (G.t - s.born) * 6));
      else if (sv.kind === "star") sv.core.rotation.z = -Math.sign(s.vx) * (G.t - s.born) * 24;
      else if (sv.kind === "stone") sv.core.rotation.z = -Math.sign(s.vx) * (G.t - s.born) * 9;
      else if (sv.kind === "wave") sv.core.scale.setScalar(Math.min(1, 0.5 + (G.t - s.born) * 5));
      else if (sv.kind === "snow") sv.core.rotation.z = s.spin || 0;
      else if (sv.kind === "pellet") sv.core.rotation.set(t * 5, t * 7, 0);
      else {
        // a drop wobbles as it flies, and its licks flicker behind it
        const w = t * 16 + s.born * 7;
        sv.core.rotation.set(Math.sin(w * 0.6) * 0.5, 0, 0);
        sv.core.scale.set(1 + Math.sin(w) * 0.09, 1 - Math.sin(w) * 0.07, 1);
      }
      const pulse = 1 + Math.sin(t * 18 + s.born * 7) * 0.12;
      sv.halo.scale.setScalar(
        (sv.kind === "counter" ? 3.2 : reflected ? 2.4 : sv.kind === "pellet" ? 0.9 : s.hold && s.lit ? 2.9 : 1.5) *
          pulse,
      );
      // (what a crow sends out only burns gold as its own turn comes)
      if (sv.kind === "bird" || sv.kind === "quill")
        sv.halo.material.opacity = 0.75 * (s.hold ? clamp(1 - (s.hold - G.t - 0.05) / 0.32, 0.12, 1) : 1);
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
  // `prepare`: fold a page's creatures before it is played (each was sent to the graphics card as Kit first met it)
  /** Where `e` looks out of on the page, as [x, y]. */
  function eyeAt(e) {
    const v = views[bound?.indexOf(e)],
      from = v?.slits || v?.head;
    if (!from) return null;
    const p = from.getWorldPosition(new GFX.Vector3());
    return [p.x, p.y];
  }
  return { root, update, prepare: bind, heard, eyeAt };
}
