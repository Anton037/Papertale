// What still happens once a page is over. Nothing on it can be won or lost any more, but nobody stops in mid-air either:
// whatever Kit was in the middle of runs out, it comes down, trots out behind the gate and stands.
import { updateFoes, updateShots } from "./foes.js";
import { updateHero, C } from "./hero.js";
import { cellAt, move } from "./world.js";
import { moveFerries } from "./wonders.js";

const OVER = 9; // a leap this high over the gate is still one through it (any higher and it is out of the picture)
const TROT = 1.6; // Kit comes to a stop this far behind the gate...
const TROTS = 1.4; // ...or after so many seconds, whatever is in the way
const NOTHING = { x: 0, down: false, jumpHeld: false, jump: false, act: false, actHeld: false, parry: false, dodge: false }; // prettier-ignore

/** Has Kit come through the gate, or over it? (Behind it there is nothing: whoever gets past it is through. It is
 * shut while anybody is left to beat, see gate.js.) */
export function throughGate(G, clearLine) {
  const f = G.finish,
    h = G.hero;
  if (!f || G.left || h.x <= f.x - 0.9) return false;
  const up = h.y - f.y;
  if (Math.abs(up) < 2) return true;
  return up > 0 && up < OVER && clearLine(h.x, f.y + 1, h.x, h.y);
}

/** The page is over: what Kit had only begun is let go of, and so is everything that was on its way to it. */
export function windDown(G) {
  const h = G.hero;
  h.hold = h.charge = h.buffer = h.pitHold = h.wingT = 0;
  h.want.act = h.want.parry = h.want.dodge = 0;
  G.lift = 0;
  // (from now on nobody starts anything: they can't see Kit any more)
  G.canSee = () => false;
  for (const s of G.shots)
    if (s.owner === "foe") {
      s.life = 0;
      G.emit("cutShot", { x: s.x, y: s.y, kind: s.kind });
    }
  G.shots = G.shots.filter((s) => s.owner !== "foe");
  // a glimmer already flying to Kit counts
  for (const g of G.glimmers)
    if (g.drawn && !g.taken && !g.stolen) {
      g.taken = g.found = true;
      G.stats.glimmers++;
      G.emit("glimmer", { x: g.x, y: g.y, n: G.stats.glimmers });
    }
}

/** One step of a page that is over ("done" or "won"). */
export function goOn(G, dt) {
  const h = G.hero;
  G.wind *= Math.exp(-4 * dt);
  if (Math.abs(G.wind) < 0.05) G.wind = 0;
  moveFerries(G, dt);
  const trots = G.state === "done" && G.stateT < TROTS && h.x < G.finish.x + TROT;
  updateHero(G, dt, trots ? { ...NOTHING, x: 1 } : NOTHING);
  updateFoes(G, dt);
  updateShots(G, dt);
  G.shots = G.shots.filter((s) => s.owner !== "foe");
}

/** Kit is beaten: crumpled into a ball it drops to the ground, unless the ink has it already. */
export function dropDown(G, dt) {
  const h = G.hero;
  if (h.y < -1 || cellAt(G.L, Math.floor(h.x), Math.floor(h.y + 0.3)) === "w") return;
  h.vy = Math.max(-C.fallMax, h.vy - C.G * dt);
  const was = h.vx,
    on = move(G.L, h, dt, { platforms: G.platforms, extraSolid: G.extraSolid });
  if (on.wallL || on.wallR) h.vx = was * -0.25;
  if (on.ground) h.vx *= Math.exp(-9 * dt);
}
