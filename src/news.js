// What the last updates brought. HIGHLIGHTS is the short list behind "What's new" in the book, and its newest entry
// is what a returning player is shown over the title, once per release.
import { KANJI } from "./kanji.js";

/**
 * The main improvements of the last few versions, newest first: eight at most, so when one comes in at the top the oldest
 * goes, or two are told as one. A release nobody would notice in play needs no entry.
 */
export const HIGHLIGHTS = [
  {
    v: "20.36",
    sign: KANJI.pages["1-6"][0], // lantern
    head: "One book, in colour",
    text: "The book, the story and the title are all in full colour. Only Guardian fights are in ink.",
  },
  {
    v: "20.35",
    sign: KANJI.fine[0], // to look
    head: "Guards bite back",
    text: "Strike a raised guard and you are parried, stunned and hit. Read their attacks instead.",
  },
  {
    v: "20.34",
    sign: KANJI.shut, // shut
    head: "Nothing gets through",
    text: "A blow that does no harm is blocked for all to see: a raised blade, a spark, a ring.",
  },
  {
    v: "20.33",
    sign: KANJI.rest, // a rest
    head: "Music that breathes",
    text: "Battle music sinks as a fight ends, swells if it goes on, and never stops or starts over.",
  },
  {
    v: "20.32",
    sign: KANJI.pages["2-1"][0], // wind
    head: "Mountains that stay put",
    text: "Mountains, hills, birds and lanterns keep their place now. Kit runs past them all.",
  },
  {
    v: "20.31",
    sign: KANJI.won[0], // to win
    head: "Only the fight",
    text: "No more avalanche or rising ink: more fights instead. Tips come only from animals.",
  },
  {
    v: "20.30",
    sign: KANJI.luck.bad, // bad luck
    head: "How Kit falls",
    text: "The last heart ends by what took it: drowned, cut in two, carried off, eaten and more.",
  },
  {
    v: "20.29",
    sign: KANJI.pages["1-5"][0], // leaf
    head: "Every level one painting",
    text: "The backdrops are drawn anew: cranes, a kite on a hill, and each page in its own colours.",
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
