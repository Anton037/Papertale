// One test entry point: the rules, pages and Guardian unit tests, plus the browser test that plays the built game.
import fs from "node:fs";
import path from "node:path";
import { runNode } from "./process.js";
import { missingChromiumHint } from "./browser.js";
// --part=2/4 plays the second quarter of the browser tests, or of the unit tests (GitHub plays the
// parts side by side)
const part = process.argv.find((a) => a.startsWith("--part="))?.slice(7);
const args = process.argv.slice(2).filter((a) => !a.startsWith("--part="));
const allowed = new Set(["--unit", "--browser", "--no-build"]);
if (args.some((a) => !allowed.has(a)) || (args.includes("--unit") && args.includes("--browser"))) {
  console.error("Use --unit, --browser (either with --part=1/4 for a share of them) or --no-build.");
  process.exit(2);
}
if (part !== undefined) {
  const [k, n] = /^\d+\/\d+$/.test(part) ? part.split("/").map(Number) : [];
  if (!(k >= 1 && k <= n) || !(args.includes("--unit") || args.includes("--browser"))) {
    console.error("Use --part=1/4 (up to 4/4) together with --unit or --browser.");
    process.exit(2);
  }
  process.env.PT_PART = part;
}
const DICE = new URL("dice.js", import.meta.url).href;
const isBrowser = (f) => f === "browser.test.mjs" || f.endsWith(".browser.test.mjs");
let files = fs
  .readdirSync("tests")
  .filter(
    (f) =>
      f.endsWith(".test.mjs") &&
      (!args.includes("--unit") || !isBrowser(f)) &&
      (!args.includes("--browser") || isBrowser(f)),
  )
  .map((f) => path.join("tests", f));
// the slow files share out their own tests (they import tests/part.mjs) and run on every machine; of the quick ones each
// machine takes every so-manieth file, so that nothing is played twice
if (part !== undefined) {
  const [k, n] = part.split("/").map(Number);
  let nth = 0;
  files = files.filter((f) => fs.readFileSync(f, "utf8").includes('from "./part.mjs"') || nth++ % n === k - 1);
}
if (!files.length) throw new Error("No tests selected");
const run = (argv, timeout) => runNode(argv, { timeout });
const start = performance.now();
if (files.some((f) => isBrowser(path.basename(f)))) {
  const hint = await missingChromiumHint();
  if (hint) {
    console.error(`Browser tests cannot run: ${hint}`);
    process.exit(1);
  }
}
if (files.some((f) => isBrowser(path.basename(f))) && !args.includes("--no-build")) {
  const code = await run(["build.js", "--test"], 30000);
  if (code) process.exit(code);
}
// The unit tests and the browser tests each get their own time limit (one limit for both ran out on a slow runner while
// every test passed). The unit tests roll the same dice every time (tools/dice.js): one that passed or failed by luck
// stopped a finished release. The browser tests run one at a time, since they watch the clock; the others share the cores.
const browser = files.filter((f) => isBrowser(path.basename(f))),
  unit = files.filter((f) => !browser.includes(f));
const codes = [];
if (unit.length) codes.push(await run(["--import", DICE, "--test", "--test-concurrency=2", ...unit], 400000));
if (browser.length) codes.push(await run(["--test", "--test-concurrency=1", ...browser], 600000));
process.exitCode = codes.find(Boolean) || 0;
console.log(`Test run: ${((performance.now() - start) / 1000).toFixed(1)} s`);
