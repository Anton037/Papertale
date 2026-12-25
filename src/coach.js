// Old Moth's reminders: when the player seems stuck on something a sign taught (struck by gold ink again and again,
// or falling at the same place), the lesson is shown once more, once per visit to the page. Pure, so it is tested.
import { NAMES } from "./voices.js";

const HINTS = {
  gold: {
    keys: "Gold can be parried, ink and steel alike: Parry (K or right click) just before it hits.",
    touch: "Gold can be parried, ink and steel alike: tap Parry just before it hits.",
  },
  violet: {
    keys: "Violet can't be parried: jump it, or Slip through it (L or Shift).",
    touch: "Violet can't be parried: jump it, or tap Slip as it comes.",
  },
};
const WINGS = {
  keys: "Struck while gliding? Let go of Jump and tap it again: the wings beat gold ink and crows away.",
  touch: "Struck while gliding? Lift your thumb and tap Jump again: the wings beat gold ink and crows away.",
};
const GUARD = {
  keys: "It parries whoever keeps hacking at its guard. Parry its strike, or Slip behind it, then hit back.",
  touch: "It parries whoever keeps hacking at its guard. Parry its strike, or Slip behind it, then hit back.",
};
const LOCK = {
  keys: "Caught on its weapon? Parry (K or right click) throws it back, and a Slip gets you out.",
  touch: "Caught on its weapon? Tap Parry to throw it back, or Slip to get out.",
};
const TRIES = 3; // struck (or fallen) this many times before the reminder
const NEAR = 8; // falls this close together count as the same place

/** `signs`: the page's signs ({x, text, touch}); `touch()`: whether the touch controls are in use. */
export function createCoach(signs, touch) {
  const said = new Set();
  const struck = { gold: 0, violet: 0 };
  let falls = [],
    pitBefore = false,
    glides = 0,
    stuns = 0;
  const say = (key, text) => {
    if (said.has(key)) return null;
    said.add(key);
    return text;
  };
  /** Read one game event; returns a reminder to show now, or null. */
  return function onEvent(e) {
    // a fall into ink that takes the last heart says "hurt" and then "die": one fall, counted once
    const fall = (e.type === "hurt" && e.pit) || (e.type === "die" && !pitBefore);
    pitBefore = e.type === "hurt" && e.pit;
    if (e.type === "hurt" && e.ink === "gold" && e.glide && ++glides >= 2) {
      const tip = say("wings", WINGS[touch() ? "touch" : "keys"]);
      if (tip) return tip;
    }
    if (e.type === "stunned" && ++stuns >= 2) return say("guard", GUARD[touch() ? "touch" : "keys"]);
    if (e.type === "bladeLock") return say("lock", LOCK[touch() ? "touch" : "keys"]);
    if (e.type === "parry") struck.gold = 0;
    else if (e.type === "slipPast" || e.type === "slip") struck.violet = 0;
    else if (e.type === "hurt" && e.ink && ++struck[e.ink] >= TRIES) {
      struck[e.ink] = 0;
      return say(e.ink, HINTS[e.ink][touch() ? "touch" : "keys"]);
    } else if (fall) {
      falls = [...falls.slice(-11), e.x];
      const near = (x) => Math.abs(x - e.x) < NEAR;
      if (falls.filter(near).length < TRIES) return null;
      falls = falls.filter((x) => !near(x));
      // the nearest sign before this place (a sign further back than a screen or two is about something else)
      const sign = signs.filter((s) => s.x <= e.x + 2 && s.x > e.x - 30).sort((a, b) => b.x - a.x)[0];
      if (!sign) return null;
      const lines = (touch() && sign.touch) || sign.text;
      return say(`sign${sign.x}`, `${sign.who ? NAMES[sign.who] : "Old Moth's sign"} said: ${lines.join(" ")}`);
    }
    return null;
  };
}
