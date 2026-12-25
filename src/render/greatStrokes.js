// What the Guardians' great acts put on the page (the rules are in game/greatActs.js). For the Heron: the paper moon it
// drinks out of the sky, its eye in the dark, the light on Kit's tail, and three lanterns that come up out of the pond.
// For the Owl: the storm, as banks of paper cloud like the ones on old painted screens, one before the other.
import * as GFX from "../engine/index.js";
import { ellipsePts, glow, paperMat, rng, shapeOf } from "./paper.js";
import { clamp, creatureMat, damp, part } from "./origami.js";
import { SHU, SUMI, chochinPts } from "./motifs.js";
import { grainPost, lanternFrame } from "./props.js";
import { Snip } from "./snip.js";
import { GOLD, VIOLET } from "./foes.js";
import { GREAT, seaTop } from "../game/greatActs.js";

const LAMP = [0, 0.95, 1.95, 0.42]; // a lantern's body: middle, foot, top, half its width
const WIDE = 84, // how wide a bank of cloud is...
  EVERY = 12; // ...and after how much of it it is the same again
const C_GOLD = new GFX.Color(GOLD),
  C_VIOLET = new GFX.Color(VIOLET),
  C_COLD = new GFX.Color("#6f6878"),
  C_PAPER = new GFX.Color("#e8d9b4"),
  C_EYE = new GFX.Color("#b98aff");
const TAU = Math.PI * 2;
const spring = (k) => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);

/** A curl of cloud, as a ribbon that winds in on itself. */
function curl(x, y, r, dir) {
  const out = [],
    back = [];
  for (let i = 0; i <= 26; i++) {
    const u = i / 26,
      a = -0.4 + u * 7.4,
      R = r * (1 - u * 0.86),
      w = 0.05 * Math.sin(Math.min(1, u * 3 + 0.15) * 1.57) * (1.15 - u * 0.5);
    out.push([x + dir * Math.cos(a) * (R + w), y + Math.sin(a) * (R + w)]);
    back.push([x + dir * Math.cos(a) * (R - w), y + Math.sin(a) * (R - w)]);
  }
  return [...out, ...back.reverse()];
}

/**
 * One paper of a bank of cloud: round heads of different sizes, and the same again after EVERY. It is a band no deeper than
 * what can be seen of it (`deep` under its edge, or down to `foot`): whole papers, nine deep, nearly doubled what a frame costs.
 */
function bank(heads, drop, deep, foot) {
  const top = (x) => {
    let y = -9;
    for (const [cx, r, up] of heads)
      for (const o of [-EVERY, 0, EVERY]) {
        const d = x - cx - o;
        if (Math.abs(d) < r) y = Math.max(y, up + Math.sqrt(r * r - d * d) * 0.95 - r * 0.95);
      }
    return y - drop;
  };
  const pts = [];
  for (let i = 0; i <= WIDE * 5; i++)
    pts.push([-WIDE / 2 + i / 5, Math.max(-3.4, top((((i / 5) % EVERY) + EVERY) % EVERY))]);
  if (deep) return [...pts, ...pts.map(([x, y]) => [x, y - deep]).reverse()];
  return [...pts, [WIDE / 2, foot], [-WIDE / 2, foot]];
}

export function createGreatStrokes(stage) {
  const root = new GFX.Group();
  stage.scene.add(root);
  const hide = (o) => ((o.visible = false), root.add(o), o);
  let D = null,
    S = null;

  /** All the Heron's act needs, made before its fight. */
  function buildDark() {
    const frame = new Snip();
    grainPost(frame, 0, 0.13, -4, 2.3, SHU, 0.02, rng(5));
    frame.strip(-0.42, 2.26, 0.42, 2.26, 0.1, SUMI, 0.1);
    const face = new Snip();
    lanternFrame(face, LAMP, 0.3);
    const lamps = [0, 1, 2].map(() => {
      const g = new GFX.Group(),
        hung = new GFX.Group(); // (the lantern swings from its beam)
      const mat = paperMat("#e8d9b4", { emissive: "#ffb347", emissiveIntensity: 0.05 }).clone();
      const body = new GFX.Mesh(new GFX.ShapeGeometry(shapeOf(chochinPts(...LAMP).map(([x, y]) => [x, y - 2.2]))), mat);
      body.position.z = 0.28;
      const over = face.mesh();
      over.position.y = -2.2;
      hung.add(body, over);
      hung.position.y = 2.2;
      const light = glow("#ffc56b", 4, 0);
      light.position.set(0, -0.75, 0.45);
      light.material.reach = 3.2;
      hung.add(light);
      g.add(frame.mesh(), hung);
      hide(g);
      return { g, hung, mat, light, lit: 0, up: 0, sw: 0, swv: 0, was: 0 };
    });
    // the moon: a disc of paper with its glow
    const moon = new GFX.Group();
    const disc = new GFX.Mesh(
      new GFX.ShapeGeometry(shapeOf(ellipsePts(0, 0, 1, 1, 40))),
      new GFX.UnlitMaterial({ color: "#fff0c8" }),
    );
    const moonGlow = glow("#ffd98a", 6, 0.8);
    moonGlow.position.z = 0.05;
    moon.add(disc, moonGlow);
    hide(moon);
    // its eye: a slit of light, and what it throws about itself
    const eye = new GFX.Group();
    const slit = new GFX.Mesh(
      new GFX.ShapeGeometry(shapeOf(ellipsePts(0, 0, 0.26, 0.15, 20))),
      new GFX.UnlitMaterial({ color: "#ffffff" }),
    );
    const pupil = new GFX.Mesh(
      new GFX.ShapeGeometry(shapeOf(ellipsePts(0, 0, 0.045, 0.14, 12))),
      new GFX.UnlitMaterial({ color: "#120d1c" }),
    );
    pupil.position.z = 0.01;
    const shine = glow("#ffffff", 2, 0.6);
    shine.position.z = 0.02;
    eye.add(slit, pupil, shine);
    hide(eye);
    // the light on Kit's tail: a small flame with three sparks going round it
    const flame = new GFX.Group();
    const core = glow("#ffe3a0", 1.1, 0.95),
      halo = glow("#ffb347", 3.4, 0.5);
    halo.material.reach = 3;
    const sparks = [0, 1, 2].map(() => glow("#fff0c8", 0.32, 0.9));
    flame.add(halo, core, ...sparks);
    hide(flame);
    return {
      lamps,
      moon,
      disc,
      moonGlow,
      eye,
      slit,
      shine,
      flame,
      core,
      sparks,
      carry: 0,
      open: 0,
      moonT: 9,
      back: null,
    };
  }

  /** ...and the Owl's. */
  function buildStorm() {
    const rnd = rng(11),
      mat = creatureMat({ rough: 0.95, emissive: "#3b3358" });
    // from the back to the front: where, how fast it drives past, how much higher it stands, its papers
    const layers = [
      [-3.4, 1.1, 1.5, ["#8f86c4", "#a9a0d8", "#bdb5e6"]],
      [-1.5, 1.9, 0.55, ["#8a63d6", "#c6bdea", "#d8d2f4"]],
      [1.35, 3.0, -0.15, ["#a77bff", "#eae6fb", "#ffffff"]],
    ].map(([z, speed, up, papers], n) => {
      const heads = [];
      for (let x = 0; x < EVERY - 0.6;) {
        const r = 1.1 + rnd() * 1.1;
        heads.push([x + r * 0.7, r, (rnd() - 0.5) * 0.7]);
        x += r * 1.3;
      }
      const g = part(
        [
          // (the front paper first, so nothing behind it has to be painted; only the front bank goes all the way down)
          { p: bank(heads, 0.7, 0, n === 2 ? -15 : -4.4), c: papers[2], z: 0.02 },
          { p: bank(heads, 0.13, 0.85), c: papers[1], z: 0.006 },
          { p: bank(heads, 0, 0.4), c: papers[0], z: -0.008 },
          // (every other head is curled in)
          ...heads.flatMap(([x, r, up], i) =>
            i % 2 && n
              ? Array.from({ length: Math.floor(WIDE / EVERY) }, (_, k) => ({
                  p: curl(x + (k - WIDE / EVERY / 2) * EVERY, up - r * 0.62, r * 0.42, k % 2 ? 1 : -1),
                  c: papers[0],
                  z: 0.012,
                }))
              : [],
          ),
        ],
        mat,
        { depth: 0.12, cast: false },
      );
      g.position.z = z;
      return { g, speed, up, n };
    });
    // (the front bank is drawn first, for the same reason)
    for (const o of [...layers].reverse()) hide(o.g);
    return { layers, mat };
  }

  function prepare(id) {
    if (id === "heron") D ||= buildDark();
    else S ||= buildStorm();
  }

  function onEvent(e) {
    if (!D) return;
    if (e.type === "lightGone") ((D.moonT = 0), (D.back = null));
    else if (e.type === "lightBack") ((D.moonT = 0), (D.back = { x: e.x, y: e.y }));
    else if (e.type === "lampLit" || e.type === "lampCold")
      for (const l of D.lamps) if (Math.abs(l.g.position.x - e.x) < 0.5) l.swv += e.type === "lampLit" ? 7 : 4;
  }

  function darkness(G, b, dt, t) {
    const s = b?.id === "heron" && !b.dead ? b.eclipse : null,
      A = G.def.arena;
    // ---- the lanterns ----
    D.lamps.forEach((o, i) => {
      const l = s && s.t > GREAT.dark.swallow ? s.lamps[i] : null;
      if (l) o.g.position.set(l.x, l.y, -0.75);
      o.up = clamp(o.up + dt * (l ? 1.9 : -2.6) * (l && s.t < GREAT.dark.swallow + i * 0.16 ? 0 : 1), 0, 1);
      o.g.visible = o.up > 0;
      if (!o.g.visible) return;
      o.g.position.y = (A.lamps[i]?.[1] ?? A.floor) - (1 - spring(o.up)) * 3.4;
      // how much of it is left is how high it burns, and it gutters before it goes out
      const left = l ? l.lit : o.lit > 0.5 ? 1 : 0,
        low = left > 0 && left < 3;
      const want =
        left > 0 ? 0.55 + 0.45 * clamp(left / 9, 0, 1) - (low ? 0.25 * (0.5 + 0.5 * Math.sin(t * 23)) : 0) : 0;
      o.lit = damp(o.lit, want, left > 0 ? 14 : 6, dt);
      o.mat.emissiveIntensity = 0.05 + o.lit * 2.4;
      // (cold, it is grey paper)
      o.mat.color.copy(C_COLD).lerp(C_PAPER, Math.min(1, o.lit * 1.6));
      o.light.material.opacity = o.lit * 0.85;
      o.light.scale.setScalar(3.4 + o.lit * 2.2 + Math.sin(t * 9 + i) * 0.12);
      o.swv += (-o.sw * 60 - o.swv * 3.2) * dt;
      o.sw += o.swv * dt;
      o.hung.rotation.z = clamp(o.sw, -0.8, 0.8) + Math.sin(t * 1.3 + i * 2) * 0.03;
    });
    // ---- the moon: down into the beak, and out of it again ----
    D.moonT += dt;
    const k = clamp(D.moonT / (D.back ? 0.7 : GREAT.dark.swallow * 0.75), 0, 1);
    D.moon.visible = !!b && k < 1 && (!!s || !!D.back);
    if (D.moon.visible) {
      const at = D.back || { x: b.head.x + b.face * 0.8, y: b.head.y + 0.3 },
        far = D.back ? k : 1 - k * k,
        turn = far * 2.6;
      D.moon.position.set(at.x + Math.sin(turn) * far * 3.2, at.y + far * 5.5, D.back ? 0.6 : -0.4);
      const size = 0.12 + far * 1.25;
      D.moon.scale.set(size, size, 1);
      D.moonGlow.material.opacity = D.back ? 0.9 * (1 - k) : 0.8;
      // (going back it swells up into light and is gone)
      D.disc.visible = !D.back || k < 0.6;
      if (D.back) D.moon.scale.setScalar(size * (1 + k * 3));
    }
    // ---- its eye ----
    const seen = s ? s.seen : 1;
    const lit = !!b?.glint;
    D.open = damp(D.open, s && seen < 0.7 && s.t > GREAT.dark.swallow ? 1 : 0, 10, dt);
    D.eye.visible = D.open > 0.03;
    if (D.eye.visible && b) {
      // (now and then it blinks; never when it is about to strike)
      const blink = !lit && Math.sin(t * 1.7) > 0.985 ? 0.1 : 1;
      D.eye.position.set(b.head.x + b.face * 0.12, b.head.y + 0.12, 0.7);
      D.eye.rotation.z = -b.face * 0.25;
      D.eye.scale.set(b.face * (lit ? 1.35 : 1), D.open * blink * (lit ? 1.5 : 0.62), 1);
      const c = lit ? (b.glint === "gold" ? C_GOLD : C_VIOLET) : C_EYE;
      D.slit.material.color.copy(c);
      D.shine.material.color.copy(c);
      D.shine.material.opacity = lit ? 0.95 : 0.4;
      D.shine.scale.setScalar(lit ? 3.6 + Math.sin(t * 28) * 0.5 : 1.7);
    }
    // ---- the light Kit carries ----
    const h = G.hero;
    D.carry = damp(D.carry, s?.carry ? 1 : 0, s?.carry ? 9 : 16, dt);
    D.flame.visible = D.carry > 0.03;
    if (D.flame.visible) {
      const x = (h.rx ?? h.x) - h.face * 0.62,
        y = (h.ry ?? h.y) + 0.95;
      // (it trails a little behind)
      D.fx = D.carry < 0.1 ? x : damp(D.fx ?? x, x, 16, dt);
      D.fy = D.carry < 0.1 ? y : damp(D.fy ?? y, y, 16, dt);
      D.flame.position.set(D.fx, D.fy + Math.sin(t * 5) * 0.05, 0.45);
      D.flame.scale.setScalar(D.carry);
      D.core.scale.set(1 + Math.sin(t * 17) * 0.1, 1.25 + Math.sin(t * 13) * 0.14, 1);
      D.sparks.forEach((p, i) => {
        const a = t * 4.2 + (i / 3) * TAU;
        p.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.3, Math.sin(a) * 0.2);
      });
    }
  }

  function tempest(G, b, dt, t) {
    const sea = b?.id === "owl" ? b.sea : 0;
    for (const o of S.layers) {
      o.g.visible = sea > 0.004;
      if (!o.g.visible) continue;
      // (each bank drives past at its own speed; after EVERY it looks the same, so it can jump back unseen)
      const x = stage.view.x,
        off = (((t * o.speed) % EVERY) + EVERY) % EVERY;
      o.g.position.x = Math.floor(x / EVERY) * EVERY + EVERY / 2 - off;
      o.g.position.y = seaTop(G, b) + o.up * sea + Math.sin(t * 1.4 + o.n * 1.9) * 0.14;
    }
  }

  function update(G, dt, t) {
    if (!G.def?.arena) return;
    if (D) darkness(G, G.boss, dt, t);
    if (S) tempest(G, G.boss, dt, t);
  }
  return { update, prepare, onEvent };
}
