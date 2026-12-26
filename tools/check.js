// Formatting, lint and the build, followed by the one current test entry point (which gets any arguments:
// `npm run check -- --unit`). When GitHub shares the tests out, only the first machine does what comes before them.
import { spawnSync } from "node:child_process";
import path from "node:path";
const run = (...args) => {
  const r = spawnSync(process.execPath, args, { stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status || 1);
};
const first = !process.argv.some((a) => /^--part=(?!1\/)/.test(a));
if (first) {
  run(
    path.resolve("node_modules/prettier/bin/prettier.cjs"),
    "--check",
    "src/**/*.js",
    "tests/**/*.mjs",
    "tools/**/*.{js,mjs}",
    "build.js",
    "eslint.config.mjs",
  );
  run(path.resolve("node_modules/eslint/bin/eslint.js"), ".");
  run("build.js");
}
run("tools/test.js", ...process.argv.slice(2));
