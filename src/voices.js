// Who says what on the pages. The small animals by the path (render/tellers.js) are friends: they give a tip in their own
// words, and have a remark to spare. The Hush's fighters (render/taunts.js) are not: short lines in the voice of their
// kind, never while a blow is on its way. Pure, so it is tested.

/** How the coach names whoever gave a tip. */
export const NAMES = {
  sparrow: "The sparrow",
  frog: "The frog",
  tanuki: "The tanuki",
  mouse: "The travelling mouse",
  turtle: "The old turtle",
  squirrel: "The squirrel",
  cat: "The cat",
  hare: "The hare",
  ermine: "The ermine",
  monkey: "The bather",
};

/**
 * What an animal says besides its tip: `chat` to a Kit who stays a while, `struck` when Kit's tail catches it, `cheer`
 * when somebody falls near by, `again` when Kit comes back from a defeat, `woken` when it was asleep.
 */
export const CHATTER = {
  sparrow: {
    chat: [
      "I counted your tails.|There's only the one?",
      "The crows get every story wrong.|I get them right, but quicker.",
    ],
    struck: ["Hey! Feathers!", "I'm on your side!"],
    cheer: ["Did you see that? I saw that!", "Again! Again!"],
    again: ["You're back! I wasn't worried.|I was very worried."],
    woken: ["I wasn't asleep. Who's asleep?"],
    pet: ["Oh. Oh! Left wing next, please.", "Careful, I'm mostly fluff."],
  },
  frog: {
    chat: ["The Frog Lord says a story|without an end holds its breath.", "Rain tomorrow. Or not.|One of the two."],
    struck: ["Ribbit! That's my good side.", "Do I look like a footman?"],
    cheer: ["Splat. Lovely.", "Ha! That one won't croak again."],
    again: ["Fell down? Good.|That's half of jumping."],
    woken: ["Mm? Is it spring?"],
    pet: ["Not dry hands, I hope.|...Go on, then.", "Hmm. Warts and all."],
  },
  tanuki: {
    chat: [
      "I once turned into a kettle.|Nobody noticed. Best day of my life.",
      "This hat? Won it|from a man with no head.",
    ],
    struck: ["Oof! Mind the belly.", "That's how you treat a drum?"],
    cheer: ["Pon-poko-pon! Well struck!", "I'd have done the same.|From further away."],
    again: ["Back already?|I kept your place warm."],
    woken: ["Five more minutes, landlord."],
    pet: ["The belly! Yes. There.|Don't stop.", "If I drum, it's your fault."],
  },
  mouse: {
    chat: ["A thousand miles on foot.|Well. They're small feet.", "Every road is long|if your legs are short."],
    struck: ["My hat!", "I walked all this way for that?"],
    cheer: ["I'll tell them in the next village.", "Neat work. Very neat."],
    again: ["One foot, then the other.|You know the rest."],
    woken: ["Oh! I was only resting my hat."],
    pet: ["Under the hat. Ahh.", "A thousand miles,|and nobody ever did that."],
  },
  turtle: {
    chat: [
      "I was here before the pond.|It asked me if it could stay.",
      "Slow is smooth.|Then I forget how it goes on.",
    ],
    struck: ["Knock, and I may open.", "The shell is older than your ink."],
    cheer: ["Hm. In my day|it took two strokes.", "Good. Now breathe."],
    again: ["I waited.|I am good at that."],
    woken: ["Hm? Which century is it?"],
    pet: ["I felt that.|It will arrive in a minute.", "Shell first. Then the chin."],
  },
  squirrel: {
    chat: ["I buried an acorn here.|Or there. Don't dig!", "Red leaf, gold leaf, red leaf...|now I've lost count!"],
    struck: ["Not the acorn!", "Rude! Rude, rude, rude!"],
    cheer: ["Yes! Yes! Down it goes!", "Quick! You were so quick!"],
    again: ["There you are! Go again!|You nearly had it!"],
    woken: ["What? Who? Where's my acorn?"],
    pet: ["Hee! That tickles! Again!", "Fine, but you get no acorn!"],
  },
  cat: {
    chat: ["You may sit here.|That is rare.", "I could help.|I am just not going to."],
    struck: ["We shall both forget that.", "Touch the tail again. I dare you."],
    cheer: ["Acceptable.", "I would have played|with it first."],
    again: ["You land on your back a lot|for somebody with a tail."],
    woken: ["You are standing in my dream."],
    pet: ["Three strokes. Not four.", "I allow it.|Tell nobody I purred."],
  },
  hare: {
    chat: ["That's my cousin in the moon.|He never writes.", "Hear that? I hear that.|I hear everything."],
    struck: ["Eep!", "I bruise! I'm all paper!"],
    cheer: ["Is it over? Is it down?", "Moon and mochi! What a stroke!"],
    again: ["You came back! I thumped|for you the whole time."],
    woken: ["Is it spring? No? Good. Good."],
    pet: ["Behind the ears!|There's a lot of behind.", "Softer. Softer. Perfect."],
  },
  ermine: {
    chat: ["Nobody has ever seen me.|You haven't either.", "White on white. That's all|the art there is to it."],
    struck: ["You saw me? How?", "Lucky swing."],
    cheer: ["Clean. I like clean.", "They never look down."],
    again: ["I told no one you fell.|Yet."],
    woken: ["I heard you a mile ago.|I was being polite."],
    pet: ["This never happened.", "Mm. Your paws are warm."],
  },
  monkey: {
    chat: ["Get in. The Hush|can wait until you're warm.", "First the bath, then the war.|That's the right order."],
    struck: ["Careful! You'll spill it.", "Do that again,|but lower. My shoulder."],
    cheer: ["Mmm. Nicely done.", "Keep it down, will you?|Some of us are soaking."],
    again: ["You look awful.|The water's lovely."],
    woken: ["Ahh... is it still winter?"],
    pet: ["Bit higher. Bit higher.|Ahh, that's the knot.", "You may stay in the bath."],
  },
};

/**
 * What the fighters say, by kind and by what has just happened: `spot` Kit comes into sight, `wait` they circle and
 * nobody strikes, `hit` their blow lands, `block` they turn Kit's blow, `parried` Kit turns theirs, `flee` Kit backs far away,
 * `fury` nearly beaten, `ally` one of theirs falls, `last` nobody else is left, `win` Kit is beaten, `down` their last word,
 * `again` Kit is back after a defeat, `gate` Kit has run past them, and here they are, before the gate.
 */
export const TAUNTS = {
  footman: {
    spot: ["It's only a fox!", "Halt! ...Please.", "You there! Tail down!"],
    gate: ["We thought you'd forgotten us!", "I ran all the way here!"],
    wait: ["You go first.", "I'm not scared. You are.", "Any day now."],
    hit: ["I hit it! Did you see?", "Ha! Got you!", "For the ink!"],
    parried: ["That's cheating!", "Ow. My wrists."],
    flee: ["Yes! Run!", "It's running! We won!"],
    ally: ["He owed me money!", "Oh no. Oh no.", "That could've been me."],
    last: ["Wait. Just me?", "We could talk about this."],
    win: ["I beat the fox! Me!"],
    down: ["Tell them... I was tall.", "Worth a try."],
    again: ["You again? But I won!"],
  },
  shield: {
    spot: ["Nobody gets past.", "Come and knock."],
    gate: ["This door has no way round."],
    wait: ["The wall can wait.", "Go on. Hit the door."],
    hit: ["The door hits back.", "Closed."],
    block: ["Knock, knock.", "Is that all?", "Try the hinges."],
    parried: ["It... opened?"],
    flee: ["And stay out."],
    ally: ["Get behind me!"],
    last: ["One wall is enough."],
    win: ["Told you. Closed."],
    down: ["The door... is open."],
  },
  archer: {
    spot: ["I see you.", "Hold still, will you?"],
    gate: ["I had such a nice view of your back."],
    wait: ["Wind from the left...", "Every arrow has your name."],
    hit: ["Bullseye.", "Right in the fold."],
    parried: ["Give that back!", "Those are expensive!"],
    flee: ["Far is where I like you."],
    ally: ["You were in my way."],
    win: ["One arrow left over."],
    spring: ["Not that close!", "Nice view up here."],
    down: ["Out... of arrows."],
  },
  roller: {
    spot: ["Snow day!", "Catch!"],
    gate: ["You left before the fun part!"],
    wait: ["Bigger... bigger..."],
    hit: ["Hahaha! Right in the face!", "Brrr! Cold, isn't it?"],
    parried: ["Hey! That was my best one!"],
    flee: ["Come back! I've got more!"],
    ally: ["Snow on his grave."],
    win: ["I'll build a fox out of you."],
    burst: ["Boo!", "Surprise!"],
    down: ["I'm... melting."],
  },
  shinobi: {
    spot: ["...", "Too late to look up."],
    gate: ["Slow."],
    hit: ["Behind you.", "You blinked."],
    parried: ["...good ears."],
    flee: ["Run. I'm already there."],
    win: ["Nobody was here."],
    down: ["...smoke."],
  },
  blade: {
    spot: ["Draw, little brush.", "Finally. A fight."],
    gate: ["You walked past me. Nobody does."],
    wait: ["Your move.", "You hold your tail like a broom.", "Afraid to smudge?"],
    hit: ["Too slow.", "Read my shoulder, not my sword."],
    block: ["Sloppy.", "I saw that yesterday."],
    parried: ["Hm. Again.", "Not bad. For a fox."],
    flee: ["A samurai doesn't back away."],
    fury: ["Enough play!"],
    ally: ["He was careless."],
    last: ["Good. Now it is a duel."],
    win: ["Fold up, little fox."],
    down: ["A clean... line."],
    again: ["Back? Then you have learned."],
  },
  lancer: {
    spot: ["That is close enough.", "Mind the point."],
    gate: ["You missed me? I didn't miss you."],
    wait: ["My arm is longer.", "Take one more step."],
    hit: ["Paper tears so easily.", "Skewered."],
    block: ["You can't reach me."],
    parried: ["Lucky!"],
    flee: ["Not far enough."],
    fury: ["Down, beast!"],
    ally: ["He stood too close."],
    last: ["More room for me."],
    win: ["Stuck like a lantern."],
    down: ["Too... close."],
  },
  master: {
    spot: ["Show me what they taught you.", "I have beaten better ink than you."],
    gate: ["You skipped a lesson."],
    wait: ["Patience is a blow too.", "The storm does not hurry."],
    hit: ["Lesson one.", "You heard the wind, not the blade."],
    block: ["Predictable.", "You strike like you talk.", "No."],
    parried: ["Oh? Do that again.", "So somebody did teach you."],
    flee: ["The lesson is not over."],
    fury: ["Good! No more holding back!"],
    ally: ["He never practised."],
    win: ["Come back when you can listen."],
    down: ["No more... to teach."],
    again: ["You came back. That was lesson two."],
  },
  still: {
    spot: ["One stroke. Yours or mine."],
    gate: ["I waited. I always do."],
    wait: ["...", "Your breath gives you away."],
    hit: ["It was already over."],
    parried: ["...you waited."],
    flee: ["The blade is patient."],
    win: ["Be still, now."],
    down: ["Quiet... at last."],
  },
  shade: {
    spot: ["You cast a shadow. I know him."],
    gate: ["You ran. Your shadow didn't."],
    hit: ["Behind. Always behind.", "Boo."],
    parried: ["You see me?"],
    flee: ["Run into the dark. Please."],
    win: ["Now you are thin, like me."],
    down: ["Light..."],
  },
  oni: {
    spot: ["SMALL. ORANGE. SQUASH.", "FOX! HA!"],
    gate: ["YOU FORGOT ONI!"],
    wait: ["STAND STILL!", "WHY SO SMALL?"],
    hit: ["FLAT FOX!", "HA! PAPER!"],
    block: ["TICKLES."],
    parried: ["HUH?"],
    flee: ["COME BACK! PLAY!"],
    ally: ["OOPS."],
    fury: ["ONI ANGRY NOW!"],
    win: ["ONI WINS! ONI ALWAYS WINS!"],
    down: ["ONI... SLEEPY."],
  },
  crow: {
    spot: ["Caw! Fox! Caw!"],
    gate: ["Caw! Forgot somebody? Caw!"],
    hit: ["Haw! Haw! Haw!"],
    flee: ["Caw-ward!"],
    win: ["Dinner! Dinner!"],
    snatch: ["Mine! Shiny! Mine!", "Finders, keepers!"],
    bluff: ["Made you look!", "Haw! It flinched!"],
    up: ["My feathers!", "That was rude!"],
  },
  warden: {
    spot: ["No further."],
    wait: ["This gate has stood longer than you.", "Well? The gate is here."],
    hit: ["Go home, little light.", "The gate stays shut."],
    block: ["Steel does not mind ink."],
    parried: ["Hmph. Once."],
    flee: ["Good. Keep walking."],
    fury: ["You will NOT pass!"],
    win: ["Shut. As I said."],
    down: ["Then... go through."],
    again: ["Still shut."],
  },
  monk: {
    spot: ["I have sworn. Turn round."],
    wait: ["I can stand here for years.", "The floor and I are one."],
    hit: ["Forgive me. No, don't."],
    parried: ["Hm. A good hand.", "My staff rings. Yours?"],
    flee: ["Peace be with your back."],
    fury: ["My patience had an edge too!"],
    win: ["I shall sweep up."],
    down: ["The vow... is kept."],
    again: ["You are persistent. So is moss."],
  },
  archerWarden: {
    spot: ["Ten arrows. You will need nine."],
    hit: ["Nine left.", "You walked into that."],
    parried: ["Returned to sender? Rude."],
    flee: ["Perfect distance. Thank you."],
    fury: ["Then I'll loose them all!"],
    win: ["And I kept one."],
    down: ["Missed... something."],
    again: ["I counted my arrows again."],
  },
  drummer: {
    spot: ["Mind the beat, little one."],
    wait: ["One, two... you're late."],
    hit: ["Off the beat!", "You dance like a brick."],
    parried: ["Ha! You can keep time!"],
    flee: ["The song isn't over!"],
    fury: ["Double time!"],
    win: ["And... rest."],
    down: ["Last... beat."],
    again: ["From the top, then!"],
  },
  chain: {
    spot: ["Come closer. I insist."],
    wait: ["Round and round it goes."],
    hit: ["Caught one.", "Iron beats paper."],
    parried: ["Let go of that!"],
    flee: ["My reach is longer than your road."],
    fury: ["Hold STILL!"],
    win: ["Tied up nicely."],
    down: ["The chain... broke."],
    again: ["I left the hook out for you."],
  },
  twins: {
    spot: ["Look, brother. A fox.", "Mine. No, mine."],
    wait: ["Left?", "Or right?"],
    hit: ["He was the bait.", "We share."],
    parried: ["Brother!", "Your turn!"],
    flee: ["Which way? Both are taken."],
    ally: ["BROTHER! You'll pay twice!"],
    fury: ["For both of us!"],
    win: ["Half each."],
    down: ["Wait for me..."],
    again: ["Two of us. Still two."],
  },
  general: {
    spot: ["I held this keep before you were folded."],
    wait: ["I have buried patience, too."],
    hit: ["You face an army of one."],
    parried: ["So the book still has teeth."],
    flee: ["Retreat? I taught that, too."],
    fury: ["Bring me the chain!"],
    win: ["Report it: the light is out."],
    down: ["You have... the keep."],
    again: ["Up again. Good. So was I."],
  },
  // the Guardians have forgotten who they are, and it comes back to them, a little with every page of colour they lose
  heron: {
    spot: ["The pond is closed."],
    hit: ["Bow lower.", "Be still. It is easier."],
    parried: ["That ring... who taught you that?"],
    phase: ["I had... a lantern to guard."],
    win: ["Hush now."],
    again: ["Little light. Again."],
  },
  owl: {
    spot: ["Turn back. The night is full."],
    hit: ["Cold, isn't it?", "The wind has no friends."],
    parried: ["You heard that feather?"],
    phase: ["There were windows. Warm ones."],
    win: ["Sleep. I did."],
    again: ["Still awake, little light?"],
  },
};

/** Whose lines a fighter speaks: its kind's, or, for a warden, those of what it fights with. */
const STYLES = { archer: "archerWarden", sword: "warden" };
export const voiceOf = (e) => {
  if (e.kind === "archerV") return "archer";
  if (e.kind !== "warden") return e.kind;
  const style = e.first || e.style; // (the general takes up a chain, and stays the general)
  return STYLES[style] || (TAUNTS[style] ? style : "warden");
};

// how long the air is clear after a line (`gap`), and how likely each thing is remarked on at all
const GAP = 5.5;
const CHANCE = {
  spot: 0.55,
  wait: 0.7,
  hit: 0.6,
  block: 0.3,
  parried: 0.35,
  flee: 0.8,
  ally: 0.6,
  last: 0.8,
  down: 0.3,
  bluff: 0.6,
  up: 0.5,
  burst: 0.4,
  spring: 0.35,
};
// what is always said, and cuts another line short
const LOUD = new Set(["win", "phase", "fury", "wake"]);

/**
 * Who speaks when: one voice at a time on the whole page, with quiet in between, and no line twice until the kind has said all it
 * has for that moment.
 */
export function createVoices(rand = Math.random) {
  const said = new Map();
  let quiet = 1.5;
  return {
    tick: (dt) => (quiet = Math.max(0, quiet - dt)),
    hush: (sec) => (quiet = Math.max(quiet, sec)),
    /** What `who` says about `what`, or null if it holds its tongue (`force`: not now). */
    line(who, what, force = false) {
      const key = what === "wake" ? "spot" : what,
        lines = TAUNTS[who]?.[key];
      if (!lines) return null;
      if (!force && !LOUD.has(what) && (quiet > 0 || rand() >= (CHANCE[what] ?? 1))) return null;
      const id = `${who}.${key}`;
      let left = said.get(id);
      if (!left?.length) said.set(id, (left = [...lines]));
      const [text] = left.splice(Math.floor(rand() * left.length), 1);
      quiet = GAP;
      return text;
    },
  };
}
