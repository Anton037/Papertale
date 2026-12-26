// The page builds itself as it opens, in the order somebody would make it. First Kit dips its tail and a line of ink
// runs out from its feet to both sides, drawing the way over hill and step (inkline.js). Then the ground stands up to
// that line, and once a bit of ground is there, what belongs on it pops up: the plants and signs first, whoever lives
// there last. So the eye is led along the path Kit will take, and nothing hangs in the air without a floor.
// The line is far faster than Kit runs, so Kit never reaches unbuilt paper, and nothing waits on it: Kit can move at once.
// One clock for the whole page; the level's view (levelView) and the creatures' (foes.js) go by it.

export const UNFOLD = {
  screen: 26, // cells from Kit the steady part of the line covers (a phone screen's half width, and some)
  screenT: 1.05, // ...in this many seconds
  total: 1.5, // seconds until the line has reached the farthest end of the page
  after: 0.2, // how long after the line the ground starts to stand up
  len: 0.5, // how long it takes to (slow start, slow finish: neighbours overlap into one smooth wave)
  things: 0.12, // what stands on it follows its ground by this much
  folk: 0.3, // ...and whoever lives there by this much
  folkLen: 0.34,
};
const clock = { t: Infinity, x: 0, far: 1 };

/** Start at x on a page `width` wide, after `delay` seconds (the page-turn sheet is still sliding away). */
export function unfoldFrom(x, delay = 0.2, width = 200) {
  clock.x = x;
  clock.far = Math.max(1, x, width - x) + 4;
  clock.t = -delay;
}
const END = UNFOLD.total + UNFOLD.after + UNFOLD.len + UNFOLD.folk + UNFOLD.folkLen;
/** Runs the clock on; true on the tick the line sets off (its sound starts with it). */
export function unfoldTick(dt) {
  if (clock.t === Infinity) return false;
  const was = clock.t;
  clock.t += dt;
  if (clock.t > END) clock.t = Infinity;
  return was < 0 && clock.t >= 0;
}
export const unfolding = () => clock.t !== Infinity;
/** When the line gets to x, in seconds after it set off. */
function lineAt(x) {
  const d = Math.abs(x - clock.x),
    { screen, screenT, total } = UNFOLD;
  if (d <= screen) return (screenT * d) / screen;
  return screenT + (total - screenT) * Math.min(1, (d - screen) / Math.max(1, clock.far - screen));
}
/** How far the line has run from where Kit stands, in cells (none before it sets off, all of it once the page is up). */
export function lineTo() {
  if (clock.t <= 0) return 0;
  return clock.t < UNFOLD.screenT ? (UNFOLD.screen * clock.t) / UNFOLD.screenT : Infinity;
}
/** How far up the ground at x stands: 0 (flat in the book) .. 1 (up). */
export function unfoldAt(x) {
  if (clock.t === Infinity) return 1;
  const k = Math.max(0, Math.min(1, (clock.t - lineAt(x) - UNFOLD.after) / UNFOLD.len));
  // (quick off the page and soft at the top; never over it, or the ground would swallow Kit's feet)
  return 1 - (1 - k) ** 2 * (1 + 2 * k);
}
/** Is it time for what stands on the ground at x to pop up? */
export const thingsUp = (x) =>
  clock.t === Infinity || clock.t > lineAt(x) + UNFOLD.after + UNFOLD.len * 0.6 + UNFOLD.things;
/** How far up whoever lives at x stands: 0 .. 1, past it for a moment, and back, as a pop-up piece does. */
export function folkAt(x) {
  if (clock.t === Infinity) return 1;
  const k = Math.max(0, Math.min(1, (clock.t - lineAt(x) - UNFOLD.after - UNFOLD.len - UNFOLD.folk) / UNFOLD.folkLen)),
    b = k - 1;
  return k ? 1 + 2.6 * b * b * b + 1.6 * b * b : 0;
}
