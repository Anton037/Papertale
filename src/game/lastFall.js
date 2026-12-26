// How Kit's last heart goes. What took it finishes what it began, and each does that in its own way: a blade passes
// through and is put away before Kit comes apart, a spear lifts Kit off its feet, ink closes over it, a crow carries it
// off. Here is who does what and when (`G.fall`); the picture of it is in render/lastFalls.js.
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
 * its feet first and waits for it there; `near`: it needs whoever did it at arm's length, on the same ground (or it is `else`).
 */
export const ENDS = {
  // the page itself
  drown: { len: 2.45, at: { gulp: 0.55, gulp2: 1.15, under: 1.6 } },
  lost: { len: 0.95, at: {} },
  thorns: { len: 1.75, stands: true, at: { prick: 0.02, tear: 0.75 } },
  ice: { len: 1.95, stands: true, at: { freeze: 0.05, crack: 0.8, shatter: 1.12 } },
  // the Hush's fighters
  cut: { len: 2.5, stands: true, at: { ready: 0.02, slash: 0.4, click: 1.12, part: 1.2 } },
  shreds: { len: 2.3, stands: true, at: { slash: 0.24, slash2: 0.38, slash3: 0.52, part: 0.95 } },
  batted: { len: 1.75, stands: true, at: { ready: 0.02, bat: 0.38, star: 1.12 } },
  speared: { len: 2.35, stands: true, near: 6, else: "batted", at: { ready: 0.02, pierce: 0.36, flick: 1.3 } },
  arrows: { len: 2.05, stands: true, at: { hit: 0.02, hit2: 0.3, hit3: 0.66, drop: 0.95 } },
  flat: { len: 2.1, stands: true, at: { ready: 0.02, crush: 0.46, peel: 1.05 } },
  snowball: { len: 2.05, at: { roll: 0.02, stop: 1.15 } },
  unfold: { len: 2.55, stands: true, at: { beat: 0.16, beat2: 0.5, beat3: 0.84 } },
  bound: { len: 1.95, stands: true, near: 9, else: "batted", at: { cast: 0.05, wrap: 0.26, yank: 0.5, drop: 0.85 } },
  carried: { len: 2.1, stands: true, at: { grab: 0.34, away: 0.55 } },
  melt: { len: 1.75, stands: true, at: { soak: 0.02, run: 0.35 } },
  // the great ones
  eaten: { len: 2.3, stands: true, at: { snap: 0.26, toss: 0.92, gulp: 1.32 } },
  taken: { len: 2.1, stands: true, at: { grab: 0.34, away: 0.55 } },
  swept: { len: 1.7, at: { sweep: 0.02 } },
  blown: { len: 1.75, at: { blow: 0.02 } },
  struck: { len: 2.1, stands: true, at: { fade: 0.05, stroke: 0.7, stroke2: 0.98 } },
  blotted: { len: 1.75, stands: true, at: { drip: 0.02, blot: 0.3 } },
};

const BY_KIND = {
  footman: "batted",
  shield: "batted",
  blade: "cut",
  master: "cut",
  still: "cut",
  shade: "shreds",
  shinobi: "shreds",
  lancer: "speared",
  oni: "flat",
  archer: "batted", // (at arm's length it strikes with its bow)
  archerV: "batted",
  roller: "snowball",
  crow: "carried",
  icicle: "ice",
};
const BY_STYLE = {
  sword: "cut",
  twin: "cut",
  general: "cut",
  monk: "flat",
  archer: "batted",
  drummer: "unfold",
  chain: "bound",
};
/** What a Guardian was doing when it struck. */
const BY_MOVE = {
  heron: {
    sweep: "swept",
    tide: "swept",
    stamp: "flat",
    dive: "swept",
    volley: "melt",
    rain: "melt",
    hunt: "melt",
    script: "melt",
  },
  owl: { foot: "batted", gale: "blown", volley: "melt" },
};
const BY_NAME = { word: "blotted", storm: "blown", surge: "swept", avalanche: "snowball", tide: "drown" };

/** What flew at Kit, by what it was made of. */
function shotEnd(s) {
  if (s.arrow || s.feather || s.bird) return "arrows";
  if (s.roll || s.ball || s.pellet) return "snowball";
  if (s.shard) return "ice";
  if (s.stone || s.slam) return "flat";
  if (s.beat) return "unfold";
  if (s.crescent) return "cut";
  return "melt";
}

/** Who or what took the last heart: { way, by (a fighter, or the Guardian, if it is there to finish it), kind }. */
export function endOf(G, from, { pit = false } = {}) {
  const name = typeof from?.by === "string" ? from.by : null,
    flew = from && from.r !== undefined && from.vx !== undefined,
    e = flew ? from.src : from?.by && !name ? from.by : from,
    foe = G.foes.includes(e) && !e.dead ? e : null,
    kind = from?.kind === "gold" ? "gold" : "violet";
  if (pit) return { way: BY_NAME[name] || "drown", by: null, kind };
  if (name) return { way: BY_NAME[name] || "struck", by: null, kind };
  if (flew) {
    const way = from.letter ? "struck" : shotEnd(from);
    // (a fighter that has thrown something is wherever it stands: it only looks on)
    return { way, by: foe, kind, bird: !!(from.feather || from.bird), far: true };
  }
  if (foe) return { way: foe.kind === "warden" ? BY_STYLE[foe.style] || "cut" : BY_KIND[foe.kind] || "batted", by: foe, kind }; // prettier-ignore
  const b = G.boss;
  if (b && !b.dead) {
    const way = BY_MOVE[b.id]?.[b.mode] || (b.id === "heron" ? "eaten" : "taken");
    return { way, by: way === "eaten" || way === "taken" ? b : null, kind };
  }
  return { way: "thorns", by: null, kind };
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
  const e = f.by && f.by !== G.boss ? f.by : null,
    E = ENDS[f.way];
  if (E.near && !(e && !f.far && Math.abs(e.x - h.x) < E.near && Math.abs(e.y - h.y) < 1.5)) f.way = E.else;
  const src = f.by || from;
  Object.assign(f, {
    t: 0,
    wait: 0,
    on: !ENDS[f.way].stands, // (it has begun)
    len: ENDS[f.way].len,
    done: new Set(),
    // the way the blow went
    dir: src && src.x !== undefined && Math.abs(src.x - h.x) > 0.05 ? Math.sign(h.x - src.x) : -h.face,
    face: h.face,
    x: h.x,
    y: h.y,
    surface: null,
  });
  G.fall = f;
  if (f.way === "drown") goUnder(G, f, from?.by === "tide" ? G.tide?.y : null);
  if (f.way === "drown" || f.way === "lost") h.sunk = true;
  if (f.on) begins(G, f);
  else {
    // (staggered, not thrown: it is to be on its feet for this)
    h.vx *= 0.3;
    h.vy = Math.min(h.vy, 4);
  }
  return f;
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
  const h = G.hero;
  f.on = true;
  f.x = h.x;
  f.y = h.y;
  if (f.by && f.by !== G.boss) Object.assign(f, { ex: f.by.x, ey: f.by.y });
  G.emit("lastFall", { way: f.way, at: "begin", x: h.x, y: h.y, dir: f.dir, kind: f.kind });
}

function stopFor(e) {
  Object.assign(e, { str: null, glint: null, then: null, wind: 0, butt: 0, crouch: 0, leaping: false, skids: 0, stun: 0, stagger: 0, hopFor: 0, star: null, spring: null, lit: 0, aim: null, says: null, fury: false }); // prettier-ignore
  e.vx = 0;
  e.kata = "stand";
  if (e.kind !== "crow" && e.kind !== "icicle") e.mode = "kata";
  e.mt = 0;
}

/** Where the ink's surface is over Kit; without any ink it has only fallen off the page. */
function goUnder(G, f, tide) {
  const h = G.hero,
    cx = Math.floor(h.x);
  let cy = Math.floor(h.y + 0.35);
  if (tide !== null && tide !== undefined) return void (f.surface = tide);
  if (cellAt(G.L, cx, cy) !== "w") {
    // (its middle may be over the bank: the ink it dipped into is beside it)
    const side = [0, -1, 1].find((d) => [0, -1, 1].some((q) => cellAt(G.L, cx + d, cy + q) === "w"));
    if (side === undefined) {
      f.way = "lost";
      f.len = ENDS.lost.len;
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
  Object.assign(f, { way: "drown", t: 0, len: ENDS.drown.len, on: false, by: null, done: new Set() });
  goUnder(G, f, null);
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
  const at = ENDS[f.way].at;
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
    at = ENDS[f.way].at,
    b = f.by;
  if (!f.on) return false;
  switch (f.way) {
    case "drown": {
      // up once, up again lower, and down
      const up = t < at.under ? 0.36 * Math.abs(Math.sin(t * 5.1)) * (1 - 0.5 * span(t, 0, at.under)) : 0;
      h.y = f.surface - 0.82 + up - 1.5 * ease(span(t, at.under - 0.12, f.len));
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
  const at = ENDS.speared.at;
  return lerp(0.02, 0.86, ease(span(f.t, at.pierce + 0.12, at.pierce + 0.5))) - 0.9 * ease(span(f.t, at.flick - 0.1, at.flick + 0.05)); // prettier-ignore
}

/** Kit staggers on its feet until it is met: for these it doesn't slide. */
const HELD = new Set(["cut", "shreds", "speared", "arrows", "flat", "unfold", "bound", "melt", "ice", "thorns", "struck", "blotted"]); // prettier-ignore
export const held = (f) => HELD.has(f.way) && f.on && !f.off;

/** What whoever took the heart does while it lasts. */
export function finishes(G, e, dt) {
  const f = G.fall,
    h = G.hero,
    t = f.t,
    at = ENDS[f.way].at;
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
    at = ENDS.carried.at;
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
    at = ENDS[f.way].at,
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
