// Keyboard, mouse and touch, turned into one input snapshot per game step. Every press counts once, even a tap
// shorter than a frame: presses are latched until a game step reads them.
//
// Each held action remembers what holds it (a key, a mouse button, a finger), so a finger that lifts somewhere the
// game never hears about can't leave a button stuck "held" and swallow the next taps.
const KEYS = {
  left: ["ArrowLeft", "KeyA"],
  right: ["ArrowRight", "KeyD"],
  up: ["ArrowUp", "KeyW"],
  down: ["ArrowDown", "KeyS"],
  jump: ["Space", "ArrowUp", "KeyW"],
  act: ["KeyJ", "KeyX"],
  parry: ["KeyK", "KeyC"],
  dodge: ["KeyL", "ShiftLeft", "ShiftRight", "KeyZ"],
  word: ["KeyE", "KeyI", "KeyV"], // the last word
  pause: ["Escape", "KeyP"],
  restart: ["KeyR"], // held: restart the page
};

export function createInput(target = window) {
  const holders = new Map(); // action -> the set of keys, buttons and fingers holding it
  const pressed = new Set(); // actions pressed since the last read
  const touch = { x: 0, down: false };
  let flick = null; // a swipe over the open page (ui/lastWord.js looks out for them)
  const listeners = new Set();
  const actionsOf = (code) => Object.keys(KEYS).filter((a) => KEYS[a].includes(code));
  const isHeld = (a) => (holders.get(a)?.size || 0) > 0;

  /** `a` is pressed (by `by`: a key code, a mouse button or a finger). A fresh press always counts. */
  function press(a, by = a) {
    pressed.add(a);
    if (!holders.has(a)) holders.set(a, new Set());
    holders.get(a).add(by);
    for (const f of listeners) f(a);
  }
  function release(a, by = a) {
    const set = holders.get(a);
    if (!set) return;
    set.delete(by);
  }

  // the keys physically down now, kept through clear(): a key held through a pause still counts after resuming
  const physDown = new Set();
  const HELD_ONLY = ["left", "right", "up", "down"]; // re-held after a clear; presses (jump, pause…) never repeat
  addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const acts = actionsOf(e.code);
    if (!acts.length) return;
    physDown.add(e.code);
    // no page scroll from Space or the arrows; but a focused slider or box in Settings keeps its own keys
    const field = e.target instanceof Element && e.target.matches("input, textarea");
    if (!field && (e.code === "Space" || e.code.startsWith("Arrow"))) e.preventDefault();
    acts.forEach((a) => press(a, e.code));
  });
  addEventListener("keyup", (e) => {
    physDown.delete(e.code);
    actionsOf(e.code).forEach((a) => release(a, e.code));
  });
  // away from the window no key-up is heard: let go of everything
  const letGo = () => {
    holders.clear();
    physDown.clear();
  };
  addEventListener("blur", letGo);
  document.addEventListener("visibilitychange", () => document.hidden && letGo());
  // the mouse: left button acts, right button parries. Pointer events, and only a real mouse: the mouse events a
  // browser makes up after a finger's tap on the page must not strike.
  const MOUSE = { 0: ["act", "mouse0", 1], 2: ["parry", "mouse2", 2] };
  const onPage = (e) => !(e.target.closest && e.target.closest("button, .ui, .screen"));
  target.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || !MOUSE[e.button] || !onPage(e)) return;
    press(MOUSE[e.button][0], MOUSE[e.button][1]);
  });
  // a second button pressed or let go while another is held comes as a pointermove
  addEventListener("pointermove", (e) => {
    const m = e.pointerType === "mouse" && MOUSE[e.button];
    if (!m) return;
    if (e.buttons & m[2]) {
      if (e.target === target) press(m[0], m[1]);
    } else release(m[0], m[1]);
  });
  addEventListener("pointerup", (e) => {
    if (e.pointerType === "mouse" && MOUSE[e.button]) release(MOUSE[e.button][0], MOUSE[e.button][1]);
  });
  // no browser menu over the game: the right button parries
  // (but a text box keeps its menu: a long press there is how a phone pastes a save code)
  addEventListener("contextmenu", (e) => {
    if (!(e.target instanceof Element && e.target.matches("input, textarea"))) e.preventDefault();
  });

  /** A key for a direction, pressed just now, as a swipe that way. */
  function keyFlick() {
    const x = pressed.has("left") ? -1 : pressed.has("right") ? 1 : 0,
      y = x ? 0 : pressed.has("down") ? 1 : pressed.has("up") ? -1 : 0;
    return x || y ? { x, y, key: true } : null;
  }

  /** Read the input for one game step. */
  function read() {
    const x = (isHeld("right") ? 1 : 0) - (isHeld("left") ? 1 : 0) || touch.x;
    const inp = {
      x,
      down: isHeld("down") || touch.down,
      jumpHeld: isHeld("jump"),
      actHeld: isHeld("act"),
      parryHeld: isHeld("parry"),
      dodgeHeld: isHeld("dodge"),
      jump: pressed.has("jump"),
      act: pressed.has("act"),
      parry: pressed.has("parry"),
      dodge: pressed.has("dodge"),
      word: pressed.has("word"),
      flick: flick || keyFlick(),
    };
    pressed.clear();
    flick = null;
    return inp;
  }
  return {
    read,
    isHeld,
    press,
    release,
    touch,
    /** A finger or the mouse has swiped by (x, y), y down. */
    swipe: (x, y) => (flick = { x, y }),
    onPress: (f) => listeners.add(f),
    clear() {
      holders.clear();
      pressed.clear();
      flick = null;
      touch.x = 0;
      touch.down = false;
      // held again, not pressed again
      for (const c of physDown)
        for (const a of actionsOf(c))
          if (HELD_ONLY.includes(a)) (holders.get(a) || holders.set(a, new Set()).get(a)).add(c);
    },
  };
}
