const VERSAO = 'elsgh-v1';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Bibliotecas de CDN (PeerJS): usa cache e atualiza em segundo plano
  if (/(^|\.)unpkg\.com$|(^|\.)jsdelivr\.net$/.test(url.hostname)) {
    e.respondWith(
      caches.open(VERSAO).then(c => c.match(req).then(hit => {
        const rede = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
        return hit || rede;
      }))
    );
    return;
  }

  // Firebase, ntfy, e-mail, pagamentos etc.: sempre direto na rede, nunca em cache
  if (url.origin !== location.origin) return;

  // Arquivos do próprio app: tenta a rede (pega atualização) e cai pro cache sem internet
  e.respondWith(
    fetch(req).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(VERSAO).then(c => c.put(req, copia)); }
      return r;
    }).catch(() => caches.match(req).then(hit => hit || caches.match('index.html')))
  );
});
