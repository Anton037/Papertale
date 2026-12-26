// A skilled bot fights each boss many times through the real game logic: it parries gold just in time (with a
// little human error), slips or jumps violet, jumps the Heron's wave, finds a dry spot in the rain, and strikes
// when it's safe, and throws the Counter-fold as soon as three perfect parries in a row charge it. Reports wins, fight times and hits taken, so the bosses stay hard but fair.
// Usage: node tools/bossbot.mjs [heron|owl] [fights] [skill 0..1]
import { createGame, STEP } from "../src/game/game.js";
import { heroCentre } from "../src/game/hero.js";
import { CHAPTER1 } from "../src/levels/ch1.js";
import { CHAPTER2 } from "../src/levels/ch2.js";
import { greed } from "../src/game/greed.js";
import { LATE } from "../src/game/lateActs.js";

import { pathToFileURL } from "node:url";

const base = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false };

export function brain(G, mem) {
  const SKILL = mem.skill;
  const h = G.hero,
    b = G.boss,
    hc = heroCentre(h);
  const inp = { ...base };
  if (!b || b.state !== "fight") {
    inp.x = h.x < G.def.arena.x0 + 6 ? 1 : 0;
    return inp;
  }
  const miss = () => Math.random() > SKILL;
  // the last stand: hands still but for the gold flashes, and one answer to each
  if (G.duel) {
    if (!G.duel.flash) mem.answer = null;
    else {
      mem.answer ??= miss() ? 9 : 0.2 + Math.random() * 0.1;
      inp.parry = G.duel.lit > mem.answer;
      if (inp.parry) mem.answer = 9;
    }
    return inp;
  }
  // ---- gold: parry when it's about to arrive
  let parry = false,
    dodge = false,
    jump = false;
  for (const s of G.shots) {
    if (s.owner !== "foe" || s.hold) continue;
    const dx = s.x - hc.x,
      dy = s.y - hc.y,
      d = Math.hypot(dx, dy);
    const sp = Math.hypot(s.vx, s.vy) * (s.speedMul ? s.speedMul(G, s) : 1) || 1;
    const closing = -(dx * s.vx + dy * s.vy) / (d || 1);
    if (closing <= 0) continue;
    const tti = (d - 0.6) / sp;
    if (s.kind === "gold" && tti < 0.07 && d < 1.45 && !mem.parried.has(s)) {
      mem.parried.add(s);
      if (!miss()) parry = true;
    }
    if (s.kind === "violet" && tti < 0.16 && d < 3 && !mem.missed.has(s)) {
      // (a slip can come too late as well as a parry)
      if (!mem.seen.has(s) && miss()) {
        mem.missed.add(s);
        continue;
      }
      mem.seen.add(s);
      if (Math.abs(s.vy) > Math.abs(s.vx))
        dodge = true; // falling from above: slip sideways out
      else if (s.y < hc.y + 0.3 && !miss()) jump = true;
      else dodge = true;
    }
  }
  // the heron's jab
  if (b.id === "heron" && b.mode === "jab" && b.jabWind && b.mt > b.jabWind && !mem.jab) {
    if (Math.hypot(b.head.x - hc.x, b.head.y - hc.y) < 2.6) {
      mem.jab = true;
      if (!miss()) parry = true;
    }
  }
  if (b.mode === "jab" && b.mt < b.jabWind) mem.jab = false;
  // the charge and the rake: gold, met with the fan as they arrive
  const charge = b.mode === "rush" && b.rushP ? b.head : b.mode === "rake" && b.glideP ? { x: b.x, y: b.y + 1 } : null;
  if (charge && !mem.jab && Math.hypot(charge.x - hc.x, charge.y - hc.y) < 2.6) {
    mem.jab = true;
    if (!miss()) parry = true;
  }
  if (!charge && b.mode !== "jab") mem.jab = false;
  // up out of the ink: meet the beak as it comes
  if (b.mode === "sink" && b.sinkP?.up && b.hidden && !mem.up) {
    mem.up = true;
    if (Math.abs(b.x - h.x) < 1.9 && !miss()) parry = true;
  }
  if (b.mode !== "sink" || !b.sinkP?.up) mem.up = false;
  // out of the whiteout
  const pass = b.mode === "white" && b.pass;
  if (pass && pass.t > pass.wait && Math.abs(b.x - h.x) < 3 && mem.pass !== pass) {
    mem.pass = pass;
    if (!miss()) parry = true;
  }
  // the great acts: the beak out of the dark, the swoops of the storm
  const E = b.eclipse,
    W = b.tempest;
  const great =
    E?.kind === "stab" && E.k > 0.3
      ? "dark" + E.n
      : W?.kind === "swoop" && W.t > W.at && Math.abs(b.x - h.x) < 3.2
        ? "storm" + W.n
        : null;
  if (great && mem.great !== great && !miss()) parry = true;
  mem.great = great;
  // the late acts. The stab out of the leap, the wing cuts and the gold stroke are parried as they arrive
  const L = b.leap,
    S = b.script,
    F = b.bout?.str && b.bout;
  const blow =
    L?.up && L.t > LATE.cross.air * LATE.cross.stab && L.t < LATE.cross.air * LATE.cross.stab + 0.1
      ? "leap" + L.n
      : S?.gold?.k >= 1
        ? "gold"
        : F && F.kind === "g" && F.t > F.wind - 0.03 && Math.abs(b.x - h.x) < 3.4
          ? "wing" + F.n
          : null;
  if (blow && mem.blow !== blow && !miss()) parry = true;
  mem.blow = blow;
  // waves to either side, and the wings coming down: up over them
  const low =
    b.surges.some((s) => (h.x - s.x) * s.dir > -0.5 && (h.x - s.x) * s.dir < 0.9 + LATE.surge.speed * 0.12) ||
    (F && F.kind === "v" && F.t > F.wind - 0.12 && Math.abs(b.x - h.x) < 3) ||
    S?.lines.some((l) => l.kind === "l" && !l.cut && b.mt - LATE.script.dip > l.at - 0.12);
  if (low && h.ground && !mem.low && !miss()) jump = true;
  mem.low = low;
  // the wave: jump the crest
  if (b.sweep && b.sweep.k < 1) {
    const dist = (h.x - b.x) * b.face - 1;
    const wind = 0.75 * (b.rage ? 0.68 : b.phase === 2 ? 0.8 : 1);
    const eta = wind + (dist / 16) * 0.75 - b.mt; // when the crest gets here
    if (eta < 0.17 && eta > -0.1 && h.ground && !mem.leap) {
      mem.leap = true;
      if (!miss()) jump = true;
    }
    if (eta < -0.15) mem.leap = false;
  } else mem.leap = false;
  // dives: slip through as it arrives
  if (b.mode === "dive" && b.id === "heron" && b.mt > 0.85 && Math.abs(b.x - h.x) < 3) dodge = true;

  // the rain: stand where no column falls
  let goal = null;
  if (b.mode === "rain" && b.cols) {
    const bad = (x) => b.cols.some((c) => Math.abs(c - x) < 0.9);
    if (bad(h.x)) {
      let best = null;
      for (let x = G.def.arena.x0 + 1; x < G.def.arena.x1 - 1; x += 0.25)
        if (!bad(x) && (best === null || Math.abs(x - h.x) < Math.abs(best - h.x))) best = x;
      goal = best;
    }
  }
  // the hunting drops: out from under the next one
  if (b.mode === "hunt" && b.hunt) {
    const d = b.hunt.find((d) => !d.done && Math.abs(d.x - h.x) < 1.1);
    if (d) goal = h.x + (d.x > h.x ? -2 : 2) * (h.x < G.def.arena.x0 + 2 ? -1 : 1);
  }
  // the ring of feathers: stand still and answer them as they come
  if (b.mode === "ring" && b.cage) {
    inp.parry = parry;
    inp.dodge = dodge || jump;
    return inp;
  }
  // the writing: out from under the next stroke that comes down, and no jumping about
  if (S) {
    const l = S.lines.find((l) => !l.cut);
    if (l?.kind === "f") goal = Math.abs(l.x - h.x) < 1.5 ? h.x + (h.x < l.x ? -2 : 2) : null;
    inp.x = goal === null ? 0 : Math.sign(goal - h.x);
    inp.parry = parry;
    inp.jump = inp.jumpHeld = jump;
    return inp;
  }
  // in the dark: from lantern to lantern, the one that has burnt longest last
  if (E) {
    const lamp = E.lamps.filter((l) => !l.lit).sort((p, q) => Math.abs(p.x - h.x) - Math.abs(q.x - h.x))[0];
    if (lamp && E.carry) {
      const d = lamp.x - h.x,
        up = lamp.y > h.y + 0.5;
      inp.x = goal !== null ? Math.sign(goal - h.x) : Math.abs(d) > 1 ? Math.sign(d) : 0;
      if (up && h.ground && Math.abs(d) < 2) jump = true;
      if (!up && Math.abs(d) < 1.5 && h.ground) {
        if (Math.sign(d) !== h.face) inp.x = Math.sign(d);
        inp.act = !mem.struck;
      }
      mem.struck = inp.act;
    }
    if (h.vy > 0) inp.jumpHeld = true;
    inp.parry = parry;
    inp.dodge = dodge;
    if (jump) inp.jump = inp.jumpHeld = true;
    return inp;
  }
  // above the clouds: Jump held, out from under it when it drops, and over it when it hangs there
  if (W && !W.drive) {
    inp.jumpHeld = true;
    inp.jump = !!h.ground;
    inp.parry = parry;
    const mid = (G.def.arena.x0 + G.def.arena.x1) / 2;
    if (W.dazed > 0) {
      const d = b.x - h.x;
      inp.x = Math.abs(d) > 0.6 ? Math.sign(d) : 0;
      if (Math.abs(d) < 1.2 && h.y > b.y + 2) inp.down = inp.act = true;
    } else if (W.kind === "drop") {
      if (W.t - W.at > -0.24) {
        mem.out ??= miss() ? 0 : h.x < mid ? 1 : -1;
        inp.x = mem.out;
      }
    } else {
      mem.out = null;
      inp.x = Math.abs(mid - h.x) > 5 ? Math.sign(mid - h.x) : 0;
    }
    return inp;
  }
  // the tide: up onto the nearest plank, and stay there
  if (b.mode === "tide") {
    const plank = G.platforms
      .filter((p) => p.y < G.def.arena.floor + 3.4)
      .reduce((a, p) => (!a || Math.abs((p.x0 + p.x1) / 2 - h.x) < Math.abs((a.x0 + a.x1) / 2 - h.x) ? p : a), null);
    const mid = (plank.x0 + plank.x1) / 2;
    inp.x = Math.abs(mid - h.x) > 0.8 ? Math.sign(mid - h.x) : 0;
    inp.jumpHeld = true;
    inp.jump = !!h.ground && h.y < plank.y - 0.5 && Math.abs(mid - h.x) < 2.5;
    inp.parry = parry;
    return inp;
  }
  // ---- otherwise: close in and strike
  const bb = b.hitBox();
  const near = h.x > bb.x0 - 2.5 && h.x < bb.x1 + 2.5 && bb.y0 < h.y + 5;
  if (goal !== null) inp.x = goal > h.x ? 1 : -1;
  else if (!near) {
    const tx = b.x - b.face * 0 + (h.x < b.x ? -1.6 : 1.6);
    inp.x = Math.abs(tx - h.x) > 0.4 ? Math.sign(tx - h.x) : 0;
  } else {
    // keep a step off its body (the heron stamps whoever loiters underneath), jump and strike high
    const off = h.x - b.x;
    const want = Math.sign(off || -1) * 2.4;
    inp.x = Math.abs(off - want) > 0.5 ? Math.sign(want - off) : 0;
    h.face = b.x > h.x ? 1 : -1;
    const high = bb.y0 > h.y + 1.2;
    if (high) {
      if (h.ground && Math.random() < 0.2) {
        inp.jump = true;
        inp.jumpHeld = true;
      } else if (!h.ground && h.vy < 4) {
        inp.jumpHeld = true;
        if (Math.random() < 0.35) inp.act = true;
      }
    } else if (Math.random() < 0.3) inp.act = true;
  }
  if (b.mode === "stamp" && Math.abs(h.x - b.x) < 2.3) {
    inp.x = h.x < b.x ? -1 : 1;
  }
  // (a skilled player knows what comes of a third blow at a Guardian that isn't open)
  const open = b.fold > 0 || b.landed || b.mode === "folded" || b.mode === "downed";
  if (!mem.passive && !open && greed(G) > 0.7) inp.act = false;
  // the owl's dive: get clear of where it will land once it commits
  if (b.id === "owl" && b.mode === "dive" && b.diveP && !b.landed) {
    const wind = 0.75 * (b.phase === 2 ? 0.82 : 1);
    if (b.mt > wind - 0.26 + 0.12 && Math.abs(b.diveP.tx - h.x) < 2.6) inp.x = h.x < b.diveP.tx ? -1 : 1;
  }
  // gale: dig in on ink legs to hold ground
  if (b.id === "owl" && b.mode === "gale" && b.mt > 0.5) inp.down = true;
  // a charged fan: throw the Counter-fold at once
  if (h.counter > 0 && !mem.passive) inp.act = true;
  if (parry) inp.parry = true;
  if (dodge) {
    inp.dodge = true;
    inp.x = h.x < b.x ? -1 : 1;
  }
  if (jump) {
    inp.jump = true;
    inp.jumpHeld = true;
  }
  return inp;
}

/**
 * Fight one boss `n` times with a bot of the given skill (0..1: how often it reacts in time).
 * `passive` makes a bot that only walks in and strikes, never parrying or dodging.
 */
export function fights(which, n, skill = 0.85, { passive = false, log = false, seed = 1 } = {}) {
  // the fights roll their own dice from a seed, so a check of the balance gives the same answer on every run (a
  // Math.random bot passed or failed the deploy's check by luck)
  const real = Math.random;
  let a = seed >>> 0 || 1;
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  try {
    return fightAll(which, n, skill, passive, log);
  } finally {
    Math.random = real;
  }
}
function fightAll(which, n, skill, passive, log) {
  const def = which === "heron" ? CHAPTER1.levels.at(-1) : CHAPTER2.levels.at(-1);
  let wins = 0;
  const why = {};
  const times = [],
    hitsL = [],
    parriesL = [],
    chainL = [];
  for (let f = 0; f < n; f++) {
    const G = createGame(def, { unlocks: { dash: which === "owl" } });
    const mem = { parried: new WeakSet(), seen: new WeakSet(), missed: new WeakSet(), jab: false, skill, passive };
    let hits = 0;
    for (let i = 0; i < 300 / STEP; i++) {
      const inp = brain(G, mem);
      if (passive) inp.parry = inp.dodge = false;
      G.step(STEP, inp);
      for (const e of G.events)
        if (e.type === "hurt") {
          hits++;
          const k = G.boss ? G.boss.mode + (G.shots.length ? "+shots" : "") : "none";
          why[k] = (why[k] || 0) + 1;
        }
      G.events.length = 0;
      if (G.state === "won" || G.state === "dead") break;
    }
    if (G.state === "won") {
      wins++;
      times.push(G.stats.time);
    }
    hitsL.push(hits);
    if (log) console.log(G.state, G.stats.time.toFixed(1), "boss hp", G.boss?.hp);
    parriesL.push(G.stats.parries);
    chainL.push(G.stats.best);
  }
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  return {
    which,
    wins,
    n,
    time: avg(times),
    fastest: times.length ? Math.min(...times) : 0,
    hits: avg(hitsL),
    parries: avg(parriesL),
    chain: avg(chainL),
    longestChain: Math.max(0, ...chainL),
    hurtBy: why,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [which = "heron", n = "20", skill = "0.85"] = process.argv.slice(2);
  const r = fights(which, Number(n), Number(skill), { log: !!process.env.V });
  console.log(JSON.stringify(r.hurtBy));
  console.log(
    `${which}: ${r.wins}/${r.n} wins (no deaths allowed), time ${r.time.toFixed(1)}s (fastest ${r.fastest.toFixed(1)}s), hits ${r.hits.toFixed(1)}, parries ${r.parries.toFixed(1)}, parry chain ${r.chain.toFixed(1)} (longest ${r.longestChain}), skill ${skill}`,
  );
}
