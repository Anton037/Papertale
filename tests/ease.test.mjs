// The search in tools/reach.mjs says that a place can be reached; tools/ease.mjs says how often a thumb gets there. Here it
// is held against small pages whose answer is plain, and against what was too fiddly on real ones.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS } from "../tools/reach.mjs";
import { ease } from "../tools/ease.mjs";
import { page } from "../src/levels/build.js";

const rate = (draw) => {
  const p = page(40, 20);
  p.ground(0, 40, 4).at(3, 4, "P").at(36, 4, "F");
  draw(p);
  const r = ease({ id: "t", chapter: 1, name: "t", arts: [], theme: "pond", map: p.rows() }, { tries: 12 });
  const star = Object.keys(r).find((k) => k.startsWith("star"));
  return { gate: r.gate.worst, star: r[star].worst, back: r[star].back.worst };
};

test("a star on a broad ledge comes easily, one on a lone post in the ink takes many tries", () => {
  const broad = rate((p) => p.ledge(12, 18, 6).at(15, 7, "g"));
  assert.ok(broad.star > 0.85 && broad.gate > 0.85 && broad.back > 0.85, JSON.stringify(broad));
  const post = rate((p) => p.ink(12, 31).ground(21, 22, 7).at(21, 7, "g"));
  assert.ok(post.star < broad.star - 0.15, JSON.stringify(post));
});

test("no hollow with a star opens straight onto the ink: there is a step to land on before it", () => {
  // (a notch as wide as its own roof can only be entered in a curl through the air, and hardly be left again)
  for (const def of LEVELS.filter((l) => !l.boss)) {
    const rows = def.map.toReversed(),
      solid = (x, y) => "#R=I".includes(rows[y]?.[x] ?? "#");
    rows.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c !== "g" || !solid(x, y - 1) || !(solid(x, y + 2) || solid(x, y + 3))) return;
        for (const d of [-1, 1]) {
          let e = x;
          while (solid(e, y - 1) && !solid(e, y) && e > 0 && e < row.length) e += d;
          if (solid(e, y) || solid(e, y - 2)) continue; // (a wall, or a step down onto ground)
          const roof = [2, 3].some((k) => "#R".includes(rows[y + k]?.[e - d] ?? " "));
          const ink = [1, 2, 3, 4].every((k) => rows.slice(0, y).some((r) => r[e + d * (k - 1)] === "w"));
          assert.ok(!(roof && ink), `${def.id}: the star at (${x},${y})`);
        }
      }),
    );
  }
});
