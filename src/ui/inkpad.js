// The title's empty page: a finger or the mouse drawn across it leaves a brush stroke, which the paper drinks after a moment.
// Close a circle in one go, as a brush master does to end the day (an enso), and it turns to gold leaf and sheds petals.
// It paints only while there is ink on the page: nothing runs behind a title nobody draws on.
const LIFE = 2.6, // seconds until a stroke has soaked away
  GOLD = 1.5, // ...and longer for a circle
  MOVES = 14; // pixels a finger may wander and still be a tap
const PETALS = ["#f6bccb", "#f0aabf", "#fbd3dc", "#ffd98a"];

/** Is this stroke (points { x, y }) one round trip that ends about where it began? */
export function isCircle(pts) {
  if (pts.length < 10) return false;
  let x = 0,
    y = 0;
  for (const p of pts) ((x += p.x / pts.length), (y += p.y / pts.length));
  const far = pts.map((p) => Math.hypot(p.x - x, p.y - y)),
    r = far.reduce((a, b) => a + b, 0) / far.length;
  if (r < 34 || far.some((d) => d < r * 0.5 || d > r * 1.6)) return false;
  let turned = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = Math.atan2(pts[i - 1].y - y, pts[i - 1].x - x),
      b = Math.atan2(pts[i].y - y, pts[i].x - x);
    turned += Math.atan2(Math.sin(b - a), Math.cos(b - a));
  }
  return Math.abs(turned) > 5.2 && Math.abs(turned) < 9;
}

/**
 * Let the screen `el` be drawn on. `onTap(e)`: a press that drew nothing was let go; `onStroke(k)`: a new stroke has begun or
 * gone on for a while; `onCircle()`. Returns what takes it all away again.
 */
export function createInkpad(el, { onTap, onStroke, onCircle }) {
  const canvas = document.createElement("canvas"),
    g = canvas.getContext("2d");
  canvas.className = "inkpad";
  canvas.setAttribute("aria-hidden", "true");
  el.prepend(canvas);
  let k = 1,
    strokes = [],
    bits = [],
    now = null, // the stroke being drawn
    press = null,
    raf = 0,
    last = 0;
  function size() {
    // (ink has soft edges: three pixels for every four are plenty)
    k = Math.min(1.5, (devicePixelRatio || 1) * 0.75);
    canvas.width = Math.ceil(innerWidth * k);
    canvas.height = Math.ceil(innerHeight * k);
  }
  const wake = () => {
    if (raf || !g) return;
    last = performance.now();
    raf = requestAnimationFrame(paint);
  };
  function paint(t) {
    const dt = Math.min(0.05, Math.max(0, t - last) / 1000);
    last = t;
    raf = 0;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, innerWidth, innerHeight);
    g.lineCap = "round";
    for (const s of strokes) {
      s.gold = s.round ? Math.min(1, s.gold + dt * 3.5) : 0;
      // (what is still being drawn stays wet much longer)
      for (const p of s.pts) p.age += (s === now ? 0.2 : 1 / (s.round ? GOLD : 1)) * dt;
      while (s.pts.length && s.pts[0].age > LIFE) s.pts.shift();
      // the whole stroke in one colour, thinner where the brush was quick and where the paper has drunk most of it
      const lay = (color, grow, dx) => {
        g.strokeStyle = color;
        for (let i = 1; i < s.pts.length; i++) {
          const a = s.pts[i - 1],
            b = s.pts[i],
            dry = 1 - (b.age / LIFE) ** 3,
            w = b.w * dry * grow;
          if (w < 0.4) continue;
          g.lineWidth = w;
          g.beginPath();
          g.moveTo(a.x + dx, a.y + dx);
          g.lineTo(b.x + dx, b.y + dx);
          g.stroke();
        }
      };
      lay("rgba(255,244,220,.42)", 1.35, 0);
      lay("#1b1424", 1, 0);
      if (s.gold) {
        g.globalAlpha = s.gold;
        lay("#e9ae3a", 0.92, 0);
        lay("#ffe39a", 0.3, -1.5);
        g.globalAlpha = 1;
      }
    }
    strokes = strokes.filter((s) => s.pts.length || s === now);
    for (const b of bits) {
      b.age += dt;
      b.vy += 60 * dt;
      b.vx *= 1 - 1.6 * dt;
      b.vy *= 1 - 1.6 * dt;
      b.x += (b.vx + Math.sin(b.age * 4 + b.turn) * 26) * dt;
      b.y += b.vy * dt;
      const open = Math.min(1, b.age * 6) * Math.min(1, (b.life - b.age) * 2);
      if (!(open > 0)) continue;
      g.save();
      g.translate(b.x, b.y);
      g.rotate(b.turn + b.age * b.spin);
      g.scale(open, open * (0.45 + 0.55 * Math.abs(Math.cos(b.age * 3 + b.turn))));
      g.fillStyle = b.color;
      g.beginPath();
      g.moveTo(-b.size, 0);
      g.quadraticCurveTo(0, -b.size * 0.8, b.size, -b.size * 0.15);
      g.lineTo(b.size * 0.75, 0);
      g.lineTo(b.size, b.size * 0.15);
      g.quadraticCurveTo(0, b.size * 0.8, -b.size, 0);
      g.fill();
      g.restore();
    }
    bits = bits.filter((b) => b.age < b.life);
    if (strokes.length || bits.length) raf = requestAnimationFrame(paint);
  }
  const down = (e) => {
    if (press || e.button > 0) return;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, drew: false, far: 0, t: e.timeStamp };
  };
  const move = (e) => {
    if (!press || e.pointerId !== press.id) return;
    const x = e.clientX,
      y = e.clientY;
    if (!press.drew) {
      if (Math.hypot(x - press.x, y - press.y) < MOVES) return;
      press.drew = true;
      now = { pts: [{ x: press.x, y: press.y, w: 3, age: 0 }], round: false, gold: 0 };
      strokes.push(now);
      onStroke?.(1);
      wake();
    }
    // (every place the finger has been since the last frame: a quick curve stays a curve)
    for (const q of e.getCoalescedEvents?.() ?? [e]) add(q.clientX, q.clientY);
    if (press.far > 260) {
      press.far = 0;
      onStroke?.(0.5);
    }
  };
  function add(x, y) {
    const a = now.pts.at(-1),
      d = Math.hypot(x - a.x, y - a.y);
    if (d < 3) return;
    press.far += d;
    const wide = 7 + 15 / (1 + d * 0.09);
    now.pts.push({ x, y, w: a.w + (wide - a.w) * 0.3, age: 0 });
    if (now.pts.length > 400) now.pts.shift();
  }
  const up = (e) => {
    if (!press || e.pointerId !== press.id) return;
    const { drew } = press,
      s = now;
    press = now = null;
    if (e.type === "pointercancel") return;
    if (!drew) return onTap(e);
    if (s && isCircle(s.pts)) {
      s.round = true;
      for (const p of s.pts) p.age = Math.min(p.age, 0.6);
      for (let i = 0; i < 26; i++) {
        const p = s.pts[Math.floor((i / 26) * s.pts.length)],
          a = Math.random() * 7;
        bits.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 90,
          vy: Math.sin(a) * 70 - 60,
          age: -Math.random() * 0.25,
          life: 1.6 + Math.random() * 1.4,
          turn: a,
          spin: Math.random() * 4 - 2,
          size: 5 + Math.random() * 5,
          color: PETALS[i % PETALS.length],
        });
      }
      onCircle?.();
      wake();
    }
  };
  const on = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, resize: size };
  size();
  for (const [type, f] of Object.entries(on)) addEventListener(type, f);
  return () => {
    for (const [type, f] of Object.entries(on)) removeEventListener(type, f);
    cancelAnimationFrame(raf);
    raf = 1; // (it never wakes again)
  };
}
