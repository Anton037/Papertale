// The little pop-up pieces that stand along the path: trees, pines, reeds, flowers, stones, lanterns. Each is a few
// cards (which throw the shadows and show their pale cut edges) with snipped and folded paper glued on (snip.js):
// leaves, creases, bark, frames. `r` places things, so how often it is asked must not change with the looks; the fine
// work has a random of its own, `q`.
import * as GFX from "../engine/index.js";
import { card, glow, paperMat, rectPts, rng, sheet } from "./paper.js";
import { Snip, fringe, lobes, shade } from "./snip.js";

const TAU = Math.PI * 2;
const GLOWCAP = () => paperMat("#8fe0d0", { emissive: "#3fc9b0", emissiveIntensity: 0.9 });
const SNOW = "#f6f8fc";

/** Bark and a crease down a post `w` wide from y0 to y1, drawn at depth z. */
export function grainPost(s, x, w, y0, y1, color, z, q) {
  const dark = shade(color, 0.72),
    light = shade(color, 1.22);
  s.flat(
    [
      [x + w * 0.12, y0],
      [x + w * 0.44, y0],
      [x + w * 0.4, y1],
      [x + w * 0.1, y1],
    ],
    shade(color, 0.84),
    z,
    0.4,
  );
  for (let y = y0 + 0.1 + q() * 0.2; y < y1 - 0.2; y += 0.28 + q() * 0.35) {
    const sx = x + (q() - 0.5) * w * 0.5;
    s.strip(sx, y, sx + (q() - 0.5) * 0.03, y + 0.1 + q() * 0.14, w * 0.09, q() < 0.6 ? dark : light, z + 0.002, 0.004);
  }
}

/** The frame round a paper lantern whose glowing body has these five corners (two at the foot, the widest, the top). */
export function lanternFrame(s, pts, color, z) {
  const [a, b, c, top, d] = pts,
    dark = shade(color, 0.75),
    mid = (p, m, k) => [p[0] + (m[0] - p[0]) * k, p[1] + (m[1] - p[1]) * k];
  const w = c[0] - d[0];
  for (const [p, m] of [
    [a, d],
    [b, c],
    [d, top],
    [c, top],
  ])
    s.strip(p[0], p[1], m[0], m[1], w * 0.075, color, z);
  s.strip(d[0], d[1], c[0], c[1], w * 0.06, dark, z + 0.001);
  // a bar down its middle, a foot, and a little folded roof with a ring
  const foot = mid(a, b, 0.5);
  s.strip(foot[0], foot[1], top[0], top[1], w * 0.05, dark, z + 0.002);
  s.strip(a[0] - w * 0.06, a[1], b[0] + w * 0.06, b[1], w * 0.14, color, z + 0.003);
  const l = mid(top, d, 0.42),
    r2 = mid(top, c, 0.42),
    peak = [top[0], top[1] + w * 0.16];
  s.flat([[l[0] - w * 0.08, l[1]], [top[0], l[1] - w * 0.04], peak], shade(color, 1.25), z + 0.004, -0.5, 0.3);
  s.flat([[top[0], l[1] - w * 0.04], [r2[0] + w * 0.08, r2[1]], peak], dark, z + 0.004, 0.5, 0.2);
}

export function makeProp(kind, T, r, s = 1, seed = 1) {
  const g = new GFX.Group();
  const add = (m) => (g.add(m), m);
  const q = rng(seed),
    fine = new Snip(),
    snowy = T.cap === SNOW;
  switch (kind) {
    case "tree": {
      const h = (2.6 + r() * 1.6) * s,
        bark = "#7a5232";
      // a trunk that spreads at the foot and thins towards the crown, with a bough to each side
      add(
        card(
          [
            [-0.24, 0],
            [-0.08, 0.1],
            [0.08, 0.1],
            [0.24, 0],
            [0.13, 0.3],
            [0.1, h * 0.62],
            [-0.1, h * 0.62],
            [-0.13, 0.3],
          ],
          bark,
          { depth: 0.05, seed: r() * 99, amp: 0.015 },
        ),
      );
      grainPost(fine, 0, 0.2, 0.25, h * 0.6, bark, 0.052, q);
      const cols = ["#5f9148", "#6fa354", "#4f8040", "#7aa95a"];
      const n = 2 + Math.floor(r() * 2);
      const fruit = q() < 0.4 ? (q() < 0.5 ? "#d9583f" : "#f6c9d4") : null;
      g.userData.fruit = fruit;
      for (let i = 0; i < n; i++) {
        const rr = (0.9 + r() * 0.5) * s,
          cx = (r() - 0.5) * 0.7,
          cy = h * 0.55 + rr * 0.6 + i * 0.35,
          col = cols[Math.floor(r() * cols.length)],
          z = 0.06 * (i + 1);
        const m = add(card(lobes(cx, cy, rr, rr * 0.87, 11, 0.13, q), col, { depth: 0.05, seed: r() * 99, amp: 0 }));
        m.position.z = z;
        // stacked sheets, lighter towards the sun, and cut leaves all over
        const up = z + 0.051;
        fine.cut(lobes(cx - rr * 0.1, cy + rr * 0.12, rr * 0.74, rr * 0.62, 9, 0.14, q), shade(col, 1.13), up);
        fine.cut(lobes(cx - rr * 0.22, cy + rr * 0.27, rr * 0.42, rr * 0.33, 7, 0.16, q), shade(col, 1.3), up + 0.002);
        for (let k = 0; k < 13; k++) {
          const a = q() * TAU,
            d = Math.sqrt(q()) * rr * 0.78;
          fine.leaf(
            cx + Math.cos(a) * d,
            cy + Math.sin(a) * d * 0.85,
            (0.16 + q() * 0.12) * s,
            a + (q() - 0.5) * 1.6,
            shade(col, k % 3 ? 0.82 + q() * 0.12 : 1.45),
            up + 0.004,
          );
        }
        if (fruit)
          for (let k = 0; k < 3; k++) {
            const a = q() * TAU,
              x = cx + Math.cos(a) * rr * 0.55,
              y = cy + Math.sin(a) * rr * 0.45;
            fine.dot(x, y, 0.075, shade(fruit, 0.8), up + 0.008);
            fine.dot(x - 0.012, y + 0.014, 0.055, fruit, up + 0.01);
            fine.leaf(x, y + 0.06, 0.1, 1 + q(), shade(col, 0.7), up + 0.011);
          }
      }
      break;
    }
    case "pine": {
      const h = (2.4 + r() * 1.8) * s;
      add(card(rectPts(-0.1, 0, 0.2, h * 0.3), "#6a4a30", { depth: 0.05, seed: r() * 99 }));
      grainPost(fine, 0, 0.2, 0, h * 0.22, "#6a4a30", 0.052, q);
      for (let i = 0; i < 3; i++) {
        const w = (1.1 - i * 0.28) * s,
          y = h * 0.22 + i * h * 0.24,
          top = y + h * 0.42,
          col = i % 2 ? "#4d7a64" : "#3f6b58",
          z = 0.06 * i,
          teeth = 7 - i;
        // each tier hangs in a cut fringe and is folded down its middle: one half in the light, one in the shade
        const foot = fringe(-w, w, y, teeth, 0.09 * s, q);
        const m = add(card([[-w, y], ...foot, [w, y], [0, top]], col, { depth: 0.05, seed: r() * 99, amp: 0 }));
        m.position.z = z;
        const up = z + 0.051;
        fine.flat(
          [
            [0.02, y + 0.04 * s],
            [w * 0.93, y + 0.03 * s],
            [0.01, top - 0.05],
          ],
          shade(col, 0.8),
          up,
          0.35,
        );
        for (let k = 0; k < 9; k++) {
          const u = (q() - 0.5) * 1.5,
            v = q() * 0.42;
          const x = u * w * (1 - v),
            yy = y + 0.07 + v * h * 0.42;
          fine.leaf(
            x,
            yy + 0.1,
            0.17 * s,
            -Math.PI / 2 + u * 0.7,
            shade(col, q() < 0.5 ? 1.28 : 0.68),
            up + 0.002,
            0.16,
          );
        }
        const cy = y + h * 0.18,
          cw = w * 0.55;
        const drip = fringe(-cw, cw, cy, 4, 0.08 * s, q);
        const cap = add(card([[-cw, cy], ...drip, [cw, cy], [0, top]], T.cap, { depth: 0.05, seed: r() * 99, amp: 0 }));
        cap.position.z = z + 0.05;
        fine.flat(
          [
            [0.02, cy + 0.05],
            [cw * 0.88, cy + 0.03],
            [0.01, top - 0.05],
          ],
          "#cfdcec",
          z + 0.101,
          0.35,
        );
      }
      break;
    }
    case "reeds": {
      const n = 3 + Math.floor(r() * 4);
      for (let i = 0; i < n; i++) {
        const x = (r() - 0.5) * 0.8,
          h = (0.9 + r() * 1.4) * s,
          lean = (r() - 0.5) * 0.35;
        const col = r() < 0.5 ? "#557d3c" : "#6a8f45",
          z = r() * 0.1;
        fine.blade(x, 0, h, lean, 0.055, col, z, shade(col, 0.74));
        if (q() < 0.7) fine.blade(x, 0, h * (0.4 + q() * 0.25), (q() - 0.5) * 0.9, 0.045, shade(col, 1.12), z + 0.004);
        if (r() < 0.45) cattail(add, fine, x + lean * 0.55, h * 0.7, 0.42, 0.07, 0.06);
      }
      break;
    }
    case "flowers": {
      const n = 2 + Math.floor(r() * 3);
      const pal = snowy ? ["#c9d8f0", "#e9eef8", "#a9c2e8"] : ["#f3c34a", "#e88aa0", "#fbf5e6", "#c9a8ff"];
      for (let i = 0; i < n; i++) {
        const x = (r() - 0.5) * 0.9,
          h = (0.35 + r() * 0.45) * s,
          z = i * 0.012;
        fine.strip(x + (q() - 0.5) * 0.06, 0, x, h, 0.045, "#4f7a3a", z);
        fine.leaf(x, h * 0.25, 0.2 * s, 0.7 + q() * 0.4, "#6a9a48", z + 0.002, 0.24);
        if (q() < 0.7) fine.leaf(x, h * 0.42, 0.17 * s, Math.PI - 0.7 - q() * 0.4, "#5b8a3e", z + 0.002, 0.24);
        const col = pal[Math.floor(r() * pal.length)];
        // five or six petals, each creased, round a heart of two papers
        const k = q() < 0.5 ? 5 : 6,
          a0 = q() * TAU;
        for (let j = 0; j < k; j++)
          fine.leaf(x, h, 0.17 * s, a0 + (j / k) * TAU, col, z + 0.02 + (j % 2) * 0.003, 0.42);
        fine.dot(x, h, 0.062 * s, "#d79a34", z + 0.046, 0.062 * s, 8);
        fine.dot(x - 0.006, h + 0.008, 0.04 * s, "#f9de85", z + 0.048, 0.04 * s, 7);
      }
      break;
    }
    case "bush": {
      const w = (0.7 + r() * 0.5) * s;
      const col = snowy ? "#7f9fa8" : "#6c9c50";
      add(card(lobes(0, w * 0.52, w, w * 0.6, 11, 0.15, q), shade(col, 0.85), { depth: 0.05, seed: r() * 99, amp: 0 }));
      add(
        card(lobes(w * 0.35, w * 0.5, w * 0.62, w * 0.5, 9, 0.16, q), col, { depth: 0.05, seed: r() * 99, amp: 0 }),
      ).position.z = 0.06;
      fine.cut(lobes(-w * 0.4, w * 0.62, w * 0.42, w * 0.34, 7, 0.16, q), shade(col, 1.02), 0.052);
      fine.cut(lobes(w * 0.27, w * 0.62, w * 0.4, w * 0.3, 7, 0.16, q), shade(col, 1.2), 0.112);
      for (let k = 0; k < 18; k++) {
        const right = k % 2,
          a = q() * TAU,
          d = Math.sqrt(q());
        fine.leaf(
          (right ? w * 0.35 : -w * 0.35) + Math.cos(a) * d * w * 0.46,
          w * 0.5 + Math.sin(a) * d * w * 0.36,
          (0.13 + q() * 0.08) * s,
          a,
          shade(col, q() < 0.6 ? 0.74 : 1.42),
          right ? 0.115 : 0.055,
        );
      }
      if (snowy) {
        const drip = [];
        for (let i = 0; i <= 12; i++)
          drip.push([0.1 - w * 0.68 + (i / 12) * w * 1.36, w * 0.86 - (i % 2 ? 0.05 + q() * 0.09 : 0)]);
        const over = [];
        for (let i = 1; i < 10; i++) {
          const a = (i / 10) * Math.PI;
          over.push([0.1 + Math.cos(a) * w * 0.7, w * 0.88 + Math.sin(a) * w * 0.24]);
        }
        add(card([...drip, ...over], T.cap, { depth: 0.05, amp: 0 })).position.z = 0.12;
        fine.flat(
          over.map(([x, y]) => [x + w * 0.04, w * 0.88 + (y - w * 0.88) * 0.5]),
          "#d5e1ef",
          0.171,
          0.2,
        );
      } else if (q() < 0.6) {
        const c = q() < 0.5 ? "#c9405a" : "#fbf1e2";
        for (let k = 0; k < 6; k++) fine.dot((q() - 0.4) * w * 1.3, w * (0.3 + q() * 0.5), 0.045, c, 0.119, 0.045, 7);
      }
      break;
    }
    case "rock": {
      const w = (0.4 + r() * 0.4) * s,
        pts = [
          [-w, 0],
          [w, 0],
          [w * 0.94, w * 0.42],
          [w * 0.7, w * 0.8],
          [w * 0.25, w * 0.98],
          [-w * 0.2, w * 1.05],
          [-w * 0.8, w * 0.6],
        ];
      add(card(pts, T.rock, { depth: 0.12, seed: r() * 99, amp: 0 }));
      // its face is folded: every side rises to a ridge, and takes the light its own way
      const inner = pts.map(([x, y]) => [x * 0.95, 0.02 + y * 0.95]);
      const px = (q() - 0.6) * w * 0.4,
        py = w * (0.5 + q() * 0.2);
      fine.lump(inner, T.rock, 0.121, w * 0.3, q, px, py);
      const crack = shade(T.rock, 0.6);
      fine.strip(w * 0.5, w * 0.62, w * 0.34, w * 0.4, 0.03, crack, 0.125 + w * 0.2, 0.018);
      fine.strip(w * 0.34, w * 0.4, w * 0.42, w * 0.22, 0.018, crack, 0.125 + w * 0.2, 0.004);
      // a small one leaning on it
      const o = q() < 0.5 ? -1 : 1,
        v = w * (0.3 + q() * 0.14),
        ox = o * w * 1.02;
      fine.lump(
        [
          [ox - v, 0],
          [ox + v, 0],
          [ox + v * 0.7, v * 0.75],
          [ox - v * 0.3, v * 0.95],
          [ox - v * 0.85, v * 0.5],
        ],
        shade(T.rock, 0.9),
        0.14,
        v * 0.35,
        q,
        ox - v * 0.1,
        v * 0.5,
      );
      if (snowy) {
        const cap = add(
          card(
            [
              [-w * 0.86, w * 0.56],
              [-w * 0.5, w * 0.62],
              [-w * 0.3, w * 0.76],
              [0, w * 0.72],
              [w * 0.24, w * 0.84],
              [w * 0.5, w * 0.72],
              [w * 0.76, w * 0.74],
              [w * 0.6, w * 0.95],
              [w * 0.2, w * 1.08],
              [-w * 0.2, w * 1.15],
              [-w * 0.6, w * 0.86],
            ],
            T.cap,
            { depth: 0.05, amp: 0 },
          ),
        );
        cap.position.z = 0.13 + w * 0.2;
      } else if (q() < 0.65) {
        const mz = 0.13 + w * 0.22;
        fine.cut(lobes(-w * 0.42, w * 0.82, w * 0.36, w * 0.15, 6, 0.25, q), "#6c9a4a", mz);
        fine.cut(lobes(-w * 0.45, w * 0.85, w * 0.22, w * 0.08, 5, 0.25, q), "#8dbb62", mz + 0.003);
      }
      break;
    }
    case "lantern": {
      const h = 2.4 * s,
        wood = "#5a3a26";
      add(card(rectPts(-0.06, 0, 0.12, h), wood, { depth: 0.08 }));
      add(card(rectPts(-0.06, h - 0.1, 0.55, 0.1), wood, { depth: 0.08 }));
      grainPost(fine, 0, 0.12, 0, h, wood, 0.082, q);
      fine.strip(0, h - 0.42, 0.3, h - 0.06, 0.06, shade(wood, 1.2), 0.083);
      fine.flat(
        [
          [-0.16, 0],
          [0.16, 0],
          [0.07, 0.24],
          [-0.07, 0.24],
        ],
        shade(wood, 0.85),
        0.085,
      );
      const body = [
        [0.25, h - 0.75],
        [0.6, h - 0.75],
        [0.66, h - 0.42],
        [0.42, h - 0.18],
        [0.19, h - 0.42],
      ];
      const lamp = add(
        card(body, "#ffd27a", {
          depth: 0.12,
          mat: paperMat("#f2dcae", { emissive: "#ffb347", emissiveIntensity: 1.6 }).clone(),
        }),
      );
      lamp.castShadow = false;
      lanternFrame(fine, body, "#6d452b", 0.125);
      g.userData.mat = lamp.material[0];
      const gl = glow("#ffc56b", 2.6, 0.55);
      gl.position.set(0.42, h - 0.48, 0.3);
      g.add(gl);
      g.userData.glow = gl;
      break;
    }
    case "crystal": {
      const n = 2 + Math.floor(r() * 2);
      for (let i = 0; i < n; i++) {
        const x = (r() - 0.5) * 0.6,
          h = (0.5 + r() * 0.7) * s,
          w = 0.14 + r() * 0.1,
          col = i % 2 ? "#cdeefc" : "#a9daf2",
          z = i * 0.05;
        add(
          card(
            [
              [x - w, 0],
              [x + w, 0],
              [x + w * 0.6, h * 0.8],
              [x, h],
              [x - w * 0.6, h * 0.8],
            ],
            col,
            {
              depth: 0.05,
              mat: paperMat(col, { emissive: "#7fc8ef", emissiveIntensity: 0.25, rough: 0.5 }),
            },
          ),
        ).position.z = z;
        // cut like a gem: a bright side, a dark one, and the small faces of its point
        const up = z + 0.052,
          e = x + w * (q() - 0.5) * 0.3;
        const lo = h * 0.7;
        fine.flat(
          [
            [x - w * 0.84, 0],
            [e, 0],
            [e, lo],
            [x - w * 0.56, h * 0.77],
          ],
          "#eefaff",
          up,
          -0.5,
          0.2,
        );
        fine.flat(
          [
            [e, 0],
            [x + w * 0.84, 0],
            [x + w * 0.56, h * 0.77],
            [e, lo],
          ],
          "#86bfe0",
          up,
          0.5,
          0,
        );
        fine.flat(
          [
            [x - w * 0.56, h * 0.77],
            [e, lo],
            [x, h * 0.95],
          ],
          "#ffffff",
          up,
          -0.4,
          0.6,
        );
        fine.flat(
          [
            [e, lo],
            [x + w * 0.56, h * 0.77],
            [x, h * 0.95],
          ],
          "#b4dcf0",
          up,
          0.4,
          0.6,
        );
      }
      break;
    }
    case "shroom": {
      // cave mushrooms with caps that glow a little
      const n = 2 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.34 + (r() - 0.5) * 0.1,
          h = (0.35 + r() * 0.55) * s,
          w = (0.17 + r() * 0.13) * s,
          z = 0.02 + i * 0.03;
        add(sheet(rectPts(x - 0.035, 0, 0.07, h), "#d9d2e6", { amp: 0 }));
        fine.strip(x + 0.018, 0, x + 0.018, h, 0.032, "#a99fc0", 0.004);
        fine.flat(
          [
            [x - 0.07, h * 0.62],
            [x + 0.07, h * 0.62],
            [x + 0.035, h * 0.76],
            [x - 0.035, h * 0.76],
          ],
          "#efe9f8",
          0.006,
        );
        const pts = [];
        for (let k = 0; k <= 12; k++)
          pts.push([x + Math.cos((k / 12) * Math.PI) * w, h + Math.sin((k / 12) * Math.PI) * w * 0.9]);
        const cap = add(card(pts, "#8fe0d0", { depth: 0.05, amp: 0, mat: GLOWCAP() }));
        cap.position.z = z;
        cap.castShadow = false;
        for (const [u, v, k] of [
          [-0.45, 0.3, 0.13],
          [0.08, 0.58, 0.16],
          [0.5, 0.26, 0.1],
        ])
          fine.dot(x + u * w, h + v * w, k * w, "#3f9c90", z + 0.052, k * w * 0.8, 7);
        fine.strip(x - w * 0.94, h + 0.012, x + w * 0.94, h + 0.012, 0.024, "#2f7f78", z + 0.053);
      }
      const gl = glow("#66e0c8", 1.7 * s, 0.35);
      gl.position.set(0, 0.5 * s, 0.2);
      g.add(gl);
      g.userData.glow = gl;
      break;
    }
    case "tuft": {
      // a low fan of cut grass blades (or frosted blades in the snow)
      const n = 4 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const a = (i / (n - 1) - 0.5) * 1.1,
          h = (0.32 + r() * 0.28) * s;
        const col = snowy ? (i % 2 ? "#9fb6b0" : "#c9d9de") : i % 2 ? "#6a9a48" : "#86b55c";
        for (const k of [0, 1])
          fine.blade(
            a * 0.08 + k * 0.05,
            0,
            Math.cos(a) * h * (k ? 0.68 : 1),
            Math.sin(a) * h * (k ? 1.3 : 1),
            0.04,
            shade(col, k ? 0.84 : 1),
            (i % 3) * 0.02 + k * 0.008,
            undefined,
            3,
          );
      }
      break;
    }
    case "cattails": {
      for (let i = 0; i < 2; i++) {
        const x = (i - 0.5) * 0.35,
          h = (1.6 + r() * 0.8) * s,
          z = i * 0.01;
        fine.strip(x, 0, x, h + 0.2, 0.07, "#4f6d38", z, 0.05);
        fine.strip(x + 0.015, 0, x + 0.012, h, 0.022, "#3c5529", z + 0.002);
        fine.blade(x, 0, h * (0.62 + q() * 0.2), -0.5 - q() * 0.35, 0.06, "#6d9147", z + 0.004);
        fine.blade(x, 0, h * (0.5 + q() * 0.2), 0.45 + q() * 0.35, 0.06, "#5d823d", z + 0.006);
        cattail(add, fine, x, h - 0.2, 0.55, 0.09, 0.02);
      }
      break;
    }
  }
  if (!fine.empty) add(fine.mesh());
  return g;
}

/** A cattail's head: rounded at both ends, a dry spike on top, light down one side. */
function cattail(add, fine, x, y, h, w, z) {
  add(
    card(
      [
        [x - w * 0.55, y],
        [x + w * 0.55, y],
        [x + w, y + w * 0.8],
        [x + w, y + h - w * 0.8],
        [x + w * 0.5, y + h],
        [x - w * 0.5, y + h],
        [x - w, y + h - w * 0.8],
        [x - w, y + w * 0.8],
      ],
      "#6b4126",
      { depth: 0.06, amp: 0 },
    ),
  ).position.z = z;
  const up = z + 0.062;
  fine.strip(x - w * 0.42, y + w * 0.8, x - w * 0.42, y + h - w * 0.8, w * 0.38, "#a06a3f", up);
  fine.strip(x + w * 0.55, y + w * 0.7, x + w * 0.55, y + h - w * 0.7, w * 0.5, "#4a2b18", up);
  fine.strip(x, y + h, x, y + h + 0.22, 0.032, "#c2a46a", z + 0.02, 0.006);
}
