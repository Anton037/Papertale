// The paper charms: six small temple charms, each in a hollow of its own on a page whose nature it holds. Kit wears one at
// a time. None of them makes a blow easier to read: each changes what comes of a fight fought well, and asks something for
// it. All they do is decided here; the rest of the game only asks. (How they look: render/charms.js, ui/charms.js.)
export const CHARMS = [
  {
    id: "firefly",
    page: "1-2",
    name: "Firefly",
    does: "A run of perfect parries mends a heart after far fewer of them.",
    asks: "one heart fewer",
  },
  {
    id: "inkstone",
    page: "1-4",
    name: "Inkstone",
    does: "Your stroke of ink fills half as fast again.",
    asks: "a hit washes all of it off",
  },
  {
    id: "leaf",
    page: "1-5",
    name: "Last leaf",
    does: "On your last two hearts, every blow cuts deeper.",
    asks: "parries no longer mend hearts",
  },
  {
    id: "swallow",
    page: "2-1",
    name: "Swallow",
    does: "Slip through a blow, and your next one lands like the answer to a parry.",
    asks: "longer between two slips",
  },
  {
    id: "icicle",
    page: "2-3",
    name: "Icicle",
    does: "Right after a perfect parry, the great stroke is ready in half the time.",
    asks: "at any other time it takes longer",
  },
  {
    id: "echo",
    page: "2-4",
    name: "Echo",
    does: "A perfect parry rolls out in a ring, cuts all who stand near and sweeps shots away.",
    asks: "parries fill your stroke of ink half as fast",
  },
];
export const CHARM = {
  mend: 0.6, // of the parries it takes otherwise
  ink: 1.5,
  leafAt: 2, // from this many hearts down...
  leaf: 1, // ...a blow does this much more
  slipCd: 0.65,
  swallowInk: 1, // what a slip through a blow is worth to the stroke of ink
  // (sooner at any time was too good: who shoots or throws was cut down again and again from out of reach)
  drawFast: 0.32,
  drawSlow: 0.75,
  frost: 1.4, // a great stroke begun this soon after a parry is a fast one
  echo: 3.4, // how far the ring rolls
  echoCut: 1, // (never the last of anybody's ink: whoever falls, falls to Kit)
  echoInk: 0.5,
  calm: 12, // with a fighter this near, another charm waits for the next page mark or the next try
};
export const charmOf = (id) => CHARMS.find((c) => c.id === id) || null;
export const charmOn = (page) => CHARMS.find((c) => c.page === page) || null;
/** The charm a save has Kit wearing, if it was ever found. */
export const wornBy = (save) => {
  const c = charmOf(save.charm);
  return c && save.charms?.[c.page] ? c.id : null;
};

const wears = (G, id) => G.charm === id;
/** The charm at Kit's side has just done its work. */
const wakes = (G) => G.emit("charmWake", { x: G.hero.x, y: G.hero.y + 0.5, id: G.charm });

// ---- what the game asks ----
export const heartsLess = (G) => (wears(G, "firefly") ? 1 : 0);
export const slipRest = (G, cd) => (wears(G, "swallow") ? CHARM.slipCd : cd);
/** How long the great stroke has to be gathered. (What counts is when Kit began to.) */
export const drawReady = (G, sec) =>
  !wears(G, "icicle") ? sec : G.t - G.hero.hold - G.hero.parriedAt < CHARM.frost ? CHARM.drawFast : CHARM.drawSlow;
/** How many parries in a row mend a heart. */
export const mendsAt = (G, every) =>
  wears(G, "firefly") ? Math.round(every * CHARM.mend) : wears(G, "leaf") ? Infinity : every;
/** What a blow does, with the charm Kit wears. */
export const charmBlow = (G, n, kind) =>
  wears(G, "leaf") && G.hero.hp <= CHARM.leafAt && kind !== "slip" ? n + CHARM.leaf : n;
export const inkGain = (G, n, parry) =>
  wears(G, "inkstone") ? n * CHARM.ink : parry && wears(G, "echo") ? n * CHARM.echoInk : n;
export const inkLost = (G, n) => (wears(G, "inkstone") ? Infinity : n);

/** A heart was mended by a run of parries. */
export const charmMended = (G) => wears(G, "firefly") && wakes(G);
/** Kit has just been hit: is the last leaf turning? */
export const charmHurt = (G) => wears(G, "leaf") && G.hero.hp > 0 && G.hero.hp <= CHARM.leafAt && wakes(G);
/** A blow has passed through a slip. Returns true if that leaves whoever struck open to an answer. */
export function charmSlipped(G) {
  if (!wears(G, "swallow")) return false;
  wakes(G);
  return true;
}
/** A perfect parry at (x, y): the echo rolls out from it. */
export function charmParried(G, x, y) {
  G.hero.parriedAt = G.t;
  if (wears(G, "icicle")) wakes(G);
  if (!wears(G, "echo")) return;
  const near = (a, b) => Math.hypot(a - x, b - y) < CHARM.echo;
  for (const e of G.foes) {
    if (e.dead || e.hidden || e.kind === "icicle" || e.hp <= CHARM.echoCut || !near(e.x, e.y + e.h / 2)) continue;
    e.hp -= CHARM.echoCut;
    e.flash = G.t;
  }
  for (const s of G.shots) {
    if (s.owner !== "foe" || s.life <= 0 || !near(s.x, s.y)) continue;
    s.life = 0;
    G.emit("cutShot", { x: s.x, y: s.y, kind: s.kind });
  }
  G.emit("charmEcho", { x, y, r: CHARM.echo });
  wakes(G);
}

// ---- finding and wearing them ----
export function makeCharm(G, L, found) {
  const e = L.ents.find((o) => o.ch === "c"),
    c = charmOn(G.def.id);
  G.keepsake = e && c && !found[c.page] ? { x: e.x, y: e.y + 0.75, id: c.id, taken: false } : null;
}
/** Is it quiet enough here to change charms? */
const calm = (G) =>
  !G.boss &&
  !G.rings.some((r) => r.state === "on") &&
  !G.foes.some(
    (e) =>
      !e.dead &&
      e.kind !== "icicle" &&
      Math.abs(e.x - G.hero.x) < CHARM.calm &&
      Math.abs(e.y - G.hero.y) < CHARM.calm / 2,
  );
/** Kit puts on what it was told to wear, and has as many hearts as go with it. */
export function wearNow(G) {
  if (G.charmNext === undefined) return;
  const id = G.charmNext;
  G.charmNext = undefined;
  if (id === G.charm) return;
  G.charm = id;
  G.refit();
  G.emit("charmOn", { x: G.hero.x, y: G.hero.y + 0.5, id });
}
/** Wear this charm (or none: null). Returns false if it has to wait for the next page mark or the next try. */
export function wear(G, id) {
  if (G.def.plain) return true;
  G.charmNext = id;
  if (G.state !== "play" || !calm(G)) return id === G.charm;
  wearNow(G);
  return true;
}
export function takeCharm(G) {
  const k = G.keepsake,
    h = G.hero;
  if (!k || k.taken || Math.abs(k.x - h.x) > 0.8 || Math.abs(k.y - h.y - h.h / 2) > 1.1) return;
  k.taken = true;
  // (the first one is put on at once; later ones are there to choose from)
  const on = !G.charm && G.charmNext === undefined;
  if (on) {
    G.charmNext = k.id;
    wearNow(G);
  }
  G.emit("charm", { x: k.x, y: k.y, id: k.id, on });
}
