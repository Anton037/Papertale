// What the page keeps under and around the path: things folded into the earth long ago (shells, fish, lost lanterns,
// a mole asleep in its burrow), the rock teeth and glowing crystals of the caves, and the dark cut-out leaves that
// slide past in front as the camera moves.
import * as THREE from "three";
import { bake, ellipsePts, glow, paperMat, rectPts, sheet } from "./paper.js";

const TAU = Math.PI * 2;

/** One buried thing, drawn flat about (0, 0): a dark hollow in the earth with pale paper lying in it. */
function buried(kind, C, r) {
  const g = new THREE.Group();
  let z = 0;
  const add = (pts, c, dz = 0.012) => {
    const m = sheet(pts, c, { amp: 0.015, step: 0.4, cast: false, seed: r() * 99, side: THREE.FrontSide });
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
      // an ammonite: a coil of paper
      const pts = [],
        inner = [];
      const turns = 2.3;
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * turns * TAU,
          rr = 0.12 + (i / 40) * 0.72;
        pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
      }
      add(ellipsePts(0, 0, 0.98, 0.94, 22), C.hollow);
      add(ellipsePts(0.02, 0.02, 0.86, 0.82, 22), C.bone);
      for (let i = 0; i < 40; i++) {
        const [ax, ay] = pts[i],
          [bx, by] = pts[i + 1];
        const L = Math.hypot(bx - ax, by - ay) || 1,
          nx = (-(by - ay) / L) * 0.03,
          ny = ((bx - ax) / L) * 0.03;
        inner.push([
          [ax - nx, ay - ny],
          [bx - nx, by - ny],
          [bx + nx, by + ny],
          [ax + nx, ay + ny],
        ]);
      }
      z += 0.012;
      for (const q of inner) add(q, C.line, 0);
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
    case "lantern": {
      both(
        [
          [-0.34, -0.62],
          [0.34, -0.62],
          [0.52, 0.05],
          [0.3, 0.56],
          [-0.3, 0.56],
          [-0.52, 0.05],
        ],
        1.16,
      );
      add(rectPts(-0.3, 0.52, 0.6, 0.12), C.line);
      add(rectPts(-0.34, -0.7, 0.68, 0.12), C.line);
      for (const x of [-0.17, 0.12]) add(rectPts(x, -0.6, 0.05, 1.1), C.line, 0.001);
      break;
    }
    case "boat": {
      both(
        [
          [-1, 0.1],
          [-0.35, 0.1],
          [0, 0.62],
          [0.35, 0.1],
          [1, 0.1],
          [0.6, -0.42],
          [-0.6, -0.42],
        ],
        1.12,
      );
      add(
        [
          [-1, 0.1],
          [0, -0.12],
          [0, -0.42],
          [-0.6, -0.42],
        ],
        C.line,
      );
      break;
    }
    case "key": {
      both(ellipsePts(-0.55, 0, 0.36, 0.34, 14), 1.2);
      add(ellipsePts(-0.55, 0, 0.17, 0.16, 12), C.hollow);
      add(rectPts(-0.24, -0.07, 1.15, 0.14), C.bone);
      add(rectPts(0.55, -0.32, 0.13, 0.28), C.bone, 0);
      add(rectPts(0.77, -0.27, 0.13, 0.24), C.bone, 0);
      break;
    }
    case "ribs": {
      // the ribs of something very big
      for (let i = 0; i < 5; i++) {
        const x = -1.4 + i * 0.68,
          h = 1.05 - Math.abs(i - 2) * 0.18,
          a = [],
          b = [];
        for (let k = 0; k <= 8; k++) {
          const t = k / 8;
          a.push([x + Math.sin(t * 2.4) * 0.34, -0.65 + t * h * 1.4]);
          b.unshift([x + 0.13 * (1 - t * 0.7) + Math.sin(t * 2.4) * 0.34, -0.65 + t * h * 1.4]);
        }
        both([...a, ...b], 1.0);
      }
      add(rectPts(-1.6, -0.78, 3.3, 0.18), C.bone);
      break;
    }
    case "mole": {
      // a burrow with a mole asleep under a leaf, a candle stub by its bed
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
      add(ellipsePts(-0.12, -0.12, 0.66, 0.4, 18), "#5a4a55");
      add(ellipsePts(-0.62, -0.2, 0.3, 0.24, 14), "#6d5b66");
      add(ellipsePts(-0.92, -0.24, 0.09, 0.08, 8), "#f0a0a0");
      add(rectPts(-0.72, -0.14, 0.16, 0.035), "#2f242c");
      add(
        [
          [-0.3, -0.4],
          [0.75, -0.4],
          [0.62, 0.08],
          [0.1, 0.34],
          [-0.28, 0.16],
        ],
        C.leaf,
      );
      add(rectPts(0.82, -0.42, 0.12, 0.26), "#f6ecd6");
      const f = add(ellipsePts(0.88, -0.06, 0.055, 0.1, 8), "#ffcf6b");
      f.material = paperMat("#ffcf6b", { emissive: "#ffb347", emissiveIntensity: 1.8, side: THREE.FrontSide });
      const gl = glow("#ffb85a", 1.7, 0.6);
      gl.position.set(0.88, -0.02, z + 0.05);
      g.add(gl);
      g.userData.sleeper = gl;
      break;
    }
    case "vein": {
      // a thread of old ink that never dried
      let x = -1.3,
        y = 0.2;
      for (let i = 0; i < 7; i++) {
        const nx = x + 0.38,
          ny = y + (r() - 0.5) * 0.5,
          w = 0.05 + r() * 0.05;
        add(
          [
            [x, y - w],
            [nx, ny - w],
            [nx, ny + w],
            [x, y + w],
          ],
          C.ink,
          0.001,
        );
        if (r() < 0.6)
          add(ellipsePts(nx, ny - 0.12 - r() * 0.15, 0.07 + r() * 0.07, 0.1 + r() * 0.08, 10), C.ink, 0.001);
        x = nx;
        y = ny;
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
  shell: [1.1, 1.05],
  fish: [1.5, 0.6],
  lantern: [0.65, 0.8],
  boat: [1.1, 0.7],
  key: [1, 0.45],
  ribs: [1.8, 1],
  mole: [1.65, 1.15],
  vein: [1.5, 0.6],
  stones: [1.2, 0.5],
};

/** Things buried along the path, a few cells under where Kit walks. Returns their groups (each stands in its own strip). */
export function buryThings({ L, tops, r, snow, z, cell, anims }) {
  const C = snow
    ? {
        hollow: "#5d5148",
        bone: "#e8e2d8",
        line: "#a4978a",
        den: "#75675c",
        leaf: "#8fa8b8",
        ink: "#2c3757",
        stone: "#c2b9ae",
      }
    : {
        hollow: "#7d5630",
        bone: "#f3dfb6",
        line: "#b98f58",
        den: "#94683c",
        leaf: "#7fae58",
        ink: "#3a2456",
        stone: "#d9b98a",
      };
  const bag = ["stones", "shell", "vein", "fish", "stones", "lantern", "boat", "stones", "key", "ribs", "mole", "vein"];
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
      const kind = bag[n % bag.length],
        [w, h] = SIZE[kind];
      for (const dy of [1.5 + r() * 0.8, 2.6 + r(), 1.2]) {
        const y = t.y - dy - h;
        if (y - h < -1.2 || !free(x, y, w, h)) continue;
        const g = buried(kind, C, r);
        g.rotation.z = kind === "mole" ? 0 : (r() - 0.5) * 0.7;
        bake(g);
        g.position.set(x, y, z);
        g.userData.sleep = kind === "mole";
        if (g.userData.sleeper) {
          const s = g.userData.sleeper,
            ph = r() * 6;
          anims.push((tt) => s.scale.setScalar(1.6 + Math.sin(tt * 7 + ph) * 0.07 + Math.sin(tt * 11.3) * 0.05));
        }
        used.push({ x, y, w, h });
        out.push(g);
        n++;
        break;
      }
    }
    // roots hang from the turf into the earth
    for (let x = t.x0 + 0.8; x < t.x1 - 0.8; x += 2.4 + r() * 3.5) {
      if (cell(Math.floor(x), t.y - 2) !== "#" || snow) continue;
      const g = new THREE.Group();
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
          { amp: 0, cast: false, side: THREE.FrontSide },
        );
        m.position.z = i * 0.004;
        g.add(m);
      }
      bake(g);
      g.position.set(x, t.y - 0.3, z - 0.02);
      out.push(g);
    }
  }
  return out;
}

/** The roofed parts of a page: for each column, the open cells under rock. Overhangs a few cells wide don't count. */
export function findCaves(L, cell) {
  const solid = (c) => c === "#" || c === "R" || c === "I";
  const cols = [];
  for (let x = 0; x < L.w; x++) {
    let roof = -1;
    for (let y = L.h - 1; y > 0; y--)
      if (solid(cell(x, y)) && !solid(cell(x, y - 1))) {
        roof = y;
        break;
      }
    cols.push(roof);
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

/** Rock teeth along a cave's roof, set against its back wall where they can't be taken for icicles. */
export function caveTeeth({ caves, r, z }) {
  const out = [];
  for (const [a, b] of caves.runs)
    for (let x = a + 0.6; x < b - 0.6; x += 3 + r() * 2) {
      const g = new THREE.Group();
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
          i % 2 ? "#59627a" : "#4c556b",
          { amp: 0.03, cast: false, seed: r() * 99, side: THREE.FrontSide },
        );
        m.position.z = z + i * 0.03;
        g.add(m);
      }
      if (g.children.length) out.push(bake(g));
    }
  return out;
}

/** Dark leaves and grass very near the eye, along the foot of the frame: they slide past faster than the page. */
export function foreground({ tops, r, snow, L, caves }) {
  const root = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide, fog: false, vertexColors: true });
  const col = snow ? ["#7f93b5", "#6b80a5"] : ["#2f4a2c", "#3c5b33"];
  for (const t of tops) {
    if (t.x1 - t.x0 < 10 || t.x0 < 0 || t.x1 > L.w) continue;
    for (let x = t.x0 + 4 + r() * 3; x < t.x1 - 3; x += 13 + r() * 9) {
      if (caves.has(Math.floor(x), t.y)) continue;
      const pos = [],
        cols = [];
      const c = new THREE.Color();
      const blade = (bx, dx, h, w, k) => {
        c.set(col[k]);
        let px = bx,
          py = -0.8;
        for (let i = 1; i <= 5; i++) {
          const t2 = i / 5,
            nx = bx + dx * t2 * t2,
            ny = -0.8 + (h + 0.8) * Math.sin(t2 * 1.45),
            w0 = w * (1 - ((i - 1) / 5) ** 2),
            w1 = w * (1 - t2 ** 2);
          pos.push(px - w0, py, 0, px + w0, py, 0, nx + w1, ny, 0, px - w0, py, 0, nx + w1, ny, 0, nx - w1, ny, 0);
          for (let q = 0; q < 6; q++) cols.push(c.r, c.g, c.b);
          px = nx;
          py = ny;
        }
      };
      const n = 7 + Math.floor(r() * 5);
      if (snow) {
        // frosted stalks
        for (let i = 0; i < 9; i++)
          blade(
            -1.3 + i * 0.3 + r() * 0.2,
            (i / 9 - 0.5) * 1.6 + (r() - 0.5) * 0.7,
            0.45 + r() * 0.6,
            0.05 + r() * 0.03,
            i % 2,
          );
      } else
        for (let i = 0; i < n; i++)
          blade(
            (i / n - 0.5) * 2.6 + r() * 0.2,
            (i / n - 0.5) * 2.4 + (r() - 0.5) * 0.6,
            0.5 + r() * 0.62,
            0.09 + r() * 0.06,
            i % 2,
          );
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      const m = new THREE.Mesh(g, mat);
      m.position.x = x;
      root.add(m);
    }
  }
  return root;
}
