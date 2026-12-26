// The ink arts: Kit's tail is a brush, and what it paints comes alive on the Fox for as long as a move lasts. Wings of
// loose brush strokes to glide on, long hare's ears and legs that fill up as a leap is gathered, a moon mallet to pound
// with; and the tail itself, drawn out into a long lash of ink that paints every blow, a ring that turns shots aside and
// the one great stroke. All of it is one mesh of strokes, laid afresh every frame, so any number of feathers is one draw call, every
// stroke can be painted, bent and dried by itself, and nothing is drawn while no ink is out.
import * as GFX from "../engine/index.js";
import { clamp, damp } from "./origami.js";
import { PATHS, along } from "./strokes.js";
import { STROKES as BLOWS } from "../game/hero.js";

const STROKES = 64, // the most at once
  N = 8; // places along a stroke
const rgb = (h) => new GFX.Color(h).toArray([], 0);
/** What the strokes are painted in: the wet body of the ink, and the light along its leading edge. */
const NEAR = { deep: rgb("#141f52"), body: rgb("#2b4796"), rim: rgb("#b9dcff") },
  FAR = { deep: rgb("#253a80"), body: rgb("#3f61b4"), rim: rgb("#7ba6e6") },
  WOOD = { deep: rgb("#18245c"), body: rgb("#30509f"), rim: rgb("#c4e2ff") },
  MOON = { deep: rgb("#d9ecff"), body: rgb("#eef7ff"), rim: rgb("#ffffff") },
  // inside a hare's ear, and the bands of the mallet: the moon seen through thin ink
  INNER = { deep: rgb("#6f94dc"), body: rgb("#a9c9fb"), rim: rgb("#dcecff") },
  // the edges catch gold while a beat of the wings can still turn a blow
  VIOLET = { deep: rgb("#2b1a52"), body: rgb("#6a35c9"), rim: rgb("#e6d4ff") },
  RING = { deep: rgb("#c98a1c"), body: rgb("#f7c548"), rim: rgb("#fff6d0") },
  LOADED = { deep: rgb("#141f52"), body: rgb("#2b4796"), rim: rgb("#ffd76a") },
  GOLD = { deep: rgb("#141f52"), body: rgb("#4a5a9a"), rim: rgb("#ffd76a") };
/** The colours the drops fall in (fx.js scraps)... */
export const INK = ["#1b2a63", "#3a5cb0", "#a9d4ff"];
/** ...and of the light along a stroke in the air, and round ink that is alight. */
export const LIGHT = { plain: "#a9c8ff", heavy: "#e8f3ff", halo: "#6f97de" };
/** What a stroke of the tail is painted in, near and far (whatever ink it has been dipped in). */
export const PAINT = { near: NEAR, far: FAR };
/** The same inks alight, after a sign without a fault: a white heart in a strong line of their colour (see dipIn). */
const ALIGHT = new Map([NEAR, FAR, WOOD, INNER, LOADED, GOLD].map((ink) => [ink, {}]));
/** `ink` as it is painted now: alight or not. */
export const dyed = (ink, alight) => (alight && ALIGHT.get(ink)) || ink;
/** `a` with `k` of `b` in it. */
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const hex = (c) =>
  "#" +
  c
    .map((v) =>
      Math.round(Math.max(0, Math.min(1, v)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
const plain = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
/** Dip the tail in another ink ({ deep, body, rim }, see inks.js): everything it paints from now on is in that. */
export function dipIn(ink) {
  const deep = rgb(ink.deep),
    body = rgb(ink.body),
    rim = rgb(ink.rim),
    white = [1, 1, 1];
  Object.assign(NEAR, { deep, body, rim });
  Object.assign(FAR, { deep: mix(deep, body, 0.6), body: mix(body, rim, 0.13), rim: mix(rim, body, 0.45) });
  Object.assign(WOOD, { deep: mix(deep, body, 0.12), body: mix(body, rim, 0.04), rim: mix(rim, white, 0.15) });
  Object.assign(INNER, { deep: mix(body, rim, 0.45), body: mix(rim, body, 0.18), rim: mix(rim, white, 0.45) });
  Object.assign(LOADED, { deep, body });
  Object.assign(GOLD, { deep, body: mix(body, rim, 0.2) });
  const d = plain(ink.deep),
    b = plain(ink.body),
    r = plain(ink.rim);
  INK.splice(0, 3, hex(mix(d, b, 0.25)), hex(mix(b, r, 0.12)), hex(mix(r, b, 0.1)));
  LIGHT.plain = hex(mix(r, b, 0.12));
  LIGHT.heavy = hex(mix(r, [1, 1, 1], 0.65));
  LIGHT.halo = hex(mix(pale(b) ? d : b, r, 0.5));
  kindle();
}
/** (Moonlight is so pale that its light needs the colour of its shadow to be seen.) */
const pale = (c) => c[0] + c[1] + c[2] > 1.9;
function kindle() {
  const white = [1, 1, 1],
    strong = pale(NEAR.body) ? NEAR.deep : NEAR.body;
  for (const [ink, bright] of ALIGHT) {
    // white at the heart, its own strong colour at both edges
    bright.deep = mix(strong, NEAR.rim, 0.1);
    bright.body = mix(NEAR.rim, white, ink === FAR ? 0.35 : 0.85);
    // (gold stays gold: it says that a stroke is ready)
    bright.rim = ink === LOADED || ink === GOLD ? ink.rim : mix(strong, NEAR.rim, 0.4);
    // (the inside of an ear and the bands of the mallet are the dark on the bright: no light of their own)
    if (ink === INNER) bright.body = bright.deep = bright.rim;
    else bright.halo = mix(strong, NEAR.rim, 0.35);
  }
}
kindle();

const ease = (k) => 1 - (1 - k) * (1 - k);

export function createHeroInk(parent) {
  const pos = new Float32Array(STROKES * N * 3 * 3),
    col = new Float32Array(STROKES * N * 3 * 4),
    ix = [];
  for (let s = 0; s < STROKES; s++)
    for (let i = 0; i < N - 1; i++) {
      const a = (s * N + i) * 3;
      for (const e of [a, a + 1]) ix.push(e, e + 1, e + 3, e + 1, e + 4, e + 3);
    }
  const geo = new GFX.Geometry(),
    corners = new GFX.Attribute(pos, 3),
    dyes = new GFX.Attribute(col, 4);
  geo.setAttribute("position", corners);
  geo.setAttribute("color", dyes);
  geo.setIndex(ix);
  // the room it needs is measured once, at its widest
  pos.set([-7, -2.5, -0.4, 7, 3.2, 0.4]);
  geo.bounds();
  const mat = new GFX.UnlitMaterial({ vertexColors: true, side: GFX.DOUBLE, transparent: true });
  const mesh = new GFX.Mesh(geo, mat);
  mesh.visible = false;
  parent.add(mesh);

  let used = 0,
    last = 0,
    alight = false;
  /** The ink a stroke is laid in: the bright kind while the tail is alight. */
  const dye = (ink) => dyed(ink, alight);
  /**
   * One stroke of the brush from (x, y), `len` long towards `angle`, bending by `curl` on the way. `k`: how much of it is
   * painted yet. It swells soon after the brush goes down and runs dry towards its tip; `blunt` keeps its width.
   */
  function stroke(x, y, z, angle, len, width, curl, k, ink, { blunt = false, alpha = 1 } = {}) {
    if (k <= 0.02 || used >= STROKES) return;
    ink = dye(ink);
    const at = used++ * N * 3,
      step = (len * k) / (N - 1);
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1),
        t = u * k, // where this place is on the whole stroke
        a = angle + curl * t * t;
      const swell = blunt
        ? Math.min(1, 0.72 + Math.sin(Math.PI * u) * 0.34) * (u === 0 || u === 1 ? 0.8 : 1)
        : Math.min(1, 0.3 + t * 3.2) * Math.pow(1 - t, 0.62) * (k < 1 ? Math.pow(1 - u, 0.3) : 1);
      const w = (width * swell) / 2,
        nx = -Math.sin(a) * w,
        ny = Math.cos(a) * w;
      const v = (at + i * 3) * 3,
        c = (at + i * 3) * 4;
      pos[v] = x + nx;
      pos[v + 1] = y + ny;
      // (the light lies along the leading third)
      pos[v + 3] = x + nx * 0.42;
      pos[v + 4] = y + ny * 0.42;
      pos[v + 6] = x - nx;
      pos[v + 7] = y - ny;
      pos[v + 2] = pos[v + 5] = pos[v + 8] = z + used * 0.0012;
      // (dry at the tip: the paper shows through)
      const dry = alpha * (blunt ? 1 : 1 - 0.45 * t ** 3);
      for (let j = 0; j < 3; j++) {
        col[c + j] = ink.rim[j];
        col[c + 4 + j] = ink.body[j];
        col[c + 8 + j] = ink.deep[j];
      }
      col[c + 3] = col[c + 7] = col[c + 11] = dry;
      x += Math.cos(a) * step;
      y += Math.sin(a) * step;
    }
  }

  // ---------- a line through any points: three strokes end to end ----------
  const LONG = 22,
    lx = new Float32Array(LONG),
    ly = new Float32Array(LONG),
    pt = [0, 0];
  /** `at(u, out)`: the way it goes; `wide(u)`: how wide it is there; `alpha(u)`. */
  function ribbon(at, wide, z, ink, alpha = null) {
    if (used + 3 > STROKES) return;
    ink = dye(ink);
    for (let i = 0; i < LONG; i++) {
      at(i / (LONG - 1), pt);
      lx[i] = pt[0];
      ly[i] = pt[1];
    }
    // light round ink that is alight: the same line more than twice as wide, with nothing at its edges
    if (ink.halo && used + 6 <= STROKES) lay((u) => wide(u) * 2.6 + 0.16, z - 0.02, ink, alpha, true);
    lay(wide, z, ink, alpha, false);
  }
  /** Paint along the line of places in `lx`, `ly`. */
  function lay(wide, z, ink, alpha, halo) {
    for (let s = 0; s < 3; s++) {
      const slot = used++ * N * 3;
      for (let i = 0; i < N; i++) {
        const q = s * (N - 1) + i,
          u = q / (LONG - 1),
          a = Math.max(0, q - 1),
          b = Math.min(LONG - 1, q + 1),
          dx = lx[b] - lx[a],
          dy = ly[b] - ly[a],
          w = wide(u) / 2 / (Math.hypot(dx, dy) || 1),
          nx = -dy * w,
          ny = dx * w,
          v = (slot + i * 3) * 3,
          c = (slot + i * 3) * 4;
        pos[v] = lx[q] + nx;
        pos[v + 1] = ly[q] + ny;
        pos[v + 3] = lx[q] + nx * (halo ? 0 : 0.42);
        pos[v + 4] = ly[q] + ny * (halo ? 0 : 0.42);
        pos[v + 6] = lx[q] - nx;
        pos[v + 7] = ly[q] - ny;
        pos[v + 2] = pos[v + 5] = pos[v + 8] = z;
        for (let j = 0; j < 3; j++) {
          col[c + j] = halo ? ink.halo[j] : ink.rim[j];
          col[c + 4 + j] = halo ? ink.halo[j] : ink.body[j];
          col[c + 8 + j] = halo ? ink.halo[j] : ink.deep[j];
        }
        const thick = alpha ? alpha(u) : 1;
        col[c + 7] = halo ? thick * 0.62 * Math.min(1, u * 6, (1 - u) * 6) : thick;
        col[c + 3] = col[c + 11] = halo ? 0 : thick;
      }
    }
  }
  /**
   * A shape in one sweep from (x, y): `len` long towards `angle`, turning by `bend` on the way (`late`: only near its end),
   * as wide as `wide(u)` says. For what has to be drawn, not just dashed off: an ear, a thigh, the head of a mallet.
   */
  function shape(x, y, z, angle, len, bend, late, wide, ink, alpha = null) {
    const step = len / (LONG - 1);
    let px = x,
      py = y;
    ribbon(
      (u, out) => {
        out[0] = px;
        out[1] = py;
        const a = angle + bend * (late ? u ** 3 : u * u);
        px += Math.cos(a) * step;
        py += Math.sin(a) * step;
      },
      wide,
      z,
      ink,
      alpha,
    );
  }
  /** A hare's ear: slim where it grows, widest past the middle, round at the tip, and pale inside. */
  function ear(x, y, z, angle, len, bend, k, ink) {
    const w = 0.27 * k;
    shape(x, y, z, angle, len, bend, true, (u) => w * (0.42 + 0.58 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.8))) * (1 - u ** 5) ** 0.55, ink); // prettier-ignore
    const c = Math.cos(angle),
      n = Math.sin(angle);
    if (len > 0.45)
      shape(x + c * len * 0.2, y + n * len * 0.2, z + 0.004, angle, len * 0.6, bend * 0.2, true, (u) => w * 0.36 * Math.sin(Math.PI * u) ** 0.7, INNER); // prettier-ignore
  }
  /**
   * A hare's hind leg, painted over the fox's own: a full thigh, a lean shank and the long foot. `fold`: 1 = crouched on
   * its heel, 0 = kicked out straight behind.
   */
  function hind(x, y, z, fold, k, ink) {
    // (on the page it grows bone by bone; in the air it is drawn back into the hip all of a piece)
    const m = Math.min(1, k * 1.3),
      grow = 1 - (1 - m) * fold,
      s = 1 - (1 - m) * (1 - fold);
    const at = (cx, cy, ex, ey) => [x + (ex + (cx - ex) * fold) * s, y + (ey + (cy - ey) * fold) * s];
    const hip = at(-0.17, -0.01, 0.04, 0.05),
      knee = at(0.17, 0.06, -0.24, -0.2),
      hock = at(-0.33, 0.13 - y, -0.62, -0.31),
      toe = at(0.2, 0.05 - y, -1, -0.56);
    const bone = (a, b, over, wide, up) => {
      const g = Math.atan2(b[1] - a[1], b[0] - a[0]),
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) + over;
      shape(a[0] - Math.cos(g) * over * 0.5, a[1] - Math.sin(g) * over * 0.5, up, g, l * grow, 0, false, wide, ink); // prettier-ignore
    };
    // (from the heel up, so that each lies over the next)
    bone(hock, toe, 0.12, (u) => k * (0.1 + 0.05 * Math.sin(Math.PI * u)) * end(u), z);
    bone(knee, hock, 0.12, (u) => k * (0.22 - 0.13 * u) * end(u), z + 0.004);
    bone(hip, knee, 0.26, (u) => k * (0.32 + 0.16 * fold) * Math.sin(Math.PI * (0.14 + u * 0.72)) * end(u), z + 0.008);
  }
  /** Round at both ends. */
  const end = (u) => Math.min(1, 0.25 + Math.sin(Math.PI * u) * 3.2) * (u === 0 || u === 1 ? 0.3 : 1);
  /** A drop of ink about to fall from (x, y): round, and pointed where it hangs on. */
  function drop(x, y, z, r, a, ink) {
    const c = Math.cos(a),
      n = Math.sin(a);
    stroke(x - c * r, y - n * r, z, a, r * 2.3, r * 1.9, 0, 1, ink, { blunt: true });
    stroke(x + c * r * 0.7, y + n * r * 0.7, z, a, r * 1.5, r * 1.15, 0, 1, ink);
  }

  /**
   * The tail lashes out: a line of ink from its tip (`p.tx`, `p.ty`) along the way of the blow, thin where it leaves the
   * fur, full near its end, and split into bristles at the very tip.
   */
  function lash(a, p, ink) {
    const P = PATHS[a.move],
      S = BLOWS[a.move],
      hit = clamp((a.t - (S.live[0] - 0.02)) / 0.085, 0, 1),
      // (a stamp hangs in the air first, filling up)
      head = a.move === "blot" ? 0.42 * ease(clamp(a.t / 0.09, 0, 1)) + 0.58 * hit * hit : 0.12 + 0.88 * ease(hit),
      gone = clamp((a.t - S.live[1]) / (S.dur - S.live[1]), 0, 1),
      from = head * Math.max(gone * gone, 0),
      round = a.move === "ring" || a.move === "wheel";
    const at = round
      ? // the body does the turning: the tail streams after it
        (u, out) => {
          const back = (1 - u) * (0.4 + 2.7 * Math.sin(hit * Math.PI * 0.75)) * (1 - gone),
            b = Math.PI + back,
            rx = 0.55 + 0.75 * u ** 0.6;
          out[0] = Math.cos(b) * rx;
          out[1] = 0.55 + Math.sin(b) * rx * 0.92;
        }
      : (u, out) => {
          along(P.at, from + (head - from) * u, out);
          // it hangs on the fur at one end
          const hold = (1 - u) ** 3 * (1 - gone);
          out[0] += (p.tx - P.at[0][0]) * hold;
          out[1] = Math.max(0.03, out[1] + (p.ty - P.at[0][1]) * hold);
        };
    const full = P.w * (1 - gone * 0.75) * (0.55 + 0.45 * Math.min(1, a.t / 0.06));
    if (round) {
      // (from the far end of the trail to the fur)
      ribbon(
        at,
        (u) => full * Math.min(1, u * 2.2 + 0.05) * (1 - 0.55 * u ** 5),
        0.2,
        ink,
        (u) => Math.min(1, u * 3),
      );
      return;
    }
    ribbon(at, (u) => full * (0.2 + 0.8 * u ** 0.8) * Math.min(1, (1 - u) * 5 + 0.16), 0.2, ink);
    at(0.94, pt);
    const x = pt[0],
      y = pt[1];
    at(1, pt);
    const b = Math.atan2(pt[1] - y, pt[0] - x);
    for (let i = -1; i <= 1; i++)
      stroke(x, y, 0.21, b + i * 0.3, (0.34 - Math.abs(i) * 0.08) * (1 - gone), full * 0.42, i * 0.35, 1, ink);
    if (a.move === "blot" && hit < 0.8) drop(pt[0], pt[1], 0.215, 0.23 * Math.min(1, a.t / 0.08), b, ink);
  }

  /** A ring of ink, painted in one go from below and round. `k`: how much of it; `dry`: how far it has broken up. */
  function ring(x, y, rx, ry, w, z, turn, k, dry, ink, alpha = 1) {
    ribbon(
      (u, out) => {
        const a = turn - u * k * 6.05,
          // (a hand's ring: its end comes in a little inside its beginning)
          s = 1.03 - 0.09 * u + Math.sin(u * 9 + turn) * 0.02 * (1 + dry * 3);
        out[0] = x + Math.cos(a) * rx * s;
        out[1] = y + Math.sin(a) * ry * s;
      },
      (u) => w * Math.min(1, 0.45 + u * 5) * (1 - 0.72 * u) * (1 - dry * (0.4 + 0.6 * Math.abs(Math.sin(u * 14)))),
      z,
      ink,
      (u) => alpha * (1 - dry) * (1 - 0.35 * u),
    );
  }

  const st = {
    ring: 0,
    ringX: 0,
    load: 0,
    wet: 0,
    open: 0,
    flap: 0,
    flapV: 0,
    legs: 0,
    ears: 0,
    earA: 0,
    earV: 0,
    kick: 1,
    air: 0,
    mallet: 0,
    swing: 0,
    t: 0,
    fly: 0,
  };

  /**
   * A wing: strokes fanned out from the shoulder, the leading feather longest. `a0`..`a1` from the leading feather to the
   * trailing one; the coat of ink (`wet`, 0 to 1) runs out from the trailing feathers forward.
   */
  function wing(x, y, z, a0, a1, n, len, k, wet, bend, ink, t) {
    for (let i = n - 1; i >= 0; i--) {
      const f = i / (n - 1);
      // painted one after another, from the leading feather back
      let g = ease(clamp(k * 1.7 - f * 0.7, 0, 1));
      // (two feathers stay to the last, ragged; a feather about to go thins out)
      if (i > 1) g *= clamp(wet * (n - 1) - (i - 2) + 0.15, 0, 1);
      const lag = Math.sin(t * 5.2 - f * 1.9) * 0.035;
      // (the tips open a little further than the rest, as fingers do)
      stroke(x - f * 0.07, y - f * 0.05, z, a0 + (a1 - a0) * f ** 0.9 + lag, len * (1 - f * 0.42), 0.3 - f * 0.05, bend * (0.5 + f * 0.5), g, ink); // prettier-ignore
    }
    // short ones over their roots, so that it grows out of the shoulder and not out of one point
    for (let i = 0; i < 4; i++) {
      const f = i / 3,
        g = ease(clamp(k * 1.9 - f * 0.6, 0, 1)) * clamp(wet * 3 + 0.25, 0, 1);
      stroke(x - f * 0.05, y - f * 0.04, z + 0.022, a0 + (a1 - a0) * (0.06 + f * 0.8) + Math.sin(t * 5.2 - f * 1.9 - 0.5) * 0.03, len * (0.52 - f * 0.12), 0.24, bend * 0.7, g, ink); // prettier-ignore
    }
  }

  /**
   * Lay the strokes for this frame. `h`: the hero; `p`: where on the puppet they start from ({ sx, sy } the shoulder,
   * { ex, ey } between the ears, { lx, ly } the hind leg, { tx, ty, ta } the tip
   * of the tail and where it points; `side`: where the ring opens; `caught`: 1 to 0 after it has turned a blow; `lit`:
   * the ink is alight); `C`: the hero's constants.
   */
  function update(h, dt, t, p, C, light, dead) {
    used = 0;
    alight = p.lit;
    const beat = h.parry?.wings ? h.parry : null;
    const wings = !dead && (h.gliding || beat || h.dive || (h.dash && h.glided) || h.wingT > 0);
    st.open = clamp(st.open + (wings ? dt / 0.15 : -dt / 0.13), 0, 1);
    if (st.open > 0) {
      // the wings hang on a spring: they give when they catch the air, and settle
      const want = beat ? (beat.t < 0.07 ? 0.55 : -1.05) : h.gliding ? clamp(-h.vy * 0.02, -0.1, 0.16) : 0.1;
      st.flapV += (want - st.flap) * (beat ? 900 : 190) * dt - st.flapV * (beat ? 34 : 15) * dt;
      st.flap = clamp(st.flap + st.flapV * dt, -1.3, 1);
      const sway = Math.sin(t * 3.1) * 0.05,
        up = st.flap + sway,
        wet = h.wingInk ?? 1;
      if (h.dive || h.dash) {
        // swept back into two blades of ink
        wing(p.sx, p.sy, -0.16, 2.75, 3.02, 5, 1.05, st.open, 1, 0.12, FAR, t);
        wing(p.sx, p.sy, 0.11, 2.95, 3.3, 6, 1.25, st.open, 1, -0.12, NEAR, t);
      } else {
        wing(
          p.sx + 0.08,
          p.sy,
          -0.22,
          1.52 + up * 1.05,
          2.6 + up * 0.75,
          6,
          1.2,
          st.open,
          wet,
          0.42,
          beat && beat.t < beat.win ? GOLD : FAR,
          t,
        );
        wing(
          p.sx,
          p.sy,
          0.11,
          1.98 + up * -1,
          3.45 + up * -0.55,
          8,
          1.42,
          st.open,
          wet,
          0.5,
          beat && beat.t < beat.win ? GOLD : NEAR,
          t,
        );
      }
    } else st.flap = st.flapV = 0;

    // the hare: legs and ears fill up as the leap is gathered, kick out behind it and stream back on the way up
    const q = h.ground && !dead ? clamp(h.charge / C.leapFull, 0, 1) : 0;
    if (q > 0.1) st.fly = 0;
    else if (h.big && !h.ground && st.legs > 0.1) st.fly = 0.5;
    st.fly = Math.max(0, st.fly - dt);
    // (not while the mallet is still in its paws)
    const grown = q > 0.04 && st.mallet < 0.3 ? 0.4 + 0.6 * q : st.fly > 0 ? Math.min(st.legs, 0.3 + st.fly * 2) : 0;
    st.legs = damp(st.legs, grown, grown > st.legs ? 26 : 13, dt);
    if (st.legs > 0.04) {
      const k = clamp(st.legs * 1.1, 0, 1),
        air = !h.ground,
        full = q >= 1,
        eager = full ? Math.sin(t * 38) * 0.012 : 0; // trembling to go
      // (off the page both legs shoot out straight, then are drawn up under it one after the other)
      st.air = air ? st.air + dt : 0;
      st.kick = damp(st.kick, air ? (st.air < 0.17 ? 0 : 0.55) : 1, st.air < 0.17 ? 38 : 9, dt);
      hind(p.lx + 0.13, p.ly, -0.19, Math.min(1, st.kick * 1.15), k * 0.94, FAR);
      hind(p.lx, p.ly + eager * 0.6, 0.13, st.kick, k, full ? WOOD : NEAR);
      // the ears hang over while it fills, prick up when it is ready, and stream back in the leap
      const want = air ? clamp(h.vy * 0.05, -0.45, 1.15) : 0.55 * (1 - q);
      st.earV += (want - st.earA) * 230 * dt - st.earV * 11 * dt;
      st.earA = clamp(st.earA + st.earV * dt, -1, 1.6);
      // (once the wings are out there is enough of it: the ears run back into the fur)
      const len = (0.62 + 0.42 * k) * Math.min(1, k * 1.6) * (1 - ease(st.open)),
        flop = air ? st.earV * 0.05 : 1.5 * (1 - ease(q)) + st.earV * 0.05;
      if (len > 0.08)
        ear(p.ex + 0.1, p.ey - 0.13, -0.09, 1.3 + st.earA * 0.85 + eager, len * 0.95, flop * 0.7 - 0.12, k, FAR);
      if (len > 0.08)
        ear(p.ex - 0.07, p.ey - 0.13, 0.1, 1.72 + st.earA - eager, len, flop + 0.12, k, full ? WOOD : NEAR);
    } else st.kick = 1;

    // the moon hare's mallet: swung over the head as Kit drops, and left standing a moment where it struck
    if (h.stomp && !dead) {
      if (st.mallet <= 0 || st.t > 0.3) st.swing = 0;
      st.mallet = 1;
      st.t = 0;
      st.swing = Math.min(1, st.swing + dt / 0.11);
    } else if (st.mallet > 0) {
      st.t += dt;
      if (st.t > (Math.abs(h.vx) > 3 ? 0.08 : 0.24)) st.mallet = Math.max(0, st.mallet - dt / 0.14);
      if (h.vy > 6 && !h.ground) st.mallet = Math.max(0, st.mallet - dt / 0.1); // (bounced off a crow)
    }
    if (st.mallet > 0) {
      const k = clamp(st.swing * 2.4, 0, 1) * ease(st.mallet);
      const down = h.stomp ? 0 : 1;
      // from behind the back, over the top, to straight ahead and down; it rebounds a little off the page
      const rest = down ? -0.2 + Math.sin(Math.min(1, st.t / 0.16) * Math.PI) * 0.16 : -0.72;
      const a = 2.7 + (rest - 2.7) * ease(st.swing);
      const px = 0.1,
        py = 0.46,
        L = 0.84 * Math.min(1, k * 1.2),
        hx = px + Math.cos(a) * L,
        hy = py + Math.sin(a) * L;
      const half = 0.47 * k * (down ? 1 - 0.2 * (1 - Math.min(1, st.t / 0.1)) : 1),
        fat = 0.5 * k * (down ? 1 + 0.22 * (1 - Math.min(1, st.t / 0.1)) : 1), // (it gives as it strikes)
        b = a - Math.PI / 2,
        ca = Math.cos(a),
        sa = Math.sin(a),
        cb = Math.cos(b),
        sb = Math.sin(b),
        dry = ease(st.mallet);
      // what the swing leaves in the air: one broad sweep behind the head, and a streak above it as it comes down
      if (h.stomp) {
        const sweep = Math.min(2.1, (2.7 - a) * 0.8) * (1 - 0.75 * Math.max(0, st.swing * 2 - 1));
        ribbon(
          (u, out) => {
            const g = a + sweep * u;
            out[0] = px + Math.cos(g) * (L + 0.06 * u);
            out[1] = py + Math.sin(g) * (L + 0.06 * u);
          },
          (u) => half * 1.5 * (1 - u) ** 1.3,
          0.14,
          FAR,
          (u) => 0.62 * (1 - u),
        );
        if (st.swing >= 1)
          for (let i = -1; i <= 1; i++)
            stroke(hx + ca * i * 0.17, hy + 0.2 + sa * i * 0.17, 0.13, 1.95, 0.95 - Math.abs(i) * 0.25, 0.12, 0, 1, FAR, { alpha: 0.6 }); // prettier-ignore
      }
      // the shaft, through the head and out on the other side
      stroke(px + ca * 0.12, py + sa * 0.12, 0.13, a, (L + 0.2) * Math.min(1, k * 1.2), 0.1, 0, 1, WOOD, { blunt: true, alpha: dry }); // prettier-ignore
      // the head: a pounder for rice cakes, turned from one log, bound twice, with the new moon on its cheek
      const across = (d, w, z, ink, s = 1) =>
        stroke(hx + cb * d - ca * fat * 0.5 * s, hy + sb * d - sa * fat * 0.5 * s, z, a, fat * s, w, 0, 1, ink, { blunt: true, alpha: dry }); // prettier-ignore
      shape(hx - cb * half, hy - sb * half, 0.19, b, half * 2, 0, false, (u) => fat * (0.88 + 0.12 * Math.sin(Math.PI * u)), WOOD, () => dry); // prettier-ignore
      across(half * 0.62, 0.06 * k, 0.192, INNER, 0.96);
      across(-half * 0.62, 0.06 * k, 0.192, INNER, 0.96);
      across(half, 0.1 * k, 0.193, INNER, 0.9);
      ribbon(
        (u, out) => {
          const g = b + 0.9 + u * 4.3;
          out[0] = hx + Math.cos(g) * 0.105 * k;
          out[1] = hy + Math.sin(g) * 0.105 * k;
        },
        (u) => 0.085 * k * Math.sin(Math.PI * u) ** 0.8,
        0.215,
        MOON,
        () => dry,
      );
    }

    tail(h, dt, t, p, C, dead);

    mesh.visible = used > 0;
    if (!used) return; // (what was laid last is cleared away the next time any is)
    // strokes laid last frame and not in this one fold up to nothing
    for (let i = used * N * 9; i < last * N * 9; i++) pos[i] = 0;
    last = used;
    corners.changed();
    dyes.changed();
    // half in the page's light, half its own: it has to be seen over a dark pond too
    if (light) mat.color.set(light).lerp(WHITE, alight ? 0.95 : 0.55);
  }
  /** Everything the tail does by itself: the blows, the dash and the plunge, the great stroke, and the rings. */
  function tail(h, dt, t, p, C, dead) {
    const wet = h.soak > 0 && !(h.soak < 1.2 && Math.sin(t * 22) > 0),
      ink = wet ? VIOLET : NEAR,
      a = h.atk;
    if (dead) return void (st.ring = st.load = st.wet = 0);
    if (a?.kind === "slash") lash(a, p, ink);
    else if (a?.kind === "throw") lash({ move: "over", t: a.t }, p, a.gold ? RING : a.wet ? VIOLET : NEAR);

    // Kit itself becomes the stroke: ink wrapped round it to a point ahead, long and ragged behind
    const rush = h.dash || h.dive;
    if (h.draw) {
      // one line right across the page, from where it began: a full brush, its hairs spread by the speed
      const back = -Math.min(6.4, Math.abs(h.x - h.draw.x0) + 0.5);
      const line = (up, end, bend) => (u, out) => {
        out[0] = back + (end - back) * u;
        out[1] = 0.6 + up * (0.35 + 0.65 * u) + Math.sin(u * 5 + 0.6 + up * 3) * bend;
      };
      const ragged = (u) => Math.min(1, 0.15 + u * 1.3);
      ribbon(line(0, 1.5, 0.07), (u) => 0.4 * ragged(u) * (1 - u ** 7) ** 0.7, -0.12, LOADED, ragged);
      ribbon(line(0.24, 1.15, 0.05), (u) => 0.13 * ragged(u) * (1 - u ** 4), -0.13, FAR, ragged);
      ribbon(line(-0.25, 1.3, 0.04), (u) => 0.15 * ragged(u) * (1 - u ** 4), 0.18, NEAR, ragged);
    } else if (rush) {
      const k = ease(clamp(rush.t / 0.06, 0, 1)),
        len = h.dash ? 0.9 + Math.min(2.4, rush.t * 21) : 0.8 + Math.min(1.1, rush.t * 8);
      for (const side of [1, -1])
        ribbon(
          (u, out) => {
            out[0] = 0.98 - (0.98 + len) * k * u;
            out[1] =
              0.5 +
              side * 0.42 * k * Math.sin(Math.min(1, u * 2.4) * Math.PI * 0.62) * (1 - 0.45 * u) +
              Math.sin(u * 7 - t * 34 + side) * 0.05 * u;
          },
          (u) => 0.27 * Math.min(1, 0.1 + u * 3.2) * (1 - u) ** 0.6,
          side > 0 ? 0.16 : -0.14,
          side > 0 ? ink : FAR,
          (u) => 1 - 0.5 * u * u,
        );
    }

    // a drop swells on the raised tip while the great stroke is gathered, and trembles once it is full
    const q = h.hold > 0 ? clamp((h.hold - C.drawFrom * 0.6) / (h.drawAt - C.drawFrom * 0.6), 0, 1) : 0;
    st.load = q > 0 ? q : Math.max(0, st.load - dt * 9);
    st.wet = damp(st.wet, h.soak > 0 ? 1 : 0, 14, dt);
    const r = Math.max(0.05 + 0.17 * st.load, st.wet * (0.11 + Math.sin(t * 5) * 0.012));
    if ((st.load > 0.02 || st.wet > 0.1) && !a && !rush && !h.draw && !h.dodge) {
      const ready = h.hold >= h.drawAt;
      const shake = ready ? Math.sin(t * 46) * 0.014 : 0;
      drop(p.tx + shake, p.ty + r * 0.4, 0.14, r, p.ta, wet ? VIOLET : ready ? LOADED : NEAR);
    }

    // the ring: painted in one go as the button goes down, gold while it can turn a blow; it dries and breaks up, or
    // bursts outward when it has caught one
    const par = h.parry && !h.parry.wings ? h.parry : null;
    if (par) {
      st.ring = 1;
      st.caught = 0;
      const dry = clamp((par.t - par.win) / (C.parryLen - par.win), 0, 1);
      ring(p.side * 0.5, 0.62, 0.52, 0.66, 0.2, 0.26, -1.9, ease(clamp(par.t / 0.055, 0, 1)), dry, dry > 0 ? FAR : RING); // prettier-ignore
      ring(p.side * 0.5, 0.62, 0.4, 0.52, 0.07, 0.25, 0.6, ease(clamp(par.t / 0.07, 0, 1)), dry, NEAR);
    } else if (p.caught > 0) {
      const g = 1 - p.caught;
      ring(p.side * (0.5 + g * 0.2), 0.62, 0.52 + g * 0.6, 0.66 + g * 0.7, 0.2, 0.26, -1.9 - g * 2, 1, g, RING);
    }
    // three caught in a row, and a small one stays: it hangs behind the shoulder until it is thrown
    if (h.counter > 0) {
      const low = h.counter < 1 && Math.sin(t * 24) > 0,
        s = 0.27 + Math.sin(t * 6) * 0.012;
      ring(-0.42, 1.12 + Math.sin(t * 2.4) * 0.04, s, s, 0.13, -0.2, t * -2.6, 1, 0, RING, low ? 0.35 : 1);
    }
  }
  const WHITE = new GFX.Color("#ffffff");

  return {
    mesh,
    update,
    st,
    /** Is any of it out? (The tail paints while the wings open.) */
    get open() {
      return st.open;
    },
    get mallet() {
      return st.mallet;
    },
  };
}
