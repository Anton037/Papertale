// The Hush, on the last page: spilled ink that has got up and doesn't know what it is. The whole of it is one mesh laid
// afresh every frame (as Kit's own ink is, heroInk.js), because nothing of it ever keeps its shape: a puddle, licks of
// ink and a hump with two eyes in it, the arms it throws out, the waves and drops it sends, and the letters it tore out
// of somebody's story. It bristles while it is afraid. Every page read to it stays in it as a line of writing, and the
// more it has heard, the rounder and calmer it stands.
//   Round it lies the ring within which it can hear, and over Kit hangs the page being read, filling up line by line.
import * as GFX from "../engine/index.js";
import { clamp, damp } from "./origami.js";
import { glow } from "./paper.js";
import { GOLD, VIOLET } from "./foes.js";
import { buildWave } from "./lateStrokes.js";
import { HUSH } from "../game/hush.js";

const TRIS = 2600;
const { sin, cos, PI, min, max, abs, hypot } = Math;
const rgb = (h) => new GFX.Color(h).toArray([], 0);
const INK = rgb("#2b2140"),
  DEEP = rgb("#191129"),
  LICK = rgb("#382b55"),
  LIGHT = rgb("#5b4a86"),
  EYE = rgb("#f3e8ff"),
  IRIS = rgb("#6b3fc0"),
  PUPIL = rgb("#160f26"),
  BROW = rgb("#0f0a1c"),
  GOLDS = rgb("#f7c548"),
  PALE = rgb("#ffe9a8"),
  VIOLETS = rgb("#8a4df0"),
  LILAC = rgb("#dcc4ff"),
  PAPER = rgb("#fff6dc"),
  EDGE = rgb("#c9a86a"),
  WROTE = rgb("#ffd98a");
const ease = (k) => k * k * (3 - 2 * k);

export function createHushView(root, G) {
  const s = G.hush;
  const pos = new Float32Array(TRIS * 9),
    col = new Float32Array(TRIS * 12);
  const geo = new GFX.Geometry(),
    corners = new GFX.Attribute(pos, 3),
    dyes = new GFX.Attribute(col, 4);
  geo.setAttribute("position", corners);
  geo.setAttribute("color", dyes);
  geo.setIndex(Uint32Array.from({ length: TRIS * 3 }, (_, i) => i));
  // the room it needs is the whole of its place (measured once)
  pos.set([s.A.x0 - 12, s.A.floor - 1, -0.6, s.A.x1 + 12, s.A.floor + 14, 0.6]);
  geo.bounds();
  const mesh = new GFX.Mesh(geo, new GFX.UnlitMaterial({ vertexColors: true, side: GFX.DOUBLE, transparent: true }));
  root.add(mesh);
  const spark = glow(GOLD, 2.4, 0),
    lamp = glow("#ffe0a0", 5, 0);
  root.add(spark, lamp);
  const breakers = [buildWave(false), buildWave(false)];
  for (const b of breakers) {
    b.visible = false;
    root.add(b);
  }
  const gold = new GFX.Color(GOLD),
    violet = new GFX.Color(VIOLET);

  // ---------- laying triangles ----------
  let used = 0,
    last = 0,
    Zed = 0;
  function tri(ax, ay, bx, by, cx, cy, c, a) {
    if (used >= TRIS) return;
    let v = used * 9,
      k = used * 12;
    used++;
    pos[v++] = ax;
    pos[v++] = ay;
    pos[v++] = Zed;
    pos[v++] = bx;
    pos[v++] = by;
    pos[v++] = Zed;
    pos[v++] = cx;
    pos[v++] = cy;
    pos[v] = Zed;
    for (let i = 0; i < 3; i++) {
      col[k++] = c[0];
      col[k++] = c[1];
      col[k++] = c[2];
      col[k++] = a;
    }
  }
  /** Whatever is laid later lies a hair in front of what is there already. */
  const over = () => (Zed += 0.0005);
  function oval(x, y, rx, ry, c, a = 1, n = 16, turn = 0) {
    over();
    const ct = cos(turn),
      st = sin(turn);
    let px = x + rx * ct,
      py = y + rx * st;
    for (let i = 1; i <= n; i++) {
      const u = cos((i / n) * PI * 2) * rx,
        w = sin((i / n) * PI * 2) * ry,
        qx = x + u * ct - w * st,
        qy = y + u * st + w * ct;
      tri(x, y, px, py, qx, qy, c, a);
      px = qx;
      py = qy;
    }
  }
  const pt = [0, 0],
    LONG = 60,
    lx = new Float32Array(LONG),
    ly = new Float32Array(LONG);
  /** A stroke through `at(u, out)`, `wide(u)` across. */
  function ribbon(at, wide, c, a = 1, n = 14) {
    over();
    for (let i = 0; i < n; i++) {
      at(i / (n - 1), pt);
      lx[i] = pt[0];
      ly[i] = pt[1];
    }
    let ox = 0,
      oy = 0,
      ux = 0,
      uy = 0;
    for (let i = 0; i < n; i++) {
      const p = max(0, i - 1),
        q = min(n - 1, i + 1),
        dx = lx[q] - lx[p],
        dy = ly[q] - ly[p],
        w = wide(i / (n - 1)) / 2 / (hypot(dx, dy) || 1);
      const ax = lx[i] - dy * w,
        ay = ly[i] + dx * w,
        bx = lx[i] + dy * w,
        by = ly[i] - dx * w;
      if (i) {
        tri(ox, oy, ux, uy, ax, ay, c, a);
        tri(ux, uy, bx, by, ax, ay, c, a);
      }
      ox = ax;
      oy = ay;
      ux = bx;
      uy = by;
    }
  }
  const line = (x0, y0, x1, y1, w, c, a = 1) => {
    over();
    const d = hypot(x1 - x0, y1 - y0) || 1,
      nx = (-(y1 - y0) / d) * w * 0.5,
      ny = ((x1 - x0) / d) * w * 0.5;
    tri(x0 + nx, y0 + ny, x0 - nx, y0 - ny, x1 + nx, y1 + ny, c, a);
    tri(x0 - nx, y0 - ny, x1 - nx, y1 - ny, x1 + nx, y1 + ny, c, a);
  };

  // ---------- how it feels, eased ----------
  const at = { fear: 1, sunk: 0, lift: 0, near: 0, x: s.x, face: -1, page: 0, px: 0, py: 0, wide: 0, melt: 0, hop: 0 };
  let flash = 0, // a page has just been heard to its end
    recoil = 0,
    asked = 0;
  const written = new Float32Array(HUSH.pages);

  /** Half the hump's width at height u (0..1), and how it wavers. */
  const swell = (u, t) =>
    (1.28 * Math.sqrt(max(0, 1 - u ** 2.4)) + 0.08 * sin(u * 7 + t * 2)) * (1 + at.fear * 0.06 * sin(u * 23 - t * 7));

  function creature(t) {
    const x = at.x,
      y = s.A.floor + 0.1,
      up = 1 - at.sunk,
      F = at.fear,
      f = at.face;
    const breath = sin(t * (1.6 + F * 1.6)) * 0.04;
    const tall = (2.35 + breath + at.lift * 0.5 - recoil * 0.45) * up,
      broad = 1 - breath * 0.7 - at.lift * 0.1 + recoil * 0.14 + at.sunk * 0.4;
    // it leans towards whoever speaks to it once it isn't afraid of them, and away while it is
    const lean = f * (0.32 * (1 - F) * at.near - 0.3 * F * at.near) - f * recoil * 0.5 - f * at.lift * 0.35;
    const bend = (u) => lean * u * u;

    Zed = -0.36;
    // the puddle it stands in
    oval(x, y + 0.02, (1.75 + at.sunk * 0.9) * (1 + breath), 0.2 + at.sunk * 0.05, DEEP, 1, 22);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.9 + 0.4;
      oval(x + cos(a) * (2 + at.sunk), y + 0.03, 0.22 + 0.1 * sin(t + i), 0.07, INK, 1, 8);
    }
    if (up < 0.03) return;
    // licks of ink thrown up out of it: long and wild while it is afraid
    const n = 9;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        a = PI * (1 - u),
        long = (0.35 + F * (0.7 + 0.45 * sin(i * 2.7))) * up * (1 + at.lift * 0.5),
        bx = x + cos(a) * 0.95 * broad,
        by = y + (0.45 + sin(a) * 1.55) * (tall / 2.35),
        sway = sin(t * (1.4 + F * 3) + i * 1.7) * (0.16 + F * 0.22);
      ribbon(
        (k, o) => {
          const b = a + (sway + (i % 2 ? 0.7 : -0.7) * F) * k;
          o[0] = bx + bend((by - y) / tall) + cos(b) * long * k * 1.25;
          o[1] = by + sin(b) * long * k * 1.25;
        },
        (k) => 0.62 * (1 - k) ** 0.8,
        i % 3 ? INK : LICK,
        1,
        8,
      );
    }
    // the hump, and the deeper dark inside it
    const hump = (k, c, down = 0) => {
      over();
      const m = 14;
      let pw = swell(0, t) * broad * k * 1.12,
        py = y,
        pb = 0;
      for (let i = 1; i <= m; i++) {
        const u = i / m,
          w = swell(u, t) * broad * k,
          qy = y + u * tall * k - down * u,
          b = bend(u);
        tri(x + pb - pw, py, x + pb + pw, py, x + b + w, qy, c, 1);
        tri(x + pb - pw, py, x + b + w, qy, x + b - w, qy, c, 1);
        pw = w;
        py = qy;
        pb = b;
      }
    };
    hump(1, INK);
    hump(0.8, DEEP, 0.05);
    // light on the wet of it
    for (let i = 0; i < 3; i++)
      ribbon(
        (k, o) => {
          const u = 0.42 + i * 0.13 + k * 0.17;
          o[0] = x + bend(u) - swell(u, t) * broad * (0.9 - i * 0.02);
          o[1] = y + u * tall;
        },
        (k) => 0.1 * sin(PI * k),
        LIGHT,
        0.9,
        6,
      );
    // what it has heard: a line of writing for each page, going round in it
    for (let i = 0; i < HUSH.pages; i++) {
      const w = written[i];
      if (w < 0.02) continue;
      const u = 0.1 + (i % 4) * 0.105,
        side = floorMod(i * 0.37 + t * 0.035 * (i % 2 ? 1 : -1), 1) * 2 - 1,
        half = swell(u, t) * broad * 0.7,
        fade = 1 - abs(side) ** 4;
      const cx = x + bend(u) + side * half;
      for (let q = 0; q < 4; q++) {
        const wx = cx + (q - 1.5) * 0.15;
        line(wx - 0.05, y + u * tall + 0.02 * sin(q * 5 + i), wx + 0.05, y + u * tall - 0.02 * sin(q * 3 + i), 0.05, WROTE, 0.75 * w * fade); // prettier-ignore
      }
    }
    face(x + bend(0.66), y + tall * 0.64, up, t);
    arms(x, y, tall, t);
  }
  const floorMod = (a, b) => ((a % b) + b) % b;

  function face(x, y, up, t) {
    const F = at.fear,
      f = at.face,
      H = G.hero,
      k = up < 0.6 ? up / 0.6 : 1;
    const blink = sin(t * 0.83) > 0.985 || sin(t * 1.31 + 2) > 0.993 ? 0.12 : 1;
    const happy = s.mode === "held" || (s.mode === "hand" && s.hold > 0.6);
    const drowsy = s.mode === "calm" || s.mode === "listen" ? 0.72 : 1;
    const wide = 1 + (s.startled > 0 ? 0.3 : 0) + at.lift * 0.15;
    const dx = (H.rx ?? H.x) - x,
      dy = (H.ry ?? H.y) + 0.6 - y,
      d = hypot(dx, dy) || 1;
    for (const e of [-1, 1]) {
      const ex = x + f * 0.24 + e * 0.36,
        ey = y + 0.02 * sin(t * 2 + e);
      if (happy) {
        // shut, and curved upwards
        ribbon(
          (u, o) => {
            o[0] = ex + (u - 0.5) * 0.44;
            o[1] = ey + sin(u * PI) * 0.16;
          },
          (u) => 0.1 * sin(PI * min(1, u + 0.1)) + 0.02,
          EYE,
          1,
          9,
        );
        continue;
      }
      const ry = 0.29 * blink * drowsy * wide * k;
      oval(ex, ey, 0.24 * wide, ry, EYE, 1, 14);
      if (ry > 0.1) {
        const lx = ex + (dx / d) * 0.09,
          ly = ey + (dy / d) * 0.08;
        oval(lx, ly, 0.125, min(0.15, ry * 0.85), IRIS, 1, 10);
        oval(lx, ly, 0.065, min(0.1, ry * 0.6), PUPIL, 1, 8);
        oval(lx - 0.05, ly + 0.06, 0.032, 0.032, EYE, 1, 6);
      }
      // brows drawn up in the middle: it isn't angry
      const by = ey + 0.36 * wide + at.lift * 0.05,
        tilt = 0.13 * F + 0.03;
      line(ex - 0.2, by + e * tilt, ex + 0.2, by - e * tilt, 0.09 * (0.5 + F * 0.5), BROW, 0.4 + 0.6 * F);
    }
    // the one word it knows
    const open = s.mode === "cry" ? (s.sent ? 1 : s.wind * 0.35) : s.mode === "rain" ? 0.3 : 0;
    if (open > 0.02) {
      oval(x + f * 0.24, y - 0.5, 0.12 + open * 0.16, 0.06 + open * 0.3, PUPIL, 1, 14);
      oval(x + f * 0.24, y - 0.5, 0.07 + open * 0.1, 0.02 + open * 0.2, VIOLETS, 0.8 * open, 12);
    }
    // it weeps ink
    if (s.mode === "rain")
      for (const e of [-1, 1])
        for (let i = 0; i < 2; i++) {
          const q = floorMod(t * 1.3 + i * 0.5 + e * 0.2, 1);
          oval(x + f * 0.24 + e * 0.38, y - 0.25 - q * 1.1, 0.055, 0.1, LILAC, 1 - q, 8);
        }
  }

  /** One arm from the shoulder to (tx, ty), sagging by `sag`, with fingers of ink at its end. */
  function arm(sx, sy, tx, ty, sag, thick, c, rim, open = 1) {
    const mx = (sx + tx) / 2,
      my = (sy + ty) / 2 + sag;
    const way = (u, o) => {
      const v = 1 - u;
      o[0] = v * v * sx + 2 * v * u * mx + u * u * tx;
      o[1] = v * v * sy + 2 * v * u * my + u * u * ty;
    };
    const wide = (u) => thick * (1 - u * 0.62);
    if (rim) ribbon(way, (u) => wide(u) + 0.13, rim, 0.9, 16);
    ribbon(way, wide, c, 1, 16);
    const a = Math.atan2(ty - my, tx - mx);
    if (rim) oval(tx, ty, thick * 0.42 + 0.08, thick * 0.42 + 0.08, rim, 0.9, 12);
    for (const q of [-0.8, -0.27, 0.27, 0.8]) {
      const b = a + q * open,
        l = thick * 0.95;
      ribbon((u, o) => ((o[0] = tx + cos(b) * l * u), (o[1] = ty + sin(b) * l * u)), (u) => thick * 0.3 * (1 - u * 0.7), c, 1, 4); // prettier-ignore
    }
    oval(tx, ty, thick * 0.42, thick * 0.42, c, 1, 12);
  }
  function arms(x, y, tall, t) {
    const f = at.face,
      sy = y + tall * 0.5;
    Zed = 0.12;
    if (s.mode === "swat") {
      const back = f * -1.7,
        hy = y + tall * (s.arm ? 0.95 : 0.8);
      const rim = s.glint ? GOLDS : null;
      if (s.tip) {
        // thrown out in a moment, and drawn in again
        const over = s.mt - (s.n ? HUSH.swat.wind : HUSH.swat.first) - s.str[s.n],
          k = over < 0.05 ? over / 0.05 : 1 - ease(clamp((over - 0.12) / 0.22, 0, 1));
        arm(x + f * 0.7, sy, x + f * 0.7 + (s.tip.x - x - f * 0.7) * max(0.1, k), sy + (s.tip.y - sy) * k, s.arm ? 0.9 * k : -0.5 * k, 0.52, INK, GOLDS); // prettier-ignore
      } else {
        const w = ease(clamp(s.wind * 1.6, 0, 1)),
          q = s.glint ? sin(t * 60) * 0.03 : 0;
        arm(x + f * 0.85, sy - 0.25, x + f * 0.9 + back * w + q, sy + (hy - sy + 0.7) * w, 0.5 * w, 0.52, INK, rim, 0.7);
        spot(x + f * 0.9 + back * w, sy + (hy - sy + 0.7) * w, gold);
      }
    } else if (s.mode === "slam") {
      const T = HUSH.slam,
        w = s.mt < T.wind ? ease(clamp(s.wind * 1.4, 0, 1)) : 0,
        d = s.mt < T.wind ? 0 : 1 - ease(clamp((s.mt - T.wind - 0.25) / 0.3, 0, 1));
      for (const e of [-1, 1]) {
        const ux = x + e * (0.6 + w * 0.5 + d * 0.9),
          uy = d ? y + 0.15 + (1 - d) * 0.8 : sy + w * 2.1;
        arm(x + e * 0.7, sy, ux, uy, d ? 0.5 : 0.1, 0.56, INK, s.glint ? VIOLETS : null);
      }
      if (s.glint) spot(x, sy + 2.2, violet);
    } else if (s.mode === "letters" && s.mt < HUSH.letters.wind + 0.6) {
      const w = ease(clamp(s.mt / HUSH.letters.wind, 0, 1)) * (1 - clamp((s.mt - HUSH.letters.wind - 0.2) / 0.4, 0, 1));
      for (const e of [-1, 1]) arm(x + e * 0.7, sy, x + e * (0.9 + w * 0.9), sy + w * 1.5, 0.3 * w, 0.44, INK, null);
    } else if (s.mode === "cry") {
      const w = ease(clamp(s.wind * 1.5, 0, 1));
      // hands over where its ears would be
      for (const e of [-1, 1]) arm(x + e * 0.95, sy - 0.2, x + e * (1.05 - w * 0.1), sy + 0.65 * w, e * 0.1, 0.42, INK, null, 0.4); // prettier-ignore
      if (s.glint) spot(x, y + tall * 0.55, violet);
    } else if ((s.mode === "hand" || s.mode === "held") && s.tip) {
      const out = s.mode === "held" ? 1 : s.out || 0;
      if (out > 0.02) arm(x + f * 0.8, sy - 0.1, s.tip.x, s.tip.y - 0.05, -0.35 * out, 0.4, LICK, null, 0.8);
    }
  }
  let lit = 0,
    litX = 0,
    litY = 0;
  function spot(x, y, c) {
    if (!s.glint) return;
    lit = 1;
    litX = x;
    litY = y;
    spark.material.color.copy(c);
  }

  // ---------- what it sends out ----------
  function thrown(t) {
    const y = s.A.floor + 0.1;
    Zed = 0.16;
    // (the same breakers that every heavy landing sends out)
    breakers.forEach((b, i) => {
      const w = s.waves[i];
      if (!(b.visible = !!w)) return;
      const gone = clamp((HUSH.slam.far - abs(w.x - w.from)) / 2.5, 0, 1),
        up = clamp((abs(w.x - w.from) - 0.6) / 1.2, 0.3, 1);
      b.position.set(w.x, s.A.floor, 0.18);
      b.scale.set(w.dir, min(up, 0.35 + gone * 0.65) * (1.05 + sin(t * 26 + i) * 0.08), 1);
    });
    for (const m of s.marks) {
      const k = clamp(m.t / m.at, 0, 1),
        half = HUSH.rain.half;
      // where it will fall fills up with violet
      oval(m.x, y + 0.05, half, 0.17, VIOLETS, 0.35 * (1 - clamp((m.t - m.at) / 0.25, 0, 1)), 18);
      oval(m.x, y + 0.06, half * k, 0.16 * k, VIOLETS, m.t < m.at ? 0.85 : 0, 18);
      const fall = clamp((m.t - m.at + 0.22) / 0.22, 0, 1);
      if (m.t > m.at - 0.22 && m.t < m.at + 0.04) {
        const dy = y + (1 - fall) * 8;
        oval(m.x, dy + 0.35, 0.34, 0.42, INK, 1, 14);
        tri(m.x - 0.3, dy + 0.52, m.x + 0.3, dy + 0.52, m.x, dy + 2.2, INK, 1);
        ribbon((u, o) => ((o[0] = m.x - 0.18), (o[1] = dy + 0.2 + u * 0.6)), (u) => 0.1 * sin(PI * u), VIOLETS, 1, 5);
      } else if (m.t >= m.at) {
        const q = (m.t - m.at) / 0.25;
        for (const e of [-1, -0.45, 0.45, 1])
          ribbon((u, o) => ((o[0] = m.x + e * (0.25 + u * 0.7 * (0.5 + q))), (o[1] = y + sin(u * PI * 0.7) * (1.3 - abs(e) * 0.5) * sin(PI * min(1, q + 0.15)))), (u) => 0.2 * (1 - u), INK, 1 - q * 0.6, 7); // prettier-ignore
      }
    }
    const q = s.ring;
    if (q) {
      const a = 1 - clamp((q.r - HUSH.cry.far + 2) / 2, 0, 1);
      const arc = (r, w, c, k) => {
        // (only what stands over the ground)
        const low = Math.asin(clamp((q.y - y + 0.3) / r, 0, 1));
        ribbon(
          (u, o) => {
            const b = -low + u * (PI + 2 * low),
              rr = r + 0.07 * sin(b * 9 + t * 14);
            o[0] = q.x + cos(b) * rr;
            o[1] = q.y + sin(b) * rr;
          },
          () => w,
          c,
          a * k,
          LONG,
        );
      };
      arc(q.r, 0.6, VIOLETS, 0.8);
      arc(q.r + 0.24, 0.14, LILAC, 1);
      if (q.r > 1.2) arc(q.r - 0.7, 0.14, VIOLETS, 0.4);
    }
    // a torn scrap with a letter on it, behind every gold spark
    Zed = 0.14;
    for (const o of G.shots) {
      if (!o.letter) continue;
      const x = o.rx ?? o.x,
        yy = o.ry ?? o.y,
        a = o.hold ? sin(t * 3 + o.letter) * 0.25 : t * 9 + o.letter,
        cs = cos(a) * 0.38,
        sn = sin(a) * 0.38;
      tri(x - cs + sn, yy - sn - cs, x + cs + sn, yy + sn - cs, x + cs * 0.9 - sn, yy + sn * 0.9 + cs, PAPER, 1);
      tri(x - cs + sn, yy - sn - cs, x + cs * 0.9 - sn, yy + sn * 0.9 + cs, x - cs * 0.8 - sn, yy - sn * 0.8 + cs, PAPER, 1); // prettier-ignore
      for (const k of [-0.4, 0.1, 0.55])
        line(x - cs * 0.55 - sn * k, yy - sn * 0.55 + cs * k, x + cs * 0.5 - sn * k, yy + sn * 0.5 + cs * k, 0.07, INK, 1); // prettier-ignore
    }
  }

  // ---------- being read to ----------
  function hearing(t) {
    const y = s.y + 0.9,
      show = at.wide,
      quiet = s.mode === "listen" || s.mode === "hand",
      R = quiet ? HUSH.last.near : HUSH.near;
    if (show > 0.02) {
      Zed = -0.42;
      const c = at.near > 0.5 ? GOLDS : LIGHT,
        a = (0.28 + at.near * 0.4) * show,
        n = 44;
      for (let i = 0; i < n; i++) {
        const a0 = ((i + t * 0.6) / n) * PI * 2,
          a1 = a0 + (PI * 1.1) / n,
          y0 = y + sin(a0) * R,
          y1 = y + sin(a1) * R;
        if (y0 < s.A.floor + 0.15 || y1 < s.A.floor + 0.15) continue;
        line(at.x + cos(a0) * R, y0, at.x + cos(a1) * R, y1, 0.07 + at.near * 0.04, c, a);
      }
    }
    if (at.page < 0.02) return;
    // the page in the air over Kit, and as much of it as has been read
    const k = ease(min(1, at.page)),
      x = at.px,
      py = at.py + sin(t * 2.1) * 0.06,
      w = 0.46 * k,
      h = 0.6 * k,
      lean = 0.06 * sin(t * 1.3);
    Zed = 0.3;
    const put = (a, b, c, d, ww, colr, al) => line(x + a - b * lean, py + b + a * lean, x + c - d * lean, py + d + c * lean, ww, colr, al); // prettier-ignore
    put(0, -h - 0.04, 0, h + 0.04, w * 2 + 0.08, EDGE, 0.9 * k);
    put(0, -h, 0, h, w * 2, PAPER, k);
    const rows = 5;
    for (let i = 0; i < rows; i++) {
      const v = h * (0.66 - i * 0.33),
        full = i === rows - 1 ? 0.55 : 1,
        got = clamp(s.k * rows - i, 0, 1);
      put(-w * 0.74, v, w * (-0.74 + 1.48 * full), v, 0.045 * k, EDGE, 0.45 * k);
      if (got > 0) put(-w * 0.74, v, w * (-0.74 + 1.48 * full * got), v, 0.085 * k, INK, k);
    }
    if (flash > 0) put(0, -h, 0, h, w * 2, PALE, flash);
  }

  function update(dt, t) {
    used = 0;
    lit = 0;
    const H = G.hero,
      hx = H.rx ?? H.x,
      hy = H.ry ?? H.y,
      quiet = s.mode === "calm" || s.mode === "listen" || s.mode === "hand" || s.mode === "held";
    at.x = Math.abs(s.x - at.x) > 2.5 ? s.x : damp(at.x, s.x, 30, dt);
    at.fear = damp(at.fear, quiet ? s.fear * 0.4 : 0.25 + s.fear * 0.75, 2.5, dt);
    at.sunk = damp(at.sunk, s.mode === "flee" ? s.sunk : 0, 30, dt);
    at.face = damp(at.face, s.face, 9, dt);
    at.near = damp(at.near, s.near ? 1 : 0, 6, dt);
    at.wide = damp(at.wide, s.awake() && s.mode !== "calm" && s.mode !== "flee" ? 1 : 0, 4, dt);
    const heave = s.mode === "slam" ? (s.sent ? -0.5 : s.wind) : s.mode === "cry" ? (s.sent ? 0.5 : -0.4 * s.wind) : 0;
    at.lift = damp(at.lift, heave, heave < at.lift ? 22 : 9, dt);
    recoil = max(0, recoil - dt * 2.2);
    flash = max(0, flash - dt * 1.6);
    asked = s.near && s.read < HUSH.pages && s.k > 0.01 && G.state === "play" ? 0.35 : asked - dt;
    at.page = damp(at.page, asked > 0 || flash > 0 ? 1.02 : 0, 10, dt);
    const px = hx - H.face * 0.85,
      py = hy + 2.05;
    if (at.page < 0.05) ((at.px = px), (at.py = py));
    at.px = damp(at.px, px, 7, dt);
    at.py = damp(at.py, py, 7, dt);
    for (let i = 0; i < HUSH.pages; i++) written[i] = damp(written[i], i < s.read ? 1 : 0, 3, dt);
    hearing(t);
    creature(t);
    thrown(t);
    spark.material.opacity = damp(spark.material.opacity, lit * 0.95, lit ? 30 : 14, dt);
    if (lit) spark.position.set(litX, litY, 0.4);
    const warm = s.mode === "held" ? 0.75 : s.mode === "hand" ? 0.25 + 0.4 * clamp(s.hold / HUSH.hand.hold, 0, 1) : 0;
    lamp.material.opacity = damp(lamp.material.opacity, warm, 4, dt);
    if (s.tip) lamp.position.set(s.tip.x, s.tip.y + 0.2, 0.35);
    // (what is left over from the last frame is folded away)
    if (last > used) pos.fill(0, used * 9, last * 9);
    last = used;
    corners.changed();
    dyes.changed();
  }
  function onEvent(e) {
    if (e.type === "hushPage") flash = 1;
    if (e.type === "hushStruck" || e.type === "hushShy") recoil = 1;
    if (e.type === "hushWord") recoil = max(recoil, 0.35);
    if (e.type === "respawn") at.x = s.x;
  }
  return { update, onEvent };
}
