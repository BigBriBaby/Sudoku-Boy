// Sudoku Boy offline cache. Serves the app from the iPad's cache; fetches updates in the background,
// which take effect the next time the app is opened.
const CACHE = 'sudoku-boy-v5.0';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './art/driver.jpg', './art/finish.jpg', './art/garage-l.jpg', './art/garage-p.jpg', './art/lights-off.jpg', './art/lights-on.jpg', './art/panel-l.jpg', './art/panel-p.jpg', './art/podium.jpg', './art/speed-l.jpg', './art/speed-p.jpg', './snd/ignite.js', './snd/ann-best.js', './snd/ann-go.js', './snd/ann-line.js', './snd/ann-podium.js', './snd/ann-quick.js', './snd/ann-winner.js', './snd/applause.js', './snd/bigcrowd.js', './snd/cheer.js', './snd/cork.js', './snd/grid.js', './snd/idle.js', './snd/launch.js', './snd/pass1.js', './snd/pass2.js', './snd/pass3.js', './snd/shift.js', './snd/wheelgun.js', './vid/finish.mp4', './vid/garage-l.mp4', './vid/garage-p.mp4', './vid/podium.mp4', './vid/speed-l.mp4', './vid/speed-p.mp4'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Safari asks for films a piece at a time (a Range request) and plays nothing unless it gets exactly that piece.
async function piece(c, req) {
  let r = await c.match(req, { ignoreSearch: true });
  if (!r) { r = await fetch(new URL(req.url).pathname).catch(() => null); if (!r || !r.ok) return r || new Response('Offline', { status: 503 }); await c.put(req.url, r.clone()); }
  const buf = await r.arrayBuffer(), m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (!m) return new Response(buf, { headers: { 'Content-Type': 'video/mp4', 'Content-Length': buf.byteLength, 'Accept-Ranges': 'bytes' } });
  const a = m[1] ? +m[1] : Math.max(0, buf.byteLength - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { 'Content-Type': 'video/mp4', 'Content-Length': b - a + 1, 'Content-Range': 'bytes ' + a + '-' + b + '/' + buf.byteLength, 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (new URL(e.request.url).pathname.endsWith('.mp4')) { e.respondWith(caches.open(CACHE).then(c => piece(c, e.request))); return; }
  e.respondWith(caches.open(CACHE).then(async c => {
    const key = e.request.mode === 'navigate' ? './index.html' : e.request;
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(key, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || new Response('Offline', { status: 503 });
  }));
});
