// Which music the place Kit is in asks for: under a cave's roof, in a duel, with a warden, or with the ink or the slope
// close behind. Everywhere else, and in passages too short to change the tune for, the page's own music plays.

// a roof shorter than this is walked under before a tune could change: the page's music only sounds muffled there
const CAVE = 14;
// how near an elite fighter has to be for its duel to have begun, and how far off it is over (cells)
const NEAR = 8,
  FAR = 14;
// seconds a place has to last before the music follows it, and how long the music stays once it is over (so stepping in
// and out of a cave's mouth, or the breath between a fall and the next try, doesn't flick it back and forth)
const ENTER = { cave: 0.35, duel: 0.1, warden: 0.1, chase: 0.1 };
const LEAVE = { cave: 1, duel: 1.8, warden: 1.8, chase: 1.4 };
const ELITE = new Set(["master", "shade", "oni"]);
// how far a fox shrine, or a still master waiting for its one cut, quiets the music
const SHRINE = 6.5,
  STILL = 9;

const upright = (f) => !f.dead && f.mode !== "open";
const off = (f, h) => (Math.abs(f.y - h.y) < 4 ? Math.abs(f.x - h.x) : Infinity);

/** The music for how things stand now, or null for the page's own. `was` is what it asked for last. */
export function placeOf(G, caves, was = null) {
  const h = G.hero;
  const s = G.slide,
    ink = G.tide;
  if (s && s.x !== null && !s.over) return "chase";
  if (ink && ink.y !== null && !ink.over) return "chase";
  for (const f of G.foes) if (f.kind === "warden" && !f.dead && f.mode !== "wait") return "warden";
  if (G.rings.some((r) => r.state === "on")) return "duel";
  const reach = was === "duel" ? FAR : NEAR;
  for (const f of G.foes) if (ELITE.has(f.kind) && !f.dead && f.ring === undefined && off(f, h) < reach) return "duel";
  const x = Math.floor(h.x);
  if (caves.has(x, Math.floor(h.y + 0.5)) && caves.runs.some(([a, b]) => x >= a && x < b && b - a >= CAVE))
    return "cave";
  return null;
}

/** 0 to 1: how much the music holds its breath, by a fox shrine nobody has found yet or before a still master's cut. */
export function hushOf(G) {
  const h = G.hero;
  let k = 0;
  for (const s of G.shrines) if (!s.found) k = Math.max(k, 1.3 - (1.3 * off(s, h)) / SHRINE);
  for (const f of G.foes) if (f.kind === "still" && upright(f) && off(f, h) < STILL) k = 1;
  return Math.max(0, Math.min(1, k));
}

/** The pieces a page may ask for, to have them at hand. */
export function placesOn(G, caves) {
  const out = [];
  if (caves.runs.some(([a, b]) => b - a >= CAVE)) out.push("cave");
  // (the ground before the gate only shuts for whoever ran past somebody: its music is fetched when it is wanted)
  if (G.rings.some((r) => !r.gate) || G.foes.some((f) => ELITE.has(f.kind))) out.push("duel");
  if (G.foes.some((f) => f.kind === "warden")) out.push("warden");
  if (G.slides.length || G.tide) out.push("chase");
  return out;
}

/** Follows Kit through a page. `step(dt)` gives the place whose music should play. */
export function followPlaces(G, caves) {
  let now = null,
    next = null,
    t = 0,
    fresh = true;
  return (dt) => {
    // (while Kit is down nothing changes)
    if (G.state !== "play") return now;
    const want = placeOf(G, caves, now);
    // a page that opens inside a place starts on its music
    if (fresh) {
      fresh = false;
      return (now = next = want);
    }
    if (want !== next) {
      next = want;
      t = 0;
    }
    if (next === now) return now;
    t += dt;
    if (t >= (ENTER[next] || 0) && (next === "chase" || t >= (LEAVE[now] || 0))) now = next;
    return now;
  };
}
