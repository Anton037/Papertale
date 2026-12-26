// Wet ink that is laid afresh every frame: a mesh of loose triangles, with a brush to lay them by. Whatever keeps no shape of
// its own is drawn with it (the Hush, and what is left of it). Every shape lies a hair in front of the one before.
import * as GFX from "../engine/index.js";

const { sin, cos, PI, min, max, hypot } = Math;
export const LONG = 60; // the most places along one ribbon

/** `room`: [x0, y0, x1, y1], as far as it will ever reach. `most`: how many triangles it has. */
export function createWet(parent, most, room) {
  const pos = new Float32Array(most * 9),
    col = new Float32Array(most * 12);
  const geo = new GFX.Geometry(),
    corners = new GFX.Attribute(pos, 3),
    dyes = new GFX.Attribute(col, 4);
  geo.setAttribute("position", corners);
  geo.setAttribute("color", dyes);
  geo.setIndex(Uint32Array.from({ length: most * 3 }, (_, i) => i));
  // (the room it needs is measured once)
  pos.set([room[0], room[1], -0.6, room[2], room[3], 0.6]);
  geo.bounds();
  const mesh = new GFX.Mesh(geo, new GFX.UnlitMaterial({ vertexColors: true, side: GFX.DOUBLE, transparent: true }));
  parent.add(mesh);
  let used = 0,
    last = 6,
    Zed = 0;
  function tri(ax, ay, bx, by, cx, cy, c, a) {
    if (used >= most) return;
    let v = used * 9,
      k = used * 12;
    used++;
    pos[v++] = ax;
    pos[v++] = ay;
    pos[v++] = Zed;
    pos[v++] = bx;
    pos[v++] = by;
    pos[v++] = Zed;
    pos[v++] = cx;
    pos[v++] = cy;
    pos[v] = Zed;
    for (let i = 0; i < 3; i++) {
      col[k++] = c[0];
      col[k++] = c[1];
      col[k++] = c[2];
      col[k++] = a;
    }
  }
  /** Whatever is laid later lies a hair in front of what is there already. */
  const over = () => (Zed += 0.0005);
  function oval(x, y, rx, ry, c, a = 1, n = 16, turn = 0) {
    over();
    const ct = cos(turn),
      st = sin(turn);
    let px = x + rx * ct,
      py = y + rx * st;
    for (let i = 1; i <= n; i++) {
      const u = cos((i / n) * PI * 2) * rx,
        w = sin((i / n) * PI * 2) * ry,
        qx = x + u * ct - w * st,
        qy = y + u * st + w * ct;
      tri(x, y, px, py, qx, qy, c, a);
      px = qx;
      py = qy;
    }
  }
  const pt = [0, 0],
    lx = new Float32Array(LONG),
    ly = new Float32Array(LONG);
  /** A stroke through `at(u, out)`, `wide(u)` across. */
  function ribbon(at, wide, c, a = 1, n = 14) {
    over();
    for (let i = 0; i < n; i++) {
      at(i / (n - 1), pt);
      lx[i] = pt[0];
      ly[i] = pt[1];
    }
    let ox = 0,
      oy = 0,
      ux = 0,
      uy = 0;
    for (let i = 0; i < n; i++) {
      const p = max(0, i - 1),
        q = min(n - 1, i + 1),
        dx = lx[q] - lx[p],
        dy = ly[q] - ly[p],
        w = wide(i / (n - 1)) / 2 / (hypot(dx, dy) || 1);
      const ax = lx[i] - dy * w,
        ay = ly[i] + dx * w,
        bx = lx[i] + dy * w,
        by = ly[i] - dx * w;
      if (i) {
        tri(ox, oy, ux, uy, ax, ay, c, a);
        tri(ux, uy, bx, by, ax, ay, c, a);
      }
      ox = ax;
      oy = ay;
      ux = bx;
      uy = by;
    }
  }
  const line = (x0, y0, x1, y1, w, c, a = 1) => {
    over();
    const d = hypot(x1 - x0, y1 - y0) || 1,
      nx = (-(y1 - y0) / d) * w * 0.5,
      ny = ((x1 - x0) / d) * w * 0.5;
    tri(x0 + nx, y0 + ny, x0 - nx, y0 - ny, x1 + nx, y1 + ny, c, a);
    tri(x0 - nx, y0 - ny, x1 - nx, y1 - ny, x1 + nx, y1 + ny, c, a);
  };

  return {
    mesh,
    tri,
    oval,
    ribbon,
    line,
    over,
    /** How deep in the page the next shapes lie. */
    at: (z) => (Zed = z),
    begin: () => (used = 0),
    end() {
      // (what is left over from the last frame is folded away)
      if (last > used) pos.fill(0, used * 9, last * 9);
      last = used;
      corners.changed();
      dyes.changed();
    },
  };
}
