// «Карты», «Схема палуб» и наполнение страницы дня: места с фото, еда, дорога. Всё из данных гида и лайнера, без интернета.
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function I(n, s, w) { return window.UI ? window.UI.icon(n, s, w) : ''; }
  function D() { return window.APP_DATA; }
  function S() { return (window.APP_SHIPS || {})[D().ship]; }
  function cabinNo() { try { return (JSON.parse(localStorage.getItem('trip.my.' + (D().tripId || D().ship)) || '{}') || {}).cabin || ''; } catch (e) { return ''; } }

  // ===== крупные кнопки =====
  function tiles(list) {
    return '<div class="quick q' + list.length + '">' + list.map(function (t) { return '<a href="' + t[0] + '">' + I(t[1], 26, 1.8) + '<b>' + t[2] + '</b></a>'; }).join('') + '</div>';
  }
  function photoLink(href, img, title, sub) { return '<a class="ob-photo" href="' + href + '"><img src="' + esc(img) + '" alt="" loading="lazy"><span><b>' + title + '</b><small>' + sub + '</small></span></a>'; }

  // ===== вкладка «Карты» =====
  var MAPS = [['istanbul-hotel', 0, 'Стамбул: отель', '8 декабря', 'img/istanbul/s_blue.jpg'], ['istanbul', 0, 'Стамбул: центр и порт', '9 и 16 декабря', 'img/istanbul/s_bridge.jpg'], ['corfu', 0, 'Корфу', '11 декабря', 'img/corfu/band.jpg'], ['bari', 0, 'Бари', '12 декабря', 'img/bari/band.jpg'], ['athens', 0, 'Афины: центр', '14 декабря', 'img/athens/band.jpg'], ['athens', 1, 'Пирей: порт и метро', '14 декабря', 'img/athens/s_monastiraki.jpg'], ['izmir', 0, 'Измир', '15 декабря', 'img/izmir/band.jpg']];
  function maps(todayId) {
    var list = MAPS.filter(function (m) { return D().ports.some(function (p) { return p.id === m[0]; }) && (window.APP_MAPS[m[0]] || [])[m[1]]; });
    if (!list.length) list = D().ports.filter(function (p) { return window.APP_MAPS[p.id]; }).map(function (p) { return [p.id, 0, p.city, '', p.coverImg || 'img/' + p.id + '/band.jpg']; });
    return '<div class="top2"><div><h1>Карты</h1><div class="sub">Работают без интернета, после того как скачаны</div></div></div>' +
      '<div class="days maps">' + list.map(function (m) {
        return '<a class="' + (m[0] === todayId ? 'today' : '') + '" href="#/map/' + m[0] + '/' + m[1] + '"><img class="ph" src="' + m[4] + '" alt="" loading="lazy"><span class="tx"><span class="d">' + (m[0] === todayId ? '<span class="now">сегодня</span>' : '') + m[3] + '</span><b>' + m[2] + '</b></span></a>';
      }).join('') + '</div>';
  }
  function legend(cfg) {
    if (!cfg || !cfg.pois.length) return '';
    return '<div class="lbl">Что отмечено на карте</div><div class="says legend">' + cfg.pois.map(function (q, i) {
      return '<button type="button" class="say" data-fly="' + i + '"><i class="' + q[3] + '">' + esc(q[0].split(' ')[0]) + '</i><span><b>' + esc(q[0].replace(/^\S+\s/, '')) + '</b></span>' + I('pin', 18, 2) + '</button>';
    }).join('') + '</div>';
  }
  var flyCfg = null;
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-fly]'); if (!b || !flyCfg || !window.__map) return;
    var q = flyCfg.pois[+b.getAttribute('data-fly')];
    window.__map.jumpTo({ center: [q[1], q[2]], zoom: 16 });
    document.getElementById('map').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // ===== схема палуб =====
  var CAT = { eat: ['#C0743A', 'Поесть'], bar: ['#7A3E9D', 'Бар'], rest: ['#1479A8', 'Бассейн, спа'], fun: ['#1F7A4D', 'Развлечения'], help: ['#C0261A', 'Помощь'] };
  function zoneOf(x) { return x < 0.36 ? 'fore' : x > 0.66 ? 'aft' : 'mid'; }
  var ZONES = [['fore', 'Нос', 'носовые лифты'], ['mid', 'Середина', 'средние лифты'], ['aft', 'Корма', 'кормовые лифты']];
  function onDeck(s, n) { return s.places.filter(function (p) { return p.deck === n; }).sort(function (a, b) { return a.x - b.x; }); }
  function planTop(title, back) { return '<div class="top2"><a class="rb" href="' + back + '" aria-label="Назад">' + I('back', 22, 2) + '</a><div><div class="kick">' + esc(D().ship) + '</div><h1>' + title + '</h1></div></div>'; }
  function myCabin(s) { var v = cabinNo(); return v && window.Decks ? window.Decks.cabin(s, v) : null; }
  function overview(s) {
    var c = myCabin(s);
    return planTop('Схема палуб', '#/ship') + '<form id="cab-find" class="cab-find"><input inputmode="numeric" maxlength="5" placeholder="Найти каюту, например 9200" value="' + esc(cabinNo()) + '" aria-label="Номер каюты"><button type="submit">Найти</button></form><p class="intro" id="cab-out">Или нажмите на палубу. Сверху самые высокие, как кнопки в лифте.</p><div class="lift">' + s.decks.map(function (d) {
      var names = onDeck(s, d.n).map(function (p) { return p.title; });
      if (d.cabins) names.push('каюты ' + d.cabins[0] + '–' + d.cabins[1]);
      var mine = c && c.deck.n === d.n;
      return '<a href="#/plan/' + d.n + '"' + (mine ? ' class="mine"' : '') + '><i>' + d.n + '</i><span><b>' + (mine ? 'Ваша каюта ' + c.n : esc(d.name)) + '</b><small>' + esc(names.join(', ') || 'открытая палуба') + '</small></span>' + I('arrow', 16, 2) + '</a>';
    }).join('') + '</div><p class="note pad" style="margin-top:14px">' + esc(s.source) + '</p>';
  }
  function cabinRange(d, z) {
    if (!d.cabins) return '';
    if (d.allFore) return z === 'fore' ? 'каюты ' + d.cabins[0] + '–' + d.cabins[1] : '';
    if (!d.fore) return z === 'fore' ? 'каюты ' + d.cabins[0] + '–' + d.cabins[1] : '';
    var f = Math.max(d.fore[0], d.fore[1]), a = d.aft ? Math.min(d.aft[0], d.aft[1]) : null;
    if (z === 'fore') return 'каюты ' + d.cabins[0] + '–' + f;
    if (z === 'mid') return 'каюты ' + (f + 1) + '–' + (a ? a - 1 : d.cabins[1]);
    return a ? 'каюты ' + a + '–' + d.cabins[1] : '';
  }
  function deck(s, n) {
    var d = s.decks.filter(function (x) { return x.n === n; })[0]; if (!d) return overview(s);
    var i = s.decks.indexOf(d), up = s.decks[i - 1], down = s.decks[i + 1], c = myCabin(s), list = onDeck(s, n);
    var nav = '<div class="deck-nav">' + (down ? '<a href="#/plan/' + down.n + '">↓ Палуба ' + down.n + '</a>' : '<span></span>') + '<a href="#/plan">все палубы</a>' + (up ? '<a href="#/plan/' + up.n + '">↑ Палуба ' + up.n + '</a>' : '<span></span>') + '</div>';
    var hull = '<div class="hull"><div class="bow">нос ▲</div>' + ZONES.map(function (z) {
      var here = list.filter(function (p) { return zoneOf(p.x) === z[0]; }), r = cabinRange(d, z[0]), mine = c && c.deck.n === n && c.zone === z[0];
      return '<section><h3>' + z[1] + '<small>' + z[2] + '</small></h3>' + (mine ? '<div class="room mine"><b>Ваша каюта ' + c.n + '</b><small>' + c.side + '</small></div>' : '') +
        here.map(function (p) { return '<div class="room" style="--c:' + CAT[p.cat][0] + '">' + (p.photo ? '<img src="img/orchestra/' + p.photo + '.jpg" alt="" loading="lazy">' : '') + '<span><b>' + esc(p.title) + '</b><small>' + esc(p.kind || CAT[p.cat][1]) + '</small></span></div>'; }).join('') +
        (r ? '<div class="room cab">' + r + '</div>' : '') + (!here.length && !r && !mine ? '<div class="room none">—</div>' : '') + '</section>';
    }).join('') + '<div class="stern">корма</div></div>';
    return planTop('Палуба ' + n + ' · ' + esc(d.name), '#/plan') + nav + hull + nav + '<p class="note pad" style="margin-top:14px">Схема упрощённая. ' + esc(s.source) + '</p>';
  }
  // ===== официальная схема MSC: картинка палубы, увеличение, подсветка каюты =====
  function P() { return (window.APP_PLANS || {})[D().ship]; }
  function real(s, n, find) {
    var pl = P(), dp = pl && pl.decks[n], d = s.decks.filter(function (x) { return x.n === n; })[0];
    if (!dp || !d) return deck(s, n);
    var i = s.decks.indexOf(d), up = s.decks[i - 1], down = s.decks[i + 1];
    var mine = cabinNo(), want = find || (dp.cabins[mine] ? mine : ''), box = want && dp.cabins[want];
    var nav = '<div class="deck-nav">' + (down ? '<a href="#/plan/' + down.n + '">↓ Палуба ' + down.n + '</a>' : '<span></span>') + '<a href="#/plan">все палубы</a>' + (up ? '<a href="#/plan/' + up.n + '">↑ Палуба ' + up.n + '</a>' : '<span></span>') + '</div>';
    var here = onDeck(s, n);
    var mark = box ? '<span class="dp-mark" style="left:' + (box[0] * 100 - 1.5) + '%;top:' + (box[1] * 100 - 0.25) + '%;width:' + (box[2] * 100 + 3) + '%;height:' + (box[3] * 100 + 0.5) + '%"></span>' : '';
    return planTop('Палуба ' + n + ' · ' + esc(d.name), '#/plan') + nav +
      (box ? '<p class="intro dp-found">' + (want === mine ? 'Ваша каюта ' : 'Каюта ') + esc(want) + ' обведена оранжевым.</p>' : find ? '<p class="intro">Каюту ' + esc(find) + ' на схеме не нашла: смотрите номера по порядку.</p>' : '') +
      (here.length ? '<div class="dp-chips">' + here.map(function (p) { return '<button type="button" data-dp="' + p.x + '" style="--c:' + CAT[p.cat][0] + '">' + esc(p.title) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="dp-tools"><span>Нос сверху, корма внизу</span><button type="button" data-zoom="-1" aria-label="Мельче">−</button><button type="button" data-zoom="1" aria-label="Крупнее">+</button></div>' +
      '<div class="dp" id="dp"><div class="dp-in" style="aspect-ratio:' + dp.w + '/' + dp.h + '"><img src="' + dp.img + '" alt="Схема палубы ' + n + '">' + mark + '</div></div>' + nav +
      '<p class="note pad" style="margin-top:14px">Официальная схема MSC Cruises (2024), до реконструкции 2027 года. На борту ориентируйтесь на указатели у лифтов.</p>';
  }
  var ZOOM = [1, 1.6, 2.4, 3.4], zi = 0;
  function zoomTo(k) {
    var box = document.getElementById('dp'); if (!box) return;
    var inn = box.firstChild, rect = box.getBoundingClientRect(), cx = (box.scrollLeft + box.clientWidth / 2) / inn.offsetWidth, cy = (window.innerHeight / 2 - inn.getBoundingClientRect().top) / inn.offsetHeight;
    zi = Math.max(0, Math.min(ZOOM.length - 1, k)); inn.style.width = ZOOM[zi] * 100 + '%';
    box.scrollLeft = cx * inn.offsetWidth - box.clientWidth / 2;
    window.scrollTo(0, window.scrollY + inn.getBoundingClientRect().top + cy * inn.offsetHeight - window.innerHeight / 2);
    void rect;
  }
  function planAfter() {
    zi = 0;
    var m = document.querySelector('.dp-mark'); if (!m) return;
    zoomTo(1);
    setTimeout(function () { m.scrollIntoView({ block: 'center', inline: 'center' }); }, 50);
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var z = e.target.closest('[data-zoom]'); if (z) { zoomTo(zi + +z.getAttribute('data-zoom')); return; }
    var c = e.target.closest('[data-dp]'); if (!c) return;
    var inn = document.querySelector('.dp-in'); if (!inn) return;
    var y = inn.getBoundingClientRect().top + window.scrollY + (+c.getAttribute('data-dp')) * inn.offsetHeight - window.innerHeight / 2;
    window.scrollTo({ top: y, behavior: 'smooth' });
  });
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'cab-find') return; e.preventDefault();
    var v = e.target.querySelector('input').value.replace(/\D/g, ''), pl = P(), out = document.getElementById('cab-out');
    var dk = pl && v ? Object.keys(pl.decks).filter(function (n) { return pl.decks[n].cabins[v]; })[0] : null;
    if (dk) { location.hash = '#/plan/' + dk + '/' + v; return; }
    var s = S(), c = v && window.Decks ? window.Decks.cabin(s, v) : null;
    if (!c) { out.textContent = 'Каюты ' + v + ' на схеме MSC нет. Проверьте номер на круизной карте.'; return; }
    location.hash = '#/plan/' + c.deck.n + '/' + c.n;
  });
  function plan(n, find) { var s = S(); if (!s) return '<p class="note pad">Схемы этого лайнера пока нет.</p>'; return n ? real(s, +n, find) : overview(s); }

  // ===== страница дня: содержимое гида прямо на ней =====
  function sec(k) { return k === 'see' ? 'see' : k === 'secret' ? 'secret' : 'eat'; }
  function placeHref(g, p) { return '#/city/' + g.id + '/' + sec(p.kind) + '/' + p.id; }
  function h2(t, href, more) { return '<div class="sh2"><h2>' + esc(t) + '</h2>' + (href ? '<a href="' + href + '">' + more + '</a>' : '') + '</div>'; }
  function big(g, list) {
    return '<div class="bigs">' + list.map(function (p) { return '<a href="' + placeHref(g, p) + '"><img src="img/' + g.id + '/' + esc(p.photo) + '" alt="" loading="lazy"><span>' + (p.n ? '<i>' + p.n + '</i>' : '') + '<b>' + esc(p.title) + '</b><small>' + esc(p.local) + '</small></span>' + (window.Stories && window.Stories.has(g.id, p.id) ? '<em class="st-tag">✦ Есть история</em>' : '') + '</a>'; }).join('') + '</div>';
  }
  function strip(items) {
    return '<div class="shelf">' + items.map(function (x) { var tag = x.href ? 'a' : 'div'; return '<' + tag + (x.href ? ' href="' + x.href + '"' : '') + ' class="sc' + (x.img ? '' : ' np') + '">' + (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy">' : '<i></i>') + '<b>' + esc(x.title) + '</b><small>' + esc(x.sub || '') + '</small></' + tag + '>'; }).join('') + '</div>';
  }
  function guideBody(g, planBlock, evening) {
    var P = function (k) { return g.places.filter(function (p) { return p.kind === k; }); };
    var see = g.places.filter(function (p) { return p.kind !== 'secret'; }), more = P('secret'), s = g.signature, h = '';
    if (evening && g.evening) {
      h += h2(g.evening.title) + planBlock + h2('Куда пойти', '#/city/' + g.id + '/see', 'Весь гид') + big(g, see);
      return h;
    }
    if (g.lead) h += '<p class="story first">' + esc(g.lead) + '</p>';
    h += h2('Что посмотреть', '#/city/' + g.id + '/see', 'Списком') + big(g, see);
    if (planBlock) h += h2('План дня') + planBlock;
    if (g.dishes && g.dishes.length) h += h2('Что попробовать', '#/city/' + g.id + '/eat', 'Все') + strip(g.dishes.map(function (d) { return { img: 'img/' + g.id + '/' + d.photo, title: d.title, sub: d.local, href: '#/city/' + g.id + '/eat' }; }));
    if (s) {
      h += h2(s.title, '#/city/' + g.id + '/idea', 'Читать') + '<p class="story">' + esc(s.lead) + '</p>';
      if ((s.items || []).length) h += strip(s.items.map(function (c) { return { img: 'img/' + g.id + '/' + c.photo, title: c.title, sub: c.tag, href: '#/city/' + g.id + '/idea' }; }));
    }
    if (more.length) h += h2('Ещё рядом', '#/city/' + g.id + '/secret', 'Все') + strip(more.map(function (p) { return { img: p.photo ? 'img/' + g.id + '/' + p.photo : '', title: p.title, sub: p.local, href: placeHref(g, p) }; }));
    h += h2('Весь гид') + '<div class="quick q3 small">' + [['main', 'info', 'Дорога'], ['tips', 'alert', 'Важно'], ['phr', 'chat', 'Фразы']].concat(g.tickets ? [['money', 'ticket', 'Билеты']] : []).map(function (x) { return '<a href="#/city/' + g.id + '/' + x[0] + '">' + I(x[1], 22, 1.8) + '<b>' + x[2] + '</b></a>'; }).join('') + '</div>';
    return h;
  }
  // день в море: что есть на лайнере, с фото
  function seaBody() {
    var s = S(); if (!s) return '';
    var group = function (title, cats) {
      var l = s.places.filter(function (p) { return cats.indexOf(p.cat) > -1 && p.photo; });
      return h2(title, '#/decks', 'Все') + strip(l.map(function (p) { return { img: 'img/orchestra/' + p.photo + '.jpg', title: p.title, sub: 'палуба ' + p.deck + (p.kind ? ' · ' + p.kind : ''), href: '#/plan/' + p.deck }; }));
    };
    return group('Бассейны и отдых', ['rest']) + group('Развлечения', ['fun']) + group('Где поесть', ['eat']) + group('Бары', ['bar']);
  }

  window.Explore = { planAfter: planAfter, tiles: tiles, photoLink: photoLink, maps: maps, legend: function (cfg) { flyCfg = cfg; return legend(cfg); }, plan: plan, guideBody: guideBody, seaBody: seaBody };
})();
