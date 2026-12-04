// Экран «Отель» (#/hotel/<id дня>): фото, правила, телефоны внутри отеля, цены, что рядом, как доехать. Данные — p.hotel в файле поездки, без сети.
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function I(n, s, w) { return window.UI ? window.UI.icon(n, s, w) : ''; }
  function D() { return window.APP_DATA; }
  function tel(p) { return String(p).replace(/[^\d+]/g, ''); }
  function nice(p) { var d = tel(p); return /^\+90\d{10}$/.test(d) ? '+90 ' + d.slice(3, 6) + ' ' + d.slice(6, 9) + ' ' + d.slice(9, 11) + ' ' + d.slice(11) : p; }
  function sh2(t) { return '<div class="sh2"><h2>' + esc(t) + '</h2></div>'; }
  // Лиры → примерно евро: до 10 € — с шагом 0,5, дороже — целыми
  function eur(tl, rate) {
    if (!rate) return '';
    var one = function (x) { var e = x / rate; e = e < 10 ? Math.max(0.5, Math.round(e * 2) / 2) : Math.round(e); return String(e).replace('.', ','); };
    var a = String(tl).split(/[–-]/).map(function (x) { return one(+x.replace(/\s/g, '')); });
    return '≈ ' + (a[0] === a[1] || a.length < 2 ? a[0] : a[0] + '–' + a[1]) + ' €';
  }
  function priceRow(r, rate) { return '<div class="row ht-price"><span>' + esc(r[0]) + '</span><b>' + eur(r[1], rate) + '<small>' + esc(r[1]) + ' ₺</small></b></div>'; }

  // День, к которому привязан отель: свой id или ближайший предыдущий день с отелем (день посадки — утро в том же отеле)
  function hotelDay(id) {
    var ps = D().ports || [], i;
    for (i = 0; i < ps.length; i++) if (ps[i].id === id && ps[i].hotel) return ps[i];
    for (i = 1; i < ps.length; i++) if (ps[i].id === id && ps[i - 1].hotel) return ps[i - 1];
    return null;
  }
  function has(id) { return !!hotelDay(id); }
  function href(id) { var p = hotelDay(id); return p ? '#/hotel/' + p.id : ''; }

  function page(id) {
    var p = hotelDay(id); if (!p) return '';
    var o = p.hotel, h = '';
    h += '<div class="top2"><a class="rb" href="' + esc(o.back || '#/days') + '" aria-label="Назад">' + I('back', 22, 2) + '</a><div><div class="kick">' + esc(o.when || '') + '</div><h1>Отель ' + esc(o.name) + '</h1></div></div>';
    h += '<figure class="ht-cover"><img src="' + esc(o.cover) + '" alt="Отель ' + esc(o.name) + ' с улицы"><figcaption>' + esc(o.coverNote || '') + '</figcaption></figure>';
    h += '<div class="ht-acts"><a class="btn call" href="tel:' + tel(o.phone) + '">' + I('phone', 20, 2) + 'Позвонить в отель</a>' +
      (o.map ? '<a class="btn" href="' + esc(o.map) + '">' + I('map', 20, 2) + 'Карта</a>' : '') + '</div>';
    h += '<p class="ht-addr">' + esc(o.address) + '<br><a href="tel:' + tel(o.phone) + '">' + esc(nice(o.phone)) + '</a></p>';

    h += sh2('Главное') + '<div class="pad"><div class="card kv">' + o.main.map(function (r) { return '<div class="row"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('') + '</div></div>';

    if (o.photos && o.photos.length) h += sh2('Внутри') + '<div class="shelf ht-shelf">' + o.photos.map(function (x) { return '<div class="sc"><img src="' + esc(x[0]) + '" alt="" loading="lazy"><b>' + esc(x[1]) + '</b><small>' + esc(x[2] || '') + '</small></div>'; }).join('') + '</div>';

    if (o.dial && o.dial.length) h += sh2('Телефон в номере') + '<div class="pad"><div class="card">' + o.dial.map(function (r) { return '<div class="row ht-dial"><i>' + esc(r[0]) + '</i><span><b>' + esc(r[1]) + '</b><small>' + esc(r[2]) + '</small></span></div>'; }).join('') + '</div></div>';

    var rate = o.eur && o.eur.rate;
    if (o.prices) h += sh2(o.prices.title) + '<div class="pad"><div class="card">' + o.prices.rows.concat(o.cafe || []).map(function (r) { return priceRow(r, rate); }).join('') + '</div><p class="note">' + esc(o.prices.note) + (o.eur ? ' ' + esc(o.eur.note) : '') + '</p></div>';

    if (o.near && o.near.length) h += sh2('Рядом с отелем') +
      (o.nearMap ? '<a class="ht-map" href="' + esc(o.map || '#') + '"><img src="' + esc(o.nearMap) + '" alt="Схема: отель, магазины, аптека, метро и трамвай рядом" loading="lazy"><span>' + I('map', 18, 2) + 'Открыть карту — работает без интернета</span></a>' : '') +
      '<div class="pad"><div class="card">' + o.near.map(function (r) { return '<div class="row ht-near">' + (r[3] ? '<i class="ht-l">' + esc(r[3]) + '</i>' : '') + I(r[2] || 'pin', 22, 1.8) + '<span><b>' + esc(r[0]) + '</b><small>' + esc(r[1]) + '</small></span></div>'; }).join('') + '</div>' +
      '<p class="note">Буквы — как на схеме. Минуты — пешком по улицам. Часы работы магазинов и аптек проверяйте на месте.</p></div>';

    if (o.transit && o.transit.length) h += sh2('Как ездить') + o.transit.map(function (r) { return '<section class="box"><h2>' + esc(r[0]) + '</h2><p>' + esc(r[1]) + '</p></section>'; }).join('');
    return h;
  }

  window.Hotel = { page: page, has: has, href: href };
})();
