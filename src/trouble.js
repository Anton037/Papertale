// When something in the game goes wrong, the game goes on. One error in one frame used to end the frame loop: the
// picture stood still for good while the stick still moved. Now every part of a frame that fails is left out for that
// frame, and what happened is noted here: where, what, how often, and where Kit was. The notes are kept on this device
// for "Copy bug report" (report.js), also over a reload, because whoever saw a freeze has usually left it by then.
const KEY = "papertale.trouble";
const KEPT = 6; // notes
const AGAIN = 1.5; // seconds without an error after which a fault that comes back counts as a new one
const STUCK = 1; // seconds a part may fail without a break before something has to be done about it

const read = (store) => {
  try {
    const l = JSON.parse(store.getItem(KEY));
    return Array.isArray(l) ? l.filter((n) => n && typeof n.what === "string") : [];
  } catch {
    return [];
  }
};

/**
 * `about()` says in a line where the game was. `store`: where the notes are kept. `now()`: seconds.
 * `onNew()` is told of every fault that wasn't there before.
 */
export function createTrouble({
  version = "",
  about = () => "",
  onNew = null,
  store = globalThis.localStorage,
  now = () => performance.now() / 1000,
} = {}) {
  const notes = read(store);
  const faults = new Map(); // where -> { from, last }
  const here = new Map(); // this visit's notes, by where and what
  function keep() {
    while (notes.length > KEPT) notes.shift();
    try {
      store.setItem(KEY, JSON.stringify(notes));
    } catch {
      // storage is blocked or full: the report still has them until the page is closed
    }
  }
  /** `where` failed with `err`. Returns how long it has been failing without a break, in seconds. */
  function note(where, err) {
    const t = now();
    let f = faults.get(where);
    if (!f || t - f.last > AGAIN) faults.set(where, (f = { from: t, last: t }));
    f.last = t;
    const what = `${err?.name || "Error"}: ${err?.message ?? err}`,
      key = `${where}|${what}`,
      old = here.get(key);
    if (old) old.times++;
    else {
      let at = "";
      try {
        at = about();
      } catch {
        // (it is what is broken)
      }
      const n = { version, when: new Date().toISOString(), where, what: what.slice(0, 300), at, times: 1 };
      n.stack = String(err?.stack || "")
        .split("\n")
        .filter((l) => l && !l.includes(what))
        .slice(0, 6)
        .map((l) => l.trim().replace(/https?:\/\/\S*\//, "").slice(0, 120)); // prettier-ignore
      here.set(key, n);
      notes.push(n);
      keep();
      console.error(`${where}: ${err?.stack || err}`);
      onNew?.(n);
    }
    return t - f.from;
  }
  return {
    note,
    /** The same, true once it has gone on for so long that leaving the part out won't do. */
    stuck: (where, err) => note(where, err) > STUCK,
    /** `where` has been put right by other means: start counting afresh. */
    over: (where) => faults.delete(where),
    /** The notes as lines of text, the latest last. */
    lines: () =>
      notes.flatMap((n) => [
        `${n.when} (${n.version}) ${n.where}: ${n.what}${n.times > 1 ? `, ${n.times} times` : ""}${n.at ? `; ${n.at}` : ""}`,
        ...(n.stack || []).map((l) => `    ${l}`),
      ]),
  };
}
