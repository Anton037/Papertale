// GitHub shares the slow tests out over a few machines (tools/test.js --part=2/3): each takes its share of a list, and
// every item is in exactly one share. Without a part, everything is played.
const [PART, PARTS] = (process.env.PT_PART || "1/1").split("/").map(Number);
export const mine = (_, i) => i % PARTS === PART - 1;
