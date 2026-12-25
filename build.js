// Build: turns the readable sources into the deployable game in dist/.
//   src/main.js + the modules it imports (src/game, levels, render, audio, ui) and earcut
//                   -> dist/game-v<version>-<content hash>.js  (one file, bundled and minified by esbuild)
//   src/styles/main.css -> dist/styles-v<version>-<content hash>.css
//   src/index.html, src/sw.js, src/build-info.json -> dist/ (placeholders filled in)
//   public/*          -> dist/ (icons, fonts, manifest copied as they are; audio/<bank>-<content hash>.<ext>)
// Every URL is relative, so dist/ works under any path (anton037.github.io/Papertale/, a local server, ...).
// Version and build id live only in package.json ("version", "papertale.build"). The sources use
// the placeholders __PT_VERSION__, __PT_BUILD__, __PT_VERSION_DASHED__, __PT_ASSETS__,
// __PT_GAME_FILE__, __PT_STYLE_FILE__, __PT_AUDIO__ (bank name -> hashed URL) and __PT_AUDIO_FILES__ (sw.js).
// Usage: node build.js [--watch] [--test]   (watch also serves the output on http://localhost:8124;
//        --test writes to work/test-dist for the browser tests)

import { createHash } from "node:crypto";
import * as esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "./tools/serve.js";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const r = (...p) => path.join(ROOT, ...p);
const test = process.argv.includes("--test");
const DIST = test ? r("work", "test-dist") : r("dist");
const watch = process.argv.includes("--watch");
const digest = (data) => createHash("sha256").update(data).digest("hex").slice(0, 16);

function meta() {
  const pkg = JSON.parse(fs.readFileSync(r("package.json"), "utf8"));
  const version = pkg.version,
    build = pkg.papertale && pkg.papertale.build;
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`package.json version "${version}" is not x.y.z`);
  // the version digits run together: r8000 for 8.0.0, r8100 for 8.10.0
  if (!/^r\d{3,6}a\d{4}[a-z]-r\d+$/.test(build || ""))
    throw new Error(`package.json papertale.build "${build}" does not look like r8000a1212a-r1`);
  return { version, build, dashed: version.replace(/\./g, "-") };
}

// Replaces every placeholder; fails if one is left (typo) so a broken contract never ships.
const audioFiles = (m, which) =>
  Object.keys(m.audio)
    .filter(which)
    .map((name) => JSON.stringify(m.audio[name]))
    .join(",");
function fill(text, m, name) {
  const out = text
    .replaceAll("__PT_VERSION_DASHED__", m.dashed)
    .replaceAll("__PT_VERSION__", m.version)
    .replaceAll("__PT_BUILD__", m.build)
    .replaceAll("__PT_GAME_FILE__", m.gameFile)
    .replaceAll("__PT_STYLE_FILE__", m.styleFile)
    .replaceAll(
      "__PT_AUDIO_FILES__",
      audioFiles(m, (name) => !name.startsWith("music-")),
    )
    .replaceAll(
      "__PT_MUSIC_FILES__",
      audioFiles(m, (name) => name.startsWith("music-")),
    )
    .replaceAll("__PT_ASSETS__", m.assets);
  const left = out.match(/__PT_[A-Z_]+__/);
  if (left) throw new Error(`${name}: unknown placeholder ${left[0]}`);
  return out;
}

function copyDir(from, to, files) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (e.name === "SOURCES.md") continue;
    const a = path.join(from, e.name),
      b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b, files);
    else if (e.isFile()) {
      fs.copyFileSync(a, b);
      files.add(path.relative(DIST, b).split(path.sep).join("/"));
    } else throw new Error(`Public assets must be regular files or directories: ${path.relative(ROOT, a)}`);
  }
}

function pruneDist(dir, files, prefix = "") {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    const key = prefix + entry.name;
    if (entry.isDirectory()) {
      pruneDist(file, files, key + "/");
      if (!fs.readdirSync(file).length) fs.rmdirSync(file);
    } else if (!files.has(key)) fs.unlinkSync(file);
  }
}

async function build() {
  const t0 = Date.now();
  const m = meta();
  if (!watch) fs.rmSync(DIST, { recursive: true, force: true });
  const files = new Set();
  copyDir(r("public"), DIST, files);
  // The sound banks get content-hashed names like the game file: the game's clip tables (src/audio/*-bank.js) are
  // bundled into the game, so a page always fetches the banks it was built with, even while a newer release's
  // service worker serves it (the worker keeps the older snapshot for old pages).
  const audio = {};
  for (const name of fs.readdirSync(path.join(DIST, "audio")).sort()) {
    const { name: base, ext } = path.parse(name);
    if (![".wav", ".mp3"].includes(ext)) continue;
    const from = path.join(DIST, "audio", name);
    const hashed = `audio/${base}-${digest(fs.readFileSync(from))}${ext}`;
    fs.renameSync(from, path.join(DIST, hashed));
    files.delete(`audio/${name}`);
    files.add(hashed);
    audio[name] = hashed;
  }
  m.audio = audio;

  // The game is one IIFE: src/main.js, the modules it imports and earcut (their only
  // runtime dependency, ISC). The version constants are plain identifiers in the source; esbuild swaps them for
  // string literals. The licenses of earcut and the bundled fonts are in public/THIRD-PARTY-NOTICES.txt, so the
  // bundle carries no license comments.
  const { outputFiles } = await esbuild.build({
    entryPoints: {
      game: r("src/main.js"),
      styles: r("src/styles/main.css"),
    },
    outdir: DIST,
    write: false,
    external: ["./fonts/*"],
    bundle: true,
    format: "iife",
    minify: !watch && !process.env.PT_NO_MINIFY,
    target: "es2020",
    legalComments: "none",
    charset: "utf8",
    logLevel: "warning",
    define: {
      __PT_VERSION__: JSON.stringify(m.version),
      __PT_BUILD__: JSON.stringify(m.build),
      __PT_AUDIO__: JSON.stringify(m.audio),
    },
  });

  // Both entry points get their own content-hashed URL and are included in the offline snapshot.
  for (const output of outputFiles) {
    const { name, ext } = path.parse(output.path);
    const file = `${name}-v${m.version}-${digest(output.contents)}${ext}`;
    fs.writeFileSync(path.join(DIST, file), output.contents);
    files.add(file);
    if (name === "game") m.gameFile = file;
    else m.styleFile = file;
  }
  // Include HTML, worker logic and public assets so non-JS changes also install a new snapshot.
  const hash = createHash("sha256");
  for (const file of [...files].sort())
    hash
      .update(file)
      .update("\0")
      .update(fs.readFileSync(path.join(DIST, file)))
      .update("\0");
  for (const f of ["index.html", "sw.js", "build-info.json"]) hash.update(fs.readFileSync(r("src", f)));
  hash.update(JSON.stringify(m));
  m.assets = hash.digest("hex").slice(0, 16);

  for (const f of ["index.html", "sw.js", "build-info.json"]) {
    fs.writeFileSync(path.join(DIST, f), fill(fs.readFileSync(r("src", f), "utf8"), m, f));
    files.add(f);
  }
  // Small identity file used by startup diagnostics and the update handshake.
  const info = JSON.parse(fs.readFileSync(path.join(DIST, "build-info.json"), "utf8")); // must stay valid JSON
  info.assets = m.assets;
  fs.writeFileSync(path.join(DIST, "build-info.json"), JSON.stringify(info, null, 1) + "\n");

  // Offline contract: every file the service worker precaches must exist in dist/.
  const sw = fs.readFileSync(path.join(DIST, "sw.js"), "utf8");
  const offlineFiles = JSON.parse(sw.match(/const FILES = (\[[^\]]*\]);/)[1]);
  const missing = offlineFiles.filter((f) => f !== "./" && !files.has(f));
  if (missing.length) throw new Error(`sw.js precaches missing files: ${missing.join(", ")}`);
  const manifest = JSON.parse(fs.readFileSync(path.join(DIST, "manifest.webmanifest"), "utf8"));
  const icons = manifest.icons.map((i) => i.src).filter((f) => !files.has(f));
  if (icons.length) throw new Error(`manifest icons missing: ${icons.join(", ")}`);
  if (watch) pruneDist(DIST, files);

  const kb = (f) => `${(fs.statSync(path.join(DIST, f)).size / 1024).toFixed(0)} KB`;
  console.log(
    `built Papertale ${m.version} (${m.build}) in ${Date.now() - t0}ms  ${m.gameFile} ${kb(m.gameFile)}, ${m.styleFile} ${kb(m.styleFile)}, index.html ${kb("index.html")}`,
  );
}

await build();

if (watch) {
  let timer = null,
    building = false,
    pending = false;
  const rebuild = async () => {
    pending = true;
    if (building) return;
    building = true;
    try {
      while (pending) {
        pending = false;
        try {
          await build();
        } catch (error) {
          console.error(error.message);
        }
      }
    } finally {
      building = false;
    }
  };
  const changed = () => {
    clearTimeout(timer);
    timer = setTimeout(rebuild, 80);
  };
  for (const dir of ["src", "public"]) fs.watch(r(dir), { recursive: true }, changed);
  fs.watch(ROOT, (_event, file) => {
    if (file === "package.json") changed();
  });
  const { url } = await serve(DIST, 8124);
  console.log(`serving ${url} (rebuilds on change)`);
}
