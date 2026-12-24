// Feathers for the two Guardians: single cut feathers with a rib and a dark tip, rows of small ones laid like roof
// tiles, fans of long ones that open, close and ruffle one by one, and the ink that drips off them.
import * as GFX from "../engine/index.js";
import { part, clamp } from "./origami.js";
import { shade } from "./snip.js";

const STEP = 0.0045; // (how far part() lifts each facet over the one before it)

/** Facets as a part, each lying at the very height its `z` says, however many there are. Those without one stack up. */
export const fold = (facets, mat, opts) =>
  part(
    facets.map((f, i) => (f.at === undefined ? f : { ...f, z: f.at - i * STEP })),
    mat,
    opts,
  );

/** One feather from (x, y), `len` long at angle `a`, `w` to each side: two halves either side of a rib, and its tip. */
export function feather(x, y, len, a, w, c, { tip = shade(c, 0.55), rib = shade(c, 1.7), z = 0, d = 0.025 } = {}) {
  const cos = Math.cos(a),
    sin = Math.sin(a),
    at = (u, v) => [x + cos * u * len - sin * v * w, y + sin * u * len + cos * v * w];
  const half = (s) => [at(0, 0), at(0.2, 0.62 * s), at(0.66, s), at(0.9, 0.66 * s), at(1, 0)];
  const out = [
    { p: half(1), c, at: z, d },
    { p: half(-1), c: shade(c, 0.78), at: z, d },
  ];
  if (tip)
    out.push({
      p: [at(0.74, 0.98), at(0.9, 0.67), at(1.005, 0), at(0.9, -0.67), at(0.74, -0.98), at(0.82, 0)],
      c: tip,
      at: z + 0.002,
      d,
    });
  if (rib) out.push({ p: [at(0.04, 0.07), at(0.9, 0.02), at(0.9, -0.02), at(0.04, -0.07)], c: rib, at: z + 0.004, d });
  return out;
}

/**
 * Rows of small feathers laid like tiles, each row over the one before. `rows`: [x0, y0, x1, y1, how many]; `look(k, j)`
 * gives row k's feather j its { len, a, w, c }.
 */
export function shingles(rows, look, z = 0) {
  return rows.flatMap(([x0, y0, x1, y1, n], k) =>
    Array.from({ length: n }, (_, j) => {
      const t = n === 1 ? 0.5 : j / (n - 1),
        f = look(k, j, t);
      return feather(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, f.len, f.a, f.w, f.c, {
        tip: f.tip,
        rib: f.rib ?? null,
        z: z + k * 0.014 + (j % 2) * 0.007,
        d: 0.02,
      });
    }).flat(),
  );
}

/**
 * A fan of long feathers, each on a pin and a spring of its own, so they follow one after the other. `list`: feathers as
 * { x, y, len, w, c, shut, open }, the two angles it lies at.
 */
export function makeFan(parent, mat, list, { z = 0, stiff = 150 } = {}) {
  const F = list.map((f, i) => {
    const g = fold(feather(0, 0, f.len, 0, f.w, f.c, { tip: f.tip, rib: f.rib }), mat, {
      px: f.x,
      py: f.y,
      pz: z + i * 0.013,
    });
    g.rotation.z = f.shut;
    parent.add(g);
    return { ...f, g, a: f.shut, v: 0, k: stiff * (1 - (0.45 * i) / list.length) };
  });
  return {
    F,
    /** `spread` 0 to 1 opens it; `ruffle` shakes it; the air moves it a little all the time. */
    update(spread, ruffle, t, dt) {
      const h = Math.min(dt, 1 / 30);
      F.forEach((f, i) => {
        const want =
          f.shut +
          (f.open - f.shut) * spread +
          Math.sin(t * 1.7 - i * 0.55) * 0.022 +
          Math.sin(t * 43 + i * 2.1) * 0.16 * ruffle;
        f.v += ((want - f.a) * f.k - f.v * 13) * h;
        f.a += f.v * h;
        f.g.rotation.z = f.a;
      });
    },
  };
}

/** Ink that gathers at `spots()` [x, y] (in the puppet's own space), hangs, and falls to its feet. */
export function makeDrips(root, mat, n, color, spots) {
  const list = Array.from({ length: n }, (_, i) => {
    const g = part(
      [
        { p: [[0, 0.16], [0.055, 0], [0.04, -0.06], [0, -0.085], [-0.04, -0.06], [-0.055, 0]], c: color }, // prettier-ignore
        { p: [[-0.012, 0.05], [0.012, -0.005], [-0.012, -0.04], [-0.03, -0.01]], c: shade(color, 3.2) }, // prettier-ignore
      ],
      mat,
      { depth: 0.03, cast: false },
    );
    g.visible = false;
    root.add(g);
    return { g, t: -i * 0.37, x: 0, y: 0, vy: 0, hang: 1, on: false };
  });
  return {
    /** `wet` 0 to 1: how many are running. `floor`: where they land. Calls `land(x)` for each. */
    update(wet, floor, dt, land) {
      const P = spots();
      list.forEach((o, i) => {
        o.t += dt;
        if (!o.on) {
          o.g.visible = false;
          if (o.t < 0 || i >= Math.ceil(wet * n)) return;
          o.on = true;
          o.t = 0;
          o.vy = 0;
          o.hang = 0.5 + Math.random() * 0.6;
          o.s = 0.8 + Math.random() * 0.9;
          o.spot = Math.floor(Math.random() * P.length);
        }
        const k = clamp(o.t / o.hang, 0, 1);
        if (k < 1) [o.x, o.y] = P[o.spot];
        else {
          o.vy -= 15 * dt;
          o.y += o.vy * dt;
        }
        if (o.y < floor) {
          o.on = false;
          o.t = -0.2 - Math.random() * 1.1;
          land?.(o.x);
        }
        o.g.visible = o.on;
        o.g.position.set(o.x, o.y, 0.66);
        // (it swells while it hangs, and is drawn out as it falls)
        o.g.scale.set(o.s * (0.3 + 0.7 * k), o.s * (0.3 + 0.9 * k + Math.min(1.1, -o.vy * 0.14)), 1);
      });
    },
    hide: () => list.forEach((o) => ((o.g.visible = false), (o.on = false))),
  };
}
export const lifted = (color, k) => "#" + new GFX.Color(color).lerp(new GFX.Color("#ffffff"), k).getHexString();
