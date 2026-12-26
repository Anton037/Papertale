// What archers and snowball rollers do besides standing there and letting fly:
//  - a roller that is pressed (and, now and then, one that isn't) digs itself under the snow, runs along beneath it and
//    bursts out at Kit's feet. The mound shows where it is, and shivers violet before it opens: jump, or slip.
//  - an archer springs up and lets two arrows go on the way down, one, two. Send one back and it falls out of the air.
import { isSolid, cellAt, floorBelow } from "./world.js";
import { hurtHero } from "./hero.js";
import { shoot } from "./foes.js";

/** Everything to turn when they are too hard or too easy. */
export const TRICKS = {
  dig: { in: 0.32, speed: 8.5, most: 1.3, lit: 0.5, reach: 1.75, high: 1.5, out: 0.42, open: 0.75, odds: 0.3, cd: 5 },
  spring: { wind: 0.3, up: 11.8, grav: 27, first: 0.36, gap: 0.32, speed: 13, open: 0.55, odds: 0.3, cd: 3.5 },
};

const firm = (G, e, x) =>
  floorBelow(G.L, x, e.y + 0.01, 1) &&
  !isSolid(G.L, Math.floor(x), Math.floor(e.y + 0.5), G.extraSolid) &&
  !isSolid(G.L, Math.floor(x), Math.floor(e.y + 1.2), G.extraSolid);

/** Into the snow, if there is some way to go under it. */
export function digs(G, e) {
  const dir = G.hero.x < e.x ? -1 : 1;
  if (e.dig || Math.abs(G.hero.y - e.y) > 3 || !firm(G, e, e.x + dir) || !firm(G, e, e.x + dir * 2)) return false;
  e.dig = "in";
  e.digT = 0;
  e.dugAt = G.t;
  e.wind = e.butt = e.stagger = e.stun = 0;
  e.second = false;
  e.openTill = 0;
  e.vx = 0;
  e.hidden = true; // (nobody can strike it, or pick it out, until it is up again)
  G.emit("rollerDig", { x: e.x, y: e.y });
  return true;
}
export const mayDig = (G, e, dx) =>
  !e.quick && // (it has just been struck at: the answer comes at once)
  Math.abs(dx) > 2.5 &&
  Math.abs(dx) < 9 &&
  G.t - (e.dugAt ?? -9) > TRICKS.dig.cd &&
  Math.random() < TRICKS.dig.odds;

/** Returns true while it is under the snow, or on its way in or out. */
export function digging(G, e, dt, { resting }) {
  if (!e.dig) return false;
  const D = TRICKS.dig,
    h = G.hero;
  const next = (s) => {
    e.dig = s;
    e.digT = 0;
  };
  e.digT += dt;
  switch (e.dig) {
    case "in":
      if (e.digT > D.in) next("run");
      break;
    case "run": {
      const dx = h.x - e.x,
        dir = Math.sign(dx) || 1,
        step = Math.min(Math.abs(dx), D.speed * dt);
      const go = firm(G, e, e.x + dir * (step + 0.5));
      if (go) e.x += dir * step;
      e.face = dir;
      // under Kit's feet, at the end of the snow, or out of breath
      if (Math.abs(dx) < 0.35 || !go || e.digT > D.most) {
        next("lit");
        e.calm = resting;
        if (!resting) G.emit("rollerLit", { x: e.x, y: e.y });
      }
      break;
    }
    case "lit":
      if (e.digT < D.lit) break;
      next("out");
      e.hidden = false;
      e.face = h.x < e.x ? -1 : 1;
      e.openTill = G.t + D.open;
      e.cd = D.open + 0.2;
      e.wary = 0;
      G.emit("rollerBurst", { x: e.x, y: e.y, r: D.reach, calm: e.calm });
      if (!e.calm && Math.abs(h.x - e.x) < D.reach && h.y - e.y < D.high && h.y - e.y > -1)
        if (hurtHero(G, 1, { x: e.x, y: e.y, kind: "violet", by: e, blow: "burst" })) e.openTill = 0;
      break;
    case "out":
      if (e.digT > D.out) e.dig = null;
      break;
  }
  return !!e.dig;
}

/** Room over its head to spring up in? */
const headroom = (G, e) => {
  for (let k = 1; k <= 4; k++) if (cellAt(G.L, Math.floor(e.x), Math.floor(e.y + 0.5) + k) !== " ") return false;
  return true;
};
export const maySpring = (G, e, dx) =>
  !e.quick &&
  Math.abs(dx) > 3.6 &&
  !(e.hopFor > 0) &&
  G.t - (e.sprang ?? -9) > TRICKS.spring.cd &&
  Math.random() < TRICKS.spring.odds * (e.fierce ? 1.4 : 1) &&
  headroom(G, e);

export function springs(G, e) {
  e.spring = { t: 0, y: e.y, vy: TRICKS.spring.up, n: 0, up: false };
  e.sprang = G.t;
  G.emit("windup", { x: e.x, y: e.y + 1.1, kind: e.violet ? "violet" : "gold", tell: "throw", by: e.kind });
}

/** Returns true while it is in the air (or bent to leave the ground). */
export function springing(G, e, dt, hc) {
  const s = e.spring;
  if (!s) return false;
  const S = TRICKS.spring;
  s.t += dt;
  e.windFor = s.n ? S.gap : S.wind + S.first; // (the string drawn, for whoever is looking)
  if (!s.up) {
    e.wind = s.t;
    if (e.stagger > 0) {
      e.spring = null;
      e.wind = 0; // (struck while it was still bending its knees)
      return false;
    }
    if (s.t < S.wind) return true;
    s.up = true;
    s.t = 0;
    e.ground = false;
    G.emit("archerSpring", { x: e.x, y: e.y });
  }
  s.vy -= S.grav * dt;
  e.vy = s.vy;
  e.y = Math.max(s.y, e.y + s.vy * dt);
  // (an arrow of its own sent back into it, or any other blow, and it only falls)
  if (e.stagger > 0 || e.stun > 0) s.n = 9;
  const due = S.first + s.n * S.gap;
  e.wind = s.n < 2 ? Math.max(0.01, e.windFor - (due - s.t)) : 0;
  if (s.n < 2 && s.t >= due) {
    s.n++;
    const x = e.x + e.face * 0.45,
      y = e.y + 1.05,
      d = Math.hypot(hc.x - x, hc.y - y) || 1,
      kind = e.violet ? "violet" : "gold";
    const sp = e.violet ? S.speed - 2.5 : S.speed;
    shoot(G, { x, y, vx: ((hc.x - x) / d) * sp, vy: ((hc.y - y) / d) * sp, kind, arrow: true, src: e });
    G.emit("spit", { x, y, kind, arrow: true });
  }
  if (e.y <= s.y && s.vy < 0) {
    e.y = s.y;
    e.vy = 0;
    e.ground = true;
    e.spring = null;
    e.wind = 0;
    e.cd = 1;
    if (s.n < 9) e.openTill = G.t + S.open;
    G.emit("duelHop", { x: e.x, y: e.y });
  }
  return true;
}
