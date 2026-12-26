// Chapter one: Lantern Pond. Every page is built round one idea of its own, and no two are walked the same way: a road
// in two storeys (1-1), a square with three errands (1-2), a marsh with no road at all (1-3), a page crossed on the wing (1-4), a
// hollow that moves to a drum (1-5), and a tower with a fight on every floor (1-6), up to the Ink Heron's pond.
//
// Map characters (see world.js, wonders.js, trials.js and game.js): # ground, = one-way ledge, w ink (from p.ink), x thorns,
// ^ warm air, Y reed wall (Kit clings to it), H lantern gate (open once its lantern "l" is struck), * spring reed, u straw,
// o lily pad, t bell and e its painted bridges, p and d the drum's paints, m ferry, h shrine, P start, F finish lantern,
// K page mark, L lost page, g star, 1-9 the animals with a tip, the inkfolk, from weak to strong: b footman, f shield bearer, s archer,
// v archer with violet ink, j shinobi, T spearman, B samurai, W warden; the elite: M storm master, A still master, N shade,
// O oni; and r crow.
import { book, page } from "./build.js";

/** 1-1, two storeys: a road through the thorns and a road of planks over it, with somebody on each, and then duels. */
function reedPath() {
  const b = book(20, [
    [
      34,
      (p) => {
        p.ground(0, 14, 3).ground(14, 34, 5).at(3, 3, "P").at(27, 5, "b");
        p.tell(
          "sparrow",
          7,
          3,
          ["New here? A D or arrows to walk.", "Jump with W, Space or Up."],
          ["New here? Walk with the left pad.", "Jump with the big button."],
        );
        p.tell(
          "mouse",
          19,
          5,
          ["Somebody up ahead. Your tail is a brush:", "strike with J, or a click."],
          ["Somebody up ahead. Your tail is a brush:", "tap Strike and paint."],
        );
        p.clear(31, 2, 34, 4).stars([31, 2]);
      },
    ],
    [
      32,
      (p) => {
        p.ground(0, 1, 2)
          .ink(1, 4)
          .ground(4, 18, 3)
          .hint(7, 3, ["See that reed? Land on it", "and up you go. Best thing here."]);
        p.at(12, 3, "*").ledge(10, 17, 7).ledge(4, 7, 10).stars([4, 11], [10, 8]);
        p.ground(18, 32, 6).at(28, 6, "b");
        // (the lost page: whoever drops off this bank and looks back)
        p.den([26, 3, 32, 5]).at(27, 3, "L");
        p.clear(18, 3, 20, 5).stars([19, 3]);
        p.tell(
          "frog",
          21,
          6,
          ["Watch for the gold over its head.", "Parry just then: K or right click."],
          ["Watch for the gold over its head.", "Tap Parry just then."],
        );
      },
    ],
    // the two storeys: whichever road Kit takes, two footmen are on it, and nobody on the other is done with (gate.js)
    [
      72,
      (p) => {
        p.ground(0, 72, 3).at(2, 3, "K");
        p.hint(7, 3, ["The gate opens when all have fallen.", "Who you run past waits for you there."]);
        p.at(13, 3, "*").ledge(15, 19, 7).ledge(21, 32, 9).ledge(35, 39, 8).ledge(41, 53, 10).ledge(56, 60, 7);
        p.at(27, 10, "b").at(47, 11, "b").at(24, 3, "b").at(50, 3, "b");
        p.row(31, 33, 3, "x").row(41, 43, 3, "x").ledge(35, 38, 13).stars([37, 3], [36, 14]);
        // a stair back up to the planks, for whoever would rather finish what is up there
        p.at(63, 3, "*");
      },
    ],
    [
      28,
      (p) => {
        p.ground(0, 8, 3).hint(3, 3, ["Lily pads sink under your feet.", "Don't doze off on one. I did."]);
        p.ink(8, 28).at(10, 2, "o").at(15, 2, "o").at(20, 2, "o").at(25, 2, "o").stars([17, 6]);
      },
    ],
    [
      53,
      (p) => {
        p.ground(0, 4, 3).ground(4, 8, 4).ground(8, 53, 5).at(10, 5, "K");
        p.hint(14, 5, ["A duel ground shuts behind you", "until the matter is settled."]);
        p.ring(27, 49, 5, [
          [["b", 15]],
          [
            ["b", 5],
            ["b", 17],
          ],
          [["B", 15]],
        ]);
        p.hint(21, 5, ["Hacking away only makes them quicker.", "Parry its strike, then hit back."]);
        p.clear(50, 2, 53, 4).stars([50, 2]);
      },
    ],
    [
      42,
      (p) => {
        p.ground(0, 2, 2).ink(2, 5).ground(5, 42, 3).at(34, 3, "F").game("balloon", 24);
      },
    ],
  ]);
  return { id: "1-1", chapter: 1, name: "The Reed Path", first: true, violet: false, arts: [], theme: "pond", ...b };
}

/** 1-2, three errands: a square before a great gate with three rows of stakes, and a lantern for each, in any order. */
function fireflyBanks() {
  const b = book(28, [
    // to the west, an island of straw
    [
      36,
      (p) => {
        p.ground(0, 25, 8).at(4, 8, "l").at(9, 8, "T");
        for (const x of [14, 16, 18]) p.block(x, 8, x + 1, 13, "u");
        p.tell(
          "mouse",
          22,
          8,
          ["This straw is thick. Stand still,", "hold Strike (J or click), let go."],
          ["This straw is thick. Stand still,", "hold Strike, then let go."],
        );
        p.ink(25, 36).at(27, 7, "o").at(32, 7, "o");
        p.stars([1, 8], [29, 11]);
      },
    ],
    // the square: a cellar under it, a scaffold over it
    [
      52,
      (p) => {
        p.ground(0, 52, 8).at(6, 8, "P").at(12, 8, "K");
        p.tell("tanuki", 9, 8, ["Big gate. Three lanterns open it:", "west, below and above."]);
        p.clear(18, 3, 42, 6).clear(16, 3, 19, 8).ledge(16, 19, 5).ledge(16, 19, 7);
        // (the lost page: everybody turns right down here)
        p.den([8, 3, 16, 6]).block(12, 3, 13, 6, "u").at(9, 3, "L");
        // (a charm: over the ledge behind the lamp)
        p.den([42, 4, 48, 6]).at(47, 4, "c");
        p.at(27, 3, "f").at(35, 3, "b").at(39, 3, "l");
        p.hint(
          23,
          3,
          ["A shield stops blows, but not at its feet.", "Hold Down and strike, or parry it."],
          ["A shield stops blows, but not at its feet.", "Pull down and strike, or parry it."],
        );
        p.at(24, 8, "*").ledge(26, 32, 12).at(30, 13, "b").ledge(34, 38, 15).ledge(27, 32, 18).at(29, 19, "*");
        p.ledge(33, 43, 22).at(40, 23, "l").at(36, 15, " ");
        p.at(46, 8, "s");
        p.ledge(20, 22, 15).stars([20, 16], [42, 23], [41, 3]);
        p.way(3, 8, "left").way(15, 8, "down").way(22, 8, "up").way(50, 8, "right");
      },
    ],
    // the gate, a row for each lantern, and the warden behind it
    [
      46,
      (p) => {
        p.ground(0, 46, 8);
        for (const x of [2, 4, 6]) p.block(x, 8, x + 1, 28, "H");
        p.at(11, 8, "K").tell(
          "frog",
          15,
          8,
          ["Behind there stands a warden. Parry gold.", "Violet you must jump, or Slip: L or Shift."],
          ["Behind there stands a warden. Parry gold.", "Violet you must jump, or tap Slip."],
        );
        p.at(23, 8, "W").at(31, 8, "|");
        p.clear(43, 5, 46, 7).stars([43, 5]);
      },
    ],
    // lights on the bank: two archers across the water, answered from the pads
    [
      42,
      (p) => {
        p.ground(0, 2, 5).ink(2, 18).at(4, 7, "o").at(8, 7, "o").at(13, 7, "o");
        p.ground(18, 42, 6).at(20, 6, "K").at(29, 6, "s").at(33, 6, "*").ledge(35, 41, 11).at(39, 12, "s");
        p.hint(
          23,
          6,
          ["Gold ink? Parry it back!", "K or right click, just before it hits."],
          ["Gold ink? Parry it back!", "Tap Parry just before it hits."],
        );
        p.ledge(27, 30, 14).stars([36, 12], [28, 15]);
      },
    ],
    // the last lantern stands on a post in the ink
    [
      46,
      (p) => {
        p.ink(0, 9).ground(3, 6, 8).at(4, 8, "l").ground(9, 46, 5);
        p.block(9, 5, 10, 28, "H").at(36, 5, "F").game("chimes", 18);
      },
    ],
  ]);
  return {
    id: "1-2",
    chapter: 1,
    name: "Firefly Banks",
    arts: [],
    theme: "pond",
    dusk: true,
    fierce: false,
    violet: false, // (not said yet: the frog before the warden is the first to speak of it)
    locks: true,
    ...b,
  };
}

/** 1-3, no road: posts, rafts, paint that lasts as long as a bell, and crows over all of it. */
function crowMarsh() {
  const b = book(30, [
    [
      24,
      (p) => {
        p.ground(0, 24, 4).at(3, 4, "P").at(18, 8, "r");
        p.hint(7, 4, ["The crows here glint gold and swoop.", "Parry them out of the air."]);
      },
    ],
    // old posts in the marsh, none of them wide
    [
      44,
      (p) => {
        p.ink(0, 44, 3);
        for (const [a, b, y] of [
          [4, 7, 4],
          [11, 13, 5],
          [17, 19, 7],
          [22, 29, 9],
          [32, 35, 6],
          [38, 40, 4],
        ])
          p.ground(a, b, y);
        // (the lost page: the widest post is hollow, and open on its far side)
        p.den([24, 5, 29, 8]).at(25, 5, "L").at(25, 13, "r");
        p.stars([30, 11]);
      },
    ],
    [
      28,
      (p) => {
        p.ground(0, 28, 4).at(2, 4, "K").at(19, 4, "v");
        p.hint(
          6,
          4,
          ["Violet ink can't be parried.", "Jump it, or Slip: L or Shift."],
          ["Violet ink can't be parried.", "Jump it, or tap Slip."],
        );
        p.row(23, 26, 4, "x");
      },
    ],
    // up the bamboo, to a road of planks over the treetops
    [
      24,
      (p) => {
        p.ground(0, 13, 4).tell("frog", 2, 4, [
          "No ladder? Hold toward the bamboo",
          "to cling, then Jump to kick off it.",
        ]);
        p.block(7, 8, 8, 17, "Y").ledge(4, 7, 16).ledge(8, 11, 9).ground(12, 24, 15).block(11, 4, 12, 15, "Y");
        p.at(15, 15, "K").at(20, 15, "T");
        p.clear(21, 12, 24, 14).stars([5, 17], [21, 12]);
        p.way(6, 4, "up");
      },
    ],
    [
      40,
      (p) => {
        p.ink(0, 40, 3).ledge(3, 6, 15).ledge(9, 15, 16).ledge(18, 20, 14).ledge(23, 30, 13).ledge(33, 37, 11);
        p.at(12, 20, "r").at(29, 17, "r");
        // (steps back up out of the hollow in the cliff, and shelves that stick out from under the road)
        p.ledge(0, 3, 11).ledge(4, 7, 12).ledge(26, 32, 10).ledge(11, 17, 13).stars([27, 11], [12, 14]);
      },
    ],
    // an island with a bell on it. Its bridges go on over the marsh, and back up to a shrine
    [
      62,
      (p) => {
        p.ground(0, 19, 4)
          .at(3, 4, "K")
          .hint(7, 4, ["Strike the temple bell:", "painted bridges wake while it rings."])
          .at(16, 4, "t");
        p.ink(19, 52, 3);
        p.row(20, 23, 4, "e").row(26, 29, 6, "e").row(32, 35, 8, "e").row(38, 41, 6, "e").row(44, 49, 4, "e");
        p.row(12, 16, 6, "e").row(16, 20, 9, "e").ledge(21, 26, 12).at(24, 13, "h").at(36, 12, "r");
        p.ground(52, 62, 4).at(59, 4, "f");
        p.stars([19, 10]);
      },
    ],
    // a split rock: in through its foot, and up the bamboo that has grown in the cleft
    [
      35,
      (p) => {
        p.ground(0, 25, 4).hint(3, 4, ["No ladder. Kick from wall to wall", "and you'll climb right up."]);
        p.block(7, 8, 16, 14).block(20, 4, 25, 12);
        p.block(16, 8, 17, 14, "Y").block(20, 4, 21, 12, "Y").ledge(17, 20, 8);
        p.ink(25, 35, 3).ground(28, 32, 6);
        p.clear(22, 8, 25, 10).stars([8, 14], [22, 8]);
        p.way(17, 4, "up");
      },
    ],
    // the monk's island: an old temple floor, and a warrior monk who has sworn to hold it
    [
      68,
      (p) => {
        p.ground(0, 31, 5)
          .at(2, 5, "K")
          .hint(6, 5, ["The monk's staff comes low, then high.", "Jump the violet, parry the gold."]);
        p.at(16, 5, "W").at(25, 5, "|").ink(31, 35, 3).ground(35, 68, 4).at(60, 4, "F").game("fortune", 54);
      },
    ],
  ]);
  return { id: "1-3", warden: "monk", chapter: 1, name: "Crow Marsh", arts: [], theme: "pond", ...b };
}

/** 1-4, on the wing: from a high bank down into warm air, and as little ground as can be. */
function inkPond() {
  const b = book(32, [
    [
      20,
      (p) => {
        p.ground(0, 17, 16)
          .ground(17, 20, 9)
          // (the lost page: right under the first bank, for whoever turns round on the wing)
          .den([9, 9, 17, 13])
          .at(10, 9, "L")
          .at(3, 16, "P")
          .tell("sparrow", 8, 16, ["Wings! You can paint wings now!", "Hold Jump in the air to glide."]);
        p.way(15, 16, "down");
      },
    ],
    [
      42,
      (p) => {
        p.ink(0, 24, 4).draft(1, 3, 4, 15);
        p.ground(24, 42, 6).at(26, 6, "K").at(35, 6, "b").at(38, 10, "r");
        p.hint(
          30,
          6,
          ["Plunge: hold Down, Strike in the air.", "You bounce off what you hit."],
          ["Plunge: pull down, Strike in the air.", "You bounce off what you hit."],
        );
        p.ledge(20, 23, 5).stars([21, 6]);
      },
    ],
    // stones with a footman on each: plunge from head to head
    [
      30,
      (p) => {
        p.ink(0, 30, 4);
        for (const [x, who] of [
          [5, "b"],
          [14, "f"],
          [23, "T"],
        ])
          p.ground(x, x + 4, 6).at(x + 2, 6, who);
      },
    ],
    // the long flight: one warm column to the next, and archers on the perches between
    [
      18,
      (p) => {
        p.ground(0, 18, 6)
          .at(2, 6, "K")
          .tell("turtle", 7, 6, ["Warm air rises over my pond.", "Glide into it: it lifts you up."]);
      },
    ],
    [
      78,
      (p) => {
        p.ink(0, 78, 4).draft(6, 9, 4, 20).draft(33, 36, 4, 25).draft(58, 61, 4, 18);
        p.ledge(18, 24, 12).at(22, 13, "s").ledge(45, 51, 13).at(49, 14, "s");
        p.at(68, 14, "r");
        p.ledge(47, 50, 8).ledge(38, 41, 7).stars([39, 8], [18, 13], [34, 27], [48, 9]);
      },
    ],
    // the captain's island
    [
      34,
      (p) => {
        p.ground(0, 34, 6)
          .at(3, 6, "K")
          .hint(7, 6, ["An archer captain keeps its distance.", "Send its arrows back to break its guard."]);
        p.at(18, 6, "W").at(28, 6, "|");
      },
    ],
    [
      62,
      (p) => {
        p.ground(0, 9, 6).hint(4, 6, ["The ferry of the Lanternfolk.", "Step aboard, and keep your ink ready."]);
        p.ink(9, 53).at(10, 6, "m");
        p.at(21, 10, "r").at(45, 10, "r").ledge(31, 38, 8).at(36, 9, "s");
        p.ground(53, 62, 6);
        p.ledge(20, 24, 9).stars([22, 10], [32, 9]);
      },
    ],
    // a storm master on the last island, then off a spring and home
    [
      26,
      (p) => {
        p.ground(0, 26, 6)
          .at(2, 6, "K")
          .hint(6, 6, ["A storm master never strikes just once.", "Parry to the last blow, then strike."]);
        p.at(17, 6, "M");
      },
    ],
    [
      60,
      (p) => {
        p.ink(0, 26, 4)
          .draft(9, 11, 4, 16)
          // (a charm: in the last bank, for whoever comes in low over the ink)
          .ground(23, 26, 5)
          .ground(26, 60, 8)
          .den([26, 5, 32, 7])
          .at(31, 5, "c")
          .at(52, 8, "F")
          .game("daruma", 45);
        p.stars([10, 18]);
      },
    ],
  ]);
  return { id: "1-4", warden: "archer", chapter: 1, name: "The Ink Pond", arts: ["wings"], theme: "pond", ...b };
}

/** 1-5, the drum: red paint holds on one beat and gold on the next, over ground, then over ink, then up a cliff. */
function mapleHollow() {
  const b = book(28, [
    [
      26,
      (p) => {
        p.ground(0, 26, 4).at(3, 4, "P").at(20, 4, "j");
        p.hint(8, 4, ["Shinobi! In the leaves! They leap!", "Parry them out of the air."]);
        p.ledge(13, 16, 6).ledge(17, 20, 9).stars([19, 10]);
      },
    ],
    [
      40,
      (p) => {
        p.ground(0, 12, 4).tell("squirrel", 5, 4, ["Hear the drum? Red planks hold", "on one beat, gold on the next."]);
        p.ink(12, 40).row(14, 18, 4, "p").row(21, 25, 5, "d").row(28, 32, 5, "p").row(35, 38, 4, "d");
        p.at(26, 10, "r");
      },
    ],
    // a bank the path runs under, bamboo up its face, and a straw wall on top that hides what stands behind it
    [
      34,
      (p) => {
        p.ground(0, 34, 4).at(2, 4, "K").at(28, 4, "f");
        p.block(16, 9, 27, 16).block(11, 8, 12, 20, "Y").block(15, 8, 16, 15, "Y");
        p.block(20, 16, 21, 22, "u").at(24, 16, "h");
        // (a charm: under the shrine, for whoever drops off behind it and turns back on the wing)
        p.den([22, 11, 27, 13]).at(22, 11, "c");
        p.stars([11, 21], [26, 16]);
      },
    ],
    // up the cliff, a beat to a step
    [
      32,
      (p) => {
        // (the lost page: in the cliff itself, behind the beat)
        p.ground(0, 20, 4).ground(20, 32, 17).den([20, 10, 26, 13]).at(25, 10, "L");
        p.row(2, 6, 6, "p").row(9, 13, 8, "d").row(3, 7, 10, "p").row(9, 13, 12, "d").row(14, 18, 14, "p");
        p.at(25, 17, "K");
        p.stars([0, 12], [19, 4]);
        p.way(1, 4, "up");
      },
    ],
    [
      22,
      (p) => {
        p.ground(0, 22, 17)
          .hint(3, 17, ["A shade steps through smoke.", "Turn round: its blow comes from behind."])
          .at(13, 17, "N");
        p.clear(18, 13, 22, 15).stars([18, 13]);
      },
    ],
    // the long way down: planks and wings by turns
    [
      50,
      (p) => {
        p.ink(0, 50, 3)
          .row(4, 8, 15, "p")
          .row(13, 17, 13, "d")
          .row(22, 26, 14, "p")
          .row(31, 35, 11, "d")
          .row(40, 44, 8, "p");
        p.at(19, 17, "r");
        p.ledge(0, 2, 12).ledge(45, 48, 4).stars([46, 5]);
      },
    ],
    [
      34,
      (p) => {
        p.ground(0, 34, 5)
          .at(3, 5, "K")
          .hint(7, 5, ["Every drum beat rolls out to you.", "Parry the gold ones, jump the violet."]);
        p.at(17, 5, "W").at(27, 5, "|");
      },
    ],
    // out of the leaves: the shinobi's own duel ground
    [
      32,
      (p) => {
        p.ground(0, 32, 5)
          .at(2, 5, "K")
          .ring(6, 30, 5, [
            [["j", 16]],
            [
              ["j", 6],
              ["b", 18],
            ],
            [
              ["T", 17],
              ["j", 5],
            ],
          ]);
      },
    ],
    [
      58,
      (p) => {
        p.ink(0, 24).row(4, 7, 5, "d").row(11, 14, 6, "p").row(18, 21, 5, "d");
        p.ground(24, 58, 5).at(50, 5, "F").game("balloon", 38);
        p.stars([9, 10]);
      },
    ],
  ]);
  return { id: "1-5", warden: "drummer", chapter: 1, name: "Maple Hollow", arts: ["wings"], theme: "pond", ...b };
}

/** 1-6, the tower: somebody to beat on every floor of it, and the warden waits on the roof. */
function lanternNight() {
  const W = 40; // the tower's inside
  const b = book(66, [
    [
      58,
      (p) => {
        p.ground(0, 58, 4).at(3, 4, "P").at(23, 4, "j");
        p.hint(8, 4, ["How you move is how you paint.", "Strike on the run, or out of a slip."]);
        p.at(31, 4, "K").hint(35, 4, [
          "A still master may hold its draw for long.",
          "Wait for the gold, not for the click.",
        ]);
        p.at(46, 4, "A");
        p.ledge(50, 53, 6).ledge(55, 58, 9).stars([56, 10]);
      },
    ],
    [
      W + 6,
      (p) => {
        // its walls: open at the foot on the left, and on the right under the roof
        p.ground(0, W + 6, 4)
          .block(0, 11, 3, 64)
          .block(W + 3, 4, W + 6, 49);
        p.at(5, 4, "K").tell("cat", 8, 4, ["Somebody waits on every floor.", "The roof belongs to the chain."]);
        p.tower(3, W + 3, 48, [6, 4]);
        // the first floor: a samurai at the foot of the stairs, a shield on them
        p.at(33, 4, "B").ledge(14, 20, 6).ledge(23, 28, 9).ledge(31, 38, 12).ledge(23, 28, 15).ledge(11, 20, 18);
        p.at(35, 13, "f").at(12, 19, "K").at(18, 19, "b");
        // the second: a reed, a spear at the top of it, and bamboo
        p.at(16, 19, "*")
          .ledge(20, 33, 24)
          .block(28, 30, 29, 36, "Y")
          .block(32, 25, 33, 36, "Y")
          .ledge(29, 32, 30)
          .at(26, 25, "T");
        p.ledge(33, 41, 35).at(39, 36, "K");
        // the third: warm air up the well, with somebody on every landing
        p.draft(18, 21, 33, 45).ledge(24, 30, 36).ledge(8, 15, 40).at(11, 41, "j").ledge(24, 31, 43).at(28, 44, "v");
        p.ledge(34, 44, 46);
        p.ledge(3, 7, 21).stars([41, 4], [37, 13], [4, 22], [8, 41]);
        p.way(12, 4, "up");
      },
    ],
    // the roofs
    [
      36,
      (p) => {
        p.ground(0, 36, 49)
          // (the lost page: the attic under these tiles, open to the side of the long glide)
          .den([29, 43, 36, 46])
          .at(30, 43, "L")
          .at(3, 49, "K")
          .hint(7, 49, ["Jump the chain when it whirls low.", "Parry its throw to reel the warden in."]);
        p.at(18, 49, "W").at(27, 49, "|");
        p.way(33, 49, "down");
      },
    ],
    // and down over the town, from bell to bell
    [
      74,
      (p) => {
        p.ink(0, 74, 4).ledge(16, 25, 42).at(22, 43, "t").at(12, 48, "r");
        p.row(30, 34, 40, "e").row(39, 43, 38, "e").ledge(47, 53, 34).at(51, 35, "s");
        p.ledge(70, 74, 16).ledge(6, 10, 40).ledge(22, 28, 39).stars([26, 40], [52, 35]);
      },
    ],
    [
      36,
      (p) => {
        p.ground(0, 36, 20).at(28, 20, "F").game("chimes", 20);
        p.clear(0, 17, 3, 19).stars([2, 17]);
      },
    ],
  ]);
  return {
    id: "1-6",
    warden: "chain",
    chapter: 1,
    name: "Lantern Night",
    arts: ["wings"],
    theme: "pond",
    dusk: true,
    ...b,
  };
}

function heronArena() {
  const p = page(46, 18);
  p.ground(0, 46, 3).at(3, 3, "P").at(12, 3, "D");
  return {
    id: "1-B",
    chapter: 1,
    name: "The Heron's Pond",
    arts: ["wings"],
    theme: "pond",
    boss: "heron",
    dusk: true,
    map: p.rows(),
    signs: {},
    hints: [{ x: 8.5, y: 3, text: ["Three perfect parries in a row", "leave you a gold ring: Strike throws it."] }],
    arena: {
      x0: 13,
      x1: 45,
      floor: 3,
      plats2: [
        [17, 6, 4],
        [38, 6, 4],
        [27, 9, 5],
      ],
      // the lanterns that come up out of the pond when the Heron has swallowed the light
      lamps: [
        [19, 6],
        [29.5, 3],
        [40, 6],
      ],
    },
  };
}

export const CHAPTER1 = {
  id: 1,
  name: "Lantern Pond",
  levels: [reedPath(), fireflyBanks(), crowMarsh(), inkPond(), mapleHollow(), lanternNight(), heronArena()],
};
