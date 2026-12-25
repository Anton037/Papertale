// The Hush's crows. One of them is a whole small fight: it wheels round Kit out of reach, dives, comes round and dives
// again, bluffs, throws its feathers, snatches a glimmer, and calls the flock once it is losing.
//
// What it promises: whatever is about to strike burns gold the moment before (a bluff never does), one crow strikes at a
// time, and all of it is answered with the same thumb. A blow swung at a crow on the wing finds only feathers. It has to be
// brought down: a parry, one of its own feathers sent back, a leap onto its back, or a blow while its wings are spread for
// something else. Then it lies there for two blows. Over ink there is nothing to lie on, and it is gone.
import { move, overlap, boxOf, isSolid, cellAt, floorBelow } from "./world.js";
import { hurtHero } from "./hero.js";
import { tryParry, shoot, hurtFoe, PACE } from "./foes.js";

/** Everything to turn when they are too hard or too easy. */
export const CROW = {
  hp: { first: 7, plain: 11, fierce: 16 }, // (a parry and the two blows after it come to 6)
  blows: 2, // this many while it is down, and it is up again
  down: 1.15, // how long it lies on the ground
  see: 9.5, // it takes off for Kit this near...
  leash: 8, // ...and never goes further than this from its place
  side: 4.6, // wheeling, it keeps this far to one side of Kit...
  over: 2.6, // ...and this high above
  rest: [0.65, 1.25], // between two attacks
  furyRest: [0.3, 0.6], // ...once it has lost half its feathers
  bank: 0.34, // the turn between two dives
  again: 0.34, // how long the next dive is lit
  climb: 58, // how hard it pulls up out of a dive
  stall: 0.8, // a dive slipped through leaves it hanging behind Kit for this long
  bluff: { odds: 0.24, stop: 2.5 },
  fan: { odds: 0.32, wind: 0.6, speed: 12, spread: 0.32, gap: 0.4, n: 3 },
  call: { wind: 1, n: 3, fierce: 4, gap: 0.46, off: 8.2, speed: 14 },
  shy: 3.4, // whoever has just landed on its back won't do so again for this long
};
const WAIT = 0.9; // a crow holds its dive for a jump at most this long
const FREE = 0.45; // how long it takes to get back up on its wings
const BUSY = new Set(["aim", "swoop", "bank", "bluff", "ruffle", "call", "stall"]);
/** Does this crow hold the turn? They strike one at a time. */
export const crowBusy = (e) => e.kind === "crow" && !e.dead && BUSY.has(e.mode);

const between = ([a, b]) => a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const go = (e, mode) => {
  e.mode = mode;
  e.mt = 0;
};
const wild = (e) => e.hp <= e.maxHp / 2;

export function crowStats(fierce) {
  const hp = fierce ? CROW.hp.fierce : CROW.hp.plain;
  return { w: 0.9, h: 0.7, hp, maxHp: hp, mode: "hover", mt: 0, fierce, side: 1, took: 0, lit: 0 };
}

/** The ground (never ink) within `d` cells under (x, y), or null. */
function groundUnder(G, x, y, d) {
  const cx = Math.floor(x);
  for (let cy = Math.floor(y); cy >= Math.max(0, y - d); cy--) {
    if ("wx".includes(cellAt(G.L, cx, cy))) return null;
    if (floorBelow(G.L, x, cy, 1)) return cy;
  }
  return null;
}

/** A step of flight that stops at walls and ceilings instead of going through them. */
function fly(G, e, dt) {
  const nx = e.x + e.vx * dt,
    ny = e.y + e.vy * dt;
  const wall = (x, y) => isSolid(G.L, Math.floor(x), Math.floor(y)) || isSolid(G.L, Math.floor(x), Math.floor(y + 0.6));
  if (wall(e.x, e.y)) {
    e.y += 6 * dt; // (whatever put it in there, it climbs out)
    return false;
  }
  let free = true;
  if (wall(nx, e.y)) {
    e.vx = 0;
    free = false;
  } else e.x = nx;
  if (wall(e.x, ny)) {
    e.vy = 0;
    free = false;
  } else e.y = ny;
  return free;
}

/** Steer softly towards (x, y). */
function steer(e, x, y, dt, pull = 16, most = 9) {
  const drag = Math.pow(0.012, dt);
  e.vx = clamp((e.vx + (x - e.x) * pull * dt) * drag, -most, most);
  e.vy = clamp((e.vy + (y - e.y) * pull * dt) * drag, -most, most);
}

/** What it had stolen flies back to Kit. */
export function dropLoot(G, e) {
  const g = e.loot;
  if (!g) return;
  e.loot = null;
  g.stolen = false;
  if (g.taken) return;
  g.drawn = true;
  g.v = 5;
  G.emit("lootDrop", { x: g.x, y: g.y });
}

/** A dive that struck home: it has the last glimmer Kit found. */
function snatch(G, e) {
  if (e.loot || !G.stats.glimmers) return;
  const g = G.lastGlimmer?.taken ? G.lastGlimmer : G.glimmers.find((q) => q.taken);
  if (!g) return;
  Object.assign(g, { taken: false, drawn: false, stolen: true, x: e.x, y: e.y });
  G.stats.glimmers--;
  e.loot = g;
  G.emit("snatch", { x: e.x, y: e.y });
}

/** Out of the air it comes, end over end. `took`: how many blows it has had already on this fall. */
function fell(G, e, took = 0) {
  if (e.dead) return;
  go(e, "down");
  e.landed = false;
  e.took = took;
  e.lit = 0;
  e.aim = null;
  // (the feathers it had hung in the air drop with it, and the flock loses heart)
  G.shots = G.shots.filter((s) => s.src !== e || s.owner !== "foe" || !(s.hold || s.bird));
  dropLoot(G, e);
  G.emit("crowFall", { x: e.x, y: e.y });
}

/** Up again, in a burst of feathers. */
function rises(G, e, dir) {
  go(e, "up");
  e.vx = dir * 5;
  e.vy = 12;
  G.emit("crowUp", { x: e.x, y: e.y, dir });
}

/** A blow meets a crow: true if it found nothing but feathers. */
export function crowEvades(G, e, how) {
  if (how === "slip") return true; // (Kit is gone into the page, and so is the blow)
  const above = how === "bounce" || how === "stomp" || how === "dive";
  if (above) return e.mode !== "down" && (G.t < (e.shy || 0) || e.mode === "up");
  if (how !== "slash" && how !== "draw" && how !== "dash") return false;
  if (e.mode === "down" || e.mode === "stall" || e.mode === "ruffle" || (e.mode === "call" && !e.called)) return false;
  if (e.mode === "swoop" || e.mode === "bank") {
    // it rolls over the blow and comes on
    if (G.t - (e.rolled ?? -9) > 0.4) G.emit("crowRoll", { x: e.x, y: e.y });
    e.rolled = G.t;
    return true;
  }
  const away = e.x < G.hero.x ? -1 : 1;
  if (G.t - (e.flit ?? -9) > 0.3) G.emit("crowFlit", { x: e.x, y: e.y });
  e.flit = G.t;
  e.vx += away * 5;
  e.vy = Math.max(e.vy, 6);
  return true;
}

/** What a blow that lands is worth: its own feathers bring it down, they don't finish it. */
export const crowTakes = (n, how) => (how === "reflect" ? 2 : how === "stomp" || how === "dive" ? 2 : n);

/** After a blow has landed. */
export function crowStruck(G, e, how) {
  if (e.hp <= 0) {
    dropLoot(G, e);
    G.shots = G.shots.filter((s) => s.src !== e || s.owner !== "foe" || !(s.hold || s.bird));
    return;
  }
  const away = e.x < G.hero.x ? -1 : 1;
  if (!e.wild && wild(e)) {
    e.wild = true;
    G.emit("crowWild", { x: e.x, y: e.y + 0.4 });
  }
  if (how === "parry") {
    e.vx *= -0.22;
    e.vy = 5;
    fell(G, e);
  } else if (e.mode === "down" || e.mode === "stall") {
    e.vx = away * 2.6;
    if (++e.took >= CROW.blows) rises(G, e, away);
  } else {
    // struck out of the air by something else than a parry: that was one of the two blows
    if (how === "bounce" || how === "stomp" || how === "dive") e.shy = G.t + CROW.shy;
    e.vx = away * 2;
    e.vy = 2;
    fell(G, e, how === "reflect" || how === "counter" ? 0 : 1);
  }
}

/** What next? The first attack of a crow is always the plain dive, so it can be learned. */
function chooses(G, e, overInk) {
  const first = !e.struck;
  e.struck = true;
  e.passes = overInk || first ? 1 : e.wild ? 3 : Math.random() < (e.fierce ? 0.65 : 0.4) ? 2 : 1;
  if (!first && !overInk && G.hero.ground) {
    if (e.wild && !e.flocked && e.maxHp > CROW.hp.first) {
      e.flocked = true;
      e.called = false;
      e.caws = 0;
      go(e, "call");
      return;
    }
    const r = Math.random();
    if (r < CROW.fan.odds && e.last !== "ruffle") {
      e.last = "ruffle";
      go(e, "ruffle");
      G.emit("crowRuffle", { x: e.x, y: e.y });
      return;
    }
    if (r > 1 - CROW.bluff.odds && e.last !== "bluff") {
      e.last = "bluff";
      const d = Math.hypot(G.hero.x - e.x, G.hero.y - e.y) || 1;
      e.vx = ((G.hero.x - e.x) / d) * 12;
      e.vy = ((G.hero.y + 1 - e.y) / d) * 12;
      e.face = e.vx < 0 ? -1 : 1;
      go(e, "bluff");
      G.emit("crowBluff", { x: e.x, y: e.y });
      return;
    }
  }
  e.last = "swoop";
  go(e, "aim");
  // on the later pages it holds its dive a shorter or a longer moment, so the beat has to be read
  e.aimFor = e.fierce ? [0.44, 0.58, 0.95][Math.floor(Math.random() * 3)] : PACE.crow.aim;
  G.emit("crowCaw", { x: e.x, y: e.y });
}

/** The feathers: a fan of three at once, or, on the later pages, hung in the air and let go one after the other. */
function throwsFan(G, e, hc) {
  const F = CROW.fan,
    a = Math.atan2(hc.y - e.y, hc.x - e.x);
  for (let i = 0; i < F.n; i++) {
    const k = i - (F.n - 1) / 2;
    const base = { kind: "gold", feather: true, src: e, r: 0.24, life: 4 };
    if (e.fierce)
      shoot(G, {
        ...base,
        x: e.x + k * 0.9,
        y: e.y + 0.9 - Math.abs(k) * 0.35,
        vx: 0,
        vy: 0,
        hold: G.t + 0.34 + i * F.gap,
        lit: true,
        speed: F.speed + 1,
      });
    else
      shoot(G, {
        ...base,
        x: e.x,
        y: e.y + 0.2,
        vx: Math.cos(a + k * F.spread) * F.speed,
        vy: Math.sin(a + k * F.spread) * F.speed,
      });
  }
  G.emit("crowFan", { x: e.x, y: e.y });
}

/** The flock: they gather in a row at the edge of the page and come through one after the other, always in one beat. */
function flock(G, e, hc) {
  const F = CROW.call,
    n = e.fierce ? F.fierce : F.n,
    dir = e.x < hc.x ? 1 : -1; // (from the other side than the one that called)
  for (let i = 0; i < n; i++)
    shoot(G, {
      kind: "gold",
      bird: true,
      ghost: true,
      src: e,
      n: i,
      r: 0.3,
      life: 6,
      x: hc.x + dir * (F.off - i * 0.75),
      y: hc.y + 1.5 + i * 0.55,
      vx: 0,
      vy: 0,
      hold: G.t + 0.5 + i * F.gap,
      lit: true,
      speed: F.speed,
      // (only the last of them is sent back at the one that called; the others burst into feathers)
      bursts: i < n - 1,
    });
  e.till = 0.5 + n * F.gap + 0.5;
  G.emit("flock", { x: hc.x + dir * F.off, y: hc.y + 2, n });
}

export function updateCrow(G, e, dt, { hc, hb, resting, seen, taken }) {
  const h = G.hero,
    dx = hc.x - e.x,
    dy = hc.y - (e.y + e.h / 2);
  const T = CROW;
  e.mt += dt;
  if (e.perch === undefined) e.perch = groundUnder(G, e.home.x, e.home.y, 6);
  // the ink's gold burns in the wings while a blow is coming, and only then
  if (e.mode !== "aim" && e.mode !== "swoop" && e.mode !== "ruffle") e.lit = 0;
  if (e.loot) {
    e.loot.x = e.x + e.face * 0.62;
    e.loot.y = e.y + 0.42;
  }
  const overInk = !h.ground && groundUnder(G, h.x, h.y, 8) === null;

  switch (e.mode) {
    // nobody about: it sits on the ground under its place, or hangs over it where there is only ink
    case "perch":
      e.vx = e.vy = 0;
      if (Math.abs(dx) < T.see && Math.abs(dy) < 7) {
        e.vy = 7;
        e.cd = 0.7;
        e.side = dx > 0 ? -1 : 1;
        go(e, "stalk");
        G.emit("crowTakeoff", { x: e.x, y: e.y });
      }
      break;
    case "hover":
    case "return": {
      if (Math.abs(dx) < T.see && Math.abs(dy) < 7) {
        e.side = dx > 0 ? -1 : 1;
        go(e, "stalk");
        break;
      }
      const sits = e.perch !== null && Math.abs(dx) > T.see + 1.5;
      const x = e.home.x + (sits ? 0 : Math.sin(e.t * 1.3) * 0.8),
        y = sits ? e.perch : e.home.y + Math.sin(e.t * 2.6) * 0.3;
      steer(e, x, y, dt);
      fly(G, e, dt);
      if (Math.abs(e.vx) > 0.5) e.face = e.vx < 0 ? -1 : 1;
      if (sits && Math.abs(e.x - x) < 0.3 && Math.abs(e.y - y) < 0.12) {
        e.y = y;
        go(e, "perch");
      }
      break;
    }
    case "stalk": {
      if (Math.abs(hc.x - e.home.x) > T.leash + 6 || Math.abs(dy) > 11) {
        // (it doesn't follow for ever, and never keeps what it took)
        dropLoot(G, e);
        go(e, "return");
        break;
      }
      // round and round out of reach, changing sides over Kit's head now and then
      e.turnIn = (e.turnIn ?? 2) - dt;
      if (e.turnIn < 0) {
        e.turnIn = 1.8 + Math.random() * 1.8;
        e.side = -e.side;
      }
      const x = clamp(hc.x + e.side * (T.side + Math.sin(e.t * 1.7) * 0.9), e.home.x - T.leash, e.home.x + T.leash),
        near = Math.max(0, 1 - Math.abs(dx) / 2.5); // (higher still while it crosses over)
      const y = hc.y + T.over + near * 1.1 + Math.sin(e.t * 2.6) * 0.45;
      steer(e, x, y, dt);
      fly(G, e, dt);
      e.face = dx < 0 ? -1 : 1;
      e.cd -= dt;
      if (e.cd <= 0 && !taken && !resting && seen && Math.abs(dx) < 9 && Math.abs(dx) > 2 && Math.abs(dy) < 7)
        chooses(G, e, overInk);
      break;
    }
    case "aim": {
      // it draws itself back and up, like a tail before the stroke
      const back = e.mt < e.aimFor ? 1.7 : 0;
      e.vx = (-e.face * back - e.vx) * Math.min(1, 10 * dt) + e.vx;
      e.vy = (back * 0.5 - e.vy) * Math.min(1, 10 * dt) + e.vy;
      fly(G, e, dt);
      e.face = dx < 0 ? -1 : 1;
      e.lit = Math.min(1, e.mt / e.aimFor);
      const jumping = !h.ground && !h.gliding && !h.glided;
      if (e.mt <= e.aimFor) break;
      if (!seen) {
        // the player lost sight of it while it took aim: it circles back up rather than strike unseen
        e.cd = 0.4;
        go(e, "stalk");
      } else if (!jumping || e.mt > e.aimFor + WAIT) {
        // a glide is slow and straight, so it aims at where Kit will be: it really arrives, and always in the
        // same beat, which is what makes it something to parry
        const speed = PACE.crow.speed,
          at = { x: hc.x, y: hc.y };
        if (h.gliding) at.x += h.vx * Math.min(0.5, Math.hypot(at.x - e.x, at.y - e.y) / speed);
        const d = Math.hypot(at.x - e.x, at.y - e.y) || 1;
        e.vx = ((at.x - e.x) / d) * speed;
        e.vy = ((at.y - e.y) / d) * speed;
        e.face = e.vx < 0 ? -1 : 1;
        e.arrive = d / speed;
        e.slipped = e.hit = false;
        go(e, "swoop");
        G.emit("swoop", { x: e.x, y: e.y });
      }
      break;
    }
    case "swoop": {
      const past = e.mt > (e.arrive ?? 0.5) + 0.03;
      e.lit = past ? 0 : 1;
      // it pulls up out of the dive, and at the ground at the latest, instead of flying into it
      if (past) e.vy = Math.min(11, e.vy + T.climb * dt);
      if (isSolid(G.L, Math.floor(e.x + e.vx * dt), Math.floor(e.y + e.vy * dt))) {
        e.vy = Math.max(e.vy, 5);
        e.arrive = Math.min(e.arrive ?? 0.5, e.mt);
      }
      fly(G, e, dt);
      if (!e.hit && !e.slipped && e.mt < (e.arrive ?? 0.5) + 0.16) {
        // a swooping crow glints gold: a perfect parry knocks it out of the air
        if (tryParry(G, e.x, e.y + 0.35, 1.5)) {
          hurtFoe(G, e, 1, "parry");
          return;
        }
        if (overlap(hb, boxOf(e))) {
          const slips = !!h.dodge;
          if (hurtHero(G, 1, e)) {
            e.hit = true;
            e.passes = 0; // (it has what it came for)
            snatch(G, e);
          } else if (slips) e.slipped = true;
        }
      }
      if (e.slipped && (e.x - h.x) * Math.sign(e.vx) > 0.6) {
        // it struck at nothing: wings flung wide, it hangs there with its back to Kit
        e.vx *= 0.12;
        e.vy = 1;
        e.took = 0;
        go(e, "stall");
        G.emit("crowStall", { x: e.x, y: e.y });
        break;
      }
      if (e.mt > (e.arrive ?? 0.5) + 0.3 || e.mt > 1.1) {
        e.passes = (e.passes ?? 1) - 1;
        if (e.passes > 0 && !resting && Math.abs(hc.x - e.home.x) < T.leash + 3) {
          go(e, "bank");
          G.emit("crowBank", { x: e.x, y: e.y });
        } else {
          e.cd = between(e.wild ? T.furyRest : T.rest);
          e.side = dx > 0 ? -1 : 1;
          go(e, "stalk");
        }
      }
      break;
    }
    case "bank":
      // over on one wing, and round again
      e.vx *= Math.pow(0.004, dt);
      e.vy += ((e.y < hc.y + 1.9 ? 6 : 0) - e.vy) * Math.min(1, 9 * dt);
      fly(G, e, dt);
      if (e.mt > T.bank * 0.5) e.face = dx < 0 ? -1 : 1;
      if (e.mt > T.bank) {
        go(e, "aim");
        e.aimFor = T.again;
        G.emit("crowGlint", { x: e.x, y: e.y });
      }
      break;
    case "bluff": {
      // straight at Kit, unlit, and up at the last moment: over the head and down from the other side
      const near = Math.hypot(dx, dy) < T.bluff.stop || e.mt > 0.55;
      if (near) e.pull = true;
      if (e.pull) e.vy = Math.min(11, e.vy + T.climb * 1.7 * dt);
      fly(G, e, dt);
      if (e.mt > 0.75 || (e.pull && e.y > hc.y + T.over)) {
        e.pull = false;
        e.face = dx < 0 ? -1 : 1;
        go(e, "aim");
        e.aimFor = T.again + 0.08;
        G.emit("crowGlint", { x: e.x, y: e.y });
      }
      break;
    }
    case "ruffle":
      e.vx *= Math.pow(0.02, dt);
      e.vy *= Math.pow(0.02, dt);
      fly(G, e, dt);
      e.face = dx < 0 ? -1 : 1;
      e.lit = Math.min(1, e.mt / T.fan.wind);
      if (e.mt > T.fan.wind) {
        if (seen) throwsFan(G, e, hc);
        e.vx = -e.face * 4;
        e.vy = 3;
        e.cd = between(e.wild ? T.furyRest : T.rest) + (e.fierce ? T.fan.gap * T.fan.n : 0.3);
        go(e, "stalk");
      }
      break;
    case "call": {
      e.face = dx < 0 ? -1 : 1;
      if (!e.called) {
        steer(e, e.x, hc.y + T.over + 0.6, dt);
        fly(G, e, dt);
        if (e.mt > e.caws * 0.3 && e.caws < 3) {
          e.caws++;
          G.emit("crowCall", { x: e.x, y: e.y + 0.4, n: e.caws, face: e.face });
        }
        if (e.mt > T.call.wind) {
          e.called = true;
          e.mt = 0;
          flock(G, e, hc);
        }
        break;
      }
      steer(e, hc.x - Math.sign(dx || 1) * (T.side + 0.6), hc.y + T.over + 0.8, dt);
      fly(G, e, dt);
      if (e.mt > e.till) {
        e.cd = between(T.rest);
        go(e, "stalk");
      }
      break;
    }
    case "stall":
      e.vy -= 5 * dt;
      e.vx *= Math.pow(0.05, dt);
      fly(G, e, dt);
      if (e.mt > T.stall) rises(G, e, e.face);
      break;
    case "down": {
      e.vy -= 34 * dt;
      e.vx *= Math.pow(e.landed ? 0.02 : 0.5, dt);
      const hit = move(G.L, e, dt, { platforms: G.platforms, extraSolid: G.extraSolid });
      if (hit.ground && !e.landed) {
        e.landed = true;
        e.mt = 0;
        G.emit("crowLand", { x: e.x, y: e.y });
      }
      if (cellAt(G.L, Math.floor(e.x), Math.floor(e.y)) === "w") {
        G.emit("crowSplash", { x: e.x, y: e.y + 0.4 });
        hurtFoe(G, e, 99, "ink");
        return;
      }
      if (e.landed && e.mt > T.down) rises(G, e, dx < 0 ? 1 : -1);
      break;
    }
    case "up":
      e.vy *= Math.pow(0.03, dt);
      e.vx *= Math.pow(0.2, dt);
      fly(G, e, dt);
      if (e.mt > FREE) {
        e.side = e.x < hc.x ? -1 : 1;
        e.cd = between(e.wild ? T.furyRest : T.rest);
        go(e, "stalk");
      }
      break;
  }
}
