// What the slips in the fortune boxes say (render/games.js paints them). The words such slips really
// carry are in kanji.js; `luck` is what they mean. Each slip has two lines of at most 30 letters. Tips among them are true.
export const FORTUNES = {
  great: {
    luck: "Great luck",
    says: [
      ["The brush is with you today.", "Do not tell the Heron."],
      ["A fox with nine tails", "will read this slip."],
      ["Everything you fold today", "stays folded."],
    ],
  },
  good: {
    luck: "Good luck",
    says: [
      ["Patience opens every guard.", "So does a parry."],
      ["A thin place in the earth", "hides more than worms."],
      ["Money comes to you.", "It is round and glimmers."],
    ],
  },
  small: {
    luck: "Small luck",
    says: [
      ["You will find something small.", "It was in your fur all along."],
      ["Crouch beside a friend.", "Friends like that."],
      ["Look down before you leap.", "Then leap anyway."],
    ],
  },
  late: {
    luck: "Luck, but later",
    says: [
      ["Your luck is on its way.", "It stopped for noodles."],
      ["Good news will come,", "carried by a snail."],
      ["Rest by a lantern first.", "Heroes nap as well."],
    ],
  },
  bad: {
    luck: "Bad luck",
    says: [
      ["Beware of the second swing.", "The first was a polite hello."],
      ["Somebody has eaten", "your rice ball."],
      ["It will rain.", "You are made of paper."],
    ],
  },
  worst: {
    luck: "Very bad luck",
    says: [
      ["This slip was meant", "for the Owl. Pass it on."],
      ["Do not shake this box.", "Oh. Too late."],
      ["At least it cannot get", "any worse than this slip."],
    ],
  },
};
