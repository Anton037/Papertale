// The Hush's ink creatures that walk, spit, swoop and fall across the pages, and every shot of ink in flight.
import { move, overlap, boxOf, floorBelow, isSolid, cellAt } from "./world.js";
import { hurtHero, heroHits, heroCentre, C } from "./hero.js";

const KINDS = {
  b: "blot",
  s: "spitter",
  v: "spitterV",
  r: "crow",
  i: "icicle",
  n: "puff",
  f: "frostblot",
  j: "frog",
};
export const foeChars = Object.keys(KINDS);

export function makeFoe(e, i) {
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
      return { ...base, speed: 1.7 };
    case "frostblot":
      return { ...base, speed: 2.6, hp: 3, w: 1.0, h: 0.85 };
    case "spitter":
    case "spitterV":
      return { ...base, w: 0.9, h: 1.3, hp: 2, violet: kind === "spitterV" };
    case "crow":
      return { ...base, y: e.y + 0.4, w: 0.9, h: 0.7, hp: 1, mode: "hover", home: { x: e.x, y: e.y + 0.4 } };
    case "icicle": {
      return { ...base, w: 0.5, h: 1.2, hp: 1, mode: "hang", y: e.y - 0.2, home: { x: e.x, y: e.y - 0.2 } };
    }
    case "puff":
      return { ...base, w: 1.1, h: 1.0, hp: 2 };
    case "frog":
      return { ...base, w: 0.95, h: 0.75, hp: 2, cd: 0.6 + (i % 3) * 0.3, ground: true };
  }
  return base;
}

const INSET = 2.2; // walkers turn this far short of a drop, so a jump over a gap has somewhere to land
const QUIET = 3; // ...and this far short of a page mark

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
    }
  };
  // a small stone has no room for landings: there the walker has all of it
  const inset = scan(1, INSET) - scan(-1, INSET) > 1.5 ? INSET : e.w / 2 + 0.1;
  return { lo: Math.min(e.x, scan(-1, inset)), hi: Math.max(e.x, scan(1, inset)) };
}

export function hurtFoe(G, e, n, how) {
  if (e.dead) return;
  e.hp -= n;
  e.flash = G.t;
  // a finishing blow (the combo's third slash, or the kill) lands harder: a longer freeze and a bigger shove
  const heavy = e.hp <= 0 || G.hero.atk?.n === 3;
  e.vx = (e.x > G.hero.x ? 1 : -1) * (heavy ? 6 : 4.5);
  e.stagger = 0.28; // walkers reel back instead of walking straight into the next swing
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

export function updateFoes(G, dt) {
  const h = G.hero,
    L = G.L,
    hb = boxOf(h);
  const hc = heroCentre(h);
  // an ink creature only starts an attack where the player can see it: on screen and not under a button or the HUD
  const seen = (e) => !G.canSee || (G.canSee(e.x, e.y + 0.15) && G.canSee(e.x, e.y + e.h));
  // (an icicle's point is what threatens: its root may well be above the frame, where the cave's ceiling is)
  const seenTip = (e) => !G.canSee || G.canSee(e.x, e.y + 0.15);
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
        if (e.stagger > 0) {
          e.stagger -= dt;
          e.vx *= Math.pow(0.004, dt);
        } else if (Math.abs(e.vx) > e.speed + 0.1) e.vx *= Math.pow(0.02, dt);
        else {
          const ahead = e.x + e.face * (e.w / 2 + 0.1);
          const wall = isSolid(L, Math.floor(ahead), Math.floor(e.y + 0.3));
          const edge = !floorBelow(L, ahead, e.y + 0.01, 1);
          if (wall || edge) e.face *= -1;
          else if (e.range && e.x < e.range.lo) e.face = 1;
          else if (e.range && e.x > e.range.hi) e.face = -1;
          e.vx = e.face * e.speed;
        }
        e.vy -= C.G * dt;
        e.ground = !!move(L, e, dt, { platforms: G.platforms }).ground;
        break;
      }
      case "spitter":
      case "spitterV": {
        e.face = dx < 0 ? -1 : 1;
        const near = Math.abs(dx) < 12 && Math.abs(dy) < 7;
        if (e.wind > 0) {
          e.wind += dt;
          if (e.wind > 0.62) {
            e.wind = 0;
            e.cd = 2.3 + Math.random() * 0.5;
            const sx = e.x + e.face * 0.45,
              sy = e.y + 0.95;
            const d = Math.hypot(hc.x - sx, hc.y - sy) || 1;
            const sp = e.violet ? 6.5 : 7.5;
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
          if (e.cd <= 0 && seen(e)) {
            e.wind = 0.001;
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
          if (Math.abs(dx) < 8.5 && Math.abs(dy) < 6 && e.cd <= 0 && !taken && seen(e)) {
            taken = true;
            e.mode = "aim";
            e.mt = 0;
            G.emit("crowCaw", { x: e.x, y: e.y });
          }
        } else if (e.mode === "aim") {
          e.mt += dt;
          e.aim = { x: hc.x, y: hc.y };
          if (e.mt > 0.75 && !seen(e)) {
            // the player lost sight of it while it took aim: it circles back up rather than strike unseen
            e.mode = "return";
            e.mt = 0;
          } else if (e.mt > 0.75 && (!jumping || e.mt > 0.75 + CROW_WAIT)) {
            // a glide is slow and straight, so it aims at where the Crane will be: it really arrives, and always in the
            // same beat, which is what makes it something to parry
            if (h.gliding) e.aim.x += h.vx * Math.min(0.5, Math.hypot(e.aim.x - e.x, e.aim.y - e.y) / 14);
            const d = Math.hypot(e.aim.x - e.x, e.aim.y - e.y) || 1;
            e.vx = ((e.aim.x - e.x) / d) * 14;
            e.vy = ((e.aim.y - e.y) / d) * 14;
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
            e.cd = 1.4;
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
        if (e.ground) {
          e.vx *= Math.pow(0.0005, dt);
          if (!e.crouch) e.face = dx < 0 ? -1 : 1;
          const near = Math.abs(dx) < 8 && Math.abs(dy) < 4;
          if (e.crouch > 0) {
            e.crouch += dt;
            if (e.crouch > 0.38) {
              e.crouch = 0;
              const reach = Math.min(3.2, Math.max(1.2, Math.abs(dx)));
              let land = reach;
              while (land > 0.9 && !floorBelow(L, e.x + e.face * land, e.y + 0.01, 3)) land -= 0.5;
              if (land > 0.9 && !isSolid(L, Math.floor(e.x + e.face * 0.8), Math.floor(e.y + 0.5))) {
                e.vy = 12.5;
                e.vx = e.face * land * 2.2;
                e.cd = 1.15 + Math.random() * 0.4;
                e.ground = false;
                G.emit("frogLeap", { x: e.x, y: e.y });
              } else e.cd = 0.8;
            }
          } else if (e.stagger > 0) e.stagger -= dt;
          else if (near) {
            e.cd -= dt;
            if (e.cd <= 0 && seen(e)) {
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
      case "puff": {
        e.face = dx < 0 ? -1 : 1;
        const near = Math.abs(dx) < 13 && Math.abs(dy) < 5;
        if (e.wind > 0) {
          e.wind += dt;
          if (e.wind > 0.55) {
            e.wind = 0;
            e.cd = 2.6 + Math.random() * 0.6;
            shoot(G, {
              x: e.x + e.face * 0.7,
              y: e.y + 0.35,
              vx: e.face * 5.2,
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
          if (e.cd <= 0 && seen(e)) e.wind = 0.001;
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
    if (!e.dead && e.kind !== "crow" && overlap(hb, e.box)) {
      if (h.stomp) continue;
      if (onHead(e)) {
        bounce(e);
        continue;
      }
      hurtHero(G, 1, e);
    }
  }
}

export function updateShots(G, dt) {
  const h = G.hero,
    L = G.L,
    hc = heroCentre(h);
  for (const s of G.shots) {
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
          hurtFoe(G, e, s.counter ? 8 : 3, s.counter ? "counter" : "reflect");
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
