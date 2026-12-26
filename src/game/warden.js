// The wardens: big knots of ink that bar a page's way with a curtain of ink until they are beaten. A duel to be read:
// gold lunges in strings with uneven beats (parry each one), a violet slam (jump or slip it), and gold spit at range.
// Blades mostly glance off its guard; every parry cracks it, and once the guard breaks it stands open.
// What each page's warden fights with, and what it does instead of all this, is in kits.js.
import { fend } from "./fend.js";
import { move, overlap, boxOf, isSolid } from "./world.js";
import { hurtHero, C } from "./hero.js";
import { tryParry, shoot } from "./foes.js";
import { KITS, KIT_BLOWS } from "./kits.js";
import { FLARE, signOf } from "./moves.js";
import { greed, spam } from "./greed.js";
import { bareStep } from "./takes.js";
import { counter, mayCounter } from "./counter.js";
import { thrownBack } from "./duelist.js";

export const WARDEN = {
  hp: 50,
  hpFierce: 75,
  guard: 3, // parries that break its guard
  guardFierce: 4,
  open: 1, // how long it stands open once the guard breaks...
  blows: 5, // ...or until this many blows have landed
  grace: 0.25, // a blow this shortly after an opening has ended only rings: it was on its way already
  rest: 0.55, // the breath after a move: blades bite then too
  walk: 2.4,
  lunge: 16,
  lungeLen: 0.38,
  slamWind: 0.55,
  slamAir: 0.5,
  sight: 13,
};
const between = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));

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
  if (e.mode === "bare") return n;
  if (e.mode === "open" || (e.mode === "rest" && !e.struck)) {
    // only so many blows fit into an opening: then it shakes Kit off (in updateWarden)
    e.took = (e.took || 0) + 1;
    return n;
  }
  if (how === "counter") return 6;
  if (how === "parry" || how === "reflect" || how === "wave") return 2;
  // (off its ground its moves don't reach, and neither does a blade)
  if (offGround(e, x)) return 0;
  // a great stroke finds it in the middle of a move, or not at all; a slip past it leaves a scratch
  if (how === "draw") return e.mode === "stalk" ? 0 : 3;
  return how === "slip" || how === "stomp" ? KITS[e.style].skin || 1 : 0;
}

/**
 * Hacking at its guard. The first blow only rings; the next is turned aside, or strikes the air because the warden is
 * already over Kit's head, and what follows is longer the more of them there were. In the middle of a move it doesn't
 * even look. Returns true if nothing of the blow gets through.
 */
export function wardenReads(G, e, how) {
  const K = KITS[e.style];
  // (its own arrows and drum beats, sent back, are parries like any other)
  if (K.echo && how === "reflect" && e.mode !== "open" && e.hp > 2) crack(G, e);
  if (["parry", "reflect", "counter", "wave", "slip"].includes(how) || e.mode === "wait") return false;
  if (e.mode === "bare" || e.mode === "open" || (e.mode === "rest" && !e.struck)) return false;
  const h = G.hero,
    g = greed(G);
  spam(G);
  const ring = () => {
    fend(G, e, how);
    if (how === "stomp") h.vx = (h.x < e.x ? -1 : 1) * 6;
    return true;
  };
  // (a dash and a stomp get home once in a while, not one after the other)
  if (how === "stomp" && g < 1) return false;
  // (its weapon isn't on its way yet, only raised: that can still come down on whoever swings at it)
  const up = g >= 1 && RAISED.has(e.mode) && e.landed && !signOf(e)?.lit;
  if (e.mode !== "stalk" && !up) return how === "draw" ? false : ring();
  // (a great stroke it has seen coming all along is parried at once)
  const great = how === "draw" && (h.x - e.x) * e.face > 0;
  if (offGround(e, h.x) || !mayCounter(G, e) || (!great && !e.fierce && g < 0.6)) return ring();
  if (!great && G.t < (e.graceTill ?? -9)) return ring();
  if (K.over && !great && !up && how !== "stomp" && Math.random() < K.over * 0.6) {
    if (vault(G, e, h.x + Math.sign(h.x - e.x) * 2.6)) {
      e.strikes = 1 + Math.min(3, Math.floor(g));
      return true;
    }
  }
  if (how === "dash" || how === "draw") thrownBack(G);
  counter(G, e, how);
  return true;
}

const RAISED = new Set(["wind", "brace", "reap", "stamp", "volley", "rain", "aim", "whirl", "spit", "drum"]);

/** Leap to somewhere on its ground without striking anything on the way. False if there is no ground there. */
export function vault(G, e, x, vy = 20, time = 0.55) {
  const to = Math.max(e.range.lo, Math.min(e.range.hi, x));
  if (Math.abs(to - x) > 1.4) return false;
  e.vaultCd = 3.2;
  e.vx = (to - e.x) / time;
  e.vy = vy;
  e.glint = null;
  e.strikes = 0;
  set(e, "vault");
  G.emit("vault", { x: e.x, y: e.y });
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

/**
 * It begins something, and shows what: the colour of it (`kind`), which blow it is (`tell`, see moves.js) and how long
 * that takes (`len`), so that its sign can light up the same time before every blow.
 */
export function windUp(e, mode, kind, tell, len) {
  set(e, mode);
  e.glint = kind;
  e.tell = tell;
  e.windFor = len;
  e.said = false;
}

/** A blow with whatever it has in its hands, held back for `len`. */
export function lunge(G, e, len) {
  e.last = "lunge";
  windUp(e, "wind", "gold", "cut", len);
}

/** How long a blow is held back: the first of an attack takes its time, and none of the others can be counted. */
export function heldFor(e, first) {
  const least = e.fierce ? 0.34 : 0.4;
  if (first) return least + 0.1 + Math.random() * (Math.random() < 0.3 ? 0.4 : 0.15);
  return least + (Math.random() < 0.5 ? 0 : 0.08 + Math.random() * 0.34);
}

/**
 * The next blow of its attack, out of what this kind of warden knows (`knows` in kits.js: how often, the name in BLOWS,
 * and from how near to how far away). Each is chosen only when it is due, by where Kit is by then. False if it knows
 * nothing for that distance.
 */
function strike(G, e, first) {
  const near = Math.abs(G.hero.x - e.x);
  const all = KITS[e.style].knows.filter(([, , lo = 0, hi = 99]) => near >= lo && near <= hi),
    other = all.filter(([, name]) => name === "lunge" || name === "shot" || name !== e.last);
  const can = other.length ? other : all;
  let r = Math.random() * can.reduce((a, [w]) => a + w, 0);
  for (const [w, name] of can)
    if ((r -= w) < 0) {
      e.last = name;
      BLOWS[name](G, e, first);
      return true;
    }
  return false;
}

const BLOWS = {
  lunge: (G, e, first) => lunge(G, e, heldFor(e, first)),
  slam: (G, e) => windUp(e, "crouch", "violet", "slam", WARDEN.slamWind),
  spit(G, e) {
    e.n = e.fierce ? 3 : 2;
    e.wait = 0.5;
    windUp(e, "spit", "gold", "throw", e.wait);
  },
  ...KIT_BLOWS,
};

export function crack(G, e) {
  e.guard++;
  G.emit("guard", { x: e.x, y: e.y + e.h + 0.5, n: e.guard, of: e.maxGuard });
  if (e.guard < e.maxGuard) return false;
  e.guard = e.left = 0;
  e.glint = null;
  e.vx = -e.face * 5;
  set(e, "open");
  G.emit("guardBreak", { x: e.x, y: e.y + e.h * 0.6 });
  return true;
}

/** Kit has gone right through it: it draws itself up again. */
export function wardenWorded(G, e) {
  e.glint = null;
  e.left = e.strikes = 0;
  e.hitOnce = true;
  // (what it was in the middle of is over: a chain still on its way back made the next throw one that never left the
  // hand, and a general struck as it changed weapons kept the sword for good)
  e.back = e.again = false;
  e.out = 0;
  if (e.arms) e.style = e.arms;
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
  if (!["wait", "stalk", "rest", "open", "bare"].includes(e.mode) && offGround(e, h.x)) e.spared = true;
  e.struck = e.spared || G.stats.hits > e.hitsAt;
  e.vaultCd = Math.max(0, (e.vaultCd || 0) - dt);
  if (K.turns && e.mode !== "bare" && e.mode !== "swap" && e.mode !== "leap") K.turns(ctx);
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
          e.guard = 0;
          e.wrath = false;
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
      e.left = between(e.fierce ? K.fierce : K.blows) + (e.wrath ? 1 : 0);
      if (!strike(G, e, true)) e.cd = 0.1; // (not in reach yet)
      break;
    }
    case "wind":
      slow();
      if (e.mt < e.windFor - 0.12) turn();
      if (e.mt >= e.windFor) {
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
        if (crack(G, e)) break;
        e.hitOnce = true;
        e.vx = -e.face * 7;
        next(G, e);
        break;
      }
      // (it went through a Kit still reeling from the last blow: that is no answer either)
      if (!e.hitOnce && touches() && h.inv > 0 && !h.dodge) e.spared = true;
      if (!e.hitOnce && touches() && hurtHero(G, 1, { x: e.x, y: e.y, kind: "gold", by: e, blow: "lunge" }))
        e.hitOnce = true;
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
        if (--e.n <= 0) return void next(G, e);
        e.wait = Math.random() < 0.4 ? 0.7 : 0.38;
        windUp(e, "spit", "gold", "throw", e.wait);
      }
      break;
    case "rest":
      slow();
      if (e.took > 1) shakeOff(G, e);
      else if (e.mt > W.rest * (e.fierce ? 0.8 : 1)) {
        set(e, "stalk");
        e.graceTill = G.t + W.grace;
        e.cd = 0.15 + Math.random() * 0.4;
      }
      break;
    case "open":
      slow();
      if (e.took >= W.blows) shakeOff(G, e);
      else if (e.mt > W.open) {
        set(e, "stalk");
        e.graceTill = G.t + W.grace;
        e.cd = 0.3;
      }
      break;
    case "bare":
      if (bareStep(G, e, dt)) {
        set(e, "stalk");
        e.cd = 0.3;
      }
      break;
    case "counter": // (run by counter.js: this is the end of it)
      set(e, "stalk");
      e.cd = 0.3 + Math.random() * 0.3;
      break;
    case "vault":
      // over Kit's head, and round again as its feet touch the ground
      if (e.mt < 0.1 || !e.landed) {
        if (e.glint) K.modes.vault?.(ctx);
        break;
      }
      e.vx = 0;
      e.glint = null;
      turn();
      e.left = e.strikes || 0;
      e.strikes = 0;
      if (e.left) lunge(G, e, FLARE.gold + 0.06);
      else {
        set(e, "stalk");
        e.cd = 0.25;
      }
      break;
    default:
      K.modes[e.mode]?.(ctx);
  }
  // the moment its sign lights up is the same moment it is heard
  const s = e.said ? null : signOf(e);
  if (s?.lit) {
    e.said = true;
    G.emit("windup", { x: e.x, y: e.y + 1.3, kind: s.kind, tell: s.tell, by: e.style });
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
    if (overlap(hb, wave))
      hurtHero(G, 1, { x: e.x, y: e.y, kind: "violet", by: e, blow: Math.abs(h.x - e.x) < 1 ? "smash" : "wave" });
    next(G, e);
  }
}
export function rest(e) {
  e.glint = null;
  e.left = 0;
  set(e, "rest");
}
/** The next blow of the attack, or the breath after the last. */
export function next(G, e) {
  e.glint = null;
  if (--e.left > 0 && !offGround(e, G.hero.x) && strike(G, e, false)) return;
  rest(e);
}

/** The curtain of ink a warden holds shut: at the far end of its ground, from the floor up. */
export function curtainFor(L, e, x) {
  let y = Math.floor(e.y);
  while (isSolid(L, x, y)) y++;
  while (y > 0 && !isSolid(L, x, y - 1)) y--;
  return { x, y, open: false, warden: e };
}
