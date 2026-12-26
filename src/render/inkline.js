// The line of ink that runs ahead as a page builds itself (unfold.js): from Kit's feet to both sides, along the ground
// that is about to stand up, over every step and across every gap with the brush lifted. A wet drop of light leads each
// end. As the ground reaches it, the paper drinks it up.
import * as GFX from "../engine/index.js";
import { glow } from "./paper.js";
import { INK } from "./heroInk.js"; // (whatever Kit's tail is dipped in)
import { lineTo, unfoldAt, UNFOLD } from "./unfold.js";

const RIM = "#f6ecd4"; // a pale edge, so it shows on a dark page too
const REACH = UNFOLD.screen + 2,
  CLIMB = 9; // a step higher or deeper than this is somewhere else

/**
 * The way over the ground from (x, y) towards `dir`: corners [x, y, whether the brush is down on the way there].
 * `tops`: every stretch of ground, { x0, x1, y }.
 */
export function wayOver(tops, x, y, dir, reach = REACH) {
  const pts = [[x, y, false]];
  let at = y;
  // (cell by cell: of all the ground over and under this column, the one nearest in height is where the way goes on)
  for (let i = 0; i < reach; i++) {
    const a = dir > 0 ? Math.floor(x) + i : Math.ceil(x) - i,
      mid = a + dir * 0.5;
    let best = null;
    for (const t of tops)
      if (mid > t.x0 && mid < t.x1 && Math.abs(t.y - at) <= CLIMB && (best === null || Math.abs(t.y - at) < Math.abs(best - at))) best = t.y; // prettier-ignore
    if (best === null) continue;
    const from = i ? a : x,
      last = pts.at(-1),
      gap = Math.abs(from - last[0]) > 0.01;
    if (gap || best !== last[1]) pts.push([from, best, !gap]);
    pts.push([a + dir, best, true]);
    at = best;
  }
  return pts;
}

export function createInkLine(tops, x, y) {
  const g = new GFX.Group();
  g.position.z = 0.05; // (where Kit walks: the ground hides it as it comes up)
  const bits = []; // { x0, y0, x1, y1, d0, d1 }: short straight pulls, each a corner pair in both ribbons
  const ends = [1, -1].map((dir) => {
    const way = wayOver(tops, x, y, dir);
    way.forEach(([x1, y1, down], i) => {
      if (!i || !down) return;
      const [x0, y0] = way[i - 1];
      bits.push({ x0, y0, x1, y1, d0: Math.abs(x0 - x), d1: Math.abs(x1 - x) });
    });
    const lit = glow("#ffd98a", 0.95, 0);
    lit.position.z = 0.1;
    g.add(lit);
    return { dir, way, lit };
  });
  const index = bits.flatMap((_, i) => [0, 1, 2, 1, 3, 2].map((k) => i * 4 + k));
  const ribbon = (color, half, z) => {
    const geo = new GFX.Geometry();
    geo.setAttribute("position", new GFX.Attribute(new Float32Array(bits.length * 12), 3));
    geo.setIndex(index);
    const m = new GFX.Mesh(
      geo,
      new GFX.UnlitMaterial({ color, transparent: true, opacity: 1, depthWrite: false, side: GFX.DOUBLE }),
    );
    m.everywhere = true; // (its corners move)
    m.position.z = z;
    g.add(m);
    return { m, half, to: geo.attributes.position };
  };
  const ribbons = bits.length ? [ribbon(RIM, 0.125, 0), ribbon(INK[1], 0.085, 0.01)] : [];

  /** How high the way is at `d` cells from Kit. */
  const heightAt = (way, d) => {
    let last = way[0][1];
    for (const [px, py] of way) {
      if (Math.abs(px - x) > d) return py;
      last = py;
    }
    return last;
  };
  /** How hard the brush is pressed on, `d` cells from Kit: it swells and thins like anything drawn by hand. */
  const press = (d) => 1 + 0.28 * Math.sin(d * 0.9) + 0.14 * Math.sin(d * 2.3 + 1);
  function update() {
    const front = lineTo();
    for (const { m, half, to } of ribbons) {
      const a = to.array;
      bits.forEach((b, i) => {
        // as much of it as has been drawn, thin where the brush is just now, and gone where the ground has come up to it
        const k = b.d1 > b.d0 ? Math.min(1, Math.max(0, (front - b.d0) / (b.d1 - b.d0))) : front >= b.d0 ? 1 : 0;
        const dry = 1 - unfoldAt(b.x1),
          thick = (d) => (k ? half * press(d) * dry * Math.min(1, Math.max(0, (front - d) / 3) + 0.2) : 0);
        const x1 = b.x0 + (b.x1 - b.x0) * k,
          y1 = b.y0 + (b.y1 - b.y0) * k,
          up = b.x0 === b.x1,
          h0 = thick(b.d0),
          h1 = thick(b.d1);
        // (a step up is drawn as wide as the rest, and corners overlap so the line never breaks)
        const o = i * 12;
        if (up) {
          a.set([b.x0 - h0, b.y0, 0, b.x0 + h0, b.y0, 0, x1 - h1, y1, 0, x1 + h1, y1, 0], o);
        } else {
          const lap = Math.sign(b.x1 - b.x0) * h1;
          a.set([b.x0 - lap, b.y0 - h0, 0, b.x0 - lap, b.y0 + h0, 0, x1 + lap, y1 - h1, 0, x1 + lap, y1 + h1, 0], o);
        }
      });
      to.changed();
      m.visible = front > 0;
    }
    for (const { dir, way, lit } of ends) {
      const on = front > 0 && front < REACH;
      lit.visible = on;
      if (!on) continue;
      lit.position.x = x + dir * front;
      lit.position.y = heightAt(way, front) + 0.05;
      lit.material.opacity = 0.95 * Math.min(1, (REACH - front) / 4);
    }
  }
  update();
  return { g, update };
}
