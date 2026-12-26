// What crosses the sky now and then: a wedge of paper cranes by day (snow geese over the ridge, crows over the marsh),
// and paper lanterns rising at night. One mesh for each, drawn only while it is in view; the birds' wings are folded
// anew every frame in their own corners. They fly through the world, not along with the camera: Kit runs past them. Over a chapter that is won back its Guardian flies its rounds: ahead of the flock by day, and alone among the stars at night.
import * as GFX from "../engine/index.js";
import { Cut } from "./backdrop.js";
import { rng } from "./paper.js";

const Z = -19.5; // (just before the clouds)
const BIRDS = 7;
// a bird from back to front: which colour each piece takes, and how many corners it has
const PARTS = [["shade", 4], ["shade", 4], ["tip", 4], ["leg", 4], ["body", 6], ["body", 5], ["beak", 3], ["wing", 4], ["wing", 4], ["tip", 4]]; // prettier-ignore
const CORNERS = PARTS.reduce((n, p) => n + p[1], 0);
const FLOCK = {
  crane: {
    body: "#fffaf0",
    wing: "#f4ead8",
    shade: "#d9cdbd",
    tip: "#4a4150",
    leg: "#5a4a48",
    beak: "#c98d4a",
    neck: 0.95,
    legs: 0.8,
    size: 1.5,
    beat: 5,
  },
  goose: {
    body: "#e9eef6",
    wing: "#cfd9e8",
    shade: "#b2bfd3",
    tip: "#5d6980",
    leg: "#8d8278",
    beak: "#c98d4a",
    neck: 0.62,
    legs: 0.1,
    size: 1.25,
    beat: 7,
  },
  crow: {
    body: "#3a3042",
    wing: "#352b3e",
    shade: "#2c2433",
    tip: "#2c2433",
    leg: "#2c2433",
    beak: "#2c2433",
    neck: 0.3,
    legs: 0.15,
    size: 1.1,
    beat: 8.5,
  },
};
const flockOf = (id) => FLOCK[id === "1-3" ? "crow" : id[0] === "2" ? "goose" : "crane"];

/** A long feathered wing from the shoulder at 0,0 up: `n` quills that fan out from front to back. */
function quills(cut, n, long, wide, lean, main, tip, z) {
  for (let i = n - 1; i >= 0; i--) {
    const k = i / (n - 1),
      x = wide * (0.5 - k),
      l = long * (1 - 0.55 * k * k),
      tx = x - lean - k * wide * 0.7,
      w = wide / n;
    cut.add([[x - w, 0], [x + w, 0], [tx + w * 0.9, l * 0.8], [tx - w * 0.2, l], [tx - w, l * 0.78]], i % 2 ? main[1] : main[0], z + k * 0.02, 0); // prettier-ignore
    cut.add([[tx + w * 0.9, l * 0.8], [tx - w * 0.2, l], [tx - w, l * 0.78], [tx - w * 0.8, l * 0.68], [tx + w * 0.8, l * 0.68]], tip, z + k * 0.02 + 0.01, 0); // prettier-ignore
  }
}
/** The freed Guardian, seen from the side and flying to the right: its body, and two wings to beat. */
function guardian(chapter, mat) {
  const g = new GFX.Group(),
    cut = new Cut(3),
    near = new Cut(3),
    far = new Cut(3);
  // (every piece of the body lies on a slightly larger one of ink: white paper against a white mountain)
  const body = {
    add(pts, color, z) {
      const x = pts.reduce((n, p) => n + p[0], 0) / pts.length,
        y = pts.reduce((n, p) => n + p[1], 0) / pts.length;
      const out = ([a, b]) => [a + Math.sign(a - x) * 0.06, b + Math.sign(b - y) * 0.06];
      cut.add(pts.map(out), "#3a3042", -0.04, 0);
      cut.add(pts, color, z, 0);
    },
  };
  if (chapter === "1") {
    // the Heron: neck drawn out, teal crest, long legs behind
    body.add([[-1.2, 0.02], [-3.5, -0.32], [-3.55, -0.42], [-1.2, -0.16]], "#c98d4a", -0.02); // prettier-ignore
    body.add([[-1.9, 0.2], [-1.2, 0.3], [0.2, 0.42], [1.1, 0.24], [1.1, -0.12], [0.2, -0.42], [-0.9, -0.3]], "#fffdf6", 0); // prettier-ignore
    body.add([[0.8, 0.28], [1.7, 0.62], [2.5, 0.72], [2.6, 0.5], [1.8, 0.36], [1.05, -0.08]], "#fffdf6", 0.01); // prettier-ignore
    body.add([[2.4, 0.86], [2.75, 0.88], [2.95, 0.7], [2.7, 0.48], [2.4, 0.52]], "#fffdf6", 0.02); // prettier-ignore
    body.add([[2.9, 0.76], [3.95, 0.56], [2.85, 0.56]], "#e79a3c", 0.03); // prettier-ignore
    body.add([[2.75, 0.86], [2.4, 0.84], [1.45, 1.12], [2.35, 0.7]], "#2f7f86", 0.03); // prettier-ignore
    body.add([[0.9, 0.3], [1.2, 0.36], [1.25, -0.1], [0.95, -0.2]], "#c8402f", 0.04); // prettier-ignore
    quills(near, 6, 3.1, 1.7, 0.7, ["#fffdf6", "#e6eef0"], "#3f6f80", 0.05);
    quills(far, 6, 3.1, 1.7, 0.7, ["#d3dfe4", "#c6d5dc"], "#365f70", -0.06);
  } else {
    // the Owl: a round head, a short fan of a tail, broad barred wings
    body.add([[-1.0, 0.1], [-2.2, 0.36], [-2.4, 0.05], [-2.2, -0.28], [-1.0, -0.2]], "#cddbea", -0.01); // prettier-ignore
    body.add([[-1.5, 0.16], [-0.6, 0.44], [0.6, 0.46], [1.1, 0.2], [1.0, -0.3], [0.2, -0.52], [-0.8, -0.36]], "#fbfdff", 0); // prettier-ignore
    body.add([[0.8, 0.48], [1.1, 0.72], [1.55, 0.66], [1.8, 0.3], [1.65, -0.08], [1.2, -0.24], [0.8, -0.1]], "#ffffff", 0.02); // prettier-ignore
    body.add([[0.95, 0.6], [0.92, 1.0], [1.25, 0.7]], "#8ba3c8", 0.03); // prettier-ignore
    body.add([[1.4, 0.42], [1.58, 0.46], [1.62, 0.28], [1.46, 0.24]], "#f0b13c", 0.04); // prettier-ignore
    body.add([[1.74, 0.24], [2.0, 0.06], [1.7, 0.04]], "#3a3042", 0.04); // prettier-ignore
    quills(near, 7, 2.7, 2.3, 0.3, ["#ffffff", "#dfe9f5"], "#7f93b8", 0.05);
    quills(far, 7, 2.7, 2.3, 0.3, ["#ccd9ea", "#bccbe0"], "#6d80a4", -0.06);
  }
  const wings = [near, far].map((c, i) => {
    const m = new GFX.Mesh(c.geometry(), mat);
    m.position.set(i ? 0.35 : 0, 0.18, 0);
    g.add(m);
    return m;
  });
  g.add(new GFX.Mesh(cut.geometry(), mat));
  return { g, wings };
}

/** `D`: how far the camera is from the play line, `halfH`: half the view's height there, `won`: its Guardian is free. */
export function createSkyfolk(root, stage, id, { D, halfH, won = false }) {
  const q = rng(id.charCodeAt(2) * 97 + id.charCodeAt(0));
  const scale = 1 - Z / D;
  const flame = new GFX.UnlitMaterial({ vertexColors: true, fog: false, side: GFX.DOUBLE });

  // ---------- the flock ----------
  const f = flockOf(id);
  const pos = new Float32Array(BIRDS * CORNERS * 3),
    col = [],
    ix = [];
  const birds = [];
  for (let i = 0; i < BIRDS; i++) {
    let at = i * CORNERS;
    for (const [part, n] of PARTS) {
      const c = new GFX.Color(f[part]);
      for (let k = 0; k < n; k++) col.push(c.r, c.g, c.b);
      for (let k = 2; k < n; k++) ix.push(at, at + k - 1, at + k);
      at += n;
    }
    const row = Math.ceil(i / 2),
      side = i % 2 ? 1 : -1;
    birds.push({ x: -row * 2.7 - q() * 0.7, y: side * row * 0.95 + q() * 0.4, p: q() * 0.9 + row * 0.5 });
  }
  const geo = new GFX.Geometry();
  const corners = new GFX.Attribute(pos, 3);
  geo.setAttribute("position", corners);
  geo.setAttribute("color", new GFX.Attribute(col, 3));
  geo.setIndex(ix);
  // (see-through only in name: a solid sheet is poured into the shared bucket once and can't move its corners)
  const wings = new GFX.UnlitMaterial({ vertexColors: true, fog: false, side: GFX.DOUBLE, transparent: true });
  const flock = new GFX.Mesh(geo, wings);
  // its corners move every frame, so the room it needs is measured once, at its widest
  pos.set([-20, -5, -1, 20, 5, 1]);
  geo.bounds();
  flock.visible = false;
  root.add(flock);
  function beatWings(t, dir) {
    let k = 0;
    const s = f.size;
    for (const b of birds) {
      const bob = Math.sin(t * f.beat + b.p),
        y = b.y + Math.sin(t * 0.6 + b.p * 3) * 0.25 - bob * 0.09;
      const put = (a, c, z) => {
        pos[k++] = (b.x + a * s) * dir;
        pos[k++] = y + c * s;
        pos[k++] = z;
      };
      // a few beats, then a glide on level wings
      const glide = Math.max(0, Math.sin(t * 0.7 + b.p)),
        beat = 1 - glide * 0.85;
      // a wing: a broad arm from the shoulder and a hand with dark ends, which lags behind the arm as it beats. The far
      // one is always seen a good way over the near one, so that there are two, and a bird between them
      const wing = (far) => {
        const z = far ? -0.1 : 0.1,
          a1 = (far ? 0.75 : 0.1) + bob * beat * (far ? 0.4 : 0.6),
          a2 = a1 - 0.12 + Math.sin(t * f.beat + b.p - 0.9) * beat * 0.4,
          ex = 0.02 + (far ? 0.12 : -0.08),
          ey = 0.05 + Math.sin(a1) * 0.62,
          hx = ex - 0.32 - Math.cos(a2) * 0.12,
          hy = ey + Math.sin(a2) * 0.66;
        put(0.3, 0.08, z); // the arm: front, back, and its bend
        put(-0.3, 0.05, z);
        put(ex - 0.42, ey - 0.06, z);
        put(ex + 0.2, ey, z);
        put(ex + 0.2, ey, z); // the hand
        put(ex - 0.42, ey - 0.06, z);
        const mx = ex + (hx - ex) * 0.66,
          my = ey + (hy - ey) * 0.66;
        put(mx - 0.38, my - 0.1, z);
        put(mx + 0.07, my, z);
        put(mx + 0.07, my, z); // its dark ends
        put(mx - 0.38, my - 0.1, z);
        put(hx - 0.34, hy - 0.08, z);
        put(hx - 0.04, hy, z);
      };
      wing(1);
      const n = f.neck,
        l = f.legs;
      put(-0.5, 0.05, 0); // legs, drawn out behind
      put(-0.5 - l, 0.02, 0);
      put(-0.5 - l, -0.02, 0);
      put(-0.45, -0.03, 0);
      put(0.4, 0.1, 0); // body
      put(0, 0.17, 0);
      put(-0.62, 0.05, 0);
      put(-0.4, -0.06, 0);
      put(0.02, -0.14, 0);
      put(0.36, -0.06, 0);
      put(0.32, 0.11, 0); // neck and head
      put(0.36, -0.03, 0);
      put(0.3 + n * 0.85, 0.07, 0);
      put(0.38 + n * 0.85, 0.13, 0);
      put(0.24 + n * 0.85, 0.18, 0);
      put(0.36 + n * 0.85, 0.15, 0.01); // beak
      put(0.33 + n * 0.85, 0.08, 0.01);
      put(0.58 + n * 0.85, 0.09, 0.01);
      wing(0);
    }
    corners.changed();
  }

  // ---------- lanterns let go into the night ----------
  const lamps = new Cut(5);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 3.1 + (q() - 0.5) * 2,
      y = (q() - 0.5) * 9,
      s = 0.5 + q() * 0.45;
    const P = (pts) => pts.map(([a, b]) => [x + a * s, y + b * s]);
    lamps.add(P([[-0.62, -0.7], [0.62, -0.7], [0.86, 0.5], [0.5, 1], [-0.5, 1], [-0.86, 0.5]]), "#e8743a", 0, 0); // prettier-ignore
    lamps.add(P([[-0.5, -0.7], [0.5, -0.7], [0.5, 0.2], [0, 0.6], [-0.5, 0.2]]), "#ffc46a", 0.02, 0); // prettier-ignore
    lamps.add(P([[-0.24, -0.7], [0.24, -0.7], [0.16, -0.2], [0, 0.05], [-0.16, -0.2]]), "#fff3c8", 0.04, 0); // prettier-ignore
  }
  const lanterns = new GFX.Mesh(lamps.geometry(), flame);
  lanterns.visible = false;
  root.add(lanterns);

  // ---------- the freed Guardian on its rounds ----------
  const white = new GFX.UnlitMaterial({ vertexColors: true, fog: false, side: GFX.DOUBLE }),
    bright = new GFX.Color("#ffffff");
  const lord = won ? guardian(id[0], white) : null;
  if (lord) {
    lord.g.visible = false;
    root.add(lord.g);
  }

  for (const m of [flock, lanterns, lord?.g]) m?.scale.setScalar(scale * 0.4);
  let wait = 7 + q() * 9,
    go = null,
    alone = false,
    last = 0,
    seenX = 0;
  return {
    update(t) {
      const dt = Math.max(0, t - last);
      last = t;
      const M = stage.mood,
        v = stage.view;
      const ran = dt > 0 ? (v.x - seenX) / dt : 0; // how fast the view goes along the page
      seenX = v.x;
      if (!M) return;
      wings.color.set(M.light);
      white.color.set(M.light).lerp(bright, M.orb[2] > 0.3 ? 0.65 : 0.3); // (moonlight on white paper)
      const night = M.orb[2] > 0.3;
      const hw = stage.halfW() * scale,
        reach = hw + 13;
      if (!go) {
        if ((wait -= dt) > 0) return;
        const side = q() < 0.5 ? -1 : 1,
          // (they come toward a Kit that runs, else they would never catch up)
          dir = Math.abs(ran) > 2 ? -Math.sign(ran) : side;
        // where in the world they set out, and how fast they go
        go = { t: 0, dir, night, h: 0.55 + q() * 0.25, x: v.x + hw * (q() - 0.5) * 0.9, y: v.y - (2.3 * -Z) / D, long: night ? 44 : 26 }; // prettier-ignore
        // (by night the lanterns and the Guardian take turns, the Guardian first)
        alone = night && !!lord && !alone;
        if (alone) Object.assign(go, { night: false, long: 26 });
        flock.visible = !night;
        lanterns.visible = go.night;
        if (lord) lord.g.visible = !go.night;
        if (!go.night) go.x = v.x - dir * reach;
        go.pace = (reach * 2) / go.long;
      }
      go.t += dt;
      const k = go.t / go.long,
        at = go.night ? go.x : go.x + go.dir * go.pace * go.t;
      // (over when they are out of sight, on whichever side)
      if ((go.night && k >= 1) || Math.abs(at - v.x) > reach + 1) {
        go = null;
        flock.visible = lanterns.visible = false;
        if (lord) lord.g.visible = false;
        wait = 14 + q() * 20;
        return;
      }
      if (go.night) {
        lanterns.position.set(at + (k - 0.5) * 9, go.y + (-0.5 + k * 2.1) * halfH * scale, Z);
        lanterns.rotation.z = Math.sin(t * 0.4) * 0.05;
      } else {
        flock.position.set(at, go.y + (go.h + Math.min(1, k) * 0.12) * halfH * scale, Z);
        if (flock.visible) beatWings(t, go.dir);
        if (lord) {
          // slow, deep beats, then a glide on spread wings
          const s = scale * 0.4 * 0.8,
            glide = Math.max(0, Math.sin(t * 0.5)) ** 2,
            up = Math.sin(t * 2.6) * (1 - glide * 0.8) * 0.62 + 0.3;
          lord.g.position.copy(flock.position);
          lord.g.position.x += go.dir * scale * (alone ? 0 : 1.9);
          lord.g.position.y += (Math.sin(t * 0.6) * 0.2 - Math.sin(t * 2.6) * (1 - glide) * 0.1) * scale;
          lord.g.scale.set(s * go.dir, s, s);
          lord.g.rotation.z = go.dir * 0.05;
          lord.wings.forEach((w, i) => (w.scale.y = Math.abs(up + i * 0.12) < 0.06 ? 0.06 : up + i * 0.12));
        }
      }
    },
  };
}
