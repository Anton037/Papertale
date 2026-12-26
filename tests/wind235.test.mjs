// 20.35: the wind of the snow pages. It shoves nobody, holds its breath for a fight, and is worth opening the wings for.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { blows, page } from "../src/levels/build.js";
import { WIND } from "../src/game/wind.js";
import { LEVELS } from "../tools/reach.mjs";

const run = (G, sec, inp = {}) => {
  const said = [];
  for (let i = 0; i < Math.round(sec / STEP); i++) {
    G.step(STEP, { x: 0, ...(typeof inp === "function" ? inp(G, i) : inp) });
    said.push(...G.events.map((e) => e.type));
    G.events.length = 0;
  }
  return said;
};
const windy = (power, draw = () => {}) => {
  const winds = [{ x0: 0, x1: 90, power, ph: 0, calm: 0, warn: 0, len: 9 }],
    p = page(90, 30);
  p.ground(0, 90, 4).at(4, 4, "P").at(87, 4, "F");
  draw(p);
  const G = createGame(
    {
      id: "t",
      chapter: 2,
      name: "t",
      arts: ["wings", "moon"],
      theme: "snow",
      map: p.rows(),
      winds,
      wind: blows(winds),
    },
    { unlocks: { dash: true } },
  );
  G.hero.x = 30;
  run(G, 0.6);
  return G;
};
const went = (G, sec, inp) => {
  const x = G.hero.x;
  run(G, sec, inp);
  return G.hero.x - x;
};

test("whoever stands in the hardest wind stands still, and running into it always gets on", () => {
  for (const power of [-30, 30]) assert.ok(Math.abs(went(windy(power), 2)) < 0.01, `power ${power}`);
  const calm = went(windy(0), 1, { x: 1 }),
    into = went(windy(-30), 1, { x: 1 }),
    along = went(windy(30), 1, { x: 1 });
  assert.ok(into > calm * 0.68 && into < calm * 0.85, `${into} of ${calm}`);
  assert.ok(along > calm && along < calm * 1.2, `${along} of ${calm}`);
});

test("a jump with the stick let go comes down where it went up", () => {
  for (const power of [-30, 30]) assert.ok(Math.abs(went(windy(power), 0.9, (G, i) => ({ jump: !i }))) < 0.05);
});

test("open wings climb when they are turned into the wind, get on slowly, and are never blown back", () => {
  const G = windy(-30);
  G.hero.y = 12;
  const y = G.hero.y,
    x = went(G, 1.6, { x: 1, jumpHeld: true });
  assert.ok(x > 3 && G.hero.y > y, `${x} on, ${G.hero.y - y} up`);
  const calm = windy(0);
  calm.hero.y = 12;
  run(calm, 1.6, { x: 1, jumpHeld: true });
  assert.ok(G.hero.y > calm.hero.y + 2);
});

test("it holds its breath while an enemy is close, and blows again when they are beaten", () => {
  const G = windy(-30, (p) => p.at(36, 4, "f"));
  G.hero.inv = 99;
  assert.equal(G.breath, true);
  assert.equal(G.wind, 0);
  for (const e of G.foes) e.dead = e.felled = true;
  assert.ok(run(G, 0.6).includes("windBack"));
  assert.equal(G.wind, -30);
});

test("it never drops whoever is in the air on open wings", () => {
  const G = windy(30, (p) => p.at(44, 4, "f"));
  assert.equal(G.breath, false);
  G.hero.y = 14;
  run(G, 1.2, { x: 1, jumpHeld: true });
  assert.ok(!G.hero.ground && G.hero.x > 38, `${G.hero.x}`);
  assert.equal(G.wind, 30);
});

test("every gust gives a warning first, and leaves time to go on without it", () => {
  const zones = LEVELS.flatMap((d) => (d.winds || []).map((z) => ({ ...z, id: d.id })));
  assert.ok(zones.length >= 4);
  for (const z of zones) {
    assert.ok(z.warn >= 0.6 && z.calm >= 1, z.id);
    assert.ok(Math.abs(z.power) <= WIND.full, z.id);
  }
});
