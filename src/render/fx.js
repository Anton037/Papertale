// Effects: paper scraps that flutter down, ink droplets, expanding rings, glow bursts, slash crescents, and words
// that pop off the page. Everything is pooled; nothing is allocated while playing.
import * as GFX from "../engine/index.js";
import { grain, glowTexture } from "./paper.js";
import { PATHS, along } from "./strokes.js";
import { brushTexture, ensoGeo, strokeMat } from "./brushwork.js";

const MAX_BITS = 520;
const SPARKS = ["#fffbe8", "#ffe28a", "#ffb84d"];
const SUMI = "#141f52"; // (the dark of the ink under a stroke)

/** A straight cut, thin at both ends. */
function cutGeo(len, w, seg = 12) {
  const pos = [],
    uv = [],
    idx = [];
  for (let i = 0; i <= seg; i++) {
    const k = i / seg,
      h = w * Math.sin(Math.PI * Math.min(1, k * 0.94 + 0.03)) ** 0.7,
      x = (k - 0.5) * len;
    pos.push(x, -h, 0, x, h, 0);
    uv.push(k, 0, k, 1);
    if (i < seg) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new GFX.Geometry();
  g.setAttribute("position", new GFX.Attribute(pos, 3));
  g.setAttribute("uv", new GFX.Attribute(uv, 2));
  g.setIndex(idx);
  return g;
}
/** A blot of ink: a round pool with a few runs thrown out of it, lying flat. */
function blotGeo() {
  const pos = [0, 0, 0],
    n = 44,
    idx = [],
    // (where the runs go: angle in steps, how far out, how wide)
    runs = [
      [3, 1, 1.5],
      [12, 0.55, 1.2],
      [21, 1.15, 1.3],
      [27, 0.4, 1.6],
      [36, 0.75, 1.2],
    ];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      r =
        0.5 *
        runs.reduce((m, [at, far, w]) => m + far * Math.exp(-(((i - at) / w) ** 2)), 0.85 + Math.sin(i * 1.7) * 0.06);
    pos.push(Math.cos(a) * r, 0, Math.sin(a) * r);
    idx.push(0, 1 + ((i + 1) % n), 1 + i);
  }
  const g = new GFX.Geometry();
  g.setAttribute("position", new GFX.Attribute(pos, 3));
  g.setAttribute("uv", new GFX.Attribute(new Array((n + 1) * 2).fill(0.5), 2));
  g.setIndex(idx);
  g.computeNormals();
  return g;
}

/** A crescent band whose uv.x runs along the arc, so the gradient fades the tail of the swipe. */
function crescentGeo(r0, r1, a0, a1, seg = 28) {
  const pos = [],
    uv = [],
    idx = [];
  for (let i = 0; i <= seg; i++) {
    const k = i / seg,
      a = a0 + (a1 - a0) * k;
    // the band is thickest in the middle of the swipe
    const w = Math.sin(k * Math.PI) * 0.75 + 0.25;
    const ri = r1 - (r1 - r0) * w;
    pos.push(Math.cos(a) * ri, Math.sin(a) * ri, 0, Math.cos(a) * r1, Math.sin(a) * r1, 0);
    uv.push(k, 0, k, 1);
    if (i < seg) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new GFX.Geometry();
  g.setAttribute("position", new GFX.Attribute(pos, 3));
  g.setAttribute("uv", new GFX.Attribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** The mark a stroke of the tail leaves: a band along the way it went, wide and wet towards its end. */
function markGeo({ at, w, from }, seg = 30) {
  const pos = [],
    uv = [],
    idx = [],
    a = [0, 0],
    b = [0, 0];
  for (let i = 0; i <= seg; i++) {
    const k = i / seg,
      u = from + (1 - from) * k;
    along(at, u - 0.01, a);
    along(at, u + 0.01, b);
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      h = (w * 0.62 * (Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.75 + 0.25)) / (Math.hypot(dx, dy) || 1),
      x = (a[0] + b[0]) / 2,
      y = (a[1] + b[1]) / 2;
    pos.push(x - dy * h, y + dx * h, 0, x + dy * h, y - dx * h, 0);
    uv.push(k, 0, k, 1);
    if (i < seg) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new GFX.Geometry();
  g.setAttribute("position", new GFX.Attribute(pos, 3));
  g.setAttribute("uv", new GFX.Attribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export function createFx(stage, layer) {
  const scene = stage.scene;
  // ---------- paper scraps and ink drops: one instanced mesh each ----------
  const bitGeo = new GFX.Geometry();
  bitGeo.setAttribute("position", new GFX.Attribute([-0.5, -0.4, 0, 0.5, -0.3, 0, 0.05, 0.5, 0], 3));
  bitGeo.setAttribute("uv", new GFX.Attribute([0, 0, 1, 0, 0.5, 1], 2));
  bitGeo.computeNormals();
  const bitMat = new GFX.LitMaterial({ map: grain(), roughness: 0.9, side: GFX.DOUBLE });
  const bits = new GFX.InstancedMesh(bitGeo, bitMat, MAX_BITS);
  bits.castShadow = false;
  bits.count = 0;
  scene.add(bits);
  const B = [];
  // (each with every number it will ever hold, so the browser keeps them all alike and close together)
  for (let i = 0; i < MAX_BITS; i++) B.push({ on: false, x: 0.5, y: 0.5, z: 0.5, vx: 0.5, vy: 0.5, vz: 0.5, rx: 0.5, ry: 0.5, rz: 0.5, sx: 0.5, sy: 0.5, sz: 0.5, size: 0.5, life: 0.5, age: 0.5, grav: 0.5, drag: 0.5, flutter: 0.5, long: 0, color: null }); // prettier-ignore
  bits.setColorAt(0, new GFX.Color());
  // colours are parsed once per distinct CSS string, not per particle per frame
  const colCache = new Map();
  const colorOf = (c) => {
    let v = colCache.get(c);
    if (!v) colCache.set(c, (v = new GFX.Color(c)));
    return v;
  };
  const m4 = new GFX.Matrix4(),
    q = new GFX.Quaternion(),
    e = new GFX.Euler(),
    v = new GFX.Vector3(),
    sc = new GFX.Vector3();
  let next = 0;

  /** Throw paper scraps (or ink drops) from (x, y). */
  function scraps(
    x,
    y,
    {
      n = 10,
      colors = ["#fff4dc"],
      speed = 6,
      up = 3,
      size = 0.16,
      life = 1.1,
      grav = 14,
      drag = 2.2,
      spread = Math.PI * 2,
      dir = 0,
      z = 0.3,
      flutter = 1,
      long = 0,
    } = {},
  ) {
    for (let i = 0; i < n; i++) {
      // take a free slot near the cursor; only when all are busy, recycle the one closest to the end of its life
      let b = null,
        old = null;
      for (let j = 0; j < 32; j++) {
        const c = B[(next + j) % MAX_BITS];
        if (!c.on) {
          b = c;
          next = (next + j + 1) % MAX_BITS;
          break;
        }
        if (!old || c.age / c.life > old.age / old.life) old = c;
      }
      if (!b) {
        b = old;
        next = (next + 32) % MAX_BITS;
      }
      const a = dir + (Math.random() - 0.5) * spread;
      const s = speed * (0.4 + Math.random() * 0.8);
      Object.assign(b, {
        on: true,
        x,
        y,
        z: z + (Math.random() - 0.5) * 0.6,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s + up,
        vz: (Math.random() - 0.5) * 3,
        rx: Math.random() * 6,
        ry: Math.random() * 6,
        rz: Math.random() * 6,
        sx: (Math.random() - 0.5) * 16,
        sy: (Math.random() - 0.5) * 16,
        sz: (Math.random() - 0.5) * 16,
        size: size * (0.6 + Math.random() * 0.8),
        life: life * (0.7 + Math.random() * 0.6),
        age: 0,
        grav,
        drag,
        flutter,
        long,
        color: colorOf(colors[Math.floor(Math.random() * colors.length)]),
      });
    }
  }

  /** Sparks off steel: thin streaks that fly the way they point. `dir` and `spread` aim them. */
  function sparks(
    x,
    y,
    { n = 10, colors = SPARKS, speed = 11, dir = Math.PI / 2, spread = 3, life = 0.32, size = 0.05 } = {},
  ) {
    scraps(x, y, { n, colors, speed, up: 1, size, life, grav: 16, drag: 3, dir, spread, z: 0.5, flutter: 0, long: 9 });
  }

  // ---------- ink that lands and soaks into the page ----------
  const blots = new GFX.InstancedMesh(blotGeo(), new GFX.LitMaterial({ side: GFX.DOUBLE, roughness: 1 }), 18);
  blots.castShadow = false;
  blots.count = 0;
  scene.add(blots);
  const inks = Array.from({ length: 18 }, () => ({ on: false }));
  blots.setColorAt(0, new GFX.Color());
  let inkI = 0;
  /** A few blots of ink on the ground at (x, y), which soak away. */
  function blot(x, y, { n = 3, size = 0.5, color = "#2b2140", wide = 1 } = {}) {
    for (let i = 0; i < n; i++)
      Object.assign(inks[inkI++ % inks.length], {
        on: true,
        t: -i * 0.05,
        life: 2.6 + Math.random(),
        x: x + (i ? (Math.random() - 0.5) * 2 * wide : 0),
        y: y + 0.115 + (inkI % 5) * 0.002,
        z: -0.35 - Math.random() * 0.8 * (i ? 1 : 0.3),
        turn: Math.random() * 6,
        size: size * (i ? 0.25 + Math.random() * 0.35 : 1),
        color: colorOf(color),
      });
  }

  /**
   * Air moving round (x, y): the light scraps hanging within `r` (petals, leaves, snow, down) are swept along at
   * (vx, vy), and curl over behind it. `k` is how much of it they take on (1: all). `out` blows them away from the
   * middle at that speed instead.
   */
  function stir(x, y, r, vx, vy, k = 1, out = 0) {
    for (const b of B) {
      if (!b.on || b.grav > 2) continue;
      const dx = b.x - x,
        dy = b.y - y;
      if (dx > r || dx < -r || dy > r || dy < -r) continue;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > r) continue;
      const near = (1 - d / r) * k,
        o = out / Math.max(d, 0.2),
        curl = (dy / r) * 0.6;
      b.vx += (vx + dx * o - vy * curl - b.vx) * near;
      b.vy += (vy + dy * o + Math.abs(vx) * curl - b.vy) * near;
    }
  }

  // ---------- rings and bursts ----------
  // (each drawn in one turn of the brush, begun at its own place)
  // (a wide one is a thin line: the brush's hairs, drawn that large, would be stripes over half the page)
  const ringGeo = ensoGeo(0.8, 1.02),
    wideGeo = ensoGeo(0.955, 1.01, 72);
  const rings = [];
  for (let i = 0; i < 16; i++) {
    const m = new GFX.Mesh(ringGeo, strokeMat("#ffffff", { additive: true }));
    m.visible = false;
    scene.add(m);
    rings.push({ m, t: 0, life: 1, r0: 0, r1: 1, squash: 1 });
  }
  let ringI = 0;
  /**
   * An expanding ring. `flat` lays it on the ground as an ellipse that stays on the walkable strip (centred in its
   * depth, never reaching past the front face). `blend: "normal"` keeps it readable on bright paper, and `outline`
   * adds a thin dark ink rim behind it, for cues that must read anywhere (parry, hurt).
   */
  function ring(
    x,
    y,
    {
      color = "#ffe9a8",
      r0 = 0.2,
      r1 = 2.2,
      life = 0.35,
      flat = false,
      opacity = 0.9,
      z = 0.4,
      blend = flat ? "normal" : "add",
      outline = false,
      turn = Math.random() * Math.PI * 2,
    } = {},
  ) {
    if (outline)
      ring(x, y, {
        color: "#2b2140",
        r0: r0 * 1.06,
        r1: r1 * 1.06,
        life,
        flat,
        opacity: opacity * 0.4,
        z: z - 0.01,
        blend: "normal",
        turn,
      });
    const r = rings[ringI++ % rings.length];
    // the ground strip runs from z=-2.2 to 1.1: a flat ring is squashed in depth to stay on it
    const squash = flat ? Math.min(1, 1.45 / Math.max(r1, 0.01)) : 1;
    Object.assign(r, { t: 0, life, r0, r1, opacity, squash });
    const mat = r.m.material;
    mat.color.set(color);
    mat.additive = blend !== "normal";
    mat.onGround = flat;
    r.m.geometry = r1 > 4 && !flat ? wideGeo : ringGeo;
    r.m.position.set(x, flat ? y + 0.12 : y, flat ? -0.55 : z);
    r.m.rotation.set(flat ? -Math.PI / 2 : 0, 0, flat ? 0 : turn);
    r.m.renderOrder = flat ? 3 : 0;
    r.m.visible = true;
  }
  const bursts = [];
  for (let i = 0; i < 14; i++) {
    const s = new GFX.Sprite(
      new GFX.SpriteMaterial({
        map: glowTexture(),
        transparent: true,
        depthWrite: false,
        additive: true,
        opacity: 0,
      }),
    );
    s.visible = false;
    scene.add(s);
    bursts.push({ s, t: 0, life: 1, size: 1 });
  }
  let burstI = 0;
  /** A soft glow. Additive by default (a light); `blend: "normal"` lays it on as coloured ink that reads on bright paper. */
  function burst(x, y, { color = "#ffd76a", size = 3, life = 0.3, opacity = 1, z = 0.5, blend = "add" } = {}) {
    const b = bursts[burstI++ % bursts.length];
    Object.assign(b, { t: 0, life, size, opacity });
    const mat = b.s.material;
    mat.additive = blend !== "normal";
    mat.color.set(color);
    b.s.position.set(x, y, z);
    b.s.visible = true;
  }

  // ---------- slash crescents ----------
  const cTex = brushTexture();
  const slashGeos = {
    ...Object.fromEntries(Object.entries(PATHS).map(([k, p]) => [k, markGeo(p)])),
    dash: crescentGeo(0.1, 0.5, 2.6, 3.7, 8),
    cut: cutGeo(3.4, 0.09),
  };
  const slashes = [];
  for (let i = 0; i < 8; i++) {
    const m = new GFX.Mesh(
      slashGeos.over,
      new GFX.UnlitMaterial({
        map: cTex,
        color: "#fff2c4",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        additive: true,
        side: GFX.DOUBLE,
      }),
    );
    m.visible = false;
    scene.add(m);
    slashes.push({ m, t: 0, life: 0.18, follow: null });
  }
  let slashI = 0;
  /**
   * A stroke of the brush. `ink` lays the same stroke in dark ink under it, which dries more slowly. `up`: how far over
   * the feet of whoever it follows it is laid; `wait`: until the brush has been there.
   */
  function slash(
    kind,
    x,
    y,
    face,
    {
      color = "#fff2c4",
      life = 0.17,
      scale = 1,
      follow = null,
      ink = false,
      turn = 0,
      blend = "add",
      up = 0.55,
      wait = 0,
    } = {},
  ) {
    if (ink) {
      // (a drawn stroke, not a light: pale paint over the dark)
      blend = "normal";
      slash(kind, x, y, face, { color: SUMI, life: life * 1.8, scale: scale * 1.04, follow, turn, blend, up, wait });
    }
    const s = slashes[slashI++ % slashes.length];
    s.m.geometry = slashGeos[kind];
    s.m.material.color.set(color);
    s.m.material.additive = blend !== "normal";
    s.z = color === SUMI ? 0.42 : 0.45;
    s.top = color === SUMI ? 0.7 : 1;
    s.m.position.set(x, y, s.z);
    s.m.rotation.set(0, 0, turn * face);
    s.m.scale.set(face * scale, scale, 1);
    s.t = -wait;
    s.life = life;
    s.follow = follow;
    s.up = up;
    s.base = scale;
    s.m.visible = true;
  }

  // ---------- words that pop off the page (DOM, so they stay crisp) ----------
  // a small pool of elements: a burst of words reuses the oldest instead of growing the page
  const MAX_WORDS = 12;
  const words = [],
    freeWords = [];
  function word(x, y, text, cls = "") {
    // (two said at once at the same place stand one over the other)
    if (
      cls !== "stamp" &&
      words.some((o) => !o.stamp && o.t < 0.9 && Math.abs(o.x - x) < 2.5 && Math.abs(o.y - y) < 0.6)
    )
      y += 0.95;
    let w = freeWords.pop();
    if (!w && words.length >= MAX_WORDS) w = words.shift();
    if (!w) {
      const el = document.createElement("div");
      layer.appendChild(el);
      w = { el };
    }
    w.stamp = cls === "stamp";
    w.el.className = "pop " + cls;
    w.el.textContent = text;
    w.el.style.display = "";
    Object.assign(w, { x, y, t: 0, half: undefined });
    words.push(w);
  }

  // ---------- a picked-up thing pops: a copy swells, spins, rises and shrinks away ----------
  const pops = [];
  for (let i = 0; i < 3; i++) {
    const g = new GFX.Group();
    g.visible = false;
    scene.add(g);
    pops.push({ g, src: null, t: 0, life: 0.22, mats: [] });
  }
  let popI = 0;
  /** Pop a copy of `obj` (a mesh or group) at its place: 1 → 1.6 → 0 over `life`, with a fast spin and a rise. */
  function pop(obj, { life = 0.22 } = {}) {
    const p = pops[popI++ % pops.length];
    if (p.src !== obj) {
      // (what the renderer keeps about the last copy is let go of with it)
      p.g.traverse((n) => n.drawn && stage.renderer.forget(n));
      p.g.clear();
      for (const q of p.mats) q.m.dispose();
      p.mats = [];
      const c = obj.clone(true);
      c.position.set(0, 0, 0);
      c.visible = true;
      c.traverse((n) => {
        n.visible = true;
        n.unseen = false; // (the star itself is drawn in the page's batch)
        if (n.material) {
          n.material = n.material.clone();
          n.material.transparent = true;
          p.mats.push({ m: n.material, o: n.material.opacity });
        }
      });
      p.g.add(c);
      p.src = obj;
    }
    obj.getWorldPosition(p.g.position);
    p.y0 = p.g.position.y;
    p.g.rotation.set(0, 0, 0);
    p.t = 0;
    p.life = life;
    p.g.visible = true;
  }

  /** `held` slows what follows the hero (the slash crescents) while a hit-stop freezes the game, so a strike's arc
   *  hangs with the hit instead of finishing during the freeze. */
  function update(dt, held = 1) {
    let drag = NaN,
      d = 1;
    let n = 0;
    const out = bits.data;
    for (let i = 0; i < MAX_BITS; i++) {
      const b = B[i];
      if (!b.on) continue;
      b.age += dt;
      if (b.age > b.life) {
        b.on = false;
        continue;
      }
      // (most of what flies shares its drag with the last one)
      if (b.drag !== drag) d = Math.exp(-(drag = b.drag) * dt);
      b.vx *= d;
      b.vy = b.vy * d - b.grav * dt;
      b.vz *= d;
      // paper flutters: a sideways sway that grows as it slows
      b.x += (b.vx + Math.sin(b.age * 9 + b.rz) * b.flutter * 0.8) * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.rx += b.sx * dt;
      b.ry += b.sy * dt;
      b.rz += b.sz * dt;
      // grow in over a few frames, then shrink away at the end of life
      const k = Math.min(1, b.age / 0.06) * (1 - Math.max(0, (b.age - b.life * 0.7) / (b.life * 0.3)));
      // its matrix, straight into the picture's list (see Matrix4.place): hundreds of these fly in a storm
      const s = b.size * k,
        o = n++ * 16;
      if (b.long) {
        const v = Math.sqrt(b.vx * b.vx + b.vy * b.vy),
          c = v > 0 ? b.vx / v : 1,
          r = v > 0 ? b.vy / v : 0;
        out[o] = c * s * b.long;
        out[o + 1] = -r * s;
        out[o + 4] = r * s * b.long;
        out[o + 5] = c * s;
        out[o + 2] = out[o + 6] = out[o + 8] = out[o + 9] = 0;
        out[o + 10] = s;
      } else {
        const a = Math.cos(b.rx),
          f = Math.sin(b.rx),
          c = Math.cos(b.ry),
          g = Math.sin(b.ry),
          h = Math.cos(b.rz),
          r = Math.sin(b.rz);
        out[o] = c * h * s;
        out[o + 1] = -c * r * s;
        out[o + 2] = g * s;
        out[o + 4] = (a * r + f * h * g) * s;
        out[o + 5] = (a * h - f * r * g) * s;
        out[o + 6] = -f * c * s;
        out[o + 8] = (f * r - a * h * g) * s;
        out[o + 9] = (f * h + a * r * g) * s;
        out[o + 10] = a * c * s;
      }
      out[o + 3] = b.x;
      out[o + 7] = b.y;
      out[o + 11] = b.z;
      out[o + 12] = b.color.r;
      out[o + 13] = b.color.g;
      out[o + 14] = b.color.b;
    }
    bits.count = n;

    let k0 = 0;
    for (const b of inks) {
      if (!b.on) continue;
      b.t += dt;
      if (b.t >= b.life) {
        b.on = false;
        continue;
      }
      if (b.t < 0) continue;
      // it lands with a jump, spreads a little, and the paper drinks it from the edge in
      const k = b.t / b.life,
        grow = (0.7 + 0.3 * Math.min(1, b.t / 0.12)) * (1 - Math.max(0, (k - 0.45) / 0.55) ** 2);
      e.set(0, b.turn, 0);
      q.setFromEuler(e);
      v.set(b.x, b.y, b.z);
      sc.set(b.size * grow * 1.25, 1, b.size * grow * 0.7);
      m4.compose(v, q, sc);
      blots.setMatrixAt(k0, m4);
      blots.setColorAt(k0, b.color);
      k0++;
    }
    blots.count = k0;
    blots.visible = k0 > 0;

    for (const r of rings) {
      if (!r.m.visible) continue;
      r.t += dt;
      const k = r.t / r.life;
      if (k >= 1) {
        r.m.visible = false;
        continue;
      }
      const e2 = 1 - Math.pow(1 - k, 3);
      const rr = r.r0 + (r.r1 - r.r0) * e2;
      r.m.scale.set(rr, rr * r.squash, 1);
      r.m.material.opacity = r.opacity * (1 - k);
    }
    for (const b of bursts) {
      if (!b.s.visible) continue;
      b.t += dt;
      const k = b.t / b.life;
      if (k >= 1) {
        b.s.visible = false;
        continue;
      }
      b.s.scale.setScalar(b.size * (0.5 + k * 0.7));
      b.s.material.opacity = b.opacity * (1 - k) * (1 - k);
    }
    for (const s of slashes) {
      if (!s.m.visible) continue;
      s.t += dt * held;
      const k = Math.max(0, s.t / s.life);
      if (k >= 1) {
        s.m.visible = false;
        continue;
      }
      if (s.follow) s.m.position.set(s.follow.rx ?? s.follow.x, (s.follow.ry ?? s.follow.y) + s.up, s.z);
      s.m.material.opacity = s.t < 0 ? 0 : s.top * (1 - k * k * k);
      const g = 1 + k * 0.12;
      s.m.scale.set(Math.sign(s.m.scale.x) * Math.abs(g * (s.base || 1)), g * (s.base || 1), 1);
    }
    for (const p of pops) {
      if (!p.g.visible) continue;
      p.t += dt;
      const k = p.t / p.life;
      if (k >= 1) {
        p.g.visible = false;
        continue;
      }
      // swell to 1.6 in the first third, then shrink to nothing
      const s = k < 0.3 ? 1 + (k / 0.3) * 0.6 : 1.6 * (1 - (k - 0.3) / 0.7);
      p.g.scale.setScalar(Math.max(0.001, s));
      p.g.rotation.y += 30 * dt;
      p.g.position.y = p.y0 + 0.4 * (1 - (1 - k) * (1 - k));
      for (const q of p.mats) q.m.opacity = q.o * (k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5);
    }
    for (let i = words.length - 1; i >= 0; i--) {
      const w = words[i];
      w.t += dt;
      if (w.t > 0.9) {
        w.el.style.display = "none";
        words.splice(i, 1);
        freeWords.push(w);
        continue;
      }
      const p = stage.project(w.x, w.y + (w.stamp ? 0 : w.t * 1.2));
      // a word near the edge of the screen slides in so it is read whole
      w.half ??= w.el.offsetWidth / 2 + 8;
      const x = Math.max(w.half, Math.min(innerWidth - w.half, p.x));
      w.el.style.transform = `translate(${x}px, ${p.y}px) translate(-50%, -50%) ${
        // (a seal comes down on the page, and stays where it was pressed)
        w.stamp ? `rotate(-4deg) scale(${1 + Math.max(0, 0.09 - w.t) * 12})` : `scale(${w.t < 0.1 ? 0.6 + w.t * 4 : 1})`
      }`;
      w.el.style.opacity = w.t > 0.6 ? (0.9 - w.t) / 0.3 : 1;
    }
  }
  function clear() {
    for (const b of B) b.on = false;
    for (const b of inks) b.on = false;
    for (const w of words) {
      w.el.style.display = "none";
      freeWords.push(w);
    }
    words.length = 0;
    for (const p of pops) p.g.visible = false;
    for (const r of rings) r.m.visible = false;
    for (const b of bursts) b.s.visible = false;
    for (const s of slashes) s.m.visible = false;
  }
  return { scraps, sparks, blot, stir, ring, burst, slash, word, pop, update, clear };
}
