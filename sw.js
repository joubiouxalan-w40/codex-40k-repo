const CACHE_NAME = "codex-40k-v0.4.3.1";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/style.css",
  "./assets/shard-C.jpg",
  "./assets/shard-B.jpg",
  "./assets/shard-V.jpg",
  "./assets/shard-P.jpg",
  "./assets/imperium/conscrit_gi.png",
  "./assets/imperium/kasrkin_gi.png",
  "./assets/imperium/commissaire_gi.png",
  "./assets/imperium/intercessor_sm.png",
  "./assets/imperium/chapelain_sm.png",
  "./assets/imperium/capitaine_sm.png",
  "./assets/imperium/bigboss_ork.png",
  "./assets/imperium/boy_ork.png",
  "./assets/imperium/nob_ork.png",
  "./assets/imperium/cultiste_ch.png",
  "./assets/imperium/marine_ch.png",
  "./assets/imperium/sorcier_ch.png",
  "./assets/xenos/termagant_ty.jpg",
  "./assets/xenos/carnifex_ty.jpg",
  "./assets/xenos/swarmlord_ty.jpg",
  "./assets/xenos/warrior_ne.jpg",
  "./js/statsCurves.js",
  "./js/gameData.js",
  "./js/gameEngine.js",
  "./js/unitTests.js",
  "./js/app.js"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
