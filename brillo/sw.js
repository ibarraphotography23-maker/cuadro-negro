// Guarda la app en el teléfono para que abra al instante y sin señal. Primero red, luego copia.
const V = 'brillo-4', BASE = ['./', 'index.html', 'estilo.css', 'manifest.webmanifest', 'icono.svg', 'icono-192.png', 'lib/bagel.woff2', 'lib/figtree.woff2', 'lib/three.module.min.js', 'lib/three.core.min.js', 'lib/RoomEnvironment.js', 'lib/firebase-app.js', 'lib/firebase-auth.js', 'lib/firebase-firestore.js', ...['app', 'figura', 'logica', 'acciones', 'catalogo', 'iconos', 'guardar', 'demo', 'nube', 'config', 'sonido', 'juegos', 'casa', 'hogar', 'retos', 'maestro'].map(x => `js/${x}.js`), ...['casa', 'juego', 'toca', 'abre', 'listo', 'moneda', 'sube', 'caja', 'limpio', 'atrapa', 'lodo', 'carta', 'talla', 'estornudo', 'tornillo', 'agua', 'pop', ...'hola crear figura jefa1 jefa2 jefa3 jefap jefa4 jefa5 paso1 paso2 paso3 paso4 depa limpia tareas mercado telefono enferma cama sana fuga roto costra gano casi mudanza nivel listo monedas pagos aporto llego s1 s2 s3 s4'.split(' ').map(x => 'voz/' + x)].map(x => `sonido/${x}.mp3`)];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(BASE))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('brillo-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const guarda = r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; };
  if (/\/(lib|sonido)\//.test(u.pathname)) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(guarda)));
  else e.respondWith(fetch(e.request).then(guarda).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./'))));
});
