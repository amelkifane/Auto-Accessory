const CACHE_NAME = "auto-v1";
const urlsToCache = [
  "./",
  "./index.html",
  "./dashboard.html",
  "./stock.html",
  "./ventes.html",
  "./fournisseurs.html",
  "./credit.html",
  "./profit.html",
  "./notifications.html",
  "./parametre.html",
  "./css/style.css",
  "./js/theme.js",
  "./js/auth.js",
  "./js/stock.js",
  "./js/ventes.js",
  "./js/fournisseurs.js",
  "./js/credit.js",
  "./js/profit.js",
  "./js/notifications.js",
  "./js/parametre.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(urlsToCache))
      .catch((err) => console.log("Cache error:", err)),
  );
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches
      .match(event.request)
      .then((response) => response || fetch(event.request)),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        }),
      );
    }),
  );
});
