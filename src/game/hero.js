// The paper hero: three forms it refolds between mid-move, the fan parry, the slip into the page, and every attack.
import { move, touching, overlap, isSolid, cellAt } from "./world.js";

export const FORMS = {
  fox: { name: "Fox", w: 0.7, h: 1.1, run: 8.4, jump: 19, accel: 70 },
  crane: { name: "Crane", w: 0.72, h: 1.0, run: 7.2, jump: 16.5, accel: 55 },
  hare: { name: "Hare", w: 0.7, h: 1.1, run: 7, jump: 18, accel: 60 },
};
const ORDER = ["fox", "crane", "hare"];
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
  updraft: 15,
  parryWin: 0.16, // the perfect window
  wingWin: 0.2, // ...a little wider for the Crane's wing beat: the thumb has to lift and come down again first
  wingHold: 0.45, // the wings stay spread this long after a parry or a slip in the glide, without Jump held
  wingLift: 12, // a perfect parry in the glide lifts the Crane
  parryLen: 0.34, // how long the fan stays open
  parryWhiffCd: 0.22, // a missed parry can't be mashed
  slipLen: 0.28,
  slipSpeed: 11,
  slipCd: 0.38,
  hareChargeMax: 0.55,
  hareJumpMax: 29,
  stomp: 36,
  diveVx: 12,
  diveVy: 19,
  headBounce: 13, // coming down on an ink creature's head bounces the hero this high
  // the Fox on a reed wall: it clings and slides slowly down, and a jump kicks it off and up the other way
  clingFall: 3,
  wallJumpVy: 17.5,
  wallJumpVx: 8.5,
  wallKick: 0.16, // steering is held this long after a kick-off, so the kick carries
  wallGrace: 0.1, // a jump pressed just after letting go of the wall still kicks off it
  dashSpeed: 21,
  dashLen: 0.17,
  stun: 0.45, // how long a blow turned aside by a duelist leaves Kit reeling
  invHurt: 1.0,
  // a press that comes a moment too early (mid-slash, fan still closing) is kept this long instead of lost
  bufAct: 0.14,
  bufParry: 0.09,
  bufDodge: 0.12,
  maxHp: 5,
  // every third perfect parry in a row charges the fan: the next Act throws a Counter-fold, a gold paper dart
  counterEvery: 3,
  counterLen: 4,
  mendEvery: 5, // every fifth perfect parry in a row without a hit mends a heart
  counterSpeed: 23,
  // the draw cut: Act held with the Fox standing still gathers it, letting go looses it
  drawFrom: 0.2, // held this long, the hand goes to the sword (a slow tap never does)
  drawReady: 0.55, // ...and from here on it is ready
  drawSpeed: 40,
  drawLen: 0.15,
  drawDmg: 9,
  // violet ink slipped through soaks the blade: the next Act throws it
  soakLen: 5,
  waveSpeed: 21,
};

export function makeHero(x, y, form = "fox") {
  const f = FORMS[form];
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    w: f.w,
    h: f.h,
    form,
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
    chainT: 0,
    parry: null,
    parryCd: 0,
    dodge: null,
    dodgeCd: 0,
    inv: 0,
    hp: C.maxHp,
    maxHp: C.maxHp,
    refold: 0,
    refoldFrom: null,
    safe: { x, y },
    dive: null,
    stomp: false,
    big: false,
    gliding: false,
    glided: false, // the wings have opened since the feet last left the ground
    wingT: 0, // the wings stay spread by themselves this much longer
    drop: 0,
    dash: null,
    want: { act: 0, parry: 0, dodge: 0 },
    // for the puppet animations
    runPhase: 0,
    landT: 0,
    hurtT: 0,
    locked: false, // blade to blade with a foe: only a parry or a slip gets out of it
    stunT: 0, // reeling from a parried blow: nothing answers until it is over
    jumpT: 0,
    airT: 0,
    lastAct: 0,
    counter: 0,
    hold: 0, // how long Act has been held towards a draw cut
    draw: null, // the draw cut under way
    soak: 0, // violet ink on the blade, for this much longer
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
  if (h.dive) return { x0: h.x - 0.55, x1: h.x + 0.55, y0: h.y - 0.35, y1: h.y + 0.6, dmg: 4, kind: "dive" };
  // a slip cuts through what it passes: dodging a shot never means taking (or giving) nothing from the creature
  if (h.dodge)
    return { x0: h.x - h.w / 2 - 0.2, x1: h.x + h.w / 2 + 0.2, y0: h.y, y1: h.y + h.h, dmg: 2, kind: "slip" };
  if (!a || a.t < a.active[0] || a.t > a.active[1]) return null;
  if (a.kind === "slash") {
    const w = a.n === 3 ? 2.1 : 1.75;
    const x0 = h.face > 0 ? h.x - 0.2 : h.x - w + 0.2;
    return { x0, x1: x0 + w, y0: h.y - 0.25, y1: h.y + 1.45, dmg: a.n === 3 ? 3 : 2, kind: "slash" };
  }
  if (a.kind === "flap") {
    const x0 = h.face > 0 ? h.x - 0.3 : h.x - 1.6;
    return { x0, x1: x0 + 1.9, y0: h.y - 0.2, y1: h.y + 1.4, dmg: 1, kind: "flap" };
  }
  if (a.kind === "kick") {
    const x0 = h.face > 0 ? h.x : h.x - 1.6;
    return { x0, x1: x0 + 1.6, y0: h.y, y1: h.y + 0.9, dmg: 2, kind: "kick" };
  }
  return null;
}

export function refold(G, to) {
  const h = G.hero;
  if (!to || to === h.form || G.state !== "play") return;
  const f = FORMS[to];
  // keep the feet where they are; don't refold into a ceiling (in the air, a taller fold tucks its feet down instead)
  if (f.h > h.h || f.w > h.w) {
    const fits = (y) => !boxSolid(G, h.x, y, f.w, f.h);
    if (!fits(h.y)) {
      if (!h.ground && fits(h.y - (f.h - h.h))) h.y -= f.h - h.h;
      else return G.emit("refoldBlocked", { x: h.x, y: h.y + h.h / 2, form: to });
    }
  }
  h.refoldFrom = h.form;
  h.form = to;
  h.w = f.w;
  h.h = f.h;
  h.refold = 0.16;
  h.atk = null;
  h.dive = null;
  h.stomp = false;
  h.dash = h.draw = null;
  h.charge = h.hold = 0;
  h.big = h.glided = false;
  h.wingT = 0;
  if (!h.ground && h.vy < 0) h.vy *= 0.5; // a refold in the air catches you for a moment
  G.emit("refold", { x: h.x, y: h.y + h.h / 2, form: to });
}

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
  h.chainT = 0;
  h.charge = h.hold = 0;
  h.want.act = h.want.parry = h.want.dodge = h.buffer = 0;
  if (h.ground) h.vx = dir * 4;
  G.hitstop = Math.max(G.hitstop, 0.08);
  G.emit("stunned", { x: h.x, y: h.y + h.h });
}

export function hurtHero(G, n, from, { pit = false } = {}) {
  const h = G.hero;
  if (G.state !== "play") return false;
  if (!pit && h.dodge && h.inv <= 0 && !h.dodge.passed) {
    // the blow passed straight through a slip, and violet ink leaves some of itself on the blade
    h.dodge.passed = true;
    G.emit("slipPast", { x: h.x, y: h.y + h.h / 2, fromX: from?.x });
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
  h.stomp = false;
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
  if (h.counter > 0) {
    h.counter = 0;
    G.emit("counterLost", { x: h.x, y: h.y + h.h / 2 });
  }
  // what struck: gold ink (a parry would have sent it back), violet ink (a slip or a jump), or anything else
  const k = from?.kind;
  const ink = k === "crow" || from?.gold ? "gold" : k === "gold" || k === "violet" ? k : null;
  G.emit("hurt", { x: h.x, y: h.y + h.h / 2, fromX: from?.x, fromY: from?.y, pit, ink, glide: h.gliding });
  if (h.hp <= 0) G.die();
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
    inp = { ...inp, x: 0, jump: false, act: false, form: null, parry: late && inp.parry, dodge: late && inp.dodge };
  }
  const L = G.L;
  let f = FORMS[h.form];
  h.inv = Math.max(0, h.inv - dt);
  h.parryCd = Math.max(0, h.parryCd - dt);
  h.dodgeCd = Math.max(0, h.dodgeCd - dt);
  h.refold = Math.max(0, h.refold - dt);
  h.chainT = Math.max(0, h.chainT - dt);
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
  want.dodge = inp.dodge ? C.bufDodge : Math.max(0, want.dodge - bdt);
  h.buffer = inp.jump ? C.buffer : Math.max(0, h.buffer - bdt);

  // refold
  if (inp.form) {
    let to = inp.form;
    // (only through the folds Kit has on this page)
    if (to === "next" || to === "prev") {
      const have = ORDER.filter((f) => G.forms.includes(f));
      to = have[(have.indexOf(h.form) + (to === "next" ? 1 : have.length - 1)) % have.length];
    }
    if (G.forms.includes(to)) refold(G, to);
    f = FORMS[h.form];
  }

  // one thumb holds the glide, so for the Crane in the air the same button also parries: let go of Jump, tap it again,
  // and the wings beat.
  // (Parry itself works too: the wings stay spread while the thumb is over there)
  h.wingT = Math.max(0, h.wingT - dt);
  const aloft = h.form === "crane" && !h.ground && h.coyote <= 0 && !h.dive;
  const beat = aloft && inp.jump && !floorWithin(G, h, Math.max(0, -h.vy) * C.buffer + 0.05);
  if (beat) want.parry = C.bufParry;

  // parry: the paper fan snaps open; a perfect window, then it closes
  if (want.parry > 0 && h.stunT <= 0 && !h.parry && h.parryCd <= 0 && !h.dodge && !h.draw) {
    want.parry = h.hold = 0;
    h.parry = { t: 0, win: aloft ? C.wingWin : C.parryWin, wings: aloft };
    if (aloft && !inp.jumpHeld) h.wingT = C.wingHold;
    G.emit("fan", { x: h.x, y: h.y });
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
    h.atk = h.dive = h.dash = h.parry = null;
    h.stomp = false;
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
      if (aloft) h.wingT = C.wingHold;
      h.dodgeCd = C.slipCd;
      h.vx *= 0.45;
    }
  }

  drawCut(G, dt, inp);

  // attacks
  if (want.act > 0 && !h.dodge && (!h.atk || h.atk.t > h.atk.cancel) && !h.dash && !h.draw) {
    want.act = 0;
    h.lastAct = G.t;
    // in the air Act is what carries a fold on (the dash, the dive, the stomp): what is loaded waits for the ground,
    // or a dash meant to cross a gap threw a dart instead and Kit fell into the ink
    const carries = !h.ground && (h.form !== "fox" || (G.unlocks.dash && !h.dashUsed));
    if (h.counter > 0 && !carries) counterFold(G, inp);
    else if (h.soak > 0 && !carries) inkWave(G, inp);
    else if (h.form === "fox") {
      if (!h.ground && G.unlocks.dash && !h.dashUsed) {
        h.dash = { t: 0, hit: new Set() };
        h.dashUsed = true;
        h.atk = null;
        if (inp.x) h.face = inp.x;
        G.emit("dash", { x: h.x, y: h.y + 0.5, face: h.face });
      } else {
        if (inp.x) h.face = inp.x; // mashing Act while turning round strikes the new way
        h.chain = h.chainT > 0 ? (h.chain % 3) + 1 : 1;
        h.atk = {
          kind: "slash",
          n: h.chain,
          t: 0,
          active: [0.03, 0.12],
          dur: h.chain === 3 ? 0.34 : 0.24,
          cancel: 0.13,
          hit: new Set(),
        };
        h.chainT = 0.42;
        G.emit("slash", { x: h.x, y: h.y + 0.6, n: h.chain, face: h.face });
      }
    } else if (h.form === "crane") {
      if (!h.ground) {
        h.dive = { t: 0, hit: new Set() };
        h.glided = false;
        h.wingT = 0;
        h.vx = h.face * C.diveVx;
        h.vy = -C.diveVy;
        G.emit("dive", { x: h.x, y: h.y });
      } else {
        if (inp.x) h.face = inp.x;
        h.atk = { kind: "flap", t: 0, active: [0.02, 0.14], dur: 0.26, cancel: 0.2, hit: new Set() };
        h.vy = 9.5;
        h.ground = null;
        G.emit("flap", { x: h.x, y: h.y });
      }
    } else if (h.form === "hare") {
      if (!h.ground) {
        h.stomp = true;
        h.vy = -C.stomp;
        h.vx *= 0.3;
        G.emit("stompStart", { x: h.x, y: h.y });
      } else {
        if (inp.x) h.face = inp.x;
        h.atk = { kind: "kick", t: 0, active: [0.05, 0.14], dur: 0.28, cancel: 0.2, hit: new Set() };
        G.emit("kick", { x: h.x, y: h.y, face: h.face });
      }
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
      h.vx = h.face * f.run;
    }
  }

  // movement
  if (!h.dodge && !h.dash && !h.draw) {
    const crouch = h.form === "hare" && h.ground && inp.down;
    const busy = h.ground && h.atk && h.atk.kind !== "flap";
    const stun = h.hurtT > 0.23; // the first moment of a hit carries you back; steering returns after it
    let target =
      crouch || stun
        ? stun
          ? h.vx
          : 0
        : inp.x * f.run * (h.parry && !h.gliding && h.parry.t > h.parry.win ? 0.55 : 1);
    if (h.kick > 0) {
      h.kick -= dt;
      target = h.vx;
    }
    if (busy) target *= 0.3;
    if (h.hold > C.drawFrom) target = 0; // rooted, the hand on the sword
    // wind: the hare is heavy and digs in (crouching, it barely moves); the crane's spread wings catch it
    const heft = h.form === "hare" ? (crouch ? 0.04 : 0.33) : h.form === "crane" ? 1.2 : 1;
    if (G.wind) target += G.wind * heft * (h.gliding ? 0.42 : 0.3);
    if (h.dive) target = h.vx;
    let accel = h.ground ? (h.onIce ? 9 : f.accel) : f.accel * (inp.x ? C.airMul : 0.55);
    if (h.ground && h.vx * target < 0 && !h.onIce) accel *= C.turnMul;
    const dv = target - h.vx;
    h.vx += Math.sign(dv) * Math.min(Math.abs(dv), accel * dt);
    if (inp.x && !h.dive && !(h.atk && h.ground)) h.face = inp.x;
    if (crouch) h.charge = Math.min(C.hareChargeMax, h.charge + dt);
    else if (h.ground) h.charge = Math.max(0, h.charge - dt * 3);
    h.coyote = h.ground ? C.coyote : Math.max(0, h.coyote - dt);
    // (only through a ledge: down and Jump on a lily pad would drop straight into the ink under it)
    if (inp.down && inp.jump && h.form !== "hare" && h.ground === "=" && !h.platform?.lily && !h.platform?.ferry) {
      h.drop = 0.25;
      h.buffer = 0;
    }
    h.wallT = Math.max(0, h.wallT - dt);
    if (h.buffer > 0 && h.coyote <= 0 && h.wallT > 0 && h.form === "fox" && !h.ground) {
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
      if (h.form === "hare" && h.charge > 0.08) {
        v = f.jump + (C.hareJumpMax - f.jump) * Math.min(1, h.charge / C.hareChargeMax);
        h.big = true;
        G.emit("bigJump", { x: h.x, y: h.y, k: h.charge / C.hareChargeMax });
      } else G.emit("jump", { x: h.x, y: h.y });
      h.vy = v;
      h.charge = 0;
      h.ground = null;
      h.coyote = 0;
      h.buffer = 0;
      h.jumpT = G.t;
    }
    let g = C.G;
    // the crane's wings don't open for a jump that is buffered for the landing just below (the glide would delay it)
    const landing = h.buffer > 0 && h.vy < 0 && floorWithin(G, h, -h.vy * h.buffer + 0.05);
    const spread = inp.jumpHeld || (h.airT > 0 && (h.wingT > 0 || inp.parryHeld || inp.dodgeHeld));
    h.gliding = h.form === "crane" && spread && h.vy < 0 && !h.dive && !landing;
    if (h.vy <= 0) h.big = false;
    if (!inp.jumpHeld && h.vy > C.shortHopVy && !h.stomp && !h.big) g *= C.shortHop;
    else if (inp.jumpHeld && Math.abs(h.vy) < C.apexHang && !h.stomp && !h.dive) g *= 0.5;
    else if (h.vy < 0 && !h.gliding && !h.stomp && !h.dive) g *= C.fallMul;
    if (h.dive) {
      h.dive.t += dt;
      if (h.dive.t > 0.55) h.dive = null;
    }
    if (!h.stomp && !h.dive) h.vy -= g * dt;
    // updrafts lift a gliding crane high; everyone else feels a little of it
    const cells = touching(L, h, ["^"]);
    if (cells.has("^")) {
      // a crane with its wings open rides the warm air up; everyone else only feels a little lift
      const riding = h.form === "crane" && spread && !h.dive;
      if (riding) {
        h.gliding = true;
        h.vy = Math.min(9, h.vy + (g + C.updraft * 2) * dt);
      } else h.vy = Math.min(4, h.vy + C.updraft * dt);
    }
    if (h.gliding) {
      h.glided = true;
      h.vy = Math.max(h.vy, -C.glideFall);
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
    h.airT = 0;
    if (!wasGround) {
      h.landT = 0.18;
      G.emit("land", { x: h.x, y: h.y, v: -fallV, kind: h.ground });
    }
    if (h.dive) h.dive = null;
    if (h.stomp) {
      h.stomp = false;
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

  // a reed wall beside the Fox, held into while in the air: it clings there
  const was = h.cling;
  h.cling = 0;
  if (h.form === "fox" && !h.ground && inp.x && !h.dodge && !h.dash && !h.stomp && h.vy < 1.5 && h.kick <= 0) {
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
 * The draw cut: the Fox stands still with Act held, the hand goes to the sword, and letting go sends it through whatever
 * stands ahead, out the other side. It cuts ink out of the air and fells straw walls, but never carries off a ledge.
 */
function drawCut(G, dt, inp) {
  const h = G.hero;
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
  const free = h.form === "fox" && h.ground && !h.dodge && !h.dash && !h.parry && h.hurtT <= 0 && h.stunT <= 0;
  // (steering keeps it from starting, so a thumb left on Act never stops a run; once it has, the stick only turns)
  if (inp.actHeld && free && (h.hold > C.drawFrom || !inp.x)) {
    const was = h.hold;
    h.hold += dt;
    if (inp.x && h.hold > C.drawFrom) h.face = inp.x;
    if (was <= C.drawFrom && h.hold > C.drawFrom) G.emit("drawStance", { x: h.x, y: h.y });
    if (was < C.drawReady && h.hold >= C.drawReady) G.emit("drawReady", { x: h.x, y: h.y + 0.5, face: h.face });
    return;
  }
  const ready = h.hold >= C.drawReady && free && !inp.actHeld;
  h.hold = 0;
  if (!ready) return;
  h.draw = { t: 0, x0: h.x, hit: new Set() };
  h.atk = null;
  h.want.act = 0;
  h.inv = Math.max(h.inv, C.drawLen + 0.08);
  G.emit("drawCut", { x: h.x, y: h.y + 0.6, face: h.face });
}

/** The violet ink on the blade, thrown in one long stroke that goes on through what it hits. */
function inkWave(G, inp) {
  const h = G.hero;
  h.soak = 0;
  if (inp.x) h.face = inp.x;
  h.atk = { kind: "throw", t: 0, active: [9, 9], dur: 0.26, cancel: 0.16, hit: new Set() };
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

/** The charged fan snaps shut and throws a gold paper dart at the Guardian, or the nearest ink creature ahead. */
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
  h.atk = { kind: "throw", t: 0, active: [9, 9], dur: 0.3, cancel: 0.18, hit: new Set() };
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
  const ab = attackBox(h);
  if (!ab || (ab.kind === "slip" && !slip)) return false;
  const tb = target.box;
  if (!tb || !overlap(ab, tb)) return false;
  const tag = h.draw || h.dash || h.dive || h.dodge || h.atk;
  if (!tag || tag.hit.has(target)) return false;
  tag.hit.add(target);
  hurt(ab.dmg, ab.kind);
  if (h.dive) {
    // pogo: bounce off whatever the dive hit
    h.dive = null;
    h.vy = 15;
    h.airDodge = true;
    h.dashUsed = false;
    G.emit("pogo", { x: h.x, y: h.y });
  }
  if (h.dash) h.dashUsed = false; // a dash that connects can be chained
  return true;
}
