// Логика времени «быть на борту». Чистые функции без DOM — их проверяют тесты (tests/time.test.js).
// Единственный источник времён портов — data.js (arrive, ashore, leave, onboard, depart, deadline).
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.TimeCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MIN = 60000, DAY = 24 * 3600000;

  function offMin(tz) { var m = /^([+-])(\d\d):(\d\d)$/.exec(tz || ''); return m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3]) : 0; }
  function at(p, time, tz) { return new Date(p.date + 'T' + time + ':00' + tz).getTime(); }
  // дата и время «по порту» (часовой пояс тура), а не по телефону
  function localISO(nowMs, tz) { return new Date(nowMs + offMin(tz) * MIN).toISOString(); }
  function localDate(nowMs, tz) { return localISO(nowMs, tz).slice(0, 10); }
  function localTime(nowMs, tz) { return localISO(nowMs, tz).slice(11, 16); }
  function todayPort(ports, nowMs, tz) {
    // у каждого порта может быть свой часовой пояс (p.tz): Турция +3, Греция +2, Италия +1
    return ports.filter(function (p) { return p.date === localDate(nowMs, p.tz || tz); })[0] || null;
  }

  // Состояние кольца времени на момент nowMs. null — сегодня таймера нет.
  // phase: leave (до выезда) · transit (выехали, едем к борту) · board (до борта/дедлайна) · over (время вышло)
  // level: ok (больше часа) · warn (20–60 мин) · late (меньше 20 мин или время вышло)
  function state(p, nowMs, tz) {
    var board = p.onboard || (p.deadline && p.deadline.time) || '';
    if (!board) return null;
    var day0 = at(p, '00:00', tz);
    if (nowMs < day0 || nowMs >= day0 + DAY) return null; // таймер только в день стоянки
    var boardMs = at(p, board, tz), leaveMs = p.leave ? at(p, p.leave, tz) : 0;
    // Лайнер ушёл — все на борту, красный экран до утра не нужен
    if (p.depart ? nowMs >= at(p, p.depart, tz) : nowMs >= boardMs + 3 * 3600000) return null;
    var isDeadline = !p.onboard && !!p.deadline;
    var base = { boardTime: board, leaveTime: p.leave || null, isDeadline: isDeadline };
    function lvl(ms) { return ms > 60 * MIN ? 'ok' : ms > 20 * MIN ? 'warn' : 'late'; }
    function mk(phase, level, text, tgtMs, fromMs) {
      var span = Math.max(1, tgtMs - fromMs);
      base.phase = phase; base.level = level; base.text = text;
      base.leftMin = Math.max(0, Math.round((tgtMs - nowMs) / MIN));
      base.frac = Math.max(0, Math.min(1, (tgtMs - nowMs) / span));
      base.tgtMs = tgtMs;
      return base;
    }
    if (nowMs >= boardMs) return mk('over', 'late', isDeadline ? 'Время выезда прошло — звоните сопровождающей' : 'Не на борту? Звоните сопровождающей', boardMs, boardMs - MIN);
    var from = at(p, p.ashore || p.arrive || '00:00', tz);
    if (leaveMs && nowMs < leaveMs) {
      var l = lvl(leaveMs - nowMs);
      return mk('leave', l, l === 'ok' ? 'Время есть' : l === 'warn' ? 'Пора собираться' : 'Выезжайте сейчас', leaveMs, from);
    }
    if (leaveMs) { // уже выехали: считаем до борта, паники нет, пока не осталось меньше часа
      var t = lvl(boardMs - nowMs);
      return mk('transit', t, t === 'ok' ? 'Вы в пути в порт' : t === 'warn' ? 'Поторопитесь к лайнеру' : 'Возвращайтесь сейчас', boardMs, leaveMs);
    }
    var b = lvl(boardMs - nowMs);
    return mk('board', b, b === 'ok' ? 'Время есть' : b === 'warn' ? 'Пора собираться' : (isDeadline ? 'Выезжайте сейчас' : 'Возвращайтесь сейчас'), boardMs, from);
  }

  return { offMin: offMin, at: at, localDate: localDate, localTime: localTime, todayPort: todayPort, state: state };
});
