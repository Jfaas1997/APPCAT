/* A App de Obra antiga foi retirada. Este service worker desinstala-se nos telemóveis que a tinham
   e apaga só as cópias dela (appobra-*); as da app atual (somafel-*) ficam. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k.startsWith('appobra-')).map(k => caches.delete(k)));
    await self.registration.unregister();
    const cs = await self.clients.matchAll({ type: 'window' });
    cs.forEach(c => { try { c.navigate(c.url) } catch (er) { } });
  })());
});
