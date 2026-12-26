// The last word on screen (the rules are in game/lastWord.js): the picture goes black and white, Kit's line is brushed
// across it, a sign is painted with a swipe for each stroke (sign.js), Kit's own stroke cuts it in two, black
// and white change places, and then the colour comes back.
import { answerTo, lineFor } from "../words.js";
import { createSign } from "./sign.js";
import { seal, KANJI } from "../kanji.js";
import { clamp } from "../render/origami.js";

const PUSH = 0.26, // how far the frame moves in on the two of them
  PUSH_BOSS = 0.1;

const SWIPE = 42, // a finger that has gone this far has made its stroke...
  FLICK = 16; // ...and one that has gone this far, as soon as it lifts

/** `touching`: whether the touch controls are in use. */
export function createLastWord(stage, input, touching = () => false) {
  const root = document.createElement("div");
  root.id = "word";
  root.className = "layer";
  root.innerHTML = `<canvas class="sign gone"></canvas><p class="how"></p><i class="bar top"></i><i class="bar low"></i><i class="cut"></i><div class="line kit"><p></p></div><div class="line them"><p></p></div><div class="mark">${seal(KANJI.cut)}</div>`;
  document.body.insertBefore(root, document.getElementById("screens"));
  const $ = (s) => root.querySelector(s);
  const sign = createSign($(".sign")),
    how = $(".how");
  const kit = $(".kit"),
    them = $(".them"),
    cut = $(".cut"),
    mark = $(".mark");
  const st = { k: 0, push: 0, word: null, off: 0, at: null, after: 0 };
  const phase = (name) => {
    root.classList.remove("speaking", "painting", "cutting", "hush", "after");
    if (name) root.classList.add(name);
  };

  // The whole screen is the paper: a swipe anywhere on it is a stroke, with whichever thumb is free (or with the mouse).
  // It counts once it is long enough to tell where it goes, and the finger is lifted before the next one.
  const fingers = new Map(); // id -> { x, y, told }
  const swiped = (f, e, far) => {
    const dx = e.clientX - f.x,
      dy = e.clientY - f.y;
    if (f.told || Math.hypot(dx, dy) < far) return;
    f.told = true;
    input.swipe(dx, dy);
  };
  root.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, told: false });
    sign.draw(e.pointerId, e.clientX, e.clientY);
  });
  root.addEventListener("pointermove", (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    sign.draw(e.pointerId, e.clientX, e.clientY);
    swiped(f, e, SWIPE);
  });
  root.addEventListener("pointerup", (e) => {
    const f = fingers.get(e.pointerId);
    if (f) swiped(f, e, FLICK);
    fingers.delete(e.pointerId);
  });
  root.addEventListener("pointercancel", (e) => fingers.delete(e.pointerId));

  function say(G) {
    const w = (st.word = G.word),
      { boss, e } = w.at;
    const line = lineFor(boss ? boss.id : e.kind, { low: G.hero.hp === 1 });
    w.reply = !!line.reply;
    st.kind = boss ? boss.id : e.kind;
    sign.begin(w.sign);
    how.textContent = !G.newToSigns
      ? ""
      : touching()
        ? "Swipe along each stroke before it dries"
        : "Follow each stroke before it dries: arrow keys or the mouse";
    st.at = { ...w.at, from: w.from, to: w.to, boss: !!boss, top: boss ? boss.hitBox().y1 : e.y + e.h };
    // word after word, each set down by itself
    const words = line.say
      .split(" ")
      .map((q, i) => `<b style="--i:${i}">${q}</b>`)
      .join(" ");
    kit.firstChild.innerHTML = words;
    them.firstChild.textContent = line.reply;
    them.classList.toggle("none", !line.reply);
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
    else if (e.type === "signAsk") {
      phase("painting");
      sign.ask();
    } else if (e.type === "signStroke" || e.type === "signMiss") sign.mark(e.type === "signStroke");
    else if (e.type === "signDone") {
      fingers.clear();
      sign.done(e.grade);
    } else if (e.type === "wordCut") {
      phase("cutting");
      stage.noir.turned = 1;
      sign.cut(e.dir);
      // (whoever is still there to answer says something to the sign instead)
      const left = e.grade === "smudge" || (e.grade === "half" && G.word);
      if (left) {
        them.firstChild.textContent = answerTo(st.kind, e.grade);
        G.word.reply = true;
      }
      them.classList.toggle("none", !G.word?.reply);
      mark.classList.toggle("none", e.grade !== "perfect" || st.at.boss);
    } else if (e.type === "wordParried") {
      // (thrown back: black and white fall back into their places)
      stage.noir.turned = 0;
      const p = stage.project(e.x, e.y, 0, pt);
      sign.parried(p.x, p.y);
    } else if (e.type === "wordHush") phase("hush");
    else if (e.type === "wordDone" || e.type === "wordFailed") {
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
      sign.end();
    }
    if (st.word) sign.update(dt, stage.size.W, stage.size.H, w?.phase === "paint" ? w.ask : null);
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
    sign.end();
    fingers.clear();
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
