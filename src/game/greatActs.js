// One great act for each Guardian, played as its second half begins, with a rule of its own:
//  - the Ink Heron swallows the light. It strikes out of the dark, only its eye to be seen. A beak sent back spills some of
//    the light, Kit's tail catches it, and a blow passes it on to a lantern. Lanterns burn down again; all three alight at
//    once blind the Heron, and it folds over.
//  - the Frost Owl calls a storm that buries the summit. Kit fights on its wings above the snow: Jump held rides the storm
//    up, let go it sinks. Swoops sent back daze the Owl, and the moon mallet drives it down through the clouds.
// Neither can be sat out for a reward: after a while the light comes back, or the storm blows over, and the fight goes on.
import { overlap, boxOf } from "./world.js";
import { C, hurtHero, heroHits } from "./hero.js";
import { tryParry, shoot } from "./foes.js";
import { surge, idle, goesOn } from "./lateActs.js";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const oneOf = (list) => list[Math.floor(Math.random() * list.length)];
const toward = (a, b, step) => a + Math.sign(b - a) * Math.min(Math.abs(b - a), step);

/** Everything to turn when one of them is too hard or too easy. */
export const GREAT = {
  dark: {
    swallow: 1.5, // the light goes...
    calm: 1.1, // ...and this long nothing strikes
    burn: 15, // how long a lantern burns
    late: 12.5, // ...late in the fight
    over: 34,
    lit: 0.44, // how long its eye is gold or violet before the blow
    wait: [0.2, 0.8],
    near: 5.2, // from where it stabs, and from where it sends the wave
    far: 7,
    reach: 12,
    reel: 0.6, // a beak sent back leaves it standing there this long
    drops: 3,
    blow: 10,
    blind: 2.4,
  },
  storm: {
    call: 2, // the wind comes, and then the snow
    rise: 1.1,
    top: 9.9, // how high the snow stands in the end: over the planks and the branches
    hover: 13.3, // where open wings are carried to
    calm: 0.9,
    lit: 0.46,
    wait: [0.2, 0.8],
    out: 9.5, // from how far it swoops
    speed: 24,
    over: 34,
    above: 4.3, // from how high it drops
    parries: 4,
    late: 5,
    dazed: 3,
    wide: 2, // how near over it the mallet has to come down
    blow: 18,
    fold: 2.7,
    burnt: 1.6, // how long the snow leaves Kit alone after it has bitten
  },
};

// ---------------------------------------------------------------- the Ink Heron
/** Dark: the Heron is a pair of eyes, and the pond has three lanterns. `b.night` (how dark it is) is kept in bosses.js. */
export function dark(G, b, { dt, H, hc, rest, fast }) {
  const T = GREAT.dark,
    A = G.def.arena;
  const s = (b.eclipse ||= {
    t: 0,
    next: T.swallow + T.calm,
    n: 0,
    kind: null, // of the blow on its way, and how far along it is
    k: 0,
    side: 1,
    seen: 1, // how much of the Heron there is to be seen
    reel: 0,
    carry: false, // some of the light is on Kit's tail
    hp: H.hp,
    // (two of them stand on the planks that have just come up)
    lamps: A.lamps.map(([x, y]) => ({
      x,
      y,
      lit: 0,
      box: { x0: x - 0.6, x1: x + 0.6, y0: y + 0.3, y1: y + 2.2 },
    })),
  });
  const was = s.t;
  s.t += dt;
  b.glint = null;
  if (s.t < T.swallow) {
    // beak up, and it drinks the light out of the sky
    if (!was) G.emit("lightGone", { x: b.head.x, y: rest.y + 1.4 });
    s.seen = 1 - Math.max(0, s.t / T.swallow - 0.6) * 2.5;
    b.head = { x: rest.x - b.face * 0.5, y: rest.y + 1.4 * Math.sin((s.t / T.swallow) * Math.PI) };
    return;
  }
  if (was < T.swallow) G.emit("lampsRise", { x: (A.x0 + A.x1) / 2, y: A.floor, at: s.lamps });

  // ---- the lanterns ----
  // (a blow taken shakes the light off the tail again)
  if (s.carry && H.hp < s.hp) {
    s.carry = false;
    G.emit("lightLost", { x: H.x, y: H.y + 0.8 });
  }
  s.hp = H.hp;
  const burn = b.rage ? T.late : T.burn;
  for (const l of s.lamps) {
    if (l.lit > 0 && (l.lit -= dt) <= 0) {
      l.lit = 0;
      G.emit("lampOut", { x: l.x, y: l.y + 1.6 });
    }
    heroHits(
      G,
      l,
      () => {
        if (!s.carry) {
          if (!l.lit) G.emit("lampCold", { x: l.x, y: l.y + 1.6 });
          return;
        }
        // (one that burns already is fed by it)
        s.carry = false;
        l.lit = burn;
        G.emit("lampLit", { x: l.x, y: l.y + 1.6, n: s.lamps.filter((o) => o.lit > 0).length });
      },
      { slip: false },
    );
  }
  if (s.lamps.every((l) => l.lit > 0)) {
    // light, all at once, and an eye that had got used to the dark
    b.hidden = false;
    b.glint = null;
    const phase = b.phase;
    G.emit("lightBack", { x: b.x, y: b.y + 5, at: s.lamps });
    b.hurt(T.blow, "light");
    if (goesOn(b, phase)) b.foldOver(T.blind);
    return;
  }

  // ---- the Heron ----
  b.hidden = !(s.reel > 0 || (s.kind === "stab" && s.k > 0));
  if (s.reel > 0) {
    // its beak sent back: for a moment it stands there for everyone to see
    s.reel -= dt;
    s.seen = Math.min(1, s.reel * 4);
    b.head = { x: rest.x - b.face * 1.75, y: rest.y + 1 + Math.sin(s.t * 30) * 0.15 };
    return;
  }
  if (!s.kind) {
    s.seen = Math.max(0, s.seen - dt * 5);
    b.head = { x: rest.x, y: rest.y + Math.sin(s.t * 2) * 0.2 };
    // it goes round Kit without a sound
    const off = s.to === "wave" ? T.far : T.near;
    b.x = toward(b.x, clamp(H.x + s.side * off, A.x0 + 1.5, A.x1 - 1.5), 17 * dt);
    if (s.t < s.next) return;
    if (s.t > T.over) {
      G.emit("lightDrifts", { x: b.x, y: b.y + 5 });
      b.hidden = false;
      idle(b);
      return;
    }
    s.kind = s.to || "stab";
    s.at = s.t + T.lit + (s.kind === "wave" ? 0.1 : 0);
    s.k = 0;
    s.met = false;
    G.emit("eyeOpens", { x: b.head.x, y: b.head.y, kind: s.kind === "stab" ? "gold" : "violet" });
  }
  const over = s.t - s.at;
  if (over < 0) {
    b.glint = s.kind === "stab" ? "gold" : "violet";
    s.seen = Math.min(0.4, s.seen + dt * 2);
    s.aim = { x: hc.x, y: hc.y };
    b.head = { x: rest.x - b.face * 0.8, y: rest.y + (s.kind === "stab" ? 0.5 : 1) };
    return;
  }
  if (s.kind === "stab") {
    s.k = Math.min(1, over / 0.12) || 0.001;
    s.seen = Math.min(1, s.seen + dt * 9);
    const dx = s.aim.x - rest.x,
      dy = s.aim.y - rest.y,
      d = Math.hypot(dx, dy) || 1,
      reach = Math.min(d + 0.8, T.reach) * s.k;
    b.head = { x: rest.x + (dx / d) * reach, y: rest.y + (dy / d) * reach };
    if (!s.met && s.k > 0.5) {
      if (tryParry(G, b.head.x, b.head.y, 1.9)) {
        const phase = b.phase;
        b.hidden = false;
        b.hurt(5, "parry");
        if (!goesOn(b, phase)) return;
        // (no crease: what counts here is the light)
        s.reel = T.reel;
        if (!s.carry) G.emit("lightCaught", { x: b.head.x, y: b.head.y });
        s.carry = true;
        after(b, s, H, A, fast, T.reel);
        return;
      }
      if (
        Math.hypot(b.head.x - hc.x, b.head.y - hc.y) < 1 &&
        hurtHero(G, 1, { x: b.head.x, y: b.head.y, kind: "gold" })
      )
        s.met = true;
    }
    if (over > 0.42) after(b, s, H, A, fast);
  } else if (s.kind === "wave") {
    if (!s.met) {
      s.met = true;
      G.emit("bossLand", { x: b.x, y: b.y });
      G.emit("surge", { x: b.x, y: b.y });
      surge(G, b, b.x);
    }
    if (over > 0.3) after(b, s, H, A, fast);
  } else {
    // drops, one after another, each over where Kit is heading
    b.hunt ||= [];
    b.head = { x: rest.x, y: rest.y + 1 };
    if (b.n < T.drops && over >= b.n * 0.42) {
      b.hunt.push({ x: clamp(hc.x + H.vx * 0.3, A.x0 + 0.5, A.x1 - 0.5), at: b.mt + 0.55, done: false });
      b.n++;
    }
    for (const d of b.hunt)
      if (!d.done && b.mt >= d.at) {
        d.done = true;
        shoot(G, { x: d.x, y: A.floor + 12, vx: 0, vy: -26, r: 0.36, kind: "violet", life: 1, ghost: true });
      }
    if (b.n >= T.drops && b.hunt.every((d) => d.done)) after(b, s, H, A, fast);
  }
}
/** That blow is over: which comes next, from which side, and when. */
function after(b, s, H, A, fast, more = 0) {
  const T = GREAT.dark;
  const odd = H.y > A.floor + 1.5 ? "drops" : "wave"; // (up on a plank no wave would reach Kit)
  const last = s.kind;
  s.kind = null;
  s.k = 0;
  s.n++;
  b.n = 0;
  b.hunt = null;
  s.to = last === "stab" && Math.random() < 0.45 ? odd : "stab";
  const off = T.near + 1;
  s.side = H.x + off > A.x1 ? -1 : H.x - off < A.x0 ? 1 : oneOf([-1, 1]);
  s.next = s.t + more + lerp(...T.wait, Math.random()) * fast;
}

// ---------------------------------------------------------------- the Frost Owl
/** How high the snow stands: `b.sea` is 0 on a quiet summit and 1 at the height of the storm. */
export const seaTop = (G, b) => lerp(G.def.arena.floor - 1.2, GREAT.storm.top, b.sea * b.sea * (3 - 2 * b.sea));

/** Storm: no ground any more, only the wind to stand on. `G.lift` is what the wind does for open wings (hero.js). */
export function storm(G, b, { dt, H, hc, fast }) {
  const T = GREAT.storm,
    A = G.def.arena,
    mid = (A.x0 + A.x1) / 2;
  const s = (b.tempest ||= {
    t: 0,
    got: 0, // swoops sent back so far
    need: b.rage ? T.late : T.parries,
    next: T.call + T.rise + T.calm,
    kind: null,
    n: 0,
    side: b.x < mid ? -1 : 1,
    from: { x: b.x, y: b.y },
    dazed: 0,
    bitten: 0,
    drive: null,
  });
  const was = s.t;
  s.t += dt;
  s.bitten = Math.max(0, s.bitten - dt);
  b.flying = true;
  b.glint = null;
  if (!was) G.emit("stormCall", { x: b.x, y: b.y + 2 });
  if (s.drive) return drive(G, b, s, H, dt);
  if (s.t > 0.4) G.lift = T.hover;
  if (s.t > T.call && was <= T.call) G.emit("stormRise", { x: mid, y: A.floor });
  if (s.t > T.call) b.sea = Math.min(1, b.sea + dt / T.rise);

  // the snow bites, and throws Kit back up out of it
  if (s.t > T.call && H.y < seaTop(G, b) - 0.2) {
    if (s.bitten <= 0 && hurtHero(G, 1, { x: H.x + H.face, y: H.y - 1, kind: "violet", by: "storm" })) {
      s.bitten = T.burnt;
      H.inv = Math.max(H.inv, T.burnt);
    }
    if (G.state !== "play") return;
    H.stomp = H.dive = H.dash = null;
    H.vy = 17;
    H.airDodge = true;
    H.dashUsed = false;
    G.emit("stormThrow", { x: H.x, y: seaTop(G, b) });
  }

  if (s.t < T.call + T.rise) {
    // up into the middle of it, wings wide
    const k = Math.min(1, s.t / T.call);
    b.x = lerp(s.from.x, mid, k * k * (3 - 2 * k));
    b.y = lerp(s.from.y, 14.6, k * k * (3 - 2 * k)) + Math.sin(s.t * 5) * 0.2;
    b.glint = s.t > T.call - 1 ? "violet" : null;
    return;
  }
  if (s.dazed > 0) {
    // it hangs there, half in the clouds: from above, with everything Kit has
    s.dazed -= dt;
    b.y = lerp(b.y, T.top + 0.3 + Math.sin(s.t * 3) * 0.15, Math.min(1, dt * 5));
    b.x = clamp(b.x, A.x0 + 3, A.x1 - 3);
    if (H.stomp && Math.abs(H.x - b.x) < T.wide && H.y > b.y - 0.5 && H.y < b.y + 4) {
      s.drive = { y: H.y - b.y };
      G.emit("owlDriven", { x: b.x, y: b.y + 2 });
      return;
    }
    if (s.dazed <= 0) {
      s.got = s.need - 1; // (one more, and there is another chance)
      s.kind = null;
      s.next = s.t + T.wait[1];
      G.emit("owlWakes", { x: b.x, y: b.y + 2 });
    }
    return;
  }
  if (!s.kind) {
    // round to where it comes from next
    const drop = s.to === "drop";
    const x = drop ? hc.x : clamp(hc.x + s.side * T.out, A.x0 - 3, A.x1 + 3),
      y = drop ? hc.y + T.above : Math.max(T.top + 0.8, hc.y - 1.5);
    const d = Math.hypot(x - b.x, y - b.y) || 1,
      step = Math.min(d, 21 * dt);
    b.x += ((x - b.x) / d) * step;
    b.y += ((y - b.y) / d) * step;
    if (s.t < s.next) return;
    if (s.t > T.over) {
      G.emit("stormOver", { x: b.x, y: b.y });
      b.endMove();
      b.perch = b.x < mid ? 0 : 1;
      b.mode = "hopBack";
      b.mt = 0;
      return;
    }
    if (d > 1.5 && s.t < s.next + 1) return;
    s.kind = drop ? "drop" : "swoop";
    s.at = s.t + T.lit + (drop ? 0.14 : 0);
    s.met = false;
    G.emit("eyeOpens", { x: b.x, y: b.y + 2, kind: drop ? "violet" : "gold" });
    if (drop) G.emit("owlScreech", { x: b.x, y: b.y });
  }
  const over = s.t - s.at;
  if (s.kind === "swoop") {
    if (over < 0) {
      b.glint = "gold";
      b.face = -s.side;
      // level with Kit until it sets off, drawing back a little like a bow
      b.x = clamp(hc.x + s.side * (T.out + (1 + over / T.lit) * 0.8), A.x0 - 3, A.x1 + 3);
      b.y = lerp(b.y, Math.max(T.top + 0.4, hc.y - 1.2), Math.min(1, dt * 14));
      return;
    }
    b.face = -s.side;
    b.x -= s.side * T.speed * dt;
    // (it bends after Kit on the way, but not much)
    if ((b.x - hc.x) * s.side > 0) b.y = toward(b.y, Math.max(T.top + 0.3, hc.y - 1.2), 3.5 * dt);
    if (!s.met) {
      if (tryParry(G, b.x, b.y + 1.2, 2.1)) {
        s.met = true;
        s.got++;
        const phase = b.phase;
        b.hurt(5, "parry");
        if (!goesOn(b, phase)) return;
        G.emit("stormParry", { x: b.x, y: b.y + 2, n: s.got, of: s.need });
        if (s.got >= s.need) {
          s.dazed = T.dazed;
          s.kind = null;
          G.emit("owlDazed", { x: b.x, y: b.y + 2 });
          return;
        }
      } else if (
        overlap(boxOf(H), { x0: b.x - 1, x1: b.x + 1, y0: b.y + 0.1, y1: b.y + 2.3 }) &&
        hurtHero(G, 1, { x: b.x + s.side, y: b.y + 1, kind: "gold" })
      )
        s.met = true;
    }
    if (over > 0.75) turn(s, H, A, fast);
    return;
  }
  // from above, talons first: violet, so out from under it
  if (over < 0) {
    b.glint = "violet";
    if (over < -0.24) b.x = toward(b.x, hc.x, 14 * dt);
    b.y = lerp(b.y, hc.y + T.above, Math.min(1, dt * 9));
    return;
  }
  b.y -= 27 * dt;
  if (
    !s.met &&
    overlap(boxOf(H), { x0: b.x - 1.1, x1: b.x + 1.1, y0: b.y, y1: b.y + 2 }) &&
    hurtHero(G, 1, { x: b.x, y: b.y + 2, kind: "violet" })
  )
    s.met = true;
  if (b.y < T.top - 3) {
    b.hidden = true;
    if (!s.under) {
      s.under = true;
      G.emit("stormThrow", { x: b.x, y: T.top, big: true });
    }
  }
  if (over > 0.95) {
    b.hidden = false;
    s.under = false;
    turn(s, H, A, fast);
    b.x = clamp(H.x + s.side * T.out, A.x0 - 3, A.x1 + 3);
  }
}
function turn(s, H, A, fast) {
  const T = GREAT.storm,
    last = s.kind;
  s.kind = null;
  s.n++;
  s.to = last === "swoop" && s.n > 1 && Math.random() < 0.4 ? "drop" : "swoop";
  // (it is out at the other side now, and mostly comes back from there; never from where there is no room)
  if (Math.random() < 0.7) s.side = -s.side;
  if (H.x + 7 > A.x1) s.side = -1;
  else if (H.x - 7 < A.x0) s.side = 1;
  s.next = s.t + lerp(...T.wait, Math.random()) * fast;
}
/** Under the mallet, down through the clouds and into the summit; and the storm goes out like a lamp. */
function drive(G, b, s, H, dt) {
  const T = GREAT.storm,
    A = G.def.arena;
  G.lift = 0;
  b.sea = Math.max(0, b.sea - dt * 3.2);
  s.drive.y = lerp(s.drive.y, 2.3, Math.min(1, dt * 20));
  H.inv = Math.max(H.inv, 0.5);
  H.drop = 0.1; // (through the branches and the planks)
  // (nothing Kit is asked to do now can break it off)
  H.locked = true;
  H.dodge = H.dash = H.parry = H.dive = null;
  H.stomp ||= { hit: new Set() };
  H.vy = -C.stomp;
  H.vx = 0;
  H.x = lerp(H.x, b.x, Math.min(1, dt * 16));
  b.y = Math.max(A.floor, Math.min(b.y, H.y - s.drive.y));
  if (b.y > A.floor) return;
  H.locked = false;
  H.stomp = null;
  H.vy = 13; // (off its belly, and clear of it)
  H.drop = 0;
  G.emit("stormBreaks", { x: b.x, y: A.floor });
  G.emit("bossLand", { x: b.x, y: A.floor, snow: true });
  const phase = b.phase;
  b.hurt(T.blow, "mallet");
  if (goesOn(b, phase)) b.foldOver(T.fold);
}
