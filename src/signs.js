// The signs Kit paints for the last word (game/lastWord.js asks for them, ui/sign.js paints them). They are real ones,
// written in their real order, so whoever learns them is quicker the next time. A stroke is [x0, y0, x1, y1, bend] in a
// square of 0 to 1 with y down; `bend` bows it to its right as it is drawn (as a share of its length).
const across = (y, x0 = 0.1, x1 = 0.9) => [x0, y, x1, y - 0.03, 0.02],
  down = (x, y0 = 0.05, y1 = 0.95) => [x, y0, x, y1, 0];

// The short strokes: a dot falling to the right, and one to the left.
const dotR = (x, y) => [x, y, x + 0.12, y + 0.16, 0.05],
  dotL = (x, y) => [x, y, x - 0.12, y + 0.16, 0.05];

export const SIGNS = {
  5: [
    { means: "book", s: [across(0.3, 0.08, 0.92), down(0.5), [0.47, 0.32, 0.07, 0.76, 0.1], [0.53, 0.32, 0.94, 0.74, 0.1], across(0.76, 0.32, 0.68)] },
    { means: "true", s: [across(0.12, 0.1, 0.9), down(0.52, 0.14, 0.86), across(0.48, 0.55, 0.86), down(0.24, 0.42, 0.86), across(0.9, 0.05, 0.95)] },
    { means: "arrow", s: [[0.36, 0.05, 0.12, 0.38, 0.06], across(0.24, 0.3, 0.86), across(0.52, 0.06, 0.94), [0.5, 0.26, 0.1, 0.95, 0.14], [0.53, 0.55, 0.93, 0.93, 0.1]] },
    { means: "the end", s: [across(0.2, 0.06, 0.94), across(0.42, 0.18, 0.82), down(0.5), [0.47, 0.44, 0.08, 0.84, 0.1], [0.53, 0.44, 0.93, 0.82, 0.1]] },
    { means: "life", s: [[0.32, 0.08, 0.1, 0.46, 0.06], across(0.3, 0.26, 0.88), across(0.58, 0.18, 0.82), down(0.54, 0.05, 0.88), across(0.92, 0.05, 0.95)] },
  ],
  6: [
    { means: "rice", s: [dotR(0.2, 0.12), dotL(0.82, 0.1), across(0.44, 0.06, 0.94), down(0.5), [0.47, 0.47, 0.08, 0.86, 0.1], [0.53, 0.47, 0.93, 0.84, 0.1]] },
    { means: "year", s: [[0.32, 0.05, 0.08, 0.38, 0.06], across(0.22, 0.26, 0.88), across(0.45, 0.24, 0.84), down(0.25, 0.46, 0.68), across(0.7, 0.04, 0.96), down(0.56, 0.22, 0.97)] },
    { means: "together", s: [across(0.3, 0.14, 0.86), down(0.33, 0.08, 0.62), down(0.67, 0.08, 0.62), across(0.65, 0.05, 0.95), [0.36, 0.72, 0.12, 0.95, 0.05], [0.62, 0.72, 0.88, 0.94, 0.05]] },
    { means: "rest", s: [[0.32, 0.05, 0.05, 0.5, 0.08], down(0.22, 0.32, 0.96), across(0.32, 0.36, 0.96), down(0.66, 0.06, 0.96), [0.64, 0.36, 0.34, 0.8, 0.08], [0.69, 0.36, 0.97, 0.78, 0.08]] },
    { means: "temple", s: [across(0.17, 0.2, 0.8), down(0.5, 0.04, 0.38), across(0.4, 0.06, 0.94), across(0.6, 0.08, 0.92), down(0.68, 0.45, 0.96), dotR(0.28, 0.7)] },
  ],
  7: [
    { means: "red", s: [across(0.16, 0.18, 0.82), down(0.5, 0.04, 0.38), across(0.4, 0.05, 0.95), [0.4, 0.44, 0.2, 0.95, 0.1], down(0.6, 0.44, 0.94), [0.22, 0.56, 0.06, 0.78, 0.05], [0.78, 0.55, 0.95, 0.78, 0.05]] },
    { means: "to come", s: [across(0.18, 0.12, 0.88), dotR(0.24, 0.26), dotL(0.78, 0.25), across(0.52, 0.05, 0.95), down(0.5, 0.05, 0.96), [0.47, 0.55, 0.08, 0.9, 0.1], [0.53, 0.55, 0.93, 0.88, 0.1]] },
    { means: "to run", s: [across(0.16, 0.2, 0.8), down(0.5, 0.04, 0.36), across(0.38, 0.06, 0.94), down(0.52, 0.42, 0.8), across(0.6, 0.54, 0.84), [0.28, 0.5, 0.06, 0.94, 0.08], [0.26, 0.72, 0.95, 0.95, 0.06]] },
    { means: "warrior", s: [[0.72, 0.05, 0.3, 0.16, 0.05], down(0.27, 0.14, 0.62), across(0.36, 0.3, 0.86), down(0.64, 0.38, 0.62), across(0.65, 0.05, 0.95), [0.38, 0.72, 0.14, 0.95, 0.05], [0.62, 0.72, 0.88, 0.94, 0.05]] },
    { means: "hardship", s: [down(0.5, 0.03, 0.17), across(0.2, 0.14, 0.86), dotR(0.28, 0.25), dotL(0.74, 0.25), across(0.48, 0.05, 0.95), across(0.68, 0.16, 0.84), down(0.5, 0.5, 0.97)] },
  ],
  9: [
    { means: "beauty", s: [dotR(0.27, 0.02), dotL(0.75, 0.02), across(0.23, 0.12, 0.88), across(0.36, 0.2, 0.8), down(0.5, 0.2, 0.5), across(0.51, 0.08, 0.92), across(0.66, 0.05, 0.95), [0.48, 0.67, 0.08, 0.96, 0.1], [0.53, 0.67, 0.93, 0.95, 0.1]] },
    { means: "autumn", s: [[0.4, 0.05, 0.1, 0.15, 0.05], across(0.34, 0.04, 0.48), down(0.27, 0.12, 0.96), [0.25, 0.38, 0.04, 0.68, 0.08], dotR(0.31, 0.42), dotR(0.5, 0.26), dotL(0.94, 0.24), [0.7, 0.08, 0.44, 0.94, 0.12], [0.72, 0.5, 0.97, 0.94, 0.08]] },
    { means: "tea", s: [across(0.13, 0.08, 0.92), down(0.33, 0.03, 0.22), down(0.67, 0.03, 0.22), [0.48, 0.22, 0.06, 0.52, 0.08], [0.52, 0.22, 0.95, 0.5, 0.08], across(0.62, 0.2, 0.8), down(0.5, 0.42, 0.97), [0.36, 0.7, 0.18, 0.9, 0.05], [0.64, 0.7, 0.84, 0.9, 0.05]] },
    { means: "to play music", s: [across(0.12, 0.16, 0.84), across(0.25, 0.22, 0.78), across(0.38, 0.06, 0.94), [0.48, 0.04, 0.06, 0.62, 0.12], [0.56, 0.38, 0.95, 0.62, 0.08], across(0.6, 0.3, 0.7), across(0.74, 0.16, 0.84), [0.49, 0.6, 0.14, 0.97, 0.1], [0.53, 0.75, 0.9, 0.96, 0.08]] },
    { means: "to ride", s: [[0.72, 0.03, 0.28, 0.13, 0.05], across(0.25, 0.1, 0.9), down(0.33, 0.18, 0.62), down(0.67, 0.18, 0.62), across(0.43, 0.05, 0.95), across(0.61, 0.12, 0.88), down(0.5, 0.12, 0.97), [0.47, 0.64, 0.08, 0.93, 0.1], [0.53, 0.64, 0.93, 0.92, 0.1]] },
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
