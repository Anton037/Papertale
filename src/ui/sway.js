// Movements that repeat, for the few things on the screens that move all the time and are therefore painted on small
// canvases (portrait.js, edge.js) instead of being moved by CSS.

export const inOut = (t) => t * t * (3 - 2 * t),
  out = (t) => 1 - (1 - t) * (1 - t),
  even = (t) => t;
/** The value at `sec` of a movement that repeats every `len` seconds: `keys` are [when (0 to 1), value], eased between. */
export function sway(keys, len, sec, ease = inOut) {
  const at = (((sec / len) % 1) + 1) % 1;
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i],
      [t0, v0] = keys[i - 1];
    if (at <= t1) return v0 + (v1 - v0) * ease((at - t0) / (t1 - t0));
  }
  return keys.at(-1)[1];
}
