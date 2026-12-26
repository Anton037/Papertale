// Where a fighter was freed, something grows. It had stood there under the ink, on paper nothing would grow on; now a few
// wild flowers of the page's own colours push up out of the ground, one after the other, and stay. They nod in the
// wind and bend aside as Kit runs through. If Kit falls and the fighter stands there again, they are gone.
import * as GFX from "../engine/index.js";
import { cellAt } from "../game/world.js";
import { clamp, creatureMat, damp, foldGeometry } from "./origami.js";

const PLACES = 12, // this many places on a page (the one furthest from Kit gives way)
  EACH = 4, // flowers at one place
  AT = [-0.52, 0.34, -0.12, 0.72], // where they stand round it...
  TALL = [0.92, 1.12, 0.74, 0.62], // ...and how tall they get
  GROWS = 0.55;

function stalk() {
  return foldGeometry([
    { p: [[-0.028, 0], [0.028, 0], [0.02, 0.66], [-0.02, 0.66]], c: "#5f8f3c" }, // prettier-ignore
    { p: [[0, 0.08], [0.25, 0.42], [0.2, 0.12]], c: "#7fae58" }, // prettier-ignore
    { p: [[0, 0.16], [-0.23, 0.46], [-0.2, 0.18]], c: "#6c9c50" }, // prettier-ignore
  ]);
}
/** Five creased petals: white, each flower tints them. The heart is a darker shade of the same. */
function head() {
  const F = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3,
      c = Math.cos(a),
      s = Math.sin(a),
      at = (u, v) => [c * u - s * v, s * u + c * v];
    F.push({ p: [at(0, 0), at(0.15, 0.1), at(0.25, 0)], c: "#ffffff" });
    F.push({ p: [at(0, 0), at(0.25, 0), at(0.15, -0.1)], c: "#d9d2da" });
  }
  F.push({ p: Array.from({ length: 6 }, (_, i) => [Math.cos(i * 1.047) * 0.06, Math.sin(i * 1.047) * 0.06]), c: "#8a6a4a", z: 0.02 }); // prettier-ignore
  return foldGeometry(F);
}

export function createRegrow(root, G, { petals, bare = () => false, mat = creatureMat() }) {
  const n = PLACES * EACH,
    stalks = new GFX.InstancedMesh(stalk(), mat, n),
    heads = new GFX.InstancedMesh(head(), mat, n),
    colors = petals.map((c) => new GFX.Color(c)),
    o = new GFX.Object3D(),
    places = [];
  for (const q of [stalks, heads]) {
    q.count = 0;
    q.frustumCulled = false;
    q.castShadow = false;
    root.add(q);
  }

  /** `e` was beaten: in `wait` seconds flowers come up where its body lies then. */
  function grow(e, wait = 0) {
    if (places.some((p) => p.e.id === e.id)) return;
    if (places.length >= PLACES) {
      const far = (p) => Math.abs((p.x ?? p.e.x) - G.hero.x);
      places.splice(places.indexOf(places.reduce((a, b) => (far(b) > far(a) ? b : a))), 1);
    }
    places.push({ e, t: -wait, x: null, y: 0, flowers: null });
  }
  function settle(p) {
    // (nothing grows on ice, on boards, in the air or in a pool)
    const row = Math.floor(p.e.y - 0.5);
    p.x = p.e.x;
    p.y = p.e.y;
    p.flowers = AT.map((dx, i) => ({ x: p.x + dx, i, lean: 0 })).filter(
      (f) =>
        !p.e.fall?.gone &&
        cellAt(G.L, Math.floor(f.x), row) === "#" &&
        cellAt(G.L, Math.floor(f.x), row + 1) !== "#" &&
        !bare(f.x, p.y),
    );
  }

  function update(dt, t) {
    let k = 0;
    const h = G.hero;
    for (let i = places.length - 1; i >= 0; i--) {
      const p = places[i];
      // (after a fall of Kit's the fighters are made anew)
      const e = G.foes.find((q) => q.id === p.e.id);
      if (!e?.dead) {
        places.splice(i, 1);
        continue;
      }
      p.t += dt;
      if (p.t < 0) continue;
      if (!p.flowers) settle(p);
      if (Math.abs(p.x - h.x) > 30) continue;
      for (const f of p.flowers) {
        const q = clamp((p.t - f.i * 0.13) / GROWS, 0, 1);
        if (!q) continue;
        // up past its height and back, and only then does it open
        const up = 1 + 2.4 * (q - 1) ** 3 + 1.4 * (q - 1) ** 2,
          open = clamp((p.t - f.i * 0.13 - 0.3) / 0.4, 0, 1),
          d = f.x - h.x,
          near = Math.abs(h.y - p.y) < 1 ? clamp(1 - Math.abs(d) / 0.8, 0, 1) : 0;
        f.lean = damp(f.lean, -Math.sign(d || 1) * near * 0.6, 10, dt);
        const s = TALL[f.i],
          a = f.lean + Math.sin(t * 1.6 + f.x * 1.3) * 0.06;
        o.position.set(f.x, p.y - 0.02, f.i % 2 ? 0.5 : -0.35);
        o.rotation.z = a;
        o.scale.set(s * (f.i % 2 ? -1 : 1), s * up, s);
        o.updateMatrix();
        stalks.setMatrixAt(k, o.matrix);
        o.position.set(
          f.x - Math.sin(a) * 0.66 * s * up,
          p.y - 0.02 + Math.cos(a) * 0.66 * s * up,
          o.position.z + 0.03,
        );
        o.rotation.z = a + (1 - open) * 1.4;
        o.scale.setScalar(Math.max(0.01, 1.05 * open * (1 + Math.sin(open * Math.PI) * 0.3)));
        o.updateMatrix();
        heads.setMatrixAt(k, o.matrix);
        heads.setColorAt(k, colors[(f.i + Math.floor(p.x)) % colors.length]);
        k++;
      }
    }
    stalks.count = heads.count = k;
    stalks.visible = heads.visible = k > 0;
  }
  return { grow, update, places };
}
