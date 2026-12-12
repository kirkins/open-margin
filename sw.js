// Update the revision whenever any file in the shell changes.
const prefix = 'open-margin:' + self.registration.scope + ':';
const cacheName = prefix + '2';
const shell = ['./','./index.html','./style.css','./samples.js','./logic.js','./app.js',
  './art/mark.svg','./art/controller.svg','./art/printer.svg'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell.map(path=>new Request(path, {cache:'reload'})))));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key=>key.startsWith(prefix) && key!==cacheName).map(key=>caches.delete(key)))));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.open(cacheName).then(cache=>cache.match(event.request))
    .then(response=>response || fetch(event.request)));
});
