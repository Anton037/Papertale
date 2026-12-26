// The picture of Kit's last heart going (game/lastFall.js says how, and when). Most of it is the puppet itself, held in
// ways it never is otherwise; for the rest a paper copy of it takes its place, cut from the pose it was in, which can be
// cut again, run like ink, or sink under a surface. Everything is made with the page, hidden, and only moved here.
import * as GFX from "../engine/index.js";
import { clamp, creatureMat, foldGeometry, throwingStar } from "./origami.js";
import { ellipsePts, glow, rng } from "./paper.js";
import { strokesGeo, strokeMat } from "./brushwork.js";
import { SUMI } from "./motifs.js";

const TAU = Math.PI * 2;
const mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => k * k * (3 - 2 * k);
const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const SPAN = 11; // numbers to a corner: place 3, colour 3, grain 2, middle of its piece 2, piece 1
const ROOM = 6000; // corners the copy may have, once it has been cut
const G_PAPER = 26;
const FUR = ["#f39a4a", "#de7430", "#fff1dc"],
  DROPS = ["#1f1830", "#2b2140", "#4a3f7a"],
  SNOW = ["#ffffff", "#e4ecf7", "#cfdcee"],
  ICE = ["#eaf8ff", "#bfe3f6", "#8fc4e6"],
  PAPER = ["#fdf7e6", "#f3ead6", "#e6d9bd"],
  DUST = ["#d8c7a0", "#b9a67e", "#efe2c2"],
  STONE = ["#8d8a93", "#6b6874", "#b9b5bd"],
  VIOLET = ["#7a3cff", "#4a1fa8", "#dcc6ff"],
  GOLD = ["#ffd23f", "#eda51f", "#fff7d6"];

/** A lump of snow: `n` bumps round an ellipse. */
const lump = (rx, ry, n, amp, seed, y = 0) => {
  const r = rng(seed);
  return ellipsePts(0, 0, rx, ry, n * 2).map(([a, b], i) => {
    const k = 1 + (i % 2 ? amp : -amp * 0.4) * (0.6 + r() * 0.8);
    return [a * k, y + b * k];
  });
};

export function createLastFalls(stage, fx) {
  const root = new GFX.Group();
  root.visible = false;
  stage.scene.add(root);
  const mat = creatureMat();
  mat.side = GFX.DOUBLE;
  // (what changes its shape is drawn by itself, as the renderer does with anything clear)
  const loose = mat.clone();
  loose.transparent = true;
  const add = (o, z = 0) => {
    o.visible = false;
    o.position.z = z;
    root.add(o);
    return o;
  };
  const cutOut = (facets, z, depth = 0.05) => {
    const m = new GFX.Mesh(foldGeometry(facets, { depth }), mat);
    m.castShadow = true;
    return add(m, z);
  };
  const dynamic = (corners) => {
    const g = new GFX.Geometry();
    for (const [name, size] of [
      ["position", 3],
      ["normal", 3],
      ["color", 3],
      ["uv", 2],
    ])
      // prettier-ignore
      g.setAttribute(name, new GFX.Attribute(new Float32Array(corners * size), size));
    g.setIndex(Array.from({ length: corners }, (_, i) => i));
    const m = new GFX.Mesh(g, loose);
    m.castShadow = true;
    m.everywhere = true; // (its corners move, and it is never far away)
    return add(m);
  };
  const copy = dynamic(ROOM);

  // ---------- what else it takes ----------
  const arrows = [0, 1, 2].map((i) => {
    const wood = cutOut(
      [
        { p: [[-0.95, -0.022], [0.02, -0.022], [0.02, 0.022], [-0.95, 0.022]], c: "#4a3324" },
        { p: [[-0.72, 0], [-0.98, 0.13], [-1.02, 0.03]], c: "#f4e9d2" },
        { p: [[-0.72, 0], [-0.98, -0.13], [-1.02, -0.03]], c: "#d9c7a2" },
      ],
      0.16 + i * 0.02,
    ); // prettier-ignore
    const quill = cutOut(
      [
        { p: [[-0.8, 0.02], [-0.55, 0.12], [-0.15, 0.07], [0.02, 0], [-0.15, -0.05], [-0.6, -0.09]], c: "#2a2338" },
        { p: [[-0.86, -0.01], [0.02, -0.01], [0.02, 0.012], [-0.86, 0.012]], c: "#f0c25a" },
      ],
      0.16 + i * 0.02,
      0.03,
    ); // prettier-ignore
    return { wood, quill, star: cutOut(throwingStar(0.2), 0.18 + i * 0.02, 0.04) };
  });
  const block = add(
    new GFX.Mesh(
      foldGeometry(
        [
          { p: [[-0.62, -0.02], [0.66, -0.02], [0.72, 0.62], [0.5, 1.22], [-0.1, 1.36], [-0.6, 1.1], [-0.74, 0.5]], c: "#a9d8f0" },
          { p: [[-0.62, -0.02], [-0.1, 0.1], [-0.2, 1.1], [-0.6, 1.1], [-0.74, 0.5]], c: "#d8f1fc" },
          { p: [[-0.2, 1.1], [0.3, 0.98], [0.5, 1.22], [-0.1, 1.36], [-0.6, 1.1]], c: "#f4fcff" },
          { p: [[0.3, 0.98], [0.42, 0.12], [0.66, -0.02], [0.72, 0.62], [0.5, 1.22]], c: "#7fb9dc" },
        ],
        { depth: 0.06 },
      ),
      new GFX.UnlitMaterial({ color: "#ffffff", vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false }),
    ),
    0.3,
  ); // prettier-ignore
  const cracks = add(
    new GFX.Mesh(
      strokesGeo(
        [
          [-0.5, 1.0, 0.1, 0.62],
          [0.1, 0.62, 0.55, 0.9],
          [0.1, 0.62, -0.1, 0.05],
          [0.1, 0.62, 0.6, 0.3],
          [-0.2, 0.8, -0.62, 0.45],
        ].map(([x0, y0, x1, y1]) => {
          const l = Math.hypot(x1 - x0, y1 - y0),
            nx = (-(y1 - y0) / l) * 0.022,
            ny = ((x1 - x0) / l) * 0.022;
          return {
            rows: [0, 0.35, 0.7, 1].map((k, i) => {
              const j = (i % 2 ? 1 : -1) * 0.035,
                w = 1 - k * 0.8,
                x = mix(x0, x1, k) + j,
                y = mix(y0, y1, k) + j;
              return [x - nx * w, y - ny * w, x + nx * w, y + ny * w];
            }),
          };
        }),
      ),
      strokeMat("#ffffff"),
    ),
    0.4,
  );
  const ball = cutOut(
    [
      { p: lump(0.6, 0.6, 9, 0.05, 3), c: "#cfdcee" },
      { p: lump(0.52, 0.5, 8, 0.05, 5).map(([x, y]) => [x - 0.05, y + 0.06]), c: "#f5f8ff" },
      { p: [[-0.3, 0.2], [0.12, 0.34], [0.02, 0.14], [-0.2, 0.05]], c: "#ffffff" },
      { p: [[0.1, -0.12], [0.34, -0.04], [0.22, -0.3], [0.04, -0.28]], c: "#dbe6f4" },
    ],
    0.26,
    0.2,
  ); // prettier-ignore
  const loops = [0, 1, 2].map((i) => {
    const facets = [];
    for (let k = 0; k < 7; k++) {
      const a = (k / 6 - 0.5) * 2.5,
        x = Math.sin(a) * 0.36,
        y = -Math.cos(a) * 0.09;
      facets.push({ p: ellipsePts(x, y, 0.075, 0.045, 8, Math.cos(a) * 0.3 * Math.sign(x || 1)), c: k % 2 ? "#5b5a6e" : "#2e2c3c" }); // prettier-ignore
    }
    return cutOut(facets, 0.24 + i * 0.01, 0.04);
  });
  const ribbon = (r) =>
    strokesGeo([
      {
        u0: 0.4, // (wet from the first touch)
        rows: Array.from({ length: 17 }, (_, i) => {
          const k = i / 16,
            y = Math.sin(k * 5 + r() * 0.5) * 0.05,
            w = 0.17 * Math.min(1, k * 9 + 0.35) * (1 - 0.55 * k) * (0.85 + r() * 0.3);
          return [-1.35 + 2.7 * k, y - w, -1.35 + 2.7 * k, y + w];
        }),
      },
    ]);
  const strokes = [0, 1].map((i) => add(new GFX.Mesh(ribbon(rng(17 + i)), strokeMat(SUMI)), 0.45 + i * 0.02));
  const drop = cutOut(
    [
      { p: [...ellipsePts(0, 0, 0.5, 0.46, 18).slice(0, 5), [0.1, 0.8], [0, 1.25], [-0.1, 0.8], ...ellipsePts(0, 0, 0.5, 0.46, 18).slice(5)], c: SUMI }, // prettier-ignore
      { p: ellipsePts(-0.16, 0.08, 0.1, 0.15, 8, 0.4), c: "#5a6aa0" },
    ],
    0.4,
  );
  const star = add(
    new GFX.Mesh(
      new GFX.ShapeGeometry(
        (() => {
          const s = new GFX.Shape();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * TAU,
              r = i % 2 ? 0.1 : 0.62;
            (i ? s.lineTo : s.moveTo).call(s, Math.cos(a) * r, Math.sin(a) * r);
          }
          return s;
        })(),
      ),
      new GFX.UnlitMaterial({ color: "#fff3c4" }),
    ),
    0.5,
  );
  const gleam = add(glow("#ffe08a", 2.6, 0.9), 0.48);

  // the sheet Kit was folded from, with every crease still in it
  const N = 8,
    SIDE = 1.7;
  const sheet = dynamic(N * N * 6);
  const flat = []; // where each corner of it lies when it is all open
  {
    const col = sheet.geometry.attributes.color.array,
      uv = sheet.geometry.attributes.uv.array,
      c = new GFX.Color();
    let v = 0;
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const q = (a, b) => [(a / N - 0.5) * SIDE, (b / N - 0.5) * SIDE],
          odd = i < N / 2 === j < N / 2;
        const tris = odd
          ? [[q(i, j), q(i + 1, j), q(i + 1, j + 1)], [q(i, j), q(i + 1, j + 1), q(i, j + 1)]]
          : [[q(i, j), q(i + 1, j), q(i, j + 1)], [q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)]]; // prettier-ignore
        tris.forEach((t, k) => {
          // (its own colours still, on the side that was outside: ember in the middle, cream at the corners)
          const m = Math.max(Math.abs(i - 3.5), Math.abs(j - 3.5));
          const own = m > 3 ? ["#fff1dc", "#ecd7bb"] : m > 2 ? ["#f39a4a", "#e98a3c"] : m > 1 ? ["#de7430", "#c9632a"] : ["#f39a4a", "#de7430"]; // prettier-ignore
          c.set(own[(k + i + j) % 2]);
          for (const [x, y] of t) {
            flat.push(x, y);
            c.toArray(col, v * 3);
            uv[v * 2] = x * 0.9;
            uv[v * 2 + 1] = y * 0.9;
            v++;
          }
        });
      }
  }

  // ---------- the copy of Kit ----------
  let cuts = null, // its corners, as SPAN numbers each
    count = 0,
    pieces = [];
  const M = new GFX.Matrix4(),
    B = new GFX.Matrix4();
  /** Cut the copy from the puppet as it stands now, seen from (0, 0) = Kit's feet. */
  function take(rig) {
    cuts ||= new Float32Array(ROOM * SPAN);
    count = 0;
    M.place(rig.flip.position, rig.flip.rotation, rig.flip.scale);
    B.place(rig.lean.position, rig.lean.rotation, rig.lean.scale);
    const base = new GFX.Matrix4().multiplyAffine(M, B);
    const walk = (o, up) => {
      if (!o.visible) return;
      const own = new GFX.Matrix4().place(o.position, o.rotation, o.scale),
        m = new GFX.Matrix4().multiplyAffine(up, own),
        e = m.elements;
      if (o.isMesh && !o.unseen) {
        const { position: p, color: c, uv } = o.geometry.attributes,
          ix = o.geometry.index,
          n = ix ? ix.length : p.count,
          k = o.material.color;
        for (let i = 0; i < n && count < ROOM; i++) {
          const v = ix ? ix[i] : i,
            [x, y, z] = [p.array[v * 3], p.array[v * 3 + 1], p.array[v * 3 + 2]],
            at = count++ * SPAN;
          cuts[at] = e[0] * x + e[4] * y + e[8] * z + e[12];
          cuts[at + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
          cuts[at + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          cuts[at + 3] = c ? c.array[v * 3] : k.r;
          cuts[at + 4] = c ? c.array[v * 3 + 1] : k.g;
          cuts[at + 5] = c ? c.array[v * 3 + 2] : k.b;
          cuts[at + 6] = uv ? uv.array[v * 2] : 0;
          cuts[at + 7] = uv ? uv.array[v * 2 + 1] : 0;
          cuts[at + 10] = 0;
        }
      }
      for (const q of o.children) walk(q, m);
    };
    walk(rig.puppet, base);
    count -= count % 3;
    pieces = [];
  }
  /** Cut all of it along the line through (x, y) at angle `a`: what lies on its left gets `bit` added to its piece. */
  function cut(x, y, a, bit) {
    const nx = -Math.sin(a),
      ny = Math.cos(a),
      side = (at) => (cuts[at] - x) * nx + (cuts[at + 1] - y) * ny;
    const put = (list, q, b) => {
      // (a corner is a list of its numbers)
      for (let i = 1; i + 1 < list.length; i++)
        for (const v of [list[0], list[i], list[i + 1]]) {
          if (q.n >= ROOM) return;
          const at = q.n++ * SPAN;
          for (let k = 0; k < SPAN; k++) q.to[at + k] = v[k];
          q.to[at + 10] += b;
        }
    };
    const out = { to: new Float32Array(ROOM * SPAN), n: 0 };
    for (let i = 0; i < count; i += 3) {
      const V = [0, 1, 2].map((k) => {
        const at = (i + k) * SPAN;
        return { v: cuts.subarray(at, at + SPAN), d: side(at) };
      });
      const L = [],
        R = [];
      for (let k = 0; k < 3; k++) {
        const p = V[k],
          q = V[(k + 1) % 3];
        (p.d >= 0 ? L : R).push(p.v);
        if (p.d >= 0 === q.d >= 0) continue;
        const u = p.d / (p.d - q.d),
          c = Array.from(p.v, (n, j) => (j === 10 ? n : mix(n, q.v[j], u)));
        L.push(c);
        R.push(c);
      }
      if (L.length > 2) put(L, out, bit);
      if (R.length > 2) put(R, out, 0);
    }
    cuts = out.to;
    count = out.n;
  }
  /** Each piece now knows its middle, and is a body of its own. `make(piece, i)` sends it off. */
  function sort(make) {
    const by = new Map();
    for (let i = 0; i < count; i++) {
      const at = i * SPAN,
        id = cuts[at + 10];
      if (!by.has(id)) by.set(id, { id, x: 0, y: 0, n: 0 });
      const p = by.get(id);
      p.x += cuts[at];
      p.y += cuts[at + 1];
      p.n++;
    }
    pieces = [];
    [...by.values()]
      .sort((a, b) => a.x / a.n - b.x / b.n)
      .forEach((p, i) => {
        p.x /= p.n;
        p.y /= p.n;
        // `lie`: how far over the ground its middle comes to rest
        pieces[p.id] = Object.assign({ cx: p.x, cy: p.y, x: p.x, y: p.y, vx: 0, vy: 0, a: 0, va: 0, turn: 0, vt: 0, lie: 0.1, wait: 0, down: false }, make(p, i)); // prettier-ignore
      });
  }
  /** One step of the pieces: they fall as paper does, once the ground is reached they lie. */
  function drift(dt, floor = 0) {
    for (const p of pieces) {
      if (!p || p.down) continue;
      if ((p.wait -= dt) > 0) continue;
      p.vy = Math.max(p.vy - G_PAPER * (p.light ? 0.35 : 1) * dt, p.light ? -2.1 : -22);
      if (p.light) {
        p.t = (p.t || p.ph || 0) + dt * 5;
        p.x += Math.sin(p.t) * 1.5 * dt;
        p.a += Math.cos(p.t) * 1.8 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.a += p.va * dt;
      p.turn += p.vt * dt;
      if (p.y > floor + p.lie || p.vy > 0) continue;
      p.y = floor + p.lie;
      if (!p.light && p.vy < -4 && !p.bounced) {
        p.bounced = true;
        p.vy *= -0.22;
        p.vx *= 0.5;
        p.va *= -0.3;
        p.thud?.(p);
      } else p.down = true;
    }
  }
  const P3 = [0, 0, 0, 0, 0, 0]; // place and colour of one corner
  /** Lay the copy down: `bend(out, x, y, piece, i)` may move a corner and dye it. */
  function lay(bend) {
    const { position, normal, color, uv } = copy.geometry.attributes,
      p = position.array,
      n = normal.array,
      c = color.array;
    for (let i = 0; i < ROOM; i++) {
      const at = i * SPAN,
        o = i * 3;
      if (i >= count) {
        if (i >= (copy.used || 0)) break;
        p[o] = p[o + 1] = p[o + 2] = 0;
        continue;
      }
      for (let k = 0; k < 6; k++) P3[k] = cuts[at + k];
      const q = pieces[cuts[at + 10]];
      if (q) {
        const dx = (P3[0] - q.cx) * Math.cos(q.turn),
          dy = P3[1] - q.cy,
          co = Math.cos(q.a),
          si = Math.sin(q.a);
        P3[2] += (P3[0] - q.cx) * Math.sin(q.turn) * 0.5;
        P3[0] = q.x + dx * co - dy * si;
        P3[1] = q.y + dx * si + dy * co;
      }
      bend?.(P3, cuts[at], cuts[at + 1], q, i);
      p[o] = P3[0];
      p[o + 1] = P3[1];
      p[o + 2] = P3[2];
      c[o] = P3[3];
      c[o + 1] = P3[4];
      c[o + 2] = P3[5];
      uv.array[i * 2] = cuts[at + 6];
      uv.array[i * 2 + 1] = cuts[at + 7];
    }
    copy.used = count;
    faces(p, n, count);
    for (const a of [position, normal, color, uv]) a.changed();
    copy.visible = true;
  }
  /** Every face its own shade, turned towards whoever looks. */
  function faces(p, n, corners) {
    for (let i = 0; i < corners * 3; i += 9) {
      const ux = p[i + 3] - p[i],
        uy = p[i + 4] - p[i + 1],
        uz = p[i + 5] - p[i + 2],
        vx = p[i + 6] - p[i],
        vy = p[i + 7] - p[i + 1],
        vz = p[i + 8] - p[i + 2];
      let x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx;
      const l = Math.hypot(x, y, z) || 1,
        s = (z < 0 ? -1 : 1) / l;
      ((x *= s), (y *= s), (z *= s));
      for (let k = 0; k < 9; k += 3) {
        n[i + k] = x;
        n[i + k + 1] = y;
        n[i + k + 2] = l === 1 && !z ? 1 : z;
      }
    }
  }

  /** The sheet, `a` and `b` of its two folds still shut (1 to 0), curling by `curl`. */
  function unfolds(a, b, curl) {
    const { position, normal } = sheet.geometry.attributes,
      p = position.array,
      A = a * Math.PI * 0.995,
      D = b * Math.PI * 0.99;
    for (let i = 0; i < flat.length / 2; i++) {
      let x = flat[i * 2],
        y = flat[i * 2 + 1],
        z = Math.sin(x * 3.4 + 0.6) * curl + ((Math.floor(((x + y) * N) / SIDE + 99) % 2) * 2 - 1) * 0.012;
      if (x > 0) {
        z += x * Math.sin(A);
        x *= Math.cos(A);
      }
      if (y > 0) {
        z += y * Math.sin(D);
        y *= Math.cos(D);
      }
      p[i * 3] = x;
      p[i * 3 + 1] = y;
      p[i * 3 + 2] = z * 0.6;
    }
    faces(p, normal.array, flat.length / 2);
    position.changed();
    normal.changed();
    sheet.visible = true;
  }

  // ---------- each end ----------
  const s = {}; // what this end keeps
  const K = {
    limbs: null,
    tilt: 0,
    x: 0,
    y: 0,
    z: 0,
    s: 1,
    sx: 1,
    sy: 1,
    turn: 0,
    hide: false,
    shut: false,
    quick: 14,
  };
  let F = null;
  const near = () => F && Math.abs(F.x - stage.view.x) < stage.halfW() + 3;
  const scraps = (...a) => near() && fx?.scraps(...a);

  /**
   * How far round a thrown body has gone. It turns as fast as it was struck, and once it has come down it settles into the
   * next way of lying there is: on its back, paws up, or flat on its belly.
   */
  function rolled(f, u) {
    const rate = f.way === "tossed" ? 7 + 4 * f.force : f.way === "tripped" ? 9 : 4 + 6 * f.force;
    if (!f.landed) return rate * u;
    const a = rate * f.landed,
      lie = Math.PI * Math.max(1, Math.ceil((a - 1.2) / Math.PI));
    return mix(a, lie, 1 - (1 - span(u, f.landed, f.landed + 0.28)) ** 2);
  }

  function clear() {
    for (const o of root.children) o.visible = false;
    root.visible = false;
    for (const k in s) delete s[k];
    pieces = [];
    count = 0;
    F = null;
  }

  /** How the puppet is held this frame, before it is posed. Read by hero.js. */
  function hold(f, h, t) {
    if (F !== f) {
      clear();
      F = f;
    }
    Object.assign(K, {
      limbs: "daze",
      tilt: 0,
      x: 0,
      y: 0,
      z: 0,
      s: 1,
      sx: 1,
      sy: 1,
      turn: 0,
      hide: false,
      shut: false,
      quick: 14,
    });
    const u = f.on ? f.t : 0,
      at = f.at,
      back = -f.dir * h.face; // (+1: the blow came from in front, and Kit goes over backwards)
    if (!f.on) {
      K.limbs = h.ground ? "daze" : "limp";
      K.tilt = h.ground ? 0 : 0.35 * back;
      return K;
    }
    const sway = Math.sin(u * 7.5) * 0.07;
    K.tilt = sway;
    switch (f.way) {
      case "drown":
        K.limbs = u < at.under ? "paddle" : "limp";
        K.tilt = u < at.under ? 0.5 + Math.sin(u * 9) * 0.12 : 1.15;
        break;
      case "lost":
        K.hide = true;
        break;
      case "sliced":
        K.limbs = "stiff";
        K.tilt = 0;
        K.x = f.dir * 0.12 * Math.exp(-u * 9);
        break;
      case "tossed":
      case "tripped":
      case "knocked": {
        const a = rolled(f, u),
          down = f.landed ? span(u, f.landed, f.landed + 0.28) : 0,
          upside = Math.cos(a) < 0,
          since = f.landed ? u - f.landed : 9;
        // (swept off its feet it goes over the other way: the feet leave first)
        K.tilt = a * (f.way === "tripped" ? -back : back);
        K.quick = 90;
        K.limbs = !f.landed ? "sprawl" : upside ? (since < 0.3 ? "kick" : "curl") : "splat";
        K.sy = 1 - 0.3 * Math.exp(-since * 10) + (f.landed ? 0 : 0.12 * Math.exp(-u * 6));
        K.sx = 2 - K.sy;
        K.y = (upside ? 0.06 : 0) * down;
        K.shut = !!f.landed && since > 0.45;
        break;
      }
      case "pinned": {
        // thrown flat against it, and then its own weight finds out
        const since = at.pin === undefined ? -1 : u - at.pin;
        K.limbs = since < 0 ? "sprawl" : u < at.sag ? "stiff" : "limp";
        K.tilt = since < 0 ? back * 0.5 : back * (0.2 + 0.2 * Math.exp(-since * 9) * Math.cos(since * 40)) + (u > at.sag ? Math.sin((u - at.sag) * 6) * 0.1 * Math.exp(-(u - at.sag) * 2) : 0); // prettier-ignore
        K.sx = since < 0 ? 1 : 1 - 0.3 * Math.exp(-since * 8);
        K.quick = 60;
        break;
      }
      case "cut":
        // (it doesn't know yet)
        K.limbs = u < at.slash ? "daze" : "stiff";
        if (u >= at.slash) K.tilt = 0;
        break;
      case "shreds":
        K.limbs = u < at.slash ? "daze" : "stiff";
        if (u >= at.slash) K.tilt = 0.06 * Math.sin(u * 60) * (u < at.slash3 + 0.1 ? 1 : 0);
        break;
      case "thorns":
        K.limbs = u < 0.35 ? "stiff" : "limp";
        K.tilt = -0.1 + 0.03 * Math.sin(u * 50) * (u < 0.3 ? 1 : 0);
        break;
      case "ice":
        K.limbs = "stiff";
        K.tilt = u < 0.25 ? Math.sin(u * 90) * 0.04 : u > at.crack ? Math.sin(u * 80) * 0.02 : 0;
        break;
      case "melt":
      case "blotted":
      case "struck":
        K.limbs = f.way === "struck" || (f.vx !== undefined && u < 0.2) ? "stiff" : "limp";
        K.tilt = 0;
        if (f.vx === undefined || f.way !== "melt") break;
        // (it is thrown back a little by it, or down, if it came from above)
        K.x = f.vx * 0.3 * Math.min(1, u * 14) - f.vx * 0.12 * span(u, 0.1, 0.4);
        K.sy = 1 + f.vy * 0.4 * Math.exp(-u * 8);
        break;
      case "batted": {
        if (u < at.bat) break;
        const k = span(u, at.bat, at.star);
        K.limbs = "sprawl";
        K.tilt = back * (u - at.bat) * 15;
        K.quick = 90;
        K.s = mix(1, 0.1, k ** 0.8);
        K.z = -9 * k;
        K.hide = u >= at.star;
        break;
      }
      case "blown":
        K.limbs = "sprawl";
        K.tilt = u * 9 * -f.dir * h.face;
        K.quick = 90;
        K.sx = 0.25 + 0.75 * Math.abs(Math.cos(u * 6.5)); // (a sheet of paper, over and over)
        K.s = mix(1, 0.4, span(u, 0.2, f.len));
        K.z = -4 * span(u, 0, f.len);
        break;
      case "speared":
        if (u < at.pierce) break;
        K.limbs = u < at.pierce + 0.12 ? "stiff" : u < at.flick - 0.3 ? "kick" : "limp";
        if (u >= at.flick) {
          K.limbs = "curl";
          K.tilt = h.ground ? Math.PI * back : back * Math.min(2.8, 0.4 + (u - at.flick) * 5);
          K.y = h.ground ? 0.06 : 0;
          break;
        }
        K.tilt = 0.25 * back * span(u, at.pierce, at.pierce + 0.4);
        break;
      case "arrows": {
        // one makes it stagger, the second brings it to its knees, the third is one too many
        const n = (u >= at.hit) + (u >= at.hit2) + (u >= at.hit3),
          since = n ? u - [at.hit, at.hit2, at.hit3][n - 1] : 9,
          jolt = Math.exp(-since * 9) * 0.45;
        K.limbs = n < 2 && u < at.drop - 0.2 ? "daze" : "kneel";
        K.tilt = back * jolt + sway * 0.5;
        K.x = f.dir * jolt * 0.4;
        if (u >= at.drop) {
          const k = span(u, at.drop, at.drop + 0.34) ** 2;
          K.limbs = "curl";
          K.tilt = back * Math.PI * k;
          K.y = 0.06 * k;
          K.quick = 40;
        }
        break;
      }
      case "flat": {
        if (u < at.crush) {
          // (it looks up)
          K.limbs = u > 0.12 ? "cower" : "daze";
          break;
        }
        K.limbs = "sprawl";
        K.tilt = 0;
        K.quick = 90;
        const a = u - at.crush;
        if (u < at.peel) {
          const ring = Math.sin(a * 40) * Math.exp(-a * 7) * 0.05;
          K.sx = 1.75 - ring * 2;
          K.sy = 0.2 + Math.max(0, ring);
          K.y = 0.03;
          break;
        }
        // the page lets go of one edge, and a breath of air has it
        const b = u - at.peel,
          k = ease(span(b, 0, 0.45));
        K.sx = mix(1.75, 1.15, k);
        K.sy = mix(0.2, 1.1, k) * (b < 0.35 ? 1 : 0.35 + 0.65 * Math.abs(Math.cos((b - 0.35) * 5)));
        K.x = f.dir * b * b * 1.5;
        K.y = k * 0.35 + Math.sin(span(b, 0, 1.1) * Math.PI * 0.6) * 1.3;
        K.tilt = -f.dir * h.face * Math.sin(b * 5.5) * 0.7;
        break;
      }
      case "snowball": {
        const k = span(u, 0, 0.5);
        K.limbs = u < at.stop ? "sprawl" : "limp";
        s.roll = (s.roll || 0) + ((s.at === undefined ? 0 : h.x - s.at) / 0.62) * -1;
        s.at = h.x;
        K.tilt = s.roll * h.face;
        K.quick = 200;
        K.y = 0.2 * k;
        break;
      }
      case "unfold": {
        // each beat goes right through it
        const n = (u >= at.beat) + (u >= at.beat2),
          since = n ? u - [at.beat, at.beat2][n - 1] : 9,
          j = Math.exp(-since * 8);
        K.limbs = n ? "stiff" : "daze";
        K.sy = 1 + 0.35 * j * Math.cos(since * 30);
        K.sx = 1 - 0.25 * j * Math.cos(since * 30);
        if (u >= at.beat2) K.sx *= 1 - span(u, at.beat2 + 0.02, at.beat2 + 0.14);
        K.hide = u >= at.beat2 + 0.14;
        break;
      }
      case "bound":
        K.limbs = u < at.wrap ? "daze" : u < at.yank ? "stiff" : u < at.drop ? "kick" : "limp";
        if (u >= at.wrap) K.limbs = u < at.drop + 0.35 ? "bundle" : "limp";
        K.tilt = u < at.yank ? sway : -back * Math.min(1.45, (u - at.yank) * 5);
        K.y = u < at.yank ? 0 : 0.14;
        break;
      case "carried":
      case "taken":
        if (u < at.grab) {
          K.limbs = "cower";
          break;
        }
        // by the scruff: it runs for a while yet, on nothing
        K.limbs = u < at.away + 0.7 ? "kick" : "limp";
        K.tilt = 0.75 + Math.sin(u * 8) * 0.16;
        break;
      case "eaten":
        if (u < at.snap) K.limbs = "cower";
        else if (u < at.toss) {
          K.limbs = "kick";
          K.tilt = 0.9 + Math.sin(u * 22) * 0.2;
        } else {
          K.limbs = "sprawl";
          K.quick = 90;
          K.tilt = 0.9 + (u - at.toss) * 13;
          K.s = mix(1, 0.45, span(u, at.gulp - 0.16, at.gulp));
          K.hide = u >= at.gulp;
        }
        break;
      case "swept":
        K.limbs = "sprawl";
        K.tilt = -f.dir * h.face * u * 11 * (1 - 0.4 * span(u, 0, 1));
        K.quick = 90;
        K.y = Math.abs(Math.sin(u * 7)) * 0.5 * (1 - span(u, 0.2, 1.2));
        break;
    }
    return K;
  }

  const tint = new GFX.Color();
  const dye = (o, hex, k) => {
    tint.set(hex);
    o[3] = mix(o[3], tint.r, k);
    o[4] = mix(o[4], tint.g, k);
    o[5] = mix(o[5], tint.b, k);
  };

  /** The rest of the picture, once the puppet has its pose. `rig`: { puppet, flip, lean, root }. */
  function draw(f, h, rig, dt) {
    if (!f.on) return;
    root.visible = true;
    for (const o of root.children) o.visible = false; // (each end puts up what it needs)
    const u = f.t,
      at = f.at,
      ax = rig.root.position.x,
      ay = rig.root.position.y,
      puppet = rig.root;
    for (const m of [copy, sheet]) m.position.set(ax, ay, 0);
    /** The copy takes the puppet's place, where it is now. */
    const swap = (first) => {
      if (!s.took) {
        s.took = { x: ax, y: ay };
        take(rig);
        first?.();
      }
      copy.position.set(s.took.x, s.took.y, 0);
      puppet.visible = false;
    };
    const put = (o, x, y, a = 0, k = 1) => {
      o.visible = true;
      o.position.x = x;
      o.position.y = y;
      o.rotation.z = a;
      o.scale.setScalar(k);
    };
    const thud = (p) => scraps(s.took.x + p.x, s.took.y + 0.05, { n: 4, colors: DUST, speed: 2, up: 1, size: 0.08, life: 0.45 }); // prettier-ignore
    switch (f.way) {
      case "drown": {
        // everything under the surface is gone; the fur next to it has begun to drink
        take(rig);
        const line = f.surface - ay,
          soak = 0.1 + 0.75 * span(u, 0.2, at.under);
        lay((o) => {
          const deep = o[1] - line;
          if (deep < 0) {
            o[1] = line - 0.02;
            o[2] = -0.02;
          }
          dye(o, SUMI, 0.94 * (1 - span(deep, soak * 0.35, soak)));
        });
        puppet.visible = false;
        copy.visible = u < at.under + 0.55;
        break;
      }
      case "sliced":
      case "cut": {
        if (u < at.part) break;
        const slope = f.a * f.dir,
          down = -Math.sign(slope);
        swap(() => {
          const a = slope;
          cut(0, 0.5, a, 1);
          sort((p) =>
            p.id
              ? { top: true, vx: 0, lie: 0.24, thud }
              : { vx: 0, lie: 0.16, wait: 0.34, vy: 0, va: down * 2.6, thud },
          );
        });
        const top = pieces[1],
          low = pieces[0],
          k = u - at.part;
        if (top && k < 0.3) {
          // down along the cut, slowly at first
          const go = k * k * 7;
          top.x = top.cx + down * go * Math.cos(slope);
          top.y = top.cy + down * go * Math.sin(slope);
          top.vx = down * 2;
          top.vy = -1;
          top.va = -down * 3.2;
        } else drift(dt);
        if (low && low.y < low.cy - 0.02) low.a = clamp(low.a, -1.5, 1.5);
        if (top) top.a = clamp(top.a, -1.7, 1.7);
        lay();
        break;
      }
      case "shreds":
      case "thorns":
      case "ice": {
        const when = f.way === "ice" ? at.shatter : f.way === "thorns" ? at.tear : at.part;
        if (f.way === "ice" && u < when) {
          const k = ease(span(u, 0, 0.22)),
            crack = span(u, at.crack, at.shatter);
          put(block, ax, ay, 0);
          block.scale.set(0.4 + 0.6 * k, k, 1);
          block.material.opacity = 0.2 + 0.2 * k;
          cracks.visible = crack > 0;
          cracks.position.x = ax;
          cracks.position.y = ay;
          cracks.material.opacity = Math.min(1, crack * 3);
          cracks.scale.setScalar(0.4 + 0.6 * Math.min(1, crack * 2));
        }
        if (u < when) break;
        swap(() => {
          const r = rng(Math.floor(ax * 7) + 1);
          if (f.way === "shreds") {
            cut(0, 0.62, 0.5, 1);
            cut(0, 0.42, -0.62, 2);
            cut(0.02, 0.5, 1.45, 4);
            cut(-0.05, 0.22, 0.12, 8);
          } else if (f.way === "thorns") {
            cut(-0.1, 0.4, 1.2, 1);
            cut(0.16, 0.5, 1.75, 2);
          } else {
            cut(0, 0.75, 0.25, 1);
            cut(0, 0.4, -0.35, 2);
            cut(0.05, 0.5, 1.3, 4);
            cut(-0.12, 0.5, 1.9, 8);
          }
          sort((p, i) => {
            const out = Math.atan2(p.y - 0.45, p.x);
            if (f.way === "ice")
              return { vx: Math.cos(out) * (2 + r() * 3), vy: 2 + Math.sin(out) * 3 + r() * 2, va: (r() - 0.5) * 14, thud, lie: 0.06 + r() * 0.05 }; // prettier-ignore
            return { light: true, ph: r() * 6, vx: Math.cos(out) * (0.5 + r()), vy: 1.2 + r() * 2.2, vt: 2 + r() * 4, wait: i * 0.025, lie: 0.04 + r() * 0.04 }; // prettier-ignore
          });
        });
        drift(dt);
        lay(f.way === "ice" ? (o) => dye(o, "#d2f0ff", 0.74) : null);
        break;
      }
      case "melt":
      case "blotted": {
        const drops = f.way === "blotted",
          black = drops || f.black;
        if (drops && u < at.blot) {
          const k = span(u, 0, at.blot);
          put(drop, ax, ay + 0.6 + 5.4 * (1 - k * k), 0, 1.15);
        }
        const from = drops ? at.blot : at.run;
        const run = span(u, from, from + 0.85),
          colour = black ? SUMI : f.kind === "gold" ? "#eda51f" : "#5a25c4",
          dyed = drops ? span(u, from, from + 0.05) : span(u, 0, 0.4),
          // where it was hit it is wet first
          [wx, wy] = f.vx === undefined ? [0, -1] : [f.vx, f.vy];
        swap();
        lay((o, x, y, _, i) => {
          // it runs from the top down, thin threads ahead of the rest, into a pool at its feet
          const thread = 0.5 + 0.5 * Math.sin(x * 19 + 1.3) * Math.cos(x * 7),
            q = ease(clamp(run * 1.55 - 0.45 * (1 - y / 1.3) - 0.12 * thread, 0, 1));
          const left = o[1] * (1 - q) + 0.035 * (1 + ((i * 7) % 5) * 0.2) * q;
          o[1] = Math.max(0.01, left - 0.22 * thread * Math.sin(q * Math.PI) * Math.min(1, o[1]));
          o[0] = o[0] * (1 + 0.95 * q * q) + Math.sin(y * 11) * 0.03 * q;
          o[2] *= 1 - q * 0.8;
          dye(
            o,
            colour,
            clamp(dyed * (drops ? 1.7 : 2.2) - (drops ? 0 : 0.6 + 0.9 * (x * wx + (y - 0.5) * wy)), 0, 0.93),
          );
        });
        if (run > 0.05 && run < 0.9 && (s.drip = (s.drip || 0) - dt) < 0) {
          s.drip = 0.05;
          scraps(ax + (Math.random() - 0.5) * 0.5, ay + 0.75 * (1 - run) + 0.1, { n: 1, colors: black ? DROPS : f.kind === "gold" ? GOLD : VIOLET, speed: 0.4, up: 0, size: 0.09, life: 0.5, grav: 16, flutter: 0.2 }); // prettier-ignore
        }
        break;
      }
      case "struck": {
        // its colours go first, and it is only a drawing; then somebody thinks better of it
        swap();
        const fade = span(u, 0, at.stroke - 0.1),
          gone = span(u, at.stroke2 + 0.35, at.stroke2 + 0.85);
        lay((o, x, y, _, i) => {
          const l = 0.3 * o[3] + 0.59 * o[4] + 0.11 * o[5],
            k = clamp(fade * 1.8 - 0.8 * (1 - y / 1.2), 0, 1);
          for (const c of [3, 4, 5]) o[c] = mix(o[c], clamp(l * 1.5, 0.05, 0.85), k);
          o[2] *= 1 - 0.9 * k; // (flat on the page)
          if (!gone) return;
          // (and it comes off the page in flakes, a facet at a time)
          const tri = Math.floor(i / 3),
            q = clamp(gone * 2 - ((tri * 37) % 100) / 100, 0, 1);
          o[0] += f.dir * q * q * 0.8 + Math.sin(tri) * q * 0.3;
          o[1] += q * q * 0.9 + Math.cos(tri * 1.7) * q * 0.2;
          if (q >= 1) o[0] = o[1] = o[2] = 0;
        });
        strokes.forEach((m, i) => {
          const k = span(u, i ? at.stroke2 : at.stroke, (i ? at.stroke2 : at.stroke) + 0.13);
          m.visible = k > 0;
          if (!k) return;
          const a = i ? -0.5 : 0.32;
          m.scale.set(Math.max(0.01, k), 1, 1);
          m.rotation.z = a;
          m.position.x = ax - Math.cos(a) * 1.35 * (1 - k);
          m.position.y = ay + 0.55 - Math.sin(a) * 1.35 * (1 - k);
          m.material.opacity = 0.95 * (1 - span(u, f.len - 0.25, f.len));
        });
        break;
      }
      case "pinned":
      case "arrows":
        arrows.forEach((q, i) => {
          const when = [at.hit, at.hit2, at.hit3][i],
            m = q[f.what] || q.wood;
          if (!(u >= when)) return; // (what is still on its way flies there by itself)
          // where on the puppet it sticks, and how it leans; it turns with the puppet
          const side = -f.dir * h.face, // (+1: it came from in front)
            px = [0.06, -0.04, 0.12][i] * side,
            py = [0.5, 0.34, 0.66][i],
            lean = [0.12, -0.2, 0.3][i] - Math.atan2(f.vy ?? 0, Math.abs(f.vx ?? 1));
          const q0 = rig.lean,
            c = Math.cos(q0.rotation.z),
            n = Math.sin(q0.rotation.z),
            X = q0.position.x + px * c - py * n,
            Y = q0.position.y + px * n + py * c;
          const quiver = Math.sin((u - when) * 70) * Math.exp(-Math.max(0, u - when) * 11) * 0.16;
          m.visible = true;
          m.scale.set(f.dir, 1, 1);
          m.position.x = ax + X * h.face;
          m.position.y = ay + Y;
          m.rotation.z = -f.dir * lean + quiver + (f.way === "pinned" ? 0 : q0.rotation.z * h.face);
        });
        break;
      case "snowball": {
        const k = span(u, 0, 0.55);
        put(ball, ax, ay + 0.2 * k + 0.36, rig.lean.rotation.z * h.face, 0.25 + 0.8 * ease(k));
        if (Math.abs(h.vx) > 1 && (s.puff = (s.puff || 0) - dt) < 0) {
          s.puff = 0.05;
          scraps(ax - f.dir * 0.3, ay + 0.08, { n: 2, colors: SNOW, speed: 2.2, up: 1.6, size: 0.1, life: 0.5 });
        }
        break;
      }
      case "unfold": {
        const from = at.beat2 + 0.12;
        if (u < from) break;
        if (!s.took) s.took = { x: ax, y: ay };
        const a = 1 - ease(span(u, at.beat3, at.beat3 + 0.2)),
          b = 1 - ease(span(u, at.beat3 + 0.16, at.beat3 + 0.38)),
          fall = u - at.beat3 - 0.42;
        unfolds(a, b, 0.05 + 0.03 * Math.sin(u * 9));
        // (folded in four it is as large as Kit was, and it opens round where Kit's middle was)
        let y = s.took.y + 0.62 + (a + b) * 0.14,
          x = s.took.x + (a * SIDE) / 4,
          turn = Math.sin(u * 10) * 0.05,
          tall = 1;
        if (fall > 0) {
          // from side to side, like the one leaf left
          const k = span(fall, 0, 0.95),
            w = Math.sin(fall * 6.2);
          x += w * 0.55;
          y = mix(y + 0.25 * Math.sin(k * Math.PI), s.took.y + 0.1, k * k);
          turn = Math.cos(fall * 6.2) * 0.42 * (1 - k);
          tall = mix(1, 0.13, ease(k));
        }
        put(sheet, x, y, turn);
        sheet.scale.set(0.12 + 0.88 * span(u, from, from + 0.12), tall, 1);
        sheet.position.z = 0.1;
        break;
      }
      case "bound":
        loops.forEach((m, i) => {
          const k = span(u, at.wrap - 0.05 + i * 0.07, at.wrap + 0.06 + i * 0.07);
          if (!k) return;
          const q0 = rig.lean,
            a = q0.rotation.z,
            py = 0.28 + i * 0.13;
          m.visible = true;
          m.scale.set(1.7 - 0.62 * k, 1, 1);
          m.position.x = ax + (q0.position.x - py * Math.sin(a)) * h.face;
          m.position.y = ay + q0.position.y + py * Math.cos(a);
          m.rotation.z = a * h.face + (i - 1) * 0.12;
        });
        break;
      case "batted": {
        const k = u - at.star;
        if (k > 0) s.star ??= { x: ax, y: ay + 0.1 };
        if (k > 0 && k < 0.42) {
          const b = Math.sin((k / 0.42) * Math.PI);
          put(star, s.star.x, s.star.y, k * 4, b * 0.75);
          gleam.visible = true;
          gleam.position.set(s.star.x, s.star.y, -4);
          star.position.z = -4;
          gleam.material.opacity = b * 0.9;
        } else star.visible = gleam.visible = false;
        break;
      }
      case "swept": {
        // the violet of the wave goes into the fur
        take(rig);
        const k = span(u, 0, 0.8);
        lay((o, x, y) => dye(o, "#4a1fa8", clamp(k * 1.6 - 0.6 * clamp(y, 0, 1), 0, 0.85)));
        puppet.visible = false;
        if ((s.puff = (s.puff || 0) - dt) < 0 && Math.abs(h.vx) > 2) {
          s.puff = 0.05;
          scraps(ax - f.dir * 0.2, ay + 0.2, { n: 2, colors: VIOLET, speed: 2.4, up: 2.2, size: 0.1, life: 0.5 });
        }
        break;
      }
    }
  }

  /** The moments of it, as they come. */
  function onEvent(e) {
    if (e.type !== "lastFall") return;
    const x = e.x,
      y = e.y,
      mid = y + 0.5,
      burst = (colors, n = 12, more = {}) =>
        scraps(x, mid, { n, colors, speed: 5, up: 2.5, size: 0.12, life: 0.7, ...more });
    const line = (turn, scale = 1.5) =>
      fx?.slash("cut", x, mid, e.dir, { color: "#fffdf4", life: 0.24, scale, turn, ink: true });
    switch (`${e.way} ${e.at}`) {
      case "drown gulp":
      case "drown gulp2":
        burst(DROPS, 7, { speed: 3, up: 4, size: 0.09 });
        break;
      case "drown under":
        for (let i = 0; i < 3; i++)
          fx?.ring(x + (i - 1) * 0.18, F?.surface ?? y, { color: "#cfd6f2", r0: 0.05, r1: 0.3 + i * 0.16, life: 0.5 + i * 0.22, flat: true, opacity: 0.7, blend: "normal" }); // prettier-ignore
        break;
      case "thorns prick":
        burst(FUR, 8);
        break;
      case "thorns tear":
      case "shreds part":
        burst(FUR, 18, { speed: 3, up: 2.5, grav: 5, flutter: 1.4, life: 1.2 });
        break;
      case "ice freeze":
        burst(ICE, 14, { speed: 3 });
        break;
      case "ice shatter":
        burst(ICE, 26, { speed: 7, up: 3.5, size: 0.17 });
        fx?.burst(x, mid, { color: "#dff6ff", size: 3, life: 0.2 });
        break;
      case "cut slash":
      case "sliced slash":
        line(F?.a ?? 0.42, 1.9);
        break;
      case "tossed up":
        fx?.ring(x, y + 0.1, { color: "#fff2d0", r1: 2, life: 0.3, flat: true, blend: "normal" });
        burst(DUST, 16, { speed: 5, up: 6 });
        break;
      case "tripped sweep":
        burst(DUST, 10, { speed: 4, up: 1.5 });
        burst(FUR, 5, { speed: 3 });
        break;
      case "knocked hit":
        fx?.burst(x, mid, { color: "#fff2d0", size: 1.6 + 1.4 * (F?.force ?? 0), life: 0.16 });
        burst(FUR, 8);
        if (F?.what === "stone") burst(STONE, 12, { speed: 5, up: 3, grav: 20 });
        break;
      case "tossed wall":
      case "tripped wall":
      case "knocked wall":
      case "pinned pin":
        fx?.burst(x + e.dir * 0.3, mid, { color: "#fff2d0", size: 1.8, life: 0.14 });
        burst(DUST, 9, { speed: 3.5 });
        break;
      case "tossed land":
      case "tripped land":
      case "knocked land":
        fx?.ring(x, y + 0.06, { color: "#e6d6b4", r1: 1.5, life: 0.32, flat: true, blend: "normal" });
        burst(DUST, 10, { speed: 3.6, up: 1.4 });
        break;
      case "tossed still":
      case "tripped still":
      case "knocked still":
        // (the light it carried goes up without it)
        scraps(x, y + 0.35, {
          n: 5,
          colors: GOLD,
          speed: 0.5,
          up: 1.2,
          size: 0.07,
          life: 0.9,
          grav: -2.5,
          flutter: 1.2,
        });
        break;
      case "sliced part":
      case "cut part":
        line(F?.a ?? 0.42, 1.0);
        burst(PAPER, 9, { speed: 2.4, up: 2, grav: 7 });
        break;
      case "shreds slash":
        line(0.5);
        break;
      case "shreds slash2":
        line(-0.62);
        break;
      case "shreds slash3":
        line(1.2);
        break;
      case "batted bat":
      case "flat crush":
        fx?.burst(x, mid, { color: "#fff2d0", size: 3.4, life: 0.18 });
        fx?.ring(x, y + 0.1, { color: "#fff2d0", r1: 2.6, life: 0.3, flat: e.way === "flat", blend: "normal", outline: e.way !== "flat" }); // prettier-ignore
        burst(DUST, 14, { speed: 6 });
        break;
      case "speared pierce":
        line(0, 1.2);
        burst(FUR, 10);
        break;
      case "pinned hit":
      case "arrows hit":
      case "arrows hit2":
      case "arrows hit3":
        burst(FUR, 6, { speed: 3.5 });
        break;
      case "snowball roll":
        burst(SNOW, 16);
        break;
      case "snowball stop":
        burst(SNOW, 10, { speed: 3 });
        break;
      case "unfold beat":
      case "unfold beat2":
      case "unfold beat3":
        fx?.ring(x, mid, { color: "#fff2d0", r0: 0.4, r1: 2, life: 0.3, blend: "normal", outline: true });
        burst(PAPER, 5, { speed: 3 });
        break;
      case "bound wrap":
        burst(["#5b5a6e", "#cfc8b4"], 8, { speed: 3 });
        break;
      case "bound drop":
        burst(DUST, 9, { speed: 3 });
        break;
      case "carried grab":
        burst(["#231d30", "#46406a"], 9, { speed: 3, grav: 4, flutter: 1.5, life: 1.2 });
        break;
      case "taken grab":
        burst(["#f4f1ea", "#b9b3c6", "#6b6580"], 16, { speed: 4, grav: 4, flutter: 1.5, life: 1.3 });
        break;
      case "eaten snap":
        burst(FUR, 12);
        fx?.burst(x, mid, { color: "#fff2d0", size: 2.4, life: 0.15 });
        break;
      case "eaten gulp":
        burst(FUR, 7, { speed: 1.6, grav: 4, flutter: 1.5, life: 1.3 });
        break;
      case "blotted blot":
        burst(DROPS, 22, { speed: 6, up: 3, size: 0.15 });
        fx?.blot(x, y, { n: 5, size: 1, wide: 1.2 });
        break;
      case "melt soak": {
        const c = F?.black ? DROPS : e.kind === "gold" ? GOLD : VIOLET;
        burst(c, 16, { speed: 6 });
        scraps(x + (F?.vx ?? 0) * 0.4, mid, { n: 9, colors: c, speed: 3, up: 2, size: 0.1, life: 0.6, grav: 16 });
        break;
      }
      case "melt run":
        fx?.blot(x, y, { n: 4, size: 0.8, color: F?.black ? SUMI : e.kind === "gold" ? "#eda51f" : "#4a1fa8" });
        break;
      case "swept sweep":
        burst(VIOLET, 18);
        break;
      case "struck stroke":
      case "struck stroke2":
        burst(DROPS, 8, { speed: 4 });
        break;
    }
  }

  return { hold, draw, onEvent, clear };
}
