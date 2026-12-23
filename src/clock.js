// The frame clock. The screen shows frames at an even beat, but the times a browser reports for them are not even:
// Firefox rounds them to whole milliseconds (8, 8, 9 on a 120 Hz screen) and others jitter a little. Moving the page
// by those raw times makes everything on it tremble by up to a tenth of its speed, which reads as lag at any frame
// rate. So the clock learns the screen's beat and counts whole beats; what it rounds off it gives back bit by bit,
// so game time never drifts from real time.
const KEEP = 32; // frames the beat is learned from

export function createClock() {
  const seen = new Float64Array(KEEP),
    sorted = new Float64Array(KEEP);
  let n = 0,
    at = 0,
    owed = 0;

  /** The screen's beat in seconds, or 0 while it isn't known. */
  function beat() {
    if (n < KEEP) return 0;
    sorted.set(seen);
    sorted.sort();
    // (the quicker frames tell it: a slow one has waited two beats or more)
    const q = sorted[KEEP >> 2];
    let sum = 0,
      k = 0;
    for (const s of sorted)
      if (s > q * 0.8 && s < q * 1.25) {
        sum += s;
        k++;
      }
    return k >= KEEP / 2 ? sum / k : 0;
  }

  /** The time to move the game by for a frame that came `raw` seconds after the last. */
  function tick(raw) {
    if (!(raw > 0) || raw > 0.1) {
      // a pause or a long hitch: nothing to learn from it, nothing to pay back
      owed = 0;
      return Math.max(0, raw || 0);
    }
    seen[at] = raw;
    at = (at + 1) % KEEP;
    n = Math.min(KEEP, n + 1);
    const b = beat();
    const beats = b ? Math.round(raw / b) : 0;
    if (!beats || Math.abs(raw - beats * b) > Math.max(0.0012, b * 0.2)) {
      owed = 0; // off the beat: take it as it is
      return raw;
    }
    const even = beats * b;
    owed += raw - even;
    const back = owed * 0.05;
    owed -= back;
    return even + back;
  }
  return { tick, beat };
}
