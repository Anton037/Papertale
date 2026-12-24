// The papers Kit can be folded from. Glimmers kept (the best of every page added up) open them one after another, and
// one is made of the lost pages themselves. They change how Kit looks and nothing else.

/** A whole paper from a few colours: the same shades fall on the Fox, the Crane and the Hare. */
const paper = (l, m, d, cream, accent, ink = "#241a26", ear = d) => ({
  fox: { l, m, d, cream, creamD: shadeOf(cream), ink, ear },
  crane: { l, m, d, w: cream, wD: shadeOf(cream), beak: accent, crest: accent, ink },
  hare: { l, m, d, cream, pink: accent, ink },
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
  { id: "moss", name: "Moss garden", need: 40, look: paper("#d6ea8c", "#adcf5c", "#7fa642", "#f6f3d8", "#f0b04a") },
  {
    id: "blossom",
    name: "Cherry blossom",
    need: 85,
    look: paper("#f7b9c6", "#e88fa4", "#c2667f", "#fff5f2", "#ffd25e"),
  },
  { id: "river", name: "Great wave", need: 130, look: paper("#8ccbe8", "#559fcf", "#3474a6", "#f4fbff", "#ffb36b") },
  { id: "plum", name: "Plum dusk", need: 180, look: paper("#b48ad6", "#8a5fb4", "#62418a", "#fbeefb", "#ffcf6b") },
  { id: "frost", name: "First frost", need: 235, look: paper("#eef5fc", "#c9dcef", "#94b2d2", "#ffffff", "#7fc8ef") },
  {
    id: "ember",
    name: "Ronin at night",
    need: 285,
    look: paper("#54496e", "#3c3354", "#2a233d", "#ffb45e", "#ff8f4a", "#fff0cf", "#ff8f4a"),
  },
  {
    id: "gold",
    name: "Golden screen",
    need: "all",
    look: paper("#ffe07a", "#eab832", "#bd861a", "#fffbe4", "#e2574a"),
  },
  {
    id: "story",
    name: "Lost pages",
    need: "pages",
    look: paper("#fbf3df", "#e8d9b8", "#c4ad82", "#fffaf0", "#b04a4a", "#4a382c", "#8a6a4a"),
  },
];

const count = (level, ch) => level.map.reduce((n, row) => n + row.split(ch).length - 1, 0);
/** What has been collected so far, out of everything there is. */
export function treasure(save, levels) {
  let have = 0,
    total = 0,
    pages = 0,
    pagesT = 0;
  for (const l of levels) {
    const b = save.best[l.id];
    total += count(l, "g");
    have += b?.glimmers || 0;
    if (count(l, "L")) {
      pagesT++;
      if (b?.page) pages++;
    }
  }
  return { have, total, pages, pagesT };
}
/** Is this paper open, and what does it still ask for? */
export function paperState(p, t) {
  if (p.need === "pages") return { open: t.pages >= t.pagesT, ask: `lost pages ${t.pages}/${t.pagesT}` };
  const need = p.need === "all" ? t.total : p.need;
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
