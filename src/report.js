// "Copy bug report": a short plain-text note of what the game was doing, to paste into a message from a phone.
// It keeps the last few errors and warnings and the last ten seconds of frame times, and on request writes them up
// with the version, the device, the page and where the hero was. Nothing is ever sent anywhere: the text only goes
// to the clipboard (or a box to copy from) when the player asks for it.

const MAX_LOGS = 12;
const FRAMES = 600; // about ten seconds at 60 frames a second

export function createReport() {
  const t0 = performance.now();
  const logs = [];
  const frames = new Float32Array(FRAMES);
  let nFrames = 0,
    iFrame = 0;
  const since = () => ((performance.now() - t0) / 1000).toFixed(1);
  const clip = (s, n = 300) => (s.length > n ? `${s.slice(0, n)}…` : s);
  function log(kind, text) {
    logs.push(`[${since()} s] ${kind}: ${clip(String(text).replace(/\s+/g, " ").trim())}`);
    if (logs.length > MAX_LOGS) logs.shift();
  }
  addEventListener("error", (e) => {
    const where = e.filename ? ` (${e.filename.split("/").pop()}:${e.lineno}:${e.colno})` : "";
    log("error", `${e.message || e.error || "unknown"}${where}`);
  });
  addEventListener("unhandledrejection", (e) => log("rejection", e.reason?.stack || e.reason));
  for (const kind of ["error", "warn"]) {
    const orig = console[kind];
    console[kind] = (...a) => {
      try {
        log(`console.${kind}`, a.map((x) => (x && x.stack) || (typeof x === "object" ? safe(x) : x)).join(" "));
      } catch {
        /* a log that can't be written up is dropped, never thrown */
      }
      orig.apply(console, a);
    };
  }

  /** One frame of play took `dt` seconds. */
  function frame(dt) {
    frames[iFrame] = dt;
    iFrame = (iFrame + 1) % FRAMES;
    nFrames = Math.min(FRAMES, nFrames + 1);
  }
  function frameLine() {
    if (!nFrames) return "no play frames yet";
    const a = Array.from(frames.subarray(0, nFrames)).sort((x, y) => x - y);
    const sum = a.reduce((s, x) => s + x, 0);
    const ms = (x) => (x * 1000).toFixed(1);
    const long = a.filter((x) => x > 0.05).length;
    return `${Math.round(nFrames / sum)} fps over the last ${sum.toFixed(1)} s; median ${ms(a[a.length >> 1])} ms, 95% under ${ms(a[Math.floor(a.length * 0.95)])} ms, worst ${ms(a[a.length - 1])} ms, ${long} frame(s) over 50 ms`;
  }

  /**
   * The report as text. `ctx`: { mode, play, stage, save, trouble } from the app (any may be missing).
   */
  function text({ mode, play, stage, save, trouble } = {}) {
    const L = [];
    L.push(`Papertale ${__PT_VERSION__} (build ${__PT_BUILD__}) bug report`);
    L.push(`When: ${new Date().toISOString()}, ${since()} s after opening`);
    L.push(`Browser: ${navigator.userAgent}`);
    const coarse = matchMedia("(pointer: coarse)").matches;
    L.push(
      `Screen: ${innerWidth}x${innerHeight} at ${devicePixelRatio}x, ${coarse ? "touch" : "mouse"}, ${document.fullscreenElement ? "full screen" : "not full screen"}, ${screen.orientation?.type || "?"}`,
    );
    if (stage) {
      const info = stage.renderer?.info;
      L.push(`Drawing: ${stage.ratio?.toFixed?.(2)}x resolution, ${info ? `${info.calls} draws` : "?"}, ${gpu(stage)}`);
    }
    L.push(`Frames: ${frameLine()}`);
    L.push(`Screen showing: ${mode || "?"}`);
    const G = play?.G;
    if (G) {
      const h = G.hero;
      L.push(
        `Page: ${G.def.id} ${G.def.name}${G.practice ? " (practice)" : ""}, ${G.state}, ${G.stats.time.toFixed(1)} s in, ${G.stats.deaths} fall(s), ${G.stats.hits} hit(s)`,
      );
      L.push(
        `Hero: at x ${h.x.toFixed(2)} y ${h.y.toFixed(2)}, moving ${h.vx.toFixed(1)}, ${h.vy.toFixed(1)}, ${h.hp}/${h.maxHp} hearts, ${h.ground ? `on ${h.ground}` : "in the air"}`,
      );
      if (G.boss)
        L.push(
          `Guardian: ${G.boss.id}, ${G.boss.state} ${G.boss.mode}, ink ${Math.round(G.boss.hp)}/${G.boss.maxHp}, half ${G.boss.phase}`,
        );
    }
    if (save) L.push(`Book: ${save.unlocked?.length ?? "?"} page(s) open, dash ${save.dash ? "learned" : "not yet"}`);
    L.push(logs.length ? "Last errors and warnings:" : "No errors or warnings logged.");
    for (const l of logs) L.push(`  ${l}`);
    // what went wrong on this device, on earlier visits too (trouble.js)
    const wrong = trouble?.lines() || [];
    if (wrong.length) L.push("What went wrong and was mended:", ...wrong.map((l) => `  ${l}`));
    return L.join("\n");
  }

  return { frame, text, log };
}

function safe(x) {
  try {
    return JSON.stringify(x);
  } catch {
    return String(x);
  }
}

function gpu(stage) {
  try {
    const gl = stage.renderer.gl;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  } catch {
    return "GPU unknown";
  }
}

/** Put the text on the clipboard; false where the browser won't (the caller then shows it to copy by hand). */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
