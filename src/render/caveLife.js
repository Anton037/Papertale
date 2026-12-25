// Who was in the caves before Kit: pictures painted on their walls in earth colours, stone foxes with candles that wake
// as somebody comes by, paper lanterns hung from the roof, and hot springs with a bather who minds its own business.
import * as GFX from "../engine/index.js";
import { card, ellipsePts, glow, paperMat, rng } from "./paper.js";
import { SHU, SHU_D, SUMI, chochin, chochinPts } from "./motifs.js";
import { into } from "./props.js";
import { Snip, shade } from "./snip.js";
import { clamp, damp } from "./origami.js";

const TAU = Math.PI * 2;
const STONE = "#98a1b5",
  LIME = "#dfe5ec",
  OCHRE = "#d8a05c",
  RUST = "#c0604a",
  COAL = "#262c42";

// ---------- where everything goes ----------
const HALF = { mural: 3.2, lamps: 0.9, fox: 0.95, spring: 1.75 };
const ORDER = [
  "lamps",
  "mural",
  "spring",
  "lamps",
  "fox",
  "mural",
  "lamps",
  "spring",
  "mural",
  "lamps",
  "mural",
  "fox",
];
// (where the ground is warm, water rises wherever there is room for it)
const HOT = ["spring", "lamps", "mural", "spring", "fox", "spring", "mural"];
/**
 * Lay the things of the caves out along their floors, one every nine cells or so. `free(x, y, half, kind)`: may something
 * that wide stand there? Every thing keeps to one level piece of floor with its whole height open above it.
 */
export function layCaves({ caves, tops, free, warm = false }) {
  const order = warm ? HOT : ORDER;
  const spots = [];
  let i = 0;
  for (const [a, b] of caves.runs)
    for (const t of tops) {
      const x0 = Math.max(a, t.x0),
        x1 = Math.min(b, t.x1);
      let x = x0 + 1.5;
      while (x < x1 - 1) {
        const kind = order[i % order.length],
          h = HALF[kind],
          tall = kind === "mural" ? 4 : 3;
        const at = x + h;
        let ok = at + h < x1 - 0.2 && free(at, t.y, h, kind);
        for (let cx = Math.floor(at - h); ok && cx <= at + h; cx++)
          for (let cy = t.y; ok && cy < t.y + tall; cy++) ok = caves.has(cx, cy);
        if (!ok) {
          x += 0.5;
          // (what finds no room in a few cells makes way for something smaller)
          if ((x - x0) % 4 === 1.5) i++;
          continue;
        }
        spots.push({ kind, x: at, y: t.y, h, n: spots.length, roof: caves.roofAt(at) });
        i++;
        x = at + h + 3 + ((spots.length * 7) % 4);
      }
    }
  return spots;
}

// ---------- the wall paintings ----------
/** Draws in its own frame: put(points, colour) at (ox, oy), `k` as large, `f` = -1 mirrored. */
const pen =
  (s, ox, oy, k = 1, f = 1, z = 0.012) =>
  (pts, color, dz = 0) =>
    s.cut(
      pts.map(([x, y]) => [ox + x * k * f, oy + y * k]),
      color,
      z + dz,
    );

/* prettier-ignore */
const RUNNER = [[-0.95, 0.42], [-0.6, 0.5], [-0.42, 0.36], [0.1, 0.42], [0.36, 0.5], [0.44, 0.72], [0.52, 0.56], [0.62, 0.7], [0.66, 0.5], [0.88, 0.38], [0.6, 0.32], [0.48, 0.2], [0.78, 0.02], [0.72, -0.04], [0.34, 0.12], [0.1, 0.16], [-0.2, 0.14], [-0.42, -0.06], [-0.72, -0.02], [-0.72, 0.05], [-0.48, 0.06], [-0.44, 0.22], [-0.62, 0.32]];
/* prettier-ignore */
const FLYER = [[-1, 0.1], [-0.35, 0.22], [-0.1, 0.12], [-0.3, 0.75], [0.02, 0.62], [0.2, 0.14], [0.55, 0.2], [0.9, 0.42], [1.1, 0.4], [0.88, 0.32], [0.6, 0.08], [0.2, -0.02], [0.05, -0.5], [-0.1, -0.02], [-0.4, 0.04]];
/* prettier-ignore */
const STAG = [[-0.7, 0.75], [-0.55, 0.86], [0.2, 0.8], [0.42, 1.1], [0.36, 1.4], [0.24, 1.62], [0.32, 1.64], [0.42, 1.46], [0.52, 1.7], [0.58, 1.68], [0.5, 1.4], [0.56, 1.22], [0.8, 1.1], [0.76, 1.02], [0.56, 1.02], [0.48, 0.6], [0.46, 0], [0.38, 0], [0.34, 0.5], [0.2, 0.5], [-0.42, 0.52], [-0.48, 0.3], [-0.42, 0], [-0.5, 0], [-0.6, 0.3], [-0.62, 0.55]];

const MURALS = [
  // foxes running under the moon
  (s, q) => {
    s.dot(1.5, 2.95, 0.5, LIME, 0.01, 0.5, 18);
    s.dot(1.72, 3.05, 0.42, "#59627c", 0.014, 0.42, 16);
    [
      [-1.35, 1.35, 0.95, OCHRE],
      [0.15, 1.75, 0.8, RUST],
      [1.4, 1.5, 0.62, OCHRE],
    ].forEach(([x, y, k, c]) => {
      const put = pen(s, x, y, k);
      put(RUNNER, c);
      put([[-0.95, 0.42], [-0.6, 0.5], [-0.52, 0.42], [-0.62, 0.34]], LIME, 0.004); // prettier-ignore
      s.dot(x + 0.62 * k, y + 0.47 * k, 0.03, COAL, 0.02, 0.03, 6);
    });
    for (let i = 0; i < 16; i++) s.dot(-2.4 + q() * 4.6, 2.6 + q() * 0.9, 0.03 + q() * 0.03, LIME, 0.012, 0.035, 6);
  },
  // cranes before the sun
  (s, q) => {
    s.dot(-0.9, 2.55, 0.72, RUST, 0.01, 0.72, 20);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      s.strip(-0.9 + Math.cos(a) * 0.82, 2.55 + Math.sin(a) * 0.82, -0.9 + Math.cos(a) * 1.05, 2.55 + Math.sin(a) * 1.05, 0.06, RUST, 0.01, 0.02); // prettier-ignore
    }
    for (const [x, y, k] of [
      [-1.1, 2.1, 0.8],
      [0.6, 2.5, 0.72],
      [1.75, 1.9, 0.6],
    ]) {
      // prettier-ignore
      pen(s, x, y, k)(FLYER, LIME, 0.006);
      s.dot(x + 0.93 * k, y + 0.42 * k, 0.05 * k + 0.01, RUST, 0.024, 0.04, 6);
    }
    for (let i = 0; i < 9; i++) {
      // reeds along the foot
      const x = -2.2 + i * 0.5 + q() * 0.2;
      s.strip(x, 0.9, x + 0.12, 1.4 + q() * 0.4, 0.05, OCHRE, 0.012, 0.015);
    }
  },
  // the stag, and the marks of those who painted it
  (s, q) => {
    pen(s, -0.9, 1.15, 1.25)(STAG, RUST);
    pen(s, 0.75, 1.15, 0.8, -1)(STAG, OCHRE);
    for (let i = 0; i < 5; i++) s.dot(-1.35 + i * 0.22, 2.0 + (i % 2) * 0.12, 0.04, LIME, 0.02, 0.04, 6);
    for (const [x, y, a] of [
      [1.75, 2.7, 0.3],
      [2.15, 1.9, -0.2],
      [1.6, 1.5, 0.1],
    ]) {
      // prettier-ignore
      // a paw print: the pad and four toes
      const c = q() < 0.5 ? LIME : OCHRE,
        P = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v];
      s.dot(...P(0, 0), 0.15, c, 0.012, 0.12, 9);
      for (let i = 0; i < 4; i++)
        s.dot(...P(-0.18 + i * 0.12, 0.2 + (i === 1 || i === 2 ? 0.07 : 0)), 0.05, c, 0.012, 0.07, 7);
    }
  },
  // the mountain, the wave and a little boat with a lantern
  (s) => {
    const put = pen(s, 0, 0);
    put([[-0.4, 1.4], [0.85, 3.1], [1.1, 3.15], [2.4, 1.4]], shade(LIME, 0.62)); // prettier-ignore
    put([[0.45, 2.55], [0.85, 3.1], [1.1, 3.15], [1.5, 2.58], [1.25, 2.68], [1.05, 2.45], [0.8, 2.7]], LIME, 0.004); // prettier-ignore
    put([[-2.5, 1.0], [-2.4, 1.9], [-1.9, 2.6], [-1.1, 2.75], [-0.6, 2.35], [-0.62, 2.0], [-0.85, 2.2], [-1.0, 1.95], [-1.2, 2.2], [-1.4, 1.9], [-1.35, 1.45], [-0.8, 1.15], [2.4, 1.2], [2.4, 0.95]], OCHRE, 0.006); // prettier-ignore
    for (let i = 0; i < 6; i++)
      s.dot(-0.65 + i * 0.05 - i * i * 0.06, 2.3 + i * 0.1 - i * i * 0.004, 0.06, LIME, 0.024, 0.06, 7);
    put([[0.4, 1.35], [0.65, 1.12], [1.4, 1.12], [1.7, 1.4], [1.35, 1.25], [0.7, 1.25]], RUST, 0.01); // prettier-ignore
    s.strip(1.05, 1.2, 1.05, 1.75, 0.04, RUST, 0.024);
    s.dot(1.05, 1.62, 0.11, LIME, 0.03, 0.14, 8);
  },
];
function mural(n, q) {
  const s = new Snip();
  MURALS[n % MURALS.length](s, q);
  // the years have taken flakes off it
  for (let i = 0; i < 26; i++) {
    const x = -2.4 + q() * 4.8,
      y = 1 + q() * 2.4,
      w = 0.03 + q() * 0.08;
    s.flat([[x - w, y], [x, y - w * 0.8], [x + w, y + w * 0.2], [x + w * 0.2, y + w]], "#636c87", 0.036); // prettier-ignore
  }
  return s.mesh();
}

// ---------- a stone fox ----------
function stoneFox(q) {
  const g = new GFX.Group(),
    s = new Snip(),
    dark = shade(STONE, 0.7),
    pale = shade(STONE, 1.22);
  // its pedestal, in two steps, a moss cushion on the lower one
  const block = (x0, x1, y0, y1, c, d) => {
    const m = card([[x0, y0], [x1, y0], [x1 - 0.03, y1], [x0 + 0.03, y1]], c, { depth: d, amp: 0.015 }); // prettier-ignore
    m.position.z = -d / 2;
    g.add(m);
  };
  block(-0.78, 0.78, 0, 0.26, dark, 0.7);
  block(-0.58, 0.58, 0.26, 0.62, shade(STONE, 0.86), 0.5);
  for (let i = 0; i < 6; i++)
    s.dot(-0.62 + q() * 1.2, 0.27, 0.07 + q() * 0.07, i % 2 ? "#6f8f63" : "#86a676", 0.3, 0.045, 7);
  for (const x of [-0.32, 0, 0.32]) s.strip(x, 0.34, x, 0.54, 0.045, dark, 0.262);
  // sitting upright, looking down the way it guards: every face catches the light on its own
  const body = card([[-0.34, 0.62], [-0.44, 0.95], [-0.2, 1.5], [0.02, 1.72], [0.26, 1.5], [0.3, 0.62]], STONE, { depth: 0.26, amp: 0 }); // prettier-ignore
  body.position.z = -0.13;
  g.add(body);
  const z = 0.136;
  s.face([-0.34, 0.62, z], [-0.02, 0.62, z], [-0.24, 1.1, z + 0.14], dark);
  s.face([-0.44, 0.95, z], [-0.34, 0.62, z], [-0.24, 1.1, z + 0.14], shade(STONE, 0.9));
  s.face([-0.44, 0.95, z], [-0.24, 1.1, z + 0.14], [-0.2, 1.5, z], STONE);
  s.face([-0.02, 0.62, z], [0.02, 1.5, z + 0.1], [-0.24, 1.1, z + 0.14], shade(STONE, 0.8));
  s.face([0.02, 1.5, z + 0.1], [0.3, 0.62, z], [0.26, 1.5, z], pale);
  s.face([0.02, 1.5, z + 0.1], [-0.02, 0.62, z], [0.3, 0.62, z], shade(STONE, 1.06));
  // the tail standing up behind it like a flame
  s.cut([[-0.4, 0.66], [-0.78, 0.9], [-0.8, 1.35], [-0.58, 1.86], [-0.62, 1.4], [-0.46, 1.1], [-0.36, 0.95]], shade(STONE, 0.94), 0.05); // prettier-ignore
  s.cut(
    [
      [-0.8, 1.35],
      [-0.58, 1.86],
      [-0.62, 1.4],
      [-0.7, 1.28],
    ],
    pale,
    0.056,
  );
  // the head: muzzle, cheek, brow and two ears
  s.face([0.0, 1.62, z + 0.06], [0.36, 1.5, z + 0.1], [0.14, 1.95, z + 0.1], STONE);
  s.face([0.36, 1.5, z + 0.1], [0.68, 1.68, z + 0.06], [0.14, 1.95, z + 0.1], pale);
  s.face([0.36, 1.5, z + 0.1], [0.62, 1.56, z + 0.05], [0.68, 1.68, z + 0.06], dark);
  s.face([0.0, 1.62, z + 0.06], [0.14, 1.95, z + 0.1], [-0.12, 1.98, z + 0.04], shade(STONE, 0.86));
  s.face([-0.12, 1.96, z + 0.04], [0.06, 1.95, z + 0.09], [-0.1, 2.34, z + 0.02], shade(STONE, 0.82));
  s.face([0.06, 1.95, z + 0.09], [0.24, 1.9, z + 0.08], [0.16, 2.32, z + 0.04], pale);
  s.flat([[0.62, 1.6], [0.7, 1.68], [0.62, 1.7]], COAL, z + 0.12); // prettier-ignore
  // its red bib, faded, and a bell on it
  s.flat([[-0.14, 1.56], [0.32, 1.46], [0.24, 1.14], [0.05, 1.04], [-0.12, 1.2]], "#c4513f", z + 0.16, 0.2, 0.2); // prettier-ignore
  s.flat([[-0.12, 1.2], [0.05, 1.04], [0.24, 1.14], [0.235, 1.18], [0.05, 1.09], [-0.12, 1.25]], "#f0d9a8", z + 0.166); // prettier-ignore
  s.dot(0.1, 1.4, 0.06, "#d9ad54", z + 0.18, 0.06, 9);
  s.strip(0.1, 1.38, 0.1, 1.34, 0.02, SUMI, z + 0.186);
  // two candles on the step
  for (const x of [-0.69, 0.69]) {
    s.strip(x, 0.26, x, 0.6, 0.075, SHU, 0.37, 0.095); // (a red one, wider at its head)
    s.flat([[x - 0.05, 0.6], [x + 0.05, 0.6], [x + 0.045, 0.5], [x + 0.02, 0.57]], "#fffaf0", 0.374); // prettier-ignore
  }
  g.add(s.mesh());
  const mat = paperMat("#8b8f8a", { emissive: "#ffb648", emissiveIntensity: 0 }).clone();
  const eye = card([[0.24, 1.76], [0.32, 1.72], [0.42, 1.77], [0.32, 1.8]], "#8b8f8a", { depth: 0.01, amp: 0, mat, edge: false, cast: false }); // prettier-ignore
  eye.position.z = z + 0.12;
  g.add(eye);
  const flames = [-0.69, 0.69].map((x) => {
    const f = new GFX.Group(),
      m = card([[-0.05, 0.02], [0, -0.01], [0.05, 0.02], [0.04, 0.09], [0, 0.22], [-0.04, 0.1]], "#ffd27a", { depth: 0.01, amp: 0, edge: false, cast: false, mat: paperMat("#ffe2a0", { emissive: "#ff9a34", emissiveIntensity: 1.8 }) }); // prettier-ignore
    f.add(m);
    f.position.set(x, 0.61, 0.385);
    f.userData.hinged = true;
    g.add(f);
    return f;
  });
  const light = glow("#ffb45c", 2.4, 0);
  light.position.set(0, 0.8, 0.5);
  g.add(light);
  let lit = 0;
  g.userData.life = (t, dt, near) => {
    lit = damp(lit, near < 3.4 ? 1 : near > 9 ? 0 : lit, 2.2, dt);
    mat.emissiveIntensity = lit * 2.2;
    light.material.opacity = lit * (0.42 + Math.sin(t * 9) * 0.03 + Math.sin(t * 13.7) * 0.03);
    light.visible = lit > 0.02;
    flames.forEach((f, i) => {
      f.visible = lit > 0.02;
      f.scale.set(
        Math.max(0.02, lit) * (1 + Math.sin(t * 11 + i) * 0.1),
        Math.max(0.02, lit) * (1 + Math.sin(t * 8.3 + i * 2) * 0.16),
        1,
      );
      f.rotation.z = Math.sin(t * 3.1 + i * 2) * 0.12;
    });
  };
  return g;
}

// ---------- lanterns on ropes ----------
function lantern(rope, q) {
  // (it hangs from (0, 0): the rope, then the body)
  const g = new GFX.Group(),
    s = new Snip(),
    red = q() < 0.6,
    y1 = -rope,
    y0 = y1 - 0.78;
  s.strip(0, 0.3, 0, y1 + 0.08, 0.035, "#2f2a35", 0);
  for (let y = 0; y > y1; y -= 0.5) s.strip(-0.03, y - 0.02, 0.03, y + 0.02, 0.05, "#7d6a4b", 0.004);
  s.dot(0, y1 + 0.12, 0.06, SHU, 0.01, 0.06, 7);
  const at = [0, y0, y1, 0.31],
    mat = paperMat(red ? "#dd5a44" : "#f2dfb2", {
      emissive: red ? "#ff6a34" : "#ffb347",
      emissiveIntensity: 1.1,
    }).clone();
  const body = card(chochinPts(...at), "#e8604a", { depth: 0.14, amp: 0, mat });
  body.castShadow = false;
  body.position.z = -0.07;
  g.add(body);
  chochin(into(s), ...at, 0.08, { mon: red ? "#fff1d8" : SHU_D });
  g.add(s.mesh());
  const gl = glow(red ? "#ff9a5c" : "#ffc56b", 2.6, 0.5);
  gl.position.set(0, (y0 + y1) / 2, 0.3);
  gl.material.reach = 4;
  g.add(gl);
  g.userData.hinged = true;
  const ph = q() * 7;
  let a = 0,
    v = 0,
    was = null;
  g.userData.life = (t, dt, near, hero, dx) => {
    // a pendulum: slower the longer its rope, pushed by whoever runs past under it
    const speed = was === null || dt <= 0 ? 0 : clamp((dx - was) / dt, -14, 14);
    was = dx;
    if (Math.abs(dx) < 0.9 && hero) v += speed * dt * 0.35;
    v += (-a * (9.8 / (rope + 0.8)) - v * 0.7) * dt;
    a = clamp(a + v * dt, -0.5, 0.5);
    g.rotation.z = a + Math.sin(t * 0.8 + ph) * 0.018;
    const f = 1 + Math.sin(t * 7 + ph) * 0.04 + Math.sin(t * 3.1 + ph * 2) * 0.05;
    mat.emissiveIntensity = 1.1 * f;
    gl.material.opacity = 0.5 * f;
  };
  return g;
}

// ---------- a hot spring ----------
function spring(q, bather) {
  const g = new GFX.Group(),
    back = new Snip(),
    s = new Snip();
  const stone = (sn, x, y, w, h, z) => {
    const pts = [],
      turn = q() * TAU;
    for (let i = 0; i < 7; i++) {
      const a = turn + (i / 7) * TAU,
        e = 0.85 + q() * 0.25;
      pts.push([x + Math.cos(a) * w * e, Math.max(-0.02, y + Math.sin(a) * h * e)]);
    }
    sn.lump(pts, ["#8d97ab", "#7a8398", "#a3acbd"][Math.floor(q() * 3)], z, 0.16, q, x - w * 0.15, y + h * 0.3);
  };
  for (let i = 0; i < 7; i++) stone(back, -1.35 + i * 0.45, 0.42, 0.27, 0.2 + q() * 0.1, -0.5);
  // the water: milky blue, lighter towards the middle, rings on it
  back.flat(ellipsePts(0, 0.36, 1.45, 0.24, 20), "#5fb7bd", -0.26, 0, 0.8);
  back.flat(ellipsePts(0.05, 0.36, 1.15, 0.17, 18), "#86d0cf", -0.254, 0, 0.8);
  back.flat(ellipsePts(0.1, 0.37, 0.7, 0.09, 16), "#b6e6de", -0.248, 0, 0.8);
  for (let i = 0; i < 8; i++)
    stone(s, -1.5 + i * 0.43, 0.13 + (i === 0 || i === 7 ? 0.1 : 0), 0.29, 0.2 + q() * 0.06, 0.12);
  // a wooden pail and ladle on the rim
  s.flat([[1.12, 0.32], [1.42, 0.32], [1.47, 0.62], [1.07, 0.62]], "#b98a54", 0.32); // prettier-ignore
  for (const y of [0.38, 0.54]) s.strip(1.08, y, 1.45, y, 0.035, "#6c4a2c", 0.324);
  s.flat(ellipsePts(1.27, 0.62, 0.2, 0.04, 10), "#7c5833", 0.326);
  s.strip(1.22, 0.62, 0.94, 0.86, 0.03, "#caa46e", 0.33);
  g.add(back.mesh(), s.mesh());
  let life = () => {};
  if (bather) {
    // a snow monkey, up to its chest in it, a folded towel on its head
    const m = new GFX.Group(),
      f = new Snip(),
      fur = "#b9a48c",
      furD = "#94806b",
      skin = "#d9826e";
    f.cut([[-0.4, 0], [-0.42, 0.28], [-0.24, 0.5], [0.24, 0.5], [0.42, 0.28], [0.4, 0]], furD, 0); // prettier-ignore
    for (let i = 0; i < 9; i++) f.leaf(-0.34 + i * 0.085, 0.42 - Math.abs(i - 4) * 0.035, 0.24, -Math.PI / 2 + (i - 4) * 0.09, i % 2 ? fur : shade(fur, 0.9), 0.01, 0.3); // prettier-ignore
    const head = new GFX.Group(),
      h = new Snip();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      h.leaf(Math.cos(a) * 0.2, 0.24 + Math.sin(a) * 0.19, 0.16, a, i % 2 ? fur : shade(fur, 0.88), 0, 0.4);
    }
    h.dot(0, 0.24, 0.26, fur, 0.02, 0.25, 14);
    h.flat([[-0.17, 0.32], [0, 0.29], [0.17, 0.32], [0.16, 0.16], [0.08, 0.05], [-0.08, 0.05], [-0.16, 0.16]], skin, 0.03); // prettier-ignore
    h.strip(-0.035, 0.15, -0.02, 0.14, 0.02, "#8a4438", 0.036);
    h.strip(0.02, 0.14, 0.035, 0.15, 0.02, "#8a4438", 0.036);
    h.strip(-0.06, 0.09, 0.06, 0.09, 0.016, "#8a4438", 0.036);
    for (const k of [-1, 1]) h.dot(k * 0.1, 0.17, 0.035, "#e8a08c", 0.034, 0.025, 7);
    // the towel
    h.flat([[-0.15, 0.44], [0.16, 0.45], [0.16, 0.53], [-0.15, 0.53]], "#f8f4ea", 0.05, 0, 0.3); // prettier-ignore
    h.flat([[-0.16, 0.53], [0.15, 0.53], [0.13, 0.6], [-0.15, 0.61]], "#e6e2d6", 0.046); // prettier-ignore
    h.strip(-0.15, 0.485, 0.16, 0.49, 0.02, "#5f84b8", 0.054);
    head.add(h.mesh());
    // its eyes: closed lines, and open ones for when somebody comes by
    const shut = new GFX.Group(),
      open = new GFX.Group(),
      a = new Snip(),
      b = new Snip();
    for (const k of [-1, 1]) {
      a.strip(k * 0.12, 0.25, k * 0.08, 0.235, 0.018, SUMI, 0.038);
      a.strip(k * 0.08, 0.235, k * 0.04, 0.25, 0.018, SUMI, 0.038);
    }
    b.dot(0.075, 0.245, 0.032, SUMI, 0.038, 0.036, 8);
    b.dot(0.085, 0.255, 0.01, "#ffffff", 0.042, 0.01, 5);
    b.strip(-0.12, 0.25, -0.04, 0.25, 0.018, SUMI, 0.038);
    shut.add(a.mesh());
    open.add(b.mesh());
    head.add(shut, open);
    for (const o of [head, shut, open, m]) o.userData.hinged = true;
    m.add(f.mesh(), head);
    head.position.y = 0.42;
    m.position.set(-0.35, 0.34, -0.2);
    g.add(m);
    let look = 0;
    life = (t, dt, near, hero, dx) => {
      look = damp(look, near < 3 ? 1 : 0, 5, dt);
      m.position.y = 0.34 + Math.sin(t * 1.1) * 0.018;
      head.rotation.z = Math.sin(t * 0.55) * 0.05 * (1 - look) - clamp(dx * 0.05, -0.14, 0.14) * look;
      head.position.y = 0.42 + Math.sin(t * 1.1 - 0.5) * 0.012;
      shut.visible = look < 0.5;
      open.visible = !shut.visible;
    };
  }
  // its steam: a few soft wisps, thin enough to see anything through them
  const wisps = [0, 1, 2].map((i) => {
    const p = glow("#e8f3f5", 1, 0.2);
    p.material.additive = false;
    g.add(p);
    return { p, ph: i / 3, x: (i - 1) * 0.75 };
  });
  g.userData.life = (t, dt, ...a) => {
    for (const w of wisps) {
      const k = (t * 0.16 + w.ph) % 1;
      w.p.position.set(w.x + Math.sin(t * 0.7 + w.ph * 9) * 0.16, 0.5 + k * 1.7, 0.1);
      w.p.scale.set(0.9 + k * 1.1, 1 + k * 1.3, 1);
      w.p.material.opacity = Math.sin(k * Math.PI) * 0.24;
    }
    life(t, dt, ...a);
  };
  return g;
}

/** Build everything of `spots`. `still(o)`: it never moves; `move(o)`: parts of it do. */
export function createCaveLife({ spots, G, back, still, move, anims }) {
  let murals = 0,
    springs = 0;
  for (const p of spots) {
    const q = rng(p.x * 9.7 + p.y * 3 + 1);
    const living = [];
    if (p.kind === "mural") {
      const m = mural(murals++, q);
      const k = clamp((p.roof - p.y) / 3.7, 1, 1.35);
      m.scale.set(k, k, 1);
      m.position.set(p.x, p.y - 0.1 - (k - 1) * 0.8, back + 0.012);
      still(m);
    } else if (p.kind === "lamps") {
      const room = p.roof - p.y;
      for (const [dx, dz, up] of [
        [-0.5, 0.35, 0],
        [0.55, 0.55, 0.55],
      ]) {
        // (its foot stays well over the head of whoever walks under it)
        const o = lantern(clamp(room - 2.9 - 0.78 - up, 0.25, 5), q);
        o.position.set(p.x + dx, p.roof, back + dz);
        move(o);
        living.push(o);
      }
    } else {
      const o = p.kind === "fox" ? stoneFox(q) : spring(q, springs++ % 2 === 0);
      o.position.set(p.x, p.y, back + (p.kind === "fox" ? 0.5 : 0.75));
      // (it looks the way Kit comes from)
      if (p.kind === "fox" && p.n % 2) o.scale.x = -1;
      move(o);
      living.push(o);
    }
    for (const o of living)
      anims.push((t, dt) => {
        const h = G.hero,
          dx = h.x - o.position.x;
        if (dt > 0 && Math.abs(dx) > 24) return;
        o.userData.life(t, dt, Math.hypot(dx, h.y - p.y), Math.abs(h.y - p.y) < 4, dx);
      });
  }
}
