// Origami pieces: a creature part is a handful of flat facets, each a shade of the same paper, so it reads as folded
// paper catching the lamp. Facets are merged into one mesh per part (one draw call) with vertex colours, and the cut
// edges of every facet show the pale paper core.
import * as GFX from "../engine/index.js";
import { grain, shapeOf } from "./paper.js";

const EDGE = new GFX.Color("#f3ead6");

/**
 * Build one merged geometry from facets: [{ p: [[x,y]...], c: "#hex", z?: number, d?: depth }].
 * Later facets sit a hair in front of earlier ones so overlaps never flicker.
 */
export function foldGeometry(facets, { depth = 0.035, step = 0.0045 } = {}) {
  const geos = [];
  const col = new GFX.Color();
  facets.forEach((f, i) => {
    const d = f.d ?? depth;
    const g = new GFX.ExtrudeGeometry(shapeOf(f.p), { depth: d });
    g.translate(0, 0, (f.z ?? 0) + i * step - d / 2);
    // coloured faces, and a pale core all along the cut edge (the geometry's second group)
    const p = g.attributes.position,
      n = p.count,
      c = new Float32Array(n * 3);
    col.set(f.c);
    for (let v = 0; v < n; v++) col.toArray(c, v * 3);
    const cut = g.groups[1];
    for (let k = cut.start; k < cut.start + cut.count; k++) EDGE.toArray(c, g.index[k] * 3);
    g.setAttribute("color", new GFX.Attribute(c, 3));
    // world-scale planar UVs so the grain is the same size on every creature
    const uv = new Float32Array(n * 2);
    for (let v = 0; v < n; v++) {
      uv[v * 2] = p.getX(v) * 0.9 + p.getZ(v) * 0.9;
      uv[v * 2 + 1] = p.getY(v) * 0.9;
    }
    g.setAttribute("uv", new GFX.Attribute(uv, 2));
    geos.push(g);
  });
  const merged = GFX.mergeGeometries(geos);
  return merged;
}

/** A material for one creature: shared grain, vertex colours; each creature owns its copy so it can flash. */
export function creatureMat({ rough = 0.86, emissive = "#000000" } = {}) {
  const t = grain();
  return new GFX.LitMaterial({
    vertexColors: true,
    map: t,
    roughness: rough,
    metalness: 0,
    emissive: new GFX.Color(emissive),
  });
}

/** A part: a pivot group at (px, py, pz) holding the merged facets (given relative to the pivot). */
export function part(facets, mat, { px = 0, py = 0, pz = 0, depth, cast = true } = {}) {
  const g = new GFX.Group();
  g.position.set(px, py, pz);
  if (facets.length) {
    const m = new GFX.Mesh(foldGeometry(facets, { depth }), mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    g.add(m);
    g.userData.mesh = m;
  }
  return g;
}

/** Easing helpers used by every animator. */
export const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** A throwing star folded from two strips: four points, each with a light and a dark side, and a gold edge to be seen by. */
export function throwingStar(r) {
  const at = (a, d) => [Math.cos(a) * d * r, Math.sin(a) * d * r],
    facets = [];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      tip = at(a, 1.12),
      from = at(a - Math.PI / 4, 0.42),
      to = at(a + Math.PI / 4, 0.42);
    facets.push({ p: [[0, 0], from, tip], c: "#4b5468" }, { p: [[0, 0], tip, to], c: "#c3ccd9" });
    facets.push({ p: [at(a - 0.2, 0.72), at(a, 1.3), at(a + 0.2, 0.72), at(a, 0.86)], c: "#ffd25e", z: 0.03 });
  }
  return facets;
}
