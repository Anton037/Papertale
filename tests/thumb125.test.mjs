// 12.5: one thumb is enough. Jump, Act, Slip and Parry share the right thumb on a phone, so gliding (Jump held) must
// leave a way to parry, and creatures stand where one answer at a time will do.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { createCoach } from "../src/coach.js";
import { cellAt, isSolid } from "../src/game/world.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const PAGES = [...CHAPTER1.levels, ...CHAPTER2.levels].filter((d) => !d.boss);
const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false, form: null };
function run(G, sec, inp = () => ({})) {
  for (let t = 0; t < sec; t += STEP) G.step(STEP, { ...idle, ...inp(G, t) });
}
/** A Crane high over a long floor, wings open. */
function aloft(draw = () => {}) {
  const p = page(120, 40);
  p.ground(0, 120, 3).at(10, 3, "P");
  draw(p);
  const G = createGame({ id: "t", name: "t", forms: ["crane"], theme: "pond", map: p.rows() });
  Object.assign(G.hero, { x: 20, y: 25, vy: -1, ground: null, coyote: 0 });
  run(G, 0.2, () => ({ jumpHeld: true }));
  assert.ok(G.hero.gliding, "gliding");
  return G;
}
const gold = (G) =>
  G.shots.push({
    r: 0.3,
    life: 5,
    owner: "foe",
    grav: 0,
    kind: "gold",
    x: G.hero.x + 3,
    y: G.hero.y + 0.4,
    vx: -8,
    vy: 0,
  });

test("tapping Jump again in a glide beats the wings: a perfect parry, a little lift, and the glide goes on", () => {
  const G = aloft();
  gold(G);
  let y = 0,
    top = 0;
  // the thumb lifts for 0.08 s and comes down as the shot arrives
  run(G, 0.6, (G, t) => {
    if (!G.stats.parries) y = G.hero.y;
    else top = Math.max(top, G.hero.y);
    return { jumpHeld: t < 0.14 || t >= 0.22, jump: t >= 0.22 && t < 0.22 + STEP };
  });
  assert.equal(G.stats.parries, 1);
  assert.equal(G.stats.hits, 0);
  assert.ok(top > y + 0.5, `lifted (${y.toFixed(1)} to ${top.toFixed(1)})`);
  run(G, 0.3, () => ({ jumpHeld: true }));
  assert.ok(G.hero.gliding);
});

test("the thumb can also leave Jump for Parry or Slip: the wings stay spread", () => {
  for (const key of ["parry", "dodge"]) {
    const G = aloft();
    let fall = 0;
    run(G, 0.6, (G, t) => {
      if (!G.hero.dodge) fall = Math.min(fall, G.hero.vy);
      return { [key]: t < STEP, [`${key}Held`]: t < 0.12, jumpHeld: t > 0.4 };
    });
    assert.ok(fall > -2.5, `${key}: fell at ${fall.toFixed(1)}`);
    const G2 = aloft();
    run(G2, 0.4, (G, t) => ({ [key]: t < STEP, [`${key}Held`]: true }));
    assert.ok(G2.hero.gliding, `${key} held keeps the wings open`);
  }
});

test("letting go of every button in the air still drops the Crane", () => {
  const p = page(60, 30);
  p.ground(0, 60, 3).at(10, 3, "P");
  const G = createGame({ id: "t", name: "t", forms: ["crane"], theme: "pond", map: p.rows() });
  Object.assign(G.hero, { y: 20, vy: -1, ground: null, coyote: 0 });
  run(G, 0.1);
  run(G, 0.2, (G, t) => ({ jump: t < STEP, jumpHeld: true }));
  assert.ok(G.hero.gliding);
  run(G, 0.4);
  assert.ok(G.hero.vy < -10, "wings shut");
});

test("a crow waits out a jump before it swoops, and crows take turns", () => {
  const p = page(60, 24);
  p.ground(0, 60, 3).at(10, 3, "P").at(12, 8, "r").at(15, 8, "r");
  const G = createGame({ id: "t", name: "t", forms: ["fox"], theme: "pond", map: p.rows() });
  for (const e of G.foes) e.cd = 0;
  let early = 0,
    both = 0,
    swoops = 0;
  run(G, 8, (G) => {
    const on = G.foes.filter((e) => e.mode === "aim" || e.mode === "swoop");
    both = Math.max(both, on.length);
    for (const e of G.events)
      if (e.type === "swoop") {
        swoops++;
        if (!G.hero.ground) early++;
      }
    G.events.length = 0;
    G.hero.hp = 5;
    return { jump: !!G.hero.ground, jumpHeld: true };
  });
  assert.ok(swoops > 1, `${swoops} swoops`);
  assert.equal(early, 0);
  assert.equal(both, 1);
});

test("a glider struck by gold ink twice is told about the wing beat", () => {
  const say = createCoach([], () => true);
  const hit = { type: "hurt", ink: "gold", glide: true, x: 5 };
  assert.equal(say(hit), null);
  assert.match(say(hit), /tap Jump again/);
});

test("walkers leave the landing after a gap free, and keep away from page marks", () => {
  for (const def of PAGES) {
    const G = createGame(def);
    for (const e of G.foes) {
      if (!e.range) continue;
      const { lo, hi } = e.range;
      assert.ok(hi - lo > 1, `${def.id}: the ${e.kind} at ${e.x} has room to walk (${lo} to ${hi})`);
      for (const m of G.marks)
        if (Math.abs(m.y - e.y) < 1)
          assert.ok(m.x < lo - 1.5 || m.x > hi + 1.5, `${def.id}: ${e.kind} at ${e.x} by the mark at ${m.x}`);
    }
  }
});

test("a crow over a path hangs low enough to be seen from it on a phone (or it never strikes)", () => {
  for (const def of PAGES) {
    const G = createGame(def);
    for (const e of G.foes) {
      if (e.kind !== "crow") continue;
      const cx = Math.floor(e.x);
      let y = Math.floor(e.home.y);
      while (y > 0 && " g^".includes(cellAt(G.L, cx, y - 1))) y--;
      if (cellAt(G.L, cx, y - 1) === "w") continue; // over ink it meets a hero in the air
      assert.ok(e.home.y - y < 4.5, `${def.id}: the crow at ${cx} is ${(e.home.y - y).toFixed(1)} up`);
    }
  }
});

test("no spot asks for two answers at once", () => {
  const bad = [];
  for (const def of PAGES) {
    const G = createGame(def);
    const foes = (...kinds) => G.foes.filter((e) => kinds.includes(e.kind));
    const say = (e, why) => bad.push(`${def.id}: ${e.kind} at ${Math.floor(e.x)} ${why}`);
    const throws = foes("archer", "archerV", "roller");
    const wallBetween = (a, b) => {
      const y = Math.floor(Math.min(a.y, b.y) + 0.5);
      for (let x = Math.ceil(Math.min(a.x, b.x)); x < Math.max(a.x, b.x); x++) if (isSolid(G.L, x, y)) return true;
      return false;
    };
    // gold ink and crows want Parry, violet ink wants Slip: never both within reach
    for (const a of foes("archer", "crow"))
      for (const b of foes("archerV", "roller"))
        if (Math.abs(a.x - b.x) < 12 && Math.abs(a.home.y - b.y) < 7 && !wallBetween(a, b))
          say(a, `with ${b.kind} at ${b.x}`);
    // one crow at a time over a pond
    const over = foes("crow").filter((e) => {
      let y = Math.floor(e.home.y);
      while (y >= 0 && " g^".includes(cellAt(G.L, Math.floor(e.x), y))) y--;
      return cellAt(G.L, Math.floor(e.x), y) === "w";
    });
    for (const a of over) for (const b of over) if (a.x < b.x && b.x - a.x < 17) say(a, `and another at ${b.x}`);
    for (const e of throws) {
      for (const m of G.marks) if (Math.abs(m.x - e.x) < 6 && Math.abs(m.y - e.y) < 3) say(e, `by the mark at ${m.x}`);
      // nobody throws from right at the landing of a jump over ink
      const y = Math.floor(e.y);
      for (let x = Math.floor(e.x) - 1; x > e.x - 5; x--) {
        if (isSolid(G.L, x, y)) break;
        if (!isSolid(G.L, x, y - 1) && cellAt(G.L, x, y - 1) !== "=") {
          say(e, `at the landing (${x})`);
          break;
        }
      }
    }
  }
  assert.deepEqual(bad, []);
});
