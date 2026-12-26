// The stuff a page is made of where it isn't earth: ice to run on, the ink of the pools, warm air, and the ink and bamboo
// that bar the way. Fine work in Snips wherever nothing moves, so it all pours into the page and costs no draw of its own.
import * as GFX from "../engine/index.js";
import { card, keep, rng } from "./paper.js";
import { Snip, shade } from "./snip.js";
import { strokeMat, strokesGeo } from "./brushwork.js";
import { FROZEN } from "./breakables.js";

const TAU = Math.PI * 2;

// ---------- ice to run on ----------
const CAUGHT = ["maple", "fish", "twig", "fish", "guard", "maple"];
/**
 * What makes a stretch of ice look like ice: it darkens downwards, a rim of frost lies along its lip, cracks and bubbles
 * run through it, and here and there something is frozen in it. (`open`: there is only air under it, so it has teeth.)
 */
export function iceFloor({ x0, x1, y0, y1, back, front, open, snow = "#f6fcff" }) {
  const g = new GFX.Group(),
    s = new Snip(),
    q = rng(x0 * 3.7 + y1 * 11 + 1),
    w = x1 - x0,
    h = y1 - y0,
    zf = front + 0.012;
  // sheets of deeper water one before the other, cut in slow waves
  ["#9bd0e8", "#7dbbdb", "#639fc8"].forEach((c, i) => {
    const top = y1 - 0.34 - i * Math.min(0.3, h * 0.24),
      n = Math.ceil(w * 1.6),
      at = (j) => {
        const x = x0 + (j / n) * w;
        return [x, Math.max(y0 + 0.02, top + Math.sin(x * 1.3 + i * 2.1) * 0.07 + Math.sin(x * 0.47 + i) * 0.06)];
      };
    for (let k = 0; k < n; k++) {
      const a = at(k),
        b = at(k + 1);
      s.flat([[a[0], y0], [b[0], y0], b, a], c, zf + i * 0.003); // prettier-ignore
      s.strip(...a, ...b, 0.018, shade(c, 1.18), zf + 0.0015 + i * 0.003);
    }
  });
  // light falling through it, slantwise
  for (let x = x0 + 0.5 + q() * 1.5; x < x1 - 0.8; x += 2.2 + q() * 3) {
    const l = Math.min(0.75, h - 0.2) * (0.6 + q() * 0.4),
      top = y1 - 0.12;
    for (const [o, b] of [[0, 0.17], [0.27, 0.06]]) // prettier-ignore
      s.flat([[x + o, top], [x + o + b, top], [x + o + b - l * 0.7, top - l], [x + o - l * 0.7, top - l]], "#d8f2fc", zf + 0.012, 0, 0.35); // prettier-ignore
  }
  // cracks that fork, white where the light catches them
  for (let x = x0 + 1 + q() * 2; x < x1 - 0.6; x += 2.6 + q() * 3.4) {
    const run = (cx, cy, dir, n, wide) => {
      for (let i = 0; i < n && cy > y0 + 0.08; i++) {
        const nx = cx + dir * (0.08 + q() * 0.2),
          ny = cy - 0.1 - q() * 0.16;
        s.strip(cx + 0.015, cy - 0.012, nx + 0.015, ny - 0.012, wide, "#5a9cc2", zf + 0.014, wide * 0.7);
        s.strip(cx, cy, nx, ny, wide * 0.8, "#f4fcff", zf + 0.016, wide * 0.5);
        if (i === 1) run(nx, ny, -dir, n - 2, wide * 0.6);
        cx = nx;
        cy = ny;
      }
    };
    run(x, y1 - 0.08, q() < 0.5 ? -1 : 1, 5, 0.034);
  }
  // strings of bubbles that never got to the top
  for (let x = x0 + 0.4 + q(); x < x1 - 0.3; x += 1.3 + q() * 2)
    for (let i = 0, y = y0 + 0.1 + q() * 0.3; i < 4 && y < y1 - 0.3; i++, y += 0.11 + q() * 0.1) {
      const b = 0.018 + q() * 0.03;
      s.dot(x + (q() - 0.5) * 0.12, y, b, "#e9f8ff", zf + 0.018, b, 7);
    }
  // the rim of frost
  for (let x = x0; x < x1 - 0.01;) {
    const e = Math.min(x1, x + 0.16 + q() * 0.26),
      d = 0.05 + q() * q() * 0.2;
    s.flat([[x, y1 + 0.005], [e, y1 + 0.005], [e, y1 - 0.045], [(x + e) / 2, y1 - 0.045 - d], [x, y1 - 0.045]], snow, zf + 0.02, 0, 0.5); // prettier-ignore
    if (open && q() < 0.75) s.flat([[x, y0 + 0.02], [e, y0 + 0.02], [(x + e) / 2, y0 - 0.1 - q() * 0.36]], "#c9ecf8", zf - 0.1 - q() * 0.5, q() - 0.5); // prettier-ignore
    x = e;
  }
  // on top: long bright gleams across it, and the scratches of whoever slid here before
  const y = y1 + 0.012,
    lay = (ax, az, bx, bz, wide, c, up = 0) => {
      const n = wide / 2;
      s.face([ax - n, y + up, az], [ax + n, y + up, az], [bx + n, y + up, bz], c);
      s.face([ax - n, y + up, az], [bx + n, y + up, bz], [bx - n, y + up, bz], c);
    };
  for (let x = x0 + 0.6 + q(); x < x1 - 1; x += 1.8 + q() * 2.4) {
    const m = 0.5 + q() * 0.5;
    lay(x, front - 0.08, x + m, back + 0.3, 0.3 + q() * 0.5, "#e6f8ff");
    lay(x + 0.65, front - 0.08, x + 0.65 + m, back + 0.3, 0.09, "#f7fdff", 0.002);
  }
  for (let x = x0 + 0.3; x < x1 - 1.6; x += 2.4 + q() * 3) {
    const z = back + 0.6 + q() * (front - back - 1.1),
      l = 0.7 + q() * 0.9;
    for (const o of [0, 0.09]) {
      s.face([x, y + 0.004, z + o], [x + l, y + 0.004, z + o + 0.09], [x + l, y + 0.004, z + o + 0.115], "#86c3de");
      s.face([x, y + 0.004, z + o], [x + l, y + 0.004, z + o + 0.115], [x, y + 0.004, z + o + 0.02], "#86c3de");
    }
  }
  g.add(s.mesh());
  if (h >= 0.9)
    for (let x = x0 + 1.4 + q() * 3, i = Math.floor(q() * 6); x < x1 - 0.8; x += 4 + q() * 5, i++) {
      const t = new Snip();
      FROZEN[CAUGHT[i % CAUGHT.length]](t, q);
      const m = t.mesh();
      m.position.set(x, y0 + 0.36 + q() * 0.12, zf + 0.004);
      m.rotation.z = (q() - 0.5) * 0.9;
      m.scale.set(0.8, 0.8, 0.3);
      g.add(m);
    }
  return g;
}

// ---------- the ink of the pools ----------
const inks = {};
// (each from the deep of a fold to its crest, and the line drawn along it; "water" lies thin over the ground)
const INKS = {
  pond: [[27, 18, 44], [50, 31, 86], [108, 70, 172], [226, 196, 255]], // prettier-ignore
  snow: [[22, 31, 56], [38, 58, 104], [86, 124, 190], [196, 220, 255]], // prettier-ignore
  water: [[190, 204, 228], [206, 218, 238], [228, 226, 250], [255, 255, 255]], // prettier-ignore
};
/**
 * Ink floated on water and drawn out with a comb, the way marbled paper is made: the lines of one slow, folded wave, as
 * a tile that repeats without seams.
 */
export function marbled(key) {
  if (inks[key]) return inks[key];
  const N = 256,
    c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d"),
    img = g.createImageData(N, N),
    d = img.data;
  const [base, mid, pale, line] = INKS[key];
  const sin = (u, v, a, b, p) => Math.sin(TAU * (a * u + b * v) + p);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const u = i / N,
        v = j / N;
      // the page is folded over itself twice, and then the lines of its height are drawn
      const u1 = u + 0.13 * sin(u, v, 0, 1, 0.6) + 0.06 * sin(u, v, 1, 2, 2.1),
        v1 = v + 0.12 * sin(u, v, 1, 0, 1.4) + 0.06 * sin(u, v, 2, -1, 0.3);
      const f = 1.5 * sin(u1, v1, 1, 0, 0) + 1.3 * sin(u1, v1, 0, 1, 1) + 0.7 * sin(u1, v1, 1, 1, 2.6) + 0.4 * sin(u1, v1, 2, -1, 4); // prettier-ignore
      const k = f * 1.15,
        saw = k - Math.floor(k),
        wash = saw * saw,
        edge = Math.max(0, 1 - Math.abs(saw - 0.94) / 0.05),
        press = 0.45 + 0.55 * (0.5 + 0.5 * sin(u, v, 1, 1, 0.8)), // (thick and thin)
        o = (j * N + i) * 4;
      for (let q = 0; q < 3; q++) {
        const body = base[q] + (mid[q] - base[q]) * wash + (pale[q] - mid[q]) * wash * wash * 0.6 * press;
        d[o + q] = body + (line[q] - body) * edge * press * 0.55;
      }
      d[o + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  return (inks[key] = keep(new GFX.Texture(c, { repeat: true, anisotropy: 4 })));
}

/** Along a pool's lip (`lip`: its points): a wet gleam, and ink that has run down its front and hangs there in beads. */
export function wetLip(s, lip, z, color, q) {
  for (let i = 1; i < lip.length; i++) {
    const [ax, ay] = lip[i - 1],
      [bx, by] = lip[i];
    s.strip(ax, ay - 0.05, bx, by - 0.05, 0.03, shade(color, 2.6), z, 0.03);
    if (q() < 0.3) {
      const l = 0.16 + q() * 0.42,
        w = 0.05 + q() * 0.05,
        y = ay - 0.3;
      s.flat([[ax - w * 1.8, y], [ax + w * 1.8, y], [ax + w * 0.55, y - 0.1], [ax + w * 0.5, y - l], [ax - w * 0.5, y - l], [ax - w * 0.55, y - 0.1]], color, z - 0.004); // prettier-ignore
      s.dot(ax, y - l, w, color, z - 0.003, w * 1.25, 9);
      s.dot(ax - w * 0.3, y - l + w * 0.2, w * 0.28, shade(color, 3), z, w * 0.45, 6);
    }
  }
}

// ---------- warm air ----------
const curls = [];
/** A breath of wind as a brush draws it: up in a slow bend, and at its end a curl. */
function curlGeo(flip) {
  const i = flip > 0 ? 1 : 0;
  if (curls[i]) return curls[i];
  const pts = [];
  for (let k = 0; k <= 18; k++) {
    const u = k / 18;
    pts.push([Math.sin(u * 5.2) * 0.16, u * 2.6]);
  }
  // (nearly two turns, tighter and tighter: a curl of wind, not the crook of a stick)
  const [cx, cy] = pts.at(-1);
  for (let k = 1; k <= 34; k++) {
    const a = (k / 34) * 10.6,
      r = 0.34 * (1 - k / 38);
    pts.push([cx - 0.34 + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  const rows = pts.map(([x, y], k) => {
    const [ax, ay] = pts[Math.max(0, k - 1)],
      [bx, by] = pts[Math.min(pts.length - 1, k + 1)],
      l = Math.hypot(bx - ax, by - ay) || 1,
      w = 0.034 * Math.sin(Math.min(1, (k + 1) / pts.length + 0.06) * Math.PI) ** 0.7,
      nx = (-(by - ay) / l) * w,
      ny = ((bx - ax) / l) * w;
    return [flip * (x - nx), y - ny, flip * (x + nx), y + ny];
  });
  // two shorter pulls beside it
  const side = (o, from, to) =>
    pts.slice(from, to).map(([x, y], k) => {
      const w = 0.02 * Math.sin(((k + 0.5) / (to - from)) * Math.PI);
      return [flip * (x + o - w), y, flip * (x + o + w), y];
    });
  return (curls[i] = keep(
    strokesGeo([
      { rows, u0: 0.25 },
      { rows: side(0.17, 3, 13), u0: 0.2 },
      { rows: side(-0.15, 7, 16), u0: 0.2 },
    ]),
  ));
}
/** The strokes that rise in a column of warm air from y0 to y1. Returns what moves them: (time, how hard it blows). */
export function breaths(root, { x0, x1, y0, y1, color, ph }) {
  const n = Math.max(1, Math.min(3, Math.round((x1 - x0) / 2))),
    tall = y1 - y0,
    list = Array.from({ length: n + 1 }, (_, i) => {
      const m = new GFX.Mesh(curlGeo(i % 2 ? 1 : -1), strokeMat(color));
      m.position.set(x0 + ((i + 0.5) / (n + 1)) * (x1 - x0), y0, -0.75);
      root.add(m);
      return { m, k: (i * 0.618 + ph) % 1, s: 0.9 + ((i * 0.37) % 0.4) };
    });
  return (t, force) => {
    for (const o of list) {
      const k = (t * (2.1 / Math.max(5, tall)) + o.k) % 1;
      o.m.position.y = y0 - 1 + k * (tall - 0.6);
      o.m.scale.set(o.s * (0.8 + k * 0.5), o.s, 1);
      o.m.material.opacity = Math.sin(k * Math.PI) ** 0.7 * 0.9 * force;
      o.m.visible = o.m.material.opacity > 0.02;
    }
  };
}

// ---------- ink and bamboo across the way ----------
/**
 * One run of wet ink `h` high and about `w` wide each side: hanging (`up` false: it ends in a drop over the ground) or
 * licking up out of the ground like a flame.
 */
export function inkRun(w, h, color, q, up = false) {
  const n = 13,
    L = [],
    R = [],
    a = q() * TAU;
  for (let i = 0; i <= n; i++) {
    const k = i / n, // (0 at the ground)
      end = up ? 1 - k : Math.min(1, 0.16 + k * 6), // it thins out towards its loose end
      m = Math.sin(k * 5.2 + a) * w * (up ? 1.1 * k : 0.32),
      half =
        w *
        Math.max(0.05, end ** (up ? 0.75 : 0.8)) *
        (0.86 + 0.2 * Math.sin(k * 17 + a * 2) + 0.1 * Math.sin(k * 31 + a));
    L.push([m - half, k * h]);
    R.push([m + half * (0.9 + 0.2 * Math.sin(k * 11)), k * h]);
  }
  const pts = [...L, ...R.reverse()];
  const m = card(pts, color, { depth: 0.05, amp: 0 });
  // light running down one side of it, and beads
  const s = new Snip();
  for (let i = 1; i < n; i++) {
    const [ax, ay] = L[i],
      [bx, by] = L[i + 1],
      o = w * 0.28 * (up ? 1 - i / n : 1);
    if (i % 5 !== 3) s.strip(ax + o, ay, bx + o, by, w * 0.2, shade(color, 2.1), 0.056, w * 0.12);
  }
  for (let y = 0.6 + q(); y < h * 0.92; y += 1.3 + q() * 1.5) {
    const i = Math.min(n - 1, Math.floor((y / h) * n)),
      x = (L[i][0] + R[n - i][0]) / 2 + q() * w * 0.4;
    s.dot(x, y, 0.035, shade(color, 2.6), 0.058, 0.07, 8);
  }
  m.add(s.mesh());
  return m;
}
/** Where hanging ink meets the ground it stands in a puddle: laid at (0, 0), `r` wide. */
export function puddle(r, color, q) {
  const turn = q() * 6;
  const s = new Snip(),
    n = 18,
    at = (i, k, y) => {
      const a = (i / n) * TAU,
        m = r * k * (0.86 + 0.16 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5 + turn));
      return [Math.cos(a) * m, y, 0.1 + Math.sin(a) * m * 0.55];
    };
  for (let i = 0; i < n; i++) {
    s.face([0, 0.115, 0.1], at(i + 1, 1, 0.115), at(i, 1, 0.115), color);
    if (i > 9 && i < 16) s.face(at(i, 0.6, 0.12), at(i + 1, 0.6, 0.12), at(i + 0.5, 0.7, 0.12), shade(color, 2.4));
  }
  return s.mesh();
}

/** A stake of a palisade: a stem of bamboo `h` high, cut on the slant, its joints ringed (and frost on it up on the ridge). */
export function stake(h, q, frost) {
  const w = 0.15 + q() * 0.04,
    c = ["#8fa552", "#a3a95c", "#7c9447"][Math.floor(q() * 3)],
    lean = (q() - 0.5) * 0.25;
  const m = card([[-w, 0], [w, 0], [w + lean, h], [-w + lean, h - 0.75]], c, { depth: 0.09, amp: 0 }), // prettier-ignore
    s = new Snip(),
    z = 0.095;
  s.flat([[0.05, 0], [w, 0], [w + lean, h], [0.05 + lean, h - 0.3]], shade(c, 0.74), z, 0.5); // prettier-ignore
  s.flat([[-w * 0.75, 0], [-w * 0.5, 0], [-w * 0.5 + lean, h - 0.7], [-w * 0.75 + lean, h - 0.75]], shade(c, 1.3), z, -0.4); // prettier-ignore
  for (let y = 0.5 + q() * 0.5; y < h - 0.8; y += 0.85 + q() * 0.25) {
    const x = (lean * y) / h;
    s.strip(x - w * 1.12, y, x + w * 1.12, y, 0.06, shade(c, 0.6), z + 0.003);
    s.strip(x - w * 1.12, y + 0.045, x + w * 1.12, y + 0.045, 0.03, shade(c, 1.35), z + 0.004);
    if (frost && q() < 0.7) s.flat([[x - w, y + 0.06], [x + w * 0.4, y + 0.06], [x - w * 0.2, y + 0.16], [x - w, y + 0.13]], "#f2f9fd", z + 0.005, 0, 0.5); // prettier-ignore
  }
  s.flat([[-w + lean, h - 0.75], [w + lean, h], [w * 0.55 + lean, h - 0.32]], frost ? "#f4fafd" : "#f3ecc8", z + 0.004, -0.2, 0.7); // prettier-ignore
  // straw rope, twice round
  for (const y of [1.15, 3.1])
    for (let k = 0; k < 3; k++) {
      const x = (lean * y) / h;
      s.strip(x - w * 1.3, y + k * 0.09 - 0.02, x + w * 1.3, y + k * 0.09 + 0.02, 0.085, k % 2 ? "#c9a456" : "#e6cb86", z + 0.01 + k * 0.001); // prettier-ignore
    }
  m.add(s.mesh());
  return m;
}
