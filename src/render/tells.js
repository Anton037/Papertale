// The signs over a fighter's head: one stroke of the brush for each kind of blow, the same whoever strikes it (which one
// is coming is settled in game/moves.js). It is painted in plain ink while the weapon is held back, and takes on its
// colour the moment the blow is really on its way: gold to parry, violet to jump.
import * as GFX from "../engine/index.js";
import { keep } from "./paper.js";
import { strokesGeo, strokeMat, ensoGeo } from "./brushwork.js";
import { damp, clamp } from "./origami.js";
import { signOf } from "../game/moves.js";
import { TELLS, strokesOf } from "../signArt.js";

const COLOR = { gold: "#ffc94d", violet: "#b277ff" };
const PAPER = "#fbf3e2",
  INK = "#221a2e";

let geos = null,
  ring = null;

/** The sign of one fighter. `show(e, x, y, dt)` once a frame. */
export function createTell(root) {
  geos ||= Object.fromEntries(TELLS.map((k) => [k, keep(strokesGeo(strokesOf(k)))]));
  ring ||= keep(ensoGeo(0.62, 0.7));
  const g = new GFX.Group();
  // (dark under the colour, so it is read before a pale sky and before a dark cave)
  const mats = [PAPER, INK, INK].map((c) => strokeMat(c));
  const [under, over, round] = mats.map((m, i) => {
    const q = new GFX.Mesh(i < 2 ? geos.cut : ring, m);
    q.position.z = i * 0.01;
    q.renderOrder = 20 + i;
    g.add(q);
    return q;
  });
  under.scale.setScalar(1.14);
  g.visible = false;
  root.add(g);
  let was = null,
    lit = 0,
    seen = 0,
    turn = 0;
  return {
    g,
    show(e, x, y, dt, big = 1, s = signOf(e)) {
      if (s && (s.tell !== was || (lit > 0 && !s.lit))) {
        // a new one: it is painted afresh
        was = s.tell;
        under.geometry = over.geometry = geos[was];
        lit = 0;
        seen = 0;
        turn = -0.35;
      }
      if (s?.lit) lit += dt;
      seen = s ? Math.min(1, seen + dt * 14) : Math.max(0, seen - dt * 9);
      if (!s && !seen) lit = 0;
      g.visible = seen > 0.02;
      if (!g.visible) return;
      turn = damp(turn, 0, 16, dt);
      const pop = lit > 0 ? Math.max(0, 1 - lit / 0.12) : 0,
        size = big * (lit > 0 ? 1 : 0.85) * (0.6 + 0.4 * seen) * (1 + pop * 0.5);
      g.position.set(x, y, 1.2);
      g.scale.set((e.face < 0 ? -1 : 1) * size, size, 1);
      g.rotation.z = turn * (e.face < 0 ? -1 : 1);
      const c = s && s.lit ? COLOR[s.kind] : null;
      if (c) (mats[1].color.set(c), mats[2].color.set(c), mats[0].color.set(INK));
      else if (s) (mats[1].color.set(INK), mats[0].color.set(PAPER));
      mats[0].opacity = seen * 0.95;
      mats[1].opacity = seen * (lit > 0 ? 1 : 0.85);
      // (a ring runs out from it as it lights up)
      const r = clamp(lit / 0.22, 0, 1);
      round.visible = lit > 0 && r < 1;
      round.scale.setScalar(0.7 + r * 0.8);
      mats[2].opacity = seen * (1 - r) * 0.9;
    },
    drop() {
      root.remove(g);
      for (const m of mats) m.dispose();
    },
  };
}
