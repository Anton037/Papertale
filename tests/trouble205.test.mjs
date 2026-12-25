// 20.5.1: one error in one frame used to stop the picture for good. What fails is noted now, and the note is still there
// after a reload.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createTrouble } from "../src/trouble.js";

const shelf = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
};
const quietly = (fn) => {
  const orig = console.error,
    said = [];
  console.error = (...a) => said.push(a.join(" "));
  try {
    fn();
  } finally {
    console.error = orig;
  }
  return said;
};

test("a fault is noted once however often it comes, and the notes outlive the visit", () => {
  const store = shelf();
  let told = 0;
  const a = createTrouble({ version: "9.9", about: () => "page 1-3", onNew: () => told++, store, now: () => 0 });
  const said = quietly(() => {
    for (let i = 0; i < 50; i++) a.note("birds", new TypeError("no perch"));
  });
  assert.equal(said.length, 1);
  assert.equal(told, 1);
  assert.match(a.lines()[0], /\(9\.9\) birds: TypeError: no perch, 50 times; page 1-3/);
  assert.match(createTrouble({ store }).lines()[0], /birds: TypeError: no perch; page 1-3/);
});

test("only a part that fails without a break counts as stuck", () => {
  let t = 0;
  const a = createTrouble({ store: shelf(), now: () => t });
  quietly(() => {
    assert.equal(a.stuck("step", new Error("x")), false);
    t = 5; // (long over by then)
    assert.equal(a.stuck("step", new Error("x")), false);
    for (; t < 5.95; t += 0.1) assert.equal(a.stuck("step", new Error("x")), false);
    t = 6.2;
    assert.equal(a.stuck("step", new Error("x")), true);
    a.over("step");
    assert.equal(a.stuck("step", new Error("x")), false);
  });
});

test("blocked storage, a broken shelf and a fault in saying where it was do no harm", () => {
  const blocked = {
    getItem: () => "{not json",
    setItem: () => {
      throw new Error("full");
    },
  };
  const about = () => {
    throw new Error("nowhere");
  };
  const a = createTrouble({ store: blocked, about });
  quietly(() => a.note("step", null));
  assert.equal(a.lines().length, 1);
});
