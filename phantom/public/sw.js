// Deliberately do not cache private pages or API responses.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  if (event.request.mode === 'navigate') event.respondWith(fetch(event.request).catch(() => new Response('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>PHANTOM · Offline</title><body style="background:#09090d;color:#f5f3ff;font-family:system-ui;padding:3rem"><h1>You’re offline.</h1><p>Your saved work is on the server. Reconnect and reload to continue.</p><button onclick="location.reload()">Try again</button></body></html>', {headers:{'Content-Type':'text/html'}})));
});
