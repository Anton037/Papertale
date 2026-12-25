// The wardens: big knots of ink that bar a page's way with a curtain of ink until they are beaten. A duel to be read:
// gold lunges in strings with uneven beats (parry each one), a violet slam (jump or slip it), and gold spit at range.
// Blades mostly glance off its guard; every parry cracks it, and once the guard breaks it stands open.
// What each page's warden fights with, and what it does instead of all this, is in kits.js.
import { move, overlap, boxOf, isSolid } from "./world.js";
import { hurtHero, stunHero, C } from "./hero.js";
import { tryParry, shoot } from "./foes.js";
import { KITS, floorOf } from "./kits.js";

export const WARDEN = {
  hp: 50,
  hpFierce: 75,
  guard: 3, // parries that break its guard
  guardFierce: 4,
  open: 1.15, // how long it stands open once the guard breaks...
  blows: 5, // ...or until this many blows have landed
  rest: 0.55, // the breath after a move: blades bite then too
  walk: 2.4,
  lunge: 16,
  lungeLen: 0.38,
  slamWind: 0.55,
  slamAir: 0.5,
  sight: 13,
};
// the wind-ups of each string: an even beat is easy to mash, so most have one long or short one in them
const STRINGS = [[0.55], [0.55, 0.42], [0.55, 0.75], [0.8]];
const STRINGS_FIERCE = [
  [0.5, 0.36],
  [0.5, 0.7, 0.36],
  [0.45, 0.36, 0.36],
  [0.8, 0.36],
  [0.45, 0.36, 0.75],
];
const pickOf = (list) => list[Math.floor(Math.random() * list.length)];

export function wardenStats(fierce, style = "sword") {
  const K = KITS[style];
  const hp = Math.round((fierce ? WARDEN.hpFierce : WARDEN.hp) * (K.hp || 1));
  return {
    w: 1.5,
    h: 1.7,
    hp,
    maxHp: hp,
    guard: 0,
    maxGuard: (fierce ? WARDEN.guardFierce : WARDEN.guard) + (K.guard || 0),
    mode: "wait",
    mt: 0,
    fierce,
    style,
    first: style, // (what it came with: a general changes)
  };
}

/** Standing off its ground (on another ledge, or by the page mark) nobody can be reached by a warden. */
const offGround = (e, x) => x < e.range.lo - 0.8 || x > e.range.hi + 0.8;

/** How much of a blow gets through: all of it while it is open, a scratch while it is on guard. */
export function wardenTakes(e, n, how, x = e.x) {
  if (how === "fall") return n;
  if (e.mode === "tumble" || e.mode === "fallen") return 0; // (nobody strikes a monk who is down)
  if (e.mode === "open" || (e.mode === "rest" && !e.struck)) {
    // only so many blows fit into an opening: then it shakes Kit off (in updateWarden)
    e.took = (e.took || 0) + 1;
    return n;
  }
  if (how === "counter") return 6;
  if (how === "parry" || how === "reflect" || how === "wave") return 2;
  if (how === "draw") return e.mode === "stalk" ? 0 : 3;
  // (off its ground its moves don't reach, and neither does a blade)
  if (offGround(e, x)) return 0;
  return KITS[e.style].skin || 1;
}

/** Hacking at its guard is read too: the second blow in a row is turned aside, and a lunge follows Kit's stagger. */
export function wardenReads(G, e, how) {
  // (its own arrows and drum beats, sent back, are parries like any other)
  if (KITS[e.style].echo && how === "reflect" && e.mode !== "open" && e.hp > 2) crack(G, e);
  if (e.mode !== "stalk" || ["parry", "reflect", "counter", "stomp", "wave"].includes(how)) return false;
  const again = G.t - (e.blow ?? -9) < 1.1;
  e.blow = G.t;
  // (a great stroke it has seen coming all along is parried at once)
  const great = how === "draw" && (G.hero.x - e.x) * e.face > 0;
  if (!great && (!again || G.hero.inv > 0)) return false;
  e.blow = -9;
  stunHero(G, e);
  G.emit("foeParry", { x: e.x + e.face * 0.9, y: e.y + 1.2 });
  e.str = [0.68];
  e.n = 0;
  e.last = "string";
  windUp(G, e, "wind", "gold");
  return true;
}

export function set(e, mode) {
  e.took = 0;
  e.mode = mode;
  e.mt = 0;
}

/** Enough blows have landed: it throws Kit off and is at it again. */
function shakeOff(G, e) {
  const h = G.hero,
    dir = h.x < e.x ? -1 : 1;
  e.face = dir;
  if (h.ground) h.vx = dir * 7;
  set(e, "stalk");
  e.cd = 0.1;
  G.emit("breakOut", { x: e.x, y: e.y + 0.9, dir });
}

/** It begins something, and shows the colour of it. */
export function windUp(G, e, mode, kind) {
  set(e, mode);
  e.glint = kind;
  G.emit("windup", { x: e.x, y: e.y + 1.3, kind });
}

export function crack(G, e) {
  e.guard++;
  G.emit("guard", { x: e.x, y: e.y + e.h + 0.5, n: e.guard, of: e.maxGuard });
  if (e.guard < e.maxGuard) return false;
  e.guard = 0;
  e.str = null;
  e.glint = null;
  e.vx = -e.face * 5;
  set(e, "open");
  G.emit("guardBreak", { x: e.x, y: e.y + e.h * 0.6 });
  return true;
}

/** Kit has gone right through it: it draws itself up again. (A monk is swept off its floor by it.) */
export function wardenWorded(G, e, dir) {
  e.glint = e.str = null;
  e.hitOnce = true;
  // (what it was in the middle of is over: a chain still on its way back made the next throw one that never left the
  // hand, and a general struck as it changed weapons kept the sword for good)
  e.back = e.again = false;
  e.out = 0;
  if (e.arms) e.style = e.arms;
  if (KITS[e.style].modes?.shoved) {
    const floor = floorOf(e);
    e.x = dir > 0 ? floor.hi + 0.05 : floor.lo - 0.05;
    set(e, "shoved");
    return;
  }
  e.vx = 0;
  set(e, "stalk");
  e.cd = 1;
}

export function updateWarden(G, e, dt, { hc, hb, resting, seen, hurtFoe }) {
  const h = G.hero,
    W = WARDEN;
  const dx = h.x - e.x;
  const inArena = h.x > e.range.lo - 7 && h.x < e.range.hi + 5 && Math.abs(h.y - e.y) < 6;
  e.mt += dt;
  e.vy -= C.G * dt;
  const near = Math.abs(dx);
  const turn = () => (e.face = dx < 0 ? -1 : 1);
  const slow = () => (e.vx *= Math.pow(0.002, dt));
  const K = KITS[e.style];
  const touches = () => overlap(hb, boxOf(e));
  const ctx = { G, e, dt, h, hc, near, turn, slow, touches, hurtFoe };
  if (e.mode === "stalk") Object.assign(e, { hitsAt: G.stats.hits, spared: false });
  // (standing off its ground, where its moves can't come, is no way to open it)
  if (!["wait", "stalk", "rest", "open"].includes(e.mode) && offGround(e, h.x)) e.spared = true;
  e.struck = e.spared || G.stats.hits > e.hitsAt;
  e.vaultCd = Math.max(0, (e.vaultCd || 0) - dt);
  if (K.turns && e.mode !== "swap" && e.mode !== "leap") K.turns(ctx);
  switch (e.mode) {
    case "wait":
      slow();
      turn();
      if (inArena && !resting && near < W.sight && seen(e)) {
        set(e, "stalk");
        e.cd = 0.5;
        G.emit("wardenWake", { x: e.x, y: e.y + e.h, name: K.name });
      }
      break;
    case "stalk": {
      turn();
      if (!inArena || resting) {
        // the duel is off (or waits, while the hero rests at a mark): it goes back to its post and knits itself together
        const home = e.home.x - e.x;
        e.vx = Math.abs(home) > 0.3 ? Math.sign(home) * W.walk : 0;
        if (e.mt > 2.5) {
          e.hp = e.maxHp;
          e.guard = e.falls = 0;
          e.style = e.first;
          e.arms = null;
          set(e, "wait");
        }
        break;
      }
      const back = K.keep || 1.6;
      e.vx = near > (K.near || 3) ? e.face * W.walk : near < back ? -e.face * W.walk * 0.7 : 0;
      e.cd -= dt;
      if (e.cd > 0 || resting) break;
      if (K.waits?.(ctx)) break;
      if (K.begin?.(ctx)) break;
      const r = Math.random();
      if (!K.strings && near > 6.5 && r < 0.6) {
        e.n = e.fierce ? 3 : 2;
        e.wait = 0.5;
        e.glint = "gold";
        G.emit("windup", { x: e.x, y: e.y + 1.3, kind: "gold" });
        set(e, "spit");
      } else if (!K.strings && r < 0.28 && e.last !== "slam") {
        e.last = "slam";
        e.glint = "violet";
        G.emit("windup", { x: e.x, y: e.y + 1.3, kind: "violet" });
        set(e, "crouch");
      } else {
        e.last = "string";
        e.str = pickOf(e.fierce || e.falls ? K.stringsFierce || STRINGS_FIERCE : K.strings || STRINGS);
        e.n = 0;
        windUp(G, e, "wind", "gold");
      }
      break;
    }
    case "wind":
      slow();
      if (e.mt < e.str[e.n] - 0.12) turn();
      if (e.mt >= e.str[e.n]) {
        e.hitOnce = false;
        e.vx = e.face * (K.lunge || W.lunge);
        set(e, "lunge");
        G.emit("lunge", { x: e.x, y: e.y, dir: e.face, big: true });
      }
      break;
    case "lunge": {
      e.vx = e.face * (K.lunge || W.lunge);
      const gone = (e.x - h.x) * e.face > 1.6; // past the hero
      if (!e.hitOnce && !gone && tryParry(G, e.x - e.face * 0.2, e.y + 0.8, 2)) {
        hurtFoe(G, e, 2, "parry");
        if (e.dead) return;
        if (K.parried?.(ctx)) break;
        if (crack(G, e)) break;
        e.hitOnce = true;
        e.vx = -e.face * 7;
        next(G, e);
        break;
      }
      // (it went through a Kit still reeling from the last blow: that is no answer either)
      if (!e.hitOnce && touches() && h.inv > 0 && !h.dodge) e.spared = true;
      if (!e.hitOnce && touches() && hurtHero(G, 1, { x: e.x, y: e.y, kind: "gold", by: e })) e.hitOnce = true;
      const edge = e.face > 0 ? e.x > e.range.hi + 1 : e.x < e.range.lo - 1;
      if (e.mt > (K.lungeLen || W.lungeLen) || edge) next(G, e);
      break;
    }
    case "crouch":
      slow();
      turn();
      if (e.mt >= W.slamWind) {
        const to = Math.max(e.range.lo, Math.min(e.range.hi, h.x));
        e.vx = (to - e.x) / W.slamAir;
        e.vy = (C.G * W.slamAir) / 2;
        set(e, "leap");
        G.emit("vault", { x: e.x, y: e.y });
      }
      break;
    case "leap":
      break; // (lands below)
    case "spit":
      slow();
      turn();
      e.wait -= dt;
      if (e.wait <= 0) {
        const sx = e.x + e.face * 0.7,
          sy = e.y + 1.1;
        const d = Math.hypot(hc.x - sx, hc.y - sy) || 1;
        shoot(G, { x: sx, y: sy, vx: ((hc.x - sx) / d) * 11, vy: ((hc.y - sy) / d) * 11, kind: "gold", src: e });
        G.emit("spit", { x: sx, y: sy, kind: "gold" });
        e.wait = Math.random() < 0.4 ? 0.7 : 0.38;
        if (--e.n <= 0) rest(e);
      }
      break;
    case "rest":
      slow();
      if (e.took > 1) shakeOff(G, e);
      else if (e.mt > W.rest * (e.fierce ? 0.8 : 1)) {
        set(e, "stalk");
        e.cd = 0.15 + Math.random() * 0.4;
      }
      break;
    case "open":
      slow();
      if (e.took >= W.blows) shakeOff(G, e);
      else if (e.mt > W.open) {
        set(e, "stalk");
        e.cd = 0.3;
      }
      break;
    default:
      K.modes[e.mode]?.(ctx);
  }
  const was = e.vy;
  const hit = move(G.L, e, dt, { platforms: G.platforms, extraSolid: G.extraSolid });
  e.landed = !!hit.ground;
  // it never leaves its ground: over the end of it there is nothing to stand on
  e.x = Math.max(e.range.lo - 1.2, Math.min(e.range.hi + 1.2, e.x));
  if (e.mode === "leap" && hit.ground && was < 0) {
    e.vx = 0;
    e.glint = null;
    G.emit("bossLand", { x: e.x, y: e.y });
    const wave = { x0: e.x - 2.6, x1: e.x + 2.6, y0: e.y, y1: e.y + 0.9 };
    if (overlap(hb, wave)) hurtHero(G, 1, { x: e.x, y: e.y, kind: "violet", by: e });
    rest(e);
  }
}
export function rest(e) {
  e.glint = null;
  e.str = null;
  set(e, "rest");
}
/** The next lunge of the string, or the breath after the last. */
export function next(G, e) {
  if (e.str && ++e.n < e.str.length) windUp(G, e, "wind", "gold");
  else rest(e);
}

/** The curtain of ink a warden holds shut: at the far end of its ground, from the floor up. */
export function curtainFor(L, e, x) {
  let y = Math.floor(e.y);
  while (isSolid(L, x, y)) y++;
  while (y > 0 && !isSolid(L, x, y - 1)) y--;
  return { x, y, open: false, warden: e };
}
