// The hero as a folded paper puppet: a Fox built from origami facets on hinged parts, every pose animated from the game
// state (run cycles, jumps, attacks, glide, the gathered leap, the ring, the slip flat into the page, hurt). What its
// tail paints on it in the middle of a move, wings and all, is heroInk.js.
import * as GFX from "../engine/index.js";
import { part, creatureMat, damp, clamp } from "./origami.js";
import { paperMat, glow } from "./paper.js";
import { C } from "../game/hero.js";
import { CHARM } from "../game/charms.js";
import { cellAt } from "../game/world.js";
import { against } from "../game/wind.js";
import { makeDizzy } from "./bosses.js";
import { INK, LIGHT, createHeroInk, dipIn } from "./heroInk.js";
import { INKS, TURNS } from "../inks.js";
import { createHeroPose } from "./heroPose.js";
import { createIdle, REST } from "./idle.js";
import { createLastFalls } from "./lastFalls.js";
import { createTakes, takeLean } from "./takes.js";
import { CHARM_LOOK, charmPieces } from "../charmArt.js";
import { SHU, SHU_D, SUMI, KIN } from "./motifs.js";

const TAU = Math.PI * 2;
// where on the puppet its ink starts: the shoulder, between the ears, the hind leg
const INK_AT = {
  sx: -0.02,
  sy: 0.64,
  ex: -0.02,
  ey: 1.0,
  lx: -0.14,
  ly: 0.34,
  tx: -0.6,
  ty: 0.7,
  ta: 2.2,
  side: 1,
  caught: 0,
};
const PLAIN = {
  wet: ["#1f3074", "#3a5cb0"], // the tip of the tail, dipped in its ink
  l: "#f39a4a",
  m: "#de7430",
  d: "#b65622",
  cream: "#fff1dc",
  creamD: "#ecd7bb",
  ink: "#2b1b16",
  ear: "#6b2f22",
};
// Kit's look after freeing the Heron (10.1): deeper ember fur and the lantern-keeper's teal scarf.
const SCARF = { scarf: "#3fb4a8", scarfD: "#2a857f", scarfL: "#7fd8cc" };
const LOOKS = {
  plain: PLAIN,
  lantern: {
    ...PLAIN,
    l: "#ec7a3c",
    m: "#c9532b",
    d: "#93361d",
    cream: "#fff6e4",
    creamD: "#efd9b8",
    ear: "#4a1f18",
    ...SCARF,
  },
};
let PAL = PLAIN;
// on a festival night: which of the inks is next (-1: it is always the same one)
let turning = -1;
/** What the tail paints with a colour of its own. */
const STROKES_OF = new Set(["slash", "drawCut", "dash", "dive", "stompStart", "wings", "bigJump"]);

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
 * The headband: facets for the head (so they cost no draw of their own), from its back (x0, y0) to the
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
/** A gourd of ink at the hip, corked, on a red cord: what the tail is dipped in. Facets for the body. */
const gourd = (x, y) => {
  const round = (cy, r, c) => ({
    p: Array.from({ length: 9 }, (_, i) => [x + Math.cos((i / 9) * TAU) * r, y + cy + Math.sin((i / 9) * TAU) * r]),
    c,
    z: 0.09,
  });
  return [
    round(-0.12, 0.085, SUMI),
    round(-0.015, 0.055, SUMI),
    { p: [[x - 0.06, y - 0.12], [x - 0.03, y - 0.17], [x - 0.02, y - 0.09]], c: "#5a6aa0", z: 0.094 }, // prettier-ignore
    { p: [[x - 0.055, y - 0.062], [x + 0.055, y - 0.052], [x + 0.055, y - 0.075], [x - 0.055, y - 0.085]], c: SHU, z: 0.095 }, // prettier-ignore
    { p: [[x - 0.022, y + 0.03], [x + 0.022, y + 0.03], [x + 0.018, y + 0.075], [x - 0.018, y + 0.075]], c: KIN, z: 0.094 }, // prettier-ignore
  ];
};
// ---------- Fox: a small upright fox with a big plume tail ----------
function buildFox(mat) {
  const P = PAL;
  const root = new GFX.Group();
  const legs = [];
  // (each in two pieces, so a paw folds up under Kit as it swings and gives as it lands)
  const leg = (x, z, far) => {
    const hip = part(
      [
        {
          p: [
            [-0.065, 0.02],
            [0.065, 0.02],
            [0.045, -0.17],
            [-0.045, -0.17],
          ],
          c: far ? P.d : P.m,
        },
      ],
      mat,
      { px: x, py: 0.3, pz: z },
    );
    hip.knee = part(
      [
        {
          p: [
            [-0.045, 0.025],
            [0.045, 0.025],
            [0.045, -0.1],
            [-0.045, -0.1],
          ],
          c: far ? P.d : P.m,
        },
        {
          p: [
            [-0.052, -0.06],
            [0.06, -0.06],
            [0.085, -0.155],
            [-0.055, -0.155],
          ],
          c: P.ink,
        },
      ],
      mat,
      { py: -0.145, pz: -0.002 },
    );
    hip.add(hip.knee);
    return hip;
  };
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
      ...gourd(0.02, 0.1),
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
    ],
    mat,
    { px: -0.2, py: 0.12, pz: -0.05 },
  );
  body.add(tail);
  // its pale tip hangs on a hinge of its own and follows late, the way a real brush of a tail does
  const tip = part(
    [
      {
        p: [
          [0.05, -0.2],
          [-0.22, 0.16],
          [-0.04, 0.09],
        ],
        c: P.cream,
      },
      {
        p: [
          [-0.04, 0.09],
          [-0.22, 0.16],
          [0, 0.26],
        ],
        c: P.creamD,
      },
    ],
    mat,
    { px: -0.4, py: 0.22, pz: 0.003 },
  );
  tail.add(tip);
  // the tail is Kit's brush: its tip is wet with ink once there is something to paint, and pales as the ink is used up
  const brush = part(
    [
      {
        p: [
          [-0.02, -0.02],
          [-0.27, 0.05],
          [-0.12, 0.13],
        ],
        c: P.wet[1],
      },
      {
        p: [
          [-0.27, 0.05],
          [-0.02, -0.02],
          [0.03, 0.07],
          [-0.1, 0.17],
          [-0.21, 0.12],
        ],
        c: P.wet[0],
      },
    ],
    mat,
    { px: 0.04, py: 0.1, pz: 0.009 },
  );
  tip.add(brush);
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
  // the lower jaw, behind the muzzle until it opens: the dark of the mouth comes down with it, and a tongue
  const jaw = part(
    [
      { p: [[0, 0.01], [0.12, 0.15], [0.225, 0.115]], c: "#6b2430" },
      { p: [[0.03, 0.02], [0.17, 0.105], [0.185, 0.15], [0.05, 0.06]], c: "#e88a8a" },
      { p: [[-0.03, 0.02], [0.225, 0.115], [0.2, 0.075], [0.02, -0.035]], c: P.creamD },
    ],
    mat,
    { px: 0.17, py: -0.045, pz: -0.03, depth: 0.02 },
  ); // prettier-ignore
  jaw.visible = false;
  head.add(jaw);
  const eye = new GFX.Mesh(new GFX.CircleGeometry(0.042, 10), paperMat(P.ink));
  eye.scale.y = 1.25;
  eye.position.set(0.12, 0.17, 0.06);
  head.add(eye);
  const shine = new GFX.Mesh(new GFX.CircleGeometry(0.013, 6), paperMat("#ffffff"));
  shine.position.set(0.128, 0.19, 0.062);
  head.add(shine);
  const flap = scarf(P, mat, body, 0.06, 0.43, 1.25);
  const tails = knot(P, mat, head, -0.25, 0.235);
  return {
    root,
    body,
    head,
    jaw,
    shine,
    tail,
    tip,
    brush,
    legs,
    eye,
    ears: [earN, earF],
    spark: [0.18, 0.5],
    scarf: flap,
    tails,
  };
}

/**
 * The hero view. update() reads the game's hero every frame; events() reacts to the frame's game events
 * (parry, hurt) for one-shot flourishes.
 */
export function createHeroView(stage, fx = null) {
  const root = new GFX.Group();
  stage.scene.add(root);
  const mat = creatureMat();
  let R = null; // the puppet
  const flip = new GFX.Group(); // turns to face left or right like a card turning
  const lean = new GFX.Group(); // tilts the whole puppet (dives, slips)
  root.add(flip);
  flip.add(lean);
  // the lantern spark it carries on its chest
  const sparkMat = new GFX.UnlitMaterial({ color: "#ffe28a" });
  const spark = new GFX.Mesh(new GFX.OctahedronGeometry(0.05, 0), sparkMat);
  const sparkGlow = glow("#ffcc55", 0.55, 0.55);
  sparkGlow.material.reach = 11; // (small to look at, but it is the lantern Kit carries)
  spark.add(sparkGlow);
  lean.add(spark);
  const ink = createHeroInk(lean);
  const pose = createHeroPose();
  const idle = createIdle();
  const lastFalls = createLastFalls(stage, fx);
  const takes = createTakes(stage);
  // a sleeper's bubble at the nose: it swells and shrinks with each breath, and bursts when Kit gets up
  const bubble = new GFX.Mesh(
    new GFX.CircleGeometry(0.5, 24),
    new GFX.UnlitMaterial({ color: "#cfeaff", transparent: true, opacity: 0.55, depthWrite: false }),
  );
  const glint = new GFX.Mesh(new GFX.CircleGeometry(0.09, 10), paperMat("#ffffff"));
  glint.position.set(0.18, 0.2, 0.01);
  bubble.add(glint);
  bubble.visible = false;
  // light on the wet tip of the tail: gold once the great stroke is ready, violet while foe ink is on it
  const gleam = glow("#ffd76a", 1.1, 0);
  gleam.visible = false;
  lean.add(gleam);
  // ...and where the ring catches a blow
  const flash = glow("#ffd76a", 2.2, 0);
  flash.visible = false;
  root.add(flash);
  // the ink alight after a sign without a fault: the wet tip shines in its own colour, and light lies round it
  const lit = new GFX.Mesh(
      new GFX.Geometry(),
      new GFX.UnlitMaterial({ color: "#ffffff", transparent: true, side: GFX.DOUBLE, depthWrite: false }),
    ),
    litGlow = glow("#dfe6ff", 1.5, 0),
    litCore = glow("#ffffff", 0.75, 0);
  // (a little smaller than the tip, whose own colour stays as a line round it)
  lit.scale.setScalar(0.86);
  lit.position.set(-0.017, 0.01, 0.006);
  lit.visible = litGlow.visible = false;
  // (it covers instead of only adding light: it has to be seen over snow, too)
  litGlow.material.additive = false;
  litGlow.add(litCore);
  litCore.position.z = 0.02;
  lean.add(litGlow);
  // gold commas round the head while Kit reels from a parried blow
  const dizzy = makeDizzy(lean);
  dizzy.g.position.y = 1.15;
  dizzy.g.scale.setScalar(0.55);

  // a soft contact shadow on the floor under the puppet
  const blob = new GFX.Mesh(
    new GFX.CircleGeometry(0.42, 20),
    new GFX.UnlitMaterial({ color: "#000000", transparent: true, opacity: 0.22, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.renderOrder = 1;
  stage.scene.add(blob);

  // afterimages for the slip and the dash: translucent copies of the puppet that hold the pose they were left in. Each
  // is one cut-out: its corners are laid where the puppet's are at that moment (piece by piece, four of them on the
  // page were eighty more things to draw)
  const ghosts = [];
  let casts = null; // the puppet's pieces: { nodes: [{ o, up, m, from, place, count }], corners }
  for (let i = 0; i < 4; i++) {
    const g = new GFX.Group(),
      gf = new GFX.Group(),
      gl = new GFX.Group();
    g.add(gf);
    gf.add(gl);
    const film = new GFX.UnlitMaterial({ color: "#fff4dc", transparent: true, opacity: 0.35, depthWrite: false });
    g.visible = false;
    stage.scene.add(g);
    ghosts.push({ g, gf, gl, mat: film, copy: null, t: 0, life: 0.24, op: 0.4, sink: false, sy: 1 });
  }
  // the top of the puppet's head: what comes to rest on Kit sits there (life.js)
  const crown = new GFX.Object3D();
  // the paper charm Kit wears, at the back of its hip: it swings with every step, and flares when it does its work
  let charm = null, // { id, g, a, v, x }
    wearing = null;
  const charmLight = glow("#ffffff", 1.5, 0);
  charmLight.visible = false;
  lean.add(charmLight);
  function hang() {
    charm = null;
    if (!wearing) return;
    const g = part(charmPieces(wearing, 0.25), mat, { px: -0.13, py: 0.27, pz: 0.115, depth: 0.012 });
    R.body.add(g);
    charm = { g, a: 0, v: 0, vx: 0, vy: 0, wake: 0 };
    charmLight.material.color.set(CHARM_LOOK[wearing].glow);
  }
  /** Wear this paper charm (or none). */
  function setCharm(id) {
    if (id === wearing) return;
    wearing = id;
    fold();
  }
  /** Fold the puppet (again, in a new paper), with its afterimage copies. */
  function fold() {
    if (R) {
      lean.remove(R.root);
      R.brush.remove(lit);
      R.root.traverse((n) => n.isMesh && n.geometry.dispose());
      for (const gh of ghosts) {
        gh.gl.remove(gh.copy);
        gh.copy.geometry.dispose();
      }
    }
    R = buildFox(mat);
    lean.add(R.root);
    hang();
    casts = { nodes: [], corners: 0 };
    const index = [];
    const walk = (o, up) => {
      if (!o.visible) return;
      const at = casts.nodes.length,
        n = { o, up, m: new GFX.Matrix4(), from: casts.corners, place: null, count: 0 };
      casts.nodes.push(n);
      if (o.isMesh && !o.unseen) {
        const { position } = o.geometry.attributes,
          ix = o.geometry.index;
        n.place = position.array;
        n.count = position.count;
        for (let i = 0; i < (ix ? ix.length : n.count); i++) index.push(n.from + (ix ? ix[i] : i));
        casts.corners += n.count;
      }
      for (const c of o.children) walk(c, at);
    };
    walk(R.root, -1);
    // (after the walk: the light stays out of the afterimages)
    lit.geometry = R.brush.userData.mesh.geometry;
    R.brush.add(lit);
    for (const gh of ghosts) {
      const geo = new GFX.Geometry();
      geo.setAttribute("position", new GFX.Attribute(new Float32Array(casts.corners * 3), 3));
      geo.setIndex(index);
      gh.copy = new GFX.Mesh(geo, gh.mat);
      gh.copy.everywhere = true; // (its corners move, and it is never far away)
      gh.gl.add(gh.copy);
    }
    spark.position.set(R.spark[0], R.spark[1], 0.09);
    R.head.add(crown);
    crown.position.set(-0.06, 0.35, 0.05);
    R.head.add(bubble);
  }
  fold();
  let ghostT = 0,
    ghostI = 0;
  const step = new GFX.Matrix4();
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
    const { position } = g.copy.geometry.attributes,
      to = position.array;
    for (const n of casts.nodes) {
      const { o, m, place } = n,
        e = m.elements;
      m.place(o.position, o.rotation, o.scale);
      if (n.up >= 0) m.multiplyAffine(casts.nodes[n.up].m, step.copy(m));
      for (let i = 0, v = n.from * 3; i < n.count * 3; i += 3, v += 3) {
        const a = place[i],
          b = place[i + 1],
          c = place[i + 2];
        to[v] = e[0] * a + e[4] * b + e[8] * c + e[12];
        to[v + 1] = e[1] * a + e[5] * b + e[9] * c + e[13];
        to[v + 2] = e[2] * a + e[6] * b + e[10] * c + e[14];
      }
    }
    position.changed();
    g.mat.color.set(color);
    g.mat.opacity = op;
    g.g.visible = true;
  }

  const st = {
    face: 1,
    turn: 0,
    bob: 0,
    blink: 2,
    tilt: 0,
    cling: 0,
    sq: 1,
    flash: 0,
    parryFlash: 0,
    fold: 0,
    end: null, // how it is held at the last (lastFalls.js)
    endTilt: 0,
    sit: 0,
    sx: 1, // eased width, like st.sq for height
    takeoff: 0, // a short stretch as the feet leave the ground
    stompLand: 0, // the mallet lands harder than a jump
    spinRest: 0, // what is left of a spin, eased back to upright
    hurtInv: 0, // blinking is for damage only, not the parry's brief safety
    hurtDir: 0, // +1: the blow came from in front
    popIn: 0, // unfolding back onto the page after an ink pit or a respawn
    popLen: 0.2,
    parryOn: false,
    parrySide: 1, // the ring opens towards the ink it meets
    snow: false,
    teeter: 0, // standing still with the toes over a drop: Kit wobbles at the edge
    glad: false, // the finish lantern is lit, and once Kit stands...
    cheer: 0, // ...a happy hop and a spin
    wet: false, // out of an ink pool: Kit shakes itself dry as soon as it stands still
    still: 0, // how long it has stood
    shake: 0,
    read: 0, // standing by a sign: the head tips up to read it
    idle, // what it does when left alone
    back: 0, // the head turned to look over the shoulder (an angle, like `turn`)
    asleep: 0,
    flip: 0, // a somersault under way: how far round
    flipDir: 0,
  };

  // a card seen edge-on still has its thickness
  const roundTo = (k) => Math.sign(k || 1) * Math.max(0.06, Math.abs(k));
  const KIT_AT = { x: 0, y: 0 }; // (where its tail grows out of it, for what the tail does then)
  const spot = new GFX.Vector3();
  /** Where a piece of the puppet is on the page. */
  const at = (o) => (o.getWorldPosition(spot), [spot.x, spot.y]);

  function floorY(G, x, y) {
    const L = G.L;
    const cx = Math.floor(x);
    for (let cy = Math.floor(y); cy >= Math.max(0, Math.floor(y) - 14); cy--) {
      const ch = cellAt(L, cx, cy);
      if ("#CIR=YH".includes(ch) && ch !== " ") return cy + 1;
    }
    return null;
  }

  /** Turned about its middle, moved and drawn out as its end asks for. */
  function held(end, dt) {
    if (!st.end) st.endTilt = lean.rotation.z;
    st.end = end;
    st.endTilt = end.quick >= 90 ? end.tilt : damp(st.endTilt, end.tilt, end.quick, dt);
    const a = st.endTilt,
      mid = 0.45;
    lean.rotation.set(0, 0, a);
    lean.scale.set(end.sx, end.sy, 1);
    lean.position.set(end.x * st.face + Math.sin(a) * mid * end.sy, end.y + (mid - Math.cos(a) * mid) * end.sy, 0);
    root.position.z = end.z;
    root.scale.setScalar(end.s);
  }

  function update(G, dt, t) {
    const h = G.hero;
    lastHero = h;
    lastG = G;
    st.snow = !!view.place.cold;
    const dead = G.state === "dead";
    // facing: turn like a card on its hinge
    st.face = h.face;
    st.turn = damp(st.turn, h.face > 0 ? 0 : Math.PI, 26, dt);
    // turning round, the puppet flips like a card: mirrored, so its face, eyes and chest spark stay towards the player
    const across = Math.cos(st.turn);
    flip.scale.x = Math.sign(across || 1) * Math.max(0.04, Math.abs(across));
    flip.rotation.y = 0;
    // drawn between the last two game steps, so motion stays smooth whatever the screen's refresh rate
    const rx = h.rx ?? h.x,
      ry = h.ry ?? h.y;
    root.position.set(rx, ry, 0);

    // squash and stretch, eased over a few frames in both directions so the outline never pops
    let sx = 1,
      sy = 1;
    st.stompLand = Math.max(0, st.stompLand - dt);
    st.takeoff = Math.max(0, st.takeoff - dt);
    if (h.landT > 0) {
      const q = h.landT / 0.18;
      const hard = st.stompLand > 0 ? 1.5 : 0.45 + 0.75 * pose.landing; // (a step down hardly shows, a long drop does)
      sy = 1 - q * 0.22 * hard;
      sx = 1 + q * 0.16 * hard;
    } else if (!h.ground) {
      const s = clamp(h.vy / 30, -0.4, 0.5);
      sy = 1 + Math.abs(s) * 0.18;
      sx = 1 - Math.abs(s) * 0.1;
    }
    if (h.ground && h.charge > 0) {
      const q = h.charge / C.leapFull;
      sy *= 1 - q * 0.2;
      sx *= 1 + q * 0.14;
    }
    if (st.takeoff > 0) {
      const q = st.takeoff / 0.1;
      sy *= 1 + 0.25 * q;
      sx *= 1 - 0.15 * q;
    }
    if (h.dash && h.dash.t < 0.1) {
      sx *= 1.2;
      sy *= 0.86;
    }
    // hurt: knocked squat for a moment
    const hq = h.hurtT > 0 && !dead ? h.hurtT / 0.35 : 0;
    if (hq > 0) {
      sy *= 1 - 0.18 * hq;
      sx *= 1 + 0.12 * hq;
    }
    st.sq = damp(st.sq, sy, 30, dt);
    st.sx = damp(st.sx, sx, 30, dt);
    lean.scale.set(st.sx * pose.long, st.sq * pose.high, 1);

    // tilt the whole puppet
    let tilt = 0,
      flat = 0;
    if (h.dodge) flat = 1;
    // (a plunge goes head first the way it falls)
    if (h.dive) tilt = Math.max(-1.3, Math.atan2(h.vy, Math.abs(h.vx)) * 0.92);
    else if (h.stomp) tilt = -0.42;
    else if (h.gliding)
      tilt = clamp(-0.16 + h.vy * 0.03 - Math.abs(h.vx) * 0.012, -0.3, 0.15) + Math.sin(t * 3.1) * 0.035;
    else if (h.dash || h.draw) tilt = -0.25;
    else if (!h.ground) tilt = clamp(h.vy * 0.012, -0.2, 0.18);
    else if (h.ground && Math.abs(h.vx) > 1) tilt = -0.06 * Math.sign(h.vx) * h.face;
    // the wind: leaned on when it comes from the front, held out against when it pushes from behind; and wings turned into
    // it are tipped up like a kite
    if (G.wind && !h.dodge && !h.dive && !h.stomp && !h.dash) {
      const k = against(G, h.face);
      tilt += h.gliding ? Math.max(0, k) * 0.34 : (k > 0 ? -0.2 : -0.1) * k + Math.sin(t * 17) * 0.018 * Math.abs(k);
    }
    st.tilt = damp(st.tilt, tilt, 18, dt);
    st.fold = damp(st.fold, flat, flat ? 40 : 18, dt);
    lean.rotation.z = st.tilt;
    lean.position.set(0, 0, 0);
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
    // the finish lantern lit: a hop and a full turn, once, as soon as Kit has landed and come to a stop
    if (st.glad && h.ground && Math.abs(h.vx) < 1 && h.landT <= 0.06 && !h.atk && !h.dash && !h.dodge && !h.draw) {
      st.glad = false;
      st.cheer = 0.7;
    }
    if (st.cheer > 0) {
      st.cheer = Math.max(0, st.cheer - dt);
      const u = 1 - st.cheer / 0.7;
      lean.position.y += Math.sin(Math.min(1, u * 1.4) * Math.PI) * 0.45;
      flip.rotation.y += u < 0.75 ? (u / 0.75) * TAU : 0;
    }
    // on a reed wall: belly to the reeds and climbing, all four paws in them
    st.cling = damp(st.cling || 0, h.cling ? 1 : 0, h.cling ? 26 : 30, dt);
    if (st.cling > 0.01) {
      lean.rotation.z += st.cling * (1.22 - st.tilt);
      lean.position.x += st.cling * 0.36;
      lean.position.y += st.cling * 0.34;
    }
    lean.rotation.x = -st.fold * 1.42; // fold flat back into the page
    lean.position.y += st.fold * 0.05;
    // the body rides on the beat of the wings: down as they rise, up as they come down
    if (ink.open > 0.5 && !h.ground) lean.position.y -= ink.st.flap * 0.09 * ink.open;
    // recoil away from the blow
    if (hq > 0) lean.rotation.z += 0.45 * hq * st.hurtDir;
    // its own blow turned aside: thrown back on the heels, then swaying upright again
    const reel = h.stunT > 0 && !dead ? h.stunT / C.stun : 0;
    if (reel > 0) lean.rotation.z += 0.5 * reel + Math.sin(t * 22) * 0.09;
    dizzy.g.visible = reel > 0;
    if (reel > 0) dizzy.update(t * 2);
    // a spin (the ring, the wheel in the air) turns about the middle of the body, so the head never swings through the floor
    st.spinRest = damp(st.spinRest, 0, 18, dt);
    let spin = st.spinRest;
    const round = h.atk?.move === "ring" || h.atk?.move === "wheel";
    if (round) spin += -Math.min(1, h.atk.t / 0.22) * TAU;
    // a somersault over the top of a great leap or off a wall, for as long as nothing else is asked of it
    if (st.flipDir) {
      const free = !h.ground && !h.atk && !h.gliding && !h.dive && !h.stomp && !h.dash && !h.cling && !h.dodge;
      if (st.flipT > 0) st.flipT -= dt;
      else st.flip = Math.min(1, st.flip + dt / 0.42);
      const a = st.flipDir * (st.flip * st.flip * (3 - 2 * st.flip)) * TAU;
      if (!free || h.parry || h.hurtT > 0 || dead || st.flip >= 1) {
        // (cut short, it goes on to upright the shorter way)
        st.spinRest = Math.atan2(Math.sin(a), Math.cos(a));
        st.flipDir = 0;
      } else spin += a;
    }
    // (finishing somebody it turns over the way that goes)
    const styled = G.take?.begun ? takeLean(G.take) : null;
    if (styled) {
      lean.rotation.z += styled.a;
      spin += styled.spin;
    }
    if (Math.abs(spin) > 1e-4) {
      const c = (h.h || 0.9) * 0.5 * lean.scale.y;
      lean.rotation.z += spin;
      lean.position.x += c * Math.sin(spin);
      lean.position.y += c * (1 - Math.cos(spin));
    }

    // standing about in the snow, Kit shivers now and then (until it settles down and tucks in)
    const rest = h.idleT || 0;
    if (st.snow && rest > 1.2 && !idle.act && rest < REST.sit && t % 3.1 < 0.45)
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

    // the last heart gone: held as whatever took it holds it
    const end = dead ? lastFalls.hold(G.fall, h, t) : null;
    if (end) held(end, dt);
    else if (st.end) {
      st.end = null;
      lastFalls.clear();
      root.scale.setScalar(1);
    }

    // hurt: blink and flash
    // (white for a blink, then a deep red that is gone before Kit has its feet again)
    st.flash = Math.max(0, st.flash - dt * 5.5);
    const white = Math.max(0, st.flash - 0.72) * 3.2;
    mat.emissive.setRGB(st.flash * 0.75 + white * 0.3, white, white * 0.85);
    st.hurtInv = Math.max(0, st.hurtInv - dt);
    root.visible =
      !(!G.word && st.hurtInv > 0 && h.inv > 0 && !h.dodge && Math.floor(t * 20) % 2 === 0 && h.hurtT <= 0) || dead;
    if (end?.hide) root.visible = false;

    // left alone, Kit settles down (sits, tucks in, loafs) and after a while dozes off
    const settleK = clamp((rest - REST.sit) / 0.6, 0, 1);
    const sit = settleK * settleK * (3 - 2 * settleK) * (1 - (st.wary || 0));
    const doze = clamp((rest - REST.doze) / 1.4, 0, 1) * (1 - (st.wary || 0));
    idle.step(dt, t, {
      rest,
      busy: G.state !== "play" || dead || st.wary > 0.3 || st.teeter > 0.3 || st.shake > 0 || !!G.word || !!G.take || !!G.gaze || (st.read > 0.5 && rest < 5), // prettier-ignore
      low: h.hp <= 1 && h.maxHp > 1,
      place: view.place,
      guest: view.company,
    });
    // woken: the bubble bursts and the ears fly up
    if (st.asleep > 0.5 && doze === 0) {
      pose.start();
      if (bubble.visible) view.onIdle?.("bubblePop", ...at(bubble));
    }
    st.asleep = doze;
    st.sit = damp(st.sit, sit, sit > st.sit ? 6 : 22, dt);
    // breathing, blinking
    st.blink -= dt;
    if (st.blink < 0) st.blink = 2 + Math.random() * 3;

    const breathe = Math.sin(t * (2.6 - doze * 1.3)) * (0.012 + doze * 0.01);

    // ---- the pose ----
    const atk = h.atk;
    pose.update(R, G, dt, t, st, ink, { dead, hurt: hq, doze, breathe });
    // (what only a Kit at rest does: a hop, a whirl after its own tail, a yawn, eyes shut in bliss)
    const E = idle.E;
    R.eye.scale.y =
      (st.blink < 0.12 || end?.shut || doze > 0.5 ? 0.15 : Math.max(0.15, (1 - st.sit * 0.25) * E.eye)) * 1.25;
    R.shine.visible = R.eye.scale.y > 0.5;
    lean.position.y += E.lift;
    if (E.spin) flip.scale.x = roundTo(Math.cos(st.turn + E.spin));
    st.jaw = damp(st.jaw || 0, E.jaw, 30, dt);
    R.jaw.visible = st.jaw > 0.03;
    R.jaw.rotation.z = -st.jaw * 0.85;
    // each breath of a sleeper fills the bubble a little more, until one is too many
    const breath = 0.5 - 0.5 * Math.cos(t * 1.5);
    bubble.visible = doze >= 1;
    if (bubble.visible) {
      const s = 0.09 + breath * 0.24;
      bubble.scale.set(s * (1 + Math.sin(t * 5) * 0.03), s, 1);
      bubble.position.set(0.44 + s * 0.42, 0.1 + s * 0.2, 0.08);
    }
    // the wet tip: full and heavy between blows, thinner as the wings use its ink up; a blow draws it out into the lash
    st.brush = damp(st.brush ?? 1, atk || h.draw ? 0.7 : 0.35 + 0.85 * (h.wingInk ?? 1), 14, dt);
    R.brush.scale.setScalar(st.brush);
    // curiosity: near a glimmer it hasn't taken (or the page's lost page, from a little further off) Kit tips its
    // head towards it, and the chest spark warms, a quiet hint that something is hidden close by
    let cur = 0,
      lookA = 0,
      wary = 0,
      eye = null; // what it looks at, wherever that is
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
        // (left alone, it looks over its shoulder too)
        if (rest > 0.5) eye = o;
        lookA = dx * h.face > -0.3 || rest > 0.5 ? clamp(Math.atan2(dy, Math.abs(dx) + 0.6), -0.3, 0.45) : 0;
      };
      for (const g of G.glimmers) near(g, 4.5, 0.8);
      near(G.page, 7, 1);
      near(G.keepsake, 7, 1);
      let close = 5;
      for (const f of G.foes) {
        const d = Math.abs(f.x - h.x);
        if (f.dead || d >= close || Math.abs(f.y - h.y) >= 3) continue;
        close = d;
        wary = 1;
        eye = f;
      }
      if (!wary && G.gaze) {
        eye = G.gaze;
        cur = 0.7;
        lookA = clamp(Math.atan2(eye.y - hy, Math.abs(eye.x - h.x) + 0.6), -0.3, 0.45);
      }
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
    if (!atk && !h.dive && !h.gliding) R.head.rotation.z += st.curious * st.lookA + st.read * 0.32 * (1 - st.curious);
    // the head turns on the neck like a card too: it looks back over the shoulder, blinking as it goes round
    const calm = st.still > 0 && !dead && !(h.charge > 0.04) && !(h.hold > C.drawFrom);
    const behind = calm && (idle.act ? E.turn < 0 : !!eye && (eye.x - h.x) * h.face < -0.6);
    st.back = damp(st.back, behind ? Math.PI : 0, calm ? 15 : 40, dt);
    const nk = Math.cos(st.back);
    R.head.scale.x = roundTo(nk);
    R.head.position.x = 0.06 - 0.045 * (1 - nk);
    if (Math.abs(nk) < 0.6) R.eye.scale.y = 0.19;
    // (its tilt was meant for a head that looks ahead)
    if (nk < 0) R.head.rotation.z = -R.head.rotation.z - R.body.rotation.z * 0.6;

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

    // the charm lags behind whatever Kit does, and swings on when it stops
    if (charm) {
      const c = charm,
        ax = clamp((h.vx - c.vx) * h.face, -12, 12),
        ay = clamp(h.vy - c.vy, -14, 14);
      c.vx = h.vx;
      c.vy = h.vy;
      c.v += -ax * 0.75 + ay * 0.12 - (c.a * 95 + c.v * 5.5) * dt;
      c.a = clamp(c.a + c.v * dt, -1.25, 1.25);
      const run = h.ground ? Math.min(1, Math.abs(h.vx) / 7) : 0.4;
      c.g.rotation.z = c.a - run * 0.35 - R.body.rotation.z + Math.sin(t * (2 + run * 14)) * (0.04 + run * 0.09);
      c.wake = Math.max(0, c.wake - dt / 0.55);
      const k = c.wake * c.wake;
      c.g.scale.setScalar(1 + k * 0.7);
      // (the last leaf goes on burning for as long as it counts)
      const ember = wearing === "leaf" && h.hp <= CHARM.leafAt && !dead ? 0.3 + Math.sin(t * 7) * 0.1 : 0;
      charmLight.visible = k > 0.01 || ember > 0;
      charmLight.position.set(-0.18, 0.38, 0.2);
      charmLight.material.opacity = Math.min(1, Math.max(k, ember));
      charmLight.scale.setScalar(1.1 + k * 1.5);
    } else charmLight.visible = false;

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

    // the ring opens towards the nearest ink coming at the hero, when there is one
    const p = h.parry?.wings ? null : h.parry; // (on the wing it is the wings that beat it back)
    const charged = h.counter > 0 && !dead;
    if (p && !st.parryOn) st.parrySide = threatSide(G, h);
    st.parryOn = !!p;
    st.parryFlash = Math.max(0, st.parryFlash - dt * 3);
    flash.visible = st.parryFlash > 0;
    flash.position.set(st.parrySide * 0.5, 0.66, 0.3);
    flash.material.opacity = st.parryFlash;
    flash.scale.setScalar(1.5 + (1 - st.parryFlash) * 2.5);
    // the chest spark burns gold while a ring hangs ready
    sparkMat.color.set(charged ? "#fff0a8" : "#ffe28a");
    sparkGlow.scale.setScalar(charged ? 0.95 + Math.sin(t * 6) * 0.12 : 0.55 + st.curious * 0.22);

    // afterimages
    ghostT -= dt;
    if ((h.dodge || h.dash || h.draw || (h.dive && h.dive.t < 0.3)) && ghostT <= 0) {
      ghostT = h.draw ? 0.025 : h.dive && !h.dodge && !h.dash ? 0.06 : 0.04;
      // the slip's pale blue would vanish on snow; the plunge leaves a streak of ink
      const col = h.dash || h.draw ? "#5f86d8" : h.dodge ? (st.snow ? "#7fa3d6" : "#dcecff") : INK[1];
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

    // what the tail has painted
    {
      // (between the ears, wherever the head is just now)
      const b = R.body.rotation.z,
        n = b + R.head.rotation.z,
        x = 0.06 - Math.sin(R.head.rotation.z) * 0.3 - 0.06,
        y = 0.44 + Math.cos(n - b) * 0.3;
      INK_AT.ex = R.body.position.x + x * Math.cos(b) - y * Math.sin(b);
      INK_AT.ey = R.body.position.y + x * Math.sin(b) + y * Math.cos(b);
    }
    {
      // the tip of the tail, down its hinges
      let x = -0.12,
        y = 0.07,
        a = 0;
      for (const o of [R.brush, R.tip, R.tail, R.body]) {
        const r = o.rotation.z,
          c = Math.cos(r),
          n = Math.sin(r);
        [x, y] = [o.position.x + x * c - y * n, o.position.y + x * n + y * c];
        a += r;
      }
      INK_AT.tx = x;
      INK_AT.ty = y;
      INK_AT.ta = a + 2.2;
      INK_AT.side = st.parrySide * h.face;
      INK_AT.caught = h.gliding ? 0 : st.parryFlash;
      const set = h.hold >= h.drawAt && !dead,
        wet = h.soak > 0 && !dead;
      gleam.visible = set || wet;
      if (gleam.visible) {
        gleam.position.set(x, y + 0.06, 0.2);
        gleam.material.color.set(set ? "#ffd76a" : "#a35cff");
        // (it gutters before it dries)
        gleam.material.opacity =
          (wet && !set && h.soak < 1.2 ? 0.35 + 0.35 * (Math.sin(t * 22) > 0) : 0.8) - 0.1 * Math.sin(t * 9);
        gleam.scale.setScalar((set ? 1.1 : 1.35) + Math.sin(t * 12) * 0.12);
      }
    }
    // (it shines a little less with every blow it is spent on, and flares up when it is lit)
    const left = dead || G.word ? 0 : G.brush.lit;
    INK_AT.lit = left > 0;
    st.lit = damp(st.lit || 0, left ? 0.55 + 0.09 * left : 0, left ? 9 : 5, dt);
    lit.visible = litGlow.visible = st.lit > 0.02 && !dead;
    if (lit.visible) {
      const beat = 0.5 + 0.5 * Math.sin(t * 4.2);
      lit.material.color.set(LIGHT.heavy);
      lit.material.opacity = Math.min(1, st.lit * (0.85 + 0.15 * beat));
      litGlow.material.color.set(LIGHT.halo);
      litGlow.material.opacity = Math.min(1, st.lit * (0.85 + 0.15 * beat));
      litCore.material.color.set(LIGHT.heavy);
      litCore.material.opacity = st.lit * (0.75 + 0.25 * beat);
      litGlow.position.set(INK_AT.tx, INK_AT.ty + 0.02, -0.12);
      litGlow.scale.setScalar(1.25 + 0.12 * beat);
      // now and then a drop of light falls from it
      st.drip = (st.drip || 0) - dt;
      if (left && st.drip <= 0) {
        st.drip = 0.22 + Math.random() * 0.3;
        fx.scraps(root.position.x + INK_AT.tx * st.face, root.position.y + INK_AT.ty, { n: 1, colors: [INK[2], "#ffffff"], speed: 0.5, up: 0.2, size: 0.05, life: 0.6, grav: 5 }); // prettier-ignore
      }
    }
    ink.update(h, dt, t, INK_AT, C, stage.mood?.light, dead);
    if (end) lastFalls.draw(G.fall, h, { root, flip, lean, puppet: R.root }, dt);
    if (G.take) [KIT_AT.x, KIT_AT.y] = at(R.tail);
    takes.update(G, dt, t, KIT_AT);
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

  let lastHero = null,
    lastG = null;
  function onEvent(e) {
    lastFalls.onEvent(e);
    if (lastG) takes.onEvent(e, lastG);
    if (e.type === "foeDown") idle.won();
    if (turning >= 0 && STROKES_OF.has(e.type)) dipIn(TURNS[turning++ % TURNS.length]);
    if ((e.type === "bigJump" && e.k > 0.45) || e.type === "wallJump") {
      st.flip = 0;
      // (forward over the top of a leap; off a wall at once, and backwards)
      st.flipDir = e.type === "wallJump" ? 1 : -1;
      st.flipT = e.type === "wallJump" ? 0.03 : 0.16;
    }
    const h = lastHero;
    if (e.type === "charmOn") setCharm(e.id);
    else if (e.type === "charmWake" && charm) charm.wake = 1;
    if (e.type === "hurt") {
      st.flash = 1;
      st.hurtInv = e.pit ? 0.8 : C.invHurt;
      st.hurtDir = e.fromX === undefined || !h ? 0 : Math.sign(e.fromX - e.x) * h.face;
    } else if (e.type === "parry") {
      st.parryFlash = 1;
      if (h) st.parrySide = Math.sign(e.x - h.x) || h.face;
    } else if (e.type === "land") pose.land(e.v);
    else if (e.type === "clash" || e.type === "ballBurst" || (e.type === "hitBoss" && e.glance)) pose.knock();
    else if (e.type === "jump" || e.type === "bigJump") st.takeoff = 0.1;
    else if (e.type === "stomp") st.stompLand = 0.18;
    else if (e.type === "finish") st.glad = true;
    else if (e.type === "pit") {
      // the puppet sinks into the ink where it fell, and unfolds again on the safe spot
      // (unless it was the last time: then it goes under slowly)
      if (!lastHero || lastHero.hp > 0) ghost(e.x, e.y, 0, "#2b2140", { life: 0.32, op: 0.85, sink: true });
      st.popIn = st.popLen = 0.2;
      st.wet = true;
    } else if (e.type === "newLook") {
      st.popIn = st.popLen = 0.35;
    } else if (e.type === "respawn") {
      st.glad = false;
      // after the ink drains (0.5 s), the hero unfolds onto the page
      st.popLen = 0.22;
      st.popIn = 0.22 + 0.3;
      st.hurtInv = 0;
      st.wet = false;
    }
  }

  let lookKey = "plain|";
  /** Dress the hero in a look ("plain", or "lantern" once the Heron is freed): the puppet is folded again in it. */
  function setLook(name, paper = null, dip = INKS[0]) {
    const key = `${name}|${paper?.id || ""}|${dip.id}`;
    if (key === lookKey) return PAL;
    lookKey = key;
    PAL = LOOKS[name] || PLAIN;
    // a paper of the player's choosing, with the scarf over it once Kit has one
    if (paper?.look) PAL = { ...paper.look, ...(PAL.scarf ? SCARF : {}) };
    turning = dip.turns ? 0 : -1;
    dipIn(dip);
    PAL = { ...PAL, wet: [INK[0], INK[1]] };
    fold();
    return PAL;
  }

  /** Done for now: the tail flicks the last ink off. Returns where the drops fly from. */
  const flick = () => {
    pose.flick();
    return { x: root.position.x + INK_AT.tx * st.face, y: root.position.y + INK_AT.ty };
  };
  const view = {
    root,
    flick,
    dip: pose.dip,
    update,
    onEvent,
    ink,
    setLook,
    setCharm,
    crown,
    /** Where its eye is on the page, as [x, y]. */
    eyeAt: () => at(R.eye),
    /** How far the lights are down and the frame drawn in, while somebody is being finished. */
    takes: takes.state,
    idle,
    company: false,
    place: {},
    onShake: null,
    onIdle: null,
  };
  idle.onCue = (name) => view.onIdle?.(name, ...at(R.head));
  return view;
}
