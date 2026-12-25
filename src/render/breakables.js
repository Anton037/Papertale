// What gives way on a page: floors of old torn paper that a stomp tears in two, ice with things frozen in it, and the
// warden's painted seal over its curtain of ink. And what doesn't: the walls of tied bamboo that only the claws can climb.
import * as GFX from "../engine/index.js";
import { ellipsePts, rng, sheet } from "./paper.js";
import { SHU, SHU_D, SUMI } from "./motifs.js";
import { Snip, shade } from "./snip.js";
import { clamp } from "./origami.js";

const TAU = Math.PI * 2;

/** The points of a torn edge from (x0, y0) to (x1, y1): `n` steps, up to `d` off the straight. */
function torn(x0, y0, x1, y1, n, d, q) {
  const l = Math.hypot(x1 - x0, y1 - y0) || 1,
    nx = -(y1 - y0) / l,
    ny = (x1 - x0) / l,
    pts = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n,
      o = i && i < n ? (q() - 0.5) * 2 * d : 0;
    pts.push([x0 + (x1 - x0) * k + nx * o, y0 + (y1 - y0) * k + ny * o]);
  }
  return pts;
}

/**
 * A run of cracked floor, one cell high: sheets of old paper pasted over one another, torn through in the middle and
 * mended with strips of pale tape. Broken, it tears along its crack and the halves fold down into the dark.
 * `under`: is there open air below it? `over`: is the row above cracked too (then it has no upper side)?
 * `sunk`: does another cracked row lie right under it?
 */
export function crackedRun({ x0, x1, y, color, back, front, under, over, sunk }) {
  const g = new GFX.Group(),
    q = rng(x0 * 3.7 + y * 11 + 5),
    mid = (x0 + x1) / 2,
    top = y + 1,
    foot = y + (sunk ? 0 : 0.1),
    zf = front;
  const split = torn(mid + 0.12, top, mid - 0.1, foot, 5, 0.16, q);
  const papers = [color, "#efdfbf", shade(color, 0.86), "#dcc39a"];
  const halves = [-1, 1].map((side) => {
    const half = new GFX.Group(),
      s = new Snip(),
      out = side < 0 ? x0 : x1,
      px = out - mid; // (it swings about its outer end)
    const at = (x) => x - out;
    const X = (a, b) => (side < 0 ? [a, b] : [b, a]);
    // the body: a dark back that shows in every tear, its upper side in the light
    const rim = [...split.map(([x, yy]) => [at(x), yy - y])];
    s.cut([[at(out), foot - y], [at(out), 1], ...rim], "#4b3221", zf);
    if (!over)
      for (let i = 0; i < 6; i++) {
        const a = at(out - (px * i) / 6),
          b = at(out - (px * (i + 1)) / 6),
          c = shade(papers[i % 3 ? 1 : 0], 0.96 + q() * 0.08);
        const [l, r] = X(a, b); // (given so that its front is up)
        s.face([l, 1, zf], [r, 1, zf], [r, 1, back], c);
        s.face([l, 1, zf], [r, 1, back], [l, 1, back], shade(c, 0.97));
      }
    // the sheets, one over the other, each torn off short of the one before
    const rows = 4;
    for (let k = 0; k < rows; k++) {
      const deep = top - foot,
        hi = 1 - (k / rows) * deep,
        lo = Math.max(foot - y, hi - deep / rows - 0.05),
        gap = 0.05 + q() * 0.16 + (k % 2) * 0.07,
        seam = split[k + 1][0] + side * gap,
        [l, r] = X(at(out), at(seam)),
        n = Math.max(4, Math.ceil(Math.abs(r - l) * 3)),
        c = papers[(k + (over ? 1 : 0)) % 4],
        z = zf + 0.03 - k * 0.006;
      const lower = torn(r, lo, l, lo, n, 0.045, q);
      const end = torn(side < 0 ? r : l, hi, side < 0 ? r : l, lo, 4, 0.05, q).slice(1, -1);
      const face = (dy, col, dz) =>
        s.cut(
          (side < 0 ? [[l, hi], [r, hi], ...end, ...lower] : [[l, hi], [r, hi], ...lower, ...[...end].reverse()]).map(
            ([a, b]) => [a, b + dy],
          ),
          col,
          z + dz,
        );
      face(-0.028, "#fbf2de", -0.003); // (the pale fibre of a torn edge)
      face(0, c, 0);
    }
    // cracks run out from the tear, thinner and thinner
    for (let k = 0; k < Math.min(4, Math.max(2, Math.abs(px) * 0.7)); k++) {
      let cx = at(split[1 + (k % 4)][0] + side * 0.1),
        cy = 0.2 + q() * 0.7,
        w = 0.07;
      for (let i = 0; i < 4; i++) {
        const nx = cx + side * (0.16 + q() * 0.3),
          ny = clamp(cy + (q() - 0.5) * 0.5, 0.14, 0.97);
        if (Math.abs(nx) < 0.1 || nx * side > 0) break;
        s.strip(cx, cy, nx, ny, w, "#4b3221", zf + 0.036, w * 0.7);
        cx = nx;
        cy = ny;
        w *= 0.7;
      }
    }
    // a strip of tape or two where someone mended it
    for (let k = 0; k < Math.abs(px) / 2.4; k++) {
      const tx = at(out - px * (0.22 + 0.5 * q())),
        ty = 0.35 + q() * 0.35,
        a = (q() - 0.5) * 1.1,
        c = Math.cos(a) * 0.3,
        d = Math.sin(a) * 0.3;
      s.strip(tx - c, ty - d, tx + c, ty + d, 0.15, "#fff6e0", zf + 0.04);
      s.strip(tx - c, ty - d, tx + c, ty + d, 0.02, "#e2cfa6", zf + 0.042);
    }
    // shreds hang from its under side
    if (under)
      for (let k = 0; k < Math.abs(px) * 1.6; k++) {
        const sx = at(out - px * q()),
          h = 0.12 + q() * 0.3,
          w = 0.05 + q() * 0.07;
        s.flat(
          [
            [sx - w, 0.16],
            [sx + w, 0.16],
            [sx + (q() - 0.5) * 0.1, 0.1 - h],
          ],
          papers[k % 4],
          zf - 0.02 - (k % 3) * 0.3,
          q() - 0.5,
        );
      }
    half.add(s.mesh());
    // (a card behind it all throws its shadow)
    const card = sheet([[at(out), foot - y], [at(out), 1], ...rim], "#4b3221", { amp: 0 });
    card.position.z = zf - 0.02;
    half.add(card);
    half.position.set(out, y, 0);
    half.userData.hinged = true;
    g.add(half);
    return { half, side, l: Math.abs(px) };
  });
  let k = 0;
  /** `gone`: has it been broken? */
  const update = (gone, dt) => {
    k = gone ? Math.min(1, k + dt * 1.9) : 0;
    g.visible = k < 1;
    for (const { half, side } of halves) {
      half.rotation.z = side * k * k * 1.75;
      half.position.y = y - Math.max(0, k - 0.45) ** 2 * 9;
      half.scale.setScalar(1 - Math.max(0, k - 0.6) * 2.2);
    }
  };
  return { g, update };
}

// ---------- ice ----------
/** What the winter caught: drawn about (0, 0), a cell wide at most, at depth z. */
const FROZEN = {
  fish(s, q) {
    const c = ["#e8703a", "#f0ead8", "#d9503a"][Math.floor(q() * 3)],
      d = shade(c, 0.8);
    s.flat([[-0.3, 0], [-0.08, 0.13], [0.2, 0.07], [0.34, 0]], c, 0.02, 0, 0.3); // prettier-ignore
    s.flat([[-0.3, 0], [0.34, 0], [0.2, -0.08], [-0.08, -0.11]], d, 0.02, 0, -0.3); // prettier-ignore
    s.flat([[-0.24, 0], [-0.46, 0.15], [-0.4, 0], [-0.46, -0.13]], d, 0.015); // prettier-ignore
    s.flat([[-0.1, 0.11], [0.04, 0.22], [0.08, 0.1]], d, 0.015); // prettier-ignore
    s.dot(0.22, 0.03, 0.022, SUMI, 0.03, 0.022, 6);
    s.dot(-0.02, 0.05, 0.06, "#f7f2e2", 0.025, 0.035, 7);
  },
  maple(s, q) {
    const c = q() < 0.5 ? "#c8402f" : "#e08a35",
      t = q() * TAU;
    for (let i = 0; i < 5; i++) s.leaf(0, 0, i === 2 ? 0.3 : 0.22, t + (i - 2) * 0.72, c, 0.02, 0.24);
    s.strip(0, 0, -Math.cos(t) * 0.24, -Math.sin(t) * 0.24, 0.02, shade(c, 0.6), 0.02);
  },
  twig(s) {
    s.strip(-0.36, -0.26, 0.3, 0.3, 0.04, "#5b4433", 0.01, 0.02);
    s.strip(-0.05, 0, 0.26, -0.02, 0.025, "#5b4433", 0.01, 0.015);
    for (const [x, y] of [
      [0.3, 0.3],
      [0.05, 0.12],
      [0.26, -0.02],
      [-0.2, -0.06],
    ])
      // prettier-ignore
      for (let i = 0; i < 5; i++) s.leaf(x, y, 0.1, (i / 5) * TAU, "#f3b6bf", 0.02, 0.36);
  },
  guard(s) {
    // an old sword guard, its slot and its two eyes
    s.dot(0, 0, 0.27, "#4a4238", 0.02, 0.27, 14);
    s.dot(0, 0, 0.22, "#6b5c44", 0.025, 0.22, 14);
    s.flat([[0, -0.13], [0.05, -0.08], [0.05, 0.08], [0, 0.13], [-0.05, 0.08], [-0.05, -0.08]], "#2c2620", 0.03); // prettier-ignore
    for (const k of [-1, 1]) s.dot(k * 0.13, 0, 0.035, "#2c2620", 0.03, 0.06, 8);
  },
  lantern(s) {
    s.flat([[-0.15, -0.2], [0.15, -0.2], [0.22, 0], [0.15, 0.2], [-0.15, 0.2], [-0.22, 0]], "#d9604a", 0.02); // prettier-ignore
    for (const y of [-0.1, 0, 0.1]) s.strip(-0.2, y, 0.2, y, 0.015, "#8a3a2c", 0.025);
    for (const y of [-0.22, 0.22]) s.strip(-0.1, y, 0.1, y, 0.06, SUMI, 0.03);
  },
  helmet(s) {
    s.flat([[-0.3, -0.08], [-0.22, 0.14], [0, 0.24], [0.22, 0.14], [0.3, -0.08]], "#3c4a6b", 0.02, 0, 0.3); // prettier-ignore
    s.flat([[-0.36, -0.2], [-0.3, -0.06], [0.3, -0.06], [0.36, -0.2]], "#a03a2c", 0.015); // prettier-ignore
    for (const k of [-1, 1]) s.flat([[k * 0.03, 0.1], [k * 0.1, 0.1], [k * 0.26, 0.42]], "#e3b04b", 0.03); // prettier-ignore
  },
};
const SMALL = ["maple", "twig", "maple", "fish"],
  LARGE = ["fish", "helmet", "guard", "lantern", "twig"];

/**
 * A whole block of ice, which always breaks as one: a clear body with frost along its edges, old cracks and bubbles,
 * and things frozen inside. Broken, what it held drops out. (`warm`: the milky stone of a hot spring, just as brittle.)
 */
export function iceBlock({ x0, x1, y0, y1, depth, z, mat, open, warm = false }) {
  const [pale, crack, tooth] = warm ? ["#fff6e2", "#b58a54", "#f0dcb4"] : ["#f7fdff", "#5fa3c4", "#d6f2fb"];
  const w = x1 - x0,
    h = y1 - y0,
    q = rng(x0 * 5.3 + y0 * 7 + 2),
    g = new GFX.Group(),
    body = new GFX.Group();
  g.position.set((x0 + x1) / 2, (y0 + y1) / 2, z);
  const W = w / 2 - 0.02,
    H = h / 2 - 0.02,
    F = depth / 2;
  // the back of the block, folded in long pale faces, so that what is frozen in it stands before a light ground
  const deep = new Snip();
  const cols = warm ? ["#dcbf8e", "#e9d0a4", "#cfae7a", "#f0dcb6"] : ["#9fd3e8", "#b4e0f0", "#8cc5de", "#c6ebf6"];
  for (let y = -H; y < H - 0.01; y += 1)
    for (let x = -W; x < W - 0.01; x += 1) {
      const xe = Math.min(W, x + 1),
        ye = Math.min(H, y + 1),
        mx = x + 0.25 + q() * 0.5,
        my = y + 0.25 + q() * 0.5,
        zb = F - 0.75;
      const c = [[x, y], [xe, y], [xe, ye], [x, ye]]; // prettier-ignore
      for (let i = 0; i < 4; i++)
        deep.face([...c[i], zb], [...c[(i + 1) % 4], zb], [mx, my, zb + 0.16], cols[(i + Math.floor(q() * 3)) % 4]);
    }
  body.add(deep.mesh());
  const clear = new GFX.Mesh(new GFX.BoxGeometry(W * 2, H * 2, depth), mat);
  clear.castShadow = clear.receiveShadow = true;
  body.add(clear);
  // frost, bright faces and cracks lie on its front
  const s = new Snip(),
    f = F + 0.012;
  for (let k = 0; k < Math.max(1, Math.round((w * h) / 2.6)); k++) {
    const x = -W + q() * Math.max(0.1, 2 * W - 0.7),
      y = -H + 0.3 + q() * Math.max(0.1, 2 * H - 0.8),
      l = 0.35 + q() * 0.4;
    s.flat([[x, y], [x + 0.09, y], [x + l, y + l], [x + l - 0.09, y + l]].map(([a, b]) => [Math.min(W, a), Math.min(H, b)]), pale, f, 0, 0.4); // prettier-ignore
    s.flat([[x + 0.16, y], [x + 0.19, y], [x + l + 0.1, y + l], [x + l + 0.07, y + l]].map(([a, b]) => [Math.min(W, a), Math.min(H, b)]), pale, f, 0, 0.4); // prettier-ignore
  }
  const rim = (ax, ay, bx, by, nx, ny) => {
    // (a ragged band of frost along one edge, its teeth turned inward)
    const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) * 1.8));
    for (let i = 0; i < n; i++) {
      const d = 0.07 + q() * q() * 0.3,
        at = (k, o) => [ax + ((bx - ax) * k) / n + nx * o, ay + ((by - ay) * k) / n + ny * o];
      s.flat([at(i, 0), at(i + 1, 0), at(i + 1, 0.03), at(i + 0.6 + q() * 0.2, 0.05), at(i + 0.25 + q() * 0.3, d), at(i, 0.03)], pale, f + 0.002, 0, 0.3); // prettier-ignore
    }
  };
  rim(-W, H, W, H, 0, -1);
  rim(-W, -H, W, -H, 0, 1);
  rim(-W, -H, -W, H, 1, 0);
  rim(W, -H, W, H, -1, 0);
  for (let k = 0; k < Math.max(1, (w * h) / 4); k++) {
    let x = (q() * 2 - 1) * W * 0.7,
      y = H - 0.1 - q() * H;
    for (let i = 0; i < 4; i++) {
      const nx = clamp(x + (q() - 0.5) * 0.5, -W, W),
        ny = Math.max(-H, y - 0.12 - q() * 0.25);
      s.strip(x, y, nx, ny, 0.035 - i * 0.007, crack, f + 0.004, 0.028 - i * 0.007);
      x = nx;
      y = ny;
    }
  }
  if (open)
    for (let x = -W + 0.12; x < W - 0.05; x += 0.16 + q() * 0.16)
      s.flat([[x - 0.06, -H], [x + 0.06, -H], [x, -H - 0.12 - q() * 0.34]], tooth, F - 0.1 - q() * 0.5, q() - 0.5); // prettier-ignore
  body.add(s.mesh());
  body.userData.hinged = true;
  g.add(body);
  // what is frozen in it, one thing to every two cells or so
  const held = [],
    long = h >= w,
    n = Math.max(1, Math.round(Math.max(w, h) / 1.7));
  const from = Math.floor(q() * 5);
  for (let i = 0; i < n; i++) {
    const kinds = w > 1 && h > 1 ? LARGE : SMALL,
      t = new Snip();
    FROZEN[kinds[(from + i) % kinds.length]](t, q);
    for (let b = 0; b < 4; b++)
      t.dot(0.3 + q() * 0.12, -0.2 + b * 0.13 + q() * 0.05, 0.02 + q() * 0.02, "#f4fdff", 0.02);
    const m = t.mesh(),
      k = ((i + 0.5) / n) * 2 - 1,
      size = w > 1 && h > 1 ? 1.35 : 0.9;
    const o = new GFX.Group();
    o.add(m);
    o.position.set(long ? (q() - 0.5) * (w - 1) * 0.8 : k * W, long ? k * H : (q() - 0.5) * (h - 1) * 0.8, F - 0.42);
    o.rotation.z = (q() - 0.5) * 1.3;
    o.scale.setScalar(size);
    o.userData.hinged = true;
    g.add(o);
    held.push({ o, size, x: o.position.x, y: o.position.y, a: o.rotation.z, vx: (q() - 0.5) * 3, w: (q() - 0.5) * 8 });
  }
  let k = 0;
  const update = (gone, dt) => {
    if (!gone && !k) return;
    k = gone ? Math.min(1.2, k + dt) : 0;
    body.visible = !gone;
    g.visible = k < 1.2;
    for (const p of held) {
      p.o.position.set(p.x + p.vx * k, Math.max(-H + 0.2, p.y + 2.2 * k - 11 * k * k), F - 0.42 + k * 0.5);
      p.o.rotation.z = p.a + p.w * Math.min(k, 0.7);
      p.o.scale.setScalar(p.size * Math.min(1, (1.2 - k) * 3));
    }
  };
  return { g, update };
}

// ---------- bamboo ----------
/** A wall of bamboo one cell wide from y0 to y1, its canes lashed together with straw rope. */
export function bambooWall({ x, y0, y1, z, back = z - 1, snow, foot = y0, sides = [true, true] }) {
  const free = foot < y0;
  const q = rng(x * 2.9 + y0 * 13 + 1),
    s = new Snip(),
    greens = snow ? ["#8fa86a", "#a3ba7c", "#7d9860"] : ["#7fa048", "#93b35a", "#6d9142"];
  for (let i = 0; i < 4; i++) {
    const cx = x + 0.13 + i * 0.247,
      w = 0.115 + q() * 0.012,
      top = y1 + 0.18 + (i === 1 || i === 2 ? 0.35 : 0) + q() * 0.4,
      zi = z + 0.02 + (i % 2) * 0.012,
      c = greens[(i + Math.floor(q() * 2)) % 3];
    let y = y0 - (free ? 0.12 + q() * 0.2 : 0);
    let len = 0.9 + q() * 0.5;
    while (y < top - 0.01) {
      const ye = top - y - len < 0.35 ? top : y + len,
        k = shade(c, 0.95 + q() * 0.1);
      // a cane is round: its left side in the light, a bright line along it, its right side in the shade
      s.flat([[cx - w, y], [cx - w * 0.2, y], [cx - w * 0.2, ye], [cx - w, ye]], k, zi, -0.5); // prettier-ignore
      s.flat([[cx - w * 0.2, y], [cx + w * 0.45, y], [cx + w * 0.45, ye], [cx - w * 0.2, ye]], k, zi, 0.1); // prettier-ignore
      s.flat([[cx + w * 0.45, y], [cx + w, y], [cx + w, ye], [cx + w * 0.45, ye]], shade(k, 0.8), zi, 0.5); // prettier-ignore
      s.strip(cx - w * 0.5, y + 0.12, cx - w * 0.5, ye - 0.1, 0.022, shade(c, 1.35), zi + 0.003);
      if (ye < top) {
        // the joint: a pale ring over a dark one
        s.strip(cx - w * 1.12, ye - 0.03, cx + w * 1.12, ye - 0.03, 0.035, shade(c, 0.55), zi + 0.004);
        s.strip(cx - w * 1.15, ye + 0.012, cx + w * 1.15, ye + 0.012, 0.045, "#dfe3b4", zi + 0.005);
        if (q() < 0.3) {
          const d = i < 2 ? -1 : 1;
          s.strip(cx + d * w, ye, cx + d * (w + 0.14), ye + 0.2, 0.025, shade(c, 0.7), zi + 0.006, 0.015);
          for (let k2 = 0; k2 < 3; k2++)
            s.leaf(cx + d * (w + 0.13), ye + 0.19, 0.26 + q() * 0.14, d > 0 ? 0.5 - k2 * 0.7 : Math.PI - 0.5 + k2 * 0.7, greens[k2 % 3], zi + 0.008, 0.13); // prettier-ignore
        }
      }
      y = ye;
      len = 0.9 + q() * 0.6;
    }
    // cut off slantwise, so its hollow shows
    s.flat(ellipsePts(cx, top, w, 0.06, 10, 0.25), "#e6e2b2", zi + 0.006);
    s.flat(ellipsePts(cx, top + 0.004, w * 0.62, 0.034, 8, 0.25), "#5d6636", zi + 0.008);
  }
  // the canes along its sides, where they can be seen
  for (const f of [0, 1]) {
    if (!sides[f]) continue;
    const n = Math.max(2, Math.round((z - back) / 0.27)),
      d = (z - back) / n,
      px = x + (f ? 1.03 : -0.03);
    const band = (za, zb, ya, yb, c, out = 0) => {
      const X = px + (f ? out : -out),
        [p, q2] = f ? [zb, za] : [za, zb]; // (its face is turned away from the wall)
      s.face([X, ya, p], [X, ya, q2], [X, yb, q2], c);
      s.face([X, ya, p], [X, yb, q2], [X, yb, p], c);
    };
    for (let i = 0; i < n; i++) {
      const za = back + i * d,
        c = shade(greens[(i + f) % 3], 0.9),
        top = y1 + 0.1 + ((i * 7) % 3) * 0.12;
      band(za, za + d * 0.28, y0, top, shade(c, 0.66));
      band(za + d * 0.28, za + d, y0, top, c);
      for (let y = y0 + 0.5 + ((i * 5) % 4) * 0.27; y < top - 0.2; y += 1.25)
        band(za, za + d, y, y + 0.05, "#dfe3b4", 0.006);
    }
    for (let ty = y0 + 0.75; ty < y1 - 0.2; ty += 2.2) band(back, z, ty - 0.05, ty + 0.2, "#c9a265", 0.012);
  }
  // its stems: they come up out of the ground behind the path, and out over the top in leaf
  if (free)
    for (let i = 0; i < 5; i++) {
      const cx = x + 0.02 + i * 0.24 + q() * 0.05,
        bend = (q() - 0.5) * 0.3,
        zi = -1.25 + (i % 3) * 0.12,
        c = shade(greens[i % 3], 0.84 + (i % 3) * 0.06),
        w = 0.12 + q() * 0.02,
        top = y0 + 0.9;
      for (let y = foot; y < top;) {
        const ye = Math.min(top, y + 0.7 + q() * 0.35),
          at = (v) => cx + bend * (1 - (v - foot) / (top - foot));
        s.strip(at(y), y, at(ye), ye, w * 1.7, c, zi);
        s.strip(at(y) - w * 0.4, y, at(ye) - w * 0.4, ye, 0.03, shade(c, 1.3), zi + 0.002);
        s.strip(at(ye) - w, ye, at(ye) + w, ye, 0.045, "#d5dba6", zi + 0.003);
        if (q() < 0.35) {
          const d = q() < 0.5 ? -1 : 1;
          for (let k = 0; k < 3; k++)
            s.leaf(at(ye) + d * w, ye, 0.34 + q() * 0.16, d > 0 ? 0.6 - k * 0.6 : Math.PI - 0.6 + k * 0.6, greens[k % 3], zi + 0.006, 0.13); // prettier-ignore
        }
        y = ye;
      }
    }
  for (let i = 0; i < 9; i++) {
    const d = i % 2 ? 1 : -1,
      a = 0.15 + q() * 0.9;
    s.leaf(x + 0.5 + d * (0.2 + q() * 0.3), y1 + 0.1 + q() * 0.5, 0.4 + q() * 0.25, d > 0 ? a - 0.5 : Math.PI + 0.5 - a, greens[i % 3], z + 0.03, 0.13); // prettier-ignore
  }
  const zr = z + 0.05;
  for (let ty = y0 + 0.75, k = 0; ty < y1 - 0.2; ty += 2.2, k++) {
    // the lashing: three turns of rope, a cross over the middle and a knot with two loose ends
    for (let j = 0; j < 3; j++) {
      const yy = ty + j * 0.075;
      s.strip(x - 0.04, yy - 0.012, x + 1.04, yy + 0.012, 0.07, j % 2 ? "#d7b679" : "#c9a265", zr);
      for (let u = 0; u < 9; u++)
        s.strip(x + u * 0.12, yy - 0.03, x + 0.05 + u * 0.12, yy + 0.034, 0.016, "#94703d", zr + 0.002);
    }
    const kx = x + (k % 2 ? 0.63 : 0.38);
    for (const d of [-1, 1]) {
      s.strip(kx - d * 0.1, ty - 0.07, kx + d * 0.1, ty + 0.22, 0.05, "#b98f52", zr + 0.004);
      s.strip(kx, ty + 0.05, kx + d * 0.11, ty - 0.26 - q() * 0.1, 0.045, "#c9a265", zr + 0.005, 0.03);
    }
    s.dot(kx, ty + 0.07, 0.07, "#dcbd83", zr + 0.008, 0.06, 7);
  }
  return s.mesh();
}

// ---------- the warden's gate ----------
/**
 * The seal on a warden's curtain: a long paper charm painted with a watching eye, held by a straw rope. Its eye follows
 * Kit; when the warden falls it rips across and its two halves flutter down.
 */
export function wardenSeal({ snow, x, y }) {
  const g = new GFX.Group(),
    q = rng(x * 1.7 + 3),
    ink = snow ? "#22355a" : "#2c1d47",
    hue = snow ? "#36507c" : "#5b3a9c",
    W = 0.44;
  const rip = torn(-W, 0.28, W, -0.12, 8, 0.07, q);
  const make = (up) => {
    const o = new GFX.Group(),
      s = new Snip();
    const end = up ? [[W * 0.97, 1.15], [-W * 0.97, 1.15]] : [[W * 0.94, -1.25], [0, -1.4], [-W * 0.94, -1.25]]; // prettier-ignore
    const shape = (d) => [...rip.map(([a, b]) => [a * (1 + d), b]), ...end.map(([a, b]) => [a * (1 + d), b + Math.sign(b) * d])]; // prettier-ignore
    s.cut(shape(0.07), "#d9c596", 0);
    s.cut(shape(0), "#f6ead0", 0.012);
    if (up) {
      // two brush strokes for a brow, and the upper half of the eye
      s.flat([[-0.3, 0.86], [0.02, 0.98], [0.32, 0.88], [0.04, 0.9]], ink, 0.02); // prettier-ignore
      s.flat([[-0.2, 0.7], [0.03, 0.77], [0.24, 0.69], [0.03, 0.715]], ink, 0.02); // prettier-ignore
    } else {
      // the strokes under it, and the red stamp
      s.flat([[-0.05, -0.3], [0.05, -0.27], [0.03, -0.86], [-0.015, -0.98]], ink, 0.02); // prettier-ignore
      for (const [a, b, l] of [[-0.24, -0.45, 0.44], [-0.18, -0.64, 0.36]]) // prettier-ignore
        s.flat([[a, b], [a + l, b + 0.05], [a + l + 0.03, b + 0.01], [a, b - 0.05]], ink, 0.022); // prettier-ignore
      s.flat([[0.12, -1.12], [0.34, -1.11], [0.33, -0.89], [0.11, -0.9]], SHU, 0.02); // prettier-ignore
      s.strip(0.17, -1.06, 0.17, -0.95, 0.025, "#f6ead0", 0.024);
      s.strip(0.17, -1.0, 0.29, -1.0, 0.025, "#f6ead0", 0.024);
      s.strip(0.28, -1.06, 0.28, -0.95, 0.025, "#f6ead0", 0.024);
    }
    o.add(s.mesh());
    o.userData.hinged = true;
    g.add(o);
    return o;
  };
  const upper = make(true),
    lower = make(false);
  // the eye hangs on the upper half: a brushed almond, and a pupil that turns
  const e = new Snip();
  e.flat([[-0.3, 0.42], [-0.1, 0.58], [0.12, 0.58], [0.31, 0.44], [0.1, 0.3], [-0.12, 0.29]], ink, 0.024); // prettier-ignore
  e.flat([[-0.23, 0.42], [-0.08, 0.53], [0.1, 0.53], [0.24, 0.435], [0.08, 0.35], [-0.1, 0.34]], "#fffaf0", 0.028); // prettier-ignore
  upper.add(e.mesh());
  const pupil = new GFX.Group(),
    p = new Snip();
  p.dot(0, 0, 0.085, hue, 0.032, 0.09, 12);
  p.dot(0, 0, 0.045, SUMI, 0.036, 0.065, 8);
  p.dot(0.03, 0.035, 0.016, "#ffffff", 0.04, 0.016, 6);
  pupil.add(p.mesh());
  pupil.userData.hinged = true;
  upper.add(pupil);
  // the straw rope it hangs from, with red tassels
  const rope = new GFX.Group(),
    r = new Snip();
  for (let i = 0; i < 12; i++) {
    const at = (k) => [-0.95 + (k / 12) * 1.9, 1.12 - Math.sin((k / 12) * Math.PI) * 0.1],
      [ax, ay] = at(i),
      [bx, by] = at(i + 1);
    r.strip(ax, ay, bx, by, 0.12, i % 2 ? "#d7b679" : "#c49b5a", 0.03);
    r.strip(ax, ay + 0.05, bx, by - 0.05, 0.02, "#8d6a38", 0.034);
  }
  for (const k of [-1, 1]) {
    r.dot(k * 0.62, 1.02, 0.08, SHU, 0.04, 0.08, 8);
    r.flat([[k * 0.62 - 0.05, 0.98], [k * 0.62 + 0.05, 0.98], [k * 0.62 + 0.1, 0.6], [k * 0.62 - 0.1, 0.6]], SHU, 0.036); // prettier-ignore
    r.strip(k * 0.62 - 0.07, 0.86, k * 0.62 + 0.07, 0.86, 0.03, SHU_D, 0.04);
  }
  rope.add(r.mesh());
  rope.userData.hinged = true;
  g.add(rope);
  let k = 0;
  /** `open`: the warden has fallen. (hx, hy): where Kit is. */
  const update = (open, t, dt, hx, hy) => {
    k = open ? Math.min(1, k + dt * 0.75) : 0;
    g.visible = k < 1;
    const dx = hx - x,
      dy = hy - y,
      l = Math.hypot(dx, dy) || 1,
      hush = Math.sin(t * 0.9) > 0.985 ? 0.15 : 1; // (it blinks)
    pupil.position.set((dx / l) * 0.1, 0.435 + (dy / l) * 0.05, 0);
    pupil.scale.y = hush;
    const sway = Math.sin(t * 1.1) * 0.03,
      tear = Math.min(1, k * 4),
      fall = Math.max(0, k - 0.18);
    upper.rotation.z = sway + tear * 0.16 + fall * 1.5;
    upper.position.set(-fall * 1.1 + Math.sin(fall * 14) * 0.18, -fall * fall * 6 + tear * 0.06, tear * 0.1);
    lower.rotation.z = sway - tear * 0.22 - fall * 2.4;
    lower.position.set(
      fall * 1.5 + Math.sin(fall * 11 + 1) * 0.25 * tear,
      -fall * fall * 7.5 - tear * 0.1,
      tear * 0.15,
    );
    for (const o of [upper, lower]) o.scale.setScalar(clamp((1 - k) * 3.5, 0.01, 1));
    rope.rotation.z = -fall * 1.2;
    rope.position.y = -fall * fall * 9;
    rope.scale.setScalar(clamp((1 - k) * 3, 0.01, 1));
  };
  return { g, update };
}

/** Light runs and drips on a strip of the curtain's ink, `h` high and `w` wide each side of its middle. */
export function wetInk(w, h, color, q) {
  const s = new Snip();
  s.strip(-w * 0.55, h * 0.98, -w * 0.5, h * 0.3 + q() * h * 0.2, w * 0.16, shade(color, 1.9), 0.002, w * 0.06);
  for (let y = 0.6 + q(); y < h; y += 1.4 + q() * 1.6) {
    const x = (q() - 0.4) * w;
    s.strip(x, y, x + (q() - 0.5) * 0.04, y - 0.35 - q() * 0.5, 0.03, shade(color, 2.3), 0.003, 0.015);
    s.dot(x, y - 0.75, 0.035, shade(color, 2.3), 0.003, 0.055, 8);
  }
  return s.mesh();
}
