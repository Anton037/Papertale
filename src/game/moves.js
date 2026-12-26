// Every blow the duelists know, and how their attacks are put together. No attack is learned by heart: whoever comes at
// Kit makes it up blow by blow, from the ones its class knows and from where Kit is standing just then. What never
// changes is the single blow. Each kind has a sign of its own (`tellOf`), the same whoever strikes it, which stands over
// the fighter from the moment the weapon goes up and lights in its colour the same moment before the blow lands.
// A new blow is an entry here (`cut`, `low`...), a line in KNOWS, and, if it asks for something new, a sign.

/** `hold` is how long a strike is held back before its flash. */
export const cut = (hold = 0) => ({ kind: "gold", hold });
export const low = { kind: "violet", hold: 0.1, low: true };
// a leap that comes down with the blade, a dash right past Kit, a thrust while stepping back, a ram with the board
export const LEAPCUT = { kind: "gold", hold: 0.12, leap: 0.24 };
export const PASS = { kind: "gold", hold: 0.15, dash: true, through: true };
export const BACKCUT = { kind: "gold", hold: 0, back: true };
export const BASH = { kind: "gold", hold: 0.2, dash: true, bash: true };
// a cut out of a whole turn of the body
export const SPIN = { kind: "gold", hold: 0.22, spin: true };
// up with the blade, and down again with all its weight
export const RISE = { kind: "gold", hold: 0.05, up: true };
export const UPCUT = { kind: "gold", hold: 0, up: true };
export const DASH = { kind: "gold", hold: 0.15, dash: true };
export const CHARGE = { kind: "gold", hold: 0.25, dash: true };
export const KNIFE = { kind: "gold", hold: 0.1, knife: true };
// a draw, held back for any length of time; now and then the sword clicks loose first and nothing follows
export const drawCut = (hold, feint = 0) => ({ kind: "gold", hold, feint, heavy: true, long: true });
export const IAI = { kind: "gold", hold: 0.45, dash: true, through: true }; // the draw as it goes past
export const CRESCENT = { kind: "gold", hold: 0.3, knife: true, crescent: true }; // ...and the draw that flies
export const slam = (hold) => ({ kind: "violet", hold, slam: true });
export const CRASH = { kind: "violet", hold: 0.3, slam: true, leap: 0.22 };
export const STONE = { kind: "gold", hold: 0.35, knife: true, stone: true };
export const MOW = { kind: "violet", hold: 0.25, low: true, wide: true }; // the club, once round along the ground

/**
 * What a blow is, for whoever has to answer it: "cut" (parry), "heavy" (parry, or lose two hearts), "dash" (parry as it
 * arrives), "leap" (parry as it comes down), "throw" (parry what flies), "low" (jump), "slam" (jump).
 */
export const tellOf = (m) =>
  m.slam ? "slam" : m.low ? "low" : m.knife ? "throw" : m.leap ? "leap" : m.dash ? "dash" : m.heavy ? "heavy" : "cut";

const rnd = (n) => Math.random() * n;
const some = (list) => list[Math.floor(rnd(list.length))];
/** One of [weight, thing]. */
function weighed(list) {
  let r = rnd(list.reduce((a, [w]) => a + w, 0));
  for (const [w, q] of list) if ((r -= w) < 0) return q;
  return list[0][1];
}
// how long a blow in the middle of an attack is held back: mostly not at all, and never so that it could be counted
// (now and then long enough for whoever parries out of habit to have parried already)
const beat = () => {
  const r = Math.random();
  return r < 0.38 ? 0 : r < 0.74 ? 0.08 + rnd(0.27) : 0.42 + rnd(0.35);
};
const first = () => (Math.random() < 0.55 ? 0.02 + rnd(0.16) : 0.32 + rnd(0.4));
const heldCut = (n) => cut(n ? beat() : first());
const draws = (n) => drawCut(n ? 0.2 + rnd(0.2) : 0.35 + rnd(0.9), !n && Math.random() < 0.3 ? 0.35 : 0);

/**
 * What each class knows. `blows`: from how many to how many it strings together, on the first pages and on the later
 * ones. `near`: what it does within its reach ([how often, the blow, only on the later pages]). `far`: how it comes
 * after Kit when that is too far for a blade, in the middle of an attack too.
 */
export const KNOWS = {
  footman: {
    blows: [1, 2],
    fierce: [1, 3],
    near: [
      [6, heldCut],
      [1.2, low, true],
      [1, LEAPCUT, true],
      [1, BACKCUT, true],
    ],
    far: [DASH],
  },
  shield: {
    blows: [1, 3],
    fierce: [2, 4],
    near: [
      [5, heldCut],
      [1.5, BASH],
      [1.4, low, true],
    ],
    far: [BASH],
  },
  lancer: {
    blows: [2, 3],
    fierce: [2, 4],
    near: [
      [5, heldCut],
      [1.6, low],
      [1.4, BACKCUT],
      [1, LEAPCUT, true],
    ],
    far: [DASH, LEAPCUT],
  },
  blade: {
    blows: [2, 4],
    fierce: [3, 5],
    near: [
      [6, heldCut],
      [1.3, low],
      [1, BACKCUT],
      [1, LEAPCUT],
      [1, SPIN, true],
    ],
    far: [DASH, LEAPCUT],
  },
  shade: {
    blows: [2, 4],
    fierce: [3, 5],
    near: [
      [5, heldCut],
      [1.4, low],
      [1.2, BACKCUT],
      [1.2, LEAPCUT],
    ],
    far: [DASH, LEAPCUT, KNIFE],
  },
  still: {
    blows: [1, 3],
    fierce: [2, 4],
    near: [
      [2, draws],
      [3, heldCut],
      [1.4, low],
      [1, IAI],
    ],
    far: [IAI, CRESCENT],
  },
  oni: {
    blows: [2, 4],
    fierce: [3, 5],
    near: [
      [4, (n) => cut(0.2 + (n ? beat() : rnd(0.2)))],
      [2, (n) => slam(n ? 0.2 : 0.3 + rnd(0.4))],
      [1.6, MOW],
      [1, CRASH, true],
    ],
    far: [CHARGE, CRASH, STONE],
  },
  master: {
    blows: [3, 5],
    fierce: [4, 6],
    near: [
      [6, heldCut],
      [1.4, low],
      [1.6, SPIN],
      [1.2, RISE],
      [1, LEAPCUT],
      [0.8, BACKCUT],
    ],
    far: [DASH, LEAPCUT, IAI],
  },
};

/** How many blows its next attack has. One with little ink left goes on for one more. */
export function lengthOf(e) {
  const K = KNOWS[e.kind],
    [a, b] = e.fierce ? K.fierce : K.blows;
  return a + Math.floor(rnd(b - a + 1)) + (e.fury ? 1 : 0);
}

/**
 * The next blow of an attack: the `n`th, after `prev`. `far`: how much farther away Kit is than the blade reaches.
 * `violet`: whether the page has spoken of violet yet.
 */
export function nextBlow(e, n, prev, far, violet = true) {
  const K = KNOWS[e.kind];
  let m;
  if (far > 1.2 && n) m = some(K.far.filter((q) => violet || q.kind !== "violet"));
  else if (prev?.up)
    return { ...LEAPCUT, hold: 0.05 }; // (whoever has gone up comes down again)
  else
    for (let tries = 0; tries < 6; tries++) {
      m = weighed(K.near.filter((q) => (!q[2] || e.fierce) && (violet || (q[1].kind !== "violet" && q[1] !== low))));
      if (typeof m === "function") m = m(n);
      if (!violet && m.kind === "violet") continue;
      // (never the same trick twice running, and nobody can jump twice on one beat)
      if (
        !prev || m.kind === "gold" ? !prev || tellOf(m) === "cut" || tellOf(m) !== tellOf(prev) : prev.kind === "gold"
      )
        break;
    }
  if (n && prev?.kind === "violet") m = { ...m, hold: Math.max(m.hold, 0.12) }; // (Kit is still coming down)
  return m;
}

/**
 * Whatever the blow and however long it was held back: the sign of a warden, an archer or a roller lights up this long
 * before it. (The duelists: flashOf in duelist.js.)
 */
export const FLARE = { gold: 0.32, violet: 0.44 };
// what a warden is in once its blow has begun
const UNDER_WAY = new Set(["charge", "lunge", "leap", "reaped", "sweep", "cast"]);
const sign = (tell, kind, lit) => ({ tell, kind, lit });
const drawnBack = (tell, kind, left) => sign(tell, kind, left <= FLARE[kind]);

/**
 * The sign to be drawn over a foe just now: which blow is coming (`tell`), its colour, and whether it is `lit`, which it
 * is for the last moment before the blow and never for a pretence. Null while nothing is coming.
 */
export function signOf(e) {
  if (e.dead || e.stun > 0 || e.calm) return null;
  const m = e.str?.[e.n];
  switch (e.kind) {
    case "crow":
      if (e.mode === "ruffle") return sign("throw", "gold", e.lit > 0.4);
      return e.mode === "aim"
        ? sign("leap", "gold", e.lit > 0.45)
        : e.mode === "swoop" && e.lit
          ? sign("leap", "gold", true)
          : null;
    case "archer":
    case "archerV":
      if (e.butt > 0) return sign("cut", "gold", true);
      return e.wind > 0 ? drawnBack("throw", e.violet ? "violet" : "gold", e.windFor - e.wind) : null;
    case "roller":
      if (e.dig === "lit") return sign("slam", "violet", true);
      if (e.butt > 0) return sign("slam", "violet", true);
      return e.wind > 0 ? sign("low", "violet", true) : null;
    case "shinobi":
      if (e.leaping) return sign("leap", "gold", true);
      return e.crouch > 0 ? sign(e.star ? "throw" : "leap", "gold", true) : null;
    case "warden":
      if (!e.glint) return null;
      if (UNDER_WAY.has(e.mode)) return sign(e.tell, e.glint, true);
      return drawnBack(e.tell, e.glint, (e.mode === "drum" ? e.windAt : e.windFor) - e.mt);
  }
  // the duelists: it is drawn while the weapon is held back, and lights up with it
  if (e.mode === "fake") return e.mt < 0.24 ? sign("cut", "gold", false) : null;
  if (e.mode === "lock") return sign("cut", "gold", true);
  if (!m || (e.mode !== "hold" && e.mode !== "flash")) return null;
  return sign(tellOf(m), m.kind, e.mode === "flash");
}

// what a Guardian's glint stands for, act by act: [gold, violet]
const GREAT_BLOWS = {
  sink: ["leap"],
  tide: ["throw", "slam"],
  cross: ["leap", "slam"],
  script: ["dash", "low"],
  dark: ["cut", "low"],
  stamp: [, "slam"],
  jab: ["cut"],
  rush: ["dash"],
  hunt: [, "throw"],
  volley: ["throw", "throw"],
  sweep: [, "low"],
  dive: [, "leap"],
  white: ["dash"],
  storm: ["dash", "slam"],
  foot: ["cut", "slam"],
  feathers: ["throw"],
  hang: ["throw"],
  ring: ["throw", "throw"],
  bolt: ["throw", "throw"],
  rake: ["dash"],
  gale: [, "throw"],
}; // prettier-ignore
/** The same for a Guardian: which blow its glint is the sign of. */
export const guardianTell = (b) => (b.glint && GREAT_BLOWS[b.mode]?.[b.glint === "gold" ? 0 : 1]) || null;
