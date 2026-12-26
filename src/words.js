// What Kit says before the last word, and what is sometimes said to that (see game/lastWord.js). Short, dry and never
// cruel: whoever is struck is only a paper creature with ink in it, and is free afterwards.
// Each line is [what Kit says, and the answer if there is one].
const ANY = [
  ["One stroke. Watch closely."],
  ["This page is mine."],
  ["Mind the wet ink."],
  ["I'll keep this short."],
  ["Full stop."],
  ["You're a blot. I'm the brush."],
  ["Hold that pose.", "What pose?"],
  ["It's already over.", "What is?"],
  ["Don't look down.", "...Oh."],
  ["You blinked.", "I did not."],
];
const LINES = {
  footman: [
    ["Go home. Tell them you slipped.", "I might, actually."],
    ["First day?", "...Is it that obvious?"],
    ["You stand very well. For now."],
  ],
  shield: [["Nice door. I'll let myself in."], ["That covers the front.", "It covers everythi..."]],
  archer: [["You missed.", "I haven't fired yet."], ["Too close for arrows, isn't it?"]],
  roller: [["Snow melts."], ["Nice ball. Catch.", "Catch what?"]],
  shinobi: [["I see you.", "No, you don't."], ["Quiet feet. Loud breathing."], ["Bring a bigger log."]],
  crow: [["Shoo.", "Caw?"], ["One feather out of place."]],
  blade: [
    ["You guard the wrong side.", "Which side is..."],
    ["Good stance. Wrong fox."],
    ["You've practised for years. So has the ink."],
  ],
  lancer: [["Long spear. Short story."], ["Reach isn't everything.", "It's quite a lot."]],
  master: [["Every storm runs out of rain.", "Not this one."], ["Three cuts? I need one."]],
  still: [["You waited too long.", "...Perhaps."], ["Now we both stand still."]],
  shade: [["Smoke still casts a shadow."], ["Found you.", "Nobody finds me."]],
  oni: [
    ["The bigger the page, the longer the stroke.", "Hm?"],
    ["Put the club down. Last chance.", "NO."],
  ],
  warden: [
    ["Your gate. My way.", "Not yet."],
    ["I only came to pass through."],
    ["You're standing on my page.", "Then take it."],
  ],
  heron: [["You used to catch fish, not foxes."], ["Hold on. I'll have you out of there."], ["Old bird. Look at me."]],
  owl: [["You're up late."], ["Wise ones know when to land."], ["I'm not cold. Are you?"]],
};
LINES.archerV = LINES.archer;
// what is said to a sign with a stroke missing, by whoever is still there to say it, and to a smudge
const GOOD = ["You forgot a stroke.", "Unfinished. Like me.", "Ow.", "I felt that.", "Still... standing."];
const SMUDGE = [
  "What does that say?",
  "Is that a chicken?",
  "Nice scribble.",
  "That's not a word.",
  "Practise, little fox.",
  "Did you sneeze?",
  "My turn.",
];
const SMUDGE_OWN = {
  crow: ["Caw. Caw. Caw."],
  shade: ["Even smoke writes better."],
  still: ["You rushed it."],
  oni: ["HA. HA. HA."],
  warden: ["This gate wants spelling.", "Read it back to me."],
  heron: ["A blot. How sad.", "The pond can't read it."],
  owl: ["Wrong stroke order.", "Go back to school."],
};
const LAST_HEART = [["Still standing."], ["One heart is plenty."], ["Not today."]];

const said = []; // the last few, so none comes twice in a while
/** A line for whoever it is: mostly one of their own. */
export function lineFor(kind, { low = false } = {}, dice = Math.random) {
  const own = LINES[kind] || [],
    guardian = kind === "heron" || kind === "owl";
  const pool = low && dice() < 0.6 ? LAST_HEART : own.length && (guardian || dice() < 0.65) ? own : ANY;
  let open = pool.filter((l) => !said.includes(l));
  if (!open.length) open = [...own, ...ANY].filter((l) => !said.includes(l));
  const line = open[Math.floor(dice() * open.length)] || pool[0];
  said.push(line);
  if (said.length > 6) said.shift();
  return { say: line[0], reply: line[1] || "" };
}
/** What they say to a sign that went wrong ("good" or "smudge"). */
export function answerTo(kind, grade, dice = Math.random) {
  const own = grade === "smudge" ? SMUDGE_OWN[kind] : null,
    pool = own && dice() < 0.6 ? own : grade !== "smudge" ? GOOD : kind === "crow" ? SMUDGE_OWN.crow : SMUDGE;
  let open = pool.filter((l) => l !== answered);
  if (!open.length) open = pool;
  return (answered = open[Math.floor(dice() * open.length)] || pool[0]);
}
let answered = "";
export const ALL_LINES = [ANY, LAST_HEART, ...Object.values(LINES)].flat();
export const ALL_ANSWERS = [GOOD, SMUDGE, ...Object.values(SMUDGE_OWN)].flat();
