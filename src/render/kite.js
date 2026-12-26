// On the windy pages somebody on the hills is flying a kite. It has a place of its own on the page like any other sight:
// one comes to it and leaves it behind, and its string runs down to the hand that holds it.
import { ellipsePts } from "./paper.js";
import { shade } from "./snip.js";
import { AI, SHU, SUMI, WASHI, crest } from "./motifs.js";

/** Where each page's kite is looked for (share of the page's width), and its colour. */
export const KITES = { "1-1": [0.4, SHU], "1-5": [0.47, AI], "2-1": [0.42, SHU], "2-3": [0.22, AI] };
const UP = [3.3, 5.3]; // from the hand to the kite

/** `clear(x)`: how far the next tree or sight is from there. `o` gathers what it is made of: { cut, piece() }. */
export function flyKite(o, { id, W, ridge, clear }) {
  if (!KITES[id]) return;
  const [share, color] = KITES[id];
  // the most open bit of hill near there
  let x = share * W,
    room = -Infinity;
  for (let a = x - 12; a <= share * W + 12; a += 1) {
    const free = Math.min(4, clear(a)) - Math.abs(a - share * W) * 0.02;
    if (free > room) ((room = free), (x = a));
  }
  const y = ridge(x) - 0.12,
    hand = [x + 0.42, y + 1.16];
  // a child in a short coat, leaning back against the pull (its feet are behind the edge of the hill)
  const add = (pts, c, z) => o.cut.add(pts.map(([a, b]) => [x + a, y + b]), c, z, 0); // prettier-ignore
  const coat = color === SHU ? AI : SHU;
  for (const f of [-0.17, 0.05]) add([[f - 0.02, -0.3], [f + 0.12, -0.3], [f + 0.1, 0.3], [f - 0.02, 0.3]], "#e2bd98", -0.03); // prettier-ignore
  add([[-0.3, 0.2], [0.24, 0.2], [0.12, 0.82], [-0.24, 0.82]], coat, -0.02); // prettier-ignore
  add([[-0.29, 0.44], [0.2, 0.44], [0.18, 0.54], [-0.28, 0.54]], WASHI, -0.018); // prettier-ignore
  add([[0, 0.66], [0.06, 0.8], [0.46, 1.2], [0.5, 1.12]], shade(coat, 0.85), -0.016); // prettier-ignore
  add(ellipsePts(-0.1, 1.02, 0.2, 0.21, 12), "#ecc9a4", -0.015);
  add([[-0.31, 1.02], [-0.3, 1.2], [-0.12, 1.29], [0.08, 1.2], [0.02, 1.12], [-0.16, 1.14], [-0.22, 0.96]], SUMI, -0.013); // prettier-ignore
  add(ellipsePts(-0.16, 1.33, 0.07, 0.08, 8), SUMI, -0.014);

  // its string turns about the hand...
  const L = Math.hypot(...UP),
    rest = Math.atan2(UP[1], UP[0]),
    sway = (t) => Math.sin(t * 0.37) * 0.09 + Math.sin(t * 0.83 + 1) * 0.035;
  const line = o.piece(...hand, 0.02),
    under = [],
    over = [];
  for (let i = 0; i <= 8; i++) {
    const k = i / 8,
      sag = -0.32 * Math.sin(k * Math.PI);
    under.push([k * L, sag - 0.02]);
    over.push([k * L, sag + 0.02]);
  }
  line.cut.add([...under, ...over.reverse()], "#75655c", 0, 0);
  line.move = (t, m) => (m.rotation.z = rest + sway(t));
  // ...and the kite stands at the end of it: six corners, a crest, and two tails
  const kite = o.piece(hand[0] + UP[0], hand[1] + UP[1], 0.05),
    six = (k) => [[0, -1.12 * k], [0.8 * k, -0.6 * k], [0.8 * k, 0.6 * k], [0, 1.12 * k], [-0.8 * k, 0.6 * k], [-0.8 * k, -0.6 * k]]; // prettier-ignore
  for (const f of [-1, 1])
    kite.cut.add([[f * 0.3, -0.9], [f * 0.42, -0.82], [f * 0.56, -1.7], [f * 0.42, -2.5], [f * 0.32, -2.5], [f * 0.44, -1.7]], f > 0 ? color : WASHI, -0.01, 0); // prettier-ignore
  kite.cut.add(six(1), SUMI, 0, 0);
  kite.cut.add(six(0.94), color, 0.01, 0);
  kite.cut.add(ellipsePts(0, 0, 0.56, 0.56, 20), WASHI, 0.02, 0);
  crest((pts, c, z) => kite.cut.add(pts, c, z, 0), 0, 0, 0.42, color, 0.03);
  kite.move = (t, m) => {
    const a = rest + sway(t);
    m.position.x = hand[0] + Math.cos(a) * L;
    m.position.y = hand[1] + Math.sin(a) * L;
    m.rotation.z = -0.2 + sway(t) * 1.6 + Math.sin(t * 1.9) * 0.04;
  };
}
