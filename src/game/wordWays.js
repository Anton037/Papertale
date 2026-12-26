// The many ways the last word can be had once its sign has been painted (the rules are in lastWord.js, the pictures in
// ui/sign.js). Which one it is hangs on where Kit was when it was called, on how many stand there, on the hour, on how
// near Kit is to its end, and on luck; never twice the same in a row. They are worth the same, and take about as long.
//   storm    one stroke after the other from both sides
//   thread   from one of them to the next and back, and a line of ink stays between them
//   star     out of the sky, straight down
//   wheel    round them, every stroke turned a little further than the one before
//   circle   a ring is brushed round them, and when it closes the moon is in it
//   echoes   eyes open all round them, a pair for each stroke, and all of them come at once
//   one      nothing at all, for a long time. Then one stroke
export const WAYS = ["storm", "thread", "star", "wheel", "circle", "echoes", "one"];
const GAPS = [0.13, 0.05], // between two strokes, the first and the last of them
  AFTER = { storm: 0.2, thread: 0.24, star: 0.2, wheel: 0.33, circle: 0.62, echoes: 0.2, one: 0 }, // and then nothing
  RUSH = 0.26, // the echoes look on this long before they come
  ALONE = 0.55; // how much longer the dark is before a single stroke
const { PI, cos, sin, atan2, min, max, abs, hypot } = Math;

/** Which ways there are for this one, the likelier ones more than once. */
export function waysFor({ air, many, boss, night, last }) {
  const pool = many
    ? air
      ? ["thread", "star", "thread", "wheel"]
      : ["thread", "thread", "circle", "echoes"]
    : air
      ? ["star", "star", "wheel", "wheel", "storm"]
      : boss
        ? ["storm", "echoes", "wheel", "storm"]
        : ["storm", "circle", "echoes", "wheel"];
  if (night && !boss && !air) pool.push("circle");
  if (last && !many) pool.push("one", "one");
  return pool;
}
export function pickWay(G, now) {
  const pool = waysFor(now).filter((w) => w !== G.lastWay);
  return (G.lastWay = pool[Math.floor(Math.random() * pool.length)]);
}
/** How much longer it stays dark for this one. */
export const darker = (how) => (how === "one" ? ALONE : 0);

/** The numbers 0 to n - 1 in turns: first every other one, then those that were left out. */
const hop = (i, n) => (i * 2 < n ? i * 2 : (i - Math.ceil(n / 2)) * 2 + 1);

/**
 * What happens between the dark and Kit's own stroke: { mid, r, end, steps }. `mid` and `r` are the middle of it all and
 * how far it reaches, `end` when it is over. Each step has its time `at`, the event it gives (`type`, `e`) and where Kit
 * is by then (`kit`: x, y and the side it faces).
 */
export function planWay(w) {
  const { how, all, sign, marks, to, from, at } = w,
    ways = sign.s.filter((_, i) => marks[i]).map((q) => atan2(q[3] - q[1], q[2] - q[0])),
    n = ways.length;
  // (the middle of a Guardian's body: its neck and wings reach far out to one side)
  const spots = at.boss ? [{ x: at.boss.x, y: at.boss.y + at.boss.aimH }] : all.map((q) => ({ x: q.x, y: q.y }));
  const lo = min(...spots.map((q) => q.x)),
    hi = max(...spots.map((q) => q.x)),
    mid = { x: (lo + hi) / 2, y: (min(...spots.map((q) => q.y)) + max(...spots.map((q) => q.y))) / 2 },
    r = (hi - lo) / 2 + (at.boss ? 2.6 : 1.5),
    floor = min(from.y, to.y);
  const steps = [];
  let t = 0;
  const step = (type, e, kit) => {
    steps.push({ at: t, type, e, kit: { side: to.dir, ...kit, y: max(floor, kit.y) } });
    t += GAPS[0] + (GAPS[1] - GAPS[0]) * min(1, steps.length / max(1, n - 1));
  };
  const slash = (i, x, y, way, kit, more) => step("wordSlash", { x, y, way, i, n, last: i === n - 1, ...more }, kit);
  if (how === "storm")
    ways.forEach((way, i) => {
      const side = i % 2 ? -to.dir : to.dir,
        off = ((i % 3) - 1) * (at.boss ? 0.8 : 0.25);
      slash(i, mid.x, mid.y + off, way, { x: mid.x + side * r, y: mid.y - 0.6 + off, side });
    });
  else if (how === "thread") {
    const line = [...spots].sort((a, b) => (a.x - b.x) * to.dir),
      back = line.length > 1 ? [...line, ...line.slice(1, -1).reverse()] : line;
    const legs = max(n, line.length);
    // like a stitch: in on one side of each of them and out on the other, high and low in turn
    let was = { x: from.x, y: from.y + 0.6 };
    for (let i = 0; i < legs; i++) {
      const q = back[i % back.length],
        next = back[(i + 1) % back.length],
        on = Math.sign(q.x - was.x) || to.dir,
        far = (next.x - q.x) * on > 0 ? min(1.1, abs(next.x - q.x) / 2) : 1.1,
        past = { x: q.x + on * far, y: q.y + (i % 2 ? -0.75 : 1.15) },
        k = abs(q.x - was.x) / max(0.01, abs(past.x - was.x));
      step(
        "wordSlash",
        {
          x: q.x,
          y: was.y + (past.y - was.y) * k,
          way: atan2(was.y - past.y, past.x - was.x), // (y down, as on the screen)
          i,
          n: legs,
          last: i === legs - 1,
          x0: was.x,
          y0: was.y,
          x1: past.x,
          y1: past.y,
        },
        { x: past.x, y: past.y - 0.6, side: on },
      );
      was = past;
    }
  } else if (how === "star")
    ways.forEach((_, i) => {
      const k = n > 1 ? (hop(i, n) / (n - 1)) * 2 - 1 : 0,
        x = mid.x + k * r * 0.55;
      slash(i, x, mid.y, PI / 2 + k * 0.32, { x: x + k * 0.5, y: mid.y + (i % 2 ? 2.1 : -0.4) });
    });
  else if (how === "wheel")
    ways.forEach((_, i) => {
      const a = (to.dir * (PI * i)) / n; // (as the strokes turn, so does Kit)
      slash(i, mid.x, mid.y, a, { x: mid.x + cos(a) * r * to.dir, y: mid.y - sin(a) * r * 0.8 - 0.5 }, { dir: to.dir });
    });
  else if (how === "circle") {
    const R = r + 0.55,
      a0 = to.dir > 0 ? PI : 0;
    ways.forEach((_, i) => {
      const a = a0 + (to.dir * 2 * PI * (i + 1)) / n;
      step(
        "wordRing",
        { x: mid.x, y: mid.y, r: R, a0: a0 + (to.dir * 2 * PI * i) / n, a1: a, i, n, last: i === n - 1 },
        // (closed, and Kit sits before it with its back to them)
        i === n - 1
          ? { x: mid.x - to.dir * (R - 0.85), y: floor, side: -to.dir, still: true }
          : { x: mid.x + cos(a) * R, y: mid.y - sin(a) * R - 0.4 },
      );
    });
  } else if (how === "echoes") {
    const R = r + (at.boss ? 1 : 1.3),
      eyes = ways.map((_, i) => {
        // (first here, then there, and none under the ground)
        const a = PI * (0.04 + (0.92 * hop(i, n)) / max(1, n - 1));
        return { x: mid.x - to.dir * cos(a) * R * 1.25, y: mid.y + sin(a) * R * 0.85 - 0.15 };
      });
    eyes.forEach((q, i) =>
      step("wordEcho", { ...q, side: Math.sign(mid.x - q.x) || 1, i, n }, { x: from.x, y: from.y, still: true }),
    );
    t += RUSH;
    step("wordRush", { x: mid.x, y: mid.y, n }, { x: mid.x + to.dir * r, y: mid.y - 0.5 });
  }
  const end = steps.length ? steps.at(-1).at + AFTER[how] : 0;
  return { how, mid, r, end, steps, tall: hypot(0, max(...spots.map((q) => abs(q.y - mid.y)))) };
}
