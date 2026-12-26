// Which chapters are won back (19.3), and the page behind the title, in colour whether one is or not (20.42).
import test from "node:test";
import assert from "node:assert/strict";
import { backdropPage, isNight, isWon } from "../src/colour.js";
import { createWash } from "../src/render/wash.js";
import { loadSave } from "../src/save.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const CHAPTERS = [CHAPTER1, CHAPTER2];
const fresh = () => loadSave({ getItem: () => null, removeItem() {} });

test("finishing pages doesn't win a chapter back, beating its Guardian does", () => {
  const s = fresh();
  for (const l of CHAPTER1.levels.slice(0, -1)) s.best[l.id] = { time: 60 };
  assert.ok(CHAPTER1.levels.every((l) => !isWon(s, l.id)));
  s.best["1-B"] = { time: 100 };
  assert.ok(CHAPTER1.levels.every((l) => isWon(s, l.id)));
  assert.ok(CHAPTER2.levels.every((l) => !isWon(s, l.id)));
});

test("behind the title: a page of the last chapter won back, in colour from the start", () => {
  const s = fresh();
  assert.equal(backdropPage(s, CHAPTERS).id, "1-1");
  s.unlocked = CHAPTERS.flatMap((c) => c.levels).map((l) => l.id);
  s.best["1-B"] = { time: 100 };
  assert.equal(backdropPage(s, CHAPTERS).id, "1-6");
  // (and by the player's own clock, a page as late as that)
  assert.equal(backdropPage(s, CHAPTERS, true).id, "1-6");
  assert.equal(backdropPage(s, CHAPTERS, false).id, "1-5");
  assert.deepEqual([5, 6, 13, 19, 20, 23].map(isNight), [true, false, false, false, true, true]);
  for (const won of [false, true]) {
    const wash = { k: 0, spills: [], tint: { set() {} } };
    const w = createWash(
      { view: { x: 0, y: 5 }, wash },
      { def: {}, foes: [], hero: { x: 0, y: 0 } },
      { backdrop: true, won },
    );
    for (let t = 0; t < 10; t += 1 / 30) w.update(1 / 30);
    assert.equal(wash.k, 0);
    assert.equal(wash.spills.length, 0);
  }
});
