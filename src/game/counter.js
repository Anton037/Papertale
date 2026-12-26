// The price of swinging at a raised guard. The blow is beaten aside, Kit reels, and before any button answers again the
// blow that follows has landed: one heart, every time. There is nothing to read in it and nothing to press against it,
// so it never shows a sign over a head. What there is to learn is not to have struck. Everybody who bears a weapon does
// it the same way, whatever else they know (`e.ctr`, and the mode "counter" of those that have modes).
import { hurtHero, stunHero } from "./hero.js";
import { fend } from "./fend.js";

export const COUNTER = {
  swing: 0.26, // the weapon is drawn back until here...
  lands: 0.34, // ...and through Kit here
  len: 0.54,
  reach: 4.4, // how far off Kit can be for it still to get there
  near: 1.5, // how close it steps for it
};

/** Is Kit there to be struck? (Not while the last blow is still protecting it.) */
export const mayCounter = (G, e) => {
  const h = G.hero;
  return h.inv <= 0.2 && !e.ctr && Math.abs(h.x - e.x) < COUNTER.reach - 0.4 && Math.abs(h.y - e.y) < 2.4;
};

/** Turned aside, and struck for it. */
export function counter(G, e, how) {
  const h = G.hero;
  h.dodge = null;
  stunHero(G, e);
  h.stunT = COUNTER.lands + 0.1; // (the blow itself ends it)
  fend(G, e, how, true);
  G.emit("foeParry", { x: e.x + Math.sign(h.x - e.x) * 0.7, y: e.y + 1, sure: true });
  e.ctr = { t: 0, swung: false, hit: false };
  e.face = h.x < e.x ? -1 : 1;
  e.vx = 0;
  if (e.mode) {
    e.str = e.glint = e.then = null;
    e.steps = 0;
    e.mode = "counter";
    e.mt = 0;
  } else {
    e.wind = e.butt = e.crouch = e.hopFor = e.openTill = 0;
    e.second = false;
  }
}

/** Runs it. True while it lasts; whoever was struck out of it (a shot sent back, the last word) has something else to do. */
export function countering(G, e, dt) {
  const c = e.ctr;
  if (!c) return false;
  if ((e.mode && e.mode !== "counter") || e.stun > 0 || e.stagger > 0) {
    e.ctr = null;
    return false;
  }
  const h = G.hero,
    dx = h.x - e.x,
    far = Math.abs(dx);
  c.t += dt;
  if (e.mode) e.mt = c.t;
  if (c.t < COUNTER.lands) {
    e.face = dx < 0 ? -1 : 1;
    const to = Math.max(0, far - COUNTER.near);
    e.vx = c.t > 0.1 ? e.face * Math.min(16, to / Math.max(0.04, COUNTER.lands - c.t)) : 0;
  } else e.vx *= Math.pow(0.0001, dt);
  if (!c.swung && c.t >= COUNTER.swing) {
    c.swung = true;
    G.emit("slashFoe", { x: e.x, y: e.y + 0.9, dir: e.face });
  }
  if (!c.hit && c.t >= COUNTER.lands) {
    c.hit = true;
    if (far < COUNTER.reach && Math.abs(h.y - e.y) < 3) hurtHero(G, 1, { x: e.x, y: e.y, kind: "steel", by: e });
    h.stunT = 0;
  }
  if (c.t < COUNTER.len) return true;
  e.ctr = null;
  return false;
}
