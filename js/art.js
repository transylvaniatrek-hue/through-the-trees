/* Pixel art for the shop, drawn in code with the kit (kit.js), one dot to a world unit.
   Pictures are canvases; use put() to draw one on the game's own canvas. */
(function () {
  var Q = T.kit, R = Q.R, E = Q.E, P = Q.P, or = Q.or, and = Q.and, cut = Q.cut, dk = Q.dk, lt = Q.lt, mix = Q.mix, OL = Q.OL, cache = {};
  var WD = '#e1b593', WD2 = '#b98468', WD3 = '#9d6f63', CREAM = '#fbf2e2', FRAME = '#c98f6c';
  function kit(key, w, h, draw) { if (!cache[key]) { var k = new Q.Kit(w, h); draw(k); cache[key] = k.canvas(); } return cache[key]; }
  function sprite(key, w, h, draw, edge) { // little pictures made of blocks, outlined afterwards
    return kit(key, w, h, function (k) {
      draw(function (c, x, y, ww, hh) { if (ww !== 0) k.r(c, x, y, ww || 1, hh || 1); });
      var on = [], i, x, y, a = k.a, c = Q.rgb(edge || OL); for (i = 0; i < w * h; i++) on[i] = a[i * 4 + 3];
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = y * w + x; if (!on[i] && ((x && on[i - 1]) || (x < w - 1 && on[i + 1]) || (y && on[i - w]) || (y < h - 1 && on[i + w]))) k.dot(x, y, c); }
    });
  }
  function put(g, c, x, y) { g.drawImage(c, x, y); }
  function rnd(n) { var v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); }

  /* ---------- people: who wears what (people.js draws them) ---------- */
  var HAIR = ['#7a5245', '#4a3d49', '#a0603c', '#d98a4c', '#8f8a94', '#f0c25e'];
  var LOOK = {
    hero: { skin: 0, hair: '#f5cf6b', style: 'curly', shirt: '#56749a', pants: '#8a604f', shoes: '#a4574f', leaf: 1 },
    clerk: { skin: 0, hair: '#8f6349', style: 'quiff', beard: '#8f6349', specs: '#54434a', shirt: '#c3b2ae', plaid: '#7d6670', tee: '#5a4b58', pants: '#5f7f9a', shoes: '#6d5550' },
    wipeT: { skin: 5, hair: '#4a3d49', style: 'bun', rings: 1, lips: '#b8424e', shirt: '#f6efe4', sash: '#a67fc4', skirt: '#8767a8', shoes: '#6d5290' },
    osT: { skin: 0, hair: '#6f5a55', beanie: '#8f949c', specs: '#6d6470', shirt: '#76a487', keffi: '#b9d766', pants: '#56708c', shoes: '#6d5550' },
    hwT: { skin: 0, hair: '#5b4440', style: 'wavy', beard: '#6b4d45', shirt: '#4f9088', cat: '#f2c14e', pants: '#4f5f78', shoes: '#b9514f' }
  };
  LOOK.spaT = { skin: 5, hair: '#3f3138', style: 'quiff', shirt: '#fbf3e4', vest: '#3f5f7c', tie: '#1fa89c', pants: '#4a5068', shoes: '#8a5a42' };
  var PRO = { // after training: the same people, dressed up a notch
    clerk: { shirt: '#c95f58', plaid: '#8f3f48', tee: '#f1e6d8', phones: '#f2b93f', shoes: '#f1e6d8' },
    wipeT: { shirt: '#c0485a', sash: 0, blouse: '#fbf3e4', skirt: '#5a4a60', shades: 1, shoes: '#c0485a', tieC: '#e0705f' },
    osT: { beanie: '#54505f', shirt: '#5c5768', jacket: '#8fbf9a', shades: 1, specs: 0, shoes: '#f1e6d8', keffi: '#c6e46c' },
    hwT: { style: 'pony', shirt: '#4a5f92', shades: 1, shoes: '#d9625a' }
  };
  Object.keys(PRO).forEach(function (k) { var L = {}, q; for (q in LOOK[k]) L[q] = LOOK[k][q]; for (q in PRO[k]) L[q] = PRO[k][q]; LOOK[k + '+'] = L; });
  function staff(S, k) { return S.lv[k] > 1 ? k + '+' : k; }
  function pick(a, n) { return a[n % a.length]; }
  function dress(words, n) { // the words are explained in looks.js
    var w = {}, a = n >> 1, b = n >> 3, d = n >> 5; words.split(' ').forEach(function (q) { w[q] = 1; });
    var skin = n % 5, dark = skin === 2 || skin === 3, man = w.m ? 1 : w.w ? 0 : a % 2;
    var L = { skin: skin, pants: pick(['#5f6c92', '#7d6358', '#5c6c76', '#8a7360'], b), shoes: '#6d5550' };
    L.shirt = pick(['#cf6f5c', '#5f9a78', '#d39a4a', '#8474b8', '#5f94ba', '#c87896', '#6a86a4'], n);
    L.hair = dark ? pick(['#4a3d49', '#3f3138', '#5b4440'], b) : pick(['#7a5245', '#4a3d49', '#a0603c', '#d98a4c', '#e0b45c'], b);
    if (w.mid && b % 2) L.hair = pick(['#a39ca4', '#8f8a94'], d);
    L.style = man ? pick(dark ? ['short', 'afro', 'short'] : ['short', 'quiff', 'short'], b) : pick(dark ? ['afro', 'bun', 'curly', 'long'] : ['long', 'bob', 'bun', 'pony', 'wavy'], b);
    if (man && (w.adult || w.mid) && d % 3 === 0) L.beard = L.hair;
    if (w.old) { L.hair = pick(['#eeeae4', '#d6d0d6', '#e2dcd4'], b); L.style = man ? 'short' : pick(['gran', 'bob', 'gran'], b); L.shirt = pick(['#cf8f8c', '#8fae86', '#c99a6c', '#8fa3c4'], d); if (!w.plaid && !w.org) L.cardigan = 1; if (man && d % 4 === 0) L.beard = L.hair; if (b % 3 === 0) L.glasses = 1; }
    if (w.any) w[pick(['sweater', 'collar', 'cardigan', 'jacket', 'plaid', 'dress'], d + b)] = 1;
    if (w.dress) { if (man) w.collar = 1; else L.skirt = pick(['#6a7aa4', '#8f6a92', '#5f8a80'], b); }
    if (w.collar) L.collar = 1;
    if (w.cardigan) L.cardigan = 1;
    if (w.plaid) { L.shirt = pick(['#c3685e', '#6f8fb0', '#6f9a72', '#c79a58'], n); L.plaid = pick(['#7d4a50', '#46607c', '#466a50', '#8a6236'], n); L.tee = '#f1e6d8'; }
    if (w.jacket) { L.shirt = pick(['#5a6a8c', '#7a6358', '#56786c', '#6f6078'], n); L.jacket = pick(['#f1e6d8', '#e6c98c', '#d9a08c'], b); }
    if (w.tie) { L.shirt = '#54607c'; L.tie = pick(['#d9625a', '#e6ad4c', '#5fa884'], n); L.pants = '#454f68'; }
    if (w.scarf) L.scarf = pick(['#f2c14e', '#d9777a', '#79b0a4'], b + 1);
    if (w.scrubs) { L.shirt = L.pants = '#5fa3ac'; L.vneck = 1; }
    if (w.apron) { L.shirt = pick(['#cf6f5c', '#6a86a4', '#d39a4a'], n); L.apron = '#fbf3e4'; }
    if (w.rescue) { L.shirt = '#e07f3c'; L.vest = '#f6d56a'; L.beanie = '#54607c'; }
    if (w.fire) { L.shirt = '#b94a44'; L.vest = '#f2c14e'; L.cap = '#8f3f48'; L.style = 'cap'; }
    if (w.army) { L.shirt = '#7a8560'; L.pants = '#6a6a50'; L.style = man ? 'short' : 'bun'; }
    if (w.navy) { L.shirt = '#3f5a84'; L.style = man ? 'short' : 'bun'; }
    if (w.work) { L.shirt = '#6f8296'; L.collar = 1; L.pants = '#54607c'; }
    if (w.dark) L.shirt = '#5a4b62';
    if (w.dino || w.frog) L.shirt = '#7fb45c';
    if (w.bees) L.shirt = '#efbf45';
    if (w.cat) { L.shirt = '#8474b8'; L.cat = '#f2c14e'; }
    if (w.org && !w.scrubs && !w.tie) L.shirt = '#5fa08c';
    if (w.org) { L.vest = '#f2c14e'; L.pants = '#5c6c76'; }
    if (w.curls) L.style = 'curly';
    if (w.pack) L.pack = pick(['#5c9270', '#b9605c', '#6a5f94'], b);
    if (w.cap) { L.style = 'cap'; L.cap = pick(['#d9625a', '#4f7fa4', '#5c9270'], b); }
    if (w.beanie) L.beanie = pick(['#d9777a', '#79a4c4', '#a48cc4'], b);
    if (w.beret) { L.beret = '#d9625a'; L.style = man ? 'short' : 'bob'; }
    if (w.phones) L.phones = pick(['#5cbcae', '#e0806a'], b);
    if (w.glasses) L.glasses = 1;
    if (w.shades) L.shades = 1;
    if (w.camera) L.camera = 1;
    if (w.aid) { L.aid = '#4f9ad0'; L.style = man ? 'short' : 'bun'; }
    if (w.wheels) L.wheels = '#4f7fa4';
    return L;
  }
  function visitor(c, after) {
    var words = T.lookOf(c).split(' > '); if (words[0]) return dress(words[after && words[1] ? 1 : 0], c.look);
    var n = c.look, L = { skin: n % 5, hair: HAIR[(n >> 2) % 5], style: ['short', 'long', 'bun', 'afro', 'bob'][(n >> 3) % 5], pants: ['#5f6c92', '#7d6358', '#5c6c76', '#8a7360'][n % 4], shoes: '#6d5550' };
    var s = ['#e0806a', '#74a98a', '#e6ad5c', '#9484c4', '#74a9cc', '#d98aa8'][(n >> 1) % 6];
    if (c.org) { L.shirt = '#5fa08c'; L.vest = '#f2c14e'; }
    else if (c.who === 'senior') { L.shirt = ['#cf8f8c', '#8fae86', '#c99a6c'][n % 3]; L.hair = ['#eeeae4', '#d6d0d6', '#e2dcd4'][n % 3]; L.glasses = n % 3 > 0; L.style = n % 2 ? 'gran' : 'short'; L.cardigan = 1; }
    else if (c.who === 'student') { L.shirt = ['#e89a5c', '#74a9cc', '#e07f78'][n % 3]; L.pack = '#5c9270'; L.style = n % 3 ? L.style : 'cap'; L.cap = '#d9625a'; }
    else if (c.who === 'job') { L.shirt = '#66749a'; L.tie = ['#d9625a', '#e6ad4c', '#5fa884'][n % 3]; L.pants = '#54607c'; }
    else if (c.who === 'art') { L.shirt = '#7a6a84'; L.beret = '#d9625a'; L.scarf = '#f2c14e'; L.style = n % 2 ? 'long' : 'bob'; }
    else if (c.who === 'artist') { L.shirt = '#8474b8'; L.phones = '#5cbcae'; L.hair = ['#e08aae', '#6cbcc8', '#a48cdc'][n % 3]; L.style = n % 2 ? 'bob' : 'short'; }
    else { L.shirt = s; L.collar = n % 2; }
    return L;
  }
  var folk = {}, crowd = 0;
  function who(c) { return c.k + (c.who || '') + c.look + (c.org || '') + (c.k === 'spa' ? 's' + c.iss : c.story || ''); } // one name for each look, for the pictures already drawn
  function person(key, L, dir, pose, f, face) {
    // dir f|b|r (l is flipped by the caller); pose stand|walk|hold|sit|cheer; f is the walk frame
    var k = [key, dir, pose, f, face].join();
    if (!folk[k]) { if (++crowd > 700) { folk = {}; crowd = 1; } folk[k] = T.figure(L, dir, pose, f, face); } // visitors keep changing, so start over now and then
    return folk[k];
  }

  /* ---------- devices: 26 x 24, middle at 13,12 ---------- */
  function device(d) {
    var st = d.known ? 'x' : d.stage;
    return kit('d' + d.y + st, 26, 24, function (k) {
      var raw = st === 0 || st === 'x', scr = { x: '#8a4a4c', 0: '#8d8274', 1: '#4f7fb0', 2: '#5fae78' }[st], age = function (c) { return raw ? mix(c, '#8a6f55', st ? .42 : .34) : c; };
      function screen(x, y, w, h, line) {
        k.S(R(x, y, w, h), scr, { line: line, d: .15, l: .12 }); var m = x + (w >> 1), b = y + h - 3;
        if (st === 2) { k.px('#f3f9ea', x + 2, y + 1, x + 1, y + 2, m - 2, b, m + 1, b); k.r('#f3f9ea', m - 1, b + 1, 2, 1); }
        if (st === 1) k.px('#a9cdea', x + 2, y + 1, x + 1, y + 2);
        if (st === 0) { k.px('#b3a896', x + 1, y + 1, x + 2, y + 1); k.px('#6f6558', x + w - 3, b + 1, x + w - 4, b + 1); }
        if (st === 'x') { k.px('#f0a394', m - 2, y + 1, m - 1, y + 2, m, y + 3, m + 1, y + 4, m + 1, y + 1, m, y + 2, m - 1, y + 3, m - 2, y + 4); }
      }
      var i, dark = '#1f1c24';
      if (d.y === 'c') { // Chromebook: small, with a black frame
        var K = raw ? '#48403f' : '#33313a'; k.S(R(6, 6, 14, 10, 1), K, { line: dark, d: 0, l: .12 }); screen(8, 8, 10, 6, dark);
        k.S(P([[5, 17], [20, 17], [21, 21], [4, 21]]), raw ? '#575050' : '#45434e', { line: dark, d: 0, l: .18 }); for (i = 0; i < 13; i++) k.px('#8a8894', 6 + i, 18 + i % 2);
      } else if (d.y === 'l') { // laptop: bigger, with a grey frame
        k.S(R(3, 1, 19, 14, 1), age('#b4b8c0'), { d: .18 }); screen(6, 4, 13, 8, '#7c808a');
        k.S(P([[2, 16], [23, 16], [24, 21], [1, 21]]), age('#c9ccd2')); for (i = 0; i < 18; i++) k.px(age('#858993'), 4 + i, 17 + i % 2); k.r(age('#9a9ea8'), 10, 20, 6, 1);
      } else { // desktop: a tower and its monitor
        k.S(R(1, 1, 7, 20, 1), age('#e4dfd2')); for (i = 0; i < 3; i++) k.r(age('#9a928a'), 2, 4 + i * 3, 5, 1); k.px(st === 2 ? '#5fae78' : st === 'x' ? '#d9625a' : '#e58a4e', 4, 15); k.px(age('#9a928a'), 4, 17);
        k.S(R(14, 17, 6, 3), age('#b9b3a6')); k.S(R(10, 3, 15, 13, 1), age('#e9e4d6')); screen(12, 5, 11, 9, '#7c766e');
      }
    });
  }
  function badge(st) { // 13 x 13 speech bubble with the state in it
    return kit('b' + st, 13, 13, function (k) {
      var c = { x: '#c9544c', 0: '#a08058', 1: '#4a86bc', 2: '#5a8a68' }[st], i = { x: '#d9625a', 0: '#8a6a4a', 1: '#4f8fc8', 2: '#5fae70' }[st];
      k.S(or(R(1, 1, 11, 10, 3), R(1, 8, 4, 4)), '#fdf9ef', { line: c, d: .06, l: 0 });
      if (st === 'x') [[4, 4], [5, 5], [6, 6], [7, 7], [8, 8], [8, 4], [7, 5], [5, 7], [4, 8]].forEach(function (q) { k.r(i, q[0], q[1], 1, 1); });
      else if (st === 0) k.art(4, 3, ['.ooo.', 'o...o', '...o.', '..o..', '.....', '..o..'], { o: i });
      else k.px(i, 3, 5, 3, 6, 4, 6, 4, 7, 5, 7, 5, 8, 6, 6, 6, 7, 7, 5, 7, 6, 8, 4, 8, 5, 9, 3, 9, 4);
    });
  }
  var MINI = { c: 10, l: 11, d: 13 };
  function mini(y) { // a computer small enough for three to fit in one bubble; 11 tall
    return kit('m' + y, MINI[y], 11, function (k) {
      var p = function (c, x, up, w, h) { k.r(c, x, 11 - up, w, h); };
      if (y === 'c') { p('#1f1c24', 1, 8, 8, 6); p('#6fbf88', 2, 7, 6, 4); p('#1f1c24', 0, 2, 10, 2); p('#8a8894', 2, 2, 6, 1); }
      if (y === 'l') { p(OL, 1, 10, 9, 8); p('#b4b8c0', 2, 9, 7, 6); p('#5fae78', 3, 8, 5, 4); p(OL, 0, 2, 11, 2); p('#c9ccd2', 1, 2, 9, 1); }
      if (y === 'd') { p(OL, 0, 11, 5, 11); p('#e4dfd2', 1, 10, 3, 9); p('#9a928a', 1, 8, 3, 1); p('#e58a4e', 2, 4, 1, 1); p(OL, 5, 10, 8, 8); p('#e9e4d6', 6, 9, 6, 6); p('#5fae78', 7, 8, 4, 4); p(OL, 8, 2, 3, 2); }
    });
  }
  function ribbon() { // marks someone a tracked grant is looking for
    return kit('rib', 11, 14, function (k) { k.S(R(3, 7, 2, 5), '#d9625a', { d: 0, l: 0 }); k.S(R(6, 7, 2, 5), '#d9625a', { d: 0, l: 0 }); k.S(E(5, 5, 4, 4), '#f7c44e'); k.r('#fff3b0', 4, 4, 2, 2); });
  }
  function star(on) {
    return kit('s' + (on ? 1 : 0), 7, 7, function (k) { k.art(0, 0, ['...o...', '..oho..', 'oohyyoo', 'ohyyydo', '.oyyyo.', '.oydyo.', '.oo.oo.'], on ? { o: '#8a5a3a', h: '#ffe9a0', y: '#f7c44e', d: '#dc9a3a' } : { o: '#b9a48e', h: '#efe2cd', y: '#e6d6bd', d: '#d9c6aa' }); });
  }

  /* ---------- persona icons: 15 x 13 ---------- */
  function icon(who) {
    return sprite('i' + who, 17, 15, function (p) {
      if (who === 'senior') { p('#e07a78', 3, 3, 4, 4); p('#e07a78', 9, 3, 4, 4); p('#e07a78', 2, 4, 12, 3); p('#e07a78', 3, 7, 10, 2); p('#d96a68', 5, 9, 6, 1); p('#d96a68', 6, 10, 4, 1); p('#d96a68', 7, 11, 2, 1); p('#fbd0c8', 4, 4, 2, 1); }
      if (who === 'student') { p('#5a6c9a', 8, 2, 1, 1); p('#5a6c9a', 6, 3, 5, 1); p('#5a6c9a', 3, 4, 11, 1); p('#5a6c9a', 1, 5, 15, 1); p('#5a6c9a', 4, 6, 9, 1); p('#7a8cba', 5, 7, 7, 3); p('#f2b957', 14, 6, 1, 5); p('#f2b957', 13, 10, 3, 2); }
      if (who === 'job') { p('#b07a56', 2, 5, 13, 8); p('#c98f6c', 2, 5, 13, 1); p('#8a5f50', 2, 8, 13, 1); p('#8a5f50', 6, 2, 5, 1); p('#8a5f50', 6, 3, 1, 2); p('#8a5f50', 10, 3, 1, 2); p('#f7d05a', 7, 8, 3, 2); }
      if (who === 'art') { p('#e1b593', 3, 3, 11, 8); p('#e1b593', 2, 5, 13, 5); p('#e1b593', 5, 2, 7, 10); p('#d9625a', 5, 4, 2, 2); p('#5f86c4', 9, 3, 2, 2); p('#5fae70', 12, 6, 2, 2); p('#f2c14e', 4, 8, 2, 2); p('#fdf9ef', 9, 8, 3, 2); }
      if (who === 'artist') { p('#7a6a94', 1, 2, 13, 9); p('#a9dbe4', 2, 3, 11, 7); p('#e79ab8', 3, 6, 4, 3); p('#f2c14e', 8, 4, 2, 2); p('#7a6a94', 6, 11, 3, 2); p('#b07a56', 14, 3, 1, 5); p('#b07a56', 13, 7, 1, 2); p('#f2b957', 12, 9, 1, 2); }
      if (who === 'org') { [[2, '#e6ad5c'], [6, '#5fa08c'], [10, '#e0806a']].forEach(function (a, i) { var y = i === 1 ? 2 : 4; p('#fbd9c0', a[0] + 1, y, 3, 3); p(a[1], a[0], y + 3, 5, 12 - y - 3); }); }
      if (who === 'part') { p('#5fa06c', 1, 4, 15, 6); p('#86c08c', 1, 4, 15, 1); p('#4a8258', 1, 9, 15, 1); [2, 6, 10].forEach(function (x) { p('#43414c', x + (x > 6 ? 1 : 0), 5, 3, 3); p('#6d6a78', x + (x > 6 ? 1 : 0), 5, 3, 1); }); [1, 3, 5, 9, 11, 13].forEach(function (x) { p('#f2b957', x + 1, 10, 1, 2); }); p('#5fa06c', 1, 10, 1, 1); p('#5fa06c', 15, 10, 1, 1); } // a stick of RAM
    });
  }

  /* ---------- the shop ---------- */
  function planks(k, x0, x1, y0, y1) { // honey wood floor
    var h = 14, len = 58, C = ['#f1d5ae', '#f1d5ae', '#efcfa6', '#f3d9b4', '#ecca9f'], r, n, x, y, i;
    for (y = y0, r = 0; y < y1; y += h, r++) for (x = Math.floor(x0 / len) * len - (r * 37) % len, n = 0; x < x1; x += len, n++) {
      k.r(C[Math.floor(rnd(r * 7 + n * 3 + 1) * 5)], x, y, len, h); k.r('#f7e2c1', x, y + 1, len, 1); k.r('#dfb791', x, y, len, 1); k.r('#dfb791', x, y, 1, h);
      for (i = 0; i < 2; i++) k.r('#e3bf97', x + 5 + rnd(r * 5 + n + i * 9) * 36, y + 4 + rnd(r + n * 4 + i) * 8, 5 + rnd(n + i + r) * 9, 1);
    }
  }
  var WIN = [160, 228, 296];
  /* What you see outside: the Blue Ridge, each ridge paler the farther off it is, with a few trees close to the glass.
     g is the pane, y its top and h its height; o slides along the mountains so every window shows its own stretch. */
  function outside(k, g, x, y, w, h, o) {
    var line = function (base, amp, f, seed) { return function (i) { var t = i + o; return y + h * (base - amp * (.5 + .3 * Math.sin(t * f + seed) + .16 * Math.sin(t * f * 2.3 + seed * 2) + .07 * Math.sin(t * f * 5.1 + seed))); }; };
    var fill = function (l, c, hi) { k.f(and(g, function (i, j) { return j >= Math.round(l(i)); }), c); if (hi) k.f(and(g, function (i, j) { return j === Math.round(l(i)); }), hi); };
    k.f(g, '#c6dff0'); k.f(and(g, function (i, j) { return j > y + h * .22; }), '#dbe8ee'); k.f(and(g, function (i, j) { return j > y + h * .36; }), '#f3e6da');
    fill(line(.56, .34, .06, 1.2), '#b3cae3', '#c3d6ea'); fill(line(.68, .3, .075, 3.9), '#8fb0d4', '#a3c0de'); fill(line(.8, .28, .09, .4), '#6c93bf', '#80a4cb'); fill(line(.92, .24, .11, 2.6), '#4f7aa3', '#6289b0');
    fill(line(1, .14, .16, 5), '#4e8078', '#64958a'); k.f(and(g, function (i, j) { return j > y + h - 3; }), '#8fb88e');
  }
  function closePine(k, g, x, y, H) { // an evergreen just outside
    var i, n = 5; k.f(and(R(x - 1, y - 4, 3, 6), g), '#6f4c42');
    for (i = 0; i < n; i++) { var top = y - H + i * (H - 6) / n, hh = (H - 4) / n + 4, r = 3.5 + i * 1.75, t = P([[x + .5, top], [x + .5 + r, top + hh], [x + .5 - r, top + hh]]); k.f(and(t, g), '#2f5f50'); k.f(and(P([[x, top + 1], [x + r * .35, top + hh - 2], [x - r + 1, top + hh - 1]]), g), '#4a8468'); }
  }
  function closeCherry(k, g, x, y, s) { // a big blossom tree, close enough that its top runs out of the frame
    k.f(and(P([[x - 3, y], [x - 2, y - 16], [x + 2, y - 16], [x + 4, y]]), g), '#7d5548'); k.f(and(R(x - 2, y - 15, 1, 14), g), '#9c6f5d');
    k.f(and(P([[x, y - 11], [x + s * 12, y - 20], [x + s * 13, y - 18], [x + s * 1, y - 7]]), g), '#7d5548');
    var B = [[-3, -24, 11, 7], [7, -26, 10, 7], [13, -20, 7, 5], [-9, -20, 6, 4.6]].map(function (b) { return E(x + s * b[0], y + b[1], b[2], b[3]); }), m = and(or(B), g); k.f(m, '#f3b6c0'); k.f(and(m, function (i, j) { return !or(B)(i, j + 2); }), '#d98c9f');
    [[-5, -23], [3, -20], [9, -23], [14, -21], [-10, -21]].forEach(function (b) { k.f(and(E(x + s * b[0], y + b[1], 2.6, 1.3), g), '#fbd5d8'); });
  }
  function closeDogwood(k, g, x, y, s) { // a dogwood: slim forked trunk, flat tiers of leaves, white four-petal flowers
    var B = [[-1, -26, 12, 5], [8, -19, 7, 3.4], [-8, -17, 6, 3]].map(function (b) { return E(x + s * b[0], y + b[1], b[2], b[3]); }), m = and(or(B), g);
    k.f(and(P([[x - 2, y], [x - 1, y - 24], [x + 1, y - 24], [x + 3, y]]), g), '#75594f'); k.f(and(R(x - 1, y - 14, 1, 13), g), '#957668');
    [[8, -19], [-8, -17]].forEach(function (b) { k.f(and(P([[x, y - 10], [x + s * b[0], y + b[1]], [x + s * b[0], y + b[1] + 2], [x, y - 7]]), g), '#75594f'); });
    k.f(m, '#f4f3ea'); k.f(and(m, function (i, j) { return !or(B)(i, j + 2); }), '#b9cdb4'); // so full of bloom that only the undersides show leaf
    [[-10, -26], [-4, -28], [1, -25], [6, -28], [10, -25], [-5, -23], [6, -20], [11, -19], [-10, -17], [-5, -18]].forEach(function (b) {
      var a = x + s * b[0], c = y + b[1]; k.f(and(or([R(a - 1, c - 1, 1, 1), R(a + 1, c - 1, 1, 1), R(a - 1, c + 1, 1, 1), R(a + 1, c + 1, 1, 1)]), g), '#a9c6a0');
      k.f(and(or([R(a - 1, c, 3, 1), R(a, c - 1, 1, 3)]), g), '#ffffff'); k.f(and(R(a, c, 1, 1), g), '#e3c65a');
    });
  }
  function win(k, x, n) { // honey frames, blinds rolled up, the Blue Ridge outside
    k.S(R(x, 10, 57, 35, 1), FRAME); var g = R(x + 3, 13, 51, 29); k.f(Q.grow(g), OL); outside(k, g, x, 13, 51, 29, x);
    [function () { closeCherry(k, R(x + 3, 13, 23, 29), x + 10, 42, 1); closePine(k, g, x + 48, 42, 19); }, function () { closePine(k, g, x + 9, 42, 25); closePine(k, g, x + 19, 42, 16); }, function () { closePine(k, g, x + 7, 42, 17); closeDogwood(k, R(x + 31, 13, 23, 29), x + 43, 42, 1); }][n]();
    k.r('#fbf6ec', x + 3, 13, 51, 1); k.r('#e8ddcb', x + 3, 14, 51, 1);
    k.r(FRAME, x + 26, 12, 4, 31); k.r(OL, x + 26, 12, 1, 31); k.r(OL, x + 30, 12, 1, 31); k.S(R(x - 1, 43, 59, 3), WD);
  }
  function plant(k, x, y, small) { // stands on x,y
    var m = '#3f6650', L = small ? [[-4, -15, 1.8, 6, -28], [5, -15, 1.8, 6, 28], [0, -18, 1.8, 6, 0], [-2, -16, 1.8, 6, -10], [3, -16, 1.8, 6, 10]] : [[-6, -13, 6, 2.4, 18], [6, -13, 6, 2.4, -18], [-7, -18, 5.5, 2.5, 42], [7, -18, 5.5, 2.5, -42], [0, -21, 2.6, 6.5, 0], [-3, -15, 2.4, 5, -30], [3, -15, 2.4, 5, 30]];
    if (small) { k.S(P([[x - 4, y - 7], [x + 5, y - 7], [x + 4, y], [x - 3, y]]), '#c9685c'); k.S(R(x - 5, y - 10, 11, 3, 1), '#d97f70'); }
    else { k.shadow(x, y, 9); k.S(P([[x - 5, y - 8], [x + 6, y - 8], [x + 4, y], [x - 3, y]]), '#c98a62'); k.S(R(x - 6, y - 11, 13, 3, 1), '#d99b72'); }
    L.forEach(function (l) { var s = E(x + l[0], y + l[1], l[2], l[3], l[4]); k.S(s, '#6fa36b', { line: m, d: 0, l: 0 }); k.f(and(s, function (i, j) { return !s(i + (small ? 1 : 0), j + (small ? 0 : 2)); }), small ? '#9bcf8a' : '#558a5c'); if (!small) k.f(and(s, function (i, j) { return !s(i, j - 2); }), '#93c07f'); });
  }
  function desk(k, x, y, w, h, top, tone) {
    k.shadow(x + w / 2, y + h, w / 2 + 3, 3); k.S(R(x + 2, y + top - 1, w - 4, h - top + 1), tone || WD2, { n: 2 }); k.S(R(x, y, w, top, 1), WD, { n: 2 }); k.r('#d3a283', x + 1, y + top - 4, w - 2, 1); k.r('#a3705d', x + 3, y + top + 1, w - 6, 2);
  }
  /* The shop itself. Upgrades show: goods fill the wall shelves with Advertising, clocks and plants go with
     Outreach, and the Waiting Room gets softer chairs, a WiFi sticker, a coffee cart and a radio. */
  function paintShop(k, S, x0, y0, x1, y1) {
    var L = S.lv, i, big = T.shelfSize(S) > 12, w = x1 - x0;
    k.r(CREAM, x0, y0, w, 64 - y0); k.r('#f3e3cf', x0, y0, w, Math.max(1, -y0 + 1)); for (i = x0; i < x1; i += 2) k.r('#f3e3cf', i, 1);
    k.r('#d9a985', x0, 57, w, 7); k.r('#b98468', x0, 57, w, 1); k.r('#e9c3a0', x0, 59, w, 1); planks(k, x0, x1, 64, y1); k.r('#a3705d', x0, 64, w, 1);
    WIN.forEach(function (x) { k.f(P([[x + 4, 106], [x + 27, 106], [x + 7, 138], [x - 16, 138]]), '#f8e4c4'); k.f(P([[x + 32, 106], [x + 55, 106], [x + 35, 138], [x + 12, 138]]), '#f8e4c4'); }); // sun on the floor
    // the display by the door
    [22, 36, 50].forEach(function (y) { k.S(R(46, y - 7, 103, 6, 1), WD); k.r('#c99270', 47, y - 3, 101, 2); k.r('#e6d3bd', 50, y, 96, 1); });
    ['#8b93d6', '#5a6070', '#d96a68', '#5f9ca0', '#e0a04a', '#5fa06c'].slice(0, L.adv > 1 ? 6 : 3).forEach(function (c, n) { var x = 51 + n * 16.6 | 0; k.S(R(x, 10, 10, 8), c); k.r('#fbf3e4', x + 3, 13, 4, 2); });
    ['#8a8f9c', '#f2b957', '#8a8f9c', '#74b4d4', '#74949c', '#d96a68'].slice(0, L.adv > 2 ? 6 : 3).forEach(function (c, n) { var x = 52 + n * 16.4 | 0; k.S(R(x, 26, 5, 7), '#fbf3e4'); k.r('#54434a', x, 26, 5, 2); k.r(c, x + 1, 29, 3, 3); });
    if (L.adv > 3) for (i = 0; i < 5; i++) { k.S(R(55 + i * 19, 38, 11, 8), '#5f86c4'); k.r('#a8d4ea', 58 + i * 19, 40, 5, 4); }
    WIN.forEach(function (x, n) { win(k, x, n); });
    // clocks made from old circuit boards
    [[218, 13], [286, 23], [354, 11], [218, 32], [354, 33]].slice(0, 1 + L.out).forEach(function (q, n) { var x = q[0] + 1, y = q[1]; k.S(R(x, y, 7, 11), n & 1 ? '#8cc3d4' : '#6fae7c'); k.r('#fbf3e4', x + 1, y + 2, 5, 7); k.px('#d9625a', x + 3, y + 3, x + 3, y + 4, x + 4, y + 5); k.px('#54434a', x + 3, y + 5); k.px('#f7d05a', x + 1, y + 1, x + 5, y + 9); });
    // hanging beam and sign
    k.S(R(174, -9, 4, 9), '#8f6058'); k.S(R(334, -9, 4, 9), '#8f6058'); k.S(R(164, 1, 186, 5, 1), '#8f625c'); k.r('#ab7d72', 166, 2, 182, 1);
    k.S(R(80, 1, 36, 6, 1), '#8cc3d4'); k.r('#f6fbf4', 83, 3, 8, 2); k.r('#f6fbf4', 94, 3, 8, 2); k.r('#f6fbf4', 105, 3, 8, 2);
    // front door
    k.S(R(16, 7, 13, 3), '#f1f4e6', { line: '#5a8a68' }); k.px('#5a8a68', 18, 8, 20, 8, 22, 8, 24, 8, 26, 8);
    k.S(R(6, 13, 32, 51), '#a3705d'); k.S(R(9, 16, 26, 48), '#8f6055'); var g = R(12, 19, 20, 18); k.S(g, '#bfe0e2', { d: 0, l: 0 }); outside(k, g, 12, 19, 20, 18, 40); closePine(k, g, 28, 37, 13); k.f(and(g, function (x, y) { return (x + y) % 22 < 2; }), '#e6f4f1'); k.r('#8f6055', 21, 19, 2, 18); k.r('#83564f', 13, 43, 17, 18); k.S(R(31, 44, 2, 5), '#f2b957');
    if (L.wait >= 2) { k.r('#fdf9ef', 23, 21, 9, 8); k.r('#5f86c4', 24, 22, 7, 1); k.r('#5f86c4', 25, 24, 5, 1); k.r('#5f86c4', 27, 26, 1, 2); }
    // waiting area
    k.oy += T.D; // the front of the room
    var at = [1, 0, 2, 3, 4].slice(0, T.seats(S)).sort(); at.forEach(function (n) { chair(k, T.SEATS[n], L.wait); });
    // the back corner, and plants
    k.S(R(401, 147, 74, 44), '#a8765c', { n: 2 }); k.S(R(400, 133, 34, 17, 1), WD); k.r('#8f6055', 435, 149, 39, 2);
    if (L.out < 4) plant(k, 232, 184);
    if (!big) { // front desk with an old monitor
      desk(k, 354, 163, 44, 33, 12); k.S(R(363, 164, 9, 2, 1), '#b1aba2'); k.S(R(366, 159, 4, 6), '#b1aba2'); k.S(R(358, 148, 20, 12, 1), '#c9c4ba', { n: 2 }); plant(k, 388, 167, 1);
      [359, 383].forEach(function (x) { k.S(R(x, 179, 9, 12), '#f3e3cf', { line: '#8f6055' }); for (i = 0; i < 4; i++) k.r('#c9a992', x + 2, 181 + i * 2, 5, 1); });
    }
    if (L.wait >= 4) { k.S(R(214, 166, 12, 26), WD2, { n: 2 }); k.S(R(213, 164, 14, 4, 1), WD); k.S(R(216, 153, 8, 11), '#8f625c'); k.px('#f2b957', 218, 155, 220, 155); k.S(R(219, 160, 3, 3), '#fdf9ef'); k.r('#fdf9ef', 217, 173, 5, 6); k.r('#d9625a', 218, 175, 3, 2); }
    k.oy -= T.D; plant(k, 160, 72); plant(k, 226, 72);
    if (L.wait >= 5) { k.S(R(304, 35, 13, 8, 1), '#d9625a'); k.S(E(307.5, 39, 1.4, 1.4), '#f6efe4'); k.S(E(313.5, 39, 1.4, 1.4), '#f6efe4'); k.r(OL, 315, 30, 1, 4); }
    // mushrooms and grass where the shop meets the frame
    [[x0 + 5, 1], [x1 - 6, -1]].forEach(function (q) { k.f(E(q[0] + q[1] * 6, y1 - 1, 24, 6), '#9ab87a'); k.f(E(q[0] + q[1] * 6, y1, 24, 6), '#b9c98a'); shroom(k, q[0] + q[1] * 4, y1 - 5, 1); shroom(k, q[0] + q[1] * 14, y1 - 4); });
    // the wooden frame around the room
    [[x0, y0, 3, y1 - y0], [x1 - 3, y0, 3, y1 - y0], [x0, y1 - 4, w, 4]].forEach(function (q) { k.r('#cb9676', q[0], q[1], q[2], q[3]); }); k.r(OL, x0 + 3, y0, 1, y1 - y0 - 4); k.r(OL, x1 - 4, y0, 1, y1 - y0 - 4); k.r(OL, x0 + 3, y1 - 5, w - 6, 1); k.r('#dfae8c', x0 + 4, y1 - 4, w - 8, 1);
  }
  function shroom(k, x, y, big) { var r = big ? 6 : 4; k.S(R(x - 1, y - 6, 3, 6), '#f6ead9'); k.S(and(E(x, y - 7, r, r * .85), function (i, j) { return j <= y - 6; }), '#d9625a'); k.px('#fbf0de', x - 2, y - 10, x - 1, y - 10, x + 2, y - 9, x - 3, y - 7, x + 1, y - 7); }
  function chair(k, x, lv) {
    var c = lv >= 3 ? '#8fc0cb' : '#c3b4a6', d = lv >= 3 ? '#86b7c4' : '#b5a495', ln = lv >= 3 ? '#4a5a6e' : OL;
    k.shadow(x, 203, 12); k.S(or(R(x - 9, 194, 3, 7), R(x + 7, 194, 3, 7)), '#8a6050'); k.S(R(x - 11, 167, 23, 22, 4), d, { line: ln, n: 2, d: .22 }); k.S(E(x, 188, 12.4, 7), c, { line: ln, n: 3 }); k.r(lt(c, .5), x - 7, 169, 9, 1); k.r(lt(c, .5), x - 6, 183, 8, 1);
    if (lv >= 5) { k.S(R(x - 6, 172, 13, 11, 2), '#f5cf6b', { n: 2 }); k.r('#fbe7a4', x - 3, 174, 4, 1); }
  }
  function counter(k, S) {
    desk(k, 43, 75, 112, 27, 12);
    k.S(R(46, 89, 58, 11, 1), '#a3705d'); [109, 124, 139].forEach(function (x) { k.r('#a3705d', x, 90, 13, 10); k.r('#8f6055', x, 90, 13, 1); k.r('#8f6055', x, 90, 1, 10); }); k.S(R(112, 91, 6, 5), '#6fb07a');
    if (S.lv.scan) { k.S(R(145, 61, 9, 15, 1), '#f1f0e6'); k.r('#7dbb86', 147, 63, 5, 6); k.px('#d9625a', 147, 72, 148, 72, 151, 72); k.r('#e3f3dc', 148, 65, 3, 1); }
  }
  function benchArt(k, S, b) {
    if (b === 'hw' && !T.hwOpen(S)) { // closed for now: grey, under a dust sheet, with a padlock
      var X = T.BENCH_X.hw; k.shadow(X, 102, 35, 3); k.S(R(X - 30, 84, 60, 18), '#b9b3ad', { line: '#8d8681', n: 2 }); k.S(R(X - 32, 72, 64, 13, 1), '#cbc6bf', { line: '#8d8681', n: 2 });
      k.S(P([[X - 30, 71], [X + 30, 71], [X + 32, 86], [X + 22, 83], [X + 12, 87], [X, 83], [X - 12, 87], [X - 22, 83], [X - 32, 86]]), '#e6e2db', { line: '#a09a94', d: .08 }); [-20, -8, 14, 23].forEach(function (q, n) { k.r('#d3cec6', X + q, 74 + n % 2, 1, 8); });
      k.f(and(E(X, 66.5, 5, 6), function (i, j) { return !E(X, 67, 2.6, 3.6)(i, j) && j < 69; }), '#8d8681'); k.S(R(X - 6, 68, 13, 10, 1), '#c9c4bb', { line: '#8d8681' }); k.r('#6f6863', X, 71, 1, 4); k.r('#6f6863', X - 1, 71, 3, 2);
      return;
    }
    var x = T.BENCH_X[b], lv = S.lv[b], c = { wipe: '#8cb6d9', hw: '#f0ac4a', os: '#79b57f' }[b], n = T.bays(S, b), i;
    desk(k, x - 32, 72, 64, 30, 13, lv >= 4 ? '#b06f5c' : lv >= 2 ? '#b98468' : '#c4967c'); if (lv >= 3) k.r('#f6dcbd', x - 30, 73, 60, 1);
    k.r(c, x - 29, 87, 58, 3); for (i = 0; i < lv; i++) k.r('#fff3cf', x + 7 + i * 5, 87, 3, 3);
    for (i = 0; i < n; i++) { var bx = T.bayX(S, b, i); k.f(E(bx, 80, 10, 2), '#c99677'); }
    if (b === 'wipe' && n < 3) { k.S(R(x + 23, 69, 5, 7), '#8cc3d4'); k.S(R(x + 24, 66, 3, 2), '#d9625a'); k.S(R(x - 28, 75, 8, 3, 1), '#f2b5b8'); }
    if (b === 'hw' && n < 3) { k.S(R(x + 20, 71, 9, 6, 1), '#d9625a'); k.S(R(x + 23, 69, 3, 1), '#8f625c'); k.S(P([[x - 28, 74], [x - 26, 73], [x - 21, 78], [x - 23, 79]]), '#a9b1c0'); }
    if (b === 'os' && n < 3) { k.S(E(x + 24.5, 74, 4.4, 4.4), '#d9dce4'); k.S(E(x + 24.5, 74, 1, 1), '#fdf9ef', { line: '#8f98a8' }); k.S(R(x - 28, 75, 6, 3, 1), '#e4dfd2'); }
  }
  function cells(k, n, m, x, y, w, h) { // a bookcase around shelf slots n to m
    k.shadow(x + w / 2, y + h + 1, w / 2 + 3, 3); k.S(R(x, y, w, h, 2), FRAME); k.r('#8f6055', x + 3, y + 3, w - 6, h - 5);
    for (var i = n; i < m; i++) { var q = T.shelfPos(i); k.r(WD, q.x - 13, q.y + 7, 26, 5); k.r('#f0cba8', q.x - 13, q.y + 7, 26, 1); k.r('#b07a62', q.x - 13, q.y + 12, 26, 1); k.r('#7d5049', q.x - 13, q.y - 13, 26, 2); }
  }
  function shelves(k, S) {
    var n = Math.min(12, T.shelfSize(S)), rows = Math.ceil(n / T.COLS), top = 92 - T.RISE - rows * 26, i, q; cells(k, 0, rows * T.COLS, 366, top, T.COLS * 26 + 7, 99 - T.RISE - top);
    for (i = n; i < rows * T.COLS; i++) { q = T.shelfPos(i); k.S(R(q.x - 12, q.y - 11, 24, 17), WD2); k.S(R(q.x - 2, q.y - 4, 4, 1), '#f2b957'); } // a cupboard where there's no shelf yet
  }
  function rack(k) { cells(k, 12, 18, 351, 146 - T.D, 79, 53); } // the free-standing rack: slots 12 to 17
  function table(k, S) { // the bulk order belt
    var n = T.tableSize(S), w = n * 23 + 10, x = Math.round(T.TABLE.x - w / 2), i, L = '#3f4660';
    k.shadow(T.TABLE.x, 199, w / 2 + 2, 3); k.S(R(x + 4, 194, w - 8, 4), '#8a5f55'); k.S(R(x + 1, 168, w - 2, 17, 3), '#8b8f9c', { line: '#4a4a60' }); for (i = x + 6; i < x + w - 6; i += 6) { k.r('#70748a', i, 171, 1, 12); k.r('#a3a7b2', i + 1, 171, 1, 12); } k.r('#6b86b0', x + 4, 168, w - 8, 2);
    k.S(R(x, 183, w, 11, 3), '#5a7299', { line: L, n: 2 }); [x + 5, x + w - 6].forEach(function (c) { if (n > 2) { k.S(E(c, 188, 2.4, 2.4), '#8ba6c4', { line: L }); k.px(L, c, 188); } });
  }
  T.tableX = function (S, i) { return T.TABLE.x + (i - (T.tableSize(S) - 1) / 2) * 23; };
  function bin(k) {
    k.oy += T.D;
    var m = '#3f6650'; k.shadow(451, 197, 20, 3); k.S(P([[434, 168], [470, 168], [467, 196], [437, 196]]), '#6fae7c', { line: m, n: 2 }); k.S(R(431, 158, 41, 12, 1), '#86c08c', { line: m }); k.r('#4f7a62', 434, 160, 35, 7);
    [[441, 166, 3], [448, 165, 4], [456, 166, 3], [463, 165, 3.4]].forEach(function (q) { k.f(and(E(q[0], q[1], q[2], q[2] * .7), function (x, y) { return y < 167; }), '#9a9aa4'); k.r('#c3c3ca', q[0] - 1, q[1] - 2, 2, 1); });
    k.r('#fdf6ea', 449, 173, 4, 6); k.f(P([[446, 178], [456, 178], [451, 184]]), '#fdf6ea');
    k.oy -= T.D;
  }
  function sellTable(k) {
    k.shadow(429, 146, 24, 3); k.S(or(R(408, 124, 4, 20), R(446, 124, 4, 20)), '#8f6055'); k.S(R(405, 118, 48, 9, 1), WD, { n: 2 }); k.S(R(406, 129, 46, 11), '#7fb4c4', { line: '#4a6a7c' });
  }
  /* ---------- the break room, drawn for its tab ---------- */
  function breakRoom() {
    return kit('room', 300, 62, function (k) {
      var i; k.r(CREAM, 0, 0, 300, 44); for (i = 0; i < 300; i += 2) k.r('#f3e3cf', i, 3); k.r('#f3e3cf', 0, 0, 300, 3); k.r('#d9a985', 0, 39, 300, 6); k.r('#b98468', 0, 39, 300, 1); planks(k, 0, 300, 45, 62);
      // window onto the trees
      k.S(R(111, 4, 62, 27, 1), FRAME); var g = R(114, 7, 56, 21); k.f(Q.grow(g), OL); outside(k, g, 114, 7, 56, 21, 420); closeCherry(k, g, 123, 28, 1); closePine(k, g, 163, 28, 17); k.r(FRAME, 141, 6, 3, 23); k.S(R(109, 30, 66, 2), WD);
      // coffee counter and mugs
      k.S(R(41, 9, 30, 3, 1), WD); k.S(R(45, 4, 5, 4), '#fdf9ef'); k.S(R(53, 4, 5, 4), '#f5cf6b'); k.S(R(61, 4, 5, 4), '#e07f78');
      desk(k, 6, 28, 66, 27, 8); k.r('#a3705d', 38, 38, 1, 16); k.S(R(14, 9, 21, 18, 1), '#8f625c'); k.r('#b98a7c', 16, 11, 17, 4); k.px('#f2b957', 18, 12, 20, 12); k.r('#6d4a4d', 18, 18, 13, 8); k.S(R(22, 21, 5, 4), '#fdf9ef'); k.r('#a8765c', 23, 21, 3, 1); k.px('#fdf9ef', 24, 18, 25, 17);
      k.S(R(43, 22, 5, 5), '#d9625a'); k.S(R(51, 22, 5, 5), '#8cc3d4'); k.S(R(59, 22, 5, 5), '#6fae7c');
      // couch and plant
      k.f(E(134, 57, 56, 4), '#e8c0b8'); k.f(E(134, 57, 50, 2.6), '#f6d9d2'); k.S(R(94, 28, 80, 20, 4), '#86b7c4', { line: '#4a5a6e', n: 2 }); k.r('#4a5a6e', 134, 30, 1, 12); k.S(R(92, 42, 84, 9, 1), '#8fc0cb', { line: '#4a5a6e', n: 2 }); k.S(R(87, 36, 9, 17, 2), '#8fc0cb', { line: '#4a5a6e' }); k.S(R(172, 36, 9, 17, 2), '#8fc0cb', { line: '#4a5a6e' }); k.S(R(99, 33, 11, 9, 2), '#f5cf6b', { n: 2 }); k.S(R(158, 33, 11, 9, 2), '#f2b5b8', { n: 2 }); plant(k, 195, 56);
      // a cabinet for each kind of trouble
      [['#8cb6d9', '#35506e', '#f5cf6b'], ['#a99ad4', '#4a4068', '#f2a0a8'], ['#8fc08a', '#35584a', '#f0ac4a']].forEach(function (c, n) { var x = 213 + n * 29; k.S(R(x, 7, 23, 49, 2), c[0], { n: 2 }); k.S(R(x + 3, 9, 17, 5), '#fdf9ef'); k.r(c[2], x + 6, 10, 11, 3); k.S(R(x + 4, 18, 15, 12, 1), c[1], { d: .1, l: .1 }); k.r(c[2], x + 6, 21 + n * 2, 4, 3); k.r('#fdf9ef', x + 13, 26 - n * 2, 3, 3); k.S(R(x + 1, 34, 21, 5, 1), lt(c[0], .4)); k.r('#d9625a', x + 5, 32, 2, 4); k.r('#f2b957', x + 13, 36, 2, 2); k.r('#5fae70', x + 17, 36, 2, 2); });
    });
  }
  /* ---------- pets: 30 x 28, facing right, feet at y 25 ---------- */
  function pet(kind, moving, f) {
    return kit('pet' + kind + (moving ? 'w' : 's') + f, 30, 28, function (k) {
      var q = new Q.Kit(30, 28), cat = kind === 'cat', a = cat ? '#eda55e' : '#dcab74', d = cat ? '#c97b42' : '#9b6b4d', w = '#fbf0de', ey = '#43323a', o = moving ? f % 2 : 0, h, y = moving ? o : 0; // drawn facing left, then turned
      if (cat) q.S(moving ? P([[24, 15], [26, 6 + o], [28, 6 + o], [27, 18]]) : P([[21, 19], [26 - f, 13], [25 - f, 7], [27 - f, 6], [29 - f, 13], [24, 22]]), a); else q.S(P([[21, 14], [24 + f, 8], [26 + f, 9], [24, 18], [21, 19]]), w, { d: .1 });
      if (moving) { q.S(or(R(8 - o, 21, 3, 4, 1), R(21 + o, 21, 3, 4, 1)), w, { d: .12 }); q.S(or(R(12 + o, 21, 3, 4, 1), R(17 - o, 21, 3, 4, 1)), d); q.S(R(8, 14, 17, 8, 2), a, { n: 2 }); if (cat) [14, 18, 21].forEach(function (x) { q.r(d, x, 14, 1, 4); }); else q.f(E(18, 16, 4, 2.4), d); }
      else { q.S(E(16, 19.5, 7, 5), a, { n: 2 }); if (cat) [17, 20].forEach(function (x) { q.r(d, x, 15, 1, 4); }); else q.f(E(12.5, 20, 4, 4.4), w); q.S(or(R(8, 20, 3, 5, 1), R(13, 20, 3, 5, 1)), w, { d: .12 }); q.S(E(20, 23, 3.4, 1.8), w, { d: .12 }); }
      q.oy = y;
      if (cat) {
        h = or(E(11, 11, 8, 6), P([[4, 8], [4, 1], [10, 6]]), P([[13, 6], [18, 1], [18, 8]])); q.S(h, a); q.px('#f3ab98', 5, 4, 5, 5, 6, 5, 16, 5, 17, 4, 17, 5); q.r(d, 9, 5, 1, 3); q.r(d, 11, 5, 1, 4); q.r(d, 13, 5, 1, 3); q.f(E(11, 14.4, 3.6, 2), w); q.r(ey, 6, 10, 2, 3); q.r(ey, 15, 10, 2, 3); q.px('#c4615c', 11, 13); q.px('#8a5a4a', 10, 15, 12, 15, 11, 14); q.px('#f3ab98', 4, 14, 5, 14, 17, 14, 18, 14);
      } else {
        h = E(11, 10, 7.6, 6.6); q.S(h, w, { d: .12 }); q.f(and(h, function (x, y) { return (x > 12 && y < 11) || (x < 6 && y < 9); }), a); q.S(E(19, 10, 2.6, 5, -14), d); q.S(E(4, 9, 2, 4.4, 14), d); q.r(ey, 7, 9, 2, 3); q.r(ey, 14, 9, 2, 3); q.r(ey, 10, 11, 3, 2); q.px('#c4615c', 10, 14, 11, 14, 12, 14); q.r('#c95f58', 8, 17, 7, 1); q.px('#f7d05a', 11, 18);
      }
      k.put(q, 0, 0, true);
    });
  }
  function petRest(kind, f, nap) { // curled up on the tree, or lying down with a bone; 28 x 19, facing right
    return kit('rest' + kind + f + (nap ? 'z' : ''), 28, 19, function (k) {
      var cat = kind === 'cat', a = cat ? '#eda55e' : '#dcab74', d = cat ? '#c97b42' : '#9b6b4d', w = '#fbf0de', ey = '#43323a', h, y = cat || nap ? 0 : f;
      k.S(R(3, 9, 16, 8, 3), a, { n: 2 }); if (cat) { [7, 10, 13].forEach(function (x) { k.r(d, x, 9, 1, 4); }); k.S(R(2, 14 - f, 3, 3, 1), a); k.S(R(12, 15, 6, 2, 1), w, { d: .1 }); } else { k.f(E(9, 12, 4, 2), d); k.S(R(1, 10 - f * 2, 2, 4), w, { d: .1 }); k.S(R(15, 15, 7, 2, 1), w, { d: .1 }); }
      k.oy = -y;
      if (cat) { h = or(E(19, 9.6, 6.4, 5), P([[13, 7], [13, 1], [18, 5]]), P([[20, 5], [25, 1], [25, 7]])); k.S(h, a); k.r(d, 18, 5, 1, 2); k.r(d, 20, 5, 1, 2); k.f(E(19, 12, 3, 1.6), w); k.px(ey, 14, 9, 15, 10, 16, 9, 22, 9, 23, 10, 24, 9); k.px('#c4615c', 19, 11); }
      else { h = E(19.4, 8.6, 6, 5); k.S(h, w, { d: .12 }); k.f(and(h, function (x, y) { return x < 18 && y < 9; }), a); k.S(E(13.6, 9, 2, 4, 14), d); k.S(E(25.4, 8.6, 1.2, 3.6, -10), d); if (nap) k.px(ey, 15, 8, 16, 9, 17, 8, 21, 8, 22, 9, 23, 8); else { k.r(ey, 16, 7, 2, 2); k.r(ey, 22, 7, 2, 2); } k.r(ey, 19, 9, 3, 2); }
    });
  }
  function bone() { return kit('bone', 16, 9, function (k) { k.S(or(R(4, 3, 8, 3), E(3, 2.5, 1.5, 1.5), E(3, 6, 1.5, 1.5), E(12, 2.5, 1.5, 1.5), E(12, 6, 1.5, 1.5)), '#fdf6e6'); }); }
  function ball(f) { return kit('ball' + f, 11, 11, function (k) { k.S(E(5, 5, 4, 4), '#e0705f'); if (f) k.r('#f7d05a', 1, 5, 9, 1); else k.r('#f7d05a', 5, 1, 1, 9); k.px('#fbd0c8', 3, 3, 4, 2); }); }
  function catTree() {
    return kit('cattree', 32, 48, function (k) {
      k.S(R(3, 41, 25, 4, 1), WD); [[8, 12, 29], [19, 26, 15]].forEach(function (q) { k.S(R(q[0], q[1], 5, q[2]), '#ecd3ad'); for (var y = q[1] + 1; y < q[1] + q[2]; y += 3) k.r('#cfa97c', q[0], y, 5, 1); });
      k.S(R(1, 8, 21, 5, 1), '#b8a4d8', { n: 2 }); k.S(R(14, 23, 16, 5, 1), '#b8a4d8', { n: 2 }); k.r(OL, 27, 29, 1, 4); k.S(E(27, 35, 1.6, 1.6), '#e07f78');
    });
  }

  /* ---------- outdoors: the title and the ending ---------- */
  function bigCherry(k, x, y, s) { // stands on x,y
    var H = function (v) { return v * s; }, tr = or(P([[x - H(5), y], [x - H(3), y - H(34)], [x + H(3), y - H(34)], [x + H(6), y]]), P([[x, y - H(24)], [x + H(14), y - H(40)], [x + H(16), y - H(37)], [x + H(3), y - H(16)]])); k.shadow(x, y, H(14), 3, '#8fae6e'); k.S(tr, '#a8765c', { n: 2 });
    var B = [[-14, -48, 14, 11], [2, -58, 18, 13], [18, -50, 14, 11], [8, -40, 15, 10], [-8, -38, 11, 8]].map(function (b) { return E(x + H(b[0]), y + H(b[1]), H(b[2]), H(b[3])); }), m = or(B); k.S(m, '#f3b6c0', { line: '#9a5a68', d: .1, l: .3, n: 2 }); k.f(and(m, function (i, j) { return !m(i, j + Math.round(H(5))); }), '#e39fae');
    [[-16, -53], [-2, -64], [14, -56], [8, -46], [-6, -44], [22, -48]].forEach(function (b, n) { k.f(E(x + H(b[0]), y + H(b[1]), H(6 - n % 2), H(2.6)), '#fbd5d8'); });
  }
  function paintHouse(k, dx) { // cream boards and honey trim under a brown roof, like the shop inside
    var i, X = 214 + dx; k.shadow(X + 100, 186, 108, 4, '#8fae6e'); k.S(R(X, 98, 201, 87), CREAM, { n: 2, d: .1 }); for (i = 104; i < 180; i += 8) k.r('#efdfc6', X + 1, i, 199, 1); k.S(R(X - 1, 98, 5, 87), FRAME); k.S(R(X + 197, 98, 5, 87), FRAME); k.S(R(X - 2, 179, 205, 6), '#b98468');
    k.S(R(X + 152, 40, 15, 28), '#c9857a'); k.S(R(X + 150, 37, 19, 4, 1), '#8f625c'); k.S(P([[X - 13, 102], [X + 20, 52], [X + 181, 52], [X + 214, 102]]), '#a3675e', { n: 3 }); for (i = 60; i < 100; i += 8) for (var j = X - 10 + (i >> 3 & 1) * 6; j < X + 212; j += 12) if (j > X + 20 - (i - 52) * .66 + 2 && j < X + 176 + (i - 52) * .66) k.r('#8f564f', j, i, 7, 1); k.S(R(X - 14, 99, 229, 4, 1), '#8f625c');
    k.S(R(X + 23, 76, 154, 25, 2), '#8cc3d4', { line: '#4a6a7c', n: 2 }); k.S(R(X + 27, 79, 146, 19, 1), '#fdf9ef', { line: '#6a9cb0', d: .05 });
    [12, 138].forEach(function (w, n) { var x = X + w, g = R(x + 3, 118, 44, 33); k.S(R(x, 115, 50, 39, 1), FRAME); k.f(Q.grow(g), OL); k.f(g, '#fbe7b0'); k.r('#fdf3d0', x + 3, 118, 44, 8); k.put(device({ y: n ? 'd' : 'l', stage: 2 }).kit, x + (n ? 19 : 4), 128); k.put(device({ y: n ? 'c' : 'd', stage: 2 }).kit, x + (n ? -1 : 24), 128); k.r(FRAME, x + 24, 117, 3, 35); k.S(R(x - 3, 153, 56, 7), WD2); for (var i = 0; i < 9; i++) { k.f(E(x + i * 6 + 1, 152 - i % 2, 3.6, 3.4), i % 2 ? '#7fb574' : '#5f9a68'); if (i % 3 === 1) k.S(R(x + i * 6, 149, 2, 2), '#f2a0a8', { line: null }); } });
    k.S(R(X + 76, 111, 46, 74), WD2); k.S(R(X + 81, 116, 36, 69), '#8f6055'); k.S(R(X + 86, 121, 26, 25), '#fbe7b0', { d: 0 }); k.r('#8f6055', X + 98, 121, 2, 25); k.r('#83564f', X + 86, 153, 26, 26); k.S(R(X + 111, 150, 2, 6), '#f2b957');
    for (i = 0; i < 25; i++) { k.f(E(X + 1 + i * 8.3, 103 + Math.sin(i) * 2, 4.6, 3.4), ['#7fb574', '#93c585', '#5f9a68'][i % 3]); if (i % 3 === 0) k.r('#f7d05a', X + i * 8.3, 107, 2, 3); }
    shroom(k, X - 6, 189, 1); shroom(k, X + 6, 190); 
  }
  function paintTitle(k, x0, y0, x1, y1) {
    var i, w = x1 - x0, r = function (n) { return ((Math.sin(n * 127.1) * 43758.5) % 1 + 1) % 1; };
    k.r('#a9d8e0', x0, y0, w, 150 - y0); k.r('#bfe0e2', x0, 50, w, 100); k.r('#d9ecdf', x0, 96, w, 54);
    for (i = 0; i < 6; i++) { var cx = x0 + 40 + i * 105, cy = 4 + r(i + 1) * 40; k.f(or(E(cx, cy, 24, 6), E(cx - 8, cy - 5, 10, 7), E(cx + 8, cy - 7, 13, 9)), '#f6fbf4'); }
    for (i = x0 - 20; i < x1 + 40; i += 74) k.f(E(i, 142, 64, 26 + r(i) * 12), '#c3dcb8'); for (i = x0 - 40; i < x1 + 40; i += 92) k.f(E(i, 148, 70, 20 + r(i + 4) * 10), '#a9cba6');
    k.r('#b0c98a', x0, 142, w, y1 - 142); k.r('#c3d79c', x0, 142, w, 2);
    for (i = x0 + 8; i < x1 + 20; i += 40) { var s = E(i, 146 - r(i), 11 + r(i) * 5, 9); k.S(s, '#8fb88e', { line: '#6a9470', d: .1 }); }
    [[-60, 160, 1], [10, 166, 1.25], [150, 158, 1.05], [462, 166, 1.25], [540, 160, 1]].forEach(function (t) { if (t[0] > x0 - 40 && t[0] < x1 + 40) bigCherry(k, t[0], t[1], t[2]); });
    paintHouse(k, 0);
    k.f(P([[298, 187], [330, 187], [350, y1 + 1], [236, y1 + 1]]), '#f1d5ae'); for (i = 0; i < 14; i++) k.r('#dfb791', 286 + r(i) * 34 - i, 190 + i * 3, 7, 1);
    plant(k, 282, 190); plant(k, 346, 190);
    for (i = x0; i < x1; i += 11) { var gy = 194 + r(i) * (y1 - 198); if (i > 232 && i < 352) continue; k.px('#8fae6e', i, gy | 0, i + 1, (gy | 0) + 1, i + 3, gy | 0); if (r(i + 1) > .6) k.S(R(i + 5, gy | 0, 2, 2), r(i) > .5 ? '#fdf9ef' : '#f7d05a', { line: '#8fae6e' }); }
    for (i = 0; i < 26; i++) k.r('#f7c9d0', x0 + r(i + 7) * w, 160 + r(i + 70) * (y1 - 162), 2, 1);
  }

  T.art = { petRest: petRest, bone: bone, ball: ball, catTree: catTree, pet: pet, put: put, person: person, LOOK: LOOK, staff: staff, breakRoom: breakRoom, visitor: visitor, who: who, device: device, badge: badge, star: star, mini: mini, ribbon: ribbon, icon: icon,
    paintShop: paintShop, counter: counter, bench: benchArt, shelves: shelves, rack: rack, sellTable: sellTable, table: table, bin: bin, paintHouse: paintHouse, paintTitle: paintTitle };
  // an <img>-ready picture of a sprite for the page's own panels; scale is pixels per dot
  T.pic = function (c, scale) { return '<img alt="" class="px" src="' + c.toDataURL() + '" style="width:' + c.width * scale + 'px;height:' + c.height * scale + 'px">'; };
})();
