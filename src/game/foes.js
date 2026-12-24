// The Hush's ink creatures that walk, spit, swoop and fall across the pages, and every shot of ink in flight.
import { move, overlap, boxOf, floorBelow, isSolid, cellAt } from "./world.js";
import { hurtHero, heroHits, heroCentre, C } from "./hero.js";
import { wardenStats, wardenTakes, wardenReads, updateWarden } from "./warden.js";
import { isDuelist, duelistStats, duelTakes, duelBusy, updateDuelist } from "./duelist.js";

const KINDS = {
  b: "blot",
  s: "spitter",
  v: "spitterV",
  r: "crow",
  i: "icicle",
  n: "puff",
  f: "frostblot",
  j: "frog",
  W: "warden",
  B: "blade",
  T: "lancer",
};
/**
 * How fast the creatures are. Kit crosses a phone's view in about a second and a half, so a thrower has to get a shot
 * off in that time (and one more at arm's length), or walking up and striking is always better than the parry.
 */
export const PACE = {
  spit: { first: 0.12, wind: 0.42, close: 0.32, cd: 1, gold: 11, violet: 9, twice: 0.36 },
  puff: { first: 0.12, wind: 0.42, cd: 1.35, speed: 7.5 },
  close: 3.6, // this near, a thrower doesn't wait: it answers at once
  crow: { aim: 0.58, speed: 16, cd: 0.9 },
  frog: { crouch: 0.3, cd: 0.7 },
  // a blot in reach flashes gold and throws itself at Kit: parried, it lies stunned (a frost blot comes once more first)
  lunge: {
    reach: 5.6,
    wind: 0.48,
    windFierce: [0.36, 0.48, 0.72],
    again: 0.4,
    speed: 15,
    len: 0.36,
    rest: 0.55,
    cd: 0.9,
  },
  stun: 1.3,
  chase: 1.65, // a blot that has seen Kit comes at Kit this much faster than it strolls
};
export const foeChars = Object.keys(KINDS);

export function makeFoe(e, i, { fierce = false } = {}) {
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
    case "blot":
      return { ...base, speed: 1.7, hp: 4, fierce, lcd: 0.35 };
    case "warden":
      return { ...base, ...wardenStats(fierce) };
    case "blade":
    case "lancer":
      return { ...base, ...duelistStats(kind, fierce) };
    case "frostblot":
      return { ...base, speed: 2.6, hp: 6, w: 1.0, h: 0.85, fierce: true, lcd: 0.35 };
    case "spitter":
    case "spitterV":
      return { ...base, w: 0.9, h: 1.3, hp: 4, cd: PACE.spit.first, violet: kind === "spitterV", fierce };
    case "crow":
      return { ...base, y: e.y + 0.4, w: 0.9, h: 0.7, hp: 1, mode: "hover", fierce, home: { x: e.x, y: e.y + 0.4 } };
    case "icicle": {
      return { ...base, w: 0.5, h: 1.2, hp: 1, mode: "hang", y: e.y - 0.2, home: { x: e.x, y: e.y - 0.2 } };
    }
    case "puff":
      return { ...base, w: 1.1, h: 1.0, hp: 4, cd: PACE.puff.first };
    case "frog":
      return { ...base, w: 0.95, h: 0.75, hp: 4, cd: 0.6 + (i % 3) * 0.3, ground: true };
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
      if (G.signs.some((m) => Math.floor(m.x) === nx && Math.abs(m.y - y) < 1)) return nx + 0.5 - dir * READING;
    }
  };
  // a small stone has no room for landings: there the walker has all of it
  const inset = scan(1, INSET) - scan(-1, INSET) > 1.5 ? INSET : e.w / 2 + 0.1;
  return { lo: Math.min(e.x, scan(-1, inset)), hi: Math.max(e.x, scan(1, inset)) };
}

export function hurtFoe(G, e, n, how) {
  if (e.dead) return;
  if (e.kind === "warden") {
    if (wardenReads(G, e, how)) return;
    n = wardenTakes(e, n, how);
  }
  if (isDuelist(e)) {
    n = duelTakes(G, e, n, how);
    if (!n) return; // turned aside
  }
  e.hp -= n;
  e.flash = G.t;
  // a finishing blow (the combo's third slash, or the kill) lands harder: a longer freeze and a bigger shove
  const heavy = e.hp <= 0 || G.hero.atk?.n === 3;
  if (e.kind !== "warden" && !isDuelist(e) && !e.lunge) {
    // (in the middle of a lunge a blade doesn't stop it: only the fan does)
    e.vx = (e.x > G.hero.x ? 1 : -1) * (heavy ? 6 : 4.5);
    e.stagger = 0.28; // walkers reel back instead of walking straight into the next swing
  }
  G.hitstop = Math.max(G.hitstop, heavy ? 0.075 : 0.045);
  G.emit("hitFoe", { x: e.x, y: e.y + e.h / 2, kind: e.kind, how });
  if (e.hp <= 0) {
    e.dead = true;
    e.deadT = G.t;
    G.stats.foes++;
    G.emit("foeDown", { x: e.x, y: e.y + e.h / 2, kind: e.kind });
  }
}

/** The fan meets something at (x, y): a perfect parry if the fan is in its window and close enough. */
export function tryParry(G, x, y, reach = 1.45) {
  const h = G.hero;
  if (!h.parry || h.parry.t > h.parry.win) return false;
  const c = heroCentre(h);
  if (Math.hypot(x - c.x, y - c.y) > reach) return false;
  if (h.parry.wings && !h.ground) {
    // struck in the glide: the beat of the wings carries the Crane up a little, and they stay spread
    h.vy = Math.max(h.vy, C.wingLift);
    h.wingT = C.wingHold + 0.2;
    h.airDodge = true;
  }
  h.parry = null;
  h.parryCd = 0;
  h.inv = Math.max(h.inv, 0.22);
  G.stats.parries++;
  G.stats.chain++;
  G.stats.best = Math.max(G.stats.best, G.stats.chain);
  G.hitstop = Math.max(G.hitstop, 0.085);
  G.emit("parry", { x, y, chain: G.stats.chain });
  if (G.stats.chain % C.mendEvery === 0 && h.hp < h.maxHp) {
    h.hp++;
    G.emit("mend", { x: h.x, y: h.y + h.h });
  }
  if (G.stats.chain % C.counterEvery === 0) {
    if (h.counter <= 0) G.emit("counterReady", { x: h.x, y: h.y + h.h / 2 });
    h.counter = C.counterLen;
  }
  return true;
}

const CROW_WAIT = 0.9; // a crow holds its swoop for a jump at most this long

export function shoot(G, s) {
  G.shots.push({ r: 0.3, life: 5, owner: "foe", grav: 0, ...s, born: G.t });
}

const canLunge = (e, dx, dy) =>
  e.spotted && e.ground && e.lcd <= 0 && Math.abs(dx) < PACE.lunge.reach && Math.abs(dy) < 1.3;

/** A blot's lunge: it gathers itself with a gold flash, flies at the hero, and is spent for a moment after. */
function lunge(G, e, dt, dx, hb) {
  const P = PACE.lunge,
    l = e.lunge;
  l.t += dt;
  if (l.spent) {
    e.vx *= Math.pow(0.002, dt);
    if (l.t > P.rest) {
      e.lunge = null;
      e.lcd = P.cd + Math.random() * 0.5;
    }
    return;
  }
  if (!l.going) {
    e.vx = 0;
    if (l.t < l.wind - 0.1) e.face = dx < 0 ? -1 : 1;
    if (l.t >= l.wind) {
      l.going = true;
      l.t = 0;
      G.emit("lunge", { x: e.x, y: e.y, dir: e.face });
    }
    return;
  }
  e.vx = e.face * P.speed;
  if (dx * e.face > -1 && tryParry(G, e.x, e.y + e.h / 2, 1.6)) {
    e.lunge = null;
    if (l.again) {
      // frost is tougher: it bounces off the fan and comes straight back
      e.lunge = { t: 0, wind: P.again + (Math.random() < 0.4 ? 0.3 : 0), going: false, again: false };
      G.emit("windup", { x: e.x, y: e.y + 0.5, kind: "gold" });
    } else e.stun = PACE.stun;
    hurtFoe(G, e, e.kind === "frostblot" ? 3 : 4, "parry");
    e.vx = -e.face * 6;
    return;
  }
  // it may overshoot its ground a little, but never off it
  const out = e.range && (e.face > 0 ? e.x > e.range.hi + 1.2 : e.x < e.range.lo - 1.2);
  if (l.t > P.len || out || overlap(hb, e.box)) {
    if (overlap(hb, e.box)) hurtHero(G, 1, { x: e.x, y: e.y, gold: true });
    l.spent = true;
    if (out) e.vx = 0;
    l.going = false;
    l.t = 0;
  }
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
  // standing still at a page mark, or reading a sign, is a rest: nothing starts on the hero there
  const resting =
    !!h.ground &&
    Math.abs(h.vx) < 1.5 &&
    [...G.marks, ...G.signs].some((m) => Math.abs(m.x - h.x) < 1.8 && Math.abs(m.y - h.y) < 1);
  // coming down on a creature's head, in any fold, bounces off it and squashes it
  const onHead = (e) => !h.stomp && h.vy < -0.5 && h.y > e.y + e.h * 0.45 && h.hurtT <= 0 && overlap(hb, e.box);
  const bounce = (e) => {
    hurtFoe(G, e, 2, "bounce");
    h.vy = C.headBounce;
    h.airDodge = true;
    h.dashUsed = false;
    h.dive = null;
    h.inv = Math.max(h.inv, 0.12);
    G.emit("pogo", { x: h.x, y: h.y });
  };
  // crows take turns, and one that has taken aim waits out a jump: over a pond the thumb is on Jump, so it comes once
  // the feet are down (or the Crane is gliding, where the wings can answer it)
  const busy = G.foes.some((e) => e.kind === "crow" && !e.dead && (e.mode === "aim" || e.mode === "swoop"));
  let taken = busy;
  const jumping = !h.ground && !h.gliding && !h.glided;
  // one creature throws itself at the hero at a time: every lunge can be read
  let lunging = G.foes.some((e) => !e.dead && (e.lunge || (isDuelist(e) && duelBusy(e))));
  for (const e of G.foes) {
    e.box = boxOf(e);
    if (e.dead) continue;
    if (e.kind === "crow" && onHead(e)) {
      bounce(e);
      continue;
    }
    e.t += dt;
    const dx = hc.x - e.x,
      dy = hc.y - (e.y + e.h / 2);
    switch (e.kind) {
      case "blot":
      case "frostblot": {
        // the first time it notices the hero (close, level and in sight) it starts with a little hop
        const close = Math.abs(dx) < 6.5 && Math.abs(dy) < 2.5;
        if (!e.spotted && close && e.ground && seen(e)) {
          e.spotted = true;
          e.face = dx < 0 ? -1 : 1;
          e.vy = 5.5;
          G.emit("spot", { x: e.x, y: e.y + e.h, kind: e.kind });
        } else if (e.spotted && Math.abs(dx) > 11) e.spotted = false;
        if (e.stun > 0) {
          e.stun -= dt;
          e.vx *= Math.pow(0.01, dt);
        } else if (e.lunge) lunge(G, e, dt, dx, hb);
        else if (e.stagger > 0) {
          e.stagger -= dt;
          e.vx *= Math.pow(0.004, dt);
        } else if (canLunge(e, dx, dy) && !resting && seen(e) && !lunging) {
          lunging = true;
          const P = PACE.lunge;
          const wind = e.fierce ? P.windFierce[Math.floor(Math.random() * 3)] : P.wind;
          e.lunge = { t: 0, wind, going: false, again: e.kind === "frostblot" };
          e.face = dx < 0 ? -1 : 1;
          e.vx = 0;
          G.emit("windup", { x: e.x, y: e.y + 0.5, kind: "gold" });
        } else if (Math.abs(e.vx) > e.speed * PACE.chase + 0.1) e.vx *= Math.pow(0.02, dt);
        else {
          // once it has seen the hero it comes at the hero, as far as its stretch of ground goes
          const chasing = e.spotted && Math.abs(dy) < 2.5;
          e.lcd -= dt;
          e.turnT = Math.max(0, (e.turnT || 0) - dt);
          if (chasing && Math.abs(dx) > 0.8 && Math.sign(dx) !== e.face && e.turnT <= 0) {
            e.face = Math.sign(dx);
            e.turnT = 0.45; // (a jump over it gets past: it needs a moment to come about)
          }
          const ahead = e.x + e.face * (e.w / 2 + 0.1);
          const wall = isSolid(L, Math.floor(ahead), Math.floor(e.y + 0.3));
          const edge = !floorBelow(L, ahead, e.y + 0.01, 1);
          const out = e.range && (e.x < e.range.lo ? -1 : e.x > e.range.hi ? 1 : 0);
          // at the end of its ground it stands and glares while the hero is out there, and strolls back otherwise
          const held = chasing && (wall || edge || (out && out === e.face)) && Math.sign(dx) === e.face;
          if (!held && (wall || edge)) e.face *= -1;
          else if (!held && out) e.face = -out;
          e.vx = held ? 0 : e.face * e.speed * (chasing ? PACE.chase : 1);
        }
        e.vy -= C.G * dt;
        e.ground = !!move(L, e, dt, { platforms: G.platforms }).ground;
        break;
      }
      case "spitter":
      case "spitterV": {
        e.face = dx < 0 ? -1 : 1;
        const near = Math.abs(dx) < 12 && Math.abs(dy) < 7;
        const P = PACE.spit;
        const arm = Math.abs(dx) < PACE.close && Math.abs(dy) < 2.5;
        if (!near) e.cd = P.first;
        if (e.wind > 0) {
          e.wind += dt;
          if (e.wind > e.windFor) {
            e.wind = 0;
            // the later pages' gold spitters spit twice: whoever sends the first shot back never sees the second
            const twice = e.fierce && !e.violet && !e.second;
            e.second = twice;
            e.cd = twice ? 0 : P.cd + Math.random() * 0.3;
            const sx = e.x + e.face * 0.45,
              sy = e.y + 0.95;
            const d = Math.hypot(hc.x - sx, hc.y - sy) || 1;
            const sp = e.violet ? P.violet : P.gold;
            shoot(G, {
              x: sx,
              y: sy,
              vx: ((hc.x - sx) / d) * sp,
              vy: ((hc.y - sy) / d) * sp,
              kind: e.violet ? "violet" : "gold",
              src: e,
            });
            G.emit("spit", { x: sx, y: sy, kind: e.violet ? "violet" : "gold" });
          }
        } else if (near) {
          e.cd -= dt;
          // at arm's length it hurries, but never right on top of its last shot
          if (arm && !e.second) e.cd = Math.min(e.cd, P.cd - 0.55);
          if (e.cd <= 0 && !resting && seen(e)) {
            e.wind = 0.001;
            e.windFor = e.second ? (Math.random() < 0.4 ? P.twice + 0.3 : P.twice) : arm ? P.close : P.wind;
            G.emit("windup", { x: e.x, y: e.y + 1, kind: e.violet ? "violet" : "gold" });
          }
        }
        break;
      }
      case "crow": {
        if (e.mode === "hover") {
          e.x = e.home.x + Math.sin(e.t * 1.3) * 0.8;
          e.y = e.home.y + Math.sin(e.t * 2.6) * 0.3;
          e.face = dx < 0 ? -1 : 1;
          e.cd -= dt;
          if (Math.abs(dx) < 8.5 && Math.abs(dy) < 6 && e.cd <= 0 && !taken && !resting && seen(e)) {
            taken = true;
            e.mode = "aim";
            // on the later pages it holds its dive a shorter or a longer moment, so the beat has to be read
            e.aimFor = e.fierce ? [0.44, 0.58, 0.95][Math.floor(Math.random() * 3)] : PACE.crow.aim;
            e.mt = 0;
            G.emit("crowCaw", { x: e.x, y: e.y });
          }
        } else if (e.mode === "aim") {
          e.mt += dt;
          e.aim = { x: hc.x, y: hc.y };
          if (e.mt > e.aimFor && !seen(e)) {
            // the player lost sight of it while it took aim: it circles back up rather than strike unseen
            e.mode = "return";
            e.mt = 0;
          } else if (e.mt > e.aimFor && (!jumping || e.mt > e.aimFor + CROW_WAIT)) {
            // a glide is slow and straight, so it aims at where the Crane will be: it really arrives, and always in the
            // same beat, which is what makes it something to parry
            if (h.gliding) e.aim.x += h.vx * Math.min(0.5, Math.hypot(e.aim.x - e.x, e.aim.y - e.y) / PACE.crow.speed);
            const d = Math.hypot(e.aim.x - e.x, e.aim.y - e.y) || 1;
            e.vx = ((e.aim.x - e.x) / d) * PACE.crow.speed;
            e.vy = ((e.aim.y - e.y) / d) * PACE.crow.speed;
            e.face = e.vx < 0 ? -1 : 1;
            e.mode = "swoop";
            e.mt = 0;
            G.emit("swoop", { x: e.x, y: e.y });
          }
        } else if (e.mode === "swoop") {
          e.mt += dt;
          // it pulls up at the ground instead of diving into it (and flying home through it)
          const nx = e.x + e.vx * dt,
            ny = e.y + e.vy * dt;
          if (isSolid(L, Math.floor(nx), Math.floor(ny))) e.mt = 9;
          else {
            e.x = nx;
            e.y = ny;
          }
          // a swooping crow glints gold: a perfect parry knocks it out of the air
          if (tryParry(G, e.x, e.y + 0.35, 1.5)) {
            e.mode = "stunned";
            e.mt = 0;
            e.vy = 4;
            e.vx = -e.vx * 0.3;
            hurtFoe(G, e, 1, "parry");
            continue;
          }
          if (overlap(hb, e.box)) hurtHero(G, 1, e);
          if (e.mt > 1.1 || isSolid(L, Math.floor(e.x), Math.floor(e.y))) {
            e.mode = "return";
            e.mt = 0;
          }
        } else if (e.mode === "return") {
          const d = Math.hypot(e.home.x - e.x, e.home.y - e.y);
          if (d < 0.2) {
            e.mode = "hover";
            e.cd = PACE.crow.cd;
          } else {
            const step = Math.min(d, 6 * dt);
            const nx = e.x + ((e.home.x - e.x) / d) * step,
              ny = e.y + ((e.home.y - e.y) / d) * step;
            // a swoop that ended low by a bank climbs clear of it first, instead of flying home through the ground
            if (isSolid(L, Math.floor(nx), Math.floor(ny + 0.35)) || isSolid(L, Math.floor(nx), Math.floor(ny)))
              e.y += step;
            else {
              e.x = nx;
              e.y = ny;
            }
            e.face = e.home.x < e.x ? -1 : 1;
          }
        }
        break;
      }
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
          const c = cellAt(L, Math.floor(e.x), Math.floor(e.y));
          if ("#IRCXS=".includes(c) || e.y < -2) {
            e.mode = "gone";
            e.mt = 0;
            G.emit("shatter", { x: e.x, y: Math.ceil(e.y) });
          }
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
        continue; // icicles can't be hit
      }
      case "frog": {
        // an ink frog squats, swells, then leaps at the hero in a long arc; it won't leap where it can't land
        // the leap glints gold: a perfect parry swats it out of the air
        if (!e.ground && e.leaping && tryParry(G, e.x, e.y + 0.4, 1.5)) {
          e.leaping = false;
          e.stun = PACE.stun;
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
          e.vx *= Math.pow(0.0005, dt);
          if (!e.crouch) e.face = dx < 0 ? -1 : 1;
          const near = Math.abs(dx) < 8 && Math.abs(dy) < 4;
          if (e.crouch > 0) {
            e.crouch += dt;
            if (e.crouch > PACE.frog.crouch) {
              e.crouch = 0;
              const reach = Math.min(3.2, Math.max(1.2, Math.abs(dx)));
              let land = reach;
              while (land > 0.9 && !floorBelow(L, e.x + e.face * land, e.y + 0.01, 3)) land -= 0.5;
              if (land > 0.9 && !isSolid(L, Math.floor(e.x + e.face * 0.8), Math.floor(e.y + 0.5))) {
                e.vy = 12.5;
                e.vx = e.face * land * 2.2;
                e.cd = PACE.frog.cd + Math.random() * 0.3;
                e.ground = false;
                e.leaping = true;
                G.emit("frogLeap", { x: e.x, y: e.y });
              } else e.cd = 0.6;
            }
          } else if (e.stagger > 0) e.stagger -= dt;
          else if (near) {
            e.cd -= dt;
            if (e.cd <= 0 && !resting && seen(e)) {
              e.crouch = 0.001;
              G.emit("frogCroak", { x: e.x, y: e.y });
            }
          }
        }
        e.vy -= C.G * 0.9 * dt;
        const was = e.ground;
        e.ground = !!move(L, e, dt, { platforms: G.platforms }).ground;
        if (e.ground && !was) {
          e.vx = 0;
          G.emit("frogLand", { x: e.x, y: e.y });
        }
        break;
      }
      case "warden":
        updateWarden(G, e, dt, { hc, hb, resting, seen, hurtFoe });
        break;
      case "blade":
      case "lancer":
        if (updateDuelist(G, e, dt, { hc, hb, resting, seen, hurtFoe, taken: lunging })) lunging = true;
        break;
      case "puff": {
        e.face = dx < 0 ? -1 : 1;
        const near = Math.abs(dx) < 13 && Math.abs(dy) < 5;
        if (!near) e.cd = PACE.puff.first;
        if (e.wind > 0) {
          e.wind += dt;
          if (e.wind > PACE.puff.wind) {
            e.wind = 0;
            e.cd = PACE.puff.cd + Math.random() * 0.4;
            shoot(G, {
              x: e.x + e.face * 0.7,
              y: e.y + 0.35,
              vx: e.face * PACE.puff.speed,
              vy: 0,
              r: 0.35,
              kind: "violet",
              roll: true,
              src: e,
              life: 6,
            });
            G.emit("puffThrow", { x: e.x, y: e.y });
          }
        } else if (near) {
          e.cd -= dt;
          if (e.cd <= 0 && !resting && seen(e)) e.wind = 0.001;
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
    e.box = boxOf(e);
    // hero attacks
    heroHits(G, e, (dmg, how) => hurtFoe(G, e, dmg, how));
    // touching an ink creature hurts (a slip passes under it), but coming down on top of one never does: a jump that
    // only just reaches a creature is not punished for it
    if (
      !e.dead &&
      e.kind !== "crow" &&
      e.kind !== "warden" &&
      !isDuelist(e) &&
      !(e.stun > 0) &&
      !(e.stagger > 0) &&
      overlap(hb, e.box)
    ) {
      if (h.stomp) continue;
      if (onHead(e)) {
        bounce(e);
        continue;
      }
      hurtHero(G, 1, e.lunge?.going || e.leaping ? { x: e.x, y: e.y, gold: true } : e);
    }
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
      if (Math.hypot(s.x - hc.x, s.y - hc.y) < s.r + 0.38 && hurtHero(G, s.dmg || 1, s)) s.life = 0;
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
          hurtFoe(G, e, s.counter ? 8 : 5, s.counter ? "counter" : "reflect");
          s.life = 0;
        }
      if (G.boss && G.boss.takeShot && G.boss.takeShot(s)) s.life = 0;
    }
    // ink splashes against the scenery
    const c = cellAt(L, Math.floor(s.x), Math.floor(s.y));
    if ("#RICXSYH".includes(c) && !s.ghost) {
      s.life = 0;
      G.emit("splat", { x: s.x, y: s.y, kind: s.kind });
    }
  }
  G.shots = G.shots.filter((s) => s.life > 0 && s.x > -3 && s.x < L.w + 3 && s.y > -4 && s.y < L.h + 8);
}
