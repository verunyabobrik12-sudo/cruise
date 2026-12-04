// Гид города: собирается из data/<id>.json (единая модель данных).
// С 01.12.2026 (дизайн А2) обзор города — это страница дня (#/port/<id>, app.js): фото, время, вкладки разделов, план.
// Раздел открывается отдельно: #/city/<id>/<раздел>[/<место>], вкладки-таблетки переключают разделы.
(function () {
  'use strict';
  var cache = {};
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function I(n, s, w) { return window.UI ? window.UI.icon(n, s, w) : ''; }
  function load(id) {
    if (cache[id]) return Promise.resolve(cache[id]);
    return fetch('data/' + id + '.json').then(function (r) { if (!r.ok) throw new Error('нет гида'); return r.json(); }).then(function (g) { cache[id] = g; return g; });
  }
  function img(g, name, cls) { return '<img class="' + (cls || '') + '" loading="lazy" alt="" src="img/' + g.id + '/' + esc(name) + '">'; }
  function mapsLink(q) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q); }
  function rows(list, fn) { return '<div class="card">' + list.map(fn).join('') + '</div>'; }
  function kv(list, fn) { return rows(list, fn).replace('class="card"', 'class="card kv"'); }
  function steps(list) { return '<div class="card"><ul class="steps">' + list.map(function (s) { return '<li><b>' + esc(s.h) + '.</b> ' + esc(s.x) + '</li>'; }).join('') + '</ul></div>'; }
  function plural(n, one, few, many) { var m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many; }
  function noNum(t) { return String(t).replace(/^\d+\.\s*/, ''); }

  // Карточка места: большое фото, текст сразу виден
  function placeCard(g, p) {
    var meta = [p.time, p.walk, p.price].filter(Boolean).map(esc).join(' · ');
    return '<article class="pc" id="pl-' + p.id + '">' + (p.photo ? '<div class="pc-ph">' + img(g, p.photo) + (p.n ? '<i>' + p.n + '</i>' : '') + '</div>' : '') +
      '<div class="pc-in"><b>' + esc(p.title) + '</b><small>' + esc(p.local) + '</small>' + (meta ? '<div class="meta">' + meta + '</div>' : '') + '<p>' + esc(p.text) + '</p>' +
      (window.Stories && window.Stories.has(g.id, p.id) ? '<a class="st-btn" href="#/place/' + g.id + '/' + p.id + '"><i>✦</i><span><b>Истории и легенды</b><small>Легенды и факты о месте</small></span></a>' : '') + '<div class="acts">' + (p.lat ? '<a class="mini" href="#/map/' + (g.id === 'istanbul' ? 'istanbul' : g.id) + '/0/to/' + p.id + '">Дорога пешком</a><a class="mini" href="#/map/' + g.id + '">На карте</a>' : '') + '</div></div></article>';
  }
  // Фото для шапки раздела
  function secPhoto(g, id) {
    var P = function (k) { return g.places.filter(function (p) { return p.kind === k && p.photo; })[0]; };
    var pick = { see: P('see'), eat: (g.dishes || [])[0] || P('eat'), secret: P('secret'), idea: ((g.signature || {}).items || [])[0] || P('see'), phr: P('eat') || P('see'), tips: P('see'), money: P('see') }[id];
    return (pick && pick.photo) || g.cover;
  }
  function sections(g) {
    var P = function (k) { return g.places.filter(function (p) { return p.kind === k; }); };
    var cards = function (k) { return P(k).map(function (p) { return placeCard(g, p); }).join(''); };
    return [
      { id: 'main', icon: 'info', title: 'Главное', short: 'Главное', body: function () {
        return (g.lead ? '<p class="lead">' + esc(g.lead) + '</p>' : '') + kv(g.facts, function (f) { return '<div class="row"><span>' + esc(f[0]) + '</span><b>' + esc(f[1]) + '</b></div>'; }) +
          '<h2>' + esc(g.getting_there_title || 'Дорога') + '</h2>' + tipCards(g.getting_there) +
          (g.trivia && g.trivia.length ? '<h2>Интересно</h2>' + steps(g.trivia) : '');
      } },
      g.signature && { id: 'idea', icon: 'star', title: g.signature.section || 'Фишка', short: g.signature.section || 'Фишка', body: function () {
        var S = g.signature;
        var sp = g.places.filter(function (p) { return p.photo && p.title.indexOf(S.section) > -1; })[0] || g.places.filter(function (p) { return p.kind === 'see' && p.photo; })[0];
        return '<p class="lead">' + esc(S.lead) + '</p>' + (!(S.items || []).length && sp ? '<div class="pc-ph wide">' + img(g, sp.photo) + '</div>' : '') +
          (S.items || []).map(function (c) { return '<div class="g-idea">' + img(g, c.photo) + '<div><span class="g-dur">' + esc(c.tag) + '</span><b>' + esc(c.title) + '</b><small>' + esc(c.local) + '</small><p>' + esc(c.text) + '</p></div></div>'; }).join('') +
          ((S.rows || []).length ? '<div class="g-tbl">' + rows(S.rows, function (r) { return '<div class="row"><span><b>' + esc(r[0]) + '</b>' + (r[2] ? '<br><small>' + esc(r[2]) + '</small>' : '') + '</span><b>' + esc(r[1]) + '</b></div>'; }) + '</div>' : '') +
          (S.note ? note(S.note) : '');
      } },
      { id: 'day', icon: 'clock', title: 'День по часам', body: function () {
        return '<div class="card"><ul class="tl">' + g.plan.map(function (s) {
          var t = '<b>' + esc(s.t) + '</b><span>' + esc(s.title) + '<small>' + esc(s.note) + '</small></span>';
          var pl = s.place && g.places.filter(function (p) { return p.id === s.place; })[0];
          var sec = pl ? (pl.kind === 'see' ? 'see' : pl.kind === 'secret' ? 'secret' : 'eat') : '';
          return '<li class="' + s.kind + '">' + (pl ? '<a href="#/city/' + g.id + '/' + sec + '/' + pl.id + '">' + t + '</a>' : t) + '</li>';
        }).join('') + '</ul></div>';
      } },
      { id: 'see', icon: 'see', title: 'Что посмотреть', short: 'Места', body: function () { return cards('see'); } },
      { id: 'eat', icon: 'eat', title: 'Еда', short: 'Еда', body: function () {
        return '<div class="dishes">' + g.dishes.map(function (d) { return '<div class="dish">' + img(g, d.photo) + '<b>' + esc(d.title) + '</b><i>' + esc(d.local) + '</i><p>' + esc(d.text) + '</p></div>'; }).join('') + '</div>' +
          (g.eat_note ? note(g.eat_note) : '') + '<h2>Где поесть</h2>' + cards('eat') + cards('food');
      } },
      { id: 'secret', icon: 'secret', title: g.extra_title || 'Секреты', short: g.extra_title || 'Секреты', body: function () { return '<p class="lead">' + esc(g.extra_lead || 'Места без толпы.') + '</p>' + cards('secret'); } },
      g.tickets && { id: 'money', icon: 'ticket', title: 'Билеты', short: 'Билеты', body: function () {
        return (g.sunday ? '<h2>Воскресенье меняет день</h2>' + rows(g.sunday, function (s) { return '<div class="row"><span><span class="tag s">' + esc(s.tag) + '</span> <b>' + esc(s.h) + '</b><br><small>' + esc(s.x) + '</small></span></div>'; }) : '') +
          '<h2>Билеты и цены</h2>' + rows(g.tickets, function (r) { return '<div class="row"><span><b>' + esc(r[0]) + '</b><br><small>' + esc(r[2]) + '</small></span><b>' + esc(r[1]) + '</b></div>'; });
      } },
      { id: 'tips', icon: 'alert', title: 'Важно', short: 'Важно', body: function () { return tipCards(g.tips); } },
      { id: 'phr', icon: 'chat', title: 'Фразы', short: 'Фразы', body: function () {
        return kv(g.phrases, function (r) { return '<div class="row"><span>' + esc(r[0]) + '</span><span><b>' + esc(r[1]) + '</b><br><small>' + esc(r[2]) + '</small></span></div>'; });
      } }
    ].filter(Boolean);
  }
  var TIP_ICO = [[/деньг|налич|карт|евро|лир/i, 'ticket'], [/время|час|выход|вернит|рано|позже/i, 'clock'], [/такси|метро|трамва|автобус|порт|дорог|пешком/i, 'walk'], [/одежд|храм|плеч|колен/i, 'see'], [/сумк|карман|вещ/i, 'alert'], [/погод|зонт|дожд|ветр|куртк/i, 'info']];
  function tipCards(list) {
    return '<div class="tipc">' + list.map(function (t) { var ic = (TIP_ICO.filter(function (x) { return x[0].test(t.h + ' ' + t.x); })[0] || [0, 'info'])[1]; return '<div>' + I(ic, 24, 1.8) + '<span><b>' + esc(t.h) + '</b>' + esc(t.x) + '</span></div>'; }).join('') + '</div>';
  }
  function note(n) { return '<div class="g-tip">' + I('alert', 20, 1.8) + '<div><b>' + esc(n.h) + '</b><span>' + esc(n.x) + '</span></div></div>'; }

  function pillsHtml(g, cur) {
    return '<nav class="pills" aria-label="Разделы гида">' + sections(g).filter(function (s) { return ['day', 'see', 'eat', 'secret'].indexOf(s.id) < 0; }).map(function (s) {
      var on = s.id === cur;
      return '<a' + (on ? ' class="on" aria-current="page"' : '') + ' href="#/city/' + g.id + '/' + s.id + '">' + esc(s.short || s.title) + '</a>';
    }).join('') + '</nav>';
  }

  function render(g, ports, sec) {
    var S = sections(g), cur = S.filter(function (s) { return s.id === sec; })[0] || S[0];
    var day = (ports || []).filter(function (p) { return p.id === g.id || (g.id === 'istanbul' && p.id === 'istanbul-hotel'); })[0];
    return '<div class="hero sec">' + img(g, secPhoto(g, cur.id)) + '<div class="hero-top"><a class="rb" href="#/port/' + (day ? day.id : g.id) + '" aria-label="Назад к дню">' + I('back', 22, 2) + '</a></div><div class="hero-txt"><div class="d">' + esc(g.city) + '</div><h1>' + esc(cur.title) + '</h1></div></div>' +
      pillsHtml(g, cur.id) + '<div class="gsec">' + cur.body() + '</div>';
  }

  window.MusicaGuide = {
    has: function (id) { return (window.APP_GUIDES || []).indexOf(id) > -1; },
    html: function (id, ports, sec) { return load(id).then(function (g) { return render(g, ports, sec); }).catch(function () { return '<div class="top2"><a class="rb" href="#/port/' + esc(id) + '" aria-label="Назад">' + I('back', 22, 2) + '</a><div><h1>Гид не загружен</h1></div></div><p class="pad">Подключитесь к интернету один раз, и гид сохранится в телефоне.</p>'; }); },
    data: load,
    pills: function (id) { return load(id).then(function (g) { return pillsHtml(g, null); }).catch(function () { return ''; }); },
  };
  window.APP_GUIDES = ['barcelona', 'tarragona', 'marseille', 'genoa', 'rome', 'palermo', 'ibiza', 'valencia', 'istanbul', 'corfu', 'bari', 'athens', 'izmir'];
})();
