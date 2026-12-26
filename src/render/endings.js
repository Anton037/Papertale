// What is written on the last page: the seven endings Wick tried, each on a torn strip of paper and crossed out, and at
// the end of the road the start of an eighth, written on the page itself, that never got any further. When the Hush has
// heard everything, the rest of it writes itself over whoever is standing there.
import * as GFX from "../engine/index.js";
import { clamp } from "./origami.js";
import { rng } from "./paper.js";

const FONT = '64px "Zen Antique", serif',
  W = 1024,
  ROW = 116, // one line of writing in the picture they are all painted in, in pixels
  TALL = 1.02; // ...and on the page, in cells
/** How the last of them goes on. */
export const LAST_LINE = "And then somebody read to it.";
const INK = "#241a30";

export function createEndings(root, G, { won = false } = {}) {
  const { lines } = G.def,
    floorAt = (x) => {
      const y = [...Array(G.L.h).keys()].reverse().find((k) => G.L.cells[k * G.L.w + Math.floor(x)] === "#");
      return (y ?? 2) + 1;
    };
  const c = document.createElement("canvas");
  c.width = W;
  c.height = ROW * (lines.length + 1);
  const g = c.getContext("2d"),
    r = rng(31);
  g.font = FONT;
  g.textBaseline = "middle";
  const wide = [];
  const write = (text, i, crossed) => {
    const y = (i + 0.5) * ROW,
      w = Math.min(W - 20, g.measureText(text).width + 70);
    wide[i] = w;
    if (crossed) {
      // the strip it was torn off on
      g.beginPath();
      g.moveTo(8, y - 44 + r() * 6);
      for (let x = 8; x < w; x += 26) g.lineTo(x, y - 47 + r() * 7);
      for (let k = 0; k <= 5; k++) g.lineTo(w - r() * 14, y - 42 + k * 17);
      for (let x = w; x > 8; x -= 26) g.lineTo(x, y + 47 - r() * 7);
      for (let k = 0; k <= 5; k++) g.lineTo(6 + r() * 12, y + 42 - k * 17);
      g.closePath();
      g.fillStyle = "#f6e7c4";
      g.strokeStyle = "#8d7550";
      g.lineWidth = 3;
      g.fill();
      g.stroke();
    }
    g.fillStyle = INK;
    g.fillText(text, 34, y + 3);
    if (!crossed) return;
    // ...and what Wick thought of it: a stroke or two of the brush right through
    for (let k = 0; k < (i % 3 ? 1 : 2); k++) {
      const lean = (r() - 0.5) * 26,
        up = k ? 15 : -2;
      g.beginPath();
      g.moveTo(20, y + up + lean - 5);
      g.quadraticCurveTo(w * 0.5, y + up - lean - 13, w - 24, y + up + lean * 0.3 - 1);
      g.quadraticCurveTo(w * 0.5, y + up - lean + 4, 20, y + up + lean + 6);
      g.fillStyle = "#3a2d57";
      g.fill();
    }
  };
  lines.forEach((l, i) => write(l.text, i, i < lines.length - 1));
  // (the last one trails off into a blot)
  const n = lines.length - 1,
    end = wide[n] - 22,
    mid = (n + 0.5) * ROW;
  if (!won) {
    g.fillStyle = INK;
    for (const [dx, dy, s] of [
      [4, 20, 5],
      [22, 12, 9],
      [47, 2, 25],
      [58, -10, 16],
      [38, 16, 15],
      [84, 20, 7],
      [70, 24, 4],
    ]) {
      g.beginPath();
      g.arc(end + dx, mid + dy, s, 0, 7);
      g.fill();
    }
    // (and two drops ran down from it)
    for (const [dx, w, l] of [
      [42, 7, 50],
      [56, 5, 36],
    ])
      g.fillRect(end + dx, mid, w, l);
    wide[n] += 100;
  }
  write(LAST_LINE, n + 1, false);
  const tex = new GFX.Texture(c, { anisotropy: 4 }),
    pos = [],
    uv = [],
    ix = [];
  const rows = c.height / ROW;
  const lay = (i, x, y, lean) => {
    const w = (wide[i] / ROW) * TALL,
      a = pos.length / 3;
    for (const [u, v] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ]) {
      pos.push(x + u * w - v * TALL * lean, y + v * TALL + u * w * lean, -0.95 - i * 0.004);
      uv.push(((u + 0.5) * wide[i]) / W, 1 - (i + 0.5 - v) / rows);
    }
    ix.push(a, a + 1, a + 2, a, a + 2, a + 3);
  };
  lines.forEach((l, i) => {
    if (won && i === n) return lay(n + 1, l.x + 3, floorAt(l.x) + 3, 0);
    lay(
      i,
      l.x,
      floorAt(l.x) + (i === n ? 2.2 : 2.5 + (i % 2) * 0.75),
      i === n ? 0 : (i % 2 ? 1 : -1) * (0.03 + (i % 3) * 0.018),
    );
  });
  const make = (p, t, k) => {
    const geo = new GFX.Geometry();
    geo.setAttribute("position", new GFX.Attribute(p, 3));
    geo.setAttribute("uv", new GFX.Attribute(t, 2));
    geo.setIndex(k);
    const m = new GFX.Mesh(
      geo,
      new GFX.UnlitMaterial({ map: tex, transparent: true, side: GFX.DOUBLE, depthWrite: false }),
    );
    root.add(m);
    return m;
  };
  make(new Float32Array(pos), new Float32Array(uv), ix);

  // the line that writes itself, a little faster than a hand could: it soaks into the paper from the left
  const COLS = 40,
    long = (wide[n + 1] / ROW) * TALL * 1.15,
    high = TALL * 1.15;
  let line = null,
    dyes = null;
  if (!won) {
    const p = [],
      t = [],
      k = [];
    for (let i = 0; i <= COLS; i++)
      for (const v of [0, 1]) {
        p.push((i / COLS) * long, v * high, 0);
        t.push(((i / COLS) * wide[n + 1]) / W, 1 - (n + 2 - v) / rows);
        const o = i * 2 + v;
        if (i < COLS) k.push(...(v ? [o, o + 1, o + 2] : [o, o + 2, o + 1]));
      }
    line = make(new Float32Array(p), new Float32Array(t), k);
    dyes = new GFX.Attribute(new Float32Array((COLS + 1) * 8).fill(1), 4);
    line.geometry.setAttribute("color", dyes);
    line.material.vertexColors = true;
    line.visible = false;
  }
  let since = -1;
  return {
    onEvent(e) {
      if (e.type !== "hushHeld" || !line) return;
      since = 0;
      line.visible = true;
      line.position.set((G.hero.x + G.hush.x) / 2 - long / 2, G.def.hush.floor + 3.5, -0.4);
    },
    update(dt) {
      if (since < 0 || since > 4) return;
      since += dt;
      const at = ((since - 0.6) / 2.4) * (COLS + 6);
      for (let i = 0; i <= COLS; i++)
        for (const v of [0, 1]) dyes.array[(i * 2 + v) * 4 + 3] = clamp((at - i) / 5, 0, 1);
      dyes.changed();
    },
  };
}
