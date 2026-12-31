 
const VERSION = 'mis-finanzas-v8-06';
const ARCHIVOS = ['./', 'index.html', 'chart.umd.min.js', 'pdf.min.mjs', 'pdf.worker.min.mjs', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png', 'atajo-efectivo.png', 'atajo-nuevo.png', 'atajo-alacena.png', 'insignia.png'];
 
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS).then(() => Promise.all(['letras.css', 'factura-lector.js'].map(a => c.add(a).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'mf-avisos' && k !== 'factura-lector-1').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // el script de Google va directo
  // Primero la red (para recibir mejoras), y si no hay conexión, la copia guardada
  e.respondWith(
    fetch(e.request).then(r => {
      const copia = r.clone();
      if (!url.searchParams.has('abrir')) caches.open(VERSION).then(c => c.put(e.request, copia));
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
 
/* v6-13: notificaciones. El texto llega cifrado desde tu script; si no llega, se muestra un aviso general. */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { }
  e.waitUntil(self.registration.showNotification(d.t || '🔔 Tienes recordatorios', {
    body: d.b || 'Tócalo para verlos en Mis finanzas.', icon: 'icono-192.png', badge: 'insignia.png', lang: 'es',
    tag: d.tag || 'recordatorios', renotify: true, data: { ir: d.ir || 'inicio', id: d.id || '', clave: d.clave || '' },
    actions: d.ir === 'pregunta' ? [{ action: 'si', title: 'Sí, anotar' }, { action: 'no', title: 'No' }] : []
  }));
});
self.addEventListener('notificationclick', e => {
  const d = e.notification.data || {};
  e.notification.close();
  const ventanas = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (e.action === 'no') {   // se quita también del banner de Inicio
    e.waitUntil(caches.open('mf-avisos').then(c => c.put('./?visto=' + encodeURIComponent(encodeURIComponent(d.clave)), new Response('1')))
      .then(ventanas).then(v => v.forEach(w => w.postMessage({ visto: true }))));
    return;
  }
  e.waitUntil(ventanas().then(v => {
    if (!v.length) return self.clients.openWindow('./?abrir=' + encodeURIComponent(d.ir) + '&id=' + encodeURIComponent(d.id) + '&clave=' + encodeURIComponent(d.clave));
    return v[0].focus().then(w => (w || v[0]).postMessage({ abrir: d.ir, id: d.id, clave: d.clave }));
  }));
});
 
