// Правки времени поездки без релиза: файл trip/musica.json лежит рядом с приложением, сопровождающая меняет в нём времена,
// у туристов они применяются кнопкой «Применить» (с показом «было → стало»). Чистые функции — тесты в tests/trip.test.js.
// data.js остаётся базовым расписанием; trip/musica.json хранит только изменения (overrides).
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.TripData = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var FIELDS = ['arrive', 'ashore', 'leave', 'onboard', 'depart', 'deadline'];
  var ORDER = ['arrive', 'ashore', 'leave', 'onboard', 'depart'];
  var LABEL = { arrive: 'прибытие', ashore: 'сход на берег', leave: 'выезд', onboard: 'быть на борту', depart: 'отплытие', deadline: 'выезд в аэропорт' };
  // строки «фактов» на странице порта, в которых нужно заменить время вслед за правкой
  var FACT = [['Быть на борту', ['onboard']], ['Отплытие', ['depart']], ['Сход на берег', ['ashore']], ['Выезд в аэропорт', ['deadline']], ['Лайнер приходит', ['arrive']], ['Стоянка', ['arrive', 'depart']]];
  var TIME = /^([01]\d|2[0-3]):[0-5]\d$/, MAX_SHIFT_MIN = 360; // сдвиг больше 6 часов считаем опечаткой

  function get(p, f) { return f === 'deadline' ? (p.deadline && p.deadline.time) || '' : p[f] || ''; }
  function set(p, f, v) { if (f === 'deadline') { if (!p.deadline) p.deadline = { label: '', time: v }; else p.deadline.time = v; } else p[f] = v; }
  function base(p, f) { return p._base && f in p._base ? p._base[f] : get(p, f); }
  function mins(t) { var m = /^(\d\d):(\d\d)$/.exec(t); return m ? +m[1] * 60 + +m[2] : null; }

  function validate(trip, ports, id) {
    var errs = [];
    if (!trip || typeof trip !== 'object' || Array.isArray(trip)) return { ok: false, errors: ['файл не объект'] };
    if (trip.schema !== 1) errs.push('schema должна быть 1');
    if (trip.trip !== (id || 'musica')) errs.push('trip должна быть ' + (id || 'musica'));
    if (!Number.isInteger(trip.version) || trip.version < 1) errs.push('version — целое число от 1');
    if (typeof trip.updated !== 'string' || isNaN(Date.parse(trip.updated))) errs.push('updated — дата-время ISO');
    if (trip.message != null && (typeof trip.message !== 'string' || trip.message.length > 300)) errs.push('message — текст до 300 знаков');
    var over = trip.ports;
    if (!over || typeof over !== 'object' || Array.isArray(over)) { errs.push('ports — объект'); return { ok: false, errors: errs }; }
    Object.keys(over).forEach(function (id) {
      var port = ports.filter(function (p) { return p.id === id; })[0], o = over[id];
      if (!port) { errs.push('неизвестный порт ' + id); return; }
      if (!o || typeof o !== 'object' || Array.isArray(o)) { errs.push(id + ': ожидается объект'); return; }
      Object.keys(o).forEach(function (f) {
        if (FIELDS.indexOf(f) < 0) { errs.push(id + ': неизвестное поле ' + f); return; }
        if (typeof o[f] !== 'string' || !TIME.test(o[f])) { errs.push(id + '.' + f + ': время ЧЧ:ММ, а не «' + o[f] + '»'); return; }
        var b = base(port, f);
        if (!b) { errs.push(id + '.' + f + ': у порта нет такого времени'); return; }
        if (Math.abs(mins(o[f]) - mins(b)) > MAX_SHIFT_MIN) errs.push(id + '.' + f + ': сдвиг больше 6 часов (' + b + ' → ' + o[f] + ') — похоже на опечатку');
      });
      var seq = ORDER.map(function (f) { return f in o ? o[f] : base(port, f); }).filter(Boolean);
      for (var i = 1; i < seq.length; i++) if (mins(seq[i]) <= mins(seq[i - 1])) { errs.push(id + ': времена не по порядку (' + seq.join(' → ') + ')'); break; }
    });
    return { ok: errs.length === 0, errors: errs };
  }

  // Что изменится относительно того, что показывается сейчас
  function diff(ports, over) {
    var out = [];
    ports.forEach(function (p) {
      var o = over[p.id] || {};
      FIELDS.forEach(function (f) {
        var cur = get(p, f), want = f in o ? o[f] : base(p, f);
        if (want && cur !== want) out.push({ id: p.id, city: p.city.replace(/\s*\(.*\)/, ''), field: f, label: LABEL[f], from: cur, to: want });
      });
    });
    return out;
  }

  // Применить правки к ports (на месте). Полная замена: поля, которых нет в overrides, возвращаются к базовым.
  function apply(ports, over) {
    ports.forEach(function (p) {
      if (p._facts0) p.facts = JSON.parse(JSON.stringify(p._facts0));
      if (p._base) { Object.keys(p._base).forEach(function (f) { set(p, f, p._base[f]); }); delete p._base; }
      var o = over[p.id]; if (!o) return;
      if (!p._facts0 && p.facts) p._facts0 = JSON.parse(JSON.stringify(p.facts));
      Object.keys(o).forEach(function (f) {
        var cur = get(p, f); if (cur === o[f]) return;
        p._base = p._base || {}; p._base[f] = cur; set(p, f, o[f]);
        var olds = [cur, cur.replace(/^0/, '')];
        FACT.forEach(function (fc) {
          if (fc[1].indexOf(f) < 0) return;
          (p.facts || []).forEach(function (row) {
            if (row[0].indexOf(fc[0]) !== 0) return;
            olds.forEach(function (ot) { if (ot) row[1] = String(row[1]).split(ot).join(o[f]); });
          });
        });
      });
    });
  }

  return { FIELDS: FIELDS, LABEL: LABEL, validate: validate, diff: diff, apply: apply, get: get, base: base };
});
