// The signs of the blows as they are drawn: over a fighter's head (render/tells.js) and in the list of them (the book).
// Each is a few pulls of the brush for somebody who looks to the right, about one high: [width, points, tip, end].
const arc = (cx, cy, r, a0, a1, n = 9) =>
  Array.from({ length: n }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / (n - 1);
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
const at = (...n) => Array.from({ length: n.length / 2 }, (_, i) => [n[i * 2], n[i * 2 + 1]]);

const PULLS = {
  // one cut, from above
  cut: [[0.26, arc(-0.5, -0.42, 0.88, 1.35, 0.12)]],
  // two of them, crossed: it costs two hearts
  heavy: [
    [0.2, at(-0.34, 0.36, 0.34, -0.36)],
    [0.2, at(0.34, 0.36, -0.34, -0.36)],
  ],
  // straight ahead, fast
  dash: [
    [0.15, at(-0.38, 0.3, -0.06, 0, -0.38, -0.3), 0.6, 0.6],
    [0.2, at(0, 0.34, 0.36, 0, 0, -0.34), 0.6, 0.6],
  ],
  // up, over, and down
  leap: [
    [0.15, arc(-0.04, -0.12, 0.34, Math.PI, 0.12)],
    [0.16, at(0.08, -0.12, 0.3, -0.4, 0.5, -0.1), 0.6, 0.6],
  ],
  // an arrow, or whatever else flies
  throw: [
    [0.13, at(-0.46, 0, 0.24, 0), 0.7],
    [0.19, at(0.1, 0.27, 0.5, 0, 0.1, -0.27), 0.5, 0.5],
    [0.1, at(-0.5, 0.24, -0.3, 0.02)],
    [0.1, at(-0.5, -0.24, -0.3, -0.02)],
  ],
  // flat along the ground, and the way out of it
  low: [
    [0.17, at(-0.46, -0.3, -0.15, -0.36, 0.15, -0.28, 0.46, -0.34)],
    [0.17, at(-0.24, 0.02, 0, 0.32, 0.24, 0.02), 0.6, 0.6],
  ],
  // down on the ground, which shakes to both sides
  slam: [
    [0.24, at(0, 0.44, 0, -0.14)],
    [0.16, at(-0.08, -0.24, -0.46, -0.36)],
    [0.16, at(0.08, -0.24, 0.46, -0.36)],
    [0.1, at(-0.3, -0.02, -0.46, 0.1)],
    [0.1, at(0.3, -0.02, 0.46, 0.1)],
  ],
};

/** What each of them means, for the list in the book. */
export const MEANING = [
  { tell: "cut", kind: "gold", name: "A blow", does: "Parry as it lights up." },
  { tell: "heavy", kind: "gold", name: "A heavy blow", does: "Two hearts! Parry." },
  { tell: "dash", kind: "gold", name: "A rush", does: "Parry as it arrives." },
  { tell: "leap", kind: "gold", name: "A leap", does: "From above. Parry." },
  { tell: "throw", kind: "gold", name: "A shot", does: "Parry it back. In violet: get away." },
  { tell: "low", kind: "violet", name: "A sweep", does: "Along the ground. Jump." },
  { tell: "slam", kind: "violet", name: "A slam", does: "It shakes the ground. Jump." },
];

/** One pull of the brush through some points, as strips across it: [ax, ay, bx, by]. */
function strips([w, pts, tip = 0.25, end = 0.35]) {
  const N = 14,
    on = (k) => {
      const f = k * (pts.length - 1),
        i = Math.min(pts.length - 2, Math.floor(f)),
        u = f - i;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u];
    };
  return Array.from({ length: N + 1 }, (_, i) => {
    const k = i / N,
      [x, y] = on(k),
      [ax, ay] = on(Math.max(0, k - 0.04)),
      [bx, by] = on(Math.min(1, k + 0.04)),
      l = Math.hypot(bx - ax, by - ay) || 1,
      q = (w / 2) * Math.min(1, tip + k * 4, end + (1 - k) * 4),
      nx = (-(by - ay) / l) * q,
      ny = ((bx - ax) / l) * q;
    return [x + nx, y + ny, x - nx, y - ny];
  });
}
export const TELLS = Object.keys(PULLS);
/** The strokes of a sign, for strokesGeo in brushwork.js. */
export const strokesOf = (tell) => PULLS[tell].map((p) => ({ rows: strips(p), u0: 0.55, u1: 0.98 }));

/** A sign as a picture for the book. */
export function signSVG(tell, kind) {
  const n = (v) => (v * 50).toFixed(1);
  const d = PULLS[tell]
    .map((p) => {
      const s = strips(p);
      const pts = [...s.map(([x, y]) => [x, y]), ...s.reverse().map(([, , x, y]) => [x, y])];
      return `M${pts.map(([x, y]) => `${n(x)} ${n(-y)}`).join("L")}Z`;
    })
    .join("");
  return `<svg class="blow" viewBox="-32 -29 64 58" aria-hidden="true"><path d="${d}" fill="${kind === "violet" ? "#a566f5" : "#f7b92f"}" stroke="#221a2e" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/></svg>`;
}
