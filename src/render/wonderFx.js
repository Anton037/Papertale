// The effects of what's new since 16.0: the great stroke and the violet brush, the bells, the ferry, the avalanche, the
// fox shrines, and the Guardians' last stroke, shadow, tide and whiteout. play.js hands every event here once.

const STRAW = ["#e6cb86", "#c9a456", "#b98f45"];
const VIOLETS = ["#6a35c9", "#a35cff", "#2b1a52", "#e6d4ff"];
const SPILL = ["#271d3e", "#4a2f80", "#8a63d6"];
const LIGHTS = ["#fff0c8", "#ffd98a", "#ffb347"],
  SMOKE = ["#4a4358", "#6d6580"];
const SNOW = ["#ffffff", "#e9f1fb", "#c4d4ec"];

/** `tell(key, text)`: a line of advice, shown once a visit. `duck(db, sec)`: the music draws back. */
export function createWonderFx({ G, fx, hud, level, shake, vibrate, kick, stage, touch, duck, onShrine, poem }) {
  const told = new Set();
  const tell = (key, text, sec = 5, more) => {
    if (told.has(key)) return;
    told.add(key);
    hud.toast(text, sec, more);
  };
  const press = () => (touch() ? "Parry or Strike" : "Parry or Strike (K or J)");
  const h = G.hero;
  let slideT = 0,
    rippleT = 0,
    snowT = 0;

  function onEvent(e) {
    switch (e.type) {
      case "drawStance":
        fx.scraps(h.x - h.face * 0.3, h.y + 0.05, {
          n: 4,
          colors: ["#f3e3c4"],
          speed: 1.2,
          up: 0.8,
          size: 0.07,
          life: 0.5,
          grav: 4,
        });
        break;
      case "drawReady":
        fx.ring(e.x + e.face * 0.2, e.y, { color: "#ffd76a", r0: 1.3, r1: 0.25, life: 0.22 });
        fx.burst(e.x + e.face * 0.2, e.y - 0.05, { color: "#ffe9b0", size: 1.5, life: 0.25 });
        vibrate(12);
        break;
      case "drawCut":
        fx.slash("dash", e.x + e.face * 0.6, e.y, e.face, { color: "#cfe2ff", scale: 2.6, life: 0.3, ink: true });
        level.strike(Math.min(e.x, e.x + e.face * 6), Math.max(e.x, e.x + e.face * 6), e.y);
        fx.stir(e.x + e.face * 3, e.y, 4, e.face * 9, 1.5, 0.8);
        kick(e.face * 0.35, 0);
        break;
      case "cutShot":
        fx.ring(e.x, e.y, { color: e.kind === "violet" ? "#a35cff" : "#ffd76a", r1: 1, life: 0.22 });
        fx.scraps(e.x, e.y, {
          n: 8,
          colors: e.kind === "violet" ? VIOLETS : ["#ffd25e", "#fff3d8"],
          speed: 5,
          size: 0.1,
          life: 0.5,
        });
        break;
      case "strawCut":
        fx.scraps(e.x, e.y0 + 1.2, {
          n: 18,
          colors: STRAW,
          speed: 5,
          up: 2.5,
          size: 0.12,
          life: 1,
          grav: 7,
          flutter: 0.8,
        });
        fx.scraps(e.x, (e.y0 + e.y1) / 2, {
          n: 10,
          colors: STRAW,
          speed: 1.5,
          up: 0.4,
          size: 0.1,
          life: 1.8,
          grav: 1.6,
          flutter: 1.6,
        });
        shake(0.25);
        break;
      case "soak":
        fx.ring(e.x, e.y, { color: "#a35cff", r0: 1.6, r1: 0.3, life: 0.35, blend: "normal" });
        fx.scraps(e.x, e.y, { n: 8, colors: VIOLETS, speed: 3, up: 1, size: 0.09, life: 0.6 });
        fx.word(e.x, e.y + 1.3, "Violet brush", "");
        tell(
          "soak",
          `The violet ink stays on your tail. ${touch() ? "Strike" : "Strike (J or click)"} throws it back.`,
        );
        break;
      case "inkWave":
        fx.burst(e.x + e.face * 0.7, e.y, { color: "#8a4df0", size: 2.4, life: 0.25, blend: "normal", opacity: 0.6 });
        fx.scraps(e.x + e.face * 0.6, e.y, {
          n: 10,
          colors: VIOLETS,
          speed: 6,
          size: 0.1,
          life: 0.5,
          dir: e.face > 0 ? 0 : Math.PI,
          spread: 1.2,
        });
        kick(-e.face * 0.15, 0);
        break;

      case "bell":
        for (let i = 0; i < 3; i++)
          fx.ring(e.x, e.y, {
            color: "#ffe0a0",
            r0: 0.4,
            r1: 2.5 + i * 2.5,
            life: 0.6 + i * 0.35,
            opacity: 0.42 - i * 0.1,
          });
        fx.scraps(e.x, e.y, { n: 8, colors: ["#ffd98a", "#ffb09a", "#e2503a"], speed: 4, up: 1, size: 0.1, life: 0.8 });
        level.nudge(e.x, e.y - 1.2, 4, 0.7);
        shake(0.2);
        vibrate(30);
        break;
      case "bellFades":
        fx.ring(e.x, e.y, { color: "#ffb09a", r1: 2, life: 0.5, opacity: 0.6 });
        break;
      case "ferry":
        level.stir(e.x, 3, 0.8);
        break;
      case "avalanche":
        slideT = 1;
        shake(1);
        vibrate(120);
        hud.toast("Run!", 2.2);
        break;
      case "slideOver":
        fx.scraps(e.x, G.hero.y + 1, { n: 40, colors: SNOW, speed: 9, up: 3, size: 0.2, life: 1.4, grav: 7 });
        fx.word(h.x, h.y + 1.9, "Outrun!", "big");
        shake(0.6);
        break;
      case "buried":
        fx.scraps(e.x, e.y + 0.6, { n: 36, colors: SNOW, speed: 7, up: 3, size: 0.22, life: 1 });
        shake(0.8);
        break;
      case "shrine":
        fx.burst(e.x, e.y + 1.8, { color: "#ffd76a", size: 6, life: 0.9 });
        for (let i = 0; i < 2; i++) fx.ring(e.x, e.y + 1.8, { color: "#ffe9a8", r1: 2.4 + i * 2, life: 0.6 + i * 0.3 });
        fx.scraps(e.x, e.y + 1.8, {
          n: 24,
          colors: ["#ffe6a8", "#ffb347", "#c8402f"],
          speed: 3.5,
          up: 2,
          size: 0.1,
          life: 2,
          grav: 0.5,
          flutter: 1.4,
        });
        fx.word(e.x, e.y + 3, e.more ? "One heart more" : "A fox shrine", "big");
        hud.hearts(G);
        hud.toast(poem + (e.more ? "" : " (One more shrine, and Kit grows a heart.)"), 8);
        vibrate(60);
        onShrine?.();
        break;

      case "drumTurn":
        level.nudge(h.x, h.y, 5, 0.25);
        break;
      case "ringShut":
        shake(0.5);
        vibrate(60);
        for (const x of [e.x0 + 0.5, e.x1 - 0.5])
          fx.scraps(x, e.y + 0.2, { n: 16, colors: SPILL, speed: 5, up: 6, size: 0.14, life: 0.9, grav: 11 });
        // (the ground before a gate lies at the end of the page: over its middle the words would lie on the hearts)
        if (e.gate) fx.word(h.x, h.y + 2.6, "Nobody left behind!", "big");
        else fx.word(e.x, e.y + 4.4, "Settle it!", "big");
        break;
      case "foeRise":
        fx.ring(e.x, e.y + 0.08, { color: "#8a63d6", r0: 0.3, r1: 1.8, flat: true, life: 0.45, blend: "normal" });
        fx.scraps(e.x, e.y + 0.3, { n: 14, colors: SPILL, speed: 3.5, up: 4.5, size: 0.13, life: 0.7, grav: 9 });
        break;
      case "wave":
        if (e.n > 1) fx.word(h.x, h.y + 2.3, e.n === e.of ? "The last of them" : "More of them", "");
        break;
      case "ringWon":
        if (!e.gate) fx.word(h.x, h.y + 2.2, "Settled", "big"); // (the gate has its own word: gateOpen)
        for (const x of [e.x0 + 0.5, e.x1 - 0.5])
          fx.scraps(x, e.y + 3, {
            n: 12,
            colors: ["#ffd98a", "#c8402f", "#fff3d8"],
            speed: 4,
            up: 2,
            size: 0.11,
            life: 1.2,
            grav: 3,
            flutter: 1.2,
          });
        vibrate(40);
        break;
      case "gateOpen":
        fx.word(h.x, h.y + 2.7, "The gate is open", "gold");
        fx.ring(e.x, e.y + 2.2, { color: "#ffd98a", r0: 0.4, r1: 4, life: 0.8 });
        fx.scraps(e.x - 1.5, e.y + 3, { n: 16, colors: SPILL, speed: 3, up: 2, size: 0.13, life: 1, grav: 7 });
        vibrate(40);
        break;
      case "tideRise":
        hud.toast("The ink is coming up. Climb!", 2.6);
        shake(0.8);
        vibrate(120);
        break;
      case "tideFalls":
        fx.word(e.x, e.y + 3, "It draws back", "");
        shake(0.35);
        break;
      case "tideOver":
        fx.word(h.x, h.y + 2, "Out of its reach!", "big");
        break;
      case "bloom":
        fx.ring(e.x, e.y, { color: "#cdeefa", r0: 0.2, r1: 1.2, life: 0.3 });
        break;

      case "shadowStops":
        fx.ring(e.x, e.y + 0.1, { color: "#ffd25e", r0: 2.6, r1: 0.6, life: 0.4, flat: true });
        break;
      case "tide":
        tell("tide", "The ink is rising. Up on the planks!", 3);
        shake(0.4);
        break;
      case "eyes":
        tell("eyes", "Watch for its eyes, and parry as it comes through.", 4);
        break;
      // what the Guardians keep back until late (lateActs.js)
      case "heronLeap":
        tell("leap", "Parry the beak as it passes over you, then jump the wave.", 4);
        fx.scraps(e.x, e.y + 0.2, { n: 14, colors: SPILL, speed: 5, up: 5, size: 0.12, life: 0.7, grav: 11 });
        level.stir(e.x, 3, 0.9);
        break;
      case "surge":
        for (const d of [-1, 1])
          fx.scraps(e.x + d, e.y + 0.2, {
            n: 7,
            colors: e.snow ? SNOW : SPILL,
            speed: 7,
            up: 3,
            size: 0.13,
            life: 0.6,
            grav: 9,
            dir: d > 0 ? 0.4 : Math.PI - 0.4,
            spread: 0.6,
          });
        break;
      case "inkWrite":
        if (!e.n) tell("write", "What it writes will cut, in the order it was written. Send the gold one back.", 5);
        fx.scraps(e.x, e.y, { n: 4, colors: SPILL, speed: 2.5, up: 1, size: 0.09, life: 0.6, grav: 7 });
        break;
      case "inkCut": {
        // the page gives along the stroke: torn paper and drops of ink off both sides of it
        const c = Math.cos(e.a),
          s = Math.sin(e.a);
        for (let i = -3; i <= 3; i++)
          fx.scraps(e.x + c * i * 1.7, e.y + s * i * 1.7, {
            n: 3,
            colors: e.kind === "gold" ? ["#ffd25e", "#fff3d8", "#2b1a52"] : VIOLETS,
            speed: 4,
            up: 1,
            size: 0.1,
            life: 0.6,
            grav: 5,
          });
        shake(0.25);
        kick(c * 0.12, -Math.abs(s) * 0.12);
        break;
      }
      case "featherRing":
        tell("ring", "Each feather lights up before it flies. Send them back one by one.", 4.5);
        fx.ring(e.x, e.y, { color: "#ffd25e", r0: 0.5, r1: 3.9, life: 0.45, opacity: 0.6 });
        break;
      case "featherLit":
        if (e.kind === "violet") tell("violetFeather", "A violet feather can't be sent back. Slip!", 2.5);
        fx.ring(e.x, e.y, { color: e.kind === "violet" ? "#a35cff" : "#ffd25e", r0: 1.1, r1: 0.35, life: 0.28 });
        break;
      case "owlStands":
        tell("foot", "It has come down to fight. Send back every cut, and jump the slam.", 4.5);
        break;
      case "wingCut":
        fx.slash("cut", e.x - e.face * 0.9, e.y, e.face, { color: "#ffe2a0", scale: 1.9, life: 0.2, ink: true });
        fx.scraps(e.x, e.y, {
          n: 6,
          colors: SNOW,
          speed: 6,
          up: 0.6,
          size: 0.1,
          life: 0.5,
          dir: e.face > 0 ? 0 : Math.PI,
        });
        fx.stir(e.x, e.y, 2.5, e.face * 7, 0.5, 0.7);
        break;
      case "wingSlam":
        fx.ring(e.x, e.y - 1, { color: "#a35cff", r0: 0.6, r1: 3.6, flat: true, life: 0.4, blend: "normal" });
        shake(0.6);
        vibrate(40);
        break;
      // their great acts (greatActs.js)
      case "lightGone":
        fx.ring(e.x, e.y, { color: "#ffe6a8", r0: 6, r1: 0.4, life: 1, opacity: 0.6 });
        shake(0.3);
        break;
      case "lampsRise":
        tell("dark", "It has swallowed the light. Parry its beak, and some of it falls out.", 5);
        for (const l of e.at) {
          fx.scraps(l.x, l.y + 0.1, { n: 8, colors: SPILL, speed: 3, up: 4, size: 0.12, life: 0.7, grav: 10 });
          level.stir(l.x, 2, 0.6);
        }
        break;
      case "eyeOpens":
        fx.ring(e.x, e.y, { color: e.kind === "gold" ? "#ffd25e" : "#a35cff", r0: 1.8, r1: 0.4, life: 0.32 });
        break;
      case "lightCaught":
        tell("light", "You caught some light! Strike a lantern with it before you are hit.", 5);
        fx.burst(e.x, e.y, { color: "#ffd98a", size: 3.4, life: 0.35 });
        fx.scraps(e.x, e.y, { n: 12, colors: LIGHTS, speed: 5, up: 2, size: 0.1, life: 0.8, grav: 4 });
        break;
      case "lightLost":
        fx.scraps(e.x, e.y, { n: 10, colors: LIGHTS, speed: 4, up: 3, size: 0.08, life: 0.7, grav: 9 });
        fx.word(e.x, e.y + 1.2, "The light is gone", "");
        break;
      case "lampCold":
        tell("cold", "The lantern needs light. Parry the Heron's beak first.", 4);
        fx.scraps(e.x, e.y, { n: 4, colors: SPILL, speed: 2, up: 1, size: 0.08, life: 0.5 });
        break;
      case "lampLit":
        if (e.n === 1) tell("lamps", "It burns down again. Light all three before it does!", 4.5);
        fx.burst(e.x, e.y, { color: "#ffc56b", size: 4.6, life: 0.45 });
        fx.ring(e.x, e.y, { color: "#ffe0a0", r0: 0.4, r1: 3.4, life: 0.5, opacity: 0.6 });
        fx.scraps(e.x, e.y, { n: 14, colors: LIGHTS, speed: 4, up: 3, size: 0.1, life: 1, grav: 3, flutter: 1 });
        if (e.n < 3) fx.word(e.x, e.y + 1.3, `${e.n} of 3`, "gold");
        vibrate(25);
        break;
      case "lampOut":
        fx.scraps(e.x, e.y + 0.3, { n: 6, colors: SMOKE, speed: 0.7, up: 1.4, size: 0.12, life: 1.2, grav: -1.2 });
        fx.word(e.x, e.y + 1.2, "Burnt down", "");
        break;
      case "lightBack":
        for (const l of e.at) fx.burst(l.x, l.y + 1.6, { color: "#ffe9b0", size: 7, life: 0.5 });
        fx.burst(e.x, e.y, { color: "#fff6dc", size: 16, life: 0.7 });
        for (let i = 0; i < 3; i++)
          fx.ring(e.x, e.y, { color: "#ffe9b0", r0: 0.5, r1: 6 + i * 4, life: 0.5 + i * 0.25 });
        fx.word(e.x, e.y + 3.4, "Blinded!", "big");
        shake(1);
        vibrate(90);
        break;
      case "lightDrifts":
      case "stormOver":
        fx.word(h.x, h.y + 2, e.type === "stormOver" ? "The storm blows over" : "The light comes back", "");
        break;
      case "stormCall":
        tell("storm", `A storm! ${touch() ? "Hold Jump" : "Hold Jump (Space)"} and let it carry you up.`, 4.5);
        shake(0.5);
        break;
      case "stormRise":
        shake(0.9);
        vibrate(100);
        break;
      case "stormThrow":
        fx.scraps(e.x, e.y, { n: e.big ? 24 : 14, colors: SNOW, speed: 5, up: 6, size: 0.18, life: 0.9, grav: 11 });
        fx.ring(e.x, e.y + 0.1, { color: "#a77bff", r0: 0.4, r1: 2.6, flat: true, life: 0.4, blend: "normal" });
        break;
      case "stormParry":
        if (e.n === 1) tell("swoops", "Send every swoop back: one tap of Jump, or Parry.", 3.5);
        if (e.n < e.of) fx.word(e.x, e.y + 1.6, `${e.n} of ${e.of}`, "gold");
        break;
      case "owlDazed":
        hud.toast(`It is dazed! Get above it, then Down and ${touch() ? "Strike" : "Strike (J)"}: the mallet.`, 2.8);
        fx.ring(e.x, e.y, { color: "#ffd76a", r0: 0.5, r1: 4, life: 0.5 });
        shake(0.5);
        vibrate(60);
        break;
      case "owlWakes":
        fx.word(e.x, e.y + 1.8, "Awake again", "");
        break;
      case "owlDriven":
        fx.burst(e.x, e.y, { color: "#ffffff", size: 6, life: 0.3 });
        fx.ring(e.x, e.y, { color: "#ffe9b0", r0: 0.6, r1: 5, life: 0.4 });
        shake(0.9);
        vibrate(60);
        break;
      case "stormBreaks":
        fx.scraps(e.x, e.y + 0.4, { n: 46, colors: SNOW, speed: 13, up: 7, size: 0.22, life: 1.5, grav: 8 });
        for (let i = 0; i < 3; i++)
          fx.ring(e.x, e.y + 0.1, { color: "#ffffff", r0: 0.6, r1: 5 + i * 4, flat: true, life: 0.5 + i * 0.22 });
        shake(1.4);
        vibrate(140);
        break;
      case "lastStroke":
        duck(16, 4.5);
        hud.toast(`The last stroke. Stand still, wait for the gold flash, then ${press()}.`, 3.6, { low: true });
        shake(0.5);
        break;
      case "lastFlash":
        fx.burst(e.x, e.y, { color: "#ffe9b0", size: 9, life: 0.4 });
        fx.ring(e.x, e.y, { color: "#fff6dc", r1: 5, life: 0.35 });
        fx.word(e.x, e.y + 1, "Now!", "big");
        vibrate(40);
        break;
      case "lastCut":
        shake(1);
        fx.scraps((e.from + e.to) / 2, e.y, {
          n: 30,
          colors: ["#ffffff", "#ffe9b0", "#c8402f"],
          speed: 12,
          up: 1,
          size: 0.12,
          life: 0.9,
        });
        break;
      case "lastMissed":
        fx.word(e.x, e.y + 1.8, e.why === "early" ? "Too soon" : "Too late", "");
        break;
    }
  }

  function update(dt) {
    if (G.state !== "play") return;
    // the avalanche throws snow up before it, and the ground trembles the nearer it is
    const s = G.slide;
    if (s && s.x !== null && !s.over) {
      const near = Math.max(0, 1 - (h.x - s.x) / 12);
      stage.view.shake = Math.max(stage.view.shake, 1 + near * 3);
      slideT += dt * 26;
      for (; slideT > 1; slideT--)
        fx.scraps(s.x + Math.random() * 1.6, (s.foot ?? s.y) + Math.random() * 4.5 - 0.5, {
          n: 1,
          colors: SNOW,
          speed: 6,
          up: 3,
          size: 0.2,
          life: 0.8,
          grav: 9,
          dir: 0.4,
          spread: 1.6,
        });
    }
    // the tide spits at whoever it is close to
    const w = G.tide;
    if (w && w.y !== null && !w.over && h.y - w.y < 6) {
      slideT += dt * 10;
      stage.view.shake = Math.max(stage.view.shake, (6 - h.y + w.y) * 0.25);
      for (; slideT > 1; slideT--)
        fx.scraps(h.x + (Math.random() * 2 - 1) * 7, w.y, {
          n: 1,
          colors: SPILL,
          speed: 2,
          up: 5,
          size: 0.13,
          life: 0.8,
          grav: 9,
        });
    }
    // the ferry draws its wake
    const p = h.platform;
    if (p?.ferry && Math.abs(p.v) > 1) {
      rippleT -= dt;
      if (rippleT <= 0) {
        rippleT = 0.4;
        level.stir(p.dir > 0 ? p.x0 : p.x1, 2.5, p.dir * 0.4);
      }
    }
    const b = G.boss;
    if (!b || b.dead) return;
    if (b.hidden && b.mode === "sink") {
      rippleT -= dt;
      if (rippleT <= 0) {
        rippleT = 0.16;
        fx.ring(b.x, G.def.arena.floor + 0.05, {
          color: "#c8b0ff",
          r0: 0.6,
          r1: 2.4,
          flat: true,
          life: 0.55,
          opacity: 0.7,
        });
      }
    }
    // the storm: the wind goes straight up, and takes the snow with it
    if (G.lift) {
      snowT += dt * 46;
      const v = stage.view,
        hw = stage.halfW();
      for (; snowT > 1; snowT--)
        fx.scraps(v.x + (Math.random() * 2 - 1) * hw, v.y - 5 + Math.random() * 5, {
          n: 1,
          colors: SNOW,
          speed: 15,
          dir: Math.PI / 2 + 0.12,
          spread: 0.12,
          up: 0,
          size: 0.09,
          life: 0.8,
          grav: -3,
          drag: 0.1,
        });
    }
    // the whiteout: snow driven across the summit
    if (b.white > 0.2) {
      snowT += dt * 60 * b.white;
      const v = stage.view,
        hw = stage.halfW();
      for (; snowT > 1; snowT--)
        fx.scraps(v.x + hw + 1, v.y + (Math.random() * 2 - 1) * 6, {
          n: 1,
          colors: SNOW,
          speed: 24,
          dir: Math.PI,
          spread: 0.2,
          up: 0,
          size: 0.1,
          life: 1.3,
          grav: 0.4,
          drag: 0.1,
        });
    }
  }
  return { onEvent, update };
}
