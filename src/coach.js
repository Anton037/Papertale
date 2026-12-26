// Old Moth's whispers: nothing on a page is written on boards, so whoever seems stuck (struck by gold ink again and again,
// falling at the same place, or getting no further) is told what there is to know, once per visit to the page. That is
// what an animal there said, or a page's `hint` (levels/build.js). Pure, so it is tested.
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
  keys: "The more you swing, the quicker they answer. Wait for the sign over its head, parry, then hit back.",
  touch: "The more you swing, the quicker they answer. Wait for the sign over its head, parry, then hit back.",
};
const LOCK = {
  keys: "Caught on its weapon? Parry (K or right click) throws it back, and a Slip gets you out.",
  touch: "Caught on its weapon? Tap Parry to throw it back, or Slip to get out.",
};
// what a lost fight is told afterwards, while nobody is swinging at Kit: what it was that kept getting through...
const FELL = {
  greed: {
    keys: "You struck at raised guards. That is parried, and the blow that follows always hits. Parry first, then strike twice.",
    touch:
      "You struck at raised guards. That is parried, and the blow that follows always hits. Parry first, then strike twice.",
  },
  early: {
    keys: "Your parries came too soon. Let the weapon rise, wait for the gold flash, then parry at once.",
    touch: "Your parries came too soon. Let the weapon rise, wait for the gold flash, then tap Parry at once.",
  },
  late: {
    keys: "Your parries came too late. Don't wait for the blow: parry on the gold flash itself.",
    touch: "Your parries came too late. Don't wait for the blow: tap Parry on the gold flash itself.",
  },
  gold: {
    keys: "It was gold that got you. When a weapon flashes gold, parry (K or right click), then strike back once or twice.",
    touch: "It was gold that got you. When a weapon flashes gold, tap Parry, then strike back once or twice.",
  },
  violet: {
    keys: "It was violet that got you. No parry stops it: jump, or Slip through it (L or Shift).",
    touch: "It was violet that got you. No parry stops it: jump, or tap Slip as it comes.",
  },
};
// ...and who it was, for everyone who asks for something of their own. No word about buttons here, so one text does for all.
const BY = {
  archer: "The archer got you. Parry its arrows back at it, or run in between two shots and strike.",
  archerV: "The violet archer got you. Jump its arrows or slip through them, and get close to it quickly.",
  roller: "The snow roller got you. Jump what comes along the ground, then strike before it has the next one ready.",
  shinobi:
    "The shinobi got you. It crouches before it leaps: parry it in the air, or let it miss. Then strike while it skids.",
  shield: "The shield got you. Don't hack at it from the front: parry its strike, or plunge at its feet.",
  lancer: "The spear got you. It reaches further than you: parry the thrust, then step in and strike.",
  master:
    "The storm master got you. Its strings are long: parry each blow on its own flash, and strike after the last.",
  still: "The still master got you. The draw may be held back for long: wait for the gold flash, not for the click.",
  shade:
    "The shade got you. When it goes up in smoke, turn round: it steps out behind you, and its blow flashes first.",
  oni: "The oni got you. Jump the club, over your head or along the ground. Its fists are gold: parry those.",
  crow: "The crow got you. It glints gold before it swoops: parry just then, and strike it on the ground.",
  icicle: "An icicle got you. They shake before they fall: run on under them, or wait until they are down.",
  "warden sword":
    "The gate warden got you. Its lunges come unevenly: parry each on its own flash. Jump the violet slam.",
  "warden monk":
    "The monk got you. Its staff sweeps low in violet, then comes down in gold: jump first, then parry at once.",
  "warden archer":
    "The archer captain got you. Parry the arrows back to break its guard, and never stand still in the rain.",
  "warden drummer":
    "The drummer got you. The raised stick shows what comes: parry the gold beats, jump the violet ones.",
  "warden chain": "The chain got you. Whirled low, jump it. Thrown, parry it: that drags the warden in to you.",
  "warden twin":
    "The twins got you. They strike by turns: watch the one whose blade flashes, and don't stand between them.",
  "warden general":
    "The old general got you. Parry each lunge on its own flash. At half its ink it changes to the chain.",
  "hush swat": "The Hush got you. Its arms flash gold before they strike: parry each one, and it listens harder.",
  "hush rain": "The Hush's tears got you. They fall where the violet pools fill up: keep walking.",
  "hush cry": "The Hush's cry got you. The violet ring can't be jumped or turned: slip through it.",
  "hush letters": "The torn letters got you. They come one by one: parry each as it lets go.",
  "heron sweep": "The Heron's wave got you. Stay on the ground until it is nearly at your feet, then jump.",
  "heron stamp": "The Heron's foot got you. It stamps on whoever stays beneath it: strike, then step away.",
  "heron dive": "The Heron flew right through you. When it lifts off with a violet glint, jump or slip as it arrives.",
  "heron jab": "The Heron's beak got you. Between jabs it holds back: wait for the gold glint, not for the rhythm.",
  "heron rush": "The Heron's charge got you. Stand your ground and parry the beak when it is right in front of you.",
  "heron cross": "The Heron's leap got you. It stabs down gold on its way over: parry. It lands in violet waves: jump.",
  "heron sink": "The Heron came up under you. Its shadow stops and glints gold before it does: parry just then.",
  "heron tide": "The pond rose over you. When the Heron rears up in violet, get onto a plank and stay there.",
  "heron script":
    "The Heron's writing got you. Violet strokes fall where the thin lines show: be elsewhere. Parry the gold one.",
  "heron dark":
    "The Heron got you in the dark. Watch for its eye: when it turns gold, parry. The light you catch is for a lantern.",
  "owl dive": "The Owl dropped on you. It aims at where you stand: move only at the last moment, or slip.",
  "owl rake": "The Owl's talons got you. It glints gold on its perch, then swoops: parry as it reaches you.",
  "owl white": "The Owl came out of the snow. Look for its eyes: they light up on the side it comes from. Then parry.",
  "owl foot": "The Owl's wings got you. A gold wing: parry. Both wings up and violet: jump what rolls out.",
  "owl storm":
    "The Owl got you in the storm. Gold, it swoops: tap Jump as it reaches you. Violet, it drops: fly out from under it.",
  word: "Your own last word got you: a smudged sign is turned aside. Follow each grey stroke before it dries.",
  storm: "The storm got you. Hold Jump, and the wind carries your wings above the snow.",
  surge: "The waves got you. They roll out to both sides from where it lands: jump the one that comes to you.",
};
const TOLD = 2; // struck the same way this often in one life, it is worth a word
const HACKED = 8; // blows in one life that met a guard, for that to be the lesson
const TRIES = 3; // struck (or fallen) this many times before the reminder
const KNOWS = 4; // parries after which nobody has to be told what gold stands for
const NEAR = 8; // falls this close together count as the same place

const LOST = 30, // seconds about the same place without a fight, before whoever is there is told how to go on
  ABOUT = 13; // how far that place reaches

/** `signs`: what the page has to say, and where ({x, y, text, touch}); `touch()`: whether the touch controls are in use. */
export function createCoach(signs, touch) {
  const said = new Set();
  const struck = { gold: 0, violet: 0 };
  let parried = 0; // on this visit: whoever has done it a few times knows what gold is
  let falls = [],
    pitBefore = false,
    glides = 0,
    stuns = 0;
  const life = { greed: 0, early: 0, late: 0, gold: 0, violet: 0 }; // what struck Kit since it last stood up
  let by = {}; // and who
  let lost = null; // the lesson of the fight just lost
  const say = (key, text) => {
    if (said.has(key)) return null;
    said.add(key);
    return text;
  };
  /**
   * What to say about the life just lost: a parry at the wrong moment before anything else, then whoever struck most
   * and hasn't been spoken of, then the colour of it.
   */
  const lesson = () => {
    // (a Guardian has so many ways to strike that once is enough to ask about one)
    const often = (o) =>
      Object.entries(o)
        .filter(([k, n]) => n >= (/^(heron|owl) /.test(k) ? 1 : TOLD) && !said.has(`fell${k}`))
        .sort((a, b) => b[1] - a[1])
        .map(([k]) => k);
    const how = often(life);
    // (whoever lost it by hacking away needs to hear that first)
    if (life.greed >= HACKED && !said.has("fellgreed")) return "greed";
    return (
      how.find((k) => k !== "greed" && (k === "early" || k === "late")) ||
      often(by).find((k) => BY[k]) ||
      how.find((k) => k !== "greed") ||
      null
    );
  };
  /** What `s` has to say, once. */
  const tell = (s) => {
    const lines = (touch() && s.touch) || s.text;
    return say(`sign${s.x}`, `${s.who ? `${NAMES[s.who]} said` : "Old Moth whispers"}: ${lines.join(" ")}`);
  };
  let place = null, // where Kit has been for a while, and for how long
    stayed = 0;
  /** Kit gets no further for a long time: what there is to know about the place, or null. `busy`: a fight, or somebody speaks. */
  onEvent.stay = (dt, h, busy) => {
    if (!place || Math.abs(h.x - place.x) > ABOUT || Math.abs(h.y - place.y) > ABOUT * 0.7) {
      place = { x: h.x, y: h.y };
      stayed = 0;
    }
    if (busy || (stayed += dt) < LOST) return null;
    stayed = 0;
    const about = signs
      .filter((s) => !s.who && !said.has(`sign${s.x}`) && Math.abs(s.x - h.x) < ABOUT * 1.4 && Math.abs(s.y - h.y) < 9)
      .sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
    return about ? tell(about) : null;
  };
  return onEvent;
  /** Read one game event; returns a reminder to show now, or null. */
  function onEvent(e) {
    // a fall into ink that takes the last heart says "hurt" and then "die": one fall, counted once
    const fall = (e.type === "hurt" && e.pit) || (e.type === "die" && !pitBefore);
    pitBefore = e.type === "hurt" && e.pit;
    if (e.type === "hurt" && e.by) by[e.by] = (by[e.by] || 0) + 1;
    if (e.type === "clash" || e.type === "foeParry") life.greed++;
    else if (e.type === "parry") life.greed = Math.max(0, life.greed - 2);
    if (e.type === "hurt" && e.ink) life[e.early ? "early" : e.ink]++;
    // (it was counted as gold a moment ago, before the button came down)
    else if (e.type === "parryLate") (life.late++, (life.gold = Math.max(0, life.gold - 1)));
    else if (e.type === "die") {
      lost = lesson();
      for (const q in life) life[q] = 0;
      by = {};
    } else if (e.type === "respawn" && lost) {
      const k = lost;
      lost = null;
      return say(`fell${k}`, BY[k] || FELL[k][touch() ? "touch" : "keys"]);
    }
    if (e.type === "hurt" && e.ink === "gold" && e.glide && ++glides >= 2) {
      const tip = say("wings", WINGS[touch() ? "touch" : "keys"]);
      if (tip) return tip;
    }
    if (e.type === "stunned" && ++stuns >= 2) return say("guard", GUARD[touch() ? "touch" : "keys"]);
    if (e.type === "bladeLock") return say("lock", LOCK[touch() ? "touch" : "keys"]);
    if (e.type === "parry") (parried++, (struck.gold = 0));
    else if (e.type === "slipPast" || e.type === "slip") struck.violet = 0;
    else if (e.type === "hurt" && e.ink && ++struck[e.ink] >= TRIES) {
      struck[e.ink] = 0;
      if (e.ink === "gold" && parried >= KNOWS) return null;
      return say(e.ink, HINTS[e.ink][touch() ? "touch" : "keys"]);
    } else if (fall) {
      falls = [...falls.slice(-11), e.x];
      const near = (x) => Math.abs(x - e.x) < NEAR;
      if (falls.filter(near).length < TRIES) return null;
      falls = falls.filter((x) => !near(x));
      // the nearest sign before this place (a sign further back than a screen or two is about something else)
      const sign = signs.filter((s) => s.x <= e.x + 2 && s.x > e.x - 30).sort((a, b) => b.x - a.x)[0];
      return sign ? tell(sign) : null;
    }
    return null;
  }
}
