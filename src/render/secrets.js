// The hollows a page keeps to itself (their rules: game/secrets.js). From outside each is covered with the very paper
// around it, cut into strips; loose at the open side, where a corner has turned up and the strip stirs now and then as if
// something behind it breathed. Once Kit steps in, the strips swing up one after another and roll away, and there is a
// small room: a mat, a candle, paw marks on the wall and a pinwheel that somebody left turning.
import * as GFX from "../engine/index.js";
import { ellipsePts, glow, paperMat, rectPts, rng, sheet } from "./paper.js";
import { hinge, vivid } from "./batch.js";
import { SHU, SHU_D, SUMI } from "./motifs.js";
import { Snip, shade } from "./snip.js";
import { clamp } from "./origami.js";

const LAP = 0.12, // a strip reaches this far over the paper beside it
  SWING = 0.62, // seconds for one strip to roll up
  NEXT = 0.055; // ...and from one to the next
const TAU = Math.PI * 2;
/** Up fast and a little too far, then settled. */
const over = (k) => 1 + 2.1 * Math.pow(k - 1, 3) + 1.1 * Math.pow(k - 1, 2);

/**
 * `paper(x, y)` lists what the page shows at a cell: [{ color, z, tex }], the ground first and any darker sheet on it after.
 * `print` makes a mesh of the page's own ground out of rectangles; `shutters` are pieces of a house front, by column.
 */
export function createSecrets({ G, L, root, still, anims, Z, paper, print, side, shutters = [] }) {
  const cellOf = (den) => {
    const [k] = den.cells.keys();
    return [k % L.w, Math.floor(k / L.w)];
  };

  const view = {
    /** Something stirs behind the paper at (x, y); (dx, dy) is the way out. */
    onStir: null,
  };
  const rooms = G.dens.map((den, i) => room(den, i));

  function room(den, i) {
    const q = rng(i * 17 + L.w),
      at = (x, y) => den.cells.has(y * L.w + x),
      airy = new Set(den.mouth.edges.map(([x, y, dx, dy]) => `${x - 0.5 - dx / 2},${y - 0.5 - dy / 2},${dx},${dy}`)),
      open = (x, y, dx, dy) => airy.has(`${x},${y},${dx},${dy}`),
      strips = [];
    inside(den, q, at);
    // ---- the cover: a strip for every column, hung from its top edge ----
    const cols = new Map();
    for (const k of den.cells.keys()) {
      const x = k % L.w,
        y = Math.floor(k / L.w);
      if (!cols.has(x)) cols.set(x, [y, y + 1]);
      const c = cols.get(x);
      c[0] = Math.min(c[0], y);
      c[1] = Math.max(c[1], y + 1);
    }
    for (const [x, [y0, y1]] of cols) {
      const g = hinge(new GFX.Group(), [x - 2, x + 3]),
        put = (m) => ((m.position.y -= y1), (m.position.z -= Z.front), g.add(m)),
        rects = new Map(); // what lies on top of what: a list of rectangles for each kind of paper
      for (let y = y0; y < y1; y++)
        for (const [n, p] of paper(x, y, den.ch).entries()) {
          const key = `${p.color}|${p.z}`,
            r = [
              x - (open(x, y, -1, 0) ? 0 : LAP),
              y - (open(x, y, 0, -1) ? 0 : LAP),
              x + 1 + (open(x, y, 1, 0) ? 0 : LAP),
              y + 1 + (n ? 0 : LAP),
            ];
          if (!rects.has(key)) rects.set(key, { ...p, list: [] });
          rects.get(key).list.push(r);
        }
      for (const p of rects.values()) put(print(p.list, p.color, p.z));
      for (const s of shutters) if (s.x === x && s.y >= y0 && s.y < y1) put(s.mesh);
      // the open side: the thickness of the ground, seen from beside it or from under it
      const mouth = [];
      for (let y = y0; y < y1; y++)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, -1],
        ])
          if (open(x, y, dx, dy)) {
            const D = Z.front - Z.back,
              m = new GFX.Mesh(new GFX.BoxGeometry(dx ? 0.03 : 1.04, dx ? 1.02 : 0.03, D), side(den.ch));
            m.position.set(x + 0.5 + dx * 0.485, y + 0.5 + dy * 0.485, (Z.front + Z.back) / 2);
            m.receiveShadow = true;
            put(m);
            mouth.push([dx, dy]);
          }
      if (mouth.length) {
        const s = new Snip(),
          base = shutters.some((o) => o.x === x)
            ? { color: "#cdb9a4", z: Z.front + 0.25 }
            : paper(x, y0, den.ch).at(-1),
          z = base.z + 0.012,
          f = mouth[0][0] || (x % 2 ? 1 : -1),
          ex = f > 0 ? x + 1 : x;
        if (mouth[0][0] || x === [...cols.keys()][0]) {
          // a corner has come loose and turned up: its pale back, and the dark under it
          s.flat([[ex, y0], [ex - f * 0.42, y0], [ex, y0 + 0.5]], shade(base.color, 0.42), z); // prettier-ignore
          s.flat([[ex - f * 0.42, y0], [ex - f * 0.37, y0 + 0.4], [ex, y0 + 0.5]], shade(base.color, 1.24), z + 0.004, -0.2, 0.4); // prettier-ignore
          // and a hair of a crack runs up from there
          let cx = ex - f * 0.2,
            cy = y0 + 0.5;
          for (let k = 0; k < 4 && cy < y1 - 0.2; k++) {
            const nx = cx - f * (q() * 0.24 - 0.06),
              ny = Math.min(y1, cy + 0.25 + q() * 0.35);
            s.strip(cx, cy, nx, ny, 0.028 - k * 0.005, shade(base.color, 0.66), z);
            cx = nx;
            cy = ny;
          }
          put(s.mesh());
        }
      }
      g.position.set(0, y1, Z.front);
      root.add(g);
      strips.push({ g, x: x + 0.5, k: den.open ? 1 : 0, wait: 0, mouth: mouth.length > 0 });
    }
    return { den, strips, open: den.open, breath: 1.5 + q() * 3, stir: 0 };
  }

  // ---------- the room behind it ----------
  function inside(den, q, at) {
    const s = new Snip(),
      rock = den.ch === "R",
      dark = rock ? "#3d455a" : shade(paper(...cellOf(den), den.ch)[0].color, 0.4),
      zb = Z.back + 0.04;
    for (const [x0, y0, x1, y1] of den.rects) {
      const wall = sheet(rectPts(x0 - 0.1, y0 - 0.1, x1 - x0 + 0.2, y1 - y0 + 0.2), dark, { amp: 0, side: GFX.FRONT });
      wall.position.z = zb;
      still(wall);
      s.flat(rectPts(x0, y0, x1 - x0, 0.35), shade(dark, 0.72), zb + 0.01);
    }
    const p = [G.page, G.keepsake].find((o) => o && at(Math.floor(o.x), Math.floor(o.y)));
    const [x0, y0, x1] = den.rects.at(-1),
      px = p ? p.x : (x0 + x1) / 2,
      dir = Math.sign(den.mouth.x - px) || 1;
    // paw marks on the wall, from the way in to where the page lies
    const far = Math.min(Math.abs(den.mouth.x - px), 6);
    for (let i = 0; i * 0.85 < far - 0.6; i++) {
      const x = px + dir * (0.9 + i * 0.85),
        y = y0 + 1.05 + (i % 2) * 0.3;
      if (!at(Math.floor(x), Math.floor(y))) continue;
      const c = shade(dark, 1.75);
      s.dot(x, y, 0.1, c, zb + 0.02, 0.08, 9);
      for (const k of [-1, 0, 1]) s.dot(x - dir * 0.13, y + k * 0.095, 0.04, c, zb + 0.02, 0.035, 7);
    }
    // the edge of the opening: shreds of the paper that covered it, there once it has rolled up
    const tops = new Map();
    for (const k of den.cells.keys()) tops.set(k % L.w, Math.max(tops.get(k % L.w) ?? 0, Math.floor(k / L.w) + 1));
    const pale = rock ? "#a9afbd" : "#e9d4ae";
    for (const [x, y] of tops)
      for (let a = x; a < x + 0.98;) {
        // (torn at no two places alike: broad scraps, thin ones, and a long curl here and there)
        const w = 0.12 + q() * 0.34,
          e = Math.min(x + 1, a + w),
          l = q() < 0.16 ? 0.3 + q() * 0.25 : 0.05 + q() * 0.13,
          c = shade(pale, 0.8 + q() * 0.22);
        s.flat([[a - 0.02, y + 0.03], [e + 0.02, y + 0.03], [e - w * 0.1, y - l * 0.7], [a + w * (0.3 + q() * 0.4), y - l], [a + w * 0.05, y - l * 0.5]], c, Z.front - 0.03 + q() * 0.012, 0, -0.2); // prettier-ignore
        a = e;
      }
    // a straw mat with a red hem under the page
    const zm = -0.9;
    s.face([px - 0.8, y0 + 0.02, 0.5], [px + 0.8, y0 + 0.02, 0.5], [px + 0.8, y0 + 0.05, zm], "#d9b86a");
    s.face([px - 0.8, y0 + 0.02, 0.5], [px + 0.8, y0 + 0.05, zm], [px - 0.8, y0 + 0.05, zm], "#cfae60");
    for (const f of [-1, 1]) {
      const a = px + f * 0.8,
        b = px + f * 0.68;
      s.face([a, y0 + 0.03, 0.51], [b, y0 + 0.03, 0.51], [b, y0 + 0.06, zm], SHU_D);
      s.face([a, y0 + 0.03, 0.51], [b, y0 + 0.06, zm], [a, y0 + 0.06, zm], SHU_D);
    }
    // a candle stub in a dish
    const cx = px - dir * 0.62;
    s.flat(ellipsePts(cx, y0 + 0.08, 0.2, 0.06, 12), "#7d8aa0", -1.0, 0, 0.6);
    s.flat(rectPts(cx - 0.06, y0 + 0.08, 0.12, 0.3), "#f6ecd6", -0.98);
    s.flat([[cx - 0.06, y0 + 0.38], [cx + 0.06, y0 + 0.38], [cx + 0.05, y0 + 0.24]], "#ffffff", -0.97); // prettier-ignore
    still(s.mesh());
    const flame = sheet(ellipsePts(0, 0.09, 0.045, 0.1, 9), "#ffcf6b", {
      amp: 0,
      cast: false,
      mat: paperMat("#ffcf6b", { emissive: "#ffb347", emissiveIntensity: 1.8 }),
    });
    const fg = hinge(vivid(new GFX.Group()));
    fg.position.set(cx, y0 + 0.38, -0.96);
    fg.add(flame);
    root.add(fg);
    const light = glow("#ffb85a", 3.4, 0);
    light.position.set(cx, y0 + 0.55, -0.9);
    root.add(vivid(light));
    // a pinwheel on a stick: it turns when somebody comes in
    const wx = px + dir * 1.05,
      wheel = hinge(new GFX.Group()),
      w = new Snip(),
      post = new Snip();
    post.strip(wx, y0, wx + 0.04, y0 + 0.95, 0.05, "#8a6a42", -1.12);
    still(post.mesh());
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU,
        P = (r, b) => [Math.cos(a + b) * r, Math.sin(a + b) * r];
      w.flat([[0, 0], P(0.36, 0), P(0.3, 0.75)], k % 2 ? SHU : "#f6ead0", 0.01, -0.3, 0.2);
      w.flat([[0, 0], P(0.3, 0.75), P(0.16, 1.1)], k % 2 ? SHU_D : "#dcc79c", 0.012, 0.3, -0.2);
    }
    w.dot(0, 0, 0.05, SUMI, 0.02, 0.05, 8);
    wheel.add(w.mesh());
    wheel.position.set(wx + 0.04, y0 + 0.98, -1.08);
    root.add(wheel);
    let spin = 0,
      lit = 0;
    anims.push((t, dt) => {
      const seen = den.open;
      if (!seen) return;
      const here = G.den === den ? Math.min(1, Math.abs(G.hero.vx) / 6) : 0;
      spin = Math.max(spin + (0.5 - spin) * Math.min(1, dt * 0.7), here * 9);
      if (lit === 0) spin = 16;
      wheel.rotation.z -= spin * dt;
      lit = Math.min(1, lit + dt * 1.6);
      const f = Math.sin(t * 11) * 0.06 + Math.sin(t * 7.3) * 0.05;
      flame.scale.set(1 + f, 1 - f * 1.4, 1);
      flame.rotation.z = f * 0.9;
      light.material.opacity = lit * (0.5 + f * 0.5);
    });
  }
  anims.push((t, dt) => {
    for (const r of rooms) {
      const h = G.hero;
      if (r.den.open && !r.open) {
        r.open = true;
        for (const s of r.strips) s.wait = Math.abs(s.x - h.x) * NEXT;
      }
      if (!r.open) {
        // now and then the loose strip lifts a little and settles again
        const m = r.den.mouth;
        if (dt && (r.breath -= dt) < 0) {
          r.breath = 3.6 + Math.random() * 2.6;
          if (Math.abs(h.x - m.x) < 13 && Math.abs(h.y - m.y) < 8) {
            r.stir = 1;
            view.onStir?.(m.x, m.y, m.dx, m.dy);
          }
        }
        r.stir = Math.max(0, r.stir - dt / 1.1);
      }
      for (const s of r.strips) {
        if (r.open && s.k < 1) {
          if (s.wait > 0) s.wait -= dt;
          else s.k = Math.min(1, s.k + dt / SWING);
        }
        s.g.visible = s.k < 1;
        if (!s.g.visible) continue;
        const lift = clamp(over(clamp(s.k / 0.75, 0, 1)), 0, 1.2),
          roll = clamp((s.k - 0.35) / 0.65, 0, 1);
        s.g.rotation.x =
          s.k > 0
            ? -1.45 * lift
            : s.mouth
              ? -0.075 * Math.sin((1 - r.stir) * Math.PI) * (0.7 + 0.3 * Math.sin(t * 19))
              : 0;
        s.g.scale.y = Math.max(0.02, 1 - roll * roll);
      }
    }
  });
  return view;
}
