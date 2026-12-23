// The page's batches. A page is made of about a thousand small paper pieces; drawn one by one, each costs the
// processor two draw calls (one for its picture, one for its shadow), and that, not the drawing itself, is what a
// phone at 120 frames a second runs out of time for. So once a page is built its pieces are poured into a few big
// meshes, each covering CHUNK cells of the page, and a whole screen of paper takes a handful of draws.
//
// Pieces still move on their own. Every vertex names its hinge: the Object3D of the scene graph it belongs to (a prop
// that folds up, a gate's stake, the strip of the page it stands on). The scene graph stays as it was, only without
// the meshes; each frame the hinges' matrices go into one small texture and the vertex shader reads its own from it.
// A hinge that is hidden (itself or anything it stands on) folds its vertices to nothing.
//
// The soft glows of lanterns, glimmers and fireflies are drawn the same way: one instanced draw for all in view.
import * as THREE from "three";
import { glowTexture, grain, isShared, keep } from "./paper.js";

const CHUNK = 16; // cells
const ROW = 64; // hinges in one row of the texture, three texels each

/** On the layer no camera looks at: the object stays in the scene graph but is not drawn by itself. */
const UNSEEN = 2;

// ---------- the hinge shader, added to three's own materials ----------
const hinges = { value: null }; // the texture of the page being shown
const HINGE_PARS = `
uniform highp sampler2D uHinges;
attribute float aHinge;
mat4 hingeMat;
mat4 readHinge() {
  int i = int(aHinge + 0.5);
  ivec2 p = ivec2((i % ${ROW}) * 3, i / ${ROW});
  return transpose(mat4(texelFetch(uHinges, p, 0), texelFetch(uHinges, p + ivec2(1, 0), 0),
    texelFetch(uHinges, p + ivec2(2, 0), 0), vec4(0.0, 0.0, 0.0, 1.0)));
}`;
function hinged(mat, paper = false) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uHinges = hinges;
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\n${HINGE_PARS}\n${paper ? "attribute vec4 aFinish; varying vec4 vFinish;" : ""}`,
      )
      .replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>\nhingeMat = readHinge();${paper ? "\nvFinish = aFinish;" : ""}`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        "#include <beginnormal_vertex>\nobjectNormal = mat3(hingeMat) * objectNormal;",
      )
      .replace("#include <begin_vertex>", "vec3 transformed = (hingeMat * vec4(position, 1.0)).xyz;");
    if (paper)
      // each piece's own glow (halved, so it fits a byte) and roughness
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec4 vFinish;")
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vFinish.w;")
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vFinish.rgb * 2.0;",
        );
  };
  mat.customProgramCacheKey = () => (paper ? "hinged-paper" : "hinged");
  return mat;
}
const papers = {}; // side -> the one material all plain paper is drawn with
const paperOf = (side) =>
  (papers[side] ||= keep(
    hinged(new THREE.MeshStandardMaterial({ vertexColors: true, map: grain(), metalness: 0, side }), true),
  ));
const depths = {}; // side -> its shadow
const depthOf = (side) => (depths[side] ||= keep(hinged(new THREE.MeshDepthMaterial())));

/** Paper whose colour, glow and roughness never change: shared by many pieces, so no piece can be animating it. */
const plain = (m) =>
  m.isMeshStandardMaterial && isShared(m) && !m.transparent && !m.flatShading && !m.vertexColors && m.map === grain();

/** The corners gathered for one mesh of the batch, in arrays that double as they fill. */
class Bucket {
  constructor(set, mat, isPaper, cast, coloured) {
    Object.assign(this, { set, mat, isPaper, cast, x0: Infinity, x1: -Infinity, n: 0, size: 768 });
    const n = this.size;
    this.p = new Float32Array(n * 3);
    this.nor = new Int8Array(n * 4);
    this.uv = new Float32Array(n * 2);
    this.h = new Float32Array(n);
    this.col = isPaper || coloured ? new Uint16Array(n * 4) : null;
    this.fin = isPaper ? new Uint8Array(n * 4) : null; // glow (halved) and roughness
  }
  /** Room for one more triangle. */
  room() {
    if (this.n + 3 <= this.size) return;
    this.size *= 2;
    for (const k of ["p", "nor", "uv", "h", "col", "fin"]) {
      const old = this[k];
      if (!old) continue;
      this[k] = new old.constructor(old.length * 2);
      this[k].set(old);
    }
  }
}

export function createBatch(root) {
  const nodes = []; // the hinges, by number
  const buckets = new Map();
  const chunks = []; // { m, x0, x1, set }
  const own = new Map(); // a material that isn't plain paper -> its hinged copy
  const local = new THREE.Matrix4(),
    inv = new THREE.Matrix4(),
    nm = new THREE.Matrix3();

  function hingeOf(node) {
    if (node.hinge === undefined) {
      node.hinge = nodes.length;
      nodes.push(node);
    }
    return node.hinge;
  }

  /** Pour one mesh into the buckets, hung on `node`. False if its material has to stay on a mesh of its own. */
  function pour(mesh, node, set, others) {
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    if (!mats.every((m) => plain(m) || others.has(m))) return false;
    const geo = mesh.geometry,
      ix = geo.index,
      pos = geo.attributes.position,
      nor = geo.attributes.normal,
      uv = geo.attributes.uv,
      vc = geo.attributes.color;
    if (!nor) return false;
    const h = hingeOf(node);
    inv.copy(node.matrixWorld).invert();
    local.multiplyMatrices(inv, mesh.matrixWorld);
    nm.getNormalMatrix(local);
    const n = ix ? ix.count : pos.count;
    const groups = mats.length > 1 ? geo.groups : [{ start: 0, count: n, materialIndex: 0 }];
    // (this runs over every corner of the page behind the page turn, so it reads and writes the bare arrays)
    const w = mesh.matrixWorld.elements,
      l = local.elements,
      m = nm.elements,
      pa = pos.array,
      na = nor.array,
      ua = uv?.array,
      ca = vc?.array,
      ia = ix?.array;
    const far = (v) => w[0] * pa[v * 3] + w[4] * pa[v * 3 + 1] + w[8] * pa[v * 3 + 2] + w[12]; // its x on the page
    for (const g of groups) {
      const mat = mats[g.materialIndex],
        isPaper = plain(mat);
      const kind = `${set}|${isPaper ? mat.side : mat.uuid}|${mesh.castShadow}|`;
      const glow = isPaper ? mat.emissiveIntensity * 127.5 : 0,
        c = mat.color,
        E = mat.emissive;
      let k = null,
        kAt = NaN;
      for (let i = g.start, end = Math.min(n, g.start + g.count); i < end; i += 3) {
        // the triangle goes to the chunk its middle stands on
        const x0 = far(ia ? ia[i] : i),
          x1 = far(ia ? ia[i + 1] : i + 1),
          x2 = far(ia ? ia[i + 2] : i + 2);
        const at = Math.floor((x0 + x1 + x2) / 3 / CHUNK);
        if (at !== kAt) {
          kAt = at;
          k = buckets.get(kind + at);
          if (!k) buckets.set(kind + at, (k = new Bucket(set, mat, isPaper, mesh.castShadow, !isPaper && !!vc)));
        }
        k.x0 = Math.min(k.x0, x0, x1, x2);
        k.x1 = Math.max(k.x1, x0, x1, x2);
        k.room();
        for (let j = i; j < i + 3; j++) {
          const v = ia ? ia[j] : j,
            o = k.n++,
            x = pa[v * 3],
            y = pa[v * 3 + 1],
            z = pa[v * 3 + 2];
          k.p[o * 3] = l[0] * x + l[4] * y + l[8] * z + l[12];
          k.p[o * 3 + 1] = l[1] * x + l[5] * y + l[9] * z + l[13];
          k.p[o * 3 + 2] = l[2] * x + l[6] * y + l[10] * z + l[14];
          const a = na[v * 3],
            b = na[v * 3 + 1],
            d = na[v * 3 + 2];
          const nx = m[0] * a + m[3] * b + m[6] * d,
            ny = m[1] * a + m[4] * b + m[7] * d,
            nz = m[2] * a + m[5] * b + m[8] * d;
          const len = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
          k.nor[o * 4] = nx * len;
          k.nor[o * 4 + 1] = ny * len;
          k.nor[o * 4 + 2] = nz * len;
          if (ua) {
            k.uv[o * 2] = ua[v * 2];
            k.uv[o * 2 + 1] = ua[v * 2 + 1];
          }
          k.h[o] = h;
          if (isPaper) {
            k.col[o * 4] = c.r * 65535;
            k.col[o * 4 + 1] = c.g * 65535;
            k.col[o * 4 + 2] = c.b * 65535;
            k.fin[o * 4] = Math.min(255, E.r * glow);
            k.fin[o * 4 + 1] = Math.min(255, E.g * glow);
            k.fin[o * 4 + 2] = Math.min(255, E.b * glow);
            k.fin[o * 4 + 3] = mat.roughness * 255;
          } else if (ca) {
            k.col[o * 4] = ca[v * 3] * 65535;
            k.col[o * 4 + 1] = ca[v * 3 + 1] * 65535;
            k.col[o * 4 + 2] = ca[v * 3 + 2] * 65535;
          }
          if (k.col) k.col[o * 4 + 3] = 65535;
        }
      }
    }
    return true;
  }

  /**
   * Take the paper under `top` into the batches. `hung`: `top` and everything in it marked with `hinge()` moves on its
   * own; what isn't marked hangs on the nearest marked piece above it, else on `node`.
   * `others`: materials besides plain paper that may be batched too (they get a batch of their own).
   */
  function take(top, node, { set = "page", others = new Set() } = {}) {
    top.updateWorldMatrix(true, true);
    const gone = [];
    const walk = (o, at) => {
      if (o.userData.hinged) at = o;
      if (o.isMesh && !o.isInstancedMesh && pour(o, at, set, others)) gone.push(o);
      for (const c of o.children) walk(c, at);
    };
    walk(top, node);
    for (const o of gone) {
      if (o.children.length || o.userData.hinged || o.userData.copied || !o.parent) o.layers.mask = UNSEEN;
      else {
        o.parent.remove(o);
        const g = o.geometry;
        if (!isShared(g) && !g.userData.cached && !g.userData.shared) g.dispose();
      }
    }
  }

  let data = null,
    tex = null;
  /** All pieces are in: build the batches' meshes. */
  function build() {
    const rows = Math.max(1, Math.ceil(nodes.length / ROW));
    data = new Float32Array(ROW * 3 * rows * 4);
    tex = new THREE.DataTexture(data, ROW * 3, rows, THREE.RGBAFormat, THREE.FloatType);
    tex.needsUpdate = true;
    hinges.value = tex;
    for (const k of buckets.values()) {
      const g = new THREE.BufferGeometry();
      const attr = (name, a, size, norm = false) =>
        g.setAttribute(name, new THREE.BufferAttribute(a.slice(0, k.n * size), size, norm));
      attr("position", k.p, 3);
      attr("normal", k.nor, 4, true);
      attr("uv", k.uv, 2);
      attr("aHinge", k.h, 1);
      if (k.col) attr("color", k.col, 4, true);
      if (k.fin) attr("aFinish", k.fin, 4, true);
      let mat;
      if (k.isPaper) mat = paperOf(k.mat.side);
      else if (!(mat = own.get(k.mat))) own.set(k.mat, (mat = hinged(k.mat.clone())));
      const m = new THREE.Mesh(g, mat);
      m.castShadow = k.cast;
      m.receiveShadow = true;
      m.customDepthMaterial = depthOf(k.mat.side);
      m.frustumCulled = false; // (its pieces move: it is shown and hidden by its place along the page, see cull)
      m.matrixAutoUpdate = false;
      root.add(m);
      chunks.push({ m, x0: k.x0, x1: k.x1, set: k.set });
    }
    buckets.clear();
  }

  /** Show the chunks that reach into x0..x1 of the page; those that throw no shadow only `less` nearer to its middle. */
  function cull(x0, x1, less = 0) {
    for (const c of chunks) {
      const d = c.m.castShadow ? 0 : less;
      c.m.visible = c.x1 > x0 + d && c.x0 < x1 - d;
    }
  }
  /** Throw away a set of pieces that is no longer needed. */
  function drop(set) {
    for (let i = chunks.length - 1; i >= 0; i--) {
      if (chunks[i].set !== set) continue;
      root.remove(chunks[i].m);
      chunks[i].m.geometry.dispose();
      chunks.splice(i, 1);
    }
  }

  /** The hinges' matrices, as this frame's walk through the scene left them, go to the graphics card. */
  function sync(frame) {
    if (!tex) return;
    let dirty = false;
    for (let i = 0; i < nodes.length; i++) {
      const o = nodes[i],
        shown = o.seenAt === frame,
        e = o.matrixWorld.elements;
      const at = Math.floor(i / ROW) * ROW * 12 + (i % ROW) * 12;
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 4; c++) {
          const v = shown ? Math.fround(e[c * 4 + r]) : 0;
          if (data[at + r * 4 + c] !== v) {
            data[at + r * 4 + c] = v;
            dirty = true;
          }
        }
    }
    if (dirty) tex.needsUpdate = true;
  }
  function dispose() {
    tex?.dispose();
    for (const m of own.values()) m.dispose();
    if (hinges.value === tex) hinges.value = null;
  }
  return { take, build, cull, drop, sync, dispose, chunks, nodes };
}
/** Mark a piece that moves on its own (its matrix, or its being shown, changes while the page is played). */
export function hinge(o) {
  o.userData.hinged = true;
  return o;
}

// ---------- glows ----------
const MAX_GLOWS = 160;
export function createGlows() {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3),
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const place = new THREE.InstancedBufferAttribute(new Float32Array(MAX_GLOWS * 3), 3),
    size = new THREE.InstancedBufferAttribute(new Float32Array(MAX_GLOWS * 3), 3), // width, height, in the mist or not
    color = new THREE.InstancedBufferAttribute(new Float32Array(MAX_GLOWS * 4), 4);
  for (const a of [place, size, color]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute("aPlace", place);
  g.setAttribute("aSize", size);
  g.setAttribute("aColor", color);
  g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), map: { value: glowTexture() } },
    fog: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aPlace; attribute vec3 aSize; attribute vec4 aColor;
      varying vec2 vAt; varying vec4 vColor; varying float vMist; varying float vDeep;
      void main() {
        vAt = position.xy + 0.5; vColor = aColor; vMist = aSize.z;
        vec4 mv = viewMatrix * vec4(aPlace, 1.0);
        mv.xy += position.xy * aSize.xy;
        vDeep = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec3 fogColor; uniform float fogDensity;
      varying vec2 vAt; varying vec4 vColor; varying float vMist; varying float vDeep;
      void main() {
        gl_FragColor = texture2D(map, vAt) * vColor;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, vMist * (1.0 - exp(-fogDensity * fogDensity * vDeep * vDeep)));
      }`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 1;
  let n = 0;
  return {
    mesh,
    begin: () => (n = 0),
    /** A glow in view this frame (a sprite made by paper.js glow()): drawn with the others, not by itself. */
    add(s) {
      const m = s.material;
      s.layers.mask = UNSEEN;
      if (m.opacity < 0.004 || n >= MAX_GLOWS) return;
      const e = s.matrixWorld.elements,
        c = m.color;
      place.setXYZ(n, e[12], e[13], e[14]);
      size.setXYZ(n, Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), m.fog ? 1 : 0);
      color.setXYZW(n, c.r, c.g, c.b, m.opacity);
      n++;
    },
    end() {
      g.instanceCount = n;
      mesh.visible = n > 0;
      if (!n) return;
      for (const [a, k] of [
        [place, 3],
        [size, 3],
        [color, 4],
      ]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * k);
        a.needsUpdate = true;
      }
    },
  };
}

// ---------- the walk through the scene ----------
let frame = 0;
/**
 * Bring every matrix that can be seen up to date (three.js does it for the hidden ones too, which on a long page is
 * most of them), gather the glows, and hand the hinges to the batch.
 */
export function walkScene(scene, glows, batch) {
  frame++;
  glows.begin();
  const walk = (o, force) => {
    if (!o.visible) return;
    if (o.matrixAutoUpdate) o.updateMatrix();
    if (o.matrixWorldNeedsUpdate || force) {
      if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
      else o.matrixWorld.copy(o.matrix);
      o.matrixWorldNeedsUpdate = false;
      force = true;
    }
    if (o.hinge !== undefined) o.seenAt = frame;
    if (o.isSprite && o.userData.glow) glows.add(o);
    const kids = o.children;
    for (let i = 0; i < kids.length; i++) walk(kids[i], force);
  };
  walk(scene, false);
  glows.end();
  batch?.sync(frame);
}
