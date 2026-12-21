// The page builds itself as it opens: its paper stands up out of the book strip by strip, in a quick wave that
// starts at Kit and runs outward, each strip swinging up from lying flat and overshooting a little as a pop-up
// piece does. Nothing waits on it: Kit can move at once, and the wave is past a phone screen's edges in ~0.7 s.
// One clock for the whole page; the level's view (levelView) turns its strips by it.

export const UNFOLD = {
  speed: 0.02, // seconds of delay per world unit away from where the wave starts
  len: 0.4, // how long one strip takes to stand up
  reach: 70, // past this far from the start the page is simply already up when the wave ends
};
const clock = { t: Infinity, x: 0 };

/** Start the wave at x, after `delay` seconds (the page-turn sheet is still sliding away meanwhile). */
export function unfoldFrom(x, delay = 0.2) {
  clock.x = x;
  clock.t = -delay;
}
export function unfoldTick(dt) {
  if (clock.t === Infinity) return;
  clock.t += dt;
  if (clock.t > UNFOLD.reach * UNFOLD.speed + UNFOLD.len) clock.t = Infinity;
}
export const unfolding = () => clock.t !== Infinity;
/** How far up the strip at x stands, 0 (flat in the book) .. 1 (up), with the overshoot of a springing pop-up. */
export function unfoldAt(x) {
  if (clock.t === Infinity) return 1;
  const k = Math.max(0, Math.min(1, (clock.t - Math.abs(x - clock.x) * UNFOLD.speed) / UNFOLD.len));
  if (k <= 0) return 0;
  return 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
}
