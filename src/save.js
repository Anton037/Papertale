// Progress and settings, kept on this device only (localStorage). Nothing is ever sent anywhere.
const KEY = "papertale.save.v1";
const RENAMED_KEY = "lanternfolk.pages.v1"; // this game's save from when it was called Lanternfolk (8.0 and 8.1)
const DEFAULT = {
  layout: 12, // which book this save is from: a save from an older book is started over (see loadSave)
  unlocked: ["1-1"],
  seen: {},
  best: {},
  dash: false,
  feats: {}, // page id -> feats earned there (src/feats.js)
  shrines: {}, // page id -> true: the fox shrine hidden there is found
  stars: {}, // page id -> { n, at }: how many glimmers it has, and which of them are found (see starsOn)
  pages: {}, // page id -> true: its lost page is found
  games: {}, // page id -> the best at the small game by the path there (game/games.js)
  charms: {}, // page id -> true: the paper charm hidden there is found
  charm: null, // the one Kit wears (src/game/charms.js)
  lows: {}, // Guardian page id -> the least of its ink left in a lost fight
  papers: {}, // paper id -> true: it has been open once, and stays so (src/papers.js)
  paper: "own", // the paper Kit is folded from (src/papers.js)
  ink: "own", // what Kit's tail is dipped in (src/inks.js)
  resume: null, // the page left part way: { id, mark, taken, page, time, deaths, hits, parries, best }
  settings: { music: 0.7, sfx: 0.9, vibrate: true, perf: false, fullscreen: true },
};

// Saves of the games this repository was before (Riftline, Lanternfolk) and of older Papertale books: 10.2 started
// everyone over on a clean book, so these are only cleared away.
const OLD_KEYS = ["lanternfolk.save.v1", "riftline.save.v1"];

const unit = (v, d) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : d);
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
/** Keep only the entries of an object whose values pass `ok` (a mistyped field is dropped, never thrown on). */
const only = (v, ok) => Object.fromEntries(Object.entries(isObj(v) ? v : {}).filter(([, x]) => ok(x)));
const nat = (v) => Number.isInteger(v) && v >= 0;
/** A saved place on a page, or null if any part of it is not what a resume holds. */
function resumeOf(r) {
  if (!isObj(r) || typeof r.id !== "string" || !nat(r.mark) || !Array.isArray(r.taken) || !r.taken.every(nat))
    return null;
  const num = (v) => (Number.isFinite(v) && v >= 0 ? v : 0);
  return {
    id: r.id,
    mark: r.mark,
    w: nat(r.w) ? r.w : 0, // (how wide the page was: see G.resume)
    lamps: Array.isArray(r.lamps) ? r.lamps.filter(nat) : [],
    taken: r.taken,
    page: r.page === true,
    ...(Array.isArray(r.felled) ? { felled: r.felled.filter(nat) } : null), // (who has been beaten for good)
    time: num(r.time),
    deaths: nat(r.deaths) ? r.deaths : 0,
    hits: nat(r.hits) ? r.hits : 0,
    parries: nat(r.parries) ? r.parries : 0,
    best: nat(r.best) ? r.best : 0,
  };
}
const bool = (v, d) => (typeof v === "boolean" ? v : d);
/**
 * A saved game, checked field by field against the defaults: an edited, truncated or older save with a null, a list
 * where a map belongs, or a word where a number belongs keeps everything that is right and loses only what is not.
 */
function sanitize(raw) {
  const base = structuredClone(DEFAULT); // never share the defaults' lists with a save
  const set = isObj(raw.settings) ? raw.settings : {};
  const s = {
    ...base,
    ...raw,
    unlocked: Array.isArray(raw.unlocked) ? raw.unlocked.filter((x) => typeof x === "string") : base.unlocked,
    seen: only(raw.seen, (x) => typeof x === "boolean"),
    best: only(raw.best, isObj),
    dash: raw.dash === true,
    papers: only(raw.papers, (x) => x === true),
    paper: typeof raw.paper === "string" ? raw.paper : base.paper,
    ink: typeof raw.ink === "string" ? raw.ink : base.ink,
    stars: only(raw.stars, (x) => isObj(x) && nat(x.n) && Array.isArray(x.at) && x.at.every(nat)),
    pages: only(raw.pages, (x) => x === true),
    feats: Object.fromEntries(
      Object.entries(only(raw.feats, Array.isArray)).map(([k, l]) => [k, l.filter((x) => typeof x === "string")]),
    ),
    shrines: only(raw.shrines, (x) => x === true),
    games: only(raw.games, nat),
    charms: only(raw.charms, (x) => x === true),
    charm: typeof raw.charm === "string" ? raw.charm : base.charm,
    lows: only(raw.lows, Number.isFinite),
    resume: resumeOf(raw.resume),
    settings: {
      ...base.settings,
      ...set,
      music: unit(set.music, base.settings.music),
      sfx: unit(set.sfx, base.settings.sfx),
      vibrate: bool(set.vibrate, base.settings.vibrate),
      perf: bool(set.perf, base.settings.perf),
      fullscreen: bool(set.fullscreen, base.settings.fullscreen),
    },
  };
  s.layout = DEFAULT.layout;
  if (!s.unlocked.includes("1-1")) s.unlocked.unshift("1-1");
  if (raw.version !== undefined && typeof raw.version !== "string") delete s.version;
  if (raw.news !== undefined && typeof raw.news !== "string") delete s.news;
  return s;
}

// ---- what is found stays found, whether or not the page is finished on that visit ----
/** How many of a page's glimmers have been found. */
export const starsKept = (save, id) => Math.max(save.best[id]?.glimmers || 0, save.stars?.[id]?.at.length || 0);
/** Has a page's lost page been found? */
export const pageKept = (save, id) => !!(save.best[id]?.page || save.pages?.[id]);
/**
 * What earlier visits found on a page with `n` glimmers: which ones (`at`), and how many in all. (A record can know only
 * how many: from before each was kept, or from before the page was redrawn.)
 */
export function starsOn(save, id, n) {
  const kept = save.stars?.[id];
  return { at: kept?.n === n ? kept.at.filter((i) => i < n) : [], count: Math.min(n, starsKept(save, id)) };
}
/** Write down which glimmers of a page are found (`at`), out of `n`. */
export const keepStars = (save, id, n, at) => void (save.stars[id] = { n, at });

/**
 * Every page before the furthest one open is open too (`ids`: the book's pages in order). A book that grew new
 * pages between old ones, as Lantern Pond did in 10.0, lets a player who was further on go back to them; nothing
 * ahead opens.
 */
export function openUpTo(save, ids) {
  let far = -1;
  ids.forEach((id, i) => save.unlocked.includes(id) && (far = i));
  for (let i = 0; i < far; i++) if (!save.unlocked.includes(ids[i])) save.unlocked.push(ids[i]);
  return save;
}

export function loadSave(storage) {
  try {
    storage ??= globalThis.localStorage; // reading it can throw where storage is blocked
    for (const key of [RENAMED_KEY, ...OLD_KEYS]) storage.removeItem(key);
    const raw = JSON.parse(storage.getItem(KEY) || "null");
    // 10.2 is a clean book: a save from before it (no layout, or an older one) starts over from the first page
    if (isObj(raw) && raw.layout === DEFAULT.layout) return sanitize(raw);
    if (raw !== null) storage.removeItem(KEY);
  } catch {
    /* no storage, or a broken save: start fresh */
  }
  return structuredClone(DEFAULT);
}
export function writeSave(s, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode: progress lasts for this visit */
  }
}

/**
 * A page drawn anew has other stars and another way through it (`stars`: page id -> how many it has now): what was found
 * there counts for the same share of the new ones, and a time from the old page is no longer one to beat.
 */
export function redrawn(save, stars) {
  // (stars of a visit that was never finished: there is no share to go by, so they are looked for anew)
  for (const [id, kept] of Object.entries(save.stars || {}))
    if (!save.best[id] && stars[id] && kept.n !== stars[id]) delete save.stars[id];
  for (const [id, b] of Object.entries(save.best)) {
    const n = stars[id];
    if (!n || !b.total || b.total === n) continue;
    // (rounded up, so nobody ends up with a smaller share than before; but "every one" only for whoever had every one)
    const had = starsKept(save, id);
    b.glimmers = had >= b.total ? n : Math.min(n - 1, Math.ceil((had / b.total) * n));
    delete save.stars?.[id];
    b.total = n;
    delete b.time;
  }
  return save;
}

// Starting over: the game forgets everything on this device, so it opens as it does for somebody new. The save it had is
// put aside, and Settings can bring it back.
const ASIDE_KEY = "papertale.save.aside";
/** How far a save has come, to tell which of two to keep. */
const farness = (s) =>
  s.unlocked.length * 1000 + Object.values(s.best).reduce((n, b) => n + 100 + (b.glimmers || 0) + (b.page ? 50 : 0), 0);
/** The save put aside by starting over, or null. */
export function asideSave(storage) {
  try {
    const raw = JSON.parse((storage ?? globalThis.localStorage).getItem(ASIDE_KEY) || "null");
    return isObj(raw) && raw.layout === DEFAULT.layout ? sanitize(raw) : null;
  } catch {
    return null;
  }
}
/** Of the save there is and the one put aside (or null), the one that starting over keeps: the one that came further. */
export const keptSave = (save, old) => (!old || farness(save) >= farness(old) ? save : old);
/**
 * Forget the save, and put it aside, unless one that came further already is: starting over again and again to try the
 * first pages never costs the real progress. False if it can't be put aside: then nothing is forgotten.
 */
export function startOver(save, storage) {
  try {
    storage ??= globalThis.localStorage;
    storage.setItem(ASIDE_KEY, JSON.stringify(keptSave(save, asideSave(storage))));
    storage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}
/** Take up the save that was put aside, and put this one aside in its place. False if there is none. */
export function bringBack(save, storage) {
  try {
    storage ??= globalThis.localStorage;
    const old = asideSave(storage);
    if (!old) return false;
    storage.setItem(ASIDE_KEY, JSON.stringify(save));
    storage.setItem(KEY, JSON.stringify(old));
    return true;
  } catch {
    return false;
  }
}

// A save code: the whole save as one line of letters, to carry progress to another device or keep it safe.
const CODE = "PT1-";
export function saveCode(s) {
  const bytes = new TextEncoder().encode(JSON.stringify(s));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return CODE + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
/** The save a code holds (checked like any save), or null if it isn't a Papertale save code. */
export function readCode(code) {
  try {
    const t = String(code).replace(/\s+/g, "");
    if (!t.startsWith(CODE)) return null;
    const b64 = t.slice(CODE.length).replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    return isObj(raw) && Array.isArray(raw.unlocked) && raw.layout === DEFAULT.layout ? sanitize(raw) : null;
  } catch {
    return null;
  }
}

/** Grades for a boss fight, from hits taken, deaths and time. */
export function grade({ hits, deaths, time, par }) {
  if (deaths === 0 && hits === 0) return "Perfect Fold";
  if (deaths === 0 && hits <= 2 && time <= par * 1.15) return "Crisp Edge";
  if (deaths <= 1 && hits <= 6) return "Creased";
  return "Crumpled";
}
const GRADE_RANK = { "Perfect Fold": 4, "Crisp Edge": 3, Creased: 2, Crumpled: 1 };

/** Record a finished page; returns which bests are new. */
export function record(save, id, r) {
  const old = save.best[id] || {};
  const nb = { ...old };
  const fresh = {};
  if (!old.time || r.time < old.time) ((nb.time = r.time), (fresh.time = !!old.time));
  if (r.glimmers > (old.glimmers || 0)) ((nb.glimmers = r.glimmers), (fresh.glimmers = old.glimmers !== undefined));
  if (r.page && !old.page) nb.page = true;
  if (r.grade && (GRADE_RANK[r.grade] || 0) > (GRADE_RANK[old.grade] || 0))
    ((nb.grade = r.grade), (fresh.grade = !!old.grade));
  if (r.best > (old.best || 0)) nb.best = r.best;
  nb.total = r.total;
  save.best[id] = nb;
  return fresh;
}
