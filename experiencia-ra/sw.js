// Guarda los archivos en el teléfono: la segunda vez abre al instante y sin internet.
// codigo/preparar_publicacion.py cambia la versión en cada publicación.
const VERSION = 'wordpress-ra-f1a641dc';
const ARCHIVOS = [
  './', 'estilos.css', 'app.js', 'escenas.js', 'iconos.js', 'contenido.json', 'icono.svg', 'laminas.bin',
  'fuentes/montserrat.woff2', 'lib/aframe-1.8.0.min.js', 'lib/mindar-image-aframe-1.2.5.js',
  ...[1, 2, 3, 4, 5].map((n) => `laminas/lamina-${n}.jpg`),
];

self.addEventListener('install', (e) => {
  // 'no-cache' pregunta al servidor si cada archivo cambió, para no guardar una copia vieja del navegador.
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((claves) => Promise.all(claves.filter((k) => k.startsWith('wordpress-ra-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.searchParams.has('rest_route')) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true, cacheName: VERSION }).then((guardado) => guardado || fetch(e.request)));
});
