// The plants and small things that belong to one kind of place each (lands.js says which page has what): bamboo grass
// under snow, pampas, spider lilies, irises, ferns, bellflowers, and what lights a cave: candles on a stone, or in a
// little hut of snow. Drawn like the rest of the roadside (props.js), and kept apart only for its length.
import { card, glow, paperMat } from "./paper.js";
import { shade } from "./snip.js";
import { SHU, SUMI } from "./motifs.js";

const TAU = Math.PI * 2;
const SNOW = "#ffffff";

/** A candle flame at (x, y), `h` high: its own small glowing card. */
function flame(add, x, y, h, z) {
  const m = add(
    card(
      [
        [x - h * 0.3, y + h * 0.2],
        [x, y],
        [x + h * 0.3, y + h * 0.2],
        [x + h * 0.2, y + h * 0.55],
        [x, y + h],
        [x - h * 0.2, y + h * 0.55],
      ],
      "#ffd27a",
      { depth: 0.02, amp: 0, cast: false, mat: paperMat("#ffd98c", { emissive: "#ffab40", emissiveIntensity: 1.5 }) },
    ),
  );
  m.position.z = z;
  return m;
}
/** The light it throws. (`g.userData.glow` flares when Kit runs by, see levelView.js.) */
function light(g, y, size, color = "#ffb45c", opacity = 0.35) {
  const gl = glow(color, size, opacity);
  gl.position.set(0, y, 0.22);
  g.add(gl);
  g.userData.glow = gl;
}

/** kind -> draws itself: `add` puts a card on it, `f` takes the fine work, `q` is its random, `T` its land. */
export const GROWS = {
  /** Bamboo grass: broad leaves with pale rims, bowed under a little snow. */
  sasa({ f, q, T, s }) {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.17 + (q() - 0.5) * 0.08,
        h = (0.42 + q() * 0.42) * s,
        lean = (q() - 0.5) * 0.24,
        z = i * 0.012;
      f.strip(x, 0, x + lean, h, 0.03, "#6d8450", z, 0.018);
      for (let k = 0; k < 4; k++) {
        const side = (k + i) % 2 ? 1 : -1,
          a = Math.PI / 2 - side * (0.75 + q() * 0.6),
          t = 0.5 + k * 0.16,
          len = (0.3 + q() * 0.14) * s,
          c = ["#5f8456", "#759a62", "#527650"][(i + k) % 3];
        f.leaf(x + lean * t, h * t, len, a, "#d3dcb8", z + 0.003 + k * 0.002, 0.2);
        f.leaf(x + lean * t, h * t, len * 0.9, a, c, z + 0.006 + k * 0.002, 0.13);
      }
      if (T.snowy && i % 2 === 0)
        f.flat(
          [
            [x + lean - 0.15 * s, h + 0.05],
            [x + lean + 0.15 * s, h + 0.03],
            [x + lean + 0.09 * s, h + 0.12],
            [x + lean - 0.07 * s, h + 0.14],
          ],
          SNOW,
          z + 0.02,
          -0.2,
          0.8,
        );
    }
    if (T.snowy) f.flat([[-0.5, 0], [0.5, 0], [0.3, 0.1], [-0.05, 0.15], [-0.34, 0.09]], SNOW, 0.09, -0.2, 0.8); // prettier-ignore
  },
  /** Pampas grass: thin stalks with silver plumes that all bow one way. */
  susuki({ f, q, T, s }) {
    const way = q() < 0.8 ? 1 : -1;
    for (let i = 0; i < 9; i++)
      f.blade(
        (q() - 0.5) * 0.5,
        0,
        (0.6 + q() * 0.6) * s,
        (q() - 0.35) * 0.9 * way,
        0.032,
        T.snowy ? ["#b9ab84", "#a3966f"][i % 2] : ["#b7a257", "#9c8a4a", "#8f9a52"][i % 3],
        i * 0.006,
      );
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.15,
        h = (1.25 + q() * 0.65) * s,
        z = 0.06 + i * 0.012,
        bow = way * (0.22 + q() * 0.16);
      const at = (t) => [x + bow * t * t, h * t];
      for (let k = 0; k < 4; k++) f.strip(...at(k / 4), ...at((k + 1) / 4), 0.026, "#a08d55", z, 0.022);
      for (let k = 0; k < 9; k++) {
        // the plume: soft barbs hanging off the end of the stalk
        const [px, py] = at(0.72 + k * 0.035);
        for (const side of [1, -1])
          f.leaf(
            px,
            py,
            (0.3 - k * 0.018) * s,
            Math.PI / 2 - way * (0.55 + k * 0.05) + side * 0.24,
            k % 2 ? "#f3e8cf" : "#dfcfa8",
            z + 0.004 + k * 0.0015,
            0.1,
          );
      }
    }
  },
  /** Spider lilies, red as lacquer on bare stalks: they grow where somebody is remembered. */
  lily({ f, q, s }) {
    const n = 2 + Math.floor(q() * 3);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.36 + (q() - 0.5) * 0.1,
        h = (0.62 + q() * 0.34) * s,
        z = i * 0.014;
      f.strip(x, 0, x, h, 0.04, "#6f8a45", z, 0.03);
      for (let k = 0; k < 9; k++) {
        // petals curling back, and long threads standing out beyond them
        const a = 0.05 + (k / 8) * (Math.PI - 0.1),
          c = Math.cos(a),
          y = Math.sin(a);
        f.leaf(x, h, 0.22 * s, a, k % 2 ? "#d23a2c" : "#b52a26", z + 0.01 + (k % 2) * 0.003, 0.15);
        const mx = x + c * 0.3 * s,
          my = h + y * 0.2 * s;
        f.strip(x, h, mx, my, 0.013, "#e2523c", z + 0.008);
        f.strip(mx, my, mx + c * 0.03, my + 0.13 * s, 0.011, "#ee7a52", z + 0.008);
      }
      f.dot(x, h, 0.045, "#8f1f22", z + 0.02);
    }
  },
  /** Irises among their sword leaves. */
  iris({ f, q, s }) {
    for (let i = 0; i < 8; i++)
      f.blade(
        (q() - 0.5) * 0.7,
        0,
        (0.5 + q() * 0.5) * s,
        (q() - 0.5) * 0.3,
        0.05,
        ["#4f8a4a", "#69a357", "#3f7644"][i % 3],
        i * 0.006,
      );
    const n = 2 + Math.floor(q() * 2);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.34,
        h = (0.78 + q() * 0.34) * s,
        z = 0.06 + i * 0.016,
        c = q() < 0.65 ? "#5a54b4" : "#8a5cb8";
      f.strip(x, 0, x, h, 0.038, "#5a8f4c", z - 0.01);
      for (const a of [-2.5, -0.64, -1.57]) {
        // three falls, each with a gold stripe
        f.leaf(x, h, 0.27 * s, a, c, z + 0.004, 0.36);
        f.leaf(x, h, 0.13 * s, a, "#f2c94e", z + 0.024, 0.16);
      }
      for (const a of [1.1, 2.04, 1.57]) f.leaf(x, h, 0.2 * s, a, shade(c, 1.3), z + 0.002, 0.26);
    }
  },
  /** A fern: fronds arching out of one foot. */
  fern({ f, q, T, s }) {
    const c0 = T.warm ? ["#6f8a5c", "#5c7750"] : ["#4f8a5a", "#3f7650"];
    for (let i = 0; i < 6; i++) {
      const way = i % 2 ? 1 : -1,
        reach = way * (0.22 + (i >> 1) * 0.22 + q() * 0.1) * s,
        h = (0.72 - (i >> 1) * 0.13 + q() * 0.12) * s,
        z = i * 0.012;
      const at = (t) => [reach * t, h * (1.5 * t - 0.72 * t * t)];
      for (let k = 0; k < 7; k++) {
        const [ax, ay] = at(k / 7),
          [bx, by] = at((k + 1) / 7),
          a = Math.atan2(by - ay, bx - ax),
          len = 0.2 * s * (1 - k * 0.1);
        f.strip(ax, ay, bx, by, 0.022, shade(c0[1], 0.8), z);
        for (const side of [1, -1]) f.leaf(bx, by, len, a + side * 1.05, c0[(k + i) % 2], z + 0.002, 0.17);
      }
    }
  },
  /** Bellflowers, the ones children keep fireflies in: one or two are lit from inside. */
  bell({ g, add, f, q, s }) {
    for (let i = 0; i < 2; i++) {
      const x = (i - 0.5) * 0.4,
        h = (0.6 + q() * 0.25) * s,
        way = i ? 1 : -1;
      f.strip(x, 0, x, h, 0.032, "#4d7f50", i * 0.01);
      f.leaf(x, h * 0.3, 0.26 * s, Math.PI / 2 - way * 0.9, "#5d9560", i * 0.01 + 0.002, 0.24);
      for (let k = 0; k < 3; k++) {
        const bx = x + way * (0.13 + k * 0.03),
          by = h * (0.96 - k * 0.24),
          w = 0.075 * s;
        f.strip(x, by + 0.05, bx, by, 0.016, "#4d7f50", 0.012);
        const cup = [
          [bx - w * 0.5, by],
          [bx + w * 0.5, by],
          [bx + w, by - 0.17 * s],
          [bx + w * 1.25, by - 0.22 * s],
          [bx, by - 0.19 * s],
          [bx - w * 1.25, by - 0.22 * s],
          [bx - w, by - 0.17 * s],
        ];
        if (k === 1 && i === 0) {
          const m = add(
            card(cup, "#e6f7b8", {
              depth: 0.02,
              amp: 0,
              cast: false,
              mat: paperMat("#dcefb0", { emissive: "#a8e060", emissiveIntensity: 0.9 }),
            }),
          );
          m.position.z = 0.016;
          light(g, by - 0.1, 1.1 * s, "#b8ff7a", 0.22);
        } else f.cut(cup, k % 2 ? "#d9d2f2" : "#c4b6ea", 0.016 + k * 0.002);
      }
    }
  },
  /** Candles on a flat stone, each run down a different way. */
  candles({ g, add, f, q, s }) {
    const st = "#97918c";
    f.lump([[-0.46, 0], [0.46, 0], [0.4, 0.13], [0.1, 0.18], [-0.34, 0.15]], st, 0.02, 0.1, q, 0, 0.08); // prettier-ignore
    [-0.25, 0.02, 0.24].forEach((x, i) => {
      const h = (0.16 + q() * 0.26) * s,
        w = 0.05,
        y = 0.14,
        z = 0.14 + i * 0.012;
      f.strip(x, y, x, y + h, w * 1.7, i === 1 ? SHU : "#f4ead2", z, w * 2.1);
      f.strip(x + w * 0.5, y, x + w * 0.5, y + h, w * 0.6, i === 1 ? "#96281f" : "#d8c7a4", z + 0.002);
      for (const [o, d] of [
        [-0.8, 0.5],
        [0.3, 0.34],
      ])
        // prettier-ignore
        f.strip(x + o * w, y + h, x + o * w, y + h * (1 - d), 0.026, "#fffaf0", z + 0.004, 0.012);
      f.strip(x, y + h, x, y + h + 0.03, 0.012, SUMI, z + 0.004);
      flame(add, x, y + h + 0.015, 0.15 * s, z);
    });
    light(g, 0.45, 2 * s);
  },
  /** A little hut of snow with a candle in it, as they are built along the road in the deepest winter. */
  snowlamp({ g, add, f, q, s }) {
    const R = (0.38 + q() * 0.1) * s;
    const dome = (k, y0 = 0) => {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * Math.PI;
        pts.push([Math.cos(a) * R * k, y0 + Math.sin(a) * R * 1.12 * k]);
      }
      return pts;
    };
    f.flat(dome(1), "#b9cbe2", 0.0);
    f.flat(dome(0.94), "#f3f8ff", 0.006, -0.25, 0.7);
    // courses of pressed snow
    for (const [y, w] of [[0.32, 0.9], [0.66, 0.7]]) f.strip(-R * w, R * y, R * w, R * y, 0.014, "#c9d8ea", 0.009); // prettier-ignore
    const m = add(
      card(dome(0.52), "#ffce80", {
        depth: 0.02,
        amp: 0,
        cast: false,
        mat: paperMat("#e8a860", { emissive: "#ff9c40", emissiveIntensity: 0.75 }),
      }),
    );
    m.position.z = 0.004;
    f.strip(0, 0.02, 0, R * 0.2, 0.05, "#fffaf0", 0.03);
    flame(add, 0, R * 0.2, 0.15 * s, 0.026);
    light(g, R * 0.4, 1.9 * s);
  },
  /** Wooden pails by a hot spring, stacked, with a towel over the top one. */
  pails({ f, s }) {
    const one = (x, y, k, z) => {
      const w = 0.2 * k * s,
        h = 0.24 * k * s;
      f.flat([[x - w * 0.86, y], [x + w * 0.86, y], [x + w, y + h], [x - w, y + h]], "#c79a5e", z); // prettier-ignore
      for (let i = -2; i <= 2; i++) f.strip(x + i * w * 0.36, y, x + i * w * 0.4, y + h, 0.012, "#a67a44", z + 0.002);
      for (const t of [0.2, 0.74])
        f.strip(x - w * 0.96, y + h * t, x + w * 0.96, y + h * t, 0.026, "#6f4c2a", z + 0.004);
      f.dot(x, y + h, w, "#8a6236", z + 0.003, w * 0.16, 12);
    };
    one(-0.22, 0, 1.05, 0);
    one(0.24, 0, 0.95, 0.012);
    one(0, 0.25 * s, 0.95, 0.03);
    const y = 0.25 * s + 0.225 * s;
    f.flat([[-0.13, y + 0.03], [0.1, y + 0.03], [0.12, y - 0.13], [-0.1, y - 0.15]], "#f8f4ea", 0.044, 0, 0.3); // prettier-ignore
    f.strip(-0.105, y - 0.1, 0.115, y - 0.085, 0.024, "#4f74a8", 0.048);
  },
  /** A lotus in flower on its own pad. */
  lotus({ f, s }) {
    const petal = (a, len, c, z) => f.leaf(0, 0.1, len * s, a, c, z, 0.32);
    for (const a of [0.25, Math.PI - 0.25, 0.62, Math.PI - 0.62]) petal(a, 0.42, "#e99ab2", 0);
    for (const a of [0.95, Math.PI - 0.95, 1.3, Math.PI - 1.3]) petal(a, 0.46, "#f4b9c8", 0.03);
    for (const a of [Math.PI / 2, 1.15, Math.PI - 1.15]) petal(a, 0.36, "#fbdde2", 0.06);
    f.dot(0, 0.19 * s, 0.085 * s, "#f0c54c", 0.14, 0.06 * s);
    for (let i = 0; i < 5; i++) f.dot(Math.cos((i / 5) * TAU) * 0.045 * s, 0.2 * s, 0.014, "#b9852c", 0.146);
  },
};
