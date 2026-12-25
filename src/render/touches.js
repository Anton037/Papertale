// What the page's paper throws when Kit strikes it: petals off a flower, down off a cattail, leaves and a fruit out of
// a tree, a spark off a lantern. A table of scraps per kind of prop, and the sound each makes.

const PETALS = ["#f3c34a", "#e88aa0", "#fbf5e6", "#c9a8ff"];
const GREENS = ["#6a9a48", "#86b55c", "#557d3c"];
const WOOD = ["#c9a46a", "#8a6a3e", "#f6ecd6"];
const ICE = ["#e9fbff", "#bfe3f2", "#ffffff"];
const FROST = ["#c9d9de", "#ffffff", "#9fb6b0"];
const SNOW = ["#ffffff", "#eef4fb", "#dfe7f2"];

const UP = Math.PI / 2;
// cut leaves and petals hang in the air and sway; chips and splinters just fly and drop
const drift = { speed: 2.6, up: 1.4, grav: 1.6, drag: 2, flutter: 2, life: 2.4, dir: UP, spread: 2.6 };
const chips = { speed: 3.5, up: 1.6, grav: 13, drag: 1.2, flutter: 0.2, life: 0.6, dir: UP, spread: 2.2 };

/** kind -> what flies (`h`: how high up it comes from) and the sound recipe it answers with. */
const THROWS = {
  flowers: { h: 0.55, n: 10, colors: PETALS, size: 0.16, how: drift, sound: "snip" },
  tuft: { h: 0.25, n: 6, colors: GREENS, size: 0.13, how: { ...drift, life: 1.3, grav: 4 }, sound: "snip" },
  reeds: { h: 0.9, n: 6, colors: GREENS, size: 0.15, how: { ...drift, life: 1.6, grav: 3 }, sound: "snip" },
  // a cattail bursts into down that hangs about for a long while
  cattails: {
    h: 1.5,
    n: 16,
    colors: ["#f6ead2", "#e6d2ac", "#fffaf0"],
    size: 0.1,
    how: { ...drift, speed: 1.8, up: 0.9, grav: 0.35, drag: 1.4, life: 4.2 },
    sound: "down",
  },
  bush: { h: 0.6, n: 9, colors: GREENS, size: 0.17, how: drift, sound: "leaves" },
  tree: {
    h: 2.4,
    n: 10,
    colors: ["#6fa354", "#5f9148", "#9cc46a", "#d8b878"],
    size: 0.2,
    how: { ...drift, speed: 1.6, up: 0, grav: 1, life: 3.4 },
    sound: "leaves",
  },
  rock: { h: 0.4, n: 5, colors: ["#b9b0a4", "#8d857b", "#fff3c4"], size: 0.07, how: chips, sound: "chink" },
  // what grows on one page or another (grows.js)
  susuki: {
    h: 1.3,
    n: 14,
    colors: ["#f3e8cf", "#dfcfa8", "#fffaf0"],
    size: 0.1,
    how: { ...drift, speed: 1.8, up: 0.9, grav: 0.4, drag: 1.4, life: 3.8 },
    sound: "down",
  },
  lily: { h: 0.8, n: 9, colors: ["#d23a2c", "#b52a26", "#ee7a52"], size: 0.14, how: drift, sound: "snip" },
  iris: { h: 0.8, n: 8, colors: ["#5a54b4", "#8a5cb8", "#f2c94e"], size: 0.15, how: drift, sound: "snip" },
  sasa: { h: 0.6, n: 7, colors: ["#5f8456", "#759a62", "#ffffff"], size: 0.15, how: drift, sound: "leaves" },
  fern: { h: 0.5, n: 7, colors: GREENS, size: 0.13, how: drift, sound: "leaves" },
  bell: { h: 0.6, n: 7, colors: ["#d9d2f2", "#c4b6ea", "#c4ff7a"], size: 0.11, how: drift, sound: "ring" },
  // lights: wax and sparks, or packed snow
  candles: { h: 0.5, n: 5, colors: ["#ffe2a0", "#f4ead2", "#c8402f"], size: 0.06, how: chips, sound: "knock" },
  snowlamp: { h: 0.4, n: 9, colors: [...SNOW, "#ffe2a0"], size: 0.09, how: chips, sound: "down" },
  brazier: { h: 1.4, n: 12, colors: ["#ffdc88", "#ff9a3c", "#e8602c"], size: 0.06, how: { ...drift, speed: 2.4, up: 2.6, grav: 0.6, life: 1.3 }, sound: "flame" }, // prettier-ignore
  lampstring: { h: 1.8, n: 6, colors: ["#ffe2a0", "#e8604a", "#fff4d8"], size: 0.08, how: drift, sound: "paperLamp" },
  stall: { h: 1.1, n: 8, colors: ["#c8402f", "#f7ecd6", "#f0b93c"], size: 0.1, how: chips, sound: "knock" },
  pails: { h: 0.4, n: 6, colors: ["#c79a5e", "#a67a44", "#f8f4ea"], size: 0.09, how: chips, sound: "knock" },
  // the caps puff out their glowing dust
  shroom: {
    h: 0.6,
    n: 9,
    colors: ["#8fe0d0", "#c8fff2"],
    size: 0.06,
    how: { ...drift, speed: 1.4, grav: -0.25, life: 2.2 },
    sound: "ring",
  },
  lantern: {
    h: 1.9,
    n: 6,
    colors: ["#ffe2a0", "#ffc56b"],
    size: 0.06,
    how: { ...chips, grav: 5, life: 0.9 },
    sound: "knock",
  },
  sign: { h: 2.2, n: 4, colors: WOOD, size: 0.08, how: chips, sound: "knock" },
  mark: { h: 1.9, n: 0, sound: "knock" },
  // what people left along the path (wares.js)
  jizo: { h: 0.8, n: 4, colors: ["#b9b0a4", "#8d857b"], size: 0.06, how: chips, sound: "chink" },
  cairn: { h: 0.6, n: 5, colors: ["#b9b0a4", "#8d857b"], size: 0.08, how: chips, sound: "chink" },
  umbrella: { h: 1.5, n: 7, colors: ["#c8402f", "#f7ecd6", "#d9a53a"], size: 0.12, how: drift, sound: "paperLamp" },
  barrels: { h: 0.7, n: 8, colors: ["#f0e3bd", "#a98a4e", "#c8402f"], size: 0.1, how: chips, sound: "knock" },
  drum: { h: 0.9, n: 5, colors: ["#f7ecd6", "#d9a53a"], size: 0.06, how: chips, sound: "drum" },
  windbell: { h: 1.5, n: 2, colors: ["#eefaff", "#a9d8d8"], size: 0.05, how: chips, sound: "bellring" },
  bamboo: { h: 0.6, n: 6, colors: ["#8fae58", "#dff3fa", "#dff3fa"], size: 0.07, how: chips, sound: "knock" },
  blades: { h: 0.8, n: 0, sound: "steel" },
  rack: { h: 1.2, n: 4, colors: WOOD, size: 0.08, how: chips, sound: "steel" },
  snowhare: { h: 0.4, n: 14, colors: ["#ffffff", "#eef4fb", "#dfe7f2"], size: 0.12, how: chips, sound: "down" },
};
/** On the ridge what grows is frosted: it throws ice and snow, not petals. */
const SNOWY = { flowers: ICE, tuft: FROST, reeds: FROST, cattails: SNOW, bush: SNOW };

export function createTouches({ fx, sfx, level, snow, panAt }) {
  // one blow, one sound of each sort, however many things it caught
  let heard = new Set(),
    heardT = -1;
  let clock = 0;
  // the notes of ringing things climb the music's chord while they come close together, and come back down again
  const TUNE = [0, 1, 2, 3, 4, 3, 2, 1];
  let note = 0,
    noteT = -9;
  function ring(p) {
    note = clock - noteT < 2.2 ? note + 1 : 0;
    noteT = clock;
    sfx.play("ring", { n: TUNE[note % TUNE.length], pan: panAt(p.x) });
  }
  let chimes = 0;
  const chime = (p) => sfx.play("windbell", { n: chimes++, pan: panAt(p.x) });
  // flames flare with a breath when Kit runs by, and a spark or two goes up
  const FLAMES = new Set(["candles", "snowlamp", "brazier", "lampstring"]);
  level.onRing = (p) => {
    if (FLAMES.has(p.kind)) {
      const w = THROWS[p.kind];
      if (p.kind !== "lampstring") sfx.play("flame", { k: p.kind === "brazier" ? 0.5 : 0.15, pan: panAt(p.x) });
      return fx.scraps(p.x, p.y + w.h, { ...THROWS.brazier.how, n: 2, colors: THROWS.brazier.colors, size: 0.04 });
    }
    if (p.kind === "windbell") {
      p.swv += Math.sign(p.x - 0.01) * 0.6;
      return chime(p);
    }
    ring(p);
    fx.scraps(p.x, p.y + 0.6, {
      ...THROWS.shroom.how,
      n: 3,
      colors: THROWS[p.kind].colors,
      size: 0.05,
      life: 1.4,
    });
  };
  level.onStruck = (p) => {
    const w = THROWS[p.kind];
    if (p.kind === "pine") {
      // (snow off its boughs, as a thump beside it brings down)
      if (snow) level.onSnowFall?.(p.x, p.y + 1.6 * p.s, p.s);
      return;
    }
    if (!w) return;
    if (w.n)
      fx.scraps(p.x, p.y + w.h * p.s, {
        ...w.how,
        n: w.n,
        size: w.size,
        colors: (snow && SNOWY[p.kind]) || p.obj.userData.leaves || w.colors,
        z: Math.max(0, p.obj.position.z + 0.4),
      });
    // a tree in fruit lets one go
    const fruit = p.obj.userData.fruit;
    if (fruit && Math.random() < 0.5)
      fx.scraps(p.x + (Math.random() - 0.5), p.y + 1.9, {
        n: 1,
        colors: [fruit],
        speed: 0.4,
        up: 0,
        size: 0.24,
        life: 1.1,
        grav: 9,
        drag: 0.2,
        flutter: 0,
      });
    if (w.sound === "ring") return ring(p);
    if (w.sound === "bellring") return chime(p);
    if (w.sound === "steel") {
      fx.sparks(p.x, p.y + w.h, { n: 7, speed: 9 });
      return sfx.play("clash", { pan: panAt(p.x) });
    }
    if (clock !== heardT) (heard.clear(), (heardT = clock));
    if (heard.has(w.sound)) return;
    heard.add(w.sound);
    sfx.play(w.sound, { snow, k: 1, pan: panAt(p.x) });
  };
  return { update: (dt) => (clock += dt) };
}
