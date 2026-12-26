// The last page of the book, which nobody ever wrote on. It opens once every lost page is found and both Guardians are
// free (lastPageOpen in papers.js). Nothing lives here but the Hush: a walk past the endings Wick tried and crossed out,
// and then somebody to read to (game/hush.js).
import { page } from "./build.js";

/** The seven endings Wick wrote and crossed out, in the order Kit comes by them, and the start of one more. */
export const ENDINGS = [
  "And then everybody left.",
  "And then nobody ever left.",
  "And then it was only a dream.",
  "And then they were all kings.",
  "And then it was morning, somehow.",
  "And then it all began again.",
  "And then somebody came back.",
  "And then",
];

function lastPage() {
  const W = 112,
    p = page(W, 18);
  // low folds in the paper, and then nothing but white
  p.ground(0, 13, 3)
    .ground(13, 24, 4)
    .ground(24, 33, 5)
    .ground(33, 43, 4)
    .ground(43, 49, 5)
    .ground(49, 58, 4)
    .ground(58, W, 3)
    .at(4, 3, "P")
    .at(63, 3, "K");
  return {
    id: "3-1",
    chapter: 3,
    name: "The Last Page",
    arts: ["wings", "moon"],
    theme: "pond",
    plain: true, // (no charms: Kit comes as Wick folded it)
    map: p.rows(),
    lines: [8.5, 16.5, 24.5, 32.5, 40.5, 48.5, 56, 68].map((x, i) => ({ x, text: ENDINGS[i] })),
    hush: { x0: 70, x1: 106, at: 92, wake: 80, floor: 3 },
  };
}

export const CHAPTER3 = { id: 3, name: "The Last Page", levels: [lastPage()] };
