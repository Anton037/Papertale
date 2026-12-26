// Greed. Whoever swings and swings without an opening is read, by everybody at once: each blow that meets a guard or
// nothing at all makes the next one worse, and only a parry, a clean way out or a moment's patience makes it better.
// The fighters ask for it (`greed`) wherever they decide how to answer a blow.
export const GREED = {
  most: 4,
  cools: 0.9, // seconds for each step of it, once Kit's tail is still
  after: 0.7, // ...and how long that takes to count
};

/** How greedy Kit has been, 0 .. 4. */
export function greed(G) {
  const g = G.greed;
  if (!g) return 0;
  return Math.max(0, g.n - Math.max(0, G.t - g.at - GREED.after) / GREED.cools);
}
/** A blow that nobody had left an opening for. */
export function spam(G, n = 1) {
  G.greed = { n: Math.min(GREED.most, greed(G) + n), at: G.t };
}
/** An attack was answered as it should be: all is forgiven. */
export const patient = (G) => (G.greed = null);
