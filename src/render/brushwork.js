// What everything painted on the page is painted with: one pull of a brush as a picture, and the shapes it is laid
// along (a swing, a thrust, a ring closed in one go, ink running down). u runs along the stroke: dry bristles where it
// began, full and wet where it ends.
import * as GFX from "../engine/index.js";
import { keep, rng, shapeOf } from "./paper.js";

let pull = null;
/** One pull of a brush: full and wet where it ends, split into dry bristles where it began. (One picture for all.) */
export function brushTexture() {
  if (pull) return pull;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 32;
  const g = c.getContext("2d");
  const wet = g.createLinearGradient(90, 0, 256, 0);
  wet.addColorStop(0, "rgba(255,255,255,0)");
  wet.addColorStop(0.7, "rgba(255,255,255,.9)");
  wet.addColorStop(1, "rgba(255,255,255,.7)");
  g.fillStyle = wet;
  g.fillRect(90, 3, 166, 26);
  const hairs = 32;
  for (let i = 0; i < hairs; i++) {
    // each bristle takes up the ink at its own moment, and runs dry for a stretch here and there
    const edge = Math.abs(i / (hairs - 1) - 0.62) * 1.3,
      from = 20 + Math.random() * 90 + edge * 70,
      gr = g.createLinearGradient(from, 0, 256, 0),
      full = 0.6 + Math.random() * 0.4;
    gr.addColorStop(0, "rgba(255,255,255,0)");
    gr.addColorStop(0.25, `rgba(255,255,255,${0.45 * full})`);
    gr.addColorStop(0.8, `rgba(255,255,255,${full})`);
    gr.addColorStop(1, `rgba(255,255,255,${0.35 * full})`);
    g.fillStyle = gr;
    g.fillRect(from, i, 256 - from, 1.2);
    if (Math.random() < 0.55) g.clearRect(from + Math.random() * 90, i, 8 + Math.random() * 40, 0.8);
  }
  return (pull = keep(new GFX.Texture(c)));
}

/** The paint for a stroke. */
export const strokeMat = (color, more = {}) =>
  new GFX.UnlitMaterial({
    map: brushTexture(),
    color,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: GFX.DOUBLE,
    ...more,
  });

/** Strokes laid side by side in one mesh: each a row of [ax, ay, bx, by] across the brush, and the u it runs from and to. */
export function strokesGeo(strokes) {
  const pos = [],
    uv = [],
    idx = [];
  for (const { rows, u0 = 0, u1 = 1 } of strokes) {
    const at = pos.length / 3,
      n = rows.length - 1;
    rows.forEach(([ax, ay, bx, by], i) => {
      const u = u0 + ((u1 - u0) * i) / n;
      pos.push(ax, ay, 0, bx, by, 0);
      uv.push(u, 0, u, 1);
      const k = at + i * 2;
      if (i < n) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    });
  }
  const g = new GFX.Geometry();
  g.setAttribute("position", new GFX.Attribute(pos, 3));
  g.setAttribute("uv", new GFX.Attribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** A swing from angle a0 round to a1, `thick` where the brush is pressed hardest, with a few stray bristles outside it. */
export function swingGeo(r, thick, a0, a1, seg = 20) {
  const arc = (r1, w, b0, b1, press) =>
    Array.from({ length: seg + 1 }, (_, i) => {
      const k = i / seg,
        a = b0 + (b1 - b0) * k,
        q = r1 - w * (press ? 0.12 + 0.88 * Math.sin(Math.min(1, k * 1.08) * Math.PI) ** 0.8 : 1);
      return [Math.cos(a) * q, Math.sin(a) * q, Math.cos(a) * r1, Math.sin(a) * r1];
    });
  const d = a1 - a0;
  return strokesGeo([
    { rows: arc(r, thick, a0, a1, true), u0: 0.16 },
    { rows: arc(r + 0.09, 0.05, a0 + d * 0.22, a1 - d * 0.12), u0: 0.1, u1: 0.8 },
    { rows: arc(r - thick * 1.12, 0.05, a0 + d * 0.34, a1 - d * 0.16), u0: 0.1, u1: 0.8 },
  ]);
}

/** A thrust: a straight pull of the brush `len` long, drawn out to a point. */
export function thrustGeo(len, w, seg = 10) {
  const line = (x0, x1, y, h) =>
    Array.from({ length: seg + 1 }, (_, i) => {
      const k = i / seg,
        q = h * Math.min(1, k * 5, (1 - k) * 2.6),
        x = x0 + (x1 - x0) * k;
      return [x, y - q, x, y + q];
    });
  return strokesGeo([
    { rows: line(0, len, 0, w), u0: 0.2 },
    { rows: line(len * 0.12, len * 0.74, w * 1.35, w * 0.2), u0: 0.1, u1: 0.8 },
    { rows: line(len * 0.2, len * 0.66, -w * 1.4, w * 0.18), u0: 0.1, u1: 0.8 },
  ]);
}

/** A ring drawn in one turn of the brush, from radius r0 to r1: it swells as it goes and doesn't quite meet itself. */
export function ensoGeo(r0, r1, seg = 44) {
  return strokesGeo([
    {
      rows: Array.from({ length: seg + 1 }, (_, i) => {
        const k = i / seg,
          a = 0.5 + k * Math.PI * 2 * 0.965,
          w = (r1 - r0) * (0.55 + 0.45 * Math.sin(k * Math.PI)),
          m = (r0 + r1) / 2 + (k - 0.5) * (r1 - r0) * 0.35;
        return [
          Math.cos(a) * (m - w / 2),
          Math.sin(a) * (m - w / 2),
          Math.cos(a) * (m + w / 2),
          Math.sin(a) * (m + w / 2),
        ];
      }),
      u0: 0.3,
      u1: 0.98,
    },
  ]);
}

/** Ink running down from (0, h) to (0, 0) within `w`: a pale wash, and runs in it that end in drops at their own height. */
export function runsGeo(w, h, r) {
  const wash = Array.from({ length: 9 }, (_, i) => {
    const y = h * (1 - i / 8),
      q = (w / 2) * (0.86 + 0.14 * Math.sin(i * 1.9));
    return [-q, y, q, y];
  });
  const runs = Array.from({ length: 5 }, (_, i) => {
    const x = ((i + 0.5) / 5 - 0.5) * w * 0.94,
      end = i % 2 ? 0.05 + r() * 0.5 : 0.7 + r() * 1.8,
      q = 0.03 + r() * 0.035,
      N = 16;
    return {
      rows: Array.from({ length: N + 1 }, (_, j) => {
        const k = j / N,
          y = h + (end - h) * k,
          // (it thins on the way and gathers into a drop at the end)
          b = q * (0.7 + 2.1 * Math.exp(-(((k - 0.975) / 0.02) ** 2))) * (j === N ? 0.1 : 1),
          sway = Math.sin(k * 7 + i * 2) * 0.03;
        return [x + sway - b, y, x + sway + b, y];
      }),
      u0: 0.55,
      u1: 0.95,
    };
  });
  return strokesGeo([{ rows: wash, u0: 0.05, u1: 0.9 }, ...runs]);
}

const dashes = new Map();
/** A short level stroke `w` long and `h` high about (0, 0), its end run out into `n` hairs. */
export function dash(w, h, n) {
  const key = `${w}|${h}`;
  if (dashes.has(key)) return dashes.get(key);
  const q = rng(w * 31 + n),
    pts = [
      [-w / 2, -h * 0.1],
      [-w / 2 + h * 0.4, -h * 0.5],
      [0, -h * 0.42],
    ];
  for (let i = 0; i <= n * 2; i++)
    pts.push([w / 2 - (i % 2 ? h * (0.5 + q() * 1.1) : q() * h * 0.4), h * (i / (n * 2) - 0.5)]);
  pts.push([w * 0.1, h * 0.52], [-w / 2 + h * 0.5, h * 0.4]);
  const g = keep(new GFX.ShapeGeometry(shapeOf(pts), 1));
  dashes.set(key, g);
  return g;
}
