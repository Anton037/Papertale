// The six paper charms as they look, for the page and the cards alike: a small pouch of folded paper on a knotted cord,
// each in its own colours with its own sign. Everything hangs from (0, 0), one unit long.
const TAU = Math.PI * 2;
const round = (x, y, rx, ry = rx, n = 10, a0 = 0) =>
  Array.from({ length: n }, (_, i) => [x + Math.cos(a0 + (i / n) * TAU) * rx, y + Math.sin(a0 + (i / n) * TAU) * ry]);
/** A ring as one outline: out round it, and back along the inside. */
const hoop = (x, y, r, w, from = 0, to = Math.PI, n = 9) => {
  const arc = (q) =>
    Array.from({ length: n }, (_, i) => {
      const a = from + ((to - from) * i) / (n - 1);
      return [x + Math.cos(a) * q, y + Math.sin(a) * q];
    });
  return [...arc(r), ...arc(r - w).reverse()];
};
/** Seven points round a stalk, as a maple leaf is cut. */
const maple = (x, y, r) => {
  const out = [];
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + ((i + 1) / 8) * TAU,
      long = [0.62, 0.86, 0.96, 1.05, 0.96, 0.86, 0.62][i];
    out.push([x + Math.cos(a - 0.36) * r * 0.36, y + Math.sin(a - 0.36) * r * 0.36]);
    out.push([x + Math.cos(a) * r * long, y + Math.sin(a) * r * long]);
  }
  out.push([x + r * -0.12, y - r * 0.32]);
  return out;
};

// (paper, its shaded half, hem, cord, and the glow it wakes with)
export const CHARM_LOOK = {
  firefly: { a: "#33507e", b: "#263d63", hem: "#ffd76a", cord: "#f3cf72", glow: "#ffe27a" },
  inkstone: { a: "#f3e6cb", b: "#dfcda9", hem: "#2a2130", cord: "#c8402f", glow: "#8fa7e0" },
  leaf: { a: "#f0c25a", b: "#d9a23c", hem: "#a8321f", cord: "#c8402f", glow: "#ff8a4a" },
  swallow: { a: "#4fb0a8", b: "#36877f", hem: "#f7ecd6", cord: "#f7ecd6", glow: "#a8f0e4" },
  icicle: { a: "#c5dcf0", b: "#a3c0dc", hem: "#4a78a8", cord: "#4a78a8", glow: "#d8f0ff" },
  echo: { a: "#8fae62", b: "#72904a", hem: "#f7ecd6", cord: "#c8402f", glow: "#e6f7b0" },
};
const Y = -0.63; // the middle of the pouch, where its sign is
const SIGNS = {
  firefly: () => [
    { p: [[-0.03, Y + 0.02], [-0.21, Y + 0.17], [-0.23, Y + 0.02]], c: "#a9c4e6" },
    { p: [[0.03, Y + 0.02], [0.23, Y + 0.02], [0.21, Y + 0.17]], c: "#cfe0f4" },
    { p: round(0, Y + 0.08, 0.055, 0.075), c: "#17121f" },
    { p: round(0, Y - 0.08, 0.105, 0.13, 12), c: "#ffd34a" },
    { p: round(0, Y - 0.1, 0.055, 0.07), c: "#fff6c4" },
  ],
  inkstone: () => [
    { p: [[0, Y + 0.22], [0.09, Y + 0.05], [0.15, Y - 0.06], [0.11, Y - 0.17], [0, Y - 0.21], [-0.11, Y - 0.17], [-0.15, Y - 0.06], [-0.09, Y + 0.05]], c: "#1d1726" },
    { p: [[-0.08, Y - 0.02], [-0.03, Y - 0.02], [-0.05, Y - 0.13], [-0.09, Y - 0.1]], c: "#6d7fc0" },
  ],
  leaf: () => [
    { p: maple(0, Y, 0.25), c: "#c23a22" },
    { p: [[-0.012, Y + 0.17], [0.012, Y + 0.17], [0.022, Y - 0.24], [-0.012, Y - 0.24]], c: "#7d1f14" },
  ],
  swallow: () => [
    { p: [[-0.25, Y + 0.16], [-0.03, Y + 0.05], [0.02, Y - 0.06], [-0.12, Y + 0.02]], c: "#1d2440" },
    { p: [[0.25, Y + 0.12], [0.07, Y + 0.05], [0, Y - 0.06], [0.14, Y]], c: "#2a3358" },
    { p: [[0.05, Y + 0.12], [0.09, Y + 0.05], [0, Y - 0.1], [-0.05, Y - 0.01]], c: "#1d2440" },
    { p: [[-0.01, Y - 0.05], [-0.14, Y - 0.22], [-0.04, Y - 0.13], [-0.03, Y - 0.24], [0.04, Y - 0.05]], c: "#1d2440" },
    { p: [[0.03, Y + 0.09], [0.08, Y + 0.08], [0.06, Y + 0.03]], c: "#c8402f" },
  ],
  icicle: () => [
    { p: [[-0.2, Y + 0.18], [0.2, Y + 0.18], [0.18, Y + 0.12], [-0.18, Y + 0.12]], c: "#4a78a8" },
    { p: [[-0.17, Y + 0.13], [-0.06, Y + 0.13], [-0.12, Y - 0.08]], c: "#ffffff" },
    { p: [[-0.06, Y + 0.13], [0.07, Y + 0.13], [0.01, Y - 0.23]], c: "#eef8ff" },
    { p: [[0.01, Y + 0.13], [0.07, Y + 0.13], [0.01, Y - 0.23]], c: "#7fb0dc" },
    { p: [[0.07, Y + 0.13], [0.17, Y + 0.13], [0.12, Y - 0.03]], c: "#ffffff" },
  ],
  echo: () => [
    { p: [[-0.23, Y - 0.19], [-0.05, Y + 0.03], [0.02, Y - 0.05], [0.09, Y + 0.0], [0.23, Y - 0.19]], c: "#33452a" },
    { p: hoop(-0.04, Y + 0.02, 0.12, 0.035, 0.3, Math.PI - 0.1), c: "#f7ecd6" },
    { p: hoop(-0.04, Y + 0.02, 0.21, 0.035, 0.35, Math.PI - 0.35), c: "#f7ecd6" },
  ],
}; // prettier-ignore

/** The pieces of a charm, back to front: [{ p: points, c: colour }], `s` long. */
export function charmPieces(id, s = 1) {
  const { a, b, hem, cord } = CHARM_LOOK[id];
  const L = -1,
    T = -0.24;
  const all = [
    // the cord, its knot, and the two ends that come out of it
    { p: [[-0.03, 0], [0.03, 0], [0.025, -0.16], [-0.025, -0.16]], c: cord },
    { p: [[-0.02, -0.15], [-0.17, -0.09], [-0.19, -0.17], [-0.02, -0.19]], c: cord },
    { p: [[0.02, -0.15], [0.17, -0.09], [0.19, -0.17], [0.02, -0.19]], c: cord },
    // the pouch: two shades where it is folded down the middle, a hem at its foot, its shoulders cut
    { p: [[-0.2, T], [0.02, T], [0.02, L], [-0.32, L], [-0.32, T - 0.12]], c: a },
    { p: [[0, T], [0.2, T], [0.32, T - 0.12], [0.32, L], [0, L]], c: b },
    { p: [[-0.32, L + 0.09], [0.32, L + 0.09], [0.32, L + 0.04], [-0.32, L + 0.04]], c: hem },
    { p: [[-0.21, T + 0.01], [0.21, T + 0.01], [0.25, T - 0.05], [-0.25, T - 0.05]], c: hem },
    { p: round(0, -0.17, 0.05, 0.05, 8), c: cord },
    ...SIGNS[id](),
  ]; // prettier-ignore
  return s === 1 ? all : all.map(({ p, c }) => ({ p: p.map(([x, y]) => [x * s, y * s]), c }));
}
/** The charm as a picture for the cards and the HUD; without an id, the shape of one nobody has found. */
export function charmSVG(id, cls = "charm") {
  const path = (p) => `M${p.map(([x, y]) => `${(x * 100).toFixed(1)} ${(-y * 100).toFixed(1)}`).join("L")}Z`;
  const pieces = id ? charmPieces(id) : charmPieces("echo").slice(0, 7);
  return `<svg class="${cls}${id ? "" : " none"}" viewBox="-36 -2 72 104" aria-hidden="true">${pieces.map(({ p, c }) => `<path d="${path(p)}" fill="${c}"/>`).join("")}</svg>`;
}
