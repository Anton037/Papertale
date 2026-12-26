// What whoever fights Kit carries, for the ear: a wooden sword knocks, a katana rings, a monk's staff jingles and an oni's
// club only heaves the air aside. Heard when it is swung, when it is met, and when it falls from their hand.

const ARMS = {
  footman: "wood",
  shield: "shield",
  blade: "sword",
  lancer: "spear",
  master: "sword",
  still: "sword",
  shade: "knife",
  oni: "club",
  shinobi: "knife",
  archer: "wood",
  archerV: "wood",
};
// a warden's goes by what it fights with (kits.js); a general's changes with it
const WARDENS = { monk: "staff", archer: "wood", drummer: "wood", chain: "knife", twin: "sword", general: "sword" };

export const armOf = (f) => (f.kind === "warden" ? WARDENS[f.style] || "sword" : ARMS[f.kind]);

// the events that are somebody's own doing, or done to them
const ACTS = new Set("slashFoe lunge clash foeParry parry duelSpot foeDown".split(" "));
const REACH = 3.6;

/** Whose event this is, for the sound of it: { who, arm }, or null (nobody near, or it doesn't matter who). */
export function actorOf(G, e) {
  if (!ACTS.has(e.type)) return null;
  let best = null,
    d = REACH;
  for (const f of G.foes) {
    // (somebody who has just fallen still counts for their own fall)
    if ((f.dead && e.type !== "foeDown") || (e.type === "foeDown" && f.kind !== e.kind)) continue;
    const to = Math.hypot(f.x - e.x, f.y + (f.h || 1) / 2 - e.y);
    if (to < d) [best, d] = [f, to];
  }
  if (best) return { who: best.kind, arm: armOf(best) };
  const b = G.boss;
  return b && !b.dead && Math.abs(b.x - e.x) < 5 ? { who: b.id } : null;
}
