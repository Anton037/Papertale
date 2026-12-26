// The Hush's fighters on the ground (archers, shinobi and rollers here; those who duel are in duelist.js), its crows and
// the ice that falls across the pages, and every shot of ink in flight.
import { fend, missed } from "./fend.js";
import { move, overlap, boxOf, floorBelow, isSolid, cellAt } from "./world.js";
import { hurtHero, heroHits, heroCentre, C } from "./hero.js";
import { wardenStats, wardenTakes, wardenReads, updateWarden, wardenWorded } from "./warden.js";
import { crowStats, crowBusy, crowEvades, crowTakes, crowStruck, updateCrow } from "./crow.js";
import { digs, mayDig, digging, springs, maySpring, springing } from "./throwers.js";
import {
  isDuelist,
  duelistStats,
  duelTakes,
  pressed,
  thrownBack,
  duelBusy,
  duelDue,
  updateDuelist,
  duelWorded,
  bowledOver,
} from "./duelist.js";
import { felled, updateFallen } from "./falls.js";
import { finishes, joins } from "./lastFall.js";
import { charmMended, charmParried, mendsAt } from "./charms.js";
import { wordBlow, wordParry } from "./lastWord.js";
import { signOf } from "./moves.js";
import { patient, greed, spam } from "./greed.js";
import { bare, flowBlow, flowParry, takesDown } from "./takes.js";
import { counter, countering, mayCounter } from "./counter.js";

const KINDS = {
  b: "footman",
  s: "archer",
  v: "archerV",
  r: "crow",
  i: "icicle",
  n: "roller",
  f: "shield",
  j: "shinobi",
  W: "warden",
  B: "blade",
  T: "lancer",
  M: "master",
  A: "still",
  N: "shade",
  O: "oni",
};
/**
 * How fast the creatures are. Kit crosses a phone's view in about a second and a half, so a thrower has to get a shot
 * off in that time (and one more at arm's length), or walking up and striking is always better than the parry.
 */
export const PACE = {
  sure: 0.4, // how often the later pages' throwers and shinobi beat a blow aside instead of being gone
  spit: { first: 0.12, wind: 0.42, close: 0.32, cd: 0.9, gold: 12.5, violet: 9.5, twice: 0.32 },
  roller: { first: 0.12, wind: 0.42, cd: 1.35, speed: 7.5, up: 4, lob: 11 },
  // up close: an archer swings its bow (gold), a roller slams its snowball into the ground (violet, along the ground) and
  // has empty hands for a moment
  butt: { wind: 0.36, met: 0.3, bow: 2, ball: 2.3, cd: 0.7, empty: 0.95 },
  breath: 0.34, // after a shot or a blow a thrower is open for this long, to a rush as well
  close: 3.6, // this near, a thrower doesn't wait: it answers at once
  crow: { aim: 0.58, speed: 16 }, // (the rest of it is in crow.js)
  // (open: how long a leap that found nobody leaves it off balance; wary: how soon it has another log for a plain blow)
  shinobi: { crouch: 0.3, star: 0.42, cd: 0.7, open: 0.5, wary: 0.6 },
  wary: 1.8, // whoever has just got away from a blow can't do it again for this long
  press: 1.3, // blows this close together count as one attack
  away: 3.4, // how far it gets from whoever has landed two of them
  stun: 0.6, // how long a parried shinobi lies there
};
export const foeChars = Object.keys(KINDS);

export function makeFoe(e, i, { fierce = false, warden } = {}) {
  const kind = KINDS[e.ch];
  const base = {
    kind,
    id: i,
    x: e.x,
    y: e.y,
    vx: 0,
    vy: 0,
    w: 0.9,
    h: 0.8,
    face: -1,
    hp: 2,
    dead: false,
    deadT: 0,
    t: Math.random() * 2,
    cd: 1.2 + (i % 4) * 0.35,
    wind: 0,
    flash: -9,
    home: { x: e.x, y: e.y },
  };
  switch (kind) {
    case "warden":
      return { ...base, ...wardenStats(fierce, warden) };
    case "footman":
    case "shield":
    case "blade":
    case "lancer":
    case "master":
    case "still":
    case "shade":
    case "oni":
      return { ...base, ...duelistStats(kind, fierce) };
    case "archer":
    case "archerV":
      return {
        ...base,
        w: 0.8,
        h: 1.6,
        hp: fierce ? 32 : 20,
        whole: fierce ? 32 : 20,
        cd: PACE.spit.first,
        violet: kind === "archerV",
        fierce,
      };
    case "crow":
      return { ...base, ...crowStats(fierce), y: e.y + 0.4, home: { x: e.x, y: e.y + 0.4 } };
    case "icicle": {
      return { ...base, w: 0.5, h: 1.2, hp: 1, mode: "hang", y: e.y - 0.2, home: { x: e.x, y: e.y - 0.2 } };
    }
    case "roller":
      return { ...base, w: 0.9, h: 1.6, hp: fierce ? 14 : 9, whole: fierce ? 14 : 9, fierce, cd: PACE.roller.first };
    case "shinobi":
      return {
        ...base,
        w: 0.8,
        h: 1.4,
        hp: fierce ? 24 : 16,
        whole: fierce ? 24 : 16,
        fierce,
        cd: 0.6 + (i % 3) * 0.3,
        ground: true,
      };
  }
  return base;
}

const INSET = 2.2; // walkers turn this far short of a drop, so a jump over a gap has somewhere to land
const QUIET = 3; // ...and this far short of a page mark
const READING = 2.2; // ...and of a sign, where somebody may stand and read

/** Where a walker walks to and fro: its stretch of ground, less the landing at each open end and any page mark. */
export function patrol(G, e) {
  const L = G.L;
  const scan = (dir, inset) => {
    let y = Math.floor(e.y + 0.01),
      cx = Math.floor(e.x);
    for (; ; cx += dir) {
      const nx = cx + dir;
      const edge = dir > 0 ? cx + 1 : cx;
      if (nx < 0 || nx >= L.w || isSolid(L, nx, y)) return edge - dir * (e.w / 2 + 0.1);
      if (!floorBelow(L, nx + 0.5, y + 0.01, 1)) return edge - dir * inset;
      if (!isSolid(L, nx, y - 1) && cellAt(L, nx, y - 1) !== "=") y--;
      if (G.marks.some((m) => Math.floor(m.x) === nx && Math.abs(m.y - y) < 1)) return nx + 0.5 - dir * QUIET;
      // (a warden gives ground to nobody who has only stopped to read)
      if (e.kind !== "warden" && G.signs.some((m) => Math.floor(m.x) === nx && Math.abs(m.y - y) < 1))
        return nx + 0.5 - dir * READING;
    }
  };
  // a small stone has no room for landings: there the walker has all of it
  const inset = scan(1, INSET) - scan(-1, INSET) > 1.5 ? INSET : e.w / 2 + 0.1;
  return { lo: Math.min(e.x, scan(-1, inset)), hi: Math.max(e.x, scan(1, inset)) };
}

/** Could this one stand at `x`? */
const standsAt = (G, e, x) =>
  floorBelow(G.L, x, e.y + 0.01, 1) &&
  !isSolid(G.L, Math.floor(x), Math.floor(e.y + 0.5), G.extraSolid) &&
  !isSolid(G.L, Math.floor(x), Math.floor(e.y + 1.2), G.extraSolid);

/** How far there is ground to go from here in direction `dir`, up to `most`. */
function roomFor(G, e, dir, most) {
  let room = 0;
  while (room < most && standsAt(G, e, e.x + dir * (room + 0.8))) room += 0.2;
  return room;
}

/** A thrower doesn't shoot twice from the same spot: a quick step after its shot, away from Kit if Kit is close. */
function shifts(G, e, dx) {
  const toKit = dx < 0 ? -1 : 1,
    dir = Math.abs(dx) < 5.5 || Math.random() < 0.5 ? -toKit : toKit;
  const post = e.home.x - e.x; // (never far from its post)
  const room = Math.min(roomFor(G, e, dir, 1.8), post * dir + 2.4);
  if (room < 0.6) return;
  e.hopFor = 0.18;
  e.hopV = (dir * room) / e.hopFor;
  G.emit("dart", { x: e.x, y: e.y, dir });
}

const LOG = 1.8; // how far past Kit a shinobi is when Kit's blow has hit nothing but a log

/**
 * Out of breath after a shot, a blow or a leap that missed: that is when a blow gets through. But whoever has been
 * swinging without a pause is still being watched, and catches nobody that way.
 */
const winded = (G, e) => G.t < (e.openTill || 0) && greed(G) < 1.5;
/** How long until it can get away from a blow again: the greedier Kit is, the sooner. */
const waryFor = (G, len) => len / (1 + greed(G) * 0.7);

/**
 * Those who fight from afar don't stand still for a rush: a thrower springs back out of reach (or ducks, with no room
 * behind it) and its answer is already on its way; a shinobi leaves a log to be struck and is behind Kit. A slip
 * goes right through them all the same. Returns true if the blow met nothing.
 */
function evades(G, e, how) {
  const h = G.hero;
  if (e.kind === "crow") return crowEvades(G, e, how);
  if (e.hidden) return true;
  if (meets(G, e, how)) return true;
  if (how !== "slash" && how !== "draw" && how !== "dash" && how !== "stomp") return false;
  if (e.kind === "shinobi" && e.leaping) {
    // (a leap goes through a tail that is only swung at it: it has to be parried)
    fend(G, e, how);
    spam(G);
    return true;
  }
  if (e.stun > 0 || e.stagger > 0) return false;
  const away = e.x > h.x ? 1 : -1;
  if (e.kind === "shinobi") {
    const x = h.x - away * LOG;
    // (off balance after a leap it is there to be struck. Else a rush or a great stroke always finds a log, or one of them
    // over and over would do)
    if (!e.ground || winded(G, e) || !standsAt(G, e, x)) return false;
    if (how === "slash" && G.t < (e.wary || 0)) {
      // (no other log just yet: a careful blow lands, one of many is caught on its blade)
      if (greed(G) < 1) return false;
      spam(G);
      if (mayCounter(G, e)) counter(G, e, how);
      else fend(G, e, how);
      return true;
    }
    if (e.fierce && how === "slash" && Math.random() < PACE.sure && mayCounter(G, e)) {
      spam(G); // (there isn't always a log: the later ones are as good with the blade)
      counter(G, e, how);
      return true;
    }
    e.wary = G.t + waryFor(G, PACE.shinobi.wary);
    e.openTill = 0;
    spam(G);
    G.emit("log", { x: e.x, y: e.y + 0.6, x1: x });
    e.x = x;
    e.face = away;
    e.vx = 0;
    e.crouch = PACE.shinobi.crouch * 0.4; // (it lands already bent to leap)
    return true;
  }
  if (!thrower(e) || how !== "slash" || G.t < (e.wary || 0) || winded(G, e)) return false;
  e.wary = G.t + waryFor(G, PACE.wary);
  spam(G);
  if (e.fierce && Math.random() < PACE.sure && mayCounter(G, e)) {
    counter(G, e, how);
    return true;
  }
  const room = roomFor(G, e, away, 2.6);
  e.hopFor = 0.22;
  e.hopV = (away * room) / e.hopFor;
  e.wind = e.butt = 0;
  e.second = false;
  e.cd = 0.24;
  e.quick = true;
  G.emit("duelHop", { x: e.x, y: e.y });
  return true;
}

const thrower = (e) => e.kind === "archer" || e.kind === "archerV" || e.kind === "roller";
const MET = new Set(["slash", "dash", "draw", "stomp", "bounce"]);

/** A thrower raises whatever is in its hands against somebody at arm's length. */
function raise(G, e, wind) {
  e.butt = 0.001;
  e.buttFor = wind;
  e.wind = e.openTill = 0;
  e.second = false;
  e.face = G.hero.x < e.x ? -1 : 1;
  const ball = e.kind === "roller";
  G.emit("windup", {
    x: e.x,
    y: e.y + 1.5,
    kind: ball ? "violet" : "gold",
    tell: ball ? "slam" : "cut",
    by: e.kind,
  });
}

/**
 * A thrower at arm's length isn't helpless: a rush, a great stroke, a stomp and whatever is swung at it blindly is caught
 * on the bow or bursts on the snowball, Kit bounces off, and the answer is already raised. A blow only gets through in
 * the breath after a shot or a strike of its own, or while it reels. Returns true if this one was met.
 */
function meets(G, e, how) {
  if (!thrower(e) || !MET.has(how) || e.stun > 0) return false;
  const h = G.hero,
    above = how === "stomp" || how === "bounce";
  // (whatever comes down out of the air is seen in any case: only who has been parried doesn't look up)
  // (and a great stroke takes it by surprise once: after that it keeps an eye on that tail)
  if (!above && (e.stagger > 0 || winded(G, e)) && !(how === "draw" && e.warned)) {
    e.warned ||= how === "draw";
    return false;
  }
  // (the first blow swung at it finds nothing: it has sprung back)
  if (how === "slash" && !e.butt && G.t >= (e.wary || 0)) return false;
  const sure = !above && !e.butt && (e.fierce || greed(G) >= 1) && mayCounter(G, e);
  spam(G);
  if (how === "dash" || how === "draw") thrownBack(G);
  else if (above) h.vx = (h.x < e.x ? -1 : 1) * 7;
  if (sure) {
    counter(G, e, how);
    return true;
  }
  const ball = e.kind === "roller";
  fend(G, e, how, ball);
  if (ball) G.emit("ballBurst", { x: e.x + Math.sign(h.x - e.x) * 0.5, y: e.y + (above ? 1.6 : 0.9) });
  if (!e.butt) raise(G, e, PACE.butt.met);
  return true;
}

/** The blow of a thrower at arm's length, from the raise to the end of it. Returns true while it is busy with one. */
function butts(G, e, dt, hc) {
  if (!e.butt) return false;
  const B = PACE.butt,
    ball = e.kind === "roller",
    h = G.hero;
  e.butt += dt;
  if (e.butt < e.buttFor) return true;
  e.butt = 0;
  e.swung = G.t;
  e.cd = ball ? B.empty : B.cd;
  e.openTill = G.t + (ball ? B.empty : PACE.breath);
  const struck = (kind) => {
    if (hurtHero(G, 1, { x: e.x, y: e.y, kind, by: e, blow: ball ? "wave" : "butt" })) e.openTill = 0; // (a blow that struck home leaves nothing to punish)
  };
  G.emit(ball ? "ballSlam" : "slashFoe", { x: e.x, y: e.y + (ball ? 0 : 0.9), dir: e.face, r: B.ball });
  const reach = ball ? B.ball : B.bow,
    ahead = (hc.x - e.x) * e.face;
  if (ball) {
    // it runs out along the ground to both sides: a jump clears it, but not one onto the roller's own head
    const off = Math.abs(hc.x - e.x),
      up = h.y - e.y;
    if ((off < reach && up < 0.7 && up > -1) || (off < 0.8 && up > 0 && up < 2.8)) struck("violet");
  } else if (ahead > -0.4 && ahead < reach && hc.y > e.y - 0.6 && hc.y < e.y + 3) {
    if (tryParry(G, hc.x, hc.y)) {
      e.stun = PACE.stun;
      e.openTill = 0;
    } else struck("gold");
  }
  return true;
}

/** Two blows close together, and a thrower or a shinobi is out from under the third: away, or past Kit with no room. */
function getsAway(G, e, how) {
  if (!["archer", "archerV", "roller", "shinobi"].includes(e.kind)) return;
  if (e.hp <= 0 || e.spring || how === "parry" || how === "reflect" || how === "ice") return;
  if (G.t - (e.pressT ?? -9) > PACE.press) e.press = 0;
  e.pressT = G.t;
  if (++e.press < 2) return;
  if (e.kind === "roller") {
    e.press = 0;
    if (digs(G, e)) return;
  }
  const away = e.x > G.hero.x ? 1 : -1;
  let dir = away;
  let room = roomFor(G, e, away, PACE.away);
  if (room < 2 && roomFor(G, e, -away, PACE.away + 1) > PACE.away) {
    dir = -away;
    room = PACE.away + 1;
  }
  e.press = e.stagger = e.wind = e.butt = 0;
  e.openTill = 0;
  e.wary = 0; // (and it has its wits about it again)
  if (e.stun) e.stun = 0;
  e.second = false;
  e.hopFor = 0.22;
  e.hopV = (dir * room) / e.hopFor;
  e.cd = 0.25;
  e.quick = true;
  G.emit("breakOut", { x: e.x, y: e.y + 0.6, dir: -away });
}

/** The last word was had: no guard, no dodge and no wit helps against that. Whoever still stands begins afresh. */
function worded(G, e, n, dir) {
  e.hp -= n;
  e.flash = G.t;
  G.hitstop = Math.max(G.hitstop, 0.05);
  if (e.hp <= 0) {
    if (e.kind === "crow") crowStruck(G, e, "word"); // (it lets go of what it stole)
    e.dead = e.felled = e.worded = true;
    e.deadT = G.t;
    G.stats.foes++;
    G.emit("foeDown", { x: e.x, y: e.y + e.h / 2, kind: e.kind, how: "word" });
    return;
  }
  G.emit("hitFoe", { x: e.x, y: e.y + e.h / 2, kind: e.kind, how: "word" });
  if (e.kind === "warden") wardenWorded(G, e, dir);
  else if (isDuelist(e)) duelWorded(G, e);
  else if (e.kind === "crow") crowStruck(G, e, "word");
  else {
    // (a thrower or a shinobi drops what it was at, and reels)
    e.wind = e.butt = e.press = e.crouch = 0;
    e.second = false;
    e.vx = 0;
    e.stagger = 0.6;
  }
}

// (out of the way already: there is nothing for a blow to ring on)
const GONE = new Set(["over", "dart", "skip", "vanish", "gather"]);

export function hurtFoe(G, e, n, how, dir) {
  if (how === "word") return void (e.dead || worded(G, e, n, dir));
  if (e.dead || G.take?.e === e) return;
  const told = G.events.length;
  if (evades(G, e, how)) {
    if (G.events.length === told && how !== "slip") missed(G, e);
    return;
  }
  if (how === "parry") flowParry(G, e);
  // (that was one round too many: its guard doesn't come up again)
  const spent = flowBlow(G, e, how) && e.hp > n;
  if (spent) bare(G, e);
  else if (e.kind === "warden") {
    if (wardenReads(G, e, how)) return;
    n = wardenTakes(e, n, how, G.hero.x);
  } else if (isDuelist(e)) n = duelTakes(G, e, n, how);
  if (!n) {
    // (a slip goes past the guard without a sound; anything else that comes to nothing is seen and heard to)
    if (how === "slip") return;
    if (G.events.length === told) (GONE.has(e.mode) ? missed : fend)(G, e, how);
    return;
  }
  // (a slip only brushes past a thrower or a shinobi, unless it is open)
  if (how === "slip" && (thrower(e) || e.kind === "shinobi") && !(e.stun > 0) && G.t >= (e.openTill || 0)) n = 1;
  if (e.kind === "crow") n = crowTakes(n, how);
  // (and one rush or great stroke is all a shinobi's missed leap is good for)
  if (e.kind === "shinobi" && (how === "dash" || how === "draw")) e.openTill = 0;
  e.hp -= n;
  e.flash = G.t;
  // (what only scratches a warden on its guard, or an oni, is worth no more than what glances off a Guardian)
  wordBlow(G, how, n <= 1);
  // a finishing blow (the combo's third slash, or the kill) lands harder: a longer freeze and a bigger shove
  const heavy = e.hp <= 0 || G.hero.atk?.heavy;
  if (e.kind !== "warden" && e.kind !== "crow" && !isDuelist(e)) {
    e.vx = (e.x > G.hero.x ? 1 : -1) * (heavy ? 6 : 4.5);
    // walkers reel back instead of walking straight into the next swing (but not from a slip)
    if (!thrower(e) || how !== "slip") {
      e.butt = 0;
      e.stagger = 0.28;
    }
  }
  G.hitstop = Math.max(G.hitstop, heavy ? 0.075 : 0.045);
  G.emit("hitFoe", { x: e.x, y: e.y + e.h / 2, kind: e.kind, how });
  if (e.kind === "crow") crowStruck(G, e, how);
  else if (isDuelist(e)) pressed(G, e, how);
  else getsAway(G, e, how);
  if (e.hp <= 0 && !takesDown(G, e, how)) fell(G, e, how);
}
/** It is beaten. */
export function fell(G, e, how) {
  if (e.dead) return;
  e.dead = e.felled = true;
  e.deadT = G.t;
  G.stats.foes++;
  if (how !== "take") felled(G, e, how);
  G.emit("foeDown", { x: e.x, y: e.y + e.h / 2, kind: e.kind, way: e.fall?.way, how });
}

/** A body comes flying into `o`: it loses its footing, and whatever it was about to do. (A warden stands like a wall.) */
function bowl(G, o, dir) {
  if (o.kind === "warden") return false;
  if (isDuelist(o)) return bowledOver(G, o, dir);
  if (o.dig || o.hopFor > 0) return false;
  o.vx = dir * 5;
  o.butt = o.wind = o.crouch = 0;
  o.stagger = 0.55;
  return true;
}

/** The ring meets something at (x, y): a perfect parry if it is in its window and close enough. */
export function tryParry(G, x, y, reach = 1.45) {
  const h = G.hero;
  if (!h.parry || h.parry.t > h.parry.win) return false;
  const c = heroCentre(h);
  if (Math.hypot(x - c.x, y - c.y) > reach) return false;
  if (h.parry.wings && !h.ground) {
    // struck in the glide: the beat of the wings carries Kit up a little, and they stay spread, painted afresh
    h.vy = Math.max(h.vy, C.wingLift);
    h.wingT = C.wingHold + 0.2;
    h.wingInk = 1;
    h.airDodge = true;
  }
  h.parry = null;
  h.parryCd = 0;
  h.triedAt = -9;
  h.openT = C.afterParry;
  h.inv = Math.max(h.inv, 0.22);
  G.stats.parries++;
  G.stats.chain++;
  patient(G);
  wordParry(G);
  G.stats.best = Math.max(G.stats.best, G.stats.chain);
  G.hitstop = Math.max(G.hitstop, 0.085);
  G.emit("parry", { x, y, chain: G.stats.chain });
  if (G.stats.chain % mendsAt(G, G.boss ? C.mendBoss : C.mendEvery) === 0 && h.hp < h.maxHp) {
    h.hp++;
    G.emit("mend", { x: h.x, y: h.y + h.h });
    charmMended(G);
  }
  // (there is nobody on the last page to turn a stroke against)
  if (G.stats.chain % C.counterEvery === 0 && !G.hush) {
    if (h.counter <= 0) G.emit("counterReady", { x: h.x, y: h.y + h.h / 2 });
    h.counter = C.counterLen;
  }
  charmParried(G, x, y);
  return true;
}

export function shoot(G, s) {
  G.shots.push({ r: 0.3, life: 5, owner: "foe", grav: 0, ...s, born: G.t });
}

const STUCK = 1.7; // how long a fallen icicle stands in the ground
function breaksIcicle(G, e) {
  e.mode = "gone";
  e.mt = 0;
  e.hit = null;
  G.emit("shatter", { x: e.x, y: Math.ceil(e.y - 0.01) });
}

export function updateFoes(G, dt) {
  const h = G.hero,
    L = G.L,
    hb = boxOf(h);
  const hc = heroCentre(h);
  // an ink creature only starts an attack where the player can see it: on screen and not under a button or the HUD
  const seen = (e) => !G.canSee || (G.canSee(e.x, e.y + 0.15) && G.canSee(e.x, e.y + e.h));
  // (an icicle's point is what threatens: its root may well be above the frame, where the cave's ceiling is)
  const seenTip = (e) => !G.canSee || G.canSee(e.x, e.y + 0.15);
  // near enough for a thrower to strike instead of throwing (and not somebody passing overhead)
  const close = (e) => Math.abs(hc.x - e.x) < 1.9 && Math.abs(h.y - e.y) < 0.8;
  // standing still at a page mark, or reading a sign, is a rest: nothing starts on the hero there
  const resting =
    !!h.ground &&
    Math.abs(h.vx) < 1.5 &&
    [...G.marks, ...G.signs].some((m) => Math.abs(m.x - h.x) < 1.8 && Math.abs(m.y - h.y) < 1);
  // (a duel with a warden goes on past its sign: nobody gets out of one by stopping to read)
  const atMark = resting && G.marks.some((m) => Math.abs(m.x - h.x) < 1.8 && Math.abs(m.y - h.y) < 1);
  // coming down on a creature's head, bounces off it and squashes it
  const onHead = (e) => !h.stomp && h.vy < -0.5 && h.y > e.y + e.h * 0.45 && h.hurtT <= 0 && overlap(hb, e.box);
  const bounce = (e) => {
    if (meets(G, e, "bounce")) {
      h.vy = 7; // (thrown off, not up: there is no getting a second go out of it)
      return;
    }
    hurtFoe(G, e, 2, "bounce");
    h.vy = C.headBounce;
    h.airDodge = true;
    h.dashUsed = false;
    h.dive = null;
    h.wingInk = 1;
    h.inv = Math.max(h.inv, 0.12);
    G.emit("pogo", { x: h.x, y: h.y });
  };
  // crows take turns: whoever strikes keeps the others wheeling (and one with a blade holds it while a crow dives, and
  // the other way round: gold from two sides at once can't be read)
  let taken = G.foes.some(crowBusy);
  // one creature throws itself at the hero at a time: every lunge can be read
  const due = () => G.foes.some((e) => !e.dead && isDuelist(e) && duelDue(e));
  let lunging = G.foes.some((e) => !e.dead && isDuelist(e) && duelBusy(e));
  for (const e of G.foes) {
    e.box = boxOf(e);
    if (G.fall?.took && G.fall.by === e) {
      finishes(G, e, dt);
      continue;
    }
    if (e.dead) {
      updateFallen(G, e, dt, (o, dir) => bowl(G, o, dir));
      continue;
    }
    if (e.kind === "crow" && e.mode !== "perch" && onHead(e)) {
      bounce(e);
      continue;
    }
    e.t += dt;
    if (e.hopFor > 0) {
      e.hopFor -= dt;
      e.x += e.hopV * dt;
    }
    // (a shinobi counts down its own, on the ground; a thrower's used to last for ever, and it never dodged again)
    if (thrower(e) && e.stagger > 0) e.stagger -= dt;
    if (countering(G, e, dt)) {
      // (one weapon at a time: whoever else is about to strike waits for the end of it)
      lunging = true;
      e.vy -= C.G * dt;
      move(L, e, dt, { platforms: G.platforms, extraSolid: G.extraSolid });
      if (e.range) e.x = Math.max(e.range.lo, Math.min(e.range.hi, e.x));
      e.box = boxOf(e);
      if (e.ctr.hit) heroHits(G, e, (dmg, how) => hurtFoe(G, e, dmg, how));
      continue;
    }
    const dx = hc.x - e.x,
      dy = hc.y - (e.y + e.h / 2);
    switch (e.kind) {
      case "archer":
      case "archerV": {
        e.face = dx < 0 ? -1 : 1;
        const near = Math.abs(dx) < 12 && Math.abs(dy) < 7;
        const P = PACE.spit;
        const arm = Math.abs(dx) < PACE.close && Math.abs(dy) < 2.5;
        if (!near) e.cd = P.first;
        if (springing(G, e, dt, hc)) break;
        if (e.stun > 0) {
          e.stun -= dt;
          break;
        }
        if (butts(G, e, dt, hc)) break;
        if (e.wind > 0) {
          e.wind += dt;
          if (!e.said && signOf(e)?.lit) {
            e.said = true;
            G.emit("windup", {
              x: e.x,
              y: e.y + 1.1,
              kind: e.violet ? "violet" : "gold",
              tell: "throw",
              by: e.kind,
            });
          }
          if (e.wind > e.windFor) {
            e.wind = 0;
            // one arrow, or a few with a beat between them that nobody can count. Whoever sends one back has peace from
            // the rest
            if (!e.second)
              e.salvo = e.violet ? 1 : 1 + Math.floor(Math.random() * (e.fierce ? 3 : 2)) + (e.fierce ? 1 : 0);
            const twice = --e.salvo > 0;
            e.second = twice;
            e.cd = twice ? 0 : P.cd + Math.random() * 0.3;
            if (!twice) e.openTill = G.t + PACE.breath;
            const sx = e.x + e.face * 0.45,
              sy = e.y + 1.05;
            const sp = e.violet ? P.violet : P.gold;
            // whoever comes at it through the air is met there: it shoots at where Kit will be
            let ax = hc.x,
              ay = hc.y;
            if (!h.ground && !h.gliding) {
              const late = Math.min(0.3, Math.hypot(ax - sx, ay - sy) / sp);
              ax += h.vx * late;
              ay = Math.max(sy - 0.6, ay + (h.vy - C.G * late * 0.5) * late);
            }
            const d = Math.hypot(ax - sx, ay - sy) || 1;
            shoot(G, {
              x: sx,
              y: sy,
              vx: ((ax - sx) / d) * sp,
              vy: ((ay - sy) / d) * sp,
              kind: e.violet ? "violet" : "gold",
              arrow: true,
              src: e,
            });
            G.emit("spit", { x: sx, y: sy, kind: e.violet ? "violet" : "gold", arrow: true });
            if (!twice && Math.random() < (e.fierce ? 0.6 : 0.35)) shifts(G, e, dx);
          }
        } else if (near) {
          e.cd -= dt;
          // at arm's length it hurries, but never right on top of its last shot
          if (arm && !e.second) e.cd = Math.min(e.cd, P.cd - 0.55);
          if (e.cd <= 0 && !resting && seen(e) && !e.second && close(e)) raise(G, e, PACE.butt.wind);
          else if (e.cd <= 0 && !resting && seen(e) && !e.second && maySpring(G, e, dx)) springs(G, e);
          else if (e.cd <= 0 && !resting && seen(e)) {
            e.wind = 0.001;
            const held = Math.random() < 0.4 ? 0.1 + Math.random() * 0.35 : 0;
            e.windFor = (e.second ? P.twice : arm || e.quick ? P.close : P.wind) + held;
            e.quick = false;
            e.said = false;
          }
        }
        break;
      }
      case "crow":
        updateCrow(G, e, dt, { hc, hb, resting, seen: seen(e), taken: taken || due() });
        taken ||= crowBusy(e);
        if (e.dead) continue;
        break;
      case "icicle": {
        if (e.mode === "hang") {
          if (Math.abs(dx) < 1.6 && hc.y < e.y && e.y - hc.y < 12 && seenTip(e)) {
            e.mode = "shake";
            e.mt = 0;
            G.emit("icicleShake", { x: e.x, y: e.y });
          }
        } else if (e.mode === "shake") {
          e.mt += dt;
          if (e.mt > 0.42) {
            e.mode = "fall";
            e.vy = 0;
          }
        } else if (e.mode === "fall") {
          e.vy -= C.G * 0.8 * dt;
          e.y += e.vy * dt;
          if (overlap(hb, boxOf(e))) hurtHero(G, 1, e);
          // (ice takes no sides: whoever of the Hush stands under it is struck as well)
          for (const o of G.foes)
            if (!o.dead && o.box && o.kind !== "icicle" && !e.hit?.has(o) && overlap(o.box, boxOf(e))) {
              (e.hit ||= new Set()).add(o);
              hurtFoe(G, o, 5, "ice");
            }
          const c = cellAt(L, Math.floor(e.x), Math.floor(e.y));
          if (c !== "=" && "#ICS".includes(c)) {
            // point first into the ground, and there it stands for a moment: a blow sends it off as a shard
            e.mode = "stuck";
            e.mt = 0;
            e.y = Math.floor(e.y) + 1;
            G.emit("icicleStick", { x: e.x, y: e.y });
          } else if ("RX=".includes(c) || e.y < -2) breaksIcicle(G, e);
        } else if (e.mode === "stuck") {
          e.mt += dt;
          e.box = boxOf(e);
          heroHits(G, e, (dmg, how) => {
            const dir = how === "slip" ? 0 : h.face;
            if (dir) {
              shoot(G, {
                owner: "hero",
                kind: "gold",
                shard: true,
                ice: true,
                x: e.x + dir * 0.4,
                y: e.y + 0.6,
                vx: dir * 20,
                vy: 0,
                life: 0.9,
              });
              G.hitstop = Math.max(G.hitstop, 0.04);
              G.emit("iceShard", { x: e.x, y: e.y + 0.6, dir });
              breaksIcicle(G, e);
            }
          });
          if (e.mode === "stuck" && e.mt > STUCK) breaksIcicle(G, e);
        } else if (e.mode === "gone") {
          e.mt += dt;
          if (e.mt > 3.5) {
            e.mode = "hang";
            e.x = e.home.x;
            e.y = e.home.y;
            G.emit("icicleGrow", { x: e.x, y: e.y });
          }
        }
        e.box = boxOf(e);
        continue; // (an icicle is never hurt, only sent off)
      }
      case "shinobi": {
        // a shinobi crouches, then leaps at the hero in a long arc; it won't leap where it can't land
        // the leap glints gold: a perfect parry swats it out of the air
        if (!e.ground && e.leaping && tryParry(G, e.x, e.y + 0.4, 1.5)) {
          e.leaping = false;
          e.stun = PACE.stun;
          e.took = 0;
          e.crouch = 0;
          e.vy = Math.max(e.vy, 3);
          hurtFoe(G, e, 2, "parry");
          if (e.dead) continue;
        }
        if (e.stun > 0) {
          e.stun -= dt;
          if (e.ground) e.vx *= Math.pow(0.0005, dt);
        } else if (e.ground) {
          e.leaping = false;
          e.skids = !e.crouch && G.t < (e.openTill || 0); // (off balance: to be seen, not only known)
          e.vx *= Math.pow(0.0005, dt);
          if (!e.crouch) e.face = dx < 0 ? -1 : 1;
          const near = Math.abs(dx) < 8 && Math.abs(dy) < 4;
          if (e.crouch > 0) {
            e.crouch += dt;
            if (e.star && e.crouch > PACE.shinobi.star) {
              // not a leap this time: a star, thrown out of the crouch, and the leap comes right behind it
              e.crouch = 0;
              e.star = false;
              e.cd = e.fierce ? 0.2 : 0.6;
              const x = e.x + e.face * 0.5,
                y = e.y + 0.8,
                d = Math.hypot(hc.x - x, hc.y - y) || 1;
              shoot(G, {
                x,
                y,
                vx: ((hc.x - x) / d) * 12,
                vy: ((hc.y - y) / d) * 12,
                kind: "gold",
                star: true,
                src: e,
              });
              G.emit("spit", { x, y, kind: "gold", star: true });
            } else if (!e.star && e.crouch > PACE.shinobi.crouch) {
              e.crouch = 0;
              // (it leaps to where Kit is going: backing off in a straight line is no way out)
              const reach = Math.min(4.2, Math.max(1.2, Math.abs(dx) + G.hero.vx * e.face * 0.3));
              let land = reach;
              while (land > 0.9 && !floorBelow(L, e.x + e.face * land, e.y + 0.01, 3)) land -= 0.5;
              if (land > 0.9 && !isSolid(L, Math.floor(e.x + e.face * 0.8), Math.floor(e.y + 0.5))) {
                e.vy = 12.5;
                e.vx = e.face * land * 2.2;
                // (it may well be up again as soon as it lands: once, or twice)
                if (!(e.leaps > 0))
                  e.leaps = [0.45, e.fierce ? 0.2 : 0].reduce((n, odds) => n + (Math.random() < odds), 1);
                e.twice = --e.leaps > 0;
                e.cd = e.twice ? 0.05 + Math.random() * 0.25 : PACE.shinobi.cd + Math.random() * 0.3;
                e.ground = false;
                e.leaping = true;
                e.struck = false;
                e.stagger = 0;
                G.emit("shinobiLeap", { x: e.x, y: e.y });
              } else e.cd = 0.6;
            }
          } else if (e.stagger > 0) e.stagger -= dt;
          else if (near) {
            e.cd -= dt;
            if (e.cd <= 0 && !resting && seen(e)) {
              e.crouch = 0.001;
              e.star = !e.threw && Math.abs(dx) > 2.6 && Math.random() < 0.4; // (never two in a row)
              e.threw = e.star;
              if (!e.star) G.emit("shinobiCrouch", { x: e.x, y: e.y });
              G.emit("windup", {
                x: e.x,
                y: e.y + 1.2,
                kind: "gold",
                tell: e.star ? "throw" : "leap",
                by: e.kind,
              });
            }
          }
        }
        e.vy -= C.G * 0.9 * dt;
        const was = e.ground;
        e.ground = !!move(L, e, dt, { platforms: G.platforms }).ground;
        if (e.ground && !was) {
          e.vx = 0;
          const missed = e.leaping && !e.twice && !e.struck;
          if (missed) e.openTill = G.t + PACE.shinobi.open;
          G.emit("shinobiLand", { x: e.x, y: e.y, missed });
        }
        break;
      }
      case "warden":
        updateWarden(G, e, dt, { hc, hb, resting: atMark || (resting && e.mode === "wait"), seen, hurtFoe });
        break;
      case "footman":
      case "shield":
      case "blade":
      case "lancer":
      case "master":
      case "still":
      case "shade":
      case "oni":
        if (updateDuelist(G, e, dt, { hc, hb, resting, seen, hurtFoe, taken: lunging || taken })) lunging = true;
        break;
      case "roller": {
        e.face = dx < 0 ? -1 : 1;
        const near = Math.abs(dx) < 13 && Math.abs(dy) < 5;
        if (!near) e.cd = PACE.roller.first;
        if (digging(G, e, dt, { resting })) {
          // (nothing else to do down there)
        } else if (e.stun > 0) e.stun -= dt;
        else if (butts(G, e, dt, hc)) {
          // (both hands are busy)
        } else if (e.wind > 0) {
          e.wind += dt;
          if (e.wind > PACE.roller.wind) {
            e.wind = 0;
            e.quick = false;
            // (the later pages' sometimes have a second one ready)
            const twice = e.fierce && !e.second && Math.random() < 0.35;
            e.second = twice;
            e.cd = twice ? 0.12 : PACE.roller.cd + Math.random() * 0.4;
            if (!twice) e.openTill = G.t + PACE.breath;
            // whoever comes at it through the air gets it thrown up at them, everybody else rolled at their feet
            const up = !h.ground && Math.abs(dx) < PACE.roller.up && h.y > e.y + 0.8;
            const x = e.x + e.face * (up ? 0.3 : 0.7),
              y = e.y + (up ? 1.7 : 0.35),
              d = Math.hypot(hc.x - x, hc.y - y) || 1;
            shoot(G, {
              x,
              y,
              vx: up ? ((hc.x - x) / d) * PACE.roller.lob : e.face * PACE.roller.speed,
              vy: up ? ((hc.y - y) / d) * PACE.roller.lob : 0,
              r: 0.35,
              kind: "violet",
              roll: !up,
              ball: true,
              src: e,
              life: 6,
            });
            G.emit("rollerThrow", { x: e.x, y: e.y });
            if (!twice && Math.random() < 0.4) shifts(G, e, dx);
          }
        } else if (near) {
          e.cd -= dt;
          if (e.cd <= 0 && !resting && seen(e)) {
            if (!e.second && close(e)) raise(G, e, PACE.butt.wind);
            else if (e.second || !mayDig(G, e, dx) || !digs(G, e)) e.wind = 0.001;
          }
        }
        e.vy -= C.G * dt;
        e.vx *= Math.pow(0.01, dt);
        move(L, e, dt);
        break;
      }
    }
    // knocked off the page into a pit: gone (instead of falling forever below the page)
    if (e.y < -3) {
      e.dead = true;
      e.deadT = G.t;
      e.fell = true;
      continue;
    }
    e.box = e.hidden ? null : boxOf(e);
    if (e.hidden) continue;
    // hero attacks
    heroHits(G, e, (dmg, how) => hurtFoe(G, e, dmg, how));
    // coming down on the head of one of the lesser fighters squashes it (a trained one steps aside), and only a leaping
    // shinobi hurts by touch: everyone else has a weapon for that
    if (e.dead || e.kind === "crow" || e.kind === "warden" || (isDuelist(e) && e.kind !== "footman")) continue;
    if (e.stun > 0 || e.stagger > 0 || h.stomp || !overlap(hb, e.box)) continue;
    if (onHead(e)) bounce(e);
    else if (e.leaping && hurtHero(G, 1, { x: e.x, y: e.y, gold: true, by: e })) e.struck = true; // (nothing to punish then)
  }
}

export function updateShots(G, dt) {
  const h = G.hero,
    L = G.L,
    hc = heroCentre(h);
  for (const s of G.shots) {
    // a shot that hangs in the air until its moment, then flies at where the hero is by then
    if (s.hold) {
      if (G.t < s.hold) continue;
      s.hold = 0;
      const d = Math.hypot(hc.x - s.x, hc.y - s.y) || 1;
      s.vx = ((hc.x - s.x) / d) * s.speed;
      s.vy = ((hc.y - s.y) / d) * s.speed;
      G.emit("spit", { x: s.x, y: s.y, kind: s.kind, shard: true });
    }
    s.life -= dt;
    const sp = s.speedMul ? s.speedMul(G, s) : 1;
    if (s.grav) s.vy -= s.grav * dt;
    if (s.curve) {
      // feathers curl: their velocity turns a little each moment
      const a = s.curve * dt * sp;
      const vx = s.vx * Math.cos(a) - s.vy * Math.sin(a);
      s.vy = s.vx * Math.sin(a) + s.vy * Math.cos(a);
      s.vx = vx;
    }
    s.x += s.vx * dt * sp;
    s.y += s.vy * dt * sp;
    if (s.roll) {
      // a rolling snowball follows the ground
      const below = cellAt(L, Math.floor(s.x), Math.floor(s.y - s.r - 0.05));
      if (" w^".includes(below)) s.vy -= C.G * 0.7 * dt;
      else {
        s.vy = 0;
        s.y = Math.floor(s.y - s.r - 0.05) + 1 + s.r;
      }
      s.spin = (s.spin || 0) - (s.vx * dt) / s.r;
    }
    if (s.owner === "foe") {
      if (s.kind === "gold" && tryParry(G, s.x, s.y)) {
        if (s.bursts) {
          // (one of a flock: it goes up in feathers, and the next is on its way)
          s.life = 0;
          G.emit("birdBurst", { x: s.x, y: s.y, vx: s.vx, vy: s.vy });
          continue;
        }
        s.owner = "hero";
        const src = s.src && !s.src.dead ? s.src : null;
        const tgt = src
          ? { x: src.x, y: (src.y || 0) + (src.aimH ?? (src.h || 1) / 2) }
          : { x: s.x - s.vx, y: s.y - s.vy };
        const d = Math.hypot(tgt.x - s.x, tgt.y - s.y) || 1;
        s.vx = ((tgt.x - s.x) / d) * 24;
        s.vy = ((tgt.y - s.y) / d) * 24;
        s.curve = 0;
        s.speedMul = null;
        s.life = 2;
        s.reflected = true;
        continue;
      }
      if (Math.hypot(s.x - hc.x, s.y - hc.y) < s.r + 0.38 && hurtHero(G, s.dmg || 1, s)) {
        s.life = 0;
        if (s.src?.openTill) s.src.openTill = 0;
      } else if (G.state === "dead" && joins(G, s)) s.life = 0;
    } else {
      for (const e of G.foes)
        if (
          !e.dead &&
          e.box &&
          s.x > e.box.x0 - 0.2 &&
          s.x < e.box.x1 + 0.2 &&
          s.y > e.box.y0 - 0.2 &&
          s.y < e.box.y1 + 0.2 &&
          e.kind !== "icicle"
        ) {
          if (s.wave) {
            // a stroke of ink goes on through: each thing it meets, once
            if (!s.wave.has(e)) (s.wave.add(e), hurtFoe(G, e, 4, "wave"));
            continue;
          }
          hurtFoe(G, e, s.counter ? 8 : 5, s.counter ? "counter" : "reflect");
          s.life = 0;
        }
      if (G.boss && G.boss.takeShot && G.boss.takeShot(s)) s.life = 0;
      if (G.hush?.takeShot(s)) s.life = 0;
    }
    // ink splashes against the scenery (a Guardian's goes through all of it but the ground itself)
    const cx = Math.floor(s.x),
      cy = Math.floor(s.y),
      hard = "#RICXSYHu".includes(cellAt(L, cx, cy));
    if (hard && (!s.ghost || (s.vy < 0 && "#RICXSYHu".includes(cellAt(L, cx, cy - 1))))) {
      s.life = 0;
      G.emit("splat", { x: s.x, y: s.y, kind: s.kind });
    }
  }
  G.shots = G.shots.filter((s) => s.life > 0 && s.x > -3 && s.x < L.w + 3 && s.y > -4 && s.y < L.h + 8);
}
