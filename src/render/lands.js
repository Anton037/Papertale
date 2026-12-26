// The mood of every page: its season and hour. What the ground is, what grows on it and who flies over it all follow
// from here, so a page is one place from end to end. (Its light is in stage.js, its trees in motifs.js, what people left
// there in wares.js, its hills' sights in landmarks.js, its air in play.js and its music in main.js.)
//   1-1 a spring morning under the cherries     2-1 a wind-blown stair up to a mountain shrine
//   1-2 a summer night full of fireflies        2-2 sunrise on the brook, the plums in blossom
//   1-3 a withered marsh, spider lilies         2-3 blue cold, a temple built onto the cliff
//   1-4 high summer: willow, iris, lotus        2-4 a village under the drifts, a storm coming in
//   1-5 autumn: maple leaves on the moss        2-5 hot springs: wet stone, candles, wooden pails
//   1-6 the night of the lantern festival       2-6 fire baskets along the road to the keep

/**
 * `cap`, `capDark`: the top of the ground and its shaded edge. `blades`: the grass hanging over it, light to dark.
 * `rim`: the bright line along it. `litter`: leaves lying on it. `back`, `front`, `cave`: what stands behind the path,
 * before it (low things only) and under a roof. `petals`: the colours of its wild flowers. `fliers`: butterflies,
 * dragonflies of these colours, or nobody. `hills`: the paper of the four rows of hills, near to far. `wall`: the back
 * wall of its caves. `caps`: which mushrooms grow there (props.js).
 */
const GREEN = {
  cap: "#7fae58",
  capDark: "#5e8c44",
  blades: ["#98c56c", "#89b85f", "#6c9c4a"],
  rim: "#a5cf78",
  back: ["tree", "reeds", "bush", "flowers", "cattails", "reeds", "tree", "rock"],
  front: ["flowers", "flowers", "tuft", "rock"],
  cave: ["rock", "candles", "rock", "shroom", "rock", "shroom"],
  petals: ["#f3c34a", "#dc5a4a", "#fbf5e6", "#6f86c9"],
  fliers: "butterfly",
  hills: ["#8dae78", "#93b08e", "#9db3a8", "#b3b5cc"],
  wall: ["#6a7490", "#4c556b"],
};
const WHITE = {
  snowy: true,
  back: ["pine", "pine", "rock", "bush", "sasa", "flowers"],
  front: ["rock", "flowers", "tuft"],
  cave: ["snowlamp", "rock", "rock", "snowlamp", "rock"],
  petals: ["#c9d8f0", "#e9eef8", "#a9c2e8"],
  hills: ["#dfe8f3", "#c4d2e6", "#a9bad6", "#94a6c8"],
  wall: ["#6a7490", "#4c556b"],
};
// (grass by the last violet light: a true green would turn to mud in it)
const DUSK = ["#93a3b4", "#a2a5c2", "#b2aac8", "#c0b2ce"];
const PAGES = {
  "1-B": { hills: DUSK },
  "1-1": { petals: ["#f3c34a", "#fbf5e6", "#f2a3b8", "#f7d774"] },
  "1-2": {
    cap: "#5f9660",
    capDark: "#447652",
    blades: ["#7db57a", "#6ba56c", "#4f875a"],
    rim: "#8cc48a",
    back: ["tree", "fern", "bush", "reeds", "fern", "tree", "rock", "cattails"],
    front: ["fern", "tuft", "bell", "rock"],
    earth: "#a98d74",
    earthSide: "#86705c",
    bushes: "#56805e",
    petals: ["#dfe6ff", "#b9a8e8", "#f3efe0"],
    fliers: null,
  },
  "1-3": {
    cave: ["rock", "candles", "rock", "rock", "candles"],
    cap: "#b3a05c",
    capDark: "#8d7a42",
    blades: ["#cdb970", "#bda662", "#98834a"],
    rim: "#d8c787",
    earth: "#b4936a",
    wall: ["#85725c", "#625343"],
    earthSide: "#8f7150",
    back: ["tree", "susuki", "susuki", "lily", "cattails", "susuki", "tree", "rock"],
    front: ["lily", "tuft", "tuft", "rock"],
    dry: true,
    hills: ["#b9a878", "#b8a988", "#b9ae9e", "#bcb4b8"],
    fliers: null,
  },
  "1-4": {
    cap: "#6fb05e",
    capDark: "#4d8a4c",
    blades: ["#8fca74", "#7dba66", "#599a50"],
    rim: "#a2d884",
    back: ["tree", "iris", "bush", "reeds", "iris", "tree", "rock", "bush"],
    front: ["iris", "tuft", "flowers", "rock"],
    petals: ["#fbf5e6", "#8fa8e8", "#c3b0ee"],
    lotus: true,
    ajisai: ["#7f9be0", "#a08fdc", "#d99ac6"],
    fliers: ["#5f9fd0", "#4f8fb8", "#78b8c8"],
  },
  "1-5": {
    caps: "autumn",
    cap: "#a3a04e",
    capDark: "#7d7838",
    blades: ["#bfb762", "#aea656", "#8a843e"],
    rim: "#cbc474",
    earth: "#bd8a58",
    // (the stone inside a hill is of the same family as the hill: blue slate looked like a hole in this page)
    wall: ["#866a55", "#634d3e"],
    earthSide: "#976a42",
    back: ["tree", "susuki", "bush", "flowers", "tree", "susuki", "rock", "tree"],
    front: ["flowers", "tuft", "rock", "tuft"],
    petals: ["#f2b53c", "#e8803a", "#fbf0d8"],
    bushes: "#a8863c",
    dry: true,
    hills: ["#c0a866", "#c9ac7c", "#ccb296", "#c4b4b4"],
    litter: ["#d6472c", "#e58a35", "#f0b440", "#b5371f"],
    fliers: ["#d8492f", "#c8402f", "#e07038"],
  },
  "1-6": {
    hills: DUSK,
    wall: ["#776a86", "#574c66"],
    back: ["tree", "bush", "reeds", "flowers", "tree", "bush", "rock"],
    petals: ["#fbf5e6", "#e8c9f0", "#f6d98a"],
    litter: ["#f0aabf", "#f9cdd8", "#ea9ab2"],
    fliers: null,
  },
  "2-1": { back: ["pine", "sasa", "rock", "pine", "sasa", "flowers"] },
  "2-2": {
    back: ["pine", "pine", "rock", "sasa", "flowers", "bush"],
    front: ["flowers", "rock", "tuft"],
    wall: ["#757285", "#555264"],
  },
  "2-3": { back: ["pine", "rock", "sasa", "rock", "pine", "flowers"] },
  "2-4": { back: ["pine", "rock", "susuki", "bush", "susuki", "pine"], front: ["rock", "tuft", "tuft"], dry: true },
  "2-5": {
    // (the springs keep the caves warm: no snow lies in here, and nothing freezes to the roof)
    warm: true,
    wall: ["#8a7468", "#65544c"],
    rock: "#94877a",
    rockSide: "#786a5e",
    snowy: false,
    cap: "#a39a90",
    capDark: "#7d746c",
    rim: "#c3bab0",
    earth: "#93816f",
    earthSide: "#6f6054",
    back: ["rock", "candles", "fern", "rock"],
    front: ["rock"],
    cave: ["rock", "candles", "fern", "rock", "pails", "candles", "rock"],
  },
  "3-1": {
    petals: ["#f3c34a", "#fbf5e6", "#f2a3b8", "#8fa8e8"],
    back: ["tree", "flowers", "bush", "tuft", "flowers"],
    fliers: null,
  },
  "2-6": { back: ["pine", "pine", "rock", "sasa", "bush", "sasa"] },
};
export const landOf = (id, snow) => ({ ...(snow ? WHITE : GREEN), ...PAGES[id] });
