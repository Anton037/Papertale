// 17.1: Kit's joints follow the game: paws take turns in a run, a long drop is felt more than a step down, the tail
// streams up in a fall, and nothing leaves its range however rough the frame rate.
import test from "node:test";
import assert from "node:assert/strict";
import { createHeroPose } from "../src/render/heroPose.js";
import { makeHero } from "../src/game/hero.js";

const joint = () => ({ rotation: { z: 0 }, position: { x: 0, y: 0 } });
const setup = (more = {}) => {
  const R = { body: joint(), head: joint(), tail: joint(), tip: joint(), ears: [joint(), joint()] };
  R.legs = [0, 1, 2, 3].map(() => ({ ...joint(), knee: joint() }));
  const h = Object.assign(makeHero(5, 3), { ground: "#" }, more);
  const pose = createHeroPose(),
    st = { sit: 0, takeoff: 0, parryFlash: 0 },
    ink = { open: 0, mallet: 0, st: { flap: 0 } };
  let t = 0;
  const run = (sec, dt = 1 / 60, each = () => {}) => {
    for (let k = 0; k < sec / dt; k++) {
      each(h, (t += dt));
      pose.update(R, { hero: h }, dt, t, st, ink, { dead: false, hurt: 0, doze: 0, breathe: 0 });
    }
  };
  return { R, h, pose, run };
};

test("in a run the paws take turns, and swinging ones fold up", () => {
  const { R, run } = setup({ vx: 8.4 });
  let together = 0,
    folded = 0,
    n = 0;
  run(1.5, 1 / 60, (h, t) => {
    h.runPhase = t;
    n++;
    if (Math.abs(R.legs[2].rotation.z - R.legs[3].rotation.z) < 0.1) together++;
    folded = Math.min(folded, R.legs[2].knee.rotation.z);
  });
  assert.ok(together < n * 0.25, `${together} of ${n}`);
  assert.ok(folded < -0.7);
});

test("a long drop bends the legs, a step down hardly does", () => {
  const dip = (v) => {
    const { R, pose, run } = setup();
    run(0.3);
    pose.land(v);
    let low = 1;
    run(0.26, 1 / 60, () => (low = Math.min(low, R.body.position.y)));
    return 0.28 - low;
  };
  assert.ok(dip(26) > 0.06 && dip(4) < 0.03, `${dip(26)} ${dip(4)}`);
});

test("the tail streams up in a fall and trails down on the way up", () => {
  const tail = (vy) => {
    const s = setup({ ground: null, vy });
    s.run(0.4);
    return s.R.tail.rotation.z;
  };
  assert.ok(tail(-20) < -0.3 && tail(15) > 0.2);
});

test("every joint stays in range at 10 frames a second, whatever Kit is doing", () => {
  const { R, run } = setup();
  run(12, 0.1, (h, t) => {
    const k = Math.floor(t * 5) % 6;
    Object.assign(h, {
      vx: k % 2 ? 9 : -9,
      vy: k * 6 - 18,
      ground: k < 3 ? "#" : null,
      runPhase: t,
      face: k > 2 ? 1 : -1,
    });
    h.atk = k === 1 ? { kind: "slash", n: 1 + (Math.floor(t) % 3), t: 0.1, dur: 0.24 } : null;
    h.dash = k === 4 ? { t: 0 } : null;
    h.cling = k === 5 ? 1 : 0;
    for (const o of [R.body, R.head, R.tail, R.tip, ...R.ears, ...R.legs, ...R.legs.map((l) => l.knee)])
      assert.ok(Math.abs(o.rotation.z) < 2.2, `${o.rotation.z}`);
  });
});

test("in a gallop Kit stretches out in the leap and gathers up under it, and its paws keep to the ground", () => {
  const { R, pose, run } = setup({ vx: 8.4 });
  const long = [],
    paws = [];
  run(1.5, 1 / 60, (h, t) => {
    h.runPhase = t;
    if (t < 0.5) return;
    long.push(pose.long);
    for (const l of R.legs)
      paws.push(l.position.y - 0.145 * Math.cos(l.rotation.z) - 0.155 * Math.cos(l.rotation.z + l.knee.rotation.z));
  });
  assert.ok(Math.max(...long) > 1.03 && Math.min(...long) < 0.97, `${Math.min(...long)} ${Math.max(...long)}`);
  assert.ok(Math.min(...paws) > -0.08, `a paw ${Math.min(...paws)} deep in the ground`);
});

test("out of a run Kit braces on its front paws, then stands as it stood before", () => {
  const { R, run } = setup();
  run(0.4);
  const at = [R.body.position.y, R.body.rotation.z];
  run(0.8, 1 / 60, (h, t) => Object.assign(h, { vx: 8.4, runPhase: t }));
  let low = 1;
  run(0.25, 1 / 60, (h) => {
    h.vx = Math.max(0, h.vx - 1.2);
    low = Math.min(low, R.body.position.y);
  });
  assert.ok(low < at[0] - 0.03, `${low}`);
  run(1.2);
  assert.ok(Math.abs(R.body.position.y - at[0]) < 0.02 && Math.abs(R.body.rotation.z - at[1]) < 0.08);
});
