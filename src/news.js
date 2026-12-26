// What the last updates brought. HIGHLIGHTS is the short list behind "What's new" in the book, and its newest entry
// is what a returning player is shown over the title, once per release.
import { KANJI } from "./kanji.js";

/**
 * The main improvements of the last few versions, newest first: eight at most, so when one comes in at the top the oldest
 * goes, or two are told as one. A release nobody would notice in play needs no entry.
 */
export const HIGHLIGHTS = [
  {
    v: "20.46.0",
    sign: KANJI.luck.small[0], // small
    head: "Three hearts",
    text: "Kit has three hearts now, not five. Runs of perfect parries mend them, checkpoints too.",
  },
  {
    v: "20.44",
    sign: KANJI.pages["1-4"][0], // ink
    head: "True colours",
    text: "After a flawless sign the ink on your tail glows. Light and colours stay true everywhere.",
  },
  {
    v: "20.43",
    sign: KANJI.title[0], // paper
    head: "On your home screen",
    text: "Papertale opens like an app, without the browser: tap Home screen app in the book.",
  },
  {
    v: "20.42",
    sign: KANJI.pages["1-6"][0], // lantern
    head: "One book, in colour",
    text: "The book, the story and the title are all in full colour. Only Guardian fights are in ink.",
  },
  {
    v: "20.41",
    sign: KANJI.cut, // cut down
    head: "Never the same twice",
    text: "The finisher cuts through everyone near, works in the air, and has seven endings.",
  },
  {
    v: "20.40",
    sign: KANJI.pages["1-4"][0], // ink
    head: "The hare in the ink",
    text: "Kit's ink ears, legs, mallet and wings are drawn anew. They play as before.",
  },
  {
    v: "20.39",
    sign: KANJI.cut, // cut down
    head: "The last blow decides",
    text: "How Kit falls follows what really hit it: a wave throws, a staff knocks, ink soaks.",
  },
  {
    v: "20.37",
    sign: KANJI.pages["2-1"][0], // wind
    head: "A wind to ride",
    text: "Wind never pushes Kit back now and rests in fights. Open your wings in it: it lifts you.",
  },
];

/** Is version `a` newer than `b`? ("19.10" is newer than "19.9"; a patch counts too.) */
export function newer(a, b) {
  const x = String(a).split(".").map(Number),
    y = String(b).split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}
/** What has come since version `since` (nothing if that isn't known). */
export const newSince = (since) => (since ? HIGHLIGHTS.filter((h) => newer(h.v, since)) : []);

/** What a returning player is told over the title, once per release: short, so that the title can still be seen. */
export function newsOf(version) {
  const h = HIGHLIGHTS.find((q) => q.v === version.split(".", 2).join("."));
  return h ? `Papertale ${h.v}: ${h.head[0].toLowerCase()}${h.head.slice(1)}. ${h.text}` : "";
}
