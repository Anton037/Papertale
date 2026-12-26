// The back walls of the caves, up where nobody has painted anything: seams of brighter stone, old shells, a straw rope
// with folded paper, roots let down through the roof. Folded low and close to the wall's own colours, so that they catch a lamp as it goes by and never look like something to stand on or to pick up.
import * as GFX from "../engine/index.js";
import { shide } from "./motifs.js";
import { rng } from "./paper.js";
import { Snip, shade } from "./snip.js";

const TAU = Math.PI * 2;
const mix = (a, b, k) => "#" + new GFX.Color(a).lerp(new GFX.Color(b), k).getHexString();

/** A twisted straw rope across the wall with folded paper on it: somebody has called this place holy, long ago. */
function rope(s, x, y, q, c) {
  const n = 22,
    half = 1.5 + q() * 0.35,
    lean = (q() - 0.5) * 0.3,
    at = (k) => [x + k * half, y + 0.42 + k * lean - (1 - k * k) * 0.5],
    thick = (k) => 0.075 + (1 - k * k) * 0.06;
  // (one strand over the other, fatter in the middle)
  for (let i = 0; i < n; i++) {
    const [p, r] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1],
      [[px, py], [rx, ry]] = [at(p), at(r)],
      [a, b] = [thick(p), thick(r)];
    s.flat([[px, py - a], [rx, ry - b], [rx, ry + b], [px, py + a]], shade(c, 0.72), 0.04); // prettier-ignore
    s.strip(px, py - a * 0.75, rx, ry + b * 0.75, 0.075, shade(c, i % 2 ? 1.02 : 1.14), 0.05);
  }
  for (const k of [-1, 1]) {
    const [ex, ey] = at(k);
    s.dot(ex, ey, 0.13, shade(c, 0.6), 0.06, 0.13, 8);
    for (let i = -1; i <= 1; i++)
      s.strip(ex, ey - 0.08, ex + i * 0.09, ey - 0.42, 0.04, shade(c, 0.95 + i * 0.12), 0.055, 0.02);
  }
  for (const k of [-0.6, 0, 0.6]) {
    const [ex, ey] = at(k),
      add = (pts, col, dz = 0) => s.flat(pts, mix(col, c, 0.3), 0.07 + dz);
    shide(add, ex, ey - thick(k) * 0.7, 0.5);
  }
}
/** A seam of brighter stone, thick and thin, with a crumb of it here and there. */
function seam(s, x, y, q, c) {
  const n = 7,
    lean = (q() - 0.5) * 0.5;
  let px = x - 1.9,
    py = y - lean * 1.9,
    pw = 0.02;
  for (let i = 1; i <= n; i++) {
    const nx = x - 1.9 + (i / n) * 3.8,
      ny = y + (nx - x) * lean + (q() - 0.5) * 0.42,
      nw = i === n ? 0.01 : 0.06 + q() * 0.13;
    s.flat([[px, py - pw], [nx, ny - nw], [nx, ny + nw * 0.4], [px, py + pw * 0.4]], shade(c, 0.94), 0.02, 0, -0.5); // prettier-ignore
    s.flat([[px, py + pw * 0.4], [nx, ny + nw * 0.4], [nx, ny + nw], [px, py + pw]], shade(c, 1.2), 0.022, 0, 0.6); // prettier-ignore
    if (q() < 0.4) s.dot(nx + (q() - 0.5) * 0.5, ny + (q() < 0.5 ? 0.3 : -0.32), 0.05 + q() * 0.05, c, 0.02, 0.05, 5);
    [px, py, pw] = [nx, ny, nw];
  }
}
/** A shell from when all this was under the sea, half out of the stone. */
function shell(s, x, y, q, c) {
  const R = 0.42 + q() * 0.3,
    turn = q() * TAU,
    f = q() < 0.5 ? 1 : -1;
  s.dot(x, y, R * 1.12, shade(c, 0.72), 0.014, R * 1.08, 16);
  const at = (a, k) => {
    const r = R * Math.exp(-a * 0.17) * k;
    return [x + Math.cos(turn + a * f) * r, y + Math.sin(turn + a * f) * r];
  };
  for (let a = 0; a < TAU * 2.1; a += 0.42) {
    const [p, r, t, u] = [at(a, 1), at(a + 0.42, 1), at(a + 0.42, 0.58), at(a, 0.58)];
    s.flat([p, r, t, u], shade(c, 1.02 + 0.2 * Math.sin(turn + a * f)), 0.02 + a * 0.001, 0, 0.3);
    s.strip(p[0], p[1], u[0], u[1], 0.02, shade(c, 0.7), 0.045);
  }
}
/** Roots hanging in from the roof at height `top`. */
function roots(s, x, y, q, c, top) {
  for (let i = 0; i < 4; i++) {
    let px = x + (i - 1.5) * 0.36 + (q() - 0.5) * 0.2,
      py = top + 0.1,
      w = 0.06 + q() * 0.05;
    const n = 4 + Math.floor(q() * 4),
      col = shade(c, 0.85 + q() * 0.4);
    for (let k = 0; k < n; k++) {
      const nx = px + (q() - 0.5) * 0.34,
        ny = py - 0.3 - q() * 0.16,
        nw = Math.max(0.012, w * 0.76);
      s.strip(px, py, nx, ny, w * 2, col, 0.03 + i * 0.004, nw * 2);
      if (k && q() < 0.55) {
        const f = q() < 0.5 ? 1 : -1;
        s.strip(nx, ny, nx + f * (0.16 + q() * 0.16), ny - 0.2 - q() * 0.14, nw * 1.3, col, 0.028, 0.012);
      }
      [px, py, w] = [nx, ny, nw];
    }
  }
}
const KINDS = {
  pond: [seam, shell, rope, roots, seam, shell],
  snow: [rope, seam, shell, seam],
  warm: [seam, shell, rope, roots, seam],
};
/**
 * Give the caves' walls something to look at. `caves.has(x, y)`: is there wall behind that cell? `free(x, y)`: is nothing
 * else on it there? Returns one Snip for every stretch of the page that has some.
 */
export function layCaveWalls({ w, h, caves, free, wall, snow, warm }) {
  const q = rng(w * 7 + h),
    kinds = KINDS[warm ? "warm" : snow ? "snow" : "pond"];
  const parts = new Map(),
    taken = [];
  let n = Math.floor(q() * 5);
  for (let y = 1; y < h - 1; y += 1)
    for (let x = 2; x < w - 2; x += 1) {
      if (q() > 0.34) continue;
      const cx = x + 0.5 + (q() - 0.5) * 0.6,
        cy = y + 0.5 + (q() - 0.5) * 0.6;
      if (taken.some(([a, b]) => Math.abs(a - cx) < 5.2 && Math.hypot(a - cx, (b - cy) * 1.5) < 5.2)) continue;
      let kind = kinds[n % kinds.length];
      const wide = kind === seam || kind === rope ? 2 : 1;
      let ok = true;
      for (let a = -wide; ok && a <= wide; a++)
        for (let b = -1; ok && b <= 1; b++) ok = caves.has(x + a, y + b) && free(x + a, y + b);
      if (!ok) continue;
      let top = null;
      if (kind === roots) {
        // (only from a roof close by, else something that needs none)
        for (let b = y; b < y + 4 && top === null; b++) if (!caves.has(x, b)) top = b;
        if (top === null) kind = seam;
      }
      n++;
      taken.push([cx, cy]);
      const at = Math.floor(cx / 16);
      if (!parts.has(at)) parts.set(at, new Snip());
      const tone =
        kind === roots
          ? "#6f5a4c"
          : kind === rope
            ? mix(wall, "#d8b878", 0.42)
            : mix(wall, warm ? "#f2dcc0" : "#dfe4ee", 0.2);
      kind(parts.get(at), cx, cy, q, tone, top);
    }
  return [...parts.values()];
}
