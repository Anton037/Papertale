// The elite of the inkfolk: each is beaten in a way of its own, and none of them by hammering.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { DUEL } from "../src/game/duelist.js";
import { page } from "../src/levels/build.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";

const LEVELS = [...CHAPTER1.levels, ...CHAPTER2.levels];

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };

/** A flat page with one fighter on it, on guard, and Kit standing `far` in front of it. */
function duel(char, far = 1.6) {
  const p = page(80, 20);
  p.ground(0, 80, 4).at(4, 4, "P").at(40, 4, char);
  const G = createGame({ id: "t", name: "t", chapter: 1, arts: [], theme: "pond", map: p.rows() });
  const e = G.foes[0],
    h = G.hero;
  Object.assign(h, { x: e.x - far, y: e.y, face: 1, inv: 0 });
  Object.assign(e, { mode: "guard", mt: 0, cd: 9, face: -1 });
  return { G, e, h };
}
/** Run for `secs`; `play` gives each step's buttons, or null to stop. Returns the events. */
function run(G, secs, play = () => idle) {
  const seen = [];
  for (let t = 0; t < secs; t += STEP) {
    const inp = play(t);
    if (!inp) break;
    G.step(STEP, inp);
    seen.push(...G.events);
    G.events.length = 0;
  }
  return seen;
}
const names = (l) => l.map((v) => v.type);
/** A fan that opens just as the blade arrives. */
const parryAll = (h, e) => {
  if (e.mode === "strike" && e.str[e.n].kind === "gold" && e.mt < STEP * 1.5 && !h.parry) h.parry = { t: 0, win: 0.3 };
};
const gold = { kind: "gold", hold: 0.1 },
  low = { kind: "violet", hold: 0.1, low: true };
const start = (e, str) => Object.assign(e, { str, n: 0, met: 0, mode: "hold", mt: 0 });

test("a storm master parries every blow from every side, and breaks when its whole string is answered", () => {
  const { G, e, h } = duel("M");
  for (const side of [-1, 1]) {
    Object.assign(e, { mode: "guard", mt: 0, cd: 2, face: -1, str: null });
    Object.assign(h, { x: e.x + side * 1.4, face: -side, stunT: 0, atk: null, inv: 0 });
    const seen = names(run(G, 0.2, (t) => ({ ...idle, act: t === 0 })));
    assert.ok(seen.includes("foeParry"), `struck from ${side > 0 ? "behind" : "the front"}`);
    assert.equal(e.hp, e.maxHp);
  }
  for (const n of [3, 4]) {
    Object.assign(h, { x: e.x - 1.6, stunT: 0, atk: null });
    start(e, Array(n).fill(gold));
    const seen = run(G, 8, () => (e.mode === "open" ? null : (parryAll(h, e), idle)));
    assert.deepEqual(
      seen.filter((v) => v.type === "poise").map((v) => `${v.n}/${v.of}`),
      Array.from({ length: n }, (_, i) => `${i + 1}/${n}`),
    );
    assert.equal(e.mode, "open");
    // the longer the string, the longer it is open
    assert.ok(Math.abs(e.openFor - DUEL.broken - DUEL.perBlow * n) < 1e-9);
  }
  assert.equal(G.stats.hits, 0);
});

test("a low blow jumped counts for a storm's string, and one blow missed spoils it", () => {
  const a = duel("M");
  start(a.e, [gold, low, gold]);
  run(a.G, 6, () => {
    parryAll(a.h, a.e);
    if (a.e.mode === "open") return null;
    const m = a.e.str?.[a.e.n];
    const up = m?.low && (a.e.mode === "strike" || (a.e.mode === "flash" && a.e.mt > DUEL.flashViolet - 0.12));
    return { ...idle, jump: !!up && a.h.ground, jumpHeld: !!up };
  });
  assert.equal(a.e.mode, "open", "gold, violet, gold: all answered");
  assert.equal(a.G.stats.hits, 0);

  const b = duel("M");
  start(b.e, [gold, gold, gold]);
  run(b.G, 6, () => {
    if (b.e.n > 0) parryAll(b.h, b.e);
    return ["hold", "flash", "strike"].includes(b.e.mode) ? idle : null;
  });
  assert.equal(b.G.stats.hits, 1);
  assert.notEqual(b.e.mode, "open", "the first one landed, so the rest don't break it");
});

test("a still master: a blow into its silence is answered with the draw, a parried draw opens it, and it hurts twice", () => {
  const a = duel("A", 1.4);
  assert.ok(names(run(a.G, 0.2, (t) => ({ ...idle, act: t === 0 }))).includes("foeParry"));
  assert.equal(a.e.hp, a.e.maxHp);
  assert.ok(a.e.str?.[0].heavy, "its answer is the draw itself");

  const b = duel("A", 2);
  start(b.e, [{ kind: "gold", hold: 0.3, heavy: true, long: true, feint: 0.1 }]);
  const seen = names(run(b.G, 3, () => (b.e.mode === "open" ? null : (parryAll(b.h, b.e), idle))));
  assert.ok(
    seen.indexOf("feint") >= 0 && seen.indexOf("feint") < seen.indexOf("windup"),
    "the click comes before the gold",
  );
  assert.equal(b.e.mode, "open");

  const c = duel("A", 2);
  const hp = c.h.hp;
  start(c.e, [{ kind: "gold", hold: 0.3, heavy: true, long: true }]);
  run(c.G, 2, () => (c.G.stats.hits ? null : idle));
  assert.equal(c.h.hp, hp - 2);
});

test("a shade can't be struck on guard; its smoke gathers near Kit and is caught only once its eyes are open", () => {
  const { G, e, h } = duel("N", 1.3);
  assert.ok(names(run(G, 0.3, (t) => ({ ...idle, act: t === 0 }))).includes("vanish"));
  assert.equal(e.hp, e.maxHp);
  const met = names(run(G, 3, () => (e.mode === "gather" ? null : idle)));
  assert.ok(met.includes("gather"));
  assert.ok(Math.abs(e.x - h.x) < 2.2 && Math.abs(e.x - h.x) > 1.2, "beside Kit, never on top");
  // too soon: there is nothing there yet
  const strike = () => {
    Object.assign(h, { face: Math.sign(e.x - h.x), atk: null });
    return run(G, 0.12, (t) => ({ ...idle, act: t === 0, x: 0 }));
  };
  strike();
  assert.equal(e.hp, e.maxHp);
  assert.equal(e.mode, "vanish");
  // with its eyes open: caught
  Object.assign(e, { mode: "gather", mt: DUEL.form, hasty: false, x: h.x + 1.3 });
  strike();
  assert.equal(e.mode, "open");
  assert.ok(e.hp < e.maxHp);
});

test("an oni shrugs blows off, and its club sticks only when the slam finds nobody", () => {
  const slam = { kind: "violet", hold: 0.1, slam: true };
  const a = duel("O", 1.6);
  run(a.G, 0.2, (t) => ({ ...idle, act: t === 0 }));
  assert.equal(a.e.maxHp - a.e.hp, 1, "a scratch");
  assert.equal(a.e.mode, "guard");

  start(a.e, [slam]);
  const seen = run(a.G, 2, () => {
    if (a.e.mode === "open") return null;
    const up = a.e.mode === "strike" || (a.e.mode === "flash" && a.e.mt > DUEL.flashViolet - 0.15);
    return { ...idle, jump: up && a.h.ground, jumpHeld: up };
  });
  assert.ok(seen.find((v) => v.type === "slam").stuck);
  assert.ok(a.e.stuck && a.e.mode === "open");
  assert.equal(a.G.stats.hits, 0);

  const b = duel("O", 1.6);
  start(b.e, [slam]);
  run(b.G, 1.5);
  assert.equal(b.G.stats.hits, 1);
  assert.ok(!b.e.stuck);
});

test("landing on an outstretched spear pins it", () => {
  const { G, e, h } = duel("T", 2);
  Object.assign(e, { mode: "rest", mt: 0 });
  Object.assign(h, { y: e.y + 1, vy: -6, ground: null });
  const seen = run(G, 0.3, () => (e.mode === "open" ? null : idle));
  assert.equal(seen.find((v) => v.type === "masterDown")?.kind, "lancer");
  assert.ok(h.vy > 0, "and Kit springs off it");
});

test("every kind of elite is met on the pages, with a sign before the first of each", () => {
  const met = {};
  for (const L of LEVELS) {
    // (the fighters of a duel ground stand in no map: the sign is read before it shuts)
    for (const r of L.rings || [])
      for (const [c] of r.waves.flat()) if ("MANO".includes(c)) (met[c] ||= []).push({ L, x: r.x0 + 4, r });
    L.map.forEach((row) =>
      [...row].forEach((c, x) => {
        if ("MANO".includes(c)) (met[c] ||= []).push({ L, x });
      }),
    );
  }
  for (const c of "MANO") {
    assert.ok(met[c]?.length, `${c} is on a page`);
    const { L, x } = met[c].filter((m) => m.L === met[c][0].L).sort((a, b) => a.x - b.x)[0];
    const near = L.map.some((row) => [...row].some((d, i) => /[1-9]/.test(d) && x - i > 4 && x - i < 14));
    assert.ok(near, `a sign before the ${c} on ${L.id}`);
  }
});

/** Kit walks up and strikes every so many seconds, without ever reading anything. Returns the names of what happened. */
const hammer = (G, secs, every = 0.17) => {
  let next = 0;
  return names(
    run(G, secs, (t) => {
      const act = t >= next;
      if (act) next += every;
      return { ...idle, act, x: G.foes[0].x - G.hero.x > 1.4 ? 1 : 0 };
    }),
  );
};

const toLock = ({ G, e }) => {
  for (let i = 0; i < 12 && e.mode !== "lock"; i++) hammer(G, 0.1, 0.1);
};

test("a second quick blow locks blades: a parry wins it, a slip leaves it, and hammering on costs a heart", () => {
  for (const char of "bf") {
    const lost = duel(char, 1.3);
    const seen = hammer(lost.G, 1);
    assert.ok(seen.includes("bladeLock"), `${char} locks`);
    assert.equal(lost.G.stats.hits, 1);
    assert.ok(!lost.e.dead);

    const won = duel(char, 1.3);
    toLock(won);
    assert.equal(won.e.mode, "lock");
    const at = won.h.x;
    run(won.G, 0.1, () => ({ ...idle, x: -1, act: true }));
    assert.ok(Math.abs(won.h.x - at) < 0.1, "Kit's feet are held");
    run(won.G, 0.15, (t) => ({ ...idle, parry: t === 0 }));
    assert.ok(won.e.dead || won.e.mode === "open", "thrown back");
    assert.equal(won.G.stats.hits, 0);

    const left = duel(char, 1.3);
    toLock(left);
    run(left.G, 0.6, (t) => ({ ...idle, x: 1, dodge: t === 0 }));
    assert.equal(left.G.stats.hits, 0, "slipped out of it");
  }
});

test("a footman taken by surprise is on guard before the second blow", () => {
  const { G, e } = duel("b", 1.3);
  Object.assign(e, { mode: "idle" });
  toLock({ G, e });
  assert.ok(!e.dead);
  assert.equal(e.mode, "lock");
});

test("throwers spring back from a blow and answer it; a slip still finds them", () => {
  for (const char of "sn") {
    const { G, e, h } = duel(char, 1.3);
    delete e.mode;
    e.cd = 9;
    const x = e.x,
      full = e.hp;
    const seen = hammer(G, 1, 9);
    assert.equal(e.hp, full);
    assert.ok(e.x - x > 1.5, `${char} sprang back ${(e.x - x).toFixed(1)}`);
    assert.ok(seen.includes(char === "s" ? "spit" : "rollerThrow"), "and it has answered");
    // it can't do that again at once: the next blow is caught, and its own is raised (see throwers192)
    Object.assign(h, { x: e.x - 1.3, face: 1, inv: 9, atk: null });
    Object.assign(e, { openTill: 0, butt: 0 });
    hammer(G, 0.2, 9);
    assert.ok(e.butt > 0);
  }
  const { G, e } = duel("s", 1.6),
    full = e.hp;
  delete e.mode;
  run(G, 0.3, (t) => ({ ...idle, x: 1, dodge: t === 0 }));
  assert.ok(e.hp < full, "the slip went through it");
});

test("a shinobi leaves a log to be struck and leaps from Kit's other side, and only a parry stops the leap", () => {
  const { G, e, h } = duel("j", 1.3),
    full = e.hp;
  delete e.mode;
  const seen = hammer(G, 0.12, 9);
  assert.ok(seen.includes("log"));
  assert.ok(e.x < h.x, "behind Kit");
  assert.equal(e.hp, full);
  assert.ok(names(run(G, 0.6)).includes("shinobiLeap"));
  assert.ok(G.stats.hits === 1 || e.leaping);
});

test("nobody springs back off a ledge", () => {
  const p = page(40, 16);
  p.ground(0, 22, 4).at(4, 4, "P").at(20, 4, "s");
  const G = createGame({ id: "t", name: "t", chapter: 1, arts: [], theme: "pond", map: p.rows() });
  const e = G.foes[0],
    full = e.hp;
  Object.assign(G.hero, { x: e.x - 1.3, y: e.y, face: 1 });
  hammer(G, 0.6, 9);
  assert.ok(e.x < 21.8 && !e.dead);
  assert.equal(e.hp, full, "it ducked instead");
});
