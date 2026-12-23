// Effects: paper scraps that flutter down, ink droplets, expanding rings, glow bursts, slash crescents, and words
// that pop off the page. Everything is pooled; nothing is allocated while playing.
import * as THREE from "three";
import { grain, glowTexture } from "./paper.js";

const MAX_BITS = 520;

function crescentTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 8;
  const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 256, 0);
  gr.addColorStop(0, "rgba(255,255,255,0)");
  gr.addColorStop(0.55, "rgba(255,255,255,.55)");
  gr.addColorStop(0.92, "rgba(255,255,255,1)");
  gr.addColorStop(1, "rgba(255,255,255,.2)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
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
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export function createFx(stage, layer) {
  const scene = stage.scene;
  // ---------- paper scraps and ink drops: one instanced mesh each ----------
  const bitGeo = new THREE.BufferGeometry();
  bitGeo.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, -0.4, 0, 0.5, -0.3, 0, 0.05, 0.5, 0], 3));
  bitGeo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  bitGeo.computeVertexNormals();
  const bitMat = new THREE.MeshStandardMaterial({ map: grain(), roughness: 0.9, side: THREE.DoubleSide });
  const bits = new THREE.InstancedMesh(bitGeo, bitMat, MAX_BITS);
  bits.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bits.frustumCulled = false;
  bits.castShadow = false;
  bits.count = 0;
  scene.add(bits);
  const B = [];
  for (let i = 0; i < MAX_BITS; i++) B.push({ on: false });
  bits.setColorAt(0, new THREE.Color());
  // colours are parsed once per distinct CSS string, not per particle per frame
  const colCache = new Map();
  const colorOf = (c) => {
    let v = colCache.get(c);
    if (!v) colCache.set(c, (v = new THREE.Color(c)));
    return v;
  };
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    v = new THREE.Vector3(),
    sc = new THREE.Vector3();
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
        color: colorOf(colors[Math.floor(Math.random() * colors.length)]),
      });
    }
  }

  // ---------- rings and bursts ----------
  const ringGeo = new THREE.RingGeometry(0.82, 1, 40);
  const rings = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    m.visible = false;
    scene.add(m);
    rings.push({ m, t: 0, life: 1, r0: 0, r1: 1, squash: 1 });
  }
  let ringI = 0;
  const blendOf = (b) => (b === "normal" ? THREE.NormalBlending : THREE.AdditiveBlending);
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
      });
    const r = rings[ringI++ % rings.length];
    // the ground strip runs from z=-2.2 to 1.1: a flat ring is squashed in depth to stay on it
    const squash = flat ? Math.min(1, 1.45 / Math.max(r1, 0.01)) : 1;
    Object.assign(r, { t: 0, life, r0, r1, opacity, squash });
    const mat = r.m.material;
    mat.color.set(color);
    if (mat.blending !== blendOf(blend)) {
      mat.blending = blendOf(blend);
      mat.needsUpdate = true;
    }
    mat.polygonOffset = flat;
    mat.polygonOffsetFactor = flat ? -2 : 0;
    mat.polygonOffsetUnits = flat ? -4 : 0;
    r.m.position.set(x, flat ? y + 0.12 : y, flat ? -0.55 : z);
    r.m.rotation.set(flat ? -Math.PI / 2 : 0, 0, 0);
    r.m.renderOrder = flat ? 3 : 0;
    r.m.visible = true;
  }
  const bursts = [];
  for (let i = 0; i < 14; i++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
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
    if (mat.blending !== blendOf(blend)) {
      mat.blending = blendOf(blend);
      mat.needsUpdate = true;
    }
    mat.color.set(color);
    b.s.position.set(x, y, z);
    b.s.visible = true;
  }

  // ---------- slash crescents ----------
  const cTex = crescentTexture();
  const slashGeos = {
    1: crescentGeo(0.65, 1.35, 1.9, -0.9),
    2: crescentGeo(0.65, 1.35, -1.6, 1.4),
    3: crescentGeo(0.7, 1.55, 0, Math.PI * 2 - 0.3, 48),
    dash: crescentGeo(0.1, 0.5, 2.6, 3.7, 8),
    kick: crescentGeo(0.4, 1.0, -0.4, 0.9, 16),
    flap: crescentGeo(0.6, 1.3, 2.2, 0.6, 20),
  };
  const slashes = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(
      slashGeos[1],
      new THREE.MeshBasicMaterial({
        map: cTex,
        color: "#fff2c4",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    m.visible = false;
    scene.add(m);
    slashes.push({ m, t: 0, life: 0.18, follow: null });
  }
  let slashI = 0;
  function slash(kind, x, y, face, { color = "#fff2c4", life = 0.17, scale = 1, follow = null } = {}) {
    const s = slashes[slashI++ % slashes.length];
    s.m.geometry = slashGeos[kind];
    s.m.material.color.set(color);
    s.m.position.set(x, y, 0.45);
    s.m.scale.set(face * scale, scale, 1);
    s.t = 0;
    s.life = life;
    s.follow = follow;
    s.base = scale;
    s.m.visible = true;
  }

  // ---------- words that pop off the page (DOM, so they stay crisp) ----------
  // a small pool of elements: a burst of words reuses the oldest instead of growing the page
  const MAX_WORDS = 12;
  const words = [],
    freeWords = [];
  function word(x, y, text, cls = "") {
    let w = freeWords.pop();
    if (!w && words.length >= MAX_WORDS) w = words.shift();
    if (!w) {
      const el = document.createElement("div");
      layer.appendChild(el);
      w = { el };
    }
    w.el.className = "pop " + cls;
    w.el.textContent = text;
    w.el.style.display = "";
    Object.assign(w, { x, y, t: 0, half: undefined });
    words.push(w);
  }

  // ---------- a picked-up thing pops: a copy swells, spins, rises and shrinks away ----------
  const pops = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    g.visible = false;
    scene.add(g);
    pops.push({ g, src: null, t: 0, life: 0.22, mats: [] });
  }
  let popI = 0;
  /** Pop a copy of `obj` (a mesh or group) at its place: 1 → 1.6 → 0 over `life`, with a fast spin and a rise. */
  function pop(obj, { life = 0.22 } = {}) {
    const p = pops[popI++ % pops.length];
    if (p.src !== obj) {
      p.g.clear();
      for (const q of p.mats) q.m.dispose();
      p.mats = [];
      const c = obj.clone(true);
      c.position.set(0, 0, 0);
      c.visible = true;
      c.traverse((n) => {
        n.visible = true;
        n.layers.set(0); // (the star itself is drawn in the page's batch)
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
    let n = 0;
    for (const b of B) {
      if (!b.on) continue;
      b.age += dt;
      if (b.age > b.life) {
        b.on = false;
        continue;
      }
      const d = Math.exp(-b.drag * dt);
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
      e.set(b.rx, b.ry, b.rz);
      q.setFromEuler(e);
      v.set(b.x, b.y, b.z);
      sc.setScalar(b.size * k);
      m4.compose(v, q, sc);
      bits.setMatrixAt(n, m4);
      bits.setColorAt(n, b.color);
      n++;
    }
    bits.count = n;
    bits.instanceMatrix.needsUpdate = true;
    if (bits.instanceColor) bits.instanceColor.needsUpdate = true;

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
      const k = s.t / s.life;
      if (k >= 1) {
        s.m.visible = false;
        continue;
      }
      if (s.follow) s.m.position.set(s.follow.rx ?? s.follow.x, (s.follow.ry ?? s.follow.y) + 0.55, 0.45);
      s.m.material.opacity = 1 - k * k;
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
      const p = stage.project(w.x, w.y + w.t * 1.2);
      // a word near the edge of the screen slides in so it is read whole
      w.half ??= w.el.offsetWidth / 2 + 8;
      const x = Math.max(w.half, Math.min(innerWidth - w.half, p.x));
      w.el.style.transform = `translate(${x}px, ${p.y}px) translate(-50%, -50%) scale(${w.t < 0.1 ? 0.6 + w.t * 4 : 1})`;
      w.el.style.opacity = w.t > 0.6 ? (0.9 - w.t) / 0.3 : 1;
    }
  }
  function clear() {
    for (const b of B) b.on = false;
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
  return { scraps, ring, burst, slash, word, pop, update, clear };
}
