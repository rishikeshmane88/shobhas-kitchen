// Minimal PWA Service Worker (Phase 0)
// TODO: Add offline app-shell precaching and background sync for IndexedDB queue in later phases.

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Passthrough in Phase 0; network handles requests directly.
});
