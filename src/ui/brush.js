// Strokes of a wet brush for the screens: the stroke that wipes one scene away for the next, the blot a fall ends in,
// the ring on the results card. All are small SVG shapes drawn here;
// what moves only slides or grows, so a phone can leave it to its graphics chip.
import { rng } from "../render/paper.js";

const n1 = (v) => Math.round(v * 10) / 10;
const url = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

/** One wide stroke, 200 x 40, its two ends run out into bristles: `n` hairs, up to `long`. As a CSS image. */
export function strokeImage(color, seed = 1, n = 15, long = 16) {
  const q = rng(seed);
  const end = (x, out) =>
    Array.from({ length: n * 2 + 1 }, (_, i) => {
      const y = (i / (n * 2)) * 40,
        round = 5 * Math.pow(Math.abs(i / n - 1), 2);
      return [x + out * ((i % 2 ? 2 + q() * long : 0) - round), y];
    });
  const pts = [...end(20, -1), ...end(180, 1).reverse()];
  // (dry streaks where the hairs parted, towards the end of the stroke)
  let streaks = "";
  for (let i = 0; i < 5; i++) {
    const y = 4 + q() * 32,
      x = 166 + q() * 12;
    streaks += `<path d="M${n1(x)} ${n1(y)}L200 ${n1(y - 0.4)}V${n1(y + 0.5)}Z" fill="#000"/>`;
  }
  return url(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 40" preserveAspectRatio="none"><mask id="m"><rect width="200" height="40" fill="#fff"/>${streaks}</mask><path mask="url(#m)" fill="${color}" d="M${pts.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L")}Z"/></svg>`,
  );
}

/** A blot, 100 x 100, with runs and drops round its rim: solid out to 34 from the middle. */
export function blotImage(color, seed = 5) {
  const q = rng(seed),
    n = 44,
    pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      r = 35 + q() * 3 + (i % 5 === 2 ? q() * 11 : 0);
    pts.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r]);
  }
  const mid = (a, b) => `${n1((a[0] + b[0]) / 2)} ${n1((a[1] + b[1]) / 2)}`;
  let d = `M${mid(pts[n - 1], pts[0])}`;
  pts.forEach((p, i) => (d += `Q${n1(p[0])} ${n1(p[1])} ${mid(p, pts[(i + 1) % n])}`));
  let drops = "";
  for (let i = 0; i < 9; i++) {
    const a = q() * Math.PI * 2,
      r = 42 + q() * 6;
    drops += `<circle cx="${n1(50 + Math.cos(a) * r)}" cy="${n1(50 + Math.sin(a) * r)}" r="${n1(0.5 + q() * 1.3)}"/>`;
  }
  return url(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="${color}"><path d="${d}Z"/>${drops}</g></svg>`,
  );
}

/**
 * A ring drawn in one breath (an enso), closed as far as `k` (0..1). The brush is full where it starts and dry where it
 * ends: three hairs of ink side by side, the outer ones giving out first.
 */
export function ensoSVG(k, label = "") {
  const hair = (r, w, share, o) => {
    const c = 2 * Math.PI * r,
      on = c * Math.max(0.02, Math.min(1, k * share));
    return `<circle r="${r}" stroke-width="${w}" opacity="${o}" stroke-dasharray="${n1(on)} ${n1(c + 9)}" style="--c:${n1(on)}"/>`;
  };
  return `<svg class="enso${k >= 1 ? " full" : ""}" viewBox="-60 -60 120 120" aria-hidden="true"><g fill="none" stroke-linecap="round" transform="rotate(118)">${hair(45, 9, 0.985, 1)}${hair(50, 3, 0.9, 0.85)}${hair(39.5, 2.4, 0.82, 0.8)}${hair(52.6, 1, 0.68, 0.7)}</g>${label ? `<text y="7" text-anchor="middle">${label}</text>` : ""}</svg>`;
}
