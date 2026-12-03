"use strict";
/* Network-first: онлайн всегда свежая версия, офлайн — из кэша. */
var CACHE = 'r26-v2';
var FILES = ['./','index.html','css/style.css','manifest.webmanifest','icon.svg',
  'js/data.js','js/subjects.js','js/time.js','js/state.js','js/render.js','js/actions.js','js/events.js','js/main.js'];
self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(FILES)}).then(function(){return self.skipWaiting()}));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}));
  }).then(function(){return self.clients.claim()}));
});
self.addEventListener('fetch', function(e){
  if(e.request.method!=='GET') return;
  if(new URL(e.request.url).origin!==location.origin) return;
  e.respondWith(fetch(e.request).then(function(r){
    if(r.ok){ var copy=r.clone(); caches.open(CACHE).then(function(c){c.put(e.request,copy)}) }
    return r;
  }).catch(function(){
    return caches.match(e.request).then(function(m){
      return m || (e.request.mode==='navigate' ? caches.match('index.html') : Response.error());
    });
  }));
});
