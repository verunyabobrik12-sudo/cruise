// Офлайн-кэш памятки. При изменении файлов поднимите VERSION (и ?v= в index.html).
// Правила (решение команды 24.11): кэш-first; в кэш кладём только нормальные ответы (ok, не HTML вместо файла);
// установка не падает из-за одного файла; новая версия ждёт кнопки «Обновить» и не подменяется молча в поездке.
importScripts('precache.js?v=89');
var VERSION = 'musica-v89';
var FILES = ['./', 'index.html', 'app.css?v=89', 'trips/orchestra-2026-12.js?v=89', 'trips/select.js?v=89', 'timecore.js?v=89', 'tripdata.js?v=89', 'maps.js?v=89', 'map.js?v=89', 'walk.js?v=89', 'guide.js?v=89', 'fonts-ui/fonts.css?v=89', 'fonts-ui/Golos-cyrillic.woff2', 'fonts-ui/Golos-latin.woff2', 'fonts-ui/Golos-latin-ext.woff2', 'brand-logo.png', 'ui.js?v=89', 'icons.js?v=89', 'app.js?v=89', 'help.js?v=89', 'explore.js?v=89', 'mine.js?v=89', 'stories.js?v=89', 'daily.js?v=89', 'hotel.js?v=89', 'PHOTO-CREDITS.txt', 'lines/msc.js?v=89', 'onboard.js?v=89', 'lines/msc-orchestra.js?v=89', 'decks.js?v=89', 'lines/msc-orchestra-plan.js?v=89', 'manifest.webmanifest', 'favicon-64.png', 'icon-maskable-512.png', 'icon-192.png', 'sprites/light.json', 'sprites/light.png', 'sprites/light@2x.json', 'sprites/light@2x.png',
  'lib/maplibre-gl.js', 'lib/maplibre-gl.css', 'lib/pmtiles.js', 'lib/basemaps.js',
   'fonts/Noto%20Sans%20Regular/512-767.pbf', 'fonts/Noto%20Sans%20Regular/768-1023.pbf', 'fonts/Noto%20Sans%20Regular/7680-7935.pbf', 'fonts/Noto%20Sans%20Regular/8192-8447.pbf', 'fonts/Noto%20Sans%20Regular/8448-8703.pbf', 'fonts/Noto%20Sans%20Medium/512-767.pbf', 'fonts/Noto%20Sans%20Medium/768-1023.pbf', 'fonts/Noto%20Sans%20Medium/7680-7935.pbf', 'fonts/Noto%20Sans%20Medium/8192-8447.pbf', 'fonts/Noto%20Sans%20Medium/8448-8703.pbf', 'fonts/Noto%20Sans%20Italic/512-767.pbf', 'fonts/Noto%20Sans%20Italic/768-1023.pbf', 'fonts/Noto%20Sans%20Italic/7680-7935.pbf', 'fonts/Noto%20Sans%20Italic/8192-8447.pbf', 'fonts/Noto%20Sans%20Italic/8448-8703.pbf', 'fonts/Noto%20Sans%20Regular/0-255.pbf', 'fonts/Noto%20Sans%20Regular/256-511.pbf', 'fonts/Noto%20Sans%20Medium/0-255.pbf', 'fonts/Noto%20Sans%20Medium/256-511.pbf', 'fonts/Noto%20Sans%20Italic/0-255.pbf', 'fonts/Noto%20Sans%20Italic/256-511.pbf', 'fonts/Noto%20Sans%20Regular/1024-1279.pbf', 'fonts/Noto%20Sans%20Medium/1024-1279.pbf', 'fonts/Noto%20Sans%20Italic/1024-1279.pbf'];

FILES = FILES.concat(self.GUIDE_FILES || []);

// Ядро: без него приложение не запустится — установка падает, если ядро не скачалось.
// Остальное (фото, шрифты карты, данные гидов) ставится «по возможности»; чего не хватает — видно в статусе офлайна.
var CORE = FILES.filter(function (f) { return !/\.pbf$|^sprites\/|^img\/|^data\//.test(f); });

function good(req, r) {
  if (!r || !r.ok || r.status !== 200) return false;
  var ct = (r.headers.get('content-type') || '').toLowerCase();
  var wantsHtml = req.mode === 'navigate' || /\.html?$|\/$/.test(new URL(req.url).pathname);
  if (!wantsHtml && ct.indexOf('text/html') > -1) return false; // страница входа Wi-Fi вместо файла
  return true;
}
function fetchOne(c, url) {
  var req = new Request(url, { cache: 'reload' });
  return fetch(req).then(function (r) { if (!good(req, r)) throw new Error('bad ' + url); return c.put(url, r); });
}
// Гиды поездки: приложение присылает id своих гидов, докачиваем только их (не все поездки сразу).
function tripFiles(guides) { var out = []; (guides || []).forEach(function (g) { out = out.concat((self.GUIDE_FILES_BY_GUIDE || {})[g] || []); }); return out; }
function missing(c, extra) { var all = FILES.concat(extra || []); return c.keys().then(function (ks) { var have = {}; ks.forEach(function (k) { have[k.url] = 1; }); return all.filter(function (f) { return f !== './' && !have[new URL(f, self.registration.scope).href]; }); }); }
function fillMissing(c, list) {
  var i = 0, fails = 0;
  function next() { if (i >= list.length) return Promise.resolve(fails); var f = list[i++]; return fetchOne(c, f).catch(function () { fails++; }).then(next); }
  return Promise.all([next(), next(), next(), next()]).then(function () { return fails; });
}

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return Promise.all(CORE.map(function (f) { return fetchOne(c, f); })).then(function () {
      return fillMissing(c, FILES.filter(function (f) { return CORE.indexOf(f) < 0; }));
    });
  })); // skipWaiting не вызываем: новая версия ждёт кнопки «Обновить» (сообщение SKIP_WAITING)
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION && k !== 'musica-maps'; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) {
  var d = e.data;
  if (d === 'SKIP_WAITING') { self.skipWaiting(); return; }
  var cmd = d && d.cmd ? d.cmd : d, extra = tripFiles(d && d.guides);
  if (cmd === 'STATUS' || cmd === 'RETRY') {
    e.waitUntil(caches.open(VERSION).then(function (c) {
      var go = missing(c, extra).then(function (m) { return fillMissing(c, m); }); // докачиваем молча и при STATUS: гиды больше не ставятся при установке
      return go.then(function () { return missing(c, extra); }).then(function (m) { if (e.source) e.source.postMessage({ type: 'offline-status', total: FILES.length + extra.length - 1, missing: m.length, version: VERSION }); });
    }));
  }
});
function part(m, range) {
  return m.blob().then(function (b) {
    var r = /bytes=(\d*)-(\d*)/.exec(range) || [], n = b.size;
    var a = r[1] ? +r[1] : (r[2] ? Math.max(0, n - +r[2]) : 0), z = r[1] && r[2] ? Math.min(+r[2], n - 1) : n - 1;
    if (!r[1] && !r[2]) { a = 0; z = n - 1; }
    if (a >= n) return new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + n } });
    return new Response(b.slice(a, z + 1), { status: 206, statusText: 'Partial Content', headers: { 'Content-Type': m.headers.get('content-type') || 'video/mp4', 'Content-Range': 'bytes ' + a + '-' + z + '/' + n, 'Content-Length': String(z - a + 1), 'Accept-Ranges': 'bytes' } });
  });
}
// Сначала кэш. Сеть — только если файла в кэше нет.
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  if (req.url.indexOf('/trip/') > -1) return; // правки времени — всегда из сети, офлайн их держит приложение само
  if (/\/(maps|walk)\//.test(req.url)) { // карты: свой кэш (большие файлы, ставятся кнопкой)
    e.respondWith(caches.open('musica-maps').then(function (c) { return c.match(req.url.replace(/^.*\/(maps|walk)\//, '$1/').split('?')[0]).then(function (m) { return m || fetch(req); }); }));
    return;
  }
  var range = req.headers.get('range');
  e.respondWith(caches.open(VERSION).then(function (c) {
    return c.match(req, range ? { ignoreSearch: true } : undefined).then(function (m) {
      if (m && range) return part(m, range); // Safari просит видео кусками (Range): отдаём кусок из кэша, иначе видео без сети не играет
      if (m) return m;
      if (range) return fetch(req);
      if (req.mode === 'navigate') return c.match(req, { ignoreSearch: true }).then(function (n) { return n || c.match('index.html'); }).then(function (n) { return n || fetch(req); });
      return fetch(req).then(function (r) { if (good(req, r)) c.put(req, r.clone()); return r; });
    });
  }));
});
