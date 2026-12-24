// The way each stroke of Kit's ink tail goes, facing right, from where it stands at (0, 0). The tail follows it
// (heroInk.js) and the stroke it leaves on the page lies along the same line (fx.js), so the one is painted by the other.

const circle = (cx, cy, rx, ry, from, turn, n = 12) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + (turn * i) / n;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });

/** `at`: the points it runs through; `w`: how wide the brush is pressed; `from`: where along it the page takes the ink. */
export const PATHS = {
  // over the back and down in front
  over: { at: [[-0.55, 0.75], [-0.62, 1.35], [0, 1.82], [0.95, 1.42], [1.4, 0.62], [1.28, 0.02]], w: 0.34, from: 0.3 }, // prettier-ignore
  // under the belly, up in front
  under: { at: [[-0.55, 0.5], [-0.4, 0.1], [0.4, 0.05], [1.25, 0.32], [1.42, 1.05], [0.9, 1.72]], w: 0.34, from: 0.25 }, // prettier-ignore
  line: { at: [[-0.55, 0.7], [-0.5, 1.25], [0.2, 1.3], [1.1, 0.82], [2.45, 0.6]], w: 0.3, from: 0.4 }, // prettier-ignore
  low: { at: [[-0.55, 0.4], [-0.62, 0.12], [0.1, 0.09], [1, 0.13], [2.1, 0.22]], w: 0.26, from: 0.25 }, // prettier-ignore
  rise: { at: [[-0.55, 0.4], [-0.3, 0.07], [0.7, 0.08], [1.42, 0.75], [1.2, 1.75], [0.45, 2.4]], w: 0.36, from: 0.25 }, // prettier-ignore
  answer: { at: [[-0.55, 0.7], [-0.35, 1.2], [0.4, 1.1], [1.2, 0.8], [2.4, 0.74]], w: 0.36, from: 0.36 }, // prettier-ignore
  blot: { at: [[-0.5, 0.75], [-0.75, 1.55], [-0.1, 2.25], [0.9, 1.95], [1.4, 1.05], [1.45, 0.06]], w: 0.46, from: 0.45 }, // prettier-ignore
  ring: { at: circle(0, 0.6, 1.35, 1.2, Math.PI, -Math.PI * 1.94, 16), w: 0.4, from: 0 },
  wheel: { at: circle(0, 0.55, 1.2, 1.12, Math.PI, -Math.PI * 1.94, 16), w: 0.32, from: 0 },
};

/** The point at `u` (0 to 1) of a line drawn smoothly through `at`, into `out`. */
export function along(at, u, out) {
  const n = at.length - 1,
    k = Math.max(0, Math.min(1, u)) * n,
    i = Math.min(n - 1, Math.floor(k)),
    t = k - i,
    a = at[Math.max(0, i - 1)],
    b = at[i],
    c = at[i + 1],
    d = at[Math.min(n, i + 2)];
  for (let j = 0; j < 2; j++)
    out[j] =
      0.5 *
      (2 * b[j] +
        (c[j] - a[j]) * t +
        (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
        (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
  return out;
}
