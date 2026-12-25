// The page's batch. A page is made of about a thousand small paper pieces; drawn one by one, each costs the processor
// several calls to the graphics card, and that, not the drawing itself, is what a phone at 120 frames a second runs out
// of time for. So once a page is built its pieces are poured into one big buffer (engine/bucket.js), sorted along the
// page in chunks of CHUNK cells, and a whole screen of paper takes a handful of draws.
//
// Pieces still move on their own. Every corner names its hinge: the Object3D of the scene graph it belongs to (a prop
// that folds up, a gate's stake, the strip of the page it stands on). The scene graph stays as it was, only without
// the meshes; the renderer keeps each hinge's matrix in the slot the corners name, and a hinge that is hidden (itself
// or anything it stands on) folds its corners to nothing.
import { Bucket, Matrix4, groupOf, pour, sheetOf } from "../engine/index.js";
import { isShared } from "./paper.js";

const CHUNK = 8; // cells
const WIDE = -999; // the chunk of the few triangles longer than three of those (see pick)

/** Can its paper be poured? Only if nothing animates it (it is shared, or listed) and it needs no picture of its own. */
const pourable = (m, others) => (isShared(m) || others.has(m)) && sheetOf(m) >= 0 && (others.has(m) || !m.transparent);

/** The normal matrix of a matrix that moves, turns and scales: its inverse, transposed (its size doesn't matter). */
function normalsOf(m) {
  const e = m.elements,
    k = m.determinant() < 0 ? -1 : 1;
  return [
    k * (e[5] * e[10] - e[6] * e[9]),
    k * (e[6] * e[8] - e[4] * e[10]),
    k * (e[4] * e[9] - e[5] * e[8]),
    k * (e[2] * e[9] - e[1] * e[10]),
    k * (e[0] * e[10] - e[2] * e[8]),
    k * (e[1] * e[8] - e[0] * e[9]),
    k * (e[1] * e[6] - e[2] * e[5]),
    k * (e[2] * e[4] - e[0] * e[6]),
    k * (e[0] * e[5] - e[1] * e[4]),
  ];
}

/** The same paper with every triangle wound the other way round: a mirrored piece would show its back otherwise. */
function rewound(geo) {
  const n = geo.index ? geo.index.length : geo.attributes.position.count,
    index = Array.from({ length: n }, (_, i) => (geo.index ? geo.index[i] : i));
  for (let i = 0; i < n; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  return { attributes: geo.attributes, groups: geo.groups, index };
}

export function createBatch(renderer) {
  const nodes = []; // the hinges
  const chunks = new Map();
  const local = new Matrix4(),
    inv = new Matrix4();
  const page = { bucket: null, pieces: [], nodes, has: [] };

  function slotOf(node) {
    if (node.hinge === undefined) {
      node.hinge = renderer.takeSlot();
      node.hingeVersion = -1;
      renderer.setLook(node.hinge, 1, 1, 1, 1, 0, 0, 0, 0);
      nodes.push(node);
    }
    return node.hinge;
  }

  /** Pour one mesh into the chunks, hung on `node`. False if its material has to stay on a mesh of its own. */
  function pourMesh(mesh, node, set, others, painted) {
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material],
      geo = mesh.matrixWorld.determinant() < 0 ? rewound(mesh.geometry) : mesh.geometry;
    if (!geo.attributes.normal || !mats.every((m) => pourable(m, others))) return false;
    const slot = slotOf(node),
      reach = node.userData.reach;
    inv.copy(node.matrixWorld).invertAffine();
    local.multiplyAffine(inv, mesh.matrixWorld);
    const nm = normalsOf(local);
    const p = geo.attributes.position.array,
      w = mesh.matrixWorld.elements,
      n = geo.index ? geo.index.length : geo.attributes.position.count,
      far = (v) => w[0] * p[v * 3] + w[4] * p[v * 3 + 1] + w[8] * p[v * 3 + 2] + w[12]; // its x on the page
    const groups = mats.length > 1 ? geo.groups : [{ start: 0, count: n, materialIndex: 0 }];
    for (const g of groups) {
      const mat = mats[g.materialIndex],
        group = groupOf(mat),
        kind = `${set}|${group}|${mesh.castShadow}|${reach || ""}|`;
      let k = null,
        kAt = NaN;
      // Each triangle goes to the chunk its middle stands on. Those that run on for screens (the face of a long flat
      // stretch of ground) have one of their own: a single one of them would keep its whole chunk in the picture.
      const pick = (a, b, c) => {
        const x0 = far(a),
          x1 = far(b),
          x2 = far(c),
          long = !reach && Math.max(x0, x1, x2) - Math.min(x0, x1, x2) > CHUNK * 3,
          at = long ? WIDE : Math.floor((reach ? reach[0] : (x0 + x1 + x2) / 3) / CHUNK);
        if (at !== kAt) {
          kAt = at;
          k = chunks.get(kind + at);
          if (!k)
            chunks.set(
              kind + at,
              (k = {
                bucket: new Bucket(),
                set,
                group,
                cast: mesh.castShadow,
                at,
                x0: reach ? reach[0] : Infinity,
                x1: reach ? reach[1] : -Infinity,
              }),
            );
        }
        k.x0 = Math.min(k.x0, x0, x1, x2);
        k.x1 = Math.max(k.x1, x0, x1, x2);
        return k.bucket;
      };
      pour(null, geo, g.start, g.count, mat, slot, { shaded: true, baked: true, local, nm, pick, painted });
    }
    return true;
  }

  /**
   * Take the paper under `top` into the batch. What is marked with `hinge()` moves on its own; what isn't marked hangs
   * on the nearest marked piece above it, else on `node`. `others`: materials besides the shared papers that may be
   * poured too, because nothing changes them.
   */
  function take(top, node, { set = "page", others = new Set() } = {}) {
    top.updateWorldMatrix(true, true);
    const gone = [];
    const walk = (o, at, painted) => {
      if (o.userData.hinged) at = o;
      if (o.userData.vivid) painted = false;
      if (o.isMesh && !o.isInstancedMesh && pourMesh(o, at, set, others, painted)) gone.push(o);
      for (const c of o.children) walk(c, at, painted);
    };
    walk(top, node, true);
    for (const o of gone) {
      if (o.children.length || o.userData.hinged || !o.parent) o.unseen = true;
      else o.parent.remove(o);
    }
  }

  /**
   * All pieces are in: lay the chunks out in one buffer, those that are drawn together side by side. What throws no
   * shadow comes first: that is what is glued onto the cards, and drawn before them it hides them, so a pixel is
   * seldom painted twice.
   */
  function build() {
    const list = [...chunks.values()].sort(
      (a, b) => a.group - b.group || (a.set < b.set ? -1 : a.set > b.set ? 1 : 0) || a.cast - b.cast || a.at - b.at,
    );
    page.bucket = new Bucket(
      list.reduce((n, k) => n + k.bucket.n, 1),
      list.reduce((n, k) => n + k.bucket.ni, 1),
    );
    for (const { bucket, ...k } of list) {
      page.pieces.push({ ...k, start: page.bucket.append(bucket), count: bucket.ni, shown: true, shades: k.cast });
      page.has[k.group] = true;
    }
    chunks.clear();
  }

  /**
   * Show the chunks that reach into x0..x1 of the page. Those up to `beside` cells further out are drawn only as the sun
   * sees them, for the shadows they throw into the picture.
   */
  function cull(x0, x1, beside = 0) {
    for (const c of page.pieces) {
      c.shown = c.x1 > x0 && c.x0 < x1;
      c.shades = c.cast && c.x1 > x0 - beside && c.x0 < x1 + beside;
    }
  }
  /** Leave out a set of pieces that is no longer needed. */
  function drop(set) {
    page.pieces = page.pieces.filter((c) => c.set !== set);
  }
  function dispose() {
    for (const o of nodes) renderer.freeSlot(o.hinge);
    nodes.length = 0;
  }
  return { take, build, cull, drop, dispose, page };
}
/**
 * Mark a piece that moves on its own (its matrix, or its being shown, changes while the page is played). One that
 * travels says how far: `reach` is the stretch of the page [x0, x1] it may be seen in.
 */
export function hinge(o, reach = null) {
  o.userData.hinged = true;
  if (reach) o.userData.reach = reach;
  return o;
}
/** What Kit can use, pick up or has to read keeps its colour in the ink wash over the page (wash.js). */
export function vivid(o) {
  o.userData.vivid = true;
  return o;
}
