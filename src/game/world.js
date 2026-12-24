// The level as a grid of cells (1 cell = 1 world unit, y up) and the box-against-grid collision every body uses.
// Pure logic: no drawing here, so bots and tests can run it in Node.

// ground, cracked paper, ice, rock (unbreakable, no grass), reed walls (the Fox clings to them), lantern gates,
// ice blocks (a dash or a stomp shatters them), snow bridges (they crumble a moment after they are stood on) and
// straw walls (only the great stroke fells them), and frost blooms ("k": ice that grows back, so it reads as ice)
const SOLID = new Set(["#", "C", "I", "R", "Y", "H", "X", "S", "u"]);
const BREAKS = new Set(["C", "H", "X", "S", "u"]);
const ONEWAY = new Set(["="]);

export function parseLevel(def) {
  const rows = def.map;
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const cells = new Array(w * h).fill(" ");
  const ents = [];
  for (let ry = 0; ry < h; ry++) {
    const row = rows[ry];
    const cy = h - 1 - ry;
    for (let cx = 0; cx < row.length; cx++) {
      const ch = row[cx];
      if (SOLID.has(ch) || ONEWAY.has(ch) || ch === "w" || ch === "x" || ch === "^" || "epdzZk".includes(ch))
        cells[cy * w + cx] = ch;
      else if (ch !== " " && ch !== ".") ents.push({ ch, x: cx + 0.5, y: cy, cx, cy });
    }
  }
  // (what comes and goes by itself, see trials.js: the drum's two paints, and two sets of steam vents)
  return { def, w, h, cells, ents, broken: new Set(), on: { p: true, d: true, z: true, Z: true } };
}

export function cellAt(L, cx, cy) {
  if (cx < 0 || cx >= L.w) return "#"; // the page's edges are walls
  if (cy < 0 || cy >= L.h) return " ";
  const c = L.cells[cy * L.w + cx];
  // a crack stomped through, a gate whose lantern was lit, shattered ice or crumbled snow is open air
  if (BREAKS.has(c) && L.broken.has(cy * L.w + cx)) return " ";
  // a painted bridge is only a brush stroke until its bell rings: then it holds, like a ledge
  // the drum's paint holds for its own beats, a breathing vent blows and rests
  if (c === "p" || c === "d") return L.on[c] ? "=" : " ";
  if (c === "z" || c === "Z") return L.on[c] ? "^" : " ";
  if (c === "k") return L.broken.has(cy * L.w + cx) ? " " : "X";
  if (c === "e") return L.broken.has(cy * L.w + cx) ? "=" : " ";
  return c;
}
export const isSolid = (L, cx, cy, extra) => SOLID.has(cellAt(L, cx, cy)) || (extra && extra(cx, cy));

/**
 * Move an axis-aligned box (x = centre, y = bottom, w, h) by vx*dt, vy*dt against the grid and any extra solids.
 * Returns what it touched. One-way cells and platforms only stop a body falling onto them from above.
 */
export function move(L, b, dt, { dropping = false, extraSolid = null, platforms = null } = {}) {
  const hit = { ground: null, wallL: false, wallR: false, ceil: false, platform: null };
  const steps = Math.max(1, Math.ceil((Math.max(Math.abs(b.vx), Math.abs(b.vy)) * dt) / 0.3));
  const sdt = dt / steps;
  const hw = b.w / 2;
  for (let s = 0; s < steps; s++) {
    // horizontal
    if (b.vx) {
      b.x += b.vx * sdt;
      const y0 = Math.floor(b.y + 0.001),
        y1 = Math.floor(b.y + b.h - 0.001);
      if (b.vx > 0) {
        const cx = Math.floor(b.x + hw);
        for (let cy = y0; cy <= y1; cy++)
          if (isSolid(L, cx, cy, extraSolid)) {
            b.x = cx - hw - 0.0001;
            hit.wallR = true;
            break;
          }
      } else {
        const cx = Math.floor(b.x - hw);
        for (let cy = y0; cy <= y1; cy++)
          if (isSolid(L, cx, cy, extraSolid)) {
            b.x = cx + 1 + hw + 0.0001;
            hit.wallL = true;
            break;
          }
      }
      if (hit.wallL || hit.wallR) b.vx = 0;
    }
    // vertical
    const prevY = b.y;
    b.y += b.vy * sdt;
    const x0 = Math.floor(b.x - hw + 0.001),
      x1 = Math.floor(b.x + hw - 0.001);
    if (b.vy <= 0) {
      const cy = Math.floor(b.y);
      for (let cx = x0; cx <= x1; cx++) {
        const c = cellAt(L, cx, cy);
        const solid = SOLID.has(c) || (extraSolid && extraSolid(cx, cy));
        const oneway = !dropping && ONEWAY.has(c) && prevY >= cy + 1 - 0.02;
        if (solid || oneway) {
          b.y = cy + 1;
          b.vy = 0;
          hit.ground = c === " " ? "#" : c;
          hit.groundCell = [cx, cy];
          break;
        }
      }
      if (!hit.ground && platforms && !dropping)
        for (const p of platforms) {
          if (b.x + hw <= p.x0 || b.x - hw >= p.x1) continue;
          if (prevY >= p.y - 0.02 && b.y <= p.y) {
            b.y = p.y;
            b.vy = 0;
            hit.ground = "=";
            hit.platform = p;
            break;
          }
        }
    } else {
      const cy = Math.floor(b.y + b.h);
      for (let cx = x0; cx <= x1; cx++)
        if (isSolid(L, cx, cy, extraSolid)) {
          b.y = cy - b.h - 0.0001;
          b.vy = 0;
          hit.ceil = true;
          break;
        }
    }
  }
  return hit;
}

/** Which special cells a box overlaps (ink pools, thorns, updrafts). */
export function touching(L, b, kinds) {
  const hw = b.w / 2;
  const out = new Set();
  for (let cy = Math.floor(b.y + 0.05); cy <= Math.floor(b.y + b.h - 0.05); cy++)
    for (let cx = Math.floor(b.x - hw + 0.05); cx <= Math.floor(b.x + hw - 0.05); cx++) {
      const c = cellAt(L, cx, cy);
      if (kinds.includes(c)) out.add(c);
    }
  return out;
}

export const overlap = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
export const boxOf = (b, pad = 0) => ({
  x0: b.x - b.w / 2 - pad,
  x1: b.x + b.w / 2 + pad,
  y0: b.y - pad,
  y1: b.y + b.h + pad,
});

/** Is there floor under (x, y) within `depth` cells? Used by walkers so they turn at ledges. */
export function floorBelow(L, x, y, depth = 1) {
  const cx = Math.floor(x);
  for (let d = 1; d <= depth; d++) {
    const c = cellAt(L, cx, Math.floor(y) - d);
    if (SOLID.has(c) || ONEWAY.has(c)) return true;
  }
  return false;
}
