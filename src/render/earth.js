// What the page keeps under and around the path: things folded into the earth long ago (letters, old blades, a
// helmet, a jar, the odd shell, a mole asleep in its burrow), and the rock teeth and glowing crystals of the caves.
import * as GFX from "../engine/index.js";
import { shade } from "./snip.js";
import { ellipsePts, glow, paperMat, rectPts, sheet } from "./paper.js";

const TAU = Math.PI * 2;

/** One buried thing, drawn flat about (0, 0): a dark hollow in the earth with pale paper lying in it. */
function buried(kind, C, r) {
  const g = new GFX.Group();
  let z = 0;
  const add = (pts, c, dz = 0.012) => {
    const m = sheet(pts, c, { amp: 0.015, step: 0.4, cast: false, seed: r() * 99, side: GFX.FRONT });
    m.position.z = z += dz;
    g.add(m);
    return m;
  };
  const both = (pts, s = 1.14) => {
    let cx = 0,
      cy = 0;
    for (const [a, b] of pts) ((cx += a / pts.length), (cy += b / pts.length));
    add(
      pts.map(([a, b]) => [cx + (a - cx) * s - 0.03, cy + (b - cy) * s - 0.04]),
      C.hollow,
    );
    add(pts, C.bone);
  };
  switch (kind) {
    case "shell": {
      // a snail's shell from when all this was sea: three turns of it, and its mouth
      const turn = (a) => 0.09 * 1.2 ** (a * 1.62),
        at = (a, k) => [Math.cos(a) * turn(a) * k, Math.sin(a) * turn(a) * k];
      const END = TAU * 1.22,
        rim = [];
      for (let k = 0; k <= 26; k++) rim.push(at(END - TAU + (k / 26) * TAU, 1));
      both(rim, 1.12);
      // (the groove between the turns, and the ribs across the last one)
      for (let k = 0; k < 22; k++) {
        const a = END - TAU - 0.02 - (k / 22) * TAU * 1.1,
          b = a - (TAU * 1.1) / 22;
        add([at(a, 1.05), at(b, 1.05), at(b, 0.86), at(a, 0.86)], C.hollow, 0.001);
      }
      for (let k = 1; k < 13; k++) {
        const a = END - (k / 13) * TAU * 0.98;
        add([at(a, 0.93), at(a - 0.07, 0.93), at(a - 0.13, 0.5), at(a - 0.09, 0.5)], C.line, 0.001);
      }
      break;
    }
    case "fish": {
      both([
        [-1.3, 0.05],
        [-0.85, 0.42],
        [-0.5, 0.34],
        [-0.5, -0.24],
        [-0.85, -0.32],
      ]);
      add(ellipsePts(-0.95, 0.12, 0.08, 0.08, 8), C.line);
      add(rectPts(-0.5, 0, 1.5, 0.09), C.bone);
      for (let i = 0; i < 6; i++) {
        const h = 0.36 - i * 0.045,
          x = -0.3 + i * 0.2;
        add(
          [
            [x, 0.04 + h],
            [x + 0.07, 0.04 + h],
            [x + 0.17, 0.04 - h],
            [x + 0.1, 0.04 - h],
          ],
          C.bone,
          0.001,
        );
      }
      both([
        [0.95, 0.05],
        [1.4, 0.42],
        [1.25, 0.04],
        [1.4, -0.32],
      ]);
      break;
    }
    case "coins": {
      // old coins with square holes, spilled from their string
      const at = [
        [-0.78, 0.1],
        [-0.38, -0.12],
        [0.04, 0.08],
        [0.46, -0.1],
        [0.9, 0.2],
      ];
      for (const [x, y] of at) add(ellipsePts(x - 0.02, y - 0.03, 0.31, 0.31, 14), C.hollow, 0.002);
      for (const [x, y] of at) {
        add(ellipsePts(x, y, 0.25, 0.25, 14), C.bone, 0.004);
        add(ellipsePts(x, y, 0.19, 0.19, 12), C.line, 0.004);
        add(ellipsePts(x, y, 0.165, 0.165, 12), C.bone, 0.004);
        add(rectPts(x - 0.06, y - 0.06, 0.12, 0.12), C.hollow, 0.004);
      }
      break;
    }
    case "jar": {
      // a storage jar with its lid tied on, and a crack down its side
      both([
        [-0.3, -0.7],
        [0.3, -0.7],
        [0.6, -0.18],
        [0.58, 0.18],
        [0.34, 0.44],
        [-0.34, 0.44],
        [-0.58, 0.18],
        [-0.6, -0.18],
      ]);
      both(
        [
          [-0.4, 0.42],
          [0.4, 0.42],
          [0.32, 0.68],
          [-0.32, 0.68],
        ],
        1.12,
      );
      add(rectPts(-0.36, 0.38, 0.72, 0.09), C.hollow);
      add(rectPts(-0.57, 0.06, 1.14, 0.07), C.line);
      add(rectPts(-0.59, -0.1, 1.18, 0.07), C.line);
      add(
        [
          [0.3, 0.36],
          [0.36, 0.34],
          [0.24, 0.02],
          [0.38, -0.2],
          [0.22, -0.5],
          [0.3, -0.2],
          [0.17, 0.02],
        ],
        C.hollow,
      );
      break;
    }
    case "fan": {
      // a folding fan left open: its paper, its sticks and the pin that holds them
      const N = 9,
        ray = (k, R) => {
          const a = 0.42 + (k / N) * (Math.PI - 0.84);
          return [Math.cos(a) * R, -0.62 + Math.sin(a) * R];
        };
      const leaf = [];
      for (let k = 0; k <= N; k++) leaf.push(ray(k, 1.3));
      for (let k = N; k >= 0; k--) leaf.push(ray(k, 0.58));
      for (let k = 0; k <= N; k += 1.5) {
        const [a, b] = ray(k, 0.62),
          [c, d] = [(b + 0.62) * 0.06, -a * 0.06];
        add([[-c, -0.62 - d], [a - c, b - d], [a + c, b + d], [c, -0.62 + d]], C.line, 0.001); // prettier-ignore
      }
      add(
        leaf.map(([a, b]) => [a * 1.05 - 0.03, b * 1.05]),
        C.hollow,
      );
      add(leaf, C.bone);
      for (let k = 1; k < N; k += 2) add([ray(k, 1.28), ray(k + 1, 1.28), ray(k + 1, 0.6), ray(k, 0.6)], C.line, 0.001);
      add(ellipsePts(0, -0.62, 0.09, 0.09, 10), C.bone);
      break;
    }
    case "key": {
      // a blade somebody lost: the bent edge, its guard and its wrapped hilt
      const edge = [],
        back = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8,
          x = -0.35 + t * 1.75,
          y = Math.sin(t * 1.5) * 0.26;
        edge.push([x, y - 0.075 * (1 - t ** 5)]);
        back.unshift([x, y + 0.075 - t ** 6 * 0.06]);
      }
      both([...edge, ...back], 1.0);
      add(rectPts(-0.42, -0.2, 0.09, 0.4), C.line);
      add(
        [
          [-1.15, -0.13],
          [-0.42, -0.08],
          [-0.42, 0.08],
          [-1.15, 0.03],
        ],
        C.hollow,
      );
      for (let k = 0; k < 4; k++) add(ellipsePts(-1.02 + k * 0.17, -0.045 + k * 0.011, 0.07, 0.065, 4), C.bone, 0.001);
      break;
    }
    case "ribs": {
      // a helmet from the old wars, its neck guard fanned out in rows, two horns on its brow
      const dome = [];
      for (let k = 0; k <= 12; k++) {
        const a = (k / 12) * Math.PI;
        dome.push([Math.cos(a) * 0.95, Math.sin(a) * 0.86]);
      }
      for (let k = 2; k >= 0; k--) {
        const w = 1.02 + k * 0.24,
          y = -0.12 - k * 0.24;
        both(
          [
            [-w, y - 0.2],
            [w, y - 0.2],
            [w - 0.12, y + 0.12],
            [-w + 0.12, y + 0.12],
          ],
          1.04,
        );
        add(rectPts(-w + 0.08, y - 0.12, w * 2 - 0.16, 0.05), C.line, 0.002);
      }
      both(dome, 1.08);
      for (const x of [-0.56, -0.2, 0.2, 0.56])
        add(rectPts(x - 0.025, 0.04, 0.05, 0.78 - Math.abs(x) * 0.45), C.line, 0.001);
      for (const f of [-1, 1])
        both(
          [
            [f * 0.06, 0.2],
            [f * 0.34, 0.16],
            [f * 0.86, 0.62],
            [f * 0.98, 1.36],
            [f * 0.6, 0.78],
          ],
          1.1,
        );
      add(rectPts(-0.98, -0.02, 1.96, 0.13), C.bone);
      add(ellipsePts(0, 0.24, 0.17, 0.17, 14), C.line);
      add(ellipsePts(0, 0.24, 0.11, 0.11, 12), C.bone);
      break;
    }
    case "mole": {
      // a burrow with a mole asleep under its quilt, a candle stub by its bed
      add(ellipsePts(0, 0.12, 1.55, 0.95, 26), C.hollow);
      add(ellipsePts(0, 0.1, 1.36, 0.78, 26), C.den);
      add(
        [
          [-1.05, -0.42],
          [1.05, -0.42],
          [0.85, -0.62],
          [-0.85, -0.62],
        ],
        "#c79a5c",
      );
      // (its pillow, its round back, and a quilt drawn up to its chin)
      add(ellipsePts(-0.66, -0.36, 0.42, 0.13, 14), "#f6ecd6");
      add(ellipsePts(0.08, -0.12, 0.66, 0.42, 20), "#5a4a55");
      add(
        [
          [-0.34, -0.42],
          [0.76, -0.42],
          [0.74, 0.02],
          [0.44, 0.33],
          [0.02, 0.36],
          [-0.26, 0.16],
        ],
        C.quilt,
      );
      for (const [x, y] of [
        [0.02, 0.14],
        [0.3, -0.04],
        [0.52, 0.12],
        [0.02, -0.22],
        [0.56, -0.26],
      ])
        add(ellipsePts(x, y, 0.055, 0.055, 8), "#f6ecd6", 0.001);
      add(ellipsePts(-0.56, -0.08, 0.36, 0.3, 16), "#7a6673");
      add(
        [
          [-0.76, 0.1],
          [-1.12, -0.12],
          [-1.1, -0.24],
          [-0.72, -0.3],
        ],
        "#7a6673",
      );
      add(ellipsePts(-1.12, -0.17, 0.1, 0.09, 10), "#f5a3a3");
      add(rectPts(-0.76, -0.06, 0.2, 0.045), "#2f242c");
      add(ellipsePts(-0.4, -0.32, 0.13, 0.08, 10), "#f5a3a3");
      add(rectPts(0.82, -0.42, 0.12, 0.26), "#f6ecd6");
      const f = add(ellipsePts(0.88, -0.06, 0.055, 0.1, 8), "#ffcf6b");
      f.material = paperMat("#ffcf6b", { emissive: "#ffb347", emissiveIntensity: 1.8, side: GFX.FRONT });
      const gl = glow("#ffb85a", 1.7, 0.6);
      gl.position.set(0.88, -0.02, z + 0.05);
      g.add(gl);
      g.userData.sleeper = gl;
      break;
    }
    case "scroll": {
      // a letter that never arrived: half unrolled, a few strokes of the brush still on it
      const wave = (x) => Math.sin(x * 2.6) * 0.07,
        up = [],
        low = [];
      for (let k = 0; k <= 8; k++) {
        const x = -0.95 + (k / 8) * 1.9;
        up.push([x, 0.4 + wave(x)]);
        low.unshift([x, -0.4 + wave(x)]);
      }
      both([...up, ...low], 1.1);
      for (let k = 0; k < 5; k++) {
        const x = 0.66 - k * 0.27,
          len = [0.56, 0.42, 0.52, 0.3, 0.16][k];
        add(rectPts(x - 0.035, 0.27 + wave(x) - len, 0.07, len), k === 4 ? C.seal : C.ink, 0.002);
      }
      for (const x of [-1.02, 1.02]) {
        add(rectPts(x - 0.13, -0.6 + wave(x), 0.26, 1.2), C.hollow);
        add(rectPts(x - 0.05, -0.58 + wave(x), 0.1, 1.16), C.line);
        add(rectPts(x - 0.1, -0.44 + wave(x), 0.2, 0.88), C.bone);
      }
      break;
    }
    case "stones": {
      for (let i = 0; i < 5; i++) {
        const q = 0.14 + r() * 0.24;
        add(
          ellipsePts(-0.9 + i * 0.46 + r() * 0.15, (r() - 0.5) * 0.5, q, q * 0.72, 10, r()),
          i % 2 ? C.stone : C.line,
        );
      }
      break;
    }
  }
  return g;
}
const SIZE = {
  shell: [0.85, 0.8],
  fish: [1.5, 0.6],
  jar: [0.75, 0.85],
  fan: [1.35, 0.8],
  key: [1.3, 0.5],
  ribs: [1.8, 1.3],
  mole: [1.65, 1.15],
  scroll: [1.3, 0.75],
  stones: [1.2, 0.5],
  coins: [1.25, 0.45],
};

/** Things buried along the path, a few cells under where Kit walks. Returns their groups (each stands in its own strip). */
export function buryThings({ L, tops, r, snow, z, cell, anims }) {
  const C = snow
    ? {
        hollow: "#675a50",
        bone: "#b3a597",
        line: "#8b7d70",
        den: "#75675c",
        quilt: "#56799a",
        seal: "#b5493a",
        ink: "#5d5148",
        stone: "#a3978b",
      }
    : {
        hollow: "#7d5630",
        bone: "#d6b27a",
        line: "#a97d48",
        den: "#94683c",
        quilt: "#4f6f92",
        seal: "#c0452f",
        ink: "#6b4826",
        stone: "#c9a26c",
      };
  const bag = ["stones", "scroll", "fish", "shell", "stones", "key", "mole", "coins", "fan", "ribs", "jar"];
  const out = [],
    used = [];
  let n = Math.floor(r() * bag.length);
  const free = (x, y, w, h) => {
    for (let cy = Math.floor(y - h - 0.35); cy <= Math.floor(y + h + 0.35); cy++)
      for (let cx = Math.floor(x - w - 0.35); cx <= Math.floor(x + w + 0.35); cx++)
        if (cell(cx, cy) !== "#") return false;
    return !used.some((u) => Math.abs(u.x - x) < u.w + w + 0.6 && Math.abs(u.y - y) < u.h + h + 0.4);
  };
  for (const t of tops) {
    if (t.x0 < 0 || t.x1 > L.w || t.y < 2) continue;
    for (let x = t.x0 + 1.2 + r() * 3; x < t.x1 - 1; x += 3.6 + r() * 4) {
      // (one mole to a page: a neighbour is a find, a dozen of them are wallpaper)
      if (bag[n % bag.length] === "mole" && out.some((g) => g.userData.sleep)) n++;
      const kind = bag[n % bag.length],
        [w, h] = SIZE[kind];
      for (const dy of [1.5 + r() * 0.8, 2.6 + r(), 1.2]) {
        const y = t.y - dy - h;
        if (y - h < -1.2 || !free(x, y, w, h)) continue;
        const g = buried(kind, C, r);
        g.rotation.z = kind === "mole" ? 0 : (r() - 0.5) * 0.7;
        g.position.set(x, y, z);
        g.userData.sleep = kind === "mole";
        if (g.userData.sleeper) {
          const s = g.userData.sleeper,
            ph = r() * 6;
          anims.push((tt) => s.scale.setScalar(1.6 + Math.sin(tt * 7 + ph) * 0.07 + Math.sin(tt * 11.3) * 0.05));
        }
        used.push({ x, y, w, h });
        n++;
        // (every other one stays in the box: they are finds, and not to draw the eye from the path)
        if (kind !== "mole" && n % 2) break;
        if (kind !== "mole") g.scale.setScalar(0.82);
        out.push(g);
        break;
      }
    }
    // roots hang from the turf into the earth
    for (let x = t.x0 + 0.8; x < t.x1 - 0.8; x += 2.4 + r() * 3.5) {
      if (cell(Math.floor(x), t.y - 2) !== "#" || snow) continue;
      const g = new GFX.Group();
      for (let i = 0; i < 2 + Math.floor(r() * 2); i++) {
        const len = 0.5 + r() * 0.8,
          dx = (r() - 0.5) * 0.7,
          bx = (i - 1) * 0.14;
        const m = sheet(
          [
            [bx - 0.05, 0],
            [bx + 0.05, 0],
            [bx + dx * 0.4 + 0.03, -len * 0.5],
            [bx + dx, -len],
            [bx + dx * 0.4 - 0.03, -len * 0.5],
          ],
          "#8a5f35",
          { amp: 0, cast: false, side: GFX.FRONT },
        );
        m.position.z = i * 0.004;
        g.add(m);
      }
      g.position.set(x, t.y - 0.3, z - 0.02);
      out.push(g);
    }
  }
  return out;
}

/** The roofed parts of a page: for each column, the open cells under rock. Overhangs a few cells wide don't count.
 * (`house(x)`: is column x inside a building? That has walls of its own.) */
export function findCaves(L, cell, house = null) {
  const solid = (c) => c === "#" || c === "R" || c === "I";
  const cols = [];
  for (let x = 0; x < L.w; x++) {
    let roof = -1;
    for (let y = L.h - 1; y > 0; y--)
      if (solid(cell(x, y)) && !solid(cell(x, y - 1))) {
        roof = y;
        break;
      }
    cols.push(house?.(x) ? -1 : roof);
  }
  // (a surface with open sky above it is ground, not roof: it must have something open below and floor under that)
  for (let x = 0; x < L.w; x++) {
    const y = cols[x];
    if (y < 0) continue;
    let f = y - 1;
    while (f >= 0 && !solid(cell(x, f))) f--;
    if (y - f < 3) cols[x] = -1;
  }
  const runs = [];
  for (let x = 0; x < L.w; x++) {
    if (cols[x] < 0) continue;
    let x1 = x;
    while (x1 < L.w && cols[x1] >= 0) x1++;
    if (x1 - x >= 7) runs.push([x, x1]);
    x = x1;
  }
  const inRun = (x) => runs.some(([a, b]) => x >= a && x < b);
  return {
    runs,
    /** Is the open cell (x, y) inside a cave? */
    has: (x, y) => {
      const cx = Math.max(0, Math.min(L.w - 1, x));
      return inRun(cx) && y < cols[cx] && y >= 0 && !solid(cell(cx, y));
    },
    roofAt: (x) => (inRun(Math.floor(x)) ? cols[Math.floor(x)] : -1),
    /** How deep inside a cave x is: 0 outside, easing to 1 a few cells in from its mouth. */
    depth: (x) => {
      let k = 0;
      for (const [a, b] of runs) {
        const l = a <= 0 ? 99 : x - a,
          q = b >= L.w ? 99 : b - x;
        k = Math.max(k, Math.min(1, Math.max(0, Math.min(l, q) / 5)));
      }
      return k;
    },
  };
}

/**
 * The open cells of pits, clefts and chimneys: walled in on both sides well over their floor. No hills show through there
 * either: a hole in the ground has earth behind it. (Ponds are no pits, and neither is a valley.)
 */
export function findPits(L, cell, house = null) {
  const solid = (c) => "#RICX".includes(c),
    out = new Set();
  const wall = (x, y, d) => {
    for (let n = 1; n <= 28; n++) if (solid(cell(x + d * n, y))) return x + d * n;
    return null;
  };
  const rim = (x, y) => {
    while (y < L.h && solid(cell(x, y))) y++;
    return y;
  };
  for (let x = 0; x < L.w; x++) {
    if (house?.(x)) continue;
    for (let floor = 1; floor < L.h; floor++) {
      if (solid(cell(x, floor)) || !solid(cell(x, floor - 1))) continue;
      // from the lowest rim down (a cleft may be open to one side at its foot); and all that lies under a brittle lid
      let y = floor;
      while (y < L.h && !solid(cell(x, y))) y++;
      let inside = y < L.h && "CX".includes(cell(x, y));
      for (y--; y >= floor; y--) {
        if (!inside) {
          const l = wall(x, y, -1),
            r = wall(x, y, 1);
          if (l === null || r === null) continue;
          inside = Math.min(rim(l, y), rim(r, y)) - floor >= (r - l <= 15 ? 4 : 14);
        }
        if (inside) out.add(y * L.w + x);
      }
    }
  }
  return { has: (x, y) => x >= 0 && x < L.w && y >= 0 && out.has(y * L.w + x) };
}

/** Rock teeth along a cave's roof, set against its back wall where they can't be taken for icicles. */
export function caveTeeth({ caves, r, z, color = "#4c556b" }) {
  const out = [];
  for (const [a, b] of caves.runs)
    for (let x = a + 0.6; x < b - 0.6; x += 3 + r() * 2) {
      const g = new GFX.Group();
      for (let i = 0; i < 4; i++) {
        const cx = x + i * 0.62 + r() * 0.3,
          y = caves.roofAt(cx);
        if (y < 0 || cx > b - 0.4) continue;
        const w = 0.2 + r() * 0.26,
          len = 0.4 + r() * 1.3;
        const m = sheet(
          [
            [cx - w, y + 0.2],
            [cx + w, y + 0.2],
            [cx + w * 0.35, y - len * 0.6],
            [cx, y - len],
            [cx - w * 0.4, y - len * 0.5],
          ],
          i % 2 ? shade(color, 1.16) : color,
          { amp: 0.03, cast: false, seed: r() * 99, side: GFX.FRONT },
        );
        m.position.z = z + i * 0.03;
        g.add(m);
      }
      if (g.children.length) out.push(g);
    }
  return out;
}

/** Blocks of ground that touch neither the page's edge nor any other ground, a ledge's size: { x0, x1, y (underside) }. */
export function loneBlocks(L) {
  const seen = new Set(),
    out = [],
    ground = (k) => "#RICXYSuH".includes(L.cells[k]);
  for (let k = 0; k < L.w * L.h; k++) {
    if (L.cells[k] !== "#" || seen.has(k)) continue;
    const todo = [k],
      b = { x0: L.w, x1: 0, y: L.h };
    let n = 0,
      held = false;
    seen.add(k);
    while (todo.length) {
      const c = todo.pop(),
        x = c % L.w,
        y = Math.floor(c / L.w);
      n++;
      b.x0 = Math.min(b.x0, x);
      b.x1 = Math.max(b.x1, x + 1);
      b.y = Math.min(b.y, y);
      if (x === 0 || y === 0 || x === L.w - 1) held = true;
      for (const [q, ok] of [
        [c - 1, x > 0],
        [c + 1, x < L.w - 1],
        [c - L.w, y > 0],
        [c + L.w, y < L.h - 1],
      ])
        if (ok && !seen.has(q) && ground(q)) (seen.add(q), todo.push(q));
    }
    if (!held && n < 40) out.push(b);
  }
  return out;
}
