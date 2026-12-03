// «Как читать программу дня MSC»: программа на борту на английском (и других языках), здесь — словарь с поиском, без сети.
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var G = [
    ['Время и порт', [
      ['All aboard', 'Последнее время возвращения на борт', 'Главная строка дня. Опоздаете — лайнер не ждёт.'],
      ['Ship time / Local time', 'Время на лайнере / местное время', 'Иногда они расходятся. Ориентируйтесь на время лайнера.'],
      ['Set your clocks forward / back one hour', 'Переведите часы на час вперёд / назад', 'Обычно ночью. Утром проверьте телефон.'],
      ['Arrival / Departure', 'Прибытие / отплытие', ''],
      ['Port of call', 'Порт захода', ''],
      ['At sea / Sea day', 'День в море', ''],
      ['Tender / Tender boat', 'Переправа на берег на шлюпках', 'Нужен талон: берут в указанном месте заранее.'],
      ['Gangway', 'Трап, выход с лайнера', 'Номер палубы выхода пишут рядом.'],
      ['Shore excursions', 'Экскурсии на берегу', ''],
      ['Port talk / Port presentation', 'Рассказ о следующем порте', ''],
      ['Embarkation / Disembarkation', 'Посадка / высадка', ''],
      ['Muster drill / Safety drill', 'Учения по безопасности', 'Обязательны для всех.'],
      ['Sunrise / Sunset', 'Восход / закат', '']
    ]],
    ['Ужин и дресс-код', [
      ['1st sitting / 2nd sitting', 'Первая / вторая смена ужина', 'Ваша смена — в «Моя каюта».'],
      ['Early / Late dinner', 'Ранний / поздний ужин', 'То же, что смены.'],
      ['Gala night / Gala dinner', 'Гала-вечер', 'Нарядная одежда: платье, костюм.'],
      ['Dress code: Elegant', 'Дресс-код: нарядно', ''],
      ['Dress code: Casual', 'Дресс-код: повседневно', ''],
      ['White night / White party', 'Белая вечеринка', 'Приходят в белом.'],
      ['Captain’s cocktail / Welcome cocktail', 'Коктейль с капитаном / приветственный коктейль', ''],
      ['Buffet', 'Шведский стол', ''],
      ['À la carte', 'По меню', ''],
      ['Specialty restaurant', 'Ресторан за доплату', '']
    ]],
    ['Развлечения', [
      ['Show / Showtime', 'Шоу / начало шоу', 'Хорошие места занимают минут за 15–20.'],
      ['Doors open', 'Вход открывается', ''],
      ['Deck party / Pool party', 'Вечеринка на палубе / у бассейна', ''],
      ['Sail-away party', 'Вечеринка при отплытии', ''],
      ['Live music', 'Живая музыка', ''],
      ['Dance class / Line dance', 'Урок танцев / танцы в линию', ''],
      ['Trivia / Quiz', 'Викторина', 'Обычно на английском.'],
      ['Bingo', 'Бинго, лото', 'Платно.'],
      ['Karaoke', 'Караоке', ''],
      ['Stretching / Aqua gym / Zumba', 'Растяжка / аквааэробика / зумба', ''],
      ['Tournament', 'Турнир', ''],
      ['Kids Club / Teens Club', 'Детский / подростковый клуб', ''],
      ['Adults only / 18+', 'Только для взрослых', '']
    ]],
    ['Деньги и запись', [
      ['Free / Complimentary', 'Бесплатно', ''],
      ['Fee applies / At extra cost', 'Платно', 'Спишут с круизной карты.'],
      ['Reservation required / Book in advance', 'Нужна запись заранее', ''],
      ['Happy hour', 'Скидки на напитки', ''],
      ['2 for 1 / Buy one get one', 'Два по цене одного', ''],
      ['Sale / Special offer / -50%', 'Распродажа / акция', ''],
      ['Drinks package', 'Пакет напитков', ''],
      ['Last call', 'Последний заказ перед закрытием', ''],
      ['Onboard account / Statement', 'Счёт каюты / выписка', 'Сверьте с «Мои расходы».']
    ]],
    ['Места на лайнере', [
      ['Reception / Guest Services', 'Ресепшен, служба гостей', 'Палуба 5.'],
      ['Excursion desk', 'Стойка экскурсий', ''],
      ['Atrium', 'Атриум, центральный холл', ''],
      ['Theatre', 'Театр', ''],
      ['Lounge / Bar', 'Лаунж / бар', ''],
      ['Pool deck', 'Палуба с бассейном', ''],
      ['Forward / Aft / Midship', 'Нос / корма / середина', ''],
      ['Port side / Starboard side', 'Левый / правый борт', 'Если смотреть на нос.'],
      ['Lost and found', 'Бюро находок', 'На ресепшене.'],
      ['Medical centre', 'Медицинский центр', 'Платно, нужна страховка.']
    ]]
  ];
  function page() {
    return window.Help.top('Программа дня MSC', '#/ship', 'Как читать') +
      '<p class="intro">Программу на завтра MSC даёт вечером: в приложении MSC for Me и обычно на бумаге в каюте. Она на английском — ниже слова, которые в ней встречаются. Спросите на ресепшене, нет ли программы на русском.</p>' +
      '<div class="dl-find"><input type="search" id="dl-q" placeholder="Найти слово, например: gala" aria-label="Поиск по словарю"></div>' +
      '<p class="note pad" id="dl-none" hidden>Такого слова нет. Покажите строку сопровождающему.</p>' +
      G.map(function (g) {
        return '<section class="dl-g"><h2>' + esc(g[0]) + '</h2>' + g[1].map(function (t) {
          return '<div class="dl-t" data-q="' + esc((t[0] + ' ' + t[1]).toLowerCase()) + '"><b>' + esc(t[0]) + '</b><span>' + esc(t[1]) + '</span>' + (t[2] ? '<small>' + esc(t[2]) + '</small>' : '') + '</div>';
        }).join('') + '</section>';
      }).join('') +
      '<a class="cta" href="#/mine" style="margin-top:18px"><span><b>Нашли интересное?</b><small>Запишите время в «Мой план»</small></span></a>';
  }
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'dl-q') return;
    var q = e.target.value.trim().toLowerCase(), any = false;
    Array.prototype.forEach.call(document.querySelectorAll('.dl-t'), function (el) { var ok = !q || el.getAttribute('data-q').indexOf(q) > -1; el.hidden = !ok; if (ok) any = true; });
    Array.prototype.forEach.call(document.querySelectorAll('.dl-g'), function (s) { s.hidden = !s.querySelector('.dl-t:not([hidden])'); });
    document.getElementById('dl-none').hidden = any;
  });
  // ===== «Где что написано»: круизная карта и форма посадки (своя схема, пример данных) =====
  function n(i) { return '<i class="cd-n">' + i + '</i>'; }
  function card() {
    var CARD = [
      ['Имя и фамилия', 'Как в паспорте.'],
      ['Лайнер и даты круиза', ''],
      ['Палуба и каюта', 'Deck — ваша палуба, Cab No — номер каюты.'],
      ['Место сбора (Assembly Station)', 'Буква. Сюда идти по сигналу тревоги. Есть и в форме посадки.'],
      ['Ресторан для ужина', 'Название ресторана и его палуба (Deck).'],
      ['Время ужина и стол', 'Seating — ваша смена, Table — номер стола. Если стоит MyChoice — ужин в любое время, без смены. Запишите в «Моя каюта».'],
      ['Internet ID', 'Номер для входа в интернет на борту, если купите пакет.']
    ];
    var FORM = [
      ['Booking number', 'Номер брони: нужен для MSC for Me и на ресепшене.'],
      ['Cabin', 'Номер каюты.'],
      ['Assembly Station', 'Место сбора — буква.'],
      ['Check-in time', 'Окно регистрации в порту: приходите вовремя, иначе могут не пустить.'],
      ['Itinerary', 'На второй странице — маршрут и время в портах.'],
      ['Luggage tags', 'Последние страницы — бирки на чемоданы.']
    ];
    var list = function (a) { return '<ol class="cd-list">' + a.map(function (x, i) { return '<li>' + n(i + 1) + '<span><b>' + esc(x[0]) + '</b>' + (x[1] ? '<small>' + esc(x[1]) + '</small>' : '') + '</span></li>'; }).join('') + '</ol>'; };
    return window.Help.top('Где что написано', '#/ship', 'Круизная карта и билет') +
      '<p class="intro">Круизную карту выдают на борту: обычно она ждёт в конверте у двери каюты. Это ключ от каюты, пропуск на берег и обратно и кошелёк на лайнере. Носите её с собой всегда.</p>' +
      '<h2 class="cd-h">Круизная карта</h2>' +
      '<p class="cd-sample"><b>Образец:</b> карта с другого лайнера MSC (MSC Seaview, 2022), личные данные скрыты. На вашей будет MSC Orchestra, ваши даты, каюта и ресторан — ищите те же английские слова.</p>' +
      '<div class="cd-photo"><img src="img/orchestra/cruise-card.jpg" alt="Круизная карта MSC">' +
        '<i class="cd-n cd-pin" style="left:3%;top:67%">1</i><i class="cd-n cd-pin" style="left:55%;top:43%">2</i><i class="cd-n cd-pin" style="left:3%;top:83%">3</i><i class="cd-n cd-pin" style="left:37%;top:80%">4</i><i class="cd-n cd-pin" style="left:50%;top:62%">5</i><i class="cd-n cd-pin" style="left:88%;top:74%">6</i><i class="cd-n cd-pin" style="left:96%;top:92%">7</i></div>' +
      '' + list(CARD) +
      '<h2 class="cd-h">Как пополнить карту наличными</h2>' +
      '<p class="intro">Нужно, если при регистрации вы не привязали банковскую карту. Пополняют в терминале MSC (на нём написано Activation Point), обычно он стоит возле ресепшена. Меню можно переключить на русский.</p>' +
      '<div class="cd-video"><video controls playsinline preload="none" poster="img/orchestra/card-topup.jpg" src="img/orchestra/card-topup.mp4" aria-label="Видео: пополнение круизной карты в терминале"></video></div>' +
      '<p class="note pad">Видео снято на другом лайнере MSC, без звука. Счёт там в долларах, на MSC Orchestra в Средиземном море — в евро.</p>' +
      '<ol class="cd-list">' + ['Приложите круизную карту к ридеру справа от экрана.', 'На экране появятся ваше имя и баланс. Нажмите «Внести».', 'Выберите валюту.', 'Вставьте купюры в приёмник под экраном. Монеты тоже принимает.', 'Проверьте новый баланс и нажмите «Завершить».', 'Заберите чек и сохраните до конца круиза.'].map(function (t, i) { return '<li>' + n(i + 1) + '<span><b>' + esc(t) + '</b></span></li>'; }).join('') + '</ol>' +
      '<p class="note pad">Что не потратите, вернут в последний день круиза — так написано на экране терминала. Свои траты удобно записывать в «Мои расходы».</p>' +
      '<h2 class="cd-h">Круизный билет (форма посадки)</h2>' +
      '<p class="intro">Один PDF от MSC: первая страница — форма посадки (Embarkation Form), дальше маршрут и багажные бирки. Распечатайте все страницы.</p>' +
      '<div class="cd-form" aria-label="Пример формы посадки"><div class="cd-ft">EMBARKATION FORM</div>' +
        '<div class="cd-row">' + n(1) + '<span>BOOKING NUMBER</span><b>00000000</b></div>' +
        '<div class="cd-row"><span>Ship</span><b>MSC Orchestra</b></div>' +
        '<div class="cd-row">' + n(2) + '<span>Cabin</span><b>9200</b></div>' +
        '<div class="cd-row">' + n(3) + '<span>Assembly Station</span><b>H</b></div>' +
        '<div class="cd-row"><span>Embarkation Date</span><b>09/12/2026</b></div>' +
        '<div class="cd-row">' + n(4) + '<span>CHECK-IN TIME</span><b>opens 12:00, closes within 1 hour</b></div>' +
        '<div class="cd-row cd-more">' + n(5) + '<span>Стр. 2: Itinerary</span>' + n(6) + '<span>Стр. 3+: Luggage tags</span></div></div>' + list(FORM) +
      '<a class="cta" href="#/ship" style="margin-top:18px"><span><b>Переписать в «Моя каюта»</b><small>Каюта, бронь, место сбора, ужин</small></span></a>';
  }
  window.Daily = { page: page, card: card };
})();
