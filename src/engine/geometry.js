// Shapes: outlines cut out of flat paper, card with a thickness, and the few round and square solids the game uses.
// Everything is built from corners shared through an index, so the graphics card works each corner out once.
import earcut from "earcut";
import { Box3, Vector3 } from "./math.js";

/** One list of numbers per corner: its place, its normal, its colour, ... */
export class Attribute {
  constructor(array, itemSize) {
    this.array = Array.isArray(array) ? new Float32Array(array) : array;
    this.itemSize = itemSize;
    this.count = this.array.length / itemSize;
    this.version = 0;
  }
  /** Its numbers were changed: the renderer reads them again. */
  changed() {
    this.version++;
  }
  getX(i) {
    return this.array[i * this.itemSize];
  }
  getY(i) {
    return this.array[i * this.itemSize + 1];
  }
  getZ(i) {
    return this.array[i * this.itemSize + 2];
  }
  setXYZ(i, x, y, z) {
    const o = i * this.itemSize;
    this.array[o] = x;
    this.array[o + 1] = y;
    this.array[o + 2] = z;
  }
}

export class Geometry {
  constructor() {
    this.attributes = {};
    this.index = null; // Uint32Array
    this.groups = []; // { start, count, materialIndex }: parts drawn with different materials
    this.userData = {};
    this.packs = null; // its copies on the graphics card (renderer.js)
    this.around = null;
  }
  setAttribute(name, a) {
    this.attributes[name] = a;
    return this;
  }
  setIndex(list) {
    this.index = list instanceof Uint32Array ? list : new Uint32Array(list);
    return this;
  }
  addGroup(start, count, materialIndex) {
    this.groups.push({ start, count, materialIndex });
  }
  /** Its box, and a ball around the box's middle: { box, x, y, z, r } */
  bounds() {
    if (this.around) return this.around;
    const p = this.attributes.position,
      box = new Box3();
    for (let i = 0; i < p.count; i++) box.add(p.getX(i), p.getY(i), p.getZ(i));
    const c = box.isEmpty() ? new Vector3() : box.getCenter(new Vector3());
    let r = 0;
    for (let i = 0; i < p.count; i++)
      r = Math.max(r, (p.getX(i) - c.x) ** 2 + (p.getY(i) - c.y) ** 2 + (p.getZ(i) - c.z) ** 2);
    return (this.around = { box, x: c.x, y: c.y, z: c.z, r: Math.sqrt(r) });
  }
  translate(x, y, z) {
    const a = this.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      a[i] += x;
      a[i + 1] += y;
      a[i + 2] += z;
    }
    this.around = null;
    return this;
  }
  /** (For flat things: the normals stay as they are.) */
  scale(x, y, z) {
    const a = this.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      a[i] *= x;
      a[i + 1] *= y;
      a[i + 2] *= z;
    }
    this.around = null;
    return this;
  }
  center() {
    const c = this.bounds();
    return this.translate(-c.x, -c.y, -c.z);
  }
  /** Normals from the triangles; a corner that several share gets the mean of theirs. */
  computeNormals() {
    const p = this.attributes.position.array,
      n = new Float32Array(p.length),
      ix = this.index,
      count = ix ? ix.length : p.length / 3;
    for (let i = 0; i < count; i += 3) {
      const a = (ix ? ix[i] : i) * 3,
        b = (ix ? ix[i + 1] : i + 1) * 3,
        c = (ix ? ix[i + 2] : i + 2) * 3;
      const ux = p[c] - p[b],
        uy = p[c + 1] - p[b + 1],
        uz = p[c + 2] - p[b + 2],
        vx = p[a] - p[b],
        vy = p[a + 1] - p[b + 1],
        vz = p[a + 2] - p[b + 2];
      const x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx;
      for (const v of [a, b, c]) {
        n[v] += x;
        n[v + 1] += y;
        n[v + 2] += z;
      }
    }
    for (let i = 0; i < n.length; i += 3) {
      const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
      n[i] /= l;
      n[i + 1] /= l;
      n[i + 2] /= l;
    }
    return this.setAttribute("normal", new Attribute(n, 3));
  }
  /** Free its copies on the graphics card. */
  dispose() {
    if (this.packs) for (const p of this.packs.values()) p.free();
    this.packs = null;
  }
}

/** Several geometries in one. They must have the same attributes. */
export function mergeGeometries(list) {
  const out = new Geometry();
  for (const name in list[0].attributes) {
    const size = list[0].attributes[name].itemSize;
    const a = new Float32Array(list.reduce((n, g) => n + g.attributes[name].count, 0) * size);
    let at = 0;
    for (const g of list) {
      a.set(g.attributes[name].array, at);
      at += g.attributes[name].array.length;
    }
    out.setAttribute(name, new Attribute(a, size));
  }
  const ix = [];
  let from = 0;
  for (const g of list) {
    const n = g.attributes.position.count;
    if (g.index) for (const i of g.index) ix.push(from + i);
    else for (let i = 0; i < n; i++) ix.push(from + i);
    from += n;
  }
  return out.setIndex(ix);
}

/** Gathers corners and triangles. */
class Builder {
  constructor() {
    this.p = [];
    this.n = [];
    this.uv = [];
    this.ix = [];
  }
  get count() {
    return this.p.length / 3;
  }
  corner(x, y, z, nx, ny, nz, u, v) {
    this.p.push(x, y, z);
    this.n.push(nx, ny, nz);
    this.uv.push(u, v);
  }
  done(g = new Geometry()) {
    g.setAttribute("position", new Attribute(this.p, 3));
    g.setAttribute("normal", new Attribute(this.n, 3));
    g.setAttribute("uv", new Attribute(this.uv, 2));
    return g.setIndex(this.ix);
  }
}

// ---------- outlines ----------
export class Shape {
  /** `points`: [{ x, y }, ...], or draw it with moveTo, lineTo and bezierCurveTo. */
  constructor(points = []) {
    this.points = points.map((p) => [p.x, p.y]);
    this.holes = []; // other shapes
  }
  moveTo(x, y) {
    this.points.push([x, y]);
  }
  lineTo(x, y) {
    this.points.push([x, y]);
  }
  bezierCurveTo(x1, y1, x2, y2, x, y, steps = 12) {
    const [x0, y0] = this.points.at(-1);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps,
        k = 1 - t,
        a = k * k * k,
        b = 3 * k * k * t,
        c = 3 * k * t * t,
        d = t * t * t;
      this.points.push([a * x0 + b * x1 + c * x2 + d * x, a * y0 + b * y1 + c * y2 + d * y]);
    }
  }
}
const area = (pts) => {
  let a = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  return a / 2;
};
/** The outline without points that lie on each other, going round the way `sign` says (1 is counter-clockwise). */
function tidy(points, sign) {
  const out = points.filter((p, i) => {
    const q = points[(i + points.length - 1) % points.length];
    return points.length < 2 || p[0] !== q[0] || p[1] !== q[1];
  });
  return area(out) * sign < 0 ? out.reverse() : out;
}
/** The rings of a shape (its outline, then its holes) and the triangles that fill it, by number of point. */
function fill(shape) {
  const rings = [tidy(shape.points, 1), ...shape.holes.map((h) => tidy(h.points, -1))];
  const flat = [],
    starts = [];
  for (const r of rings) {
    if (flat.length) starts.push(flat.length / 2);
    for (const p of r) flat.push(p[0], p[1]);
  }
  const t = earcut(flat, starts);
  // (all triangles face the reader)
  for (let i = 0; i < t.length; i += 3) {
    const [a, b, c] = [t[i] * 2, t[i + 1] * 2, t[i + 2] * 2];
    const s = (flat[b] - flat[a]) * (flat[c + 1] - flat[a + 1]) - (flat[c] - flat[a]) * (flat[b + 1] - flat[a + 1]);
    if (s < 0) [t[i + 1], t[i + 2]] = [t[i + 2], t[i + 1]];
  }
  return { rings, flat, t };
}
const listOf = (shapes) => (Array.isArray(shapes) ? shapes : [shapes]);

/** A flat piece in the plane z = 0, facing the reader. */
export class ShapeGeometry extends Geometry {
  constructor(shapes) {
    super();
    const b = new Builder();
    for (const s of listOf(shapes)) {
      const { flat, t } = fill(s),
        from = b.count;
      for (let i = 0; i < flat.length; i += 2) b.corner(flat[i], flat[i + 1], 0, 0, 0, 1, flat[i], flat[i + 1]);
      for (const i of t) b.ix.push(from + i);
    }
    b.done(this);
  }
}

/** The outline moved outward by `d` at every point, along the middle of its corner. */
function swell(ring, d) {
  if (!d) return ring;
  const n = ring.length;
  return ring.map((p, i) => {
    const a = ring[(i + n - 1) % n],
      c = ring[(i + 1) % n];
    const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1,
      l2 = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1;
    const nx1 = (p[1] - a[1]) / l1,
      ny1 = (a[0] - p[0]) / l1,
      nx2 = (c[1] - p[1]) / l2,
      ny2 = (p[0] - c[0]) / l2;
    // (sharp corners are cut short, so they don't shoot out)
    const k = d / Math.max(0.5, 1 + nx1 * nx2 + ny1 * ny2);
    return [p[0] + (nx1 + nx2) * k, p[1] + (ny1 + ny2) * k];
  });
}

/**
 * Card: the shape with a thickness, from z = 0 to z = depth. Group 0 is its two faces, group 1 its cut edge.
 * With a bevel, the faces lie `bevelThickness` further out and its waist is `bevelSize` wider.
 */
export class ExtrudeGeometry extends Geometry {
  constructor(shapes, { depth = 1, bevelThickness = 0, bevelSize = 0 } = {}) {
    super();
    const b = new Builder(),
      edge = [];
    const layers = bevelThickness
      ? [
          [-bevelThickness, 0],
          [0, bevelSize],
          [depth, bevelSize],
          [depth + bevelThickness, 0],
        ]
      : [
          [0, 0],
          [depth, 0],
        ];
    for (const s of listOf(shapes)) {
      const { rings, flat, t } = fill(s);
      for (const side of [-1, 1]) {
        const from = b.count,
          z = side < 0 ? layers[0][0] : layers.at(-1)[0];
        for (let i = 0; i < flat.length; i += 2) b.corner(flat[i], flat[i + 1], z, 0, 0, side, flat[i], flat[i + 1]);
        for (let i = 0; i < t.length; i += 3)
          b.ix.push(from + t[i], from + t[side < 0 ? i + 2 : i + 1], from + t[side < 0 ? i + 1 : i + 2]);
      }
      edge.push(rings);
    }
    this.addGroup(0, b.ix.length, 0);
    const start = b.ix.length;
    for (const rings of edge)
      for (const ring of rings)
        for (let k = 0; k + 1 < layers.length; k++) {
          const [z0, d0] = layers[k],
            [z1, d1] = layers[k + 1],
            lo = swell(ring, d0),
            hi = swell(ring, d1);
          for (let j = ring.length - 1, i = 0; i < ring.length; j = i++) {
            const a = lo[j],
              c = lo[i],
              e = hi[i],
              f = hi[j];
            // the normal of this piece of the edge
            const ux = c[0] - a[0],
              uy = c[1] - a[1],
              vx = f[0] - a[0],
              vy = f[1] - a[1],
              vz = z1 - z0;
            let nx = uy * vz,
              ny = -ux * vz,
              nz = ux * vy - uy * vx;
            const l = Math.hypot(nx, ny, nz) || 1;
            nx /= l;
            ny /= l;
            nz /= l;
            const from = b.count,
              flatwise = Math.abs(uy) < Math.abs(ux);
            for (const [q, z] of [
              [a, z0],
              [c, z0],
              [e, z1],
              [f, z1],
            ])
              b.corner(q[0], q[1], z, nx, ny, nz, flatwise ? q[0] : q[1], 1 - z);
            b.ix.push(from, from + 1, from + 2, from, from + 2, from + 3);
          }
        }
    this.addGroup(start, b.ix.length - start, 1);
    b.done(this);
  }
}

// ---------- flat and solid bodies ----------
export class PlaneGeometry extends Geometry {
  constructor(w, h) {
    super();
    const b = new Builder();
    b.corner(-w / 2, h / 2, 0, 0, 0, 1, 0, 1);
    b.corner(w / 2, h / 2, 0, 0, 0, 1, 1, 1);
    b.corner(-w / 2, -h / 2, 0, 0, 0, 1, 0, 0);
    b.corner(w / 2, -h / 2, 0, 0, 0, 1, 1, 0);
    b.ix.push(0, 2, 1, 2, 3, 1);
    b.done(this);
  }
}

export class CircleGeometry extends Geometry {
  constructor(r, n) {
    super();
    const b = new Builder();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        x = Math.cos(a),
        y = Math.sin(a);
      b.corner(x * r, y * r, 0, 0, 0, 1, (x + 1) / 2, (y + 1) / 2);
      if (i > 1) b.ix.push(0, i - 1, i);
    }
    b.done(this);
  }
}

export class RingGeometry extends Geometry {
  constructor(r0, r1, n) {
    super();
    const b = new Builder();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        j = ((i + 1) % n) * 2;
      for (const r of [r0, r1]) {
        const x = Math.cos(a) * r,
          y = Math.sin(a) * r;
        b.corner(x, y, 0, 0, 0, 1, (x / r1 + 1) / 2, (y / r1 + 1) / 2);
      }
      b.ix.push(i * 2, i * 2 + 1, j + 1, i * 2, j + 1, j);
    }
    b.done(this);
  }
}

/** Six sides, each a group of its own: right, left, top, bottom, front, back. */
export class BoxGeometry extends Geometry {
  constructor(w, h, d) {
    super();
    const b = new Builder();
    // [across, up, out] for each side
    const sides = [
      [
        [0, 0, -1],
        [0, 1, 0],
        [1, 0, 0],
      ],
      [
        [0, 0, 1],
        [0, 1, 0],
        [-1, 0, 0],
      ],
      [
        [1, 0, 0],
        [0, 0, -1],
        [0, 1, 0],
      ],
      [
        [1, 0, 0],
        [0, 0, 1],
        [0, -1, 0],
      ],
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      [
        [-1, 0, 0],
        [0, 1, 0],
        [0, 0, -1],
      ],
    ];
    sides.forEach(([a, u, n], k) => {
      const at = (i, s, t) => (a[i] * s + u[i] * t + n[i]) / 2;
      const from = b.count;
      for (const [s, t] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        b.corner(at(0, s, t) * w, at(1, s, t) * h, at(2, s, t) * d, ...n, (s + 1) / 2, (t + 1) / 2);
      b.ix.push(from, from + 1, from + 2, from, from + 2, from + 3);
      this.addGroup(k * 6, 6, k);
    });
    b.done(this);
  }
}

/** A round rod standing on its end, its middle at 0, open at both ends (they are never seen). */
export class CylinderGeometry extends Geometry {
  constructor(top, bottom, h, n) {
    super();
    const b = new Builder(),
      slope = (bottom - top) / h,
      l = Math.hypot(1, slope);
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        x = Math.sin(a),
        z = Math.cos(a);
      b.corner(x * top, h / 2, z * top, x / l, slope / l, z / l, i / n, 1);
      b.corner(x * bottom, -h / 2, z * bottom, x / l, slope / l, z / l, i / n, 0);
      if (i < n) b.ix.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    }
    b.done(this);
  }
}

export class TorusGeometry extends Geometry {
  constructor(R, r, across, around) {
    super();
    const b = new Builder(),
      TAU = Math.PI * 2;
    for (let j = 0; j <= across; j++)
      for (let i = 0; i <= around; i++) {
        const u = (i / around) * TAU,
          v = (j / across) * TAU,
          c = Math.cos(v);
        b.corner(
          (R + r * c) * Math.cos(u),
          (R + r * c) * Math.sin(u),
          r * Math.sin(v),
          c * Math.cos(u),
          c * Math.sin(u),
          Math.sin(v),
          i / around,
          j / across,
        );
        if (!i || !j) continue;
        const q = around + 1,
          a = q * j + i - 1,
          e = a - q;
        b.ix.push(a, e, e + 1, a, e + 1, a + 1);
      }
    b.done(this);
  }
}

/** A solid of flat faces blown up to a ball of radius r; `detail` cuts every face in four, that many times over. */
function solid(g, corners, faces, r, detail) {
  let tris = faces.map((f) => f.map((i) => corners[i]));
  const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  for (let k = 0; k < detail; k++)
    tris = tris.flatMap(([a, b, c]) => {
      const ab = mid(a, b),
        bc = mid(b, c),
        ca = mid(c, a);
      return [
        [a, ab, ca],
        [ab, b, bc],
        [ca, bc, c],
        [ab, bc, ca],
      ];
    });
  const b = new Builder();
  for (const t of tris) {
    const [p, q, s] = t.map((v) => {
      const l = r / Math.hypot(...v);
      return v.map((x) => x * l);
    });
    const u = q.map((v, i) => v - p[i]),
      w = s.map((v, i) => v - p[i]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1;
    n = n.map((v) => v / l);
    for (const v of [p, q, s]) {
      b.ix.push(b.count);
      // (cut finer it is meant to look round)
      const m = detail ? v.map((x) => x / r) : n;
      b.corner(...v, ...m, v[0] * 0.5 + 0.5, v[1] * 0.5 + 0.5);
    }
  }
  b.done(g);
}
export class OctahedronGeometry extends Geometry {
  constructor(r) {
    super();
    solid(
      this,
      [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1],
      ],
      [
        [0, 2, 4],
        [0, 4, 3],
        [0, 3, 5],
        [0, 5, 2],
        [1, 2, 5],
        [1, 5, 3],
        [1, 3, 4],
        [1, 4, 2],
      ],
      r,
      0,
    );
  }
}
export class IcosahedronGeometry extends Geometry {
  constructor(r, detail = 0) {
    super();
    const t = (1 + Math.sqrt(5)) / 2;
    solid(
      this,
      [
        [-1, t, 0],
        [1, t, 0],
        [-1, -t, 0],
        [1, -t, 0],
        [0, -1, t],
        [0, 1, t],
        [0, -1, -t],
        [0, 1, -t],
        [t, 0, -1],
        [t, 0, 1],
        [-t, 0, -1],
        [-t, 0, 1],
      ],
      [
        [0, 11, 5],
        [0, 5, 1],
        [0, 1, 7],
        [0, 7, 10],
        [0, 10, 11],
        [1, 5, 9],
        [5, 11, 4],
        [11, 10, 2],
        [10, 7, 6],
        [7, 1, 8],
        [3, 9, 4],
        [3, 4, 2],
        [3, 2, 6],
        [3, 6, 8],
        [3, 8, 9],
        [4, 9, 5],
        [2, 4, 11],
        [6, 2, 10],
        [8, 6, 7],
        [9, 8, 1],
      ],
      r,
      detail,
    );
  }
}
