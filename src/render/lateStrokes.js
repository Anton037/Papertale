// What the Guardians' late acts put on the page (the rules are in game/lateActs.js): the strokes the Heron writes, pale
// until it is their turn, and the waves that run off to both sides when something heavy comes down.
import * as GFX from "../engine/index.js";
import { glow } from "./paper.js";
import { clamp, creatureMat, part } from "./origami.js";
import { strokeMat, thrustGeo } from "./brushwork.js";
import { GOLD, VIOLET } from "./foes.js";
import { LATE } from "../game/lateActs.js";

const C_DRY = new GFX.Color("#4b2f8f"),
  C_LIT = new GFX.Color(VIOLET),
  C_GOLD = new GFX.Color(GOLD),
  C_CUT = new GFX.Color("#ffffff");
const FALL = 19, // how long a stroke from the top of the page is
  AFTER = 0.3; // how long a cut is seen after it fell

/** A small breaking wave: of ink with violet foam, or of snow with rime standing up in it. */
export function buildWave(snow) {
  const g = new GFX.Group();
  const spike = (x, h, lean, c) => ({
    p: [
      [x - 0.2, 0],
      [x + 0.2, 0],
      [x + lean, h],
    ],
    c,
  });
  const faces = snow
    ? [
        spike(-0.75, 0.42, 0.12, "#8f7cc8"),
        spike(-0.45, 0.7, 0.2, "#b9a8ea"),
        spike(-0.1, 0.98, 0.3, "#d9ceff"),
        spike(0.25, 0.8, 0.34, "#f2edff"),
        spike(0.5, 0.45, 0.3, "#b9a8ea"),
      ]
    : [
        {
          p: [
            [-1.1, 0],
            [0.6, 0],
            [0.42, 0.35],
            [0.62, 0.72],
            [0.86, 0.66],
            [0.66, 0.98],
            [0.2, 0.96],
            [-0.35, 0.5],
          ],
          c: "#2a1d4a",
        },
        {
          p: [
            [-0.8, 0.05],
            [-0.6, 0.05],
            [0.1, 0.62],
            [0.5, 0.86],
            [0.1, 0.8],
          ],
          c: "#8a62dd",
        },
        {
          p: [
            [0.1, 0.88],
            [0.66, 0.98],
            [0.9, 0.62],
            [0.62, 0.8],
          ],
          c: "#e9dcff",
        },
      ];
  g.add(part(faces, creatureMat({ rough: 0.3, emissive: snow ? "#4a2f80" : "#3a1a6a" }), { depth: 0.5 }));
  const light = glow(VIOLET, 2.4, 0.55);
  light.position.set(0.2, 0.45, 0.5);
  g.add(light);
  g.visible = false;
  return g;
}

export function createLateStrokes(stage) {
  const root = new GFX.Group();
  stage.scene.add(root);
  const across = thrustGeo(1, 0.3, 16),
    lines = Array.from({ length: 4 }, () => {
      // the stroke itself, and the light in it once its turn comes
      const m = new GFX.Mesh(across, strokeMat(VIOLET)),
        core = new GFX.Mesh(across, strokeMat("#ffffff"));
      m.renderOrder = 3;
      core.renderOrder = 4;
      m.visible = core.visible = false;
      root.add(m, core);
      return { m, core };
    });
  const waves = { heron: [], owl: [] };

  /** Lay a stroke from (x, y) at angle `a`, `len` long, `w` thick. */
  function lay({ m, core }, x, y, a, len, w, color, k, light) {
    for (const [mesh, thick, opacity] of [
      [m, w, k],
      [core, w * 0.4, light],
    ]) {
      mesh.visible = opacity > 0.01;
      mesh.material.opacity = opacity;
      mesh.position.set(x, y, mesh === m ? -0.25 : -0.2);
      mesh.rotation.z = a;
      mesh.scale.set(Math.max(0.01, len), thick, 1);
    }
    m.material.color.copy(color);
  }

  function update(G, dt, t) {
    const b = G.boss,
      A = G.def?.arena;
    for (const l of lines) l.m.visible = l.core.visible = false;
    const s = b && A && !b.dead ? b.script : null;
    if (s) {
      const now = b.mt - LATE.script.dip,
        wide = A.x1 - A.x0 + 6;
      s.lines.forEach((l, i) => {
        const drawn = clamp((now - l.born) / 0.22, 0, 1),
          near = l.cut ? 1 : clamp(1 - (l.at - now) / LATE.lit, 0, 1),
          after = l.cut ? clamp((now - l.at) / AFTER, 0, 1) : 0;
        if (after >= 1) return;
        const down = l.kind === "f",
          full = down ? FALL : wide,
          // (every other line is written from the right)
          back = !down && i % 2 === 1,
          a = down ? -Math.PI + l.a : back ? Math.PI : 0;
        const x = down ? l.x - Math.cos(a) * FALL * 0.76 : back ? A.x1 + 3 : A.x0 - 3,
          y = down ? l.y - Math.sin(a) * FALL * 0.76 : l.y;
        const swell = l.cut ? 2.4 * (1 - after) ** 2 + 0.05 : 1 + near * 0.7 + (l.lit ? Math.sin(t * 40) * 0.12 : 0);
        const color = l.cut || l.lit ? C_LIT : C_DRY;
        lay(
          lines[i],
          x,
          y,
          a,
          full * drawn,
          swell,
          color,
          l.cut ? 1 - after : 0.75 + near * 0.25,
          l.cut ? 1 - after : 0.32 + near * 0.5,
        );
      });
      const g = s.gold;
      if (g?.to) {
        const a = Math.atan2(g.to.y - g.from.y, g.to.x - g.from.x),
          d = Math.hypot(g.to.x - g.from.x, g.to.y - g.from.y),
          over = g.k >= 1 ? clamp((now - (g.goneAt ??= now)) / AFTER, 0, 1) : 0;
        // it runs out along its way to Kit: where its tip is says when it is there
        if (over < 1)
          lay(
            lines[3],
            g.from.x,
            g.from.y,
            a,
            g.k >= 1 ? d + 12 * over : d * g.k,
            g.k >= 1 ? 2.2 * (1 - over) ** 2 : 0.5 + g.k * 0.6,
            g.k >= 1 ? C_CUT : C_GOLD,
            1 - over,
            g.k >= 1 ? 1 - over : g.k * 0.8,
          );
      }
    }
    // the waves
    const list = (b && !b.dead && b.surges) || [];
    for (const kind in waves) waves[kind].forEach((w, i) => (w.visible = b?.id === kind && i < list.length));
    list.forEach((s, i) => {
      const pool = waves[b.id];
      const w = (pool[i] ||= buildWave(b.id === "owl"));
      if (!w.parent) root.add(w);
      const gone = clamp((LATE.surge.far - Math.abs(s.x - s.from)) / 2.5, 0, 1),
        up = clamp((Math.abs(s.x - s.from) - 0.9) / 1.2, 0.25, 1);
      w.visible = true;
      w.position.set(s.x, A.floor, 0.15);
      w.scale.set(s.dir, Math.min(up, 0.35 + gone * 0.65) * (1.05 + Math.sin(t * 26 + i) * 0.08), 1);
    });
  }
  return { update };
}
