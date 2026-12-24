// Repack Papertale's instruments so the bank holds exactly what the sound effects play:
//   public/audio/instruments.mp3 + src/audio/instrument-bank.js (tuned instrument notes and hand percussion)
// The script cuts the regions listed in KEEP out of the source pack, lays them end to end with a short silence
// between, encodes and rewrites the bank module. Where every sound originally came from is in
// public/audio/SOURCES.md.
//
// Source: a lossless master, tools/audio-sources/packs/instruments.flac with its regions in instruments.json, if it
// exists. Otherwise the shipped MP3 can be used, but only when asked (--from-mp3): every pass through the MP3 encoder
// loses a generation of quality and shifts the sound against the table by the codec's delay. After encoding, the
// script decodes the new pack and writes each region's measured start into the table, so the table matches what a
// decoder returns.
//
//   node tools/pack-audio.mjs --from-mp3 [--keep-master] [--dry]   (needs ffmpeg on PATH)
//     --keep-master  also write the pack's lossless master (FLAC + regions) for the next repack to start from
//     --dry          write everything to a temporary folder and report, leaving the repo untouched
//
// To add a sound, put its region into a pack (e.g. with ffmpeg) and list it here; to drop one, remove it here.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, existsSync, readFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..");
const ARGS = new Set(process.argv.slice(2));
const MASTERS = join(REPO, "tools/audio-sources/packs");
// --dry: the outputs go to a scratch copy of the folders this script writes
const ROOT = ARGS.has("--dry") ? mkdtempSync(join(tmpdir(), "papertale-pack-dry-")) : REPO;
if (ARGS.has("--dry"))
  for (const d of ["public/audio", "src/audio", "tools/audio-sources/packs"])
    mkdirSync(join(ROOT, d), { recursive: true });
const RATE = 44100;
const GAP = 0.08; // seconds of silence between regions, so a clip never bleeds into its neighbour

const KEEP = {
  instruments: {
    instruments: ["harp", "marimba", "celesta", "kalimba", "brass", "reed", "flute", "bassoon"],
    percussion: [
      "kick",
      "tumba",
      "conga",
      "shaker",
      "claves",
      "tamb",
      "anvil",
      "taiko",
      "taikoHand",
      "gong",
      "snare",
      "bongo",
      "swell",
      "triangle",
    ],
  },
};

const pcm = (file, start, dur) =>
  execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-ss",
      String(start),
      "-t",
      String(dur),
      "-i",
      file,
      "-ac",
      "1",
      "-ar",
      String(RATE),
      "-f",
      "f32le",
      "-",
    ],
    { maxBuffer: 1 << 28 },
  );

/** Where a pack's sounds come from: its lossless master if there is one, else (with --from-mp3) the shipped MP3. */
function source(name, regionsNow) {
  const flac = join(MASTERS, `${name}.flac`),
    table = join(MASTERS, `${name}.json`);
  if (existsSync(flac) && existsSync(table)) {
    // the master's own regions, matched to today's table by their path in it (e.g. "harp.3", "lanternPond.base")
    const regions = JSON.parse(readFileSync(table, "utf8"));
    return { file: flac, region: (path) => regions[path] ?? regionsNow(path) };
  }
  if (!ARGS.has("--from-mp3")) {
    console.error(
      `No lossless master for ${name} (${flac}). Repacking from the shipped MP3 loses a generation of quality and ` +
        "shifts the regions; run again with --from-mp3 (and --keep-master, so the next repack starts lossless).",
    );
    process.exit(1);
  }
  return { file: join(REPO, `public/audio/${name}.mp3`), region: regionsNow };
}

/** Where each region's sound really starts in a decoded pack (first 2 ms above -50 dB), so the table follows the
 *  decoder instead of the encoder's delay. */
function measureStarts(file, regions) {
  const d = new Float32Array(new Uint8Array(pcm(file, 0, 100000)).buffer);
  const win = Math.round(0.002 * RATE);
  let worst = 0;
  for (const r of regions) {
    let i = Math.max(0, Math.round((r.start - 0.01) * RATE));
    const end = Math.min(d.length - win, i + Math.round(0.15 * RATE));
    for (; i < end; i += win) {
      let x = 0;
      for (let j = i; j < i + win; j++) x += d[j] * d[j];
      if (Math.sqrt(x / win) > 0.00316) break;
    }
    if (i >= end) continue; // a region that starts quietly: keep the packed position
    const at = Math.max(0, i / RATE - 0.002);
    worst = Math.max(worst, Math.abs(at - r.start));
    r.start = +at.toFixed(6);
  }
  return worst;
}

class Pack {
  constructor() {
    this.parts = [];
    this.at = 0;
    this.regions = [];
    this.master = {};
  }
  add(src, path) {
    const region = src.region(path);
    const buf = pcm(src.file, region.start, region.duration);
    const out = { ...region, start: +this.at.toFixed(6), duration: +(buf.length / 4 / RATE).toFixed(6) };
    this.master[path] = { ...out };
    this.regions.push(out);
    this.parts.push(buf, Buffer.alloc(Math.round(GAP * RATE) * 4));
    this.at += buf.length / 4 / RATE + GAP;
    return out;
  }
  write(out, kbps, name) {
    const dir = mkdtempSync(join(tmpdir(), "papertale-pack-"));
    const raw = join(dir, "pack.f32");
    writeFileSync(raw, Buffer.concat(this.parts));
    if (ARGS.has("--keep-master")) {
      execFileSync("ffmpeg", [
        "-v",
        "error",
        "-y",
        "-f",
        "f32le",
        "-ar",
        String(RATE),
        "-ac",
        "1",
        "-i",
        raw,
        "-sample_fmt",
        "s16",
        join(ROOT, "tools/audio-sources/packs", `${name}.flac`),
      ]);
      writeFileSync(join(ROOT, "tools/audio-sources/packs", `${name}.json`), JSON.stringify(this.master, null, 1));
    }
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-f",
      "f32le",
      "-ar",
      String(RATE),
      "-ac",
      "1",
      "-i",
      raw,
      "-b:a",
      `${kbps}k`,
      out,
    ]);
    rmSync(dir, { recursive: true, force: true });
    const worst = measureStarts(out, this.regions);
    console.log(
      `${name}: ${this.regions.length} regions, starts moved by up to ${(worst * 1000).toFixed(1)} ms to match the decode`,
    );
  }
}

const js = (v, indent = "") => {
  if (Array.isArray(v)) return `[\n${v.map((x) => `${indent}  ${js(x, indent + "  ")},\n`).join("")}${indent}]`;
  if (v && typeof v === "object")
    return `{ ${Object.entries(v)
      .map(([k, x]) => `${k}: ${js(x, indent)}`)
      .join(", ")} }`;
  return String(v);
};
const block = (name, obj) =>
  `export const ${name} = {\n${Object.entries(obj)
    .map(([k, v]) => `  ${k}: ${js(v, "  ")},`)
    .join("\n")}\n};\n`;

// ---------- instruments ----------
{
  const bank = await import(join(REPO, "src/audio/instrument-bank.js"));
  const src = source("instruments", (path) => {
    const [name, i] = path.split(".");
    return i === undefined ? bank.PERCUSSION_CLIPS[name] : bank.INSTRUMENT_CLIPS[name][+i];
  });
  const pack = new Pack();
  const inst = {},
    perc = {};
  for (const name of KEEP.instruments.instruments)
    inst[name] = bank.INSTRUMENT_CLIPS[name].map((_, i) => pack.add(src, `${name}.${i}`));
  for (const name of KEEP.instruments.percussion) perc[name] = pack.add(src, name);
  pack.write(join(ROOT, "public/audio/instruments.next.mp3"), 128, "instruments");
  writeFileSync(
    join(ROOT, "src/audio/instrument-bank.js"),
    "// Regions (seconds) of public/audio/instruments.mp3: CC0 multi-sampled instruments (rootHz = the note each\n" +
      "// sample plays) and hand percussion. Generated by tools/pack-audio.mjs: do not edit by hand.\n" +
      block("INSTRUMENT_CLIPS", inst) +
      "\n" +
      block("PERCUSSION_CLIPS", perc),
  );
  execFileSync("mv", [join(ROOT, "public/audio/instruments.next.mp3"), join(ROOT, "public/audio/instruments.mp3")]);
}

console.log(`packed instruments.mp3${ARGS.has("--dry") ? ` (dry run, in ${ROOT})` : ""}`);
