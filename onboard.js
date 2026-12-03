// Экраны «На лайнере» (#/ship) и «Перед выездом» (#/prep). Контент — из lines/<линия>.js, общий для всех лайнеров линии.
// «Моя каюта» и галочки чек-листа хранятся только в этом телефоне (localStorage), на сервер не уходят.
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function I(n, s, w) { return window.UI ? window.UI.icon(n, s, w) : ''; }
  function D() { return window.APP_DATA; }
  function line() { return (window.APP_LINES || {})[D().line || 'msc']; }
  function key(k) { return 'trip.' + k + '.' + (D().tripId || D().ship); }
  function load(k) { try { return JSON.parse(localStorage.getItem(key(k)) || '{}') || {}; } catch (e) { return {}; } }
  function save(k, v) { try { localStorage.setItem(key(k), JSON.stringify(v)); } catch (e) {} }

  var MY = [['cabin', 'Каюта', 'например, 9200', 'text'], ['booking', 'Номер брони', 'из билета MSC', 'text'], ['muster', 'Место сбора', 'на инструктаже', 'text'], ['dinner', 'Ужин', 'смена, время, стол', 'text']];

  function pattern(p) { return '<span class="sig-p" aria-hidden="true">' + p.split('').map(function (c) { return '<i class="' + (c === 'l' ? 'l' : 's') + '"></i>'; }).join('') + '</span>'; }
  function rows(list) { return '<div class="card ob-rows">' + list.map(function (r) { return '<div class="ob-r"><b>' + esc(r[0]) + '</b><span>' + esc(r[1]) + '</span></div>'; }).join('') + '</div>'; }

  function myCard() {
    var my = load('my');
    return '<section class="ob-my" id="ob-my"><div class="ob-h"><h2>Моя каюта</h2><span>хранится только в этом телефоне</span></div>' +
      MY.map(function (f) {
        return '<label class="ob-f"><span>' + f[1] + '</span><input type="' + f[3] + '" data-my="' + f[0] + '" value="' + esc(my[f[0]] || '') + '" placeholder="' + esc(f[2]) + '" autocomplete="off"></label>';
      }).join('') + '</section>';
  }

  function ship() {
    var L = line(); if (!L) return '<p class="note pad">Нет данных о круизной линии.</p>';
    var jumps = [['my', 'Моя каюта'], ['sig', 'Тревога'], ['emb', 'Первый день'], ['money', 'Оплата'], ['rules', 'Правила'], ['app', 'Приложение']];
    var h = '<div class="top2"><div><div class="kick">' + esc(D().ship) + '</div><h1>Лайнер</h1></div></div>' +
      '';
    if (window.Decks && window.Decks.has()) h += window.Explore.photoLink('#/plan', 'img/orchestra/ship-sea.jpg', 'Схема палуб', 'что на каждой палубе и где ваша каюта') + window.Explore.photoLink('#/decks', 'img/orchestra/borghese.jpg', 'Рестораны, бары, бассейны', 'фото и путь от каюты');
    h += '<div class="quick q3 small">' + jumps.map(function (j) { return '<a href="#/ship" data-jump="ob-' + j[0] + '"><b>' + esc(j[1]) + '</b></a>'; }).join('') + '</div>';
    h += myCard();

    h += '<h2 class="ob-t" id="ob-sig">Сигналы тревоги</h2><p class="ob-lead">Объявления на борту идут не на русском. Запомните гудки.</p>';
    h += L.signals.map(function (s) {
      return '<section class="sig' + (s.act ? ' act' : '') + '"><div class="sig-top">' + pattern(s.pattern) + '<div><b>' + esc(s.title) + '</b><small>' + esc(s.sub) + '</small></div></div>' +
        (s.act ? '<ol>' + s.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' : '<p class="sig-calm">' + esc(s.steps[0]) + '</p>' + s.steps.slice(1).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('')) +
        (s.note ? '<p class="sig-n">' + esc(s.note) + '</p>' : '') + '</section>';
    }).join('');
    h += '<div class="g-tip" style="margin:10px 14px 0">' + I('info', 22, 1.8) + '<span>' + esc(L.muster) + '</span></div>';

    h += '<h2 class="ob-t" id="ob-emb">Первый день на борту</h2><ol class="steps2 ob-steps">' + L.embark.map(function (x, i) {
      return '<li><span class="n">' + (i + 1) + '</span><span><b>' + esc(x[0]) + '.</b> ' + esc(x[1]) + '</span></li>'; }).join('') + '</ol>';
    h += '<h2 class="ob-t" id="ob-money">Круизная карта и оплата</h2>' + rows(L.money);
    h += '<h2 class="ob-t" id="ob-rules">Правила, о которых часто не знают</h2>' + rows(L.rules);
    h += '<h2 class="ob-t" id="ob-app">Приложение ' + esc(L.app.name) + '</h2><section class="box" style="margin-top:0">' + L.app.lines.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + '</section>';
    h += '<a class="cta" href="#/prep">' + I('check', 24, 2) + '<span><b>Перед выездом</b><small>что взять и что сделать дома</small></span>' + I('arrow', 20, 2) + '</a>';
    h += '<p class="note pad" style="margin-top:18px">' + esc(L.source) + '</p>';
    return h;
  }

  function prepCount(L, st) {
    var all = 0, done = 0;
    L.checklist.forEach(function (g) { if (g.no) return; g.items.forEach(function (it) { all++; if (st[it[0]]) done++; }); });
    return { all: all, done: done };
  }
  function progress(L) {
    var c = prepCount(L, load('prep'));
    return '<div class="ob-prog" id="ob-prog"><div><b>' + (c.done === c.all ? 'Всё готово' : 'Готово ' + c.done + ' из ' + c.all) + '</b></div><span class="ob-bar"><span style="width:' + Math.round(c.done / c.all * 100) + '%"></span></span></div>';
  }
  function prep() {
    var L = line(); if (!L) return '';
    var st = load('prep');
    var h = '<div class="top2"><a class="rb" href="#/" aria-label="Назад">' + I('back', 22, 2) + '</a><div><div class="kick">' + esc(D().ship) + '</div><h1>Перед выездом</h1></div></div>' + progress(L);
    L.checklist.forEach(function (g) {
      h += '<h2 class="ob-t">' + esc(g.title) + '</h2>' + (g.note ? '<p class="ob-lead">' + esc(g.note) + '</p>' : '');
      if (g.no) { h += '<ul class="ob-no">' + g.items.map(function (it) { return '<li><span aria-hidden="true">✕</span>' + esc(it[1]) + '</li>'; }).join('') + '</ul>'; return; }
      h += '<div class="ob-ch">' + g.items.map(function (it) {
        return '<label><input type="checkbox" data-prep="' + it[0] + '"' + (st[it[0]] ? ' checked' : '') + '><span class="bx">' + I('check', 18, 3) + '</span><span>' + esc(it[1]) + '</span></label>';
      }).join('') + '</div>';
    });
    h += '<a class="cta" href="#/ship">' + I('ship', 24, 1.8) + '<span><b>Лайнер</b><small>сигналы тревоги, первый день, правила</small></span>' + I('arrow', 20, 2) + '</a>';
    h += '<p class="note pad" style="margin-top:18px">Отметки хранятся только в этом телефоне. ' + esc(L.source) + '</p>';
    return h;
  }

  document.addEventListener('input', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-my');
    if (f) { var my = load('my'); my[f] = e.target.value.trim(); save('my', my); }
  });
  document.addEventListener('change', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-prep');
    if (!f) return;
    var st = load('prep'); if (e.target.checked) st[f] = 1; else delete st[f]; save('prep', st);
    var p = document.getElementById('ob-prog'); if (p) p.outerHTML = progress(line());
  });
  document.addEventListener('click', function (e) {
    var j = e.target.closest && e.target.closest('[data-jump]');
    if (!j) return;
    e.preventDefault();
    var t = document.getElementById(j.getAttribute('data-jump')); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Короткие карточки для других экранов
  function prepStatus() {
    var L = line(); if (!L) return null;
    var st = load('prep'), c = prepCount(L, st);
    c.print = L.checklist.some(function (g) { return g.must && g.items.some(function (it) { return !st[it[0]]; }); });
    return c;
  }
  function embarkBox() {
    var L = line(); if (!L) return '';
    return '<section class="box"><h2>Первый день на борту</h2>' + L.embark.slice(0, 4).map(function (x) { return '<p><b>' + esc(x[0]) + ':</b> ' + esc(x[1]).replace(/^./, function (c) { return c.toLowerCase(); }) + '</p>'; }).join('') + '</section>';
  }
  window.Onboard = { ship: ship, prep: prep, prepStatus: prepStatus, embarkBox: embarkBox, line: line };
})();
