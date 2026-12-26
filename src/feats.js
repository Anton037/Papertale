// The book of feats: three seals to earn on every page, for players who want more from the same two chapters, and inks for
// Kit's tail to be had for them (inks.js). What is found on a page adds up over visits; the others are earned in one go. Bosses have their own: a flawless fight,
// a long run of perfect parries, and a quick one. Practice fights (from the book) earn nothing.
// (`mark`: the sign on its seal, ui/screens.js)
const PAGE = [
  {
    id: "glimmers",
    name: "Every glimmer",
    mark: "star",
    hint: "Find every glimmer hidden on the page",
    test: (r) => r.total > 0 && r.glimmers >= r.total,
    now: (s) => ({
      open: true,
      note: s.glimmers >= s.glimmerTotal ? "all kept, now reach the end" : `${s.glimmers} / ${s.glimmerTotal}`,
    }),
  },
  {
    id: "page",
    name: "The lost page",
    mark: "page",
    hint: "Find the page's hidden lost page",
    test: (r) => !!r.page,
    now: (s) => ({ open: true, note: s.page ? "found, now reach the end" : "still hidden" }),
  },
  {
    id: "untouched",
    name: "Not a crease",
    mark: "fold",
    hint: "Reach the end without a single hit or fall",
    test: (r) => r.hits === 0 && r.deaths === 0,
    now: (s) => ({ open: s.hits === 0 && s.deaths === 0, note: s.hits || s.deaths ? "hit this time" : "no hits yet" }),
  },
];
const boss = (chain, secs) => [
  {
    id: "flawless",
    name: "Perfect Fold",
    mark: "fold",
    hint: "Free the Guardian without a single hit",
    test: (r) => r.hits === 0 && r.deaths === 0,
    now: (s) => ({ open: s.hits === 0 && s.deaths === 0, note: s.hits || s.deaths ? "hit this time" : "no hits yet" }),
  },
  {
    id: "unbroken",
    name: "Unbroken ring",
    mark: "ring",
    hint: `${chain} perfect parries in a row`,
    test: (r) => r.best >= chain,
    now: (s) => ({ open: true, note: `best run ${s.best} / ${chain}` }),
  },
  {
    id: "swift",
    name: "Swift wings",
    mark: "wing",
    hint: `Free the Guardian in under ${secs} seconds`,
    test: (r) => r.time < secs,
    now: (s) => ({
      open: s.time < secs,
      note: s.time < secs ? `${Math.ceil(secs - s.time)} s left` : "too slow this time",
    }),
  },
];
const BOSS = { heron: boss(8, 75), owl: boss(8, 95) };

/** The three feats of a page (there is nothing to win on the last one). */
export const featsOf = (def) => (def.hush ? [] : def.boss ? BOSS[def.boss] : PAGE);

/** Count the feats earned so far, out of all of them. */
export function featTally(save, levels) {
  let got = 0,
    all = 0;
  for (const l of levels) {
    const have = save.feats?.[l.id] || [];
    for (const f of featsOf(l)) {
      all++;
      if (have.includes(f.id)) got++;
    }
  }
  return { got, all };
}

/**
 * How each of a page's feats stands mid-page, from the run's stats: earned before, still open this time (with a
 * note on progress), or out of reach this time.
 */
export function featsNow(save, def, stats) {
  const have = save.feats?.[def.id] || [];
  return featsOf(def).map((f) => {
    const n = f.now(stats);
    return { f, state: have.includes(f.id) ? "earned" : n.open ? "open" : "missed", note: n.note };
  });
}

/** Mark the feats a finished page earned; returns the ones earned for the first time. */
export function earnFeats(save, def, r) {
  save.feats ||= {};
  const have = (save.feats[def.id] ||= []);
  const fresh = [];
  for (const f of featsOf(def))
    if (!have.includes(f.id) && f.test(r)) {
      have.push(f.id);
      fresh.push(f);
    }
  return fresh;
}
