const CACHE_NAME = "studywithme-v4";

const CORE_ASSETS = [
    "./",
    "./index.html",
    "./styles.css",
    "./app.js",
    "./study-hub.js",
    "./manifest.webmanifest",
    "./assets/icon.svg"
];

const OPTIONAL_ASSETS = [
    "./assets/sunlit-forest.jpg",
    "./assets/misty-forest.jpg",
    "./assets/pine-lake.jpg",
    "./assets/sounds/chime.mp3",
    "./assets/sounds/bell.mp3",
    "./assets/sounds/wind-chime.mp3",
    "./assets/sounds/triangle.mp3",
    "./assets/sounds/rain.mp3"
];

async function precacheResilient(cache, urls) {
    await Promise.allSettled(
        urls.map(async (url) => {
            try {
                const req = new Request(url, { cache: "no-cache" });
                const res = await fetch(req);
                if (res && res.ok) {
                    await cache.put(url, res);
                }
            } catch {
                // Allow missing or unavailable optional assets to fail gracefully
            }
        })
    );
}

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(async (cache) => {
            // Core assets are cached individually so one hiccup doesn't abort everything,
            // while still ensuring essential app shell files are stored when reachable.
            await precacheResilient(cache, CORE_ASSETS);
            await precacheResilient(cache, OPTIONAL_ASSETS);
        })
    );
    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((key) => key.startsWith("studywithme-") && key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            )
        )
    );
    self.clients.claim();
});

self.addEventListener("fetch", (event) => {
    if (event.request.method !== "GET") return;
    let url;
    try {
        url = new URL(event.request.url);
    } catch {
        return;
    }
    if (url.origin !== self.location.origin) return;

    // Network-first for navigation so updated HTML is picked up quickly when online
    if (event.request.mode === "navigate") {
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    if (response && response.ok && response.type === "basic") {
                        const copy = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put("./index.html", copy));
                    }
                    return response;
                })
                .catch(async () => {
                    const cached = (await caches.match(event.request)) || (await caches.match("./index.html"));
                    return cached || new Response("Offline. Please reconnect to load the app.", {
                        status: 503,
                        headers: { "Content-Type": "text/plain; charset=utf-8" }
                    });
                })
        );
        return;
    }

    // Cache-first with background revalidation for same-origin static assets
    event.respondWith(
        caches.match(event.request).then((cached) => {
            const networkFetch = fetch(event.request)
                .then((response) => {
                    if (response && response.ok && response.type === "basic") {
                        const copy = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
                    }
                    return response;
                })
                .catch(() => cached);

            return cached || networkFetch;
        })
    );
});
