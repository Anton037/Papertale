// What Kit's tail is dipped in. Feats open new inks one after another: every stroke, the wings, the hare's legs and the
// tip of the tail are painted in the one that is chosen. They change how Kit's blows look and nothing else. (No gold, no
// violet and no red among them: those say what a blow is, see signArt.js.)
export const INKS = [
  { id: "own", name: "Kit's own indigo", need: 0, deep: "#141f52", body: "#2b4796", rim: "#b9dcff" },
  { id: "pine", name: "Pine soot", need: 3, deep: "#0d3126", body: "#1f7353", rim: "#b9f2d4" },
  { id: "tide", name: "Tide pool", need: 7, deep: "#0a3a48", body: "#1a8599", rim: "#bff5f7" },
  { id: "leaf", name: "Young leaf", need: 12, deep: "#34520f", body: "#76a52b", rim: "#ecffb8" },
  { id: "plum", name: "Plum in bloom", need: 18, deep: "#6a1c44", body: "#c8487f", rim: "#ffd6e7" },
  { id: "moon", name: "Moonlight", need: 25, deep: "#7d95ba", body: "#d3e0f3", rim: "#ffffff" },
  // (dipped into the next pot before every blow)
  { id: "festival", name: "Festival night", need: 33, deep: "#141f52", body: "#2b4796", rim: "#b9dcff", turns: true },
];
/** The inks that take turns on a festival night. */
export const TURNS = ["pine", "tide", "own", "plum", "leaf"].map((id) => INKS.find((q) => q.id === id));

export const inkOpen = (ink, feats) => feats >= ink.need;
/** The inks that opened between two counts of feats. */
export const newInks = (before, after) => INKS.filter((q) => !inkOpen(q, before) && inkOpen(q, after));
/** The ink a save has Kit's tail in: the chosen one while it is open, else Kit's own. */
export function inkOf(save, feats) {
  const q = INKS.find((o) => o.id === save.ink);
  return q && inkOpen(q, feats) ? q : INKS[0];
}
