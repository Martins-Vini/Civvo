/* Service worker da Civvo.
   - Nunca guarda /api nem /socket.io (dados sempre ao vivo).
   - Arquivos com hash em /assets/ ficam no cache para sempre (o nome muda a cada versão).
   - O resto (HTML, public/app/*) usa "rede primeiro": online sempre vem a versão nova; sem rede, volta a última guardada. */
const VERSAO = 'civvo-v1';
const BASE = new URL('./', self.location).pathname;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll([BASE, BASE + 'manifest.webmanifest', BASE + 'icons/icon-192.png'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; /* Cloudinary, Google etc. passam direto */
  if (url.pathname.startsWith(BASE + 'api') || url.pathname.startsWith(BASE + 'socket.io') || url.pathname.startsWith('/api') || url.pathname.startsWith('/socket.io')) return;

  const cacheia = (res) => {
    if (res && res.ok && res.type === 'basic') {
      const copia = res.clone();
      caches.open(VERSAO).then((c) => c.put(req, copia));
    }
    return res;
  };

  if (url.pathname.startsWith(BASE + 'assets/')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then(cacheia)));
    return;
  }

  e.respondWith(
    fetch(req)
      .then(cacheia)
      .catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match(BASE) : Response.error())))
  );
});
