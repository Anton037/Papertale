// The crane that knows: whoever wins a small game by the path is shown to a glimmer that is still hidden. It flies ahead,
// never further than can be seen, waits in the air for Kit, and circles over the place until the glimmer is found.
import * as GFX from "../engine/index.js";
import { glow } from "./paper.js";
import { hinge, vivid } from "./batch.js";
import { clamp, creatureMat, damp, part } from "./origami.js";

const LEAD = 3.4, // how far ahead of Kit it flies
  THERE = 5.5, // from this near it goes on to the glimmer by itself
  SPEED = 11;

/** The glimmer to lead to: the nearest one nobody has found yet (one a crow has is with the crow). */
export function hiddenGlimmer(G, x = G.hero.x, y = G.hero.y) {
  let best = null,
    d = Infinity;
  for (const g of G.glimmers) {
    if (g.taken || g.stolen || g.drawn) continue;
    // (up and down is further than it looks)
    const n = Math.hypot(g.x - x, (g.y - y) * 1.5);
    if (n < d) ((best = g), (d = n));
  }
  return best;
}
/** Where the crane wants to be: over the glimmer once Kit is near it, and until then ahead of Kit on the way to it. */
export function leadTo(h, g, t, out = {}) {
  const dx = g.x - h.x,
    dy = g.y - h.y - 1,
    d = Math.hypot(dx, dy);
  if (d < THERE) {
    out.x = g.x + Math.cos(t * 1.7) * 0.95;
    out.y = g.y + 0.95 + Math.sin(t * 3.4) * 0.16;
  } else {
    out.x = h.x + (dx / d) * LEAD;
    out.y = h.y + 1.9 + (dy / d) * (LEAD - 1) + Math.sin(t * 2.3) * 0.18;
  }
  return out;
}

export function createGuide(root, { G, fx, sfx, panAt, onSet }) {
  if (!G.games.length || !hiddenGlimmer(G)) return null;
  const mat = creatureMat({ emissive: "#3a2a18" }),
    o = new GFX.Group();
  // folded from red and white paper, looking to the right
  o.add(
    part([
      { p: [[-0.16, 0.02], [-0.62, 0.36], [-0.05, 0.12]], c: "#c93a2a" }, // prettier-ignore
      { p: [[0.1, 0.1], [0.42, 0.44], [0.24, -0.02]], c: "#e8d9bd" }, // prettier-ignore
      { p: [[0.38, 0.36], [0.4, 0.47], [0.68, 0.3]], c: "#d8452f" }, // prettier-ignore
      { p: [[-0.3, 0.04], [0, -0.17], [0.32, 0.04], [0.02, 0.15]], c: "#fffaf0" }, // prettier-ignore
      { p: [[-0.3, 0.04], [0, -0.17], [0.05, 0.02]], c: "#eadcc2" }, // prettier-ignore
    ], mat), // prettier-ignore
  );
  const wing = (z, c, c2) => {
    const w = part(
      [
        { p: [[-0.2, 0], [0.2, 0], [-0.12, 0.74]], c }, // prettier-ignore
        { p: [[0.02, 0], [0.2, 0], [-0.12, 0.74]], c: c2 }, // prettier-ignore
      ],
      mat,
      { px: 0, py: 0.08, pz: z },
    );
    o.add(w);
    return w;
  };
  const far = wing(-0.09, "#c93a2a", "#a92d20"),
    near = wing(0.09, "#fffaf0", "#f0c9b8");
  const light = glow("#ffe2a0", 2, 0.45);
  light.position.z = -0.2;
  o.add(light);
  o.visible = false;
  root.add(hinge(vivid(o)));

  let to = null,
    size = 0,
    x = 0,
    y = 0,
    vx = 0,
    vy = 0,
    turn = 1,
    crumb = 0,
    t = 0;
  const at = {};
  return {
    get on() {
      return !!to;
    },
    /** A game is won at (x0, y0): the crane unfolds there and sets off. */
    set(x0, y0) {
      if (to) return;
      to = hiddenGlimmer(G);
      if (!to) return;
      ((x = x0), (y = y0), (vx = 0), (vy = 6));
      size = Math.max(size, 0.02);
      sfx.play("scrollWake", { pan: panAt(x) });
      fx.ring(x, y, { color: "#fff0cf", r0: 0.2, r1: 1.4, life: 0.4, opacity: 0.6 });
      onSet?.();
    },
    /** `fight`: somebody is after Kit, and nothing else should be looked at. */
    update(dt, fight) {
      if (to?.stolen) to = hiddenGlimmer(G);
      const found = to && (to.taken || to.drawn);
      if (found) {
        // that was it: off it goes, up out of the picture
        to = null;
        sfx.play("birdsOff", { pan: panAt(x) });
      }
      if (!to && size <= 0) return;
      t += dt;
      size = to ? damp(size, fight ? 0.001 : 1, fight ? 9 : 5, dt) : size - dt * 0.7;
      o.visible = size > 0.02;
      if (to) {
        leadTo(G.hero, to, t, at);
        // (it was left behind by a fall or a leap: it is simply there again)
        if (Math.hypot(at.x - x, at.y - y) > 22) ((x = at.x), (y = at.y + 5), (vx = vy = 0));
        const k = 1 - Math.exp(-5 * dt);
        vx += (clamp((at.x - x) * 3.2, -SPEED, SPEED) - vx) * k;
        vy += (clamp((at.y - y) * 3.2, -SPEED, SPEED) - vy) * k;
      } else ((vx += turn * 9 * dt), (vy += 14 * dt));
      x += vx * dt;
      y += vy * dt;
      if (!o.visible) return;
      if (Math.abs(vx) > 0.7) turn = Math.sign(vx);
      o.position.set(x, y, 0.75);
      const face = (o.userData.face = damp(o.userData.face ?? turn, turn, 9, dt));
      const s = Math.min(1, size) * 0.92;
      o.scale.set((Math.abs(face) < 0.08 ? 0.08 * turn : face) * s, s, s);
      o.rotation.z = clamp(vy * 0.035, -0.35, 0.45) * turn;
      // quick strokes on the way up, long ones with a rest in them where it waits
      const busy = clamp(Math.hypot(vx, vy) / 6 + (vy > 1 ? 0.4 : 0), 0.25, 1),
        flap = Math.sin(t * (6 + busy * 7));
      far.rotation.x = -0.35 + flap * 0.95;
      near.rotation.x = 0.35 - flap * 0.95;
      crumb -= dt;
      if (crumb <= 0 && !fight) {
        crumb = 0.13;
        fx.scraps(x - turn * 0.4, y, { n: 1, colors: ["#ffe2a0", "#fff6dc"], speed: 0.4, up: -0.2, size: 0.06, life: 0.8, grav: 0.8, flutter: 1 }); // prettier-ignore
      }
    },
  };
}
