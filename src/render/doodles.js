// What Kit paints with its tail when it has a moment: a few strokes of ink in the air beside it, laid down one after
// another as the tail goes, and then the picture comes alive and leaves: a butterfly flutters up, a fish swims off, a
// crane beats its wings, a ring rolls away. A picture Kit had to leave half done runs and fades.
import * as GFX from "../engine/index.js";
import { clamp } from "./origami.js";

/** How long the painting takes, in seconds. */
export const DRAWN = 1.9;
const STROKES = 7,
  N = 18; // places along a stroke
const rgb = (h) => new GFX.Color(h).toArray([], 0);
const INK = [rgb("#b9dcff"), rgb("#2b4796"), rgb("#141f52")];

const arc = (x, y, rx, ry, a0, a1, n = 9) =>
  Array.from({ length: n }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / (n - 1);
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry];
  });
const PI = Math.PI;
/** Each picture about (0, 0), looking to the right: `lines` in the order they are painted, [points, width]. */
export const DOODLES = {
  butterfly: {
    lines: [
      [[[0, -0.02], [0.12, 0.26], [0.36, 0.34], [0.38, 0.12], [0.02, 0]], 0.075],
      [[[0.02, -0.02], [0.26, -0.06], [0.28, -0.26], [0.1, -0.24], [0, -0.04]], 0.065],
      [[[0, -0.02], [-0.12, 0.26], [-0.36, 0.34], [-0.38, 0.12], [-0.02, 0]], 0.075],
      [[[-0.02, -0.02], [-0.26, -0.06], [-0.28, -0.26], [-0.1, -0.24], [0, -0.04]], 0.065],
      [[[0, 0.17], [0, 0], [0, -0.2]], 0.07],
      [[[0, 0.15], [0.05, 0.28], [0.13, 0.33]], 0.022],
      [[[0, 0.15], [-0.05, 0.28], [-0.13, 0.33]], 0.022],
    ],
    // (up in loops, the wings beating)
    go: (g, a) => {
      g.scale.x = 0.3 + 0.7 * Math.abs(Math.cos(a * 11));
      g.position.x += Math.sin(a * 2.6) * 0.5 - a * 0.25;
      g.position.y += a * 0.75 + Math.sin(a * 5) * 0.12;
      g.rotation.z = Math.sin(a * 2.6 + 1) * 0.25;
    },
  },
  fish: {
    lines: [
      [[[0.4, 0.02], [0.2, 0.19], [-0.08, 0.15], [-0.3, -0.02], [-0.44, -0.18]], 0.075],
      [[[0.4, 0.02], [0.2, -0.14], [-0.08, -0.13], [-0.3, 0.02], [-0.44, 0.2]], 0.07],
      [[[-0.44, 0.2], [-0.38, 0.01], [-0.44, -0.18]], 0.05],
      [[[0.14, 0.09], [0.08, 0], [0.14, -0.07]], 0.035],
      [[[0, 0.16], [-0.06, 0.27], [-0.16, 0.25]], 0.05],
      [[[0.26, 0.06], [0.28, 0.06]], 0.06],
    ],
    // (it swims off on a wave of its own)
    go: (g, a) => {
      g.position.x += a * a * 0.75 + a * 0.2;
      g.position.y += Math.sin(a * 4.2) * 0.17 + a * 0.18;
      g.rotation.z = Math.cos(a * 4.2) * 0.3;
      g.scale.x = 0.93 + Math.sin(a * 17) * 0.09;
    },
  },
  crane: {
    lines: [
      [[[0.46, 0.1], [0.34, 0.2], [0.26, 0.1], [0.16, 0], [-0.04, -0.06], [-0.3, -0.05]], 0.06],
      [[[0.12, 0], [0.02, 0.24], [-0.16, 0.42], [-0.32, 0.44]], 0.1],
      [[[0.04, -0.02], [-0.1, 0.17], [-0.28, 0.27]], 0.09],
      [[[0.14, 0.02], [0.2, 0.26], [0.14, 0.45]], 0.08],
      [[[-0.12, -0.08], [-0.32, -0.18], [-0.46, -0.21]], 0.035],
    ],
    go: (g, a) => {
      g.scale.y = 0.55 + 0.45 * Math.cos(a * 9);
      g.position.x += a * 0.35 + a * a * 0.35;
      g.position.y += a * 0.55 + a * a * 0.25 - Math.sin(a * 9) * 0.06;
      g.rotation.z = 0.16;
    },
  },
  ring: {
    lines: [[arc(0, 0, 0.33, 0.33, -2, 3.9, 14), 0.11]],
    // (the monk's ring rolls away along the ground)
    go: (g, a) => {
      g.rotation.z = -a * a * 2.6;
      g.position.x += a * a * 0.95;
      g.position.y += -0.5 * clamp(a * 2.2, 0, 1) ** 2 + Math.abs(Math.sin(a * 5.5)) * 0.14 * Math.exp(-a * 1.4);
    },
  },
  rabbit: {
    lines: [
      [arc(-0.08, -0.12, 0.27, 0.19, 0.4, PI * 2 + 0.2, 12), 0.07],
      [arc(0.22, 0.06, 0.13, 0.12, -2.4, 3.6, 10), 0.055],
      [[[0.18, 0.17], [0.08, 0.34], [0.0, 0.44]], 0.075],
      [[[0.24, 0.18], [0.2, 0.36], [0.16, 0.48]], 0.07],
      [[[-0.34, -0.08], [-0.42, -0.04], [-0.38, -0.12]], 0.07],
      [[[0.26, 0.08], [0.275, 0.08]], 0.05],
    ],
    go: (g, a) => {
      const hop = (a * 2.1) % 1;
      g.position.x += a * 0.95;
      g.position.y += Math.sin(hop * PI) * 0.3 - 0.35 * clamp(a * 2, 0, 1);
      g.rotation.z = Math.cos(hop * PI) * 0.35;
      g.scale.y = 1 - 0.18 * Math.cos(hop * PI * 2);
    },
  },
  flake: {
    lines: [0, 1, 2].map((i) => {
      const a = PI / 2 + (i * PI) / 3,
        x = Math.cos(a) * 0.37,
        y = Math.sin(a) * 0.37;
      return [[[x, y], [0, 0], [-x, -y]], 0.06]; // prettier-ignore
    }).concat([[arc(0, 0, 0.17, 0.17, 0.5, 6.6, 10), 0.04]]),
    go: (g, a) => {
      g.rotation.z = a * 1.4;
      g.position.x += Math.sin(a * 2.2) * 0.35;
      g.position.y += 0.5 * Math.sin(Math.min(1, a) * PI * 0.5) - Math.max(0, a - 0.7) * 0.35;
    },
  },
}; // prettier-ignore

/** A point on the smooth line through `pts`, at u from 0 to 1. */
export function onLine(pts, u) {
  const q = clamp(u, 0, 1) * (pts.length - 1),
    i = Math.min(pts.length - 2, Math.floor(q)),
    f = q - i,
    p = (k) => pts[clamp(k, 0, pts.length - 1)];
  return [0, 1].map((j) => {
    const [a, b, c, d] = [p(i - 1)[j], p(i)[j], p(i + 1)[j], p(i + 2)[j]];
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  });
}

export function createDoodles(scene) {
  const pos = new Float32Array(STROKES * N * 9),
    col = new Float32Array(STROKES * N * 12),
    ix = [];
  for (let s = 0; s < STROKES; s++)
    for (let i = 0; i < N - 1; i++) {
      const a = (s * N + i) * 3;
      for (const e of [a, a + 1]) ix.push(e, e + 1, e + 3, e + 1, e + 4, e + 3);
    }
  const geo = new GFX.Geometry(),
    corners = new GFX.Attribute(pos, 3),
    dyes = new GFX.Attribute(col, 4);
  geo.setAttribute("position", corners).setAttribute("color", dyes).setIndex(ix);
  const mesh = new GFX.Mesh(
    geo,
    new GFX.UnlitMaterial({ vertexColors: true, side: GFX.DOUBLE, transparent: true, depthWrite: false }),
  );
  mesh.everywhere = true;
  mesh.visible = false;
  scene.add(mesh);
  // `k`: how much is painted; `alive`: seconds since it came alive; `left`: seconds since Kit had to go
  const st = { on: false, name: "", d: null, k: 0, alive: -1, left: -1, wait: 0, x: 0, y: 0, face: 1, marks: [] };

  /** Begin the picture `name` about (x, y), for a Kit that looks towards `face`. */
  function start(name, x, y, face) {
    const d = DOODLES[name];
    Object.assign(st, { on: true, name, d, k: 0, alive: -1, left: -1, wait: 0, x, y, face });
    // when each stroke is painted, by its length (and a little for lifting the brush)
    const lens = d.lines.map(([pts]) => pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0.12)); // prettier-ignore
    const all = lens.reduce((a, b) => a + b, 0);
    let from = 0;
    st.marks = lens.map((n) => [from, (from += n / all)]);
    pos.fill(0);
    d.lines.forEach(([pts, w], s) => {
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1),
          [x0, y0] = onLine(pts, u - 0.02),
          [x1, y1] = onLine(pts, u + 0.02),
          [px, py] = onLine(pts, u),
          // (the brush goes down, is pressed, and lifts)
          half = (w / 2) * Math.min(1, 0.35 + u * 4, 0.25 + (1 - u) * 3) * (1 + 0.16 * Math.sin(u * 8 + s * 2)),
          l = Math.hypot(x1 - x0, y1 - y0) || 1,
          nx = (-(y1 - y0) / l) * half,
          ny = ((x1 - x0) / l) * half,
          v = (s * N + i) * 9,
          z = s * 0.002;
        pos.set([px + nx, py + ny, z, px + nx * 0.5, py + ny * 0.5, z, px - nx, py - ny, z], v);
      }
    });
    corners.changed();
    mesh.visible = true;
    paint(1);
  }
  /** The ink as far as it has been laid, `o` strong; `run`: how far it has dried up from its beginnings. */
  function paint(o, run = 0) {
    for (let s = 0; s < STROKES; s++) {
      const m = st.marks[s];
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        const laid = m ? clamp((st.k - (m[0] + (m[1] - m[0]) * u)) * 34, 0, 1) : 0;
        const a = o * laid * clamp(1 - run * 1.6 + Math.sin(i * 2.4 + s) * 0.3 * run + 0.3 * run * u, 0, 1);
        for (let j = 0; j < 3; j++) {
          const c = ((s * N + i) * 3 + j) * 4;
          col[c] = INK[j][0];
          col[c + 1] = INK[j][1];
          col[c + 2] = INK[j][2];
          col[c + 3] = a;
        }
      }
    }
    dyes.changed();
  }
  function update(dt) {
    if (!st.on) return;
    mesh.position.set(st.x, st.y, -0.35);
    mesh.scale.set(1, 1, 1);
    mesh.rotation.z = 0;
    if (st.alive >= 0) {
      st.alive += dt;
      // a little gather before it goes
      const a = Math.max(0, st.alive - 0.18),
        g = Math.sin(clamp(st.alive / 0.18, 0, 1) * PI) * 0.16;
      st.d.go(mesh, a);
      mesh.scale.x *= 1 + g;
      mesh.scale.y *= 1 - g;
      mesh.position.x = st.x + (mesh.position.x - st.x) * -st.face;
      paint(clamp((2.5 - st.alive) / 0.9, 0, 1));
      if (st.alive > 2.5) st.on = false;
    } else if (st.left >= 0) {
      st.left += dt;
      mesh.position.y -= st.left * st.left * 0.35;
      mesh.scale.y = 1 + st.left * 0.35;
      paint(1, st.left / 0.8);
      if (st.left > 0.8) st.on = false;
    } else {
      st.k = Math.min(1, st.k + dt / DRAWN);
      paint(1);
      // (nobody has woken it: it doesn't hang about)
      if (st.k >= 1 && (st.wait += dt) > 1.5) st.left = 0;
    }
    // (painted behind Kit's back, each picture looks away from it)
    mesh.scale.x *= -st.face;
    mesh.rotation.z *= -st.face;
    if (!st.on) mesh.visible = false;
  }
  return {
    start,
    update,
    st,
    /** Where the brush is now, 0 to 1 each way (x towards Kit), or null. */
    pen() {
      if (!st.on || st.alive >= 0 || st.left >= 0) return null;
      const s = st.marks.findIndex((m) => st.k <= m[1]),
        i = s < 0 ? st.marks.length - 1 : s,
        [a, b] = st.marks[i],
        [x, y] = onLine(st.d.lines[i][0], (st.k - a) / (b - a));
      return [clamp(0.5 - x, 0, 1), clamp(0.5 + y, 0, 1)];
    },
    /** It is done, and off it goes. */
    wake() {
      if (st.on && st.left < 0 && st.alive < 0) st.alive = 0;
    },
    /** Kit had to go before it was done. */
    leave() {
      if (st.on && st.alive < 0 && st.left < 0) st.left = 0;
    },
    clear() {
      st.on = mesh.visible = false;
    },
  };
}
