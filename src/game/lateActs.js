// What the Guardians keep back until late in a fight. The second half opens with the first of each pair, and the second
// one waits until most of the ink is gone (RAGE in bosses.js):
//  - the Ink Heron leaps over Kit, stabbing down as it passes and landing with a wave to each side; at the end it writes
//    on the page itself, and what it has written cuts, stroke by stroke, in the order it was written.
//  - the Frost Owl hangs a ring of feathers round Kit; at the end it comes down off its perch and fights on foot.
// They keep the promises every fight makes: gold can be sent back, violet has to be let past, and whatever is about to
// strike lights up the same moment before it does.
import { overlap, boxOf } from "./world.js";
import { hurtHero } from "./hero.js";
import { tryParry, shoot } from "./foes.js";

const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const oneOf = (list) => list[Math.floor(Math.random() * list.length)];

/** Everything to turn when one of them is too hard or too easy. */
export const LATE = {
  lit: 0.32, // how long a blow is lit before it falls
  cross: { wind: 0.55, air: 0.8, stab: 0.5, rest: 0.62, past: 5.5, high: 2.3, leaps: 2, rage: 3 },
  surge: { speed: 12.5, far: 11, high: 0.85, half: 0.55 },
  script: { dip: 0.5, write: 0.3, wait: 0.55, low: 0.74, gap: 0.52, live: 0.08, gold: 0.62, half: 0.5, hang: 2.35 },
  ring: { n: 8, r: 3.7, hang: 1.0, gap: [0.42, 0.66], speed: 13, violet: 2 },
  foot: { fly: 0.75, near: 2.5, wind: 0.44, first: 0.68, slam: 0.66, step: 7, reach: 3, spent: 1.5 },
};

/** Is this fight still the one it was before that blow? A parry can end the half, or call for the last stroke. */
export const goesOn = (b, phase) => !b.dead && b.phase === phase && b.mode !== "last" && b.mode !== "folded";

/** A wave to each side of (x, the floor). They run on by themselves, whatever the Guardian does next. */
export function surge(G, b, x) {
  for (const dir of [-1, 1]) b.surges.push({ x: x + dir * 1.1, from: x, dir, hit: false });
}
export function surgeTick(G, b, dt) {
  const { speed, far, high, half } = LATE.surge,
    A = G.def.arena;
  for (const s of b.surges) {
    s.x += s.dir * speed * dt;
    const box = { x0: s.x - half, x1: s.x + half, y0: A.floor, y1: A.floor + high };
    if (
      !s.hit &&
      overlap(boxOf(G.hero), box) &&
      hurtHero(G, 1, { x: s.x - s.dir, y: A.floor, kind: "violet", by: "surge" })
    )
      s.hit = true;
  }
  b.surges = b.surges.filter((s) => Math.abs(s.x - s.from) < far && s.x > A.x0 - 1 && s.x < A.x1 + 1);
}

// ---------------------------------------------------------------- the Ink Heron
/**
 * Over Kit's head and back again. On the way over the beak stabs down (gold), and the landing sends a wave to each side
 * (violet). Send back the last stab and it falls out of the air.
 */
export function cross(G, b, { dt, H, hc, rest, fast }) {
  const T = LATE.cross,
    A = G.def.arena,
    leaps = b.rage ? T.rage : T.leaps;
  const s = (b.leap ||= { n: 0, t: 0, up: false, met: false, aim: null });
  s.t += dt;
  const wind = (s.n ? 0.3 : T.wind) * fast;
  if (!s.up) {
    // it crouches, neck drawn in
    b.crouch = Math.min(1, s.t / wind);
    b.head = { x: rest.x - b.face * 0.7, y: rest.y - 0.9 * b.crouch };
    if (s.t < wind) return;
    const dir = H.x < b.x ? -1 : 1;
    Object.assign(s, { t: 0, up: true, from: b.x, to: clamp(H.x + dir * T.past, A.x0 + 3, A.x1 - 3), dir });
    b.crouch = 0;
    G.emit("lunge", { x: b.x, y: b.y, dir, big: true });
    G.emit("heronLeap", { x: b.x, y: b.y });
  }
  // (the flight keeps its length however angry it is: only the waits between get shorter)
  const k = Math.min(1, s.t / T.air),
    stab = T.air * T.stab;
  b.x = lerp(s.from, s.to, ease(k));
  b.hop = Math.sin(k * Math.PI) * T.high;
  if (k < 1) b.face = s.t < stab + 0.12 ? s.dir : -s.dir;
  const neck = { x: b.x + b.face * 1.2, y: b.y + b.hop * 1.4 + 6.2 };
  if (s.t < stab) {
    b.glint = s.t > stab - LATE.lit ? "gold" : null;
    b.head = { x: neck.x, y: neck.y + 0.5 };
    s.aim = { x: hc.x, y: hc.y };
  } else if (s.t < stab + 0.2) {
    b.glint = null;
    const u = Math.min(1, (s.t - stab) / 0.1),
      dx = s.aim.x - neck.x,
      dy = s.aim.y - neck.y,
      d = Math.hypot(dx, dy) || 1,
      reach = Math.min(d + 0.5, 9.5);
    b.head = { x: neck.x + (dx / d) * reach * u, y: neck.y + (dy / d) * reach * u };
    if (!s.met && u > 0.5) {
      if (tryParry(G, b.head.x, b.head.y, 2)) {
        s.met = true;
        const phase = b.phase;
        b.hurt(5, "parry");
        if (!goesOn(b, phase)) return;
        if (s.n + 1 >= leaps) {
          b.endMove();
          b.mode = "recoil";
          b.mt = 0;
          b.addCrease();
          return;
        }
      } else if (
        Math.hypot(b.head.x - hc.x, b.head.y - hc.y) < 1 &&
        hurtHero(G, 1, { x: b.head.x, y: b.head.y, kind: "gold" })
      )
        s.met = true;
    }
  } else if (k < 1) {
    // feet first, and the wave with them
    b.glint = "violet";
    b.head = { x: lerp(b.head.x, neck.x, Math.min(1, dt * 14)), y: lerp(b.head.y, neck.y, Math.min(1, dt * 14)) };
  } else {
    if (!s.down) {
      s.down = true;
      b.hop = 0;
      b.glint = null;
      G.emit("bossLand", { x: b.x, y: b.y });
      G.emit("surge", { x: b.x, y: b.y });
      surge(G, b, b.x);
    }
    b.head = { x: rest.x, y: rest.y - 0.3 };
    if (s.t > T.air + T.rest * fast) {
      if (s.n + 1 < leaps) b.leap = { n: s.n + 1, t: 0, up: false, met: false, aim: null };
      else idle(b);
    }
  }
}

// What it can write. "f": down through Kit (step aside), "l": along the ground (jump), "h": at head height of a jump
// (stay down). It ends in gold.
const TEXTS = ["flf", "lfh", "ffl", "fhl", "hfl", "lff"];
/**
 * Writing. It dips its beak and lays strokes of ink across the page, pale and harmless; then they go off one after
 * another in the order they were written, each lit just before. The last stroke is gold and runs at Kit from its beak.
 */
export function script(G, b, { H, hc, rest }) {
  const T = LATE.script,
    A = G.def.arena;
  const s = (b.script ||= { text: oneOf(TEXTS), lines: [], gold: null, sent: false });
  const n = s.text.length;
  b.glint = null;
  if (b.mt < T.dip) {
    // beak down into the pond
    const k = Math.sin((b.mt / T.dip) * Math.PI);
    b.head = { x: rest.x + b.face * 0.6 * k, y: rest.y - 5.6 * k };
    return;
  }
  const t = b.mt - T.dip;
  while (s.lines.length < n && t >= s.lines.length * T.write) {
    const i = s.lines.length,
      kind = s.text[i],
      // written over the ground Kit stands on, so a plank is no way out
      y = H.ground ? H.y : (s.lines[i - 1]?.base ?? A.floor);
    // when it goes off: a jump needs its time before the next one
    const at = i ? s.lines[i - 1].at + (s.lines[i - 1].kind === "l" ? T.low : T.gap) : n * T.write + T.wait;
    const f = kind === "f";
    s.lines.push({
      kind,
      i,
      base: y,
      x: f
        ? clamp(hc.x + H.vx * 0.2 + (i ? (Math.random() - 0.5) * 1.6 : 0), A.x0 + 0.6, A.x1 - 0.6)
        : (A.x0 + A.x1) / 2,
      y: f ? y + 0.55 : kind === "l" ? y + 0.35 : y + T.hang,
      a: f ? Math.PI / 2 + (Math.random() - 0.5) * 0.5 : 0,
      at,
      born: t,
      cut: false,
      hit: false,
    });
    G.emit("inkWrite", { x: s.lines[i].x, y: s.lines[i].y, n: i });
  }
  const last = s.lines[n - 1];
  const sway = Math.sin(t * 9);
  // its head swings with the brush while it writes, then follows the strokes
  b.head =
    t < n * T.write
      ? { x: rest.x + b.face * (0.5 + sway * 0.9), y: rest.y + Math.cos(t * 9) * 0.8 }
      : { x: rest.x - b.face * 0.3, y: rest.y + 0.5 };
  const me = boxOf(H);
  for (const l of s.lines) {
    l.lit = !l.cut && t > l.at - LATE.lit;
    if (l.lit) b.glint = "violet";
    if (!l.cut && t >= l.at) {
      l.cut = true;
      G.emit("inkCut", { x: l.x, y: l.y, a: l.a, kind: "violet" });
    }
    if (!l.cut || l.hit || t > l.at + T.live) continue;
    const on =
      l.kind === "f"
        ? Math.abs((hc.x - l.x) * Math.sin(l.a) - (hc.y - l.y) * Math.cos(l.a)) < T.half + 0.25
        : overlap(me, { x0: A.x0 - 2, x1: A.x1 + 2, y0: l.y - 0.25, y1: l.y + 0.25 });
    if (on && hurtHero(G, 1, { x: l.kind === "f" ? l.x : b.x, y: l.y, kind: "violet", blow: "line", a: l.a }))
      l.hit = true;
  }
  if (!last || !s.lines.every((l) => l.cut)) return;
  // the gold one: from the beak to Kit, and as long as it takes to read
  const start = last.at + (last.kind === "l" ? T.low : T.gap) - T.gold + LATE.lit;
  if (t < start) return;
  const g = (s.gold ||= { from: { x: b.head.x, y: b.head.y }, k: 0, to: null, met: false });
  g.k = Math.min(1, (t - start) / T.gold);
  b.head = { x: rest.x + b.face * lerp(-1.2, 1.6, g.k * g.k), y: rest.y + lerp(1, -1.2, g.k * g.k) };
  g.from = { x: b.head.x + b.face * 1.3, y: b.head.y };
  if (g.k < 1) {
    // it aims until just before it is there
    g.to = { x: hc.x, y: hc.y };
    b.glint = t > start + T.gold - LATE.lit ? "gold" : null;
    return;
  }
  if (!s.sent) {
    s.sent = true;
    G.emit("inkCut", {
      x: g.to.x,
      y: g.to.y,
      a: Math.atan2(g.to.y - g.from.y, g.to.x - g.from.x),
      kind: "gold",
    });
  }
  const over = t - start - T.gold;
  if (!g.met && over < 0.12) {
    if (tryParry(G, g.to.x, g.to.y, 2)) {
      const phase = b.phase;
      b.hurt(8, "parry");
      if (!goesOn(b, phase)) return;
      b.endMove();
      b.mode = "recoil";
      b.mt = -0.4; // (thrown further back than by a jab)
      b.addCrease();
      return;
    }
    if (
      over > 0.03 &&
      Math.hypot(g.to.x - hc.x, g.to.y - hc.y) < 1.1 &&
      hurtHero(G, 1, { ...g.to, x: b.x, kind: "gold", blow: "line" })
    )
      g.met = true;
  }
  if (over > 0.4) idle(b);
}

// ---------------------------------------------------------------- the Frost Owl
/**
 * A ring of feathers hung round Kit, that goes where Kit goes. They come one by one from any side, each lit a moment
 * before: gold ones to send back, and late in the fight two violet ones among them.
 */
export function ring(G, b, { dt, hc, fast }) {
  const T = LATE.ring;
  const wind = 0.5 * fast;
  b.glint = b.mt < wind ? "gold" : null;
  if (b.mt < wind) return;
  if (!b.cage) {
    const order = Array.from({ length: T.n }, (_, i) => i).sort(() => Math.random() - 0.5);
    // (never violet first: the ring says what it is before it plays its trick)
    const odd = b.rage ? new Set([order[2], order[4 + Math.floor(Math.random() * 2)]].slice(0, T.violet)) : new Set();
    const c = { x: hc.x, y: hc.y, shots: [], next: 0 };
    let at = G.t + T.hang;
    for (const i of order) {
      const s = {
        a: Math.PI * (0.01 + (0.98 * i) / (T.n - 1)),
        x: hc.x,
        y: hc.y,
        vx: 0,
        vy: -0.01,
        kind: odd.has(i) ? "violet" : "gold",
        feather: true,
        ring: true,
        src: b,
        r: 0.3,
        // (a violet one spends itself just past where Kit stood: it doesn't run a slip down from behind)
        life: odd.has(i) ? 0.42 : 5,
        hold: at,
        speed: T.speed,
        ghost: true,
      };
      shoot(G, s);
      c.shots.push(G.shots.at(-1));
      // (after a slip Kit needs its feet back)
      at += odd.has(i) ? T.gap[1] : lerp(T.gap[0], T.gap[1], Math.random()) * (b.rage ? 0.88 : 1);
    }
    c.over = at;
    b.cage = c;
    G.emit("feathers", { x: b.x, y: b.y + 2.1, n: T.n });
    G.emit("featherRing", { x: hc.x, y: hc.y });
  }
  const c = b.cage;
  // it follows Kit a little behind, and opens out from where Kit stood
  c.x = lerp(c.x, hc.x, Math.min(1, dt * 14));
  c.y = lerp(c.y, hc.y, Math.min(1, dt * 10));
  const open = ease(clamp((b.mt - wind) / 0.45, 0, 1));
  for (const s of c.shots) {
    if (!s.hold) continue;
    const lit = G.t > s.hold - LATE.lit;
    if (lit && !s.lit) G.emit("featherLit", { x: s.x, y: s.y, kind: s.kind });
    s.lit = lit;
    // (drawn back like an arrow before it flies)
    const r = T.r * open + (lit ? 0.5 * (1 - (s.hold - G.t) / LATE.lit) : 0),
      a = s.a + Math.sin(b.mt * 1.3) * 0.1;
    s.x = c.x + Math.cos(a) * r;
    s.y = c.y + Math.sin(a) * r;
  }
  if (G.t > c.over + 0.35) idle(b);
}
/** What still hangs in the air falls with the Owl. */
export const dropRing = (G) => (G.shots = G.shots.filter((s) => !(s.ring && s.hold)));

/**
 * Its attack on foot, a new one each time: "g" a cut with one wing, "v" both wings into the snow; the number holds that
 * blow back. It ends on a cut, and Kit never has to jump twice running.
 */
function bout() {
  const n = 5 + Math.floor(Math.random() * 2),
    str = [];
  for (let i = 0; i < n; i++) {
    const v = i < n - 1 && str.at(-1)?.[0] !== "v" && Math.random() < 0.3;
    str.push([v ? "v" : "g", Math.random() < 0.6 ? 0 : 0.1 + Math.random() * 0.35]);
  }
  return str;
}
/**
 * On foot. It lands before Kit and fights like a warden: cuts with either wing (gold), and both at once into the snow
 * (violet, a wave to each side). Send every cut back and it lies there open; let one through and it is off to its perch.
 */
export function onFoot(G, b, { dt, H, hc, fast }) {
  const T = LATE.foot,
    A = G.def.arena;
  const s = (b.bout ||= { str: null, n: 0, t: 0, missed: false, done: false, wing: 1 });
  s.t += dt;
  if (!s.str) {
    if (!s.path) {
      const side = b.x < H.x ? -1 : 1;
      s.path = { fx: b.x, fy: b.y, side };
      G.emit("owlScreech", { x: b.x, y: b.y });
    }
    const k = Math.min(1, s.t / T.fly);
    const tx = clamp(H.x + s.path.side * 3.4, A.x0 + 1.5, A.x1 - 1.5);
    b.x = lerp(s.path.fx, tx, ease(k));
    b.y = lerp(s.path.fy, A.floor, k * k);
    b.flying = k < 1;
    if (k >= 1) {
      Object.assign(s, { str: bout(), t: 0 });
      b.y = A.floor;
      G.emit("bossLand", { x: b.x, y: b.y, snow: true });
      G.emit("owlStands", { x: b.x, y: b.y });
    }
    return;
  }
  const [kind, hold] = s.str[s.n],
    gold = kind === "g";
  const wind = (gold ? (s.n ? T.wind : T.first) : T.slam) * lerp(1, fast, 0.5) + hold;
  const dx = H.x - b.x;
  s.kind = kind;
  s.wind = wind;
  if (s.t < wind) {
    b.glint = s.t > wind - LATE.lit - (gold ? 0 : 0.12) ? (gold ? "gold" : "violet") : null;
    // it keeps after Kit, on foot, until the blow is on its way
    if (s.t < wind - 0.1 && Math.abs(dx) > T.near) b.x += Math.sign(dx) * Math.min(T.step * dt, Math.abs(dx) - T.near);
    b.x = clamp(b.x, A.x0 + 1.5, A.x1 - 1.5);
    b.face = dx < 0 ? -1 : 1;
    s.dir = b.face;
    return;
  }
  b.glint = null;
  b.face = s.dir;
  if (!s.struck) {
    s.struck = true;
    G.emit(gold ? "wingCut" : "wingSlam", {
      x: b.x + s.dir * (gold ? 1.7 : 0),
      y: b.y + 1.1,
      face: s.dir,
      wing: s.wing,
    });
    if (!gold) {
      G.emit("surge", { x: b.x, y: b.y, snow: true });
      surge(G, b, b.x);
    }
  }
  const over = s.t - wind;
  if (!s.done && over < 0.1) {
    if (gold) {
      const px = b.x + s.dir * Math.min(1.8, Math.abs(dx));
      if (Math.abs(dx) < T.reach + 0.6 && tryParry(G, px, b.y + 1, 2.4)) {
        s.done = true;
        const phase = b.phase;
        b.hurt(5, "parry");
        if (!goesOn(b, phase)) return;
      } else if (over > 0.03) {
        const cut = {
          x0: Math.min(b.x, b.x + s.dir * T.reach),
          x1: Math.max(b.x, b.x + s.dir * T.reach),
          y0: b.y,
          y1: b.y + 2.2,
        };
        if (overlap(boxOf(H), cut) && hurtHero(G, 1, { x: b.x, y: b.y + 1, kind: "gold", blow: "wing" }))
          s.done = s.missed = true;
      }
    } else {
      const under = { x0: b.x - 1.5, x1: b.x + 1.5, y0: b.y, y1: b.y + 0.9 };
      if (overlap(boxOf(H), under) && hurtHero(G, 1, { x: b.x, y: b.y, kind: "violet", blow: "wave" }))
        s.done = s.missed = true;
    }
  }
  if (over < (gold ? 0.16 : 0.34)) return;
  if (gold && !s.done) s.missed = true; // (a cut into the air is no parry)
  if (s.n + 1 < s.str.length) {
    Object.assign(s, { n: s.n + 1, t: 0, done: false, struck: false, wing: -s.wing });
    return;
  }
  const missed = s.missed;
  b.endMove();
  b.mt = 0;
  if (missed) {
    b.perch = b.x < (A.x0 + A.x1) / 2 ? 0 : 1;
    b.mode = "hopBack";
  } else {
    b.mode = "downed";
    b.mt = 1.3 - T.spent; // (it lies there a little longer than after a missed swoop)
    b.diveP = { fy: b.y };
    b.addCrease();
  }
}

export function idle(b) {
  b.endMove();
  b.mode = "idle";
  b.mt = 0;
}
