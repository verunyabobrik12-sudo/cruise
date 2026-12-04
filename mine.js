// «Мой план» и «Мои расходы»: то, что в MSC for Me живёт на серверах MSC, здесь — только в этом телефоне (localStorage), без сети.
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function D() { return window.APP_DATA; }
  function key(k) { return 'trip.' + k + '.' + (D().tripId || D().ship); }
  function load(k, d) { try { return JSON.parse(localStorage.getItem(key(k)) || 'null') || d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(key(k), JSON.stringify(v)); } catch (e) {} }
  function rerender() { var y = window.scrollY; window.dispatchEvent(new HashChangeEvent('hashchange')); setTimeout(function () { window.scrollTo(0, y); }, 0); }
  function top(t) { return window.Help.top(t, '#/ship', D().ship); }
  function num(x) { return (Math.round(x * 100) / 100).toFixed(2).replace('.', ',').replace(',00', ''); }

  // ===== Мой план на день =====
  var PRESETS = ['Ужин', 'Шоу в театре', 'Спа', 'Встреча группы', 'Экскурсия', 'Будильник: сход на берег'];
  function dinner() { var m = load('my', {}); return m.dinner || ''; }
  function items(date) { return (load('plan', {})[date] || []).slice().sort(function (a, b) { return a.t < b.t ? -1 : a.t > b.t ? 1 : 0; }); }
  function planBlock(p, full) {
    var list = items(p.date), din = dinner();
    var rows = (din ? '<li class="mp-fix"><b>Ужин</b><span>' + esc(din) + '</span><small>Из «Моя каюта»</small></li>' : '') +
      list.map(function (x) { return '<li><b>' + esc(x.t || '—') + '</b><span>' + esc(x.txt) + '</span><button type="button" data-mp-del="' + p.date + '|' + x.id + '" aria-label="Удалить">×</button></li>'; }).join('');
    return '<section class="mp" data-mp-date="' + p.date + '">' +
      '<div class="mp-h"><h2>' + (full ? esc(p.label) : 'Мой план на день') + '</h2>' + (full ? '' : '<a href="#/mine">Все дни</a>') + '</div>' + '<a class="mp-dict" href="#/daily">Программа MSC на английском? Словарь →</a>' +
      (rows ? '<ul class="mp-list">' + rows + '</ul>' : '<p class="mp-empty">Запишите время шоу, ужина или встречи с группой — оно появится здесь.</p>') +
      (full ? '' : '<details class="mp-more"><summary>+ Добавить в план</summary>') + '<form class="mp-add" data-mp-add="' + p.date + '">' + (full ? '<div class="mp-lbl">Добавить в план</div>' : '') +
      '<div class="mp-pre"><span>Выберите или напишите своё:</span>' + PRESETS.map(function (t) { return '<button type="button" data-mp-pre="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div>' +
      '<div class="mp-row"><label><span>Во сколько</span><input type="time"></label><label><span>Что</span><input type="text" maxlength="60" placeholder="Например: шоу в театре"></label></div>' +
      '<button type="submit" class="mp-go">Добавить</button></form>' + (full ? '' : '</details>') + '</section>';
  }
  function minePage() {
    var dn = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'], mn = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
    return top('Мой план') +
      '<p class="intro">Ваши дела по дням. Хранится только в этом телефоне, работает без интернета. Точное время шоу и событий — в программе дня MSC.</p>' +
      D().ports.map(function (p) {
        var d = new Date(p.date + 'T12:00:00Z');
        return planBlock({ date: p.date, label: d.getUTCDate() + ' ' + mn[d.getUTCMonth()] + ', ' + dn[d.getUTCDay()] + ' · ' + p.city }, true);
      }).join('');
  }
  function addItem(date, t, txt) {
    txt = (txt || '').trim(); if (!txt) return;
    var all = load('plan', {}); (all[date] = all[date] || []).push({ id: Date.now().toString(36), t: t || '', txt: txt }); save('plan', all); rerender();
  }

  // ===== Мои расходы =====
  var CATS = ['Напитки', 'Ресторан', 'Wi-Fi', 'Спа', 'Фото', 'Экскурсия', 'Магазин', 'Другое'];
  function spendPage() {
    var list = load('spend', []), total = list.reduce(function (s, x) { return s + (+x.sum || 0); }, 0);
    var by = {}; list.forEach(function (x) { by[x.cat] = (by[x.cat] || 0) + (+x.sum || 0); });
    return top('Мои расходы') +
      '<p class="intro">Записывайте покупки по круизной карте. В последний вечер сверьте сумму со счётом каюты в MSC for Me или на ресепшене: ошибку проще исправить до схода.</p>' +
      '<div class="sp-total"><span>Всего записано</span><b>' + num(total) + '</b>' + (list.length ? '<small>' + Object.keys(by).map(function (k) { return esc(k) + ' ' + num(by[k]); }).join(' · ') + '</small>' : '') + '</div>' +
      '<form class="sp-add" id="sp-add"><input type="text" inputmode="decimal" placeholder="Сумма" aria-label="Сумма" required><input type="text" maxlength="40" placeholder="Что, например: кофе" aria-label="Что"><div class="sp-cats">' +
      CATS.map(function (c, i) { return '<label><input type="radio" name="cat" value="' + c + '"' + (i ? '' : ' checked') + '><span>' + c + '</span></label>'; }).join('') + '</div><button type="submit" class="btn">Записать</button></form>' +
      (list.length ? '<ul class="sp-list">' + list.slice().reverse().map(function (x) { return '<li><span><b>' + esc(x.what || x.cat) + '</b><small>' + esc(x.cat) + ' · ' + esc(x.d) + '</small></span><em>' + num(+x.sum) + '</em><button type="button" data-sp-del="' + x.id + '" aria-label="Удалить">×</button></li>'; }).join('') + '</ul>' : '') +
      '<p class="note pad">Хранится только в этом телефоне.</p>';
  }

  document.addEventListener('submit', function (e) {
    var f = e.target, d = f.getAttribute && f.getAttribute('data-mp-add');
    if (d) { e.preventDefault(); var ins = f.querySelectorAll('input'); addItem(d, ins[0].value, ins[1].value); return; }
    if (f.id === 'sp-add') {
      e.preventDefault();
      var v = f.querySelectorAll('input[type=text]'), sum = parseFloat(v[0].value.replace(',', '.').replace(/[^\d.]/g, ''));
      if (!(sum > 0)) { v[0].focus(); return; }
      var now = new Date(), list = load('spend', []);
      list.push({ id: now.getTime().toString(36), sum: sum, what: v[1].value.trim(), cat: (f.querySelector('input[name=cat]:checked') || {}).value || 'Другое', d: now.getDate() + '.' + String(now.getMonth() + 1).padStart(2, '0') });
      save('spend', list); rerender();
    }
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var pre = e.target.closest('[data-mp-pre]');
    if (pre) { var sec = pre.closest('.mp'), inp = sec.querySelectorAll('.mp-add input'); inp[1].value = pre.getAttribute('data-mp-pre'); Array.prototype.forEach.call(sec.querySelectorAll('[data-mp-pre]'), function (b) { b.classList.toggle('on', b === pre); }); inp[0].focus(); return; }
    var del = e.target.closest('[data-mp-del]');
    if (del) { var p = del.getAttribute('data-mp-del').split('|'), all = load('plan', {}); all[p[0]] = (all[p[0]] || []).filter(function (x) { return x.id !== p[1]; }); save('plan', all); rerender(); return; }
    var sd = e.target.closest('[data-sp-del]');
    if (sd && confirm('Удалить запись?')) { save('spend', load('spend', []).filter(function (x) { return x.id !== sd.getAttribute('data-sp-del'); })); rerender(); }
  });

  window.Mine = { planBlock: planBlock, minePage: minePage, spendPage: spendPage };
})();
