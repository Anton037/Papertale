// What the last updates brought. HIGHLIGHTS is the short list behind "What's new" in the book, and its newest entry
// is what a returning player is shown over the title, once per release.
import { KANJI } from "./kanji.js";

/** One sign out of the seals there already are (the font holds no others: see kanji.js). */
const { pages } = KANJI;
/**
 * The main improvements of the last few versions, newest first: eight at most, so when one comes in at the top the oldest
 * goes, or two are told as one. A release nobody would notice in play needs no entry.
 */
export const HIGHLIGHTS = [
  {
    v: "20.22",
    sign: KANJI.fine[0], // to see
    head: "A clear view",
    text: "In a fight only signs count: notes, names and boards make way. Two wardens are harder.",
  },
  {
    v: "20.21",
    sign: KANJI.fine[0], // to see
    head: "Read every blow",
    text: "Attacks are never the same twice. A sign shows each blow, and hammering gets you nowhere.",
  },
  {
    v: "20.20",
    sign: KANJI.play, // play
    head: "Games by the path",
    text: "A balloon, a tower, wind chimes, a fortune box. And crouch by an animal to pet it.",
  },
  {
    v: "20.19",
    sign: KANJI.cut, // cut down
    head: "How they fall",
    text: "Every last blow fells them its own way. Send one flying to bowl over the next.",
  },
  {
    v: "20.18",
    sign: KANJI.title[1], // a tale
    head: "The story has an end",
    text: "Free both Guardians and find every lost page. Then look at the back of the book.",
  },
  {
    v: "20.17",
    sign: KANJI.cut, // cut down
    head: "Paint the last word",
    text: "Press the red seal, then swipe the sign that appears, stroke by stroke. Don't smudge it.",
  },
  {
    v: "20.14",
    sign: pages["1-2"][0], // firefly
    head: "Six paper charms",
    text: "Hidden deep in six levels. Wear one: each helps a good fighter, and asks a price.",
  },
  {
    v: "20.13",
    sign: pages["1-3"][0], // a crow, heard before it is seen
    head: "Hear who you fight",
    text: "Wood knocks, steel rings, a staff jingles. Kit, Guardians and menus have new sounds too.",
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
