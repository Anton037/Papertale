// Draws a scene. The idea of it: hardly anything is drawn by itself.
//
//   - Every piece of paper gets a slot in one texture: its matrix, its colour, its glow. The corners of all pieces lie
//     in two big buckets (the page's, poured by render/batch.js, and the puppets', filled here), and each names its
//     slot. So moving, hiding, tinting or lighting up a piece only changes numbers in that texture, and pieces that
//     lie next to each other in a bucket are drawn by one call.
//   - What needs a turn of its own is what is see-through (it must be drawn back to front) or has its own picture.
//   - Glows are squares in one instanced draw.
//   - The same glows, drawn much wider into a tiny picture of the page (the lamp map), are the light of every lamp, spark
//     and shot on the paper round it. However many there are, a pixel looks that picture up once.
//   - Covering and additive see-through things share one blend mode (premultiplied colour), so nothing is switched.
//
// Everything on the graphics card is made when it is first needed and made again after the browser has taken the
// context away (a phone does that to a game left in the background).
import { Bucket, GROUP, LOOK, PLACE, dye, groupOf, isGlossy, pour, repour, sheetOf } from "./bucket.js";
import { sheets } from "./materials.js";
import { Matrix4, RAD, toSRGB } from "./math.js";
import {
  PER_ROW,
  TEXELS,
  airFS,
  airVS,
  cloudFS,
  cloudVS,
  glowFS,
  glowVS,
  lampFS,
  lampVS,
  paperFS,
  paperVS,
  shadowFS,
  shadowVS,
} from "./shaders.js";

const GLOSS = 1,
  MAP = 2,
  BLEND = 4,
  MANY = 8;
const NAMES = { [GLOSS]: "GLOSS", [MAP]: "MAP", [BLEND]: "BLEND", [MANY]: "MANY" };
const ROW = PER_ROW * TEXELS * 4; // numbers in one row of the slot texture
const SHEETS = 4,
  SHEET_SIZE = 1024;
const MAX_GLOWS = 512,
  GLOW = 11; // numbers for each
const LAMP_W = 128,
  LAMP_H = 64;
// The card is still drawing the last frame or two while the next is made ready. What changes in every frame is therefore
// never written over: the slot texture has this many copies, used in turn, and buffers are given new memory. (Written
// over, a phone's driver waits for the card, or copies the whole thing first.)
const COPIES = 3;
// room kept free in the puppets' bucket, so that what is made in the middle of a page doesn't send all of it again
const SPARE = 6144;

export class Renderer {
  constructor(canvas, { antialias = false, powerPreference = "default" } = {}) {
    this.canvas = this.domElement = canvas;
    const gl = (this.gl = canvas.getContext("webgl2", {
      alpha: false,
      depth: true,
      stencil: false,
      antialias,
      powerPreference,
      preserveDrawingBuffer: false,
    }));
    if (!gl) throw new Error("This browser has no WebGL2");
    /** What the last frame took. */
    this.info = { calls: 0, triangles: 0, slots: 0, corners: 0 };
    this.age = 0; // goes up when the context is lost: everything made before is gone
    this.lost = false;
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.lost = true;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      this.lost = false;
      this.age++;
      this.start();
    });

    this.frame = 0;
    this.page = null; // the page's bucket and its hinges (render/batch.js)
    this.puppets = new Parts();
    this.slots = new Float32Array(ROW * 4);
    this.free = [];
    this.nextSlot = 0;
    this.turn = 1; // goes up with every sending of the slots...
    this.rowAt = new Float64Array(4).fill(1); // ...and this is when each of their rows was last changed
    this.known = new Set(); // everything that has slots
    this.stale = false; // the page changed: sort the puppets' bucket afresh
    this.glows = new Float32Array(MAX_GLOWS * GLOW);
    this.nGlows = 0;
    this.glowMap = null;
    this.uniforms = new Float32Array(116);
    this.sunView = new Matrix4();
    this.sunBox = new Matrix4();
    this.shade = new Matrix4();
    this.blended = [];
    this.nBlended = 0;
    this.solid = [];
    this.many = [];
    this.start();
  }

  // ---------- setting up ----------
  start() {
    const gl = this.gl;
    this.programs = new Map();
    this.sheetTex = this.shadowTex = this.glowVAO = this.lampTex = null;
    this.slotTexs = [];
    this.sheetVersions = [];
    this.lie = null;
    this.vao = this.program = this.writes = this.culls = undefined;
    this.parallel = gl.getExtension("KHR_parallel_shader_compile");
    this.aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    // (asked once: the answer has to be waited for)
    this.maxAniso = this.aniso ? gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1;
    this.fineLight = gl.getExtension("EXT_color_buffer_float"); // (the lamp map in half floats)
    this.ubo = gl.createBuffer();
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo);
    gl.bufferData(gl.UNIFORM_BUFFER, this.uniforms.byteLength, gl.DYNAMIC_DRAW);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    // every shader there is, so the browser can work on them side by side while the page is still being cut out
    for (const bits of [0, GLOSS, BLEND, GLOSS | BLEND, MAP, MAP | BLEND, MAP | GLOSS, MAP | GLOSS | BLEND, MANY])
      this.make(bits);
    for (const k of ["shadow", "air", "glow", "cloud", "lamp"]) this.make(k);
  }
  make(key) {
    const gl = this.gl;
    let src;
    if (key === "shadow") src = [shadowVS, shadowFS];
    else if (key === "air") src = [airVS, airFS];
    else if (key === "glow") src = [glowVS, glowFS];
    else if (key === "cloud") src = [cloudVS, cloudFS];
    else if (key === "lamp") src = [lampVS, lampFS];
    else {
      const d = Object.keys(NAMES)
        .filter((b) => key & b)
        .map((b) => `#define ${NAMES[b]}`)
        .join("\n");
      src = [paperVS(d), paperFS(d)];
    }
    const id = gl.createProgram();
    const shaders = src.map((s, i) => {
      const sh = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      gl.attachShader(id, sh);
      return sh;
    });
    gl.linkProgram(id);
    const p = { id, shaders, key, ready: false, lie: null, glowMap: null };
    this.programs.set(key, p);
    return p;
  }
  /** Use a shader. */
  use(key) {
    const gl = this.gl;
    const p = this.programs.get(key) || this.make(key);
    if (this.program === p) return p;
    if (!p.ready) {
      if (!gl.getProgramParameter(p.id, gl.LINK_STATUS) && !gl.isContextLost())
        throw new Error(
          `Shader ${key}: ${gl.getProgramInfoLog(p.id)} ${p.shaders.map((s) => gl.getShaderInfoLog(s)).join(" ")}`,
        );
      p.ready = true;
      for (const s of p.shaders) gl.deleteShader(s);
      gl.useProgram(p.id);
      const at = (n) => gl.getUniformLocation(p.id, n);
      gl.uniformBlockBinding(p.id, gl.getUniformBlockIndex(p.id, "Frame"), 0);
      gl.uniform1i(at("uSlots"), 0);
      gl.uniform1i(at("uSheets"), 1);
      gl.uniform1i(at("uShadow"), 2);
      gl.uniform1i(at("uMap"), 3);
      gl.uniform1i(at("uLamps"), 4);
      p.lie = at("uLie");
      if (p.lie) gl.uniform4f(p.lie, 1, 1, 0, 0);
      p.glowMap = at("uGlowMap");
    } else gl.useProgram(p.id);
    this.program = p;
    return p;
  }
  /** Resolves once every shader is ready (they are made in the background where the browser can). */
  async compile() {
    const gl = this.gl;
    const waiting = () =>
      !this.lost &&
      [...this.programs.values()].some(
        (p) => !p.ready && !gl.getProgramParameter(p.id, this.parallel.COMPLETION_STATUS_KHR),
      );
    if (this.parallel) while (waiting()) await new Promise((r) => setTimeout(r, 8));
    // each is used once now: the questions asked of a shader at its first use would hold up a frame of play
    if (!this.lost) for (const key of [...this.programs.keys()]) this.use(key);
  }
  setSize(w, h, ratio) {
    this.canvas.width = Math.floor(w * ratio);
    this.canvas.height = Math.floor(h * ratio);
  }

  // ---------- slots ----------
  takeSlot() {
    const s = this.free.pop() ?? this.nextSlot++;
    if ((s + 1) * TEXELS * 4 > this.slots.length) {
      const a = new Float32Array(this.slots.length * 2);
      a.set(this.slots);
      this.slots = a;
      for (const t of this.slotTexs) this.gl.deleteTexture(t.id);
      this.slotTexs = [];
      const rowAt = new Float64Array(a.length / ROW).fill(this.turn);
      rowAt.set(this.rowAt);
      this.rowAt = rowAt;
    }
    this.slots.fill(0, s * TEXELS * 4, (s + 1) * TEXELS * 4);
    this.touch(s);
    return s;
  }
  freeSlot(s) {
    this.free.push(s);
  }
  touch(slot) {
    this.rowAt[(slot / PER_ROW) | 0] = this.turn;
  }
  /** Where a slot's thing is. */
  setMatrix(slot, m) {
    const e = m.elements,
      d = this.slots,
      o = slot * TEXELS * 4;
    d[o] = e[0];
    d[o + 1] = e[4];
    d[o + 2] = e[8];
    d[o + 3] = e[12];
    d[o + 4] = e[1];
    d[o + 5] = e[5];
    d[o + 6] = e[9];
    d[o + 7] = e[13];
    d[o + 8] = e[2];
    d[o + 9] = e[6];
    d[o + 10] = e[10];
    d[o + 11] = e[14];
    this.touch(slot);
  }
  /** Fold a slot's thing to nothing. */
  hideSlot(slot) {
    const o = slot * TEXELS * 4;
    this.slots.fill(0, o, o + 12);
    this.touch(slot);
  }
  setLook(slot, r, g, b, a, er, eg, eb, adds) {
    const d = this.slots,
      o = slot * TEXELS * 4 + 12;
    d[o] = r;
    d[o + 1] = g;
    d[o + 2] = b;
    d[o + 3] = a;
    d[o + 4] = er;
    d[o + 5] = eg;
    d[o + 6] = eb;
    d[o + 7] = adds;
    this.touch(slot);
  }
  sendSlots() {
    const gl = this.gl,
      rows = this.slots.length / ROW;
    gl.activeTexture(gl.TEXTURE0);
    const at = this.frame % COPIES;
    let t = this.slotTexs[at];
    if (!t) {
      t = this.slotTexs[at] = { id: gl.createTexture(), turn: 0 };
      gl.bindTexture(gl.TEXTURE_2D, t.id);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, PER_ROW * TEXELS, rows);
    } else gl.bindTexture(gl.TEXTURE_2D, t.id);
    // (what changed since this copy was last sent)
    const { rowAt } = this,
      since = t.turn;
    t.turn = ++this.turn;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    for (let r = 0; r < rows; r++) {
      if (rowAt[r] < since) continue;
      let end = r + 1;
      // (one untouched row between two touched ones goes along: one call instead of two)
      while (end < rows && (rowAt[end] >= since || (end + 1 < rows && rowAt[end + 1] >= since))) end++;
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, r, PER_ROW * TEXELS, end - r, gl.RGBA, gl.FLOAT, this.slots, r * ROW);
      r = end;
    }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  }

  // ---------- pictures ----------
  /** The texture of a picture, sent (again) if it is new or was drawn on. */
  picture(tex) {
    const gl = this.gl,
      s = tex.source;
    let g = s.gpu;
    if (!g || g.age !== this.age) {
      const id = gl.createTexture();
      g = s.gpu = { id, age: this.age, version: 0, free: () => g.age === this.age && gl.deleteTexture(id) };
    }
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, g.id);
    if (g.version === s.version) return;
    g.version = s.version;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, s.image);
    gl.generateMipmap(gl.TEXTURE_2D);
    const w = s.wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.sharpen(gl.TEXTURE_2D, s.anisotropy);
  }
  sharpen(target, k) {
    const gl = this.gl,
      x = this.aniso;
    if (x && k > 1) gl.texParameterf(target, x.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(k, this.maxAniso));
  }
  /** The sheets all paper is cut from (0 is plain white) lie in one texture, so any mix of them is one draw. */
  sendSheets() {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE1);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    let sent = false;
    if (!this.sheetTex) {
      this.sheetTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.sheetTex);
      const levels = Math.log2(SHEET_SIZE) + 1;
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, gl.SRGB8_ALPHA8, SHEET_SIZE, SHEET_SIZE, SHEETS);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      this.sharpen(gl.TEXTURE_2D_ARRAY, 4);
      const white = new Uint8Array(SHEET_SIZE * SHEET_SIZE * 4).fill(255);
      for (let i = 0; i < SHEETS; i++) this.sendSheet(i, white);
      sent = true;
    }
    sheets.forEach((s, i) => {
      if (this.sheetVersions[i] === s.source.version) return;
      this.sheetVersions[i] = s.source.version;
      // redrawn at the sheets' size (tiled past its edges, so it still repeats without a seam) and upside down, as
      // pictures lie on a graphics card
      const c = document.createElement("canvas"),
        N = (c.width = c.height = SHEET_SIZE),
        g = c.getContext("2d");
      g.translate(0, N);
      g.scale(1, -1);
      for (const x of [-N, 0, N]) for (const y of [-N, 0, N]) g.drawImage(s.image, x, y, N, N);
      this.sendSheet(i, c);
      sent = true;
    });
    if (sent) gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  }
  sendSheet(i, data) {
    const gl = this.gl,
      N = SHEET_SIZE;
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, N, N, 1, gl.RGBA, gl.UNSIGNED_BYTE, data);
  }

  // ---------- buckets on the graphics card ----------
  /** Bind a bucket's corners, sending what is new. */
  bind(b, own = false) {
    const gl = this.gl;
    let g = b.gpu;
    if (!g || g.age !== this.age) {
      g = b.gpu = {
        age: this.age,
        vao: gl.createVertexArray(),
        place: gl.createBuffer(),
        look: gl.createBuffer(),
        ix: gl.createBuffer(),
        size: 0,
        ixSize: 0,
        n: 0,
        ni: 0,
        turn: 0,
      };
      this.bindVAO(g.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.place);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, PLACE, 0);
      if (!own) {
        gl.enableVertexAttribArray(1);
        gl.vertexAttribIPointer(1, 1, gl.UNSIGNED_INT, PLACE, 12);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, g.look);
      for (let i = 2; i < 6; i++) gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(2, 4, gl.BYTE, true, LOOK, 0);
      gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, LOOK, 4);
      gl.vertexAttribPointer(4, 2, gl.FLOAT, false, LOOK, 8);
      gl.vertexAttribPointer(5, 4, gl.UNSIGNED_SHORT, true, LOOK, 16);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ix);
    } else this.bindVAO(g.vao);
    if (g.size !== b.size || g.ixSize !== b.ix.length) {
      gl.bindBuffer(gl.ARRAY_BUFFER, g.place);
      gl.bufferData(gl.ARRAY_BUFFER, b.f32, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.look);
      gl.bufferData(gl.ARRAY_BUFFER, b.u8, gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.ix, gl.STATIC_DRAW);
      g.size = b.size;
      g.ixSize = b.ix.length;
    } else if (g.n < b.n || g.ni < b.ni) {
      gl.bindBuffer(gl.ARRAY_BUFFER, g.place);
      gl.bufferSubData(gl.ARRAY_BUFFER, g.n * PLACE, b.f32, g.n * 4, (b.n - g.n) * 4);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.look);
      gl.bufferSubData(gl.ARRAY_BUFFER, g.n * LOOK, b.u8, g.n * LOOK, (b.n - g.n) * LOOK);
      gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, g.ni * 4, b.ix, g.ni, b.ni - g.ni);
    }
    g.n = b.n;
    g.ni = b.ni;
  }
  /** The places or the colours of a small bucket's corners were written again. */
  resend(b, place, look) {
    const gl = this.gl,
      g = b.gpu;
    if (!g || g.age !== this.age || g.n < b.n) return; // (not sent yet)
    if (place) {
      gl.bindBuffer(gl.ARRAY_BUFFER, g.place);
      gl.bufferData(gl.ARRAY_BUFFER, b.f32, gl.DYNAMIC_DRAW);
    }
    if (look) {
      gl.bindBuffer(gl.ARRAY_BUFFER, g.look);
      gl.bufferData(gl.ARRAY_BUFFER, b.u8, gl.DYNAMIC_DRAW);
    }
  }
  bindVAO(v) {
    if (this.vao === v) return;
    this.vao = v;
    this.gl.bindVertexArray(v);
  }
  freeBucket(b) {
    const g = b.gpu,
      gl = this.gl;
    b.gpu = null;
    if (!g || g.age !== this.age) return;
    if (this.vao === g.vao) this.bindVAO(null);
    gl.deleteVertexArray(g.vao);
    gl.deleteBuffer(g.place);
    gl.deleteBuffer(g.look);
    gl.deleteBuffer(g.ix);
  }
  draw(start, count, copies = 0) {
    const gl = this.gl;
    if (copies) gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, start * 4, copies);
    else gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, start * 4);
    this.info.calls++;
    this.info.triangles += (count / 3) * (copies || 1);
  }

  // ---------- the page ----------
  /** Show a page's bucket: { bucket, parts: [{ start, count, group, cast, shown, shades }], nodes: its hinges }. */
  setPage(page) {
    if (this.page && this.page !== page) this.freeBucket(this.page.bucket);
    this.page = page;
    this.stale = true;
  }

  // ---------- what is kept about each mesh ----------
  know(o) {
    if (o.drawn) this.forget(o);
    const mats = Array.isArray(o.material) ? o.material : [o.material],
      geo = o.geometry,
      ix = geo.index,
      n = ix ? ix.length : geo.attributes.position.count;
    const groups = mats.length > 1 ? geo.groups : [{ start: 0, count: n, materialIndex: 0 }];
    const d = {
      geo,
      mat: o.material,
      cast: o.castShadow,
      shaded: o.receiveShadow,
      version: -1,
      x: 0,
      y: 0,
      z: 0,
      r: 0,
      mirrored: false,
      parts: [],
    };
    for (let i = 0; i < groups.length; i++) {
      const g = groups[i],
        mat = mats[g.materialIndex];
      let { start, count } = g;
      // (neighbouring groups of one material are one part)
      while (groups[i + 1] && mats[groups[i + 1].materialIndex] === mat && groups[i + 1].start === start + count)
        count += groups[++i].count;
      const part = { o, mat, slot: this.takeSlot(), look: [], piece: null, pack: null, z: 0, order: 0 };
      part.look.length = 8;
      part.look.fill(NaN);
      if (o.isInstancedMesh || mat.transparent || sheetOf(mat) < 0 || mat.depthWrite === false)
        part.pack = this.packOf(geo, start, count, mat, o.receiveShadow, mats.length > 1);
      else part.piece = this.puppets.add(geo, start, count, mat, part.slot, o);
      d.parts.push(part);
    }
    o.drawn = d;
    this.known.add(o);
    return d;
  }
  forget(o) {
    for (const p of o.drawn.parts) {
      this.freeSlot(p.slot);
      if (p.piece) p.piece.dead = true;
      if (p.copies && p.copiesAge === this.age) this.gl.deleteBuffer(p.copies);
    }
    o.drawn = null;
    this.known.delete(o);
  }
  /** A geometry in a small bucket of its own, for what is drawn by itself. Meshes that look alike share it. */
  packOf(geo, start, count, mat, shaded, split) {
    const key = [
      start,
      count,
      mat.isLit,
      mat.side,
      mat.fog,
      mat.roughness,
      mat.vertexColors,
      mat.painted,
      shaded,
      sheetOf(mat),
    ].join();
    geo.packs ||= new Map();
    let p = geo.packs.get(key);
    if (p) return p;
    const bucket = new Bucket(Math.min(count, geo.attributes.position.count), count);
    const { position, color } = geo.attributes,
      dyed = mat.vertexColors && color;
    let from = null; // which of the geometry's corners each poured one was
    p = {
      bucket,
      placed: 0,
      tinted: 0,
      fill: () => {
        const moved = p.placed !== position.version,
          tinted = !!dyed && p.tinted !== color.version;
        p.placed = position.version;
        p.tinted = color ? color.version : 0;
        // Ink that flows has new corners in every frame, but always as many, in the same triangles: only their places
        // and colours are written again. (In the light a corner's normal goes with its place: that is poured afresh.)
        if (from && !mat.isLit) {
          repour(bucket, from, moved ? position.array : null, tinted ? color.array : null, color?.itemSize);
          this.resend(bucket, moved, tinted);
          return;
        }
        bucket.n = bucket.ni = 0;
        pour(bucket, geo, start, count, mat, 0, { shaded, from: (from = []) });
        if (bucket.gpu) bucket.gpu.n = bucket.gpu.ni = 0; // (sent again)
      },
      free: () => this.freeBucket(bucket),
    };
    p.fill();
    geo.packs.set(key, p);
    return p;
  }
  /** Things left the scene with the last page: let go of them, and pour what stays into a tidy bucket, by group. */
  sweep(scene) {
    this.stale = false;
    for (const o of [...this.known]) this.forget(o);
    this.freeBucket(this.puppets.bucket);
    this.puppets = new Parts();
    const all = [];
    scene.traverse((o) => o.isMesh && !o.unseen && all.push(o));
    const rank = (o) => {
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      return groupOf(m) * 2 + (o.castShadow ? 0 : 1);
    };
    const ranks = new Map(all.map((o) => [o, rank(o)]));
    all.sort((a, b) => ranks.get(a) - ranks.get(b));
    for (const o of all) this.know(o);
    this.puppets.bucket.room(SPARE, SPARE * 2);
  }

  // ---------- one frame ----------
  render(scene, camera) {
    if (this.lost) return;
    if (this.stale) this.sweep(scene);
    const { info } = this;
    info.calls = info.triangles = 0;
    this.frame++;
    this.nBlended = this.nGlows = 0;
    this.solid.length = this.many.length = 0;
    this.look(scene, camera);
    this.camera = camera;
    this.gather(scene);
    if (this.page)
      for (const o of this.page.nodes)
        if (o.seenAt !== this.frame && o.hingeVersion !== -1) {
          o.hingeVersion = -1;
          this.hideSlot(o.hinge);
        }
    this.recolour();
    this.paint(scene);
    info.slots = this.nextSlot - this.free.length;
    info.corners = this.puppets.bucket.n + (this.page?.bucket.n || 0);
  }

  /** The numbers every shader shares. */
  look(scene, camera) {
    const u = this.uniforms,
      { sun, hemi, fog, air } = scene,
      S = sun.shadow;
    const put = (at, a, b, c, d) => {
      u[at] = a;
      u[at + 1] = b;
      u[at + 2] = c;
      u[at + 3] = d;
    };
    u.set(camera.viewProjection.elements, 0);
    // the sun's view, moved in whole steps of its shadow map so the shadows' edges don't crawl as the camera moves
    const p = sun.position,
      t = sun.target;
    this.sunView.lookAt(p, t.x, t.y, t.z);
    const v = this.sunView.elements,
      sx = S.width / S.size,
      sy = S.height / S.size;
    const ox = v[0] * t.x + v[4] * t.y + v[8] * t.z,
      oy = v[1] * t.x + v[5] * t.y + v[9] * t.z;
    v[12] = -Math.round(ox / sx) * sx;
    v[13] = -Math.round(oy / sy) * sy;
    this.sunBox.orthographic(-S.width / 2, S.width / 2, -S.height / 2, S.height / 2, S.near, S.far);
    this.shade.multiplyMatrices(this.sunBox, this.sunView);
    const e = this.shade.elements;
    for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) e[c * 4 + r] = e[c * 4 + r] * 0.5 + (c === 3 ? 0.5 : 0);
    u.set(e, 16);
    const eye = camera.position,
      w = camera.view.elements;
    put(32, eye.x, eye.y, eye.z, scene.exposure);
    put(36, -w[2], -w[6], -w[10], -w[14]);
    const dx = p.x - t.x,
      dy = p.y - t.y,
      dz = p.z - t.z,
      l = 1 / (Math.hypot(dx, dy, dz) || 1);
    put(40, dx * l, dy * l, dz * l, sun.castShadow ? 1 : 0);
    const light = (at, c, k, last) => put(at, c.r * k, c.g * k, c.b * k, last);
    light(44, sun.color, sun.intensity, S.normalBias);
    light(48, hemi.color, hemi.intensity, S.radius / S.size);
    light(52, hemi.groundColor, hemi.intensity, S.bias);
    put(56, toSRGB(fog.color.r), toSRGB(fog.color.g), toSRGB(fog.color.b), fog.density);
    light(60, air.light, 1, 0);
    light(64, air.mist, 1, 0);
    put(68, w[0], w[4], w[8], 0);
    put(72, w[1], w[5], w[9], 0);
    // for leaving out what is out of view: how far a ball may be off the middle, by its depth
    this.tanY = Math.tan((camera.fov * RAD) / 2);
    this.tanX = this.tanY * camera.aspect;
    this.secY = Math.hypot(1, this.tanY);
    this.secX = Math.hypot(1, this.tanX);
    // the lamp map lies over the page where the camera looks at it, with some to spare on every side
    const L = scene.lamps,
      deep = Math.abs(eye.z) * 1.3;
    put(76, t.x, t.y, 0.5 / (deep * this.tanX), 0.5 / (deep * this.tanY));
    put(80, L.strength, L.clouds, L.drift, 0);
    const a = scene.wash;
    put(84, Math.max(1, a.soft), a.n + Math.min(0.49, a.blank * 0.5), scene.noir.turned, a.n ? a.k : 0);
    put(88, toSRGB(a.tint.r), toSRGB(a.tint.g), toSRGB(a.tint.b), scene.noir.k);
    this.uniforms.set(a.spills, 92);
  }

  /** Walk through everything visible: bring its matrices and slots up to date and note what there is to draw. */
  gather(o) {
    if (!o.visible) return;
    o.updateMatrix();
    if (o.hinge !== undefined) {
      o.seenAt = this.frame;
      if (o.hingeVersion !== o.version) {
        o.hingeVersion = o.version;
        this.setMatrix(o.hinge, o.matrixWorld);
      }
    }
    if (o.isMesh) {
      if (!o.unseen) this.gatherMesh(o);
    } else if (o.isSprite) this.gatherSprite(o);
    else if (o.isPoints) this.gatherPoints(o);
    const kids = o.children;
    for (let i = 0; i < kids.length; i++) this.gather(kids[i]);
  }
  gatherMesh(o) {
    let d = o.drawn;
    if (!d || d.geo !== o.geometry || d.mat !== o.material || d.cast !== o.castShadow) d = this.know(o);
    if (o.isInstancedMesh) {
      if (!o.count) return;
      this.setLookOf(d.parts[0]);
      this.many.push(d.parts[0]);
      return;
    }
    const moved = d.version !== o.version;
    if (moved) {
      d.version = o.version;
      const e = o.matrixWorld.elements,
        b = d.geo.bounds();
      d.x = e[0] * b.x + e[4] * b.y + e[8] * b.z + e[12];
      d.y = e[1] * b.x + e[5] * b.y + e[9] * b.z + e[13];
      d.z = e[2] * b.x + e[6] * b.y + e[10] * b.z + e[14];
      d.r =
        b.r *
        Math.sqrt(
          Math.max(
            e[0] * e[0] + e[1] * e[1] + e[2] * e[2],
            e[4] * e[4] + e[5] * e[5] + e[6] * e[6],
            e[8] * e[8] + e[9] * e[9] + e[10] * e[10],
          ),
        );
      d.mirrored = o.matrixWorld.determinant() < 0;
      for (const p of d.parts) this.setMatrix(p.slot, o.matrixWorld);
    }
    const seen = o.everywhere || this.inView(d),
      shades = d.cast && (o.everywhere || this.inSun(d));
    if (!seen && !shades) return;
    for (const p of d.parts) {
      const m = p.mat;
      if (m.transparent && m.opacity < 0.004) continue;
      this.setLookOf(p);
      if (p.piece) {
        p.piece.mirrored = d.mirrored;
        if (seen) p.piece.seen = this.frame;
        if (shades) p.piece.shades = this.frame;
        continue;
      }
      p.seen = seen;
      p.shades = shades;
      p.order = o.renderOrder;
      if (!m.transparent) {
        this.solid.push(p);
        continue;
      }
      const u = this.uniforms,
        e = o.matrixWorld.elements;
      p.z = u[36] * e[12] + u[37] * e[13] + u[38] * e[14] + u[39];
      this.blended[this.nBlended++] = p;
    }
  }
  /** Is a ball in the camera's view? */
  inView(d) {
    const u = this.uniforms,
      x = d.x - u[32],
      y = d.y - u[33],
      z = d.z - u[34];
    const deep = u[36] * x + u[37] * y + u[38] * z;
    return (
      deep > -d.r &&
      Math.abs(u[68] * x + u[69] * y + u[70] * z) < deep * this.tanX + d.r * this.secX &&
      Math.abs(u[72] * x + u[73] * y + u[74] * z) < deep * this.tanY + d.r * this.secY
    );
  }
  /** Is it in the box the sun's shadows cover? */
  inSun(d) {
    const e = this.shade.elements,
      { x, y, z, r } = d;
    const u = e[0] * x + e[4] * y + e[8] * z + e[12],
      v = e[1] * x + e[5] * y + e[9] * z + e[13];
    // (the box is 52 x 32: a ball's radius in it, with some to spare)
    return Math.abs(u - 0.5) < 0.5 + r / 30 && Math.abs(v - 0.5) < 0.5 + r / 30;
  }
  setLookOf(p) {
    const m = p.mat,
      k = p.look;
    if (m.isAir) {
      if (k[0] === m.haze) return;
      k[0] = m.haze;
      this.setLook(p.slot, m.haze, m.y0, m.y1, 1, 0, 0, 0, 0);
      return;
    }
    const c = m.color,
      dim = m.isLit ? 1 - m.metalness : 1,
      E = m.isLit ? m.emissiveIntensity : 0,
      er = E ? m.emissive.r * E : 0,
      eg = E ? m.emissive.g * E : 0,
      eb = E ? m.emissive.b * E : 0,
      adds = m.additive ? 1 : 0;
    if (
      k[0] === c.r &&
      k[1] === c.g &&
      k[2] === c.b &&
      k[3] === m.opacity &&
      k[4] === er &&
      k[5] === eg &&
      k[6] === eb &&
      k[7] === adds
    )
      return;
    k[0] = c.r;
    k[1] = c.g;
    k[2] = c.b;
    k[3] = m.opacity;
    k[4] = er;
    k[5] = eg;
    k[6] = eb;
    k[7] = adds;
    this.setLook(p.slot, c.r * dim, c.g * dim, c.b * dim, m.opacity, er, eg, eb, adds);
  }
  glow(x, y, z, w, h, m) {
    if (this.nGlows >= MAX_GLOWS) return;
    const a = this.glows,
      o = this.nGlows++ * GLOW;
    a[o] = x;
    a[o + 1] = y;
    a[o + 2] = z;
    a[o + 3] = (m.fog ? 1 : 0) + (m.additive ? 0 : 2);
    a[o + 4] = w;
    a[o + 5] = h;
    a[o + 6] = m.color.r;
    a[o + 7] = m.color.g;
    a[o + 8] = m.color.b;
    a[o + 9] = m.opacity;
    a[o + 10] = m.additive ? m.reach : 0;
    this.glowMap = m.map;
  }
  gatherSprite(o) {
    if (o.material.opacity < 0.004) return;
    const e = o.matrixWorld.elements;
    this.glow(
      e[12],
      e[13],
      e[14],
      Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]),
      Math.sqrt(e[4] * e[4] + e[5] * e[5] + e[6] * e[6]),
      o.material,
    );
  }
  gatherPoints(o) {
    const e = o.matrixWorld.elements,
      m = o.material,
      p = o.geometry.attributes.position;
    if (m.opacity < 0.004) return;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      this.glow(
        e[0] * x + e[4] * y + e[8] * z + e[12],
        e[1] * x + e[5] * y + e[9] * z + e[13],
        e[2] * x + e[6] * y + e[10] * z + e[14],
        m.size,
        m.size,
        m,
      );
    }
  }
  /** Corners whose colours were changed (a Guardian's ink draining out, a window lighting up). */
  recolour() {
    const gl = this.gl;
    for (const p of this.puppets.pieces) {
      if (!p.from || p.seen !== this.frame || p.version === p.color.version) continue;
      p.version = p.color.version;
      const b = this.puppets.bucket;
      const { array, itemSize } = p.color;
      for (let i = 0; i < p.from.length; i++) dye(b, p.corner + i, array, p.from[i] * itemSize, itemSize);
      const g = b.gpu;
      if (!g || g.age !== this.age || p.corner >= g.n) continue; // (not sent yet)
      this.bindVAO(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.look);
      gl.bufferSubData(gl.ARRAY_BUFFER, p.corner * LOOK, b.u8, p.corner * LOOK, p.from.length * LOOK);
    }
  }

  // ---------- drawing ----------
  paint(scene) {
    const gl = this.gl,
      sun = scene.sun;
    gl.bufferData(gl.UNIFORM_BUFFER, this.uniforms, gl.DYNAMIC_DRAW);
    this.sendSlots();
    this.sendSheets();
    this.sendMany();
    this.sendGlows();
    this.lamps();
    this.shadows(sun);

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const u = this.uniforms;
    gl.clearColor(u[56], u[57], u[58], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // solid things, roughly near to far, so what is hidden is not drawn: puppets, page, hills, sky
    const { puppets, page, frame } = this;
    const seen = (p) => p.seen === frame,
      shown = (p) => p.shown;
    this.use(0);
    for (const g of [GROUP.front, GROUP.double]) {
      this.runs(puppets, g, seen);
      if (page) this.runs(page, g, shown);
    }
    for (const p of this.many) this.drawMany(p);
    if (page?.has[GROUP.gloss] || puppets.has[GROUP.gloss]) {
      this.use(GLOSS);
      this.runs(puppets, GROUP.gloss, seen);
      if (page) this.runs(page, GROUP.gloss, shown);
    }
    if (puppets.has[GROUP.air]) {
      this.use("air");
      this.runs(puppets, GROUP.air, seen);
    }
    this.solid.sort((a, b) => a.order - b.order);
    for (const p of this.solid) if (p.seen) this.drawOne(p, 0);

    // then what is see-through, far to near
    gl.enable(gl.BLEND);
    if (page?.has[GROUP.clear]) {
      this.use(GLOSS | BLEND); // (blocks of ice)
      this.depthMask(true);
      this.runs(page, GROUP.clear, shown);
    }
    const list = this.blended;
    list.length = this.nBlended;
    list.sort((a, b) => a.order - b.order || b.z - a.z);
    let glows = this.nGlows > 0;
    for (const p of list) {
      if (glows && p.order > 1) {
        this.drawGlows();
        glows = false;
      }
      if (p.seen) this.drawOne(p, BLEND);
    }
    if (glows) this.drawGlows();
    this.depthMask(true);
    gl.disable(gl.BLEND);
    this.culling(true);
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, DEPTH_ONLY);
  }
  depthMask(on) {
    if (this.writes === on) return;
    this.writes = on;
    this.gl.depthMask(on);
  }
  culling(on) {
    if (this.culls === on) return;
    this.culls = on;
    if (on) this.gl.enable(this.gl.CULL_FACE);
    else this.gl.disable(this.gl.CULL_FACE);
  }
  /** Draw the pieces of a group that pass `test`: pieces lying next to each other in one go. */
  runs(set, group, test) {
    if (!set.has[group] || !set.bucket.ni) return;
    const gl = this.gl,
      oneSided = group === GROUP.front || group === GROUP.clear;
    this.culling(oneSided);
    this.bind(set.bucket);
    let mirrored = false;
    for (const flip of oneSided ? [false, true] : [null]) {
      let start = 0,
        end = -1;
      const pieces = set.pieces;
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        if (p.group !== group || p.dead || (flip !== null && !!p.mirrored !== flip) || !test(p)) continue;
        if (flip && !mirrored) {
          mirrored = true;
          gl.frontFace(gl.CW);
        }
        if (p.start !== end) {
          if (end > start) this.draw(start, end - start);
          start = p.start;
        }
        end = p.start + p.count;
      }
      if (end > start) this.draw(start, end - start);
    }
    if (mirrored) gl.frontFace(gl.CCW);
  }
  /** One part by itself. */
  drawOne(p, blend, shadow = false) {
    const gl = this.gl,
      m = p.mat,
      own = sheetOf(m) < 0,
      pack = p.pack;
    const { position, color } = p.o.geometry.attributes;
    if (pack.placed !== position.version || (color && pack.tinted !== color.version)) pack.fill();
    if (!shadow) {
      const prog = this.use((own ? MAP : 0) | (isGlossy(m) ? GLOSS : 0) | blend);
      if (own) {
        this.picture(m.map);
        const { repeat: r, offset: o } = m.map;
        gl.uniform4f(prog.lie, r.x, r.y, o.x, o.y);
        gl.uniform1f(prog.glowMap, m.emissiveMap ? 1 : 0);
      }
      this.depthMask(m.depthWrite);
      if (m.onGround) {
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(-2, -4);
      }
    }
    this.culling(m.side === 0);
    const mirrored = p.o.drawn.mirrored && m.side === 0;
    if (mirrored) gl.frontFace(gl.CW);
    this.bind(pack.bucket, true);
    gl.vertexAttribI4ui(1, p.slot, 0, 0, 0);
    this.draw(0, pack.bucket.ni);
    if (mirrored) gl.frontFace(gl.CCW);
    if (m.onGround && !shadow) gl.disable(gl.POLYGON_OFFSET_FILL);
  }
  /** Send the matrices and colours of the instanced things. */
  sendMany() {
    const gl = this.gl;
    for (const p of this.many) {
      const o = p.o,
        fresh = !p.copies || p.copiesAge !== this.age;
      if (fresh) {
        p.copies = gl.createBuffer();
        p.copiesAge = this.age;
        this.bind(p.pack.bucket, true);
        gl.bindBuffer(gl.ARRAY_BUFFER, p.copies);
        for (let i = 0; i < 4; i++) {
          gl.enableVertexAttribArray(6 + i);
          gl.vertexAttribPointer(6 + i, 4, gl.FLOAT, false, 64, i * 16);
          gl.vertexAttribDivisor(6 + i, 1);
        }
      } else gl.bindBuffer(gl.ARRAY_BUFFER, p.copies);
      gl.bufferData(gl.ARRAY_BUFFER, o.data, gl.DYNAMIC_DRAW, 0, o.count * 16);
    }
  }
  drawMany(p) {
    this.use(MANY);
    this.culling(p.mat.side === 0);
    this.bind(p.pack.bucket, true);
    this.gl.vertexAttribI4ui(1, p.slot, 0, 0, 0);
    this.draw(0, p.pack.bucket.ni, p.o.count);
  }
  sendGlows() {
    const gl = this.gl;
    if (!this.glowVAO) {
      this.glowVAO = gl.createVertexArray();
      this.glowBuffer = gl.createBuffer();
      this.bindVAO(this.glowVAO);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.glowBuffer);
      [4, 2, 4, 1].forEach((n, i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, GLOW * 4, [0, 16, 24, 40][i]);
        gl.vertexAttribDivisor(i, 1);
      });
    } else {
      this.bindVAO(this.glowVAO);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.glowBuffer);
    }
    // (never empty: the lamp map's ground is drawn with these bound)
    gl.bufferData(gl.ARRAY_BUFFER, this.glows, gl.DYNAMIC_DRAW, 0, Math.max(1, this.nGlows) * GLOW);
  }
  drawGlows() {
    const gl = this.gl;
    this.use("glow");
    this.picture(this.glowMap);
    this.bindVAO(this.glowVAO);
    this.culling(false);
    this.depthMask(false);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.nGlows);
    this.info.calls++;
    this.info.triangles += this.nGlows * 2;
  }

  /** The lamp map: the shade of clouds, and the light of every glow on the page. */
  lamps() {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE4);
    if (!this.lampTex) {
      this.lampTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.lampTex);
      // (in ten bits the faint rim of a light falls in steps, seen in the dark as a purple ring)
      gl.texStorage2D(gl.TEXTURE_2D, 1, this.fineLight ? gl.RGBA16F : gl.RGB10_A2, LAMP_W, LAMP_H);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      this.lampTo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.lampTo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.lampTex, 0);
    } else gl.bindFramebuffer(gl.FRAMEBUFFER, this.lampTo);
    gl.bindTexture(gl.TEXTURE_2D, null); // (it can't be looked at while it is drawn)
    gl.viewport(0, 0, LAMP_W, LAMP_H);
    gl.clear(gl.COLOR_BUFFER_BIT); // (a phone then needn't fetch what was there)
    this.culling(false);
    this.bindVAO(this.glowVAO);
    this.use("cloud");
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.info.calls++;
    if (this.nGlows) {
      gl.enable(gl.BLEND);
      this.use("lamp");
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.nGlows);
      gl.disable(gl.BLEND);
      this.info.calls++;
    }
    gl.bindTexture(gl.TEXTURE_2D, this.lampTex);
  }

  /** The page as the sun sees it: how far away the first thing in each direction is. */
  shadows(sun) {
    const gl = this.gl,
      size = sun.shadow.size;
    if (this.shadowTex && this.shadowSize !== size) {
      gl.deleteTexture(this.shadowTex);
      gl.deleteFramebuffer(this.shadowTo);
      this.shadowTex = null;
    }
    gl.activeTexture(gl.TEXTURE2);
    if (!this.shadowTex) {
      this.shadowSize = size;
      this.shadowTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
      for (const [k, v] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
        [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
      ])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      this.shadowTo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowTo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadowTex, 0);
      gl.drawBuffers([gl.NONE]);
      gl.readBuffer(gl.NONE);
    } else if (sun.castShadow) gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowTo);
    if (sun.castShadow) {
      const { puppets, page, frame } = this;
      gl.bindTexture(gl.TEXTURE_2D, null); // (it can't be looked at while it is drawn)
      gl.viewport(0, 0, size, size);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      this.use("shadow");
      const shades = (p) => p.shades === frame,
        casts = (p) => p.shades;
      // the backs of closed pieces throw the shadow, so their fronts never shade themselves
      gl.cullFace(gl.FRONT);
      for (const g of [GROUP.front, GROUP.double, GROUP.gloss, GROUP.clear]) {
        if (page) this.runs(page, g, casts);
        this.runs(puppets, g, shades);
      }
      for (const p of this.solid) if (p.shades) this.drawOne(p, 0, true);
      for (let i = 0; i < this.nBlended; i++) if (this.blended[i].shades) this.drawOne(this.blended[i], 0, true);
      gl.cullFace(gl.BACK);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
}
const DEPTH_ONLY = [0x1801]; // gl.DEPTH

/** A bucket and the pieces in it. */
export class Parts {
  constructor() {
    this.bucket = new Bucket(4096, 8192);
    this.pieces = [];
    this.has = []; // which groups there are
  }
  add(geo, start, count, mat, slot, o) {
    const b = this.bucket,
      color = mat.vertexColors ? geo.attributes.color : null,
      from = color ? [] : null;
    const p = {
      start: b.ni,
      count: 0,
      corner: b.n,
      group: groupOf(mat),
      cast: o.castShadow,
      from,
      color,
      version: color?.version,
      mirrored: false,
      dead: false,
      seen: 0,
      shades: 0,
    };
    pour(b, geo, start, count, mat, slot, { shaded: o.receiveShadow, from });
    p.count = b.ni - p.start;
    this.has[p.group] = true;
    this.pieces.push(p);
    return p;
  }
}
