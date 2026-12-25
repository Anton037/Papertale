// Touch controls for phones and tablets: a floating stick on the left (left, right, and down to crouch or drop)
// and buttons on the right: Jump, Strike, Parry and Slip, and the red seal of the last word while it is to be had.
//
// A player who picks up a keyboard (an iPad with a keyboard case, a touch laptop) sees the page without the buttons;
// the next touch brings them back.
import { again } from "./hud.js";

export function createTouch(input, settings = {}) {
  const root = document.getElementById("touch");
  const zone = document.getElementById("stickZone");
  const base = document.getElementById("stickBase");
  const knob = document.getElementById("stickKnob");
  let stickId = null,
    ox = 0,
    oy = 0,
    downX = 0, // where the thumb came down
    downY = 0;
  const homeStyle = { left: base.style.left, bottom: base.style.bottom };

  const R = 46;
  function setStick(dx, dy) {
    const d = Math.hypot(dx, dy);
    if (d > R) {
      // the stick follows a thumb that slides past its rim, so turning around never needs a long slide back
      const k = 1 - R / d;
      ox += dx * k;
      oy += dy * k;
      dx -= dx * k;
      dy -= dy * k;
      // (moved as a picture: a new `left` would have the page laid out again for every bit the thumb slides)
      base.style.transform = `translate(${ox - downX}px, ${oy - downY}px)`;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    input.touch.x = dx > 14 ? 1 : dx < -14 ? -1 : 0;
    // crouching takes a clear pull downward, so a thumb that sags a little while running never crouches by mistake
    input.touch.down = dy > 32 && dy > Math.abs(dx) * 1.2;
  }
  // the browser can refuse a capture when the pointer has already ended
  const capture = (el, e) => {
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* the pointer already ended */
    }
  };
  zone.addEventListener("pointerdown", (e) => {
    if (stickId !== null) return;
    stickId = e.pointerId;
    capture(zone, e);
    // the stick appears where the thumb lands
    const r = zone.getBoundingClientRect();
    ox = e.clientX;
    oy = e.clientY;
    downX = ox;
    downY = oy;
    base.style.left = `${e.clientX - r.left - 60}px`;
    base.style.bottom = `${r.bottom - e.clientY - 60}px`;
    base.classList.add("on");
    setStick(0, 0);
  });
  zone.addEventListener("pointermove", (e) => {
    if (e.pointerId !== stickId) return;
    setStick(e.clientX - ox, e.clientY - oy);
  });
  const end = (e) => {
    if (e.pointerId !== stickId) return;
    stickId = null;
    base.classList.remove("on");
    setStick(0, 0);
    base.style.transform = "";
    base.style.left = homeStyle.left;
    base.style.bottom = homeStyle.bottom;
  };
  zone.addEventListener("pointerup", end);
  zone.addEventListener("pointercancel", end);
  zone.addEventListener("lostpointercapture", end);

  // The buttons share one touch area: a thumb that lands anywhere in the cluster presses the button whose edge is
  // nearest (so a press between two buttons, or a little off one, still goes to the button the thumb is closest to,
  // and no gap or overlapping rim swallows it). A finger holds its button until it lifts; a thumb that rolls onto
  // another button hands over only once it is well inside the new one, so resting between two never flickers.
  const pad = document.getElementById("tbtns");
  const btns = [...pad.querySelectorAll(".tb")];
  const holding = new Map(); // pointer id -> the button that finger holds now
  const REACH = 30; // px past a button's edge that still counts as pressing it
  // (the seal comes and goes and is spent by one press: only a thumb that means it presses it)
  const isSeal = (b) => b.dataset.a === "word",
    gone = (b) => b.classList.contains("hidden");
  function geo(b) {
    const r = b.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
  }
  function nearest(x, y) {
    let best = null,
      bd = Infinity;
    for (const b of btns) {
      if (gone(b)) continue;
      const g = geo(b);
      const d = Math.hypot(x - g.x, y - g.y) - g.r;
      if (isSeal(b) && d > 6) continue;
      if (d < bd) ((bd = d), (best = b));
    }
    return bd <= REACH ? best : null;
  }
  // a light tick under the thumb where the phone can (Android Chrome; Firefox and iPhones have no vibration for
  // web pages), so every press also shows: the button dips and a ring flicks out from it
  const tick = () => settings.vibrate && typeof navigator.vibrate === "function" && navigator.vibrate(6);
  const hold = (b, id) => {
    holding.set(id, b);
    tick();
    input.press(b.dataset.a, `p${id}`);
    b.classList.add("down");
    again(b, "hit");
  };
  const letGo = (b, id) => {
    input.release(b.dataset.a, `p${id}`);
    if (![...holding.values()].includes(b)) b.classList.remove("down");
  };
  pad.addEventListener("pointerdown", (e) => {
    const b = nearest(e.clientX, e.clientY);
    if (!b) return;
    e.preventDefault();
    capture(pad, e);
    hold(b, e.pointerId);
  });
  pad.addEventListener("pointermove", (e) => {
    const cur = holding.get(e.pointerId);
    if (!cur) return;
    for (const to of btns) {
      if (to === cur || isSeal(to)) continue;
      const g = geo(to);
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > g.r * 0.85) continue;
      holding.delete(e.pointerId);
      letGo(cur, e.pointerId);
      hold(to, e.pointerId);
      return;
    }
  });
  const up = (e) => {
    const cur = holding.get(e.pointerId);
    if (!cur) return;
    holding.delete(e.pointerId);
    letGo(cur, e.pointerId);
  };
  pad.addEventListener("pointerup", up);
  pad.addEventListener("pointercancel", up);
  pad.addEventListener("lostpointercapture", up);
  // let go of every finger: hidden controls can't hear one lift
  function releaseAll() {
    if (stickId !== null) end({ pointerId: stickId });
    for (const [id, b] of holding) input.release(b.dataset.a, `p${id}`);
    for (const b of document.querySelectorAll(".tb.down")) b.classList.remove("down");
    holding.clear();
  }
  let want = false, // the game wants the touch controls (playing on a touch screen)
    keys = false; // ...but the player is on a keyboard just now
  const apply = () => {
    const on = want && !keys;
    root.classList.toggle("hidden", !on);
    document.body.classList.toggle("touch-play", on);
  };
  // a page is being played: the HUD is up and no card is over it
  const playing = () =>
    !document.getElementById("hud")?.classList.contains("hidden") && !document.querySelector("#screens .screen");
  const MODS = new Set(["Shift", "Control", "Alt", "Meta", "AltGraph", "CapsLock", "Tab"]);
  addEventListener("keydown", (e) => {
    if (e.repeat || keys || !want || MODS.has(e.key) || e.ctrlKey || e.metaKey) return;
    keys = true;
    releaseAll(); // not input.clear(): the key just pressed must count
    apply();
  });
  addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType !== "touch") return;
      // a touch laptop that started on the keyboard gets the controls at its first touch on a page
      if (!want && playing()) want = true;
      keys = false;
      apply();
    },
    true,
  );

  return {
    show(on) {
      want = on;
      apply();
      if (!on) {
        releaseAll();
        input.clear();
      }
    },
  };
}
