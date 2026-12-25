// The places a page keeps to itself: hollows behind its own paper (`den` in levels/build.js). Seen from outside there is
// only earth or rock; nothing bars the way in, and whoever walks into the right bit of it finds the paper rolling up.
// (How they look is in render/secrets.js. Kit's own nose is the other hint: see "curiosity" in render/hero.js.)

/** The hollows of a page: { rects: [x0, y0, x1, y1][], cells: key -> what it looks like from outside, open, mouth }. */
export function makeDens(def, L) {
  return (def.dens || []).map(({ rects, ch }) => {
    const cells = new Map();
    for (const [x0, y0, x1, y1] of rects)
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) cells.set(y * L.w + x, ch);
    const den = { rects, cells, open: false, ch };
    den.mouth = mouthOf(L, den);
    return den;
  });
}
export const inDen = (L, den, x, y) =>
  x >= 0 && x < L.w && y >= 0 && den.cells.has(Math.floor(y) * L.w + Math.floor(x));

/** Where a hollow opens to the air: the middle of its open edge, and the way out of it. */
function mouthOf(L, den) {
  const solid = "#RICYXSu";
  const out = [];
  for (const k of den.cells.keys()) {
    const x = k % L.w,
      y = Math.floor(k / L.w);
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const a = x + dx,
        b = y + dy;
      if (a < 0 || a >= L.w || b < 0 || b >= L.h || den.cells.has(b * L.w + a)) continue;
      if (!solid.includes(L.cells[b * L.w + a])) out.push([x + 0.5 + dx / 2, y + 0.5 + dy / 2, dx, dy]);
    }
  }
  if (!out.length) return null;
  const mid = (i) => out.reduce((a, o) => a + o[i], 0) / out.length;
  return { x: mid(0), y: mid(1), dx: out[0][2], dy: out[0][3], edges: out };
}

/** After the hero has moved: is it in a hollow, and is this the first time? */
export function updateDens(G) {
  const h = G.hero;
  G.den = G.dens.find((d) => inDen(G.L, d, h.x, h.y + h.h / 2)) || null;
  if (!G.den || G.den.open) return;
  G.den.open = true;
  G.emit("denOpen", { x: G.den.mouth.x, y: G.den.mouth.y, dx: G.den.mouth.dx, dy: G.den.mouth.dy, ch: G.den.ch });
}

/** The hollow the lost page lies in, while nobody has found it. */
export const hidingPage = (G) =>
  (G.page && !G.page.taken && G.dens.find((d) => !d.open && inDen(G.L, d, G.page.x, G.page.y))) || null;
