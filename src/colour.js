// Where the book's colour has gone. The ink took it, and each chapter's Guardian holds what its own chapter had. So the
// story is told in grey ink, and beating a Guardian wins a part of it back: its chapter in the book, the lost pages
// found there, the cards that tell of it, and the picture behind the title. Nothing turns colourful by itself.

/** The Guardian's page of the chapter a page belongs to: "1-3" -> "1-B". */
const heldBy = (id) => `${String(id).split("-")[0]}-B`;

/** Has the colour of this page's chapter been won back? */
export const isWon = (save, id) => !!save.best[heldBy(id)];

// The story cards that belong to the second Guardian; the others are the first one's. (Of the prologue, the Heron held
// the lamplight and Kit setting out, and the Owl how the Hush came and what Old Moth taught.)
const OWLS = new Set(["hush", "inks", "ridge", "hare", "mallet", "owl", "owlFree", "sleep"]);
/** Has the colour of this story card been won back? `art`: the name of its picture. */
export const isTaleWon = (save, art) => isWon(save, OWLS.has(art) ? "2-B" : "1-B");

/** Is it night for whoever is playing? */
export const isNight = (hour = new Date().getHours()) => hour >= 20 || hour < 6;

/**
 * The page behind the title and the book: from the last chapter won back, or the first one, grey, while none is. With
 * `night` given, one where it is as late as that, if Kit has been to any.
 */
export function backdropPage(save, chapters, night = null) {
  const ch = chapters.filter((c) => isWon(save, c.levels[0].id)).pop() || chapters[0];
  const been = ch.levels.filter((l) => !l.boss && save.unlocked.includes(l.id));
  return (night !== null && been.filter((l) => !!l.dusk === night).pop()) || been.pop() || ch.levels[0];
}

/**
 * The chapters whose colour is back but which the book hasn't shown turning yet; from now on it has. (So it is seen
 * once, whenever the book is next opened, also by whoever beat a Guardian long ago.)
 */
export function newlyWon(save, chapters) {
  const out = chapters.filter((c) => isWon(save, c.levels[0].id) && !save.seen[`won${c.id}`]);
  for (const c of out) save.seen[`won${c.id}`] = true;
  return out.map((c) => c.id);
}
