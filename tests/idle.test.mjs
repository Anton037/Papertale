// Kit left to itself: it does something new every few seconds, sits, yawns and sleeps, any order to move ends it at
// once, no act bends a joint out of its range, and what the tail paints comes alive only once it is finished.
import test from "node:test";
import assert from "node:assert/strict";
import { ACTS, REST, createIdle } from "../src/render/idle.js";
import { DOODLES, DRAWN, createDoodles, onLine } from "../src/render/doodles.js";

const base = () => ({ b: 0, y: 0.28, x: 0, hd: 0, hip: [0, 0, 0, 0], knee: [0, 0, 0, 0], up: [0, 0, 0, 0], tl: 0 });
const DT = 1 / 60;
const PLACES = [{}, { fall: true }, { night: true, fall: true }, { storm: true, fall: true, cold: true }, { fire: -1, night: true }, { hot: true }]; // prettier-ignore
const live = (idle, from, to, more = {}, each = () => {}) => {
  for (let t = from; t < to; t += DT) (idle.step(DT, t, { rest: t, ...more }), each(t));
};

test("left alone, Kit finds different things to do, then yawns and falls asleep", () => {
  for (let k = 0; k < 20; k++) {
    const idle = createIdle(),
      seen = [];
    live(idle, 0, REST.doze + 12, { place: PLACES[k % PLACES.length] }, (t) => {
      if (!idle.act || seen.at(-1)?.[0] === idle.act) return;
      seen.push([idle.act, t]);
      const { at } = ACTS[idle.act];
      if (at !== "any") assert.equal(at, t < REST.sit ? "up" : "sit", `${idle.act} at ${t}`);
      const needs = { flake: "fall", moon: "night", huddle: "storm", warm: "fire", pant: "hot" }[idle.act];
      assert.ok(!needs || PLACES[k % PLACES.length][needs], `${idle.act} only where it belongs`);
    });
    assert.ok(seen[0][1] < 2, `the first by ${seen[0][1]}`);
    assert.ok(new Set(seen.map(([n]) => n)).size >= 4, seen.join(" "));
    assert.equal(seen.at(-1)[0], "yawn");
    assert.equal(idle.act, null, "asleep, it does nothing");
  }
});

test("no act goes past its own part of the rest, so none is cut off by sitting down or falling asleep", () => {
  for (let k = 0; k < 30; k++) {
    const idle = createIdle();
    live(idle, 0, REST.doze + 1, {}, (t) => {
      if (idle.act && ACTS[idle.act].at === "up") assert.ok(t < REST.sit + 0.5, `${idle.act} at ${t}`);
      if (t > REST.doze + 0.1) assert.equal(idle.act, null);
    });
  }
});

test("every act begins and ends in the pose it found, and keeps the joints in range", () => {
  for (const [name, a] of Object.entries(ACTS)) {
    const idle = createIdle();
    idle.begin(name);
    let last = null;
    for (let t = 0; t < a.dur + 0.1; t += DT) {
      idle.step(DT, t, { rest: 3 });
      const P = base();
      idle.pose(P, 0);
      for (const v of [P.b, P.hd, P.tl, ...P.hip, ...P.knee]) assert.ok(Math.abs(v) < 3.2, `${name}: ${v}`);
      assert.ok(P.y > 0.1 && P.y < 0.4 && Math.abs(P.x) < 0.3, name);
      for (const k of ["jaw", "eye"]) assert.ok(idle.E[k] >= -0.01 && idle.E[k] <= 1.01, `${name} ${k} ${idle.E[k]}`);
      if (idle.act) last = P;
    }
    assert.ok(Math.abs(last.b) + Math.abs(last.hd) + Math.abs(last.x) < 0.12, `${name} ends upright`);
    assert.ok(Math.max(...last.hip.map(Math.abs)) < 0.2, `${name} ends on its feet`);
  }
});

test("an order to move, or an enemy near, ends it at once", () => {
  for (const stop of [{ rest: 0 }, { rest: 4, busy: true }]) {
    const idle = createIdle(),
      cues = [];
    idle.onCue = (n) => cues.push(n);
    idle.begin("paint");
    live(idle, 3, 4);
    assert.equal(idle.act, "paint");
    idle.step(DT, 4, stop);
    assert.equal(idle.act, null);
    assert.deepEqual([idle.E.turn, idle.E.jaw, idle.E.lift, idle.E.spin], [1, 0, 0, 0]);
    assert.deepEqual(cues, ["paint", "stop"]);
  }
});

test("a won fight is something to be proud of, and the last heart leaves Kit out of breath", () => {
  const first = (more, won) => {
    const idle = createIdle();
    if (won) idle.won();
    live(idle, 0, 1.5, more);
    return idle.act;
  };
  assert.equal(first({}, true), "proud");
  assert.equal(first({ low: true }), "pant");
  assert.equal(first({}), "look");
});

test("a painted picture comes alive once it is finished, and one left half done runs and goes", () => {
  const scene = { add() {} };
  for (const name of Object.keys(DOODLES)) {
    const d = createDoodles(scene);
    d.start(name, 5, 2, 1);
    for (let t = 0; t < DRAWN / 2; t += DT) d.update(DT);
    const p = d.pen();
    assert.ok(p && p.every((v) => v >= 0 && v <= 1), `${name}: the brush is on the picture`);
    for (let t = 0; t < DRAWN / 2 + 0.1; t += DT) d.update(DT);
    d.wake();
    assert.equal(d.pen(), null);
    d.leave(); // (too late: it is alive)
    for (let t = 0; t < 1; t += DT) d.update(DT);
    assert.ok(d.st.on && d.st.alive > 0.9, `${name} lives`);
    for (let t = 0; t < 2; t += DT) d.update(DT);
    assert.equal(d.st.on, false, `${name} has gone`);
  }
  const d = createDoodles(scene);
  d.start("fish", 5, 2, -1);
  for (let t = 0; t < 0.5; t += DT) d.update(DT);
  d.leave();
  d.wake(); // (nothing half painted wakes)
  assert.equal(d.st.alive, -1);
  for (let t = 0; t < 1; t += DT) d.update(DT);
  assert.equal(d.st.on, false);
  assert.deepEqual(onLine([[0, 0], [1, 2]], 1), [1, 2]); // prettier-ignore
});

test("what a place has, Kit takes notice of", () => {
  const does = (place) => {
    const seen = new Set();
    for (let k = 0; k < 8; k++) {
      const idle = createIdle();
      live(idle, 0, REST.doze, { place }, () => idle.act && seen.add(idle.act));
    }
    return seen;
  };
  assert.ok(does({ fall: true }).has("flake"));
  assert.ok(does({ night: true }).has("moon"));
  assert.ok(does({ storm: true }).has("huddle"));
  assert.ok(does({ fire: 1 }).has("warm"));
  assert.ok(does({ hot: true }).has("pant"));
});
