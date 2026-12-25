// What people left along the path before the ink came: stone jizo with their red bibs, a tea bench under a red
// umbrella, sake barrels, a drum, wind bells, a bamboo pipe that tips into its basin, old blades with rags on them, and
// up on the ridge spears in a rack, cairns and hares made of snow. One mesh each; they stand behind the play line, spring up with
// the page and answer a blow like every other prop (levelView.js places them, touches.js says what they throw).
import * as GFX from "../engine/index.js";
import { AI, KIN, SHU, SHU_D, SNOW, SUMI, WASHI, crest, shide } from "./motifs.js";
import { hinge } from "./batch.js";
import { card, glow, paperMat } from "./paper.js";
import { shade } from "./snip.js";

const STONE = "#a9a79c",
  STONE_D = "#86857c",
  WOOD = "#7a5232",
  BAMBOO = "#8fae58",
  STEEL = "#c3cbd3";
const box = (x, y, w, h) => [
  [x - w / 2, y],
  [x + w / 2, y],
  [x + w / 2, y + h],
  [x - w / 2, y + h],
];
const oval = (x, y, w, h, n = 14, a0 = 0, a1 = Math.PI * 2) => {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / (a1 - a0 > 6 ? n : n - 1);
    pts.push([x + Math.cos(a) * w, y + Math.sin(a) * h]);
  }
  return pts;
};

/** A light in it: a card that glows, and the halo it throws, which flares as Kit runs by (levelView.js). */
function lit(g, pts, z, color, emissive, k) {
  const m = card(pts, color, {
    depth: 0.02,
    amp: 0,
    cast: false,
    mat: paperMat(color, { emissive, emissiveIntensity: k }),
  });
  m.position.z = z;
  g.add(m);
}
function halo(g, y, size, opacity, color = "#ffb45c") {
  const gl = glow(color, size, opacity);
  gl.position.set(0, y, 0.2);
  g.add(gl);
  g.userData.glow = gl;
}

/** kind -> draws itself with the snip `s`; `g` is its group, `q` its random, `snow` its land. */
const WARES = {
  jizo(s, g, q, snow) {
    const body = [
      [-0.27, 0.12],
      [0.27, 0.12],
      [0.25, 0.5],
      [0.15, 0.68],
      [-0.15, 0.68],
      [-0.25, 0.5],
    ];
    s.cut(box(0, 0, 0.74, 0.14), STONE_D, 0);
    s.cut(box(0, 0.1, 0.6, 0.06), STONE, 0.004);
    s.cut(body, STONE, 0.02);
    s.cut([body[1], body[2], body[3], [0.03, 0.68], [0.1, 0.12]], STONE_D, 0.024);
    s.dot(0, 0.83, 0.2, STONE, 0.03, 0.21, 14);
    s.cut(oval(0.02, 0.83, 0.18, 0.2, 8, -1.4, 1.4), shade(STONE, 0.9), 0.034);
    // a quiet face, its red bib, and the cap somebody knitted
    for (const f of [-1, 1]) s.strip(f * 0.11, 0.83, f * 0.04, 0.82, 0.018, SUMI, 0.04);
    s.strip(-0.025, 0.755, 0.025, 0.755, 0.014, SUMI, 0.04);
    s.cut(
      [
        [-0.17, 0.67],
        [0.17, 0.67],
        [0.2, 0.45],
        [0.1, 0.36],
        [-0.1, 0.36],
        [-0.2, 0.45],
      ],
      SHU,
      0.044,
    );
    s.strip(-0.19, 0.46, 0.19, 0.46, 0.02, WASHI, 0.048);
    s.cut(oval(0, 0.88, 0.215, 0.19, 12, 0, Math.PI), snow ? SNOW : SHU, 0.046);
    s.strip(-0.22, 0.885, 0.22, 0.885, 0.045, snow ? "#dfe8f4" : SHU_D, 0.05);
    // stones stacked beside it, one for each wish
    [
      [0.52, 0.06, 0.15, 0.07],
      [0.51, 0.17, 0.11, 0.055],
      [0.53, 0.26, 0.07, 0.04],
    ].forEach(([x, y, w, h], i) => s.dot(x, y, w, i % 2 ? STONE : STONE_D, 0.03 + i * 0.003, h, 9));
  },

  umbrella(s, g, q, snow) {
    // the bench, a red cloth over it, and tea for whoever comes by
    for (const x of [-0.55, 0.55]) s.cut(box(x, 0, 0.09, 0.36), shade(WOOD, 0.8), 0);
    s.cut(box(0, 0.33, 1.5, 0.1), WOOD, 0.01);
    s.cut(box(0.05, 0.22, 1.05, 0.2), SHU, 0.02);
    s.strip(-0.47, 0.25, 0.57, 0.25, 0.02, KIN, 0.024);
    s.cut(box(0.32, 0.43, 0.13, 0.11), AI, 0.026);
    s.strip(0.255, 0.53, 0.385, 0.53, 0.02, WASHI, 0.03);
    s.dot(0.02, 0.47, 0.13, "#d8c49a", 0.026, 0.035, 9);
    for (const [x, c] of [
      [-0.05, "#f3a9bd"],
      [0.03, WASHI],
      [0.1, "#9cc46a"],
    ])
      s.dot(x, 0.52, 0.042, c, 0.03, 0.042, 9);
    // the umbrella: ribs, a paler ring, and a scalloped edge
    s.strip(-0.62, 0, -0.62, 1.75, 0.05, shade(WOOD, 0.75), -0.01);
    const R = 1.02,
      y0 = 1.42,
      n = 8,
      rim = [];
    for (let i = 0; i <= n; i++) {
      const k = (i / n) * 2 - 1;
      rim.push([-0.62 + k * R, y0 + (1 - k * k) * 0.05]);
    }
    for (let i = 0; i < n; i++) {
      const a = rim[i],
        b = rim[i + 1],
        lean = (i + 0.5) / n - 0.5;
      s.flat(
        [a, [(a[0] + b[0]) / 2, y0 + 0.07], b, [-0.62, 1.98]],
        shade(SHU, 1.06 - Math.abs(lean) * 0.5 - lean * 0.2),
        0.05,
        lean,
        0.4,
      );
      const p = (c, t) => [-0.62 + (c[0] + 0.62) * t, 1.98 + (c[1] - 1.98) * t];
      s.flat([p(a, 0.72), p(b, 0.72), p(b, 0.6), p(a, 0.6)], WASHI, 0.054, lean, 0.4);
    }
    s.dot(-0.62, 1.99, 0.06, SUMI, 0.058, 0.05, 8);
    if (snow) s.cut(oval(-0.62, 1.86, 0.5, 0.2, 10, 0.1, Math.PI - 0.1), SNOW, 0.06);
  },

  barrels(s, g, q, snow) {
    // straw-wrapped sake barrels, each with its maker's mark
    const one = (x, y, i) => {
      const straw = i % 2 ? "#e8d7a8" : "#f0e3bd";
      s.cut(
        [
          [x - 0.27, y],
          [x + 0.27, y],
          [x + 0.31, y + 0.28],
          [x + 0.27, y + 0.56],
          [x - 0.27, y + 0.56],
          [x - 0.31, y + 0.28],
        ],
        straw,
        0.02 + i * 0.012,
      );
      const z = 0.024 + i * 0.012;
      s.strip(x + 0.2, y + 0.02, x + 0.22, y + 0.54, 0.12, shade(straw, 0.9), z);
      for (const k of [0.06, 0.5]) s.strip(x - 0.285, y + k, x + 0.285, y + k, 0.035, "#a98a4e", z + 0.002);
      s.dot(x - 0.02, y + 0.29, 0.155, i === 2 ? AI : SHU, z + 0.003, 0.155, 14);
      crest(
        (pts, c, dz = 0) => s.cut(pts, c, z + 0.005 + dz * 0.2),
        x - 0.02,
        y + 0.29,
        0.1,
        WASHI,
        0,
        i === 2 ? AI : SHU,
      );
    };
    one(-0.32, 0, 0);
    one(0.33, 0, 1);
    one(0, 0.56, 2);
    if (snow) s.cut(oval(0, 1.11, 0.3, 0.12, 9, 0, Math.PI), SNOW, 0.07);
  },

  drum(s, g, q, snow) {
    // a big drum on its stand, waiting for the festival
    for (const f of [-1, 1]) {
      s.strip(f * 0.5, 0, f * 0.3, 0.55, 0.1, SHU_D, 0);
      s.strip(f * 0.42, 1.36, f * 0.42, 0.1, 0.075, SHU, 0.004);
    }
    s.strip(-0.6, 0.06, 0.6, 0.06, 0.11, SHU, 0.008);
    s.dot(0.05, 0.88, 0.56, shade("#8a3b22", 0.8), 0.012, 0.56, 20);
    s.dot(0, 0.88, 0.53, "#8a3b22", 0.02, 0.53, 20);
    s.dot(0, 0.88, 0.45, WASHI, 0.026, 0.45, 20);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      s.dot(Math.cos(a) * 0.49, 0.88 + Math.sin(a) * 0.49, 0.022, KIN, 0.03, 0.022, 5);
    }
    // three commas chasing each other
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5,
        x = Math.cos(a) * 0.14,
        y = 0.88 + Math.sin(a) * 0.14;
      s.dot(x, y, 0.105, SUMI, 0.032, 0.105, 10);
      const b = a + 1.35;
      s.flat(
        [
          [x + Math.cos(a) * 0.1, y + Math.sin(a) * 0.1],
          [Math.cos(b) * 0.3, 0.88 + Math.sin(b) * 0.3],
          [x - Math.cos(a) * 0.02, y - Math.sin(a) * 0.02],
        ],
        SUMI,
        0.032,
      );
    }
    if (snow) s.cut(oval(0, 1.36, 0.4, 0.1, 9, 0, Math.PI), SNOW, 0.04);
  },

  windbell(s, g, q, snow) {
    // a bent bamboo with a glass bell on it, and a paper slip for the wind to pull at
    s.strip(-0.16, 0, -0.12, 1.55, 0.065, BAMBOO, 0, 0.05);
    s.strip(-0.12, 1.53, 0.1, 1.86, 0.05, BAMBOO, 0.002, 0.04);
    s.strip(0.09, 1.85, 0.42, 1.82, 0.04, shade(BAMBOO, 0.9), 0.004, 0.025);
    for (const y of [0.42, 0.86, 1.28]) s.strip(-0.19, y, -0.1, y, 0.03, shade(BAMBOO, 0.75), 0.006);
    s.leaf(-0.12, 1.5, 0.34, 2.5, BAMBOO, 0.01, 0.2);
    s.leaf(-0.1, 1.55, 0.3, 0.5, shade(BAMBOO, 1.1), 0.01, 0.2);
    s.strip(0.4, 1.82, 0.4, 1.62, 0.012, SUMI, 0.01);
    s.cut(oval(0.4, 1.44, 0.17, 0.19, 12, -0.25, Math.PI + 0.25), snow ? "#cfe6f5" : "#a9d8d8", 0.02);
    s.cut(oval(0.35, 1.47, 0.05, 0.09, 8), "#eefaff", 0.024);
    s.dot(0.44, 1.46, 0.045, SHU, 0.026, 0.045, 7);
    s.strip(0.4, 1.42, 0.4, 1.2, 0.012, SUMI, 0.018);
    s.cut(box(0.4, 0.86, 0.11, 0.35), WASHI, 0.022);
    s.strip(0.4, 0.92, 0.4, 1.14, 0.03, SHU, 0.026);
  },

  bamboo(s, g, q, snow, tip) {
    // the pipe that feeds it, the basin, and the one that fills and knocks (`tip` is drawn apart: it moves)
    s.strip(-0.75, 0, -0.75, 1.1, 0.14, BAMBOO, 0);
    for (const y of [0.3, 0.72]) s.strip(-0.83, y, -0.67, y, 0.03, "#dfe3b4", 0.004);
    s.strip(-0.86, 0.98, -0.32, 0.86, 0.12, shade(BAMBOO, 1.1), 0.01, 0.11);
    s.dot(-0.32, 0.86, 0.035, "#4c5f2e", 0.014, 0.055, 8);
    s.strip(-0.29, 0.82, -0.26, 0.55, 0.05, "#dff3fa", 0.012);
    for (const x of [-0.12, 0.12]) s.strip(x, 0, x, 0.56, 0.09, shade(WOOD, 0.8), x > 0 ? 0.05 : 0);
    s.dot(0.55, 0.13, 0.36, STONE_D, 0.02, 0.2, 12);
    s.dot(0.52, 0.17, 0.31, STONE, 0.024, 0.17, 12);
    s.dot(0.53, 0.24, 0.23, "#6f9fae", 0.028, 0.07, 12);
    s.dot(-0.62, 0.06, 0.16, STONE, 0.02, 0.1, 8);
    s.blade(0.95, 0, 0.42, 0.2, 0.035, snow ? "#c9d9de" : "#6d9147", 0.01);
    s.blade(0.88, 0, 0.5, -0.1, 0.035, snow ? "#9fb6b0" : "#5d823d", 0.012);
    tip.strip(-0.46, 0, 0.54, 0, 0.18, shade(BAMBOO, 1.05), 0.055, 0.17);
    tip.strip(-0.46, -0.05, 0.54, -0.05, 0.07, shade(BAMBOO, 0.85), 0.057);
    for (const x of [-0.12, 0.2]) tip.strip(x, -0.1, x, 0.1, 0.035, "#dfe3b4", 0.059);
    tip.dot(-0.46, 0, 0.045, "#4c5f2e", 0.06, 0.085, 8);
  },

  blades(s, g, q, snow) {
    // swords left standing where their owners fell, with what the wind left of a banner
    const one = (x, h, lean, z, rag) => {
      const tx = x + lean * h,
        ux = lean / Math.hypot(lean, 1),
        uy = 1 / Math.hypot(lean, 1);
      const at = (d, o = 0) => [x + ux * d + uy * o, uy * d - ux * o];
      s.flat([at(0, -0.035), at(0, 0.035), at(h, 0.03), at(h, -0.03)], STEEL, z);
      s.flat([at(0, 0.005), at(0, 0.035), at(h, 0.03), at(h, 0.005)], shade(STEEL, 0.72), z + 0.002);
      s.flat([at(h, -0.12), at(h, 0.12), at(h + 0.045, 0.12), at(h + 0.045, -0.12)], KIN, z + 0.004);
      s.flat(
        [at(h + 0.045, -0.035), at(h + 0.045, 0.035), at(h + 0.36, 0.03), at(h + 0.36, -0.03)],
        rag ? AI : SUMI,
        z + 0.004,
      );
      for (const k of [0.11, 0.19, 0.27])
        s.flat([at(h + k, -0.03), at(h + k + 0.035, 0), at(h + k, 0.03), at(h + k - 0.035, 0)], WASHI, z + 0.006);
      if (!rag) return;
      s.flat(
        [
          [tx - 0.02, uy * h + 0.02],
          [tx + 0.5, uy * h - 0.1],
          [tx + 0.36, uy * h - 0.2],
          [tx + 0.42, uy * h - 0.34],
          [tx + 0.04, uy * h - 0.14],
        ],
        SHU,
        z + 0.008,
        0.2,
        0,
      );
    };
    one(-0.3, 0.62, -0.16, 0, false);
    one(0.06, 0.82, 0.1, 0.02, true);
    one(0.46, 0.5, 0.3, 0.01, false);
    s.dot(0.05, 0.02, 0.5, snow ? SNOW : "#7b6a4a", 0.04, 0.08, 12);
  },

  rack(s, g, q, snow) {
    // spears and a long bow, put away tidily by someone who meant to come back
    for (const x of [-0.6, 0.6]) {
      s.strip(x, 0, x, 1.12, 0.09, shade(WOOD, 0.8), 0);
      s.strip(x - 0.16, 0.03, x + 0.16, 0.03, 0.07, shade(WOOD, 0.7), 0.004);
    }
    [-0.36, -0.1, 0.16].forEach((x, i) => {
      const top = 1.75 + i * 0.08;
      s.strip(x, 0.06, x + 0.02, top, 0.045, i % 2 ? SUMI : SHU_D, 0.02);
      s.flat(
        [
          [x - 0.045, top],
          [x + 0.02, top + 0.34],
          [x + 0.085, top],
        ],
        STEEL,
        0.024,
      );
      s.flat(
        [
          [x + 0.02, top],
          [x + 0.02, top + 0.34],
          [x + 0.085, top],
        ],
        shade(STEEL, 0.75),
        0.026,
      );
      s.strip(x + 0.02, top + 0.01, x + 0.02, top - 0.12, 0.1, i % 2 ? SHU : KIN, 0.028, 0.03);
    });
    for (let i = 0; i < 9; i++) {
      const y = (k) => 0.1 + k * 0.2,
        b = (k) => 0.42 + Math.sin((k / 9) * Math.PI) * 0.14;
      s.strip(b(i), y(i), b(i + 1), y(i + 1), 0.045, i % 3 ? "#5a2f24" : SHU, 0.022);
    }
    s.strip(0.42, 0.1, 0.42, 1.9, 0.01, WASHI, 0.02);
    for (const y of [0.45, 0.98]) s.cut(box(0, y, 1.36, 0.085), WOOD, 0.04);
    if (snow) for (const y of [0.53, 1.06]) s.cut(oval(-0.1, y, 0.5, 0.05, 8, 0, Math.PI), SNOW, 0.044);
  },

  brazier(s, g, q, snow) {
    // an iron basket on three legs, pine logs burning in it: they stand along the road to a lord's gate
    const iron = "#3c3a42";
    for (const [a, b] of [[-0.42, -0.12], [0.42, 0.12], [0.03, 0]]) s.strip(a, 0, b, 0.95, 0.055, iron, 0.004); // prettier-ignore
    s.strip(-0.27, 0.42, 0.27, 0.42, 0.04, shade(iron, 1.3), 0.008);
    if (snow) s.cut(oval(0, 0, 0.55, 0.12, 9, 0, Math.PI), SNOW, 0.012);
    lit(g, [[-0.27, 1.12], [0.27, 1.12], [0.24, 1.42], [0.34, 1.62], [0.17, 1.6], [0.12, 1.98], [-0.03, 1.72], [-0.13, 1.86], [-0.17, 1.56], [-0.33, 1.6], [-0.24, 1.36]], 0.02, "#f08a34", "#ff6a1c", 0.9); // prettier-ignore
    lit(g, [[-0.17, 1.12], [0.17, 1.12], [0.16, 1.36], [0.05, 1.62], [-0.03, 1.46], [-0.12, 1.54], [-0.15, 1.3]], 0.034, "#ffdc88", "#ffbe50", 1.2); // prettier-ignore
    for (const [a, b, c] of [[-0.24, 0.2, "#5a3a28"], [0.24, -0.16, "#6e4830"]]) s.strip(a, 1.08, b, 1.3, 0.1, c, 0.058); // prettier-ignore
    // the basket: hoops and bars
    for (let i = 0; i <= 5; i++) {
      const u = i / 2.5 - 1;
      s.strip(u * 0.2, 0.92, u * 0.36, 1.3, 0.032, iron, 0.066);
    }
    for (const [y, w] of [[0.93, 0.21], [1.12, 0.29], [1.3, 0.38]]) s.strip(-w, y, w, y, 0.045, shade(iron, 1.25), 0.07); // prettier-ignore
    halo(g, 1.45, 3, 0.42, "#ff9a48");
  },

  lampstring(s, g) {
    // two poles with a rope between them, and round festival lanterns hung along it, white and red by turns
    const X = 1.5,
      at = (u) => [u * X, 2.3 - (1 - u * u) * 0.34];
    for (const f of [-1, 1]) {
      s.strip(f * X, 0, f * X, 2.5, 0.07, "#7f9a4c", 0);
      for (const y of [0.5, 1.15, 1.8]) s.strip(f * X - 0.04, y, f * X + 0.04, y, 0.03, "#5c7636", 0.003);
      shide((p, c, dz = 0) => s.cut(p, c, 0.01 + dz * 0.2), f * X, 2.2, 0.3);
    }
    for (let i = 0; i < 8; i++) s.strip(...at(i / 4 - 1), ...at((i + 1) / 4 - 1), 0.022, "#c9ab74", 0.006);
    for (let i = 0; i < 5; i++) {
      const [x, y] = at((i - 2) * 0.36),
        red = i % 2;
      lit(g, oval(x, y - 0.24, 0.155, 0.18, 14), 0.014, red ? "#e8604a" : "#ffe9bc", red ? "#d8341c" : "#ffb860", 0.6);
      s.strip(x - 0.075, y - 0.06, x + 0.075, y - 0.06, 0.035, SUMI, 0.04);
      s.strip(x - 0.075, y - 0.42, x + 0.075, y - 0.42, 0.035, SUMI, 0.04);
      for (const k of [-0.09, 0, 0.09]) {
        const w = Math.sqrt(1 - (k / 0.18) ** 2) * 0.15;
        s.strip(x - w, y - 0.24 + k, x + w, y - 0.24 + k, 0.01, red ? "#a82c1e" : "#d8a860", 0.038);
      }
      s.strip(x, y - 0.44, x, y - 0.56, 0.03, red ? KIN : SHU, 0.038);
    }
    halo(g, 1.8, 3.2, 0.3);
  },

  stall(s, g) {
    // a festival stall: a striped awning, fox masks on the rack, candy apples and pinwheels on the counter
    for (const f of [-1, 1]) s.strip(f * 0.92, 0, f * 0.92, 1.85, 0.08, WOOD, 0);
    s.cut(box(0, 0.5, 1.8, 1.2), "#4a3240", -0.004);
    s.cut(box(0, 0, 1.96, 0.62), "#a5733f", 0.02);
    for (let i = 0; i < 4; i++) s.strip(-0.72 + i * 0.48, 0.02, -0.72 + i * 0.48, 0.6, 0.014, "#7a5232", 0.023);
    s.cut(box(0, 0.6, 2.08, 0.09), "#c79a5e", 0.03);
    s.cut(box(0, 0.16, 0.9, 0.34), AI, 0.026);
    crest((p, c, dz = 0) => s.cut(p, c, 0.03 + dz * 0.2), 0, 0.33, 0.12, WASHI, 0, AI);
    // masks in a row: white foxes, their ears and cheeks red
    for (const [x, y] of [
      [-0.56, 1.3],
      [0, 1.34],
      [0.56, 1.3],
    ]) {
      // prettier-ignore
      s.cut([[x - 0.17, y + 0.02], [x - 0.2, y + 0.26], [x - 0.07, y + 0.13], [x + 0.07, y + 0.13], [x + 0.2, y + 0.26], [x + 0.17, y + 0.02], [x + 0.06, y - 0.2], [x - 0.06, y - 0.2]], "#fbf6ea", 0.012); // prettier-ignore
      for (const f of [-1, 1]) {
        s.cut([[x + f * 0.17, y + 0.21], [x + f * 0.16, y + 0.08], [x + f * 0.09, y + 0.12]], SHU, 0.016); // prettier-ignore
        s.strip(x + f * 0.13, y + 0.03, x + f * 0.045, y - 0.015, 0.026, SUMI, 0.017);
        s.strip(x + f * 0.13, y - 0.05, x + f * 0.08, y - 0.07, 0.016, SHU, 0.017);
      }
      s.dot(x, y - 0.165, 0.022, SUMI, 0.018, 0.018, 6);
    }
    // candy apples on their sticks, and a pinwheel
    for (let i = 0; i < 4; i++) {
      const x = -0.76 + i * 0.2;
      s.strip(x, 0.68, x, 0.86, 0.016, "#e9d9b0", 0.034);
      s.dot(x, 0.9, 0.07, i % 2 ? "#d8362c" : "#c22a26", 0.038, 0.07, 10);
      s.dot(x - 0.022, 0.925, 0.018, "#ffd6c8", 0.041, 0.018, 6);
    }
    s.strip(0.6, 0.68, 0.6, 0.98, 0.018, "#e9d9b0", 0.034);
    for (let i = 0; i < 4; i++)
      s.leaf(0.6, 0.98, 0.17, (i / 4) * Math.PI * 2 + 0.4, i % 2 ? SHU : "#f0b93c", 0.04, 0.3);
    s.dot(0.6, 0.98, 0.022, WASHI, 0.044, 0.022, 6);
    // the awning, with its scalloped edge
    for (let i = 0; i < 8; i++) {
      const a = -1.16 + i * 0.29,
        b = a + 0.29,
        c = i % 2 ? WASHI : SHU,
        t = (x) => x * 0.86;
      s.flat([[t(a), 2.2], [t(b), 2.2], [b, 1.8], [a, 1.8]], c, 0.06, 0, 0.4); // prettier-ignore
      s.cut([[a, 1.81], [b, 1.81], [b - 0.03, 1.69], [(a + b) / 2, 1.63], [a + 0.03, 1.69]], shade(c, 0.88), 0.062); // prettier-ignore
    }
    for (const f of [-1, 1]) {
      lit(g, oval(f * 1.02, 1.4, 0.11, 0.17, 12), 0.066, "#ffe2a8", "#ffb050", 0.7);
      s.strip(f * 1.02 - 0.05, 1.58, f * 1.02 + 0.05, 1.58, 0.03, SUMI, 0.09);
      s.strip(f * 1.02 - 0.05, 1.22, f * 1.02 + 0.05, 1.22, 0.03, SUMI, 0.09);
    }
    halo(g, 1.3, 3, 0.26);
  },

  cairn(s, g, q, snow) {
    let y = 0,
      w = 0.42;
    for (let i = 0; i < 5; i++) {
      const h = 0.13 - i * 0.012,
        x = (q() - 0.5) * 0.09;
      s.dot(x + 0.02, y + h * 0.9, w, STONE_D, i * 0.008, h, 10);
      s.dot(x - 0.02, y + h * 1.1, w * 0.92, i % 2 ? STONE : shade(STONE, 1.08), 0.004 + i * 0.008, h * 0.82, 10);
      y += h * 1.72;
      w *= 0.79;
    }
    if (snow) s.cut(oval(0, y, w * 1.15, 0.07, 8, 0, Math.PI), SNOW, 0.05);
    // a folded paper streamer tied round it for luck
    s.strip(-0.31, 0.36, 0.31, 0.4, 0.035, "#cdb98a", 0.052);
    for (const x of [-0.14, 0.12]) shide((p, c, dz = 0) => s.cut(p, c, 0.056 + dz * 0.2), x, 0.37, 0.24);
  },

  snowhare(s) {
    // two hares pressed out of snow, bamboo leaves for ears and berries for eyes
    for (const [x, k, z] of [
      [0.52, 0.55, 0.03],
      [-0.1, 1, 0],
    ]) {
      const at = (pts) => pts.map(([a, b]) => [x + a * k, b * k]);
      const mound = (g, up) =>
        at([
          [-0.62 * g, up],
          [-0.6 * g, 0.24],
          [-0.42 * g, 0.5 * g],
          [-0.12 * g, 0.62 * g],
          [0.2 * g, 0.58 * g],
          [0.5 * g, 0.38 * g],
          [0.62 * g, 0.16],
          [0.62 * g, up],
        ]);
      s.flat(mound(1, 0), "#b9cbe2", z);
      s.flat(mound(0.93, 0.05), "#ffffff", z + 0.006, -0.2, 0.8);
      for (const [ex, ey, len, a, c] of [
        [-0.2, 0.54, 0.52, 1.12, "#4b7a4a"],
        [-0.34, 0.5, 0.56, 1.32, "#6fa05c"],
      ])
        s.leaf(x + ex * k, ey * k, len * k, a, c, z + 0.012, 0.24);
      s.dot(x - 0.4 * k, 0.33 * k, 0.05 * k, SHU, z + 0.014, 0.05 * k, 9);
      s.dot(x - 0.415 * k, 0.345 * k, 0.016 * k, "#ffd9cc", z + 0.018, 0.016 * k, 6);
      s.dot(x - 0.58 * k, 0.24 * k, 0.03 * k, "#e2a39a", z + 0.014, 0.022 * k, 7);
      s.dot(x + 0.6 * k, 0.24 * k, 0.13 * k, "#ffffff", z + 0.012, 0.12 * k, 9);
    }
  },
};
export const isWare = (kind) => kind in WARES;

/** Draws a ware into `s`. Returns the part that moves on its own, if it has one. */
export function drawWare(kind, s, g, q, snow, Snip) {
  if (kind !== "bamboo") return void WARES[kind](s, g, q, snow);
  const tip = new Snip();
  WARES.bamboo(s, g, q, snow, tip);
  const arm = new GFX.Group();
  arm.add(tip.mesh());
  arm.position.set(0, 0.5, 0);
  g.add(hinge(arm));
  g.userData.tip = arm;
}

/** What stands along each page, in the order it is met. */
export const ALONG = {
  "1-1": ["umbrella", "jizo", "windbell", "barrels"],
  "1-2": ["bamboo", "jizo", "windbell", "umbrella"],
  "1-3": ["blades", "jizo", "blades", "cairn"],
  "1-4": ["umbrella", "windbell", "bamboo"],
  "1-5": ["drum", "umbrella", "drum", "jizo"],
  "1-6": ["lampstring", "stall", "drum", "lampstring", "barrels"],
  "2-1": ["windbell", "cairn", "jizo", "rack"],
  "2-2": ["snowhare", "jizo", "bamboo"],
  "2-3": ["cairn", "jizo", "windbell"],
  "2-4": ["jizo", "blades", "barrels", "cairn"],
  "2-5": ["umbrella", "barrels", "jizo"],
  "2-6": ["brazier", "rack", "brazier", "drum"],
};
/** The half width each needs clear of other things. */
export const WARE_WIDE = {
  umbrella: 1.7,
  bamboo: 1.1,
  barrels: 0.8,
  rack: 0.9,
  blades: 0.8,
  drum: 0.8,
  brazier: 0.7,
  lampstring: 1.7,
  stall: 1.3,
};

/**
 * Where a page's wares stand: one about every `EVERY` cells, on open ground wide enough for it. `free(x, y, w)` says
 * whether a spot is clear of everything that must stay readable. Returns [kind, x, y] for each.
 */
const EVERY = 16;
export function layWares(id, tops, free, q) {
  const bag = ALONG[id],
    out = [];
  if (!bag) return out;
  let n = 0,
    next = 7;
  for (const t of [...tops].sort((a, b) => a.x0 - b.x0)) {
    if (t.y < 1) continue;
    for (let x = Math.max(t.x0 + 1, next + q() * 3); x < t.x1 - 1; x += 0.5) {
      const kind = bag[n % bag.length],
        w = WARE_WIDE[kind] ?? 0.6;
      if (x - w < t.x0 + 0.2 || x + w > t.x1 - 0.2 || !free(x, t.y, w)) continue;
      out.push([kind, x, t.y]);
      n++;
      next = x + EVERY;
      x = next + q() * 4;
    }
  }
  return out;
}
