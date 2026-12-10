/*
 * Service worker de TravelCol.online (solo en producción; ver components/pwa/RegistrarSW.tsx).
 * - Archivos versionados de Next (/_next/static), fuentes e íconos: primero caché (no cambian).
 * - Páginas: siempre a la red; si no hay conexión, una página sencilla "sin conexión".
 * - Nunca guarda respuestas de la API ni páginas con datos personales.
 */
const VERSION = 'tc-v1';
const ESTATICOS = `${VERSION}-estaticos`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

const SIN_CONEXION = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin conexión · TravelCol</title>
<body style="font-family:system-ui,sans-serif;background:#fffaf5;color:#17403c;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px">
<div><p style="font-size:48px;margin:0">🧭</p><h1 style="margin:.5rem 0">Estás sin conexión</h1><p>Revisa tu internet y vuelve a intentarlo. / You are offline.</p>
<button onclick="location.reload()" style="margin-top:12px;background:#f28c38;border:0;border-radius:999px;padding:10px 20px;font-weight:600;cursor:pointer">Reintentar</button></div></body></html>`;

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => new Response(SIN_CONEXION, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
    return;
  }
  const estatico = url.pathname.startsWith('/_next/static/') || /\.(woff2?|svg|png|webp|ico)$/.test(url.pathname) || url.pathname === '/icon';
  if (!estatico) return;
  e.respondWith(
    caches.open(ESTATICOS).then(async (c) => {
      const guardado = await c.match(req);
      if (guardado) return guardado;
      const r = await fetch(req);
      if (r.ok) c.put(req, r.clone());
      return r;
    }),
  );
});
