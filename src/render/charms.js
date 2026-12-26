// The paper charms on the page: the one hanging in its hollow, and what is to be seen when one is found, put on, or does
// its work. (Their rules: game/charms.js, their looks: charmArt.js. The one Kit wears hangs on the puppet, in hero.js.)
import * as GFX from "../engine/index.js";
import { inDen } from "../game/secrets.js";
import { charmOf } from "../game/charms.js";
import { CHARM_LOOK, charmPieces } from "../charmArt.js";
import { hinge, vivid } from "./batch.js";
import { creatureMat, part } from "./origami.js";
import { glow } from "./paper.js";

const SIZE = 0.82,
  CORD = 0.5;

/** A charm in its hollow, on a red cord from the roof, turning a little as if somebody had just let go of it. */
export function hangKeepsake({ G, root, anims }) {
  const k = G.keepsake;
  if (!k) return;
  const den = G.dens.find((d) => inDen(G.L, d, k.x, k.y)),
    g = hinge(vivid(new GFX.Group())),
    mat = creatureMat();
  const cord = part([{ p: [[-0.018, 0.02], [0.018, 0.02], [0.018, -CORD], [-0.018, -CORD]], c: "#c8402f" }], mat); // prettier-ignore
  const pouch = part(charmPieces(k.id, SIZE), mat, { py: -CORD + 0.02 });
  const light = glow(CHARM_LOOK[k.id].glow, 2.4, 0.5);
  light.position.set(0, -CORD - SIZE * 0.6, -0.1);
  g.add(cord, pouch, light);
  g.position.set(k.x, k.y + CORD + SIZE * 0.6, 0);
  root.add(g);
  let swing = 0,
    v = 0,
    seen = false;
  anims.push((t, dt) => {
    g.visible = !k.taken && (!den || den.open);
    if (!g.visible) return;
    // (the draught of the paper rolling up sets it going)
    if (!seen) ((seen = true), (v = 3.2));
    v += (-swing * 14 - v * 0.7) * dt;
    swing += v * dt;
    g.rotation.z = swing + Math.sin(t * 1.3) * 0.05;
    pouch.rotation.y = Math.sin(t * 0.9) * 0.55;
    light.material.opacity = 0.42 + Math.sin(t * 2.2) * 0.12;
  });
}

const PALE = { inkstone: ["#160f26", "#3a5cb0", "#5b4a86"], leaf: ["#c23a22", "#f0a13c", "#e2553a"] };
const bits = (id) => PALE[id] || [CHARM_LOOK[id].a, CHARM_LOOK[id].glow, CHARM_LOOK[id].hem];

/** What the charms do for the eye and the ear, one game event at a time. */
export function charmFx({ G, fx, hud, shake, vibrate, duck, onFound }) {
  let hush = 0;
  return function onEvent(e) {
    switch (e.type) {
      case "charm": {
        const c = charmOf(e.id);
        fx.burst(e.x, e.y, { color: CHARM_LOOK[e.id].glow, size: 5.5, life: 0.8 });
        for (let i = 0; i < 2; i++)
          fx.ring(e.x, e.y, { color: "#ffe9a8", r0: 0.3, r1: 1.8 + i * 1.6, life: 0.5 + i * 0.3 });
        fx.scraps(e.x, e.y, { n: 22, colors: bits(e.id), speed: 3.4, up: 2, size: 0.11, life: 1.8, grav: 0.7, flutter: 1.4 }); // prettier-ignore
        fx.word(e.x, e.y + 1.3, `${c.name} charm`, "big");
        hud.toast(
          `${c.does} In return, ${c.asks}. ${e.on ? "Change charms in the pause menu." : "Choose it in the pause menu."}`,
          9,
          { high: true },
        );
        duck(6, 1.8);
        vibrate(60);
        onFound(e.id, e.on);
        break;
      }
      case "charmOn":
        hud.charm(e.id);
        hud.hearts(G);
        if (e.id) {
          fx.ring(e.x, e.y, { color: CHARM_LOOK[e.id].glow, r0: 1.3, r1: 0.3, life: 0.35 });
          fx.scraps(e.x, e.y, { n: 8, colors: bits(e.id), speed: 2.4, up: 1, size: 0.08, life: 0.7, grav: 2 });
        }
        break;
      case "charmWake":
        hud.charmWakes();
        // (a few bits of its own paper fly up from Kit's side, however often it is asked)
        if (G.t - hush < 0.25 && G.t >= hush) break;
        hush = G.t;
        fx.scraps(e.x, e.y, {
          n: e.id === "leaf" ? 12 : 7,
          colors: bits(e.id),
          speed: 2.8,
          up: 1.8,
          size: 0.09,
          life: 0.9,
          grav: 1.6,
          flutter: 1.2,
        });
        if (e.id === "swallow") fx.ring(e.x, e.y, { color: "#a8f0e4", r0: 0.4, r1: 1.7, life: 0.26, opacity: 0.8 });
        if (e.id === "leaf") {
          fx.ring(e.x, e.y, { color: "#c23a22", r0: 0.4, r1: 2, life: 0.4, blend: "normal", outline: true });
          fx.word(e.x, e.y + 1.7, "The leaf turns", "");
        }
        break;
      case "charmEcho":
        // three rings, one after another in size, the way a shout comes back from the other side of a valley
        for (let i = 0; i < 3; i++)
          fx.ring(e.x, e.y, {
            color: i ? "#f7ecd6" : "#8fae62",
            r0: 0.5 + i * 0.35,
            r1: e.r - i * 0.75,
            life: 0.34 + i * 0.1,
            opacity: 0.85 - i * 0.2,
            ...(i ? null : { blend: "normal", outline: true }),
          });
        fx.stir(e.x, e.y, e.r + 0.6, 0, 0, 1.1, 8);
        shake(0.12);
        break;
    }
  };
}
