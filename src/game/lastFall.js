// How Kit's last heart goes. What took it finishes what it began, and each does that in its own way: a blade passes
// through and is put away before Kit comes apart, a spear lifts Kit off its feet, ink closes over it, a crow carries it
// off. It is always the blow that decides, not whose it was: a monk's staff sends Kit flying, the wave it stamps out of
// the ground throws Kit up, and nobody finishes what they can't reach. Whoever strikes says how (`blow` in what is handed
// to hurtHero). Here is who does what and when (`G.fall`); the picture of it is in render/lastFalls.js.
import { C } from "./hero.js";
import { boxOf, cellAt, isSolid } from "./world.js";

const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k) => k * k * (3 - 2 * k);
/** How far along `t` is from a to b, 0 to 1. */
const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

export const FALLS = {
  closes: 0.5, // the ink takes this long to close over it, at the end of `len`
  skip: 0.75, // a press after this long and the rest is left out...
  hurry: 0.32, // ...but for so much of it
  stand: 0.7, // Kit gets this long to come down on its feet before the end begins
};

/**
 * Each end. `len`: how long it takes; `at`: when something in it happens that is seen and heard; `stands`: Kit comes down on
 * its feet first and waits for it there; `reach`: it needs whoever did it this close, on the same ground (or it is `else`);
 * `tumbles`: Kit is thrown as the blow threw it and falls as it falls, so `land` and `still` come when they come.
 */
export const ENDS = {
  // the page itself
  drown: { len: 2.45, at: { gulp: 0.55, gulp2: 1.15, under: 1.6 } },
  lost: { len: 0.95, at: {} },
  thorns: { len: 1.75, stands: true, at: { prick: 0.02, tear: 0.75 } },
  ice: { len: 1.95, stands: true, at: { freeze: 0.05, crack: 0.8, shatter: 1.12 } },
  // the Hush's fighters
  cut: { len: 2.5, stands: true, reach: 4.5, else: "sliced", at: { ready: 0.02, slash: 0.4, click: 1.12, part: 1.2 } },
  shreds: {
    len: 2.3,
    stands: true,
    reach: 4.5,
    else: "sliced",
    at: { slash: 0.24, slash2: 0.38, slash3: 0.52, part: 0.95 },
  },
  batted: { len: 1.75, stands: true, reach: 4, else: "knocked", at: { ready: 0.02, bat: 0.38, star: 1.12 } },
  speared: { len: 2.35, stands: true, reach: 6, else: "knocked", at: { ready: 0.02, pierce: 0.36, flick: 1.3 } },
  arrows: { len: 1.65, stands: true, at: { hit: 0.02, drop: 0.55 } }, // (one, and as many more as really come)
  pinned: { len: 1.9, at: { hit: 0.02, sag: 0.95 } }, // (there was a wall behind Kit)
  flat: { len: 2.1, stands: true, reach: 4, else: "knocked", at: { ready: 0.02, crush: 0.46, peel: 1.05 } },
  snowball: { len: 2.05, at: { roll: 0.02, stop: 1.15 } },
  unfold: { len: 2.55, stands: true, at: { beat: 0.16, beat2: 0.5, beat3: 0.84 } },
  bound: { len: 1.95, stands: true, reach: 9, else: "knocked", at: { cast: 0.05, wrap: 0.26, yank: 0.5, drop: 0.85 } },
  carried: { len: 2.1, stands: true, at: { grab: 0.34, away: 0.55 } },
  melt: { len: 1.75, stands: true, at: { soak: 0.02, run: 0.35 } },
  // what came from farther off, or was no weapon at all
  sliced: { len: 1.7, stands: true, at: { slash: 0.02, part: 0.42 } },
  tossed: { len: 2.6, tumbles: true, at: { up: 0.02 } },
  tripped: { len: 2.6, tumbles: true, at: { sweep: 0.02 } },
  knocked: { len: 2.6, tumbles: true, at: { hit: 0.02 } },
  // the great ones
  eaten: { len: 2.3, stands: true, at: { snap: 0.26, toss: 0.92, gulp: 1.32 } },
  taken: { len: 2.1, stands: true, at: { grab: 0.34, away: 0.55 } },
  swept: { len: 1.7, at: { sweep: 0.02 } },
  blown: { len: 1.75, at: { blow: 0.02 } },
  struck: { len: 2.1, stands: true, at: { fade: 0.05, stroke: 0.7, stroke2: 0.98 } },
  blotted: { len: 1.75, stands: true, at: { drip: 0.02, blot: 0.3 } },
};

/** What the weapon of each does: [a plain blow with it, one with all its weight or a run behind it]. */
const WEAPONS = {
  footman: ["knocked", "batted"], // (wood)
  shield: ["knocked", "batted"],
  blade: ["cut"],
  master: ["cut"],
  still: ["cut"],
  shade: ["shreds"],
  shinobi: ["shreds"],
  lancer: ["speared"],
  oni: ["batted"],
  archer: ["knocked"], // (at arm's length it strikes with its bow)
  archerV: ["knocked"],
  roller: ["tossed"],
  crow: ["carried"],
  icicle: ["ice"],
  // the wardens, by what they carry
  sword: ["cut"],
  twin: ["cut"],
  general: ["cut"],
  chain: ["cut"], // (the sickle)
  monk: ["knocked", "batted"],
  drummer: ["knocked", "batted"],
};
/** Blows that do the same whoever deals them. */
const BY_BLOW = {
  low: "tripped", // round at the height of an ankle
  wave: "tossed", // along the ground, from where something heavy came down
  burst: "tossed", // out of the snow under Kit's feet
  smash: "flat", // down on Kit's head
  hook: "bound", // the weight on its chain
  // the Guardians'
  body: "knocked",
  water: "swept",
  claws: "taken",
  line: "sliced",
  wing: "sliced",
  // what has no hand
  word: "blotted",
  storm: "blown",
  surge: "swept",
  "hush swat": "struck",
  "hush letters": "struck",
  "hush rain": "melt",
  "hush cry": "blown",
};
/** How a fighter's blow (moves.js) has to be named for that. */
const nameOf = (m) => (typeof m !== "object" ? m : m.slam ? "smash" : m.low ? "low" : null);
const weighty = (m) => m === "charge" || !!(m && (m.dash || m.heavy || m.leap || m.up || m.spin));
/** How steep a blade came: 0 level, up to upright; below 0 from the ground up. */
const steepness = (m) => (m?.up ? -0.8 : m?.leap ? 1.1 : m?.spin || m?.through || m === "charge" ? 0.08 : 0.42);

/** What flew at Kit, by what it was made of. */
function shotEnd(s) {
  if (s.arrow || s.feather || s.bird || s.star) return "arrows";
  if (s.roll || s.ball || s.pellet) return "snowball";
  if (s.shard) return "ice";
  if (s.slam) return "tossed"; // (a wave in the ground)
  if (s.stone) return "knocked";
  if (s.beat) return "unfold";
  if (s.crescent) return "sliced";
  if (s.letter) return "struck";
  return "melt";
}
const sharp = (s) => shotEnd(s) === "arrows";

/**
 * How the last heart goes: { way, by, kind, blow... }. `by`: a fighter, or the Guardian, if it is there to finish it; `far`:
 * it only looks on; `a`: how steep a blade came; `vx, vy`: how what flew was flying; `force`: how hard Kit is thrown.
 */
export function endOf(G, from, { pit = false } = {}) {
  const name = typeof from?.by === "string" ? from.by : null,
    flew = from && from.r !== undefined && from.vx !== undefined,
    e = flew ? from.src || from.by : from?.by && !name ? from.by : from,
    foe = G.foes.includes(e) && !e.dead ? e : null,
    kind = from?.kind === "gold" ? "gold" : "violet",
    m = from?.blow;
  if (pit) return { way: BY_BLOW[name] || "drown", by: null, kind };
  if (flew) {
    const d = Math.hypot(from.vx, from.vy) || 1;
    // (whoever has let something fly is wherever it stands and only looks on; but a drummer drums to the end)
    return { way: shotEnd(from), by: foe, kind, far: !from.beat, a: 0.42, vx: from.vx / d, vy: from.vy / d, force: from.stone ? 1 : 0.8, what: from.feather || from.bird ? "quill" : from.star ? "star" : from.stone ? "stone" : null }; // prettier-ignore
  }
  const blow = name || nameOf(m),
    a = from?.a ?? steepness(m),
    force = blow === "burst" || blow === "body" || weighty(m) ? 1 : 0.6;
  if (name) return { way: BY_BLOW[name] || "struck", by: null, kind, a, force, black: name === "hush rain" };
  if (foe) {
    const W = WEAPONS[foe.kind === "warden" ? foe.style : foe.kind] || ["knocked"],
      way = BY_BLOW[blow] || W[weighty(m) ? W.length - 1 : 0];
    return { way: m?.bash ? "batted" : way, by: foe, kind, a, force };
  }
  const b = G.boss;
  if (b && !b.dead) {
    const own = b.id === "heron" ? "eaten" : "taken", // (the bill, the claws)
      way = BY_BLOW[blow] || own;
    // (a foot coming down is not held back to come down again)
    return { way, by: way === own ? b : null, kind, a, force, now: way === "flat" };
  }
  return { way: BY_BLOW[blow] || "thorns", by: null, kind, a, force };
}

/** Is there air to stand in at (x, y), and ground under it? */
const roomAt = (G, x, y) =>
  isSolid(G.L, Math.floor(x), Math.floor(y - 0.5), G.extraSolid) &&
  !isSolid(G.L, Math.floor(x), Math.floor(y + 0.1), G.extraSolid) &&
  !isSolid(G.L, Math.floor(x), Math.floor(y + 1.1), G.extraSolid);
/** Nothing in the way between two places at the same height. */
function wayFree(G, x0, x1, y) {
  for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x += 0.5) if (!roomAt(G, x, y)) return false;
  return roomAt(G, Math.max(x0, x1), y);
}

/** Kit's last heart is gone: how it ends is settled here. */
export function beginFall(G, from, opt) {
  const h = G.hero,
    f = endOf(G, from, opt);
  const src = f.vx === undefined ? f.by || from : null;
  Object.assign(f, {
    t: 0,
    wait: 0,
    on: false, // (it has begun)
    done: new Set(),
    // the way the blow went
    dir: Math.abs(f.vx || 0) > 0.3 ? Math.sign(f.vx) : src?.x !== undefined && Math.abs(src.x - h.x) > 0.05 ? Math.sign(h.x - src.x) : -h.face, // prettier-ignore
    face: h.face,
    x: h.x,
    y: h.y,
    surface: null,
  });
  G.fall = f;
  if (f.way === "arrows") f.wall = wallBehind(G, f);
  becomes(f, f.wall ? "pinned" : f.way);
  if (f.way === "drown") goUnder(G, f);
  if (f.way === "drown" || f.way === "lost") h.sunk = true;
  if (!ENDS[f.way].stands || f.now) begins(G, f);
  else {
    // (staggered, not thrown: it is to be on its feet for this)
    h.vx *= 0.3;
    h.vy = Math.min(h.vy, 4);
  }
  return f;
}
/** This is how it goes, then. Each fall has moments of its own: some of them are only settled on the way. */
function becomes(f, way) {
  f.way = way;
  f.len = ENDS[way].len;
  f.at = { ...ENDS[way].at };
  if (!f.now || way !== "flat") return;
  Object.assign(f.at, { crush: 0.03, peel: 0.65 });
  f.len -= 0.4;
}

const PIN = 5; // how far an arrow carries Kit to pin it to something
/** What there is to be pinned to: { x, face } of a wall the arrow would have flown into, or null. */
function wallBehind(G, f) {
  const h = G.hero;
  if (Math.abs(f.vy) > 0.6) return null;
  for (let d = 0.5; d < PIN; d += 0.25) {
    const x = Math.floor(h.x + f.dir * d),
      y = Math.floor(h.y + 0.5);
    if (x < 0 || x >= G.L.w) return null; // (the end of the page is only air)
    if ("w^".includes(cellAt(G.L, x, Math.floor(h.y)))) return null;
    if (isSolid(G.L, x, y, G.extraSolid)) {
      if (!isSolid(G.L, x, y + 1, G.extraSolid)) return null; // (a step is no wall)
      return { x: (f.dir > 0 ? x : x + 1) - f.dir * 0.3 };
    }
  }
  return null;
}

/** Can whoever struck be at Kit's side to finish it? Not over a drop, and not through a wall. */
function reaches(G, f, far) {
  const h = G.hero,
    e = f.by;
  if (!e || f.far) return false;
  return Math.abs(e.x - h.x) < far && Math.abs(e.y - h.y) < 1.3;
}

/** One more has found Kit while it still stood there. Returns whether it did. */
export function joins(G, s) {
  const f = G.fall,
    h = G.hero;
  if (f?.way !== "arrows" || !f.on || !sharp(s) || f.at.hit3 || f.t >= f.at.drop) return false;
  if (Math.hypot(s.x - h.x, s.y - h.y - h.h / 2) > s.r + 0.38) return false;
  f.at[f.at.hit2 ? "hit3" : "hit2"] = f.t;
  f.at.drop = f.t + 0.42;
  f.len = f.at.drop + 1.1;
  return true;
}

/** Whoever is to finish it lets go of what it was doing. (Not before its own step is over: it may have struck in that.) */
export function takesOver(G) {
  const f = G.fall,
    b = G.boss;
  if (!f.by || f.took) return;
  f.took = true;
  if (f.by !== b) return stopFor(f.by);
  b.endMove();
  Object.assign(b, { mode: "feast", mt: 0, feast: { x: b.x, y: b.y, head: { ...b.head } } });
}

function begins(G, f) {
  const h = G.hero,
    E = ENDS[f.way];
  if (E.reach && !f.now && !reaches(G, f, E.reach)) {
    f.far = true; // (it did what it did from there, and that has to do)
    becomes(f, E.else);
    f.force = 0.35;
  }
  f.on = true;
  if (ENDS[f.way].tumbles) thrown(f, h);
  if (f.now) h.vy = -20;
  f.x = h.x;
  f.y = h.y;
  if (f.by && f.by !== G.boss) Object.assign(f, { ex: f.by.x, ey: f.by.y });
  G.emit("lastFall", { way: f.way, at: "begin", x: h.x, y: h.y, dir: f.dir, kind: f.kind });
}

/** Kit goes the way the blow sent it, as hard as that was. From here on it is a body like any other. */
function thrown(f, h) {
  const k = f.force;
  h.ground = null;
  if (f.way === "tossed") Object.assign(h, { vx: f.dir * 3.4 * k, vy: 13 + 7 * k });
  else if (f.way === "tripped") Object.assign(h, { vx: f.dir * 2.6, vy: 9.5 });
  else Object.assign(h, { vx: f.dir * (3 + 10 * k), vy: 6 + 5 * k });
}

/** It has come down (at `speed`): the first time it bounces, and then it lies there. */
export function lands(G, speed) {
  const f = G.fall,
    h = G.hero;
  if (!f?.on || !ENDS[f.way].tumbles || f.landed) return;
  f.landed = f.t;
  f.at.land = f.t;
  f.at.still = f.t + 0.7;
  f.len = f.t + 1.55;
  h.vy = Math.min(7, speed * 0.32);
  h.vx *= 0.55;
  h.ground = null;
}
/** ...or into a wall, and off it again. */
export function meets(G, speed) {
  const f = G.fall;
  if (!f?.on || !ENDS[f.way].tumbles || f.landed || f.at.wall || speed < 3) return;
  f.at.wall = f.t;
}

function stopFor(e) {
  Object.assign(e, { str: null, glint: null, then: null, wind: 0, butt: 0, crouch: 0, leaping: false, skids: 0, stun: 0, stagger: 0, hopFor: 0, star: null, spring: null, lit: 0, aim: null, says: null, fury: false }); // prettier-ignore
  e.vx = 0;
  e.kata = "stand";
  if (e.kind !== "crow" && e.kind !== "icicle") e.mode = "kata";
  e.mt = 0;
}

/** Where the ink's surface is over Kit; without any ink it has only fallen off the page. */
function goUnder(G, f) {
  const h = G.hero,
    cx = Math.floor(h.x);
  let cy = Math.floor(h.y + 0.35);
  if (cellAt(G.L, cx, cy) !== "w") {
    // (its middle may be over the bank: the ink it dipped into is beside it)
    const side = [0, -1, 1].find((d) => [0, -1, 1].some((q) => cellAt(G.L, cx + d, cy + q) === "w"));
    if (side === undefined) {
      becomes(f, "lost");
      return;
    }
    if (side) h.x = cx + side + 0.5;
    cy += [0, -1, 1].find((q) => cellAt(G.L, cx + side, cy + q) === "w");
  }
  const x = Math.floor(h.x);
  while (cellAt(G.L, x, cy + 1) === "w") cy++;
  f.surface = cy + 1 - 0.12;
}

/** The body has come down in ink after all. */
export function sinks(G) {
  const f = G.fall,
    h = G.hero;
  h.sunk = true;
  if (!f || f.way === "drown") return;
  if (f.on && f.t > 0.8) return void (f.len = Math.min(f.len, f.t + 0.75)); // (it has had its end: this is only where it lies)
  // (the time Kit has been down already counts for a press, and a press already made still stands)
  const left = f.hurried ? f.len - f.t : 0;
  Object.assign(f, { wait: f.wait + f.t, t: 0, on: false, by: null, now: false, done: new Set() });
  becomes(f, "drown");
  goUnder(G, f);
  if (left > 0) f.len = left;
  begins(G, f);
}

/** One step of it. Returns whether the ink has closed. `press`: a button has gone down. */
export function stepFall(G, dt, press) {
  const f = G.fall,
    h = G.hero;
  if (!f.on) {
    f.wait += dt;
    if (h.ground || f.wait > FALLS.stand) begins(G, f);
    return false;
  }
  f.t += dt;
  if (press && !f.hurried && f.wait + f.t > FALLS.skip) {
    f.hurried = true;
    f.len = Math.min(f.len, f.t + FALLS.hurry);
  }
  const at = f.at;
  for (const k in at)
    if (f.t >= at[k] && !f.done.has(k)) {
      f.done.add(k);
      G.emit("lastFall", { way: f.way, at: k, x: h.x, y: h.y, dir: f.dir, kind: f.kind });
    }
  return f.t >= f.len;
}

/** How far the ink has closed, 0 to 1. */
export const closing = (f) => (f && f.on ? span(f.t, f.len - (f.hurried ? FALLS.hurry : FALLS.closes), f.len) : 0);

/** What of Kit's body the end itself moves. Returns false where it simply falls as any body does. */
export function carries(G, dt) {
  const f = G.fall,
    h = G.hero,
    t = f.t,
    at = f.at,
    b = f.by;
  if (!f.on) return false;
  switch (f.way) {
    case "drown": {
      // up once, up again lower, and down
      const up = t < at.under ? 0.36 * Math.abs(Math.sin(t * 5.1)) * (1 - 0.5 * span(t, 0, at.under)) : 0;
      h.y = f.surface - 0.82 + up - 1.5 * ease(span(t, Math.min(at.under - 0.12, f.len - FALLS.hurry), f.len));
      h.x += Math.sin(t * 2.3) * 0.12 * dt;
      return true;
    }
    case "lost":
      return true;
    case "batted":
      if (t < at.bat) return false;
      // (it leaves the page over the back: see the picture)
      h.x = f.x + f.dir * 7.5 * (1 - (1 - span(t, at.bat, at.star)) ** 1.6);
      h.y = f.y + 4.6 * Math.sin(span(t, at.bat, at.star) * Math.PI * 0.55);
      h.ground = null;
      return true;
    case "blown": {
      const k = span(t, 0, f.len);
      h.x += f.dir * lerp(9, 15, k) * dt;
      h.y += (3.4 + Math.sin(t * 9) * 4.5) * dt;
      h.ground = null;
      return true;
    }
    case "speared":
      if (t < at.pierce || t >= at.flick) {
        if (t >= at.flick && !f.off) {
          f.off = true;
          h.vx = f.dir * 5.5;
          h.vy = 7;
        }
        return false;
      }
      {
        // on the point of the spear, and up with it
        const a = spearAngle(f);
        h.x = b.x + b.face * (0.3 + 2.25 * Math.cos(a));
        h.y = b.y + 0.62 + 2.25 * Math.sin(a);
        h.vx = h.vy = 0;
        h.ground = null;
      }
      return true;
    case "bound": {
      if (t < at.yank) return false;
      const to = b.x + b.face * 1.15,
        k = span(t, at.yank, at.drop);
      f.from ??= h.x;
      h.x = lerp(f.from, to, k * k);
      h.y = lerp(f.y, b.y, k) + Math.sin(k * Math.PI) * 0.55;
      return true;
    }
    case "pinned": {
      // along with the arrow, as fast as that flies, and there it hangs
      const way = f.wall.x - f.x,
        k = span(t, 0, Math.max(0.05, Math.abs(way) / 20));
      h.x = f.x + way * k;
      h.y = f.y + 0.16 * k - 0.1 * ease(span(t, at.sag, at.sag + 0.3));
      h.vx = h.vy = 0;
      h.ground = null;
      if (k === 1) at.pin ??= t;
      return true;
    }
    case "snowball":
      h.vx = f.dir * 6.5 * (1 - span(t, 0.7, at.stop));
      return false;
    case "swept":
      h.vx = f.dir * 12.5 * (1 - 0.75 * span(t, 0.35, f.len));
      return false;
    case "carried":
      if (t < at.grab) return false;
      h.x = b.x;
      h.y = b.y - 0.78;
      h.ground = null;
      return true;
    case "taken":
      if (t < at.grab) return false;
      h.x = b.x + b.face * 0.12;
      h.y = b.y - 1.15;
      h.ground = null;
      return true;
    case "eaten": {
      if (t < at.snap) return false;
      h.ground = null;
      if (t < at.toss) {
        h.x = b.head.x + b.face * 1.05;
        h.y = b.head.y - 0.62;
        f.tossed = { x: h.x, y: h.y };
        return true;
      }
      // up out of the bill, over, and in
      const k = span(t, at.toss, at.gulp);
      h.x = lerp(f.tossed.x, b.head.x + b.face * 0.35, k);
      h.y = lerp(f.tossed.y, b.head.y - 0.1, k) + Math.sin(k * Math.PI) * 1.2;
      return true;
    }
  }
  return false;
}

/** The spear goes in level and is lifted: its angle from level ground. */
export function spearAngle(f) {
  const at = f.at;
  return lerp(0.02, 0.86, ease(span(f.t, at.pierce + 0.12, at.pierce + 0.5))) - 0.9 * ease(span(f.t, at.flick - 0.1, at.flick + 0.05)); // prettier-ignore
}

/** Kit staggers on its feet until it is met: for these it doesn't slide. */
const HELD = new Set(["cut", "sliced", "shreds", "speared", "arrows", "flat", "unfold", "bound", "melt", "ice", "thorns", "struck", "blotted"]); // prettier-ignore
export const held = (f) => HELD.has(f.way) && f.on && !f.off;

/** What whoever took the heart does while it lasts. */
export function finishes(G, e, dt) {
  const f = G.fall,
    h = G.hero,
    t = f.t,
    at = f.at;
  e.mt += dt;
  e.t += dt;
  e.box = boxOf(e);
  if (e.kind === "icicle") return;
  if (e.kind === "crow") return crowTakes(G, e, f, dt);
  if (e.kind === "shinobi" || e.ground === false) settles(G, e, dt);
  const kata = (k) => {
    if (e.kata === k) return;
    e.kata = k;
    e.mt = 0;
  };
  if (!f.on) return;
  if (f.far) return void kata(t > 0.9 ? "sheathe" : "stand");
  const side = e.face; // (it looks at Kit)
  const go = (x, k) => (e.x = lerp(f.ex, x, ease(k)));
  /** A step up to Kit, to stand `d` in front of it, if the ground goes that far. */
  const steps = (d, by) => {
    f.to ??= wayFree(G, e.x, h.x - f.dir * d, e.y) ? h.x - f.dir * d : e.x;
    if (Math.abs(f.to - f.ex) > 0.15) go(f.to, span(t, 0, by));
  };
  switch (f.way) {
    case "cut": {
      e.face = f.dir;
      steps(2.1, 0.26);
      if (t < at.slash) return void kata("draw");
      // through, and out behind Kit with its back to it
      if (f.past === undefined) {
        const x = h.x + f.dir * 2;
        f.past = Math.abs(e.y - h.y) < 1 && wayFree(G, e.x, x, e.y) ? x : e.x;
        f.was = e.x;
      }
      e.x = lerp(f.was, f.past, 1 - (1 - span(t, at.slash, at.slash + 0.1)) ** 2);
      return void kata(t < at.click - 0.4 ? "through" : t < at.click ? "sheathing" : "sheathe");
    }
    case "shreds": {
      // three times past it, from one side to the other
      const n = (t >= at.slash) + (t >= at.slash2) + (t >= at.slash3);
      if (!n) return void kata("draw");
      f.sides ??= [1, -1, 1].map((s) => {
        const x = h.x + s * f.dir * 1.9;
        return Math.abs(e.y - h.y) < 1 && wayFree(G, h.x, x, e.y) ? x : e.x;
      });
      const start = [at.slash, at.slash2, at.slash3][n - 1],
        from = n > 1 ? f.sides[n - 2] : f.ex,
        to = f.sides[n - 1];
      e.x = lerp(from, to, 1 - (1 - span(t, start, start + 0.08)) ** 2);
      if (to !== from) e.face = Math.sign(to - from);
      return void kata(t < at.part - 0.2 ? `through${n > 1 ? n : ""}` : "sheathe");
    }
    case "batted":
      e.face = f.dir;
      steps(1.5, 0.3);
      return void kata(t < at.bat ? "wind" : t < at.bat + 0.45 ? "through" : "look");
    case "flat":
      e.face = f.dir;
      steps(1.75, 0.3);
      return void kata(t < at.crush ? "raise" : t < at.peel ? "slammed" : "stand");
    case "speared":
      e.face = f.dir;
      f.to ??= wayFree(G, e.x, h.x - f.dir * 2.55, e.y) ? h.x - f.dir * 2.55 : e.x;
      go(f.to, span(t, at.pierce - 0.1, at.pierce));
      e.lift = spearAngle(f);
      return void kata(t < at.pierce - 0.06 ? "wind" : t < at.flick + 0.3 ? "lift" : "stand");
    case "unfold": {
      e.face = side;
      const n = ["beat", "beat2", "beat3"].filter((k) => t >= at[k]).length;
      e.mode = "drum";
      if (n !== f.beats) {
        f.beats = n;
        e.beatT = G.t;
      }
      return;
    }
    case "bound": {
      e.face = f.dir;
      const far = Math.abs(h.x - e.x);
      if (t < at.cast) return;
      if (t < at.yank) {
        e.mode = "cast";
        e.back = false;
        e.out = Math.max(0, far - 0.6) * span(t, at.cast, at.wrap);
        return;
      }
      e.mode = t < at.drop ? "cast" : "kata";
      e.back = true;
      e.out = Math.max(0, far - 0.6);
      return void kata("look");
    }
    case "tripped":
    case "knocked":
      // (that was all it took: it comes out of its own blow and looks)
      return void kata(t < 0.4 ? "through" : t < 1.1 ? "look" : "sheathe");
    default:
      return void kata("stand");
  }
}

function settles(G, e, dt) {
  const y = Math.floor(e.y - 0.02);
  if (isSolid(G.L, Math.floor(e.x), y, G.extraSolid)) {
    e.y = y + 1;
    e.vy = 0;
    e.ground = true;
    return;
  }
  e.vy = Math.max(-C.fallMax, (e.vy || 0) - C.G * dt);
  e.y += e.vy * dt;
}

/** A crow comes round, has it by the scruff, and is off with it. */
function crowTakes(G, e, f, dt) {
  const h = G.hero,
    at = f.at;
  e.mode = "stalk";
  if (!f.on || f.way !== "carried") {
    e.vx = e.vy = 0;
    e.y += (h.y + 2.6 - e.y) * Math.min(1, 3 * dt);
    return;
  }
  const k = span(f.t, 0, at.grab);
  if (k < 1) {
    e.face = Math.sign(h.x - f.ex) || f.dir;
    e.x = lerp(f.ex, h.x, ease(k));
    e.y = lerp(f.ey, h.y + 0.78, ease(k)) + Math.sin(k * Math.PI) * 0.9;
    return;
  }
  // (it is heavier than it looked)
  const u = f.t - at.grab;
  e.face = f.dir;
  e.vx = f.dir * Math.min(4.6, u * 4.6);
  e.vy = Math.min(7, u * 6.5) + Math.sin(u * 15) * 1.5;
  e.x += e.vx * dt;
  e.y += e.vy * dt;
}

/** A Guardian has Kit. */
export function feasts(G, b, dt) {
  const f = G.fall,
    h = G.hero,
    t = f.t,
    s = b.feast,
    at = f.at,
    floor = G.def.arena.floor;
  b.t += dt;
  b.mt += dt;
  b.hidden = false;
  b.glint = null;
  b.sunk = Math.max(0, (b.sunk || 0) - dt * 5);
  b.hop = Math.max(0, b.hop - dt * 6);
  b.night = Math.max(0, (b.night || 0) - dt * 3);
  if (b.white) b.white = Math.max(0, b.white - dt * 3);
  if (b.id === "heron") {
    b.y += (floor - b.y) * Math.min(1, 8 * dt);
    if (!f.on) b.face = h.x < b.x ? -1 : 1;
    // (room for its neck)
    const want = h.x - b.face * 4.2;
    if (f.t < at.snap) b.x += (want - b.x) * Math.min(1, 5 * dt);
    const rest = { x: b.x + b.face * 1.85, y: b.y + 6.85 };
    const grab = { x: h.x - b.face * 1.05, y: h.y + 0.62 };
    if (!f.on || t < at.snap) {
      const k = f.on ? span(t, 0.02, at.snap) ** 2 : 0;
      s.head.x += (rest.x - s.head.x) * Math.min(1, 9 * dt);
      s.head.y += (rest.y + 0.5 - s.head.y) * Math.min(1, 9 * dt);
      b.head = { x: lerp(s.head.x, grab.x, k), y: lerp(s.head.y, grab.y, k) };
      s.down = { ...b.head };
      s.aim = -0.5 * k;
      s.open = k;
      return;
    }
    if (t < at.toss) {
      // up with it, and a shake
      const k = ease(span(t, at.snap + 0.1, at.toss - 0.12));
      b.head = {
        x: lerp(s.down.x, rest.x, k) + Math.sin(t * 34) * 0.12 * k * (1 - k) * 4,
        y: lerp(s.down.y, rest.y + 0.4, k),
      };
      s.aim = lerp(-0.5, 0.55, k);
      s.open = 0.16;
      return;
    }
    const k = span(t, at.toss, at.gulp),
      gulp = Math.sin(span(t, at.gulp, at.gulp + 0.42) * Math.PI);
    b.head = { x: rest.x, y: rest.y + 0.4 - 0.35 * Math.sin(k * Math.PI) - 0.8 * gulp };
    s.aim = lerp(0.55, 1.15, k) * (1 - span(t, at.gulp + 0.1, at.gulp + 0.5));
    s.open = t < at.gulp ? 0.85 : 0;
    return;
  }
  // the Owl: down on Kit, and away with it
  b.landed = false;
  b.flying = true;
  const k = f.on ? span(t, 0, at.grab) : 0;
  if (k < 1) {
    if (f.on) {
      f.bx ??= b.x;
      f.by0 ??= b.y;
      b.x = lerp(f.bx, h.x, ease(k));
      b.y = lerp(f.by0, h.y + 1.15, ease(k)) + Math.sin(k * Math.PI) * 1.6;
    }
    b.face = h.x < b.x ? -1 : 1;
    return;
  }
  const u = t - at.grab;
  b.face = f.dir;
  b.x += f.dir * Math.min(7, u * 6) * dt;
  b.y += (Math.min(11, u * 10) + Math.sin(u * 16) * 1.2) * dt;
}
