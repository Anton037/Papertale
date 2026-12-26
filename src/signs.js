// The signs Kit paints for the last word (game/lastWord.js asks for them, ui/sign.js paints them). They are real ones,
// written in their real order, so whoever learns them is quicker the next time. A stroke is [x0, y0, x1, y1, bend] in a
// square of 0 to 1 with y down; `bend` bows it to its right as it is drawn (as a share of its length).
const across = (y, x0 = 0.1, x1 = 0.9) => [x0, y, x1, y - 0.03, 0.02],
  down = (x, y0 = 0.05, y1 = 0.95) => [x, y0, x, y1, 0];

export const SIGNS = {
  3: [
    { means: "great", s: [across(0.36), [0.5, 0.05, 0.12, 0.93, 0.14], [0.52, 0.4, 0.92, 0.9, 0.1]] },
    { means: "earth", s: [across(0.42, 0.2, 0.8), down(0.5, 0.08, 0.86), across(0.9, 0.06, 0.94)] },
    { means: "a thousand", s: [[0.76, 0.07, 0.28, 0.24, 0.06], across(0.5, 0.06, 0.94), down(0.5, 0.2, 0.96)] },
    { means: "below", s: [across(0.14, 0.06, 0.94), down(0.47, 0.16, 0.96), [0.52, 0.38, 0.8, 0.6, 0.06]] },
    { means: "craft", s: [across(0.16, 0.16, 0.84), down(0.5, 0.18, 0.84), across(0.88, 0.06, 0.94)] },
  ],
  4: [
    { means: "tree", s: [across(0.32, 0.08, 0.92), down(0.5), [0.47, 0.34, 0.08, 0.8, 0.1], [0.53, 0.34, 0.93, 0.78, 0.1]] },
    { means: "sky", s: [across(0.16, 0.16, 0.84), across(0.45, 0.08, 0.92), [0.5, 0.18, 0.1, 0.94, 0.14], [0.53, 0.48, 0.92, 0.92, 0.1]] },
    { means: "not", s: [across(0.14, 0.06, 0.94), [0.56, 0.17, 0.1, 0.62, 0.08], down(0.52, 0.36, 0.96), [0.6, 0.44, 0.9, 0.68, 0.06]] },
    { means: "dog", s: [across(0.36), [0.48, 0.05, 0.1, 0.93, 0.14], [0.52, 0.4, 0.92, 0.9, 0.1], [0.66, 0.08, 0.84, 0.24, 0.05]] },
    { means: "hand", s: [[0.74, 0.06, 0.26, 0.17, 0.05], across(0.36, 0.16, 0.84), across(0.58, 0.05, 0.95), down(0.51, 0.14, 0.95)] },
  ],
  5: [
    { means: "book", s: [across(0.3, 0.08, 0.92), down(0.5), [0.47, 0.32, 0.07, 0.76, 0.1], [0.53, 0.32, 0.94, 0.74, 0.1], across(0.76, 0.32, 0.68)] },
    { means: "true", s: [across(0.12, 0.1, 0.9), down(0.52, 0.14, 0.86), across(0.48, 0.55, 0.86), down(0.24, 0.42, 0.86), across(0.9, 0.05, 0.95)] },
    { means: "arrow", s: [[0.36, 0.05, 0.12, 0.38, 0.06], across(0.24, 0.3, 0.86), across(0.52, 0.06, 0.94), [0.5, 0.26, 0.1, 0.95, 0.14], [0.53, 0.55, 0.93, 0.93, 0.1]] },
    { means: "the end", s: [across(0.2, 0.06, 0.94), across(0.42, 0.18, 0.82), down(0.5), [0.47, 0.44, 0.08, 0.84, 0.1], [0.53, 0.44, 0.93, 0.82, 0.1]] },
  ],
}; // prettier-ignore

/** Which way a stroke goes, as an angle on the screen (y down). */
export const wayOf = ([x0, y0, x1, y1]) => Math.atan2(y1 - y0, x1 - x0);
export const SLACK = 0.7; // how far off its way (in radians) a swipe may be

/**
 * Does the swipe { x, y } follow the stroke? With keys there are only four ways to go, so a slanting stroke is had by the
 * side it goes to (down on top of that does no harm: null, as if nothing had been pressed).
 */
export function follows(stroke, { x, y, key }) {
  const way = wayOf(stroke);
  if (!key) {
    const off = Math.atan2(y, x) - way;
    return Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) <= SLACK;
  }
  const side = Math.abs(Math.cos(way)) < 0.25 ? 0 : Math.sign(Math.cos(way));
  if (x) return x === side;
  if (y < 0) return false;
  return side === 0 ? true : Math.sin(way) > 0.25 ? null : false;
}
