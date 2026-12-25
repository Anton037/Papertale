// A glow round a button that swells and fades for as long as it is on. It is painted on a small canvas: a shadow that CSS
// faded cost Firefox a fifth of a level's frame (see portrait.js).
import { sway } from "./sway.js";

const RING = 2, // a clear line round the button, and the light beyond it
  SPREAD = 6,
  BLUR = 18,
  REACH = SPREAD + BLUR;
/** `button` has a canvas.glow in it. `color` is "r,g,b"; `ring`: that of a line round it, if it has one. Returns a
 *  function that turns the glow on (with how many seconds a breath takes, in and out) or, with 0, off. */
export function createGlow(button, color, ring = null) {
  const canvas = button?.querySelector(".glow"),
    g = canvas?.getContext("2d");
  if (!g) return () => {};
  let len = 0,
    going = false,
    began = 0,
    light = null;
  /** The glow at its brightest, in the button's own shape and with nothing over the button itself. */
  function make() {
    const w = button.offsetWidth || 60,
      h = button.offsetHeight || 60,
      round = getComputedStyle(button).borderTopLeftRadius,
      r = round.endsWith("%") ? Math.min(w, h) / 2 : Math.min(parseFloat(round) || 0, w / 2, h / 2);
    const sheet = document.createElement("canvas"),
      s = sheet.getContext("2d");
    sheet.width = w + REACH * 2;
    sheet.height = h + REACH * 2;
    const shape = (grow) => {
      s.beginPath();
      s.roundRect(REACH - grow, REACH - grow, w + grow * 2, h + grow * 2, r + grow);
      s.fill();
    };
    s.shadowColor = s.fillStyle = `rgba(${color},.9)`;
    s.shadowBlur = BLUR;
    s.shadowOffsetX = sheet.width * 2;
    s.translate(-sheet.width * 2, 0); // (only its shadow falls on the sheet)
    shape(SPREAD);
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.shadowColor = "transparent";
    if (ring) {
      s.fillStyle = `rgb(${ring})`;
      shape(RING);
    }
    s.globalCompositeOperation = "destination-out";
    s.fillStyle = "#000";
    shape(0);
    canvas.width = sheet.width;
    canvas.height = sheet.height;
    Object.assign(canvas.style, {
      left: `${(button.clientWidth - sheet.width) / 2}px`,
      top: `${(button.clientHeight - sheet.height) / 2}px`,
    });
    return sheet;
  }
  function paint(now) {
    going = len > 0;
    canvas.classList.toggle("hidden", !going);
    if (!going) return;
    requestAnimationFrame(paint);
    light ??= make();
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.globalAlpha = sway([[0, 0.25], [0.5, 1], [1, 0.25]], len, Math.max(0, now - began) / 1000); // prettier-ignore
    g.drawImage(light, 0, 0);
  }
  return (sec) => {
    len = sec;
    if (!sec || going) return;
    going = true;
    light = null; // (the button may have another size by now)
    began = performance.now();
    requestAnimationFrame(paint);
  };
}
