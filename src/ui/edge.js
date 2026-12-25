// The edges of the screen: they darken with every beat of the last heart, and torn ink flashes along the side a hit came
// from. All of it is soft, so it is painted on a tiny sheet that the browser stretches over the screen. As a gradient of
// the screen's own size that CSS faded, the beating edge alone cost Firefox as much in every frame as the whole level,
// and that in the hardest moments of a fight.
import { out, sway } from "./sway.js";

const W = 96,
  H = 44,
  FLASH = 0.55, // seconds
  BEAT = [[0, 0.55], [0.15, 1], [0.45, 0.8], [1, 0.55]]; // prettier-ignore

// where each gradient sits and how far it reaches (parts of the screen), and its colours from the middle outward
const LOW = { at: [0.5, 0.5], reach: [0.75, 0.7], ink: [[0.62, "rgba(110,24,44,0)"], [1, "rgba(110,24,44,.28)"]] }; // prettier-ignore
const BLOOD = [[0, "rgba(186,40,52,.55)"], [0.6, "rgba(120,20,40,.18)"], [1, "rgba(120,20,40,0)"]]; // prettier-ignore
const SIDES = {
  left: { at: [0, 0.5], reach: [0.22, 0.7], ink: BLOOD },
  right: { at: [1, 0.5], reach: [0.22, 0.7], ink: BLOOD },
  below: { at: [0.5, 1], reach: [0.7, 0.26], ink: [[0, "rgba(70,30,110,.6)"], [0.6, "rgba(40,20,70,.2)"], [1, "rgba(40,20,70,0)"]] }, // prettier-ignore
};

export function createEdge(canvas) {
  const g = canvas.getContext("2d");
  canvas.width = W;
  canvas.height = H;
  let low = false,
    shown = 0, // how far the beating edge has come in (0 to 1)
    side = null,
    flash = 0,
    beat = 0,
    last = 0,
    going = false;
  function lay({ at, reach, ink }, alpha) {
    const rx = reach[0] * W,
      ry = reach[1] * H,
      x = at[0] * W,
      y = at[1] * H;
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [k, c] of ink) grad.addColorStop(k, c);
    g.setTransform(rx, 0, 0, ry, x, y);
    g.globalAlpha = alpha;
    g.fillStyle = grad;
    g.fillRect(-x / rx, -y / ry, W / rx, H / ry);
  }
  function paint(now) {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = now;
    shown = Math.max(0, Math.min(1, shown + (low ? dt : -dt) / 0.6));
    flash = Math.max(0, flash - dt);
    beat += dt;
    going = low || shown > 0 || flash > 0;
    canvas.classList.toggle("hidden", !going);
    if (!going) return;
    requestAnimationFrame(paint);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    if (shown > 0) lay(LOW, shown * sway(BEAT, 0.9, beat));
    if (flash > 0) lay(SIDES[side], 1 - out(1 - flash / FLASH));
  }
  function go() {
    if (going || !g) return;
    going = true;
    last = performance.now();
    requestAnimationFrame(paint);
  }
  return {
    /** Kit is down to the last heart (or not any more). */
    beat(on) {
      if (on === low) return;
      low = on;
      if (on) beat = 0;
      go();
    },
    /** A hit came from the "left", the "right" or from "below". */
    hit(from) {
      side = from;
      flash = FLASH;
      go();
    },
  };
}
