// What stands in the backdrops: the kite has a place on the page, the way inside a hill is of the hill's own family of colours.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Color } from "../src/engine/index.js";
import { Cut } from "../src/render/backdrop.js";
import { KITES, flyKite } from "../src/render/kite.js";
import { landOf } from "../src/render/lands.js";

const ridge = (x) => 8 + Math.sin(x * 0.1);
const raise = (id, clear) => {
  const pieces = [];
  const o = {
    cut: new Cut(3),
    piece: (x, y, z) => (pieces.push({ cut: new Cut(1), position: { x, y, z }, rotation: { z: 0 } }), pieces.at(-1)),
  };
  flyKite(o, { id, W: 300, ridge, clear });
  return { o, pieces };
};

test("a kite stays over the hill it is flown from, on its string", () => {
  for (const id of Object.keys(KITES)) {
    const { o, pieces } = raise(id, () => 4);
    const [line, kite] = pieces,
      hand = { ...line.position };
    for (const c of [o.cut, line.cut, kite.cut]) assert.ok(c.pos.length && c.pos.every(Number.isFinite), id);
    for (let t = 0; t < 60; t += 0.7) {
      line.move(t, line);
      kite.move(t, kite);
      const [dx, dy] = [kite.position.x - hand.x, kite.position.y - hand.y];
      assert.ok(Math.abs(Math.atan2(dy, dx) - line.rotation.z) < 1e-6, `${id}: the string ends at the kite`);
      assert.ok(dy > 3 && Math.abs(dx) < 6, `${id}: over its hill`);
    }
  }
  assert.equal(raise("2-5", () => 4).pieces.length, 0, "nobody flies one in a cave");
});

test("whoever flies the kite stands clear of the trees", () => {
  const tree = 0.4 * 300,
    { pieces } = raise("1-1", (x) => Math.abs(x - tree) - 1);
  assert.ok(Math.abs(pieces[0].position.x - tree) > 4);
});

test("on the warm pages the stone inside a hill is warm too", () => {
  for (const id of ["1-3", "1-5", "2-5"]) {
    const c = new Color(landOf(id, id[0] === "2").wall[0]);
    assert.ok(c.r > c.b, id);
  }
});
