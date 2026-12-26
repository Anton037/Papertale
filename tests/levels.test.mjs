// Every page can be finished, and every glimmer and lost page can be reached, by a search over standing spots that
// tries every move Kit knows there through the real game physics (tools/reach.mjs). A level edit that strands a pickup or
// blocks the way fails here, and so does one that lets the hero drop somewhere the finish can't be reached from.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { LEVELS, check } from "../tools/reach.mjs";
import { page } from "../src/levels/build.js";
import { searchedHere } from "./part.mjs";

const REACH = fileURLToPath(new URL("../tools/reach.mjs", import.meta.url));

// each page is searched in a process of its own, as many at once as there are cores; the last pages take longest, so
// they go first
test("pages", { concurrency: availableParallelism() }, async (t) => {
  const search = async (def) => {
    const { stdout } = await promisify(execFile)(process.execPath, [REACH, def.id]);
    const r = JSON.parse(stdout);
    assert.deepEqual(r.missing, [], `unreachable: ${JSON.stringify(r.missing)}`);
    if (def.boss) assert.equal(r.finished, "boss");
    else {
      assert.equal(r.finished, true, `furthest spot ${r.far}`);
      const [got, all] = r.glimmers.split("/").map(Number);
      assert.equal(got, all, `glimmers ${r.glimmers}`);
      assert.equal(r.page, true, "the lost page");
      assert.deepEqual(r.stuck, [], "soft lock: the finish can't be reached any more from these spots");
    }
  };
  const here = searchedHere(LEVELS.map((l) => l.id));
  await Promise.all(
    LEVELS.toReversed()
      .filter((def) => here.includes(def.id))
      .map((def) =>
        t.test(`${def.id} ${def.name}: no soft locks, every glimmer and the lost page reachable`, () => search(def)),
      ),
  );
});

test("the search notices a drop past an unlit lantern with no way back up", () => {
  // (11.0: Lantern Night's tower; a jump down past its lantern left the hero shut in at the foot of the gate)
  const tower = (draw = () => {}) => {
    const p = page(44, 20);
    p.ground(0, 44, 3).ground(0, 14, 9).at(3, 9, "P").at(9, 9, "l").block(24, 3, 25, 20, "H").at(40, 3, "F");
    draw(p);
    return check({ id: "t", chapter: 1, name: "t", arts: [], theme: "pond", map: p.rows() });
  };
  const shut = tower();
  assert.equal(shut.finished, true, "it can be finished by striking the lantern first");
  assert.ok(shut.stuck.length > 0, "but not after jumping down without");
  assert.deepEqual(tower((p) => p.ledge(14, 17, 5)).stuck, [], "a ledge to climb back by is enough");
});

test("every page has a name, its ink arts, a finish or a boss, and the chapters run in order", () => {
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
    assert.ok(def.name && Array.isArray(def.arts), def.id);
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
