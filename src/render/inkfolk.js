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
// robe light / mid / dark, lining and sash, hat and trim, legs
const INKED = {
  l: "#4a3870",
  m: "#33264f",
  d: "#1c1330",
  sash: "#b0413e",
  hat: "#8d6f9e",
  hatD: "#5d4674",
  leg: "#120c1e",
};
const FROSTED = {
  l: "#5d7cb0",
  m: "#3d5889",
  d: "#24385f",
  sash: "#e9f4fb",
  hat: "#cfe4f2",
  hatD: "#93b7d3",
  leg: "#182440",
};
const PAPER = "#f4e9d2",
  PAPER_D = "#d9c7a2",
  STEEL = "#eef1f6",
  STEEL_D = "#a9b3c6";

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

function weapon(kind, mat) {
  if (kind === "lancer")
    return {
      tip: 1.75,
      g: part(
        [
          {
            p: [
              [-0.95, -0.03],
              [1.4, -0.03],
              [1.4, 0.03],
              [-0.95, 0.03],
            ],
            c: "#6b4a2f",
          },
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
            c: "#b0413e",
          },
        ],
        mat,
        { depth: 0.05 },
      ),
    };
  const L = kind === "knight" ? 1.6 : 1.2,
    W = kind === "knight" ? 0.13 : 0.075;
  return {
    tip: L,
    g: part(
      [
        {
          p: [
            [-0.24, -0.04],
            [0.04, -0.04],
            [0.04, 0.04],
            [-0.24, 0.04],
          ],
          c: "#3a2430",
        },
        {
          p: [
            [0.02, -0.17],
            [0.09, -0.17],
            [0.09, 0.17],
            [0.02, 0.17],
          ],
          c: "#d9a441",
        },
        {
          p: [
            [0.09, -W],
            [L * 0.88, -W],
            [L, 0],
            [0.09, 0],
          ],
          c: STEEL_D,
        },
        {
          p: [
            [0.09, 0],
            [L, 0],
            [L * 0.88, W],
            [0.09, W],
          ],
          c: STEEL,
        },
      ],
      mat,
      { depth: 0.05 },
    ),
  };
}

/** One of the inkfolk: "blade", "lancer" or "knight" (a warden). About 1.6 high before its scale. */
export function buildFighter(kind, frost) {
  const P = frost ? FROSTED : INKED;
  const mat = creatureMat({ rough: 0.5 });
  const steel = creatureMat({ rough: 0.35 });
  const root = new GFX.Group(),
    fig = new GFX.Group(); // (the figure is scaled inside, since the puppet's own scale turns it round)
  root.add(fig);
  const knight = kind === "knight";
  fig.scale.setScalar(knight ? 1.32 : 1.06);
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
  const w = knight ? 1.25 : 1;
  torso.add(
    part(
      [
        // the skirt of the robe, in three folds
        {
          p: [
            [-0.38 * w, -0.12],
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
            [0.38 * w, -0.15],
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
        {
          p: [
            [-0.21 * w, 0.1],
            [0.21 * w, 0.1],
            [0.21 * w, 0.2],
            [-0.21 * w, 0.2],
          ],
          c: P.sash,
        },
      ],
      mat,
      { depth: knight ? 0.42 : 0.3 },
    ),
  );
  if (knight)
    for (const s of [-1, 1])
      torso.add(
        part(
          [
            {
              p: [
                [s * 0.1, 0.66],
                [s * 0.52, 0.6],
                [s * 0.42, 0.38],
                [s * 0.14, 0.46],
              ],
              c: P.l,
            },
            {
              p: [
                [s * 0.1, 0.66],
                [s * 0.66, 0.8],
                [s * 0.52, 0.6],
              ],
              c: frost ? "#cfeefc" : "#7d62b0",
            },
          ],
          mat,
          { pz: 0.12, depth: 0.34 },
        ),
      );
  // the ends of the sash stream behind
  const ribbon = part(
    [
      {
        p: [
          [0, 0.04],
          [-0.34, 0.0],
          [-0.62, -0.12],
          [-0.34, -0.09],
          [0, -0.05],
        ],
        c: P.sash,
      },
      {
        p: [
          [0, 0.0],
          [-0.26, -0.14],
          [-0.44, -0.34],
          [-0.2, -0.2],
        ],
        c: frost ? "#b9d3e6" : "#7c2b2e",
      },
    ],
    mat,
    { px: -0.18, py: 0.15, pz: -0.1, depth: 0.03 },
  );
  torso.add(ribbon);
  // the far arm: loose, or a hand on the shaft
  const arm = (z, c) =>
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
      ],
      mat,
      { py: 0.54, pz: z, depth: 0.12 },
    );
  const armF = arm(-0.2, P.d),
    armN = arm(0.24, P.l);
  torso.add(armF, armN);
  const W = weapon(kind, steel);
  W.g.position.set(0.4, 0, 0.08);
  armN.add(W.g);
  const tip = glow(GOLD, 1.5, 0);
  tip.position.set(W.tip * 0.85, 0, 0.2);
  tip.visible = false;
  W.g.add(tip);

  // the head: a plain paper mask under a hat, a hood or a horned helm
  const head = new GFX.Group();
  head.position.set(0.03, 0.74, 0);
  torso.add(head);
  const cap =
    kind === "blade"
      ? [
          {
            p: [
              [-0.5, 0.18],
              [0.0, 0.5],
              [0.05, 0.16],
            ],
            c: P.hat,
          },
          {
            p: [
              [0.0, 0.5],
              [0.54, 0.14],
              [0.05, 0.16],
            ],
            c: P.hatD,
          },
        ]
      : kind === "lancer"
        ? [
            {
              p: [
                [-0.26, -0.1],
                [-0.3, 0.26],
                [0.02, 0.44],
                [0.0, 0.12],
              ],
              c: P.m,
            },
            {
              p: [
                [0.02, 0.44],
                [0.26, 0.24],
                [0.0, 0.12],
              ],
              c: P.l,
            },
            {
              p: [
                [-0.02, 0.4],
                [-0.42, 0.66],
                [-0.24, 0.34],
              ],
              c: P.sash,
            },
          ]
        : [
            {
              p: [
                [-0.3, -0.08],
                [-0.3, 0.22],
                [0.0, 0.4],
                [0.02, 0.1],
              ],
              c: P.m,
            },
            {
              p: [
                [0.0, 0.4],
                [0.3, 0.2],
                [0.02, 0.1],
              ],
              c: P.l,
            },
            {
              p: [
                [-0.24, 0.26],
                [-0.58, 0.72],
                [-0.1, 0.36],
              ],
              c: frost ? "#cfeefc" : "#9478c9",
            },
            {
              p: [
                [0.08, 0.36],
                [0.46, 0.74],
                [0.24, 0.24],
              ],
              c: frost ? "#9fd3ee" : "#6f55a3",
            },
          ];
  head.add(part([{ p: ellipsePts(0, 0.06, 0.22, 0.24, 9), c: P.d }], mat, { depth: 0.3 }));
  head.add(part(cap, mat, { pz: 0.04, depth: 0.42 }));
  const mask = new GFX.Group();
  mask.position.set(0.07, 0.04, 0.2);
  head.add(mask);
  mask.add(
    part(
      [
        {
          p: [
            [-0.2, 0.15],
            [0.04, 0.17],
            [0.03, -0.24],
            [-0.15, -0.1],
          ],
          c: PAPER,
        },
        {
          p: [
            [0.04, 0.17],
            [0.2, 0.13],
            [0.17, -0.1],
            [0.03, -0.24],
          ],
          c: PAPER_D,
        },
      ],
      creatureMat({ rough: 0.8 }),
      { depth: 0.05 },
    ),
  );
  // two slits that light up with the colour of what is coming
  const eyeM = paperMat("#2a1a3a", { emissive: "#ffffff", emissiveIntensity: 0 });
  const slits = [-0.07, 0.1].map((x) => {
    const m = new GFX.Mesh(new GFX.PlaneGeometry(0.1, 0.045), eyeM);
    m.position.set(x, 0.03, 0.07);
    m.rotation.z = x < 0 ? -0.22 : 0.22;
    mask.add(m);
    return m;
  });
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
  const bw = knight ? 1.6 : 1;
  const back = new GFX.Mesh(new GFX.PlaneGeometry(bw + 0.1, 0.16), new GFX.UnlitMaterial({ color: "#1a1222" }));
  const fill = new GFX.Mesh(
    new GFX.PlaneGeometry(bw, 0.08),
    new GFX.UnlitMaterial({ color: frost ? "#9fd3ee" : "#b48cff" }),
  );
  fill.position.z = 0.01;
  bar.add(back, fill);
  bar.position.set(0, knight ? 2.75 : 2.1, 0.6);
  bar.visible = false;
  root.add(bar);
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
    slits,
    cracks,
    ribbon,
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
const LOW = at(-2.3, -2.75, -0.4, -0.16, 0.24, 0.5, -0.6);
const LOW_CUT = at(-0.75, -0.35, -2.4, -0.2, 0.26, 0.75, -0.6);
const RISE = at(-1.7, -1.3, -0.4, -0.1, 0.24, 0.3, -0.4);
const RISE_CUT = at(1.35, 1.5, -1.9, 0.12, -0.05, 0.1, -0.5);
const THROW = at(2.2, 1.6, 0.2, 0.2, 0.06, 0.25, -0.35);
const THROWN = at(0.05, 1.2, -1.6, -0.22, 0.06, 0.45, -0.4);
const SPENT = at(-1.15, -1.25, -1.9, -0.3, 0.12, 0.35, -0.3, -0.25);
const REEL = at(-2.1, -2.5, 2.3, 0.42, 0.16, 0.4, -0.1, 0.35);
const HOP = at(0.2, 1.0, -0.6, -0.12, -0.06, 0.7, 0.3);
const LEAP = at(1.6, 1.75, 1.5, -0.1, -0.08, 0.6, 0.2);
const CROUCH = at(2.0, 2.6, 1.6, 0.1, 0.32, 0.5, -0.6);

function poseOf(e, v) {
  const S = POSES[v.type];
  const m = e.str?.[e.n];
  switch (e.mode) {
    // the duelists
    case "draw":
    case "guard":
    case "stalk":
      return S.guard;
    case "hold":
    case "flash":
      return m?.low ? LOW : m?.up ? RISE : m?.knife ? THROW : m?.dash ? S.coil : S.wind;
    case "strike":
      return m?.low ? LOW_CUT : m?.up ? RISE_CUT : m?.knife ? THROWN : m?.dash ? S.lunge : S.strike;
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
      return SPENT;
    case "open":
      return REEL;
  }
  return S.idle;
}

/** Put a fighter in the pose its mode asks for. `look` is where the hero is, seen from it (ahead is positive). */
export function poseFighter(e, v, R, dt, t, look) {
  const p = poseOf(e, v),
    j = v.j;
  const quick = e.mode === "strike" || e.mode === "lunge" || e.mode === "leap" || e.mode === "hop";
  const q = quick ? 34 : e.mode === "open" ? 20 : 13;
  for (const k in j) if (k !== "arm" && k !== "wpn") j[k] = damp(j[k], p[k], q, dt);
  j.arm = damp(j.arm, p.arm, q, dt);
  j.wpn = damp(j.wpn, p.wpn, q, dt);
  // on its feet it breathes; walking, the legs swing with the ground it covers
  const walk = e.mode === "idle" || e.mode === "guard" || e.mode === "stalk" ? clamp(Math.abs(e.vx) / 2, 0, 1) : 0;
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
  const held = e.mode === "hold" || e.mode === "flash" || e.mode === "wind";
  const shiver = held ? Math.sin(t * 60) * 0.018 : 0;
  // (the arm's angles count from level ground, however far the body leans)
  v.armN.rotation.z = j.arm - v.torso.rotation.z + shiver;
  v.weapon.rotation.z = j.wpn - j.arm + shiver;
  v.armF.rotation.z = j.off;
  v.head.rotation.z = j.nod - j.lean * 0.6 + clamp(look.y * 0.08, -0.25, 0.35);
  v.ribbon.rotation.z = Math.sin(t * 3 + e.id) * 0.12 + clamp(e.vx * (e.face || 1) * -0.03, -0.4, 0.4);
  v.ribbon.scale.y = 1 + Math.sin(t * 5 + e.id) * 0.12;
  // the flash at the weapon's tip, and the same colour behind the mask
  const tell = e.glint || null;
  const flash = tell && e.mode !== "guard" ? 1 : 0;
  v.tip.visible = !!flash;
  if (flash) {
    v.tip.material.color.copy(TELL[tell]);
    const pop = e.mode === "flash" ? 1 + 1.6 * (1 - clamp(e.mt / 0.16, 0, 1)) : 1;
    v.tip.material.opacity = 0.95;
    v.tip.scale.setScalar((1.35 + Math.sin(t * 34) * 0.2) * pop);
    v.eyeM.emissive.copy(TELL[tell]);
  }
  v.eyeM.emissiveIntensity = damp(v.eyeM.emissiveIntensity, flash * 1.4, 25, dt);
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
  v.bar.visible = v.type === "knight" ? e.mode !== "wait" : e.hp < e.maxHp && e.mode !== "idle";
  v.bar.scale.x = Math.sign(R.scale.x) || 1;
  v.fill.scale.x = damp(v.fill.scale.x, clamp(e.hp / e.maxHp, 0.001, 1), 12, dt);
  v.fill.position.x = (-v.bw / 2) * (1 - v.fill.scale.x);
  if (v.cracks.length) {
    const open = e.mode === "open";
    v.cracks.forEach((m, i) => (m.visible = open || i < Math.ceil((e.guard / e.maxGuard) * 3)));
    v.mask.position.x = damp(v.mask.position.x, open ? 0.3 : 0.07, 12, dt);
    v.mask.position.y = damp(v.mask.position.y, open ? -0.12 : 0.04, 12, dt);
    v.mask.rotation.z = damp(v.mask.rotation.z, open ? -0.9 : 0, 12, dt);
  }
}
