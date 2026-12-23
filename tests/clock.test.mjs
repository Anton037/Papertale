// The frame clock (src/clock.js): even steps out of uneven frame times, and never away from real time.
import test from "node:test";
import assert from "node:assert/strict";
import { createClock } from "../src/clock.js";

/** Runs the clock over a screen of `hz`, with each time rounded to `round` seconds; `skip(i)`: beats a frame takes. */
function run(hz, round, { frames = 1200, skip = () => 1 } = {}) {
  const c = createClock();
  let real = 0,
    last = 0,
    sum = 0;
  const steps = [];
  for (let i = 0; i < frames; i++) {
    real += skip(i) / hz;
    const now = Math.round(real / round) * round;
    const dt = c.tick(now - last);
    last = now;
    sum += dt;
    steps.push(dt);
  }
  return { steps: steps.slice(200), sum, real, c };
}

test("times rounded to whole milliseconds come out even on 60, 90, 120 and 144 Hz screens", () => {
  for (const hz of [60, 90, 120, 144]) {
    const { steps, sum, real } = run(hz, 0.001);
    const worst = Math.max(...steps.map((s) => Math.abs(s * hz - 1)));
    assert.ok(worst < 0.035, `${hz} Hz: a step is off by ${(worst * 100).toFixed(1)}%`);
    assert.ok(Math.abs(sum - real) < 0.02, `${hz} Hz: drifted ${(sum - real) * 1000} ms`);
  }
});

test("a missed beat moves the game by two beats, and time is kept", () => {
  const { steps, sum, real } = run(120, 0.001, { skip: (i) => (i % 7 === 3 ? 2 : 1) });
  for (const s of steps) assert.ok(Math.abs(s * 120 - Math.round(s * 120)) < 0.06, `step ${s}`);
  assert.ok(Math.abs(sum - real) < 0.02);
});

test("a pause and an unsteady run pass through as they are", () => {
  const c = createClock();
  assert.equal(c.tick(0.5), 0.5);
  assert.equal(c.tick(0), 0);
  let sum = 0,
    real = 0;
  for (let i = 0; i < 600; i++) {
    const raw = 0.008 + ((i * 7919) % 97) / 97 / 100;
    real += raw;
    sum += c.tick(raw);
  }
  assert.ok(Math.abs(sum - real) < 0.05, `off by ${sum - real}`);
});
