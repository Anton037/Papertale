// Loaded before each unit test file (tools/test.js): Math.random gives the same numbers on every run, so a test gives
// the same answer on every run too. `PT_SEED=7 npm run test:unit` tries other dice.
let a = Number(process.env.PT_SEED ?? 1) >>> 0;
Math.random = () => {
  a = (a + 0x6d2b79f5) >>> 0;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
