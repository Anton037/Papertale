// The stage: renderer, the camera that looks into the pop-up page, the sun or moon's light and shadows, and the
// per-land lighting moods. Picture quality adapts to keep the frame rate smooth on phones.
import * as GFX from "../engine/index.js";

/**
 * The light of the hour. `light` colours the unlit paper of the backdrop, `mist` is the air between its layers, and
 * `orb` is the sun or moon: its colour, glow, how much of the night sky shows (craters, stars), and its height on
 * screen (-1 bottom .. 1 top). `beams`: how strongly shafts of light slant through the page. `lamps`: how much lanterns,
 * sparks and shots light the paper round them, `clouds`: how deep the shade of the clouds passing over is (0 to 1).
 */
const MOODS = {
  pondDay: {
    sky: ["#5d9cc4", "#fde9cf"],
    fog: "#efdcb8",
    fogD: 0.0105,
    hemi: ["#fff4de", "#6d5a3c", 1.45],
    sun: ["#ffe1ad", 2.5],
    sunDir: [-0.55, 0.9, 0.65],
    exposure: 1.0,
    light: "#ffffff",
    mist: "#f8e8c9",
    orb: ["#e8654a", 0.45, 0, 0.6],
    beams: 0.07,
    lamps: 0.45,
    clouds: 0.55,
  },
  pondDusk: {
    sky: ["#3c2f5e", "#e59a86"],
    fog: "#6a4f78",
    fogD: 0.016,
    hemi: ["#b9a6e0", "#3a2a36", 0.94],
    sun: ["#ffb27a", 1.85],
    sunDir: [0.6, 0.55, 0.6],
    exposure: 1.0,
    light: "#8a7cb4",
    mist: "#c98a94",
    orb: ["#ffb27c", 1.0, 0.35, 0.3],
    beams: 0,
    lamps: 1.15,
    clouds: 0,
  },
  snowDay: {
    sky: ["#a9c6e4", "#f7efe4"],
    fog: "#e6ecf2",
    fogD: 0.013,
    hemi: ["#f2f6ff", "#7e8ba0", 1.5],
    sun: ["#fff1dc", 2.3],
    sunDir: [-0.5, 0.85, 0.7],
    exposure: 1.0,
    light: "#f2f5fb",
    mist: "#eef1f5",
    orb: ["#e8705c", 0.4, 0, 0.6],
    beams: 0.06,
    lamps: 0.45,
    clouds: 0.45,
  },
  snowNight: {
    sky: ["#141d3c", "#5d6c96"],
    fog: "#3a4668",
    fogD: 0.018,
    hemi: ["#a8bbe6", "#2a2f44", 0.92],
    sun: ["#cfe0ff", 1.7],
    sunDir: [0.5, 0.75, 0.6],
    exposure: 1.05,
    light: "#5a6c9c",
    mist: "#6c7dac",
    orb: ["#eef3ff", 0.95, 1, 0.6],
    beams: 0,
    lamps: 1.15,
    clouds: 0,
  },
};
/** Every page has its own hour and weather, so no two look alike. What a page leaves out comes from its land's mood. */
const PAGE_MOODS = {
  // early morning on the reed path
  "1-1": ["pondDay", {}],
  // a warm, moonlit summer night: deep green water, and fireflies over it
  "1-2": [
    "pondDusk",
    {
      sky: ["#0f2a3c", "#4a8a80"],
      fog: "#2f5a5c",
      mist: "#4f8480",
      light: "#5f8f90",
      hemi: ["#a8d4cc", "#1f3230", 1.0],
      sun: ["#d2f0e2", 1.7],
      orb: ["#f2f6d8", 0.95, 0.7, 0.55],
    },
  ],
  // the marsh is misty and the colour of old straw
  "1-3": [
    "pondDay",
    {
      sky: ["#c9bfa6", "#f5dfb4"],
      mist: "#efdcb4",
      light: "#efe2cc",
      fog: "#ecd9b2",
      fogD: 0.017,
      sun: ["#ffd89a", 2.3],
      hemi: ["#fbecd0", "#6a573e", 1.4],
      orb: ["#e2765a", 0.5, 0, 0.5],
      beams: 0.11,
    },
  ],
  // clear noon over the ink pond
  "1-4": [
    "pondDay",
    {
      sky: ["#6fb2de", "#e9f3ea"],
      mist: "#e3efe8",
      light: "#ffffff",
      sun: ["#fff0cf", 2.6],
      hemi: ["#f6fbff", "#6b6048", 1.45],
      orb: ["#fff0b4", 0.55, 0, 0.72],
      beams: 0.08,
    },
  ],
  // the hollow, late in the afternoon: gold on green
  "1-5": [
    "pondDay",
    {
      sky: ["#e8b878", "#fdeab8"],
      mist: "#fbdfa2",
      light: "#fff2d2",
      sun: ["#ffcf86", 2.65],
      hemi: ["#fff0cc", "#5c5a34", 1.4],
      orb: ["#ee6a3c", 0.7, 0, 0.42],
      beams: 0.11,
    },
  ],
  "1-6": ["pondDusk", {}],
  "1-B": [
    "pondDusk",
    { sky: ["#2c2a55", "#c0748c"], light: "#75689c", mist: "#a2708f", orb: ["#ffd9a8", 0.9, 0.55, 0.42] },
  ],
  "2-1": ["snowDay", {}],
  // sunrise on the brook
  "2-2": [
    "snowDay",
    {
      sky: ["#9fb4dc", "#fbd9cc"],
      mist: "#f9dfd6",
      light: "#fdeff0",
      sun: ["#ffe0cc", 2.35],
      hemi: ["#fdf0f4", "#86869c", 1.45],
      orb: ["#ee7f6c", 0.6, 0, 0.44],
      beams: 0.08,
    },
  ],
  // hard blue cold on the cliffs
  "2-3": [
    "snowDay",
    {
      sky: ["#5f9ad0", "#d9eef6"],
      mist: "#dcedf5",
      light: "#e8f3fc",
      hemi: ["#e8f4ff", "#74889e", 1.5],
      orb: ["#ffffff", 0.5, 0, 0.72],
      beams: 0.06,
    },
  ],
  // a storm coming in, amber under grey
  "2-4": [
    "snowDay",
    {
      sky: ["#6f7894", "#ecca9a"],
      mist: "#e2d0b8",
      light: "#dcd6d6",
      fog: "#e6dccf",
      sun: ["#ffdfae", 2.3],
      hemi: ["#f4f0ee", "#7d7f8c", 1.42],
      orb: ["#ffdca0", 0.8, 0, 0.45],
      beams: 0.09,
    },
  ],
  "2-5": [
    "snowDay",
    {
      sky: ["#7fa3c8", "#e6eaf0"],
      mist: "#d9e2ec",
      light: "#dbe5f0",
      hemi: ["#e6edf8", "#7a7484", 1.35],
      sun: ["#ffe6c4", 2.1],
    },
  ],
  "2-6": ["snowNight", { sky: ["#101a3a", "#4f7c9c"], mist: "#5f86a8" }],
  "2-B": ["snowNight", {}],
  // the first morning after everything: rose and gold (nobody sees it until the page is read to its end)
  "3-1": [
    "pondDay",
    {
      sky: ["#8fb8d8", "#fbdcc8"],
      mist: "#fbe3d2",
      light: "#fff6ee",
      fog: "#f6e2cf",
      sun: ["#ffe6be", 2.5],
      hemi: ["#fff3e6", "#75684c", 1.45],
      orb: ["#ee7a5c", 0.6, 0, 0.5],
      beams: 0.09,
    },
  ],
};
for (const id in PAGE_MOODS) MOODS[id] = { ...MOODS[PAGE_MOODS[id][0]], ...PAGE_MOODS[id][1] };

// The sharpness this device settled on is kept, so a slower phone doesn't start every visit with a few unsteady seconds.
// (under a new name since 20.6, which draws a page with less work: every device finds its own again)
const RATIO_KEY = "papertale.sharpness.2";
function keptRatio(max) {
  try {
    const r = Number(localStorage.getItem(RATIO_KEY));
    // (one step above it: it may have been a hot day)
    if (r >= 1) return Math.min(max, r + 0.25);
  } catch {
    // storage is blocked: start sharp
  }
  return max;
}
function keepRatio(r) {
  try {
    localStorage.setItem(RATIO_KEY, String(r));
  } catch {
    // it is found again next time
  }
}

export function createStage(canvas) {
  const mobile = matchMedia("(pointer: coarse)").matches;
  const dpr = window.devicePixelRatio || 1;
  // Cut paper is all edges, so they are smoothed everywhere, phones too: a phone's graphics chip smooths them while it
  // draws, which costs it far less than drawing as many more pixels would. (Phones: the browser picks the GPU,
  // battery first.)
  const renderer = new GFX.Renderer(canvas, {
    antialias: true,
    powerPreference: mobile ? "default" : "high-performance",
  });
  const maxRatio = Math.min(dpr, 2);
  let ratio = keptRatio(maxRatio);

  const scene = new GFX.Scene();
  const camera = new GFX.Camera(30, 16 / 9, 0.5, 400);
  const { hemi, sun, fog } = scene;
  sun.shadow.size = mobile ? 1024 : 2048;

  // the sky: a big painted sheet far behind the page
  const skyCanvas = document.createElement("canvas");
  skyCanvas.width = 4;
  skyCanvas.height = 256;
  const skyTex = new GFX.Texture(skyCanvas);
  const sky = new GFX.Mesh(
    new GFX.PlaneGeometry(900, 260),
    new GFX.UnlitMaterial({ map: skyTex, fog: false, depthWrite: false, painted: true }),
  );
  sky.position.set(0, 40, -150);
  sky.renderOrder = 10; // (drawn after everything solid, only where that leaves it to be seen)
  scene.add(sky);

  // world units of page visible top to bottom at zoom 1: a little closer on small phone screens
  const VIEW_H = mobile ? 9.4 : 10.4;
  const view = { x: 0, y: 6, tx: 0, ty: 6, shake: 0, kick: { x: 0, y: 0 }, zoom: 1, lean: 0, bounds: null };
  let mood = null;
  const tmp = new GFX.Color();
  function setMood(m, k = 1) {
    // k < 1 blends from the current mood (used when the page is restored after a boss)
    const M = MOODS[m] || m;
    mood = M;
    const g = skyCanvas.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, M.sky[0]);
    gr.addColorStop(1, M.sky[1]);
    g.fillStyle = gr;
    g.fillRect(0, 0, 4, 256);
    skyTex.changed();
    fog.color.set(M.fog);
    fog.density = M.fogD;
    hemi.color.set(M.hemi[0]);
    hemi.groundColor.set(M.hemi[1]);
    hemi.intensity = M.hemi[2];
    sun.color.set(M.sun[0]);
    sun.intensity = M.sun[1];
    shade = 0;
    scene.lamps.strength = M.lamps;
    scene.lamps.clouds = M.clouds;
    scene.exposure = M.exposure;
  }
  /** Blend two moods: used while ink drains from a restored page. */
  function blendMood(a, b, k) {
    const A = MOODS[a],
      B = MOODS[b];
    const mix = (x, y) => "#" + tmp.set(x).lerp(new GFX.Color(y), k).getHexString();
    setMood({
      sky: [mix(A.sky[0], B.sky[0]), mix(A.sky[1], B.sky[1])],
      fog: mix(A.fog, B.fog),
      fogD: A.fogD + (B.fogD - A.fogD) * k,
      hemi: [mix(A.hemi[0], B.hemi[0]), mix(A.hemi[1], B.hemi[1]), A.hemi[2] + (B.hemi[2] - A.hemi[2]) * k],
      sun: [mix(A.sun[0], B.sun[0]), A.sun[1] + (B.sun[1] - A.sun[1]) * k],
      sunDir: A.sunDir.map((v, i) => v + (B.sunDir[i] - v) * k),
      exposure: A.exposure + (B.exposure - A.exposure) * k,
      light: mix(A.light, B.light),
      mist: mix(A.mist, B.mist),
      beams: A.beams + (B.beams - A.beams) * k,
      lamps: A.lamps + (B.lamps - A.lamps) * k,
      clouds: A.clouds + (B.clouds - A.clouds) * k,
      orb: [mix(A.orb[0], B.orb[0]), ...[1, 2, 3].map((i) => A.orb[i] + (B.orb[i] - A.orb[i]) * k)],
    });
  }

  let W = 1,
    H = 1;
  const size = { W, H };
  function resize() {
    W = size.W = canvas.clientWidth || window.innerWidth;
    H = size.H = canvas.clientHeight || window.innerHeight;
    renderer.setSize(W, H, ratio);
    camera.aspect = W / H;
    camera.updateProjection();
  }
  resize();
  addEventListener("resize", resize);

  // visible height of the play plane (z = 0) in cells
  function place(dt) {
    const dist = VIEW_H / 2 / Math.tan((camera.fov * GFX.RAD) / 2) / view.zoom;
    const k = 1 - Math.pow(0.0009, dt);
    let tx = view.tx,
      ty = view.ty;
    const b = view.bounds;
    if (b) {
      // keep the frame on the page: never past its ends or far below its floor
      const hw = halfW(),
        hh = VIEW_H / 2 / view.zoom;
      tx = b.x1 - b.x0 < hw * 2 ? (b.x0 + b.x1) / 2 : Math.max(b.x0 + hw, Math.min(b.x1 - hw, tx));
      ty = Math.max(b.y0 + hh, Math.min(b.y1 - hh, ty));
    }
    view.x += (tx - view.x) * k;
    view.y += (ty - view.y) * k;
    let sx = 0,
      sy = 0;
    if (view.shake > 0.01) {
      // smooth noise on the clock, so a shake looks the same at 60 Hz and 144 Hz
      const t = (view.shakeT = (view.shakeT || 0) + dt);
      sx = (Math.sin(t * 97) + Math.sin(t * 139 + 1.3)) * view.shake * 0.015;
      sy = (Math.sin(t * 107 + 0.7) + Math.sin(t * 131 + 2.1)) * view.shake * 0.015;
      view.shake *= Math.pow(0.0015, dt);
    }
    view.kick.x *= Math.pow(0.0001, dt);
    view.kick.y *= Math.pow(0.0001, dt);
    const x = view.x + sx + view.kick.x,
      y = view.y + sy + view.kick.y;
    camera.position.set(x + view.lean, y + 2.3, dist);
    camera.lookAt(x, y, 0);
    const d = mood ? mood.sunDir : [-0.5, 0.9, 0.6];
    sun.position.set(x + d[0] * 40, y + d[1] * 40, d[2] * 40);
    sun.target.set(x, y, 0);
    scene.lamps.drift += Math.min(dt, 0.1) * 0.9;
    sky.position.x = x * 0.9;
    sky.position.y = y + 30;
  }
  /** Dim the page's light: 0 is the open air, 1 deep inside a cave. */
  let shade = 0;
  function setShade(k) {
    if (!mood || Math.abs(k - shade) < 0.002) return;
    shade = k;
    hemi.intensity = mood.hemi[2] * (1 - 0.5 * k);
    sun.intensity = mood.sun[1] * (1 - 0.62 * k);
    // the lamps, the crystals and Kit's own spark take over from the sun
    scene.lamps.strength = mood.lamps + (1.35 - mood.lamps) * k;
    scene.lamps.clouds = mood.clouds * (1 - k);
  }
  /** Half the width of the visible play plane, for culling and pop-ups. */
  const halfW = () => ((VIEW_H / 2) * camera.aspect) / view.zoom;

  // Adaptive quality: watch the frame interval of play frames (never the menu's or a paused page's) and lower the
  // pixel ratio, then the shadows, when the device falls behind its own refresh rate.
  //  - each 2 s window is judged by its median interval (one hitch doesn't count) and by how many frames came late:
  //    a fast screen that misses one beat in eight looks unsteady however high its average is;
  //  - a frame that came late because the game itself had much to work out before it isn't the picture's fault: it says
  //    nothing about the sharpness;
  //  - a drop made for late frames that doesn't make them fewer is taken back (the picture wasn't what cost the time);
  //  - a drop that doesn't help means the screen itself runs slowly (a 30 Hz cap: iOS Low Power Mode, battery
  //    savers): the picture goes back as it was, and from then on that rate counts as smooth;
  //  - the picture only gets sharper again after three smooth windows in a row, at least 10 s after the last drop,
  //    and a step up that fails within half a minute waits twice as long before the next try (no flip-flopping on a 60 Hz screen).
  const WIN = 2;
  const ivals = new Float32Array(1024);
  let n = 0,
    own = 0, // how many of them the game itself held up
    acc = 0,
    clock = 0,
    best = Infinity, // the shortest typical interval seen: the screen's refresh period
    capped = false,
    good = 0,
    lastDrop = -Infinity,
    lastRaise = -Infinity,
    backoff = 10,
    noLate = 0, // until when late frames are left alone: a smaller picture didn't help them
    late0 = null, // { from, late }: the same for a drop made because of late frames
    probe = null, // { from, median }: a drop whose effect the next window shows
    shadowTier = 0;
  /** `dt`: how long after the last frame this one came; `busy`: how much of that the game's own work took. */
  function adapt(dt, active = true, busy = 0) {
    if (!active) {
      n = own = 0;
      acc = 0;
      return;
    }
    clock += dt;
    acc += dt;
    // (counted as on time, but as no sign that a sharper picture would do)
    if (busy > best * 0.85 && dt > best * 1.4 && dt < 1 / 45) {
      own++;
      dt = best;
    }
    if (n < ivals.length) ivals[n++] = dt;
    if (acc < WIN) return;
    const win = ivals.subarray(0, n).sort();
    const median = win[n >> 1],
      fast = win[Math.floor(n * 0.1)];
    let late = 0;
    for (let i = 0; i < n; i++) if (win[i] > best * 1.4) late++;
    late /= n;
    const mine = own / n;
    n = own = 0;
    acc = 0;
    if (capped && fast < best * 0.75) capped = false; // the cap is gone (Low Power Mode off): judge afresh
    best = Math.min(best, Math.max(1 / 250, fast));
    if (probe) {
      const p = probe;
      probe = null;
      if (median > p.median * 0.9 && p.median > 1 / 40) {
        // the drop changed nothing: the screen is capped near this rate; put the picture back and live with it
        capped = true;
        best = Math.max(best, p.median);
        setRatio(p.from);
        return;
      }
    }
    if (late0) {
      const p = late0;
      late0 = null;
      if (late > p.late * 0.8) {
        noLate = clock + 60;
        setRatio(p.from);
        return;
      }
    }
    // behind: under 45 fps, or well under a fast screen's own rate (a capped screen: well under its cap)
    const slow = capped ? median > best * 1.3 : median > Math.min(1 / 45, best * 1.5);
    const unsteady = !slow && !capped && best < 1 / 70 && late > 0.12 && clock > noLate;
    // (a few late frames are no reason for a blurred picture: only a truly slow one goes below 1.25)
    const floor = slow && !capped ? 1 : Math.min(maxRatio, 1.25);
    if (slow) {
      good = 0;
      if (clock - lastRaise < 30) backoff = Math.min(120, backoff * 2); // the last step up was too much
      if (ratio > floor) {
        // at a slow rate, see whether the drop helps at all: a screen capped mid-session (Low Power Mode) doesn't
        if (!capped && median > 1 / 40) probe = { from: ratio, median };
        setRatio(Math.max(floor, ratio - 0.25));
        lastDrop = clock;
      } else if (shadowTier === 0 && sun.shadow.size > 1024) {
        shadowTier = 1;
        sun.shadow.size = 1024;
        lastDrop = clock;
      } else if (shadowTier < 2 && !capped) {
        // the last step: no shadows at all (a much cheaper frame)
        shadowTier = 2;
        sun.castShadow = false;
        lastDrop = clock;
      }
    } else if (unsteady && ratio > floor) {
      good = 0;
      if (clock - lastRaise < 30) backoff = Math.min(120, backoff * 2);
      late0 = { from: ratio, late };
      setRatio(Math.max(floor, ratio - 0.25));
      lastDrop = clock;
    } else if (median <= best * 1.12 && late + mine < 0.04 && ratio < maxRatio) {
      if (++good >= 3 && clock - lastDrop >= backoff) {
        good = 0;
        lastRaise = clock;
        setRatio(Math.min(maxRatio, ratio + 0.25));
      }
    } else good = 0;
  }
  function setRatio(r) {
    if (r === ratio) return;
    ratio = r;
    keepRatio(r);
    resize();
  }

  const pv = new GFX.Vector3(),
    pOut = { x: 0, y: 0 };

  // the ink wash (render/wash.js), in cells of the page; the engine wants it in pixels of the frame it draws
  const wash = { k: 0, soft: 1, blank: 0, spills: [], tint: scene.wash.tint };
  function layWash() {
    const s = scene.wash,
      cell = (H * ratio * view.zoom) / VIEW_H;
    s.k = wash.k;
    s.blank = wash.blank;
    s.n = 0;
    if (!wash.k) return;
    const p = pv.set(view.x, view.y, 0).project(camera),
      ox = (p.x * 0.5 + 0.5) * W * ratio - view.x * cell,
      oy = (p.y * 0.5 + 0.5) * H * ratio - view.y * cell;
    s.soft = wash.soft * cell;
    for (const o of wash.spills) {
      // (only what reaches into the picture)
      if (s.n === 3 || !o.r || Math.abs(o.x - view.x) - o.r > (W * ratio) / cell / 2 + 3) continue;
      s.spills.set([ox + o.x * cell, oy + o.y * cell, o.r * cell, 0], s.n * 8);
      s.spills.set([ox + o.hx * cell, oy + o.hy * cell, o.hr * cell, 0], s.n * 8 + 4);
      s.n++;
    }
  }

  return {
    renderer,
    scene,
    camera,
    sun,
    hemi,
    view,
    wash,
    noir: scene.noir,
    mobile,
    setMood,
    blendMood,
    setShade,
    place,
    /** Jump the camera straight to where it is heading (a respawn behind the ink fade). */
    snap: () => place(60),
    halfW,
    halfH: () => VIEW_H / 2 / view.zoom,
    resize,
    adapt,
    viewH: VIEW_H,
    get mood() {
      return mood;
    },
    /** The canvas size in CSS pixels (one shared object: read it, don't keep it). */
    get size() {
      return size;
    },
    get ratio() {
      return ratio;
    },
    /** Where a point of the page is on screen, in CSS pixels. Writes into `out` (by default one shared object). */
    project(x, y, z = 0, out = pOut) {
      const v = pv.set(x, y, z).project(camera);
      out.x = (v.x * 0.5 + 0.5) * W;
      out.y = (-v.y * 0.5 + 0.5) * H;
      return out;
    },
    /** Resolves once every shader is ready, so none is waited for mid-play. */
    warm() {
      return renderer.compile();
    },
    render() {
      layWash();
      renderer.render(scene, camera);
    },
  };
}
