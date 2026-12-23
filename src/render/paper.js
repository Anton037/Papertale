// Paper: the grain texture every surface shares, cached paper materials, and helpers that cut shapes out of card.
import * as THREE from "three";

// ---------- a seeded random, so every cut edge wobbles the same way each time a level is built ----------
export function rng(seed = 1) {
  let s = (Math.floor(seed * 9301) ^ 0x5bd1e995) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

// ---------- grain: one tile of paper fibre, the colour map (near white) of every surface ----------
let grainTex = null;
export function grain() {
  if (grainTex) return grainTex;
  const N = 256;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d");
  const img = g.createImageData(N, N);
  const r = rng(7);
  // value noise at two scales plus speckle
  const lattice = (n) => {
    const a = new Float32Array((n + 1) * (n + 1));
    for (let i = 0; i < a.length; i++) a[i] = r();
    for (let i = 0; i <= n; i++) {
      a[i * (n + 1) + n] = a[i * (n + 1)];
      a[n * (n + 1) + i] = a[i];
    }
    return (x, y) => {
      const fx = (x / N) * n,
        fy = (y / N) * n;
      const ix = Math.floor(fx),
        iy = Math.floor(fy);
      const tx = fx - ix,
        ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx),
        sy = ty * ty * (3 - 2 * ty);
      const v = (i, j) => a[(iy + j) * (n + 1) + (ix + i)];
      return (v(0, 0) * (1 - sx) + v(1, 0) * sx) * (1 - sy) + (v(0, 1) * (1 - sx) + v(1, 1) * sx) * sy;
    };
  };
  const big = lattice(8),
    mid = lattice(32);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const v = 236 + big(x, y) * 12 + mid(x, y) * 9 + (r() - 0.5) * 10;
      const i = (y * N + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, v));
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  // long fibres
  for (let k = 0; k < 140; k++) {
    const x = r() * N,
      y = r() * N,
      a = r() * Math.PI * 2,
      L = 6 + r() * 22;
    g.strokeStyle = `rgba(${r() < 0.5 ? "255,255,255" : "120,100,80"},${0.08 + r() * 0.1})`;
    g.lineWidth = 0.6 + r() * 0.6;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(
      x + Math.cos(a + 0.6) * L * 0.5,
      y + Math.sin(a + 0.6) * L * 0.5,
      x + Math.cos(a) * L,
      y + Math.sin(a) * L,
    );
    g.stroke();
  }
  grainTex = new THREE.CanvasTexture(c);
  grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping;
  grainTex.colorSpace = THREE.SRGBColorSpace;
  grainTex.anisotropy = 4;
  return keep(grainTex);
}

// ---------- shared GPU resources and freeing a page's own ----------
// Caches (materials by colour, the grain and glow textures, cached card shapes) live for the whole session and are
// shared between pages; everything else a page builds is its own and is freed when the page closes.
const SHARED = new WeakSet();
/** Mark a material, texture or geometry as shared between pages: disposeTree leaves it alone. */
export function keep(o) {
  SHARED.add(o);
  return o;
}
const TEX_SLOTS = ["map", "emissiveMap", "alphaMap", "normalMap", "roughnessMap"];
/** Is it shared between pages (so nothing on one page may change it)? */
export const isShared = (o) => SHARED.has(o);
/** Free the GPU side of everything under `root` that is not shared (geometries, materials, their own textures). */
export function disposeTree(root) {
  const done = new Set();
  root.traverse((o) => {
    const g = o.geometry;
    if (g && !SHARED.has(g) && !g.userData.cached && !g.userData.shared && !done.has(g)) {
      done.add(g);
      g.dispose();
    }
    if (!o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (SHARED.has(m) || done.has(m)) continue;
      done.add(m);
      for (const k of TEX_SLOTS) {
        const t = m[k];
        if (t && t.isTexture && !SHARED.has(t) && !done.has(t)) {
          done.add(t);
          t.dispose();
        }
      }
      m.dispose();
    }
  });
}

// ---------- materials, cached by colour and options ----------
const mats = new Map();
export function paperMat(
  color,
  {
    emissive = null,
    emissiveIntensity = 1,
    side = THREE.FrontSide,
    rough = 0.92,
    flat = false,
    transparent = false,
    opacity = 1,
  } = {},
) {
  const key = [color, emissive, emissiveIntensity, side, rough, flat, transparent, opacity].join("|");
  let m = mats.get(key);
  if (m) return m;
  const t = grain();
  m = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    map: t,
    roughness: rough,
    metalness: 0,
    side,
    flatShading: flat,
    transparent,
    opacity,
  });
  if (emissive) {
    m.emissive = new THREE.Color(emissive);
    m.emissiveIntensity = emissiveIntensity;
  }
  mats.set(key, keep(m));
  return m;
}
/** The pale core you see on the cut edge of card. */
const edgeMat = () => paperMat("#efe4cc");

// ---------- UVs: world-scale planar mapping so grain looks the same size on every piece ----------
export function planarUV(geo, scale = 0.45) {
  const p = geo.attributes.position,
    n = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)),
      ny = Math.abs(n.getY(i));
    let u, v;
    if (nx > 0.7) ((u = p.getZ(i)), (v = p.getY(i)));
    else if (ny > 0.7) ((u = p.getX(i)), (v = p.getZ(i)));
    else ((u = p.getX(i)), (v = p.getY(i)));
    uv[i * 2] = u * scale;
    uv[i * 2 + 1] = v * scale;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

// ---------- shapes ----------
/** Points of a hand-cut outline: every edge is subdivided and nudged a little, as if cut with scissors. */
export function wobble(points, { seed = 1, amp = 0.035, step = 0.35, closed = true } = {}) {
  const r = rng(seed);
  const out = [];
  const n = points.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = points[i],
      b = points[(i + 1) % n];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = Math.max(1, Math.round(L / step));
    const nx = -(b[1] - a[1]) / (L || 1),
      ny = (b[0] - a[0]) / (L || 1);
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const d = j === 0 ? 0 : (r() - 0.5) * 2 * amp;
      out.push([a[0] + (b[0] - a[0]) * t + nx * d, a[1] + (b[1] - a[1]) * t + ny * d]);
    }
  }
  if (!closed) out.push(points[n - 1]);
  return out;
}
export function shapeOf(points) {
  const s = new THREE.Shape();
  s.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) s.lineTo(points[i][0], points[i][1]);
  s.closePath();
  return s;
}
export function ellipsePts(cx, cy, rx, ry, n = 24, rot = 0) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * rx,
      y = Math.sin(a) * ry;
    pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return pts;
}
export function rectPts(x, y, w, h) {
  return [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ];
}

const geoCache = new Map();
/**
 * A piece of card: the outline extruded to `depth`, front coloured, cut edge pale. The piece's back face sits at
 * z = 0 and its front at z = depth.
 */
export function card(
  points,
  color,
  {
    depth = 0.04,
    seed = 1,
    amp = 0.025,
    step = 0.3,
    edge = true,
    cast = true,
    receive = true,
    cacheKey = null,
    mat = null,
  } = {},
) {
  let geo = cacheKey && geoCache.get(cacheKey);
  if (!geo) {
    const pts = amp > 0 ? wobble(points, { seed, amp, step }) : points;
    geo = new THREE.ExtrudeGeometry(shapeOf(pts), { depth, bevelEnabled: false, curveSegments: 4 });
    planarUV(geo);
    if (cacheKey) {
      geo.userData.cached = true;
      geoCache.set(cacheKey, geo);
    }
  }
  const front = mat || paperMat(color);
  const m = new THREE.Mesh(geo, edge ? [front, edgeMat()] : front);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}
/** A flat piece of paper (no thickness): cheaper, for small parts and far scenery. */
export function sheet(
  points,
  color,
  { seed = 1, amp = 0.02, step = 0.3, side = THREE.DoubleSide, cast = true, receive = true, mat = null } = {},
) {
  const pts = amp > 0 ? wobble(points, { seed, amp, step }) : points;
  const geo = new THREE.ShapeGeometry(shapeOf(pts), 4);
  planarUV(geo);
  const m = new THREE.Mesh(geo, mat || paperMat(color, { side }));
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

// ---------- glow: a soft additive sprite for lanterns, ink shots and parries ----------
let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.25, "rgba(255,255,255,.55)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return keep(glowTex);
}
export function glow(color, size = 1, opacity = 0.8) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture(),
      color: new THREE.Color(color),
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  s.scale.set(size, size, 1);
  s.userData.glow = true; // (drawn with all the other glows: see batch.js)
  return s;
}

// ---------- text on a paper sign ----------
export function textTexture(
  lines,
  { w = 512, font = "600 44px Fredoka, system-ui", color = "#3a2414", bg = null } = {},
) {
  const c = document.createElement("canvas");
  const px = parseInt(font.match(/(\d+)px/)[1], 10);
  const lh = px * 1.25;
  // the board grows to fit its longest line: a sign never cuts its words off
  let g = c.getContext("2d");
  g.font = font;
  const widest = Math.max(...lines.map((l) => g.measureText(l).width));
  c.width = Math.max(w, Math.ceil(widest + px * 1.1));
  c.height = Math.ceil(lh * lines.length + lh * 0.4);
  g = c.getContext("2d");
  if (bg) {
    g.fillStyle = bg;
    g.fillRect(0, 0, c.width, c.height);
  }
  g.font = font;
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  lines.forEach((l, i) => g.fillText(l, c.width / 2, lh * (i + 0.7)));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { tex: t, aspect: c.width / c.height };
}
