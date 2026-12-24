// The little pop-up pieces that stand along the path: trees, pines, reeds, flowers, stones, lanterns. Each is a few
// cards (which throw the shadows and show their pale cut edges) with snipped and folded paper glued on (snip.js):
// leaves, creases, bark, frames. `r` places things, so how often it is asked must not change with the looks; the fine
// work has a random of its own, `q`.
import { drawWare, isWare } from "./wares.js";
import * as GFX from "../engine/index.js";
import { card, ellipsePts, glow, paperMat, rectPts, rng, sheet } from "./paper.js";
import { Snip, fringe, lobes, shade } from "./snip.js";
import { LEAVES, SUMI, chochin, chochinPts } from "./motifs.js";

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

/** Lets the shared shapes (motifs.js) be cut into a Snip, at depth z. */
export const into =
  (s, z = 0) =>
  (pts, color, dz = 0) =>
    s.cut(pts, color, z + dz);
/** The hoops, caps and crest over a round paper lantern whose lit body is chochinPts(...at). */
export const lanternFrame = (s, at, z, look) => chochin(into(s), ...at, z, look);

/** Five petals round (x, y), as wide as `w`. */
function blossom(s, x, y, w, color, heart, z, turn) {
  for (let j = 0; j < 5; j++) {
    const a = turn + (j / 5) * TAU;
    s.dot(x + Math.cos(a) * w * 0.55, y + Math.sin(a) * w * 0.55, w * 0.42, color, z, w * 0.42, 6);
  }
  s.dot(x, y, w * 0.26, heart, z + 0.002, w * 0.26, 5);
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
        flora = T.flora || ["leaf"],
        sort = flora[Math.floor(q() * flora.length)],
        leaves = LEAVES[sort];
      const barkSeed = r() * 99,
        n = 2 + Math.floor(r() * 2),
        crowns = [];
      for (let i = 0; i < n; i++)
        crowns.push({
          rr: (0.9 + r() * 0.5) * s,
          cx: (r() - 0.5) * 0.7,
          col: leaves[Math.floor(r() * leaves.length)],
          seed: r() * 99,
        });
      g.userData.leaves = leaves;
      if (sort === "bamboo") bambooStand(add, fine, h * 1.25, s, leaves, crowns, q);
      else if (sort === "matsu") oldPine(add, fine, h, s, leaves, crowns, barkSeed, q);
      else {
        const bark = sort === "cherry" ? "#5e4038" : "#7a5232",
          bloom = sort === "cherry";
        // a trunk that spreads at the foot and leans a little into its crown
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
            { depth: 0.05, seed: barkSeed, amp: 0.015 },
          ),
        );
        grainPost(fine, 0, 0.2, 0.25, h * 0.6, bark, 0.052, q);
        for (const f of [-1, 1]) fine.strip(0, h * 0.42, f * 0.5 * s, h * 0.66, 0.1, shade(bark, 0.9), 0.051, 0.05);
        const fruit = sort === "leaf" && q() < 0.4 ? "#e2703a" : null; // (persimmons)
        g.userData.fruit = fruit;
        crowns.forEach(({ rr, cx, col, seed: sd }, i) => {
          const cy = h * 0.55 + rr * 0.6 + i * 0.35,
            z = 0.06 * (i + 1);
          const m = add(card(lobes(cx, cy, rr, rr * 0.87, 11, 0.13, q), col, { depth: 0.05, seed: sd, amp: 0 }));
          m.position.z = z;
          // stacked sheets, lighter towards the sun, and cut leaves or blossoms all over
          const up = z + 0.051;
          fine.cut(lobes(cx - rr * 0.1, cy + rr * 0.12, rr * 0.74, rr * 0.62, 9, 0.14, q), shade(col, 1.1), up);
          fine.cut(
            lobes(cx - rr * 0.22, cy + rr * 0.27, rr * 0.42, rr * 0.33, 7, 0.16, q),
            bloom ? "#fbdde4" : shade(col, 1.26),
            up + 0.002,
          );
          for (let k = 0; k < 13; k++) {
            const a = q() * TAU,
              d = Math.sqrt(q()) * rr * 0.78,
              x = cx + Math.cos(a) * d,
              y = cy + Math.sin(a) * d * 0.85;
            if (bloom)
              blossom(fine, x, y, (0.1 + q() * 0.05) * s, k % 3 ? "#fff0f3" : "#f7c3d0", "#c9506f", up + 0.004, a);
            else
              fine.leaf(
                x,
                y,
                (0.16 + q() * 0.12) * s,
                a + (q() - 0.5) * 1.6,
                shade(col, k % 3 ? 0.82 + q() * 0.12 : 1.35),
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
        });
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
      const pal = snowy ? ["#c9d8f0", "#e9eef8", "#a9c2e8"] : ["#f3c34a", "#dc5a4a", "#fbf5e6", "#6f86c9"];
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
        // camellias, red under the snow
        for (let k = 0; k < 4; k++) {
          const x = (q() - 0.5) * w * 1.4,
            y = w * (0.28 + q() * 0.38);
          fine.dot(x, y, 0.075, "#a92f36", 0.119, 0.07, 7);
          fine.dot(x - 0.01, y + 0.01, 0.05, "#d6484a", 0.121, 0.046, 6);
          fine.dot(x, y, 0.02, "#f3cf72", 0.123, 0.02, 5);
        }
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
        stone = q() < 0.45;
      let lamp,
        lx = 0.42,
        ly = h - 0.55;
      if (stone) {
        // a stone lantern: foot, shaft, a lit window under a lifted roof
        const c = snowy ? "#a7afbf" : "#a39a8c",
          deep = 0.3;
        lx = 0;
        ly = 1.42 * s;
        const block = (pts, col, d = deep) => (add(card(pts, col, { depth: d, amp: 0.012 })).position.z = -d / 2);
        block(rectPts(-0.42 * s, 0, 0.84 * s, 0.18 * s), shade(c, 0.86));
        block(
          [
            [-0.17 * s, 0.18 * s],
            [0.17 * s, 0.18 * s],
            [0.12 * s, 1.02 * s],
            [-0.12 * s, 1.02 * s],
          ],
          c,
          0.24,
        );
        block(rectPts(-0.38 * s, 1.02 * s, 0.76 * s, 0.13 * s), shade(c, 0.92));
        block(
          [
            [-0.62 * s, 1.76 * s],
            [-0.5 * s, 1.68 * s],
            [0.5 * s, 1.68 * s],
            [0.62 * s, 1.76 * s],
            [0.22 * s, 2 * s],
            [0, 2.06 * s],
            [-0.22 * s, 2 * s],
          ],
          snowy ? T.cap : c,
          0.34,
        );
        const z = 0.152;
        for (const f of [-1, 1])
          fine.flat(rectPts(f * 0.27 * s - 0.05 * s, 1.15 * s, 0.1 * s, 0.53 * s), shade(c, 0.8), z);
        fine.flat(rectPts(-0.02 * s, 1.15 * s, 0.04 * s, 0.53 * s), shade(c, 0.7), z + 0.004);
        fine.dot(0, 2.12 * s, 0.09 * s, shade(c, 1.12), z, 0.11 * s);
        if (!snowy) fine.cut(lobes(-0.3 * s, 1.82 * s, 0.24 * s, 0.07 * s, 6, 0.25, q), "#7ba356", 0.172);
        lamp = add(
          card(rectPts(-0.24 * s, 1.15 * s, 0.48 * s, 0.53 * s), "#ffd27a", {
            depth: 0.2,
            amp: 0,
            mat: paperMat("#e6d3a4", { emissive: "#ffb347", emissiveIntensity: 1.6 }).clone(),
          }),
        );
        lamp.position.z = -0.1;
      } else {
        // a red paper lantern on a black post
        add(card(rectPts(-0.06, 0, 0.12, h), SUMI, { depth: 0.08 }));
        add(
          card(
            [
              [-0.24, h - 0.12],
              [0.6, h - 0.12],
              [0.72, h + 0.02],
              [-0.36, h + 0.02],
            ],
            SUMI,
            { depth: 0.08 },
          ),
        );
        grainPost(fine, 0, 0.12, 0, h, "#4a3c46", 0.082, q);
        fine.strip(0, h - 0.42, 0.26, h - 0.08, 0.05, "#4a3c46", 0.083);
        const at = [0.42, h - 0.86, h - 0.24, 0.25];
        lamp = add(
          card(chochinPts(...at), "#e8604a", {
            depth: 0.12,
            amp: 0,
            mat: paperMat("#dd5a44", { emissive: "#ff6a34", emissiveIntensity: 1.6 }).clone(),
          }),
        );
        lanternFrame(fine, at, 0.125, { mon: "#fff1d8" });
      }
      lamp.castShadow = false;
      g.userData.mat = lamp.material[0];
      const gl = glow("#ffc56b", 2.6, 0.55);
      gl.position.set(lx, ly, 0.3);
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
  if (isWare(kind)) drawWare(kind, fine, g, q, snowy, Snip);
  if (!fine.empty) add(fine.mesh());
  return g;
}

/** A stand of bamboo: jointed canes and sprays of long leaves. */
function bambooStand(add, fine, h, s, leaves, crowns, q) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.3 + (q() - 0.5) * 0.12,
      top = h * (0.78 + q() * 0.3),
      lean = (q() - 0.5) * 0.5,
      w = 0.065 + q() * 0.025,
      col = shade(leaves[i % leaves.length], 0.92),
      z = i * 0.03;
    const on = (t) => x + lean * t * t;
    add(
      card(
        [
          [x - w, 0],
          [x + w, 0],
          [on(0.5) + w * 0.9, top * 0.5],
          [on(1) + w * 0.6, top],
          [on(1) - w * 0.6, top],
          [on(0.5) - w * 0.9, top * 0.5],
        ],
        col,
        { depth: 0.04, amp: 0, seed: crowns[i % crowns.length].seed },
      ),
    ).position.z = z;
    const up = z + 0.042;
    fine.strip(x + w * 0.5, 0, on(0.5) + w * 0.45, top * 0.5, w * 0.6, shade(col, 0.78), up);
    for (let y = 0.3 + q() * 0.2; y < top - 0.1; y += 0.42 + q() * 0.08) {
      const cx = on(y / top);
      fine.strip(cx - w * 1.15, y, cx + w * 1.15, y, 0.035, shade(col, 0.62), up + 0.002);
      fine.strip(cx - w * 1.05, y + 0.03, cx + w * 1.05, y + 0.03, 0.022, shade(col, 1.4), up + 0.003);
      if (y > top * 0.4) {
        const f = q() < 0.5 ? -1 : 1,
          bx = cx + f * (0.2 + q() * 0.25),
          by = y + 0.12 + q() * 0.1;
        fine.strip(cx, y, bx, by, 0.022, shade(col, 0.8), up + 0.004);
        for (let k = 0; k < 4; k++)
          fine.leaf(
            bx,
            by,
            (0.3 + q() * 0.18) * s,
            (f > 0 ? 0 : Math.PI) + f * (-0.9 + k * 0.42 + (q() - 0.5) * 0.3),
            shade(leaves[k % leaves.length], 0.85 + q() * 0.35),
            up + 0.006 + k * 0.002,
            0.13,
          );
      }
    }
  }
}
/** An old pine: a trunk bent by the wind, holding flat clouds of needles out to its sides. */
function oldPine(add, fine, h, s, leaves, crowns, seed, q) {
  const bark = "#6d4a3a",
    f = q() < 0.5 ? 1 : -1;
  const X = [0, f * 0.26 * s, -f * 0.12 * s, f * 0.1 * s],
    Y = [0, h * 0.34, h * 0.66, h * 0.94],
    w = [0.2, 0.13, 0.1, 0.05];
  add(
    card([...X.map((x, i) => [x + w[i], Y[i]]), ...X.map((x, i) => [x - w[i], Y[i]]).reverse()], bark, {
      depth: 0.05,
      seed,
      amp: 0.02,
    }),
  );
  for (let i = 0; i < 3; i++)
    for (let k = 0; k < 4; k++) {
      const t = (k + 0.3 + q() * 0.4) / 4,
        x = X[i] + (X[i + 1] - X[i]) * t,
        y = Y[i] + (Y[i + 1] - Y[i]) * t;
      fine.lump(
        ellipsePts(x + (q() - 0.5) * 0.06, y, 0.07, 0.05, 6),
        shade(bark, 0.8 + q() * 0.5),
        0.052,
        0.012,
        q,
        x,
        y,
      );
    }
  [
    [f * 0.82, 0.46, 0.86],
    [-f * 0.74, 0.62, 0.82],
    [f * 0.5, 0.82, 0.74],
    [-f * 0.05, 1.02, 0.66],
  ].forEach(([cx, cy, rx], i) => {
    const c = crowns[i % crowns.length].col,
      x = cx * s,
      y = cy * h,
      R = rx * s,
      z = 0.05 + i * 0.05;
    fine.strip(X[1 + (i >> 1)], y - h * 0.12, x * 0.7, y - 0.06, 0.09, shade(bark, 0.85), 0.048, 0.05);
    const m = add(card(lobes(x, y, R, R * 0.36, 9, 0.2, q), shade(c, 0.9), { depth: 0.05, seed: seed + i, amp: 0 }));
    m.position.z = z;
    const up = z + 0.051;
    fine.cut(lobes(x - R * 0.06, y + R * 0.1, R * 0.8, R * 0.23, 8, 0.2, q), shade(c, 1.15), up);
    // fans of needles
    for (let k = 0; k < 11; k++) {
      const px = x + (q() - 0.5) * R * 1.5,
        py = y - R * 0.12 + q() * R * 0.3,
        col = shade(c, q() < 0.5 ? 0.75 : 1.42);
      for (let j = -1; j <= 1; j++) fine.leaf(px, py, 0.17 * s, Math.PI / 2 + j * 0.6, col, up + 0.004, 0.09);
    }
  });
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
