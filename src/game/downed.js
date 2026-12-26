// Kit's last heart is gone. The page doesn't hold its breath for that: the body still flies the way it was struck, comes
// down and lies there, and whoever struck it finishes the blow, until the ink has closed over them.
import { C } from "./hero.js";
import { updateFoes, updateShots } from "./foes.js";
import { moveFerries } from "./wonders.js";
import { cellAt, move } from "./world.js";

/** Kit goes down: every move ends here. (What fell into ink is gone under already: see the "pit" event.) */
export function goDown(G, { pit = false } = {}) {
  const h = G.hero;
  h.atk = h.parry = h.dodge = h.dash = h.dive = h.draw = h.stomp = null;
  h.gliding = h.glided = h.locked = false;
  h.hold = h.charge = h.cling = h.stunT = 0;
  h.sunk = pit;
  // (a heavy fall: thrown as far as by any other blow, it was still in the air when the ink closed)
  h.vx *= 0.6;
  h.vy = Math.min(h.vy, 7);
  // nothing Kit has sent on its way still wins a fight that is lost
  for (const s of G.shots) if (s.owner === "hero") s.life = 0;
}

/** A step of the page while Kit is down. */
export function downStep(G, dt, inp) {
  moveFerries(G, dt);
  body(G, dt);
  updateFoes(G, dt);
  updateShots(G, dt);
  if (G.boss) G.boss.update(dt, inp);
}

function body(G, dt) {
  const h = G.hero;
  h.hurtT = Math.max(0, h.hurtT - dt);
  h.landT = Math.max(0, h.landT - dt);
  if (h.sunk) return;
  const lay = h.ground;
  h.vx *= Math.pow(lay ? 0.0005 : 0.4, dt);
  h.vy = Math.max(-C.fallMax, h.vy - C.G * C.fallMul * dt);
  const was = h.vx;
  const hit = move(G.L, h, dt, { extraSolid: G.extraSolid, platforms: G.platforms });
  if (hit.wallL || hit.wallR) h.vx = was * -0.25;
  if (hit.platform) h.x += hit.platform.dx || 0;
  h.x = Math.max(0.4, Math.min(G.L.w - 0.4, h.x));
  h.ground = hit.ground;
  h.platform = hit.platform || null;
  if (h.ground && !lay) G.emit("bodyLand", { x: h.x, y: h.y, kind: "kit" });
  if (cellAt(G.L, Math.floor(h.x), Math.floor(h.y + 0.32)) !== "w") return;
  h.sunk = true;
  G.emit("bodySplash", { x: h.x, y: h.y + 0.4 });
}
