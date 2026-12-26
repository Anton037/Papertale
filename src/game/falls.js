// How a beaten fighter goes down, which follows from the blow that did it, and what its body does on the way: thrown back
// by a heavy blow it bowls over whoever stands behind it. (The picture of each fall is in render/falls.js.)
import { move, overlap, boxOf, cellAt } from "./world.js";
import { C } from "./hero.js";

export const FALL = {
  speed: 9, // how fast a heavy blow sends a body off...
  up: 6.5,
  warden: 0.55, // ...and how much of that an armoured giant takes on
  bowls: 2.6, // slower than this, a body in the way is only stepped over
  still: 0.5, // whoever a great stroke went through stands this long before it knows
};
const HEAVY = new Set(["blot", "ring", "answer", "rise"]);
const THROWS = new Set(["dash", "counter", "wave", "reflect"]);
const PRESSES = new Set(["stomp", "dive", "bounce"]);
const SHAPELESS = new Set(["crow", "icicle"]);

/** The way it goes down: "cut" (it stands, then slides apart), "flat", "thrown", or it just "drops". */
function wayOf(G, how) {
  if (how === "draw") return "cut";
  if (PRESSES.has(how)) return "flat";
  if (THROWS.has(how) || (how === "slash" && HEAVY.has(G.hero.atk?.move))) return "thrown";
  return "drops";
}

/** `e` has just been beaten by a blow of the kind `how`. */
export function felled(G, e, how) {
  if (SHAPELESS.has(e.kind)) return;
  const h = G.hero,
    way = wayOf(G, how),
    // (out of a dash Kit may already be past it: the body still goes the way of the blow)
    dir = how === "dash" ? h.face : Math.sign(e.x - h.x) || h.face;
  e.fall = { way, dir, t: 0, down: way !== "thrown", hit: null };
  e.vx = 0;
  e.vy = Math.min(0, e.vy || 0);
  if (way !== "thrown") return;
  const k = e.kind === "warden" ? FALL.warden : 1;
  e.vx = dir * FALL.speed * k;
  e.vy = FALL.up * k;
  e.fall.hit = new Set([e]);
}

/** A body on its way: `bowl(o, dir)` knocks somebody off their feet, if they can be. */
export function updateFallen(G, e, dt, bowl) {
  const f = e.fall;
  if (!f || f.gone || f.t > 2) return;
  f.t += dt;
  e.vy -= C.G * 0.9 * dt;
  const was = e.vx,
    on = move(G.L, e, dt, { platforms: G.platforms, extraSolid: G.extraSolid });
  if (on.ground) {
    e.vx *= Math.exp(-7 * dt);
    if (!f.down) {
      f.down = true;
      f.at = f.t;
      G.emit("bodyLand", { x: e.x, y: e.y, kind: e.kind });
    }
  }
  if (on.wallL || on.wallR) e.vx = was * -0.25;
  if (cellAt(G.L, Math.floor(e.x), Math.floor(e.y + 0.3)) === "w" || e.y < -2) {
    f.gone = true; // (the pool has it)
    G.emit("bodySplash", { x: e.x, y: e.y + 0.4 });
    return;
  }
  if (!f.hit || Math.abs(e.vx) < FALL.bowls) return;
  const box = boxOf(e);
  for (const o of G.foes) {
    if (o.dead || o.hidden || SHAPELESS.has(o.kind) || f.hit.has(o) || !overlap(box, boxOf(o))) continue;
    f.hit.add(o);
    const dir = Math.sign(e.vx);
    e.vx *= 0.35;
    if (!bowl(o, dir)) continue;
    G.emit("bowled", { x: o.x, y: o.y + 0.7, dir, kind: o.kind });
  }
}
