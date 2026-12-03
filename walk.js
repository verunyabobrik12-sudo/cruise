// Пеший маршрут без интернета: сеть улиц OSM из walk/<карта>.json (tools/build_walk.py), поиск кратчайшего пути на телефоне.
(function (root) {
  'use strict';
  var R = Math.PI / 180;
  function dist(a, b) { var k = Math.cos((a[1] + b[1]) / 2 * R); return Math.hypot((a[0] - b[0]) * k, a[1] - b[1]) * 111320; }

  // Каждая точка геометрии становится узлом: так человек «прилипает» к ближайшему месту улицы, а не к дальнему перекрёстку.
  function build(g) {
    var pts = [], adj = [], i;
    function add(x, y) { pts.push([x / 1e5, y / 1e5]); adj.push([]); return pts.length - 1; }
    for (i = 0; i < g.n.length; i += 2) add(g.n[i], g.n[i + 1]);
    function link(a, b, k) { var d = dist(pts[a], pts[b]), w = d * k; adj[a].push([b, w, d]); adj[b].push([a, w, d]); }
    g.e.forEach(function (e) {
      var prev = e[0], k = e[3] ? 1.4 : 1; // лестницы чуть «дороже»: при равной длине ведём по ровному
      for (var j = 0; j < e[4].length; j += 2) { var n = add(e[4][j], e[4][j + 1]); link(prev, n, k); prev = n; }
      link(prev, e[1], k);
    });
    return { pts: pts, adj: adj };
  }

  function nearest(G, p) {
    var best = -1, bd = Infinity;
    for (var i = 0; i < G.pts.length; i++) { var d = dist(G.pts[i], p); if (d < bd) { bd = d; best = i; } }
    return { i: best, d: bd };
  }

  // Дейкстра с двоичной кучей. Возвращает {coords, m, gapFrom, gapTo} или null, если человек за краем сети.
  function route(G, from, to, maxGap) {
    var a = nearest(G, from), b = nearest(G, to);
    if (a.i < 0 || a.d > (maxGap || 250)) return null;
    var cost = new Float64Array(G.pts.length).fill(Infinity), prev = new Int32Array(G.pts.length).fill(-1), heap = [[0, a.i]];
    cost[a.i] = 0;
    function push(x) { heap.push(x); var i = heap.length - 1; while (i) { var p = (i - 1) >> 1; if (heap[p][0] <= x[0]) break; heap[i] = heap[p]; i = p; } heap[i] = x; }
    function pop() {
      var top = heap[0], x = heap.pop(); if (!heap.length) return top;
      var i = 0; for (;;) { var c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= x[0]) break; heap[i] = heap[c]; i = c; }
      heap[i] = x; return top;
    }
    while (heap.length) {
      var t = pop(), u = t[1]; if (t[0] > cost[u]) continue; if (u === b.i) break;
      for (var j = 0; j < G.adj[u].length; j++) { var e = G.adj[u][j], nc = cost[u] + e[1]; if (nc < cost[e[0]]) { cost[e[0]] = nc; prev[e[0]] = u; push([nc, e[0]]); } }
    }
    if (cost[b.i] === Infinity) return null;
    var path = [], m = 0, v = b.i;
    while (v !== -1) { path.push(G.pts[v]); var q = prev[v]; if (q !== -1) m += dist(G.pts[v], G.pts[q]); v = q; }
    path.reverse();
    return { coords: path, m: m + a.d + b.d, gapFrom: a.d, gapTo: b.d };
  }

  var cache = {};
  function load(name) {
    if (!cache[name]) cache[name] = fetch('walk/' + name + '.json').then(function (r) { if (!r.ok) throw new Error('нет сети улиц'); return r.json(); }).then(build)
      .catch(function (e) { delete cache[name]; throw e; });
    return cache[name];
  }
  var api = { build: build, route: route, nearest: nearest, load: load, dist: dist };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Walk = api;
})(this);
