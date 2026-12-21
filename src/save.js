// Progress and settings, kept on this device only (localStorage). Nothing is ever sent anywhere.
const KEY = "papertale.save.v1";
// This game's own save from when it was called Lanternfolk (8.0 and 8.1): carried over whole, once.
const RENAMED_KEY = "lanternfolk.pages.v1";
const DEFAULT = {
  layout: 11, // which book the page ids are from (see fromBook9, fromBook10)
  unlocked: ["1-1"],
  seen: {},
  best: {},
  dash: false,
  feats: {}, // page id -> feats earned there (src/feats.js)
  lows: {}, // Guardian page id -> the least of its ink left in a lost fight
  resume: null, // the page left part way: { id, mark, taken, page, form, time, deaths, hits, parries, best }
  settings: { music: 0.7, sfx: 0.9, vibrate: true, perf: false, fullscreen: true },
};

// The saves of the card game this was before 8.0 (Lanternfolk 7, and Riftline before it): only the player's sound
// settings and the performance overlay carry over, once; then the old saves are removed, since nothing reads them.
const OLD_KEYS = ["lanternfolk.save.v1", "riftline.save.v1"];
const unit = (v, d) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : d);

function fromOldGame(storage) {
  let settings = null;
  for (const key of OLD_KEYS) {
    try {
      const old = JSON.parse(storage.getItem(key) || "null")?.settings;
      if (!settings && old && typeof old === "object") {
        const master = old.muted ? 0 : unit(old.master, 1);
        settings = {
          music: Math.round(unit(old.music, DEFAULT.settings.music) * master * 100) / 100,
          sfx: Math.round(unit(old.sfx, DEFAULT.settings.sfx) * master * 100) / 100,
          perf: old.performanceOverlay === true,
        };
      }
    } catch {
      /* a broken old save carries nothing */
    }
    storage.removeItem(key);
  }
  return settings;
}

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
    taken: r.taken,
    page: r.page === true,
    form: typeof r.form === "string" ? r.form : null,
    time: num(r.time),
    deaths: nat(r.deaths) ? r.deaths : 0,
    hits: nat(r.hits) ? r.hits : 0,
    parries: nat(r.parries) ? r.parries : 0,
    best: nat(r.best) ? r.best : 0,
  };
}
const bool = (v, d) => (typeof v === "boolean" ? v : d);
/**
 * 10.0 grew Lantern Pond from two pages to six: the old 1-2 (The Ink Pond) is 1-4 now and a new page took its id.
 * A save from before carries its Ink Pond results, feats and page mark over to the new id, and an Ink Pond that was
 * open opens the new 1-2 (the page after The Reed Path) instead; the pages in between open as the book is played.
 */
function fromBook9(s) {
  const move = (o) => {
    if (o["1-2"] !== undefined) {
      o["1-4"] = o["1-2"];
      delete o["1-2"];
    }
  };
  move(s.best);
  move(s.feats);
  if (s.resume?.id === "1-2") s.resume.id = "1-4";
  return s;
}
/**
 * 10.1 grew Snow Ridge the same way: the old 2-2 (Icicle Cliffs) is 2-3 now, and the new 2-2 (Frozen Brook) is the
 * page after Windy Steps.
 */
function fromBook10(s) {
  for (const o of [s.best, s.feats])
    if (o["2-2"] !== undefined) {
      o["2-3"] = o["2-2"];
      delete o["2-2"];
    }
  if (s.resume?.id === "2-2") s.resume.id = "2-3";
  return s;
}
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
    feats: Object.fromEntries(
      Object.entries(only(raw.feats, Array.isArray)).map(([k, l]) => [k, l.filter((x) => typeof x === "string")]),
    ),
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
  const layout = Number.isFinite(raw.layout) ? raw.layout : 9;
  if (layout < 10) fromBook9(s);
  if (layout < 11) fromBook10(s);
  s.layout = 11;
  if (!s.unlocked.includes("1-1")) s.unlocked.unshift("1-1");
  if (raw.version !== undefined && typeof raw.version !== "string") delete s.version;
  return s;
}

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
    const renamed = storage.getItem(RENAMED_KEY);
    if (renamed !== null) {
      if (storage.getItem(KEY) === null) storage.setItem(KEY, renamed);
      storage.removeItem(RENAMED_KEY);
    }
    const raw = JSON.parse(storage.getItem(KEY) || "null");
    if (isObj(raw)) {
      for (const key of OLD_KEYS) storage.removeItem(key);
      return sanitize(raw);
    }
    const fresh = structuredClone(DEFAULT);
    const carried = fromOldGame(storage);
    if (carried) Object.assign(fresh.settings, carried);
    return fresh;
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
    return isObj(raw) && Array.isArray(raw.unlocked) ? sanitize(raw) : null;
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
