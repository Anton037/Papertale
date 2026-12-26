// What gives a page a rule of its own: the festival drum whose two paints hold by turns, steam vents that breathe, frost
// blooms that grow back, duel grounds that shut until it is settled, and ink that climbs a tower after Kit.
// (Map letters: p and d the drum's red and gold paint, z and Z breathing vents, k frost bloom. Duel grounds and the
// tide are written down with the page: see `ring` and `tide` in levels/build.js. The ground before every gate is one, too:
// see gate.js.)
import { isSolid } from "./world.js";
import { gateRing, gateWaves } from "./gate.js";

export const DRUM = { beat: 1.7, lap: 0.55, knock: 0.45 }; // each paint's turn, how long both hold, the warning before
export const VENT = { period: 3.8, blow: 2.3, hiss: 0.5 }; // Z breathes half a period after z
export const FROST = 2.6; // a broken bloom is whole again after this long
export const TIDE = { speed: 1.15, chase: 5, near: 4.5, far: 8, warn: 1, drop: 4.5, calm: 2 };
const RING = { open: 0.7, between: 0.9, tall: 7, gate: 7 }; // (gate: how near the gate Kit has to come)
const NEAR = 16; // what beats and breathes is only heard from this close

export function makeTrials(G, def) {
  const L = G.L;
  const spread = (chars) => {
    const xs = [];
    L.cells.forEach((c, k) => chars.includes(c) && xs.push(k % L.w));
    return xs.length ? { x0: Math.min(...xs), x1: Math.max(...xs) + 1 } : null;
  };
  G.drum = spread("pd") && { ...spread("pd"), turn: null, knocked: false };
  G.vents = spread("zZ") && { ...spread("zZ"), z: null, Z: null };
  G.frost = [];
  G.rings = (def.rings || []).map((r) => ({ ...r, state: "wait", wave: -1, t: 0 }));
  if (G.finish) G.rings.push(gateRing(L, G.finish));
  G.tide = def.tide ? { ...def.tide, y: null, t: 0, calm: 0, back: null, over: false } : null;
  breathe(G);
}

const heard = (G, s) => G.hero.x > s.x0 - NEAR && G.hero.x < s.x1 + NEAR;

/** The things that come and go with the page's own clock. */
function breathe(G) {
  const on = G.L.on;
  if (G.drum && !G.steady) {
    const D = DRUM,
      c = G.t % (D.beat * 2),
      turn = c < D.beat ? "p" : "d",
      since = c % D.beat,
      other = turn === "p" ? "d" : "p";
    on[turn] = true;
    on[other] = since < D.lap;
    const said = heard(G, G.drum);
    if (G.drum.turn !== turn) {
      if (G.drum.turn && said) G.emit("drumTurn", { turn, x: G.hero.x });
      G.drum.turn = turn;
      G.drum.knocked = false;
    }
    if (!G.drum.knocked && since > D.beat - D.knock) {
      G.drum.knocked = true;
      if (said) G.emit("drumSoon", { turn: other, x: G.hero.x });
    }
  }
  if (G.vents && !G.steady)
    for (const [k, ph] of [
      ["z", 0],
      ["Z", VENT.period / 2],
    ]) {
      const blows = (G.t + ph) % VENT.period < VENT.blow;
      on[k] = blows;
      if (G.vents[k] !== null && blows && !G.vents[k] && heard(G, G.vents)) G.emit("ventBlow", { k, x: G.hero.x });
      G.vents[k] = blows;
    }
}
/** How strongly a vent blows, 0 to 1, with a first hiss before it does (for the picture). */
export function ventForce(G, k) {
  const c = (G.t + (k === "Z" ? VENT.period / 2 : 0)) % VENT.period;
  if (c < VENT.blow) return Math.min(1, 0.4 + c * 3, (VENT.blow - c) * 3);
  return c > VENT.period - VENT.hiss ? 0.25 : 0;
}

export const beforeHero = breathe;

/** A try after a fall: an unsettled duel ground stands open again, the ink is back in its well. */
export function resetTrials(G) {
  for (const r of G.rings) if (r.state !== "won") Object.assign(r, { state: "wait", wave: -1, t: 0 });
  for (const r of G.rings) if (r.gate) r.waves = [];
  for (const f of G.frost) G.L.broken.delete(f.k);
  G.frost.length = 0;
  if (G.tide && !G.tide.over) Object.assign(G.tide, { y: null, t: 0, calm: 0, back: null });
}

/** Taken by the ink while the tide is up: back to the last lantern lit, and the ink waits a little below it. */
export function sunk(G) {
  const s = G.tide;
  if (!s || s.y === null || s.over) return;
  G.hero.safe = { ...s.back };
  s.y = Math.max(s.y0, s.back.y - TIDE.drop);
  s.calm = TIDE.calm;
}

function frost(G, dt) {
  const inside = (b, f) => b.x + b.w / 2 > f.x - 0.05 && b.x - b.w / 2 < f.x + 1.05 && b.y < f.y + 1 && b.y + b.h > f.y;
  for (const f of G.frost) f.t += dt;
  // (a bloom broken in one blow comes back in one piece, and never round Kit)
  if (!G.frost.some((f) => f.t > FROST) || G.frost.some((f) => f.t > FROST && inside(G.hero, f))) return;
  const back = G.frost.filter((f) => f.t > FROST);
  for (const f of back) G.L.broken.delete(f.k);
  G.frost = G.frost.filter((f) => f.t <= FROST);
  G.emit("bloom", { x: back[0].x + 0.5, y: back[0].y + 0.5 });
}

function rings(G, dt) {
  const h = G.hero;
  G.rings.forEach((r, i) => {
    if (r.state === "won") return;
    if (r.state === "wait") {
      // (the ground before the gate only shuts for whoever has left somebody behind, and close to the gate)
      if (r.gate && (!G.left || h.x < r.x1 - RING.gate)) return;
      if (h.x > r.x0 + 2.4 && (r.gate || h.x < r.x1 - 2.4) && h.y > r.y - 0.5 && h.y < r.y + RING.tall) {
        if (r.gate) gateWaves(G, r, i);
        Object.assign(r, { state: "on", wave: -1, t: 0 });
        G.emit("ringShut", { x: (r.x0 + r.x1) / 2, y: r.y, x0: r.x0, x1: r.x1, waves: r.waves.length, gate: r.gate });
      }
      return;
    }
    r.t += dt;
    const mine = G.foes.filter((e) => e.ring === i);
    if (mine.some((e) => !e.dead)) {
      r.t = 0;
      return;
    }
    if (r.wave >= r.waves.length - 1) {
      // (nothing of the gate's is settled for good before Kit is through: a fall on the way brings them back)
      r.state = r.gate ? "wait" : "won";
      if (!r.gate && h.hp < h.maxHp) {
        h.hp++;
        G.emit("mend", { x: h.x, y: h.y + h.h });
      }
      if (!r.gate) G.settled(mine);
      G.emit("ringWon", { x: (r.x0 + r.x1) / 2, y: r.y, x0: r.x0, x1: r.x1, gate: r.gate });
      return;
    }
    if (r.t < (r.wave < 0 ? RING.open : RING.between)) return;
    r.wave++;
    r.t = 0;
    for (const e of mine)
      if (e.wave === r.wave) {
        // out of the page on the far side of its place, if Kit stands on it
        if (Math.abs(e.x - h.x) < 3)
          e.x = Math.max(r.x0 + 2, Math.min(r.x1 - 2, h.x + (h.x < (r.x0 + r.x1) / 2 ? 5 : -5)));
        Object.assign(e, { dead: false, deadT: 0, cd: Math.max(e.cd, 0.5), home: { x: e.x, y: e.home.y } });
        G.emit("foeRise", { x: e.x, y: e.y, kind: e.kind });
      }
    if (r.waves.length > 1) G.emit("wave", { x: h.x, y: h.y, n: r.wave + 1, of: r.waves.length });
  });
}

/**
 * Whoever a duel ground has shut in stays in: arrows and Kit stop at its curtains, so nobody hops through one or flies
 * over it, to stand where no blow of Kit's can reach.
 */
export function keepIn(G) {
  G.rings.forEach((r, i) => {
    if (r.state !== "on") return;
    for (const e of G.foes) {
      if (e.dead || e.ring !== i) continue;
      const half = (e.w || 0.8) / 2,
        x = Math.max(r.x0 + 1 + half, Math.min(r.x1 - 1 - half, e.x));
      if (x === e.x) continue;
      if (e.x > x === e.vx > 0) e.vx = 0;
      e.x = x;
    }
  });
}

/**
 * The tide in the tower: it wakes once Kit is on the way up, climbs a little slower than Kit can, faster the further it
 * is left behind. Every lantern lit in the tower drives it back down and is where a fall into it leads back to.
 */
function tide(G, dt) {
  const s = G.tide,
    h = G.hero;
  if (!s || s.over) return;
  const inside = h.x > s.x0 && h.x < s.x1;
  if (s.y === null) {
    if (!inside || h.y < s.from || h.y > s.to) return;
    // (carrying on from a page mark further up, it comes from below that mark)
    const cp = G.checkpoint;
    s.back = cp.x > s.x0 && cp.x < s.x1 && cp.y > s.y0 ? { ...cp } : { ...s.start };
    s.y = Math.max(s.y0, s.back.y - TIDE.drop);
    s.t = s.calm = 0;
    G.emit("tideRise", { x: h.x, y: h.y });
  }
  s.t += dt;
  for (const l of G.lanterns)
    if (l.lit && l.y > s.back.y + 1 && l.x > s.x0 && l.x < s.x1) {
      s.back = { x: l.x, y: l.y };
      s.y = Math.min(s.y, Math.max(s.y0, l.y - TIDE.drop - 3));
      s.calm = TIDE.calm;
      G.emit("tideFalls", { x: l.x, y: l.y });
    }
  if (!inside || h.y > s.to) {
    if (h.y > s.to - 2 || h.x >= s.x1) {
      s.over = true;
      G.emit("tideOver", { x: h.x, y: h.y });
      return;
    }
  }
  if (s.calm > 0) s.calm -= dt;
  else if (s.t > TIDE.warn) {
    const k = Math.min(1, Math.max(0, (h.y - s.y - TIDE.near) / (TIDE.far - TIDE.near)));
    s.y = Math.min(s.to, s.y + (TIDE.speed + (TIDE.chase - TIDE.speed) * k) * dt);
  }
  for (const e of G.foes)
    if (!e.dead && e.x > s.x0 && e.x < s.x1 && e.y + e.h < s.y) Object.assign(e, { dead: true, deadT: G.t });
  if (h.y + 0.35 < s.y && inside && !isSolid(G.L, Math.floor(h.x), Math.floor(h.y + 0.5))) G.pit("tide");
}

export function updateTrials(G, dt) {
  if (G.frost.length) frost(G, dt);
  if (G.rings.length) rings(G, dt);
  tide(G, dt);
}
