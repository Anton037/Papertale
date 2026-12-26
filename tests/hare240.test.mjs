// What Kit's tail paints for the leap, the pound and the glide: it has to fit into its mesh, stay clear of numbers that are
// none, and be gone again when the move is over.
import test from "node:test";
import assert from "node:assert/strict";
import * as GFX from "../src/engine/index.js";
import { createHeroInk } from "../src/render/heroInk.js";
import { C } from "../src/game/hero.js";

const AT = { sx: 0, sy: 0.64, ex: 0, ey: 1, lx: -0.14, ly: 0.34, tx: -0.6, ty: 0.7, ta: 2.2, side: 1, caught: 0 };
const kit = (more) => ({ x: 0, vx: 0, vy: 0, ground: "#", charge: 0, wingT: 0, wingInk: 1, hold: 0, drawAt: 1, soak: 0, counter: 0, ...more }); // prettier-ignore

test("ears, legs, mallet and wings are painted whole, and dry again", () => {
  const ink = createHeroInk(new GFX.Group());
  const pos = ink.mesh.geometry.attributes.position.array;
  const play = (h, frames) => {
    for (let i = 0; i < frames; i++) {
      ink.update(h, 1 / 60, i / 60, AT, C, null, false);
      assert.ok(pos.every(Number.isFinite), "a number that is none");
      assert.ok(
        pos.every((v) => Math.abs(v) < 8),
        "a stroke far from Kit",
      );
    }
    return ink.mesh.visible;
  };
  assert.equal(play(kit(), 5), false);
  for (const q of [0.1, 0.4, 1]) assert.equal(play(kit({ charge: C.leapFull * q }), 12), true, "gathering " + q);
  const air = { ground: null, big: true };
  play(kit({ ...air, vy: 20 }), 10);
  assert.ok(ink.st.kick < 0.2, "the legs shoot out as it leaves the page");
  play(kit({ ...air, vy: 8, gliding: true, wingT: 1 }), 12);
  play(kit({ ...air, vy: -36, stomp: { hit: new Set() } }), 14);
  assert.ok(ink.mallet > 0.9);
  assert.equal(play(kit(), 60), false, "nothing is left on Kit");
});
