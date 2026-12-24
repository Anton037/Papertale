// One test entry point: the rules, pages and Guardian unit tests, plus the browser test that plays the built game.
import fs from "node:fs";
import path from "node:path";
import { runNode } from "./process.js";
import { missingChromiumHint } from "./browser.js";
const args = process.argv.slice(2);
const allowed = new Set(["--unit", "--browser", "--no-build"]);
if (args.some((a) => !allowed.has(a)) || (args.includes("--unit") && args.includes("--browser"))) {
  console.error("Use --unit, --browser or --no-build.");
  process.exit(2);
}
const isBrowser = (f) => f === "browser.test.mjs" || f.endsWith(".browser.test.mjs");
const files = fs
  .readdirSync("tests")
  .filter(
    (f) =>
      f.endsWith(".test.mjs") &&
      (!args.includes("--unit") || !isBrowser(f)) &&
      (!args.includes("--browser") || isBrowser(f)),
  )
  .map((f) => path.join("tests", f));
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
// every test passed). The browser tests run one at a time, since they watch the clock; the others share the cores.
const browser = files.filter((f) => isBrowser(path.basename(f))),
  unit = files.filter((f) => !browser.includes(f));
const codes = [];
if (unit.length) codes.push(await run(["--test", "--test-concurrency=2", ...unit], 400000));
if (browser.length) codes.push(await run(["--test", "--test-concurrency=1", ...browser], 600000));
process.exitCode = codes.find(Boolean) || 0;
console.log(`Test run: ${((performance.now() - start) / 1000).toFixed(1)} s`);
