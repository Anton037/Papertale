// A painted scroll hangs beside the way on every page. As Kit comes by, what is painted on it wakes, swims out of the
// paper and leads on: to the lost page while that is still hidden, else a stretch along the way, and off into the sky.
// It never hurries Kit and never touches anything: a picture, not a rule. (Kit's own ink does the same: what a brush
// has painted with care comes alive for a while.)
import { hidingPage } from "../game/secrets.js";
import * as GFX from "../engine/index.js";
import { card, ellipsePts, rectPts, rng, sheet } from "./paper.js";
import { SHU, SUMI } from "./motifs.js";
import { Snip } from "./snip.js";
import { clamp, damp } from "./origami.js";
import { isSolid } from "../game/world.js";

const WASHI = "#f6ead0",
  GOLD = "#e3b04b";
const INK = "#241c33",
  PALE = "#f3ead8"; // (on the pages at dusk and by night the ink is light)
/** What is painted on each page's scroll. */
export const PAINTED = {
  "1-1": "koi",
  "1-2": "swallow",
  "1-3": "crane",
  "1-4": "koi",
  "1-5": "swallow",
  "1-6": "dragon",
  "2-1": "crane",
  "2-2": "koi",
  "2-3": "swallow",
  "2-4": "crane",
  "2-5": "dragon",
  "2-6": "dragon",
};
const W = 1.5,
  H = 2.3,
  UP = 1.15; // its foot over the ground

/** Where it hangs: open, level ground about a fifth along the page, clear of everything that has to be read. */
export function scrollSpot(G, tops, open) {
  const L = G.L,
    want = L.w * 0.22;
  let best = null,
    bestD = Infinity;
  // (nothing solid may stand in front of it: a straw wall, a gate)
  const clear = (x, y) => {
    for (let cx = Math.floor(x - 1.6); cx <= x + 1.6; cx++)
      for (let cy = y; cy < y + 4; cy++) if (isSolid(L, cx, cy)) return false;
    return true;
  };
  const near = (list, x, y, d) => list.some((e) => e && Math.abs(e.x - x) < d && Math.abs(e.y - y) < 5);
  for (const t of tops)
    for (let x = Math.max(12, t.x0 + 1.5); x <= Math.min(L.w - 12, t.x1 - 1.5); x += 1) {
      const d = Math.abs(x - want);
      if (d >= bestD || t.y < 1) continue;
      if (near(G.signs, x, t.y, 4.4) || near([G.finish, ...G.marks, ...G.bells, ...G.shrines], x, t.y, 3)) continue;
      if (near(L.ents, x, t.y, 1.4) || !clear(x, t.y) || !open(x, t.y)) continue;
      best = { x, y: t.y };
      bestD = d;
    }
  return best;
}

/** The painted animals: a string of parts from head to tail, each `gap` behind the one before it. */
const ANIMALS = {
  koi(ink, q) {
    const body = [0.15, 0.19, 0.18, 0.13, 0.08],
      parts = body.map((r, i) => {
        const g = new GFX.Group();
        g.add(sheet(ellipsePts(0, 0, 0.17, r, 12), i === 1 || i === 3 ? SHU : ink, { amp: 0, cast: false }));
        if (i === 1 || i === 2)
          for (const f of [-1, 1]) {
            const fin = sheet(
              [
                [0.08, f * r * 0.7],
                [-0.22, f * (r + 0.24)],
                [-0.12, f * r * 0.6],
              ],
              ink,
              { amp: 0, cast: false },
            );
            fin.position.z = -0.01;
            g.add(fin);
          }
        return g;
      });
    const tail = new GFX.Group();
    tail.add(
      sheet(
        [
          [0.1, 0],
          [-0.2, 0.24],
          [-0.42, 0.2],
          [-0.2, 0],
          [-0.42, -0.2],
          [-0.2, -0.24],
        ],
        ink,
        { amp: 0, cast: false },
      ),
    );
    parts.push(tail);
    whiskers(parts[0], ink, 0.16);
    return { parts, gap: 0.17, speed: 7, sway: 0.5 + q() * 0.1 };
  },
  crane: (ink) => bird(ink, 1.2, SHU),
  swallow: (ink) => bird(ink, 0.9, null),
  dragon(ink) {
    const n = 17,
      parts = [];
    const head = new GFX.Group();
    head.add(
      sheet(
        [
          [-0.2, -0.13],
          [0.16, -0.14],
          [0.4, -0.05],
          [0.36, 0.07],
          [0.16, 0.12],
          [-0.24, 0.36],
          [-0.12, 0.14],
          [-0.42, 0.22],
          [-0.24, 0.02],
        ],
        ink,
        { amp: 0, cast: false },
      ),
    );
    const eye = sheet(ellipsePts(0.12, 0.05, 0.035, 0.035, 8), GOLD, { amp: 0, cast: false });
    eye.position.z = 0.012;
    head.add(eye);
    whiskers(head, ink, 0.36);
    parts.push(head);
    for (let i = 1; i < n; i++) {
      const g = new GFX.Group(),
        k = i / n,
        r = 0.15 * Math.sin(Math.PI * Math.min(1, 0.35 + k * 0.72)) + 0.02;
      g.add(sheet(ellipsePts(0, 0, 0.15, r, 9), ink, { amp: 0, cast: false }));
      // a ridge of red down the back, and four short legs
      const ridge = sheet(
        [
          [0.1, r * 0.7],
          [-0.12, r + 0.13],
          [-0.08, r * 0.6],
        ],
        SHU,
        { amp: 0, cast: false },
      );
      ridge.position.z = -0.01;
      g.add(ridge);
      if (i === 4 || i === 10)
        for (const d of [0, 0.12])
          g.add(
            sheet(
              [
                [0.04 - d, -r * 0.6],
                [-0.06 - d, -r - 0.1],
                [0.1 - d, -r - 0.26],
                [-0.02 - d, -r - 0.24],
                [-0.14 - d, -r - 0.1],
                [-0.08 - d, -r * 0.5],
              ],
              ink,
              { amp: 0, cast: false },
            ),
          );
      parts.push(g);
    }
    return { parts, gap: 0.16, speed: 8, sway: 0.75 };
  },
};
function whiskers(head, ink, len) {
  for (const f of [-1, 1])
    head.add(
      sheet(
        [
          [0.14, f * 0.05],
          [0.2 + len * 0.3, f * (0.1 + len * 0.6)],
          [0.05, f * (0.12 + len * 0.7)],
          [0.16 + len * 0.2, f * (0.09 + len * 0.5)],
        ],
        ink,
        { amp: 0, cast: false },
      ),
    );
}
function bird(ink, s, crown) {
  const g = new GFX.Group();
  const add = (pts, color, z = 0) => {
    const m = sheet(
      pts.map(([x, y]) => [x * s, y * s]),
      color,
      { amp: 0, cast: false },
    );
    m.position.z = z;
    return m;
  };
  const neck = crown ? 0.75 : 0.34;
  g.add(
    add(
      [
        [neck, 0.06],
        [0.2, 0.1],
        [-0.3, 0.05],
        [-0.72, crown ? 0.03 : 0.16],
        [-0.55, -0.02],
        [-0.72, crown ? -0.06 : -0.14],
        [-0.25, -0.08],
        [0.2, -0.05],
      ],
      ink,
    ),
  );
  g.add(
    add(
      [
        [neck, 0.06],
        [neck + 0.2, 0.0],
        [neck, 0],
      ],
      GOLD,
      0.01,
    ),
  );
  if (crown) g.add(add(ellipsePts(neck - 0.04, 0.07, 0.06, 0.035, 8), crown, 0.012));
  const wings = [-1, 1].map((f) => {
    const w = new GFX.Group();
    w.add(
      add(
        [
          [0.22, 0],
          [0.1, 0.55],
          [-0.1, 0.98],
          [-0.16, 0.66],
          [-0.3, 0.72],
          [-0.26, 0.42],
          [-0.4, 0.4],
          [-0.28, 0],
        ],
        ink,
        f * 0.02,
      ),
    );
    g.add(w);
    return w;
  });
  return { parts: [g], gap: 0.2, speed: 8.5, sway: 0.22, wings };
}

export function createScroll({ G, at, z, still, root, anims }) {
  const q = rng(at.x * 3 + G.L.w);
  const night = !!G.def.dusk,
    kind = PAINTED[G.def.id] || "koi";
  const mid = at.y + UP + H / 2;

  // ---- the scroll: silk round washi, a rod top and bottom, on a stand of bamboo ----
  const s = new GFX.Group();
  s.add(card(rectPts(-W / 2 - 0.12, -H / 2 - 0.1, W + 0.24, H + 0.2), "#7d3b34", { depth: 0.03, amp: 0 }));
  {
    const f = new Snip();
    const strip = (x0, y0, x1, y1, w, c, zz) => f.strip(x0, y0, x1, y1, w, c, zz);
    f.flat(rectPts(-W / 2, -H / 2 + 0.12, W, H - 0.24), night ? "#33304f" : WASHI, 0.04);
    for (const y of [-H / 2 - 0.1, H / 2 + 0.1]) {
      strip(-W / 2 - 0.24, y, W / 2 + 0.24, y, 0.13, "#3a2a26", 0.05);
      for (const o of [-1, 1]) f.dot(o * (W / 2 + 0.24), y, 0.09, GOLD, 0.055, 0.09, 10);
    }
    // the cord, and what stays behind on the paper: a few lines of water or wind, and a red seal
    const bar = H / 2 + 0.66;
    strip(-W / 2, H / 2 + 0.14, 0, bar, 0.035, SUMI, 0.03);
    strip(W / 2, H / 2 + 0.14, 0, bar, 0.035, SUMI, 0.03);
    // two canes in the ground and one across them, tied where they meet
    const cane = night ? ["#5d6b52", "#77866a"] : ["#7f8a4c", "#a3ad68"];
    for (const o of [-1, 1]) {
      const px = o * (W / 2 + 0.5);
      strip(px + o * 0.06, -H / 2 - UP - 0.1, px, bar + 0.28, 0.13, cane[0], -0.02);
      strip(px + o * 0.06 - 0.03, -H / 2 - UP - 0.1, px - 0.03, bar + 0.28, 0.05, cane[1], -0.018);
      for (let y = -H / 2 - UP + 0.5; y < bar; y += 0.72) strip(px - 0.08, y, px + 0.1, y, 0.035, cane[0], -0.016);
      strip(px - 0.12, bar - 0.05, px + 0.12, bar + 0.07, 0.17, "#c9a869", 0.034);
    }
    strip(-W / 2 - 0.85, bar, W / 2 + 0.85, bar + 0.03, 0.12, cane[0], 0.028);
    strip(-W / 2 - 0.85, bar + 0.025, W / 2 + 0.85, bar + 0.055, 0.04, cane[1], 0.03);
    const line = night ? "#8f8ab4" : "#a89c94";
    for (let i = 0; i < 4; i++) {
      const y = -H / 2 + 0.3 + i * 0.13,
        x = (q() - 0.5) * 0.5;
      strip(x - 0.4, y, x + 0.1, y + 0.04, 0.03, line, 0.046);
      strip(x + 0.1, y + 0.04, x + 0.45, y - 0.01, 0.022, line, 0.046);
    }
    f.flat(rectPts(W / 2 - 0.3, -H / 2 + 0.2, 0.18, 0.24), SHU, 0.047);
    s.add(f.mesh());
  }
  s.position.set(at.x, mid, z);
  still(s);

  // ---- the animal: drawn on the scroll in one curl, until Kit comes by ----
  const { parts, gap, speed, sway, wings } = ANIMALS[kind](night ? PALE : INK, q);
  const all = new GFX.Group();
  root.add(all);
  for (const p of parts) all.add(p);
  const n = parts.length;
  // the curl it is painted in: down the middle of the paper in an S
  const curl = (i) => {
    const len = Math.max(1, n - 1),
      k = i / len,
      tall = Math.min(H * 0.62, gap * len * 0.72);
    return [at.x + Math.sin(k * Math.PI * 2.1) * Math.min(0.42, len * 0.045), mid + 0.12 + tall * (0.5 - k)];
  };
  const pos = parts.map((_, i) => curl(i));
  let awake = false,
    gone = false,
    turn = n > 1 ? Math.PI * 0.55 : 0.5,
    left = 46, // cells it leads on when there is nothing to show
    t0 = 0,
    near = 0;

  const view = {
    onWake: null,
    onGone: null,
    x: at.x,
    y: mid,
    get awake() {
      return awake;
    },
  };
  const place = (t) => {
    for (let i = 0; i < n; i++) {
      const p = parts[i],
        a = i ? pos[i - 1] : null;
      const dir = a ? Math.atan2(a[1] - pos[i][1], a[0] - pos[i][0]) : turn;
      const flip = Math.cos(turn) < 0 && (wings || kind === "dragon") ? -1 : 1;
      p.position.set(pos[i][0], pos[i][1], (awake ? 0.75 : z + 0.09) - i * 0.004);
      // (a bird never stands on its head: it leans into its way, and turns round like a card)
      p.rotation.z = wings ? clamp(Math.asin(Math.sin(turn)) * 0.6, -0.6, 0.6) : dir;
      if (wings) p.scale.x = flip;
      else p.scale.y = flip; // (never on its back)
    }
    if (wings) {
      // three or four beats, then a glide
      const beat = awake ? Math.sin(t * 13) * clamp(0.6 + Math.sin(t * 1.7), 0.12, 1) : 0.6;
      wings[0].scale.y = 0.35 + beat * 0.8;
      wings[1].scale.y = 0.28 + beat * 0.62;
    }
  };
  anims.push((t, dt) => {
    if (gone) return;
    const h = G.hero;
    if (!awake) {
      // it stirs as Kit comes near, and is off
      const d = Math.hypot(h.x - at.x, h.y - at.y);
      near = damp(near, d < 7 ? 1 : 0, 3, dt);
      for (let i = 0; i < n; i++) {
        const c = curl(i);
        pos[i][0] = c[0] + Math.sin(t * 5 - i * 0.6) * 0.035 * near;
        pos[i][1] = c[1];
      }
      place(t);
      if (dt && d < 2.6 && G.state === "play") {
        awake = true;
        t0 = t;
        view.onWake?.(at.x, mid);
      }
      return;
    }
    const age = t - t0,
      lost = G.page && !G.page.taken;
    let gx, gy;
    if (age < 1.6) {
      // once round Kit
      const a = age * 4;
      gx = h.x + Math.cos(a) * 2.2;
      gy = h.y + 1.4 + Math.sin(a) * 1.7;
    } else if (lost && Math.hypot(G.page.x - h.x, G.page.y - h.y) < 9) {
      // it has lost the scent: somewhere here, and to and fro over the place it goes. The finding is Kit's (and once the
      // hollow is open, it circles the page)
      const hid = hidingPage(G),
        a = t * (hid ? 1.3 : 2.2);
      gx = G.page.x + Math.cos(a) * (hid ? 5.5 : 1.3);
      gy = (hid ? h.y + 3 : G.page.y) + Math.sin(a * (hid ? 2 : 1)) * 0.9;
    } else {
      // on ahead, and waiting there
      const way = lost ? Math.sign(G.page.x - h.x) || 1 : 1;
      gx = h.x + way * 5.5 + Math.sin(t * 1.1) * 1.2;
      gy = h.y + 3 + Math.sin(t * 1.9) * 0.8;
      if (!lost) left -= Math.max(0, h.vx) * dt + dt * 0.8;
      if (left < 0) gy += -left * 3 + 6;
    }
    const head = pos[0],
      far = Math.hypot(gx - head[0], gy - head[1]);
    const to = Math.atan2(gy - head[1], gx - head[0]) + Math.sin(t * 6) * sway * 0.6;
    const da = Math.atan2(Math.sin(to - turn), Math.cos(to - turn));
    turn += clamp(da, -5.5 * dt, 5.5 * dt);
    const v = clamp(far * 2.4, speed * 0.4, speed * 2.2);
    head[0] += Math.cos(turn) * v * dt;
    head[1] += Math.sin(turn) * v * dt;
    for (let i = 1; i < n; i++) {
      const a = pos[i - 1],
        b = pos[i],
        d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      b[0] = a[0] + ((b[0] - a[0]) / d) * gap;
      b[1] = a[1] + ((b[1] - a[1]) / d) * gap;
    }
    place(t);
    if (left < 0 && head[1] > h.y + 11) {
      gone = true;
      all.visible = false;
    }
  });
  return view;
}
