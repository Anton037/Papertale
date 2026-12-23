// The fine work on the page's paper: small pieces snipped, folded and glued onto the bigger cards, so a tree is a
// crown of cut leaves and a stone a folded thing with faces, not three flat shapes. A Snip gathers any number of such
// pieces into one mesh of one shared paper, its colours in its corners, so all of them pour into the page's batch and
// cost no draw of their own. They throw no shadow (the card under them does).
import * as GFX from "../engine/index.js";
import { grain, keep, shapeOf } from "./paper.js";

const TAU = Math.PI * 2;
const UV = 0.45; // (the grain is as big as on every other card, see planarUV)

let paper = null;
const snipMat = () =>
  (paper ||= keep(new GFX.LitMaterial({ vertexColors: true, map: grain(), roughness: 0.92, metalness: 0 })));

const tint = new GFX.Color();
export const shade = (hex, k) => "#" + new GFX.Color(hex).multiplyScalar(k).getHexString();

export class Snip {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.col = [];
    this.uv = [];
    this.ix = []; // (corners are shared where faces lie flat side by side: a phone works each out once)
  }
  get count() {
    return this.pos.length / 3;
  }
  corner(x, y, z, nx, ny, nz) {
    this.pos.push(x, y, z);
    this.nor.push(nx, ny, nz);
    this.col.push(tint.r, tint.g, tint.b);
    this.uv.push(x * UV, y * UV);
  }
  /** A folded face: three corners [x, y, z] in space. It takes the light the way it leans. */
  face(a, b, c, color) {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2];
    const vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2];
    const nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) return this;
    const k = nz < 0 ? -1 / l : 1 / l; // (its front is towards the eye, whichever way round it was given)
    tint.set(color);
    const at = this.count;
    this.ix.push(at, at + 1, at + 2);
    for (const p of nz < 0 ? [a, c, b] : [a, b, c]) this.corner(p[0], p[1], p[2], nx * k, ny * k, nz * k);
    return this;
  }
  /** A flat piece with straight sides that bulges nowhere inward, leaning by (lx, ly) for its light only. */
  flat(pts, color, z = 0, lx = 0, ly = 0) {
    const l = 1 / Math.hypot(lx, ly, 1);
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i],
        q = pts[(i + 1) % pts.length];
      area += p[0] * q[1] - q[0] * p[1];
    }
    tint.set(color);
    const at = this.count;
    for (const p of pts) this.corner(p[0], p[1], z, lx * l, ly * l, l);
    for (let i = 1; i < pts.length - 1; i++)
      if (area < 0) this.ix.push(at, at + i + 1, at + i);
      else this.ix.push(at, at + i, at + i + 1);
    return this;
  }
  /** A flat piece of any outline. */
  cut(pts, color, z = 0) {
    const g = new GFX.ShapeGeometry(shapeOf(pts), 1),
      p = g.attributes.position,
      at = this.count;
    tint.set(color);
    for (let v = 0; v < p.count; v++) this.corner(p.getX(v), p.getY(v), z, 0, 0, 1);
    for (const v of g.index) this.ix.push(at + v);
    return this;
  }
  /** A straight strip of paper `w` wide from (x0, y0) to (x1, y1). */
  strip(x0, y0, x1, y1, w, color, z = 0, w1 = w) {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1,
      nx = -(y1 - y0) / L / 2,
      ny = (x1 - x0) / L / 2;
    return this.flat(
      [
        [x0 - nx * w, y0 - ny * w],
        [x1 - nx * w1, y1 - ny * w1],
        [x1 + nx * w1, y1 + ny * w1],
        [x0 + nx * w, y0 + ny * w],
      ],
      color,
      z,
    );
  }
  /** A leaf creased along its middle, growing from (x, y) at angle `a`. */
  leaf(x, y, len, a, color, z = 0, fat = 0.3) {
    const c = Math.cos(a),
      s = Math.sin(a),
      at = (u, v, h) => [x + c * u - s * v, y + s * u + c * v, z + h];
    const foot = at(0, 0, 0),
      tip = at(len, 0, 0),
      mid = at(len * 0.45, 0, 0);
    for (const side of [1, -1]) {
      const edge = at(len * 0.42, side * len * fat, len * 0.12);
      this.face(foot, mid, edge, color);
      this.face(mid, tip, edge, color);
    }
    return this;
  }
  /** A blade of grass or a reed's long leaf: it bends over by `lean` and is creased along its middle. */
  blade(x, y, h, lean, w, color, z = 0, dark = shade(color, 0.8), n = 4) {
    let px = x,
      py = y,
      pw = w;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        qx = x + lean * t * t,
        qy = y + h * (t - 0.12 * Math.abs(lean / h) * t * t),
        qw = w * (1 - t * t * 0.96);
      this.flat(
        [
          [px - pw, py],
          [px, py],
          [qx, qy],
          [qx - qw, qy],
        ],
        color,
        z,
        -0.3,
        0.1,
      );
      this.flat(
        [
          [px, py],
          [px + pw, py],
          [qx + qw, qy],
          [qx, qy],
        ],
        dark,
        z,
        0.3,
        0,
      );
      px = qx;
      py = qy;
      pw = qw;
    }
    return this;
  }
  /** A small round piece. */
  dot(x, y, rx, color, z = 0, ry = rx, n = 9) {
    const pts = [];
    for (let i = 0; i < n; i++) pts.push([x + Math.cos((i / n) * TAU) * rx, y + Math.sin((i / n) * TAU) * ry]);
    return this.flat(pts, color, z);
  }
  /**
   * A stone or a lump folded out of paper: its outline, raised to a ridge point by `h`. `press` < 1 presses it flat but
   * keeps the light of its folds, for one that must not stick out through what lies before it.
   */
  lump(pts, color, z, h, r, px, py, press = 1) {
    const n = pts.length;
    const top = [px, py, z + h];
    for (let i = 0; i < n; i++) {
      const [ax, ay] = pts[i],
        [bx, by] = pts[(i + 1) % n];
      this.face([ax, ay, z], [bx, by, z], top, shade(color, 0.93 + r() * 0.14));
    }
    if (press < 1)
      for (let i = this.pos.length - n * 9 + 2; i < this.pos.length; i += 3)
        this.pos[i] = z + (this.pos[i] - z) * press;
    return this;
  }
  get empty() {
    return !this.pos.length;
  }
  mesh() {
    const g = new GFX.Geometry();
    g.setAttribute("position", new GFX.Attribute(this.pos, 3));
    g.setAttribute("normal", new GFX.Attribute(this.nor, 3));
    g.setAttribute("uv", new GFX.Attribute(this.uv, 2));
    g.setAttribute("color", new GFX.Attribute(this.col, 3));
    g.setIndex(this.ix);
    const m = new GFX.Mesh(g, snipMat());
    m.castShadow = false;
    m.receiveShadow = true;
    return m;
  }
}

/** The outline of a leafy crown: an oval cut in `n` round lobes, `d` deep, no two quite alike. */
export function lobes(cx, cy, rx, ry, n, d, r, k = 4) {
  const pts = [],
    turn = r() * TAU;
  for (let i = 0; i < n; i++) {
    const big = 0.75 + r() * 0.5;
    for (let j = 0; j < k; j++) {
      const a = turn + ((i + j / k) / n) * TAU,
        q = 1 - d + d * big * Math.sin((j / k) * Math.PI);
      pts.push([cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q]);
    }
  }
  return pts;
}
/** An edge from (x0, y) to (x1, y) cut in a fringe of `n` teeth, `d` deep (the points between its ends). */
export function fringe(x0, x1, y, n, d, r) {
  const pts = [];
  for (let i = 1; i < n * 2; i++)
    pts.push([x0 + ((x1 - x0) * i) / (n * 2), y + (i % 2 ? -d * (0.6 + r() * 0.6) : d * 0.35)]);
  return pts;
}
