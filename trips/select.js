// Выбор поездки. Ссылка с ?trip=<id> (код поездки от агентства) запоминает поездку в этом телефоне.
// Без кода — поездка, которая идёт сейчас, иначе ближайшая будущая, иначе последняя.
(function () {
  var T = window.APP_TRIPS || {}, KEY = 'app.trip', id = null;
  try { var q = new URLSearchParams(location.search).get('trip'); if (q && T[q]) { id = q; localStorage.setItem(KEY, q); } } catch (e) {}
  if (!id) try { var s = localStorage.getItem(KEY); if (s && T[s]) id = s; } catch (e) {}
  if (!id) {
    var today = new Date().toISOString().slice(0, 10), list = Object.keys(T).map(function (k) { var p = T[k].ports; return { id: k, a: p[0].date, b: p[p.length - 1].date }; });
    var cur = list.filter(function (x) { return x.a <= today && today <= x.b; })[0];
    var next = list.filter(function (x) { return x.a > today; }).sort(function (x, y) { return x.a < y.a ? -1 : 1; })[0];
    id = (cur || next || list.sort(function (x, y) { return x.b < y.b ? 1 : -1; })[0] || {}).id;
  }
  if (id) window.APP_DATA = T[id];
})();
