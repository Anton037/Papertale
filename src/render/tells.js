// The signs over a fighter's head: one stroke of the brush for each kind of blow, the same whoever strikes it (which one
// is coming is settled in game/moves.js). It is painted in plain ink while the weapon is held back, and takes on its
// colour the moment the blow is really on its way: gold to parry, violet to jump.
import * as GFX from "../engine/index.js";
import { keep } from "./paper.js";
import { strokesGeo, strokeMat, ensoGeo } from "./brushwork.js";
import { damp, clamp } from "./origami.js";
import { signOf } from "../game/moves.js";

const COLOR = { gold: "#ffc94d", violet: "#b277ff" };
const PAPER = "#fbf3e2",
  INK = "#221a2e";

/** One pull of the brush through some points, `w` wide in the middle. */
function pull(pts, w, { tip = 0.25, end = 0.35 } = {}) {
  const N = 14,
    at = (k) => {
      const f = k * (pts.length - 1),
        i = Math.min(pts.length - 2, Math.floor(f)),
        u = f - i;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u];
    };
  const rows = Array.from({ length: N + 1 }, (_, i) => {
    const k = i / N,
      [x, y] = at(k),
      [ax, ay] = at(Math.max(0, k - 0.04)),
      [bx, by] = at(Math.min(1, k + 0.04)),
      l = Math.hypot(bx - ax, by - ay) || 1,
      q = (w / 2) * Math.min(1, tip + k * 4, end + (1 - k) * 4),
      nx = (-(by - ay) / l) * q,
      ny = ((bx - ax) / l) * q;
    return [x + nx, y + ny, x - nx, y - ny];
  });
  return { rows, u0: 0.55, u1: 0.98 };
}
const arc = (cx, cy, r, a0, a1, n = 9) =>
  Array.from({ length: n }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / (n - 1);
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });

// drawn for a fighter that looks to the right, about one high
const SIGNS = {
  // one cut, from above
  cut: [pull(arc(-0.5, -0.42, 0.88, 1.35, 0.12), 0.26)],
  // two of them, crossed: it costs two hearts
  heavy: [
    pull(
      [
        [-0.34, 0.36],
        [0.34, -0.36],
      ],
      0.2,
    ),
    pull(
      [
        [0.34, 0.36],
        [-0.34, -0.36],
      ],
      0.2,
    ),
  ],
  // straight ahead, fast
  dash: [
    pull(
      [
        [-0.38, 0.3],
        [-0.06, 0],
        [-0.38, -0.3],
      ],
      0.15,
      { tip: 0.6, end: 0.6 },
    ),
    pull(
      [
        [0.0, 0.34],
        [0.36, 0],
        [0.0, -0.34],
      ],
      0.2,
      { tip: 0.6, end: 0.6 },
    ),
  ],
  // up, over, and down
  leap: [
    pull(arc(-0.04, -0.12, 0.34, Math.PI, 0.12), 0.15),
    pull(
      [
        [0.08, -0.12],
        [0.3, -0.4],
        [0.5, -0.1],
      ],
      0.16,
      { tip: 0.6, end: 0.6 },
    ),
  ],
  // an arrow, or whatever else flies
  throw: [
    pull(
      [
        [-0.46, 0],
        [0.24, 0],
      ],
      0.13,
      { tip: 0.7 },
    ),
    pull(
      [
        [0.1, 0.27],
        [0.5, 0],
        [0.1, -0.27],
      ],
      0.19,
      { tip: 0.5, end: 0.5 },
    ),
    pull(
      [
        [-0.5, 0.24],
        [-0.3, 0.02],
      ],
      0.1,
    ),
    pull(
      [
        [-0.5, -0.24],
        [-0.3, -0.02],
      ],
      0.1,
    ),
  ],
  // flat along the ground, and the way out of it
  low: [
    pull(
      [
        [-0.46, -0.3],
        [-0.15, -0.36],
        [0.15, -0.28],
        [0.46, -0.34],
      ],
      0.17,
    ),
    pull(
      [
        [-0.24, 0.02],
        [0, 0.32],
        [0.24, 0.02],
      ],
      0.17,
      { tip: 0.6, end: 0.6 },
    ),
  ],
  // down on the ground, which shakes to both sides
  slam: [
    pull(
      [
        [0, 0.44],
        [0, -0.14],
      ],
      0.24,
    ),
    pull(
      [
        [-0.08, -0.24],
        [-0.46, -0.36],
      ],
      0.16,
    ),
    pull(
      [
        [0.08, -0.24],
        [0.46, -0.36],
      ],
      0.16,
    ),
    pull(
      [
        [-0.3, -0.02],
        [-0.46, 0.1],
      ],
      0.1,
    ),
    pull(
      [
        [0.3, -0.02],
        [0.46, 0.1],
      ],
      0.1,
    ),
  ],
};
let geos = null,
  ring = null;

/** The sign of one fighter. `show(e, x, y, dt)` once a frame. */
export function createTell(root) {
  geos ||= Object.fromEntries(Object.entries(SIGNS).map(([k, s]) => [k, keep(strokesGeo(s))]));
  ring ||= keep(ensoGeo(0.62, 0.7));
  const g = new GFX.Group();
  // (dark under the colour, so it is read before a pale sky and before a dark cave)
  const mats = [PAPER, INK, INK].map((c) => strokeMat(c));
  const [under, over, round] = mats.map((m, i) => {
    const q = new GFX.Mesh(i < 2 ? geos.cut : ring, m);
    q.position.z = i * 0.01;
    q.renderOrder = 20 + i;
    g.add(q);
    return q;
  });
  under.scale.setScalar(1.12);
  g.visible = false;
  root.add(g);
  let was = null,
    lit = 0,
    seen = 0,
    turn = 0;
  return {
    g,
    show(e, x, y, dt, big = 1, s = signOf(e)) {
      if (s && (s.tell !== was || (lit > 0 && !s.lit))) {
        // a new one: it is painted afresh
        was = s.tell;
        under.geometry = over.geometry = geos[was];
        lit = 0;
        seen = 0;
        turn = -0.35;
      }
      if (s?.lit) lit += dt;
      seen = s ? Math.min(1, seen + dt * 14) : Math.max(0, seen - dt * 9);
      if (!s && !seen) lit = 0;
      g.visible = seen > 0.02;
      if (!g.visible) return;
      turn = damp(turn, 0, 16, dt);
      const pop = lit > 0 ? Math.max(0, 1 - lit / 0.12) : 0,
        size = big * (lit > 0 ? 1 : 0.8) * (0.6 + 0.4 * seen) * (1 + pop * 0.5);
      g.position.set(x, y, 1.2);
      g.scale.set((e.face < 0 ? -1 : 1) * size, size, 1);
      g.rotation.z = turn * (e.face < 0 ? -1 : 1);
      const c = s && s.lit ? COLOR[s.kind] : null;
      if (c) (mats[1].color.set(c), mats[2].color.set(c), mats[0].color.set(INK));
      else if (s) (mats[1].color.set(INK), mats[0].color.set(PAPER));
      mats[0].opacity = seen * (lit > 0 ? 0.95 : 0.6);
      mats[1].opacity = seen * (lit > 0 ? 1 : 0.75);
      // (a ring runs out from it as it lights up)
      const r = clamp(lit / 0.22, 0, 1);
      round.visible = lit > 0 && r < 1;
      round.scale.setScalar(0.7 + r * 0.8);
      mats[2].opacity = seen * (1 - r) * 0.9;
    },
    drop() {
      root.remove(g);
      for (const m of mats) m.dispose();
    },
  };
}
