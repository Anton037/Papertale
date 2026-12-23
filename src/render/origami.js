// Origami pieces: a creature part is a handful of flat facets, each a shade of the same paper, so it reads as folded
// paper catching the lamp. Facets are merged into one mesh per part (one draw call) with vertex colours, and the cut
// edges of every facet show the pale paper core.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { grain, shapeOf } from "./paper.js";

const EDGE = new THREE.Color("#f3ead6");

/**
 * Build one merged geometry from facets: [{ p: [[x,y]...], c: "#hex", z?: number, d?: depth }].
 * Later facets sit a hair in front of earlier ones so overlaps never flicker.
 */
function foldGeometry(facets, { depth = 0.035, step = 0.0045 } = {}) {
  const geos = [];
  const col = new THREE.Color();
  facets.forEach((f, i) => {
    const d = f.d ?? depth;
    const g = new THREE.ExtrudeGeometry(shapeOf(f.p), { depth: d, bevelEnabled: false, curveSegments: 3 });
    g.translate(0, 0, (f.z ?? 0) + i * step - d / 2);
    const n = g.attributes.position.count;
    const c = new Float32Array(n * 3);
    col.set(f.c);
    // extrude groups: 0 = caps (front/back faces), 1 = the cut sides
    const groups = g.groups.length ? g.groups : [{ start: 0, count: g.index ? g.index.count : n, materialIndex: 0 }];
    const idx = g.index;
    for (let v = 0; v < n; v++) c.set([col.r, col.g, col.b], v * 3);
    for (const gr of groups) {
      if (gr.materialIndex !== 1) continue;
      for (let k = gr.start; k < gr.start + gr.count; k++) {
        const v = idx ? idx.getX(k) : k;
        c.set([EDGE.r, EDGE.g, EDGE.b], v * 3);
      }
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    // world-scale planar UVs so the grain is the same size on every creature
    const p = g.attributes.position;
    const uv = new Float32Array(n * 2);
    for (let v = 0; v < n; v++) {
      uv[v * 2] = p.getX(v) * 0.9 + p.getZ(v) * 0.9;
      uv[v * 2 + 1] = p.getY(v) * 0.9;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.clearGroups();
    geos.push(g.index ? g.toNonIndexed() : g);
  });
  const merged = mergeGeometries(geos, false);
  geos.forEach((g) => g.dispose());
  merged.computeVertexNormals();
  return merged;
}

/** A material for one creature: shared grain, vertex colours; each creature owns its copy so it can flash. */
export function creatureMat({ rough = 0.86, emissive = "#000000" } = {}) {
  const t = grain();
  return new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: t,
    roughness: rough,
    metalness: 0,
    emissive: new THREE.Color(emissive),
  });
}

/** A part: a pivot group at (px, py, pz) holding the merged facets (given relative to the pivot). */
export function part(facets, mat, { px = 0, py = 0, pz = 0, depth, cast = true } = {}) {
  const g = new THREE.Group();
  g.position.set(px, py, pz);
  if (facets.length) {
    const m = new THREE.Mesh(foldGeometry(facets, { depth }), mat);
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
