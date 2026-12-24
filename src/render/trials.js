// What a page's own rule looks like (see game/trials.js): the drum's red and gold planks, the duel grounds with their
// banners and the walls of ink that shut them, and the ink that climbs the tower.
import * as GFX from "../engine/index.js";
import { card, paperMat, rectPts, rng } from "./paper.js";
import { hinge, vivid } from "./batch.js";
import { KIN, SHU, SHU_D, SUMI, WASHI, crest } from "./motifs.js";
import { into } from "./props.js";
import { Snip } from "./snip.js";
import { clamp } from "./origami.js";

const smooth = (k) => k * k * (3 - 2 * k);
/** The drum's two paints: how each looks awake, what is left of it asleep, and its mark (told apart without colour). */
const PAINT = {
  p: { body: "#e2503a", glow: "#ff5a36", dry: "#c4674f", light: "#ffd98a" },
  d: { body: "#f0b63c", glow: "#ffb020", dry: "#b98a34", light: "#fff3cf" },
};

export function createTrials({ G, L, snow, still, root, anims, front }) {
  planks();
  G.rings.forEach(ring);
  if (G.tide) {
    tower(G.tide);
    well(G.tide);
  }

  // ---------- planks painted for the drum: one fat stroke each, whole on its own beats and an outline between ----------
  function planks() {
    for (let k = 0; k < L.cells.length; k++) {
      const c = L.cells[k];
      if ((c !== "p" && c !== "d") || (k % L.w && L.cells[k - 1] === c)) continue;
      let n = 1;
      while (L.cells[k + n] === c && (k + n) % L.w) n++;
      plank(c, k % L.w, Math.floor(k / L.w) + 1, n);
    }
  }
  function plank(c, x, top, n) {
    const P = PAINT[c],
      q = rng(x * 3 + top * 7);
    {
      const s = new Snip();
      for (let i = 0; i < n * 2; i++) {
        const a = x + q() * (n - 0.5),
          y = top - 0.12 - q() * 0.14;
        s.strip(a, y, Math.min(x + n, a + 0.25 + q() * 0.4), y + 0.02, 0.05, P.dry, 0.5, 0.012);
      }
      for (let i = 0; i < n; i++)
        for (const y of [-0.02, -0.38]) s.strip(x + i + 0.12, top + y, x + i + 0.72, top + y, 0.07, P.dry, 0.52, 0.012);
      still(s.mesh());
    }
    const g = new GFX.Group(),
      pts = [
        [0, 0],
        [n, 0],
      ];
    for (let i = 0; i <= n * 3; i++) pts.push([n - i / 3, -0.28 - (i % 2 ? 0.1 : 0)]);
    const body = card(pts, P.body, {
      depth: 2.1,
      amp: 0,
      edge: false,
      mat: paperMat(P.body, { emissive: P.glow, emissiveIntensity: 0.5 }),
    });
    body.position.z = -1.3;
    g.add(body);
    const s = new Snip();
    s.strip(0, -0.02, n, -0.02, 0.05, P.light, 0.815);
    // (one spot for the first beat, two for the second)
    for (let i = 0; i < (c === "p" ? 1 : 2); i++)
      s.dot(n / 2 + (c === "p" ? 0 : i ? 0.22 : -0.22), -0.17, 0.085, P.light, 0.816, 0.085, 9);
    g.add(s.mesh());
    g.position.set(x, top, 0);
    root.add(hinge(vivid(g)));
    let up = 0;
    anims.push((t, dt) => {
      const on = L.on[c];
      up = clamp(up + (on ? dt : -dt) / 0.12, 0, 1);
      // about to go: it shakes from the warning knock on
      const going = G.drum && !G.steady && on && G.drum.turn !== c ? 1 : 0;
      g.visible = up > 0.01;
      g.scale.set(1, Math.max(0.02, smooth(up)), 1);
      g.position.set(x + going * Math.sin(t * 70 + x) * 0.05, top, 0);
    });
  }

  // ---------- a duel ground: a banner at each end with a rope between its posts, and walls of ink once it shuts ----------
  function ring(r, i) {
    for (const [at, dir] of [
      [r.x0 + 0.5, 1],
      [r.x1 - 0.5, -1],
    ]) {
      const g = new GFX.Group();
      g.add(card(rectPts(-0.08, 0, 0.16, 4.3), SHU_D, { depth: 0.12, amp: 0 }));
      const s = new Snip(),
        add = into(s, 0.13);
      add(rectPts(dir > 0 ? -0.12 : -0.95, 4.1, 1.07, 0.09), SUMI);
      const f = dir > 0 ? 0.06 : -0.92;
      s.flat(rectPts(f, 1.5, 0.86, 2.6), i % 2 ? "#2f3f6b" : SHU, 0.14);
      s.flat(rectPts(f, 1.5, 0.86, 0.14), KIN, 0.143);
      s.flat(rectPts(f, 3.9, 0.86, 0.12), KIN, 0.143);
      crest((p, c, z = 0) => s.flat(p, c, 0.146 + z), f + 0.43, 2.8, 0.3, WASHI, 0, i % 2 ? "#2f3f6b" : SHU);
      // a coil of rice straw round its foot
      for (let k = 0; k < 3; k++)
        s.strip(-0.3, 0.1 + k * 0.13, 0.3, 0.13 + k * 0.13, 0.12, k % 2 ? "#c9a456" : "#e6cb86", 0.2);
      g.add(s.mesh());
      g.position.set(at, r.y, -1.15);
      still(g);
      wall(r, at);
    }
  }
  function wall(r, at) {
    const g = new GFX.Group(),
      H = 9,
      cols = snow ? ["#36507c", "#22355a", "#4f6c9e"] : ["#271d3e", "#160f26", "#3a2d57"];
    const strips = [];
    for (let i = 0; i < 5; i++) {
      const w = 0.15 + (i % 3) * 0.03,
        h = H - (i % 2) * 1.4 - i * 0.3;
      const m = card(
        [
          [-w, 0],
          [w, 0],
          [w * 0.8, h * 0.6],
          [w * 0.35, h * 0.92],
          [0, h],
          [-w * 0.5, h * 0.9],
          [-w * 0.9, h * 0.5],
        ],
        cols[i % 3],
        { depth: 0.05, amp: 0 },
      );
      m.position.set((i - 2) * 0.2, 0, -0.9 + (i % 3) * 0.7);
      g.add(hinge(m));
      strips.push(m);
    }
    g.position.set(at, r.y, 0);
    root.add(hinge(g));
    let up = 0;
    anims.push((t, dt) => {
      up = clamp(up + (r.state === "on" ? dt / 0.3 : -dt / 0.8), 0, 1);
      g.visible = up > 0.01;
      if (!g.visible) return;
      strips.forEach((m, i) => {
        m.scale.y = Math.max(0.02, smooth(up) * (1 + Math.sin(t * 5 + i * 1.9) * 0.05));
        m.rotation.z = Math.sin(t * 2.3 + i * 1.7) * 0.02;
      });
    });
  }

  // ---------- the tower from inside: posts, floor beams and paper windows, some with a lamp and somebody's shadow ----------
  function tower(s) {
    const q = rng(57),
      foot = Math.floor(s.start.y),
      top = s.to + 1,
      w = s.x1 - s.x0,
      storey = 7,
      bay = w / 5,
      z = -4.4;
    const wall = card(rectPts(s.x0 - 1, foot - 1, w + 2, top - foot + 1), "#5a3f5c", {
      depth: 0.1,
      amp: 0,
      cast: false,
    });
    wall.position.z = z - 0.2;
    still(wall);
    for (let y = foot, n = 0; y < top - 2; y += storey, n++) {
      const c = new Snip(),
        h = Math.min(storey, top - y);
      for (let i = 0; i < 5; i++) {
        const x = s.x0 + i * bay,
          a = x + 1.5,
          b = x + bay - 1.5,
          lit = q() < 0.45;
        // boards behind, and a lattice window in every bay
        for (let k = 1; k < 4; k++) c.flat(rectPts(x + (k * bay) / 4, y, 0.06, h), "#4b334e", z + 0.02);
        if (h < storey) continue;
        c.flat(rectPts(a - 0.2, y + 1.7, b - a + 0.4, 3.4), "#2c1c33", z + 0.04);
        c.flat(rectPts(a, y + 1.9, b - a, 3), lit ? "#f2bd72" : "#8d7391", z + 0.06);
        if (lit && (i + n) % 2) {
          // whoever is up there keeps an eye on the page
          const m = (a + b) / 2 + (q() - 0.5);
          c.flat([[m - 0.75, y + 1.9], [m + 0.75, y + 1.9], [m + 0.5, y + 3], [m - 0.5, y + 3]], "#a8683f", z + 0.07); // prettier-ignore
          c.dot(m, y + 3.35, 0.38, "#a8683f", z + 0.07, 0.42, 10);
          c.flat([[m - 0.85, y + 3.5], [m + 0.85, y + 3.5], [m, y + 4.15]], "#a8683f", z + 0.075); // prettier-ignore
        }
        for (let k = 1; k < 4; k++)
          c.flat(rectPts(a + (k * (b - a)) / 4 - 0.04, y + 1.9, 0.08, 3), "#2c1c33", z + 0.09);
        for (const u of [2.85, 3.85]) c.flat(rectPts(a, y + u, b - a, 0.08), "#2c1c33", z + 0.09);
      }
      // the floor's beam with its brackets, and the posts that carry it
      c.flat(rectPts(s.x0 - 1, y - 0.4, w + 2, 0.55), "#38233d", z + 0.14);
      c.flat(rectPts(s.x0 - 1, y + 0.1, w + 2, 0.08), "#7a5578", z + 0.15);
      for (let i = 0; i <= 5; i++) {
        const x = s.x0 + i * bay;
        c.flat(rectPts(x - 0.3, y, 0.6, h), "#402843", z + 0.12);
        c.flat(rectPts(x - 0.3, y, 0.1, h), "#6d4b6c", z + 0.13);
        if (h === storey)
          c.flat([[x - 1.1, y + h - 0.4], [x + 1.1, y + h - 0.4], [x + 0.3, y + h - 1.1], [x - 0.3, y + h - 1.1]], "#38233d", z + 0.13); // prettier-ignore
      }
      still(c.mesh());
    }
    floor(s, foot);
    // its two walls, seen from the side: timber over the earth they are built on, a beam at every storey
    walls(s.x0 - 3, 3, L.h);
    walls(s.x1, 3, s.to + 1);
  }
  /** The tower's ground floor: boards laid from wall to wall, over what would be grass anywhere else. */
  function floor(s, y) {
    const c = new Snip(),
      q = rng(23),
      z = front + 0.2;
    const top = card(rectPts(s.x0, y - 0.5, s.x1 - s.x0, 0.63), "#8a5a3c", { depth: front + 2.4, amp: 0, cast: false });
    top.position.z = -2.2;
    still(top);
    for (let x = s.x0; x < s.x1; x += 2.5) {
      c.flat(rectPts(x + 2.42, y - 0.5, 0.08, 0.5), "#4a2c25", z + 0.02);
      c.strip(x + 0.3, y - 0.18, x + 1 + q(), y - 0.17, 0.03, "#6d4430", z + 0.02);
      c.strip(x + 0.9, y - 0.34, x + 1.9 + q() * 0.3, y - 0.35, 0.03, "#6d4430", z + 0.02);
      for (const e of [0.14, 2.28]) c.dot(x + e, y - 0.12, 0.045, "#d9a55c", z + 0.025, 0.045, 7);
    }
    c.flat(rectPts(s.x0, y - 0.62, s.x1 - s.x0, 0.14), "#38233d", z + 0.03);
    still(c.mesh());
  }
  function walls(x, w, top) {
    const q = rng(x + 9),
      z = front + 0.2;
    const solid = (cy) => cy >= 0 && cy < L.h && L.cells[cy * L.w + Math.floor(x + w / 2)] === "#";
    let from = L.h;
    for (let cy = top - 1; cy >= 0 && solid(cy); cy--) from = cy;
    from = Math.max(from, Math.floor(G.tide.start.y));
    // (storey by storey, so that only what is in view is drawn)
    for (let y = from; y < top; y += 7) {
      const c = new Snip(),
        h = Math.min(7, top - y);
      for (let k = 0; k < 4; k++) {
        const a = x + (k * w) / 4;
        c.flat(rectPts(a, y, w / 4, h), k % 2 ? "#5d3b3f" : "#66434a", z);
        c.flat(rectPts(a, y, 0.05, h), "#38233d", z + 0.01);
        for (let i = 0; i < 3; i++) {
          const u = y + q() * (h - 1.2),
            v = a + 0.2 + q() * 0.4;
          c.strip(v, u, v + 0.03, u + 0.6 + q() * 0.6, 0.03, "#4b2f35", z + 0.01);
        }
      }
      c.flat(rectPts(x - 0.06, y, w + 0.12, 0.42), "#38233d", z + 0.03);
      c.flat(rectPts(x - 0.06, y + 0.36, w + 0.12, 0.07), "#8d6470", z + 0.035);
      for (const e of [0.3, w - 0.3]) c.dot(x + e, y + 0.19, 0.09, "#c99a55", z + 0.04, 0.09, 8);
      still(c.mesh());
    }
  }

  // ---------- the ink in the tower: a dark body with a torn, lit crest that heaves as it climbs ----------
  function well(s) {
    const w = s.x1 - s.x0,
      deep = s.to - s.y0 + 4,
      g = new GFX.Group();
    const wave = (k, up) => {
      const pts = [
        [0, -deep],
        [w, -deep],
      ];
      for (let i = 0; i <= w * 2; i++) {
        const a = w - i / 2;
        pts.push([a, up + Math.sin(a * 0.9 + k * 2.1) * 0.2 + Math.sin(a * 2.3 + k) * 0.1]);
      }
      return pts;
    };
    const cols = ["#1d1430", "#33205a", "#56379a"],
      layers = cols.map((c, i) => {
        const m = card(wave(i, i * 0.16), c, {
          depth: 0.06,
          amp: 0,
          cast: false,
          mat: paperMat(c, { emissive: "#5b34b0", emissiveIntensity: 0.18 + i * 0.14 }),
        });
        m.position.z = front - 0.05 - i * 0.75;
        g.add(hinge(m, [-2, w + 2]));
        return m;
      });
    const foam = new Snip(),
      q = rng(91);
    for (let i = 0; i < w * 1.6; i++) {
      const a = q() * w;
      foam.dot(
        a,
        Math.sin(a * 0.9) * 0.2 - 0.12 - q() * 0.5,
        0.05 + q() * 0.09,
        i % 3 ? "#8a63d6" : "#d9c4ff",
        front + 0.03,
        0.04 + q() * 0.06,
        7,
      );
    }
    const fm = foam.mesh();
    g.add(fm);
    root.add(hinge(vivid(g), [s.x0 - 2, s.x1 + 2]));
    let y = s.y0;
    anims.push((t, dt) => {
      const to = s.over || s.y === null ? s.y0 : s.y;
      y += (to - y) * Math.min(1, dt * (to < y ? 2.6 : 9));
      g.position.set(s.x0, y, 0);
      layers.forEach((m, i) => {
        m.position.x = Math.sin(t * (1.1 + i * 0.3) + i * 2) * 0.22;
        m.position.y = Math.sin(t * (1.7 + i * 0.4) + i) * 0.1;
      });
    });
  }
}
