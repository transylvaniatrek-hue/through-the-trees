/* Pixel art, drawn in code. Coordinates are world units; finished pictures have two dots to a unit.
   A picture made here can carry r (dots per unit), ox/oy (margin) and w (its width in units): use put() to draw it. */
(function () {
  var cache = {};
  function make(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function sprite(key, w, h, draw, edge) {
    if (cache[key]) return cache[key];
    var c = make(w, h), g = c.getContext('2d', { willReadFrequently: true });
    var p = function (col, x, y, ww, hh) { g.fillStyle = col; g.fillRect(x, y, ww || 1, hh || 1); };
    p.clear = function (x, y, ww, hh) { g.clearRect(x, y, ww || 1, hh || 1); };
    draw(p);
    if (edge) outline(g, w, h, edge === true ? '#3a2430' : edge);
    return (cache[key] = finish(c));
  }
  function outline(g, w, h, col) {
    var im = g.getImageData(0, 0, w, h), a = im.data, out = [], x, y;
    var on = function (x, y) { return x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 200; };
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) out.push([x, y]);
    g.fillStyle = col; out.forEach(function (o) { g.fillRect(o[0], o[1], 1, 1); });
  }
  function finish(c) { // rounds stair-steps while doubling the size, then enriches the colors
    var w = c.width, h = c.height, s = new Uint32Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer), o = make(w * 2, h * 2), im = new ImageData(w * 2, h * 2), t = new Uint32Array(im.data.buffer), z = w * 2;
    var at = function (x, y) { return s[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))]; };
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var P = at(x, y), a = at(x, y - 1), b = at(x + 1, y), l = at(x - 1, y), d = at(x, y + 1), i = y * 2 * z + x * 2; t[i] = l === a && l !== d && a !== b ? a : P; t[i + 1] = a === b && a !== l && b !== d ? b : P; t[i + z] = d === l && d !== b && l !== a ? l : P; t[i + z + 1] = b === d && b !== a && d !== l ? d : P; }
    o.getContext('2d').putImageData(T.grade(im), 0, 0); o.r = 2; o.w = w; return o;
  }
  function put(g, c, x, y) { var r = c.r || 1; g.drawImage(c, x - (c.ox || 0), y - (c.oy || 0), c.width / r, c.height / r); }
  /* A big painted layer, w x h units. Every block of color gets a lit top edge and a shaded bottom one. */
  function layer(w, h) {
    var c = make(w * 2, h * 2), g = c.getContext('2d'), fill = CanvasRenderingContext2D.prototype.fillRect; c.r = 2; g.scale(2, 2); g.imageSmoothingEnabled = false;
    g.fillRect = function (x, y, w, h) {
      var s = this.fillStyle; fill.call(this, x, y, w, h);
      if (typeof s !== 'string' || s[0] !== '#' || w < 5 || h < 3 || (w > 190 && h > 20)) return;
      this.fillStyle = 'rgba(255,255,255,.3)'; fill.call(this, x, y, w, .5); fill.call(this, x, y, .5, h); this.fillStyle = 'rgba(30,15,30,.26)'; fill.call(this, x, y + h - .5, w, .5); fill.call(this, x + w - .5, y, .5, h);
    };
    return c;
  }
  function enrich(c) { var g = c.getContext('2d'); g.putImageData(T.grade(g.getImageData(0, 0, c.width, c.height)), 0, 0); return c; }

  /* ---------- people: who wears what (people.js draws them) ---------- */
  var HAIR = ['#4a2f27', '#2b2330', '#8a4b2a', '#c9773a', '#6d6a75', '#d9a441'];
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), f = function (s) { return Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k))); }; return 'rgb(' + f(16) + ',' + f(8) + ',' + f(0) + ')'; }

  var LOOK = {
    hero: { skin: 0, hair: '#edbb4c', hi: '#fbdc83', lo: '#c98f2e', style: 'curly', shirt: '#27407a', shirtLo: '#1b2d5a', pants: '#6b5a4d', shoes: '#8a4b2a', leaf: 1 },
    clerk: { skin: 0, hair: '#6e4a32', hi: '#94694a', style: 'quiff', beard: '#8f6a48', specs: '#4a2f27', shirt: '#e9e2da', shirtLo: '#8b7b80', plaid: ['#6a5560', '#b98a5a'], tee: '#1f1c26', print: '#e0687a', pants: '#3f5a8a', shoes: '#3a2a24' },
    wipeT: { skin: 5, hair: '#1f1a24', hi: '#453c50', style: 'bun', tall: 2, fem: '#ffcf3f', skirt: '#4a3a6e', blazer: '#f4efe8', blouse: '#8a5fa8', shirt: '#f4efe8', shirtLo: '#d0c6bc', pants: '#2f3148', shoes: '#4a3a6e', lips: '#c23a55' },
    osT: { skin: 0, hair: '#2f2320', hi: '#4a3932', style: 'short', beanie: '#4d4a55', stubble: '#c49a80', specs: '#6b625e', shirt: '#7f9a92', shirtLo: '#647d76', keffi: ['#9fbf4a', '#26301c'], pants: '#3a619c', shoes: '#4a3a30' },
    hwT: { skin: 4, hair: '#33231f', hi: '#7a4128', lo: '#241815', style: 'wavy', beard: '#2a1d1a', full: 1, shirt: '#6f9a86', shirtLo: '#567c6b', hood: 1, cat: '#22282a', pants: '#3b4252', shoes: '#2b2330' }
  };
  var PRO = { // after training: the same people, dressed up a notch
    clerk: { shirt: '#c23b4a', shirtLo: '#7e2230', plaid: ['#3a1c28', '#ffcf3f'], phones: '#ffcf3f', shoes: '#fff', pants: '#2f3550' },
    wipeT: { skirt: '#1f1c28', blazer: '#b3324a', blouse: '#fff6e2', shirt: '#b3324a', shirtLo: '#86203a', chain: 1, shades: 1, pants: '#1f1c28', shoes: '#b3324a' },
    osT: { beanie: '#26232e', keffi: ['#b9e04a', '#26301c'], jacket: '#33303f', tee: '#7f9a92', shirt: '#33303f', shirtLo: '#1f1c28', shades: 1, specs: 0, shoes: '#fff' },
    hwT: { style: 'pony', shirt: '#2f3f6a', shirtLo: '#22305a', cat: '#ffcf3f', shoes: '#e0483c', chain: 0, pants: '#4a5a8a', shades: 1 }
  };
  Object.keys(PRO).forEach(function (k) { var L = {}, q; for (q in LOOK[k]) L[q] = LOOK[k][q]; delete L.apron; for (q in PRO[k]) L[q] = PRO[k][q]; LOOK[k + '+'] = L; });
  function staff(S, k) { return S.lv[k] > 1 ? k + '+' : k; }
  function visitor(c) {
    var n = c.look, L = { skin: n % 5, hair: HAIR[(n >> 2) % 5], style: ['short', 'long', 'bun', 'afro', 'bob'][(n >> 3) % 5], pants: ['#4a5478', '#54443f', '#3d4650', '#6b5a4d'][n % 4], shoes: '#3a2c2c' };
    var s = ['#c96a52', '#5f9c7b', '#d59a45', '#7b6bb0', '#5b8fc0', '#c77796'][(n >> 1) % 6];
    if (c.org) { L.shirt = '#2f7a68'; L.vest = '#f2c14e'; }
    else if (c.who === 'senior') { L.shirt = ['#a8719a', '#6f8f6a', '#b58a5a'][n % 3]; L.hair = ['#dcd9e0', '#c4c0cc', '#eeeaf0'][n % 3]; L.glasses = 1; L.style = n % 2 ? 'bun' : 'short'; L.cardigan = 1; }
    else if (c.who === 'student') { L.shirt = ['#e0803c', '#4f9bd0', '#d85c70'][n % 3]; L.pack = '#3f7a55'; L.style = n % 3 ? L.style : 'cap'; L.cap = '#d8503f'; }
    else if (c.who === 'job') { L.shirt = '#46506e'; L.tie = ['#c8463c', '#e0a030', '#4f9b7b'][n % 3]; L.pants = '#353c54'; }
    else if (c.who === 'art') { L.shirt = '#3b3444'; L.beret = '#c8463c'; L.scarf = '#f0b840'; L.style = n % 2 ? 'long' : 'bob'; }
    else if (c.who === 'artist') { L.shirt = '#5a4a90'; L.phones = '#36c0b0'; L.hair = ['#d06a9a', '#4fa8b8', '#8a6ad0'][n % 3]; L.style = n % 2 ? 'bob' : 'short'; }
    else L.shirt = s;
    L.shirtLo = shade(L.shirt, .8);
    return L;
  }
  var folk = {}, crowd = 0;
  function person(key, L, dir, pose, f, face) {
    // dir f|b|r (l is flipped by the caller); pose stand|walk|hold|sit|cheer; f is the walk frame
    var k = [key, dir, pose, f, face].join();
    if (!folk[k]) { if (++crowd > 700) { folk = {}; crowd = 1; } folk[k] = T.figure(L, dir, pose, f, face); } // visitors keep changing, so start over now and then
    return folk[k];
  }

  /* ---------- devices: 24 x 22 ---------- */
  function device(d) {
    var st = d.known ? 'x' : d.stage, k = 'd' + d.y + st + d.tier;
    return sprite(k, 24, 22, function (p) {
      var B = { x: ['#8b8078', '#6e645e'], 0: ['#b09f86', '#8f7f69'], 1: ['#d5dde2', '#a5b2bb'], 2: ['#e8eef0', '#b4c2ca'] }[st];
      var scr = { x: '#4a3034', 0: '#6f6757', 1: '#33475a', 2: '#4cc08a' }[st], glow = st === 2 ? '#a6f0c0' : null;
      function screen(x, y, w, h) {
        p(scr, x, y, w, h);
        if (glow) { p(glow, x, y, w, 1); p('#fff', x + 2, y + 2, 1, 2); p('#fff', x + w - 3, y + 2, 1, 2); p('#fff', x + 3, y + h - 2, w - 6, 1); }
        if (st === 'x') { p('#e0584c', x + 1, y + 1); p('#e0584c', x + 2, y + 2); p('#e0584c', x + 3, y + 3, 2, 1); p('#e0584c', x + 3, y + 4); p('#e0584c', x + 5, y + 2); p('#e0584c', x + 6, y + 1); }
        if (st === 0) { p('#8c8471', x + 1, y + 1, 2, 1); p('#8c8471', x + w - 4, y + h - 2, 3, 1); }
        if (st === 1) p('#5d7890', x + 1, y + 1, 3, 1);
      }
      if (d.y === 'c') { // slim slate, coloured rim, on a tiny stand
        var rim = st === 'x' ? '#7d6a66' : st === 0 ? '#a8a184' : '#f0b23e';
        p(rim, 3, 4, 17, 12); p(B[0], 4, 5, 15, 10); screen(5, 6, 13, 8); p(rim, 6, 16, 11, 1); p(B[1], 8, 17, 7, 1);
      } else if (d.y === 'l') { // clamshell with a wide keyboard deck
        p(B[1], 4, 2, 15, 11); p(B[0], 5, 3, 13, 9); screen(6, 4, 11, 7);
        p(B[0], 2, 14, 19, 2); p(B[0], 1, 15, 21, 2); p(B[1], 1, 17, 21, 1); p(B[1], 5, 14, 13, 1); p(B[1], 9, 16, 5, 1);
      } else { // tower and monitor
        p(B[1], 1, 2, 7, 16); p(B[0], 1, 2, 6, 15); p(B[1], 2, 4, 4, 1); p(B[1], 2, 6, 4, 1); p(st === 2 ? '#4cc08a' : st === 'x' ? '#e0584c' : '#6f7b84', 3, 13, 2, 2);
        p(B[1], 9, 3, 14, 11); p(B[0], 9, 3, 13, 10); screen(10, 4, 11, 8); p(B[1], 14, 14, 4, 2); p(B[0], 11, 16, 10, 2);
      }
    }, true);
  }
  function badge(st) { // 9 x 9 status badge
    return sprite('b' + st, 11, 11, function (p) {
      var c = { x: '#d8483c', 0: '#8a7a5e', 1: '#3a86d0', 2: '#2f9e5b' }[st];
      p(c, 2, 1, 7, 9); p(c, 1, 2, 9, 7);
      if (st === 'x') [[3, 3], [4, 4], [5, 5], [6, 6], [7, 7], [7, 3], [6, 4], [4, 6], [3, 7]].forEach(function (q) { p('#fff', q[0], q[1]); });
      else if (st === 0) { p('#fff', 4, 2, 3, 1); p('#fff', 7, 3, 1, 2); p('#fff', 3, 3); p('#fff', 5, 5, 2, 1); p('#fff', 5, 6); p('#fff', 5, 8); }
      else { p('#fff', 2, 5); p('#fff', 3, 6); p('#fff', 4, 7); p('#fff', 5, 6); p('#fff', 6, 5); p('#fff', 7, 4); p('#fff', 8, 3); p('#fff', 3, 5); p('#fff', 4, 6); p('#fff', 5, 5); p('#fff', 6, 4); p('#fff', 7, 3); }
    }, '#fff8e8');
  }
  function star(on) {
    return sprite('s' + (on ? 1 : 0), 7, 7, function (p) {
      var c = on ? '#ffcf3f' : '#cbbf9f'; p(c, 3, 1); p(c, 2, 2, 3, 1); p(c, 1, 3, 5, 1); p(c, 2, 4, 3, 1); p(c, 2, 5); p(c, 4, 5); if (on) p('#fff3b0', 3, 2);
    }, on ? '#6e4311' : '#8f8468');
  }

  /* ---------- persona icons: 15 x 13 ---------- */
  function icon(who) {
    return sprite('i' + who, 17, 15, function (p) {
      var o = '#3a2430';
      if (who === 'senior') { p('#e05a55', 3, 3, 4, 4); p('#e05a55', 9, 3, 4, 4); p('#e05a55', 2, 4, 12, 3); p('#e05a55', 3, 7, 10, 2); p('#e05a55', 5, 9, 6, 1); p('#e05a55', 6, 10, 4, 1); p('#e05a55', 7, 11, 2, 1); p('#ffb0a5', 4, 4, 2, 1); }
      if (who === 'student') { p('#34466e', 8, 2, 1, 1); p('#34466e', 6, 3, 5, 1); p('#34466e', 3, 4, 11, 1); p('#34466e', 1, 5, 15, 1); p('#34466e', 4, 6, 9, 1); p('#4d649a', 5, 7, 7, 3); p('#f0b23e', 14, 6, 1, 5); p('#f0b23e', 13, 10, 3, 2); }
      if (who === 'job') { p('#8a5a34', 2, 5, 13, 8); p('#6d4323', 2, 8, 13, 1); p('#6d4323', 6, 2, 5, 1); p('#6d4323', 6, 3, 1, 2); p('#6d4323', 10, 3, 1, 2); p('#f0c860', 7, 8, 3, 2); }
      if (who === 'art') { p('#d9a066', 3, 3, 11, 8); p('#d9a066', 2, 5, 13, 5); p('#d9a066', 5, 2, 7, 10); p('#e0554c', 5, 4, 2, 2); p('#3a86d0', 9, 3, 2, 2); p('#4fae6a', 12, 6, 2, 2); p('#f0c23e', 4, 8, 2, 2); p('#fff8e8', 9, 8, 3, 2); }
      if (who === 'artist') { p('#4a4460', 1, 2, 13, 9); p('#7fd0e0', 2, 3, 11, 7); p('#e07aa8', 3, 6, 4, 3); p('#f0c23e', 8, 4, 2, 2); p('#4a4460', 6, 11, 3, 2); p('#8a5a34', 14, 3, 1, 5); p('#8a5a34', 13, 7, 1, 2); p('#f0b23e', 12, 9, 1, 2); }
      if (who === 'org') { [[2, '#d59a45'], [6, '#2f7a68'], [10, '#c96a52']].forEach(function (a, i) { var y = i === 1 ? 2 : 4; p('#f6c9a0', a[0] + 1, y, 3, 3); p(a[1], a[0], y + 3, 5, 12 - y - 3); }); }
      if (who === 'part') { p('#8f9aa3', 5, 2, 3, 3); p('#8f9aa3', 9, 2, 0, 0); p('#aab5bd', 4, 4, 3, 3); p('#aab5bd', 8, 3, 3, 3); p('#aab5bd', 6, 5, 4, 3); p('#aab5bd', 8, 7, 3, 2); p('#aab5bd', 10, 8, 3, 3); p('#8f9aa3', 11, 10, 3, 2); }
      void o;
    }, '#3a2430');
  }

  /* ---------- the shop ---------- */
  function rnd(n) { var v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); }
  function planks(g, x0, x1, y1) { // the wood floor
    var C = ['#cf9150', '#c48445', '#da9f5e', '#c88a49', '#d49857'], seam = '#a86d36', grain = 'rgba(110,55,15,.2)', h = 8, len = 46;
    for (var y = 64, r = 0; y < y1; y += h, r++) {
      for (var x = Math.floor(x0 / len) * len - (r * 37) % len, n = 0; x < x1; x += len, n++) {
        g.fillStyle = C[Math.floor(rnd(r * 7 + n * 3 + 1) * C.length)]; g.fillRect(x, y, len, h);
        g.fillStyle = grain; g.fillRect(x + 12 + r * 5 % 20, y + 3, 17, 1); g.fillRect(x + 38, y + h - 4, 12, 1);
        g.fillStyle = seam; g.fillRect(x, y, 1, h);
      }
      g.fillStyle = seam; g.fillRect(x0, y + h - 1, x1 - x0, 1);
    }
  }
  var WIN = [160, 228, 296], G = ['#3f7f4c', '#5aa35e', '#2f6340'], GM = ['#6fae7a', '#94c98f', '#4f8f62'];
  function trees(p, wx, wy, w, h, C, n) { // little pines
    for (var t = 0; t < 6; t++) { var x = wx + 3 + ((t * 19 + n * 11) % (w - 8)), hh = 9 + (t * 7 + n * 3) % 9; for (var k = 0; k < 4; k++) { var ww = 1 + k * 2, xx = Math.max(wx, x - k); p(C[t % 3], xx, wy + h - hh + k * (hh / 4), Math.min(ww, wx + w - xx), hh / 4 + 1); } }
  }
  function win(p, x, n) { // a white frame with blinds half down, looking out at the trees
    p('#c4bcae', x - 1, 13, 60, 33); p('#fff', x, 14, 58, 31); p('#c4e3ea', x + 3, 17, 52, 25); p('#e0f1f0', x + 3, 17, 52, 9);
    trees(p, x + 3, 17, 52, 25, GM, n);
    p('#fff', x + 28, 14, 2, 31); p('#fff', x - 3, 44, 64, 3); p('#c4bcae', x - 3, 47, 64, 1);
    for (var k = 0; k < 8; k++) p(k & 1 ? '#fff' : '#eef1ee', x + 3, 17 + k * 2, 52, 1);
    p('#fff', x + 2, 15, 54, 3); p('#c4bcae', x + 50, 18, 1, 14);
  }
  function plant(p, x, y, clay) {
    p(clay ? '#c97a4a' : '#fffdf8', x - 5, y - 9, 11, 3); p(clay ? '#ab6238' : '#d9d3c7', x - 4, y - 6, 9, 6);
    [[0, -22, 0], [-6, -18, 1], [6, -19, 0], [-9, -13, 2], [8, -13, 1], [-3, -15, 1], [3, -16, 2], [0, -12, 0]].forEach(function (l) { p(G[l[2]], x + l[0] - 2, y + l[1], 5, 4); p(G[l[2]], x + l[0] - 1, y + l[1] - 1, 3, 6); });
  }
  function pool(g, x, y, r, c, a) { var q = g.createRadialGradient(x, y, 2, x, y, r); q.addColorStop(0, 'rgba(' + c + ',' + a + ')'); q.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  function speckle(g, x0, y0, x1, y1) { // dots of shadow along the ceiling, under the wall and toward the front
    var c = g.canvas, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], im = g.getImageData(0, 0, c.width, c.height), a = im.data, W = c.width;
    for (var j = 0; j < c.height; j++) {
      var y = y0 + j / 2, d = y < 14 ? Math.min(.5, (14 - y) / 26) : y > 64 && y < 78 ? (78 - y) / 22 : y > 168 ? (y - 168) / 70 : 0; if (d <= 0) continue;
      for (var i = 0; i < W; i++) if (d > B[(j + y0 * 2 & 3) * 4 + (i + x0 * 2 & 3)] / 16 + .04) { var n = (j * W + i) * 4; a[n] += (70 - a[n]) * .2; a[n + 1] += (35 - a[n + 1]) * .2; a[n + 2] += (45 - a[n + 2]) * .2; }
    }
    g.putImageData(im, 0, 0);
  }
  /* The shop itself. Upgrades show: goods fill the wall display with Advertising, clocks and plants go with
     Outreach, and the Waiting Room gets softer chairs, a WiFi sticker, a coffee cart and a radio. */
  function paintShop(g, S, x0, y0, x1, y1) {
    var p = function (c, x, y, w, h) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w || 1), Math.round(h || 1)); }, L = S.lv, i, y, big = T.shelfSize(S) > 12;
    p('#f1f1ed', x0, y0, x1 - x0, 62 - y0); p('#e5e3dc', x0, 50, x1 - x0, 8);
    planks(g, x0, x1, y1); p('#fff', x0, 58, x1 - x0, 6); p('#cfc7b8', x0, 63, x1 - x0, 1); p('rgba(60,30,10,.24)', x0, 64, x1 - x0, 4);
    WIN.forEach(function (x) { g.fillStyle = 'rgba(255,240,205,.2)'; for (var i = 0; i < 40; i++) { g.fillRect(x + 4 - i * .5 | 0, 106 + i, 23, 1); g.fillRect(x + 32 - i * .5 | 0, 106 + i, 23, 1); } }); // sun on the floor
    // white slatwall by the door, and what hangs on it
    p('#d5cfc3', 44, 12, 107, 44); p('#fffdf8', 45, 13, 105, 42); for (y = 18; y < 54; y += 6) { p('#8f897e', 45, y, 105, 1); p('#e3ddd1', 45, y + 1, 105, 1); }
    [['#2f6fd0', '#fff'], ['#2b2d33', '#8fe3f5'], ['#c9443a', '#ffd95a'], ['#2b2d33', '#fff'], ['#e8a84a', '#6b4a30'], ['#3f8a62', '#fff']].slice(0, L.adv > 1 ? 6 : 3).forEach(function (c, k) { var x = 49 + k * 17; p(c[0], x, 16, 11, 8); p(c[1], x + 2, 18, 5, 3); p('#a49d90', x - 1, 24, 13, 1); });
    ['#2b2d33', '#d9b23a', '#2b2d33', '#5b8fc0', '#2b2d33', '#c9443a', '#2b2d33'].slice(0, L.adv > 2 ? 7 : 3).forEach(function (c, k) { var x = 50 + k * 14; p('#77716a', x + 2, 29, 2, 1); p(c, x, 30, 6, 1); p(c, x, 31, 1, 6); p(c, x + 5, 31, 1, 6); p(c, x + 2, 31, 1, 5); p(c, x, 37, 6, 1); });
    if (L.adv > 3) [52, 72, 92, 112, 130].forEach(function (x) { p('#2b2d33', x, 41, 13, 8); p('#2f78d8', x + 1, 42, 11, 6); p('#7fc0f7', x + 4, 43, 5, 4); p('#d6efff', x + 5, 44, 2, 2); p('#6f737c', x - 1, 49, 15, 2); });
    WIN.forEach(function (x, n) { win(p, x, n); });
    // clocks made from old circuit boards
    [[219, 17], [287, 26], [355, 15], [219, 35], [355, 36]].slice(0, 1 + L.out).forEach(function (q, n) { var x = q[0], y = q[1]; p('#1f5a41', x - 1, y - 1, 10, 13); p(n & 1 ? '#3a7fa8' : '#3f9468', x, y, 8, 11); p('#e2bf52', x + 1, y + 1); p('#e2bf52', x + 6, y + 9); p('#e2bf52', x + 6, y + 1); p('#17181c', x + 1, y + 9, 3, 1); p('#fffdf6', x + 2, y + 3, 4, 5); p('#17181c', x + 4, y + 3, 1, 3); p('#c9443a', x + 4, y + 5, 2, 1); });
    // the long hanging light, and the glowing sign
    pool(g, 257, 14, 70, '255,250,225', .55); [176, 338].forEach(function (x) { p('#6f737c', x, -40, 1, 44); }); p('#17181c', 164, 1, 186, 8); p('#383b42', 164, 1, 186, 1); p('#fffbe2', 168, 9, 178, 2);
    pool(g, 98, 5, 30, '80,220,245', .5); p('#2fc6e6', 80, 3, 36, 6); p('#c9f7ff', 83, 5, 6, 2); p('#c9f7ff', 92, 5, 9, 2); p('#c9f7ff', 104, 5, 8, 2);
    // front door
    p('#17181c', 5, 14, 34, 52); p('#2b2d33', 8, 17, 28, 49); p('#17181c', 8, 41, 28, 2); p('#dcf1ef', 12, 21, 20, 17); p('#94c98f', 12, 31, 8, 7); p('#4f8f62', 20, 28, 9, 10); p('#17181c', 21, 21, 2, 17); p('#ffd95a', 31, 47, 3, 4); p('#17181c', 12, 46, 14, 14);
    p('#fffaf0', 13, 8, 18, 7); p('#2f6340', 16, 10, 3, 3); p('#2f6340', 20, 10, 8, 1); p('#2f6340', 20, 12, 6, 1);
    if (L.wait >= 2) { p('#fff', 23, 22, 9, 8); p('#3a86d0', 24, 23, 7, 1); p('#3a86d0', 25, 25, 5, 1); p('#3a86d0', 27, 27, 1, 2); }
    // waiting area: a flecked mat, chairs and comforts
    p('rgba(60,40,30,.16)', 9, 157, 210, 46); p('#3a3e46', 8, 156, 210, 46); p('#555a64', 10, 158, 206, 42); for (i = 0; i < 230; i++) p(i % 3 ? '#626873' : '#4a4e57', 11 + Math.floor(rnd(i) * 203), 159 + Math.floor(rnd(i + 300) * 40), 2, 1);
    for (i = 0; i < T.seats(S); i++) chair(p, T.SEATS[[1, 0, 2, 3, 4].slice(0, T.seats(S)).sort()[i]], L.wait);
    p('#c9c4b9', 400, 132, 76, 58); p('#e4e0d6', 402, 134, 72, 54); for (i = 0; i < 6; i++) p('#c9c4b9', 402 + i * 13, 134, 1, 54); // back corner
    plant(p, 160, 72); plant(p, 226, 72); if (L.out < 4) plant(p, 232, 182, 1); if (!big) plant(p, 391, 190, 1);
    if (!big) { p('#17181c', 355, 168, 26, 18); p('#383b42', 357, 170, 22, 14); p('#17181c', 360, 166, 7, 6); p('#5b8fc0', 367, 165, 5, 6); p('#c65b4a', 373, 167, 4, 5); p('#2b2d33', 357, 177, 22, 1); } // a bin of cables
    if (L.wait >= 4) { p('#17181c', 213, 164, 14, 26); p('#43464e', 213, 164, 14, 3); p('#2b2d33', 215, 154, 9, 10); p('#e0584c', 216, 156, 2, 2); p('#fff', 220, 160, 3, 4); p('#a8d8e0', 215, 170, 4, 7); p('#fff', 221, 172, 4, 5); }
    if (L.wait >= 5) { p('#17181c', 303, 35, 14, 9); p('#c9443a', 304, 36, 12, 7); p('#17181c', 305, 38, 4, 4); p('#17181c', 311, 38, 4, 4); p('#ffd95a', 309, 36, 2, 1); p('#6f737c', 314, 31, 1, 4); }
    speckle(g, x0, y0);
  }
  function chair(p, x, lv) {
    var c = lv >= 3 ? '#3a80d0' : '#666a74';
    p('#17181c', x - 11, 168, 23, 21); p('#383b42', x - 9, 170, 19, 9); if (lv >= 3) p(c, x - 8, 170, 17, 8); else p('#43464e', x - 9, 173, 19, 1);
    p(c, x - 11, 185, 23, 6); p('#17181c', x - 11, 190, 3, 8); p('#17181c', x + 9, 190, 3, 8);
    if (lv >= 5) { p('#c98a2e', x - 5, 175, 11, 10); p('#ffcf3f', x - 4, 176, 9, 8); }
  }
  function counter(p, S) {
    p('rgba(70,35,20,.25)', 44, 101, 110, 4);
    p('#17181c', 44, 78, 110, 24); p('#2b2d33', 46, 86, 106, 15); p('#212328', 46, 97, 106, 4);
    for (var i = 0; i < 6; i++) p('#383b42', 52 + i * 18, 88, 12, 8);
    p('#43464e', 43, 77, 112, 8); p('#666a74', 43, 77, 112, 2); p('#17181c', 43, 85, 112, 1);
    p('#3f7f4c', 96, 89, 6, 5); p('#5aa35e', 98, 88, 5, 4);
    if (S.lv.scan) { p('#3a2430', 143, 62, 11, 15); p('#d5dde2', 144, 63, 9, 13); p('#4cc08a', 145, 64, 7, 6); p('#e0584c', 146, 72, 2, 2); }
  }
  function benchArt(p, S, k) {
    var x = T.BENCH_X[k], lv = S.lv[k], c = { wipe: '#4f9bd0', hw: '#d58a34', os: '#4d9f62' }[k], top = lv >= 4 ? '#43464e' : lv >= 3 ? '#43464e' : '#bdb9b0', hi = lv >= 4 ? '#fff' : lv >= 3 ? '#666a74' : '#fbfaf6';
    p('rgba(70,35,20,.25)', x - 31, 101, 62, 4);
    p('#17181c', x - 31, 74, 62, 27); p(lv >= 4 ? '#2b2d33' : '#383b42', x - 29, 84, 58, 15); p(c, x - 29, 87, 58, 3);
    for (var i = 0; i < lv; i++) p('#fff3b0', x + 9 + i * 5, 87, 3, 2);
    p('#17181c', x - 32, 73, 64, 10); p(top, x - 31, 74, 62, 8); p(hi, x - 31, 74, 62, 2);
    var n = T.bays(S, k);
    for (i = 0; i < n; i++) { var bx = T.bayX(S, k, i); p('rgba(58,36,48,.28)', bx - 9, 77, 19, 4); p(c, bx - 9, 81, 19, 1); }
    if (k === 'wipe' && n < 3) { p('#fff', x + 23, 66, 4, 8); p('#4f9bd0', x + 23, 69, 4, 3); p('#3a2430', x + 24, 63, 3, 3); }
    if (k === 'hw' && n < 3) { p('#c8463c', x + 21, 68, 8, 6); p('#3a2430', x + 23, 66, 4, 2); p('#d5dde2', x - 28, 70, 7, 2); p('#d5dde2', x - 29, 68, 3, 5); }
    if (k === 'os' && n < 3) { p('#3a2430', x + 21, 64, 8, 10); p('#6f7b84', x + 22, 65, 6, 8); p('#4cc08a', x + 23, 67); p('#4cc08a', x + 25, 67); }
  }
  function shelves(p, S) {
    var n = Math.min(12, T.shelfSize(S)), rows = Math.ceil(n / 4), top = 94 - rows * 26;
    p('rgba(70,35,20,.25)', 366, 98, 110, 4);
    p('#17181c', 366, top, 110, 98 - top);
    p('#d5d2ca', 368, top + 2, 106, 94 - top);
    for (var i = 0; i < rows * 4; i++) {
      var q = T.shelfPos(i), off = i >= n;
      p(off ? '#d5d2ca' : '#efede7', q.x - 12, q.y - 11, 24, 21);
      if (off) { p('#17181c', q.x - 12, q.y - 11, 24, 2); p('#17181c', q.x - 12, q.y - 2, 24, 2); p('#d5d2ca', q.x - 12, q.y + 4, 24, 3); }
      p('#bdb9b0', q.x - 13, q.y + 10, 26, 3); p('#fbfaf6', q.x - 13, q.y + 10, 26, 1);
    }
  }
  function rack(p) { // the free-standing rack: slots 12 to 17
    p('rgba(70,35,20,.25)', 350, 199, 80, 4); p('#17181c', 351, 148, 78, 52); p('#d5d2ca', 353, 150, 74, 48);
    for (var i = 12; i < 18; i++) { var q = T.shelfPos(i); p('#efede7', q.x - 12, q.y - 11, 24, 21); p('#bdb9b0', q.x - 13, q.y + 10, 26, 3); p('#fbfaf6', q.x - 13, q.y + 10, 26, 1); }
  }
  function table(p, S) {
    var n = T.tableSize(S), w = n * 23 + 8, x = T.TABLE.x - w / 2;
    p('rgba(70,35,20,.25)', x, 196, w, 4); p('#17181c', x, 172, w, 25); p('#1f5fae', x + 2, 182, w - 4, 11); p('#3a80d0', x + 2, 182, w - 4, 2);
    for (var i = 0; i < w - 8; i += 8) p('#8fe3f5', x + 4 + i, 191, 4, 2);
    p('#43464e', x - 1, 170, w + 2, 11); p('#666a74', x - 1, 170, w + 2, 2); p('#17181c', x - 1, 181, w + 2, 1);
  }
  T.tableX = function (S, i) { return T.TABLE.x + (i - (T.tableSize(S) - 1) / 2) * 23; };
  function bin(q) {
    var p = function (c, x, y, w, h) { q(c, x, y + 7, w, h); };
    p('rgba(40,25,20,.3)', 432, 190, 40, 4); p('#3a4a44', 434, 160, 35, 31); p('#4f9b72', 436, 164, 31, 25); p('#3f7f5c', 436, 182, 31, 7); p('#62b586', 436, 164, 4, 25);
    p('#3a4a44', 431, 158, 41, 7); p('#62b586', 432, 159, 39, 4);
    p('#fff', 449, 168, 5, 8); for (var i = 0; i < 6; i++) p('#fff', 446 + i, 175 + i, 11 - i * 2, 1);
    p('#8f9aa3', 438, 155, 6, 4); p('#6f7b84', 448, 153, 8, 6); p('#c65b4a', 459, 156, 5, 3);
  }

  function sellTable(p) {
    p('rgba(70,35,20,.25)', 432, 140, 46, 4); p('#17181c', 433, 125, 45, 16); p('#1a7f96', 435, 130, 41, 10); p('#35a5bb', 435, 130, 41, 2);
    p('#43464e', 432, 122, 47, 6); p('#666a74', 432, 122, 47, 2); p('#17181c', 432, 128, 47, 1);
    p('#17181c', 435, 141, 3, 3); p('#17181c', 473, 141, 3, 3);
  }
  /* ---------- the break room, drawn for its tab ---------- */
  var room;
  function breakRoom() {
    if (room) return room;
    var c = layer(300, 62), g = c.getContext('2d'), p = function (c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w || 1, h || 1); }, i, y;
    p('#f1f1ed', 0, 0, 300, 44); p('#fff', 0, 40, 300, 6); p('#cfc7b8', 0, 45, 300, 1); p('#c48445', 0, 46, 300, 16); for (y = 0; y < 2; y++) for (i = 0; i < 8; i++) p(['#cf9150', '#c88a49', '#da9f5e'][(i + y) % 3], i * 44 - y * 20, 46 + y * 8, 43, 7);
    // window onto the trees
    p('#c4bcae', 111, 5, 62, 30); p('#fff', 112, 6, 60, 28); p('#c4e3ea', 114, 8, 56, 24); trees(p, 114, 8, 56, 24, GM, 1); p('#fff', 141, 8, 2, 24); for (i = 0; i < 4; i++) p('#fff', 114, 8 + i * 2, 56, 1); p('#fff', 109, 33, 66, 3);
    // coffee counter
    p('#17181c', 8, 30, 62, 25); p('#383b42', 10, 34, 58, 20); p('#666a74', 6, 28, 66, 4); p('#17181c', 38, 35, 1, 18); p('#17181c', 14, 10, 22, 18); p('#43464e', 16, 12, 18, 5); p('#e0584c', 18, 14, 2, 2); p('#4cc08a', 22, 14, 2, 2); p('#2b2d33', 18, 19, 14, 8); p('#fff', 22, 23, 6, 4); p('#7a4218', 23, 23, 4, 1); p('#fff', 28, 24, 2, 2); p('#fff', 24, 20, 1, 2);
    p('#c65b4a', 44, 22, 6, 6); p('#4f9bd0', 52, 22, 6, 6); p('#5cb85a', 60, 22, 6, 6); p('#2b2d33', 42, 10, 28, 3); p('#fff6e2', 45, 5, 5, 5); p('#ffcf3f', 53, 5, 5, 5); p('#e8586a', 61, 5, 5, 5); 
    // couch, mat and plant
    p('#3a3e46', 84, 55, 112, 6); p('#626873', 86, 56, 108, 1); p('#1f4f8f', 92, 30, 84, 24); p('#2f6fbf', 94, 32, 38, 12); p('#2f6fbf', 134, 32, 40, 12); p('#4a8fdc', 94, 43, 80, 7); p('#1f4f8f', 88, 38, 8, 17); p('#1f4f8f', 172, 38, 8, 17); p('#17181c', 92, 54, 4, 3); p('#17181c', 172, 54, 4, 3); p('#ffcf3f', 98, 36, 9, 8); plant(p, 192, 55, 1);
    // arcade cabinets, one for each kind of trouble
    [['#4f9bd0', '#1f3550', '#ffcf3f'], ['#a57bd0', '#2a2342', '#e8586a'], ['#5cb85a', '#17352a', '#f0902f']].forEach(function (c, n) { var x = 212 + n * 29; p('#201722', x, 7, 24, 49); p(c[0], x + 2, 9, 20, 45); p('#fff6e2', x + 4, 10, 16, 5); p(c[2], x + 6, 11, 12, 3); p('#201722', x + 3, 17, 18, 16); p(c[1], x + 5, 19, 14, 12); p(c[2], x + 7, 21 + n * 2, 4, 3); p('#fff', x + 13, 26 - n * 2, 3, 3); p('#201722', x + 1, 35, 22, 6); p('#e0584c', x + 5, 34, 2, 4); p('#ffcf3f', x + 14, 36, 2, 2); p('#4cc08a', x + 18, 36, 2, 2); });
    return (room = enrich(c));
  }
  /* ---------- pets: 22 x 16, facing right, feet at y=15 ---------- */
  function pet(k, moving, f) {
    return sprite('pet' + k + (moving ? 'w' : 's') + f, 24, 18, function (p) {
      var cat = k === 'cat', a = cat ? '#e8964a' : '#b9793f', d = cat ? '#c97430' : '#8f5829', w = '#fff3dc', e = '#3a2430';
      if (moving) {
        p(a, 5, 8, 11, 5); p(w, 7, 12, 7, 1); if (cat) { p(d, 7, 8, 1, 3); p(d, 10, 8, 1, 3); p(d, 13, 8, 1, 3); } else p(d, 8, 8, 5, 3);
        var o = f % 2; p(a, 5 + o, 13, 2, 3); p(d, 8 - o, 13, 2, 3); p(a, 12 + o, 13, 2, 3); p(d, 15 - o, 13, 2, 3);
        if (cat) { p(a, 3, 3 + o, 2, 6); p(d, 3, 3 + o, 2, 1); } else { p(a, 3, 5 - o, 2, 4); }
        p(a, 14, 3, 7, 7); 
      } else {
        p(a, 8, 7, 8, 8); p(w, 12, 9, 4, 5); p(a, 7, 11, 5, 4); p(d, 7, 13, 5, 2); p(w, 13, 14, 4, 1); if (cat) { p(a, 3, 13 - f, 5, 2); p(d, 3, 13 - f, 1, 2); } else p(a, 4, 11 - f * 2, 3, 3);
        p(a, 12, 2, 8, 7);
      }
      var x = moving ? 14 : 12, y = moving ? 3 : 2;
      if (cat) { p(a, x, y - 2, 2, 2); p(a, x + 5, y - 2, 2, 2); p('#f0907f', x + 1, y - 1); p('#f0907f', x + 5, y - 1); p(d, x + 3, y, 1, 2); } else { p(d, x - 1, y, 2, 5); p(d, x + 6, y, 2, 5); }
      p(w, x + 3, y + 4, 4, 3); p(e, x + 2, y + 2, 1, 2); p(e, x + 5, y + 2, 1, 2); p(cat ? '#e0605a' : e, x + 4, y + 4);
      if (!cat) p('#c8463c', x + 1, y + 7, 5, 1);
    }, true);
  }
  function petRest(k, f) { // curled up on the tree, or lying down with a bone
    return sprite('rest' + k + f, 26, 16, function (p) {
      var cat = k === 'cat', a = cat ? '#e8964a' : '#b9793f', d = cat ? '#c97430' : '#8f5829', w = '#fff3dc', e = '#3a2430', y = cat ? 0 : f;
      p(a, 3, 8, 13, 6); p(a, 5, 7, 9, 1); p(d, 6, 7, 1, 4); p(d, 9, 7, 1, 4); p(w, 12, 12, 6, 2);
      if (cat) { p(a, 2, 13, 9, 1); p(d, 2, 11 - f, 2, 3); p(a, 14, 5, 8, 7); p(a, 14, 3, 2, 2); p(a, 20, 3, 2, 2); p('#f0907f', 15, 4); p('#f0907f', 20, 4); p(d, 17, 5, 2, 2); p(w, 17, 9, 3, 2); p(e, 15, 8, 2, 1); p(e, 19, 8, 2, 1); p('#e0605a', 18, 9); }
      else { p(a, 1, 9 - f * 2, 3, 3); p(a, 14, 4 + y, 8, 7); p(d, 13, 5 + y, 2, 5); p(d, 20, 5 + y, 2, 4); p(w, 17, 8 + y, 5, 3); p(e, 16, 6 + y, 1, 2); p(e, 19, 6 + y, 1, 2); p(e, 21, 8 + y); p('#c8463c', 14, 11, 3, 1); }
    }, true);
  }
  function bone() { return sprite('bone', 14, 8, function (p) { p('#fff8e6', 3, 3, 8, 2); p('#fff8e6', 1, 1, 3, 2); p('#fff8e6', 1, 5, 3, 2); p('#fff8e6', 10, 1, 3, 2); p('#fff8e6', 10, 5, 3, 2); p('#e2d2a8', 3, 4, 8, 1); }, true); }
  function ball(f) { return sprite('ball' + f, 9, 9, function (p) { p('#e0483c', 2, 1, 5, 7); p('#e0483c', 1, 2, 7, 5); if (f) p('#ffcf3f', 1, 4, 7, 1); else p('#ffcf3f', 4, 1, 1, 7); p('#ffb0a5', 2, 2, 2, 1); }, true); }
  function catTree() {
    return sprite('cattree', 30, 46, function (p) {
      p('#a9825a', 3, 41, 24, 4); p('#c9a27a', 3, 41, 24, 2);
      [[8, 12, 30], [19, 25, 17]].forEach(function (q) { p('#d8b98c', q[0], q[1], 5, q[2]); for (var y = q[1] + 1; y < q[1] + q[2]; y += 3) p('#b08a5a', q[0], y, 5, 1); });
      p('#7f6bb0', 1, 9, 20, 4); p('#a08fd0', 1, 9, 20, 2); p('#7f6bb0', 14, 23, 15, 4); p('#a08fd0', 14, 23, 15, 2);
      p('#5a4a50', 26, 27, 1, 6); p('#e8586a', 25, 33, 3, 3);
    }, true);
  }

  T.art = { petRest: petRest, bone: bone, ball: ball, catTree: catTree, pet: pet, put: put, layer: layer, enrich: enrich, person: person, LOOK: LOOK, staff: staff, breakRoom: breakRoom, visitor: visitor, device: device, badge: badge, star: star, icon: icon,
    paintShop: paintShop, counter: counter, bench: benchArt, shelves: shelves, rack: rack, sellTable: sellTable, table: table, bin: bin, plant: plant };
  // an <img>-ready picture of a sprite for the page's own panels; scale is pixels per unit
  T.pic = function (c, scale) {
    var r = c.r || 1, o = c;
    if (c.ox) { o = make(60, 88); o.getContext('2d').drawImage(c, -8, -6); } // people: trim the margin
    return '<img alt="" class="px" src="' + o.toDataURL() + '" style="width:' + o.width / r * scale + 'px;height:' + o.height / r * scale + 'px">';
  };
})();
