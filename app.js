(function () {
  'use strict';
  // Дизайн А2 (01.12.2026): фото порта, тёмно-синий «талон» с временем, нижнее меню Сегодня · Программа · Контакты · Я потерялся.
  var D = window.APP_DATA, TC = window.TimeCore, TD = window.TripData, app = document.getElementById('app'), timer = null;

  // Для проверки: index.html?now=2027-04-16T14:30+02:00
  var override = null;
  try { var q = new URLSearchParams(location.search).get('now'); if (q) override = new Date(q).getTime() - Date.now(); } catch (e) {}
  function now() { return Date.now() + (override || 0); }

  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var DAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  var HOME_TZ = '+03:00'; // Минск
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function I(n, s, w) { return window.UI ? window.UI.icon(n, s, w) : ''; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function pdate(p) { return new Date(p.date + 'T12:00:00Z'); }
  function dateRu(p) { var d = pdate(p); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; }
  function dayName(p) { return DAYS[pdate(p).getUTCDay()]; }
  function dayNo(p) { return D.ports.indexOf(p) + 1; }
  function dayLine(p) { return cap(dayName(p)) + ', ' + dateRu(p) + ' · день ' + dayNo(p) + ' из ' + D.ports.length; }
  function city(p) { return p.city.replace(/\s*\(.*\)/, ''); }
  function byId(id) { return D.ports.filter(function (p) { return p.id === id; })[0]; }
  function todayPort() { return TC.todayPort(D.ports, now(), D.tz); }
  function tzOf(p) { return (p && p.tz) || D.tz; }
  var TRIP_ID = D.tripId || 'musica';
  function tel(p) { return String(p).replace(/[^\d+]/g, ''); }
  function hasGuide(p) { return window.MusicaGuide && window.MusicaGuide.has(p.id); }
  function plural(n, a, b, c) { var m = n % 10, mm = n % 100; return m === 1 && mm !== 11 ? a : m >= 2 && m <= 4 && (mm < 12 || mm > 14) ? b : c; }
  // Обложка дня: вертикальный кадр гида (cover), положение кадра — как в гиде
  var COVER = { genoa: 'h_cover.jpg', ibiza: 'h_cover.jpg', palermo: 'h_cover.jpg' }, COVER_POS = { tarragona: '50% 92%', palermo: '50% 70%', genoa: '50% 60%', valencia: '50% 45%' };
  function heroImg(p) {
    if (p.coverImg) return '<img src="' + esc(p.coverImg) + '" alt="">';
    if (!hasGuide(p)) return '';
    return '<img src="img/' + p.id + '/' + (COVER[p.id] || 'cover.jpg') + '" alt=""' + (COVER_POS[p.id] ? ' style="object-position:' + COVER_POS[p.id] + '"' : '') + '>';
  }
  function netChip() { return '<span class="netchip" data-net>' + (navigator.onLine ? 'Есть сеть' : I('check', 14, 2.6) + 'Без сети, всё работает') + '</span>'; }

  // ===== Правки времени без релиза (trip/musica.json) =====
  // Файл меняет сопровождающая (tools/set_time.js). У туриста новое время показывается плашкой «Применить» с «было → стало»,
  // молча подменять время посадки нельзя. Применённое хранится в localStorage и действует офлайн.
  var TRIP_KEY = TRIP_ID + '.trip.applied', applied = null;
  function lsGet() { try { return JSON.parse(localStorage.getItem(TRIP_KEY) || 'null'); } catch (e) { return null; } }
  function lsSet(v) { try { localStorage.setItem(TRIP_KEY, JSON.stringify(v)); } catch (e) {} }
  (function () {
    var a = lsGet();
    if (a && TD && TD.validate(a, D.ports, TRIP_ID).ok) { applied = a; TD.apply(D.ports, a.ports); } else if (a) lsSet(null);
  })();
  function tripStamp(iso) { var t = todayPort(); return TC.localTime(Date.parse(iso), tzOf(t)); }
  function changeNote(p) {
    if (!p._base || !applied) return '';
    var parts = Object.keys(p._base).map(function (f) { return TD.LABEL[f] + ' ' + TD.get(p, f) + ' (было ' + p._base[f] + ')'; });
    return '<div class="warnbox">' + I('alert', 22, 2) + '<span><b>Время изменено в ' + tripStamp(applied.updated) + '.</b> ' + esc(parts.join('; ')) + '.' + (applied.message ? ' ' + esc(applied.message).replace(/([^.!?…])$/, '$1.') : '') + ' Если ниже в тексте указано другое время — верно это.</span></div>';
  }
  function offerTrip(t, changes) {
    var rows = changes.map(function (c) { return '<li><b>' + esc(c.city) + '</b>: ' + esc(c.label) + ' <s>' + c.from + '</s> → <b>' + c.to + '</b></li>'; }).join('');
    var b = banner('<div><strong>Сопровождающая изменила время</strong>' + (t.message ? '<div class="m">' + esc(t.message) + '</div>' : '') + '<ul>' + rows + '</ul></div><button type="button">Применить</button>', 'trip');
    b.querySelector('button').onclick = function () {
      TD.apply(D.ports, t.ports); applied = t; lsSet(t);
      var x = document.getElementById('trip'); if (x) x.remove(); route();
    };
  }
  function checkTrip() {
    if (!TD) return;
    var ctl = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 3000);
    fetch('trip/' + TRIP_ID + '.json?_=' + Date.now(), { cache: 'no-store', signal: ctl && ctl.signal }).then(function (r) { clearTimeout(to); if (!r.ok) throw new Error('http'); return r.json(); }).then(function (t) {
      var v = TD.validate(t, D.ports, TRIP_ID);
      if (!v.ok) { if (window.console) console.warn('trip/' + TRIP_ID + '.json отклонён:', v.errors); return; }
      if (applied && t.version <= applied.version) return; // откат делается новой, большей версией
      var ch = TD.diff(D.ports, t.ports);
      if (!ch.length) { applied = t; lsSet(t); return; }
      offerTrip(t, ch);
    }).catch(function () { clearTimeout(to); }); // нет сети — остаётся то, что применено раньше
  }

  // ===== Талон: время возвращения. Расчёт — timecore.js (тесты: tests/time.test.js) =====
  // Главное — одна большая цифра. Полоска: от схода (или выезда) до цели, кораблик — «сейчас».
  function ticketHtml(p, flat) {
    var s = TC.state(p, now(), tzOf(p)); if (!s) return '';
    var nowT = TC.localTime(now(), tzOf(p)), over = s.phase === 'over', toLeave = s.phase === 'leave';
    var lab = toLeave ? 'Выезд в порт' : s.isDeadline ? p.deadline.label : p.onboardLabel ? 'Быть ' + p.onboardLabel : 'Быть на борту';
    var big = toLeave ? p.leave : s.boardTime;
    var st = { ok: 'var(--ok)', warn: 'var(--warn)', late: '#FF9A8C' }[s.level];
    var lh = Math.floor(s.leftMin / 60), lm = s.leftMin % 60;
    var left = over ? '<b>' + esc(D.contacts.guideRole === 'сопровождающий' ? s.text.replace('сопровождающей', 'сопровождающему') : s.text) + '</b>' : 'Осталось <b>' + (lh ? lh + ' ч ' : '') + lm + ' мин</b>';
    var short = over ? 'Время вышло' : s.text;
    var done = Math.round((1 - s.frac) * 1000) / 10;
    var from = s.phase === 'transit' ? p.leave + ' выезд' : (p.ashore || p.arrive) ? (p.ashore || p.arrive) + (p.kind === 'embark' ? ' в городе' : ' сход') : '';
    var to = big + (toLeave || s.isDeadline ? ' выезд' : p.kind === 'embark' ? ' порт' : ' борт');
    var kv = [];
    if (toLeave) kv.push(['Быть на борту', s.boardTime]);
    else if (p.leave && !s.isDeadline) kv.push(['Выезд в порт', p.leave]);
    if (p.depart) kv.push(['Отплытие', p.depart]);
    kv.push(['В Минске', TC.localTime(now(), HOME_TZ)]);
    var goLab = s.isDeadline ? 'Как доехать в аэропорт' : p.kind === 'embark' ? 'Как добраться в порт' : 'Вернуться на лайнер';
    return '<section class="tk' + (s.level === 'late' ? ' late' : '') + '" data-ring="' + p.id + '" aria-label="Время возвращения" style="--st:' + st + (flat ? ';margin-top:12px' : '') + '">' +
      '<div class="tk-in"><div class="tk-row"><span class="tk-lab">' + esc(lab) + '</span><span class="tk-st" role="status">' + esc(short) + '</span></div>' +
      '<div class="tk-big">' + esc(big) + '</div><div class="tk-left">' + left + '</div>' +
      (p._base && applied ? '<span class="tk-chg">Время изменено в ' + tripStamp(applied.updated) + '</span>' : '') +
      '<div class="tk-bar" aria-hidden="true"><span class="tk-fill" style="width:' + done + '%"></span><span class="tk-ship" style="left:' + Math.min(96, Math.max(4, done)) + '%">' + I('boat', 18, 2.2) + '</span></div>' +
      '<div class="tk-scale"><span>' + esc(from) + '</span><b>' + nowT + ' сейчас</b><span>' + esc(to) + '</span></div></div>' +
      '<div class="tk-perf"></div><div class="tk-kv">' + kv.slice(0, 3).map(function (x) { return '<div><span>' + x[0] + '</span><b>' + esc(x[1]) + '</b></div>'; }).join('') + '</div>' +
      (flat ? '<div style="height:8px"></div>' : '<a class="tk-go" href="#/back/' + p.id + '"><span><b>' + goLab + '</b><small>карта и фраза для таксиста</small></span>' + I('arrow', 22, 2) + '</a>') +
      '</section>';
  }

  function show(p) { return String(p).replace(/^\+375(\d{2})(\d{3})(\d{2})(\d{2})$/, '+375 $1 $2-$3-$4').replace(/^\+34(\d{3})(\d{3})(\d{3})$/, '+34 $1 $2 $3').replace(/^\+33(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/, '+33 $1 $2 $3 $4 $5').replace(/^\+39(0\d)(\d+)$/, '+39 $1 $2').replace(/^\+90(\d{3})(\d{3})(\d{2})(\d{2})$/, '+90 $1 $2 $3 $4').replace(/^\+30(\d{4})(\d{6})$/, '+30 $1 $2'); }
  function line(name, phone, ico, main) {
    var ic = '<span class="ci' + (main ? ' main' : '') + '">' + I(ico, 22, 1.8) + '</span>';
    return phone ? '<a href="tel:' + tel(phone) + '">' + ic + '<span class="t"><b>' + esc(name) + '</b><small>' + (main && D.contacts.guideName ? esc(D.contacts.guideName) + ' · ' : '') + esc(show(phone)) + '</small></span>' + I('arrow', 18, 2) + '</a>'
      : '<div class="off">' + ic + '<span class="t"><b>' + esc(name) + '</b><small>номер появится в день выезда</small></span></div>';
  }
  function guideLabel(c) { return 'Позвонить ' + (c.guideRole === 'сопровождающий' ? 'сопровождающему' : 'сопровождающей'); }
  function callGuide() { var c = D.contacts; return '<div class="cl">' + line(guideLabel(c), c.guidePhone, 'phone', true) + (tel(c.office.phone) !== tel(c.guidePhone) ? line(c.office.name, c.office.phone, 'phone') : '') + '</div>'; }
  function contactsHtml() {
    var c = D.contacts;
    var out = '<div class="cl">';
    out += line(guideLabel(c), c.guidePhone, 'phone', true);
    if (c.telegram) out += '<a href="' + esc(c.telegram) + '"><span class="ci">' + I('chat', 22, 1.8) + '</span><span class="t"><b>Написать в Telegram</b><small>группа поездки</small></span>' + I('arrow', 18, 2) + '</a>';
    if (tel(c.office.phone) !== tel(c.guidePhone)) out += line(c.office.name, c.office.phone, 'phone');
    if (c.msc.phone) out += line(c.msc.name, c.msc.phone, 'ship');
    (c.embassies || []).forEach(function (e) { if (e.phone) out += line(e.name, e.phone, 'pin'); });
    out += '</div><a class="x-112" href="tel:112">' + I('phone', 24, 2) + '<span><b>112</b><small>' + esc(D.sosNote || 'единый номер экстренных служб в ЕС') + '</small></span></a>';
    return out;
  }

  function phraseHtml(p) {
    if (!p.phrase) return '';
    var ship = D.ship + ' — ' + city(p);
    return '<div class="phrase"><div class="nt">Фраза для водителя · ' + esc(p.phrase.lang) + '</div><div class="pl1">' + esc(p.phrase.local) + '</div><div class="ru">' + esc(p.phrase.ru) + '</div>' +
      (p.phrase.say ? '<div class="read">Читается: ' + esc(p.phrase.say) + '</div>' : '') +
      (p.phrase.note ? '<div class="ru" style="margin-top:6px">' + esc(p.phrase.note) + '</div>' : '') +
      '<button type="button" class="btn" data-show-phrase data-local="' + esc(p.phrase.local) + '" data-ru="' + esc(p.phrase.ru) + '" data-ship="' + esc(ship) + '" data-say="' + esc(p.phrase.say || '') + '">Показать водителю</button></div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-show-phrase]');
    if (b) {
      var o = document.createElement('div'); o.className = 'ov'; o.setAttribute('role', 'dialog');
      o.innerHTML = '<div class="loc">' + esc(b.getAttribute('data-local')) + '</div><div class="ship">' + esc(b.getAttribute('data-ship')) + '</div><div class="ru">' + esc(b.getAttribute('data-ru')) + '</div>' + (b.getAttribute('data-say') ? '<div class="read">Читается: ' + esc(b.getAttribute('data-say')) + '</div>' : '') + '<button type="button" class="btn" data-close-ov>Закрыть</button>';
      document.body.appendChild(o); return;
    }
    if (e.target.closest && e.target.closest('[data-close-ov]')) { var ov = document.querySelector('.ov'); if (ov) ov.remove(); }
  });

  // ===== план дня: из гида (data/<id>.json), иначе — из data.js =====
  function planOf(p) {
    if (hasGuide(p)) return window.MusicaGuide.data(p.id).then(function (g) {
      return g.plan.map(function (s) {
        var pl = s.place && g.places.filter(function (x) { return x.id === s.place; })[0];
        return { t: s.t, title: s.title.replace(/^\d+\.\s*/, ''), note: s.note, kind: s.kind, photo: pl ? 'img/' + g.id + '/' + pl.photo : '',
          href: pl ? '#/place/' + g.id + '/' + pl.id : '' };
      });
    }).catch(function () { return simplePlan(p); });
    return Promise.resolve(simplePlan(p));
  }
  function simplePlan(p) { return (p.plan || []).map(function (s) { return { t: s[0], title: s[1], note: '', kind: 'go', photo: '', href: '' }; }); }
  function isOut(s) { return s.kind === 'go' && /в порт|обратно|в аэропорт/i.test(s.title); }
  function goIcon(s) { return /борт|лайнер|сход/i.test(s.title) ? 'ship' : /такси|шаттл|поезд|метро|автобус|трансфер/i.test(s.title) ? 'bus' : 'walk'; }

  function nextHtml(p, plan) {
    var nowT = TC.localTime(now(), tzOf(p)), cur = -1;
    plan.forEach(function (s, i) { if (s.t <= nowT) cur = i; });
    if (cur === plan.length - 1 && cur >= 0) return '';
    var start = Math.max(0, cur), list = plan.slice(start, start + 3);
    if (!list.length) return '';
    return '<div class="sh2"><h2>Дальше по плану</h2><a href="#/port/' + p.id + '">Весь день</a></div><ol class="nx">' + list.map(function (s, i) {
      var isNow = cur >= 0 && i === 0, end = plan[start + i + 1];
      var tm = isNow ? '<span class="now">сейчас</span>' + esc(s.t) + (end ? '–' + esc(end.t) : '') : esc(s.t);
      var pic = s.photo ? '<img src="' + esc(s.photo) + '" alt="" loading="lazy">' : '<span class="ph">' + I(goIcon(s), 28, 1.7) + '</span>';
      var inner = pic + '<span class="tx"><span class="tm">' + tm + '</span><span class="ti">' + esc(s.title) + '</span>' + (s.note ? '<span class="nt">' + esc(s.note) + '</span>' : '') + '</span>';
      return '<li>' + (s.href ? '<a href="' + s.href + '">' + inner + '</a>' : '<div>' + inner + '</div>') + '</li>';
    }).join('') + '</ol>';
  }

  function planHtml(plan) {
    return '<ol class="plan">' + plan.map(function (s) {
      var inner = '<span class="tm">' + esc(s.t) + '</span>' + (s.photo ? '<img src="' + esc(s.photo) + '" alt="" loading="lazy">' : '') +
        '<span class="tx"><span class="ti">' + esc(s.title) + '</span>' + (s.note ? '<span class="nt">' + esc(s.note) + '</span>' : '') + '</span>';
      return '<li class="' + (isOut(s) ? 'out' : s.kind === 'go' ? 'go' : '') + '">' + (s.href ? '<a href="' + s.href + '">' + inner + '</a>' : inner) + '</li>';
    }).join('') + '</ol>';
  }

  function tipsBox(p, title, n) {
    var t = (p.tips || []).slice(0, n || 9);
    if (!t.length) return '';
    return '<section class="box"><h2>' + title + '</h2>' + t.map(function (x) {
      var m = /^([^:.\d]{3,40}):\s+(.*)$/.exec(x);
      return '<p>' + (m ? '<b>' + esc(m[1]) + ':</b> ' + esc(m[2]) : esc(x)) + '</p>';
    }).join('') + '</section>';
  }
  function factsCard(p) { return (p.facts || []).length ? '<div class="card facts kv">' + p.facts.map(function (f) { return '<div class="row"><span>' + esc(f[0]) + '</span><b>' + esc(f[1]) + '</b></div>'; }).join('') + '</div>' : ''; }

  var OB = window.Onboard, HP = window.Help, EX = window.Explore, MI = window.Mine, HT = window.Hotel;
  // Отель: плитка в день ночёвки, ссылка — утром дня посадки (тот же отель, до трансфера)
  function hotelCta(p) { if (!HT || !HT.has(p.id) || p.hotel) return ''; var o = byId(HT.href(p.id).split('/')[2]).hotel; return HP.link(HT.href(p.id), 'bed', 'Отель ' + esc(o.name), 'завтрак, выезд из номера до 12:00, что рядом'); }
  function shipCta(sub) { return OB ? '<a class="cta" href="#/ship">' + I('ship', 24, 1.8) + '<span><b>Всё о лайнере</b><small>' + sub + '</small></span>' + I('arrow', 20, 2) + '</a>' : ''; }
  function prepCta() {
    var c = OB && OB.prepStatus(); if (!c) return '';
    return '<a class="cta" href="#/prep">' + I('check', 24, 2) + '<span><b>Перед выездом</b><small>' + (c.print ? 'распечатайте билеты, ваучер и страховку · ' : '') + (c.done === c.all ? 'всё отмечено' : 'отмечено ' + c.done + ' из ' + c.all) + '</small></span>' + I('arrow', 20, 2) + '</a>';
  }

  // ===== Сегодня =====
  function today() {
    var t = todayPort();
    if (!t) return overview();
    var tk = ticketHtml(t);
    var h = '<div class="hero' + (hasGuide(t) ? '' : ' noimg') + (tk ? '' : ' flat') + '">' + heroImg(t) +
      '<div class="hero-top"><span class="logo"><img src="brand-logo.png" alt="НеобхоДима Тревел"></span>' + netChip() + '</div>' +
      '<div class="hero-txt"><div class="d">' + esc(dayLine(t)) + '</div><h1>' + esc(city(t)) + '</h1><div class="t">' + esc(t.tag) + '</div></div></div>';
    h += tk + changeNote(t);
    var lang = langFor(t), acts = [];
    var gone = t.depart && now() >= TC.at(t, t.depart, tzOf(t)); // лайнер ушёл: вечер на борту
    if (gone) {
      h += (t.evening ? tipsBox({ tips: t.evening }, 'Сегодня вечером') : '') + tomorrowCard(t) + EX.tiles([['#/plan', 'ship', 'Схема палуб'], ['#/decks/eat', 'eat', 'Рестораны'], ['#/decks/fun', 'star', 'Шоу и развлечения']]);
      if (MI) h += MI.planBlock(t);
      return h + shipCta('сигналы тревоги, оплата, правила') + dlHtml();
    }
    if (t.kind === 'sea') acts = [['#/plan', 'ship', 'Схема палуб'], ['#/decks/eat', 'eat', 'Рестораны'], ['#/decks/rest', 'star', 'Бассейны']];
    else {
      if (window.APP_MAPS[t.id]) acts.push(['#/map/' + t.id, 'map', 'Карта города']);
      acts.push(['#/port/' + t.id, 'see', 'Что посмотреть'], ['#/show/' + lang, 'chat', 'Фразы']);
      if (t.hotel && HT) acts.push([HT.href(t.id), 'bed', 'Отель']);
      if (t.kind === 'embark') acts.push(['#/plan', 'ship', 'Схема палуб']);
    }
    h += EX.tiles(acts) + hotelCta(t) + nearCta(t);
    h += '<div id="nx"></div>';
    if (MI) h += MI.planBlock(t);
    if (!tk) h += (t.kind === 'sea' ? tomorrowCard(t) : '') + factsCard(t);
    h += tipsBox(t, 'Важно сегодня', 2);
    if (t.kind === 'embark' && OB) h += OB.embarkBox() + shipCta('сигналы тревоги, оплата, правила');
    if (t.kind === 'disembark') h += byeHtml();
    return h + dlHtml();
  }
  // Вечер после отплытия и день в море: что завтра
  function tomorrowCard(t) {
    var i = D.ports.indexOf(t), n = D.ports[i + 1]; if (!n || t.kind === 'disembark') return '';
    var when = n.kind === 'disembark' ? 'лайнер приходит в ' + n.arrive : n.kind === 'sea' ? 'день в море' : n.ashore ? 'сход около ' + n.ashore + ', на борту до ' + n.onboard : '';
    return HP.link('#/port/' + n.id, 'clock', 'Завтра: ' + city(n), when);
  }
  function byeHtml() {
    var b = D.brand; if (!b) return '';
    return '<section class="bye"><img src="' + esc(b.img) + '" alt="" loading="lazy"><div><h2>Спасибо, что были с нами!</h2><p>Расскажите, что понравилось и что сделать лучше: мы читаем каждый отзыв и учитываем его в следующих поездках.</p>' +
      '<a class="b1" href="' + esc(b.review) + '" target="_blank" rel="noopener">Оставить отзыв</a>' +
      '<a class="b2" href="' + esc(b.next) + '" target="_blank" rel="noopener">Выбрать следующий круиз</a>' +
      '<a class="b2" href="tel:' + tel(D.contacts.office.phone) + '">Позвонить в ' + esc(D.contacts.office.name) + '</a><small>Отзыв и подбор круиза открываются при интернете.</small></div></section>';
  }
  function langFor(p) {
    var i = D.ports.indexOf(p), j;
    for (j = i; j < D.ports.length; j++) { var l = HP.langOf(D.ports[j]); if (l) return l; }
    return 'tr';
  }
  function nearCta(p) { return HP.hasNear(p) ? HP.link('#/near/' + p.id, 'pin', 'Рядом со мной', 'места из гида по расстоянию и дорога пешком') : ''; }
  function decksCta() { return window.Decks && window.Decks.has() ? '<a class="ob-photo" href="#/decks"><img src="img/orchestra/theatre.jpg" alt=""><span><b>Где что на лайнере</b><small>рестораны, бары, бассейны и путь от каюты</small></span></a>' : ''; }
  function dlHtml() {
    return (window.APP_MAP_FILES.length ? '<button id="dl" class="dl" type="button"><span class="ci">' + I('map', 22, 1.8) + '</span><span class="t"><b>Скачать карты без интернета</b><small>' + (D.mapsSize || '≈ 66 МБ') + ', лучше по Wi-Fi</small></span></button>' : '') +
      (noOffline() ? '<div id="offl" class="off-st bad">Без интернета здесь не заработает: откройте ссылку в ' + (IOS ? 'Safari' : 'Chrome') + ' и добавьте на экран «Домой».</div>' : '<div id="offl" class="off-st">Проверяю, что скачано для офлайна…</div>');
  }
  // Где открыто приложение: от этого зависит, будет ли оно работать без интернета.
  var UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  var INAPP = /Instagram|FBAN|FBAV|FB_IAB|Telegram|Viber|WhatsApp|Line\/|VKClient|; wv\)|GSA\//.test(UA);
  function standalone() { return window.matchMedia && window.matchMedia('(display-mode: standalone)').matches || navigator.standalone; }
  function noOffline() { return !('serviceWorker' in navigator) || INAPP; }
  function installBox() {
    if (standalone()) return '';
    if (noOffline()) return '<section class="box warn"><h2>Откройте в ' + (IOS ? 'Safari' : 'Chrome') + '</h2><p>Сейчас приложение открыто внутри мессенджера или соцсети. Отсюда оно не сохранится в телефоне и без интернета не откроется.</p><p>' + (IOS ? 'Нажмите «…» или значок компаса и выберите «Открыть в Safari».' : 'Нажмите ⋮ и выберите «Открыть в Chrome» или «Открыть в браузере».') + '</p></section>';
    var how = IOS ? 'В Safari нажмите «Поделиться» (квадрат со стрелкой), затем «На экран “Домой”».' : 'В меню браузера (три точки) выберите «Установить приложение» или «Добавить на главный экран».';
    return '<section class="box"><h2>Добавьте на экран телефона</h2><p>' + how + ' <button type="button" class="lnk" data-inst>Как это сделать</button></p><p><b>Потом откройте приложение с новой иконки, пока есть интернет</b>, дождитесь строки «Офлайн: всё скачано» и нажмите «Скачать карты».' + (IOS ? ' На iPhone иконка — отдельное приложение: что скачано в Safari, она не видит.' : '') + '</p></section>';
  }
  function todayAfter() {
    var t = todayPort(), el = document.getElementById('nx'); if (!t || !el) return;
    planOf(t).then(function (plan) { if (document.getElementById('nx') === el) el.innerHTML = nextHtml(t, plan); });
  }

  // До и после поездки: обложка круиза + программа
  function overview() {
    var first = D.ports[0], last = D.ports[D.ports.length - 1], tday = TC.localDate(now(), tzOf(first));
    var heroP = D.ports.filter(hasGuide)[0] || first;
    var dd = Math.round((Date.parse(first.date) - Date.parse(tday)) / 864e5);
    var status = tday < first.date ? 'До поездки ' + dd + ' ' + plural(dd, 'день', 'дня', 'дней') : tday > last.date ? 'Поездка завершилась. Спасибо, что были с нами!' : '';
    var h = '<div class="hero">' + heroImg(heroP) + '<div class="hero-top"><span class="logo"><img src="brand-logo.png" alt="НеобхоДима Тревел"></span>' + netChip() + '</div>' +
      '<div class="hero-txt"><div class="d">' + pdate(first).getUTCDate() + '–' + dateRu(last) + ' ' + pdate(last).getUTCFullYear() + '</div><h1>' + esc(D.ship) + '</h1><div class="t">' + esc(D.title || 'Круиз по Средиземноморью с группой') + '</div></div></div>';
    if (status) h += '<div class="strip" style="grid-template-columns:1fr"><div><span>' + (tday < first.date ? ((D.start && D.start.label) || 'Вылет') + ' ' + dateRu(first) : 'Круиз ' + esc(D.ship)) + '</span><b>' + esc(status) + '</b></div></div>';
    if (tday < first.date) {
      h += EX.tiles([['#/maps', 'map', 'Карты городов'], ['#/plan', 'ship', 'Схема палуб'], ['#/days', 'see', 'Гиды по городам'], ['#/help', 'sos', 'Помощь']]);
      h += prepCta() + installBox() + dlHtml();
      h += '<div class="sh2"><h2>Первый день · ' + dateRu(first) + '</h2><a href="#/port/' + first.id + '">Весь день</a></div>' + factsCard(first);
      h += shipCta('сигналы тревоги, первый день, правила') + HP.link('#/med', 'info', 'Карточка для врача', 'заполните дома');
      return h;
    }
    return h + (tday > last.date ? byeHtml() : '') + daysHtml() + dlHtml();
  }
  function daysHtml() {
    var t = todayPort();
    return '<div class="days">' + D.ports.map(function (p) {
      var isT = t && t.id === p.id;
      var ph = p.coverImg ? '<img class="ph" src="' + esc(p.coverImg) + '" alt="" loading="lazy">' : hasGuide(p) ? '<img class="ph" src="img/' + p.id + '/band.jpg" alt="" loading="lazy">' : '<span class="ph">' + I('ship', 26, 1.6) + '</span>';
      return '<a class="' + (isT ? 'today' : '') + '" href="#/port/' + p.id + '">' + ph + '<span class="tx"><span class="d">' + (isT ? '<span class="now">сегодня</span>' : '') + dateRu(p) + ', ' + dayName(p) + '</span><b>' + esc(city(p)) + '</b><small>' + esc(p.tag) + '</small></span>' + I('arrow', 18, 2) + '</a>';
    }).join('') + '</div>';
  }

  function programme() {
    var first = D.ports[0], last = D.ports[D.ports.length - 1];
    return '<div class="top2"><div><div class="kick">' + esc(D.ship) + ' · ' + pdate(first).getUTCDate() + '–' + dateRu(last) + '</div><h1>Программа</h1></div></div>' + daysHtml() + dlHtml();
  }

  // ===== День круиза (порт) =====
  function port(id) {
    var p = byId(id); if (!p) return today();
    var s = TC.state(p, now(), tzOf(p));
    var kv = [];
    if (p.ashore || p.arrive) kv.push([p.kind === 'embark' ? 'В городе' : 'Сход', p.ashore || p.arrive]);
    if (p.leave) kv.push(['Выезд в порт', p.leave, 1]);
    if (p.onboard) kv.push([p.kind === 'embark' ? 'В порту' : 'На борту', p.onboard, p.leave ? 0 : 1]);
    else if (p.deadline) kv.push([p.deadline.label, p.deadline.time, 1]);
    if (kv.length < 3 && p.depart) kv.push(['Отплытие', p.depart]);
    var hasStrip = kv.length > 1;
    var h = '<div class="hero short' + (hasGuide(p) || p.coverImg ? '' : ' noimg') + (hasStrip ? '' : ' flat') + '">' + heroImg(p) +
      '<div class="hero-top"><a class="rb" href="#/days" aria-label="Назад к программе">' + I('back', 22, 2) + '</a></div>' +
      '<div class="hero-txt"><div class="d">' + esc(dayLine(p)) + '</div><h1>' + esc(city(p)) + '</h1><div class="t">' + (/\((.*)\)/.test(p.city) ? 'порт ' + esc(p.city.match(/\((.*)\)/)[1]) + ' · ' : '') + esc(p.tag) + '</div></div></div>';
    if (hasStrip) h += '<section class="strip" aria-label="Время">' + kv.slice(0, 3).map(function (x) { return '<div><span>' + esc(x[0]) + '</span><b' + (x[2] ? ' class="hot"' : '') + '>' + esc(x[1]) + '</b></div>'; }).join('') + '</section>';
    h += changeNote(p);
    if (s && todayPort() === p) h += '<div class="acts2"><a class="sbtn" href="#/" style="grid-column:1/-1">' + I('clock', 20, 1.8) + 'Сегодня: таймер возвращения</a></div>';
    var acts = [];
    if (p.kind === 'sea') acts = [['#/plan', 'ship', 'Схема палуб'], ['#/decks/eat', 'eat', 'Рестораны'], ['#/decks/rest', 'star', 'Бассейны']];
    else if (window.APP_MAPS[p.id]) {
      acts.push(['#/map/' + p.id, 'map', 'Карта']);
      if (HP.hasNear(p)) acts.push(['#/near/' + p.id, 'pin', 'Рядом со мной']);
      acts.push(['#/show/' + langFor(p), 'chat', 'Фразы']);
      if (p.hotel && HT) acts.push([HT.href(p.id), 'bed', 'Отель']);
    }
    if (acts.length) h += EX.tiles(acts);
    h += hotelCta(p);
    h += '<div id="gx"></div>';
    h += tipsBox(p, 'Важно', 9);
    if (p.phrase) h += '<div class="pad"><h2 class="sh3">' + (p.deadline ? 'Как доехать в аэропорт' : 'Как вернуться к лайнеру') + '</h2>' + phraseHtml(p) + '</div>';
    if (p.facts) h += '<div class="pad"><h2 class="sh3">Справка</h2></div>';
    h += factsCard(p);
    return h;
  }
  function portAfter(id) {
    var p = byId(id), el = document.getElementById('gx'); if (!p || !el) return;
    var gid = HP.guideId(p.id), withGuide = window.MusicaGuide.has(gid) && p.kind !== 'sea';
    Promise.all([withGuide ? window.MusicaGuide.data(gid).catch(function () { return null; }) : null, planOf(p)]).then(function (r) {
      if (document.getElementById('gx') !== el) return;
      var plan = r[1].length ? planHtml(r[1]) : '';
      if (r[0]) el.innerHTML = EX.guideBody(r[0], plan, p.id === 'istanbul-hotel');
      else el.innerHTML = (plan ? '<div class="pad"><h2 class="sh3">План дня</h2></div>' + plan : '') + (p.kind === 'sea' ? EX.seaBody() : '');
    });
  }

  // ===== «Вернуться на лайнер» =====
  function back(id) {
    var p = byId(id) || todayPort(); if (!p) return today();
    var title = p.deadline ? 'Как доехать в аэропорт' : p.kind === 'embark' ? 'Как добраться в порт' : 'Вернуться на лайнер';
    return '<div class="top2"><a class="rb" href="#/" aria-label="Назад">' + I('back', 22, 2) + '</a><div><div class="kick">' + esc(city(p)) + '</div><h1>' + title + '</h1></div></div>' +
      ticketHtml(p, true) + changeNote(p) +
      '<div class="pad">' + phraseHtml(p) + '</div>' +
      (shipOf(p) ? '<a class="cta" style="margin-top:4px" href="#/map/' + p.id + '/' + shipOf(p).idx + '/ship">' + I('walk', 24, 1.8) + '<span><b>' + (shipOf(p).to ? 'Дорога в отель пешком' : 'Дорога на лайнер пешком') + '</b><small>по улицам, от вашей точки, без сети</small></span>' + I('arrow', 20, 2) + '</a>' : '') +
      '<div class="lbl">Опаздываете — звоните сразу</div>' + callGuide() +
      factsCard(p);
  }

  // ===== «Я потерялся», «Контакты», карта =====
  function lost() {
    var t = todayPort() || D.ports[1];
    var whom = D.contacts.guideRole === 'сопровождающий' ? 'сопровождающему' : 'сопровождающей';
    var steps = ['<b>Остановитесь</b> там, где людно и светло. Не уходите дальше.', '<b>Позвоните</b> ' + whom + ' — кнопка ниже.', 'Если нужна дорога — <b>покажите телефон водителю</b>, фраза ниже.', 'Опасность — <b>112</b>.'];
    return '<div class="top2"><a class="rb" href="#/help" aria-label="Назад">' + I('back', 22, 2) + '</a><div><h1>Я потерялся</h1><div class="sub">Спокойно. Делайте по порядку.</div></div></div>' +
      '<ol class="steps2">' + steps.map(function (x, i) { return '<li><span class="n">' + (i + 1) + '</span><span>' + x + '</span></li>'; }).join('') + '</ol>' +
      '<div class="lbl">Позвонить</div>' + callGuide() + shipFinder(t) +
      '<div class="lbl">Где я сейчас</div><div class="card" style="margin:8px 14px 0"><div id="geo" class="coords">Определяю…</div><div class="note" id="geoNote" style="padding-bottom:12px">Нужен включённый GPS. Интернет не нужен.</div><a id="geoLink" class="btn ghost" style="display:none;margin-bottom:12px" target="_blank" rel="noopener">' + I('map', 22, 1.8) + 'Открыть на карте</a></div>' +
      '<div class="lbl">Фраза для водителя · ' + esc(city(t)) + '</div><div class="pad">' + phraseHtml(t) + '</div>' +
      HP.link('#/help', 'phone', 'Все номера', 'консульства Беларуси и 112');
  }
  // До лайнера: где стоит лайнер сегодня (maps.js → ship), расстояние и сторона света по GPS, без интернета
  function shipOf(p) { var c = p && window.APP_MAPS[p.id]; if (!c) return null; for (var i = 0; i < c.length; i++) if (c[i].ship) return { idx: i, ship: c[i].ship, to: c[i].to }; return null; }
  function shipFinder(p) {
    var s = shipOf(p); if (!s || p.kind === 'sea') return '';
    var to = s.to || 'лайнера', title = s.to ? 'Как вернуться в отель' : 'Как вернуться на лайнер';
    var gm = 'https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=' + s.ship[1] + ',' + s.ship[0];
    return '<div class="lbl">' + title + '</div><section class="ls-ship" data-ship="' + s.ship[0] + ',' + s.ship[1] + '" data-to="' + esc(s.to || '') + '">' +
      '<div class="ls-top">' + I('ship', 26, 1.9) + '<div><b id="lsD">Определяю, где вы…</b><small id="lsW">' + esc(s.ship[2]) + '</small></div></div>' +
      '<a class="btn" href="#/map/' + p.id + '/' + s.idx + '/ship">' + I('map', 22, 1.8) + 'Маршрут пешком без интернета</a>' +
      '<a class="btn ghost" target="_blank" rel="noopener" href="' + gm + '">' + I('walk', 22, 1.8) + 'Google Карты (нужен интернет)</a>' +
      '<p class="note">Маршрут по улицам строится в телефоне, без интернета. Стройки и закрытые ворота карта не знает — сомневаетесь, звоните сопровождающему.</p></section>';
  }
  var SIDES = ['север', 'северо-восток', 'восток', 'юго-восток', 'юг', 'юго-запад', 'запад', 'северо-запад'];
  function shipUpdate(lon, lat) {
    var el = document.querySelector('[data-ship]'); if (!el || !window.MusicaMap) return;
    var sh = el.getAttribute('data-ship').split(',').map(Number), d = window.MusicaMap.dist([lon, lat], sh);
    var r = Math.PI / 180, y = Math.sin((sh[0] - lon) * r) * Math.cos(sh[1] * r), x = Math.cos(lat * r) * Math.sin(sh[1] * r) - Math.sin(lat * r) * Math.cos(sh[1] * r) * Math.cos((sh[0] - lon) * r);
    var b = (Math.atan2(y, x) / r + 360) % 360, side = SIDES[Math.round(b / 45) % 8];
    document.getElementById('lsD').textContent = (d < 1000 ? Math.round(d / 10) * 10 + ' м' : (d / 1000).toFixed(1).replace('.', ',') + ' км') + ' до ' + (el.getAttribute('data-to') || 'лайнера') + ' по прямой';
    document.getElementById('lsW').textContent = (el.getAttribute('data-to') ? 'Отель' : 'Лайнер') + ' от вас на ' + side + ' · пешком ≈ ' + Math.max(1, Math.round(d / 75)) + ' мин и больше';
  }

  function help() {
    var t = todayPort() || D.ports[0];
    return '<div class="top2"><div><h1>Помощь</h1></div></div>' +
      '<a class="lostbtn" href="#/lost">' + I('sos', 28, 2) + '<span><b>Я потерялся</b><small>что делать, где я, дорога назад</small></span>' + I('arrow', 20, 2) + '</a>' +
      HP.cases() + HP.link('#/show/' + langFor(t), 'chat', 'Показать местному', 'фразы на весь экран: такси, аптека, полиция') +
      HP.link('#/med', 'info', 'Карточка для врача', 'аллергии, лекарства, страховка') +
      '<div class="lbl">Позвонить</div>' + contactsHtml() +
      '<p class="note pad foot"><a href="PHOTO-CREDITS.txt">Авторы фотографий</a></p>';
  }
  function situation(id) {
    var t = todayPort() || D.ports[0], p = window.APP_MAPS[t.id] ? t : null;
    var emb = '<div class="lbl">Консульства Беларуси</div><div class="cl">' + (D.contacts.embassies || []).filter(function (e) { return e.phone; }).map(function (e) { return line(e.name, e.phone, 'pin'); }).join('') + '</div>';
    return HP.situation(id, { lang: langFor(t), city: p ? city(p) : '', health: p ? '#/map/' + p.id + '/0/health' : '', embassies: emb, ship: p && shipOf(p) ? HP.link('#/map/' + p.id + '/' + shipOf(p).idx + '/ship', 'walk', shipOf(p).to ? 'Дорога в отель пешком' : 'Дорога на лайнер пешком', 'по улицам, без интернета') : '' }) || help();
  }

  function mapPage(id, idx, mode) {
    var cfgs = window.APP_MAPS[id], p = byId(id); if (!cfgs) return today();
    idx = +idx || 0;
    var go = mode === 'ship' || mode === 'to';
    var tabs = !go && cfgs.length > 1 ? '<div class="tabs">' + cfgs.map(function (c, i) { return '<a class="' + (i === idx ? 'on' : '') + '" href="#/map/' + id + '/' + i + '">' + esc(c.label) + '</a>'; }).join('') + '</div>' : '';
    var back = mode === 'ship' ? '#/lost' : mode === 'to' ? '#/near/' + id : mode === 'health' ? '#/help/ill' : '#/maps';
    var title = mode === 'ship' ? ((cfgs[idx] || {}).to ? 'Дорога в отель' : 'Дорога на лайнер') : mode === 'to' ? 'Дорога пешком' : mode === 'health' ? 'Аптеки и врачи' : 'Карта';
    return '<div class="top2"><a class="rb" href="' + back + '" aria-label="Назад">' + I('back', 22, 2) + '</a><div><div class="kick">' + esc(city(p)) + '</div><h1>' + title + '</h1></div></div>' + tabs + '<div id="map"' + (go ? '' : ' class="with-list"') + '></div><p class="note mapnote">' + (!mode && (cfgs[idx] || {}).routeNote ? esc(cfgs[idx].routeNote) + ' ' : '') + 'Синяя точка — вы: нужен GPS, интернет не нужен.</p>' + (go || mode === 'health' ? '' : EX.legend(cfgs[idx]));
  }
  function mapInit(id, idx, mode, place) {
    var cfgs = window.APP_MAPS[id]; if (!cfgs) return;
    var cfg = cfgs[+idx || 0], el = document.getElementById('map');
    if (mode !== 'to') { window.MusicaMap.show(el, cfg, { toShip: mode === 'ship', cat: mode === 'health' ? 'health' : '' }); return; }
    window.MusicaGuide.data(HP.guideId(id)).then(function (g) {
      var x = g.places.filter(function (q) { return q.id === place && q.lat; })[0];
      if (document.getElementById('map') !== el) return;
      window.MusicaMap.show(el, x ? Object.assign({}, cfg, { target: [x.lon, x.lat, x.title], center: [x.lon, x.lat], zoom: 15 }) : cfg, { toShip: !!x });
    });
  }
  function dlInit() {
    var b = document.getElementById('dl'); if (!b) return;
    var set = function (title, sub) { var x = b.querySelector('.t'); if (x) x.innerHTML = '<b>' + title + '</b><small>' + sub + '</small>'; };
    var done = function () { b.classList.add('done'); b.disabled = true; set('Карты скачаны', 'работают без интернета'); };
    window.MusicaMap.cachedCount().then(function (n) {
      var total = window.MusicaMap.total();
      if (n >= total) { done(); return; }
      b.onclick = function () {
        b.disabled = true;
        window.MusicaMap.downloadAll(function (d, t) { set('Скачиваю карты', d + ' из ' + t); }).then(done).catch(function () { b.disabled = false; set('Не вышло', 'проверьте интернет и нажмите ещё раз'); });
      };
    });
  }

  function geo() {
    var el = document.getElementById('geo'); if (!el) return;
    if (!navigator.geolocation) { el.className = 'note'; el.textContent = 'GPS недоступен на этом устройстве'; return; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      var la = pos.coords.latitude.toFixed(5), lo = pos.coords.longitude.toFixed(5);
      shipUpdate(pos.coords.longitude, pos.coords.latitude);
      el.textContent = la + ', ' + lo;
      document.getElementById('geoNote').textContent = 'Точность ≈ ' + Math.round(pos.coords.accuracy) + ' м. Назовите эти цифры по телефону.';
      var a = document.getElementById('geoLink'); a.href = 'geo:' + la + ',' + lo + '?q=' + la + ',' + lo; a.style.display = 'flex';
    }, function () { var ld = document.getElementById('lsD'); if (ld) ld.textContent = 'Не вижу GPS — включите геолокацию'; el.className = 'note'; el.style.padding = '12px 0 4px'; el.textContent = 'Не удалось определить. Включите геолокацию в настройках телефона.'; }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  }

  // ===== типографика: предлоги и числа не отрываются от следующего слова =====
  var HANG = /(^|[\s(«\u00a0])(а|в|во|и|к|ко|с|со|у|о|об|на|не|но|по|за|до|от|из|для|без|при) +/gi;
  function typoText(x) { return x.replace(/(^|\s)(по|из|кое)-(?=[а-яё])/gi, '$1$2-\u2060').replace(HANG, '$1$2\u00a0').replace(HANG, '$1$2\u00a0').replace(/(\d)–(?=\d)/g, '$1\u2060–\u2060').replace(/ —/g, '\u00a0—').replace(/(\d) +(?=(км|м|мин|минут[аы]?|ч|€|лир|МБ|года?|век)(?![а-яё]))/g, '$1\u00a0'); }
  function typo(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { if (n.parentNode.closest('.tk,script,textarea')) continue; var v = capNode(n, typoText(n.nodeValue)); if (v !== n.nodeValue) n.nodeValue = v; }
    if (root.querySelectorAll) Array.prototype.forEach.call(root.querySelectorAll('input[placeholder]'), function (i) { i.placeholder = up(i.placeholder); });
  }
  // Подписи и значения — с большой буквы: первый текст в своём блоке (не середина фразы)
  function up(x) { return x.replace(/^(\s*)([а-яё])/, function (m, s, c) { return s + c.toUpperCase(); }); }
  function capNode(n, v) {
    if (!/^\s*[а-яё]/.test(v)) return v;
    for (var s = n.previousSibling; s; s = s.previousSibling) if ((s.textContent || '').trim()) return v;
    return up(v);
  }
  if (window.MutationObserver) new MutationObserver(function (list) { list.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (x) { if (x.nodeType === 1) typo(x); }); }); }).observe(app, { childList: true, subtree: true });

  // ===== маршрутизация =====
  function setNav(tab) {
    Array.prototype.forEach.call(document.querySelectorAll('.nav a[data-tab]'), function (a) {
      var on = a.getAttribute('data-tab') === tab; a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }
  function route() {
    var h = location.hash.replace(/^#\/?/, ''), parts = h.split('/'), r = parts[0] || '';
    if (r === 'city' && !parts[2]) { location.replace('#/port/' + parts[1]); return; } // хаб гида теперь — страница дня
    var html, tab = 'today';
    if (r === 'port') { html = port(parts[1]); tab = 'days'; }
    else if (r === 'days') { html = programme(); tab = 'days'; }
    else if (r === 'back') html = back(parts[1]);
    else if (r === 'lost') { html = lost(); tab = 'help'; }
    else if (r === 'help' || r === 'contacts') { html = parts[1] ? situation(parts[1]) : help(); tab = 'help'; }
    else if (r === 'show') { html = HP.show(parts[1]); tab = 'help'; }
    else if (r === 'med') { html = HP.med(); tab = 'help'; }
    else if (r === 'maps') { var tp = todayPort(); html = EX.maps(tp && tp.id) + dlHtml(); tab = 'maps'; }
    else if (r === 'plan') { html = EX.plan(parts[1], parts[2]); tab = 'ship'; }
    else if (r === 'near' && byId(parts[1])) { html = HP.near(parts[1]); tab = 'days'; }
    else if (r === 'map') { html = mapPage(parts[1], parts[2], parts[3]); tab = parts[3] === 'ship' || parts[3] === 'health' ? 'help' : 'maps'; }
    else if (r === 'ship' && OB) { html = OB.ship(); tab = 'ship'; }
    else if (r === 'prep' && OB) { html = OB.prep(); }
    else if (r === 'hotel' && HT && HT.has(parts[1])) { html = HT.page(parts[1]); tab = 'days'; }
    else if (r === 'mine' && MI) { html = MI.minePage(); tab = 'ship'; }
    else if (r === 'spend' && MI) { html = MI.spendPage(); tab = 'ship'; }
    else if (r === 'daily' && window.Daily) { html = window.Daily.page(); tab = 'ship'; }
    else if (r === 'card' && window.Daily) { html = window.Daily.card(); tab = 'ship'; }
    else if (r === 'decks' && window.Decks) { html = window.Decks.page(parts[1]); tab = 'ship'; }
    else if (r === 'city' || r === 'story' || r === 'place') { html = '<p class="note pad" style="padding-top:20px">Загружаю гид…</p>'; tab = 'days'; }
    else html = today();
    app.innerHTML = html; window.scrollTo(0, 0); setNav(tab);
    if (r === 'story' || r === 'place') { var sh = location.hash; window.MusicaGuide.data(parts[1]).then(function (g) { var h = window.Stories.place(g, parts[2]); if (location.hash === sh && h) { app.innerHTML = h; typo(app); window.scrollTo(0, 0); } }); }
    if (r === 'city') { var hh = location.hash; window.MusicaGuide.html(parts[1], D.ports, parts[2]).then(function (g) { if (location.hash === hh) { app.innerHTML = g; typo(app); openPlace(parts[3]); } }); }
    if (r === 'port') portAfter(parts[1]);
    if (r === '') todayAfter();
    if (r === 'lost') geo();
    if (r === 'map') mapInit(parts[1], parts[2], parts[3], parts[4]);
    if (r === 'near') HP.nearInit(parts[1]);
    if (r === 'plan' && parts[1]) EX.planAfter();
    if (document.getElementById('offl')) { dlInit(); offlineAsk('STATUS'); offlWatch(); }
    tick();
  }

  function openPlace(id) {
    var t = id && document.getElementById('pl-' + id);
    if (t) { t.open = true; t.scrollIntoView({ block: 'start' }); }
  }

  function tick() {
    clearTimeout(timer);
    var el = document.querySelector('[data-ring]');
    if (el) { var html = ticketHtml(byId(el.getAttribute('data-ring')), location.hash.indexOf('#/back') === 0); if (!html) el.remove(); else if (html !== el.outerHTML) el.outerHTML = html; }
    timer = setTimeout(tick, 1000);
  }

  function net() { var n = document.querySelector('[data-net]'); if (n) n.outerHTML = netChip(); }
  window.addEventListener('online', net); window.addEventListener('offline', net);
  Array.prototype.forEach.call(document.querySelectorAll('.nav [data-ico]'), function (b) { b.insertAdjacentHTML('afterbegin', I(b.getAttribute('data-ico'), 23, 1.9)); });
  // Переход по ссылке — экран сверху; «назад» (кнопка в приложении или телефона) — туда же, где были в списке
  var navs = 0, scrollMem = {}, lastY = 0, curHash = location.hash, viaLink = false;
  window.addEventListener('scroll', function () { lastY = window.scrollY; }, { passive: true });
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="#"]'); if (a && !a.hasAttribute('data-back')) viaLink = true; }, true);
  window.addEventListener('hashchange', function () {
    scrollMem[curHash] = lastY; curHash = location.hash;
    var back = !viaLink, y = scrollMem[curHash]; viaLink = false; navs++;
    route();
    if (back && y) [0, 350, 900].forEach(function (ms) { setTimeout(function () { if (location.hash === curHash) window.scrollTo(0, y); }, ms); });
  });
  // «Назад» на экране места: туда, откуда пришли; если открыли по ссылке — на страницу порта
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-back]'); if (a && navs > 0) { e.preventDefault(); history.back(); } });
  route();
  checkTrip();
  window.addEventListener('online', checkTrip);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checkTrip(); });

  // Обновления и офлайн-статус. Новая версия приложения ставится только по кнопке (чтобы время посадки не подменилось молча в поездке).
  // ===== Окно «Добавьте на главный экран»: при открытии ссылки в браузере, не в установленном приложении =====
  var instEvt = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); instEvt = e; var b = document.getElementById('in-go'); if (b) b.hidden = false; });
  window.addEventListener('appinstalled', function () { closeInst(); });
  function closeInst() { var m = document.getElementById('inst'); if (m) m.remove(); }
  var SV_SHARE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  var SV_ADD = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  var SV_DOTS = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';
  function instSheet(force) {
    if (standalone() || document.getElementById('inst')) return;
    // показываем один раз; потом — только по кнопке «Как это сделать» на главном экране
    var seen = false; try { seen = !!localStorage.getItem('inst-seen'); localStorage.setItem('inst-seen', Date.now()); } catch (e) {}
    if (seen && !force) return;
    var st = function (n, html) { return '<li><i>' + n + '</i><span>' + html + '</span></li>'; }, body, act = '';
    if (INAPP) {
      body = '<h2>Откройте в ' + (IOS ? 'Safari' : 'Chrome') + '</h2><p>Сейчас ссылка открыта внутри мессенджера: отсюда приложение не сохранится и без интернета не откроется.</p><ol>' +
        (IOS ? st(1, 'Нажмите «…» или значок компаса в углу экрана') + st(2, 'Выберите <b>«Открыть в Safari»</b>') : st(1, 'Нажмите ' + SV_DOTS + ' в углу экрана') + st(2, 'Выберите <b>«Открыть в Chrome»</b> или «в браузере»')) +
        st(3, 'Там появится подсказка, как добавить на главный экран') + '</ol>';
      act = '<button type="button" class="b1" id="in-copy">Скопировать ссылку</button>';
    } else if (IOS) {
      body = '<h2>Добавьте на экран «Домой»</h2><p>Так приложение будет работать в порту и на лайнере без интернета.</p><ol>' +
        st(1, 'Нажмите <b>«Поделиться»</b> ' + SV_SHARE + ' внизу экрана. Нет такого значка — нажмите «…», затем «Поделиться»') +
        st(2, 'Пролистайте вниз и выберите <b>«На экран „Домой“»</b> ' + SV_ADD) +
        st(3, 'Нажмите <b>«Добавить»</b>') +
        st(4, 'Откройте приложение <b>с новой иконки</b>, пока есть интернет, и дождитесь строки «Офлайн: всё скачано»') + '</ol>';
    } else {
      body = '<h2>Установите на телефон</h2><p>Так приложение будет работать в порту и на лайнере без интернета.</p><ol>' +
        st(1, 'Нажмите ' + SV_DOTS + ' в правом верхнем углу браузера') +
        st(2, 'Выберите <b>«Установить приложение»</b> или <b>«Добавить на главный экран»</b>') +
        st(3, 'Откройте приложение <b>с новой иконки</b>, пока есть интернет') + '</ol>';
      act = '<p class="in-why" id="in-why" hidden>Этот браузер не ставит приложение кнопкой — сделайте по шагам выше через меню ' + SV_DOTS + '. Если пункта «Установить» нет, подойдёт «Добавить на главный экран».</p><button type="button" class="b1" id="in-go">Установить</button>';
    }
    var m = document.createElement('div'); m.id = 'inst'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = '<div class="in-bg"></div><section class="in-sh">' + body + act + '<button type="button" class="b2" id="in-later">Понятно</button></section>';
    document.body.appendChild(m);
    var bye = closeInst;
    m.querySelector('.in-bg').onclick = bye; document.getElementById('in-later').onclick = bye;
    var go = document.getElementById('in-go'), manual = function () {
      // браузер не дал поставить кнопкой (Samsung, Яндекс, телефон без Google, окно уже отклоняли) — показываем путь через меню
      var ol = document.querySelector('#inst ol'); if (ol) { ol.classList.add('in-hl'); ol.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      if (go) { go.hidden = true; }
      var p = document.getElementById('in-why'); if (p) p.hidden = false;
    };
    if (go) go.onclick = function () {
      if (!instEvt) return manual();
      var ev = instEvt; instEvt = null;
      try { ev.prompt(); } catch (e) { return manual(); }
      ev.userChoice.then(function (r) { if (r.outcome === 'accepted') closeInst(); else manual(); }, manual);
    };
    var cp = document.getElementById('in-copy'); if (cp) cp.onclick = function () {
      var u = location.origin + location.pathname;
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { cp.textContent = 'Скопировано — вставьте в ' + (IOS ? 'Safari' : 'Chrome'); }, function () { cp.textContent = u; });
    };
  }
  window.AppInstall = instSheet;
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-inst]')) instSheet(true); });
  setTimeout(function () { if (!/[?&]now=/.test(location.search)) instSheet(); }, 1200);
  var swWanted = false;
  function banner(html, id) {
    var b = document.getElementById(id); if (!b) { b = document.createElement('div'); b.id = id; b.className = 'h-banner'; document.body.appendChild(b); }
    b.innerHTML = html; return b;
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    var offer = function (w) {
      var b = banner('<span>Есть новая версия приложения</span><button type="button">Обновить</button>', 'upd');
      b.querySelector('button').onclick = function () { swWanted = true; b.querySelector('button').disabled = true; w.postMessage('SKIP_WAITING'); };
    };
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', function () {
        var w = reg.installing; if (!w) return;
        w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
      });
    }).catch(function () {});
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (swWanted) location.reload(); });
    navigator.serviceWorker.addEventListener('message', function (e) {
      var d = e.data; if (!d || d.type !== 'offline-status') return;
      var el = document.getElementById('offl'); if (!el || noOffline()) return;
      if (d.missing === 0) { el.className = 'off-st ok'; el.innerHTML = 'Офлайн: всё скачано, работает без интернета' + (IOS && !standalone() ? '. Это в Safari; если откроете с иконки на экране «Домой», там скачайте ещё раз.' : ''); }
      else { el.className = 'off-st bad'; el.innerHTML = 'Не всё скачано для офлайна (не хватает ' + d.missing + ' файлов). <button type="button" id="offRetry">Докачать</button>'; document.getElementById('offRetry').onclick = function () { this.disabled = true; this.textContent = 'Качаю…'; offlineAsk('RETRY'); }; }
    });
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  }
  function offlineAsk(msg) {
    if (!('serviceWorker' in navigator)) return;
    var guides = D.ports.filter(hasGuide).map(function (p) { return p.id; });
    navigator.serviceWorker.ready.then(function (reg) { if (reg.active) reg.active.postMessage({ cmd: msg, guides: guides }); });
  }
  // Нет ответа от офлайн-кэша за 20 с — не держать вечное «Проверяю…»
  function offlWatch() {
    var el0 = document.getElementById('offl');
    setTimeout(function () { var el = document.getElementById('offl'); if (el && el === el0 && !/ok|bad/.test(el.className)) { el.className = 'off-st bad'; el.innerHTML = 'Офлайн ещё не готов. Откройте приложение с интернетом и подождите минуту. <button type="button" id="offRetry2">Проверить</button>'; document.getElementById('offRetry2').onclick = function () { location.reload(); }; } }, 20000);
  }
  window.APP_OFFLINE_ASK = offlineAsk;
  offlineAsk('STATUS'); // сразу докачать гиды своей поездки
  // тестовое время из адреса — не прятать: закладка с ?now= иначе даст правдоподобно неверный таймер
  if (override !== null) document.body.classList.add('testing');
  if (override !== null) banner('<span>ТЕСТОВОЕ ВРЕМЯ: ' + esc(new Date(now()).toISOString().slice(0, 16).replace('T', ' ')) + ' UTC</span>', 'testnow');
})();
