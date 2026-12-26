// The inkfolk: paper people the Hush has soaked, who stand upright and fight like duelists. They come in classes, and
// each asks for one thing more than the last:
//  - the footman has no guard at all: read its one slow cut, or simply be quicker.
//  - the shield stops every blow from the front, and does nothing else: parry its strike, get behind it, or stomp it.
//  - the lancer has the longer reach and hops back out of Kit's: parry the thrust, then close in while it is open.
//  - the blade holds a guard: the first blow glances off it, the next is parried, and Kit reels for a moment while the
//    answer is already on its way.
// The elite are fought like any samurai (parry, strike, watch out for the answer), but they last longer, open for less
// and know more:
//  - the storm (master) attacks in strings of three to five, spins into its cuts, and drives up and down again.
//  - the still one fights from the sheath: a draw that hurts twice, held back for any length of time, sometimes after a
//    false start, or a crescent that flies off the blade.
//  - the shade steps through smoke and strikes from Kit's other side, once or twice, and throws its knives in threes.
//  - the oni swings a club: over the head (jump), along the ground (jump), and in between with its fists (parry). It
//    tears stones out of the ground for whoever stays away.
// None of them lets itself be hammered down. The first blow of a rush may land; at the second the fighter catches Kit's
// fan on its weapon and leans in: the blades are locked, and only a parry (or a slip away) wins that.
// No two of a class fight alike either: each has a temper (`TEMPERS`). The bold crowd Kit, the wary slip out of a blow
// and come back into the gap it leaves, the sly pretend, and dash past to strike from behind.
// Every strike flashes its colour (gold: parry, violet: jump or slip) the same moment before it lands. What varies is
// how long the weapon is held before that: the flash is to be trusted, the pose is not.
import { fend } from "./fend.js";
import { move, overlap, isSolid } from "./world.js";
import { hurtHero, C } from "./hero.js";
import { tryParry, shoot } from "./foes.js";
import { crowBusy } from "./crow.js";
import {
  cut,
  low,
  LEAPCUT,
  PASS,
  BASH,
  UPCUT,
  DASH,
  CHARGE,
  KNIFE,
  IAI,
  CRESCENT,
  CRASH,
  STONE,
  tellOf,
  lengthOf,
  nextBlow,
} from "./moves.js";
import { greed, spam } from "./greed.js";
import { bareStep } from "./takes.js";
import { counter, mayCounter } from "./counter.js";

export const DUEL = {
  flash: 0.36, // from the flash to the strike, always
  flashFierce: 0.33, // ...a little quicker on the later pages
  flashViolet: 0.42,
  weight: 0.14,
  active: 0.1, // how long a strike is out
  rest: 0.4, // the breath after a string: every blow lands
  // An opening is a chance for a blow or two, never a kill: it ends after this long, or as soon as `blows` have landed,
  // and then whoever was hit is out of it at once (see breakOut)
  open: 0.54,
  blows: 2,
  press: 1.1, // blows this close together count as one attack
  stomped: 0.5,
  cutOpen: 0.4, // how long a great stroke in mid-blow leaves a foe open
  braced: 3.5, // whoever a stomp or a great stroke has opened doesn't fall for either again for this long
  feet: 3, // a shield swept from its feet watches them for this long
  block: 1.1, // a second blow into the guard within this time is parried
  grace: 0.3, // whoever has just wrenched itself out of an opening is still off its guard: a blow too many only rings
  lock: 0.55, // how long locked blades hold before the foe's blow comes through
  notice: 11,
  leash: 9, // how far from its post it follows
  knit: 4, // left alone this long, it is whole again
  dash: 15,
  eliteOpen: 0.64, // the elite have to be worked for, so their openings are a little longer...
  eliteBlows: 3, // ...and hold one blow more
  vanish: 0.35, // how long the shade is nowhere
  gather: 0.6, // how long the smoke swirls before the shade is there
  form: 0.28, // ...and from when on there is something in it to strike
  stuck: 0.75, // how long the oni's club stays in the ground when it has hit nothing
  turns: 0.55, // between the attack of one and that of the next
  recall: 6, // a trick that has worked on one doesn't work again for this long
  overVy: 15.5, // how hard it jumps to clear Kit's ears
  pinned: 0.8, // how long a spear that was landed on stays down
};
/**
 * How somebody fights, whatever the class. `far`: how much more room it keeps; `wait`: how long it stands between
 * attacks; `dodge`: how often it is out of the way of a blow it sees coming; `fake`: how often it only pretends;
 * `pass`: how often it goes past Kit instead of at it.
 */
const TEMPERS = {
  bold: { far: -0.3, wait: 0.65, dodge: 0.2, fake: 0.08, pass: 0.12 },
  wary: { far: 0.7, wait: 1.1, dodge: 0.6, fake: 0.16, pass: 0.05 },
  sly: { far: 0.2, wait: 0.9, dodge: 0.38, fake: 0.32, pass: 0.3 },
};
const temperOf = (e) => TEMPERS[(e.temper ||= Object.keys(TEMPERS)[(e.id * 7 + Math.floor(e.home.x)) % 3])];
// who is light enough on its feet for that (a shield and an oni are not; a shade is gone in smoke instead)
const LIGHT = { footman: 0.7, blade: 1, lancer: 1, master: 0.6, still: 0.4, shade: 0.8 };
/**
 * How it answers a blow it had left no opening for. `first`: how often the very first such blow is answered at all (it
 * glances off otherwise). `sure`: how often the answer is the one nobody gets out of (counter.js), at the first of them;
 * after that it nearly always is. What is left of the time it leaps over Kit and strikes from behind (`over`), or is a
 * step `away` and back again. `most`: how many blows may follow the answer's first. `turns`: how often a blow it has
 * begun becomes another one while the weapon is still up.
 */
const SKILL = {
  footman: { first: 0.75, sure: 0.75, over: 0, away: 0.45, most: 1, turns: 0, locks: true },
  shield: { first: 0.7, sure: 0.75, over: 0, away: 0, most: 1, turns: 0.06, locks: true },
  lancer: { first: 0.85, sure: 0.8, over: 0.4, away: 0.4, most: 2, turns: 0.12 },
  blade: { first: 0.85, sure: 0.75, over: 0.5, away: 0.25, most: 2, turns: 0.2 },
  shade: { first: 1, sure: 0.5, over: 0, away: 0, most: 0, turns: 0.18 },
  still: { first: 1, sure: 0.75, over: 0.4, away: 0.3, most: 2, turns: 0.18 },
  oni: { first: 0.95, sure: 0.9, over: 0, away: 0, most: 2, turns: 0.2 },
  master: { first: 1, sure: 0.7, over: 0.6, away: 0.2, most: 3, turns: 0.28 },
};
const ELITE = new Set(["master", "still", "shade", "oni"]);
const DART = 17; // how fast a dodge or a quick step is
const DODGE_CD = 1.9; // whoever has just dodged can't do it again for this long

// `guard`: what becomes of a blow it sees coming; `flash`: some are quicker than everyone else; `stride`: how
// fast it steps into a strike; `stroll`: it walks its ground while nobody is about
const TYPES = {
  footman: { hp: 11, hpFierce: 14, far: 1.9, walk: 3.6, reach: 1.7, guard: "none", rest: 0.5, stroll: 1.2 },
  shield: { hp: 12, hpFierce: 16, far: 2, walk: 3.1, reach: 1.7, guard: "block" },
  blade: { hp: 18, hpFierce: 25, far: 2.6, walk: 3.3, reach: 2, guard: "parry" },
  lancer: { hp: 15, hpFierce: 20, far: 4.2, walk: 3, reach: 3.3, guard: "hop" },
  master: { hp: 40, hpFierce: 50, far: 2.8, walk: 3.6, reach: 2.1, guard: "parry", flash: 0.32, stride: 11, rest: 0.3 },
  still: { hp: 34, hpFierce: 42, far: 3.2, walk: 2.6, reach: 2.8, guard: "parry", flash: 0.33, stride: 12, rest: 0.6 },
  shade: { hp: 34, hpFierce: 42, far: 3.2, walk: 3.2, reach: 1.8, guard: "parry", stride: 9 },
  oni: { hp: 46, hpFierce: 52, far: 2.4, walk: 2.2, reach: 2.4, guard: "parry", rest: 0.45, w: 1.1, h: 2.1 },
};
/** How long this fighter's weapon flashes before the strike. */
export const flashOf = (e, m) =>
  // (what comes down out of a leap flashes on the ground and lands when any other blow would)
  (m.leap ? -m.leap : 0) +
  // (a blow with all its weight behind it takes longer to arrive: that is what its sign is there to tell)
  (m.heavy ? DUEL.weight : 0) +
  (m.kind === "violet" ? DUEL.flashViolet : TYPES[e.kind].flash || (e.fierce ? DUEL.flashFierce : DUEL.flash));
const THREE = [0.12, 0, 0.18].map((hold) => ({ kind: "gold", hold, knife: true }));

export const isDuelist = (e) => e.kind in TYPES;

export function duelistStats(kind, fierce) {
  const T = TYPES[kind],
    hp = fierce ? T.hpFierce : T.hp;
  return {
    w: T.w || 0.8,
    h: T.h || 1.6,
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
    steps: 0, // how often a shade has still to go through its smoke
    stuck: false, // the oni's club is in the ground
    turnT: 0,
    hopCd: 0,
    dodgeCd: 0,
    stepCd: 1,
    sawAtk: null, // the last blow of Kit's it has made up its mind about
  };
}

const set = (e, mode) => {
  e.mode = mode;
  e.mt = 0;
};
const behind = (e, h) => (h.x - e.x) * e.face < 0;
const attacking = (e) => e.mode === "hold" || e.mode === "flash" || e.mode === "strike";
export const duelBusy = (e) => attacking(e) || e.mode === "lock" || e.mode === "counter";

/** It stands open: its guard is down and every blow lands (unless it was only `jolted`, not beaten). */
function open(G, e, len, { jolted = false, blows = DUEL.blows } = {}) {
  e.took = 0;
  e.blows = blows;
  e.stomped = false;
  e.jolted = jolted;
  e.str = null;
  e.glint = null;
  e.openFor = len;
  e.stuck = false;
  set(e, "open");
}

/** It has been answered: its guard is down, for as long as that takes with one like it. */
function beaten(G, e, len = ELITE.has(e.kind) ? DUEL.eliteOpen : DUEL.open, word) {
  open(G, e, len, { blows: ELITE.has(e.kind) ? DUEL.eliteBlows : DUEL.blows });
  G.emit("guardDown", { x: e.x, y: e.y + 1.2, word });
}

/** Is somebody else already at Kit? Then nobody answers on top of that: one weapon at a time, so it can be read. */
const othersAt = (G, e) => G.foes.some((o) => o !== e && !o.dead && ((isDuelist(o) && duelBusy(o)) || crowBusy(o)));
/** Is a blow of its on the way, or as good as? (A pretence and a quick step in are followed by one.) */
export const duelDue = (e) =>
  duelBusy(e) || e.mode === "fake" || (!!e.then && (e.mode === "dart" || e.mode === "skip" || e.mode === "over"));

/**
 * It has been hit often enough: it wrenches itself out of the opening, and Kit is pushed off. What comes next depends on
 * who it is, so whoever goes on striking strikes at nothing, or runs into the answer.
 */
function breakOut(G, e) {
  const h = G.hero,
    dir = h.x < e.x ? -1 : 1;
  e.face = dir;
  e.str = e.glint = null;
  e.stuck = e.stomped = false;
  e.graceTill = G.t + DUEL.grace;
  e.press = e.read.taken = 0;
  if (h.ground) h.vx = dir * 6;
  G.emit("breakOut", { x: e.x, y: e.y + 0.9, dir });
  const alone = !othersAt(G, e);
  if (e.kind === "shade") return vanish(G, e, alone ? 1 : 0);
  if (e.kind === "shield" && alone) return begin(e, string(G, e, 1, BASH));
  const more = Math.min(SKILL[e.kind].most, Math.floor(greed(G)));
  if (alone && Math.random() < SKILL[e.kind].over && over(G, e, string(G, e, 1 + more, cut(0.02)))) return;
  const back = !alone || Math.random() < 0.6;
  const then = () => string(G, e, 1 + more, comeback(e));
  if (LIGHT[e.kind] && back && dart(G, e, -dir * 2.4, alone && Math.random() < 0.6 ? then() : null)) return;
  again(e);
  e.cd = alone ? 0.05 : 0.5;
}

/** Room over its head, and ground to come down on behind Kit? Then it can be there in one leap. */
function over(G, e, then) {
  const h = G.hero,
    dir = Math.sign(h.x - e.x) || e.face,
    x = h.x + dir * 1.7;
  if (!e.ground || !h.ground || Math.abs(h.y - e.y) > 0.6 || Math.abs(h.x - e.x) > 4) return false;
  if (x < e.range.lo || x > e.range.hi) return false;
  for (let cx = Math.floor(Math.min(e.x, x)); cx <= Math.floor(Math.max(e.x, x)); cx++)
    for (const up of [2, 3]) if (isSolid(G.L, cx, Math.floor(e.y + 0.1) + up, G.extraSolid)) return false;
  e.str = e.glint = null;
  e.vy = DUEL.overVy;
  e.overV = (x - e.x) / ((2 * DUEL.overVy) / C.G);
  e.overDir = dir;
  e.then = then;
  set(e, "over");
  G.emit("vault", { x: e.x, y: e.y, over: true });
  return true;
}

/** An attack put together on the spot, `n` blows long: each is settled only when it is due, by where Kit is by then. */
function string(G, e, n = lengthOf(e), blow = null) {
  if (e.green) n = 1;
  // (two at once are hard enough to read: each of them keeps it shorter)
  else if (G.foes.some((o) => o !== e && !o.dead && isDuelist(o) && o.mode !== "idle" && Math.abs(o.x - G.hero.x) < 6))
    n--;
  const far = Math.abs(G.hero.x - e.x) - TYPES[e.kind].reach;
  const str = Array.from({ length: Math.max(1, n) }, () => null);
  str[0] = blow || nextBlow(e, 0, null, far, G.def.violet !== false);
  return str;
}

/**
 * Kit has swung at somebody who was standing there with their eyes open. What comes back depends on who it is and on how
 * greedy Kit has been (greed.js): parried, stepped out of, or leapt over, and the answer is on its way each time, with
 * more blows in it the longer that goes on. Always returns 0: nothing of it gets through.
 */
function answer(G, e, how) {
  const h = G.hero,
    K = SKILL[e.kind],
    g = greed(G),
    alone = !othersAt(G, e);
  spam(G);
  e.read.blow = G.t;
  if (h.inv > 0 && how !== "draw") {
    fend(G, e, how);
    return 0;
  }
  if (how === "dash" || how === "draw") thrownBack(G);
  const more = Math.min(K.most, Math.floor(g)); // how many blows follow the first
  // (now and then the first or the second blow is caught blade to blade instead: whoever hammers on loses that too)
  if (alone && K.locks && g < 1.5 && h.ground && how === "slash" && Math.random() > 0.85) {
    lock(G, e);
    return 0;
  }
  if (mayCounter(G, e) && Math.random() < (g < 1 ? K.sure : 0.88)) {
    counter(G, e, how);
    return 0;
  }
  if (e.kind === "shade") {
    vanish(G, e, alone ? 1 + (g > 1 ? 1 : 0) : 0);
    return 0;
  }
  const r = Math.random();
  if (alone && r < K.over && over(G, e, string(G, e, 1 + more, cut(0.02)))) return 0;
  if (r > 1 - K.away && dart(G, e, -e.face * 2.3, alone ? string(G, e, 1 + more, comeback(e)) : null)) return 0;
  if (mayCounter(G, e)) counter(G, e, how);
  else fend(G, e, how);
  return 0;
}

/** How it is back at Kit after a step away. */
const comeback = (e) => (e.kind === "footman" ? DASH : e.kind === "still" ? IAI : LEAPCUT);

/**
 * Whatever way the blows come in, from behind, out of the air or in a rush: two in quick succession are all anybody
 * stands still for.
 */
const AWAY = new Set(["bare", "dart", "skip", "over", "vanish", "open"]);
export function pressed(G, e, how) {
  if (how === "parry" || how === "reflect" || e.hp <= 0) return;
  if (G.t - (e.pressT ?? -9) > DUEL.press) e.press = 0;
  e.pressT = G.t;
  if (++e.press >= DUEL.blows && e.ground && !attacking(e) && !AWAY.has(e.mode)) breakOut(G, e);
}

/** Somebody's body has knocked it off its feet: one blow lands before it has them under it again (the elites only reel). */
export function bowledOver(G, e, dir) {
  if (e.mode === "lock" || e.mode === "vanish" || e.mode === "gather" || e.mode === "open" || e.mode === "bare")
    return false;
  e.then = null;
  e.steps = 0;
  const elite = ELITE.has(e.kind);
  open(G, e, elite ? 0.35 : 0.75, { jolted: elite, blows: 1 });
  e.vx = dir * (elite ? 3 : 5);
  return true;
}

/** Kit has gone right through it, and it still stands: whatever it was about to do is off. */
export function duelWorded(G, e) {
  e.str = e.glint = e.then = null;
  e.stuck = e.baited = e.feinted = false;
  e.steps = 0;
  e.vx = 0;
  e.cd = 1;
  e.press = 0;
  e.read.blow = -9;
  set(e, "guard");
}

/** A second blow right after the first: it catches the fan on its weapon, and the two of them stand blade to blade. */
function lock(G, e) {
  const h = G.hero;
  e.face = h.x < e.x ? -1 : 1;
  e.vx = 0;
  e.str = [{ kind: "gold", hold: 0, locked: true }];
  e.n = 0;
  e.glint = "gold";
  e.read.blow = -9;
  h.atk = h.dash = null;
  h.locked = true;
  set(e, "lock");
  G.emit("bladeLock", { x: (e.x + h.x) / 2, y: e.y + 1 });
}

/** How much of a blow gets through, and what it does about the rest. */
export function duelTakes(G, e, n, how) {
  const h = G.hero,
    guard = TYPES[e.kind].guard,
    sentBack = how === "counter" || how === "reflect" || how === "wave";
  if (how === "parry") return n;
  if (e.mode === "bare") return n; // (nothing holds it up any more)
  if (how === "slash" && (e.mode === "over" || ((e.mode === "dart" || e.mode === "skip") && e.mt < 0.16))) {
    spam(G, 0.5);
    return 0; // (it isn't there any more)
  }
  if (e.mode === "lock" || (attacking(e) && e.str[e.n].locked)) return 0;
  if (e.mode === "vanish" || (e.mode === "gather" && e.mt < DUEL.form)) return 0; // (smoke, so far)
  // (a blow into an opening uses it, it doesn't make it any longer, and only so many fit into one)
  if (e.mode === "open" && !e.jolted) {
    const dmg = how === "counter" ? 6 : n;
    if (++e.took >= e.blows && e.hp > dmg) breakOut(G, e);
    // the second stomp in a row still lands, but it shakes the foe out of the opening the first one made
    else if (how === "stomp" && e.stomped) e.mt = Math.max(e.mt, e.openFor);
    return dmg;
  }
  if (sentBack) {
    beaten(G, e);
    return how === "counter" ? 6 : n;
  }
  if (how === "stomp" || how === "draw") return opener(G, e, n, how);
  if (e.mode === "idle") {
    // taken by surprise, once: it is on guard before the next blow
    e.read.blow = G.t;
    e.face = h.x < e.x ? -1 : 1;
    e.cd = 0.1;
    set(e, "guard");
    return n;
  }
  // (after a string that struck home there is nothing to punish: the guard is up again behind it)
  if (e.mode === "rest" && !(e.hit && !e.green)) {
    // a breath, not a gift: two blows and it is away again
    e.read.taken++;
    if (e.read.taken >= DUEL.blows && e.ground && e.hp > n) breakOut(G, e);
    return n;
  }
  // a slip goes past the blade, it doesn't cut (but a footman has no guard to speak of...
  if (how === "slip") {
    // ...and after the first time it steps out of the way of the next)
    if (guard !== "none" || G.t - (e.brushed ?? -9) < 1.6) return 0;
    e.brushed = G.t;
    return n;
  }
  const committed = e.mode === "flash" || e.mode === "strike";
  if (behind(e, h)) {
    // struck in the back, in the middle of its own blow or for the first time: it whips round, sooner each time. After
    // that it knows where to look
    if ((committed ? greed(G) >= 1 || e.read.flanked > 1 : e.read.flanked > 0 || greed(G) >= 1.5) && !e.green) {
      if (committed) {
        // (too late to turn for it: the blow only rings on the armour)
        spam(G);
        fend(G, e, how);
        return 0;
      }
      e.face = h.x < e.x ? -1 : 1;
      return answer(G, e, how);
    }
    e.read.flanked++;
    spam(G, 0.8);
    e.turnT = Math.max(0.06, 0.28 - e.read.flanked * 0.07);
    return n;
  }
  if (guard === "block" && how === "slash" && !attacking(e)) {
    // a shield covers all of it but the feet, and a full brush coming down on it knocks it aside: each works once
    if (h.atk?.move === "blot" && !e.blotted) {
      e.blotted = true;
      return opener(G, e, n, "draw");
    }
    if (h.atk?.move === "low" && G.t >= (e.feetTill ?? -9)) {
      e.feetTill = G.t + DUEL.feet;
      e.vx = (e.x > h.x ? 1 : -1) * 3;
      open(G, e, 0.3, { jolted: true });
      return n;
    }
  }
  if (attacking(e)) {
    // it goes through with its own blow whatever Kit does: only a parry, a jump or a slip helps against that
    const calm = greed(G) < 1;
    spam(G);
    // (while the weapon is only on its way up, whoever knows how to use one brings it down on that instead)
    if (e.mode === "hold" && !e.green && (e.fierce || guard === "parry" || !calm) && mayCounter(G, e)) {
      if (how === "dash") thrownBack(G);
      counter(G, e, how);
      return 0;
    }
    if (guard === "none" && e.free && calm && !e.fierce) {
      e.free = false;
      return n;
    }
    if (how === "dash") thrownBack(G);
    fend(G, e, how);
    return 0;
  }
  if (how === "bounce" && guard === "none" && !e.trodden) {
    e.trodden = true; // (nobody expects to be trodden on, the first time)
    return n;
  }
  if (G.t < (e.graceTill ?? -9) && how === "slash") {
    fend(G, e, how);
    return 0;
  }
  const g = greed(G),
    again = G.t - e.read.blow < DUEL.block;
  if (e.green) {
    // (the first of the whole book only learns to be quicker than that)
    e.read.blow = G.t;
    if (again) {
      spam(G);
      if (g >= 1 && mayCounter(G, e)) counter(G, e, how); // (...and what hacking away costs)
      return 0;
    }
    e.vx = (e.x > h.x ? 1 : -1) * 5;
    open(G, e, 0.3, { jolted: true });
    return n;
  }
  if (again || g >= 1 || how === "dash" || Math.random() < SKILL[e.kind].first) {
    // out of reach before the blow lands, as long as there is room
    if (guard === "hop" && e.hopCd <= 0 && g < 1 && Math.random() < 0.5) {
      const back = e.x - e.face * 2.4;
      if (back > e.range.lo && back < e.range.hi) {
        spam(G);
        hop(G, e);
        return 0;
      }
    }
    return answer(G, e, how);
  }
  // a single careful blow. A footman and a spearman can be caught out by one, once between two of their own attacks;
  // on anybody else it only rings
  spam(G);
  e.read.blow = G.t;
  if ((guard === "none" || guard === "hop") && e.free && !e.fierce) {
    e.free = false;
    e.vx = (e.x > h.x ? 1 : -1) * 5;
    open(G, e, 0.3, { jolted: true });
    return n;
  }
  e.vx = -e.face * 3;
  e.cd = Math.min(Math.max(e.cd, 0.2), 0.35);
  fend(G, e, how);
  return 0;
}

/** A dash or a great stroke that meets a weapon ends there, and Kit with it. */
export function thrownBack(G) {
  const h = G.hero;
  h.dash = h.draw = null;
  h.vx = -h.face * 6;
}

/**
 * A stomp opens a guard, but doesn't win a fight alone: whoever has been opened by one braces against the next for a
 * while, meets it with the weapon raised, and the answer is already coming.
 * A great stroke is seen coming from the moment the tail goes up. Whoever faces it on guard has an answer: the samurai
 * parries it, the spearman is gone or parries it, the shield stops it dead and rams, and a footman jumps aside if it can.
 * It lands on whoever is struck from behind, taken by surprise, out of breath, or in the middle of a blow of its own.
 */
function opener(G, e, n, how) {
  const guard = TYPES[e.kind].guard,
    h = G.hero,
    swinging = e.mode === "flash" || e.mode === "strike";
  const ready = !swinging && e.mode !== "idle" && e.mode !== "rest" && !behind(e, h);
  // (each trick is new to it once; whoever has seen it lately falls for it again only in the middle of a blow)
  const g = greed(G),
    known = G.t - ((e.knows ||= {})[how] ?? -99) < DUEL.recall && (ready || (swinging && (g >= 1 || how === "draw")));
  const braced = G.t < (e.bracedTill ?? -9) || known;
  if (!known && (!ready || how !== "draw")) e.knows[how] = G.t;
  // (the third blow held back is a "draw" too, but it is made to knock a shield aside)
  const great = how === "draw" && !!h.draw;
  // (a shade sees a tail that takes so long to swing even with its own blade up, and is smoke before it comes)
  if (great && e.kind === "shade" && swinging) {
    vanish(G, e, 1);
    return 0;
  }
  if (how === "stomp") spam(G, 1.5); // (from above again and again is as greedy as any other way)
  if (great && ready) {
    if (guard === "none" && !known) {
      if (e.dodgeCd > 0 || Math.random() > 0.35 + temperOf(e).dodge * 0.5) {
        e.knows.draw = G.t;
        return n;
      }
      e.dodgeCd = DODGE_CD;
      e.vy = 10;
      e.then = [cut(0)];
      set(e, "skip"); // (right over it)
      G.emit("duelHop", { x: e.x, y: e.y });
      return 0;
    }
    if (guard === "block") {
      thrownBack(G);
      fend(G, e, how);
      begin(e, [BASH]);
      return 0;
    }
  }
  if (how === "draw" && ready && (guard === "parry" || guard === "hop")) {
    const back = e.x - e.face * 2.4;
    if (guard === "hop" && e.ground && e.hopCd <= 0 && back > e.range.lo && back < e.range.hi) hop(G, e);
    else if (mayCounter(G, e)) counter(G, e, how);
    else fend(G, e, how);
    spam(G);
    return 0;
  }
  if (braced && (how === "stomp" || ready || known)) {
    spam(G);
    fend(G, e, how);
    if (!attacking(e) && e.mode !== "hop")
      begin(e, string(G, e, 1 + Math.min(SKILL[e.kind].most, Math.floor(greed(G))), cut(0.05)));
    return 0;
  }
  // (nobody caught unawares by a great stroke stands there for a second one)
  if (great && !swinging) {
    e.face = h.x < e.x ? -1 : 1;
    e.cd = 0.15;
    set(e, "guard");
    return n;
  }
  e.bracedTill = G.t + DUEL.braced;
  open(G, e, how === "stomp" ? DUEL.stomped : DUEL.cutOpen, { blows: 1 });
  e.stomped = how === "stomp";
  G.emit("guardDown", { x: e.x, y: e.y + 1.2 });
  return n;
}

function hop(G, e) {
  e.vx = -e.face * 8.5;
  e.vy = 5;
  e.hopCd = 1.5;
  e.cd = Math.min(e.cd, 0.15); // (and it means to come straight back)
  set(e, "hop");
  G.emit("duelHop", { x: e.x, y: e.y });
}

/** A quick step along the ground, as far as there is ground for it: out of a blow's way, or right up to Kit. */
function dart(G, e, dist, then = null) {
  const to = Math.max(e.range.lo, Math.min(e.range.hi, e.x + dist)) - e.x;
  if (Math.abs(to) < 0.6) return false;
  e.str = null;
  e.glint = null;
  e.dartV = Math.sign(to) * DART;
  e.dartFor = Math.abs(to) / DART;
  e.then = then;
  set(e, "dart");
  G.emit("dart", { x: e.x, y: e.y, dir: Math.sign(to) });
  return true;
}

/** Kit has just struck at it: does it see that coming, and what does it do? (Asked once for every blow.) */
function dodges(G, e, far) {
  const h = G.hero,
    a = h.atk;
  if (!a || a === e.sawAtk || a.kind !== "slash") return false;
  e.sawAtk = a;
  const light = LIGHT[e.kind] || 0;
  const g = greed(G);
  if (far > 5 || !h.ground || behind(e, h) || h.face === e.face) return false;
  // (somebody busy swinging at the air a few steps off is asking for it)
  if (far > 3) {
    if (g >= 1 || Math.random() < 0.35) e.cd = Math.min(e.cd, 0.05);
    return false;
  }
  if (!light || e.dodgeCd > 0 || !e.ground || e.green) return false;
  if (Math.random() > temperOf(e).dodge * light * (e.fierce ? 1 : 0.7) + g * 0.2 * light) return false;
  const rest = DODGE_CD / (1 + g * 0.6),
    more = Math.min(SKILL[e.kind].most, Math.floor(g)),
    alone = !othersAt(G, e);
  if (alone && Math.random() < SKILL[e.kind].over * (0.4 + g * 0.3) && over(G, e, string(G, e, 1 + more, cut(0.02)))) {
    e.dodgeCd = rest;
    return true;
  }
  // the answer to the gap it has left: some are straight back in it, the others take their time
  const back = Math.random() < (e.fierce ? 0.65 : 0.4) + g * 0.15;
  if (a.move === "low") {
    // over a sweep, and down on whoever made it
    e.dodgeCd = rest;
    e.vy = 9;
    e.vx = 0;
    e.then = back ? string(G, e, 1 + more, cut(0)) : null;
    set(e, "skip");
    G.emit("duelHop", { x: e.x, y: e.y });
    return true;
  }
  if (e.kind === "shade") {
    e.dodgeCd = rest;
    vanish(G, e, back ? 1 : 0);
    return true;
  }
  if (
    !dart(G, e, -e.face * (a.move === "line" ? 3 : 2.1), back ? string(G, e, 1 + more, far > 2 ? DASH : cut(0)) : null)
  )
    return false;
  e.dodgeCd = rest;
  return true;
}

/**
 * The shade is gone. Where it comes back is settled when its smoke starts to gather: beside Kit with a blow, for as many
 * times as it has `steps` left, or just a little way off.
 */
function vanish(G, e, steps = 1) {
  e.steps = steps;
  e.str = null;
  e.glint = null;
  e.vx = 0;
  set(e, "vanish");
  G.emit("vanish", { x: e.x, y: e.y + 0.8 });
}

/** The smoke gathers behind Kit, or before Kit if the shade can't stand there. False if there is no room at all. */
function gather(G, e) {
  const h = G.hero;
  const fits = (x) => x > e.range.lo && x < e.range.hi;
  const back = h.x - h.face * 1.7,
    front = h.x + h.face * 1.9;
  const spots = (Math.random() < 0.8 ? [back, front] : [front, back]).filter(fits);
  if (!spots.length) return false;
  e.x = e.steps ? spots[0] : Math.max(e.range.lo, Math.min(e.range.hi, h.x - Math.sign(h.x - e.x || 1) * 4));
  e.face = h.x < e.x ? -1 : 1;
  set(e, "gather");
  G.emit("gather", { x: e.x, y: e.y + 0.8 });
  return true;
}

function begin(e, str) {
  e.free = true;
  e.str = str;
  e.n = 0;
  set(e, "hold");
}

/** Is there ground behind Kit to come to a stop on? */
const passes = (e, h) => {
  const x = h.x + Math.sign(h.x - e.x) * 1.8;
  return h.ground && x > e.range.lo && x < e.range.hi;
};

/** What it does next, from where the hero is and what the hero has just done: how it begins, and how many blows. */
function choose(G, e, far, dy) {
  const h = G.hero,
    n = lengthOf(e),
    reach = TYPES[e.kind].reach;
  const elite = ELITE.has(e.kind),
    plain = e.kind === "footman" || e.kind === "shield"; // (no tricks: they walk up and swing)
  const pick = (l) => l[Math.floor(Math.random() * l.length)];
  const from = (blow) => string(G, e, n, blow);
  if (dy > 1.1 && far < (e.kind === "oni" ? 2.8 : 2.4)) return string(G, e, 1, UPCUT);
  if (e.kind === "oni")
    return far > 4 ? from(pick(G.def.violet === false ? [CHARGE, STONE] : [CHARGE, CRASH, STONE])) : from();
  // the fan has just closed on nothing: now, before it opens again
  if (!plain && h.parryCd > 0 && far < reach + 1) return from(cut(0));
  const afar = e.kind === "still" ? [CRESCENT] : e.kind === "shade" ? (e.fierce ? THREE : THREE.slice(1)) : [KNIFE];
  if (far > 7) return [...afar];
  const T = temperOf(e),
    r = Math.random();
  if (!plain && far > 1.5 && far < 5 && r < T.pass && passes(e, h)) return from(PASS);
  if (far > reach + 1.4) {
    if (r > (elite ? 0.65 : 0.82)) return [...afar];
    return from(e.kind === "still" ? IAI : r > 0.5 ? LEAPCUT : DASH);
  }
  return from();
}

export function updateDuelist(G, e, dt, { hc, hb, resting, seen, hurtFoe, taken }) {
  const h = G.hero,
    T = TYPES[e.kind];
  const dx = h.x - e.x,
    far = Math.abs(dx),
    dy = h.y - e.y;
  e.mt += dt;
  // the trained ones have a second wind: with a third of their ink left they stop holding anything back
  if (
    !e.fury &&
    e.hp <= e.maxHp * 0.35 &&
    (ELITE.has(e.kind) || (e.fierce && T.guard !== "none" && T.guard !== "block"))
  ) {
    e.fury = true;
    G.emit("fury", { x: e.x, y: e.y + 1.3 });
  }
  if (e.mode === "idle") {
    e.fury = e.blotted = e.trodden = false;
    e.knows = null;
    e.read.flanked = 0;
  }
  e.hopCd -= dt;
  e.dodgeCd -= dt;
  e.stepCd -= dt;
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
      // (whoever is already upon it finds the blade half out)
      if (e.mt > (far < 4.5 ? 0.18 : 0.4)) {
        set(e, "guard");
        e.cd = 0.1;
      }
      break;
    case "guard": {
      if (!inReach || resting) {
        slow();
        // (a hero at rest isn't touched, and one who has left is let go)
        if (e.mt > 1.2) set(e, "idle");
        break;
      }
      if (behind(e, h)) {
        // a slip or a jump past it leaves its back open until it comes about
        if (e.turnT <= 0) e.turnT = Math.max(0.1, 0.28 - e.read.flanked * 0.07);
        e.turnT -= dt;
        if (e.turnT <= 0) turn();
      } else e.turnT = 0;
      if (dodges(G, e, far)) break;
      const temper = temperOf(e),
        light = LIGHT[e.kind] || 0;
      // light feet are never quite still: a quick step in or out while the other one is at it, or to try Kit's nerve
      if (light && e.stepCd <= 0 && e.ground && !behind(e, h) && far < 7) {
        e.stepCd = 1.3 + Math.random() * 1.6;
        const closing = far > T.far + 1.2;
        if (Math.random() < 0.6 && dart(G, e, e.face * (closing ? Math.min(2, far - T.reach) : -1.3))) break;
      }
      // footwork: it holds its own measure, drifting in and out of it, and gives ground to a rush
      const want = T.far + (light ? temper.far : 0) + Math.sin(G.t * 1.7 + e.id) * 0.5;
      const step = far > want + 0.3 ? 1 : far < want - 0.5 ? -0.75 : 0;
      const v = Math.sign(dx || 1) * step * T.walk;
      const next = e.x + v * 0.1;
      const lo = Math.max(e.range.lo, e.home.x - DUEL.leash),
        hi = Math.min(e.range.hi, e.home.x + DUEL.leash);
      e.vx = (v < 0 && next < lo) || (v > 0 && next > hi) ? 0 : v;
      e.cd -= dt;
      // a fighter being rushed doesn't finish its breath: it cuts into the rush
      if (far < T.reach + 1.6 && h.vx * Math.sign(dx) < -6) e.cd -= dt * 2;
      // a tail raised for the great stroke is an invitation. The simple ones run at it before it is ready; the trained
      // ones keep their guard up and let it come, but not for ever
      const gathers = h.hold > C.drawFrom && h.face !== e.face && far < 8 && !behind(e, h);
      e.waited = gathers ? (e.waited || 0) + dt : 0;
      if (gathers) {
        const simple = T.guard === "none" || T.guard === "block" || e.kind === "oni";
        if (simple || e.waited > 0.9) e.cd = 0;
        else e.cd = Math.max(e.cd, 0.05);
      }
      const air = !h.ground && far < 2.4 && dy > 1.1;
      // (it waits for a jump to come down, unless the hero is right over its head)
      // (whoever stands beside it has just had a turn: Kit gets a breath before the next)
      if (G.turn && G.turn.by !== e.id && G.t - G.turn.at < DUEL.turns && G.t >= G.turn.at) break;
      if (e.cd <= 0 && !taken && !behind(e, h) && (h.ground || air || far > 5) && h.hurtT <= 0 && seen(e)) {
        // a plain fighter walks up to its measure before it swings, or lowers its head and runs at Kit
        if ((e.kind === "footman" || e.kind === "shield") && far > T.reach + 0.9) {
          e.cd = 0.4;
          if (far > 6 || dy > 1 || (!gathers && Math.random() < 0.5)) break;
          began = true;
          begin(e, [CHARGE]);
          break;
        }
        began = true;
        if (e.kind === "shade" && Math.random() < 0.45) {
          vanish(G, e, e.fierce && Math.random() < 0.45 ? 2 : 1);
          break;
        }
        // now and then a light one only pretends: the blade goes up and never flashes, and the real blow follows it
        if (light && far < T.reach + 1.4 && h.parryCd <= 0 && Math.random() < temper.fake * (e.fierce ? 1 : 0.5)) {
          set(e, "fake");
          break;
        }
        // ...and a trained one may begin from behind
        if (
          Math.random() < SKILL[e.kind].over * (e.fierce ? 0.35 : 0.2) &&
          over(G, e, string(G, e, undefined, cut(0.02)))
        )
          break;
        begin(e, choose(G, e, far, dy));
      }
      break;
    }
    case "vanish":
      e.vx = 0;
      if (e.mt < DUEL.vanish) break;
      // (it waits, as smoke, for Kit's feet to be on ground it can reach)
      if (!h.ground || Math.abs(dy) > 0.6 || h.hurtT > 0 || !gather(G, e)) if (e.mt > 2.5) again(e);
      break;
    case "gather":
      e.vx = 0;
      if (e.mt < DUEL.gather * (e.fierce ? 0.85 : 1)) break;
      if (!e.steps) again(e);
      else {
        e.steps--;
        begin(
          e,
          string(
            G,
            e,
            e.steps ? 1 : lengthOf(e),
            e.fierce && G.def.violet !== false && Math.random() < 0.25 ? low : cut(0),
          ),
        );
      }
      break;
    case "lock": {
      // blade to blade: Kit's feet are held while the weapons grind, and the parry throws the foe back
      slow();
      if (h.dodge || h.hurtT > 0 || far > 2.6 || !h.ground) {
        set(e, "strike"); // (slipped out of it: the blow goes where Kit was)
        e.dashLen = 0;
        e.hit = false;
        break;
      }
      h.locked = true;
      if (e.mt > 0.06 && tryParry(G, hc.x + e.face * -0.5, hc.y, 1.45)) {
        hurtFoe(G, e, 3, "parry");
        if (e.dead) return began;
        beaten(G, e, DUEL.open + 0.2);
        e.vx = -e.face * 8;
        break;
      }
      if (e.mt > DUEL.lock) {
        e.dashLen = 0;
        e.hit = false;
        set(e, "strike");
        G.emit("slashFoe", { x: e.x, y: e.y + 0.9, dir: e.face });
      }
      break;
    }
    case "dart":
      e.vx = e.mt < e.dartFor ? e.dartV : e.vx * Math.pow(0.0001, dt);
      // (it doesn't run into Kit on its way in)
      if (e.dartV * dx > 0 && far < 1.2) e.vx = 0;
      if (e.mt < e.dartFor + 0.1) break;
      turn();
      after(G, e);
      break;
    case "over": {
      // high over Kit's ears, and round before its feet are down
      e.vx = e.overV;
      if ((e.x - h.x) * e.overDir > 0.3) e.face = -e.overDir;
      if (e.mt < 0.12 || !e.ground) break;
      e.vx = 0;
      turn();
      after(G, e);
      break;
    }
    case "skip":
      if (e.mt > 0.12 && e.ground) after(G, e);
      break;
    case "fake":
      slow();
      turn();
      if (e.mt < 0.34) break;
      // a fan opened at nothing is an invitation; otherwise it is back out of reach, or in with the real one
      if (h.parry || h.parryCd > 0) begin(e, [cut(h.parry ? 0.16 : 0)]);
      else if (Math.random() < 0.5 || !dart(G, e, -e.face * 1.8, [DASH])) begin(e, [cut(0.12)]);
      break;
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
      // the click of a sword coming loose, and nothing after it: a fan opened for that is shut when the draw comes
      if (m.feint && !e.feinted && e.mt >= m.feint) {
        e.feinted = true;
        G.emit("feint", { x: e.x, y: e.y + 0.8 });
      }
      // the weapon goes up for one blow and comes down as another: only what has lit up is a promise
      if (m.turn === undefined)
        m.turn =
          !m.up && !m.feint && !e.str[e.n - 1]?.up && Math.random() < SKILL[e.kind].turns * (e.fierce ? 1.3 : 0.7);
      if (m.turn && e.mt > 0.14 && far < T.reach + 1.2) {
        const to = nextBlow(e, e.n, m, 0, G.def.violet !== false);
        e.str[e.n] = { ...to, hold: Math.max(0.12, Math.min(to.hold, 0.3)), turn: false };
        e.mt = 0;
        G.emit("feint", { x: e.x, y: e.y + 0.8 });
        break;
      }
      // whoever opens the fan too soon is made to wait: it holds the blow until the fan has shut (once a string)
      if (e.fierce && h.parry && !e.baited && e.mt > m.hold - 0.05) {
        e.baited = true;
        e.mt = Math.min(e.mt, m.hold - 0.22);
      }
      if (e.mt >= m.hold) {
        e.glint = m.kind;
        set(e, "flash");
        G.emit("windup", { x: e.x, y: e.y + 1.2, kind: m.kind, tell: tellOf(m), by: e.kind });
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
          d = Math.hypot(hc.x - sx, hc.y - sy) || 1,
          look = m.crescent ? { crescent: true, r: 0.36 } : m.stone ? { stone: true, r: 0.34 } : { star: true };
        shoot(G, {
          x: sx,
          y: sy,
          vx: ((hc.x - sx) / d) * 13,
          vy: ((hc.y - sy) / d) * 13,
          kind: "gold",
          ...look,
          src: e,
        });
        G.emit("spit", { x: sx, y: sy, kind: "gold", ...look });
        e.hit = true;
        break;
      }
      e.dashLen = m.dash ? Math.max(0.06, Math.min(0.34, (far - T.reach * 0.7) / DUEL.dash)) : 0;
      if (m.long) e.dashLen = Math.max(0, Math.min(0.2, (far - T.reach * 0.7) / T.stride));
      if (m.spin) e.dashLen = 0.12;
      if (m.up) e.vy = 7;
      if (m.through) e.dashLen = Math.min(0.42, (far + 1.8) / DUEL.dash);
      if (m.leap) {
        // up, and down again a blade's length short of where Kit is now
        const air = m.slam ? 0.46 : 0.36,
          to = Math.max(e.range.lo, Math.min(e.range.hi, h.x - e.face * (m.slam ? 1.6 : T.reach * 0.75)));
        e.leapV = (to - e.x) / air;
        e.vy = (C.G * air) / 2;
        e.dashLen = air;
      }
      if (m.leap) G.emit("vault", { x: e.x, y: e.y });
      G.emit(m.dash ? "lunge" : "slashFoe", { x: e.x, y: e.y + 0.9, dir: e.face, low: !!m.low });
      break;
    }
    case "strike": {
      const m = e.str[e.n];
      const len = DUEL.active + e.dashLen;
      // a stride into the blow, but never through the hero (unless that is just what it is after)
      e.vx =
        (dx * e.face > 1 || !!m.dash) && !m.low && !m.slam && !m.up && !m.knife
          ? e.face * (m.dash ? DUEL.dash : T.stride || 6)
          : 0;
      const past = dx * e.face < -0.6;
      if (past) e.vx = 0;
      if (m.through) e.vx = e.mt < e.dashLen ? e.face * DUEL.dash : 0;
      if (m.back) e.vx = -e.face * 7;
      if (m.leap) {
        e.vx = e.ground && e.mt > 0.1 ? 0 : e.leapV;
        if (e.mt < e.dashLen * 0.6 || (m.slam && !e.ground)) break; // (nothing to fear until it comes down)
      }
      if (!e.hit && !m.knife) {
        const tip = m.wide ? T.reach + 0.9 : m.low ? T.reach + 0.5 : T.reach;
        const top = m.low ? 0.55 : m.slam ? 1 : m.up ? 3.2 : e.h;
        const box = {
          x0: e.face > 0 ? e.x - 0.2 : e.x - tip,
          x1: e.face > 0 ? e.x + tip : e.x + 0.2,
          y0: e.y + (m.low ? 0 : 0.15),
          y1: e.y + top,
        };
        if (overlap(hb, box)) {
          if (m.kind === "gold" && tryParry(G, hc.x + e.face * -0.5, hc.y, 1.45)) {
            hurtFoe(G, e, 2, "parry");
            if (e.dead) return began;
            e.vx = -e.face * 5;
            e.hit = true;
            if (e.n + 1 < e.str.length) follow(G, e);
            else if (e.steps > 0) vanish(G, e, e.steps);
            else beaten(G, e);
            break;
          }
          if (hurtHero(G, m.heavy ? 2 : 1, { x: e.x, y: e.y, kind: m.kind, by: e, blow: m })) e.hit = true;
          // (a Kit still reeling from the last one hasn't got out of the way of anything)
          else if (h.inv > 0.25 && !h.dodge) e.hit = true;
        }
      }
      G.turn = { by: e.id, at: G.t };
      if (e.mt > len) {
        e.vx *= 0.3;
        if (m.slam) {
          // the page shakes both ways from where the club came down, and if Kit wasn't there it stays in the ground
          const x = e.x + e.face * 1.7;
          for (const dir of [-1, 1])
            shoot(G, {
              x: x + dir * 0.6,
              y: e.y + 0.3,
              vx: dir * 8,
              vy: 0,
              r: 0.28,
              kind: "violet",
              slam: true,
              by: e,
              life: 0.6,
            });
          const stuck = !e.hit;
          G.emit("slam", { x, y: e.y, stuck });
          if (stuck && e.n + 1 >= e.str.length) {
            // (up to its wrists in the ground: a long breath, and no more than that)
            e.glint = e.str = null;
            set(e, "rest");
            e.stuck = true;
            break;
          }
        }
        if (e.n + 1 < e.str.length) follow(G, e);
        else {
          e.glint = null;
          e.str = null;
          // (whoever wins the lock keeps up its guard)
          if (m.locked && e.hit) again(e);
          else if (e.steps > 0) vanish(G, e, e.steps);
          else set(e, "rest");
        }
      }
      break;
    }
    case "rest":
      slow();
      // the spear is still out: whoever comes down on the shaft pins it to the ground
      if (
        T.guard === "hop" &&
        e.mt < 0.4 &&
        h.vy < -1 &&
        h.hurtT <= 0 &&
        h.inv <= 0 &&
        dy > 0.2 &&
        dy < 1.4 &&
        dx * e.face > 0.5 &&
        far < T.reach
      ) {
        beaten(G, e, DUEL.pinned, "Pinned!");
        h.vy = C.headBounce * 0.7;
        h.airDodge = true;
        break;
      }
      if (e.mt > (e.stuck ? DUEL.stuck : T.rest || DUEL.rest) * (e.fierce ? 0.8 : 1)) again(e);
      break;
    case "open":
      slow();
      if (e.mt > e.openFor) {
        e.graceTill = G.t + DUEL.grace / 2;
        again(e);
      }
      break;
    case "counter": // (run by counter.js: this is the end of it)
      again(e);
      e.cd += 0.25;
      break;
    case "bare":
      if (bareStep(G, e, dt)) again(e);
      break;
  }
  // on guard it is as solid as a wall to someone walking: it has to be slipped, jumped or beaten
  const solid =
    e.mode !== "open" && e.mode !== "bare" && e.mode !== "vanish" && e.mode !== "gather" && e.mode !== "over";
  if (solid && h.ground && !h.dodge && !h.dash && Math.abs(dy) < 1 && far < 0.75 && h.vx * dx < 0) {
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
/** The quick step is over: on with whatever it was for. */
function after(G, e) {
  e.vx = 0;
  const then = e.then;
  e.then = null;
  if (then && !othersAt(G, e)) begin(e, then);
  else set(e, "guard");
}
function follow(G, e) {
  const prev = e.str[e.n++];
  e.str[e.n] ||= nextBlow(e, e.n, prev, Math.abs(G.hero.x - e.x) - TYPES[e.kind].reach, G.def.violet !== false);
  e.glint = null;
  set(e, "hold");
}
function again(e) {
  e.baited = e.feinted = e.stuck = false;
  e.steps = 0;
  e.read.taken = 0;
  e.cd = ((e.fierce ? 0.06 : 0.2) + Math.random() ** 2 * 0.7) * (e.fury ? 0.4 : 1) * temperOf(e).wait;
  set(e, "guard");
}
