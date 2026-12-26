// The place comes to a resting Kit: every level has something of its own, in its own season and hour, one after another.
import test from "node:test";
import assert from "node:assert/strict";
import { VISITS, WHEN } from "../src/render/visits.js";
import { ACTS, REST, createIdle } from "../src/render/idle.js";
import { landOf } from "../src/render/lands.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const LEVELS = [CHAPTER1, CHAPTER2].flatMap((c) => c.levels).filter((l) => !l.arena && !l.boss);

test("every level has company for a resting Kit, and it fits the level's season and hour", () => {
  assert.deepEqual(Object.keys(VISITS).sort(), LEVELS.map((l) => l.id).sort());
  for (const l of LEVELS) {
    const v = VISITS[l.id],
      { snowy } = landOf(l.id, l.theme === "snow");
    assert.equal(v.drop === "snow", !!snowy, `${l.id}: snow falls off its trees just where snow lies`);
    if (l.dusk) assert.ok(!v.birds, `${l.id}: the birds are asleep`);
    if (snowy) assert.ok(!v.drift && v.friend !== "frog", `${l.id}: nobody of the warm half of the year`);
    if (v.lanterns || v.dream) assert.ok(l.dusk, `${l.id}: lights are for the night`);
  }
});

test("company comes only once Kit has sat down, and what wakes it only once it sleeps", () => {
  for (const [k, at] of Object.entries(WHEN)) assert.ok(at > REST.sit, k);
  for (const k of ["drop", "dream"]) assert.ok(WHEN[k] > REST.doze, k);
});

test("Kit never starts up out of its sleep by itself", () => {
  for (let k = 0; k < 20; k++) {
    const idle = createIdle();
    for (let t = 0; t < 30; t += 1 / 30) {
      idle.step(1 / 30, t, { rest: t, place: { night: true, storm: true, fall: true } });
      assert.notEqual(ACTS[idle.act]?.at, "woken");
    }
  }
});
