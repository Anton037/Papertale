// GitHub shares the slow tests out over a few machines (tools/test.js --part=2/3): each takes its share of a list, and
// every item is in exactly one share. Without a part, everything is played.
const [PART, PARTS] = (process.env.PT_PART || "1/1").split("/").map(Number);

/**
 * The items of `list` that are played here. `secs(item)` is about how long one takes: the longest are dealt first, each to
 * the machine with the least to do so far, so that all of them are done at about the same time. Only the balance hangs on
 * these numbers.
 */
export function share(list, secs = () => 1) {
  const load = Array(PARTS).fill(0),
    here = new Set();
  const order = list.map((item, i) => ({ item, i, s: secs(item) })).sort((a, b) => b.s - a.s || a.i - b.i);
  for (const { item, s } of order) {
    const k = load.indexOf(Math.min(...load));
    load[k] += s;
    if (k === PART - 1) here.add(item);
  }
  return list.filter((item) => here.has(item));
}

// The searches over whole pages, in seconds: by far the slowest of the unit tests (tests/levels.test.mjs, and the climb in
// tests/trials190.test.mjs)
const SEARCH = {
  "2-4": 44,
  "2-1": 40,
  "2-2": 33,
  "2-3": 33,
  "2-5": 32,
  "2-6": 28,
  "1-5": 25,
  "1-6": 23,
  climb: 23,
  "1-2": 22,
  "1-4": 17,
  "2-B": 6,
  "1-3": 12,
  "1-1": 9,
  "1-B": 3,
};
/** Is this search (a page's id, or the climb) done here? */
export const searchedHere = (ids) => share([...ids, "climb"], (id) => SEARCH[id] ?? 30);
