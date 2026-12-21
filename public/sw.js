// Navigation stays network-first. The app relies on live Supabase data and
// this worker never caches profiles, messages, tokens or signed photo URLs.
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).catch(() => new Response(
    '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Godless Duo</title><body style="background:#FBF8F0;color:#16150F;font-family:system-ui;padding:32px"><h1>You are offline</h1><p>Reconnect to the internet to open Godless Duo.</p><button onclick="location.reload()">Try again</button></body></html>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  )));
});
