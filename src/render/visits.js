// The place comes to a Kit who has been left alone. The longer it rests, the more of the page gathers round it: petals and
// leaves come to lie on its back, a small animal sits down beside it, birds perch on its head (birds.js), fireflies draw its
// dream (life.js), sky lanterns go up over the festival. And under a snowy pine, or a tree in autumn, something may come
// down on its nose. All of it is off again the moment Kit gets up. Picture and sound only; nothing comes near a fight.
import * as GFX from "../engine/index.js";
import { isSolid } from "../game/world.js";
import { buildBeast } from "./beasts.js";
import { REST } from "./idle.js";
import { clamp, creatureMat, damp, part } from "./origami.js";
import { ellipsePts, glowTexture } from "./paper.js";

/** Who and what comes on which page. `friend`: the animal; `drop`: what the trees let fall. */
export const VISITS = {
  "1-1": { birds: 2, drift: true },
  "1-2": { dream: true },
  "1-3": { friend: "frog", drift: true },
  "1-4": { friend: "frog", drift: true },
  "1-5": { friend: "squirrel", drift: true, birds: 1, drop: "nut" },
  "1-6": { friend: "cat", drift: true, lanterns: true },
  "2-1": { friend: "hare", birds: 2, drop: "snow" },
  "2-2": { birds: 2, drop: "snow" },
  "2-3": { friend: "mouse", birds: 1, drop: "snow" },
  "2-4": { friend: "mouse", drop: "snow" },
  "2-5": { friend: "mouse" },
  "2-6": { friend: "hare", drop: "snow" },
};
/** Seconds of rest after which each of them comes. */
export const WHEN = { drift: REST.sit + 1, friend: 11, lanterns: 12, birds: 14.5, dream: REST.doze + 1.5, drop: REST.doze + 4 }; // prettier-ignore

const AGAIN = 75, // seconds until a tree has something to let fall again
  UNDER = 1.6, // how far from its trunk its boughs reach
  WARN = 1.1, // the bough creaks and trickles
  BURIED = 1.15, // how long Kit lies under the snow before it is out again
  PIECES = 7,
  LANTERNS = 4;
// how each animal gets about: length and height of a bound, its time, the wait after it, and how big it is here
const GAIT = {
  frog: { len: 0.85, up: 0.5, time: 0.36, wait: 0.42, size: 0.6 },
  hare: { len: 0.8, up: 0.34, time: 0.3, wait: 0.2, size: 0.72 },
  squirrel: { len: 0.42, up: 0.14, time: 0.13, wait: 0.02, size: 0.7, stops: 4 },
  mouse: { len: 0.3, up: 0.05, time: 0.09, wait: 0, size: 0.6, stops: 5 },
  cat: { len: 0.4, up: 0.06, time: 0.24, wait: 0, size: 0.8 },
};
// where the pieces come to lie on a Kit rolled up, from its middle towards its nose and up
const LIE = [[-0.2, 0.62], [0.12, 0.66], [-0.5, 0.42], [-0.04, 0.7], [0.75, 0.05], [-0.36, 0.56], [-0.95, 0.05]]; // prettier-ignore
const ease = (k) => k * k * (3 - 2 * k);

/** The top of the first solid ground under (x, y). */
function floorAt(L, x, y) {
  let cy = Math.floor(y);
  while (cy > 0 && !isSolid(L, Math.floor(x), cy - 1)) cy--;
  return cy;
}
/** Is the ground level and free from (x, y) as far as `to`? */
function clearWay(L, x, y, to) {
  const s = Math.sign(to - x) || 1,
    cy = Math.floor(y + 0.05);
  for (let cx = Math.floor(x); cx !== Math.floor(to) + s; cx += s)
    if (!isSolid(L, cx, cy - 1) || isSolid(L, cx, cy) || isSolid(L, cx, cy + 1)) return false;
  return true;
}

/**
 * `air`: what falls on this page; `calm()`: nobody is after Kit; `sound(name, x, data)`; `scraps` is fx.scraps;
 * `birds`, `life`: those who send the rest; `tellers`: who sits by the path; `wake()`: Kit starts up out of its sleep and shakes itself.
 */
export function createVisits(root, level, G, { air, calm, sound, scraps, birds, life, tellers, wake }) {
  const plan = VISITS[G.def?.id];
  if (!plan || G.def.arena) return null;
  const h = G.hero;
  let rest = 0,
    was = 0;

  // ---------- what comes to lie on Kit ----------
  let drift = null;
  const pieces = [];
  if (plan.drift) {
    const leaf = new GFX.Geometry();
    leaf.setAttribute("position", new GFX.Attribute([0, -0.62, 0, 0.36, 0, 0.14, 0, 0.6, 0, -0.36, 0, 0.14], 3));
    leaf.setIndex([0, 1, 2, 0, 2, 3]);
    leaf.computeNormals();
    drift = new GFX.InstancedMesh(leaf, new GFX.LitMaterial({ side: GFX.DOUBLE }), PIECES);
    for (let i = 0; i < PIECES; i++) {
      drift.setColorAt(i, new GFX.Color(air.colors[i % air.colors.length]));
      pieces.push({ o: new GFX.Object3D(), t: -1 });
    }
    drift.visible = false;
    root.add(drift);
  }
  function drifting(dt, open) {
    const n = open && rest > WHEN.drift ? 1 + Math.floor((rest - WHEN.drift) / 2.1) : 0;
    let any = false;
    pieces.forEach((p, i) => {
      const [dx, y] = LIE[i],
        x = h.x + dx * h.face,
        size = Math.max(0.15, air.size * 1.7);
      if (p.t < 0 && i < n) p.t = 0;
      if (p.t >= 0 && rest < REST.sit) {
        // (it got up: they slide off)
        if (p.t >= 1)
          scraps(p.o.position.x, p.o.position.y, { n: 1, colors: [air.colors[i % air.colors.length]], speed: 1.6, up: 1.4, size, life: 1.4, grav: 2.2, flutter: 1.8 }); // prettier-ignore
        p.t = -1;
      }
      if (p.t >= 0) {
        any = true;
        p.t = Math.min(1, p.t + dt / 1.9);
        const left = 1 - p.t,
          sway = Math.sin(left * 9 + i) * left;
        p.o.position.set(x + sway * 0.7 + left * 0.5, h.y + y + left * 2.1 - Math.abs(sway) * 0.12, 0.42 + i * 0.01);
        p.o.rotation.set(sway * 1.1, left * 3, 0.9 * i + sway * 1.4);
        // (each breath of the sleeper lifts them a little)
        if (p.t >= 1 && y > 0.1) p.o.position.y += Math.sin(clock * 1.5) * 0.008;
      }
      p.o.scale.setScalar(p.t < 0 ? 0 : size * Math.min(1, p.t * 6));
      p.o.updateWorldMatrix(false, true);
      drift.setMatrixAt(i, p.o.matrixWorld);
    });
    drift.visible = any;
  }

  // ---------- somebody small sits down beside it ----------
  const friend = plan.friend && { b: buildBeast(plan.friend), mode: "off", x: 0, y: 0, z: 0, k: 0, again: 0 };
  if (friend) {
    friend.b.g.visible = false;
    root.add(friend.b.g);
  }
  function invite() {
    const f = friend,
      g = GAIT[f.b.kind];
    // (not where one of its kind sits already, or where somebody is telling Kit something)
    if (tellers.some((o) => Math.abs(o.x - h.x) < (o.b.kind === f.b.kind ? 9 : 3.2) && Math.abs(o.y - h.y) < 3))
      return void (f.again = clock + 5);
    // from the side it looks to, if the way is free, else from behind
    for (const side of [h.face, -h.face]) {
      const from = h.x + side * 4.6;
      if (!clearWay(G.L, h.x, h.y, from + side * 0.5)) continue;
      if (G.signs.some((s) => Math.abs(s.x - (h.x + side)) < 1.2)) continue;
      Object.assign(f, { mode: "come", side, x: from, y: h.y, z: 0.35, face: -side, k: 0, hop: 0, wait: 0.5, steps: 0, goal: h.x + side * (side === h.face ? 1.02 : 1.12), t: 0, lie: 0, up: 0, fright: false, turn: side > 0 ? Math.PI : 0, look: 0 }); // prettier-ignore
      f.g = g;
      f.b.g.visible = true;
      return;
    }
    f.again = clock + 20;
  }
  function befriend(dt) {
    const f = friend;
    if (f.mode === "off") {
      if (rest > WHEN.friend && rest < REST.doze + 6 && clock > f.again && calm()) invite();
      return;
    }
    const { b, g } = f,
      asleep = rest > REST.doze + 1;
    f.t += dt;
    if (f.mode !== "go" && (rest < REST.sit || f.fright || !calm())) {
      Object.assign(f, { mode: "go", t: 0, wait: 0.12, hop: f.hop || 0, face: f.side });
      if (f.up > 0) f.face = h.vx < -0.1 ? 1 : h.vx > 0.1 ? -1 : f.side;
      sound("bolt", f.x, { snow: b.kind === "hare" });
    }
    const go = f.mode === "go";
    let lift = 0,
      lean = 0;
    // ---- getting about, a bound at a time ----
    if (f.hop > 0) {
      f.hop = Math.min(1, f.hop + (dt / g.time) * (go ? 1.35 : 1));
      f.x = f.from + (f.to - f.from) * f.hop;
      lift = Math.sin(f.hop * Math.PI) * g.up * (go ? 1.25 : 1);
      lean = Math.cos(f.hop * Math.PI) * Math.min(0.35, g.up);
      if (f.hop >= 1) {
        f.hop = 0;
        f.wait = go ? g.wait * 0.2 : g.wait;
        // (the quick ones stop, look, and go on)
        if (!go && g.stops && ++f.steps % g.stops === 0) f.wait = 0.45 + (f.steps % 3) * 0.2;
      }
    } else if ((f.wait -= dt) <= 0) {
      const left = go ? 9 : Math.abs(f.goal - f.x);
      if (left > 0.05) {
        const way = go ? f.face : Math.sign(f.goal - f.x);
        f.face = way;
        f.from = f.x;
        f.to = f.x + way * Math.min(left, g.len * (go ? 1.5 : 1));
        f.hop = 0.001;
      } else if (f.mode === "come") {
        Object.assign(f, { mode: "sit", t: 0, face: -f.side });
        sound("chatter", f.x, { who: b.kind, n: 1 });
      }
    }
    // the frog has found something better than the grass to sit on
    if (b.kind === "frog" && f.mode === "sit" && asleep && f.t > 3.5 && f.side === h.face) {
      if (!f.up) sound("bolt", f.x, {});
      const k = (f.up = Math.min(1, f.up + dt / 0.5));
      life.top(seat);
      f.x = f.goal + (seat.x - f.goal) * k;
      f.y = h.y + (seat.y - 0.05 - h.y) * k;
      f.z = 0.35 + (seat.z + 0.12 - 0.35) * k;
      lift = Math.sin(k * Math.PI) * 0.75;
      lean = k < 1 ? Math.cos(k * Math.PI) * 0.4 : 0;
      if (k >= 1) f.face = Math.sin(clock * 0.4) > -0.4 ? h.face : -h.face;
      life.taken = true;
    } else if (go && f.y > h.y + 0.02 && f.up > 0) {
      f.y = Math.max(floorAt(G.L, f.x, f.y + 0.3), f.y - dt * 3.2);
    }
    if (go) f.z = damp(f.z, -1.3, 1.8, dt);
    // ---- up out of the paper, and flat again when it is gone ----
    const out = go && f.t > 1.05;
    f.k = clamp(f.k + (out ? -dt / 0.3 : dt / 0.35), 0, 1);
    if (out && f.k <= 0) {
      Object.assign(f, { mode: "off", up: 0, again: clock + 8 });
      b.g.visible = false;
      return;
    }
    // ---- sitting: it looks at Kit, then does as Kit does ----
    f.lie = damp(f.lie, f.mode === "sit" && asleep && f.t > 2.5 && b.kind !== "frog" ? 1 : 0, 3, dt);
    f.turn = damp(f.turn, f.face > 0 ? 0 : Math.PI, 14, dt);
    const c = Math.cos(f.turn),
      s = b.size * g.size,
      grown = ease(f.k) * (1 + 0.25 * Math.sin(f.k * Math.PI)),
      breath = Math.sin(clock * (1.9 - f.lie * 0.4)) * 0.018,
      croak = b.sac && f.mode === "sit" && clock % 4.3 < 0.9 ? Math.abs(Math.sin((clock % 4.3) * 7)) : 0;
    if (b.sac && f.mode === "sit" && clock % 8.6 < dt) sound("chatter", f.x, { who: b.kind, n: 2 });
    b.g.position.set(f.x, f.y + 0.08 + lift, f.z);
    b.g.scale.set(s * (Math.abs(c) < 0.12 ? 0.12 : c) * (1 + f.lie * 0.08 - breath * 0.5), s * grown * (1 - f.lie * 0.2 + breath + lift * 0.12), s); // prettier-ignore
    b.g.rotation.z = lean * (c < 0 ? -1 : 1);
    b.head.rotation.z = damp(b.head.rotation.z, f.lie > 0.1 ? -0.42 * f.lie : f.wait > 0.1 && f.mode === "come" ? 0.18 * Math.sin(clock * 9) : 0.12 * Math.sin(clock * 0.9), 8, dt); // prettier-ignore
    b.eyes.scale.y = Math.max(0.12, 1 - f.lie * 0.9) * (clock % 3.7 < 0.12 ? 0.15 : 1);
    if (b.sac) b.mouth.scale.setScalar(0.35 + 0.75 * croak);
    if (b.tail) b.tail.rotation.z = Math.sin(clock * (go ? 16 : 1.7)) * (0.12 - f.lie * 0.07);
    if (b.ears) b.ears.rotation.z = go ? 0.7 : 0.5 * f.lie + (clock % 5.1 < 0.25 ? 0.25 : 0);
  }
  const seat = new GFX.Vector3();

  // ---------- birds on its head and its back ----------
  const seats = [
    { x: 0, y: 0, z: 0, guest: true, need: WHEN.birds },
    { x: 0, y: 0, z: 0, guest: true, need: WHEN.birds + 4.5 },
  ];
  function perching(open) {
    if (!birds || !plan.birds) return;
    life.top(seat);
    Object.assign(seats[0], { x: seat.x, y: seat.y - 0.03, z: seat.z + 0.08 });
    Object.assign(seats[1], { x: h.x - h.face * 0.32, y: h.y + 0.6, z: 0.3 });
    for (let i = 0; i < plan.birds; i++) {
      const s = seats[i];
      if (s.bird) {
        if (i === 0) life.taken = true;
        if (rest < REST.sit) birds.off(s.bird, h.x);
      } else if (open && rest > s.need && clock > (s.again || 0) && calm()) {
        s.again = clock + 16;
        if (i === 0) life.taken = true;
        birds.call(s);
      }
    }
  }

  // ---------- sky lanterns ----------
  const lanterns = [];
  if (plan.lanterns) {
    const mat = creatureMat({ emissive: "#ff9a4a" });
    mat.emissiveIntensity = 0.75;
    for (let i = 0; i < LANTERNS; i++) {
      const g = part(
        [
          { p: [[-0.2, 0], [0.2, 0], [0.29, 0.5], [0.16, 0.66], [-0.16, 0.66], [-0.29, 0.5]], c: "#f7c27a", d: 0.2 }, // prettier-ignore
          { p: [[0.02, 0], [0.2, 0], [0.29, 0.5], [0.16, 0.66], [0.06, 0.66]], c: "#e79a55", d: 0.21 }, // prettier-ignore
          { p: [[-0.21, 0], [0.21, 0], [0.21, 0.05], [-0.21, 0.05]], c: "#8d4a30", d: 0.23 }, // prettier-ignore
          { p: ellipsePts(-0.03, 0.33, 0.1, 0.1, 12), c: "#c8402f", d: 0.24 },
        ],
        mat,
        { cast: false },
      );
      const glow = new GFX.Sprite(new GFX.SpriteMaterial({ map: glowTexture(), color: "#ffb35c", transparent: true, opacity: 0, depthWrite: false, additive: true })); // prettier-ignore
      glow.scale.setScalar(2);
      glow.position.set(0, 0.3, 0.2);
      g.add(glow);
      g.visible = false;
      root.add(g);
      lanterns.push({ g, glow, t: -1, x: 0, y: 0, z: 0, ph: i * 1.7 });
    }
  }
  let nextLantern = 0,
    sent = 0;
  function rising(dt, open) {
    if (open && rest > WHEN.lanterns && clock > nextLantern && calm()) {
      const l = lanterns.find((q) => q.t < 0);
      if (l) {
        const side = [1, -1, 1, -1][sent % 4] * h.face;
        Object.assign(l, { t: 0, x: h.x + side * (2.1 + (sent % 3) * 1.5), y: h.y - 0.2, z: -1.5 - (sent % 3) * 0.6 });
        sent++;
      }
      nextLantern = clock + 3.2;
    }
    for (const l of lanterns) {
      if (l.t < 0) continue;
      l.t += dt;
      const k = l.t / 15;
      if (k >= 1) {
        l.t = -1;
        l.g.visible = false;
        continue;
      }
      l.g.visible = true;
      const show = Math.min(1, l.t / 0.8) * Math.min(1, (1 - k) * 5);
      l.g.position.set(l.x + Math.sin(l.t * 0.6 + l.ph) * 0.35 + l.t * 0.05, l.y + l.t * 0.42 + l.t * l.t * 0.022, l.z);
      l.g.rotation.z = Math.cos(l.t * 0.6 + l.ph) * 0.09;
      l.g.scale.setScalar(ease(show) * 0.95);
      l.glow.material.opacity = show * (0.5 + Math.sin(l.t * 7 + l.ph) * 0.05);
    }
  }

  // ---------- what the tree lets fall ----------
  const trees = plan.drop ? level.pops.filter((p) => p.kind === (plan.drop === "snow" ? "pine" : "tree")) : [];
  let load = null,
    heap = null;
  if (trees.length) {
    const mat = creatureMat(plan.drop === "snow" ? { emissive: "#4a566e" } : {});
    const lump = (w, tall, c, d, x = 0, y = 0) => ({ p: Array.from({ length: 11 }, (_, i) => {
      const a = (i / 10) * Math.PI;
      return [x + Math.cos(a) * w * (1 + 0.06 * Math.sin(i * 5)), y + Math.sin(a) ** 0.8 * tall * (1 + 0.07 * Math.sin(i * 3.1))];
    }), c, d }); // prettier-ignore
    if (plan.drop === "snow") {
      load = part([lump(0.5, 0.36, "#dfe9f8", 0.34), lump(0.42, 0.3, "#ffffff", 0.36, -0.03, 0.05), { p: ellipsePts(0, 0, 0.5, 0.12, 14), c: "#c3d3e8", d: 0.35 }], mat, { cast: false }); // prettier-ignore
      // (soft folds of snow, one before the other, blue where they turn away from the light)
      heap = part(
        [
          lump(0.62, 0.62, "#cfddf2", 0.12, -0.55),
          lump(0.6, 0.55, "#d9e5f6", 0.13, 0.6),
          lump(0.86, 0.98, "#c9d9f0", 0.14, 0.02),
          lump(0.78, 0.92, "#ffffff", 0.15, -0.03, 0.02),
          lump(0.5, 0.42, "#c9d9f0", 0.17, -0.66),
          lump(0.45, 0.38, "#ffffff", 0.18, -0.69, 0.01),
          lump(0.52, 0.36, "#d3e0f4", 0.19, 0.62),
          lump(0.46, 0.32, "#ffffff", 0.2, 0.59, 0.01),
          lump(0.36, 0.2, "#eef4fd", 0.22, -0.02),
        ],
        mat,
        { cast: false },
      );
      heap.visible = false;
      root.add(heap);
    } else load = part([{ p: ellipsePts(0, 0, 0.13, 0.12, 12), c: "#7a3f22", d: 0.12 }, { p: ellipsePts(-0.03, 0.03, 0.07, 0.055, 9), c: "#a8623a", d: 0.13 }, { p: [[-0.1, -0.07], [0.1, -0.07], [0.06, -0.12], [-0.06, -0.12]], c: "#d9b46a", d: 0.13 }], mat, { cast: false }); // prettier-ignore
    load.visible = false;
    root.add(load);
  }
  const fall = { mode: "", t: 0, x: 0, y: 0, vx: 0, vy: 0, again: 0, k: 0, sq: 0 };
  const SNOW = ["#ffffff", "#eef4fb", "#dfe7f2"];
  function begin(p) {
    Object.assign(fall, { mode: "warn", t: 0, p, x: h.x + h.face * 0.12, y: p.y + (plan.drop === "snow" ? 2.35 : 2.6) * Math.min(1.25, p.s), n: 0, hit: false, again: clock + AGAIN }); // prettier-ignore
    sound(plan.drop === "snow" ? "boughCreak" : "leaves", h.x, { k: 0.3 });
  }
  function out() {
    // out it comes, and the snow goes everywhere
    fall.mode = "melt";
    fall.t = 0;
    scraps(h.x, h.y + 0.4, { n: 22, colors: SNOW, speed: 5, up: 2.6, size: 0.13, life: 0.9, grav: 9, dir: Math.PI / 2, spread: 2.6, z: 0.6 }); // prettier-ignore
    sound("shed", h.x);
    if (rest > REST.sit) wake("dug");
  }
  function falling(dt, open) {
    const f = fall;
    if (!f.mode) {
      if (!open || rest < WHEN.drop || clock < f.again || !calm()) return;
      const p = trees.find(
        (q) => Math.abs(q.x - h.x) < UNDER * Math.max(1, q.s) && Math.abs(q.y - h.y) < 0.6 && q.p > 0.9,
      );
      if (p) begin(p);
      else f.again = clock + 2;
      return;
    }
    f.t += dt;
    if (f.mode === "warn") {
      if (rest < REST.sit) return void Object.assign(f, { mode: "", again: clock + 12 });
      f.p.swv += Math.sin(f.t * 34) * dt * 5;
      if (plan.drop === "snow" && f.t > 0.12 * (f.n + 1)) {
        f.n++;
        scraps(f.x + Math.sin(f.n * 2.3) * 0.3, f.y, { n: 1, colors: SNOW, speed: 0.4, up: 0, size: 0.07, life: 0.8, grav: 5, z: 0.5 }); // prettier-ignore
      }
      if (f.t > WARN) {
        Object.assign(f, { mode: "fall", t: 0, vy: 0, vx: 0 });
        // (whoever has wings hears it coming; Kit doesn't)
        if (plan.drop === "snow") birds?.alarm(h.x, h.y, 6);
      }
    } else if (f.mode === "fall") {
      load.visible = true;
      f.vy -= 17 * dt;
      f.y += f.vy * dt;
      f.x += f.vx * dt;
      life.top(seat);
      const under = Math.abs(h.x - f.x) < 0.7 && rest > REST.sit,
        floor = floorAt(G.L, f.x, h.y + 0.5),
        at = under && !f.hit ? (plan.drop === "snow" ? h.y + 0.45 : seat.y + 0.1) : floor + 0.1;
      load.position.set(f.x, f.y, 0.5);
      load.scale.setScalar(plan.drop === "snow" ? Math.min(1, 0.4 + f.t * 3) : 1);
      load.rotation.z = plan.drop === "snow" ? Math.sin(f.t * 5) * 0.15 : f.t * -6 * (f.vx || 0.4);
      if (f.y > at) return;
      if (plan.drop === "snow") {
        load.visible = false;
        Object.assign(f, {
          mode: "heap",
          t: 0,
          sq: 0,
          sv: 7,
          on: under,
          at: under ? h.x + h.face * 0.12 : f.x,
          gy: under ? h.y : floor,
        });
        heap.position.set(f.at, f.gy, 0.62);
        if (friend && friend.mode !== "off") friend.fright = true;
        level.nudge(h.x, h.y, 2.4, 0.4);
        scraps(f.x, f.gy + 0.5, { n: 16, colors: SNOW, speed: 3.6, up: 1.6, size: 0.12, life: 0.8, grav: 9, dir: Math.PI / 2, spread: 2.8, z: 0.6 }); // prettier-ignore
        sound("snowPlop", f.x);
      } else if (under && !f.hit) {
        // on the head, and off it again in an arc
        f.hit = true;
        f.vy = 3.6;
        f.vx = h.face * 1.5;
        birds?.alarm(h.x, h.y, 4);
        sound("nutBonk", f.x);
        wake("bonk");
      } else {
        f.y = at;
        f.vy = Math.abs(f.vy) > 1.2 ? -f.vy * 0.42 : 0;
        f.vx *= 0.6;
        if (f.t > 6) {
          load.scale.setScalar(clamp(7 - f.t, 0, 1));
          if (f.t > 7) {
            load.visible = false;
            Object.assign(f, { mode: "" });
          }
        }
      }
    } else {
      // the heap: it lands, sags, lies a moment, and either Kit comes out of it or it sinks away
      f.sv += (-f.sq * 260 - f.sv * 13) * dt;
      f.sq = clamp(f.sq + f.sv * dt, -0.35, 0.35);
      const grown = Math.min(1, f.t / 0.07);
      let k = 1;
      if (f.mode === "melt") k = Math.max(0, 1 - f.t / 0.9) * 0.4;
      else if (!f.on) k = clamp((2.6 - f.t) / 1.2, 0, 1);
      f.k = f.mode === "melt" ? damp(f.k, k, 18, dt) : k * grown;
      // (something moves in there before it bursts)
      const stir = f.on && f.mode === "heap" && f.t > 0.65 ? Math.sin(f.t * 44) * 0.035 : 0;
      heap.visible = f.k > 0.02;
      heap.scale.set((1 - f.sq * 0.5 + stir) * (0.75 + 0.25 * f.k), (1 + f.sq - stir) * f.k, 1);
      heap.rotation.z = stir * 0.5;
      if (f.mode === "heap" && f.on && (f.t > BURIED || rest < REST.sit || !calm())) out();
      if (f.k <= 0.02 && f.t > 0.5) {
        heap.visible = false;
        f.mode = "";
      }
    }
  }

  let clock = 0;
  /** `open`: Kit is under the open sky. */
  function update(dt, open) {
    clock += dt;
    rest = G.state === "play" ? h.idleT || 0 : 0;
    // (nothing to do for almost all of a page's time)
    life.taken = false;
    life.dream = !!plan.dream && open && rest > WHEN.dream && !tellers.some((o) => Math.abs(o.x - h.x) < 7);
    if (drift && (rest > REST.sit || was > 0)) drifting(dt, open);
    if (friend) befriend(dt);
    perching(open);
    if (lanterns.length) rising(dt, open);
    if (load) falling(dt, open);
    // it watches whoever is coming, as long as its eyes are open
    if (!G.gaze && rest > REST.sit && rest < REST.doze - 2.5 && friend?.mode === "come") G.gaze = { x: friend.x, y: friend.y + 0.4 }; // prettier-ignore
    was = drift?.visible ? 1 : 0;
  }
  return { update, friend, fall, lanterns, pieces };
}
