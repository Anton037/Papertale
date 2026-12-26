// The picture of Kit finishing somebody (game/takes.js says how, and when): how the fox holds itself for each way, what
// becomes of the paper figure it does it to, and what is painted for it: a moon to leap before, nine tails, a pool of ink
// in the page, a crane folded out of a fighter. And the red seal over whoever stands there with its guard down. All of it
// is made with the page, hidden, and only moved here.
import * as GFX from "../engine/index.js";
import { clamp, creatureMat, damp, part } from "./origami.js";
import { ellipsePts, glow, keep, shapeOf } from "./paper.js";
import { ensoGeo, strokeMat, thrustGeo } from "./brushwork.js";
import { INK, PAINT, dyed } from "./heroInk.js";
import { SUMI } from "./motifs.js";
import { KANJI } from "../kanji.js";
import { TAKE, TAKES } from "../game/takes.js";

const { sin, cos, max, min, abs, PI } = Math;
const TAU = PI * 2;
const mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => k * k * (3 - 2 * k);
const out = (k) => 1 - (1 - k) * (1 - k);
const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
/** Up from a to b, and down again from c to d. */
const hump = (t, a, b, c, d) => ease(span(t, a, b)) * (1 - ease(span(t, c, d)));
const LYING = 1.42; // (as in falls.js)

// ---------- Kit ----------
/**
 * How Kit holds itself in between, when none of its own moves does that. `set(b, y, hd, tl, hf, kf, hh, kh, spread)`:
 * body, height, head, tail; front hip and knee, hind hip and knee. Returns how fast the limbs get there, or 0 to leave
 * them as they are.
 */
export function takePose(T, P, set, t) {
  const u = T.t;
  switch (T.way) {
    case "iai":
      // (low, its back to them, one paw still out in front: and it doesn't look round)
      if (u < 0.27) return 0;
      set(-0.2, 0.225, 0.22, mix(-0.9, -1.15, span(u, 0.3, 0.6)), 0.95, -0.25, -0.85, 0.05, 0.16);
      return 38;
    case "sky":
      if (u < 0.92 || u > 1.12) return 0;
      set(0.05, 0.28, -0.25, -0.4, 0.5, -0.5, 0.3, -0.9);
      return 24;
    case "mallet":
      // up it goes, everything drawn back over its head
      if (u > 0.1 && u < 0.48) {
        set(0.5, 0.28, 0.1, -0.6, 1.5, -0.6, -0.5, -0.5);
        return 30;
      }
      if (u > 0.66 && u < 0.86) {
        set(0.2, 0.28, -0.2, 0.7, 1.1, -1.3, 0.9, -1.3);
        return 26;
      }
      return 0;
    case "toss": {
      if (u < 0.16) return 0;
      // the tail has them: down in front, the hindquarters under them, and heave
      const k = ease(span(u, 0.24, 0.44)),
        up = ease(span(u, 0.66, 0.85));
      if (up >= 1) return 0;
      set(mix(-0.05 - 0.42 * k, 0, up), mix(0.24 - 0.03 * k, 0.28, up), mix(0.1 + 0.25 * k, 0.1, up), mix(mix(0.5, -1.75, k), -0.2, up), 0.6, -0.5 - 0.3 * k * (1 - up), -0.5 - 0.35 * k, -0.1); // prettier-ignore
      return 40;
    }
    case "push": {
      if (u < 0.46) return 0;
      // one paw up, a moment's thought, and a poke
      const lift = ease(span(u, 0.48, 0.66)),
        poke = hump(u, 0.8, 0.85, 0.95, 1.1),
        down = 1 - ease(span(u, 0.98, 1.15));
      set(0.3 * lift * down + 0.05 * poke, 0.28, (0.16 - 0.3 * poke) * down, -0.3 + sin(t * 5) * 0.16, 0, 0, 0, 0, 0);
      P.hip[2] = (1.55 + 0.3 * poke) * lift * down;
      P.up[2] = 0.05 * lift * down;
      P.knee[2] = (-1.1 + 1.1 * poke) * lift * down;
      P.x = 0.17 * poke;
      return 32;
    }
    case "top":
      if (u < 0.42) return 0;
      // it looks on, and its head goes round with them
      set(
        0.06,
        0.27,
        0.1 + sin(u * 15) * 0.16 * (1 - span(u, 0.8, 1.2)),
        -0.25 + sin(t * 4) * 0.2,
        0.1,
        -0.05,
        -0.12,
        0,
      );
      return 16;
    case "crane": {
      if (u < 0.72) return 0;
      const k = ease(span(u, 0.72, 0.95));
      set(0.1 * k, 0.28, 0.42 * k, -0.35 * k, 0.05, 0, 0, 0, 0);
      return 18;
    }
    case "moon":
      if (u < 0.32) return 0;
      if (u < 0.74) {
        // up, drawn out long
        set(0.62, 0.28, -0.1, 0.85, 1.15, -0.35, -1.1, 0.05);
        return 26;
      }
      if (u < 1.14) {
        // there it hangs: rolled up, the tail lifted over it like a blade
        const k = ease(span(u, 0.74, 1.08));
        set(mix(0.3, 0.12, k), 0.28, mix(-0.05, -0.3, k), mix(0.2, -1.7, k), 0.9, -1.4, 0.4, -1.45, 0.2);
        return 20;
      }
      if (u < 1.24) {
        set(-0.1, 0.28, 0.2, 0.4, 1.3, 0, -1.3, 0.1);
        return 90;
      }
      set(-0.26, 0.2, 0.26, mix(-0.8, -1.2, span(u, 1.3, 1.8)), 1.05, -0.4, -0.9, 0.05, 0.2);
      return 34;
    case "tails": {
      if (u < 0.2) return 0;
      const grow = ease(span(u, 0.2, 0.7)),
        lash = ease(span(u, 0.96, 1.06)),
        rest = ease(span(u, 1.68, 2.05));
      // it stands up tall under them, and then every one of them goes where it looks
      set(mix(mix(0, 0.2, grow), -0.3, lash) * (1 - rest), mix(0.29, 0.22, lash * (1 - rest)), mix(mix(0, 0.05, grow), 0.3, lash) * (1 - rest), -0.5, mix(0.05, 0.75, lash * (1 - rest)), -0.12 * lash, mix(-0.1, -0.75, lash * (1 - rest)), 0, 0.12); // prettier-ignore
      return lash && !rest ? 55 : 16;
    }
    case "sink":
      if (u < 0.52) return 0;
      // it sits down to watch, and gets up before it is quite over
      {
        const sit = hump(u, 0.55, 0.8, 1.72, 1.92);
        set(0.32 * sit, 0.28 - 0.08 * sit, -0.05 - 0.35 * span(u, 0.8, 1.7) * sit, 0.2 * sit + sin(t * 6) * 0.16, 0, 0, 1.3 * sit, -0.2 * sit, 0); // prettier-ignore
      }
      return 17;
  }
  return 0;
}
/** ...and how the whole of it is tilted, turned and moved for that: { a, spin, sx, sy }, or null. */
const lean = { a: 0, spin: 0, sx: 1, sy: 1 };
export function takeLean(T) {
  const u = T.t;
  lean.a = lean.spin = 0;
  lean.sx = lean.sy = 1;
  switch (T.way) {
    case "mallet":
      // (once over backwards as it springs off them again)
      if (u > 0.66 && u < 0.9) lean.spin = TAU * ease(span(u, 0.66, 0.9));
      lean.a = 0.35 * hump(u, 0.12, 0.3, 0.42, 0.5);
      break;
    case "sky":
      if (u > 0.92) lean.spin = -TAU * ease(span(u, 0.9, 1.12));
      break;
    case "moon":
      if (u > 0.32 && u < 0.78) lean.spin = -TAU * ease(span(u, 0.36, 0.78));
      if (u > 1.12 && u < 1.23) lean.a = -0.95;
      break;
  }
  return lean;
}

// ---------- the fighter ----------
/** What becomes of the figure in Kit's hands, laid over the pose it is in. `x`, `y`: where it stands. */
export function takenLook(T, e, v, R, x, y) {
  const u = T.t,
    side = Math.sign(R.scale.x) || 1,
    mid = e.h * 0.55;
  /** Turned about its own middle. */
  const roll = (a) => {
    R.rotation.z = a;
    R.position.x = x + sin(a) * mid;
    R.position.y = y + mid - cos(a) * mid;
  };
  let white = 0;
  switch (T.way) {
    case "iai":
      // a shiver as it goes through them, and then nothing
      if (u > 0.17) R.position.x += sin(u * 90) * 0.05 * (1 - span(u, 0.17, 0.32));
      white = hump(u, 0.18, 0.2, 0.2, 0.32);
      break;
    case "sky": {
      // (back over from the first blow, and round and round from the second)
      const a = 0.9 * out(span(u, 0.1, 0.42)) + 0.35 * span(u, 0.42, 0.5) + (TAU - 1.25) * span(u, 0.5, 0.94);
      roll(-T.dir * a);
      R.scale.y *= 1 + 0.22 * hump(u, 0.1, 0.16, 0.2, 0.4);
      white = hump(u, 0.1, 0.12, 0.13, 0.22) + hump(u, 0.5, 0.52, 0.53, 0.62);
      break;
    }
    case "mallet": {
      // it sees it coming, and gets smaller and smaller
      const k = ease(span(u, 0.2, 0.55));
      R.scale.x *= 1 + 0.12 * k;
      R.scale.y *= 1 - 0.2 * k;
      R.position.x += sin(u * 70) * 0.025 * k;
      break;
    }
    case "toss": {
      const k = span(u, 0.26, 0.64);
      roll(T.dir * (LYING * ease(k) + TAU * ease(k)) - T.dir * 0.18 * hump(u, 0.14, 0.24, 0.26, 0.34));
      break;
    }
    case "push":
      R.rotation.z = sin(u * 9) * 0.07 * (1 - span(u, 0.7, 0.8)) - T.dir * 0.12 * span(u, 0.83, 0.88);
      break;
    case "top": {
      // full tilt at once, then slower, and it begins to stagger as it runs down
      const a = 34 * (u - 0.1) - 13 * max(0, u - 0.1) ** 2,
        reels = ease(span(u, 0.8, 1.2));
      if (u < 0.1) break;
      const c = cos(a);
      R.scale.x = side * (abs(c) < 0.1 ? 0.1 * (Math.sign(c) || 1) : c);
      R.rotation.z = sin(u * 13) * (0.05 + 0.24 * reels);
      R.position.x = x + sin(u * 6.5) * (0.05 + 0.2 * reels);
      R.position.y = y + 0.05 * (1 - reels);
      white = hump(u, 0.1, 0.12, 0.13, 0.2);
      break;
    }
    case "crane": {
      // in half, in half again, and once more: each with the flat of the tail
      const a = out(span(u, 0.14, 0.24)),
        b = out(span(u, 0.33, 0.43)),
        c = ease(span(u, 0.5, 0.6)),
        sx = mix(mix(mix(1, 0.5, a), 0.62, b), 0.05, c),
        sy = mix(mix(mix(1, 1.04, a), 0.48, b), 0.05, c);
      R.scale.set(side * sx, sy, 1);
      R.rotation.z = -T.dir * 0.12 * hump(u, 0.33, 0.38, 0.42, 0.55);
      R.position.y = y + (0.45 * b + 0.4 * c) * min(1.2, e.h * 0.6);
      R.visible = c < 1;
      white = 0.55 * (hump(u, 0.13, 0.16, 0.18, 0.28) + hump(u, 0.32, 0.35, 0.37, 0.47) + c);
      break;
    }
    case "moon":
      if (u > 1.16) R.position.x += sin(u * 90) * 0.06 * (1 - span(u, 1.16, 1.4));
      white = hump(u, 1.16, 1.18, 1.19, 1.4);
      break;
    case "tails": {
      if (u < 0.98) break;
      roll(-T.dir * 0.22 + sin(u * 47) * 0.09);
      R.position.x += sin(u * 61) * 0.06;
      white = 0.35 * abs(sin(u * 40)) * (1 - span(u, 1.3, 1.4)) + ease(span(u, 1.36, 1.6));
      break;
    }
    case "sink":
      if (u > 0.55) R.rotation.z = sin(u * 9) * 0.13;
      break;
  }
  white = min(1, white);
  v.mat.emissive.setRGB(white, white * 0.97, white * 0.9);
}

// ---------- what is painted for it ----------
const rgb = (h) => new GFX.Color(h).toArray([], 0);
const PITCH = { rim: rgb("#8f86c8"), body: rgb("#221b38"), deep: rgb("#0d0a18") }; // the ink the page itself is written in
const RIBBONS = 9,
  ALONG = 20; // places along a ribbon

export function createTakes(stage) {
  const root = new GFX.Group();
  stage.scene.add(root);
  const add = (o, z = 0, to = root) => {
    o.visible = false;
    o.position.z = z;
    to.add(o);
    return o;
  };

  // the evening that falls behind an execution: over the backdrop, and behind everything that stands on the page
  const dusk = add(
    new GFX.Mesh(
      new GFX.PlaneGeometry(1, 1),
      new GFX.UnlitMaterial({ color: "#1b1f45", transparent: true, depthWrite: false }),
    ),
    -2.5,
  );
  dusk.renderOrder = -1;
  // the moon, drawn with one turn of the brush and then filled
  const moon = add(new GFX.Group(), -0.75);
  const disc = new GFX.Mesh(
      new GFX.CircleGeometry(1, 48),
      new GFX.UnlitMaterial({ color: "#fff1c9", transparent: true, depthWrite: false }),
    ),
    seas = new GFX.Mesh(
      new GFX.ShapeGeometry([
        shapeOf(ellipsePts(-0.3, 0.28, 0.27, 0.2, 14, 0.3)),
        shapeOf(ellipsePts(0.3, -0.14, 0.33, 0.21, 14, -0.4)),
        shapeOf(ellipsePts(-0.18, -0.42, 0.17, 0.1, 10, 0.1)),
      ]),
      new GFX.UnlitMaterial({ color: "#eed79c", transparent: true, depthWrite: false }),
    ),
    rim = new GFX.Mesh(ensoGeo(0.98, 1.1, 64), strokeMat(SUMI)),
    halo = glow("#ffe9b0", 5.2, 0.5);
  seas.position.z = 0.01;
  rim.position.z = 0.02;
  halo.position.z = -0.05;
  moon.add(halo, disc, seas, rim);

  // the tails, and whatever else comes out of the page as a long lick of ink: one mesh, laid afresh every frame
  const corners = RIBBONS * ALONG * 3,
    pos = new Float32Array(corners * 3),
    col = new Float32Array(corners * 4),
    ix = [];
  for (let s = 0; s < RIBBONS; s++)
    for (let i = 0; i < ALONG - 1; i++) {
      const a = (s * ALONG + i) * 3;
      for (const q of [a, a + 1]) ix.push(q, q + 1, q + 3, q + 1, q + 4, q + 3);
    }
  const geo = new GFX.Geometry(),
    posA = new GFX.Attribute(pos, 3),
    colA = new GFX.Attribute(col, 4);
  geo.setAttribute("position", posA);
  geo.setAttribute("color", colA);
  geo.setIndex(ix);
  const licks = add(
    new GFX.Mesh(geo, new GFX.UnlitMaterial({ vertexColors: true, side: GFX.DOUBLE, transparent: true })),
  );
  licks.everywhere = true; // (its corners move, and it is never far away)
  let used = 0;
  const at = [0, 0],
    next = [0, 0];
  /** One lick: `line(u, out)` is where it runs, `wide(u)` how broad it is there, `k` how much of it is out. */
  function lick(line, wide, z, k, ink, alpha = 1) {
    if (k <= 0.02 || used >= RIBBONS) return;
    const s = used++ * ALONG;
    for (let i = 0; i < ALONG; i++) {
      const u = (i / (ALONG - 1)) * k;
      line(u, at);
      line(min(1, u + 0.02), next);
      if (u > 0.98) line(u - 0.02, next);
      const f = u > 0.98 ? -1 : 1,
        dx = (next[0] - at[0]) * f,
        dy = (next[1] - at[1]) * f,
        l = Math.hypot(dx, dy) || 1,
        w = wide(u, i / (ALONG - 1)) / 2,
        nx = (-dy / l) * w,
        ny = (dx / l) * w,
        p = (s + i) * 9,
        c = (s + i) * 12;
      pos[p] = at[0] + nx;
      pos[p + 1] = at[1] + ny;
      pos[p + 3] = at[0] + nx * 0.4;
      pos[p + 4] = at[1] + ny * 0.4;
      pos[p + 6] = at[0] - nx;
      pos[p + 7] = at[1] - ny;
      pos[p + 2] = pos[p + 5] = pos[p + 8] = z;
      for (let j = 0; j < 3; j++) {
        col[c + j] = ink.rim[j];
        col[c + 4 + j] = ink.body[j];
        col[c + 8 + j] = ink.deep[j];
      }
      col[c + 3] = col[c + 7] = col[c + 11] = alpha;
    }
  }

  // the pool that opens in the page, and its wet edge
  const pool = add(new GFX.Group());
  const well = new GFX.Mesh(
      new GFX.CircleGeometry(1, 36),
      new GFX.UnlitMaterial({ color: "#0d0a18", transparent: true, depthWrite: false, onGround: true }),
    ),
    shore = new GFX.Mesh(ensoGeo(0.96, 1.16, 56), strokeMat(SUMI, { onGround: true }));
  for (const m of [well, shore]) {
    m.rotation.x = -PI / 2;
    pool.add(m);
  }
  well.renderOrder = 3;
  shore.renderOrder = 4;

  // what turns round a top: two turns of the brush, seen from the side
  const whirls = [0, 1].map(() => add(new GFX.Mesh(ensoGeo(0.8, 1.04), strokeMat("#ffffff")), 0.5));

  // the cuts that go all the way through: the ink, and the light in it
  const cut = [SUMI, "#fffaf0"].map((c, i) => add(new GFX.Mesh(thrustGeo(1, 0.05 - i * 0.022), strokeMat(c)), 0.6 + i * 0.02)); // prettier-ignore
  let cutT = 9,
    cutLen = 1;
  function draws(x0, y0, x1, y1, w = 1) {
    cutT = 0;
    cutLen = Math.hypot(x1 - x0, y1 - y0);
    for (const m of cut) {
      m.position.x = x0;
      m.position.y = y0;
      m.rotation.z = Math.atan2(y1 - y0, x1 - x0);
      m.scale.set(cutLen, w * 2.6, 1);
    }
  }

  // the packet a fighter ends up as, and what it opens into
  const paper = creatureMat({ emissive: "#6b6458" });
  const bird = add(new GFX.Group(), 0.35),
    P = (...n) => Array.from({ length: n.length / 2 }, (_, i) => [n[i * 2], n[i * 2 + 1]]);
  const W = { w: "#fffaf0", s: "#e9dcc4", d: "#cbb99a", r: "#d8412f" };
  const packet = part(
      [
        { p: P(0, 0.42, -0.42, 0, 0, 0), c: W.w },
        { p: P(0, 0.42, 0.42, 0, 0, 0), c: W.s },
        { p: P(-0.42, 0, 0, -0.42, 0, 0), c: W.s },
        { p: P(0.42, 0, 0, -0.42, 0, 0), c: W.d },
      ],
      paper,
    ),
    crane = new GFX.Group(),
    trunk = part(
      [
        { p: P(-0.27, 0.06, -0.95, 0.52, -0.02, -0.2), c: W.s }, // the tail, straight up behind
        { p: P(-0.26, 0.06, 0, -0.26, 0.26, 0.06, 0, 0.12), c: W.w, d: 0.12 },
        { p: P(0, -0.26, 0.26, 0.06, 0, 0.1), c: W.s, d: 0.13 },
        { p: P(0.2, -0.13, 0.68, 0.62, 0.02, 0.1), c: W.w }, // the neck
        { p: P(0.66, 0.62, 0.5, 0.4, 0.93, 0.36), c: W.s }, // and the head, folded down at the end of it
        { p: P(0.66, 0.62, 0.58, 0.5, 0.74, 0.52), c: W.r, z: 0.02 },
      ],
      paper,
    ),
    wings = [0, 1].map((i) => part([{ p: P(-0.27, 0, 0.27, 0, -0.1, 1.08), c: i ? W.s : W.w }, { p: P(0, 0, 0.27, 0, -0.1, 1.08), c: i ? W.d : W.s }, { p: P(-0.175, 0.6, 0.066, 0.6, -0.1, 1.08), c: W.r, z: 0.004 }], paper, { py: 0.04, pz: i ? -0.08 : 0.08, depth: 0.02 })); // prettier-ignore
  crane.add(trunk, ...wings);
  bird.add(packet, crane);
  const flight = { t: 99, x: 0, y: 0, dir: 1 };

  // the red seal over somebody whose guard is down, and the ring that closes on them as the moment goes by
  const bared = add(new GFX.Group(), 1.1);
  const mark = new GFX.Mesh(
      new GFX.PlaneGeometry(0.78, 0.78),
      new GFX.UnlitMaterial({ color: "#ffffff", transparent: true, depthWrite: false }),
    ),
    ringed = [SUMI, "#e2402e"].map((c) => new GFX.Mesh(ensoGeo(0.93, 1.05, 52), strokeMat(c)));
  bared.add(...ringed, mark);
  mark.renderOrder = 24;
  ringed.forEach((m, i) => {
    m.renderOrder = 22 + i;
    m.position.z = i * 0.01;
  });
  const seal = { e: null, k: 0, near: 0, was: 0 };
  /** The seal itself is drawn the first time it is needed: by then its signs are here. */
  function stamped() {
    if (mark.material.map) return;
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#c8321f";
    g.beginPath();
    g.roundRect(6, 6, 116, 116, 16);
    g.fill();
    g.strokeStyle = "rgba(255,243,223,.85)";
    g.lineWidth = 5;
    g.beginPath();
    g.roundRect(15, 15, 98, 98, 10);
    g.stroke();
    g.fillStyle = "#fff3df";
    g.font = '84px "Yuji Boku", serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(KANJI.cut, 64, 68);
    mark.material = new GFX.UnlitMaterial({ map: keep(new GFX.Texture(c)), transparent: true, depthWrite: false });
  }

  const state = { dark: 0, push: 0 };

  function sealOver(G, dt, t) {
    const e = G.state === "play" && !G.take ? G.foes.find((f) => f.mode === "bare" && !f.dead) : null;
    if (e && e !== seal.e) {
      stamped();
      seal.e = e;
      seal.k = 0;
      seal.x = e.x;
    }
    const s = seal.e;
    if (!s) return void (bared.visible = false);
    seal.k = e ? min(1, seal.k + dt * 7) : max(0, seal.k - dt * 9);
    if (!e && seal.k <= 0) {
      seal.e = null;
      bared.visible = false;
      return;
    }
    const left = clamp(1 - s.mt / (s.bareFor || 1), 0, 1),
      close = abs(s.x - G.hero.x) < TAKE.strike && abs(s.y - G.hero.y) < 1.6;
    if (e) seal.left = left;
    seal.near = damp(seal.near, close ? 1 : 0, 14, dt);
    bared.visible = true;
    bared.position.set(s.rx ?? s.x, (s.ry ?? s.y) + s.h * 0.55, 1.1);
    const r = (0.62 + s.h * 0.2) * (0.85 + 1.1 * (seal.left ?? 0)),
      beat = 1 + seal.near * 0.1 * max(0, sin(t * 15));
    ringed.forEach((m, i) => {
      m.scale.setScalar(r * (i ? 1 : 1.03));
      m.rotation.z = -t * 1.4;
      m.material.opacity = seal.k * (i ? 0.95 : 0.7);
    });
    // (stamped on: it comes down large, and sits)
    const pop = 1 + 1.6 * (1 - ease(seal.k)) * (e ? 1 : 0);
    mark.position.set(0, s.h * 0.45 + 0.95 + sin(t * 4) * 0.04, 0.05);
    mark.scale.setScalar(pop * beat * (0.86 + 0.24 * seal.near));
    mark.rotation.z = -0.09;
    mark.material.opacity = seal.k * (0.8 + 0.2 * seal.near);
  }

  /** `kit`: { x, y, face } where the root of its tail is on the page. */
  function update(G, dt, t, kit) {
    const T = G.take;
    used = 0;
    // the lights go down for an execution
    const want = T?.exec ? (T.t < TAKES[T.way].kill + 0.1 ? 1 : 0) : 0;
    state.dark = damp(state.dark, want, want ? 9 : 5, dt);
    if (state.dark < 0.004) state.dark = 0;
    if (T) state.moonlit = T.way === "moon"; // (no other moon beside this one)
    state.push = damp(state.push, T ? (T.exec ? 0.3 : 0.17) : 0, T ? 7 : 4, dt);
    if (state.push < 0.002) state.push = 0;
    dusk.visible = state.dark > 0;
    if (dusk.visible) {
      dusk.position.x = stage.view.x;
      dusk.position.y = stage.view.y;
      dusk.scale.set(stage.halfW() * 3.2, stage.halfH() * 3.2, 1);
      dusk.material.opacity = (state.moonlit ? 0.9 : 0.72) * state.dark;
    }
    sealOver(G, dt, t);
    const moonK = T?.way === "moon" ? hump(T.t, 0.3, 0.7, 1.3, 1.75) : 0;
    if (moonK > 0) {
      const x = T.near - T.dir * 0.2,
        y = T.y + T.high + 0.75,
        k = ease(span(T.t, 0.3, 0.75));
      moon.position.set(mix(T.x, x, 0.7), y - 1.1 * (1 - k), -0.75);
      moon.scale.setScalar(1.95 * (0.72 + 0.28 * k));
      disc.material.opacity = seas.material.opacity = moonK;
      halo.material.opacity = 0.55 * moonK;
      rim.material.opacity = moonK * 0.85;
      rim.rotation.z = 1.2 - k * 1.2;
    }
    moon.visible = moonK > 0.01;

    if (T?.begun) paints(T, G, t, kit);
    licks.visible = used > 0;
    if (used) {
      pos.fill(0, used * ALONG * 9);
      posA.changed();
      colA.changed();
      licks.position.z = 0;
    }

    const wet = T?.way === "sink" ? ease(span(T.t, 0.24, 0.6)) * (1 - ease(span(T.t, 1.72, 2.1))) : 0;
    pool.visible = wet > 0.01;
    if (pool.visible) {
      const r = T.e.w * 0.5 + 0.62;
      pool.position.set(T.x, T.y + 0.125, -0.35);
      // (first the edge is drawn, then it opens)
      const open = ease(span(T.t, 0.48, 0.75)) * (1 - ease(span(T.t, 1.7, 1.95)));
      well.scale.set(r * open, 0.62 * open, 1);
      well.material.opacity = 0.96;
      well.visible = open > 0.01;
      const wob = 1 + sin(T.t * 14) * 0.03 * open;
      shore.scale.set(r * wob * (0.5 + 0.5 * wet), 0.66 * (0.5 + 0.5 * wet), 1);
      shore.rotation.z = T.t * 1.6;
      shore.material.opacity = wet;
    }

    const spins = T?.way === "top" && !T.killed ? hump(T.t, 0.1, 0.2, 0.85, 1.2) : 0;
    whirls.forEach((m, i) => {
      m.visible = spins > 0.02;
      if (!m.visible) return;
      const e = T.e;
      m.position.set(e.rx ?? e.x, (e.ry ?? e.y) + e.h * (i ? 0.72 : 0.28), 0.5);
      m.scale.set((i ? 0.8 : 0.62) + e.w * 0.35 + sin(T.t * 21 + i) * 0.06, 0.26, 1);
      m.rotation.z = sin(T.t * 13 + i) * 0.14;
      m.material.color.set(i ? "#ffffff" : INK[1]);
      m.material.opacity = spins * (0.75 + 0.25 * sin(T.t * 34 + i * 2));
    });

    cutT += dt;
    const cutK = cutT < 0.75;
    cut.forEach((m, i) => {
      m.visible = cutK;
      if (!cutK) return;
      const fade = 1 - ease(span(cutT, i ? 0.1 : 0.2, i ? 0.42 : 0.75));
      m.material.opacity = fade;
      m.scale.y = (i ? 1 : 1.25) * 2.6 * (0.3 + 0.7 * fade) * (cutT < 0.04 ? 1.8 : 1);
    });

    craneFlies(T, dt, t);
  }

  /** The long licks of ink of each way. */
  function paints(T, G, t, kit) {
    const u = T.t,
      { dir, e } = T,
      ex = e.rx ?? e.x,
      ey = e.ry ?? e.y;
    if (T.way === "tails") {
      const grow = u - 0.2,
        lash = u - 0.98,
        gone = ease(span(u, 1.62, 2.0));
      if (gone >= 1) return;
      for (let i = 0; i < 9; i++) {
        const f = (i - 4) / 4,
          k = out(span(grow, abs(f) * 0.16, 0.42 + abs(f) * 0.16)) * (1 - gone);
        // (one after the other they go for them, the outermost last)
        const j = (i * 5) % 9,
          s = ease(span(lash, j * 0.026, j * 0.026 + 0.1)),
          a = PI / 2 + dir * 0.42 + f * 1.12 + sin(t * 2.6 + i * 1.3) * 0.07,
          len = 2.25 - abs(f) * 0.35,
          curl = f * 0.5 + sin(t * 3.4 + i * 2.1) * 0.22,
          // where it strikes: all round them
          tx = ex + cos(i * 2.4) * (0.25 + e.w * 0.25) + dir * 0.35,
          ty = ey + e.h * (0.5 + 0.38 * sin(i * 1.7)),
          arch = 0.9 + 0.35 * abs(f) + 0.5 * (i % 3),
          ink = dyed(i % 2 ? PAINT.far : PAINT.near, G.brush.lit > 0);
        lick(
          (q, o) => {
            const b = a + curl * q * q * 1.6,
              x0 = kit.x + cos(b) * len * q,
              y0 = kit.y + sin(b) * len * q,
              x1 = mix(kit.x, tx, q),
              y1 = mix(kit.y, ty, q) + sin(q * PI) * arch * (f < 0 === dir > 0 ? 1 : 0.55) + sin(q * 9 - t * 26 + i) * 0.05; // prettier-ignore
            o[0] = mix(x0, x1, s);
            o[1] = mix(y0, y1, s);
          },
          (q, r) => 0.3 * min(1, 0.28 + q * 2.6) * (1 - r) ** 0.55 * (1 - 0.25 * s),
          (i % 2 ? -0.16 : 0.24 * s - 0.12) + i * 0.004,
          k,
          ink,
        );
      }
    } else if (T.way === "toss") {
      // the tail has them round the middle, until they are over
      const k = out(span(u, 0.12, 0.2)) * (1 - ease(span(u, 0.5, 0.66)));
      const tx = ex,
        ty = ey + e.h * 0.55,
        up = 0.35 + 0.5 * span(u, 0.26, 0.45);
      lick(
        (q, o) => {
          const near = min(1, q / 0.42),
            r = max(0, (q - 0.42) / 0.58) * TAU * 0.9;
          o[0] = mix(kit.x, tx - dir * 0.42 * (near < 1 ? near : cos(r)), near < 1 ? near : 1);
          o[1] = mix(kit.y, ty, near) + sin(near * PI) * up + (near < 1 ? 0 : sin(r) * 0.2);
        },
        (q) => 0.24 * min(1, 0.5 + q * 2) * (1 - q * 0.55),
        0.42,
        k,
        dyed(PAINT.near, G.brush.lit > 0),
      );
    } else if (T.way === "sink") {
      // the page gets hold of them
      const pull = hump(u, 0.62, 0.9, 1.3, 1.72);
      if (pull <= 0) return;
      const r = e.w * 0.5 + 0.55;
      for (let i = 0; i < 6; i++) {
        // (up out of the pool, over them like fingers, and down again with them in their grip)
        const s = i % 2 ? 1 : -1,
          far = (0.55 + 0.45 * ((i >> 1) / 2)) * r * s,
          sinks = T.y - ey,
          high = max(0.35, e.h * (0.62 + 0.2 * ((i * 7) % 3)) - sinks * 0.85),
          k = ease(clamp(pull * 1.5 - (i % 3) * 0.2, 0, 1));
        lick(
          (q, o) => {
            const b = min(1, q * 1.45),
              over = max(0, q - 0.69) / 0.31;
            o[0] =
              T.x + far * (1 + 0.22 * sin(b * PI) - 0.45 * b * b) - far * 0.75 * over + sin(q * 5 + t * 8 + i) * 0.04;
            o[1] = T.y + 0.08 + high * 1.12 * sin(b * PI * 0.5) - over * over * 0.42;
          },
          (q, w) => 0.3 * (1 - w) ** 0.5 * (0.75 + 0.25 * sin(q * 9 + t * 6 + i)) + 0.02,
          i < 4 ? 0.42 : -0.2,
          k,
          PITCH,
        );
      }
    }
  }

  function craneFlies(T, dt, t) {
    const folding = T?.way === "crane" && !T.killed && T.t > 0.5;
    if (folding) {
      const u = T.t,
        k = out(span(u, 0.5, 0.6)),
        o = ease(span(u, 0.62, 0.74));
      bird.visible = true;
      flight.t = 99;
      flight.x = T.x;
      flight.y = T.y + min(1.5, T.e.h * 0.62) + 0.12 * o;
      flight.dir = T.dir;
      bird.position.set(flight.x, flight.y, 0.35);
      packet.visible = o < 0.6;
      packet.scale.setScalar(k * (1 + 0.15 * sin(k * PI)) * (1 - o * 0.6));
      packet.rotation.z = (1 - k) * 2 + o * PI * 0.5;
      crane.visible = o > 0.25;
      crane.scale.set(T.dir * o * 1.2, o * 1.2, 1);
      crane.rotation.z = 0;
      wings.forEach((w, i) => (w.rotation.x = (i ? -1 : 1) * (0.2 + (1 - o) * 0.2)));
      return;
    }
    if (flight.t > 3.2) return void (bird.visible = false);
    // up and away in a wide bow, beating hard at first
    const u = (flight.t += dt),
      far = flight.x + flight.dir * (0.5 * u + 1.15 * u * u),
      high = flight.y + 1.7 * out(min(1, u / 1.1)) + 0.75 * u * u * 0.9;
    bird.visible = abs(far - stage.view.x) < stage.halfW() + 2;
    packet.visible = false;
    crane.visible = true;
    bird.position.set(far, high + sin(t * 9) * 0.05, 0.35);
    const s = 1.2 - 0.6 * span(u, 0.8, 3.2);
    crane.scale.set(flight.dir * s, s, 1);
    crane.rotation.z = flight.dir * (0.2 + 0.1 * sin(u * 3));
    const beat = sin(u * (15 - 2 * min(2, u)));
    wings.forEach((w, i) => (w.rotation.x = (i ? -1 : 1) * (1.1 + beat * 1.1)));
  }

  function onEvent(e, G) {
    if (e.type === "respawn") {
      flight.t = cutT = 99;
      seal.e = null;
      state.dark = state.push = 0;
      return;
    }
    if (e.type !== "take") return;
    const T = G.take,
      { way, at: what, dir } = e;
    if (way === "crane" && what === "fly") flight.t = 0;
    if (!T) return;
    if (way === "iai" && what === "cut")
      draws(T.x0 - dir * 0.3, T.y + 0.5, T.x + dir * 2.9, T.y + T.e.h * 0.5 + 0.12, 1.1);
    if (way === "moon" && what === "cut") draws(T.x - dir * 1.9, T.y + T.high + 1.1, T.x + dir * 1.75, T.y + 0.1, 1.5);
  }
  return { update, onEvent, state };
}
