// The paper hero: always the Fox. What the other animals taught it is an ink art, a shape its tail paints on itself in the
// middle of a move: the Crane's wings (glide, beat, plunge) and the Moon Hare's legs and mallet (leap, pound). Then the ring
// parry, the slip into the page, and every attack.
import { WIND, against, pace } from "./wind.js";
import { litBlow } from "./lastWord.js";
import { charmBlow, charmHurt, charmSlipped, drawReady, slipRest } from "./charms.js";
import { wordLost, wordSlip } from "./lastWord.js";
import { move, touching, overlap, isSolid, cellAt } from "./world.js";

export const KIT = { w: 0.7, h: 1.1, run: 8.4, jump: 19, accel: 70, stride: 2.9 }; // (stride: strides a second at a full run)
export const C = {
  G: 52,
  fallMax: 27,
  shortHop: 2.1, // gravity multiplier while rising without jump held
  shortHopVy: 3, // ...down to this rise speed, so a let-go jump tops out quickly instead of drifting on up
  apexHang: 3, // |vy| under this with jump held: half gravity, a moment of hang at the top
  fallMul: 1.3, // falling is a little heavier than rising
  airMul: 0.7, // air control while a direction is held (0.55 drift when let go)
  turnMul: 1.6, // ground turnaround only: a faster turn in the air breaks the levels' reach
  stepUp: 0.2, // feet this close under a ledge's lip step up onto it
  coyote: 0.1,
  buffer: 0.13,
  glideFall: 2.2,
  glideRun: 7.6,
  glideAccel: 55,
  // the wings are painted once a held jump has tipped over into a fall this fast, so a jump held a moment too long is
  // still a crisp jump; ...and then they catch the fall this hard, instead of stopping it dead
  wingOpen: 3.5,
  wingCatch: 170,
  wingTime: 3.4, // seconds of gliding in one coat of ink: the ground, warm air or a parry paints them afresh
  wingDry: 7, // how fast Kit falls under wings that have run dry
  updraft: 15,
  parryWin: 0.16, // the perfect window
  wingWin: 0.2, // ...a little wider for the wing beat: the thumb has to lift and come down again first
  wingHold: 0.45, // the wings stay spread this long after a parry or a slip in the glide, without Jump held
  wingLift: 12, // a perfect parry in the glide lifts Kit
  parryLen: 0.34, // how long the ring stays wet
  parryWhiffCd: 0.22, // a missed parry can't be mashed
  slipLen: 0.28,
  slipSpeed: 11,
  slipCd: 0.38,
  afterSlip: 0.22, // a blow this soon after a slip rises out of it
  afterParry: 0.45, // ...and this soon after a perfect parry it goes straight into the opening
  leapFull: 0.55, // crouched this long, the ink legs are at their strongest
  leapMax: 29,
  leapFrom: 0.2, // on a ledge, Down and Jump sooner than this drops through it
  stomp: 36,
  diveVx: 12,
  diveVy: 19,
  headBounce: 13, // coming down on an ink creature's head bounces the hero this high
  // on a reed wall Kit clings and slides slowly down, and a jump kicks off and up the other way
  clingFall: 3,
  wallJumpVy: 17.5,
  wallJumpVx: 8.5,
  wallKick: 0.16, // steering is held this long after a kick-off, so the kick carries
  wallGrace: 0.1, // a jump pressed just after letting go of the wall still kicks off it
  dashSpeed: 21,
  dashLen: 0.17,
  stun: 0.45, // how long a blow turned aside by a duelist leaves Kit reeling
  invHurt: 1.0,
  // a press that comes a moment too early (mid-slash, ring still drying) is kept this long instead of lost
  bufAct: 0.14,
  bufParry: 0.09,
  bufDodge: 0.12,
  maxHp: 5,
  // every third perfect parry in a row leaves a gold ring: the next Act throws it (the Counter-fold)
  counterEvery: 3,
  counterLen: 4,
  mendEvery: 8, // every eighth perfect parry in a row without a hit mends a heart
  mendBoss: 5, // ...and every fifth against a Guardian, whose fight is longer than any other
  counterSpeed: 23,
  // the great stroke: Act held, standing still, gathers it, letting go looses it
  drawFrom: 0.2, // held this long, the tail goes up (a slow tap never does it)
  drawReady: 0.65, // ...and from here on it is ready
  drawSpeed: 40,
  drawLen: 0.15,
  drawDmg: 6,
  // violet ink slipped through soaks the brush: the next Act throws it
  soakLen: 5,
  waveSpeed: 21,
};

/**
 * The strokes of the ink tail. Act alone paints them all: which one comes out follows from what Kit is doing. `box`: how
 * far it reaches in front (x0, x1, from Kit's middle) and in height (from its feet); `live`: when it cuts; `carry`: how
 * much of a run it keeps.
 */
export const STROKES = {
  over: { box: [-0.2, 1.55, -0.25, 1.45], dmg: 2, live: [0.03, 0.12], dur: 0.24, cancel: 0.13 },
  under: { box: [-0.2, 1.55, -0.25, 1.45], dmg: 2, live: [0.03, 0.12], dur: 0.24, cancel: 0.13 },
  ring: { box: [-0.2, 1.9, -0.25, 1.45], dmg: 3, live: [0.03, 0.12], dur: 0.34, cancel: 0.13 },
  // at a full run: one long line ahead, without breaking step
  line: { box: [-0.2, 2.35, 0, 1.3], dmg: 2, live: [0.03, 0.13], dur: 0.28, cancel: 0.15, carry: 0.92 },
  // crouched: along the floor, under a shield
  low: { box: [-0.3, 1.95, -0.25, 0.65], dmg: 2, live: [0.03, 0.13], dur: 0.28, cancel: 0.15 },
  // out of a slip: up from the ground and over the head
  rise: { box: [-0.4, 1.5, -0.1, 2.35], dmg: 2, live: [0.03, 0.14], dur: 0.28, cancel: 0.15 },
  // on the heels of a perfect parry: straight into the opening
  answer: { box: [-0.2, 2.25, 0, 1.35], dmg: 3, live: [0.02, 0.12], dur: 0.28, cancel: 0.14 },
  // the third blow held back a beat: the tail goes up full of ink and comes down like a stamp
  blot: { box: [0, 1.95, -0.35, 1.9], dmg: 4, live: [0.11, 0.2], dur: 0.44, cancel: 0.26, carry: 0.1 },
  // in the air: once round, on every side
  wheel: { box: [-1.25, 1.55, -0.55, 1.6], dmg: 2, live: [0.03, 0.15], dur: 0.3, cancel: 0.16 },
};
const SOON = 0.65, // a parry tried this long before the blow was meant for it...
  LATE = 0.25; // ...and so was one tried this soon after
const CHAIN = 0.42, // the next blow belongs to the one before for this long
  BEAT = 0.36, // the third blow later than this after the second is the blot...
  HELD = 0.66; // ...until here

/** Which stroke a press of Act paints. `n`: the how-manieth blow in a row it is. */
function strokeFor(h, inp, n, waited) {
  if (!h.ground) return "wheel";
  if (h.openT > 0) return "answer";
  if (h.slipT > 0) return "rise";
  if (inp.down) return "low";
  if (n === 3) return waited > BEAT ? "blot" : "ring";
  if (n === 1 && inp.x === h.face && h.vx * h.face > KIT.run * 0.8) return "line";
  return n === 2 ? "under" : "over";
}

export function makeHero(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    w: KIT.w,
    h: KIT.h,
    face: 1,
    ground: null,
    groundCell: null,
    platform: null,
    onIce: false,
    coyote: 0,
    buffer: 0,
    charge: 0,
    airDodge: true,
    dashUsed: false,
    atk: null,
    chain: 0,
    chainT: 0, // how long ago the last blow was
    slipT: 0, // just out of a slip...
    openT: 0, // ...or of a perfect parry: the next blow is one of its own
    parry: null,
    parryCd: 0,
    parriedAt: -9, // the last perfect parry
    triedAt: -9, // when a parry was last asked for that hasn't met anything yet
    lateT: 0, // a parry asked for while this runs came just after the blow
    dodge: null,
    dodgeCd: 0,
    inv: 0,
    hp: C.maxHp,
    maxHp: C.maxHp,
    safe: { x, y },
    dive: null,
    stomp: null, // the mallet coming down
    big: false,
    gliding: false,
    glided: false, // the wings have opened since the feet last left the ground
    wingT: 0, // the wings stay spread by themselves this much longer
    wingInk: 1, // what is left of the coat of ink on them
    drop: 0,
    dash: null,
    want: { act: 0, parry: 0, dodge: 0 },
    // for the puppet animations
    runPhase: 0,
    landT: 0,
    hurtT: 0,
    locked: false, // caught on a foe's weapon: only a parry or a slip gets out of it
    stunT: 0, // reeling from a parried blow: nothing answers until it is over
    jumpT: 0,
    airT: 0,
    lastAct: 0,
    counter: 0,
    hold: 0, // how long Act has been held towards a great stroke
    drawAt: C.drawReady, // ...and how long until it is ready (a charm can change that)
    draw: null, // the great stroke under way
    soak: 0, // violet ink on the tail, for this much longer
    pitHold: 0,
    cling: 0, // -1 / 1: on a reed wall to that side
    wallT: 0,
    wallDir: 0,
    kick: 0,
  };
}

export const heroCentre = (h) => ({ x: h.x + h.face * 0.15, y: h.y + h.h * 0.5 });

/** The hit box of the attack that is live right now, or null. */
function attackBox(h) {
  const a = h.atk;
  if (h.draw)
    return {
      x0: Math.min(h.draw.x0, h.x + h.face * 1.1) - 0.3,
      x1: Math.max(h.draw.x0, h.x + h.face * 1.1) + 0.3,
      y0: h.y - 0.1,
      y1: h.y + 1.5,
      dmg: C.drawDmg,
      kind: "draw",
    };
  if (h.dash)
    return {
      x0: Math.min(h.x, h.x + h.face * 1.2) - 0.4,
      x1: Math.max(h.x, h.x + h.face * 1.2) + 0.4,
      y0: h.y,
      y1: h.y + h.h,
      dmg: 3,
      kind: "dash",
    };
  if (h.stomp) return { x0: h.x - 0.7, x1: h.x + 0.7, y0: h.y - 0.7, y1: h.y + 0.7, dmg: 4, kind: "stomp" };
  if (h.dive) return { x0: h.x - 0.55, x1: h.x + 0.55, y0: h.y - 0.35, y1: h.y + 0.6, dmg: 4, kind: "dive" };
  // a slip cuts through what it passes: dodging a shot never means taking (or giving) nothing from the creature
  if (h.dodge)
    return { x0: h.x - h.w / 2 - 0.2, x1: h.x + h.w / 2 + 0.2, y0: h.y, y1: h.y + h.h, dmg: 2, kind: "slip" };
  if (!a || a.t < a.active[0] || a.t > a.active[1]) return null;
  if (a.kind === "slash") {
    const [x0, x1, y0, y1] = STROKES[a.move].box;
    return {
      x0: h.face > 0 ? h.x + x0 : h.x - x1,
      x1: h.face > 0 ? h.x + x1 : h.x - x0,
      y0: h.y + y0,
      y1: h.y + y1,
      dmg: STROKES[a.move].dmg + (a.move === "low" && a.n === 3 ? 1 : 0),
      kind: "slash",
    };
  }
  return null;
}

/** Has Kit been taught this ink art on this page ("wings", "moon")? */
const knows = (G, art) => G.arts.includes(art);
/** A coat of fresh ink on the wings. */
const freshInk = (h) => (h.wingInk = 1);

/** Is there floor (solid or one-way) under the feet within d? */
function floorWithin(G, h, d) {
  const x0 = Math.floor(h.x - h.w / 2 + 0.001),
    x1 = Math.floor(h.x + h.w / 2 - 0.001);
  for (let cy = Math.floor(h.y - 0.001); cy >= Math.floor(h.y - d); cy--)
    for (let cx = x0; cx <= x1; cx++) {
      const c = cellAt(G.L, cx, cy);
      if (isSolid(G.L, cx, cy, G.extraSolid) || c === "=") return true;
    }
  return false;
}
/** Does a box (centre x, feet y, w, h) overlap anything solid? */
function boxSolid(G, x, y, w, h) {
  for (let cy = Math.floor(y + 0.001); cy <= Math.floor(y + h - 0.001); cy++)
    for (let cx = Math.floor(x - w / 2 + 0.001); cx <= Math.floor(x + w / 2 - 0.001); cx++)
      if (isSolid(G.L, cx, cy, G.extraSolid)) return true;
  return false;
}

/** A duelist has turned Kit's blow aside: Kit reels a step back, and no button answers for a moment. */
export function stunHero(G, from) {
  const h = G.hero;
  const dir = from.x > h.x ? -1 : 1;
  h.stunT = C.stun;
  h.atk = h.dash = h.dive = h.parry = h.draw = null;
  h.chain = 0;
  h.charge = h.hold = 0;
  h.want.act = h.want.parry = h.want.dodge = h.buffer = 0;
  if (h.ground) h.vx = dir * 4;
  G.hitstop = Math.max(G.hitstop, 0.08);
  G.emit("stunned", { x: h.x, y: h.y + h.h });
}

/** Who or what struck, for the word after a lost fight (see coach.js): a fighter, a warden's arms, a Guardian's move. */
function strikerOf(G, from) {
  const e = from?.by || from?.src || from;
  if (!e) return null;
  if (typeof e === "string") return e;
  const b = G.boss;
  // (what a Guardian has let fly has a colour, and that says it all; anything else is the move it is in)
  if (b) return from.src === b ? null : `${b.id} ${b.mode}`;
  return e.style ? `warden ${e.style}` : e.kind || null;
}

export function hurtHero(G, n, from, { pit = false } = {}) {
  const h = G.hero;
  if (G.state !== "play") return false;
  if (!pit && h.dodge && h.inv <= 0 && !h.dodge.passed) {
    // the blow passed straight through a slip, and violet ink leaves some of itself on the tail
    h.dodge.passed = true;
    G.emit("slipPast", { x: h.x, y: h.y + h.h / 2, fromX: from?.x });
    if (charmSlipped(G)) {
      h.openT = C.slipLen - h.dodge.t + C.afterParry;
      wordSlip(G);
    }
    if (from?.kind === "violet") {
      if (h.soak <= 0) G.emit("soak", { x: h.x, y: h.y + h.h / 2 });
      h.soak = C.soakLen;
    }
  }
  if (!pit && (h.inv > 0 || h.dodge)) return false;
  h.hp -= n;
  h.inv = C.invHurt;
  h.hurtT = 0.35;
  h.stunT = 0;
  h.atk = h.dive = h.dash = h.draw = null;
  h.hold = h.soak = 0;
  h.stomp = null;
  if (!pit) {
    const dir = from && from.x > h.x ? -1 : 1;
    // knocked back, but not off a ledge into ink: on the ground near an edge, the shove only takes a step
    let floor = !h.ground;
    for (let cy = Math.floor(h.y - 0.5); !floor && cy >= Math.floor(h.y) - 3; cy--)
      if (isSolid(G.L, Math.floor(h.x + dir * 1.8), cy, G.extraSolid)) floor = true;
    h.vx = dir * (floor ? 9 : 3);
    h.vy = 10;
  }
  // the page catches its breath for a moment so the hit reads (presses made meanwhile are kept)
  if (!pit) G.hitstop = Math.max(G.hitstop, 0.1);
  G.stats.hits++;
  G.stats.chain = 0;
  wordLost(G);
  charmHurt(G);
  if (h.counter > 0) {
    h.counter = 0;
    G.emit("counterLost", { x: h.x, y: h.y + h.h / 2 });
  }
  // what struck: gold ink (a parry would have sent it back), violet ink (a slip or a jump), or anything else
  const k = from?.kind;
  const ink = k === "crow" || from?.gold ? "gold" : k === "gold" || k === "violet" ? k : null;
  // a parry that was tried but came too soon is worth knowing about (too late shows when it is pressed: see updateHero)
  const since = G.t - h.triedAt,
    early = ink === "gold" && since < SOON && !(h.parry && h.parry.t <= h.parry.win);
  h.lateT = ink === "gold" && !early && !(h.parry && h.parry.t <= h.parry.win) ? LATE : 0;
  G.emit("hurt", {
    x: h.x,
    y: h.y + h.h / 2,
    fromX: from?.x,
    fromY: from?.y,
    pit,
    ink,
    early,
    glide: h.gliding,
    by: strikerOf(G, from),
  });
  if (h.hp <= 0) G.die({ pit, from });
  return true;
}

export function updateHero(G, dt, inp) {
  const h = G.hero;
  if (h.pitHold > 0) {
    h.pitHold -= dt;
    inp = { ...inp, x: 0 };
  }
  if (h.locked) {
    h.locked = false; // (whoever holds the lock says so again each step)
    h.vx = 0;
    h.atk = null;
    h.want.act = 0;
    inp = { ...inp, x: 0, jump: false, act: false };
  }
  if (h.stunT > 0) {
    h.stunT -= dt;
    // (a parry or a slip asked for at the very end of it still comes out)
    const late = h.stunT < 0.1;
    inp = { ...inp, x: 0, jump: false, act: false, parry: late && inp.parry, dodge: late && inp.dodge };
  }
  const L = G.L;
  const f = KIT;
  h.inv = Math.max(0, h.inv - dt);
  h.parryCd = Math.max(0, h.parryCd - dt);
  h.dodgeCd = Math.max(0, h.dodgeCd - dt);
  h.chainT += dt;
  h.slipT = Math.max(0, h.slipT - dt);
  h.openT = Math.max(0, h.openT - dt);
  if (h.counter > 0) {
    h.counter -= dt;
    if (h.counter <= 0) G.emit("counterLost", { x: h.x, y: h.y + h.h / 2 });
  }
  h.soak = Math.max(0, h.soak - dt);
  h.hurtT = Math.max(0, h.hurtT - dt);
  h.landT = Math.max(0, h.landT - dt);
  h.drop = Math.max(0, h.drop - dt);
  const want = h.want;
  // a press made mid-slip or mid-dash is kept (its buffer waits) and comes out on the first free step
  const bdt = h.dodge || h.dash || h.draw || h.stunT > 0 ? 0 : dt;
  want.act = inp.act ? C.bufAct : Math.max(0, want.act - bdt);
  want.parry = inp.parry ? C.bufParry : Math.max(0, want.parry - bdt);
  h.lateT = Math.max(0, h.lateT - dt);
  if (inp.parry) {
    h.triedAt = G.t;
    if (h.lateT > 0) {
      h.lateT = 0;
      h.triedAt = -9;
      G.emit("parryLate", { x: h.x, y: h.y + h.h / 2 });
    }
  }
  want.dodge = inp.dodge ? C.bufDodge : Math.max(0, want.dodge - bdt);
  h.buffer = inp.jump ? C.buffer : Math.max(0, h.buffer - bdt);

  // one thumb holds the glide, so in the air the same button also parries: let go of Jump, tap it again, and the wings
  // beat. (Parry itself works too: the wings stay spread while the thumb is over there)
  h.wingT = Math.max(0, h.wingT - dt);
  const aloft = knows(G, "wings") && !h.ground && h.coyote <= 0 && !h.dive && !h.stomp;
  const beat = aloft && inp.jump && h.wallT <= 0 && !floorWithin(G, h, Math.max(0, -h.vy) * C.buffer + 0.05);
  if (beat) want.parry = C.bufParry;
  const winged = aloft && (beat || h.glided);

  // parry: a ring of ink, painted in one go; a perfect window, then it dries
  if (want.parry > 0 && h.stunT <= 0 && !h.parry && h.parryCd <= 0 && !h.dodge && !h.draw) {
    want.parry = h.hold = 0;
    h.parry = { t: 0, win: winged ? C.wingWin : C.parryWin, wings: winged };
    if (winged && !inp.jumpHeld) h.wingT = C.wingHold;
    G.emit(winged ? "beat" : "fan", { x: h.x, y: h.y });
  }
  if (h.parry) {
    h.parry.t += dt;
    if (h.parry.t > C.parryLen) {
      h.parry = null;
      h.parryCd = C.parryWhiffCd;
    }
  }

  // slip: fold flat into the page and slide through whatever is coming
  if (want.dodge > 0 && h.stunT <= 0 && !h.dodge && !h.draw && h.dodgeCd <= 0 && (h.ground || h.airDodge)) {
    want.dodge = h.hold = 0;
    h.dodge = { t: 0, dir: inp.x || h.face, hit: new Set() };
    h.face = h.dodge.dir;
    if (!h.ground) h.airDodge = false;
    h.atk = h.dive = h.dash = h.parry = h.stomp = null;
    h.charge = 0;
    G.emit("slip", { x: h.x, y: h.y });
  }
  if (h.dodge) {
    h.dodge.t += dt;
    h.vx = h.dodge.dir * C.slipSpeed;
    // a hair of fall keeps a slip along the floor on the floor (so it doesn't "land" again when it ends);
    // over a gap it is too little to notice
    h.vy = -0.001;
    if (h.dodge.t > C.slipLen) {
      h.dodge = null;
      h.slipT = C.afterSlip;
      if (aloft && h.glided) h.wingT = C.wingHold;
      h.dodgeCd = slipRest(G, C.slipCd);
      h.vx *= 0.45;
    }
  }

  drawCut(G, dt, inp);

  // attacks
  // (a plunge or a pound on its way down is only left by a dash, with Down let go: a second tap must not cut it short)
  const falling = (h.dive || h.stomp) && (inp.down || !G.unlocks.dash || h.dashUsed);
  if (want.act > 0 && !h.dodge && (!h.atk || h.atk.t > h.atk.cancel) && !h.dash && !h.draw && !falling) {
    want.act = 0;
    h.lastAct = G.t;
    // in the air Act is what carries Kit on (the dash, and with Down the plunge or the pound): what is loaded waits for
    // the ground, or a dash meant to cross a gap threw a ring instead and Kit fell into the ink
    const down = !h.ground && inp.down && (knows(G, "moon") || knows(G, "wings"));
    const dash = !h.ground && !down && G.unlocks.dash && !h.dashUsed;
    // (the thumb has left Jump to press it: wings that were open stay open for the way back)
    if (!h.ground && h.glided && !down) h.wingT = Math.max(h.wingT, C.wingHold);
    if (h.counter > 0 && !down && !dash) counterFold(G, inp);
    else if (h.soak > 0 && !down && !dash) inkWave(G, inp);
    else if (down && knows(G, "moon")) {
      // the pound: a mallet of ink, and all of Kit's weight behind it
      h.stomp = { hit: new Set() };
      h.atk = null;
      h.glided = false;
      h.wingT = 0;
      h.vy = -C.stomp;
      h.vx *= 0.3;
      G.emit("stompStart", { x: h.x, y: h.y });
    } else if (down) {
      // the plunge: wings swept back, Kit the point of a brush. It goes where the stick points, or almost straight down
      if (inp.x) h.face = inp.x;
      h.dive = { t: 0, hit: new Set() };
      h.atk = null;
      h.glided = false;
      h.wingT = 0;
      h.vx = inp.x ? h.face * C.diveVx : h.face * 2;
      h.vy = -C.diveVy;
      G.emit("dive", { x: h.x, y: h.y });
    } else if (dash) {
      h.dash = { t: 0, hit: new Set() };
      h.dashUsed = true;
      h.atk = h.dive = h.stomp = null;
      if (inp.x) h.face = inp.x;
      G.emit("dash", { x: h.x, y: h.y + 0.5, face: h.face });
    } else {
      if (inp.x) h.face = inp.x; // mashing Act while turning round strikes the new way
      const waited = h.chainT;
      const next = h.chain === 2 ? HELD : CHAIN;
      const n = (h.chain = waited < next && h.chain < 3 ? h.chain + 1 : 1);
      const move = strokeFor(h, inp, n, waited),
        S = STROKES[move];
      const heavy = n === 3 || move === "answer";
      h.atk = { kind: "slash", move, n, heavy, t: 0, active: S.live, dur: S.dur, cancel: S.cancel, hit: new Set() };
      h.chainT = h.openT = h.slipT = 0;
      G.emit("slash", { x: h.x, y: h.y + 0.6, n, move, heavy, face: h.face });
    }
  }
  if (h.atk) {
    h.atk.t += dt;
    if (h.atk.t > h.atk.dur) h.atk = null;
  }
  if (h.dash) {
    h.dash.t += dt;
    h.vx = h.face * C.dashSpeed;
    h.vy = 0;
    // ice in the dash's path shatters, and the dash carries on through (and can be chained, like a hit)
    const ax = Math.floor(h.x + h.face * (h.w / 2 + C.dashSpeed * dt + 0.05));
    for (let cy = Math.floor(h.y + 0.05); cy <= Math.floor(h.y + h.h - 0.05); cy++)
      if (G.shatter?.(ax, cy)) h.dashUsed = false;
    if (h.dash.t > C.dashLen) {
      h.dash = null;
      if (h.glided) h.wingT = C.wingHold;
      h.vx = h.face * f.run;
    }
  }

  // movement
  if (!h.dodge && !h.dash && !h.draw) {
    // crouching gathers the leap. (With the stick still pushed forward it takes a crouch already begun: a thumb that sags
    // in a run doesn't stop it)
    const crouch = knows(G, "moon") && h.ground && inp.down && (!inp.x || h.charge > 0.12);
    const busy = h.ground && h.atk;
    const stun = h.hurtT > 0.23; // the first moment of a hit carries you back; steering returns after it
    let target =
      crouch || stun
        ? stun
          ? h.vx
          : 0
        : inp.x *
          (h.gliding ? C.glideRun : f.run) *
          (G.wind ? pace(G, inp.x, h.ground, h.gliding) : 1) *
          (h.parry && !h.gliding && h.parry.t > h.parry.win ? 0.55 : 1);
    if (h.kick > 0) {
      h.kick -= dt;
      target = h.vx;
    }
    if (busy) target *= STROKES[h.atk.move]?.carry ?? 0.3;
    if (h.hold > C.drawFrom) target = 0; // rooted, the tail raised
    // wind from behind fills open wings (it moves nobody else: see wind.js)
    const into = G.wind ? against(G, inp.x || h.face) : 0;
    if (h.gliding && into < 0) target += G.wind * WIND.carry;
    if (h.dive) target = h.vx;
    let accel = h.ground ? (h.onIce ? 9 : f.accel) : (h.gliding ? C.glideAccel : f.accel) * (inp.x ? C.airMul : 0.55);
    if (h.ground && h.vx * target < 0 && !h.onIce) accel *= C.turnMul;
    const dv = target - h.vx;
    h.vx += Math.sign(dv) * Math.min(Math.abs(dv), accel * dt);
    if (inp.x && !h.dive && !(h.atk && h.ground)) h.face = inp.x;
    if (crouch) h.charge = Math.min(C.leapFull, h.charge + dt);
    else if (h.ground) h.charge = Math.max(0, h.charge - dt * 3);
    h.coyote = h.ground ? C.coyote : Math.max(0, h.coyote - dt);
    // (only through a ledge: down and Jump on a lily pad would drop straight into the ink under it)
    // (held down longer, it is the leap being gathered)
    if (inp.down && inp.jump && h.charge < C.leapFrom && h.ground === "=" && !h.platform?.lily && !h.platform?.ferry) {
      h.drop = 0.25;
      h.charge = 0;
      h.buffer = 0;
    }
    h.wallT = Math.max(0, h.wallT - dt);
    if (h.buffer > 0 && h.coyote <= 0 && h.wallT > 0 && !h.ground) {
      // kick off the reed wall: up and away from it
      h.vy = C.wallJumpVy;
      h.vx = -h.wallDir * C.wallJumpVx;
      h.face = -h.wallDir;
      h.kick = C.wallKick;
      h.wallT = 0;
      h.cling = 0;
      h.buffer = 0;
      h.big = false;
      h.jumpT = G.t;
      G.emit("wallJump", { x: h.x + h.wallDir * 0.35, y: h.y + 0.5, dir: -h.wallDir });
    }
    if (h.buffer > 0 && h.coyote > 0) {
      let v = f.jump;
      h.big = false;
      if (h.charge > 0.08) {
        v = f.jump + (C.leapMax - f.jump) * Math.min(1, h.charge / C.leapFull);
        h.big = true;
        G.emit("bigJump", { x: h.x, y: h.y, k: h.charge / C.leapFull });
      } else G.emit("jump", { x: h.x, y: h.y });
      h.vy = v;
      h.charge = 0;
      h.ground = null;
      h.coyote = 0;
      h.buffer = 0;
      h.jumpT = G.t;
    }
    let g = C.G;
    // the wings don't open for a jump that is buffered for the landing just below (the glide would delay it)
    const landing = h.buffer > 0 && h.vy < 0 && floorWithin(G, h, -h.vy * h.buffer + 0.05);
    const spread =
      knows(G, "wings") &&
      !h.dive &&
      !h.stomp &&
      !h.cling &&
      (inp.jumpHeld || (h.airT > 0 && (h.wingT > 0 || (h.glided && (inp.parryHeld || inp.dodgeHeld)))));
    h.gliding = spread && h.vy < (h.glided ? 0 : -C.wingOpen) && !landing;
    if (h.vy <= 0) h.big = false;
    if (!inp.jumpHeld && h.vy > C.shortHopVy && !h.stomp && !h.big) g *= C.shortHop;
    else if (inp.jumpHeld && Math.abs(h.vy) < C.apexHang && !h.stomp && !h.dive) g *= 0.5;
    else if (h.vy < 0 && !h.gliding && !h.stomp && !h.dive) g *= C.fallMul;
    if (h.dive) {
      h.dive.t += dt;
      if (h.dive.t > 0.55) h.dive = null;
    }
    // (a jump just off a ledge, or a spring, that sends Kit up ends a pound or a plunge)
    if (h.vy > 0) h.stomp = h.dive = null;
    if (!h.stomp && !h.dive) h.vy -= g * dt;
    // updrafts lift open wings high; without them Kit feels a little of it
    const cells = touching(L, h, ["^"]);
    if (cells.has("^")) {
      // open wings ride the warm air up; without them there is only a little lift
      if (spread) {
        h.gliding = true;
        freshInk(h);
        h.vy = Math.min(9, h.vy + (g + C.updraft * 2) * dt);
      } else h.vy = Math.min(4, h.vy + C.updraft * dt);
    }
    // wings turned into the wind climb like a kite
    if (into > 0.4 && spread && h.glided && h.vy < WIND.kite * into) {
      h.gliding = true;
      h.vy = Math.min(WIND.kite * into, h.vy + (g + C.updraft) * dt);
    }
    // the Frost Owl's storm carries open wings as high as it blows (greatActs.js), and holds them there
    if (G.lift && spread) {
      h.gliding = true;
      freshInk(h);
      h.airDodge = true;
      h.dashUsed = false;
      const rise = Math.max(-C.glideFall, Math.min(9, (G.lift - h.y) * 3.5));
      if (h.vy < rise) h.vy = Math.min(rise, h.vy + (g + C.updraft * 5) * dt);
    }
    if (h.gliding) {
      if (!h.glided) G.emit("wings", { x: h.x, y: h.y + 0.6 });
      h.glided = true;
      const was = h.wingInk;
      if (h.vy < 0) h.wingInk = Math.max(0, h.wingInk - dt / C.wingTime);
      if (was > 0 && h.wingInk <= 0) G.emit("wingsDry", { x: h.x, y: h.y + 0.6 });
      const fall = h.wingInk > 0 ? C.glideFall : C.wingDry;
      if (h.vy < -fall) h.vy = Math.min(-fall, h.vy + (C.wingCatch + g) * dt);
    }
    if (h.cling) h.vy = Math.max(h.vy, -C.clingFall);
    h.vy = Math.max(h.vy, h.stomp ? -C.stomp : h.dive ? -C.diveVy : -C.fallMax);
  }

  // a head that clips the very corner of a ceiling slides round it instead of stopping the jump dead
  if (h.vy > 0 && !h.dodge) cornerSlip(G, h, dt);

  // move
  const wasGround = h.ground;
  const fallV = h.vy;
  const hit = move(L, h, dt, { dropping: h.drop > 0, extraSolid: G.extraSolid, platforms: G.platforms });
  // a jump that meets a ledge with the feet just under its lip steps up onto it instead of sliding back down
  const push = (hit.wallR && inp.x > 0) || (hit.wallL && inp.x < 0) ? inp.x : 0;
  if (push && !hit.ground && h.vy <= 2 && !h.dodge && !h.dash && !h.stomp) {
    const lip = Math.floor(h.y) + 1;
    const wx = Math.floor(h.x + push * (h.w / 2 + 0.05));
    if (
      lip - h.y <= C.stepUp &&
      isSolid(L, wx, lip - 1, G.extraSolid) &&
      !boxSolid(G, h.x + push * 0.05, lip, h.w, h.h)
    ) {
      h.x += push * 0.05;
      h.y = lip;
      h.vy = 0;
    }
  }
  h.ground = hit.ground;
  h.groundCell = hit.groundCell;
  h.platform = hit.platform || null;
  h.onIce = hit.ground === "I";
  if (hit.ground === "S" && hit.groundCell && G.crumbleAt) {
    const fy = hit.groundCell[1];
    G.crumbleAt(Math.floor(h.x - h.w / 2 + 0.05), fy);
    G.crumbleAt(Math.floor(h.x + h.w / 2 - 0.05), fy);
  }
  if (hit.platform) {
    hit.platform.load = 0.25;
    h.x += hit.platform.dx || 0;
  }
  if (h.ground) {
    h.airDodge = true;
    h.dashUsed = false;
    h.glided = false;
    h.wingT = 0;
    freshInk(h);
    h.airT = 0;
    if (!wasGround) {
      h.landT = 0.18;
      G.emit("land", { x: h.x, y: h.y, v: -fallV, kind: h.ground });
    }
    if (h.dive) h.dive = null;
    if (h.stomp) {
      h.stomp = null;
      G.stompLand(h);
    }
    // the spot a fall into ink puts you back on: firm ground under both feet, so you never come back teetering
    // on a ledge's lip (and straight back into the pool if the direction is still held)
    if (h.ground !== "C" && h.ground !== "S" && h.ground !== "=" && !hit.platform && !G.boss) {
      const fy = Math.floor(h.y - 0.5);
      // (never on something that can give way later: an ice block shattered since left the spot hanging over the ink)
      const firm = (x) => isSolid(L, Math.floor(x), fy) && !"SXCHu".includes(cellAt(L, Math.floor(x), fy));
      if (firm(h.x - h.w / 2 - 0.1) && firm(h.x + h.w / 2 + 0.1)) {
        h.safe.x = h.x;
        h.safe.y = h.y;
      }
    }
  } else h.airT += dt;
  if (h.dodge && (hit.wallL || hit.wallR)) h.vx = 0;

  // a reed wall beside Kit, held into while in the air: it clings there
  const was = h.cling;
  h.cling = 0;
  if (!h.ground && inp.x && !h.dodge && !h.dash && !h.stomp && h.vy < 1.5 && h.kick <= 0) {
    const cx = Math.floor(h.x + inp.x * (h.w / 2 + 0.06));
    for (let cy = Math.floor(h.y + 0.15); cy <= Math.floor(h.y + h.h - 0.15); cy++)
      if (cellAt(L, cx, cy) === "Y") h.cling = inp.x;
  }
  if (h.cling) {
    h.wallDir = h.cling;
    h.wallT = C.wallGrace;
    h.face = h.cling;
    h.airDodge = true;
    h.dashUsed = false;
    h.glided = false;
    freshInk(h);
    if (!was) G.emit("cling", { x: h.x + h.cling * 0.35, y: h.y + 0.5, dir: h.cling });
  }

  // hazards
  const t = touching(L, h, ["x"]);
  // ink takes you once you dip into it (the pool's surface is drawn a little below its top cell), not on a brush
  const dip = touching(L, { x: h.x, y: h.y + 0.32, w: h.w * 0.6, h: Math.max(0.2, h.h - 0.32) }, ["w"]);
  if (dip.has("w") || h.y < -2) G.pit();
  else if (t.has("x") && h.inv <= 0 && !h.dodge) {
    hurtHero(G, 1, { x: h.x - h.face });
    h.vy = 13;
  }
  h.x = Math.max(0.4, Math.min(L.w - 0.4, h.x));
  if (h.ground && Math.abs(h.vx) > 0.5) h.runPhase += (dt * Math.abs(h.vx)) / f.run;
}

/** Rising into a ceiling with only the edge of the head under it: nudge sideways past the corner. */
const CORNER = 0.32;
function cornerSlip(G, h, dt) {
  const top = h.y + h.h;
  const cy = Math.floor(top + h.vy * dt);
  if (cy === Math.floor(top - 0.001)) return; // already in that row
  const hw = h.w / 2;
  const xl = Math.floor(h.x - hw + 0.001),
    xr = Math.floor(h.x + hw - 0.001);
  const solid = (cx) => isSolid(G.L, cx, cy, G.extraSolid);
  let blockedL = false,
    blockedR = false;
  for (let cx = xl; cx <= xr; cx++)
    if (solid(cx)) cx === xl ? (blockedL = true) : cx === xr ? (blockedR = true) : (blockedL = blockedR = true);
  if (blockedL === blockedR) return;
  const into = blockedL ? xl + 1 - (h.x - hw) : h.x + hw - xr;
  if (into <= 0 || into > CORNER) return;
  const nx = h.x + (blockedL ? into + 0.002 : -into - 0.002);
  if (!boxSolid(G, nx, h.y, h.w, h.h) && !solid(Math.floor(nx + (blockedL ? -hw + 0.001 : hw - 0.001)))) h.x = nx;
}

/**
 * The great stroke: Kit stands still with Act held, a drop swells on the raised tail, and letting go sends it through whatever
 * stands ahead, out the other side. It cuts ink out of the air and fells straw walls, but never carries off a ledge.
 */
function drawCut(G, dt, inp) {
  const h = G.hero,
    enough = (h.drawAt = drawReady(G, C.drawReady));
  if (h.draw) {
    const d = h.draw;
    d.t += dt;
    h.vx = h.face * C.drawSpeed;
    h.vy = -0.001;
    const ahead = h.x + h.face * (h.w / 2 + C.drawSpeed * dt + 0.05);
    for (let cy = Math.floor(h.y + 0.05); cy <= Math.floor(h.y + h.h - 0.05); cy++) G.fell?.(Math.floor(ahead), cy);
    for (const s of G.shots)
      if (s.owner === "foe" && Math.abs(s.x - h.x) < 1.6 && s.y > h.y - 0.3 && s.y < h.y + 1.9) {
        s.life = 0;
        G.emit("cutShot", { x: s.x, y: s.y, kind: s.kind });
      }
    // (the drop ahead is seen in time: the last step stays on the ground)
    const drop = !floorWithin(G, { ...h, x: h.x + h.face * 0.6 }, 1.2);
    if (d.t > C.drawLen || drop) {
      h.draw = null;
      h.vx = drop ? 0 : h.face * 3;
      h.atk = { kind: "sheathe", t: 0, active: [9, 9], dur: 0.26, cancel: 0.16, hit: new Set() };
    }
    return;
  }
  const free = h.ground && h.charge <= 0 && !h.dodge && !h.dash && !h.parry && h.hurtT <= 0 && h.stunT <= 0;
  // (steering keeps it from starting, so a thumb left on Act never stops a run; once it has, the stick only turns)
  if (inp.actHeld && free && (h.hold > C.drawFrom || !inp.x)) {
    const was = h.hold;
    h.hold += dt;
    if (inp.x && h.hold > C.drawFrom) h.face = inp.x;
    if (was <= C.drawFrom && h.hold > C.drawFrom) G.emit("drawStance", { x: h.x, y: h.y });
    if (was < enough && h.hold >= enough) G.emit("drawReady", { x: h.x, y: h.y + 0.5, face: h.face });
    return;
  }
  const ready = h.hold >= enough && free && !inp.actHeld;
  h.hold = 0;
  if (!ready) return;
  h.draw = { t: 0, x0: h.x, hit: new Set() };
  h.atk = null;
  h.want.act = 0;
  h.inv = Math.max(h.inv, C.drawLen + 0.08);
  G.emit("drawCut", { x: h.x, y: h.y + 0.6, face: h.face });
}

/** The violet ink on the tail, thrown in one long stroke that goes on through what it hits. */
function inkWave(G, inp) {
  const h = G.hero;
  h.soak = 0;
  if (inp.x) h.face = inp.x;
  h.atk = { kind: "throw", wet: true, t: 0, active: [9, 9], dur: 0.26, cancel: 0.16, hit: new Set() };
  G.shots.push({
    owner: "hero",
    kind: "wave",
    wave: new Set(),
    ghost: true,
    r: 0.7,
    life: 0.6,
    grav: 0,
    x: h.x + h.face * 0.6,
    y: h.y + 0.75,
    vx: h.face * C.waveSpeed,
    vy: 0,
    born: G.t,
  });
  G.emit("inkWave", { x: h.x, y: h.y + 0.7, face: h.face });
}

/** The gold ring is thrown at the Guardian, or the nearest ink creature ahead. */
function counterFold(G, inp) {
  const h = G.hero;
  h.counter = 0;
  if (inp.x) h.face = inp.x;
  const c = heroCentre(h);
  const b = G.boss && !G.boss.dead && G.boss.state === "fight" ? G.boss : null;
  const bb = b?.hitBox();
  let tgt = bb ? { x: (bb.x0 + bb.x1) / 2, y: (bb.y0 + bb.y1) / 2 } : null;
  if (!tgt) {
    let best = 15;
    for (const e of G.foes) {
      if (e.dead || e.kind === "icicle" || (e.x - h.x) * h.face < -0.5) continue;
      const d = Math.hypot(e.x - c.x, e.y + e.h / 2 - c.y);
      if (d < best) ((best = d), (tgt = { x: e.x, y: e.y + e.h / 2 }));
    }
  }
  tgt ||= { x: c.x + h.face * 10, y: c.y };
  const d = Math.hypot(tgt.x - c.x, tgt.y - c.y) || 1;
  h.face = tgt.x < h.x ? -1 : 1;
  h.atk = { kind: "throw", gold: true, t: 0, active: [9, 9], dur: 0.3, cancel: 0.18, hit: new Set() };
  G.shots.push({
    owner: "hero",
    kind: "counter",
    counter: true,
    ghost: true,
    r: 0.45,
    life: 1.6,
    grav: 0,
    x: c.x + h.face * 0.4,
    y: c.y + 0.2,
    vx: ((tgt.x - c.x) / d) * C.counterSpeed,
    vy: ((tgt.y - c.y) / d) * C.counterSpeed,
    born: G.t,
  });
  G.hitstop = Math.max(G.hitstop, 0.05);
  G.emit("counter", { x: c.x, y: c.y, face: h.face });
}

/** The hero's own attacks against anything with a box and a hurt(). */
export function heroHits(G, target, hurt, { slip = true } = {}) {
  const h = G.hero;
  // (the falling mallet knocks a crow out of the air; what stands on the ground feels it land, see stompLand)
  if (h.stomp && target.kind !== "crow") return false;
  const ab = attackBox(h);
  if (!ab || (ab.kind === "slip" && !slip)) return false;
  const tb = target.box;
  if (!tb || !overlap(ab, tb)) return false;
  const tag = h.stomp || h.draw || h.dash || h.dive || h.dodge || h.atk;
  if (!tag || tag.hit.has(target)) return false;
  tag.hit.add(target);
  litBlow(G, charmBlow(G, ab.dmg, ab.kind), ab.kind, (n) => hurt(n, ab.kind));
  if (h.dive || h.stomp) {
    // pogo: bounce off whatever the plunge or the pound hit
    h.dive = h.stomp = null;
    h.vy = 15;
    h.airDodge = true;
    h.dashUsed = false;
    freshInk(h);
    G.emit("pogo", { x: h.x, y: h.y });
  }
  if (h.dash) h.dashUsed = false; // a dash that connects can be chained
  return true;
}
