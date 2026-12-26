// Kit's portrait on the title: tail, ears and eye never rest, and by night, by the player's own clock, it has dozed off,
// with a slow breath, the eye shut and a bubble at its nose.
// The line to press breathes below it. Both are painted on small canvases of their own. As a picture whose parts CSS turned, Kit cost Firefox more than the whole
// page behind it: whatever the browser itself turns there has everything round it put together twice in every frame.
import { foxParts } from "./art.js";
import { even, out, sway } from "./sway.js";

const W = 28, // the portrait's own measures: x from -16, y (down) from -21.5
  H = 24,
  LEFT = 16,
  TOP = 21.5,
  ROOM = 5; // left free on every side, for a swinging tail and the shadow
const TAU = Math.PI * 2;

const WAG = [[0, -5], [0.3, 9], [0.52, -3], [0.74, 7], [1, -5]], // prettier-ignore
  FLICK = [[0, 0], [0.8, 0], [0.84, -19], [0.88, 5], [0.91, -11], [0.95, 2], [1, 0]], // prettier-ignore
  WINK = [[0, 1], [0.94, 1], [0.965, 0.1], [0.975, 0.1], [1, 1]], // prettier-ignore
  NOD = [[0, 0], [0.48, -1.5], [0.54, 2], [1, 0]], // prettier-ignore
  NOD_TALL = [[0, 1], [0.48, 1.02], [0.54, 0.98], [1, 1]], // prettier-ignore
  DOZE = [[0, 3], [0.5, 4], [1, 3]], // prettier-ignore
  DOZE_TALL = [[0, 0.97], [0.5, 1.02], [1, 0.97]], // prettier-ignore
  SNOOZE = [[0, 0.25], [0.5, 1.15], [1, 0.25]]; // prettier-ignore

/** How each part stands at `sec`: [the point it turns about, degrees, how tall]. */
export const pose = (sec, late) => ({
  all: late
    ? [-2, 2.5, sway(DOZE, 5.2, sec), sway(DOZE_TALL, 5.2, sec)]
    : [-2, 2.5, sway(NOD, 4.6, sec), sway(NOD_TALL, 4.6, sec)],
  tail: [-5, -1.5, sway(WAG, late ? 10.4 : 3.4, sec), 1],
  ear: [3, -13.8, sway(FLICK, 5.3, sec, out), 1],
  far: [0, -14, sway(FLICK, 7.9, sec + 2.1, out), 1],
  eye: [3.5, -11.9, 0, late ? 0.12 : sway(WINK, 4.1, sec, even)],
});

/**
 * Let a line of text breathe (fade to `low` and back, every `len` seconds) for as long as it is on the screen: written once
 * on a canvas laid over it. The text itself stays where it is, unseen, for whoever has the page read to them.
 */
export function breathe(el, len = 2.2, low = 0.6) {
  const canvas = document.createElement("canvas"),
    ink = document.createElement("canvas"),
    g = canvas.getContext("2d"),
    words = el.textContent;
  if (!g) return;
  const css = getComputedStyle(el),
    font = `400 ${css.fontSize} ${css.fontFamily}`,
    color = css.color;
  el.append(canvas);
  el.classList.add("painted");
  const EDGE = 12; // room for the shadow
  function write() {
    const dense = Math.min(3, devicePixelRatio || 1),
      w = el.clientWidth + EDGE * 2,
      h = el.clientHeight + EDGE * 2;
    canvas.width = ink.width = Math.ceil(w * dense);
    canvas.height = ink.height = Math.ceil(h * dense);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const s = ink.getContext("2d");
    s.setTransform(dense, 0, 0, dense, 0, 0);
    s.font = font;
    s.textAlign = "center";
    s.textBaseline = "alphabetic";
    const m = s.measureText(words),
      y = h / 2 + ((m.fontBoundingBoxAscent ?? 16) - (m.fontBoundingBoxDescent ?? 4)) / 2;
    s.fillStyle = color;
    // (the same two shadows as the line above it: main.css)
    for (const [blur, down, dark] of [
      [8, 2, "rgba(0,0,0,.9)"],
      [2, 0, "#2c1f2e"],
    ]) {
      // prettier-ignore
      s.shadowColor = dark;
      s.shadowBlur = blur * dense;
      s.shadowOffsetY = down * dense;
      s.fillText(words, w / 2, y);
    }
  }
  const began = performance.now();
  function paint(now) {
    if (!el.isConnected) {
      removeEventListener("resize", write);
      return;
    }
    requestAnimationFrame(paint);
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (!ink.width || !ink.height) return;
    g.globalAlpha = sway([[0, 1], [0.5, low], [1, 1]], len, Math.max(0, now - began) / 1000); // prettier-ignore
    g.drawImage(ink, 0, 0);
  }
  write();
  // (the lettering may still be on its way)
  document.fonts?.ready.then(write);
  addEventListener("resize", write);
  requestAnimationFrame(paint);
}

/**
 * Keep Kit's portrait moving inside `box` for as long as that is on the screen. `poke()` of what it returns makes Kit jump
 * (and wakes it, if it had dozed off).
 */
export function livePortrait(box, late) {
  const canvas = document.createElement("canvas"),
    g = canvas.getContext("2d"),
    shade = document.createElement("canvas");
  if (!g) return;
  box.append(canvas);
  const parts = foxParts().map(({ limb, color, d }) => ({ limb, color, path: new Path2D(d) }));
  let k = 0; // canvas pixels to one of the portrait's own
  const middle = (c) => c.setTransform(k, 0, 0, k, (LEFT + ROOM) * k, (TOP + ROOM) * k);
  function size() {
    const wide = Math.min(box.clientWidth, (box.clientHeight * W) / H) / W,
      dense = Math.min(3, devicePixelRatio || 1);
    k = wide * dense;
    canvas.width = shade.width = Math.ceil((W + ROOM * 2) * k);
    canvas.height = shade.height = Math.ceil((H + ROOM * 2) * k);
    canvas.style.width = `${canvas.width / dense}px`;
    canvas.style.height = `${canvas.height / dense}px`;
    // the soft shadow is made once: the parts are drawn off the sheet, and only their shadow falls on it
    const s = shade.getContext("2d");
    const whole = new Path2D();
    for (const p of parts) whole.addPath(p.path);
    s.shadowColor = "rgba(20,10,30,.5)";
    s.shadowBlur = 10 * dense;
    s.shadowOffsetX = shade.width * 2;
    s.shadowOffsetY = 5 * dense;
    s.setTransform(k, 0, 0, k, (LEFT + ROOM) * k - shade.width * 2, (TOP + ROOM) * k);
    s.fill(whole);
  }
  const turn = ([x, y, deg, tall]) => {
    g.translate(x, y);
    g.rotate((deg * TAU) / 360);
    g.scale(1, tall);
    g.translate(-x, -y);
  };
  const began = performance.now();
  let poked = -9;
  function paint(now) {
    if (!box.isConnected) {
      removeEventListener("resize", size);
      return;
    }
    requestAnimationFrame(paint);
    if (!k) return;
    const sec = Math.max(0, now - began) / 1000,
      asleep = late && sec - poked > 3.5,
      at = pose(sec, asleep),
      p = Math.min(1, (sec - poked) / 0.75);
    if (p < 1) {
      // up it goes, once round with the tail, and down on its feet
      const up = Math.sin(Math.min(1, p / 0.62) * Math.PI),
        land = p > 0.62 ? Math.sin(((p - 0.62) / 0.38) * Math.PI) : 0;
      at.all = [at.all[0], at.all[1], at.all[2] - up * 7, 1 + up * 0.08 - land * 0.1];
      at.tail[2] += Math.sin(p * 22) * 26 * (1 - p);
      at.ear[2] -= 16 * (1 - p);
      at.far[2] -= 12 * (1 - p);
      at.lift = up * 4;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    middle(g);
    if (at.lift) g.translate(0, -at.lift);
    turn(at.all);
    g.drawImage(shade, -LEFT - ROOM, -TOP - ROOM, shade.width / k, shade.height / k);
    for (const { limb, color, path } of parts) {
      g.fillStyle = color;
      if (!limb) {
        g.fill(path);
        continue;
      }
      g.save();
      turn(at[limb]);
      g.fill(path);
      g.restore();
    }
    if (!asleep) return;
    g.globalAlpha = 0.75;
    g.fillStyle = "#cfeaff";
    g.beginPath();
    g.arc(9 + 2 * sway(SNOOZE, 5.2, sec), -9.6 + 0.4 * sway(SNOOZE, 5.2, sec), 2 * sway(SNOOZE, 5.2, sec), 0, TAU);
    g.fill();
    g.globalAlpha = 1;
  }
  size();
  addEventListener("resize", size);
  requestAnimationFrame(paint);
  return { poke: () => (poked = (performance.now() - began) / 1000) };
}
