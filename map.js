// Офлайн-карта: MapLibre + PMTiles (файл целиком читается в память — из кэша или сети).
(function () {
  'use strict';
  var base = location.origin + location.pathname.replace(/[^/]*$/, '');
  var loaded = {}, protocolReady = false, current = null;

  function MemSource(key, buf) { this.key = key; this.buf = buf; }
  MemSource.prototype.getKey = function () { return this.key; };
  MemSource.prototype.getBytes = function (offset, length) { return Promise.resolve({ data: this.buf.slice(offset, offset + length) }); };

  function load(name) {
    if (loaded[name]) return Promise.resolve(loaded[name]);
    return fetch('maps/' + name + '.pmtiles').then(function (r) {
      if (!r.ok) throw new Error('нет файла карты');
      return r.arrayBuffer();
    }).then(function (buf) {
      var p = new pmtiles.PMTiles(new MemSource('mem-' + name, buf));
      loaded[name] = p; return p;
    });
  }

  // Палитра в духе Яндекса / Organic Maps: тёплая суша, бежевые дома с контуром, белые улицы, жёлтые магистрали
  var PAL = {
    background: '#ece9e1', earth: '#ece9e1', water: '#9dcfe8', park_a: '#cfe0b4', park_b: '#bcd89a', wood_a: '#c3d9a4', wood_b: '#b2cf8c',
    hospital: '#f1dcdc', industrial: '#e4e1d8', school: '#efe9d3', pedestrian: '#f7f5ee', sand: '#f2e8c8', beach: '#f5ebc4', buildings: '#e0dbd1',
    minor_casing: '#c9c4b8', minor_service_casing: '#d4cfc3', link_casing: '#d2954c', major_casing_early: '#d7924a', major_casing_late: '#d7924a', highway_casing_early: '#c97b2e', highway_casing_late: '#c97b2e',
    minor_a: '#ffffff', minor_b: '#ffffff', minor_service: '#faf8f3', other: '#faf8f3', link: '#f8b774', major: '#f9b66b', highway: '#f6a04d',
    roads_label_minor: '#333333', roads_label_major: '#222222', roads_label_minor_halo: '#ffffff', roads_label_major_halo: '#ffffff',
    subplace_label: '#555555', city_label: '#222222', railway: '#8f969a', address_label: '#6e6a62', address_label_halo: '#ffffff',
  };
  var CATS = [
    ['sight', '#b8860b', 'Достопримечательности', true, ['attraction', 'museum', 'place_of_worship', 'castle', 'viewpoint', 'monument', 'gallery', 'archaeological_site', 'theatre']],
    ['transport', '#6a4c93', 'Транспорт', true, ['bus_stop', 'tram_stop', 'station', 'subway_entrance']],
    ['food', '#C0743A', 'Еда', true, ['restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'ice_cream', 'bakery', 'pastry', 'confectionery', 'coffee', 'deli']],
    ['health', '#b3261e', 'Аптеки и врачи', true, ['pharmacy', 'hospital', 'clinic', 'doctors', 'dentist']],
    ['shop', '#1f7a4d', 'Магазины', true, ['supermarket', 'convenience', 'department_store', 'mall', 'marketplace', 'greengrocer', 'kiosk', 'clothes', 'shoes', 'gift', 'jewelry', 'books', 'mobile_phone', 'electronics', 'chemist', 'cosmetics', 'optician', 'butcher', 'alcohol', 'beverages', 'variety_store', 'bag', 'perfumery', 'tobacco', 'souvenir', 'carpet', 'spices', 'tea', 'antiques']],
    ['service', '#14506B', 'Банкоматы, туалеты, такси', true, ['atm', 'bank', 'bureau_de_change', 'toilets', 'taxi', 'post_office', 'information', 'drinking_water', 'police', 'luggage_locker']],
    ['hotel', '#4a6572', 'Отели', false, ['hotel', 'hostel']],
  ];
  // Что это за место — по-русски в карточке
  var KIND_RU = {
    attraction: 'Достопримечательность', museum: 'Музей', place_of_worship: 'Храм', castle: 'Крепость', viewpoint: 'Смотровая площадка', monument: 'Памятник', gallery: 'Галерея', archaeological_site: 'Древние руины', theatre: 'Театр',
    bus_stop: 'Остановка автобуса', tram_stop: 'Остановка трамвая', station: 'Станция', subway_entrance: 'Вход в метро',
    restaurant: 'Ресторан', cafe: 'Кафе', bar: 'Бар', pub: 'Паб', fast_food: 'Фастфуд', ice_cream: 'Мороженое', bakery: 'Пекарня', pastry: 'Кондитерская', confectionery: 'Сладости', coffee: 'Кофейня', deli: 'Деликатесы',
    pharmacy: 'Аптека', hospital: 'Больница', clinic: 'Клиника', doctors: 'Врач', dentist: 'Стоматолог',
    atm: 'Банкомат', bank: 'Банк', bureau_de_change: 'Обмен валюты', toilets: 'Туалет', taxi: 'Стоянка такси', post_office: 'Почта', information: 'Туристическая информация', drinking_water: 'Питьевая вода', police: 'Полиция', luggage_locker: 'Камера хранения',
    supermarket: 'Супермаркет', convenience: 'Продукты', department_store: 'Универмаг', mall: 'Торговый центр', marketplace: 'Рынок', greengrocer: 'Овощи и фрукты', kiosk: 'Киоск',
    clothes: 'Одежда', shoes: 'Обувь', gift: 'Подарки', jewelry: 'Украшения', books: 'Книги', mobile_phone: 'Телефоны', electronics: 'Электроника', chemist: 'Бытовая химия и косметика', cosmetics: 'Косметика', optician: 'Оптика', butcher: 'Мясная лавка', alcohol: 'Алкоголь', beverages: 'Напитки', variety_store: 'Всё для дома', bag: 'Сумки', perfumery: 'Парфюмерия', tobacco: 'Табак', souvenir: 'Сувениры', carpet: 'Ковры', spices: 'Специи', tea: 'Чай', antiques: 'Антиквариат',
    hotel: 'Отель', hostel: 'Хостел',
  };
  var KIND_ICON = {
    attraction: 'attraction', museum: 'museum', place_of_worship: 'place-of-worship', castle: 'castle', viewpoint: 'viewpoint', monument: 'monument', gallery: 'art-gallery', archaeological_site: 'monument', theatre: 'theatre',
    bus_stop: 'bus', tram_stop: 'rail-light', station: 'rail', subway_entrance: 'rail-metro',
    restaurant: 'restaurant', cafe: 'cafe', bar: 'bar', pub: 'beer', fast_food: 'fast-food', ice_cream: 'ice-cream', bakery: 'bakery', pastry: 'bakery', confectionery: 'bakery', coffee: 'cafe', deli: 'restaurant',
    pharmacy: 'pharmacy', hospital: 'hospital', clinic: 'hospital', doctors: 'doctor', dentist: 'dentist',
    atm: 'bank', bank: 'bank', bureau_de_change: 'bank', toilets: 'toilet', taxi: 'taxi', post_office: 'post', information: 'information', drinking_water: 'drinking-water', police: 'police', luggage_locker: 'luggage',
    supermarket: 'grocery', convenience: 'shop', department_store: 'shop', mall: 'shop', marketplace: 'marketplace', greengrocer: 'grocery', kiosk: 'shop',
    hotel: 'lodging', hostel: 'lodging',
  };
  var ICON_IMG = null;
  // Рисуем маркер: цветной круг с белым контуром и белой иконкой Maki; готовим заранее, потому что картинка грузится асинхронно
  function prepIcons() {
    if (ICON_IMG) return Promise.resolve();
    ICON_IMG = {};
    var jobs = [];
    CATS.forEach(function (c) {
      c[4].forEach(function (kind) {
        var svg = (window.APP_ICONS || {})[KIND_ICON[kind] || c[0]] || (window.APP_ICONS || {}).marker;
        jobs.push(new Promise(function (res) {
          var cv = document.createElement('canvas'); cv.width = cv.height = 56; var x = cv.getContext('2d');
          x.beginPath(); x.arc(28, 28, 25, 0, Math.PI * 2); x.fillStyle = c[1]; x.fill(); x.lineWidth = 3; x.strokeStyle = '#fff'; x.stroke();
          if (!svg) { ICON_IMG['poi-' + kind] = x.getImageData(0, 0, 56, 56); return res(); }
          var s2 = svg.replace(/ (width|height)="[^"]*"/g, '').replace('<svg ', '<svg fill="#fff" width="38" height="38" ');
          var img = new Image();
          img.onload = function () { x.drawImage(img, 9, 9, 38, 38); ICON_IMG['poi-' + kind] = x.getImageData(0, 0, 56, 56); res(); };
          img.onerror = function () { ICON_IMG['poi-' + kind] = x.getImageData(0, 0, 56, 56); res(); };
          img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s2);
        }));
      });
    });
    return Promise.all(jobs);
  }

  // Важность: у каждого заведения есть min_zoom — показываем только важные, остальные по мере приближения
  function gate(z) { return ['case', ['<=', ['coalesce', ['get', 'min_zoom'], 99], z], 1, 0]; }
  var GATE = ['step', ['zoom'], 0, 13, gate(13), 14, gate(14), 15, gate(15), 16, gate(16), 17, gate(17), 18, 1];

  function style(name) {
    var flavor = Object.assign({}, basemaps.namedFlavor('light'), PAL);
    var L = basemaps.layers('protomaps', flavor, { lang: 'ru' }).filter(function (l) { return l.id !== 'pois'; });
    // дома: плотная заливка и тонкий контур, чтобы читались отдельные здания
    var bi = -1; L.forEach(function (l, i) { if (l.id === 'buildings') bi = i; });
    if (bi > -1) {
      L[bi].paint['fill-opacity'] = 1;
      L.splice(bi + 1, 0, { id: 'buildings-line', type: 'line', source: 'protomaps', 'source-layer': 'buildings', minzoom: 14.5,
        paint: { 'line-color': '#c4bdb0', 'line-width': ['interpolate', ['linear'], ['zoom'], 14.5, 0.3, 16, 0.7, 18, 1.3] } });
    }
    L = L.filter(function (l) { return l.id !== 'address_label'; });
    L.push({ id: 'housenumbers', type: 'symbol', source: 'protomaps', 'source-layer': 'buildings', minzoom: 17, filter: ['has', 'addr_housenumber'],
      layout: { 'text-field': ['get', 'addr_housenumber'], 'text-font': ['Noto Sans Regular'], 'text-size': 10, 'text-padding': 3, 'text-max-width': 3 },
      paint: { 'text-color': '#8a857b', 'text-halo-color': '#e0dbd1', 'text-halo-width': 1 } });
    // Важность по зуму: отдельные слои на диапазон зума (прозрачность не подходит: невидимые значки всё равно занимают место)
    var IB = [[13, 14], [14, 15], [15, 16], [16, 17], [17, 24]];
    var TB = [[15.5, 16], [16, 17], [17, 24]];
    CATS.forEach(function (c) {
      var vis = c[3] ? 'visible' : 'none';
      var f = ['in', ['get', 'kind'], ['literal', c[4]]];
      IB.forEach(function (r) {
        var lim = r[0] >= 17 || c[0] === 'health' ? 99 : r[0];
        L.push({ id: 'poi-i-' + c[0] + '-' + r[0], type: 'symbol', source: 'protomaps', 'source-layer': 'pois', minzoom: r[0], maxzoom: r[1], filter: ['all', f, ['<=', ['coalesce', ['get', 'min_zoom'], 99], lim]],
          layout: { visibility: vis, 'icon-image': ['concat', 'poi-', ['get', 'kind']], 'icon-size': ['interpolate', ['linear'], ['zoom'], 14, 0.55, 16, 0.75, 18, 1], 'icon-allow-overlap': false, 'icon-padding': 3, 'symbol-sort-key': ['coalesce', ['get', 'min_zoom'], 99] } });
      });
      TB.forEach(function (r) {
        var lim = r[0] >= 17 || c[0] === 'health' ? 99 : Math.floor(r[0]);
        L.push({ id: 'poi-t-' + c[0] + '-' + r[0], type: 'symbol', source: 'protomaps', 'source-layer': 'pois', minzoom: r[0], maxzoom: r[1], filter: ['all', f, ['has', 'name'], ['<=', ['coalesce', ['get', 'min_zoom'], 99], lim]],
          layout: { visibility: vis, 'text-field': ['coalesce', ['get', 'name:ru'], ['get', 'name']], 'text-font': ['Noto Sans Medium'], 'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, 1.2], 'text-max-width': 7, 'text-optional': true },
          paint: { 'text-color': c[1], 'text-halo-color': '#ffffff', 'text-halo-width': 1.8 } });
      });
    });
    // порядок: сначала подписи, потом значки (верхние слои размещаются первыми, значки приоритетнее подписей)
    var rest = L.filter(function (l) { return l.id.indexOf('poi-') !== 0; }), ptxt = L.filter(function (l) { return l.id.indexOf('poi-t-') === 0; }), pico = L.filter(function (l) { return l.id.indexOf('poi-i-') === 0; });
    L = rest.concat(ptxt, pico);
    return {
      version: 8,
      sprite: base + 'sprites/light',
      glyphs: 'glyph://{fontstack}/{range}', // через свой обработчик: нет файла шрифта (арабская вязь и т. п.) — пустой шрифт, а не пустой квадрат карты
      sources: { protomaps: { type: 'vector', url: 'pmtiles://mem-' + name, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' } },
      layers: L,
    };
  }

  function chips(el, map) {
    var old = document.getElementById('chips'); if (old) old.remove();
    var box = document.createElement('div'); box.id = 'chips'; box.className = 'chips';
    CATS.forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (c[3] ? ' on' : ''); b.setAttribute('data-c', c[0]);
      b.innerHTML = '<i style="background:' + c[1] + '"></i>' + c[2];
      b.onclick = function () {
        var on = !b.classList.contains('on'); b.classList.toggle('on', on);
        var apply = function () { map.getStyle().layers.forEach(function (l) { if (l.id.indexOf('poi-i-' + c[0] + '-') === 0 || l.id.indexOf('poi-t-' + c[0] + '-') === 0) map.setLayoutProperty(l.id, 'visibility', on ? 'visible' : 'none'); }); };
        if (map.isStyleLoaded()) apply(); else map.once('load', apply);
      };
      box.appendChild(b);
    });
    el.parentNode.insertBefore(box, el);
  }

  function show(el, cfg, opts) {
    opts = opts || {};
    if (watchId != null && navigator.geolocation) { navigator.geolocation.clearWatch(watchId); watchId = null; }
    document.body.classList.remove('map-full');
    if (current) { try { current.remove(); } catch (e) {} current = null; }
    el.innerHTML = '<div class="note" style="padding:14px">Загружаю карту…</div>';
    return load(cfg.file).then(function (p) {
      if (!protocolReady) {
        // MapLibre бросает рисовать весь квадрат карты, если не нашёл файл шрифта: отдаём пустой шрифт, подпись просто без этих букв
        maplibregl.addProtocol('glyph', function (p) {
          var parts = p.url.replace(/^glyph:\/\//, '').split('/').map(function (x) { return encodeURIComponent(decodeURIComponent(x)); });
          return fetch(base + 'fonts/' + parts.join('/') + '.pbf').then(function (r) { return r.ok ? r.arrayBuffer() : new ArrayBuffer(0); }, function () { return new ArrayBuffer(0); }).then(function (d) { return { data: d }; });
        });
        var proto = new pmtiles.Protocol(); maplibregl.addProtocol('pmtiles', proto.tile); window.__proto = proto; protocolReady = true; }
      window.__proto.add(p);
      el.innerHTML = '';
      return p.getHeader().then(function (h) { return [p, h]; });
    }).then(function (ph) {
      return prepIcons().then(function () { return ph; });
    }).then(function (ph) {
      var h = ph[1], b = [[h.minLon, h.minLat], [h.maxLon, h.maxLat]];
      var map = new maplibregl.Map({ maxBounds: b, container: el, style: style(cfg.file), center: cfg.center, zoom: cfg.zoom, minZoom: cfg.minZoom || 9, maxZoom: 18, attributionControl: { compact: true } });
      current = map; window.__map = map;
      map.once('load', function () { map.__ready = true; });
      map.on('style.load', function () { Object.keys(ICON_IMG).forEach(function (k) { if (!map.hasImage(k)) map.addImage(k, ICON_IMG[k], { pixelRatio: 2 }); }); });
      map.on('styleimagemissing', function (e) { if (ICON_IMG && ICON_IMG[e.id] && !map.hasImage(e.id)) map.addImage(e.id, ICON_IMG[e.id], { pixelRatio: 2 }); });
      map.on('error', function (e) { window.__mapErr = (window.__mapErr || []).concat(String(e.error && e.error.message || e.error)); });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      var geoCtl = new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true, showAccuracyCircle: true });
      map.addControl(geoCtl, 'top-right');
      map.addControl(new FullCtl(), 'top-right');
      map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');
      geoCtl.on('geolocate', function (e) { setMe([e.coords.longitude, e.coords.latitude], e.coords.accuracy); });
      // Метки гида и лайнер: нажали — карточка с кнопкой «Маршрут пешком»
      cfg.pois.forEach(function (q) {
        var d = document.createElement('div'); d.className = 'poi ' + q[3]; d.textContent = q[0].split(' ')[0];
        d.onclick = function (ev) { ev.stopPropagation(); card(map, el, cfg, { lon: q[1], lat: q[2], name: q[0].replace(/^\S+\s/, ''), kind: q[3] === 'eat' ? 'По плану гида · еда' : 'По плану гида' }); };
        new maplibregl.Marker({ element: d }).setLngLat([q[1], q[2]]).addTo(map);
      });
      if (cfg.ship) {
        var sd = document.createElement('div'); sd.className = 'poi shipm'; sd.innerHTML = window.UI ? window.UI.icon(cfg.shipIcon || 'ship', 18, 2.2) : '⚓';
        sd.onclick = function (ev) { ev.stopPropagation(); card(map, el, cfg, { lon: cfg.ship[0], lat: cfg.ship[1], name: cfg.ship[2], ship: true }); };
        new maplibregl.Marker({ element: sd }).setLngLat([cfg.ship[0], cfg.ship[1]]).addTo(map);
      }
      // Любое место карты: музей, магазин, аптека, остановка — нажали на значок или подпись
      map.on('click', function (e) {
        var ids = map.getStyle().layers.filter(function (l) { return l.id.indexOf('poi-') === 0 && map.getLayoutProperty(l.id, 'visibility') !== 'none'; }).map(function (l) { return l.id; });
        var p = e.point, fs = ids.length ? map.queryRenderedFeatures([[p.x - 16, p.y - 16], [p.x + 16, p.y + 16]], { layers: ids }) : [], f = null, fd = Infinity;
        fs.forEach(function (x) { if (x.geometry.type !== 'Point') return; var q = map.project(x.geometry.coordinates), dd = Math.hypot(q.x - p.x, q.y - p.y); if (dd < fd) { fd = dd; f = x; } });
        if (!f) { var oc = el.querySelector('.mcard'); if (oc) oc.remove(); return; }
        var pr = f.properties, c = f.geometry.coordinates, ru = pr['name:ru'], nm = ru || pr.name || KIND_RU[pr.kind] || 'Точка на карте';
        card(map, el, cfg, { lon: c[0], lat: c[1], name: nm, kind: KIND_RU[pr.kind] || '', local: pr.name && pr.name !== nm ? pr.name : '' });
      });
      if (opts.toShip && (cfg.target || cfg.ship)) { map.__base = function () { nav(map, el, cfg, cfg.target || cfg.ship, cfg.target ? 'цели: ' + cfg.target[2] : cfg.to || 'лайнера', false, !!cfg.target); }; map.__base(); }
      chips(el, map);
      if (opts.cat) { map.jumpTo({ zoom: Math.max(cfg.zoom, 15.2) }); var cb = document.querySelector('#chips [data-c="' + opts.cat + '"]'); if (cb) { Array.prototype.forEach.call(document.querySelectorAll('#chips .chip.on'), function (o) { var k = o.getAttribute('data-c'); if (k !== opts.cat && k !== 'sight' && k !== 'transport') o.click(); }); if (!cb.classList.contains('on')) cb.click(); cb.parentNode.scrollLeft = cb.offsetLeft - 14; } }
      // Пеший маршрут гида: заранее построен по дорогам OSM и лежит в data/<город>.json (работает офлайн)
      // гида нет (порт Пирей, отель: noRoute) — файл не запрашиваем
      (cfg.noRoute ? Promise.resolve(null) : fetch('data/' + cfg.file + '.json').then(function (r) { return r.ok ? r.json() : null; }, function () { return null; })).then(function (g) {
        if (!g || !g.route || opts.toShip || opts.cat || cfg.noRoute) return;
        var add = function () {
          if (map.getSource('route')) return;
          // отрезки: пешком — сплошная линия, на транспорте (mode=ride) — пунктир
          var legs = (g.route.legs || []).filter(function (l) { return l.coords; });
          var fc = legs.length ? legs.map(function (l) { return { type: 'Feature', properties: { ride: l.mode === 'ride' }, geometry: { type: 'LineString', coordinates: l.coords } }; })
            : [{ type: 'Feature', properties: { ride: false }, geometry: { type: 'LineString', coordinates: g.route.coords } }];
          map.addSource('route', { type: 'geojson', data: { type: 'FeatureCollection', features: fc } });
          var W = ['interpolate', ['linear'], ['zoom'], 13, 3, 17, 7];
          map.addLayer({ id: 'route-casing', type: 'line', source: 'route', filter: ['!', ['get', 'ride']], layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 6, 17, 12] } });
          map.addLayer({ id: 'route-line', type: 'line', source: 'route', filter: ['!', ['get', 'ride']], layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#B5482E', 'line-width': W } });
          map.addLayer({ id: 'route-ride', type: 'line', source: 'route', filter: ['get', 'ride'], layout: { 'line-join': 'round' }, paint: { 'line-color': '#1F4A63', 'line-width': W, 'line-dasharray': [1.5, 1.5] } });
          // весь маршрут сразу в кадре
          var bb = g.route.coords.reduce(function (b, c) { return [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[0]), Math.max(b[3], c[1])]; }, [180, 90, -180, -90]);
          map.fitBounds([[bb[0], bb[1]], [bb[2], bb[3]]], { padding: 36, duration: 0 });
        };
        // add() не повторяется (проверяет source); стиль мог загрузиться до ответа fetch — пробуем сразу, по load и по idle
        if (map.isStyleLoaded()) add(); map.once('load', add); map.once('idle', add);
      }).catch(function () {});
      return map;
    }).catch(function () {
      el.innerHTML = '<div class="card">Карта этого города не загружена. Подключитесь к Wi-Fi и нажмите «Скачать карты» на главной.</div>';
    });
  }

  // Маршрут пешком по улицам от синей точки до цели (лайнер, отель, место гида или любой значок на карте), без интернета (walk.js).
  // Если человек за краем сети улиц или пути нет — прямая пунктирная линия и честная подпись.
  var watchId = null, lastMe = null, lastAt = 0, lastAcc = 0;
  function setMe(me, acc) { lastMe = me; lastAt = Date.now(); lastAcc = acc || 0; }
  // своя точка годится, только если свежая (до 2 минут): вчерашняя из другого порта уводит маршрут не туда
  function freshMe() { return lastMe && Date.now() - lastAt < 120000 ? lastMe : null; }
  var dist = function (a, b) { return window.Walk.dist(a, b); };
  function far(d) { return d < 1000 ? Math.max(10, Math.round(d / 10) * 10) + ' м' : (d / 1000).toFixed(1).replace('.', ',') + ' км'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var X = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  // to — «до кого» в подписи (лайнера, отеля, «Голубая мечеть»); closable — крестик «закончить маршрут»; pin — флажок цели
  function nav(map, el, cfg, target, to, closable, pin) {
    stopNav(map, el);
    var isShip = !!cfg.ship && target[0] === cfg.ship[0] && target[1] === cfg.ship[1];
    var end = [target[0], target[1]], N = map.__nav = { on: true };
    ['route-casing', 'route-line', 'route-ride'].forEach(function (id) { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', 'none'); });
    if (pin) { var pd = document.createElement('div'); pd.className = 'tgt-pin'; N.pin = new maplibregl.Marker({ element: pd, anchor: 'bottom' }).setLngLat(end).addTo(map); }
    var info = document.createElement('div'); info.className = 'toship' + (closable ? ' tclose' : '');
    info.innerHTML = '<div class="tsx">Ищу вас по GPS…</div>' + (closable ? '<button type="button" class="mx" aria-label="Закончить маршрут">' + X + '</button>' : '');
    el.appendChild(info); N.info = info;
    var tt = info.querySelector('.tsx');
    if (closable) info.querySelector('.mx').onclick = function () { stopNav(map, el); if (map.__base) map.__base(); };
    var seen = false, graph = null, last = null, res = null;
    function put(id, coords, paint) {
      var data = { type: 'Feature', geometry: { type: 'MultiLineString', coordinates: coords } };
      if (map.getSource(id)) { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', 'visible'); return map.getSource(id).setData(data); }
      map.addSource(id, { type: 'geojson', data: data });
      map.addLayer({ id: id, type: 'line', source: id, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: paint });
    }
    var draw = function (me, acc) {
      if (!N.on) return;
      setMe(me, acc);
      if (!map.__me) { var md = document.createElement('div'); md.className = 'me-dot'; map.__me = new maplibregl.Marker({ element: md }).setLngLat(me).addTo(map); } else map.__me.setLngLat(me);
      if (!last || dist(last, me) > 15) { last = me; res = graph ? window.Walk.route(graph, me, end) : null; }
      var line = res ? res.coords : [];
      put('back-casing', [line], { 'line-color': '#042E61', 'line-width': 9 });
      put('back-line', [line], { 'line-color': '#F59F43', 'line-width': 5 });
      // пунктиром — то, чего нет в сети улиц: до ближайшей улицы и от неё до цели (территория порта, двор музея)
      put('back-gap', res ? [[me, line[0]], [line[line.length - 1], end]] : [[me, end]], { 'line-color': '#F59F43', 'line-width': 4, 'line-dasharray': [1.2, 1.6] });
      var weak = acc > 80 ? '<br>GPS пока неточный (± ' + far(acc) + '): выйдите на открытое место, линия уточнится.' : '';
      if (res && res.m < 25) tt.innerHTML = '<b>Вы на месте</b>' + esc(to.charAt(0).toUpperCase() + to.slice(1)) + ' — рядом с вами.';
      else if (res) tt.innerHTML = '<b>' + far(res.m) + ' до ' + esc(to) + '</b>По улицам · пешком ≈ ' + Math.max(1, Math.round(res.m / 70)) + ' мин' + (res.m > 3000 ? '<br>Это далеко: удобнее такси.' : '') + (res.gapTo > 40 ? '<br>Пунктир у цели: ' + (isShip ? 'дальше по указателям и охране порта.' : 'на месте ищите вход.') : '') + weak;
      else tt.innerHTML = '<b>' + far(dist(me, end)) + ' до ' + esc(to) + '</b>По прямой. Отсюда маршрут по улицам построить не могу: вы за краем офлайн-карты. Возьмите такси или звоните.';
      if (!seen) {
        seen = true;
        var all = line.concat([me, end]), bb = all.reduce(function (x, c) { return [Math.min(x[0], c[0]), Math.min(x[1], c[1]), Math.max(x[2], c[0]), Math.max(x[3], c[1])]; }, [180, 90, -180, -90]);
        map.fitBounds([[bb[0], bb[1]], [bb[2], bb[3]]], { padding: { top: 130, bottom: 40, left: 40, right: 60 }, maxZoom: 16.5, duration: 0 });
        // длинный путь целиком не помещается — тогда показываем человека и начало дороги
        if (!map.getBounds().contains(me)) map.jumpTo({ center: me, zoom: 14.5 });
      } else if (!map.isMoving() && !map.getBounds().contains(me)) map.easeTo({ center: me, duration: 600 }); // ушёл за край экрана — карта догоняет
    };
    if (!navigator.geolocation) { tt.textContent = 'GPS недоступен на этом телефоне'; return; }
    var go = function () {
      window.Walk.load(cfg.file).then(function (g) { graph = g; }, function () {}).then(function () {
        if (current !== map || !N.on) return;
        if (freshMe()) draw(lastMe, lastAcc); // уже знаем, где человек, — рисуем сразу, не ждём нового сигнала GPS
        watchId = navigator.geolocation.watchPosition(function (pos) { draw([pos.coords.longitude, pos.coords.latitude], pos.coords.accuracy); }, function () { if (!seen) tt.textContent = 'Не вижу GPS. Включите геолокацию в настройках телефона.'; }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 });
      });
    };
    if (map.__ready) go(); else map.once('load', go);
  }
  function stopNav(map, el) {
    if (watchId != null && navigator.geolocation) { navigator.geolocation.clearWatch(watchId); watchId = null; }
    var N = map.__nav; if (!N) return;
    N.on = false; if (N.pin) N.pin.remove(); if (N.info) N.info.remove(); map.__nav = null;
    ['back-casing', 'back-line', 'back-gap'].forEach(function (id) { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', 'none'); });
    ['route-casing', 'route-line', 'route-ride'].forEach(function (id) { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', 'visible'); });
  }

  // Карточка места снизу карты: название, что это, сколько идти, кнопка «Маршрут пешком»
  function card(map, el, cfg, t) {
    var old = el.querySelector('.mcard'); if (old) old.remove();
    var box = document.createElement('div'); box.className = 'mcard';
    var d = freshMe() ? dist(lastMe, [t.lon, t.lat]) : null;
    box.innerHTML = '<button type="button" class="mx" aria-label="Закрыть">' + X + '</button>' +
      (t.kind ? '<small>' + esc(t.kind) + '</small>' : '') + '<b>' + esc(t.name) + '</b>' + (t.local ? '<div class="loc">' + esc(t.local) + '</div>' : '') +
      (d != null ? '<div class="loc">' + far(d) + ' от вас по прямой</div>' : '') +
      '<button type="button" class="mgo">' + (window.UI ? window.UI.icon('walk', 22, 2) : '') + 'Маршрут пешком</button>';
    el.appendChild(box);
    box.querySelector('.mx').onclick = function () { box.remove(); };
    box.querySelector('.mgo').onclick = function () {
      box.remove();
      nav(map, el, cfg, [t.lon, t.lat, t.name], t.ship ? (cfg.to || 'лайнера') : '«' + t.name + '»', true, !t.ship);
    };
  }

  // Карта на весь экран: своя кнопка; «Назад» на телефоне сворачивает карту, а не уходит со страницы
  var EXP = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#042E61" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  var COL = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#042E61" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
  function FullCtl() {}
  FullCtl.prototype.onAdd = function (map) {
    var d = document.createElement('div'); d.className = 'maplibregl-ctrl maplibregl-ctrl-group';
    var b = document.createElement('button'); b.type = 'button'; b.className = 'mfull'; b.title = 'На весь экран'; b.setAttribute('aria-label', 'Карта на весь экран'); b.innerHTML = EXP;
    b.onclick = function () { setFull(map, !document.body.classList.contains('map-full'), true); };
    d.appendChild(b); this._d = d; return d;
  };
  FullCtl.prototype.onRemove = function () { this._d.remove(); };
  function setFull(map, on, user) {
    if (on === document.body.classList.contains('map-full')) return;
    document.body.classList.toggle('map-full', on);
    var b = map.getContainer().querySelector('.mfull');
    if (b) { b.innerHTML = on ? COL : EXP; b.setAttribute('aria-label', on ? 'Свернуть карту' : 'Карта на весь экран'); }
    if (user) { if (on) history.pushState({ mapFull: 1 }, ''); else if (history.state && history.state.mapFull) history.back(); }
    setTimeout(function () { map.resize(); }, 30);
  }
  window.addEventListener('popstate', function () { if (current && document.body.classList.contains('map-full')) setFull(current, false, false); });
  window.addEventListener('hashchange', function () { document.body.classList.remove('map-full'); });

  // Скачать все карты в кэш (для офлайна)
  function downloadAll(onProgress) {
    var urls = fileUrls(), done = 0;
    return caches.open('musica-maps').then(function (c) {
      return urls.reduce(function (chain, u) {
        return chain.then(function () {
          return c.match(u).then(function (hit) {
            if (hit) return;
            return fetch(u, { cache: 'reload' }).then(function (r) { if (!r.ok) throw new Error(u); return c.put(u, r); });
          }).then(function () { done++; onProgress(done, urls.length); });
        });
      }, Promise.resolve());
    });
  }
  function fileUrls() { var n = window.APP_MAP_FILES; return n.map(function (x) { return 'maps/' + x + '.pmtiles'; }).concat(n.map(function (x) { return 'walk/' + x + '.json'; })); }
  function cachedCount() {
    return caches.open('musica-maps').then(function (c) { return Promise.all(fileUrls().map(function (u) { return c.match(u); })); }).then(function (a) { return a.filter(Boolean).length; }).catch(function () { return 0; });
  }
  window.MusicaMap = { show: show, downloadAll: downloadAll, cachedCount: cachedCount, total: function () { return fileUrls().length; }, dist: dist };
})();
