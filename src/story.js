// The story, told by Old Moth between pages: short cards, a few lines each.

/** What is carved on the fox shrines (one hidden on some pages), a verse each. */
export const VERSES = {
  "1-3": "The bell has stopped. The bridge forgets its colour. The fox does not look down.",
  "1-5": "One stroke, and the straw lies in two. Behind it, all along, someone was waiting.",
  "2-2": "Under the ice the pond is still a pond. Bow lower, little fox.",
  "2-5": "So dark, and yet the stair knew where it was going. So did you.",
};

/** What is read aloud to the Hush, a line or two out of every lost page (ui/reading.js). */
export const READ = [
  "My name is Wick. I hold the ladder while the others light the lamps.",
  "A page that is read to stays awake: its ponds ripple, its mill wheels turn.",
  "The crows told me the book has a last page, and that it is blank.",
  "It was so white. It felt like it was waiting.",
  "A story without an ending is only holding its breath.",
  "I wrote seven endings, and none of them was right.",
  "When I woke, the ink was on the page. It was only dark. I said sorry to it.",
  "It wasn't angry. It was lost, the way I was lost.",
  "They counted heads at the top. They counted wrong. I had gone back.",
  "If you meet them, please be gentle. They are holding a door shut.",
  "So I folded it: two ears, a nose, a tail like a flame.",
  "If you are reading this, you are the ending I couldn't write.",
];
/** What the Hush says after each sitting: it only ever had the one word. */
export const ASKS = ["more?", "that is me.", "and then?"];

export const STORY = {
  /**
   * The lost pages: a diary torn out of the book, a page of it hidden on every page but the Guardians'. Together they
   * tell where the Hush came from, and who folded Kit.
   */
  lost: {
    "1-1": [
      "Wick's diary, page one",
      "My name is Wick. I am the youngest of the Lanternfolk, so I hold the ladder while the others light the lamps. One day I will be allowed to read to the book. I have been practising on the ducks.",
    ],
    "1-2": [
      "What the book is for",
      "Nobody writes in the great book. We only read to it. A page that is read to stays awake: its ponds ripple, its mill wheels turn. Grandmother says a page nobody reads to goes quiet, and that quiet is the only thing to be afraid of.",
    ],
    "1-3": [
      "The long bridge",
      "Today I counted the crows. Forty-one. They carry the news from page to page and get all of it wrong. They told me the book has a last page, and that it is blank. I laughed. Then I couldn't sleep.",
    ],
    "1-4": [
      "I went to look",
      "I took the paper boat, the one folded from an old letter, and I sailed to the back of the book. The crows were right. There is a last page, and nobody has ever written on it. It was so white. It felt like it was waiting.",
    ],
    "1-5": [
      "The Frog Lord's advice",
      "I asked the Frog Lord if a story should have an ending. He thought about it all afternoon. Then he said: a story without an ending is only holding its breath. I don't think he meant it as advice. I took it as advice.",
    ],
    "1-6": [
      "The night I didn't sleep",
      "I wrote seven endings and tore up all seven. In one, everybody left. In one, nobody did, and that was worse. The lamps burned low, and I had so much ink left, and the page was still so white.",
    ],
    "2-1": [
      "The ink",
      "I fell asleep with the pot in my lap. When I woke, the ink was on the page, and it wasn't an ending. It was only dark. I said sorry to it. I think that was the first thing anybody ever said to it.",
    ],
    "2-2": [
      "It grew",
      "It learned one word from me, and the word was hush. It crept from page to page looking for its story, and everything it held on to forgot its own. It wasn't angry. It was lost, the way I was lost.",
    ],
    "2-3": [
      "The lamps go out",
      "The grown-ups took the ladders and the lanterns and led everyone over the rope bridge, up and out of the book. They counted heads at the top. They counted wrong. I had gone back.",
    ],
    "2-4": [
      "Two who stayed",
      "The Heron and the Owl wouldn't leave. They put on their old armour, stood in front of the ink and let it take them, so that it would stop there for a while. If you meet them, please be gentle. They are holding a door shut.",
    ],
    "2-5": [
      "One clean sheet",
      "Down here it is dark, but the steam keeps the paper dry. I found one clean corner of the last page. It was too small to write on. So I folded it: two ears, a nose, a tail like a flame. I dipped its tip in the last of my ink, because the road out is long.",
    ],
    "2-6": [
      "For Kit",
      "It needed a light, so I gave it mine. It doesn't hurt. If you are reading this, little fox, you found all my pages, and you are the ending I couldn't write. Go and find the Hush. Your ink is for the road. Don't strike the Hush with it. Read to it.",
    ],
  },
  lastPage: [
    {
      art: "allPages",
      who: "Old Moth",
      text: "Twelve pages. You found every one. I have known this book all my life, little Kit, and nobody ever told me where the ink came from. Nobody ever told me about Wick.",
    },
    {
      art: "blankPage",
      who: "Old Moth",
      text: "So there is a last page after all. Tuck the diary into your scarf and go. The Hush is afraid, and what is afraid lashes out. Turn its blows if you must, but don't strike it. Stay close, and read.",
    },
  ],
  ending: [
    {
      art: "heldHand",
      who: "The last page",
      text: "It held on to Kit's paw for a long time. It had been spilled, and shouted at, and run away from. Nobody had ever stayed to the end of the page.",
    },
    {
      art: "andThen",
      who: "Wick's eighth ending",
      text: "Then it let go of everything it had been holding. It ran back into the paper, line after line, and it wasn't a stain any more. It was writing.",
    },
    {
      art: "ladders",
      who: "Old Moth",
      text: "The ladders came down over the rope bridge that same night, and the lanterns after them. Somebody small ran ahead of all the others, with no lantern to hold. Kit knew who it was at once.",
    },
    {
      art: "twoLights",
      who: "Wick",
      text: "“You kept it lit,” said Wick, and wanted nothing back. So Kit leaned in, forehead to forehead, until there was a light in both of them. It didn't hurt. There was enough for two.",
    },
    {
      art: "readAgain",
      who: "Old Moth",
      text: "And the next night they opened the book again, and read it from the first page. If you look closely at the last one, there is a small drop of ink in the corner. It is listening.",
    },
  ],
  prologue: [
    {
      art: "lamplight",
      who: "Old Moth, your teacher",
      text: "Every night the Lanternfolk read the great pop-up book by lamplight. Every night its pages unfolded: castles, ponds and snowy passes, all of paper.",
    },
    {
      art: "hush",
      who: "Old Moth",
      text: "Tonight the Hush crept in. It spilled its ink across the pages, and where the ink ran, the colour drained away and the paper creatures forgot themselves.",
    },
    {
      art: "slip",
      who: "Old Moth",
      text: "So you tied on your headband, little Kit, dipped your tail in ink and slipped into the book: a paper samurai with a lantern spark in your chest and a brush for a sword. Fold true, and bring the pages back.",
    },
    {
      art: "inks",
      who: "Old Moth",
      text: "Remember what I taught you. Gold glints before it strikes, and a ring of your own ink can turn it back. Violet can't be turned. A wise samurai steps aside.",
    },
  ],
  ch1: [
    {
      art: "pond",
      who: "Chapter One: Lantern Pond",
      text: "Lanterns used to float on this pond, under the cherry trees. Now it lies dark and still, and something tall in old armour stalks the reeds.",
    },
  ],
  wings: [
    {
      art: "crane",
      who: "Old Moth",
      text: "A folded crane came down from the reeds and looked at your inky tail for a long time. Then it showed you a stroke that isn't a blow: over the shoulder, and back.",
    },
    {
      art: "wings",
      who: "Old Moth",
      text: "What the brush paints comes alive. Hold Jump in the air and it paints you wings. The ink runs out in a long glide, but the ground always has more.",
    },
  ],
  heronIntro: [
    {
      art: "heron",
      who: "Old Moth",
      text: "The Ink Heron, once the sworn guard of this pond, holds all the colour this chapter had. Bow, then watch its beak: when it glints gold, paint your ring right before the jab.",
    },
  ],
  heronFreed: [
    {
      art: "heronFree",
      who: "Old Moth",
      text: "The ink ran out of the Heron's feathers, and under it was white paper again. All the colour it had held ran back into the chapter, and the pond's lanterns flickered to life.",
    },
    {
      art: "heronGift",
      who: "The Heron",
      text: "You fold well, little samurai. Take the stroke my own teacher gave me: in the air, strike, and you are the stroke yourself. A dash that hits can dash again.",
    },
    {
      art: "scarf",
      who: "Old Moth",
      text: "A teal paper scarf was knotted round Kit's neck, warm as a lantern. Only a samurai who has freed a Guardian may wear one. The road up to the snow is long and cold.",
    },
  ],
  ch2: [
    {
      art: "ridge",
      who: "Chapter Two: Snow Ridge",
      text: "Past the last red gate, the Hush has got into the wind itself. It gusts down from the snowed-in keep in long cold breaths.",
    },
  ],
  moon: [
    {
      art: "hare",
      who: "Old Moth",
      text: "The Moon Hare pounds rice cakes up here, all winter long. It painted its own legs under you, long and strong. Hold Down to dig in, then Jump, and you clear a cliff.",
    },
    {
      art: "mallet",
      who: "The Moon Hare",
      text: "And take my mallet, little brush-tail. In the air, hold Down and strike. Cracked paper, ice, thick heads: nothing stays whole under it.",
    },
  ],
  owlIntro: [
    {
      art: "owl",
      who: "Old Moth",
      text: "The Frost Owl, last warrior of the keep, rides the gusts with the ridge's colours under its wings. Its feathers glint gold, but the wind changes how fast they fly. Still your mind and watch the air.",
    },
  ],
  owlFreed: [
    {
      art: "owlFree",
      who: "Old Moth",
      text: "The Owl shook the frost and the ink from its wings, and the ridge had its colours again. The wind turned soft and the ridge's lights came on one by one.",
    },
    {
      art: "sleep",
      who: "Old Moth",
      text: "Two chapters bright again. Rinse your brush and rest, little Kit. The rest of the book still sleeps under the Hush... but that's a story for another night.",
    },
  ],
};

/** The same for the paper charms, by the page each hangs on. */
export const CHARM_WHISPERS = {
  "1-2": "Behind the lamp in the cellar is a ledge that leads nowhere. Or so it looks.",
  "1-4": "The last bank has a mouth, a hand's breadth over the ink. Come in low.",
  "1-5": "The stone fox watches the straw. Nobody watches what is under the fox's back.",
  "2-1": "In the lee of the great stair's head, the wind holds its breath.",
  "2-3": "Between two cracked floors, the cliff has room for one more.",
  "2-4": "The highest plank of snow has kept the cliff behind it dry.",
};

/** What is whispered about each page still lost, once its road has been walked to the end: where to look, not how. */
export const WHISPERS = {
  "1-1": "It slipped down behind a bank, they say. Everybody runs on. Nobody looks back.",
  "1-2": "Under the square, everybody turns right.",
  "1-3": "One post in the marsh is wider than the others. Knock on its far side.",
  "1-4": "Warm air rises where it leads nowhere, right under the first bank.",
  "1-5": "The cliff keeps something behind the beat.",
  "1-6": "Somebody used to live under those tiles. The door is on the side of the long glide.",
  "2-1": "The cellar under the cracked paper has a second room.",
  "2-2": "In the longest tunnel there is one dry spot. Look up from it.",
  "2-3": "The archer in the cliff stands in front of something.",
  "2-4": "Where the slope steps down, hares sleep out of the wind.",
  "2-5": "The last breath of steam blows past a wall that is hardly a wall.",
  "2-6": "Fall from the last landing, and let the wind have you.",
};
