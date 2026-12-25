// The last word on screen (the rules are in game/lastWord.js): the picture goes black and white, Kit's line is brushed
// across it, the stroke cuts line and picture in two, black and white change places, and then the colour comes back.
import { lineFor } from "../words.js";
import { seal, KANJI } from "../kanji.js";
import { clamp } from "../render/origami.js";

const PUSH = 0.26, // how far the frame moves in on the two of them
  PUSH_BOSS = 0.1;

export function createLastWord(stage) {
  const root = document.createElement("div");
  root.id = "word";
  root.className = "layer";
  root.innerHTML = `<i class="bar top"></i><i class="bar low"></i><i class="cut"></i><div class="line kit"><p></p><p aria-hidden="true"></p></div><div class="line them"><p></p></div><div class="mark">${seal(KANJI.cut)}</div>`;
  document.body.insertBefore(root, document.getElementById("screens"));
  const $ = (s) => root.querySelector(s);
  const kit = $(".kit"),
    them = $(".them"),
    cut = $(".cut"),
    mark = $(".mark"),
    halves = [...kit.children];
  const st = { k: 0, push: 0, word: null, off: 0, at: null, after: 0 };
  const phase = (name) => {
    root.classList.remove("speaking", "cutting", "hush", "after");
    if (name) root.classList.add(name);
  };

  function say(G) {
    const w = (st.word = G.word),
      { boss, e } = w.at;
    const line = lineFor(boss ? boss.id : e.kind, { low: G.hero.hp === 1 });
    w.reply = !!line.reply;
    st.at = { ...w.at, from: w.from, to: w.to, boss: !!boss, top: boss ? boss.hitBox().y1 : e.y + e.h };
    // word after word, each set down by itself
    const words = line.say
      .split(" ")
      .map((q, i) => `<b style="--i:${i}">${q}</b>`)
      .join(" ");
    for (const p of halves) p.innerHTML = words;
    them.firstChild.textContent = line.reply;
    them.classList.toggle("none", !line.reply);
    mark.classList.toggle("none", st.at.boss);
    st.wide = kit.offsetWidth / 2 + 14;
    document.body.classList.add("wording");
    phase("speaking");
  }

  const pt = { x: 0, y: 0 };
  /** Lay `el` over a point of the page, kept inside the picture. */
  function put(el, x, y, half, top, aside = 0) {
    const { W, H } = stage.size,
      p = stage.project(x, y, 0, pt);
    el.style.transform = `translate(${clamp(p.x + aside, half, Math.max(half, W - half)).toFixed(1)}px, ${clamp(p.y, H * top, H * 0.8).toFixed(1)}px)`;
  }

  function onEvent(e, G) {
    if (e.type === "wordSaid" && G.word) say(G);
    else if (e.type === "wordCut") {
      phase("cutting");
      stage.noir.turned = 1;
    } else if (e.type === "wordHush") phase("hush");
    else if (e.type === "wordDone") {
      phase("after");
      st.after = 0.5;
      document.body.classList.remove("wording");
    } else if (e.type === "respawn" && st.word) clear();
  }

  function update(G, dt) {
    const w = G.word;
    const want = w ? 1 : 0;
    // (in at once, like a held breath; out as slowly as ink dries)
    st.k = want ? Math.min(1, st.k + dt / 0.13) : Math.max(0, st.k - dt / 0.55);
    stage.noir.k = want ? st.k : st.k * st.k * (3 - 2 * st.k);
    if (!st.k) stage.noir.turned = 0;
    st.push += ((w ? (st.at?.boss ? PUSH_BOSS : PUSH) : 0) - st.push) * (1 - Math.exp(-(w ? 9 : 5) * dt));
    if (st.after > 0 && (st.after -= dt) <= 0) {
      phase(null);
      st.word = null;
    }
    if (!st.word || !st.at) return;
    const a = st.at,
      { H } = stage.size;
    // (it stands over Kit and runs back from there, clear of whoever it is said to)
    put(kit, a.from.x + a.to.dir * 0.9, a.from.y + 2.5, st.wide, 0.2, -a.to.dir * st.wide * 0.62);
    put(them, a.x, a.top + 0.9, them.offsetWidth / 2 + 14, 0.24);
    put(mark, a.x - a.to.dir * 3.2, a.y + 0.5, 60, 0.3);
    const p = stage.project(a.x, a.y, 0, pt);
    cut.style.setProperty("--y", `${p.y.toFixed(1)}px`);
    cut.style.setProperty("--dir", a.to.dir);
    cut.style.setProperty("--tilt", `${(-3 * a.to.dir).toFixed(1)}deg`);
    cut.style.height = `${(H * 0.075).toFixed(0)}px`;
  }

  function clear() {
    phase(null);
    document.body.classList.remove("wording");
    Object.assign(st, { k: 0, push: 0, word: null, after: 0 });
    stage.noir.k = stage.noir.turned = 0;
  }
  function dispose() {
    clear();
    root.remove();
  }
  return {
    onEvent,
    update,
    dispose,
    /** Where the camera looks meanwhile, and how much closer. */
    get push() {
      return st.push;
    },
    get at() {
      return st.at;
    },
  };
}
