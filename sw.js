"use strict";
const VERSION = '7';
const CACHE = 'r26-v' + VERSION;
const assets = [
  'css/style.css', 'js/data.js', 'js/subjects.js', 'js/time.js', 'js/state.js',
  'js/render.js', 'js/actions.js', 'js/motion.js', 'js/events.js', 'js/main.js'
].map(path => path + '?v=' + VERSION);
const files = assets.concat(['manifest.webmanifest', 'icon.svg','icon-180.png','icon-192.png','icon-512.png']);
const scope = self.registration.scope;
const urls = new Set(files.map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const page = await fetch('index.html', {cache:'reload'});
    const html = await page.clone().text();
    if (!page.ok || !assets.every(path => html.includes('"'+path+'"'))) {
      throw new Error('Расписание ещё не обновилось на сервере');
    }
    await cache.addAll(files.map(path => new Request(path, {cache:'reload'})));
    await cache.put('index.html', page);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => /^r26-v\d+$/.test(k) && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function navigate(request) {
  try {
    const response = await fetch(request, {cache:'no-cache'});
    if (response.ok) return response;
  } catch (_) {
    // Без сети используем страницу из последнего полностью загруженного комплекта.
  }
  return (await caches.match('index.html', {cacheName:CACHE})) || Response.error();
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate' && (url.origin+url.pathname === scope || url.origin+url.pathname === scope+'index.html')) {
    event.respondWith(navigate(request));
  } else if (urls.has(url.href)) {
    event.respondWith(caches.match(request, {cacheName:CACHE}).then(hit => hit || fetch(request)));
  }
});
