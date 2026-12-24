// The inkfolk: paper people the Hush has soaked, who stand upright and fight like duelists. They come in classes, and
// each asks for one thing more than the last:
//  - the footman has no guard at all: read its one slow cut, or simply be quicker.
//  - the shield stops every blow from the front, and does nothing else: parry its strike, get behind it, or stomp it.
//  - the lancer has the longer reach and hops back out of Kit's: parry the thrust, then close in while it is open.
//  - the blade holds a guard: the first blow glances off it, the next is parried, and Kit reels for a moment while the
//    answer is already on its way.
//  - the master parries everything, from any side, and attacks in fast strings. Only one thing breaks it: three of its
//    attacks parried in a row. Then it stands stunned for a good while.
// Every strike flashes its colour (gold: parry, violet: jump or slip) the same moment before it lands. What varies is
// how long the weapon is held before that: the flash is to be trusted, the pose is not.
import { move, overlap } from "./world.js";
import { hurtHero, stunHero, C } from "./hero.js";
import { tryParry, shoot } from "./foes.js";

export const DUEL = {
  flash: 0.36, // from the flash to the strike, always
  flashViolet: 0.42,
  active: 0.1, // how long a strike is out
  rest: 0.55, // the breath after a string: every blow lands
  open: 1, // how long a parry leaves it open
  stomped: 0.75,
  block: 1.1, // a second blow into the guard within this time is parried
  riposte: 0.3, // the pause before the answer's flash (it ends just after Kit's stagger does)
  notice: 11,
  leash: 9, // how far from its post it follows
  knit: 4, // left alone this long, it is whole again
  dash: 15,
  poise: 3, // this many of a master's attacks parried in a row break its guard
  broken: 2.3, // ...and leave it stunned this long
  settle: 7, // left without a parry this long, it has its balance back
};
// `guard`: what becomes of a blow it sees coming; `flash`: a master's is shorter than everyone else's; `stride`: how
// fast it steps into a strike; `stroll`: it walks its ground while nobody is about
const TYPES = {
  footman: { hp: 5, hpFierce: 7, far: 1.9, walk: 2.4, reach: 1.7, guard: "none", rest: 0.8, stroll: 1.2 },
  shield: { hp: 9, hpFierce: 12, far: 2, walk: 2.1, reach: 1.7, guard: "block" },
  blade: { hp: 16, hpFierce: 22, far: 2.6, walk: 3, reach: 2, guard: "parry" },
  lancer: { hp: 13, hpFierce: 18, far: 4.2, walk: 2.8, reach: 3.3, guard: "hop" },
  master: { hp: 36, hpFierce: 44, far: 2.8, walk: 3.6, reach: 2.1, guard: "master", flash: 0.3, stride: 11, rest: 0.4 },
};
/** How long this fighter's weapon flashes before the strike. */
export const flashOf = (e, m) => (m.kind === "violet" ? DUEL.flashViolet : TYPES[e.kind].flash || DUEL.flash);
// the strings: `hold` is how long each strike is held back before its flash
const cut = (hold) => ({ kind: "gold", hold });
const low = { kind: "violet", hold: 0.1, low: true };
const MOVES = {
  footman: [[cut(0.2)], [cut(0.45)]],
  footmanFierce: [[cut(0.2)], [cut(0.4)], [cut(0.2), cut(0.15)]],
  shield: [[cut(0.15)], [cut(0.4)]],
  shieldFierce: [[cut(0.15)], [cut(0.4)], [cut(0.1), cut(0.2)], [low]],
  master: [
    [cut(0.1), cut(0), cut(0)],
    [cut(0.1), cut(0), cut(0.25), cut(0)],
    [cut(0.35), cut(0), cut(0)],
  ],
  masterFierce: [
    [cut(0.1), cut(0), cut(0)],
    [cut(0.05), cut(0.25), cut(0), cut(0)],
    [cut(0.4), cut(0), cut(0)],
    [cut(0.1), cut(0), low, cut(0), cut(0)],
  ],
  blade: [[cut(0.1)], [cut(0.1), cut(0.02)], [cut(0.45)]],
  bladeFierce: [
    [cut(0.1), cut(0.02)],
    [cut(0.1), cut(0.35)],
    [cut(0.05), cut(0), cut(0.3)],
    [cut(0.5)],
    [low],
    [cut(0.1), low],
  ],
  lancer: [[cut(0.12)], [cut(0.12), cut(0.05)], [low]],
  lancerFierce: [[cut(0.12), cut(0.05)], [cut(0.05), cut(0.4)], [low, cut(0.1)], [cut(0.45)]],
};
const DASH = { kind: "gold", hold: 0.15, dash: true };
const RUSH = [DASH, cut(0), cut(0)];
const UPCUT = { kind: "gold", hold: 0, up: true };
const KNIFE = { kind: "gold", hold: 0.1, knife: true };

export const isDuelist = (e) => e.kind in TYPES;

export function duelistStats(kind, fierce) {
  const T = TYPES[kind],
    hp = fierce ? T.hpFierce : T.hp;
  return {
    w: 0.8,
    h: 1.6,
    hp,
    maxHp: hp,
    speed: T.walk, // (it is given a stretch of ground, like every walker)
    fierce,
    mode: "idle",
    mt: 0,
    str: null,
    n: 0,
    glint: null,
    cd: 0,
    // what it has learned about whoever it fights
    read: { blow: -9, flanked: 0, taken: 0 },
    poise: 0, // a master's attacks parried in a row
    poiseT: -9,
    turnT: 0,
    hopCd: 0,
  };
}

const set = (e, mode) => {
  e.mode = mode;
  e.mt = 0;
};
const behind = (e, h) => (h.x - e.x) * e.face < 0;
const attacking = (e) => e.mode === "hold" || e.mode === "flash" || e.mode === "strike";
export const duelBusy = (e) => attacking(e);

/** It stands open: its guard is down and every blow lands. */
function open(G, e, len) {
  e.str = null;
  e.glint = null;
  e.openFor = len;
  set(e, "open");
}

/** A master's attack was parried: its balance goes a step, and with the third it is gone. */
function shake(G, e) {
  e.poise++;
  e.poiseT = G.t;
  G.emit("poise", { x: e.x, y: e.y + 2, n: e.poise, of: DUEL.poise });
  if (e.poise < DUEL.poise) return false;
  e.poise = 0;
  open(G, e, DUEL.broken);
  G.emit("masterDown", { x: e.x, y: e.y + 1 });
  return true;
}

/** Turned aside, and the answer comes at once: Kit reels. */
function riposte(G, e) {
  stunHero(G, e);
  e.read.blow = -9;
  begin(e, e.kind === "master" ? [cut(DUEL.riposte), cut(0), cut(0)] : [cut(DUEL.riposte)]);
  e.vx = 0;
  G.emit("foeParry", { x: e.x + e.face * 0.7, y: e.y + 1 });
}

/** How much of a blow gets through, and what it does about the rest. */
export function duelTakes(G, e, n, how) {
  const h = G.hero,
    guard = TYPES[e.kind].guard;
  if (guard === "master" && how !== "parry" && e.mode !== "open") {
    // there is no side it can be hit from: its own ink sent back costs it its balance, and everything else is parried
    if (how === "counter" || how === "reflect") return (shake(G, e), how === "counter" ? 6 : 2);
    if (how === "slip") return 0;
    if (!attacking(e) && h.inv <= 0) {
      e.face = h.x < e.x ? -1 : 1;
      riposte(G, e);
    } else G.emit("clash", { x: e.x + e.face * 0.6, y: e.y + 0.9 });
    return 0;
  }
  if (how === "parry") return n;
  if (how === "counter" || how === "reflect" || how === "stomp") {
    open(G, e, how === "stomp" ? DUEL.stomped : DUEL.open);
    G.emit("guardDown", { x: e.x, y: e.y + 1.2 });
    return how === "counter" ? 8 : n;
  }
  if (e.mode === "open" || e.mode === "idle") return n;
  if (e.mode === "rest") {
    // a breath, not a gift: two good blows and it is away again
    e.read.taken += n;
    if (e.read.taken >= 4 && e.ground) hop(G, e);
    return n;
  }
  if (guard === "none") {
    // a footman is knocked out of whatever it was about to do, unless its blade is already flashing
    if (e.mode !== "flash" && e.mode !== "strike") {
      e.vx = (e.x > h.x ? 1 : -1) * 5;
      open(G, e, 0.3);
    }
    return n;
  }
  // a slip goes past the blade, it doesn't cut
  if (how === "slip") return 0;
  if (behind(e, h)) {
    // struck in the back: it whips round, sooner each time
    e.read.flanked++;
    e.turnT = Math.max(0.06, 0.34 - e.read.flanked * 0.07);
    return n;
  }
  if (guard === "hop") {
    // out of reach before the blow lands, as long as there is room
    const back = e.x - e.face * 2.4;
    if (!attacking(e) && e.hopCd <= 0 && back > e.range.lo && back < e.range.hi) {
      hop(G, e);
      return 0;
    }
    if (!attacking(e)) return n;
    G.emit("clash", { x: e.x + e.face * 0.6, y: e.y + 0.9 });
    return 0;
  }
  const again = G.t - e.read.blow < DUEL.block;
  e.read.blow = G.t;
  if (guard === "parry" && again && !attacking(e) && h.inv <= 0) {
    // it was waiting for that one
    riposte(G, e);
    return 0;
  }
  if (!attacking(e)) {
    // it gives a step, and waits a moment to see if another blow follows
    e.vx = -e.face * 3;
    e.cd = Math.max(e.cd, 0.35);
  }
  G.emit("clash", { x: e.x + e.face * 0.6, y: e.y + 0.9 });
  return 0;
}

function hop(G, e) {
  e.vx = -e.face * 8.5;
  e.vy = 5;
  e.hopCd = 1.5;
  e.cd = Math.min(e.cd, 0.15); // (and it means to come straight back)
  set(e, "hop");
  G.emit("duelHop", { x: e.x, y: e.y });
}

function begin(e, str) {
  e.str = str;
  e.n = 0;
  set(e, "hold");
}

/** What it does next, from where the hero is and what the hero has just done. */
function choose(G, e, far, dy) {
  const h = G.hero;
  const list = MOVES[e.kind + (e.fierce ? "Fierce" : "")];
  const pick = (l) => l[Math.floor(Math.random() * l.length)];
  const master = e.kind === "master",
    plain = e.kind === "footman" || e.kind === "shield"; // (no tricks: they walk up and swing)
  if (dy > 1.1 && far < 2.4) return [UPCUT];
  // the fan has just closed on nothing: now, before it opens again
  if (!plain && h.parryCd > 0 && far < TYPES[e.kind].reach + 1) return master ? [cut(0), cut(0), cut(0)] : [cut(0)];
  if (far > 7) return [KNIFE];
  if (far > TYPES[e.kind].reach + 1.4) return Math.random() < 0.75 ? (master ? RUSH : [DASH]) : [KNIFE];
  let str = pick(list);
  if (str === e.last) str = pick(list);
  e.last = str;
  return str;
}

export function updateDuelist(G, e, dt, { hc, hb, resting, seen, hurtFoe, taken }) {
  const h = G.hero,
    T = TYPES[e.kind];
  const dx = h.x - e.x,
    far = Math.abs(dx),
    dy = h.y - e.y;
  e.mt += dt;
  e.hopCd -= dt;
  if (h.hurtT > 0) e.poise = 0; // three in a row, or none
  e.vy -= C.G * dt;
  const slow = (k = 0.0005) => (e.vx *= Math.pow(k, dt));
  const turn = () => (e.face = dx < 0 ? -1 : 1);
  // it lets the hero go past the end of its ground, and doesn't follow up or down the page
  const inReach =
    G.state === "play" &&
    Math.abs(dy) < 4.5 &&
    h.x > Math.max(e.range.lo, e.home.x - DUEL.leash) - 5 &&
    h.x < Math.min(e.range.hi, e.home.x + DUEL.leash) + 5;
  let began = false;
  switch (e.mode) {
    case "idle": {
      slow();
      const home = e.home.x - e.x;
      if (Math.abs(home) > (T.stroll ? 3.5 : 0.4)) {
        e.face = Math.sign(home);
        e.vx = e.face * T.walk * 0.7;
      } else if (T.stroll) {
        // it walks its beat, a few steps either way
        const end = e.face > 0 ? Math.min(e.range.hi, e.home.x + 3) : Math.max(e.range.lo, e.home.x - 3);
        if ((end - e.x) * e.face < 0.05) e.face *= -1;
        e.vx = e.face * T.stroll;
      }
      if (e.hp < e.maxHp && e.mt > DUEL.knit) e.hp = e.maxHp;
      if (inReach && !resting && far < DUEL.notice && Math.abs(dy) < 3 && seen(e)) {
        turn();
        set(e, "draw");
        e.vx = 0;
        G.emit("duelSpot", { x: e.x, y: e.y + e.h, kind: e.kind });
      }
      break;
    }
    case "draw":
      slow();
      if (e.mt > 0.45) {
        set(e, "guard");
        e.cd = 0.25;
      }
      break;
    case "guard": {
      if (!inReach || resting) {
        slow();
        // (a hero at rest isn't touched, and one who has left is let go)
        if (e.mt > 1.2) set(e, "idle");
        break;
      }
      if (e.poise && G.t - e.poiseT > DUEL.settle) e.poise = 0;
      if (T.guard === "master") turn();
      if (behind(e, h)) {
        // a slip or a jump past it leaves its back open until it comes about
        if (e.turnT <= 0) e.turnT = Math.max(0.1, 0.34 - e.read.flanked * 0.07);
        e.turnT -= dt;
        if (e.turnT <= 0) turn();
      } else e.turnT = 0;
      // footwork: it holds its own measure, drifting in and out of it, and gives ground to a rush
      const want = T.far + Math.sin(G.t * 1.7 + e.id) * 0.5;
      const step = far > want + 0.3 ? 1 : far < want - 0.5 ? -0.75 : 0;
      const v = Math.sign(dx || 1) * step * T.walk;
      const next = e.x + v * 0.1;
      const lo = Math.max(e.range.lo, e.home.x - DUEL.leash),
        hi = Math.min(e.range.hi, e.home.x + DUEL.leash);
      e.vx = (v < 0 && next < lo) || (v > 0 && next > hi) ? 0 : v;
      e.cd -= dt;
      const air = !h.ground && far < 2.4 && dy > 1.1;
      // (it waits for a jump to come down, unless the hero is right over its head)
      if (e.cd <= 0 && !taken && !behind(e, h) && (h.ground || air || far > 5) && h.hurtT <= 0 && seen(e)) {
        // (a plain fighter walks up to its measure before it swings)
        if ((e.kind === "footman" || e.kind === "shield") && far > T.reach + 0.9) break;
        const str = choose(G, e, far, dy);
        begin(e, str);
        began = true;
      }
      break;
    }
    case "hop":
      if (e.mt > 0.12 && e.ground) {
        e.vx = e.read.taken = 0;
        set(e, "guard");
      }
      break;
    case "hold": {
      const m = e.str[e.n];
      slow();
      if (!m.up) turn();
      // whoever opens the fan too soon is made to wait: it holds the blow until the fan has shut (once a string)
      if (e.fierce && h.parry && !e.baited && e.mt > m.hold - 0.05) {
        e.baited = true;
        e.mt = Math.min(e.mt, m.hold - 0.22);
      }
      if (e.mt >= m.hold) {
        e.glint = m.kind;
        set(e, "flash");
        G.emit("windup", { x: e.x, y: e.y + 1.2, kind: m.kind });
      }
      break;
    }
    case "flash": {
      const m = e.str[e.n];
      slow();
      const len = flashOf(e, m);
      if (e.mt < len - 0.1) turn();
      if (e.mt < len) break;
      e.hit = false;
      e.dashLen = 0;
      set(e, "strike");
      if (m.knife) {
        const sx = e.x + e.face * 0.6,
          sy = e.y + 1.1,
          d = Math.hypot(hc.x - sx, hc.y - sy) || 1;
        shoot(G, {
          x: sx,
          y: sy,
          vx: ((hc.x - sx) / d) * 13,
          vy: ((hc.y - sy) / d) * 13,
          kind: "gold",
          shard: true,
          src: e,
        });
        G.emit("spit", { x: sx, y: sy, kind: "gold", shard: true });
        e.hit = true;
        break;
      }
      e.dashLen = m.dash ? Math.max(0.06, Math.min(0.34, (far - T.reach * 0.7) / DUEL.dash)) : 0;
      if (m.up) e.vy = 7;
      G.emit(m.dash ? "lunge" : "slashFoe", { x: e.x, y: e.y + 0.9, dir: e.face, low: !!m.low });
      break;
    }
    case "strike": {
      const m = e.str[e.n];
      const len = DUEL.active + e.dashLen;
      // a stride into the blow, but never through the hero
      e.vx =
        (dx * e.face > 1 || !!m.dash) && !m.low && !m.up && !m.knife
          ? e.face * (m.dash ? DUEL.dash : T.stride || 6)
          : 0;
      const past = dx * e.face < -0.6;
      if (past) e.vx = 0;
      if (!e.hit && !m.knife) {
        const tip = m.low ? T.reach + 0.5 : T.reach;
        const box = {
          x0: e.face > 0 ? e.x - 0.2 : e.x - tip,
          x1: e.face > 0 ? e.x + tip : e.x + 0.2,
          y0: e.y + (m.low ? 0 : 0.15),
          y1: e.y + (m.low ? 0.55 : m.up ? 3.2 : 1.6),
        };
        if (overlap(hb, box)) {
          if (m.kind === "gold" && tryParry(G, hc.x + e.face * -0.5, hc.y, 1.45)) {
            hurtFoe(G, e, 2, "parry");
            if (e.dead) return began;
            e.vx = -e.face * 5;
            e.hit = true;
            if (T.guard === "master") {
              if (shake(G, e)) break;
              if (e.n + 1 < e.str.length) follow(e);
              else {
                // its balance is going, so it doesn't wait: the next string is on its way
                again(e);
                e.cd = 0.15;
              }
              break;
            }
            if (e.n + 1 < e.str.length) follow(e);
            else {
              open(G, e, DUEL.open);
              G.emit("guardDown", { x: e.x, y: e.y + 1.2 });
            }
            break;
          }
          if (hurtHero(G, 1, { x: e.x, y: e.y, kind: m.kind })) {
            e.hit = true;
          }
        }
      }
      if (e.mt > len) {
        e.vx *= 0.3;
        if (e.n + 1 < e.str.length) follow(e);
        else {
          e.glint = null;
          e.str = null;
          set(e, "rest");
        }
      }
      break;
    }
    case "rest":
      slow();
      if (e.mt > (T.rest || DUEL.rest) * (e.fierce ? 0.8 : 1)) again(e);
      break;
    case "open":
      slow();
      if (e.mt > e.openFor) again(e);
      break;
  }
  // on guard it is as solid as a wall to someone walking: it has to be slipped, jumped or beaten
  if (h.ground && !h.dodge && !h.dash && Math.abs(dy) < 1 && far < 0.75 && h.vx * dx < 0 && e.mode !== "open") {
    h.x -= h.vx * dt;
    h.vx = 0;
  }
  const lo = e.range.lo,
    hi = e.range.hi;
  const m = move(G.L, e, dt, { platforms: G.platforms, extraSolid: G.extraSolid });
  e.ground = !!m.ground;
  e.x = Math.max(lo, Math.min(hi, e.x));
  return began;
}
function follow(e) {
  e.n++;
  e.glint = null;
  set(e, "hold");
}
function again(e) {
  e.baited = false;
  e.read.taken = 0;
  e.cd = (e.fierce ? 0.3 : 0.5) + Math.random() * 0.6;
  set(e, "guard");
}
