/* The Tech Spa: the corner past the storage shelves, its sign, its desk and what people set on it. */
(function () {
  var Q = T.kit, CX = T.SPA.x, R = Q.R, E = Q.E, P = Q.P, or = Q.or, and = Q.and, OL = Q.OL;
  var AQUA = '#2fdccb', DEEP = '#22a99f', WD = '#e1b593', PALE = '#f0cfa8';

  // the sign, traced from the real one: strokes in dots, smoothed into curves
  var INK = [
    [[0, 9], [6, 6.5], [14, 5], [24, 3]], [[14, 5.5], [12, 13], [9, 21], [6, 30]],
    [[14, 21], [19, 20], [22, 16.5], [19.5, 14], [15.5, 17], [15, 22], [18, 24.5], [24, 22]],
    [[32, 15], [29, 14], [25.5, 17], [25, 21.5], [28, 23.5], [33, 21]],
    [[41, 1.5], [38.5, 9], [35, 23]], [[35.5, 21], [39, 14.5], [42.5, 12.5], [43.5, 15], [42.5, 20], [45, 21.5], [50, 17]],
    [[72, 1.5], [66, 1], [61, 4], [62, 9], [68, 12], [72, 16], [70, 23], [63, 27], [57, 25.5], [57.5, 21], [61, 19]],
    [[79, 10], [77, 18], [73, 32]], [[78, 13], [82, 9], [87, 9], [88, 13], [84.5, 18], [78, 19]],
    [[101, 8.5], [97, 7], [92.5, 10], [92, 15.5], [95.5, 17], [99.5, 13], [101.5, 8]], [[101.5, 8], [100, 13], [102, 16], [107, 13], [111, 7]]
  ], seg = [];
  INK.forEach(function (s) {
    var last = [s[0][0] * .9, s[0][1] * .9];
    for (var i = 0; i < s.length - 1; i++) for (var n = 1; n <= 6; n++) {
      var a = s[i - 1] || s[i], b = s[i], c = s[i + 1], d = s[i + 2] || c, t = n / 6, f = function (j) { return .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); };
      var p = [f(0) * .9, f(1) * .9]; seg.push([last, p]); last = p;
    }
  });
  function far(x, y) { var m = 99; seg.forEach(function (s) { var ax = s[0][0], ay = s[0][1], dx = s[1][0] - ax, dy = s[1][1] - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(x - ax - dx * u, y - ay - dy * u)); }); return m; }
  function sign(k, x, y, on) {
    for (var j = -7; j < 41; j++) for (var i = -7; i < 119; i++) {
      var d = far(i, j), c = null;
      if (on) c = d < .62 ? '#ffffff' : d < 1.5 ? AQUA : d < 2.3 ? '#8cebdc' : d < 4.2 ? '#cdf3e4' : d < 6.6 ? '#e9f5e4' : null; else c = d < .95 ? '#b9b3ad' : d < 1.5 ? '#d8d0c4' : null;
      if (c) k.r(c, x + i, y + j, 1, 1);
    }
  }
  function roll(k, x, y, c) { k.S(E(x, y, 3.4, 3.2), c, { d: .14 }); k.px(Q.dk(c, .3), x - 1, y - 1, x, y - 1, x + 1, y, x, y + 1, x - 1, y + 1); }
  function towels(k, x, y) { roll(k, x - 4, y, '#fbf3e4'); roll(k, x + 4, y, '#8fdccf'); roll(k, x, y - 6, '#f6c3c0'); }
  function sprig(k, x, y) { // the little plant on the desk
    var L = [[-4, -9, 1.7, 4.4, -38], [4, -9, 1.7, 4.4, 38], [0, -11, 1.8, 5, 0]];
    L.forEach(function (l) { var s = E(x + l[0], y + l[1], l[2], l[3], l[4]); k.S(s, '#7fb574', { line: '#3f6650', d: 0, l: 0 }); k.f(and(s, function (i, j) { return !s(i - 1, j); }), '#a9d694'); });
    k.S(R(x - 4, y - 5, 9, 6, 1), '#fbf3e4'); k.r('#8fdccf', x - 3, y - 3, 7, 1);
  }
  function candle(k, x, y) { k.S(R(x - 2, y - 5, 4, 5), '#fdf6ea', { d: .1 }); k.px('#f2b957', x - 1, y - 8, x, y - 8, x - 1, y - 9); k.px('#fff3b0', x, y - 9); }
  function stones(k, x, y) { k.S(E(x, y, 6, 2.6), '#8f95a0'); k.S(E(x, y - 5, 4.4, 2.2), '#a9afb8'); k.S(E(x, y - 9, 2.8, 1.7), '#c3c8ce'); }
  function bamboo(k, x, y) {
    k.shadow(x, y, 10); [[-4, 44], [1, 56], [5, 38]].forEach(function (q) { k.S(R(x + q[0], y - q[1], 2, q[1] - 8), '#8fbf74', { line: '#3f6650' }); for (var j = 10; j < q[1]; j += 9) k.r('#5f9a58', x + q[0], y - j, 2, 1); });
    [[-9, -46, -25], [-9, -36, 20], [10, -50, 25], [8, -58, -30], [-4, -58, 30], [11, -38, -20], [-10, -27, -20], [10, -28, 22]].forEach(function (l) { k.S(E(x + l[0], y + l[1], 5, 1.7, l[2]), '#7fb574', { line: '#3f6650', d: 0, l: .3 }); });
    k.S(R(x - 8, y - 13, 17, 13, 2), '#fbf3e4', { n: 2, d: .15 }); k.r('#8fdccf', x - 7, y - 9, 15, 2);
  }
  function fern(k, x, y) {
    k.shadow(x, y, 9); [[-7, -15, 6, 2.2, 22], [7, -15, 6, 2.2, -22], [-6, -21, 6, 2.2, 48], [6, -21, 6, 2.2, -48], [0, -23, 2.2, 6.5, 0]].forEach(function (l) { var s = E(x + l[0], y + l[1], l[2], l[3], l[4]); k.S(s, '#6fa36b', { line: '#3f6650', d: 0, l: 0 }); k.f(and(s, function (i, j) { return !s(i, j - 2); }), '#93c07f'); });
    k.S(R(x - 6, y - 11, 13, 11, 2), '#fbf3e4', { n: 2, d: .15 }); k.r('#8fdccf', x - 5, y - 8, 11, 2);
  }
  function shelf(k, x, y) { k.S(R(x - 10, y, 21, 4, 1), WD); k.r('#e6d3bd', x - 8, y + 6, 17, 1); }
  function fountain(k, x, y) { // water trickling over a stone bowl
    k.shadow(x, y, 13); k.S(R(x - 5, y - 9, 11, 9), '#8f95a0', { n: 2 }); k.S(E(x, y - 11, 12, 4.6), '#a9afb8', { n: 2 }); k.f(E(x, y - 12, 9.4, 2.6), '#8fe3e0'); k.r('#d9f8f2', x - 5, y - 13, 5, 1);
    k.S(E(x, y - 21, 6, 2.6), '#a9afb8'); k.f(E(x, y - 22, 4, 1.2), '#8fe3e0'); k.S(R(x - 1, y - 18, 3, 5), '#8f95a0'); [-5, 5].forEach(function (d) { k.r('#8fe3e0', x + d, y - 20, 1, 7); k.r('#d9f8f2', x + d, y - 17, 1, 2); });
  }

  var AR = T.art, paint = AR.paintShop;
  AR.paintShop = function (k, S, x0, y0, x1, y1) {
    paint(k, S, x0, y0, x1, y1); CX = T.SPA.x;
    var n = S.lv.spa;
    // a timber post marks where the new corner begins
    k.S(R(CX - 61, y0 - 3, 5, 67 - y0), '#c98f6c', { n: 2 }); k.S(R(CX - 63, 60, 9, 5, 1), '#b98468');
    k.oy += T.D; // the front of the room
    if (n) { // a soft rug, bigger at each level
      var w = [0, 36, 41, 45][n], rg = E(CX + 4, 152, w, 15 + n), r2 = E(CX + 4, 152, w - 5, 11 + n), r3 = E(CX + 4, 152, w - 8, 9 + n); k.S(rg, '#bfe6d8', { line: '#7fb8a8', d: .1, n: 2 }); k.f(r2, '#f6efe0'); k.f(r3, '#cfeee2');
    }
    if (n > 1) fern(k, CX - 31, 197);
    if (n > 1) bamboo(k, CX + 45, 190);
    if (n > 2) fountain(k, CX + 21, 197);
    k.oy -= T.D;
    if (n === 1) fern(k, CX - 44, 120);
    if (n > 2) for (var i = 0; i < 9; i++) { var lx = CX - 50 + i * 12.4 | 0; k.r('#8f625c', lx, 1 + (i % 2), 1, 2); k.r('#ffe9a0', lx - 1, 3 + (i % 2), 3, 3); k.r('#fff8dc', lx, 4 + (i % 2), 1, 1); }
    sign(k, CX - 50, 9, n > 0);
  };
  AR.spaDesk = function (k, S) {
    CX = T.SPA.x;
    var n = S.lv.spa, w = T.SPA.w[n], x = CX - w / 2, y = T.SPA.y, i;
    if (!n) { // for now: a desk under a dust sheet, and boxes
      k.shadow(CX, y + 30, w / 2 + 3, 3); k.S(R(x + 2, y + 12, w - 4, 18), '#b9b3ad', { line: '#8d8681', n: 2 }); k.S(R(x, y, w, 13, 1), '#cbc6bf', { line: '#8d8681', n: 2 });
      k.S(P([[x + 1, y - 1], [x + w - 1, y - 1], [x + w, y + 15], [x + w - 10, y + 11], [x + w - 22, y + 16], [CX, y + 11], [x + 22, y + 16], [x + 10, y + 11], [x, y + 15]]), '#e6e2db', { line: '#a09a94', d: .08 }); [-22, -9, 13, 24].forEach(function (q, m) { k.r('#d3cec6', CX + q, y + 2 + m % 2, 1, 8); });
      k.f(and(E(CX, y - 5.5, 5, 6), function (a, b) { return !E(CX, y - 5, 2.6, 3.6)(a, b) && b < y - 3; }), '#8d8681'); k.S(R(CX - 6, y - 4, 13, 10, 1), '#c9c4bb', { line: '#8d8681' }); k.r('#6f6863', CX, y - 1, 1, 4); k.r('#6f6863', CX - 1, y - 1, 3, 2);
      [[CX + 45, 132, 18, 15], [CX + 43, 116, 14, 12], [CX - 46, 122, 16, 14]].forEach(function (b) { k.shadow(b[0], b[1], b[2] / 2 + 2); k.S(R(b[0] - b[2] / 2, b[1] - b[3], b[2], b[3]), '#d9ab7c', { n: 2 }); k.r('#f0d3a8', b[0] - 2, b[1] - b[3], 4, b[3] - 2); k.r('#b98468', b[0] - b[2] / 2 + 2, b[1] - 6, 5, 3); });
      return;
    }
    k.shadow(CX, y + 30, w / 2 + 3, 3);
    k.S(R(x + 2, y + 12, w - 4, 18), '#d9ab7c', { n: 2 }); for (i = x + 5; i < x + w - 4; i += 5) { k.r('#c08f66', i, y + 14, 1, 14); k.r('#ecc79a', i + 1, y + 14, 1, 14); } // bamboo front
    k.S(R(x, y, w, 13, 1), PALE, { n: 2 }); k.r('#dcb488', x + 1, y + 9, w - 2, 1); k.r('#a3705d', x + 3, y + 14, w - 6, 1);
    // a runner cloth hangs at every seat
    T.SPA.at[n].forEach(function (c) { k.S(P([[c - 9, y + 1], [c + 10, y + 1], [c + 10, y + 20], [c, y + 25], [c - 9, y + 20]]), '#aee6da', { line: DEEP, d: .1 }); k.r('#f6fbf4', c - 7, y + 12, 15, 1); k.r('#f6fbf4', c - 7, y + 18, 15, 1); k.r('#93d6c8', c - 9, y + 9, 19, 1); });
    if (n === 1) { towels(k, x + 9, y + 6); sprig(k, x + w - 9, y + 8); }
    if (n === 2) { towels(k, x + 9, y + 6); sprig(k, CX, y + 8); candle(k, x + w - 11, y + 9); candle(k, x + w - 5, y + 9); }
    if (n === 3) { towels(k, CX - 17, y + 6); sprig(k, CX + 18, y + 8); }
  };
  // what people bring to the desk
  AR.paper = function () { var k = new Q.Kit(16, 18); k.S(R(2, 2, 11, 13), '#fdf9ef', { d: .05 }); k.r('#5f86c4', 4, 4, 5, 1); [6, 8, 10, 12].forEach(function (y, i) { k.r('#c9b8a6', 4, y, 8 - i % 2 * 2, 1); }); return k.canvas(); };
  var laptop = { lap: { y: 'l', stage: 1 }, lapx: { y: 'l', stage: 0, known: 1 }, desk: { y: 'd', stage: 1 }, deskx: { y: 'd', stage: 0, known: 1 } }, made = {};
  AR.brought = function (item) { return made[item] || (made[item] = laptop[item] ? AR.device(laptop[item]) : AR[item]()); };
  AR.phone = function () { var k = new Q.Kit(12, 18); k.S(R(2, 2, 7, 13, 1), '#4a4658', { d: .2 }); k.r('#8cd4ea', 3, 4, 5, 8); k.r('#fdf9ef', 4, 6, 3, 1); k.r('#f2b5b8', 4, 8, 2, 2); return k.canvas(); };
})();
