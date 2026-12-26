// The way out of a page: its gate stays shut behind a curtain of ink until everybody who was to be beaten here has been.
// Nobody can be run past for good: whoever is still standing when Kit comes to the gate (or was carried off by the
// avalanche or the ink) steps out of the page on the ground before it, a few at a time. That ground is a duel ground like
// any other (trials.js), only that its waves are written on the spot.
import { cellAt, isSolid } from "./world.js";

export const GATE = { ground: 18, before: 2 }; // the ground kept for it, and how far before the gate the curtain hangs
// who fights alone (a crow is work enough for one pair of eyes), and how the rest follow each other: from weak to strong
const ALONE = new Set(["crow", "blade", "master", "still", "shade", "oni"]);
const ORDER = ["crow", "footman", "roller", "archer", "archerV", "shield", "shinobi", "lancer", "blade", "still", "master", "shade", "oni"]; // prettier-ignore

/** The ground before the gate, as far back as it is level. */
export function gateRing(L, F) {
  const x1 = Math.floor(F.x) - GATE.before + 1,
    y = Math.floor(F.y);
  let x0 = x1;
  while (x0 > x1 - GATE.ground && x0 > 0 && isSolid(L, x0 - 1, y - 1) && cellAt(L, x0 - 1, y) === " ") x0--;
  return { x0, x1, y, waves: [], state: "wait", wave: -1, t: 0, gate: true };
}

/** Has this one still to be beaten? (Icicles only fall; and whom the snow or the ink has carried off is not beaten by that.) */
export const stands = (e) => e.kind !== "icicle" && !e.felled;

/** How many have still to be beaten on this page, those who wait for a duel ground to shut among them. */
export function countLeft(G) {
  let n = 0;
  for (const e of G.foes) if (stands(e)) n++;
  return n;
}

const BACK = 14; // whoever is further back than this has been left behind
/** How many of them Kit has left behind. */
export function behind(G) {
  let n = 0;
  for (const e of G.foes) if (stands(e) && e.x < G.hero.x - BACK && e.home.x > G.start.x) n++; // (a page may lie to both sides of its start)
  return n;
}

/** Who comes out before the gate, and when: two at a time, and the masters each for themselves. */
export function gateWaves(G, r, i) {
  const here = (e) => !e.dead && e.x > r.x0 && e.x < r.x1 && Math.abs(e.y - r.y) < 6;
  const left = G.foes.filter(stands),
    waves = [];
  for (const e of left.toSorted((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))) {
    // (whoever has followed Kit as far as this is there already)
    if (here(e)) {
      G.hold(e, i);
      continue;
    }
    const last = waves.at(-1);
    if (last?.length === 1 && !ALONE.has(e.kind) && !ALONE.has(last[0].kind)) last.push(e);
    else waves.push([e]);
  }
  r.waves = waves.map((w) => w.map((e) => e.ch));
  const w = r.x1 - r.x0;
  waves.forEach((wave, n) =>
    wave.forEach((e, k) =>
      G.call(e, { ring: i, wave: n, x: r.x0 + w * (k ? 0.2 : 0.72), y: r.y + (e.kind === "crow" ? 4 : 0) }),
    ),
  );
}
