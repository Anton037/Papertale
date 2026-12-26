// The papers Kit can be folded from. Glimmers kept (the best of every page added up) open them one after another, each at its
// share of all there are (`need`, 0 to 1), and
// one is made of the lost pages themselves. They change how Kit looks and nothing else.

import { LAST } from "./colour.js";
import { pageKept, starsKept } from "./save.js";

/** A whole paper from a few colours: fur, belly and ears. */
const paper = (l, m, d, cream, ink = "#241a26", ear = d) => ({
  l,
  m,
  d,
  cream,
  creamD: shadeOf(cream),
  ink,
  ear,
});
const shadeOf = (h) =>
  "#" +
  [1, 3, 5]
    .map((i) =>
      Math.round(parseInt(h.slice(i, i + 2), 16) * 0.9)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

export const PAPERS = [
  { id: "own", name: "Kit's own", need: 0, look: null },
  { id: "moss", name: "Moss garden", need: 0.1, look: paper("#d6ea8c", "#adcf5c", "#7fa642", "#f6f3d8") },
  {
    id: "blossom",
    name: "Cherry blossom",
    need: 0.2,
    look: paper("#f7b9c6", "#e88fa4", "#c2667f", "#fff5f2"),
  },
  { id: "river", name: "Great wave", need: 0.32, look: paper("#8ccbe8", "#559fcf", "#3474a6", "#f4fbff") },
  { id: "plum", name: "Plum dusk", need: 0.45, look: paper("#b48ad6", "#8a5fb4", "#62418a", "#fbeefb") },
  { id: "frost", name: "First frost", need: 0.6, look: paper("#eef5fc", "#c9dcef", "#94b2d2", "#ffffff") },
  {
    id: "ember",
    name: "Ronin at night",
    need: 0.78,
    look: paper("#54496e", "#3c3354", "#2a233d", "#ffb45e", "#fff0cf", "#ff8f4a"),
  },
  {
    id: "gold",
    name: "Golden screen",
    need: "all",
    look: paper("#ffe07a", "#eab832", "#bd861a", "#fffbe4"),
  },
  {
    id: "story",
    name: "Lost pages",
    need: "pages",
    look: paper("#fbf3df", "#e8d9b8", "#c4ad82", "#fffaf0", "#4a382c", "#8a6a4a"),
  },
  {
    // (what the Hush was, before anybody was afraid of it: ink, and a light in it)
    id: "hush",
    name: "Spilled ink",
    need: "read",
    look: paper("#5b4a86", "#382b55", "#1f1733", "#e9dcff", "#f3e8ff", "#8a62dd"),
  },
];

const count = (level, ch) => level.map.reduce((n, row) => n + row.split(ch).length - 1, 0);
/** How many stars there are on each page. */
export const starCounts = (levels) => Object.fromEntries(levels.map((l) => [l.id, count(l, "g")]));
/** What has been collected so far, out of everything there is. */
export function treasure(save, levels) {
  let have = 0,
    total = 0,
    pages = 0,
    pagesT = 0;
  for (const l of levels) {
    total += count(l, "g");
    have += starsKept(save, l.id);
    if (count(l, "L")) {
      pagesT++;
      if (pageKept(save, l.id)) pages++;
    }
  }
  return { have, total, pages, pagesT, read: !!save.best[LAST], papers: { ...save.papers } };
}
/**
 * A paper that has been open once stays open, also when an update changes how much there is to collect. (The one Kit
 * wears could only be chosen because it was open.)
 */
export function keepPapers(save, levels) {
  const t = treasure(save, levels);
  for (const p of PAPERS) if (p.id === save.paper || paperState(p, t).open) save.papers[p.id] = true;
}
/** Is this paper open, and what does it still ask for? */
export function paperState(p, t) {
  if (t.papers?.[p.id]) return { open: true, ask: "" };
  if (p.need === "pages") return { open: t.pages >= t.pagesT, ask: `lost pages ${t.pages}/${t.pagesT}` };
  if (p.need === "read") return { open: !!t.read, ask: "the last page" };
  const need = p.need === "all" ? t.total : Math.round(p.need * t.total);
  return { open: t.have >= need, ask: `✦ ${Math.min(t.have, need)}/${need}` };
}
/** The papers that opened between two counts. */
export const newPapers = (before, after) =>
  PAPERS.filter((p) => !paperState(p, before).open && paperState(p, after).open);
/** The paper a save has Kit in: the chosen one while it is open, else Kit's own. */
export function paperOf(save, levels) {
  const p = PAPERS.find((q) => q.id === save.paper) || PAPERS[0];
  return paperState(p, treasure(save, levels)).open ? p : PAPERS[0];
}
