// The little pop-up pieces that stand along the path: trees, pines, reeds, flowers, stones, lanterns. Each is a few
// cards (which throw the shadows and show their pale cut edges) with snipped and folded paper glued on (snip.js):
// leaves, creases, bark, frames. `r` places things, so how often it is asked must not change with the looks; the fine
// work has a random of its own, `q`.
import { GROWS } from "./grows.js";
import { drawWare, isWare } from "./wares.js";
import * as GFX from "../engine/index.js";
import { card, ellipsePts, glow, paperMat, rectPts, rng, sheet } from "./paper.js";
import { Snip, lobes, shade } from "./snip.js";
import { LEAVES, SUMI, chochin, chochinPts } from "./motifs.js";

const TAU = Math.PI * 2;
/** Mushrooms by page (`T.caps`): cap, its light side, stalk and glow. Only those of the firefly night shine, in its green. */
const CAPS = {
  night: { cap: "#b9cf8a", top: "#dcecac", stalk: "#dfe0c4", back: "#a7ad8a", under: "#7f9a58", glow: "#a9d36a" },
  autumn: { cap: "#a8653a", top: "#c98a52", stalk: "#ead9bb", back: "#bfa27c", under: "#6f3f26", glow: null },
};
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
    snowy = T.snowy ?? T.cap === SNOW;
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
      else if (sort === "bare") deadTree(add, fine, h, s, barkSeed, q);
      else if (sort === "willow") willow(add, fine, h, s, leaves, barkSeed, q);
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
      // up on the ridge stand old bent pines with a load of snow on every cloud of needles, and bamboo white with rime
      const h = (2.4 + r() * 1.8) * s,
        seed = r() * 99;
      for (let i = 0; i < 6; i++) r(); // (the page's own dice are thrown as often as ever, see the top of the file)
      const plum = T.flora?.includes("plum") && q() < 0.55;
      if (T.flora?.includes("plum")) g.userData.leaves = plum ? LEAVES.plum : null;
      if (plum) plumTree(add, fine, h * 0.86, s, seed, q);
      else if (q() < 0.3) bambooStand(add, fine, h * 1.1, s, FROSTED, NEEDLES, q);
      else oldPine(add, fine, h * 0.9, s, null, NEEDLES, seed, q, T.cap);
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
      const pal = T.petals || ["#f3c34a", "#dc5a4a", "#fbf5e6", "#6f86c9"];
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
      const col = snowy ? "#7f9fa8" : T.bushes || "#6c9c50";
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
      } else if (T.ajisai) {
        // hydrangeas: round heads of small flowers, no two bushes quite the same blue
        const c = T.ajisai[Math.floor(q() * T.ajisai.length)];
        for (let k = 0; k < 6; k++) {
          const x = (k / 5 - 0.42) * w * 1.7 + (q() - 0.5) * 0.08,
            y = w * (0.5 + q() * 0.42),
            R = w * (0.2 + q() * 0.06),
            z = 0.119 + k * 0.004;
          fine.dot(x, y, R, shade(c, 0.78), z, R * 0.86, 12);
          for (let j = 0; j < 11; j++) {
            const a = q() * TAU,
              d = Math.sqrt(q()) * R * 0.8;
            fine.dot(
              x + Math.cos(a) * d,
              y + Math.sin(a) * d * 0.86,
              R * 0.27,
              shade(c, 0.95 + q() * 0.4),
              z + 0.002,
              R * 0.27,
              4,
            );
          }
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
        stone = q() < 0.45 && !T.roof; // (nobody carries one up onto the tiles)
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
    case "shroom": {
      // mushrooms on a cave's floor
      const M = CAPS[T.caps] || CAPS.night;
      const n = 2 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.34 + (r() - 0.5) * 0.1,
          h = (0.35 + r() * 0.55) * s,
          w = (0.17 + r() * 0.13) * s,
          z = 0.02 + i * 0.03;
        add(sheet(rectPts(x - 0.035, 0, 0.07, h), M.stalk, { amp: 0 }));
        fine.strip(x + 0.018, 0, x + 0.018, h, 0.032, M.back, 0.004);
        fine.flat(
          [
            [x - 0.07, h * 0.62],
            [x + 0.07, h * 0.62],
            [x + 0.035, h * 0.76],
            [x - 0.035, h * 0.76],
          ],
          shade(M.stalk, 1.08),
          0.006,
        );
        const pts = [];
        for (let k = 0; k <= 12; k++)
          pts.push([x + Math.cos((k / 12) * Math.PI) * w, h + Math.sin((k / 12) * Math.PI) * w * 0.9]);
        const cap = add(
          card(pts, M.cap, {
            depth: 0.05,
            amp: 0,
            ...(M.glow ? { mat: paperMat(M.cap, { emissive: M.glow, emissiveIntensity: 0.45 }) } : null),
          }),
        );
        cap.position.z = z;
        cap.castShadow = false;
        // (its crown catches the light, folded once down the side)
        fine.flat(
          [
            [x - 0.78 * w, h + 0.4 * w],
            [x - 0.1 * w, h + 0.42 * w],
            [x + 0.12 * w, h + 0.86 * w],
            [x - 0.42 * w, h + 0.76 * w],
          ],
          M.top,
          z + 0.052,
        );
        fine.strip(x - w * 0.94, h + 0.012, x + w * 0.94, h + 0.012, 0.024, M.under, z + 0.053);
      }
      if (M.glow) {
        const gl = glow(M.glow, 1.5 * s, 0.26);
        gl.position.set(0, 0.5 * s, 0.2);
        g.add(gl);
        g.userData.glow = gl;
      }
      break;
    }
    case "tuft": {
      // a low fan of cut grass blades (or frosted blades in the snow)
      const n = 4 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const a = (i / (n - 1) - 0.5) * 1.1,
          h = (0.32 + r() * 0.28) * s;
        const col = T.dry
          ? ["#b9a45c", "#9c8848"][i % 2]
          : snowy
            ? ["#c9d9de", "#9fb6b0"][i % 2]
            : ["#86b55c", "#6a9a48"][i % 2];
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
  GROWS[kind]?.({ g, add, f: fine, q, T, s });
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
const NEEDLES = ["#3f6b58", "#4d7a64", "#36604f"].map((col) => ({ col }));
const FROSTED = ["#6f9079", "#87a68c", "#5e8270", "#a9c4b0"]; // (bamboo leaves with rime on them)
/** An old pine: a trunk bent by the wind, holding flat clouds of needles out to its sides. */
function oldPine(add, fine, h, s, leaves, crowns, seed, q, snow = null) {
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
    if (!snow) return;
    // the snow lies on top in a soft roll, blue in its hollows, and lets the needles look out under it
    fine.flat(lobes(x, y + R * 0.2, R * 0.86, R * 0.19, 7, 0.16, q), "#c3d3e8", up + 0.06, 0, 0.3);
    fine.flat(lobes(x - R * 0.03, y + R * 0.25, R * 0.8, R * 0.16, 7, 0.16, q), "#ffffff", up + 0.066, -0.2, 0.9);
  });
}

/** A willow over the water: a leaning trunk, and long strings of leaves let down from it. */
function willow(add, fine, h, s, leaves, seed, q) {
  const f = q() < 0.5 ? 1 : -1,
    bark = "#75603f";
  add(
    card(
      [
        [-0.2, 0],
        [0.2, 0],
        [0.1 + f * 0.12, h * 0.4],
        [0.09 + f * 0.34, h * 0.88],
        [-0.05 + f * 0.34, h * 0.88],
        [-0.11 + f * 0.12, h * 0.4],
      ],
      bark,
      { depth: 0.05, seed, amp: 0.02 },
    ),
  );
  grainPost(fine, f * 0.06, 0.16, 0.2, h * 0.5, bark, 0.052, q);
  const cx = f * 0.34;
  const crown = add(
    card(lobes(cx, h * 0.98, 0.95 * s, 0.4 * s, 9, 0.2, q), shade(leaves[0], 0.86), { depth: 0.05, seed, amp: 0 }),
  );
  crown.position.z = 0.05;
  fine.cut(lobes(cx - 0.06, h * 1.02, 0.74 * s, 0.26 * s, 8, 0.2, q), leaves[1], 0.102);
  for (let i = 0; i < 17; i++) {
    const u = (i / 16) * 2 - 1,
      x0 = cx + u * 0.95 * s,
      y0 = h * (1 - u * u * 0.1),
      drop = h * (0.42 + q() * 0.3) * (1 - Math.abs(u) * 0.12),
      sway = u * 0.24 + (q() - 0.5) * 0.12,
      z = 0.106 + (i % 4) * 0.006,
      c = leaves[i % leaves.length];
    const at = (t) => [x0 + sway * Math.sqrt(t), y0 - drop * t];
    for (let k = 0; k < 9; k++) {
      const [ax, ay] = at(k / 9),
        [bx, by] = at((k + 1) / 9);
      fine.strip(ax, ay, bx, by, 0.018, shade(c, 0.74), z);
      for (const side of [1, -1])
        fine.leaf(bx, by, 0.2 * s, -Math.PI / 2 + side * 0.42, k % 3 ? c : shade(c, 1.2), z + 0.002, 0.14);
    }
  }
}
/** A dead tree in the marsh: a split trunk and crooked limbs, nothing on them but a rag of moss. */
function deadTree(add, fine, h, s, seed, q) {
  const bark = "#7d6a54",
    f = q() < 0.5 ? 1 : -1;
  add(
    card(
      [
        [-0.24, 0],
        [0.24, 0],
        [0.13 + f * 0.06, h * 0.4],
        [0.09 - f * 0.05, h * 0.78],
        [-0.02 - f * 0.05, h * 0.9],
        [-0.1 - f * 0.05, h * 0.74],
        [-0.13 + f * 0.06, h * 0.4],
      ],
      bark,
      { depth: 0.05, seed, amp: 0.02 },
    ),
  );
  grainPost(fine, 0, 0.18, 0.05, h * 0.6, bark, 0.052, q);
  for (const [y0, dx, y1, x2, y2, w] of [
    [0.42, 0.42, 0.6, 0.95, 0.68, 0.08],
    [0.55, -0.4, 0.78, -0.82, 0.8, 0.075],
    [0.7, 0.28, 0.92, 0.62, 1.1, 0.06],
    [0.76, -0.24, 0.98, -0.3, 1.18, 0.05],
  ]) {
    const z = 0.055 + w * 0.05;
    fine.strip(0, y0 * h, dx * f, y1 * h, w * 1.4, bark, z, w);
    fine.strip(dx * f, y1 * h, x2 * f, y2 * h, w, shade(bark, 0.88), z + 0.001, w * 0.25);
    fine.strip(
      dx * f,
      y1 * h,
      (dx * 0.7 + x2 * 0.3) * f,
      y2 * h + 0.24,
      w * 0.6,
      shade(bark, 1.12),
      z + 0.001,
      w * 0.15,
    );
    // moss hanging in rags
    for (let k = 0; k < 3; k++) {
      const t = 0.2 + q() * 0.7,
        x = (dx + (x2 - dx) * t) * f,
        y = (y1 + (y2 - y1) * t) * h,
        l = (0.16 + q() * 0.26) * s;
      fine.flat([[x - 0.045, y], [x + 0.045, y], [x + 0.012, y - l], [x - 0.02, y - l * 0.8]], k % 2 ? "#a89c62" : "#8f8850", z + 0.004); // prettier-ignore
    }
  }
}
/** A plum in blossom before the snow has gone: black, crooked wood, and small red and pink flowers right on it. */
function plumTree(add, fine, h, s, seed, q) {
  const bark = "#4c3a3c",
    f = q() < 0.5 ? 1 : -1;
  const limbs = [
    [[0, 0], [f * 0.16, h * 0.3], [-f * 0.08, h * 0.55], 0.17],
    [[-f * 0.08, h * 0.55], [f * 0.42, h * 0.78], [f * 0.95, h * 0.86], 0.1],
    [[-f * 0.08, h * 0.55], [-f * 0.34, h * 0.82], [-f * 0.28, h * 1.14], 0.1],
    [[f * 0.12, h * 0.34], [-f * 0.42, h * 0.5], [-f * 0.96, h * 0.6], 0.08],
    [[f * 0.42, h * 0.78], [f * 0.42, h], [f * 0.62, h * 1.2], 0.06],
    [[-f * 0.42, h * 0.5], [-f * 0.62, h * 0.74], [-f * 0.76, h * 0.96], 0.055],
  ];
  const [a, b, c] = limbs[0];
  add(
    card(
      [
        [a[0] - 0.19, 0],
        [a[0] + 0.19, 0],
        [b[0] + 0.12, b[1]],
        [c[0] + 0.1, c[1]],
        [c[0] - 0.1, c[1]],
        [b[0] - 0.12, b[1]],
      ],
      bark,
      { depth: 0.05, seed, amp: 0.02 },
    ),
  );
  grainPost(fine, f * 0.06, 0.18, 0.1, h * 0.42, bark, 0.052, q);
  const pal = q() < 0.5 ? ["#d8486a", "#ea7f98", "#c23458"] : ["#f3a9bb", "#fbd3dc", "#ea8aa4"];
  limbs.forEach(([p0, p1, p2, w], i) => {
    const z = 0.054 + i * 0.006;
    if (i) {
      fine.strip(...p0, ...p1, w * 1.1, bark, z, w * 0.8);
      fine.strip(...p1, ...p2, w * 0.8, shade(bark, 1.15), z + 0.001, w * 0.3);
      // snow still lies along the top of the wood
      fine.flat([[p1[0], p1[1] + w * 0.3], [p2[0], p2[1] + w * 0.16], [p2[0], p2[1] + w * 0.6], [p1[0], p1[1] + w * 1.1]], "#ffffff", z + 0.004, -0.2, 0.9); // prettier-ignore
    }
    for (let k = 0; k < (i ? 11 : 3); k++) {
      const t = i ? q() : 0.8 + q() * 0.2,
        [x0, y0] = t < 0.5 ? p0 : p1,
        [x1, y1] = t < 0.5 ? p1 : p2,
        u = (t % 0.5) * 2,
        x = x0 + (x1 - x0) * u + (q() - 0.5) * 0.22,
        y = y0 + (y1 - y0) * u + (q() - 0.3) * 0.2;
      if (k % 4 === 3) fine.dot(x, y, 0.05 * s, pal[2], z + 0.012, 0.055 * s, 7);
      else blossom(fine, x, y, (0.13 + q() * 0.05) * s, pal[k % 3], "#f6d273", z + 0.012 + (k % 5) * 0.002, q() * TAU);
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
