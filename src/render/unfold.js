// The page builds itself as it opens: its paper stands up out of the book strip by strip, in one steady wave that
// starts at Kit and runs outward, each strip swinging up from lying flat and easing up and settling as a pop-up piece
// does. Across the screen the wave takes about 2.4 s (faster than Kit runs, so Kit never reaches unbuilt paper), then
// it hurries on through the parts of the page nobody can see yet; the whole page is up in about three seconds, with
// nothing popping in at once. Nothing waits on it: Kit can move at once. One clock for the whole page; the level's
// view (levelView) turns its strips by it.

export const UNFOLD = {
  screen: 26, // cells from Kit the steady part of the wave covers (a phone screen's half width, and some)
  screenT: 2.4, // ...in this many seconds
  total: 2.8, // seconds until the farthest strip of the page starts to stand up
  len: 0.7, // how long one strip takes to stand up (slow start, slow finish: neighbours overlap into one smooth wave)
};
const clock = { t: Infinity, x: 0, far: 1 };

/** Start the wave at x on a page `width` wide, after `delay` seconds (the page-turn sheet is still sliding away). */
export function unfoldFrom(x, delay = 0.2, width = 200) {
  clock.x = x;
  clock.far = Math.max(1, x, width - x) + 4;
  clock.t = -delay;
}
/** Runs the clock on; true on the tick the wave sets off (its sound starts with it). */
export function unfoldTick(dt) {
  if (clock.t === Infinity) return false;
  const was = clock.t;
  clock.t += dt;
  if (clock.t > UNFOLD.total + UNFOLD.len) clock.t = Infinity;
  return was < 0 && clock.t >= 0;
}
export const unfolding = () => clock.t !== Infinity;
/** When the strip at x starts to stand up, in seconds after the wave starts. */
function startAt(x) {
  const d = Math.abs(x - clock.x),
    { screen, screenT, total } = UNFOLD;
  if (d <= screen) return (screenT * d) / screen;
  return screenT + (total - screenT) * Math.min(1, (d - screen) / Math.max(1, clock.far - screen));
}
/** How far up the strip at x stands, 0 (flat in the book) .. 1 (up), with the overshoot of a springing pop-up. */
export function unfoldAt(x) {
  if (clock.t === Infinity) return 1;
  const k = Math.max(0, Math.min(1, (clock.t - startAt(x)) / UNFOLD.len));
  if (k <= 0) return 0;
  // ease in and out, with the faintest settle at the top as a paper pop-up has
  return k * k * (3 - 2 * k) + 0.1 * Math.sin(Math.PI * k) * k * k;
}
