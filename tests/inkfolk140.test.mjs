// 14.0: the inkfolk, enemies that stand and fight like Kit does. They guard, they parry whoever hacks at them, and
// they stun; so the one thing that must hold is that reading them wins and hammering the button doesn't.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { DUEL, flashOf } from "../src/game/duelist.js";
import { C, stunHero } from "../src/game/hero.js";
import { page } from "../src/levels/build.js";
import { createCoach } from "../src/coach.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false, form: null };

/** Rolls the game's dice from a seed while `fn` runs, so a check gives the same answer on every run. */
function seeded(seed, fn) {
  const real = Math.random;
  let a = seed;
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  try {
    return fn();
  } finally {
    Math.random = real;
  }
}

/** A flat page with the given fighters on it, Kit a few steps away. */
function arena(foes, chapter = 1) {
  const p = page(80, 20);
  p.ground(0, 80, 4).at(4, 4, "P");
  [...foes].forEach((c, i) => p.at(40 + i * 5, 4, c));
  const G = createGame({ id: "t", name: "t", chapter, forms: ["fox"], theme: "pond", map: p.rows() });
  G.hero.x = 30;
  G.canSee = (x) => Math.abs(x - G.hero.x) < 11;
  return G;
}
/** Runs the game for `sec`, noting events and calling `each(G)` for the input of every step. */
function run(G, sec, each = () => idle) {
  const events = [];
  for (let t = 0; t < sec; t += STEP) {
    const stop = each(G);
    if (!stop) break;
    G.step(STEP, stop);
    for (const e of G.events) events.push({ ...e, at: G.t });
    G.events.length = 0;
  }
  return events;
}

/** A whole fight. "mash" walks up and strikes; "read" parries or jumps what is shown with chance `skill`. */
function fight(foes, chapter, style, skill = 0) {
  const G = arena(foes, chapter),
    h = G.hero,
    seen = new Set();
  let step = 0;
  run(G, 60, () => {
    const live = G.foes.filter((e) => !e.dead);
    if (G.state !== "play" || !live.length) return null;
    const e = live.sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
    const dx = e.x - h.x,
      far = Math.abs(dx),
      s = Math.sign(dx) || 1,
      inp = { ...idle };
    step++;
    if (style === "mash") {
      if (far > 1.4) inp.x = s;
      inp.act = step % 20 === 0;
      return inp;
    }
    const threat = live.find((q) => q.mode === "flash" || q.mode === "strike");
    if (e.mode === "open" || (e.mode === "rest" && e.kind !== "master")) {
      if (far > 1.5 || h.face !== s) inp.x = s;
      inp.act = far < 1.8 && step % 16 === 0;
    } else if (!threat) inp.x = far > 3.2 ? s : far < 1.8 ? -s : 0;
    const m = threat?.str?.[threat.n];
    if (m && !m.knife) {
      const long = flashOf(threat, m),
        away = Math.abs(threat.x - h.x),
        left = threat.mode === "flash" ? long - threat.mt : 0;
      const lead = m.dash ? -Math.max(0, away - 2.6) / DUEL.dash : 0.05;
      const key = `${threat.id}|${threat.n}|${Math.round((G.t - threat.mt - (threat.mode === "strike" ? long : 0)) * 10)}`;
      const now = left < lead || (m.dash && threat.mode === "strike" && away <= 3);
      if (now && (threat.mode === "flash" || m.dash) && !(m.dash && away > 3) && !seen.has(key)) {
        seen.add(key);
        if (Math.random() < skill) inp[m.kind === "gold" ? "parry" : "jump"] = true;
      }
      if (m.kind === "violet") inp.jumpHeld = true;
    }
    for (const q of G.shots)
      if (q.owner === "foe" && !seen.has(q) && Math.hypot(q.x - h.x, q.y - h.y - 0.55) < 2) {
        seen.add(q);
        if (Math.random() < skill) inp.parry = true;
      }
    return inp;
  });
  return G.foes.every((e) => e.dead);
}
const wins = (n, ...a) => seeded(140, () => Array.from({ length: n }, () => fight(...a)).filter(Boolean).length);

test("reading the inkfolk wins, hammering the button doesn't", () => {
  for (const [foes, chapter] of [
    ["B", 1],
    ["T", 1],
    ["BT", 2],
    ["M", 1],
    ["M", 2],
  ]) {
    const mash = wins(20, foes, chapter, "mash"),
      read = wins(20, foes, chapter, "read", 0.85);
    assert.ok(mash <= 8, `${foes}: hammering wins ${mash} of 20`);
    assert.ok(read >= 16, `${foes}: reading wins ${read} of 20`);
  }
});

test("every strike flashes first, for the same time each time", () => {
  for (const foes of ["b", "f", "B", "T", "M"])
    for (const chapter of [1, 2])
      seeded(7, () => {
        const G = arena(foes, chapter),
          e = G.foes[0];
        let flash = 0,
          strikes = 0,
          was = "";
        run(G, 40, () => {
          // (a Kit who only stands there is knocked away: it is put back in front of the fighter)
          G.hero.hp = 5;
          if (Math.abs(G.hero.x - e.x) > 5) G.hero.x = e.x - 3;
          if (e.mode === "flash") flash = e.mt;
          if (e.mode === "strike" && was !== "strike") {
            strikes++;
            const want = flashOf(e, e.str[e.n]);
            assert.equal(was, "flash", "a strike came without its flash");
            assert.ok(Math.abs(flash - want) < 0.03, `flashed ${flash.toFixed(2)} s, not ${want}`);
          }
          was = e.mode;
          return idle;
        });
        assert.ok(strikes >= 4, `only ${strikes} strikes`);
      });
});

test("a raised guard blocks the first blow and parries the second, which stuns Kit briefly", () => {
  const G = arena("B"),
    e = G.foes[0],
    h = G.hero;
  h.x = e.x - 1.5;
  h.face = 1;
  const hp = e.hp;
  let i = 0;
  const seen = run(G, 1, () => {
    Object.assign(e, i < 60 ? { mode: "guard", mt: 0, cd: 2, face: -1 } : {});
    h.x = i < 60 ? e.x - 1.5 : h.x;
    return { ...idle, act: i++ % 30 === 0 && i < 60 };
  }).map((v) => v.type);
  assert.ok(seen.includes("clash"), "the first blow should glance off");
  assert.ok(seen.includes("foeParry") && seen.includes("stunned"), "the second should be parried");
  assert.ok(seen.indexOf("clash") < seen.indexOf("foeParry"));
  assert.equal(e.hp, hp, "neither blow should hurt it");
});

test("reeling, Kit can't move or strike, but it is short and a parry pressed at its end counts", () => {
  const G = arena("B");
  G.foes.length = 0;
  const h = G.hero;
  run(G, 0.2);
  stunHero(G, { x: h.x + 1 });
  assert.ok(C.stun <= 0.5, "a stun must stay short");
  let asked = false,
    acted = false;
  const kinds = run(G, 0.8, () => {
    if (h.stunT > 0) assert.ok(!h.atk && !h.parry);
    else if (h.parry) acted = true;
    const press = !asked && h.stunT > 0 && h.stunT < 0.05;
    asked ||= press;
    return { ...idle, act: h.stunT > 0.25, parry: press };
  }).map((v) => v.type);
  assert.ok(!kinds.includes("slash"), "nothing swings while reeling");
  assert.ok(asked && acted, "the late parry should come out");
});

test("only one of a pair attacks at a time", () => {
  seeded(3, () => {
    const G = arena("BT", 2);
    G.foes[1].x = G.foes[0].x + 2;
    G.hero.x = 36;
    run(G, 30, () => {
      G.hero.hp = 5;
      const busy = G.foes.filter((e) => ["hold", "flash", "strike"].includes(e.mode));
      assert.ok(busy.length < 2, "both attack at once");
      return idle;
    });
  });
});

test("a warden parries whoever keeps hacking at its guard", () => {
  const G = arena("W"),
    e = G.foes[0],
    h = G.hero;
  let i = 0;
  const seen = run(G, 0.6, () => {
    Object.assign(e, { mode: "stalk", mt: 0, cd: 2, face: -1 });
    h.x = e.x - 1.6;
    h.face = 1;
    return { ...idle, act: i++ % 36 === 0 };
  }).map((v) => v.type);
  assert.ok(seen.includes("stunned"), seen.join(" "));
});

test("parried twice, the player is told how to get past a guard", () => {
  const tell = createCoach([], () => true);
  assert.equal(tell({ type: "stunned" }), null);
  assert.match(tell({ type: "stunned" }), /guard/);
  assert.equal(tell({ type: "stunned" }), null);
});

test("the classes go from weak to strong", () => {
  // a footman falls to anyone who swings first; a shield bearer costs a masher hearts; a master can't be mashed at all
  assert.equal(wins(20, "b", 1, "mash"), 20);
  const by = (foes) => wins(20, foes, 2, "mash");
  assert.ok(by("f") < 14 && by("M") === 0, `shield ${by("f")}, master ${by("M")}`);
});

test("a shield stops every blow from the front, a slip behind it finds its back", () => {
  const G = arena("f"),
    e = G.foes[0],
    h = G.hero;
  Object.assign(e, { mode: "guard", face: -1 });
  h.x = e.x - 1.4;
  h.face = 1;
  let i = 0;
  const seen = run(G, 0.8, () => {
    Object.assign(e, { mode: "guard", mt: 0, cd: 2, face: -1 });
    return { ...idle, act: i++ % 30 === 0 };
  }).map((v) => v.type);
  assert.equal(e.hp, e.maxHp);
  assert.ok(seen.includes("clash") && !seen.includes("stunned"), "it blocks, it doesn't parry");
  h.x = e.x + 1.3;
  h.face = -1;
  run(G, 0.2, () => ({ ...idle, act: i++ % 12 === 0 }));
  assert.ok(e.hp < e.maxHp, "its back is open");
});

test("a master parries every blow from every side, and only three parries in a row break it", () => {
  const G = arena("M"),
    e = G.foes[0],
    h = G.hero;
  for (const side of [-1, 1]) {
    Object.assign(e, { mode: "guard", mt: 0, cd: 2, face: -1, str: null });
    Object.assign(h, { x: e.x + side * 1.4, face: -side, stunT: 0, atk: null, inv: 0 });
    let i = 0;
    const seen = run(G, 0.2, () => ({ ...idle, act: i++ === 0 })).map((v) => v.type);
    assert.ok(seen.includes("foeParry"), `struck from ${side > 0 ? "behind" : "the front"}`);
    assert.equal(e.hp, e.maxHp);
  }
  // now its strikes, each met by the fan
  Object.assign(e, { mode: "guard", mt: 0, cd: 0, str: null });
  Object.assign(h, { x: e.x - 2, stunT: 0, inv: 0 });
  const seen = run(G, 8, () => {
    if (e.mode === "open") return null;
    if (e.mode === "strike" && e.mt < STEP * 1.5 && !h.parry) h.parry = { t: 0, win: 0.3 };
    return idle;
  }).filter((v) => v.type === "poise");
  assert.deepEqual(
    seen.map((v) => v.n),
    [1, 2, 3],
  );
  assert.equal(e.mode, "open");
  assert.equal(G.stats.hits, 0);
});

test("a heart lost in the middle gives a master its balance back", () => {
  seeded(5, () => {
    const G = arena("M"),
      e = G.foes[0],
      h = G.hero;
    e.poise = 2;
    e.poiseT = G.t;
    run(G, 8, () => (G.stats.hits ? null : idle));
    run(G, 0.4); // (past the freeze of the blow)
    assert.equal(G.stats.hits, 1);
    assert.ok(h.hp < h.maxHp);
    assert.equal(e.poise, 0);
  });
});
