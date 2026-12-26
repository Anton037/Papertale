// 20.32: no blow is swallowed. Whatever Kit does to whoever, whenever: either it hurts, or it is seen to be turned aside
// (`clash`, `foeParry`) or to find nobody there.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { hurtFoe } from "../src/game/foes.js";
import { spam } from "../src/game/greed.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };
const LEVELS = [...CHAPTER1.levels, ...CHAPTER2.levels];

/** Somebody of each kind (and every warden by what it fights with), on the first page that has one. */
const everybody = () => {
  const found = new Map();
  for (const def of LEVELS.filter((l) => !l.boss)) {
    const G = createGame(def);
    G.foes.forEach((f, i) => {
      const name = f.kind === "warden" ? `warden ${f.style}` : f.kind;
      if (f.kind !== "icicle" && !found.has(name)) found.set(name, [def, i]);
    });
  }
  return found;
};

const HOWS = ["slash", "dash", "draw", "stomp", "bounce", "dive"];

test("every blow that does nothing is told of, whoever it meets and whatever they are at", () => {
  const silent = [];
  const states = new Map();
  for (const [name, [def, i]] of everybody()) {
    const seen = new Set();
    for (let round = 0; round < 6; round++) {
      const G = createGame(def),
        e = G.foes[i],
        h = G.hero;
      G.foes.forEach((o) => (o.dead = o !== e));
      for (let k = 0; k < 420 && !e.dead; k++) {
        const side = k % 3 ? -1 : 1; // (from ahead and from behind)
        if (k % 40 === 0) Object.assign(h, { x: e.x + side * 1.4, y: Math.max(e.y, h.y), vx: 0, vy: 0, face: -side });
        h.hp = h.maxHp;
        h.inv = round % 2 ? 0.1 : h.inv;
        e.hp = Math.max(e.hp, 9);
        G.step(STEP, idle);
        if (k % (round < 3 ? 7 : 23)) continue; // (hammered at, or struck at now and then)
        const how = HOWS[(k + round) % HOWS.length],
          hp = e.hp,
          n = G.events.length;
        hurtFoe(G, e, 1, how);
        const told = G.events.slice(n).map((o) => o.type);
        const missT = G.t - (e.missT ?? -9);
        seen.add(e.mode || "none");
        if (e.hp === hp && !told.length && missT > 0.13) silent.push(`${name} ${e.mode} ${how}`);
      }
    }
    states.set(name, seen);
  }
  assert.deepEqual([...new Set(silent)], []);
  assert.ok(states.size >= 17, `${states.size} kinds`);
  assert.ok(states.get("blade").size > 4, [...states.get("blade")].join());
});

test("a block says where the blow came from, and a flurry is met somewhere else each time", () => {
  const [def, i] = everybody().get("warden sword");
  const G = createGame(def),
    e = G.foes[i],
    h = G.hero;
  const strike = (dx, how = "slash") => {
    Object.assign(h, { x: e.x + dx, y: e.y, inv: 1 });
    Object.assign(e, { mode: "stalk", mt: 0 });
    spam(G);
    G.t += 0.3;
    hurtFoe(G, e, 1, how);
    return e.fend;
  };
  const four = [strike(-1.2), strike(-1.2), strike(-1.2), strike(1.2)].map((f) => ({ ...f }));
  assert.deepEqual(
    four.map((f) => f.side),
    [-1, -1, -1, 1],
  );
  assert.equal(new Set(four.slice(0, 3).map((f) => f.at)).size, 3);
  const { x, side, type } = G.events.at(-1);
  assert.ok(type === "clash" && side === 1 && x > e.x, "the sparks fly on Kit's side");
  assert.equal(strike(0.1, "bounce").at, "over");
});
