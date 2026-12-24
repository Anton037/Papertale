// 18.4: the Guardians' feathers and the brush strokes of a blow.
import test from "node:test";
import assert from "node:assert/strict";
import * as GFX from "../src/engine/index.js";
import { feather, makeFan } from "../src/render/plumage.js";
import { ensoGeo, runsGeo, swingGeo, thrustGeo } from "../src/render/brushwork.js";
import { rng } from "../src/render/paper.js";

test("a feather's pieces all lie within its length, whichever way it points", () => {
  for (const a of [0, 1, Math.PI, -2])
    for (const f of feather(2, 3, 1.5, a, 0.2, "#4d4584"))
      for (const [x, y] of f.p) assert.ok(Math.hypot(x - 2, y - 3) < 1.55, `${x}, ${y} at ${a}`);
});

test("a fan opens to where it should, shakes when ruffled, and comes to rest, at any frame rate", () => {
  for (const dt of [1 / 30, 1 / 60, 1 / 144, 0.5]) {
    const pins = Array.from({ length: 6 }, (_, i) => ({
      x: 0,
      y: 0,
      len: 1,
      w: 0.1,
      c: "#ffffff",
      shut: 0,
      open: i * 0.3,
    }));
    const material = new GFX.UnlitMaterial({ color: "#ffffff" });
    const fan = makeFan(new GFX.Group(), material, pins);
    let far = 0;
    for (let i = 0; i < 40; i++) {
      fan.update(1, 1, i * dt, dt);
      for (const f of fan.F) far = Math.max(far, Math.abs(f.a));
    }
    assert.ok(far < 3, `never thrown about (${far})`);
    for (let i = 0; i < 400; i++) fan.update(1, 0, i * dt, dt);
    for (const f of fan.F) assert.ok(Math.abs(f.a - f.open) < 0.05, `${f.a} for ${f.open}`);
  }
});

test("every stroke's shape is sound: whole numbers of corners, none of them lost", () => {
  for (const g of [swingGeo(1.72, 0.6, 1.75, -0.8), thrustGeo(3, 0.13), ensoGeo(0.8, 1.02), runsGeo(0.9, 14, rng(3))]) {
    const p = g.attributes.position,
      uv = g.attributes.uv;
    assert.ok([...p.array].every(Number.isFinite));
    assert.ok([...uv.array].every((v) => v >= 0 && v <= 1));
    assert.ok([...g.index].every((i) => i < p.count));
  }
});
