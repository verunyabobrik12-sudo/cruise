// Экран «Где что на лайнере» (#/decks): места с фото по разделам и путь от каюты. Работает без интернета.
(function (root) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function I(n, s, w) { return root.UI ? root.UI.icon(n, s, w) : ''; }
  function data() { return (root.APP_SHIPS || {})[(root.APP_DATA || {}).ship]; }
  function key() { return 'trip.my.' + (root.APP_DATA.tripId || root.APP_DATA.ship); } // тот же ключ, что у «Моя каюта»
  function my() { try { return JSON.parse(localStorage.getItem(key()) || '{}') || {}; } catch (e) { return {}; } }

  var ZONE = { fore: 'в носовой части', mid: 'в середине', aft: 'на корме' };
  function zoneOf(x) { return x < 0.36 ? 'fore' : x > 0.66 ? 'aft' : 'mid'; }
  var LIFTS = { fore: 'носовые лифты', mid: 'средние лифты', aft: 'кормовые лифты' };

  function cabin(S, value) {
    var n = parseInt(String(value).replace(/\D/g, ''), 10); if (!n) return null;
    var d = S.decks.filter(function (x) { return x.cabins && n >= x.cabins[0] && n <= x.cabins[1]; })[0]; if (!d) return null;
    var p = n % 2 ? 0 : 1, zone = d.allFore ? 'fore' : d.fore && n <= d.fore[p] ? 'fore' : d.aft && n >= d.aft[p] ? 'aft' : 'mid';
    return { n: n, deck: d, zone: zone, x: { fore: 0.2, mid: 0.5, aft: 0.82 }[zone], side: p ? 'правый борт' : 'левый борт' };
  }
  // «от каюты: на 4 палубы выше, ближе к корме»
  function way(c, deck, x) {
    var dd = deck.n - c.deck.n, k = Math.abs(dd), w = k % 10 === 1 && k !== 11 ? 'палубу' : k % 10 >= 2 && k % 10 <= 4 && (k < 12 || k > 14) ? 'палубы' : 'палуб';
    var up = !dd ? 'на вашей палубе' : 'на ' + k + ' ' + w + (dd > 0 ? ' выше' : ' ниже');
    var z = zoneOf(x), along = z === c.zone ? 'в той же части лайнера' : x > c.x ? 'идти к корме' : 'идти к носу';
    return up + ', ' + along;
  }

  var CATS = [['eat', 'Поесть'], ['bar', 'Бары'], ['rest', 'Бассейны и спа'], ['fun', 'Развлечения'], ['help', 'Помощь']];
  var cat = 'eat';
  function deckOf(S, n) { return S.decks.filter(function (d) { return d.n === n; })[0]; }
  function card(S, p, c) {
    var where = 'Палуба ' + p.deck + ' · ' + ZONE[zoneOf(p.x)];
    var go = c ? '<span class="dk-go">От вашей каюты: ' + way(c, deckOf(S, p.deck), p.x) + '</span>' : '';
    var name = '<b>' + esc(p.title) + '</b>' + (p.kind ? '<small>' + esc(p.kind) + '</small>' : '');
    if (!p.photo) return '<article class="dk-card plain"><i class="dk-num"><em>палуба</em>' + p.deck + '</i><div>' + name + '<span class="dk-where">' + ZONE[zoneOf(p.x)] + '</span>' + go + '</div></article>';
    return '<article class="dk-card"><div class="dk-ph"><img src="img/orchestra/' + p.photo + '.jpg" alt="" loading="lazy"><div class="dk-name">' + name + '</div></div><div class="dk-foot"><span class="dk-where">' + where + '</span>' + go + '</div></article>';
  }
  function result(S, value) {
    var c = cabin(S, value);
    if (!value) return '<p class="dk-hint">Введите номер, и под каждым местом появится, куда идти.</p>';
    if (!c) return '<p class="dk-hint">Такого номера нет. Проверьте номер на круизной карте.</p>';
    return '<p class="dk-res"><b>Палуба ' + c.deck.n + ', ' + ZONE[c.zone] + '</b>, ' + c.side + '. Ближе всего ' + LIFTS[c.zone] + '.</p>';
  }
  function body(S, v) {
    var c = v ? cabin(S, v) : null;
    var list = S.places.filter(function (p) { return p.cat === cat; });
    list.sort(function (a, b) { return (!a.photo) - (!b.photo) || (c ? Math.abs(a.deck - c.deck.n) - Math.abs(b.deck - c.deck.n) : 0); });
    return result(S, v) + '<div class="dk-tabs" role="tablist">' + CATS.map(function (k) { return '<button type="button" role="tab" data-cat="' + k[0] + '" class="' + (k[0] === cat ? 'on' : '') + '">' + k[1] + '</button>'; }).join('') + '</div>' +
      list.map(function (p) { return card(S, p, c); }).join('');
  }
  function page(c) {
    if (c && CATS.some(function (k) { return k[0] === c; })) cat = c;
    var S = data(); if (!S) return '<p class="note pad">Схемы этого лайнера пока нет.</p>';
    var v = my().cabin || '';
    return '<div class="dk-hero"><img src="' + S.cover + '" alt=""><a class="rb" href="#/ship" aria-label="Назад">' + I('back', 22, 2) + '</a><div><span>' + esc(root.APP_DATA.ship) + '</span><h1>' + { eat: 'Рестораны', bar: 'Бары', rest: 'Бассейны и спа', fun: 'Развлечения', help: 'Помощь на борту' }[cat] + '</h1></div></div>' +
      '<label class="dk-in"><span>Моя каюта</span><input id="dk-cab" type="text" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="номер" value="' + esc(v) + '"></label>' +
      '<a class="cta" href="#/plan">' + I('ship', 24, 1.8) + '<span><b>Схема палуб</b><small>что на каждой палубе</small></span>' + I('arrow', 20, 2) + '</a><div id="dk-body">' + body(S, v) + '</div><p class="note pad" style="margin-top:14px">' + esc(S.source) + ' Номер каюты хранится только в этом телефоне.</p>';
  }

  if (root.document) {
    root.document.addEventListener('input', function (e) {
      if (e.target.id !== 'dk-cab') return;
      var v = e.target.value.trim(), m = my(); m.cabin = v; try { localStorage.setItem(key(), JSON.stringify(m)); } catch (x) {}
      root.document.getElementById('dk-body').innerHTML = body(data(), v);
    });
    root.document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-cat]'); if (!t) return;
      cat = t.getAttribute('data-cat'); var f = root.document.getElementById('dk-cab');
      root.document.getElementById('dk-body').innerHTML = body(data(), f.value.trim()); var hh = root.document.querySelector('.dk-hero h1'); if (hh) hh.textContent = t.textContent;
    });
  }
  var api = { page: page, cabin: cabin, way: way, has: function () { return !!data(); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Decks = api;
})(typeof window !== 'undefined' ? window : {});
