// What Kit stirs up on its way: heaps of fallen petals, leaves or fresh snow that burst when somebody runs through them (Kit,
// or whoever it is fighting), and wild animals that sit about on the open ground, prick up their ears and are off before Kit
// gets there: frogs on the pond, hares on the ridge, who dive into the snow and look out again a little further on.
// Picture and sound only.
import { floorOf } from "./house.js";
import * as GFX from "../engine/index.js";
import { buildBeast } from "./beasts.js";
import { nearGame } from "./games.js";
import { clamp, damp } from "./origami.js";
import { rng } from "./paper.js";
import { Snip, shade } from "./snip.js";
import { unfoldAt } from "./unfold.js";

const HEAPS = 0.5, // how many of the open places have a heap
  WILD = 3; // animals at most on one page
const FLIES = { speed: 4.2, up: 2.2, grav: 2.4, drag: 2.2, flutter: 2, life: 2.2, dir: Math.PI / 2, spread: 2.2 };
const PUFFS = { speed: 3.6, up: 1.8, grav: 7, drag: 1.4, flutter: 0.4, life: 0.9, dir: Math.PI / 2, spread: 2.2 };

/** A heap of loose pieces, `w` to either side: leaves piled up like tiles on a roof, or three soft folds of snow. */
function buildHeap(colors, seed, snow) {
  const s = new Snip(),
    q = rng(seed),
    w = 0.8 + q() * 0.35,
    h = snow ? 0.62 : 0.42;
  if (snow)
    for (const [x, k, z] of [
      [-0.38 * w, 0.72, 0],
      [0.42 * w, 0.62, 0.05],
      [0.02, 1, 0.12],
    ]) {
      const ridge = (sink) => {
        const pts = [];
        for (let i = 0; i <= 10; i++) {
          const u = i / 10;
          pts.push([x + (1 - 2 * u) * w * 0.62 * k, Math.sin(u * Math.PI) ** 0.75 * h * k * sink]);
        }
        return pts;
      };
      // (the side in shadow, the light on its top, and a blue fold where it slid)
      s.flat(ridge(1), shade("#dfe9f8", 0.9 + z), z);
      const top = ridge(1),
        low = ridge(0.58 + q() * 0.1);
      for (let i = 1; i < 10; i++) s.flat([top[i], top[i + 1] || top[i], low[i + 1] || low[i], low[i]], "#ffffff", z + 0.012, -0.2, 0.9); // prettier-ignore
      s.strip(x - 0.2 * w * k, h * k * 0.3, x + 0.16 * w * k, h * k * 0.2, 0.035, "#b9cbe6", z + 0.014, 0.008);
    }
  else
    for (let i = 0; i < 90; i++) {
      const u = (q() + q() - 1) * 1.05,
        top = h * (1 - Math.abs(u) ** 1.7),
        y = 0.02 + Math.max(0, top) * q(),
        l = 0.17 + q() * 0.09,
        c = shade(colors[i % colors.length], 0.72 + (y / h) * 0.3 + q() * 0.12);
      s.leaf(u * w, y, l, q() * Math.PI * 2, c, 0.08 + (1 - y / h) * 0.26 + q() * 0.05, 0.4);
    }
  const g = new GFX.Group();
  g.add(s.mesh());
  return { g, w };
}

/**
 * `colors` are what falls on this page; `rustle(x, k)` and `bolt(x)` make the sounds. The places come from the level's
 * perches: stretches of open ground with nothing on them.
 */
export function createStirrings(root, level, G, { colors, snow, fx, indoors, rustle, bolt, dive }) {
  const open = level.perches.filter((p) => p.ground),
    q = rng(G.L.w + open.length);
  const heaps = [],
    wild = [];
  // (a monk keeps its temple floor swept)
  const swept = G.foes.filter((e) => e.first === "monk").map((e) => ({ y: e.home.y, ...floorOf(e) }));
  const duels = (x) => G.rings.some((r) => x > r.x0 - 2 && x < r.x1 + 2);
  for (const p of open) {
    const x = p.x + 2.4 + q() * 2.6;
    const clear =
      x < p.x1 - 1 &&
      !indoors(x, p.y - 0.15) &&
      !swept.some((f) => Math.abs(f.y - p.y) < 1 && x > f.lo - 1.5 && x < f.hi + 1.5) &&
      ![
        G.finish,
        G.page,
        ...G.marks,
        ...G.signs,
        ...G.springs,
        ...G.lanterns,
        ...(G.bells || []),
        ...(G.shrines || []),
      ].some((o) => o && Math.abs(o.x - x) < 2.2 && Math.abs(o.y - p.y) < 3);
    if (!clear || nearGame(G, x, p.y - 0.15)) continue;
    if (q() < HEAPS) {
      const h = buildHeap(colors, x, snow);
      h.g.position.set(x, p.y - 0.09, 0.45 + q() * 0.25);
      root.add(h.g);
      heaps.push({ ...h, x, y: p.y - 0.15, k: 1, v: 0, left: 1 });
    } else if (wild.length < WILD && q() < 0.6 && !duels(x)) {
      const b = buildBeast(snow ? "hare" : "frog");
      b.g.scale.setScalar(b.size * 0.72);
      b.g.position.set(x, p.y, -0.7);
      root.add(b.g);
      wild.push({ b, x, y: p.y - 0.15, home: x, lo: p.x0, hi: p.x1, mode: "sit", t: 0, hop: 0, vy: 0, face: q() < 0.5 ? -1 : 1, turn: 0, sq: 0, sv: 0, look: 2 }); // prettier-ignore
    }
  }

  function burst(h, dir, k) {
    h.left = Math.max(0.16, h.left - 0.5 * k - 0.2);
    h.v -= 7;
    fx.scraps(h.x, h.y + 0.25, {
      ...(snow ? PUFFS : FLIES),
      n: Math.round(12 + 16 * k),
      colors,
      size: snow ? 0.13 : 0.19,
      dir: Math.PI / 2 - dir * 0.5,
      z: 0.6,
    });
    rustle(h.x, k);
  }
  function through(h, o, dt) {
    const near = Math.abs(o.x - h.x) < h.w && Math.abs(o.y - h.y) < 0.7;
    if (near && Math.abs(o.vx || 0) > 3 && h.left > 0.2 && !h.touch) {
      h.touch = 0.35;
      burst(h, Math.sign(o.vx), clamp(Math.abs(o.vx) / 12, 0.4, 1));
    }
    return dt;
  }

  const DOWN = -0.75; // (a hare under the snow)
  function animal(a, dt, t) {
    const h = G.hero,
      { b } = a,
      dx = a.x - h.x,
      live = G.state === "play";
    a.t += dt;
    let near = live && Math.abs(h.y - a.y) < 3.5 ? Math.abs(dx) : 99;
    for (const f of G.foes) if (!f.dead && Math.abs(f.y - a.y) < 2) near = Math.min(near, Math.abs(f.x - a.x) + 1);
    // (whoever creeps up gets closer than whoever comes running)
    const shy = 2.4 + Math.min(2.6, Math.abs(h.vx) * 0.26);
    let ears = 0,
      sunk = 0;
    if (a.mode === "sit") {
      if (near < shy + 2) {
        a.face = dx > 0 ? -1 : 1;
        ears = -0.12;
      } else if ((a.look -= dt) < 0) {
        a.look = 1.4 + Math.random() * 3;
        a.face = Math.random() < 0.5 ? -a.face : a.face;
      }
      if (near < shy) {
        a.mode = "go";
        a.t = 0;
        a.n = 0;
        a.face = dx > 0 ? 1 : -1;
        a.sv += 3;
        bolt(a.x);
      }
    } else if (a.mode === "go") {
      // three long bounds, each a little further back into the picture
      if (a.hop <= 0) {
        if (a.n++ >= (snow ? 3 : 4)) {
          a.mode = snow ? "down" : "gone";
          a.t = 0;
          if (snow) dive(a.x, a.y + 0.2);
        } else {
          a.vy = 5.6;
          a.hop = 0.001;
          a.sv += 2.5;
        }
      }
      if (a.mode === "go") {
        const x = a.x + a.face * 6.4 * dt;
        if (x > a.lo && x < a.hi) a.x = x;
        else a.n = 9; // (nowhere left to go: under with it)
        b.g.position.z = damp(b.g.position.z, -1.5, 1.6, dt);
      }
      ears = 0.75;
    } else if (a.mode === "down") {
      // (first the ears come up out of the snow, then the eyes)
      sunk = a.t < 1.4 ? 1 : near < 4 ? 1 : 0.42;
      if (a.t > 1.4 && near >= 4) a.face = dx > 0 ? -1 : 1;
      if (a.t > 7 && near > 9) a.mode = "sit";
    } else {
      sunk = 1.6;
    }
    if (a.hop > 0) {
      a.hop += a.vy * dt;
      a.vy -= 21 * dt;
      if (a.hop <= 0) {
        a.hop = a.vy = 0;
        a.sv -= 4;
      }
    }
    a.sv += (-a.sq * 320 - a.sv * 15) * dt;
    a.sq = clamp(a.sq + a.sv * dt, -0.3, 0.3);
    a.sunk = damp(a.sunk || 0, sunk, sunk > (a.sunk || 0) ? 14 : 5, dt);
    a.turn = damp(a.turn, a.face > 0 ? 0 : Math.PI, 16, dt);
    const c = Math.cos(a.turn),
      s = b.size * 0.72;
    b.g.visible = a.mode !== "gone" || a.sunk < 1.5;
    if (a.mode === "gone") {
      // the frog is off into the reeds behind the page
      if (Math.abs(a.x - G.hero.x) > 22) {
        Object.assign(a, { mode: "sit", x: a.home, sunk: 0 });
        b.g.position.z = -0.7;
      }
      b.g.visible = false;
    }
    if (a.mode === "sit") b.g.position.z = damp(b.g.position.z, -0.7, 3, dt);
    b.g.position.x = a.x;
    b.g.position.y = a.y + 0.12 + a.hop + a.sunk * DOWN;
    b.g.rotation.z = a.mode === "go" ? clamp(a.vy * 0.05, -0.3, 0.32) * a.face : damp(b.g.rotation.z, 0, 14, dt);
    b.g.scale.set(
      s * (Math.sign(c) || 1) * Math.max(0.06, Math.abs(c)) * (1 - a.sq * 0.5),
      s * (1 + a.sq + Math.sin(t * 3 + a.home) * 0.015),
      s,
    );
    if (b.ears) b.ears.rotation.z = damp(b.ears.rotation.z, ears + Math.sin(t * 1.3 + a.home) * 0.05, 12, dt);
    if (b.sac) b.mouth.scale.setScalar(a.mode === "sit" ? 0.5 + 0.6 * Math.max(0, Math.sin(t * 1.9 + a.home)) ** 6 : 0.4); // prettier-ignore
    b.eyes.scale.y = (t + a.home) % 3.7 < 0.12 ? 0.12 : 1;
  }

  function update(dt, t, view, halfW) {
    for (const h of heaps) {
      h.g.visible = Math.abs(h.x - view.x) < halfW + 2 && unfoldAt(h.x) > 0.9;
      if (!h.g.visible) continue;
      h.touch = Math.max(0, (h.touch || 0) - dt) || 0;
      if (G.state === "play") {
        through(h, G.hero, dt);
        for (const f of G.foes) if (!f.dead) through(h, f, dt);
      }
      h.v += ((h.left - h.k) * 260 - h.v * 17) * dt;
      h.k = clamp(h.k + h.v * dt, 0.05, 1.3);
      h.g.scale.set(1 + (1 - h.k) * 0.35, h.k, 1);
    }
    for (const a of wild) {
      const inView = Math.abs(a.x - view.x) < halfW + 3 && unfoldAt(a.x) > 0.9;
      if (inView) animal(a, dt, t);
      else {
        a.b.g.visible = false;
        if (a.mode === "gone" && Math.abs(a.home - view.x) > halfW + 6) Object.assign(a, { mode: "sit", x: a.home, sunk: 0 }); // prettier-ignore
      }
    }
  }
  /** Kit's blow sweeps x0..x1 at height y. */
  function strike(x0, x1, y) {
    for (const h of heaps)
      if (h.left > 0.2 && !h.touch && h.x > x0 - 0.5 && h.x < x1 + 0.5 && y > h.y - 0.4 && y < h.y + 1.3) {
        h.touch = 0.35;
        burst(h, Math.sign(h.x - G.hero.x) || 1, 1);
      }
  }
  return { update, strike, heaps, wild };
}
