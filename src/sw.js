// Papertale service worker – build __PT_VERSION__ (__PT_BUILD__)
// Scope isolates separate deployments on the same GitHub Pages origin.
const SCOPE = self.registration.scope;
const HOME = new URL('index.html', SCOPE).href;
const PREFIX = `papertale:${encodeURIComponent(SCOPE)}:`;
const CACHE = PREFIX + 'v__PT_VERSION_DASHED__-__PT_BUILD__-__PT_ASSETS__';
const FILES = ["index.html","__PT_GAME_FILE__","__PT_STYLE_FILE__","manifest.webmanifest",__PT_AUDIO_FILES__,"icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","favicon-48.png","build-info.json","fonts/baskervville-latin-400-normal.woff2","fonts/im-fell-english-latin-400-normal.woff2","fonts/im-fell-english-latin-400-italic.woff2","fonts/fredoka-latin-500-normal.woff2","fonts/fredoka-latin-600-normal.woff2"];
// The music is too big to install with the game: a recording is kept once it has been heard, so it plays offline too.
const MUSIC = PREFIX + 'music';
const MUSIC_FILES = [__PT_MUSIC_FILES__];
const INFO = new URL('build-info.json', SCOPE).href;
const INSTALLED = new URL('.papertale-installed', SCOPE).href;
const pageUrl = (url) => url.split(/[?#]/, 1)[0];
const isGamePage = (url) => pageUrl(url) === SCOPE || pageUrl(url) === HOME;
const unavailable = () => new Response('Papertale is unavailable offline.', { status: 503 });
const asNavigationResponse = (res) => res.redirected
  ? new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers })
  : res;
// Hashed assets (the game, its styles, the sound banks) never change under the same name.
const HASHED = /\/(?:game-v[^/]+\.js|styles-v[^/]+\.css|audio\/[^/]+-[0-9a-f]{16}\.(?:wav|mp3))$/;
async function precache(cache, file) {
  const req = new Request(new URL(file, SCOPE), { cache: 'reload' });
  // an unchanged sound bank is copied from the previous snapshot instead of downloaded again
  if (HASHED.test(req.url)) {
    const prev = await previousAsset(req);
    if (prev) return cache.put(req, prev);
  }
  if (file !== 'index.html') return cache.add(req);
  const res = await fetch(req);
  if (!res.ok) throw new Error(`Could not cache ${file} (HTTP ${res.status})`);
  await cache.put(req, asNavigationResponse(res));
}
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    try {
      const results = await Promise.allSettled(FILES.map(f => precache(c, f)));
      const failure = results.find((result) => result.status === 'rejected');
      if (failure) throw failure.reason;
      const info = await (await c.match(INFO)).json();
      const html = await (await c.match(HOME)).text();
      if (info.version !== '__PT_VERSION__' || info.build !== '__PT_BUILD__' || info.assets !== '__PT_ASSETS__' ||
          !html.includes('src="__PT_GAME_FILE__"') || !html.includes('href="__PT_STYLE_FILE__"')) {
        throw new Error('The deployment returned a mix of releases');
      }
      await c.put(INSTALLED, new Response('complete'));
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
  })());
});
self.addEventListener('activate', (e) => {
  // Keep the previous installed snapshot for old tabs, including offline resource requests.
  // Cleanup is part of activation, not an unowned timer that can disappear with the worker.
  e.waitUntil((async () => {
    const older = [];
    for (const key of await caches.keys()) {
      if (key === CACHE || key === MUSIC) continue;
      // This game was called Riftline, then Lanternfolk: snapshots under those names are never used any more.
      if (key.startsWith('riftline') || key.startsWith('lanternfolk')) {
        await caches.delete(key);
        continue;
      }
      // Other names cannot identify which deployment owns them.
      if (!key.startsWith(PREFIX)) continue;
      if (await (await caches.open(key)).match(INSTALLED)) older.push(key);
      else await caches.delete(key);
    }
    await Promise.all(older.slice(0, -1).map(k => caches.delete(k)));
    const music = await caches.open(MUSIC);
    const now = new Set(MUSIC_FILES.map((f) => new URL(f, SCOPE).href));
    for (const req of await music.keys()) if (!now.has(req.url)) await music.delete(req);
    await self.clients.claim();
  })());
});
async function previousAsset(req) {
  const keys = await caches.keys();
  for (const key of keys.reverse()) {
    // Match the complete request URL across prior release prefixes, never just a filename.
    if (key !== CACHE && key.startsWith(PREFIX)) {
      const hit = await (await caches.open(key)).match(req, { ignoreSearch: true });
      if (hit) return hit;
    }
  }
}
self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting' && e.source?.url && isGamePage(e.source.url)) e.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!url.href.startsWith(SCOPE)) return;
  if (req.mode === 'navigate') {
    if (!isGamePage(url.href)) return;
    // Only game navigation uses the installed HTML. Other URLs keep their own response.
    e.respondWith((async () => {
      const hit = await (await caches.open(CACHE)).match(HOME);
      return hit ? asNavigationResponse(hit) : fetch(req, { cache: 'no-store' });
    })().catch(unavailable));
    return;
  }
  if (pageUrl(url.href) === INFO) {
    e.respondWith((async () => {
      const res = await fetch(req, { cache: 'no-store' }).catch(() => null);
      if (res?.ok) return res;
      return await (await caches.open(CACHE)).match(INFO) || res || unavailable();
    })().catch(unavailable));
    return;
  }
  if (/\/audio\/music-[^/]+-[0-9a-f]{16}\.mp3$/.test(url.pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(MUSIC);
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      // (a full phone just doesn't keep it)
      if (res.status === 200) e.waitUntil(c.put(req, res.clone()).catch(() => {}));
      return res;
    })().catch(() => new Response('', { status: 504 })));
    return;
  }
  e.respondWith((async () => {
    try {
      const c = await caches.open(CACHE);
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (HASHED.test(url.pathname)) {
        const previous = await previousAsset(req);
        if (previous) return previous;
      }
      const res = await fetch(req);
      // Only the installer writes the snapshot. Never accumulate unrelated fetches here.
      return res;
    } catch {
      return new Response('', { status: 504 });
    }
  })());
});
