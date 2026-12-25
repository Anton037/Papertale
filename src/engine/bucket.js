// A bucket holds the corners of many pieces of paper in one buffer, so a run of pieces is drawn with one call however
// many they are. Every corner names a slot: the row of numbers (a matrix, a colour, a glow) that the renderer keeps
// for the thing it belongs to, which is how each piece still moves and changes on its own.
//
// Two streams, because shadows only need the first:
//   place   16 bytes  x, y, z (float) and the slot (integer)
//   look    24 bytes  normal and flags (4 x int8), glow and roughness (4 x uint8), uv (2 x float), colour (4 x uint16)
import { DOUBLE } from "./materials.js";

export const PLACE = 16,
  LOOK = 24;
/** What a corner is, in the spare byte of its normal: these bits, and the sheet it is cut from times SHEET. */
export const FLAG = { lit: 1, double: 2, fog: 4, shaded: 8, SHEET: 16, painted: 64 };
/** Pieces that need the same state of the graphics card, in the order they lie in a bucket. */
export const GROUP = { front: 0, double: 1, gloss: 2, clear: 3, air: 4 };

/** The big sheet a material is cut from (0: plain white), or -1 if it has a picture of its own. */
export const sheetOf = (m) => (m.isAir || !m.map ? 0 : m.map.sheet || -1);
export const flagsOf = (m, shaded, painted) =>
  (m.isLit ? FLAG.lit : 0) |
  (m.side === DOUBLE ? FLAG.double : 0) |
  (m.fog ? FLAG.fog : 0) |
  (shaded && m.isLit ? FLAG.shaded : 0) |
  (FLAG.SHEET * Math.max(0, sheetOf(m))) |
  (painted || m.painted ? FLAG.painted : 0);
/** Smooth enough for a highlight that has to be worked out at every pixel. */
export const isGlossy = (m) => !!m.isLit && m.roughness < 0.6;
export const groupOf = (m) =>
  m.isAir
    ? GROUP.air
    : m.transparent
      ? GROUP.clear
      : isGlossy(m)
        ? GROUP.gloss
        : m.side === DOUBLE
          ? GROUP.double
          : GROUP.front;

export class Bucket {
  constructor(corners = 512, indices = 1024) {
    this.n = 0; // corners in it
    this.ni = 0; // indices in it
    this.take(corners);
    this.ix = new Uint32Array(indices);
  }
  take(size) {
    const place = new ArrayBuffer(size * PLACE),
      look = new ArrayBuffer(size * LOOK);
    if (this.f32) {
      new Uint8Array(place).set(new Uint8Array(this.f32.buffer, 0, this.n * PLACE));
      new Uint8Array(look).set(new Uint8Array(this.i8.buffer, 0, this.n * LOOK));
    }
    this.size = size;
    this.f32 = new Float32Array(place);
    this.u32 = new Uint32Array(place);
    this.i8 = new Int8Array(look);
    this.u8 = new Uint8Array(look);
    this.uv = new Float32Array(look);
    this.u16 = new Uint16Array(look);
  }
  /** Room for this many more. */
  room(corners, indices) {
    if (this.n + corners > this.size) this.take(Math.max(this.size * 2, this.n + corners));
    if (this.ni + indices > this.ix.length) {
      const ix = new Uint32Array(Math.max(this.ix.length * 2, this.ni + indices));
      ix.set(this.ix.subarray(0, this.ni));
      this.ix = ix;
    }
  }
  /** Add everything in another bucket. Returns where its indices start. */
  append(b) {
    this.room(b.n, b.ni);
    new Uint8Array(this.f32.buffer).set(new Uint8Array(b.f32.buffer, 0, b.n * PLACE), this.n * PLACE);
    this.u8.set(b.u8.subarray(0, b.n * LOOK), this.n * LOOK);
    const from = this.ni;
    for (let i = 0; i < b.ni; i++) this.ix[from + i] = b.ix[i] + this.n;
    this.n += b.n;
    this.ni += b.ni;
    return from;
  }
}

// where each corner of the geometry being poured went: in which bucket, and as which corner
let went = new Uint32Array(4096),
  wentIn = new Uint32Array(4096),
  pours = 0;

/**
 * Pour the part start..start+count of a geometry into a bucket.
 *   slot    the slot its corners name
 *   mat     its material; `baked`: the material's colour and glow go into the corners (else they are in the slot)
 *   shaded  does it take shadows
 *   local   a matrix to move it by first, with its normal matrix `nm`
 *   pick    (x-index a, b, c) => the bucket for that triangle, instead of `bucket`
 *   painted part of the picture of the page: the wash takes its colour (see WASH in shaders.js)
 *   from    a list that gets the geometry's corner each poured corner was
 */
export function pour(bucket, geo, start, count, mat, slot, { shaded, baked, local, nm, pick, from, painted } = {}) {
  const { position, normal, uv, color } = geo.attributes;
  const pa = position.array,
    na = normal?.array,
    ua = uv?.array,
    ca = mat.vertexColors ? color?.array : null,
    cs = color?.itemSize,
    ix = geo.index;
  if (position.count > went.length) {
    went = new Uint32Array(position.count * 2);
    wentIn = new Uint32Array(position.count * 2);
    pours = 0;
  }
  const flat = mat.flatShading,
    flags = flagsOf(mat, shaded, painted),
    rough = mat.isLit ? Math.round(mat.roughness * 255) : 255;
  // (a paper's slight metal sheen only darkens it)
  const dim = mat.isLit ? 1 - mat.metalness : 1;
  const r = baked && mat.color ? mat.color.r * dim : 1,
    g = baked && mat.color ? mat.color.g * dim : 1,
    b = baked && mat.color ? mat.color.b * dim : 1,
    alpha = baked && mat.transparent ? mat.opacity * 65535 : 65535;
  const E = baked && mat.isLit ? mat.emissive : null,
    ek = E ? mat.emissiveIntensity * 127.5 : 0,
    er = E ? Math.min(255, E.r * ek) : 0,
    eg = E ? Math.min(255, E.g * ek) : 0,
    eb = E ? Math.min(255, E.b * ek) : 0;
  const l = local?.elements;
  let stamp = 0,
    k = null;
  const stamps = new Map();
  const use = (to) => {
    k = to;
    stamp = stamps.get(to);
    if (!stamp) stamps.set(to, (stamp = ++pours));
  };
  if (!pick) use(bucket);
  for (let i = start, end = start + count; i < end; i += 3) {
    const v0 = ix ? ix[i] : i,
      v1 = ix ? ix[i + 1] : i + 1,
      v2 = ix ? ix[i + 2] : i + 2;
    if (pick) {
      const to = pick(v0, v1, v2);
      if (to !== k) use(to);
    }
    k.room(3, 3);
    let fx = 0,
      fy = 0,
      fz = 0;
    if (flat) {
      // one normal for the whole face, so no corner is shared
      stamp = ++pours;
      const a = v0 * 3,
        q = v1 * 3,
        c = v2 * 3;
      const ux = pa[q] - pa[a],
        uy = pa[q + 1] - pa[a + 1],
        uz = pa[q + 2] - pa[a + 2],
        wx = pa[c] - pa[a],
        wy = pa[c + 1] - pa[a + 1],
        wz = pa[c + 2] - pa[a + 2];
      fx = uy * wz - uz * wy;
      fy = uz * wx - ux * wz;
      fz = ux * wy - uy * wx;
    }
    for (let j = 0; j < 3; j++) {
      const v = j === 0 ? v0 : j === 1 ? v1 : v2;
      if (wentIn[v] === stamp) {
        k.ix[k.ni++] = went[v];
        continue;
      }
      const o = k.n++;
      wentIn[v] = stamp;
      went[v] = o;
      k.ix[k.ni++] = o;
      from?.push(v);
      const x = pa[v * 3],
        y = pa[v * 3 + 1],
        z = pa[v * 3 + 2],
        p = o * 4;
      let nx = flat ? fx : na ? na[v * 3] : 0,
        ny = flat ? fy : na ? na[v * 3 + 1] : 0,
        nz = flat ? fz : na ? na[v * 3 + 2] : 1;
      if (l) {
        k.f32[p] = l[0] * x + l[4] * y + l[8] * z + l[12];
        k.f32[p + 1] = l[1] * x + l[5] * y + l[9] * z + l[13];
        k.f32[p + 2] = l[2] * x + l[6] * y + l[10] * z + l[14];
        const a = nx,
          c = ny,
          d = nz;
        nx = nm[0] * a + nm[3] * c + nm[6] * d;
        ny = nm[1] * a + nm[4] * c + nm[7] * d;
        nz = nm[2] * a + nm[5] * c + nm[8] * d;
      } else {
        k.f32[p] = x;
        k.f32[p + 1] = y;
        k.f32[p + 2] = z;
      }
      k.u32[p + 3] = slot;
      const len = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1),
        q = o * LOOK;
      k.i8[q] = Math.round(nx * len);
      k.i8[q + 1] = Math.round(ny * len);
      k.i8[q + 2] = Math.round(nz * len);
      k.i8[q + 3] = flags;
      k.u8[q + 4] = er;
      k.u8[q + 5] = eg;
      k.u8[q + 6] = eb;
      k.u8[q + 7] = rough;
      if (ua) {
        k.uv[o * 6 + 2] = ua[v * 2];
        k.uv[o * 6 + 3] = ua[v * 2 + 1];
      } else k.uv[o * 6 + 2] = k.uv[o * 6 + 3] = 0;
      const h = o * 12 + 8;
      if (ca) dye(k, o, ca, v * cs, cs, r, g, b);
      else {
        k.u16[h] = r * 65535;
        k.u16[h + 1] = g * 65535;
        k.u16[h + 2] = b * 65535;
        k.u16[h + 3] = alpha;
      }
    }
  }
}
/**
 * Corners that lie in a bucket already have moved (`pa`: the geometry's places) or changed colour (`ca`, `size` numbers
 * each); `from` is what pour() listed. Much less work than pouring them again.
 */
export function repour(k, from, pa, ca, size) {
  const n = from.length;
  if (pa)
    for (let i = 0; i < n; i++) {
      const v = from[i] * 3,
        p = i * 4;
      k.f32[p] = pa[v];
      k.f32[p + 1] = pa[v + 1];
      k.f32[p + 2] = pa[v + 2];
    }
  if (ca) for (let i = 0; i < n; i++) dye(k, i, ca, from[i] * size, size);
}
/** Write one corner's colour. */
export function dye(k, o, ca, at, size, r = 1, g = 1, b = 1) {
  const h = o * 12 + 8;
  k.u16[h] = Math.min(1, ca[at] * r) * 65535;
  k.u16[h + 1] = Math.min(1, ca[at + 1] * g) * 65535;
  k.u16[h + 2] = Math.min(1, ca[at + 2] * b) * 65535;
  k.u16[h + 3] = size > 3 ? Math.min(1, ca[at + 3]) * 65535 : 65535;
}
