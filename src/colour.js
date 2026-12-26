// Which chapters are won back: a chapter is once its Guardian is free. The book, the story and the page behind the title
// are in colour from the start, all of them alike; grey ink belongs to the fights with the Guardians (render/wash.js).
// A chapter won back has its freed Guardian in the sky, and its pages come behind the title.

import { pageKept } from "./save.js";

/** The page nobody ever wrote on (levels/last.js). It is won back by reading to the Hush. */
export const LAST = "3-1";
/** It opens once every lost page is found and both Guardians are free. */
export const lastOpen = (save, chapters) =>
  chapters.every((c) => isWon(save, c.levels[0].id)) &&
  chapters.every((c) => c.levels.every((l) => !l.map.some((r) => r.includes("L")) || pageKept(save, l.id)));

/** The page a chapter is won back on: its Guardian's ("1-3" -> "1-B"), or the last page itself. */
const heldBy = (id) => (id === LAST ? LAST : `${String(id).split("-")[0]}-B`);

/** Has this page's chapter been won back? */
export const isWon = (save, id) => !!save.best[heldBy(id)];

/** Is it night for whoever is playing? */
export const isNight = (hour = new Date().getHours()) => hour >= 20 || hour < 6;

/**
 * The page behind the title and the book: from the last chapter won back, or the first one while none is. With
 * `night` given, one where it is as late as that, if Kit has been to any.
 */
export function backdropPage(save, chapters, night = null) {
  const ch = chapters.filter((c) => isWon(save, c.levels[0].id)).pop() || chapters[0];
  const been = ch.levels.filter((l) => !l.boss && save.unlocked.includes(l.id));
  return (night !== null && been.filter((l) => !!l.dusk === night).pop()) || been.pop() || ch.levels[0];
}
