// «Помощь», «Показать местному», «Карточка для врача» и «Рядом со мной». Всё работает без интернета.
// Личные данные (карточка, отметки «был здесь») хранятся только в этом телефоне (localStorage).
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function I(n, s, w) { return window.UI ? window.UI.icon(n, s, w) : ''; }
  function D() { return window.APP_DATA; }
  function key(k) { return 'trip.' + k + '.' + (D().tripId || D().ship); }
  function load(k) { try { return JSON.parse(localStorage.getItem(key(k)) || '{}') || {}; } catch (e) { return {}; } }
  function save(k, v) { try { localStorage.setItem(key(k), JSON.stringify(v)); } catch (e) {} }
  function tel(p) { return String(p).replace(/[^\d+]/g, ''); }
  function top(title, back, kick) {
    return '<div class="top2">' + (back ? '<a class="rb" href="' + back + '" aria-label="Назад">' + I('back', 22, 2) + '</a>' : '') + '<div>' + (kick ? '<div class="kick">' + esc(kick) + '</div>' : '') + '<h1>' + esc(title) + '</h1></div></div>';
  }
  function link(href, ico, title, sub) { return '<a class="cta" href="' + href + '">' + I(ico, 24, 1.8) + '<span><b>' + title + '</b><small>' + sub + '</small></span>' + I('arrow', 20, 2) + '</a>'; }
  function guideWho() { var c = D().contacts; return c.guideRole === 'сопровождающий' ? { dat: 'сопровождающему', nom: 'сопровождающий' } : { dat: 'сопровождающей', nom: 'сопровождающая' }; }
  function callBtn() { var c = D().contacts; return '<a class="btn call" href="tel:' + tel(c.guidePhone) + '">' + I('phone', 20, 2) + 'Позвонить ' + (c.guideRole === 'сопровождающий' ? 'сопровождающему' : 'сопровождающей') + '</a>'; }

  // ===== ситуации =====
  var CASES = [
    { id: 'late', ico: 'ship', title: 'Опаздываю на лайнер', sub: 'или он уже ушёл' },
    { id: 'ill', ico: 'sos', title: 'Заболел или травма', sub: 'врач, страховка, аптека' },
    { id: 'passport', ico: 'ticket', title: 'Пропал паспорт', sub: 'потерян или украден' },
    { id: 'money', ico: 'alert', title: 'Пропали деньги, карта или телефон', sub: 'что заблокировать' }
  ];
  function steps(list) {
    return '<ol class="steps2">' + list.map(function (x, i) { return '<li><span class="n">' + (i + 1) + '</span><span>' + x + '</span></li>'; }).join('') + '</ol>';
  }
  function situation(id, ctx) {
    var c = CASES.filter(function (x) { return x.id === id; })[0]; if (!c) return null;
    var who = guideWho(), h = top(c.title, '#/help');
    if (id === 'late') {
      h += steps(['<b>Сразу звоните ' + who.dat + '</b>, не дожидаясь времени отхода.', '<b>Берите такси</b> и покажите водителю фразу «в порт».', '<b>Если лайнер ушёл</b> — идите в порт или терминал и найдите портового агента MSC. Его телефон обычно печатают в программе дня: сфотографируйте её утром.', '<b>Паспорт, деньги и телефон</b> берите на берег каждый раз: дорога до следующего порта будет за свой счёт.']);
      h += '<div class="pad gap">' + callBtn() + '</div>' + (ctx.ship || '') + link('#/show/' + ctx.lang, 'chat', 'Показать водителю', 'фразы на местном языке');
    }
    if (id === 'ill') {
      h += steps(['<b>Опасно для жизни</b> (боль в груди, потеря сознания, сильное кровотечение) — звоните <b>112</b>. На лайнере — на ресепшен.', '<b>До визита к врачу позвоните в страховую</b> по номеру из полиса: иначе расходы могут не возместить.', '<b>На лайнере есть медцентр</b>, приём платный. Часы — в программе дня.', '<b>Сохраняйте все чеки и справки</b> — для возмещения.', '<b>Сообщите ' + who.dat + '.</b>']);
      h += '<div class="pad gap"><a class="x-112 flat" href="tel:112">' + I('phone', 22, 2) + '<span><b>112</b><small>экстренная помощь</small></span></a>' + callBtn() + '</div>';
      h += link('#/med', 'info', 'Карточка для врача', 'аллергии, лекарства, номер страховой');
      if (ctx.health) h += link(ctx.health, 'map', 'Аптеки и врачи на карте', ctx.city + ' · без интернета');
      h += link('#/show/' + ctx.lang, 'chat', 'Сказать врачу или в аптеке', 'фразы на местном языке');
    }
    if (id === 'passport') {
      h += steps(['<b>Проверьте</b> сейф в каюте, сумку, куртку. На лайнере спросите на ресепшене.', '<b>Сообщите ' + who.dat + '.</b>', '<b>На берегу идите в полицию</b>, заявите о пропаже и возьмите копию заявления.', '<b>Позвоните в консульство Беларуси</b>: для возвращения домой оформляют свидетельство на возвращение. Список документов и сбор назовут там; понадобятся ваши фото и копия паспорта.']);
      h += '<div class="g-tip mx">' + I('info', 20, 1.8) + '<div><b>Сделайте сейчас</b><span>Сфотографируйте разворот паспорта с фото и визы. Снимок остаётся в телефоне.</span></div></div>';
      h += '<div class="pad gap">' + callBtn() + '</div>' + (ctx.embassies || '') + link('#/show/' + ctx.lang, 'chat', 'Сказать в полиции', 'фразы на местном языке');
    }
    if (id === 'money') {
      h += steps(['<b>Банковская карта:</b> заблокируйте в приложении банка или по номеру банка. Запишите этот номер заранее, отдельно от карты.', '<b>Круизная карта:</b> сразу на ресепшен — старую заблокируют и выдадут новую.', '<b>Телефон:</b> попробуйте позвонить на него, затем заблокируйте SIM у оператора. Номер ' + who.dat + ' запишите ещё и на бумаге.', '<b>Кража:</b> заявите в полицию и возьмите копию — пригодится для страховой.']);
      h += '<div class="pad gap">' + callBtn() + '</div>' + link('#/show/' + ctx.lang, 'chat', 'Сказать в полиции', 'фразы на местном языке');
    }
    return h;
  }
  function casesHtml() {
    return '<div class="tiles">' + CASES.map(function (c) { return '<a href="#/help/' + c.id + '">' + I(c.ico, 24, 1.8) + '<b>' + c.title + '</b><small>' + c.sub + '</small></a>'; }).join('') + '</div>';
  }

  // ===== показать местному =====
  var LANGS = { tr: 'Турецкий', el: 'Греческий', it: 'Итальянский' };
  var RU = ['Помогите, пожалуйста', 'Я не знаю дороги. Помогите, пожалуйста', 'Позвоните по этому номеру, пожалуйста', 'Вызовите мне такси, пожалуйста', 'Включите, пожалуйста, счётчик', 'Покажите на карте, пожалуйста', 'Напишите это, пожалуйста', 'Мне нужен врач', 'Вызовите скорую помощь', 'Где ближайшая аптека?', 'Где полиция?', 'У меня украли паспорт', 'Где туалет?', 'Сколько это стоит?', 'Можно оплатить картой?'];
  var TX = {
    tr: ['Yardım edin, lütfen.', 'Yolu bilmiyorum. Bana yardım eder misiniz, lütfen?', 'Lütfen bu numarayı arayın.', 'Bana bir taksi çağırır mısınız, lütfen?', 'Taksimetreyi açar mısınız, lütfen?', 'Haritada gösterir misiniz, lütfen?', 'Bunu yazar mısınız, lütfen?', 'Doktora ihtiyacım var.', 'Lütfen ambulans çağırın.', 'En yakın eczane nerede?', 'Polis karakolu nerede?', 'Pasaportum çalındı.', 'Tuvalet nerede?', 'Bu ne kadar?', 'Kartla ödeyebilir miyim?'],
    el: ['Βοήθεια, παρακαλώ.', 'Δεν ξέρω τον δρόμο. Μπορείτε να με βοηθήσετε, παρακαλώ;', 'Καλέστε αυτόν τον αριθμό, παρακαλώ.', 'Μπορείτε να μου καλέσετε ένα ταξί, παρακαλώ;', 'Βάλτε το ταξίμετρο, παρακαλώ.', 'Μπορείτε να μου δείξετε στον χάρτη, παρακαλώ;', 'Μπορείτε να το γράψετε, παρακαλώ;', 'Χρειάζομαι γιατρό.', 'Καλέστε ασθενοφόρο, παρακαλώ.', 'Πού είναι το πιο κοντινό φαρμακείο;', 'Πού είναι η αστυνομία;', 'Μου έκλεψαν το διαβατήριο.', 'Πού είναι η τουαλέτα;', 'Πόσο κάνει αυτό;', 'Μπορώ να πληρώσω με κάρτα;'],
    it: ['Aiuto, per favore.', 'Non conosco la strada. Mi può aiutare, per favore?', 'Può chiamare questo numero, per favore?', 'Mi può chiamare un taxi, per favore?', 'Può accendere il tassametro, per favore?', 'Me lo può mostrare sulla mappa, per favore?', 'Lo può scrivere, per favore?', 'Ho bisogno di un medico.', 'Chiamate un’ambulanza, per favore.', 'Dov’è la farmacia più vicina?', 'Dov’è la polizia?', 'Mi hanno rubato il passaporto.', 'Dov’è il bagno?', 'Quanto costa?', 'Posso pagare con la carta?']
  };
  var SAY = {
    tr: ['Ярды́м эди́н, лю́тфен.', 'Йолу́ би́лмийорум. Бана́ ярды́м эде́р мисини́з, лю́тфен?', 'Лю́тфен бу нумарайы́ арайы́н.', 'Бана́ бир такси́ чаыры́р мысыны́з, лю́тфен?', 'Таксиметрейи́ ача́р мысыны́з, лю́тфен?', 'Харитада́ гёстери́р мисини́з, лю́тфен?', 'Буну́ яза́р мысыны́з, лю́тфен?', 'Доктора́ ихтияджы́м вар.', 'Лю́тфен амбула́нс чаыры́н.', 'Эн якы́н эджзане́ не́реде?', 'Поли́с караколу́ не́реде?', 'Пасапорту́м чалынды́.', 'Туале́т не́реде?', 'Бу не када́р?', 'Картла́ ёдейебили́р мийи́м?'],
    el: ['Вои́тхья, паракало́.', 'Дэн ксэ́ро тон дро́мо. Бори́те на мэ воитхи́сэте, паракало́?', 'Калэ́стэ афто́н тон аритхмо́, паракало́.', 'Бори́те на му калэ́сэте э́на такси́, паракало́?', 'Ва́лтэ то такси́метро, паракало́.', 'Бори́те на му ди́ксэте стон ха́рти, паракало́?', 'Бори́те на то гра́псэте, паракало́?', 'Хрия́зомэ ятро́.', 'Калэ́стэ астхэнофо́ро, паракало́.', 'Пу и́нэ то пьо кондино́ фармаки́о?', 'Пу и́нэ и астиноми́а?', 'Му э́клепсан то дьявати́рио.', 'Пу и́нэ и туалэ́та?', 'По́со ка́ни афто́?', 'Боро́ на плиро́со мэ ка́рта?'],
    it: ['Аю́то, пэр фаво́рэ.', 'Нон коно́ско ла стра́да. Ми пуо́ аюта́рэ, пэр фаво́рэ?', 'Пуо́ кьяма́рэ куэ́сто ну́мэро, пэр фаво́рэ?', 'Ми пуо́ кьяма́рэ ун такси́, пэр фаво́рэ?', 'Пуо́ аччэ́ндэрэ иль тасса́метро, пэр фаво́рэ?', 'Мэ ло пуо́ мостра́рэ су́лла ма́ппа, пэр фаво́рэ?', 'Ло пуо́ скри́вэрэ, пэр фаво́рэ?', 'О бизо́ньо ди ун мэ́дико.', 'Кьяма́тэ унамбула́нца, пэр фаво́рэ.', 'Довэ́ ла фармачи́я пью вичи́на?', 'Довэ́ ла полици́я?', 'Ми а́нно руба́то иль пассапо́рто.', 'Довэ́ иль ба́ньо?', 'Куа́нто ко́ста?', 'По́ссо пага́рэ кон ла ка́рта?']
  };
  function sayBtn(local, ru, extra, read) { return '<button type="button" class="say" data-show-phrase data-local="' + esc(local) + '" data-ru="' + esc(ru) + '" data-ship="' + esc(extra || '') + '" data-say="' + esc(read || '') + '"><span><b>' + esc(ru) + '</b><small>' + esc(local) + '</small>' + (read ? '<small class="read">' + esc(read) + '</small>' : '') + '</span>' + I('arrow', 18, 2) + '</button>'; }
  function langOf(p) { return p && { 'Турция': 'tr', 'Греция': 'el', 'Италия': 'it' }[p.country]; }
  function show(lang) {
    if (!TX[lang]) lang = 'tr';
    var c = D().contacts, rides = [], seen = {};
    D().ports.forEach(function (p) { if (p.phrase && langOf(p) === lang && !seen[p.phrase.local]) { seen[p.phrase.local] = 1; rides.push(p.phrase); } });
    return top('Показать местному', '#/help') +
      '<p class="intro">Нажмите на фразу — она откроется на весь экран. Можно показать или прочитать вслух по-русски, значок ударения над гласной.</p>' +
      '<nav class="pills">' + Object.keys(LANGS).map(function (k) { return '<a class="' + (k === lang ? 'on' : '') + '" href="#/show/' + k + '">' + LANGS[k] + '</a>'; }).join('') + '</nav>' +
      (rides.length ? '<div class="lbl">Водителю</div><div class="says">' + rides.map(function (r) { return sayBtn(r.local, r.ru, D().ship, r.say); }).join('') + '</div>' : '') +
      '<div class="lbl">Любому прохожему</div><div class="says">' + TX[lang].map(function (t, i) { return sayBtn(t, RU[i], i === 2 ? tel(c.guidePhone) : '', SAY[lang][i]); }).join('') + '</div>';
  }

  // ===== карточка для врача =====
  // Свободный русский текст без интернета не перевести, поэтому частое выбирается из списка с готовым английским.
  var MED = [['sym', 'Что беспокоит сейчас', 'Complaint now', 'другое'], ['name', 'Имя латиницей', 'Full name', 'как в паспорте'], ['birth', 'Дата рождения', 'Date of birth', 'ДД.ММ.ГГГГ'], ['blood', 'Группа крови', 'Blood type', 'например, A(II) Rh+'], ['allergy', 'Аллергии', 'Allergies', 'другое — латиницей'], ['chronic', 'Болезни', 'Medical conditions', 'другое — латиницей'], ['drugs', 'Лекарства', 'Medication', 'название с упаковки латиницей'], ['policy', 'Номер полиса', 'Insurance policy', 'из страховки'], ['assist', 'Телефон страховой', 'Insurance assistance', '+…'], ['kin', 'Телефон близких', 'Emergency contact', '+375…']];
  var PICK = {
    sym: [['head', 'Болит голова', 'Headache'], ['chest', 'Боль в груди', 'Chest pain'], ['breath', 'Трудно дышать', 'Difficulty breathing'], ['pressure', 'Скачет давление', 'Blood pressure problem'], ['dizzy', 'Кружится голова', 'Dizziness'], ['faint', 'Терял сознание', 'Fainted'], ['stomach', 'Болит живот', 'Stomach pain'], ['nausea', 'Тошнота, рвота', 'Nausea / vomiting'], ['diarr', 'Понос', 'Diarrhoea'], ['fever', 'Температура', 'Fever'], ['throat', 'Болит горло', 'Sore throat'], ['cough', 'Кашель', 'Cough'], ['tooth', 'Болит зуб', 'Toothache'], ['back', 'Болит спина', 'Back pain'], ['fall', 'Упал, травма', 'Fall / injury'], ['cut', 'Порез, ожог', 'Cut / burn'], ['rash', 'Сыпь, отёк', 'Rash / swelling'], ['sea', 'Укачивает', 'Seasickness']],
    drugs: [['d-press', 'От давления', 'Blood pressure medication'], ['d-heart', 'От сердца', 'Heart medication'], ['d-blood', 'Разжижающие кровь', 'Blood thinners'], ['d-insulin', 'Инсулин', 'Insulin'], ['d-sugar', 'Таблетки от диабета', 'Diabetes tablets'], ['d-asthma', 'Ингалятор от астмы', 'Asthma inhaler'], ['d-thyroid', 'Гормоны щитовидной железы', 'Thyroid hormones'], ['d-epi', 'От эпилепсии', 'Anti-epileptic medication']],
    allergy: [['none', 'Аллергий нет', 'No known allergies'], ['penicillin', 'Пенициллин', 'Penicillin'], ['antibiotics', 'Другие антибиотики', 'Other antibiotics'], ['nsaid', 'Аспирин, ибупрофен', 'Aspirin / NSAIDs (ibuprofen)'], ['analgin', 'Анальгин', 'Metamizole (Analgin)'], ['anaesth', 'Обезболивающие уколы (лидокаин)', 'Local anaesthetics (lidocaine)'], ['iodine', 'Йод', 'Iodine'], ['latex', 'Латекс', 'Latex'], ['stings', 'Укусы ос и пчёл', 'Bee and wasp stings'], ['nuts', 'Орехи', 'Nuts'], ['seafood', 'Рыба и морепродукты', 'Fish and seafood'], ['milk', 'Молоко', 'Milk'], ['gluten', 'Глютен', 'Gluten']],
    chronic: [['hyper', 'Гипертония', 'High blood pressure (hypertension)'], ['hypo', 'Низкое давление', 'Low blood pressure'], ['ihd', 'Ишемическая болезнь сердца', 'Coronary heart disease'], ['mi', 'Был инфаркт', 'Previous heart attack'], ['arrh', 'Аритмия', 'Arrhythmia'], ['pacer', 'Кардиостимулятор', 'Pacemaker'], ['stroke', 'Был инсульт', 'Previous stroke'], ['dm1', 'Диабет 1 типа', 'Diabetes type 1'], ['dm2', 'Диабет 2 типа', 'Diabetes type 2'], ['asthma', 'Астма', 'Asthma'], ['copd', 'ХОБЛ', 'COPD (chronic lung disease)'], ['epilepsy', 'Эпилепсия', 'Epilepsy'], ['thyroid', 'Щитовидная железа', 'Thyroid disease'], ['ulcer', 'Язва или гастрит', 'Stomach ulcer / gastritis'], ['kidney', 'Болезнь почек', 'Kidney disease'], ['liver', 'Болезнь печени', 'Liver disease'], ['thrombo', 'Тромбоз', 'History of thrombosis'], ['thinners', 'Принимаю разжижающие кровь', 'Taking blood thinners'], ['preg', 'Беременность', 'Pregnancy']]
  };
  var MGROUPS = [['1', 'Что беспокоит сейчас', ['sym']], ['2', 'Обо мне', ['name', 'birth', 'blood']], ['3', 'Аллергии и болезни', ['allergy', 'chronic']], ['4', 'Лекарства', ['drugs']], ['5', 'Страховка и близкие', ['policy', 'assist', 'kin']]];
  var CYR = /[а-яё]/i, WARN = 'Врач не поймёт по-русски: напишите латиницей или выберите из списка.';
  function picked(v, k) { return (v[k + 'List'] || []); }
  function field(v, f) {
    var k = f[0], val = v[k] || '', list = PICK[k];
    var input = '<input type="' + (k === 'assist' || k === 'kin' ? 'tel' : 'text') + '" data-med="' + k + '" value="' + esc(val) + '" placeholder="' + f[3] + '" aria-label="' + f[1] + '" autocomplete="off">';
    var warn = '<em class="warn" data-warn="' + k + '"' + (CYR.test(val) ? '' : ' hidden') + '>' + WARN + '</em>';
    if (!list) return '<label><span>' + f[1] + '</span>' + input + warn + '</label>';
    var n = picked(v, k).length;
    return '<div class="fld"><span>' + f[1] + '</span><details' + (n ? ' open' : '') + '><summary>Выбрать из списка</summary><div class="picks">' + list.map(function (o) { return '<button type="button" data-pick="' + k + ':' + o[0] + '" aria-pressed="' + (picked(v, k).indexOf(o[0]) > -1) + '">' + o[1] + '</button>'; }).join('') + '</div></details>' + input + warn + '</div>';
  }
  function med() {
    var v = load('med');
    return top('Карточка для врача', '#/help') + '<p class="intro">Английский знать не нужно: нажимайте на русские слова, врач увидит их по-английски. Данные остаются только в этом телефоне.</p>' +
      MGROUPS.map(function (g) {
        var fs = MED.filter(function (f) { return g[2].indexOf(f[0]) > -1; });
        var done = fs.some(function (f) { return v[f[0]] || picked(v, f[0]).length; });
        return '<section class="mgrp' + (done ? ' done' : '') + (fs.length === 1 ? ' one' : '') + '"><h3><span>' + g[0] + '</span>' + esc(g[1]) + '</h3><div class="form">' + fs.map(function (f) { return field(v, f); }).join('') + '</div></section>';
      }).join('') +
      '<div class="med-bar"><button type="button" class="btn" data-med-show>Показать врачу</button></div><div class="pad gap">' +
      '<a class="btn ghost" id="med-call" href="tel:' + esc(tel(v.assist || '')) + '"' + (v.assist ? '' : ' hidden') + '>' + I('phone', 20, 2) + 'Позвонить в страховую</a></div>';
  }
  function medShow() {
    var v = load('med');
    var rows = MED.map(function (f) {
      var out = (PICK[f[0]] || []).filter(function (o) { return picked(v, f[0]).indexOf(o[0]) > -1; }).map(function (o) { return '<b>' + esc(o[2]) + '<i>' + esc(o[1]) + '</i></b>'; });
      if (v[f[0]]) out.push('<b>' + esc(v[f[0]]) + (CYR.test(v[f[0]]) ? ' <i>(written in Russian)</i>' : '') + '</b>');
      return out.length ? '<p><span>' + f[2] + '</span>' + out.join('') + '</p>' : '';
    }).join('');
    var o = document.createElement('div'); o.className = 'ov med'; o.setAttribute('role', 'dialog');
    o.innerHTML = '<h2>Medical card</h2>' + (rows || '<p><b>Сначала заполните поля.</b></p>') + '<button type="button" class="btn" data-close-ov>Закрыть</button>';
    document.body.appendChild(o);
  }

  // ===== рядом со мной =====
  var near = null; // {guide, map, places, pos}
  function guideId(portId) { return portId === 'istanbul-hotel' ? 'istanbul' : portId; }
  function hasNear(p) { return !!(p && window.MusicaGuide && window.MusicaGuide.has(guideId(p.id)) && window.APP_MAPS[p.id]); }
  function section(k) { return k === 'see' ? 'see' : k === 'secret' ? 'secret' : 'eat'; }
  function far(d) { return d < 1000 ? Math.max(10, Math.round(d / 10) * 10) + ' м' : (d / 1000).toFixed(1).replace('.', ',') + ' км'; }
  function nearPage(portId) {
    var p = D().ports.filter(function (x) { return x.id === portId; })[0];
    return top('Рядом со мной', '#/port/' + portId, p ? p.city : '') + '<p class="intro" id="near-st">Ищу вас по GPS…</p><div id="near" class="near"></div>';
  }
  function nearDraw() {
    var el = document.getElementById('near'); if (!el || !near) return;
    var seen = load('seen'), list = near.places.filter(function (x) { return x.lat; }).map(function (x) { return { p: x, d: near.pos ? window.Walk.dist(near.pos, [x.lon, x.lat]) : null }; });
    var inCity = near.pos && list.some(function (x) { return x.d < 30000; });
    if (inCity) list.sort(function (a, b) { return !!seen[near.guide + ':' + a.p.id] - !!seen[near.guide + ':' + b.p.id] || a.d - b.d; });
    var done = list.filter(function (x) { return seen[near.guide + ':' + x.p.id]; }).length;
    var st = document.getElementById('near-st');
    st.textContent = (inCity ? 'Сначала ближайшие.' : near.pos ? 'Вы сейчас не в этом городе: порядок как в гиде.' : near.failed ? 'GPS не отвечает: порядок как в гиде.' : 'Ищу вас по GPS…') + ' Были: ' + done + ' из ' + list.length + '.';
    var card = function (x) {
      var p = x.p, was = !!seen[near.guide + ':' + p.id];
      return '<article class="np' + (was ? ' was' : '') + '"><a class="np-top" href="#/city/' + near.guide + '/' + section(p.kind) + '/' + p.id + '"><img src="img/' + near.guide + '/' + esc(p.photo) + '" alt="" loading="lazy"><span><b>' + esc(p.title) + '</b>' +
        (inCity ? '<em>' + far(x.d) + ' по прямой</em>' : '') + '<small>' + (p.kind === 'eat' || p.kind === 'food' ? 'Поесть' : 'Посмотреть') + ' · подробнее</small></span></a>' +
        '<div class="np-act">' + (p.lat ? '<a href="#/map/' + near.map + '/0/to/' + p.id + '">' + I('walk', 18, 2) + 'Дорога пешком</a>' : '') + '<button type="button" data-seen="' + near.guide + ':' + p.id + '" aria-pressed="' + was + '">' + I('check', 18, 2.4) + (was ? 'Были' : 'Отметить') + '</button></div></article>';
    };
    var other = near.places.filter(function (x) { return !x.lat; });
    el.innerHTML = list.map(card).join('') + (other.length ? '<div class="lbl">Ещё из гида</div><div class="says">' + other.map(function (p) { return '<a class="say" href="#/city/' + near.guide + '/' + section(p.kind) + '/' + p.id + '"><span><b>' + esc(p.title) + '</b><small>' + esc(p.local) + '</small></span>' + I('arrow', 18, 2) + '</a>'; }).join('') + '</div>' : '');
  }
  function nearInit(portId) {
    var gid = guideId(portId);
    window.MusicaGuide.data(gid).then(function (g) {
      if (!document.getElementById('near')) return;
      near = { guide: gid, map: portId, places: g.places, pos: null };
      nearDraw();
      if (!navigator.geolocation) { near.failed = true; nearDraw(); return; }
      var mine = near;
      navigator.geolocation.getCurrentPosition(function (pos) { mine.pos = [pos.coords.longitude, pos.coords.latitude]; if (near === mine) nearDraw(); },
        function () { mine.failed = true; if (near === mine) nearDraw(); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
    }, function () { var s = document.getElementById('near-st'); if (s) s.textContent = 'Гид не загружен. Подключитесь к интернету один раз.'; });
  }

  document.addEventListener('input', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-med'); if (!f) return;
    var v = load('med'); v[f] = e.target.value.trim(); save('med', v);
    var w = document.querySelector('[data-warn="' + f + '"]'); if (w) w.hidden = !CYR.test(v[f]);
    if (f === 'assist') { var a = document.getElementById('med-call'); a.href = 'tel:' + tel(v[f]); a.hidden = !v[f]; }
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    if (e.target.closest('[data-med-show]')) return medShow();
    var pk = e.target.closest('[data-pick]');
    if (pk) {
      var pr = pk.getAttribute('data-pick').split(':'), m = load('med'), l = picked(m, pr[0]), at = l.indexOf(pr[1]);
      if (at > -1) l.splice(at, 1); else if (pr[1] === 'none') l = ['none']; else l = l.filter(function (x) { return x !== 'none'; }).concat(pr[1]);
      m[pr[0] + 'List'] = l; save('med', m);
      Array.prototype.forEach.call(pk.parentNode.children, function (b) { b.setAttribute('aria-pressed', l.indexOf(b.getAttribute('data-pick').split(':')[1]) > -1); });
      return;
    }
    var s = e.target.closest('[data-seen]'); if (!s) return;
    var v = load('seen'), k = s.getAttribute('data-seen'); if (v[k]) delete v[k]; else v[k] = 1; save('seen', v); nearDraw();
  });
  window.addEventListener('hashchange', function () { var o = document.querySelector('.ov'); if (o) o.remove(); });

  window.Help = { situation: situation, cases: casesHtml, show: show, med: med, near: nearPage, nearInit: nearInit, hasNear: hasNear, guideId: guideId, langOf: langOf, top: top, link: link };
})();
