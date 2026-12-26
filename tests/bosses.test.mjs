// The Guardians are meant to take a few tries: a skilled bot that parries gold and gets out of the way of violet
// (tools/bossbot.mjs) wins about one fight in four on three hearts, a sloppy one rarely, and one that never parries or slips
// never. The fights are seeded, but the bounds are wide; a big balance change shows up here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fights } from "../tools/bossbot.mjs";

for (const boss of ["heron", "owl"]) {
  test(`${boss}: a skilled player wins some fights without dying, and has to fight for them`, () => {
    const r = fights(boss, 40, 0.9);
    assert.ok(r.wins >= 5 && r.wins <= 22, `${r.wins}/40 wins`);
    assert.ok(r.time >= 30 && r.time <= (boss === "owl" ? 125 : 90), `${r.time.toFixed(0)} s a fight`);
    assert.ok(r.parries >= 8, `parries per fight ${r.parries.toFixed(1)}: the fight should be won by parrying`);
  });
  test(`${boss}: near perfect play is rewarded, sloppy play is not`, () => {
    const best = fights(boss, 40, 0.97).wins,
      sloppy = fights(boss, 16, 0.6).wins;
    assert.ok(best >= 14, `${best}/40 wins at best`);
    assert.ok(sloppy <= 5, `${sloppy}/16 wins when four in ten answers fail`);
  });
  test(`${boss}: a player who never parries or slips loses`, () => {
    const r = fights(boss, 16, 0.9, { passive: true });
    assert.ok(r.wins <= 1, `${r.wins}/16 wins without parrying`);
  });
}
