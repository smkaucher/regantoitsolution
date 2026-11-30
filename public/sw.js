/* Reganto service worker: makes every visit after the first load from the phone's own storage (near instant, and it
   still opens with a bad connection). It never touches the admin panel, form posts, the AI chat or video.
   - Scripts, styles and images: served from storage at once; refreshed quietly in the background.
   - Pages: a page seen before shows at once from storage while a fresh copy is fetched for the next visit (first visits: network).
   Change VERSION to throw away every stored copy. */
const VERSION = 'rg-v2';
const FILES = VERSION + '-files';
const PAGES = VERSION + '-pages';
const SLOW_MS = 3000;

self.addEventListener('install', (e) => {
    self.skipWaiting();
    e.waitUntil(caches.open(FILES).then((c) => c.addAll(['/favicon.svg', '/assets/img/logo.svg'])).catch(() => {}));
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

const isFile = (u) => /^\/(build|assets)\//.test(u.pathname) || /^\/(favicon|apple-touch-icon)/.test(u.pathname) || u.pathname.startsWith('/storage/');
const skip = (u) => /^\/(admin|ai-chat|lang|login|logout|ping)(\/|$)/.test(u.pathname);

self.addEventListener('fetch', (e) => {
    const req = e.request;
    if (req.method !== 'GET' || req.headers.has('range') || req.headers.has('x-inertia')) return;   // video ranges and Inertia's JSON go straight to the network
    const url = new URL(req.url);
    if (url.origin !== location.origin || skip(url)) return;

    if (isFile(url)) { e.respondWith(files(req)); return; }
    if (req.mode === 'navigate') e.respondWith(page(e));
});

/* stored copy at once, fresh copy fetched in the background for next time */
async function files(req) {
    const cache = await caches.open(FILES);
    const hit = await cache.match(req);
    const url = new URL(req.url);
    // a hashed build file or a ?v=-versioned one never changes under the same address: no need to ask the network again
    if (hit && (url.pathname.startsWith('/build/assets/') || url.searchParams.has('v'))) return hit;
    const fresh = fetch(req).then((res) => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
    if (hit) return hit;
    return (await fresh) || Response.error();
}

/* The page: if this visitor has seen it before, show that copy AT ONCE and fetch the fresh one in the background (it is
   what the next visit shows). Copies are kept per language, because the same address looks different in English and Bangla.
   A browser without cookieStore in service workers, or a first visit, goes to the network first (below). */
async function page(e) {
    const req = e.request;
    let lang = null;
    try { lang = ((await self.cookieStore.get('lang')) || {}).value || 'en'; } catch (err) { /* no cookieStore */ }
    if (lang === null) return pageNetworkFirst(req);
    const cache = await caches.open(PAGES + '-' + lang);
    const key = new Request(req.url);
    const hit = await cache.match(key);
    const net = fetch(req).then((res) => {
        if (res && res.ok && res.status === 200 && !res.redirected) cache.put(key, res.clone());
        return res;
    });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net.catch(() => Response.error());
}

/* network first, the stored copy when the network is slow or gone */
async function pageNetworkFirst(req) {
    const cache = await caches.open(PAGES);
    const key = new Request(req.url);   // no cookies or headers in the key
    const network = fetch(req).then((res) => {
        if (res && res.ok && res.status === 200 && !res.redirected) cache.put(key, res.clone());
        return res;
    });
    const stored = () => cache.match(key);
    try {
        return await Promise.race([
            network,
            new Promise((_, no) => setTimeout(() => stored().then((c) => (c ? no() : null)), SLOW_MS)),
        ]);
    } catch (err) {
        const c = await stored();
        if (c) return c;
        return network.catch(() => Response.error());
    }
}
