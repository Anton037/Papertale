// The inkfolk: paper people the Hush has soaked, who stand upright and fight like duelists. They come in classes, and
// each asks for one thing more than the last:
//  - the footman has no guard at all: read its one slow cut, or simply be quicker.
//  - the shield stops every blow from the front, and does nothing else: parry its strike, get behind it, or stomp it.
//  - the lancer has the longer reach and hops back out of Kit's: parry the thrust, then close in while it is open.
//  - the blade holds a guard: the first blow glances off it, the next is parried, and Kit reels for a moment while the
//    answer is already on its way.
// The elite have no common weakness. Each asks a question of its own:
//  - the storm (master) parries everything and attacks in strings of three to five. Seals over its head say how long the
//    string is: answer every blow in it, gold with the fan and violet with a jump or a slip, and it falls open.
//  - the still one keeps its sword sheathed and waits. One draw, worth two hearts, after a silence of any length and
//    sometimes a false start. Touch it before that and it draws at once. One parry ends it.
//  - the shade goes up in smoke and gathers behind Kit: strike the smoke where it gathers, or parry what steps out.
//  - the oni isn't stopped by blades or fans, only fooled: jump its slam, and the club sticks in the ground.
// None of them lets itself be hammered down. The first blow of a rush may land; at the second the fighter catches Kit's
// fan on its weapon and leans in: the blades are locked, and only a parry (or a slip away) wins that.
// No two of a class fight alike either: each has a temper (`TEMPERS`). The bold crowd Kit, the wary slip out of a blow
// and come back into the gap it leaves, the sly pretend, and dash past to strike from behind.
// Every strike flashes its colour (gold: parry, violet: jump or slip) the same moment before it lands. What varies is
// how long the weapon is held before that: the flash is to be trusted, the pose is not.
import { move, overlap } from "./world.js";
import { hurtHero, stunHero, C } from "./hero.js";
import { tryParry, shoot } from "./foes.js";
import { crowBusy } from "./crow.js";

export const DUEL = {
  flash: 0.36, // from the flash to the strike, always
  flashFierce: 0.33, // ...a little quicker on the later pages
  flashViolet: 0.42,
  active: 0.1, // how long a strike is out
  rest: 0.4, // the breath after a string: every blow lands
  // An opening is a chance for a blow or two, never a kill: it ends after this long, or as soon as `blows` have landed,
  // and then whoever was hit is out of it at once (see breakOut)
  open: 0.62,
  blows: 2,
  press: 1.1, // blows this close together count as one attack
  stomped: 0.5,
  cutOpen: 0.4, // how long a great stroke in mid-blow leaves a foe open
  braced: 3.5, // whoever a stomp or a great stroke has opened doesn't fall for either again for this long
  feet: 3, // a shield swept from its feet watches them for this long
  block: 1.1, // a second blow into the guard within this time is parried
  riposte: 0.3, // the pause before the answer's flash (it ends just after Kit's stagger does)
  lock: 0.55, // how long locked blades hold before the foe's blow comes through
  notice: 11,
  leash: 9, // how far from its post it follows
  knit: 4, // left alone this long, it is whole again
  dash: 15,
  // the elite have to be worked for, so their openings are longer
  broken: 0.75, // a storm whose whole string was answered is open this long...
  perBlow: 0.15, // ...and this much longer for every blow in it
  eliteBlows: 4,
  drawn: 1.3, // how long a parried draw leaves the still one open
  caught: 1.1, // how long a blow into its smoke leaves the shade open
  vanish: 0.35, // how long the shade is nowhere
  gather: 0.6, // how long the smoke swirls before the shade is there
  form: 0.28, // ...and from when on there is something in it to strike
  stuck: 1.2, // how long the oni's club stays in the ground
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
// who is light enough on its feet for that (a shield is not, a storm parries, and the others have ways of their own)
const LIGHT = { footman: 0.7, blade: 1, lancer: 1, master: 0 };
const ELITE = new Set(["master", "still", "shade", "oni"]);
const DART = 17; // how fast a dodge or a quick step is
const DODGE_CD = 1.9; // whoever has just dodged can't do it again for this long

// `guard`: what becomes of a blow it sees coming; `flash`: a master's is shorter than everyone else's; `stride`: how
// fast it steps into a strike; `stroll`: it walks its ground while nobody is about
const TYPES = {
  footman: { hp: 11, hpFierce: 14, far: 1.9, walk: 3.6, reach: 1.7, guard: "none", rest: 0.5, stroll: 1.2 },
  shield: { hp: 12, hpFierce: 16, far: 2, walk: 3.1, reach: 1.7, guard: "block" },
  blade: { hp: 18, hpFierce: 25, far: 2.6, walk: 3.3, reach: 2, guard: "parry" },
  lancer: { hp: 15, hpFierce: 20, far: 4.2, walk: 3, reach: 3.3, guard: "hop" },
  master: { hp: 36, hpFierce: 44, far: 2.8, walk: 3.6, reach: 2.1, guard: "master", flash: 0.3, stride: 11, rest: 0.3 },
  still: { hp: 40, hpFierce: 48, far: 3.4, walk: 1, reach: 2.8, guard: "still", flash: 0.3, stride: 12, rest: 0.6 },
  shade: { hp: 28, hpFierce: 36, far: 3.2, walk: 3.2, reach: 1.8, guard: "shade" },
  oni: { hp: 56, hpFierce: 68, far: 2.4, walk: 1.8, reach: 2.4, guard: "hide", rest: 0.45, w: 1.1, h: 2.1 },
};
/** How long this fighter's weapon flashes before the strike. */
export const flashOf = (e, m) =>
  // (what comes down out of a leap flashes on the ground and lands when any other blow would)
  (m.leap ? -m.leap : 0) +
  (m.kind === "violet" ? DUEL.flashViolet : TYPES[e.kind].flash || (e.fierce ? DUEL.flashFierce : DUEL.flash));
// the strings: `hold` is how long each strike is held back before its flash
const cut = (hold) => ({ kind: "gold", hold });
const low = { kind: "violet", hold: 0.1, low: true };
// a leap that comes down with the blade, a dash right past Kit, a thrust while stepping back, a ram with the board
const LEAPCUT = { kind: "gold", hold: 0.12, leap: 0.24 };
const PASS = { kind: "gold", hold: 0.15, dash: true, through: true };
const BACKCUT = { kind: "gold", hold: 0, back: true };
const BASH = { kind: "gold", hold: 0.2, dash: true, bash: true };
const MOVES = {
  footman: [[cut(0.2)], [cut(0.45)]],
  footmanFierce: [[cut(0.2)], [cut(0.4)], [cut(0.2), cut(0.15)], [low], [cut(0.1), BACKCUT], [LEAPCUT]],
  shield: [[cut(0.15)], [cut(0.4)]],
  shieldFierce: [[cut(0.15)], [cut(0.4)], [cut(0.1), cut(0.2)], [low], [BASH, cut(0.05)], [BASH, low]],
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
    [cut(0.1), low, cut(0.2), cut(0)],
  ],
  blade: [[cut(0.1)], [cut(0.1), cut(0.02)], [cut(0.45)], [cut(0.1), BACKCUT]],
  bladeFierce: [
    [cut(0.1), cut(0.02)],
    [cut(0.1), cut(0.35)],
    [cut(0.05), cut(0), cut(0.3)],
    [cut(0.5)],
    [low],
    [cut(0.1), low],
    [low, cut(0)],
    [LEAPCUT, low],
    [LEAPCUT, cut(0.2)],
    [cut(0.1), cut(0), BACKCUT],
  ],
  lancer: [[cut(0.12)], [cut(0.12), cut(0.05)], [low], [cut(0.12), BACKCUT]],
  lancerFierce: [
    [cut(0.12), cut(0.05)],
    [cut(0.05), cut(0.4)],
    [low, cut(0.1)],
    [cut(0.45)],
    [cut(0.12), cut(0), cut(0)],
    [low, BACKCUT],
    [LEAPCUT],
  ],
};
// one draw, held back for any length of time; now and then the sword clicks loose first and nothing follows
const drawCut = (hold, feint = 0) => ({ kind: "gold", hold, feint, heavy: true, long: true });
MOVES.still = [[drawCut(0.5)], [drawCut(0.9)], [drawCut(1.5)], [drawCut(1.1, 0.45)], [drawCut(1.6, 0.6)]];
MOVES.stillFierce = MOVES.still;
MOVES.shade = MOVES.shadeFierce = [[cut(0)]];
const CRASH = { kind: "violet", hold: 0.3, slam: true, leap: 0.22 };
const slam = (hold) => ({ kind: "violet", hold, slam: true });
MOVES.oni = [[slam(0.3)], [cut(0.3), slam(0.3)], [slam(0.6)]];
MOVES.oniFierce = [[CRASH], [slam(0.3)], [cut(0.3), slam(0.3)], [cut(0.3), cut(0.2), slam(0.3)], [slam(0.7)]];
const CHARGE = { kind: "gold", hold: 0.25, dash: true };
const DASH = { kind: "gold", hold: 0.15, dash: true };
const RUSH = [DASH, cut(0), cut(0)];
const UPCUT = { kind: "gold", hold: 0, up: true };
const KNIFE = { kind: "gold", hold: 0.1, knife: true };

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
    met: 0, // how many blows of its string have been answered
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
export const duelBusy = (e) => attacking(e) || e.mode === "lock";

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

/** It falls open in the way that is its own, and the page says so. */
function broken(G, e, len) {
  open(G, e, len, { blows: LIGHT[e.kind] ? DUEL.blows : DUEL.eliteBlows });
  G.emit("masterDown", { x: e.x, y: e.y + 1, kind: e.kind });
}

/** Is somebody else already at Kit? Then nobody answers on top of that: one weapon at a time, so it can be read. */
const othersAt = (G, e) => G.foes.some((o) => o !== e && !o.dead && ((isDuelist(o) && duelBusy(o)) || crowBusy(o)));
/** Is a blow of its on the way, or as good as? (A pretence and a quick step in are followed by one.) */
export const duelDue = (e) =>
  duelBusy(e) || e.mode === "fake" || (!!e.then && (e.mode === "dart" || e.mode === "skip"));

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
  e.press = e.read.taken = 0;
  if (h.ground) h.vx = dir * 6;
  G.emit("breakOut", { x: e.x, y: e.y + 0.9, dir });
  if (TYPES[e.kind].guard === "shade") return vanish(G, e);
  const alone = !othersAt(G, e);
  if (e.kind === "shield" && alone) return begin(e, [BASH]);
  const back = !alone || Math.random() < 0.6;
  if (
    LIGHT[e.kind] &&
    back &&
    dart(G, e, -dir * 2.4, alone && Math.random() < 0.5 ? [e.kind === "footman" ? DASH : LEAPCUT] : null)
  )
    return;
  again(e);
  e.cd = alone ? 0.05 : 0.5;
}

/**
 * Whatever way the blows come in, from behind, out of the air or in a rush: two in quick succession are all anybody
 * stands still for. (The elite have openings of their own, and count for themselves.)
 */
export function pressed(G, e, how) {
  if (ELITE.has(e.kind) || how === "parry" || how === "reflect" || e.hp <= 0) return;
  if (G.t - (e.pressT ?? -9) > DUEL.press) e.press = 0;
  e.pressT = G.t;
  if (++e.press >= DUEL.blows && e.ground && !attacking(e) && e.mode !== "dart" && e.mode !== "skip") breakOut(G, e);
}

/** One blow of a storm's string was answered. Returns true if that was the last, and none before it was missed. */
function answered(G, e) {
  e.met++;
  if (e.str.length < 3) return false; // (a single cut or a thrown blade decides nothing)
  G.emit("poise", { x: e.x, y: e.y + 2, n: e.met, of: e.str.length });
  if (e.met < e.str.length) return false;
  broken(G, e, DUEL.broken + DUEL.perBlow * e.met);
  return true;
}

/** Kit has gone right through it, and it still stands: whatever it was about to do is off. */
export function duelWorded(G, e) {
  e.str = e.glint = e.then = null;
  e.stuck = e.baited = e.feinted = e.hasty = e.shy = false;
  e.vx = 0;
  e.cd = 1;
  e.press = 0;
  e.read.blow = -9;
  set(e, "guard");
}

/** Turned aside, and the answer comes at once: Kit reels. */
function riposte(G, e) {
  stunHero(G, e);
  e.read.blow = -9;
  const first = e.kind === "still" ? drawCut(DUEL.riposte + 0.05) : cut(DUEL.riposte);
  begin(e, e.kind === "master" ? [first, cut(0), cut(0)] : [first]);
  e.vx = 0;
  G.emit("foeParry", { x: e.x + e.face * 0.7, y: e.y + 1 });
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
    guard = TYPES[e.kind].guard;
  const sentBack = how === "counter" || how === "reflect" || how === "wave";
  const watchful = guard === "master" || (guard === "still" && e.mode !== "idle" && e.mode !== "rest");
  if (watchful && how !== "parry" && e.mode !== "open") {
    // there is no side it can be hit from: only its own ink sent back gets through, and everything else is parried
    if (sentBack) return how === "counter" ? 6 : 3;
    if (how === "slip") return 0;
    if (!attacking(e) && (h.inv <= 0 || how === "draw")) {
      e.face = h.x < e.x ? -1 : 1;
      riposte(G, e);
    } else G.emit("clash", { x: e.x + e.face * 0.6, y: e.y + 0.9 });
    return 0;
  }
  if (how === "parry") return n;
  if ((e.mode === "dart" || e.mode === "skip") && how === "slash" && e.mt < 0.16) return 0; // (it isn't there any more)
  if (e.mode === "lock" || (attacking(e) && e.str[e.n].locked)) return 0;
  if (guard === "shade" && !sentBack) {
    if (e.mode === "vanish") return 0;
    // (a mallet falling out of the sky only scatters it: it takes a stroke of the tail, made in time)
    if (how === "stomp" && e.mode !== "open") {
      vanish(G, e);
      return 0;
    }
    // caught in its own blow, or in the breath after it, it takes one stroke and is smoke again: trading blows with
    // it doesn't pay, sending its cut back does
    if ((e.mode === "strike" || e.mode === "rest") && how !== "slip" && !(how === "draw" && h.draw)) {
      if (e.hp > n) vanish(G, e);
      e.shy = true; // (and out of it sooner than anything can strike it there)
      return n;
    }
    if (e.mode === "gather") {
      // struck as its eyes light up, it is caught; struck sooner, there is nothing there yet and it is quicker next time
      if (e.mt >= DUEL.form && !e.hasty) {
        broken(G, e, DUEL.caught);
        e.shy = true; // (not the same way twice: the next time it is out of its smoke before anything can strike it)
        return n;
      }
      if (!e.hasty) vanish(G, e);
      e.hasty = true;
      return 0;
    }
    if (e.mode === "guard" || e.mode === "draw") {
      if (how !== "slip") vanish(G, e); // the blade goes through nothing
      return 0;
    }
  }
  if (guard === "shade" && how === "draw" && h.draw && e.mode !== "open") {
    vanish(G, e); // (a stroke that takes so long to come goes through smoke, even in the middle of its own)
    return 0;
  }
  if (guard === "hide" && how !== "counter" && e.mode !== "open") {
    // blades only scratch an oni, and not even that behind its swing: it doesn't stop for them, and it doesn't wait
    e.cd -= 0.3;
    if (how === "dash") thrownBack(G); // (and whoever throws themselves at one bounces off)
    if (!attacking(e)) return 1;
    G.emit("clash", { x: e.x + e.face * 0.6, y: e.y + 0.9 });
    return 0;
  }
  // (a blow into an opening uses it, it doesn't make it any longer, and only so many fit into one)
  if (e.mode === "open" && !e.jolted) {
    const dmg = how === "counter" ? 6 : n;
    if (++e.took >= e.blows && e.hp > dmg) breakOut(G, e);
    // the second stomp in a row still lands, but it shakes the foe out of the opening the first one made
    else if (how === "stomp" && e.stomped) e.mt = Math.max(e.mt, e.openFor);
    return dmg;
  }
  if (sentBack) {
    open(G, e, DUEL.open);
    G.emit("guardDown", { x: e.x, y: e.y + 1.2 });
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
  if (e.mode === "rest" && !(e.hit && guard !== "none")) {
    // a breath, not a gift: two blows and it is away again
    e.read.taken++;
    if (e.read.taken >= DUEL.blows && e.ground && e.hp > n) breakOut(G, e);
    return n;
  }
  // a slip goes past the blade, it doesn't cut (but a footman has no guard to speak of)
  if (how === "slip") return guard === "none" ? n : 0;
  if (behind(e, h)) {
    // struck in the back: it whips round, sooner each time
    e.read.flanked++;
    e.turnT = Math.max(0.06, 0.28 - e.read.flanked * 0.07);
    return n;
  }
  if (guard === "block" && how === "slash" && !attacking(e)) {
    // a shield covers all of it but the feet, and a full brush coming down on it knocks it aside: each works once
    if (h.atk?.move === "blot") return opener(G, e, n, "draw");
    if (h.atk?.move === "low" && G.t >= (e.feetTill ?? -9)) {
      e.feetTill = G.t + DUEL.feet;
      e.vx = (e.x > h.x ? 1 : -1) * 3;
      open(G, e, 0.3, { jolted: true });
      return n;
    }
  }
  const committed = e.mode === "flash" || e.mode === "strike";
  if (guard === "hop" && !attacking(e) && e.hopCd <= 0) {
    // out of reach before the blow lands, as long as there is room
    const back = e.x - e.face * 2.4;
    if (back > e.range.lo && back < e.range.hi) {
      hop(G, e);
      return 0;
    }
  }
  const again = G.t - e.read.blow < DUEL.block;
  e.read.blow = G.t;
  if (again && !committed && h.inv <= 0) {
    // it was waiting for that one
    if (guard === "parry" && !attacking(e)) {
      riposte(G, e);
      return 0;
    }
    if (guard !== "parry" && h.ground && !e.green && !othersAt(G, e)) {
      lock(G, e);
      return 0;
    }
  }
  if (!again && !committed && (guard === "none" || guard === "hop")) {
    // the first one lands, and knocks it out of whatever it was about to do
    e.vx = (e.x > h.x ? 1 : -1) * 5;
    open(G, e, 0.3, { jolted: true });
    return n;
  }
  if (!again && guard === "none") return n;
  if (!attacking(e)) {
    // it gives a step, and waits a moment to see if another blow follows
    e.vx = -e.face * 3;
    e.cd = Math.max(e.cd, 0.35);
  }
  if (how === "dash") thrownBack(G);
  G.emit("clash", { x: e.x + e.face * 0.6, y: e.y + 0.9 });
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
  // (an elite out of breath still sees a tail that takes so long to swing)
  const ready =
    ELITE.has(e.kind) && how === "draw" && e.mode === "rest"
      ? true
      : !swinging && e.mode !== "idle" && e.mode !== "rest" && e.mode !== "gather" && !behind(e, h);
  const braced = G.t < (e.bracedTill ?? -9);
  // (the third blow held back is a "draw" too, but it is made to knock a shield aside)
  const great = how === "draw" && !!h.draw;
  if (great && ready) {
    if (guard === "none") {
      if (e.dodgeCd > 0 || Math.random() > 0.35 + temperOf(e).dodge * 0.5) return n;
      e.dodgeCd = DODGE_CD;
      e.vy = 10;
      e.then = [cut(0)];
      set(e, "skip"); // (right over it)
      G.emit("duelHop", { x: e.x, y: e.y });
      return 0;
    }
    if (guard === "block") {
      thrownBack(G);
      G.emit("clash", { x: e.x + e.face * 0.6, y: e.y + 0.9 });
      begin(e, [BASH]);
      return 0;
    }
  }
  if (great && ready && ELITE.has(e.kind)) {
    riposte(G, e);
    return 0;
  }
  if (how === "draw" && ready && (guard === "parry" || guard === "hop")) {
    const back = e.x - e.face * 2.4;
    if (guard === "hop" && e.ground && e.hopCd <= 0 && back > e.range.lo && back < e.range.hi) hop(G, e);
    else riposte(G, e);
    return 0;
  }
  if (braced && (how === "stomp" || ready)) {
    G.emit("clash", { x: e.x + e.face * 0.6, y: e.y + (how === "stomp" ? 1.6 : 0.9) });
    if (!attacking(e) && e.mode !== "hop") begin(e, [cut(0.05)]);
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
  if (!light || e.dodgeCd > 0 || far > 3 || !e.ground || !h.ground || behind(e, h) || h.face === e.face) return false;
  if (Math.random() > temperOf(e).dodge * light * (e.fierce ? 1 : 0.6)) return false;
  // the answer to the gap it has left: some are straight back in it, the others take their time
  const back = Math.random() < (e.fierce ? 0.65 : 0.4);
  if (a.move === "low") {
    // over a sweep, and down on whoever made it
    e.dodgeCd = DODGE_CD;
    e.vy = 9;
    e.vx = 0;
    e.then = back ? [cut(0)] : null;
    set(e, "skip");
    G.emit("duelHop", { x: e.x, y: e.y });
    return true;
  }
  if (!dart(G, e, -e.face * (a.move === "line" ? 3 : 2.1), back ? [far > 2 ? DASH : cut(0)] : null)) return false;
  e.dodgeCd = DODGE_CD;
  return true;
}

/** The shade is gone. Where it comes back is settled when its smoke starts to gather. */
function vanish(G, e) {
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
  e.x = spots[0];
  e.face = h.x < e.x ? -1 : 1;
  if (e.shy) e.hasty = true;
  e.shy = false;
  set(e, "gather");
  G.emit("gather", { x: e.x, y: e.y + 0.8 });
  return true;
}

function begin(e, str) {
  e.met = 0;
  e.str = str;
  e.n = 0;
  set(e, "hold");
}

/** Is there ground behind Kit to come to a stop on? */
const passes = (e, h) => {
  const x = h.x + Math.sign(h.x - e.x) * 1.8;
  return h.ground && x > e.range.lo && x < e.range.hi;
};

/** What it does next, from where the hero is and what the hero has just done. */
function choose(G, e, far, dy) {
  const h = G.hero;
  let list = MOVES[e.kind + (e.fierce ? "Fierce" : "")];
  // (a page before the first word about violet keeps to gold)
  if (G.def.violet === false) list = list.filter((s) => s.every((m) => m.kind !== "violet"));
  const pick = (l) => l[Math.floor(Math.random() * l.length)];
  const master = e.kind === "master",
    plain = e.kind === "footman" || e.kind === "shield"; // (no tricks: they walk up and swing)
  if (e.kind === "oni" && dy > 1.1 && far < 2.8) return [UPCUT];
  if (e.kind === "oni") return far > 4 ? [Math.random() < 0.5 ? CHARGE : CRASH] : pick(list);
  if (e.kind === "still") return far > 5.5 ? [KNIFE] : pick(list);
  if (dy > 1.1 && far < 2.4) return [UPCUT];
  // the fan has just closed on nothing: now, before it opens again
  if (!plain && h.parryCd > 0 && far < TYPES[e.kind].reach + 1) return master ? [cut(0), cut(0), cut(0)] : [cut(0)];
  if (far > 7) return [KNIFE];
  const T = temperOf(e),
    r = Math.random();
  if (!plain && far > 1.5 && far < 5 && r < T.pass && passes(e, h)) return [PASS, cut(e.fierce ? 0 : 0.12)];
  if (far > TYPES[e.kind].reach + 1.4) {
    if (r > 0.82) return [KNIFE];
    if (r > 0.5) return [LEAPCUT, ...(e.fierce && Math.random() < 0.5 ? [cut(0.05)] : [])];
    return master ? RUSH : [DASH, ...(e.fierce && r < 0.25 ? [cut(0.1)] : [])];
  }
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
  // the trained ones have a second wind: with a third of their ink left they stop holding anything back
  if (
    !e.fury &&
    e.hp <= e.maxHp * 0.35 &&
    (ELITE.has(e.kind) || (e.fierce && T.guard !== "none" && T.guard !== "block"))
  ) {
    e.fury = true;
    G.emit("fury", { x: e.x, y: e.y + 1.3 });
  }
  if (e.mode === "idle") e.fury = false;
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
      if (T.guard === "master" || T.guard === "still") turn();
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
        const simple = T.guard === "none" || T.guard === "block" || T.guard === "hide";
        if (simple || e.waited > 0.9) e.cd = 0;
        else if (T.guard !== "shade") e.cd = Math.max(e.cd, 0.05);
      }
      const air = !h.ground && far < 2.4 && dy > 1.1;
      // (it waits for a jump to come down, unless the hero is right over its head)
      if (e.cd <= 0 && !taken && !behind(e, h) && (h.ground || air || far > 5) && h.hurtT <= 0 && seen(e)) {
        // a plain fighter walks up to its measure before it swings, or lowers its head and runs at Kit
        if ((e.kind === "footman" || e.kind === "shield") && far > T.reach + 0.9) {
          e.cd = 0.4;
          if (far > 6 || dy > 1 || (!gathers && Math.random() < 0.5)) break;
          began = true;
          begin(e, [CHARGE]);
          break;
        }
        // (the still one waits to be come to, and only loses patience after a while)
        if (e.kind === "still" && far > T.reach + 1.6 && e.mt < 3.5) break;
        began = true;
        if (e.kind === "shade" && Math.random() < 0.7) {
          vanish(G, e);
          break;
        }
        // now and then a light one only pretends: the blade goes up and never flashes, and the real blow follows it
        if (light && far < T.reach + 1.4 && h.parryCd <= 0 && Math.random() < temper.fake * (e.fierce ? 1 : 0.5)) {
          set(e, "fake");
          break;
        }
        const str = choose(G, e, far, dy);
        begin(e, str);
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
      if (e.mt > (e.hasty ? DUEL.form : DUEL.gather * (e.fierce ? 0.85 : 1))) begin(e, [cut(0)]);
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
        open(G, e, DUEL.open + 0.2);
        e.vx = -e.face * 8;
        G.emit("guardDown", { x: e.x, y: e.y + 1.2 });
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
      if (m.long) e.dashLen = Math.max(0, Math.min(0.2, (far - T.reach * 0.7) / T.stride));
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
        const tip = m.low ? T.reach + 0.5 : T.reach;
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
            if (T.guard === "still") {
              broken(G, e, DUEL.drawn);
              break;
            }
            if (T.guard === "hide") {
              // it is pushed back a step, no more: the next blow is already coming
              e.vx = -e.face * 3;
              if (e.n + 1 < e.str.length) follow(e);
              else open(G, e, 0.7);
              break;
            }
            if (T.guard === "master") {
              if (answered(G, e)) break;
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
          if (hurtHero(G, m.heavy ? 2 : 1, { x: e.x, y: e.y, kind: m.kind, by: e })) e.hit = true;
        }
      }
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
              life: 0.6,
            });
          const stuck = !e.hit;
          G.emit("slam", { x, y: e.y, stuck });
          if (stuck) {
            broken(G, e, DUEL.stuck);
            e.stuck = true;
            break;
          }
        }
        // a low blow of a storm's that found nobody was answered too
        if (T.guard === "master" && m.kind === "violet" && !e.hit && far < T.reach + 2 && answered(G, e)) break;
        if (e.n + 1 < e.str.length) follow(e);
        else {
          e.glint = null;
          e.str = null;
          // (whoever wins the lock keeps up its guard)
          if (m.locked && e.hit) again(e);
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
        broken(G, e, DUEL.pinned);
        h.vy = C.headBounce * 0.7;
        h.airDodge = true;
        break;
      }
      if (e.mt > (T.rest || DUEL.rest) * (e.fierce ? 0.8 : 1)) again(e);
      break;
    case "open":
      slow();
      if (e.mt > e.openFor) again(e);
      break;
  }
  // on guard it is as solid as a wall to someone walking: it has to be slipped, jumped or beaten
  const solid = e.mode !== "open" && e.mode !== "vanish" && e.mode !== "gather";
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
function follow(e) {
  e.n++;
  e.glint = null;
  set(e, "hold");
}
function again(e) {
  e.baited = e.feinted = e.stuck = e.hasty = false;
  e.read.taken = 0;
  e.cd = ((e.fierce ? 0.12 : 0.28) + Math.random() * 0.45) * (e.fury ? 0.4 : 1) * temperOf(e).wait;
  set(e, "guard");
}
