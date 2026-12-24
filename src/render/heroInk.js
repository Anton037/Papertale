// The ink arts: Kit's tail is a brush, and what it paints comes alive on the Fox for as long as a move lasts. Wings of
// loose brush strokes to glide on, long hare's ears and legs that fill up as a leap is gathered, a moon mallet to pound
// with. All of it is one mesh of strokes, laid afresh every frame, so any number of feathers is one draw call, every
// stroke can be painted, bent and dried by itself, and nothing is drawn while no ink is out.
import * as GFX from "../engine/index.js";
import { clamp, damp } from "./origami.js";

const STROKES = 34, // the most at once
  N = 8; // places along a stroke
const rgb = (h) => new GFX.Color(h).toArray([], 0);
/** What the strokes are painted in: the wet body of the ink, and the light along its leading edge. */
const NEAR = { deep: rgb("#141f52"), body: rgb("#2b4796"), rim: rgb("#b9dcff") },
  FAR = { deep: rgb("#253a80"), body: rgb("#3f61b4"), rim: rgb("#7ba6e6") },
  WOOD = { deep: rgb("#18245c"), body: rgb("#30509f"), rim: rgb("#c4e2ff") },
  MOON = { deep: rgb("#d9ecff"), body: rgb("#eef7ff"), rim: rgb("#ffffff") },
  // the edges catch gold while a beat of the wings can still turn a blow
  GOLD = { deep: rgb("#141f52"), body: rgb("#4a5a9a"), rim: rgb("#ffd76a") };
/** The colours the drops fall in (fx.js scraps). */
export const INK = ["#1b2a63", "#3a5cb0", "#a9d4ff"];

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
  pos.set([-2.4, -1.5, -0.4, 2.4, 3, 0.4]);
  geo.bounds();
  const mat = new GFX.UnlitMaterial({ vertexColors: true, side: GFX.DOUBLE, transparent: true });
  const mesh = new GFX.Mesh(geo, mat);
  mesh.visible = false;
  parent.add(mesh);

  let used = 0,
    last = 0;
  /**
   * One stroke of the brush from (x, y), `len` long towards `angle`, bending by `curl` on the way. `k`: how much of it is
   * painted yet. It swells soon after the brush goes down and runs dry towards its tip; `blunt` keeps its width.
   */
  function stroke(x, y, z, angle, len, width, curl, k, ink, { blunt = false, alpha = 1 } = {}) {
    if (k <= 0.02 || used >= STROKES) return;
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

  const st = { open: 0, flap: 0, flapV: 0, legs: 0, ears: 0, earA: 0, earV: 0, mallet: 0, swing: 0, t: 0, fly: 0 };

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
      stroke(x - f * 0.07, y - f * 0.05, z, a0 + (a1 - a0) * f + lag, len * (1 - f * 0.42), 0.3 - f * 0.05, bend * (0.5 + f * 0.5), g, ink); // prettier-ignore
    }
  }

  /**
   * Lay the strokes for this frame. `h`: the hero; `p`: where on the puppet they start from ({ sx, sy } the shoulder,
   * { ex, ey } between the ears, { lx, ly } the hind leg); `C`: the hero's constants.
   */
  function update(h, dt, t, p, C, light, dead) {
    used = 0;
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
          1.22 + up * 0.8,
          2.15 + up * 0.5,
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

    // the hare: legs and ears fill up as the leap is gathered, and trail behind it on the way up
    const q = h.ground && !dead ? clamp(h.charge / C.leapFull, 0, 1) : 0;
    if (q > 0.1) st.fly = 0;
    else if (h.big && !h.ground && st.legs > 0.1) st.fly = 0.4;
    st.fly = Math.max(0, st.fly - dt);
    const grown = q > 0.04 ? 0.35 + 0.65 * q : st.fly > 0 ? Math.min(st.legs, 0.3 + st.fly * 2) : 0;
    st.legs = damp(st.legs, grown, grown > st.legs ? 26 : 13, dt);
    if (st.legs > 0.04) {
      const k = clamp(st.legs * 1.15, 0, 1),
        air = !h.ground;
      const eager = q >= 1 ? Math.sin(t * 38) * 0.012 : 0; // trembling to go
      for (const far of [1, 0]) {
        const z = far ? -0.19 : 0.13,
          ink = far ? FAR : NEAR,
          ox = far ? 0.1 : 0;
        if (air) {
          stroke(p.lx + ox, p.ly + 0.06, z, -2.3, 0.6 * k, 0.4, -0.4, 1, ink);
          stroke(p.lx + ox - 0.36, p.ly - 0.3, z, -2.9, 0.72 * k, 0.2, 0.7, 1, ink);
        } else {
          // haunch, shank, and the long foot flat on the page
          stroke(p.lx + ox - 0.16, p.ly + 0.2 * k, z, -0.75 + eager, 0.52 * k, 0.46 * k, -0.3, 1, ink, { blunt: true });
          stroke(p.lx + ox + 0.16, p.ly - 0.16, z, -2.86, 0.56 * k, 0.19, 0.1, 1, ink);
          stroke(p.lx + ox - 0.36, 0.06, z, 0, 0.74 * k, 0.13, 0, 1, ink, { blunt: true });
        }
      }
      // the ears stand up as it fills, and stream back in the leap
      const want = air ? clamp(h.vy * 0.045, -0.5, 1.1) : 0.16 + (1 - q) * 0.8;
      st.earV += (want - st.earA) * 210 * dt - st.earV * 13 * dt;
      st.earA += st.earV * dt;
      for (const far of [1, 0])
        stroke(p.ex + (far ? -0.07 : 0.03), p.ey, far ? -0.08 : 0.08, 1.62 + st.earA + (far ? 0.2 : 0) + eager, 1.02 * k, 0.21, st.earA * 0.6 + 0.12, 1, far ? FAR : NEAR); // prettier-ignore
    }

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
      const half = 0.5 * k * (down ? 1 - 0.18 * (1 - Math.min(1, st.t / 0.1)) : 1),
        b = a - Math.PI / 2;
      stroke(px - Math.cos(a) * 0.16, py - Math.sin(a) * 0.16, 0.16, a, L + 0.16, 0.085, 0, 1, WOOD, { blunt: true });
      stroke(hx - Math.cos(b) * half, hy - Math.sin(b) * half, 0.17, b, half * 2, 0.54 * k, 0, 1, WOOD, { blunt: true }); // prettier-ignore
      // a pale moon on its cheek
      stroke(hx - Math.cos(b) * 0.1 * k, hy - Math.sin(b) * 0.1 * k, 0.18, b, 0.2 * k, 0.2 * k, 0, 1, MOON, { blunt: true, alpha: 0.9 }); // prettier-ignore
      // the swing leaves its own arc of ink behind it
      if (h.stomp && st.swing < 1)
        for (let i = 0; i < 3; i++) stroke(px + Math.cos(a + 0.3) * (0.62 + i * 0.13), py + Math.sin(a + 0.3) * (0.62 + i * 0.13), 0.14, a + 1.7, 0.9 - i * 0.12, 0.09, 1.15, 1, NEAR, { alpha: 0.7 }); // prettier-ignore
    }

    mesh.visible = used > 0;
    if (!used) return void (last = 0);
    // strokes laid last frame and not in this one fold up to nothing
    for (let i = used * N * 9; i < last * N * 9; i++) pos[i] = 0;
    last = used;
    corners.changed();
    dyes.changed();
    // half in the page's light, half its own: it has to be seen over a dark pond too
    if (light) mat.color.set(light).lerp(WHITE, 0.55);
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
