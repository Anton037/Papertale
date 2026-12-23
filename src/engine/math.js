// The engine's numbers: vectors, colours, rotations and matrices. Only what the game needs, and nothing that allocates
// while a page is being played.

export const RAD = Math.PI / 180;

export class Vector2 {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }
  set(x, y) {
    this.x = x;
    this.y = y;
    return this;
  }
  distanceTo(v) {
    return Math.hypot(this.x - v.x, this.y - v.y);
  }
}

export class Vector3 {
  constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }
  set(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
  setScalar(k) {
    return this.set(k, k, k);
  }
  multiplyScalar(k) {
    return this.set(this.x * k, this.y * k, this.z * k);
  }
  copy(v) {
    return this.set(v.x, v.y, v.z);
  }
  clone() {
    return new Vector3(this.x, this.y, this.z);
  }
  /** Where a point in the world is on screen (-1..1 each way). */
  project(camera) {
    const e = camera.viewProjection.elements,
      { x, y, z } = this,
      w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
    return this.set(
      (e[0] * x + e[4] * y + e[8] * z + e[12]) * w,
      (e[1] * x + e[5] * y + e[9] * z + e[13]) * w,
      (e[2] * x + e[6] * y + e[10] * z + e[14]) * w,
    );
  }
}

/** Turns about x, then y, then z (in radians). */
export class Euler extends Vector3 {}

export class Quaternion {
  constructor() {
    this.x = this.y = this.z = 0;
    this.w = 1;
  }
  setFromEuler(e) {
    const a = Math.cos(e.x / 2),
      b = Math.cos(e.y / 2),
      c = Math.cos(e.z / 2),
      p = Math.sin(e.x / 2),
      q = Math.sin(e.y / 2),
      r = Math.sin(e.z / 2);
    this.x = p * b * c + a * q * r;
    this.y = a * q * c - p * b * r;
    this.z = a * b * r + p * q * c;
    this.w = a * b * c - p * q * r;
    return this;
  }
}

// ---------- colours: kept as linear light, written and read as the sRGB hex the art is picked in ----------
export const toLinear = (c) => (c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4));
export const toSRGB = (c) => (c < 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 0.41666) - 0.055);

export class Color {
  constructor(c = "#ffffff") {
    this.r = this.g = this.b = 1;
    this.set(c);
  }
  /** Another colour, "#rrggbb", "#rgb" or 0xrrggbb. */
  set(c) {
    if (c instanceof Color) return this.copy(c);
    let n = c;
    if (typeof c === "string") {
      const h = c[0] === "#" ? c.slice(1) : "";
      n = parseInt(h.length === 3 ? h[0] + h[0] + h[1] + h[1] + h[2] + h[2] : h, 16);
      if (h.length !== 3 && h.length !== 6) n = NaN;
    }
    if (!Number.isFinite(n)) throw new Error(`Not a colour: ${c}`);
    this.r = toLinear(((n >> 16) & 255) / 255);
    this.g = toLinear(((n >> 8) & 255) / 255);
    this.b = toLinear((n & 255) / 255);
    return this;
  }
  /** (as linear light) */
  setRGB(r, g, b) {
    this.r = r;
    this.g = g;
    this.b = b;
    return this;
  }
  setScalar(k) {
    this.r = this.g = this.b = k;
    return this;
  }
  copy(c) {
    this.r = c.r;
    this.g = c.g;
    this.b = c.b;
    return this;
  }
  clone() {
    return new Color(this);
  }
  multiply(c) {
    this.r *= c.r;
    this.g *= c.g;
    this.b *= c.b;
    return this;
  }
  multiplyScalar(k) {
    this.r *= k;
    this.g *= k;
    this.b *= k;
    return this;
  }
  lerp(c, k) {
    this.r += (c.r - this.r) * k;
    this.g += (c.g - this.g) * k;
    this.b += (c.b - this.b) * k;
    return this;
  }
  getHexString() {
    const b = (v) => Math.round(Math.max(0, Math.min(1, toSRGB(v))) * 255);
    return ((b(this.r) << 16) | (b(this.g) << 8) | b(this.b)).toString(16).padStart(6, "0");
  }
  /** How light it is, 0..1: halfway between its strongest and its weakest part. */
  lightness() {
    return (Math.max(this.r, this.g, this.b) + Math.min(this.r, this.g, this.b)) / 2;
  }
  toArray(a, at = 0) {
    a[at] = this.r;
    a[at + 1] = this.g;
    a[at + 2] = this.b;
    return a;
  }
}

/** A 4x4 matrix, column by column. */
export class Matrix4 {
  constructor() {
    this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  }
  copy(m) {
    const a = this.elements,
      b = m.elements;
    for (let i = 0; i < 16; i++) a[i] = b[i];
    return this;
  }
  /** this = a * b, for matrices that only move, turn and scale. */
  multiplyAffine(ma, mb) {
    const a = ma.elements,
      b = mb.elements,
      o = this.elements;
    const a0 = a[0],
      a1 = a[1],
      a2 = a[2],
      a4 = a[4],
      a5 = a[5],
      a6 = a[6],
      a8 = a[8],
      a9 = a[9],
      a10 = a[10];
    for (let c = 0; c < 16; c += 4) {
      const x = b[c],
        y = b[c + 1],
        z = b[c + 2];
      o[c] = a0 * x + a4 * y + a8 * z;
      o[c + 1] = a1 * x + a5 * y + a9 * z;
      o[c + 2] = a2 * x + a6 * y + a10 * z;
    }
    o[12] += a[12];
    o[13] += a[13];
    o[14] += a[14];
    return this;
  }
  /** this = a * b */
  multiplyMatrices(ma, mb) {
    const a = ma.elements,
      b = mb.elements,
      o = this.elements === a || this.elements === b ? (this.elements = new Array(16)) : this.elements;
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++)
        o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3];
    return this;
  }
  /** From a place, the three angles of a turn, and a size. */
  place(p, r, s) {
    const a = Math.cos(r.x),
      b = Math.sin(r.x),
      c = Math.cos(r.y),
      d = Math.sin(r.y),
      e = Math.cos(r.z),
      f = Math.sin(r.z),
      o = this.elements;
    o[0] = c * e * s.x;
    o[1] = (a * f + b * e * d) * s.x;
    o[2] = (b * f - a * e * d) * s.x;
    o[4] = -c * f * s.y;
    o[5] = (a * e - b * f * d) * s.y;
    o[6] = (b * e + a * f * d) * s.y;
    o[8] = d * s.z;
    o[9] = -b * c * s.z;
    o[10] = a * c * s.z;
    o[12] = p.x;
    o[13] = p.y;
    o[14] = p.z;
    return this;
  }
  /** From a place, a quaternion and a size. */
  compose(p, q, s) {
    const { x, y, z, w } = q,
      o = this.elements;
    o[0] = (1 - 2 * (y * y + z * z)) * s.x;
    o[1] = 2 * (x * y + w * z) * s.x;
    o[2] = 2 * (x * z - w * y) * s.x;
    o[4] = 2 * (x * y - w * z) * s.y;
    o[5] = (1 - 2 * (x * x + z * z)) * s.y;
    o[6] = 2 * (y * z + w * x) * s.y;
    o[8] = 2 * (x * z + w * y) * s.z;
    o[9] = 2 * (y * z - w * x) * s.z;
    o[10] = (1 - 2 * (x * x + y * y)) * s.z;
    o[12] = p.x;
    o[13] = p.y;
    o[14] = p.z;
    return this;
  }
  /** Turn it round (for a matrix that only moves, turns and scales). */
  invertAffine() {
    const e = this.elements,
      [a, b, c, , d, f, g, , h, i, j, , x, y, z] = e;
    const A = f * j - g * i,
      B = g * h - d * j,
      C = d * i - f * h,
      k = 1 / (a * A + b * B + c * C);
    e[0] = A * k;
    e[1] = (c * i - b * j) * k;
    e[2] = (b * g - c * f) * k;
    e[4] = B * k;
    e[5] = (a * j - c * h) * k;
    e[6] = (c * d - a * g) * k;
    e[8] = C * k;
    e[9] = (b * h - a * i) * k;
    e[10] = (a * f - b * d) * k;
    e[12] = -(e[0] * x + e[4] * y + e[8] * z);
    e[13] = -(e[1] * x + e[5] * y + e[9] * z);
    e[14] = -(e[2] * x + e[6] * y + e[10] * z);
    return this;
  }
  /** Under zero when it mirrors what it moves. */
  determinant() {
    const e = this.elements;
    return (
      e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5])
    );
  }
  /** The view of an eye at `p` looking at (x, y, z), with y up. */
  lookAt(p, x, y, z) {
    let zx = p.x - x,
      zy = p.y - y,
      zz = p.z - z;
    let l = 1 / (Math.hypot(zx, zy, zz) || 1);
    zx *= l;
    zy *= l;
    zz *= l;
    let xx = zz,
      xz = -zx; // up x z
    l = 1 / (Math.hypot(xx, xz) || 1);
    xx *= l;
    xz *= l;
    const yx = zy * xz,
      yy = zz * xx - zx * xz,
      yz = -zy * xx;
    const o = this.elements;
    o[0] = xx;
    o[1] = yx;
    o[2] = zx;
    o[3] = 0;
    o[4] = 0;
    o[5] = yy;
    o[6] = zy;
    o[7] = 0;
    o[8] = xz;
    o[9] = yz;
    o[10] = zz;
    o[11] = 0;
    o[12] = -(xx * p.x + xz * p.z);
    o[13] = -(yx * p.x + yy * p.y + yz * p.z);
    o[14] = -(zx * p.x + zy * p.y + zz * p.z);
    o[15] = 1;
    return this;
  }
  perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan((fov * RAD) / 2),
      o = this.elements.fill(0);
    o[0] = f / aspect;
    o[5] = f;
    o[10] = (far + near) / (near - far);
    o[11] = -1;
    o[14] = (2 * far * near) / (near - far);
    return this;
  }
  orthographic(l, r, b, t, n, f) {
    const o = this.elements.fill(0);
    o[0] = 2 / (r - l);
    o[5] = 2 / (t - b);
    o[10] = -2 / (f - n);
    o[12] = -(r + l) / (r - l);
    o[13] = -(t + b) / (t - b);
    o[14] = -(f + n) / (f - n);
    o[15] = 1;
    return this;
  }
}

/** The space a piece takes up. */
export class Box3 {
  constructor() {
    this.min = new Vector3();
    this.max = new Vector3();
    this.empty();
  }
  empty() {
    this.min.setScalar(Infinity);
    this.max.setScalar(-Infinity);
    return this;
  }
  isEmpty() {
    return this.max.x < this.min.x;
  }
  add(x, y, z) {
    const { min, max } = this;
    if (x < min.x) min.x = x;
    if (y < min.y) min.y = y;
    if (z < min.z) min.z = z;
    if (x > max.x) max.x = x;
    if (y > max.y) max.y = y;
    if (z > max.z) max.z = z;
  }
  getCenter(v) {
    const { min: a, max: b } = this;
    return v.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  }
  /** Around an object and everything in it (its matrices must be up to date). */
  setFromObject(o) {
    this.empty();
    o.traverse((q) => {
      const b = q.isSprite ? SPRITE_BOX : q.geometry?.bounds().box;
      if (!b || b.isEmpty()) return;
      const e = q.matrixWorld.elements;
      for (let i = 0; i < 8; i++) {
        const x = i & 1 ? b.max.x : b.min.x,
          y = i & 2 ? b.max.y : b.min.y,
          z = i & 4 ? b.max.z : b.min.z;
        this.add(
          e[0] * x + e[4] * y + e[8] * z + e[12],
          e[1] * x + e[5] * y + e[9] * z + e[13],
          e[2] * x + e[6] * y + e[10] * z + e[14],
        );
      }
    });
    return this;
  }
}
const SPRITE_BOX = new Box3();
SPRITE_BOX.add(-0.5, -0.5, 0);
SPRITE_BOX.add(0.5, 0.5, 0);
