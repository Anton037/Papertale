// Playing on a phone like an app: full screen (no browser bars) locked to landscape, the screen kept awake while a
// page is open, and the browser's own "install app" offer, saved for the book's Install button.
//
// Browsers only allow full screen right after a tap or key press, so a phone or tablet goes full screen on the first tap
// (the title's "tap to open the book") and again on the next tap whenever it was left (Android's back gesture leaves
// it). A tap counts once the finger lifts: asked as it comes down, Firefox says no. There is nothing to switch on or off;
// only computers have the Full screen setting. A copy opened from the home screen asks to be full screen and sideways
// (manifest), but Firefox leaves the phone's own bars up, so it is treated the same.
const root = document.documentElement;
const canFull = !!(root.requestFullscreen || root.webkitRequestFullscreen);
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
// Running from the home screen. Read once at start: later, the page's own full screen also counts as display-mode
// fullscreen. Firefox on Android can answer "browser" to that question even there (Mozilla bug 1796434), so the
// manifest opens the app with ?app; it is kept for the visit, as starting over loads the bare address.
const APP =
  matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches ||
  navigator.standalone === true ||
  openedAsApp();
function openedAsApp() {
  const here = new URLSearchParams(location.search).has("app");
  try {
    if (here) sessionStorage.setItem("papertale.app", "1");
    return here || sessionStorage.getItem("papertale.app") === "1";
  } catch {
    return here;
  }
}
const installed = () => APP;
// phones and tablets: always full screen
const handheld = matchMedia("(pointer: coarse)").matches;
// Browsers that can put the game on the home screen but never offer it to the page: the player has to do it in the
// browser's own menu, so the book's button shows how. (Those built on Chromium send an offer instead.)
const UA = navigator.userAgent;
const byHand =
  /Android/.test(UA) && /Firefox\//.test(UA)
    ? "firefox"
    : "standalone" in navigator && navigator.maxTouchPoints > 1
      ? "ios"
      : null;

export function createDevice({ coarse, settings, onLeave }) {
  let offer = null; // the browser's deferred install prompt
  const installListeners = new Set();
  let lock = null; // screen wake lock
  let wantAwake = false;
  let held = false; // the browser's own bars are needed just now

  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    offer = e;
    installListeners.forEach((f) => f());
  });
  addEventListener("appinstalled", () => {
    offer = null;
    installListeners.forEach((f) => f());
  });

  let asked = -Infinity; // when full screen was last asked for and not answered yet (an answer that never comes is given up)
  async function enter() {
    // (an iPad's home screen app has no bars to clear)
    if (!canFull || isFull() || performance.now() - asked < 1500 || navigator.standalone) return;
    asked = performance.now();
    try {
      if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: "hide" });
      else root.webkitRequestFullscreen();
    } catch {
      return;
    } finally {
      asked = -Infinity;
    }
    if (held) return leave();
    // phones only allow the lock in full screen; tablets and desktops refuse it, which is fine
    await screen.orientation?.lock?.("landscape").catch(() => {});
  }
  function leave() {
    if (!isFull()) return;
    (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
  }
  const auto = (e) => {
    if (e.pointerType !== "mouse" && !held && coarse() && (handheld || settings.fullscreen)) enter();
  };
  // the end of a tap is the only moment a page may go full screen: catch it before the game handles it
  for (const type of ["pointerup", "click"]) addEventListener(type, auto, { capture: true });

  let was = isFull();
  const changed = () => {
    const now = isFull();
    if (was && !now) onLeave?.();
    was = now;
  };
  document.addEventListener("fullscreenchange", changed);
  document.addEventListener("webkitfullscreenchange", changed);

  async function wake() {
    if (!wantAwake || lock || document.hidden || !navigator.wakeLock) return;
    try {
      lock = await navigator.wakeLock.request("screen");
      lock.addEventListener("release", () => (lock = null));
    } catch {
      lock = null;
    }
  }
  // the browser drops the lock whenever the tab is hidden: take it back on return
  document.addEventListener("visibilitychange", wake);

  return {
    /** Whether a Full screen setting means anything here. */
    canFull: () => canFull && !handheld,
    isFull,
    /** Follow the Full screen setting now (called from the settings tap, so it may go full screen). */
    apply() {
      if (settings.fullscreen) enter();
      else leave();
    },
    /** Leave full screen while the player needs the browser's own menu; taps go full screen again once it is off. */
    showBrowser(on) {
      held = on;
      if (on) leave();
    },
    /** Keep the screen from dimming while a page is played. */
    awake(on) {
      wantAwake = on;
      if (on) wake();
      else if (lock) {
        lock.release().catch(() => {});
        lock = null;
      }
    },
    canInstall: () => !!offer || (!!byHand && !installed()),
    /** Where the player has to add the game in the browser's own menu: "firefox" or "ios" (null: `install` does it). */
    byHand: () => (offer ? null : byHand),
    /** Call `f` whenever the install offer comes or goes; returns a function that stops it. */
    onInstallChange(f) {
      installListeners.add(f);
      return () => installListeners.delete(f);
    },
    /** Show the browser's install dialog; settles true if the player installed. */
    async install() {
      if (!offer) return false;
      const o = offer;
      offer = null;
      o.prompt();
      const { outcome } = await o.userChoice.catch(() => ({ outcome: "dismissed" }));
      installListeners.forEach((f) => f());
      return outcome === "accepted";
    },
  };
}
