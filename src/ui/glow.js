// A glow round a button that swells and fades for as long as it is on. It is painted on a tiny canvas: a shadow that CSS
// faded cost Firefox a fifth of a level's frame (see portrait.js).
import { sway } from "./sway.js";

const N = 64; // the sheet's width and height
/**
 * `canvas` lies over the button and `reach` pixels beyond it; `color` is "r,g,b". Returns a function that turns it on (with
 * how many seconds a breath takes) or, with 0, off.
 */
export function createGlow(canvas, color, reach = 26) {
  const g = canvas?.getContext("2d");
  if (!g) return () => {};
  canvas.width = canvas.height = N;
  canvas.style.inset = `${-reach}px`;
  canvas.style.width = canvas.style.height = `calc(100% + ${reach * 2}px)`;
  let len = 0,
    going = false,
    began = 0,
    glow = null;
  function paint(now) {
    going = len > 0;
    canvas.classList.toggle("hidden", !going);
    if (!going) return;
    requestAnimationFrame(paint);
    if (!glow) {
      // (nothing over the button itself: the glow begins at its edge)
      const wide = canvas.parentElement.offsetWidth || 60,
        edge = wide / (wide + reach * 2);
      glow = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
      glow.addColorStop(0, `rgba(${color},0)`);
      glow.addColorStop(edge * 0.95, `rgba(${color},0)`);
      for (const [k, a] of [[0, 0.95], [0.3, 0.7], [0.6, 0.26], [0.85, 0.05], [1, 0]]) glow.addColorStop(edge + (1 - edge) * k, `rgba(${color},${a})`); // prettier-ignore
    }
    g.clearRect(0, 0, N, N);
    g.globalAlpha = sway([[0, 0.25], [0.5, 1], [1, 0.25]], len, Math.max(0, now - began) / 1000); // prettier-ignore
    g.fillStyle = glow;
    g.fillRect(0, 0, N, N);
  }
  return (sec) => {
    len = sec;
    if (!sec || going) return;
    going = true;
    began = performance.now();
    requestAnimationFrame(paint);
  };
}
