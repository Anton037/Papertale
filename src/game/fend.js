// A blow that does nothing is never just swallowed: whoever it was meant for turns it aside, and shows it. `fend` notes on
// the creature where the blow came from and how high, for the look of it (render/inkfolk.js and render/bosses.js raise the
// weapon, a forearm or a wing to exactly there), and sends the event that brings the spark and the sound. Nothing in a
// fight is decided by it.
const ABOVE = new Set(["stomp", "bounce", "dive"]);
const LOW = new Set(["low", "under", "rise"]),
  HIGH = new Set(["over", "blot", "wheel"]);
const TURN = ["mid", "high", "low"]; // blow after blow, the guard goes somewhere else each time
const UP = { mid: 0.62, high: 0.88, low: 0.34, over: 1.08 };
export const AGAIN = 0.9; // blows closer together than this are met in one flurry

/** `quiet`: noted only, because something else tells of it. */
export function fend(G, e, how, quiet = false) {
  const h = G.hero,
    side = Math.sign(h.x - e.x) || -(e.face || 1),
    was = e.fend,
    n = was && G.t - was.t < AGAIN ? was.n + 1 : 0,
    move = h.atk?.move;
  const at = ABOVE.has(how)
    ? "over"
    : n === 0 && LOW.has(move)
      ? "low"
      : n === 0 && HIGH.has(move)
        ? "high"
        : TURN[n % 3];
  e.fend = { t: G.t, n, at, side };
  if (quiet) return;
  const w = e.w || 0.8,
    tall = e.h || 1.6;
  G.emit("clash", {
    x: e.x + side * (at === "over" ? 0.1 : 0.2 + w * 0.5),
    y: e.y + tall * UP[at],
    side,
    at,
    n,
  });
}

/** A blow through somebody who isn't there any more (or not yet): it cuts the air, and that shows too. */
export function missed(G, e) {
  if (G.t - (e.missT ?? -9) < 0.12) return;
  e.missT = G.t;
  const h = G.hero;
  // (a Guardian gone into the dark: where the blow was, not where it is hiding)
  if (e.aimH) G.emit("missed", { x: h.x + h.face * 1.3, y: h.y + 0.7, dir: h.face, smoke: true });
  else G.emit("missed", { x: e.x, y: e.y + (e.h || 1.2) * 0.55, dir: h.face, smoke: e.kind === "shade" });
}
