// What the hero can set going on a page, as paper: rolled straw walls that fall in two, temple bells and the bridges
// of paint they wake, the ferry (a boat on the pond, a floe on the ridge), the avalanche, and the hidden fox shrines.
// (Their rules are in game/wonders.js, their effects in wonderFx.js.)
import * as GFX from "../engine/index.js";
import { card, ellipsePts, glow, paperMat, rectPts, rng } from "./paper.js";
import { hinge, vivid } from "./batch.js";
import { into } from "./props.js";
import { KIN, SHU, SHU_D, SUMI, WASHI, roof, shide, torii } from "./motifs.js";
import { Snip, lobes, shade } from "./snip.js";
import { cellAt } from "../game/world.js";
import { clamp } from "./origami.js";

const STRAW = ["#d9b86a", "#c9a456", "#e6cb86", "#b98f45"];
/** Put a piece into a group at depth z. */
const lay = (g, o, z) => ((o.position.z = z), g.add(o));
const smooth = (k) => k * k * (3 - 2 * k);

export function createWonders({ G, L, snow, still, root, anims }) {
  strawWalls();
  G.bells.forEach(bell);
  for (const p of G.platforms) if (p.ferry) (snow ? floe : boat)(p);
  G.slides.forEach(avalanche);
  G.shrines.forEach(shrine);

  // ---------- straw: a mat rolled tight, as swordsmen stand up to cut ----------
  function strawWalls() {
    for (let k = 0; k < L.cells.length; k++) {
      if (L.cells[k] !== "u" || L.cells[k - L.w] === "u") continue;
      const x = k % L.w,
        y = Math.floor(k / L.w);
      let h = 1;
      while (cellAt(L, x, y + h) === "u") h++;
      const q = rng(k),
        at = 1.05, // where the blade goes through, rising by `rise` from side to side
        rise = 0.34;
      const roll = (pts, y0, y1, slant) => {
        const g = new GFX.Group();
        const mat = card(pts, STRAW[1], { depth: 1.1, amp: 0 });
        mat.material = [mat.material[0], paperMat(shade(STRAW[3], 0.86))]; // (straw all round)
        lay(g, mat, -0.35);
        const s = new Snip();
        for (let i = 0; i < 9; i++) {
          const sx = -0.44 + i * 0.11,
            cut = slant * (sx + 0.5) * rise;
          s.strip(sx, y0 + (slant < 0 ? 0 : cut), sx, y1 + (slant < 0 ? -cut : 0), 0.07, STRAW[i % 4], 0.757);
        }
        for (let ty = Math.ceil(y0 * 1.1) / 1.1 + 0.35; ty < y1 - 0.2; ty += 1.05) {
          s.strip(-0.5, ty, 0.5, ty + 0.05, 0.13, SHU_D, 0.762);
          s.strip(-0.5, ty + 0.03, 0.5, ty + 0.08, 0.05, SHU, 0.764);
        }
        // stalks that stick out
        for (let i = 0; i < 7; i++) {
          const sy = y0 + 0.3 + q() * Math.max(0.1, y1 - y0 - 0.6),
            f = q() < 0.5 ? -1 : 1;
          s.strip(f * 0.48, sy, f * (0.58 + q() * 0.1), sy + 0.12 + q() * 0.14, 0.03, STRAW[2], 0.74, 0.01);
        }
        g.add(s.mesh());
        return g;
      };
      const foot = roll(
          [
            [-0.5, 0],
            [0.5, 0],
            [0.5, at + rise],
            [-0.5, at],
          ],
          0,
          at + rise,
          -1,
        ),
        top = roll(
          [
            [-0.5, 0],
            [0.5, rise],
            [0.5, h - at],
            [-0.5, h - at],
          ],
          0,
          h - at,
          1,
        );
      root.add(hinge(vivid(foot)), hinge(vivid(top)));
      let t0 = 0;
      const dir = x % 2 ? 1 : 0.8;
      anims.push((t, dt) => {
        const cut = L.broken.has(k);
        t0 = cut ? t0 + dt : 0;
        // the top slides off along the cut, tips over behind the page's path and is gone; the foot is trodden down
        const slip = Math.min(1, t0 / 0.22),
          fall = Math.max(0, t0 - 0.16);
        top.visible = t0 < 1.1;
        top.position.set(x + 0.5 - slip * 0.35 - fall * 0.8 * dir, y + at - slip * 0.12 - fall * fall * 3.2, -0.1);
        top.rotation.z = fall * 1.9 * dir;
        top.scale.setScalar(clamp((1.1 - t0) / 0.35, 0.01, 1));
        foot.position.set(x + 0.5, y, -0.1);
        foot.scale.y = 1 - smooth(clamp((t0 - 0.25) / 0.4, 0, 1)) * 0.86;
      });
    }
  }

  // ---------- a temple bell in its frame, and the strokes of paint it wakes ----------
  function bell(b) {
    const z = -0.95;
    {
      const g = new GFX.Group();
      for (const f of [-1, 1])
        g.add(
          card(
            [
              [f * 0.98 - 0.09, 0],
              [f * 0.98 + 0.09, 0],
              [f * 0.88 + 0.08, 2.62],
              [f * 0.88 - 0.08, 2.62],
            ],
            SHU,
            { depth: 0.18, amp: 0 },
          ),
        );
      g.add(card(rectPts(-1.12, 2.5, 2.24, 0.17), "#6a4a30", { depth: 0.2, amp: 0 }));
      const s = new Snip(),
        add = into(s, 0.2);
      for (const f of [-1, 1]) add(rectPts(f * 0.98 - 0.13, 0, 0.26, 0.2), SUMI);
      add(rectPts(-1.12, 2.5, 2.24, 0.05), "#4a3220", 0.005);
      roof(add, 0, 2.66, 1.42, 0.72, { snow, z: 0.01, ribs: 3 });
      g.add(s.mesh());
      g.position.set(b.x, b.y, z);
      still(g);
    }
    const swing = new GFX.Group();
    const bronze = "#a39a58";
    const body = [
      [-0.46, -1.36],
      [0.46, -1.36],
      [0.4, -1.1],
      [0.36, -0.5],
      [0.25, -0.24],
      [-0.25, -0.24],
      [-0.36, -0.5],
      [-0.4, -1.1],
    ];
    lay(swing, card(body, bronze, { depth: 0.36, amp: 0 }), -0.08);
    {
      const s = new Snip(),
        z1 = 0.285;
      s.flat(
        [
          [0.1, -1.36],
          [0.46, -1.36],
          [0.4, -1.1],
          [0.36, -0.5],
          [0.25, -0.24],
          [0.08, -0.24],
        ],
        shade(bronze, 0.74),
        z1,
      );
      s.flat(
        [
          [-0.33, -1.1],
          [-0.24, -1.1],
          [-0.2, -0.45],
          [-0.27, -0.5],
        ],
        "#b9b47a",
        z1 + 0.002,
      );
      for (const [y, w] of [
        [-1.3, 0.46],
        [-1.04, 0.4],
        [-0.6, 0.37],
      ])
        s.flat(rectPts(-w, y, w * 2, 0.045), "#4c4a2c", z1 + 0.004);
      for (let i = 0; i < 6; i++)
        s.dot(-0.2 + (i % 3) * 0.2, -0.72 - Math.floor(i / 3) * 0.14, 0.032, "#a8a36a", z1 + 0.005);
      s.dot(0, -1.18, 0.09, KIN, z1 + 0.006, 0.09, 10);
      s.strip(0, 0, 0, -0.26, 0.1, "#d9bd80", z1 - 0.1);
      for (const f of [-1, 1]) shide((p, c, d) => s.flat(p, c, z1 + 0.02 + d), f * 0.62, 0, 0.5);
      swing.add(s.mesh());
    }
    const gl = glow("#ffd98a", 3, 0);
    gl.position.set(0, -0.8, 0.5);
    swing.add(gl);
    swing.position.set(b.x, b.y + 2.5, z + 0.1);
    root.add(hinge(vivid(swing)));
    let was = 0,
      sw = 0,
      v = 0;
    anims.push((t, dt) => {
      if (b.t > was + 0.2) v = (G.hero.x < b.x ? 1 : -1) * 5.5;
      was = b.t;
      v += (-sw * 42 - v * 1.1) * dt;
      sw = clamp(sw + v * dt, -0.8, 0.8);
      swing.rotation.z = sw;
      const k = b.t > 0 ? Math.min(1, b.t / 2) : 0;
      gl.material.opacity = k * (0.5 + 0.2 * Math.sin(t * 5));
      gl.visible = k > 0;
    });
    // its strokes, one brush pull a run of cells
    const cells = [...b.cells].sort((p, q) => p - q);
    for (let i = 0; i < cells.length;) {
      let n = 1;
      while (cells[i + n] === cells[i] + n) n++;
      stroke(b, cells[i] % L.w, Math.floor(cells[i] / L.w), n);
      i += n;
    }
  }
  function stroke(b, x, y, n) {
    const q = rng(x * 3 + y * 7),
      top = y + 1;
    // asleep: what is left of the paint, dry and pale
    {
      const s = new Snip(),
        c = snow ? "#5f7fb8" : "#c4674f";
      for (const [z, k] of [
        [-0.7, 0],
        [0.5, 1],
      ])
        for (let i = 0; i < n * 2.4; i++) {
          const a = x + q() * (n - 0.5),
            sy = top - 0.07 - k * 0.1 - q() * 0.08;
          s.strip(a, sy, Math.min(x + n, a + 0.25 + q() * 0.5), sy + 0.02, 0.05 + q() * 0.04, c, z, 0.012);
        }
      // its outline, in dashes: here is somewhere to stand, once the paint wakes
      for (let i = 0; i < n; i++) {
        s.strip(x + i + 0.12, top - 0.02, x + i + 0.72, top - 0.02, 0.07, c, 0.52, 0.012);
        s.strip(x + i + 0.12, top - 0.36, x + i + 0.72, top - 0.36, 0.05, c, 0.52, 0.012);
      }
      still(s.mesh());
    }
    // awake: one fat stroke of vermilion with gold in it, its bristles trailing at the end
    const g = new GFX.Group();
    const pts = [
      [0, 0],
      [n, 0],
    ];
    for (let i = 0; i <= n * 3; i++) pts.push([n - i / 3, -0.24 - (i % 2 ? 0.1 : 0) - (i === n * 3 ? -0.1 : 0)]);
    lay(
      g,
      card(pts, SHU, {
        depth: 2.1,
        amp: 0,
        edge: false,
        mat: paperMat("#e2503a", { emissive: "#ff5a36", emissiveIntensity: 0.55 }),
      }),
      -1.3,
    );
    const s = new Snip();
    for (let i = 0; i < n * 2.5; i++) {
      const a = q() * (n - 0.6);
      s.strip(
        a,
        -0.05 - q() * 0.16,
        a + 0.4 + q() * 0.5,
        -0.05 - q() * 0.16,
        0.03,
        i % 3 ? "#ffd98a" : "#ffb09a",
        0.81,
      );
    }
    s.strip(0, -0.02, n, -0.02, 0.045, "#ffe9b0", 0.815);
    g.add(s.mesh());
    g.position.set(x, top, 0);
    root.add(hinge(vivid(g)));
    const wait = Math.min(0.35, Math.abs(x + n / 2 - b.x) * 0.012);
    let on = 0;
    anims.push((t, dt) => {
      on = b.t > 0 ? on + dt : 0;
      // drawn from its near end in one pull; it flickers before it dries out
      const k = clamp((on - wait) / 0.16, 0, 1);
      const dying = b.t < 2 && G.ringFor < 1e6;
      g.visible = k > 0 && !(dying && Math.sin(b.t * (b.t < 0.8 ? 46 : 24)) > 0.35);
      g.scale.x = Math.max(0.01, smooth(k));
      g.position.y = top + Math.sin(t * 2.2 + x) * 0.02 - (1 - k) * 0.1;
    });
  }

  // ---------- the ferry ----------
  /** Where a platform is drawn: between its last two steps, as the hero on it is. */
  const between = (p) => (p.x0 + p.x1) / 2 - p.dx * (1 - (G.between ?? 1));
  function sail(p, g, bob) {
    root.add(hinge(vivid(g), [p.lo - 1, p.hi + 1]));
    let lean = 0;
    anims.push((t, dt) => {
      lean += ((p.x0 > p.lo && p.x0 < p.hi - 3.4 ? -p.v * 0.008 : 0) - lean) * Math.min(1, dt * 3);
      g.position.set(between(p), p.y + Math.sin(t * 1.7) * bob, -0.15);
      g.rotation.z = lean + Math.sin(t * 1.1) * bob * 0.35;
    });
  }
  function boat(p) {
    const g = new GFX.Group(),
      W = 1.7;
    const hull = [
      [-W, 0],
      [W, 0],
      [W + 0.55, 0.34],
      [W + 0.42, -0.08],
      [W - 0.35, -0.55],
      [-W + 0.35, -0.55],
      [-W - 0.42, -0.08],
      [-W - 0.55, 0.34],
    ];
    lay(g, card(hull, "#8a5a3a", { depth: 1.7, amp: 0 }), -0.85);
    const s = new Snip();
    s.strip(-W - 0.45, -0.02, W + 0.45, -0.02, 0.1, "#b98458", 0.86);
    s.strip(-W - 0.2, -0.26, W + 0.2, -0.26, 0.04, "#5d3a24", 0.86);
    s.strip(-W + 0.1, -0.42, W - 0.1, -0.42, 0.04, "#5d3a24", 0.86);
    for (const f of [-1, 1]) {
      s.strip(f * (W + 0.42), -0.08, f * (W + 0.55), 0.34, 0.09, SHU, 0.865);
      s.dot(f * (W + 0.1), -0.12, 0.09, WASHI, 0.866, 0.09, 8);
      s.dot(f * (W + 0.12), -0.12, 0.045, SUMI, 0.868, 0.045, 7);
    }
    // a pole at the stern, with the Lanternfolk's lantern on it
    s.strip(-W + 0.1, 0, -W - 0.05, 1.9, 0.07, "#6a4a30", -0.7);
    s.strip(-W - 0.05, 1.86, -W + 0.5, 1.98, 0.05, "#6a4a30", -0.69);
    s.strip(-W + 0.42, 1.95, -W + 0.42, 1.7, 0.02, SUMI, -0.69);
    s.flat(rectPts(-W + 0.29, 1.68, 0.26, 0.05), SUMI, -0.66);
    s.flat(rectPts(-W + 0.29, 1.17, 0.26, 0.05), SUMI, -0.66);
    g.add(s.mesh());
    const lamp = card(ellipsePts(-W + 0.42, 1.44, 0.2, 0.25, 12), "#ffd98a", {
      depth: 0.05,
      amp: 0,
      mat: paperMat("#ffd98a", { emissive: "#ffae4a", emissiveIntensity: 1.3 }),
    });
    lamp.position.z = -0.72;
    g.add(lamp);
    const gl = glow("#ffc070", 2.2, 0.45);
    gl.position.set(-W + 0.42, 1.44, -0.5);
    g.add(gl);
    sail(p, g, 0.035);
  }
  function floe(p) {
    const g = new GFX.Group(),
      W = 1.7;
    lay(
      g,
      card(
        [
          [-W, 0],
          [W, 0],
          [W + 0.12, -0.18],
          [W - 0.3, -0.5],
          [0.4, -0.72],
          [-W + 0.5, -0.56],
          [-W - 0.14, -0.2],
        ],
        "#cdeefa",
        { depth: 1.8, amp: 0, mat: paperMat("#cdeefa", { emissive: "#5fb6dc", emissiveIntensity: 0.22 }) },
      ),
      -0.9,
    );
    const s = new Snip();
    s.flat(rectPts(-W, -0.13, W * 2, 0.15), "#ffffff", 0.912);
    s.flat(
      [
        [-W + 0.3, -0.13],
        [-0.3, -0.13],
        [-W + 0.6, -0.5],
      ],
      "#f1fbff",
      0.911,
    );
    s.strip(0.5, -0.13, 0.9, -0.62, 0.04, "#8fc6dd", 0.911, 0.01);
    s.strip(0.68, -0.34, 1.2, -0.42, 0.03, "#8fc6dd", 0.911, 0.01);
    for (const [x, w, z] of [
      [-1.1, 0.4, -0.5],
      [0.9, 0.5, -0.6],
    ])
      s.flat(
        [
          [x - w, 0],
          [x + w, 0],
          [x + w * 0.5, 0.13],
          [x - w * 0.4, 0.15],
        ],
        "#ffffff",
        z,
      );
    g.add(s.mesh());
    sail(p, g, 0.03);
  }

  // ---------- the avalanche: three rolling waves of torn snow, one behind the other ----------
  function avalanche(sl) {
    const q = rng(77),
      W = 22,
      reach = [sl.from - 36, sl.to + 4],
      layers = [];
    const cols = ["#e6eefa", "#c4d4ec", "#9db4d8"];
    for (let i = 0; i < 3; i++) {
      const g = new GFX.Group(),
        H = 5.2 + i * 1.1;
      // its crest runs in lobes and curls over at the front (x = 0)
      const pts = [
        [-W, -4],
        [-0.8 - i * 0.7, -4],
        [-0.3 - i * 0.6, 0.4],
        [0.25 - i * 0.6, H * 0.35],
        [0.1 - i * 0.7, H * 0.62],
        [-0.7 - i * 0.8, H * 0.8],
      ];
      for (let k = 0; k <= 16; k++) {
        const u = k / 16;
        pts.push([
          -1.2 - i * 0.8 - u * (W - 1.5 - i * 0.8),
          H * (0.86 - u * 0.12) + Math.abs(Math.sin(k * 1.35 + i)) * 0.75,
        ]);
      }
      g.add(
        card(pts, cols[i], {
          depth: 0.3,
          amp: 0.05,
          seed: i + 3,
          cast: false,
          mat: paperMat(cols[i], { emissive: "#8fb0e8", emissiveIntensity: 0.4 }),
        }),
      );
      const s = new Snip();
      // blue lines sweep up its face, as a wave is drawn in a print, and foam breaks off its front in claws
      const fx = -0.3 - i * 0.65;
      for (let k = 0; k < 7; k++) {
        const at = (u) => [fx - 0.5 - k * 1.15 - u * u * 3.2 + u * 1.5, H * (0.02 + u * (0.84 - k * 0.03))];
        for (let j = 0; j < 7; j++) {
          const [x0, y0] = at(j / 7),
            [x1, y1] = at((j + 1) / 7);
          s.strip(x0, y0, x1, y1, 0.2 - j * 0.02, shade(cols[i], k % 2 ? 0.78 : 0.62), 0.305, 0.18 - j * 0.02);
        }
      }
      for (let k = 0; k < 16; k++) {
        const u = k / 15,
          r0 = 0.3 + q() * 0.38,
          cx = u < 0.5 ? fx + 0.35 - Math.pow(u * 2 - 0.4, 2) * 1.1 : fx - 0.7 - (u - 0.5) * 15,
          cy = u < 0.5 ? 0.2 + u * 1.7 * H : H * 0.9 + q() * 0.4;
        s.cut(lobes(cx, cy, r0 * 1.2, r0 * 1.1, 6, 0.24, q), shade(cols[i], 0.8), 0.31);
        s.cut(lobes(cx - 0.05, cy + 0.1, r0 * 1.05, r0 * 0.9, 6, 0.24, q), "#ffffff", 0.315);
      }
      g.add(s.mesh());
      root.add(hinge(g, reach));
      layers.push(g);
    }
    const balls = [];
    for (let i = 0; i < 4; i++) {
      const g = new GFX.Group(),
        r0 = 0.45 + i * 0.13,
        s = new Snip();
      const pts = [];
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        pts.push([Math.cos(a) * r0 * (0.9 + q() * 0.2), Math.sin(a) * r0 * (0.9 + q() * 0.2)]);
      }
      lay(g, card(pts, "#eef4fb", { depth: 0.4, amp: 0, cast: false }), -0.2);
      s.lump(pts, "#eef4fb", 0.205, 0.25, q, 0.05, 0.08);
      g.add(s.mesh());
      root.add(hinge(g, reach));
      balls.push({ g, r0 });
    }
    let y = sl.y,
      sunk = 0;
    const floorAt = (x) => {
      // (it rolls over pools and snow bridges, and down with the slope)
      let cy = Math.min(L.h - 1, Math.floor(sl.y) + 4);
      while (cy > 0 && !"#RwS".includes(cellAt(L, Math.floor(x), cy))) cy--;
      return cy + 1;
    };
    anims.push((t, dt) => {
      const on = sl.x !== null && !(sl.over && sunk >= 1);
      // spent, it settles where it stopped
      sunk = sl.over ? Math.min(1, sunk + dt * 0.7) : 0;
      for (const o of [...layers, ...balls.map((b) => b.g)]) o.visible = on;
      if (!on) return void (y = sl.y);
      const up = floorAt(sl.x - 0.5);
      y += (up - y) * Math.min(1, dt * 5);
      sl.foot = y;
      const wake = smooth(clamp(sl.t / 1.1, 0.02, 1)) * (1 - smooth(sunk) * 0.98);
      layers.forEach((g, i) => {
        g.position.set(
          sl.x + Math.sin(t * 5 + i * 2) * 0.16,
          y + Math.abs(Math.sin(t * 7 + i * 1.4)) * 0.22,
          0.5 - i * 0.7,
        );
        g.scale.y = Math.max(0.01, wake * (1 + Math.sin(t * 6 + i) * 0.03));
      });
      balls.forEach((b, i) => {
        const k = (t * 1.5 + i * 0.27) % 1;
        b.g.position.set(
          sl.x + 0.1 + k * 1.3,
          y + b.r0 + Math.sin(k * Math.PI) * (1.2 + i * 0.4) * wake,
          0.55 - i * 0.35,
        );
        b.g.rotation.z = -t * 7 - i;
        b.g.scale.setScalar(Math.max(0.01, wake * Math.sin(k * Math.PI)));
      });
    });
  }

  // ---------- a fox shrine: a little torii, a stone fox with a red bib, a lamp that is lit once it is found ----------
  function shrine(s0) {
    const g = new GFX.Group();
    const s = new Snip(),
      add = into(s, 0);
    torii(add, 0, 0, 1.9, 2.15, { snow });
    // the plinth
    add(rectPts(-0.52, 0, 1.04, 0.2), "#8d8782", 0.02);
    add(rectPts(-0.42, 0.2, 0.84, 0.14), "#a39a90", 0.021);
    // the fox, sitting, seen from the side: haunch, chest, head, ears, a tail like a flame
    const stone = snow ? "#dfe6f2" : "#ece5d6",
      dark = shade(stone, 0.72);
    const y = 0.34;
    const P = (pts) => pts.map(([a, b]) => [a * 1.15, y + b * 1.15]);
    s.cut(
      P([
        [0.1, 0.05],
        [0.38, 0.16],
        [0.44, 0.42],
        [0.34, 0.7],
        [0.42, 0.92],
        [0.2, 0.78],
        [0.16, 0.48],
        [0.05, 0.3],
      ]),
      dark,
      0.03,
    );
    s.cut(
      P([
        [-0.24, 0],
        [0.24, 0],
        [0.26, 0.24],
        [0.1, 0.5],
        [0.02, 0.78],
        [-0.2, 0.78],
        [-0.22, 0.4],
      ]),
      stone,
      0.034,
    );
    s.cut(
      P([
        [-0.42, 0.78],
        [-0.16, 0.66],
        [0.06, 0.76],
        [0.1, 0.94],
        [0.05, 1.2],
        [-0.05, 1.02],
        [-0.12, 1.03],
        [-0.17, 1.22],
        [-0.23, 0.98],
      ]),
      stone,
      0.038,
    );
    s.flat(
      P([
        [-0.24, 0.68],
        [0.06, 0.7],
        [0.02, 0.44],
        [-0.12, 0.36],
        [-0.25, 0.46],
      ]),
      SHU,
      0.042,
    );
    s.strip(-0.29, y + 0.79, 0.08, y + 0.82, 0.06, SHU_D, 0.044);
    s.flat(P(rectPts(-0.2, 0.9, 0.08, 0.035)), SUMI, 0.045);
    g.add(s.mesh());
    const back = card(rectPts(-0.44, 0, 0.88, 0.34), "#8d8782", { depth: 0.4, amp: 0 });
    back.position.z = -0.41;
    g.add(back);
    still(g);
    g.position.set(s0.x, s0.y, -0.9);
    // its eye, and a flame of foxfire over its head
    const fire = new GFX.Group();
    const flame = card(
      [
        [0, -0.2],
        [0.13, -0.06],
        [0.1, 0.1],
        [0.02, 0.3],
        [-0.04, 0.12],
        [-0.12, 0.02],
      ],
      "#ffe6a8",
      { depth: 0.05, amp: 0, mat: paperMat("#ffe6a8", { emissive: "#ffb347", emissiveIntensity: 1.4 }) },
    );
    const eye = new Snip().dot(-0.18, -0.46, 0.05, "#ffcf5a", 0.05, 0.028, 7).mesh();
    const gl = glow("#ffce7a", 2.4, 0.5);
    gl.position.z = 0.1;
    fire.add(flame, gl, eye);
    root.add(hinge(fire));
    let k = s0.found ? 1 : 0;
    anims.push((t, dt) => {
      // it kindles while Kit stands still before it
      const want = s0.found ? 1 : Math.min(0.55, s0.t);
      k += (want - k) * Math.min(1, dt * 6);
      fire.visible = k > 0.02;
      fire.position.set(s0.x, s0.y + 1.86 + Math.sin(t * 2.4) * 0.04, -0.82);
      flame.scale.set(Math.max(0.01, k), Math.max(0.01, k * (1 + Math.sin(t * 11) * 0.12)), 1);
      gl.material.opacity = k * (0.5 + Math.sin(t * 7) * 0.06);
    });
  }
}
