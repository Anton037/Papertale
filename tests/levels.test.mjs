// Every page can be finished, and every glimmer and lost page can be reached, by a search over standing spots that
// tries each form's moves through the real game physics (tools/reach.mjs). A level edit that strands a pickup or
// blocks the way fails here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS, check } from "../tools/reach.mjs";

for (const def of LEVELS)
  test(`${def.id} ${def.name}: finishable, every glimmer and the lost page reachable`, () => {
    const r = check(def);
    assert.deepEqual(r.missing, [], `unreachable: ${JSON.stringify(r.missing)}`);
    if (def.boss) assert.equal(r.finished, "boss");
    else {
      assert.equal(r.finished, true, `furthest spot ${r.far}`);
      const [got, all] = r.glimmers.split("/").map(Number);
      assert.equal(got, all, `glimmers ${r.glimmers}`);
      assert.equal(r.page, true, "the lost page");
    }
  });

test("every page has a name, forms, a finish or a boss, and the chapters run in order", () => {
  const ids = LEVELS.map((d) => d.id);
  assert.deepEqual(ids, [
    "1-1",
    "1-2",
    "1-3",
    "1-4",
    "1-5",
    "1-6",
    "1-B",
    "2-1",
    "2-2",
    "2-3",
    "2-4",
    "2-5",
    "2-6",
    "2-B",
  ]);
  for (const def of LEVELS) {
    assert.ok(def.name && def.forms.length, def.id);
    const rows = def.map;
    assert.ok(
      rows.every((r) => r.length === rows[0].length),
      `${def.id}: ragged map`,
    );
    const text = rows.join("");
    assert.equal((text.match(/P/g) || []).length, 1, `${def.id}: one start`);
    if (def.boss) assert.ok(def.arena && text.includes("D"), `${def.id}: arena and door`);
    else assert.equal((text.match(/F/g) || []).length, 1, `${def.id}: one finish lantern`);
  }
});

test("everything that stands on the page stands on something, and nothing is drawn over a ledge or the ground", () => {
  // (9.2: a spitter in The Ink Pond was placed in a ledge's row, so it stood sunk a cell into the ledge, over a hole)
  for (const def of LEVELS) {
    const rows = def.map;
    for (let ry = 0; ry < rows.length; ry++)
      for (let x = 0; x < rows[ry].length; x++) {
        const c = rows[ry][x];
        if (!"sbvfnjl*KF123456789PD".includes(c)) continue;
        const below = rows[ry + 1]?.[x] ?? " ";
        assert.ok("#CIRX=".includes(below), `${def.id}: "${c}" at ${x},${rows.length - 1 - ry} stands on nothing`);
      }
  }
});

test("the last stretch to a finish lantern is clear of creatures (10.3: one there was easy to miss and hard to beat)", () => {
  for (const def of LEVELS) {
    const rows = def.map;
    const at = (c) =>
      rows
        .flatMap((r, ry) => [...r].map((ch, x) => (ch === c ? { x, y: rows.length - 1 - ry } : null)))
        .filter(Boolean);
    const [F] = at("F");
    if (!F) continue;
    for (const c of "bfsvrnj")
      for (const e of at(c)) assert.ok(Math.abs(e.x - F.x) > 14, `${def.id}: "${c}" at ${e.x},${e.y} by the finish`);
  }
});
