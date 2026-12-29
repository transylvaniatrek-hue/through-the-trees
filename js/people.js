/* The people: big round heads, small bodies, brown outlines. A figure is 38 x 48 dots, middle at x 18.5,
   feet on the bottom line at y 45. Colors and clothes come from LOOK in art.js. */
(function () {
  var Q = T.kit, R = Q.R, E = Q.E, or = Q.or, and = Q.and, cut = Q.cut, grow = Q.grow, dk = Q.dk, lt = Q.lt, rgb = Q.rgb, OL = Q.OL;
  var SKIN = [['#fbd9c0', '#eab79c', '#f3ab98'], ['#f3c6a0', '#dba47e', '#ee9f86'], ['#d9a074', '#bd835c', '#d98468'], ['#9a6549', '#825240', '#b56a58'], ['#f7cfaa', '#e2ad86', '#f0a48c'], ['#e4a474', '#cb8a5e', '#dd8468']];
  function oval(cx, cy, rx, ry, p, q) { return Q.shape([Math.floor(cx - rx), Math.floor(cy - ry), Math.ceil(cx + rx) + 1, Math.ceil(cy + ry) + 1], function (x, y) { return Math.pow(Math.abs(x - cx) / rx, p) + Math.pow(Math.abs(y - cy) / ry, q) <= 1; }); }
  function mir(s) { return Q.shape([37 - s.b[2] + 1, s.b[1], 37 - s.b[0] + 1, s.b[3]], function (x, y) { return s(37 - x, y); }); }
  function both(s) { return or(s, mir(s)); }
  var HEAD = oval(18.5, 19, 10.4, 9.2, 2.7, 2.5), DOME = oval(18.5, 18, 11.3, 10.6, 2.5, 2.3);
  var CURLS = [[8, 13, 4.3], [12, 8, 4.5], [18.5, 6.3, 4.8], [25, 8, 4.5], [29, 13, 4.3], [6.6, 19, 4.1], [30.4, 19, 4.1], [7.2, 25, 4], [29.8, 25, 4], [8.8, 30, 3.6], [28.2, 30, 3.6]];
  function balls(a) { return or(a.map(function (c) { return E(c[0], c[1], c[2], c[2]); })); }
  var FRINGE = { curly: '5543324433443344233455', short: '6655445544332233445566', quiff: '4444333222333344444444', bun: '8765433222223345677888', wavy: '7654322111111122345677', pony: '7654322111111122345677', bob: '7654433343344433445667', long: '7654433343344433445667', gran: '6655443322223344556666', afro: '5544443333333344444455', cap: '4444444444444444444444', beanie: '4444444444444444444444' };
  var SIDE = { curly: 25, wavy: 28, long: 28, bob: 27, bun: 21, gran: 21, pony: 21, afro: 20, short: 19, quiff: 19, cap: 20, beanie: 20 };

  T.figure = function (L, dir, pose, f, face) {
    var k = new Q.Kit(38, 48), st = L.beanie ? 'beanie' : L.style, s = SKIN[L.skin], sk = s[0], sd = s[1], back = dir === 'b', side = dir === 'r', sit = pose === 'sit' || !!L.wheels, walk = pose === 'walk' && !L.wheels;
    var hair = L.hair, hd = dk(hair, .28), hl = lt(hair, rgb(hair)[0] > 150 ? .28 : .17), up = walk && f % 2 ? 1 : 0, i;
    var S = function (a, c, o) { return k.S(a, c, o); }, F = function (a, c) { k.f(a, c); };
    // hair that falls behind the shoulders
    var bk = null;
    if (st === 'curly') bk = or(balls(CURLS), R(8, 12, 22, 18));
    if (st === 'afro') bk = balls([[9, 12, 5], [14, 7, 5.4], [23, 7, 5.4], [28, 12, 5], [18.5, 6, 5.4], [7.4, 18, 4.4], [29.6, 18, 4.4]]);
    if (st === 'wavy') bk = or(R(7, 12, 24, 18, 3), balls([[7.6, 20, 2.8], [29.4, 20, 2.8], [7.2, 26, 3], [29.8, 26, 3], [8.6, 31, 3.2], [28.4, 31, 3.2]]));
    if (st === 'bob') bk = or(R(7, 12, 24, 17, 3), balls([[8.4, 26, 2.8], [28.6, 26, 2.8]]));
    if (st === 'long') bk = R(7, 12, 24, 22, 3);
    if (st === 'pony' && !back) { var t = side ? 0 : 1, tail = or(E(30.5, 12, 3.4, 4), E(32, 18, 3, 5), E(31, 24, 2.2, 4)); S(t ? tail : mir(tail), hair, { d: .28, n: 2 }); }
    var strands = function () {
      if (st === 'wavy') [7, 30].forEach(function (x) { var q = x < 18 ? 1 : 0; k.px(hd, x, 18, x, 19, x + q, 23, x + q, 24, x, 28, x, 29, x + q, 31); });
      if (st === 'curly') [[6, 20], [7, 26], [9, 31], [30, 20], [29, 26], [27, 31]].forEach(function (c) { var x = c[0], y = c[1]; k.px(hd, x - 1, y + 1, x, y + 2, x + 1, y + 2, x + 2, y + 1); k.px(hl, x, y - 2, x + 1, y - 2); });
    };
    if (bk && !back) { S(bk, hair, { d: .28, n: 2 }); strands(); }
    if (L.wheels) { S(R(side ? 9 : 10, 26, side ? 4 : 17, 13, 1), L.wheels); }
    // legs
    var sh = L.shoes, pt = L.skirt || L.pants;
    if (sit) { S(or(R(13, 37, 5, 5, 1), R(20, 37, 5, 5, 1)), pt); S(R(12, 42, 5, 2), sh); S(R(21, 42, 5, 2), sh); }
    else {
      var a = 13, b = 21, la = 0, lb = 0;
      if (walk) { if (side) { if (f % 2) { a = f === 1 ? 10 : 11; b = f === 1 ? 24 : 23; la = f === 3 ? 2 : 0; lb = f === 1 ? 2 : 0; } else { a = 15; b = 18; } } else { la = f === 1 ? 2 : 0; lb = f === 3 ? 2 : 0; } }
      [[a, la, 0], [b, lb, 1]].forEach(function (q) { var leg = L.skirt ? sk : pt; S(R(q[0], 37, 4, 6 - q[1]), side && !q[2] ? dk(leg, .15) : leg); S(side ? R(q[0], 43 - q[1], 6, 2) : R(q[0] - (q[2] ? 0 : 1), 43 - q[1], 5, 2), sh); });
      S(L.skirt ? R(11, 36 - up, 16, 5, 1) : R(12, 36 - up, 14, 3), pt);
    }
    // everything above the waist rides up a dot while stepping
    var oy = k.oy; k.oy = up;
    var top = L.shirt, arm = function (s0, dy) { var h = R(7, 36 - dy, 3, 3, 1), m = or(R(8, 30, 4, 7 - dy, 1), R(7, 32, 4, 4 - dy)); S(s0 ? mir(h) : h, sk, { d: .15 }); S(s0 ? mir(m) : m, top); };
    var sw = walk ? (f === 1 ? 2 : f === 3 ? -2 : 0) : 0;
    if (pose === 'cheer') { }
    else if (pose === 'hold') { S(both(R(9, 33, 4, 3, 1)), sk, { d: .15 }); S(both(or(R(8, 29, 4, 5, 1), R(7, 31, 4, 3))), top); }
    else if (!side) { arm(0, Math.max(0, sw)); arm(1, Math.max(0, -sw)); }
    var tor = or(R(12, 28, 14, 9), R(11, 29, 16, 5)); S(tor, top, { n: 2 }); F(and(tor, function (x, y) { return (x === 11 || x === 26) && y > 31; }), OL);
    clothes();
    if (side && pose !== 'cheer' && pose !== 'hold') { S(R(17 + sw * 2, 36, 3, 3, 1), sk, { d: .15 }); S(R(16 + sw, 30, 5, 7, 1), dk(top, .06)); if (L.plaid) k.r(L.plaid, 16 + sw, 33, 5, 1); }
    if (L.wheels) {
      if (side) { S(cut(E(17, 38, 7.4, 7.4), E(17, 38, 5.4, 5.4)), '#6f7484', { d: 0 }); F(R(17, 33, 1, 11), '#a8adb8'); F(R(12, 38, 11, 1), '#a8adb8'); }
      else { if (back) S(R(11, 28, 15, 11, 1), L.wheels); S(both(R(6, 31, 3, 14, 1)), '#6f7484', { n: 2 }); }
    }
    // ears, then the head
    if (!bk && !L.phones && !back) S(side ? R(6, 19, 3, 4, 1) : both(R(6, 19, 3, 4, 1)), sk, { d: .15 });
    if (st === 'bun') S(E(18.5, 5, 5, 3.8), hair, { d: .3, n: 2 });
    if (st === 'gran') S(E(10, 7, 4.4, 3.8), hair, { d: .3, n: 2 });
    F(cut(grow(HEAD), HEAD), OL); F(HEAD, sk); F(and(HEAD, function (x, y) { return !HEAD(x, y + (L.skin === 3 ? 1 : 2)); }), sd);
    var ex = side ? 4 : 0;
    if (L.beard && !back) {
      var bc = L.beard, bd = and(HEAD, function (x, y) { var v = Math.abs(x - 18.5 - ex); if (side && x < 13) return y >= 18; return y >= (v < 1 ? 23 : v < 4.6 ? 22 : v < 7.6 ? 24 : v < 8.6 ? 22 : 18); });
      F(bd, bc); F(and(bd, function (x, y) { return !bd(x, y + 2); }), dk(bc, .28)); k.px(lt(bc, .2), 11, 24, 12, 24, 25, 24, 14, 26, 22, 26);
      S(R(14, 28, 10, 2, 1), dk(bc, .12), { d: .25 }); k.r(bc, 14, 27, 10, 1);
    }
    if (back) backHair(); else { frontHair(); faceOn(); }
    if (st === 'beanie' || st === 'cap') {
      var kc = st === 'cap' ? L.cap : L.beanie, cap = and(oval(18.5, 15, 11.4, 10.4, 2.4, 2.2), function (x, y) { return y < 11; }); S(cap, kc);
      if (st === 'beanie') { F(and(cap, function (x, y) { return x % 3 === 0 && y > 5; }), dk(kc, .16)); S(R(7, 11, 24, 4, 1), lt(kc, .18)); F(and(R(7, 12, 24, 2), function (x) { return x % 2 === 0; }), kc); }
      else { F(R(18, 5, 1, 6), dk(kc, .2)); if (!back) S(R(9 + ex, 11, 20, 3, 1), dk(kc, .12)); else S(R(8, 11, 22, 2), kc); }
    }
    if (L.beret) { S(or(E(17, 8.5, 12.5, 4.4), R(8, 9, 21, 4, 1)), L.beret, { n: 2, d: .24 }); S(R(16, 3, 1, 1), L.beret); }
    if (L.phones) {
      var y0 = L.phones, big = oval(18.5, 17, 13, 13.2, 2.4, 2.2), hole = oval(18.5, 17.6, 11.3, 11.6, 2.4, 2.2); S(and(cut(big, hole), function (x, y) { return y < 17; }), y0);
      if (side) { S(R(8, 16, 7, 9, 2), y0, { n: 2 }); F(R(10, 18, 3, 5, 1), '#6d7f95'); } else { S(both(R(8, 17, 1, 7)), '#6d7f95'); S(both(R(4, 16, 4, 9, 1)), y0, { n: 2 }); }
    }
    if (pose === 'cheer') { S(both(or(R(5, 27, 8, 4, 1), R(3, 19, 4, 11, 1))), top); S(both(R(3, 16, 4, 3, 1)), sk, { d: .15 }); }
    k.oy = oy;
    return k.canvas();

    function clothes() {
      var o = side ? 3 : 0, i;
      if (L.plaid) {
        F(and(R(12, 29, 14, 8), function (x, y) { return y % 4 === 0 || x === 14 || x === 23; }), L.plaid); F(and(R(12, 29, 14, 8), function (x, y) { return y % 4 === 0 && (x === 14 || x === 23); }), dk(L.plaid, .4));
        if (!back) { k.r(L.tee, 17 + o, 29, 4, 8); k.r(dk(top, .3), 16 + o, 29, 1, 8); k.r(dk(top, .3), 21 + o, 29, 1, 8); }
      }
      if (L.pack) { if (back) S(R(12, 28, 14, 9, 2), L.pack); else { k.r(L.pack, 13, 28, 2, 8); k.r(L.pack, 23, 28, 2, 8); } }
      if (L.vest) { k.r(L.vest, 12, 28, back ? 14 : 4, 9); k.r(L.vest, 22, 28, 4, 9); k.r(dk(L.vest, .2), 12, 33, 4, 1); k.r(dk(L.vest, .2), 22, 33, 4, 1); }
      if (back) return;
      if (L.leaf) { k.r(sk, 17 + o, 28, 4, 1); k.px('#f7d05a', 16 + o, 29, 17 + o, 30, 18 + o, 31, 19 + o, 31, 20 + o, 30, 21 + o, 29); }
      if (L.sash) { [[16, 6], [17, 4], [18, 2], [19, 2]].forEach(function (q, n) { k.r(L.sash, q[0] + o, 29 + n, q[1], 1); }); k.px(L.sash, 20 + o, 33); k.px(dk(L.sash, .3), 18 + o, 30, 19 + o, 31, 20 + o, 33); }
      if (L.vneck) { k.r(sk, 17 + o, 28, 4, 2); k.r(sk, 18 + o, 30, 2, 1); k.px('#f3f9ea', 22 + o, 32, 23 + o, 32); }
      if (L.apron) { k.r(L.apron, 15 + o, 31, 7, 6); k.r(dk(L.apron, .2), 15 + o, 34, 7, 1); k.px(L.apron, 15 + o, 29, 15 + o, 30, 21 + o, 29, 21 + o, 30); }
      if (L.blouse) { k.r(L.blouse, 16 + o, 28, 6, 3); k.r(L.blouse, 17 + o, 31, 4, 2); k.r(L.blouse, 18 + o, 33, 2, 1); k.px(dk(top, .35), 15 + o, 29, 15 + o, 30, 16 + o, 31, 16 + o, 32, 17 + o, 33, 22 + o, 29, 22 + o, 30, 21 + o, 31, 21 + o, 32, 20 + o, 33); k.px('#f7d05a', 17 + o, 29, 18 + o, 30, 19 + o, 30, 20 + o, 29, 18 + o, 35, 19 + o, 35); }
      if (L.jacket) { k.r(L.jacket, 16 + o, 29, 6, 8); k.r(lt(top, .3), 15 + o, 29, 1, 8); k.r(lt(top, .3), 22 + o, 29, 1, 8); }
      if (L.keffi) { var q = L.keffi; k.r(q, 13, 29, 12, 1); k.r(q, 14, 30, 10, 1); k.r(q, 16 + o, 31, 6, 1); k.r(q, 18 + o, 32, 2, 1); k.px(dk(q, .45), 15, 30, 18 + o, 30, 21, 29, 19 + o, 31, 22, 30); }
      if (L.cat) { var c = L.cat, x = 16 + o; k.px(c, x, 31, x + 5, 31); k.r(c, x, 32, 6, 2); k.r(c, x + 1, 34, 4, 1); k.px('#4a3d49', x + 1, 33, x + 4, 33); }
      if (L.cardigan) { k.r('#f6efe4', 17 + o, 29, 4, 1); k.px('#f6d5c8', 18 + o, 32, 18 + o, 35); }
      if (L.collar) k.r('#f6efe4', 17 + o, 29, 4, 1);
      if (L.tie) { k.r('#f6efe4', 16 + o, 28, 6, 3); k.r(L.tie, 18 + o, 29, 2, 6); k.r(dk(L.tie, .25), 18 + o, 30, 2, 1); }
      if (L.camera) { k.px('#3a3442', 14 + o, 29, 15 + o, 30, 23 + o, 29, 22 + o, 30); S(R(15 + o, 31, 8, 5, 1), '#4a4452', { d: 0, l: 0 }); k.r('#8cc3d4', 18 + o, 32, 2, 3); k.px('#f2c14e', 21 + o, 32); }
      if (L.scarf) { S(R(13, 28, 12, 3, 1), L.scarf); S(R(21 + o / 3, 31, 3, 5), L.scarf); }
    }
    function backHair() {
      var low = { curly: 0, afro: 0, wavy: 0, bob: 0, long: 0 }[st] === 0 ? 99 : L.skirt || st === 'gran' ? 23 : st === 'pony' ? 24 : 24, H = and(DOME, function (x, y) { return y < low - Math.pow((x - 18.5) / 7, 2) * 2; });
      if (bk) { S(or(bk, and(DOME, function (x, y) { return y < 26; })), hair, { d: .28, n: 2 }); strands(); [[12, 14], [19, 12], [24, 16], [15, 20], [21, 22], [13, 26], [24, 27]].forEach(function (c) { if (st !== 'bob' && st !== 'long' || c[1] < 24) k.px(hd, c[0], c[1], c[0] + 1, c[1] + 1, c[0] + 2, c[1] + 1, c[0] + 3, c[1]); }); }
      else { F(and(cut(grow(H), H), function (x, y) { return !HEAD(x, y); }), OL); F(H, hair); F(and(H, function (x, y) { return !H(x, y + 1); }), hd); S(both(R(6, 19, 2, 4, 1)), sk, { d: .15 }); }
      k.r(hl, 12, 10, 4, 1); k.r(hl, 20, 10, 3, 1);
      if (st === 'bun') { S(E(18.5, 5, 5, 3.8), hair, { d: .3, n: 2 }); k.r(L.tieC || '#a67fc4', 15, 8, 8, 1); }
      if (st === 'pony') { S(or(E(18.5, 17, 4, 5), E(18.5, 25, 3, 6)), hair, { d: .28, n: 2 }); k.r('#d9625a', 16, 12, 6, 2); }
    }
    function frontHair() {
      var cols = FRINGE[st], deep = { wavy: 1, bob: 1, curly: 1, bun: 1, long: 1 }[st] ? 8.6 : 9.6, H = and(DOME, function (x, y) {
        var v = x - 18.5 - ex * .6, c = +cols[Math.min(Math.max(Math.round(x - ex * .6) - 8, 0), 21)]; if (side && x < 14) return y < SIDE[st] + 1;
        return y <= 11 + c || (Math.abs(v) >= deep && y < SIDE[st]);
      }), t;
      if (st === 'curly' || st === 'afro') H = or(H, and(balls([[10, 11, 3.8], [15, 9, 4], [22, 9, 4], [27, 11, 3.8]]), function (x, y) { return y < 14; }));
      F(cut(grow(H), function (x, y) { return H(x, y) || HEAD(x, y) || (bk && bk(x, y)); }), OL); F(and(HEAD, function (x, y) { return y <= 19 && !H(x, y) && H(x, y - 1); }), sd);
      F(H, hair); F(and(H, function (x, y) { return HEAD(x, y) && !H(x, y + 1); }), hd);
      if (st === 'curly' || st === 'afro') { [[11, 11.6], [17, 10.6], [24, 10.6]].forEach(function (c) { F(cut(E(c[0], c[1], 3, 2), E(c[0], c[1] - 1.4, 3.2, 2)), hd); }); t = lt(hair, rgb(hair)[0] > 150 ? .6 : .2); k.r(t, 10, 8, 3, 1); k.r(t, 16, 6, 3, 1); k.r(t, 23, 7, 3, 1); }
      else { F(and(cut(E(18.5, 17, 8.6, 8), E(18.5, 18.3, 8.8, 8)), function (x, y) { return H(x, y) && (x < 15 || (x > 19 && x < 23)); }), hl); }
      if (st === 'bun') { k.r(L.tieC || '#a67fc4', 15, 8, 8, 1); k.r(hl, 16, 3, 3, 1); }
      if (st === 'gran') k.px(hd, 18, 11, 19, 12, 17, 13, 9, 8, 10, 9, 11, 9);
      if (st === 'pony') k.r('#d9625a', side ? 7 : 28, 10, 2, 3);
    }
    function faceOn() {
      var ey = '#43323a', l = 12 + ex + (side ? 1 : 0), r = 24 + (side ? 2 : 0), y, g = L.specs || (L.glasses && '#a5705f'), mx = 17 + ex + (side ? 1 : 0), mc = L.lips || (L.beard ? '#a4574f' : '#c4615c');
      if (L.shades) { S(or(R(l - 2, 18, 6, 5, 1), R(r - 2, 18, side ? 4 : 6, 5, 1), R(l, 18, r - l, 2)), '#3a3442', { line: '#2b2530', d: 0, l: 0 }); k.px('#8cc3d4', l - 1, 19, l, 19, r - 1, 19, r, 19); }
      else {
        if (g) [l - 2, r - 2].forEach(function (x, n) { var w = side && n ? 4 : 6; F(R(x, 17, w, 6, 1), g); F(R(x + 1, 18, w - 2, 4), '#eef4ee'); });
        if (g) { k.r(g, l + 4, 19, r - l - 6, 1); if (!side) k.px(g, 9, 19, 28, 19); else k.r(g, 9, 19, l - 11, 1); }
        [l, r].forEach(function (x, n) {
          if (face === 'happy') { k.px(ey, x - 1, 20, x, 19, x + 1, 19, x + 2, 20); return; }
          k.r(ey, x, 19, 2, g ? 2 : 3); if (L.skirt) k.px(ey, n ? x + 2 : x - 1, 18);
          if (face === 'angry') { if (n) k.px(ey, x + 2, 16, x + 1, 17, x, 17, x - 1, 18); else k.px(ey, x - 1, 16, x, 17, x + 1, 17, x + 2, 18); }
        });
      }
      y = L.beard ? 23 : g || L.shades ? 24 : 23; if (!(L.beard && (g || L.shades))) F(and(or(R(l - 2, y, 3, 1), R(r + 1, y, 3, 1)), HEAD), s[2]);
      if (face === 'happy') { k.r(L.beard ? '#8f3f48' : '#a4484a', mx, 24, 4, 1); k.r('#ef9a8c', mx + 1, 25, 2, 1); }
      else if (face === 'angry') { k.r(mc, mx + 1, 24, 2, 1); k.px(mc, mx, 25, mx + 3, 25); }
      else if (L.beard) k.r(mc, mx, 24, 4, 1);
      else if (L.lips) { k.r(mc, mx, 24, 4, 1); k.r(dk(mc, .2), mx + 1, 25, 2, 1); }
      else { k.px(mc, mx, 24, mx + 3, 24); k.r(mc, mx + 1, 25, 2, 1); }
      if (L.aid) k.r(L.aid, side ? 7 : 7, 18, 2, 3);
      if (L.rings) S(side ? R(7, 23, 1, 2) : both(R(7, 23, 1, 2)), '#f2c14e');
    }
  };
})();
