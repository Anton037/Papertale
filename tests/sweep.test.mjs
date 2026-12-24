// The bug sweep (tools/sweep.mjs): bots with rough, random and nasty input play every page from spots all along it
// (and every Guardian from the start and from its second half), and nothing that must never happen may happen: no
// number gone NaN, no hero inside the ground or out of the page, no move or fall that never ends, no hanging still in
// the air, no runaway shots, no creature falling forever, no error thrown.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS } from "../tools/reach.mjs";
import { sweep } from "../tools/sweep.mjs";
import { mine } from "./part.mjs";

for (const def of LEVELS.filter(mine))
  test(`${def.id} ${def.name}: the bug sweep finds nothing`, () => {
    const p = sweep(def, { runs: 40, sec: 25, seed: 1 });
    assert.deepEqual(
      p.map((x) => `[${x.style} seed ${x.seed} t=${x.t}] ${x.what}`),
      [],
      "replay one with: node tools/sweep.mjs <page> --seed 1",
    );
  });
