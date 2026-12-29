/* Pixel art, drawn in code. One canvas pixel here is one world unit. */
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
    return (cache[key] = c);
  }
  function outline(g, w, h, col) {
    var im = g.getImageData(0, 0, w, h), a = im.data, out = [], x, y;
    var on = function (x, y) { return x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 200; };
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) out.push([x, y]);
    g.fillStyle = col; out.forEach(function (o) { g.fillRect(o[0], o[1], 1, 1); });
  }
  // a grid of characters to pixels
  function grid(p, rows, pal, ox, oy) {
    rows.forEach(function (r, y) { for (var x = 0; x < r.length; x++) if (pal[r[x]]) p(pal[r[x]], ox + x, oy + y); });
  }

  /* ---------- people: 26 x 40, feet at y=38 ---------- */
  var SKIN = [['#fbd3b4', '#eeb18f'], ['#e8b088', '#d09068'], ['#c58a5e', '#a96f47'], ['#8d5a3c', '#74462d'], ['#f6c9a0', '#e3a87d'], ['#dfac84', '#c38d66']];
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
  function hairBack(p, L, y) { // behind the head and shoulders
    var h = L.hair, lo = L.lo || shade(h, .76);
    if (L.style === 'curly') {
      p(h, 5, y + 3, 16, 14); p(h, 4, y + 6, 18, 10); p(h, 3, y + 9, 20, 7);
      p(lo, 3, y + 14, 3, 4); p(lo, 20, y + 14, 3, 4); p(lo, 6, y + 17, 3, 2); p(lo, 17, y + 17, 3, 2); p(lo, 5, y + 12, 1, 3); p(lo, 20, y + 11, 1, 3);
    } else if (L.style === 'long') { p(h, 6, y + 4, 14, 15); p(lo, 6, y + 15, 3, 5); p(lo, 17, y + 15, 3, 5); }
    else if (L.style === 'bob') { p(h, 6, y + 4, 14, 11); }
    else if (L.style === 'afro') { p(h, 6, y - 1, 14, 14); p(h, 4, y + 1, 18, 10); p(h, 8, y - 2, 10, 2); }
    else if (L.style === 'bun') { if (L.fem) { p(h, 10, y - 2, 6, 3); p(h, 11, y - 3, 4, 1); p(L.hi, 11, y - 2, 2, 1); p('#a56bc8', 11, y, 4, 1); } else { p(h, 10, y - 4, 6, 5); p(lo, 10, y, 6, 1); } }
    else if (L.style === 'wavy') { p(h, 5, y + 1, 16, 18); p(h, 4, y + 5, 18, 14); p(lo, 7, y + 15, 12, 4); }
  }
  function head(p, L, dir, y, face) {
    var s = SKIN[L.skin][0], sl = SKIN[L.skin][1], h = L.hair, hi = L.hi || shade(h, 1.22), lo = L.lo || shade(h, .76), i;
    if (dir === 'b') {
      p(h, 7, y + 1, 12, 13); p(h, 6, y + 3, 14, 10); p(hi, 9, y + 2, 6, 1); p(hi, 8, y + 3, 2, 2);
      if (L.style === 'curly') { p(h, 3, y + 8, 20, 9); p(lo, 5, y + 11, 2, 2); p(lo, 10, y + 9, 2, 2); p(lo, 16, y + 12, 2, 2); p(lo, 12, y + 15, 2, 2); p(hi, 7, y + 7, 2, 2); p(hi, 14, y + 6, 2, 2); p(hi, 18, y + 9, 2, 2); }
      if (L.style === 'short' || L.style === 'cap') p(s, 8, y + 12, 10, 2);
      if (L.fem) { p(s, 9, y + 11, 8, 3); p(h, 8, y + 11); p(h, 17, y + 11); p(hi, 10, y + 5, 1, 4); p(hi, 15, y + 5, 1, 4); p(L.fem, 6, y + 11, 1, 2); p(L.fem, 19, y + 11, 1, 2); }
    } else {
      if (L.fem) { p(s, 7, y + 3, 12, 9); p(s, 6, y + 5, 14, 5); p(s, 8, y + 12, 10, 1); p(s, 10, y + 13, 6, 1); p(sl, 10, y + 13, 6, 1); } // a softer jaw
      else { p(s, 7, y + 3, 12, 11); p(s, 6, y + 5, 14, 7); p(sl, 8, y + 13, 10, 1); }
      var ex = dir === 'r' ? 2 : 0;
      if (face === 'happy') { p('#3a2430', 9 + ex, y + 8, 2, 1); p('#3a2430', 8 + ex, y + 9); p('#3a2430', 11 + ex, y + 9); p('#3a2430', 15 + ex, y + 8, 2, 1); p('#3a2430', 14 + ex, y + 9); p('#3a2430', 17 + (ex ? 1 : 0), y + 9); }
      else { p('#3a2430', 9 + ex, y + 7, 2, 3); p('#fff', 9 + ex, y + 7); if (ex < 2 || 1) { p('#3a2430', 15 + (ex ? 1 : 0), y + 7, 2, 3); p('#fff', 15 + (ex ? 1 : 0), y + 7); } }
      if (face === 'angry') { p('#3a2430', 8, y + 5, 2, 1); p('#3a2430', 10, y + 6); p('#3a2430', 16, y + 5, 2, 1); p('#3a2430', 15, y + 6); }
      p('#f0907f', 7 + ex, y + 10, 2, 1); p('#f0907f', 17, y + 10, 2, 1);
      if (L.stubble) { p(L.stubble, 8, y + 12, 10, 1); p(L.stubble, 9, y + 13, 8, 1); }
      if (L.beard) { p(L.beard, 7, y + 9, L.full ? 2 : 1, 4); p(L.beard, L.full ? 17 : 18, y + 9, L.full ? 2 : 1, 4); p(L.beard, 8, y + 11, 10, L.full ? 5 : 3); p(L.beard, 10 + ex, y + 10, 6, 1); if (L.full) p(L.beard, 9, y + 15, 8, 2); }
      if (face === 'happy') { p('#a33d3d', 11 + ex, y + 11, 4, 1); p('#a33d3d', 12 + ex, y + 12, 2, 1); }
      else if (face === 'angry') p('#a33d3d', 11, y + 12, 4, 1);
      else p(L.lips || (L.beard ? '#c9756a' : '#a34d45'), 12 + ex, y + 11, 2, 1);
      if (L.specs) { p(L.specs, 8 + ex, y + 6, 4, 1); p(L.specs, 14 + (ex ? 1 : 0), y + 6, 4, 1); if (!L.stubble) { p(L.specs, 8 + ex, y + 10, 4, 1); p(L.specs, 14 + (ex ? 1 : 0), y + 10, 4, 1); } p(L.specs, 12 + ex, y + 7, ex ? 1 : 2, 1); p(L.specs, 7, y + 7, 1 + ex, 1); }
      if (L.glasses) { p('#5a4a5a', 8 + ex, y + 6, 4, 1); p('#5a4a5a', 14 + ex, y + 6, 4, 1); p('#5a4a5a', 8 + ex, y + 10, 4, 1); p('#5a4a5a', 14 + ex, y + 10, 4, 1); p('#5a4a5a', 12 + ex, y + 7, 2, 1); }
      if (L.shades) { p('#1b1724', 7 + ex, y + 7, 12 - (ex ? 1 : 0), 1); p('#1b1724', 8 + ex, y + 7, 4, 3); p('#1b1724', 14 + ex, y + 7, 4, 3); p('#6fd0e8', 9 + ex, y + 8); p('#6fd0e8', 15 + ex, y + 8); }
      // hair on top and bangs
      if (L.fem) { // lashes, side-swept hair, loose strands and earrings
        if (!L.shades) { var up = face === 'happy' ? 8 : 6, r = ex ? 1 : 0; if (face !== 'happy') { p('#3a2430', 8 + ex, y + 6, 3, 1); p('#3a2430', 15 + r, y + 6, 3, 1); } p('#3a2430', 7 + ex, y + up); p('#3a2430', 18 + r, y + up); }
        if (!face) { p(s, 12 + ex, y + 11, 2, 1); p(L.lips, 11 + ex, y + 11); p(L.lips, 14 + ex, y + 11); p(L.lips, 12 + ex, y + 12, 2, 1); }
        p(h, 8, y + 1, 10, 2); p(h, 6, y + 2, 14, 2); p(h, 6, y + 4, 9, 1); p(h, 6, y + 5, 4, 1); p(h, 18, y + 4, 2, 1); p(h, 6, y + 6, 1, 5); p(h, 19, y + 5, 1, 6); p(hi, 9, y + 2, 5, 1); p(hi, 8, y + 3, 3, 1);
        p(L.fem, 6, y + 11, 1, 2); p(L.fem, 19, y + 11, 1, 2);
        return;
      }
      p(h, 7, y, 12, 3); p(h, 6, y + 1, 14, 4); p(hi, 9, y + 1, 5, 1); p(hi, 8, y + 2, 2, 1);
      if (L.style === 'curly') {
        p(h, 5, y + 2, 16, 3); p(h, 4, y + 5, 3, 11); p(h, 19, y + 5, 3, 11); p(h, 3, y + 9, 3, 7); p(h, 20, y + 9, 3, 7);
        [[7, 5], [8, 6], [10, 5], [11, 6], [13, 5], [15, 5], [16, 6], [18, 5]].forEach(function (b) { p(h, b[0], y + b[1], 2, 1); });
        p(lo, 9, y + 5); p(lo, 12, y + 5); p(lo, 15, y + 4); p(lo, 5, y + 8); p(lo, 4, y + 12, 1, 2); p(lo, 20, y + 9); p(lo, 21, y + 13, 1, 2);
        p(hi, 5, y + 5, 1, 2); p(hi, 20, y + 6, 1, 2); p(hi, 4, y + 10); p(hi, 14, y + 2, 3, 1); p(hi, 21, y + 10); p(hi, 7, y + 4, 2, 1); p(hi, 12, y + 4);
      } else if (L.style === 'long' || L.style === 'bob') { p(h, 6, y + 4, 2, L.style === 'long' ? 13 : 9); p(h, 18, y + 4, 2, L.style === 'long' ? 13 : 9); p(h, 8, y + 4, 6, 1); }
      else if (L.style === 'wavy' || L.style === 'pony') { p(h, 6, y + 3, 2, 4); p(h, 18, y + 3, 2, 4); p(s, 9, y + 3, 8, 2); }
      else if (L.style === 'quiff') { p(h, 6, y + 4, 1, 4); p(h, 19, y + 4, 1, 4); p(s, 8, y + 4, 9, 1); p(h, 8, y - 2, 11, 3); p(h, 10, y - 3, 8, 1); p(hi, 10, y - 2, 6, 1); p(hi, 14, y - 1, 4, 1); }
      else if (L.style === 'afro') { p(h, 5, y + 1, 16, 4); p(h, 4, y + 3, 3, 7); p(h, 19, y + 3, 3, 7); }
      else { p(h, 6, y + 4, 1, 4); p(h, 19, y + 4, 1, 4); p(h, 8, y + 4, 4, 1); }
    }
    if (L.style === 'cap') { p(L.cap, 6, y - 1, 14, 5); p(L.cap, 8, y - 2, 10, 1); p(shade(L.cap, .75), dir === 'b' ? 6 : 5, y + 4, 16, 1); }
    if (L.beanie) { p(L.beanie, 6, y - 1, 14, 4); p(L.beanie, 7, y - 2, 12, 1); p(L.beanie, 9, y - 3, 8, 1); p(shade(L.beanie, 1.25), 5, y + 2, 16, 2); [7, 10, 13, 16, 19].forEach(function (x) { p(shade(L.beanie, .8), x, y + 2, 1, 2); }); if (dir !== 'b') { p(h, 8, y + 4, 9, 1); p(h, 9, y + 5, 2, 1); p(h, 13, y + 5, 2, 1); } }
    if (L.beret) { p(L.beret, 5, y - 2, 15, 4); p(L.beret, 7, y - 3, 11, 1); p(shade(L.beret, .75), 6, y + 2, 13, 1); p(L.beret, 12, y - 4); }
    if (L.phones) { p(L.phones, 6, y - 1, 14, 1); p(L.phones, 4, y + 5, 2, 5); p(L.phones, 20, y + 5, 2, 5); p(L.phones, 5, y, 1, 5); p(L.phones, 20, y, 1, 5); }
  }
  function person(key, L, dir, pose, f, face) {
    // dir f|b|r (l is flipped by the caller); pose stand|walk|hold|sit; f is the walk frame
    return sprite(['p', key, dir, pose, f, face].join(), 26, 40, function (p) {
      var bob = pose !== 'sit' && f % 2 ? 1 : 0, y = pose === 'sit' ? 8 : 6 - 1 + bob - (L.tall || 0), b = y + 14, legs = L.pants, lo = shade(L.pants, .8), s = SKIN[L.skin][0];
      hairBack(p, L, y);
      if (pose === 'sit') { p(legs, 8, b + 9, 10, 4); p(lo, 12, b + 10, 2, 3); p(legs, 8, b + 12, 4, 3); p(legs, 14, b + 12, 4, 3); p(L.shoes, 7, b + 15, 5, 2); p(L.shoes, 14, b + 15, 5, 2); }
      else {
        var a = f === 1 ? 2 : 0, c = f === 3 ? 2 : 0;
        if (L.fem) { // pencil skirt and heels
          if (dir === 'r' && f % 2) { p(s, f === 1 ? 14 : 9, 30, 3, 5); p(shade(s, .85), f === 1 ? 9 : 14, 30, 3, 4); p(L.shoes, f === 1 ? 14 : 9, 35, 4, 2); p(L.shoes, f === 1 ? 14 : 9, 37); p(L.shoes, f === 1 ? 8 : 14, 34, 3, 2); }
          else { p(s, 9, 30, 3, 6 - a); p(s, 14, 30, 3, 6 - c); p(L.shoes, 9, 35 - a, 3, 3); p(L.shoes, 14, 35 - c, 3, 3); }
          p(L.skirt, 7, 26, 12, 4); p(L.skirt, 8, 30, 10, 2); p(shade(L.skirt, .78), 8, 31, 10, 1);
        } else if (dir === 'r' && f % 2) { p(legs, f === 1 ? 14 : 8, 29, 4, 6); p(lo, f === 1 ? 8 : 14, 29, 4, 5); p(L.shoes, f === 1 ? 15 : 8, 35, 5, 3); p(L.shoes, f === 1 ? 7 : 14, 34, 4, 3); }
        else { p(legs, 8, 29, 4, 7 - a); p(legs, 14, 29, 4, 7 - c); p(L.shoes, 8, 35 - a, 4, 3); p(L.shoes, 14, 35 - c, 4, 3); }
        if (!L.fem) p(legs, 8, 28, 10, 3);
      }
      // torso
      if (L.fem) { p(L.shirt, 8, b, 10, 10); p(L.shirt, 7, b + 1, 12, 4); p(L.shirt, 7, b + 8, 12, 2); p(L.shirtLo, 7, b + 9, 12, 1); p(L.shirtLo, 9, b + 6, 8, 1); } // nipped-in jacket
      else { p(L.shirt, 7, b, 12, 11); p(L.shirt, 6, b + 1, 14, 5); p(L.shirtLo, 7, b + 9, 12, 2); }
      if (L.pack) { if (dir === 'b') { p(L.pack, 7, b, 12, 10); p(shade(L.pack, .75), 9, b + 5, 8, 4); } else { p(L.pack, 8, b, 2, 7); p(L.pack, 16, b, 2, 7); } }
      if (dir !== 'b') {
        p(s, 11, b - 1, 4, 2);
        if (L.leaf) { p('#e8c04a', 10, b + 1); p('#e8c04a', 15, b + 1); p('#e8c04a', 11, b + 2); p('#e8c04a', 14, b + 2); p('#ffd95a', 12, b + 3, 2, 3); p('#ffd95a', 11, b + 4, 4, 1); p('#fff0a8', 12, b + 3); p('#c9922e', 13, b + 5); }
        if (L.apron) { p(L.apron, 9, b + 2, 8, 10); p(L.apron, 9, b, 1, 2); p(L.apron, 16, b, 1, 2); p(shade(L.apron, .8), 11, b + 7, 4, 3); }
        if (L.tie) { p('#f4efe4', 11, b, 4, 5); p(L.tie, 12, b + 1, 2, 7); }
        if (L.cardigan) { p('#f4efe4', 11, b, 4, 9); p('#d9d2c2', 13, b + 2); p('#d9d2c2', 13, b + 5); }
        if (L.vest) { p(L.vest, 7, b, 3, 10); p(L.vest, 16, b, 3, 10); }
        if (L.plaid) { // flannel worn open over a printed tee
          [8, 17].forEach(function (x) { p(L.plaid[0], x, b, 1, 10); }); p(L.plaid[0], 7, b + 3, 12, 1); p(L.plaid[0], 7, b + 7, 12, 1); p(L.plaid[1], 7, b + 5, 12, 1);
          p(L.tee, 11, b, 4, 10); p(L.print, 11, b + 6, 4, 1); p(L.print, 12, b + 7, 3, 1); p('#c9d3e6', 12, b + 4, 2, 1); p(shade(L.shirt, .8), 9, b - 1, 2, 3); p(shade(L.shirt, .8), 15, b - 1, 2, 3); p(s, 12, b - 1, 2, 1);
        }
        if (L.blazer) { p(L.blouse, 11, b, 4, 6); p(s, 12, b, 2, 2); p(shade(L.blazer, .82), 10, b, 1, 5); p(shade(L.blazer, .82), 15, b, 1, 5); p(shade(L.blazer, .82), 11, b + 5, 1, 1); p(shade(L.blazer, .82), 14, b + 5, 1, 1); p(shade(L.blazer, .7), 12, b + 6, 2, 1); p('#ffcf3f', 13, b + 8); p(L.blouse, 8, b + 3, 2, 1); if (L.chain) { p('#ffcf3f', 12, b + 2, 2, 1); p('#ffcf3f', 11, b + 1); p('#ffcf3f', 14, b + 1); } }
        if (L.hood) { p(shade(L.shirt, .72), 8, b - 1, 10, 3); p(shade(L.shirt, 1.12), 8, b + 1, 3, 1); p(shade(L.shirt, 1.12), 15, b + 1, 3, 1); p('#c9d3dc', 12, b, 2, 1); p(s, 11, b - 1, 4, 1); }
        if (L.cat) { p(L.cat, 10, b + 4); p(L.cat, 15, b + 4); p(L.cat, 10, b + 5, 6, 3); p(L.shirt, 11, b + 6); p(L.shirt, 14, b + 6); p(L.cat, 9, b + 8, 8, 1); }
        if (L.jacket) { // worn open over a tee
          p(L.tee, 10, b, 6, 10); p(shade(L.jacket, 1.25), 9, b, 1, 9); p(shade(L.jacket, .7), 16, b, 1, 9); p(shade(L.jacket, 1.25), 8, b - 1, 3, 2); p(shade(L.jacket, 1.25), 15, b - 1, 3, 2); p('#ffcf3f', 17, b + 3, 2, 1);
          if (L.chain) { p('#ffcf3f', 11, b); p('#ffcf3f', 14, b); p('#ffcf3f', 12, b + 1, 2, 2); }
        }
        if (L.scarf) { p(L.scarf, 9, b - 1, 8, 2); p(L.scarf, 14, b + 1, 2, 5); }
      } else if (L.plaid) { [9, 13, 17].forEach(function (x) { p(L.plaid[0], x, b, 1, 10); }); p(L.plaid[0], 7, b + 3, 12, 1); p(L.plaid[0], 7, b + 7, 12, 1); p(L.plaid[1], 7, b + 5, 12, 1); }
      else if (L.hood) { p(shade(L.shirt, .8), 8, b, 10, 5); p(shade(L.shirt, .68), 9, b + 4, 8, 1); }
      else if (L.jacket) { p('#ffcf3f', 12, b + 2, 2, 5); p('#ffcf3f', 10, b + 3, 6, 2); p('#ffcf3f', 11, b + 6); p('#ffcf3f', 14, b + 6); } // a star on the back
      else if (L.apron) { p(L.apron, 7, b + 5, 12, 1); p(L.apron, 12, b + 6, 3, 3); }
      if (L.keffi) { // a big checked scarf, with a point down the front
        p(L.keffi[0], 8, b - 1, 10, 4); p(L.keffi[1], 9, b); p(L.keffi[1], 12, b); p(L.keffi[1], 15, b); p(L.keffi[1], 10, b + 1); p(L.keffi[1], 13, b + 1); p(L.keffi[1], 16, b + 1);
        if (dir !== 'b') { p(L.keffi[0], 11, b + 3, 6, 2); p(L.keffi[0], 13, b + 5, 4, 2); p(L.keffi[0], 15, b + 7, 1, 2); p(L.keffi[1], 12, b + 3); p(L.keffi[1], 14, b + 4); p(L.keffi[1], 16, b + 3); p(L.keffi[1], 14, b + 6); }
      }
      // arms
      if (pose === 'hold') { p(L.shirtLo, 5, b + 2, 2, 5); p(L.shirtLo, 19, b + 2, 2, 5); p(L.shirt, 6, b + 6, 4, 2); p(L.shirt, 16, b + 6, 4, 2); p(s, 9, b + 6, 2, 2); p(s, 15, b + 6, 2, 2); }
      else if (pose === 'cheer') { p(L.shirt, 3, b - 3, 2, 6); p(L.shirt, 21, b - 3, 2, 6); p(L.shirt, 4, b + 2, 3, 2); p(L.shirt, 19, b + 2, 3, 2); p(s, 3, b - 5, 2, 2); p(s, 21, b - 5, 2, 2); }
      else { var sw = pose === 'walk' ? (f === 1 ? 1 : f === 3 ? -1 : 0) : 0; p(L.shirtLo, 5, b + 2, 2, 6 + sw); p(L.shirtLo, 19, b + 2, 2, 6 - sw); if (L.plaid) { p(L.plaid[0], 5, b + 4 + sw, 2, 1); p(L.plaid[0], 19, b + 4 - sw, 2, 1); } p(s, 5, b + 8 + sw, 2, 2); p(s, 19, b + 8 - sw, 2, 2); }
      if (L.style === 'curly' && dir !== 'b') { p(L.hair, 4, b, 3, 2); p(L.hair, 19, b, 3, 2); p(L.lo, 5, b + 2, 2, 1); p(L.lo, 19, b + 2, 2, 1); }
      head(p, L, dir, y, face);
      if (L.style === 'long' && dir === 'b') p(L.hair, 6, y + 12, 14, 8);
      if (L.style === 'wavy') {
        if (dir === 'b') { p(L.hair, 5, y + 3, 16, 17); p(L.hair, 4, y + 8, 18, 11); [[6, 7], [12, 9], [17, 6], [8, 13], [14, 14], [19, 12], [5, 16], [11, 18], [17, 17]].forEach(function (q) { p(L.hi, q[0], y + q[1], 2, 2); }); [[9, 6], [15, 10], [6, 11], [12, 15], [18, 15]].forEach(function (q) { p(L.lo, q[0], y + q[1], 2, 1); }); }
        else { p(L.hair, 4, y + 4, 3, 16); p(L.hair, 19, y + 4, 3, 16); p(L.hair, 3, y + 8, 3, 10); p(L.hair, 20, y + 8, 3, 10); [[4, 7], [3, 11], [5, 14], [4, 18], [20, 6], [21, 10], [20, 14], [21, 17]].forEach(function (q) { p(L.hi, q[0], y + q[1], 1, 2); }); p(L.lo, 6, y + 9, 1, 2); p(L.lo, 19, y + 12, 1, 2); }
      }
      if (L.style === 'pony') {
        if (dir === 'b') { p('#e0483c', 12, y + 5, 3, 1); p(L.hair, 11, y + 6, 5, 13); p(L.hair, 10, y + 9, 7, 8); p(L.hi, 11, y + 9, 1, 3); p(L.hi, 15, y + 12, 1, 3); p(L.hi, 13, y + 16, 2, 2); }
        else if (dir === 'r') { p(L.hair, 4, y + 5, 3, 13); p(L.hair, 3, y + 8, 3, 8); p(L.hi, 4, y + 8, 1, 3); p(L.hi, 5, y + 13, 1, 3); p('#e0483c', 5, y + 4, 2, 1); }
        else { p(L.hair, 19, y + 5, 3, 13); p(L.hair, 20, y + 8, 3, 8); p(L.hi, 21, y + 8, 1, 3); p(L.hi, 20, y + 13, 1, 3); p('#e0483c', 19, y + 4, 2, 1); }
      }
    }, true);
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
  function plant(p, x, y, s) {
    p('#b5623c', x - 5, y - 9, 11, 3); p('#a05232', x - 4, y - 6, 9, 6);
    var g = ['#3f7f4c', '#5aa35e', '#2f6340'];
    [[0, -22, 0], [-6, -18, 1], [6, -19, 0], [-9, -13, 2], [8, -13, 1], [-3, -15, 1], [3, -16, 2], [0, -12, 0]].slice(0, s ? 8 : 6).forEach(function (l) { p(g[l[2]], x + l[0] - 2, y + l[1], 5, 4); p(g[l[2]], x + l[0] - 1, y + l[1] - 1, 3, 6); });
    p('#8fca7c', x - 1, y - 22); p('#8fca7c', x - 6, y - 17); p('#8fca7c', x + 7, y - 18);
  }
  function bricks(g, x0, y0, x1, y1) {
    g.fillStyle = '#8e4b3a'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    var C = ['#b8674c', '#b05f46', '#c07255', '#a95841'];
    for (var y = Math.floor(y0 / 7) * 7, r = Math.floor(y0 / 7); y < y1; y += 7, r++)
      for (var x = Math.floor(x0 / 16) * 16 - (r & 1 ? 8 : 0); x < x1; x += 16) {
        g.fillStyle = C[Math.abs((x * 7 + r * 13) ^ (r * 5)) % 4]; g.fillRect(x, y, 15, 6);
        g.fillStyle = 'rgba(255,225,190,.13)'; g.fillRect(x, y, 15, 1);
      }
  }
  function floor(g, x0, y0, x1, y1) {
    var C = ['#d9a56c', '#d39d63', '#dcab74', '#cf985f'];
    for (var y = 64, r = 0; y < y1; y += 11, r++) {
      g.fillStyle = C[r % 4]; g.fillRect(x0, y, x1 - x0, 11);
      g.fillStyle = '#b98350'; g.fillRect(x0, y + 10, x1 - x0, 1);
      for (var x = Math.floor(x0 / 70) * 70 + (r * 37) % 70; x < x1; x += 70) { g.fillRect(x, y, 1, 10); g.fillStyle = 'rgba(120,70,30,.16)'; g.fillRect(x + 18, y + 4, 16, 1); g.fillRect(x + 42, y + 7, 9, 1); g.fillStyle = '#b98350'; }
    }
  }
  function paintShop(g, S, x0, y0, x1, y1) {
    var p = function (c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w || 1, h || 1); }, L = S.lv, i;
    bricks(g, x0, y0, x1, 62);
    // cream wainscot and skirting tie the wall together
    p('#7a4a2e', x0, 58, x1 - x0, 6); p('#94603c', x0, 58, x1 - x0, 1);
    floor(g, x0, 62, x1, y1);
    p('rgba(70,35,20,.22)', x0, 64, x1 - x0, 4);
    // windows looking out to the trees
    var gallery = [1, 2, 3, 4, 5, 6, 7, 8].some(function (i) { return L['art' + i]; });
    [[160, 14], [228, 14], [296, 14]].forEach(function (w, n) {
      p('#5a3520', w[0], w[1], 58, 30); p('#a8d8e0', w[0] + 3, w[1] + 3, 52, 24); p('#cdeae6', w[0] + 3, w[1] + 3, 52, 8);
      var T1 = ['#7fb58a', '#4f8f62', '#356e4c'];
      for (var t = 0; t < 7; t++) { var tx = w[0] + 5 + ((t * 23 + n * 11) % 44), h = 12 + (t * 7 + n * 3) % 9, c = T1[t % 3]; for (var k = 0; k < 3; k++) p(c, tx - k * 2 - (k ? 0 : 0) + 2, w[1] + 27 - h + k * (h / 3 | 0), Math.min(4 + k * 4, w[0] + 55 - (tx - k * 2 + 2)), (h / 3 | 0) + 1); }
      p('#5a3520', w[0] + 28, w[1], 2, 30); p('#7a4a2e', w[0] - 2, w[1] + 29, 62, 3); p('#fff', w[0] + 7, w[1] + 6, 1, 8); p('#fff', w[0] + 9, w[1] + 5, 1, 5);
    });
    // leafy garland over the wall
    for (i = Math.floor(x0 / 9) * 9; i < x1; i += 9) { var yy = 5 + Math.round(Math.sin(i / 21) * 3); p('#3f7f4c', i, yy, 7, 4); p('#5aa35e', i + 2, yy - 2, 5, 4); p('#2f6340', i + 5, yy + 2, 4, 3); if ((i / 9 | 0) % 4 === 0) p('#ffd98a', i + 3, yy + 5, 2, 2); }
    if (gallery) { // slimmer windows leave wall to hang pictures on
      g.save(); g.beginPath(); [[218, 10], [286, 10], [348, 10]].forEach(function (w) { g.rect(w[0] - 6, 12, w[1] + 12, 35); }); g.clip(); bricks(g, 200, 0, 366, 62); g.restore();
      [212, 234, 280, 302, 348].forEach(function (x, i) { if (i === 4) x = 342; p('#5a3520', x - (i % 2 ? 0 : 3), 14, 3, 30); p('#7a4a2e', x - (i % 2 ? 2 : 3), 43, 5, 3); });
    }
    // front door
    p('#5a3520', 5, 14, 34, 52); p('#3f7f5c', 8, 17, 28, 49); p('#336a4c', 8, 41, 28, 2); p('#cdeae6', 12, 21, 20, 17); p('#7fb58a', 12, 30, 8, 8); p('#4f8f62', 19, 27, 9, 11); p('#356e4c', 27, 31, 5, 7); p('#5a3520', 21, 21, 2, 17);
    p('#ffd95a', 31, 47, 3, 4); p('#336a4c', 12, 46, 14, 14); p('#fff3d6', 13, 8, 18, 7); p('#7a4a2e', 13, 14, 18, 1); p('#2f6340', 16, 10, 3, 3); p('#2f6340', 20, 10, 8, 1); p('#2f6340', 20, 12, 6, 1);
    p('#8a5a34', 3, 66, 38, 7); p('#a8754a', 5, 67, 34, 4);
    // posters show how far word has spread
    var post = function (x, y, c, c2) { p('#3a2430', x - 1, y - 1, 17, 20); p('#fff3d6', x, y, 15, 18); p(c, x + 2, y + 2, 11, 7); p(c2, x + 5, y + 4, 5, 3); p('#b9a986', x + 2, y + 11, 11, 1); p('#b9a986', x + 2, y + 13, 8, 1); };
    post(50, 18, '#7fb58a', '#fff'); if (L.adv > 1) post(70, 20, '#d59a45', '#5a3520'); if (L.adv > 2) post(90, 18, '#5b8fc0', '#fff'); if (L.adv > 3) post(110, 20, '#c65b4a', '#ffd95a');
    if (L.out > 1) post(130, 18, '#7b6bb0', '#ffd95a');
    if (L.out > 2) { p('#3a2430', 142, 40, 13, 13); p('#fff3d6', 143, 41, 11, 11); p('#c77796', 145, 43, 5, 5); p('#4fa8b8', 149, 46, 3, 4); }
    if (L.wait >= 2) { p('#fff3d6', 41, 40, 15, 13); p('#3a86d0', 44, 43, 9, 1); p('#3a86d0', 46, 46, 5, 1); p('#3a86d0', 48, 49, 1, 1); }
    for (i = 1; i <= 8; i++) if (L['art' + i]) g.drawImage(painting(i), T.ART[i], i < 4 ? 19 : 17);
    // waiting room rug, chairs and comforts
    p('#8f3f3f', 8, 156, 210, 46); p('#a94f48', 10, 158, 206, 42); p('#e0b060', 12, 160, 202, 1); p('#e0b060', 12, 197, 202, 1);
    for (i = 0; i < 13; i++) { p('#c4685a', 18 + i * 16, 177, 6, 2); p('#c4685a', 20 + i * 16, 175, 2, 6); }
    for (i = 0; i < T.seats(S); i++) chair(p, T.SEATS[[1, 0, 2, 3, 4].slice(0, T.seats(S)).sort()[i]], L.wait);
    // back room corner
    p('#8a7460', 400, 132, 76, 58); p('#9c8570', 402, 134, 72, 54); for (i = 0; i < 6; i++) p('#8a7460', 402 + i * 13, 134, 1, 54);
    plant(p, 160, 72); if (L.out < 4) { plant(p, 232, 182, 1); }
    if (T.shelfSize(S) < 13) plant(p, 391, 190, 1); plant(p, 226, 72);
    // bins of cables near the table
    if (T.shelfSize(S) < 13) { p('#5a3520', 355, 168, 26, 18); p('#94603c', 357, 170, 22, 14); p('#3a2430', 360, 166, 7, 6); p('#5b8fc0', 367, 165, 5, 6); p('#c65b4a', 373, 167, 4, 5); p('#7a4a2e', 357, 177, 22, 1);
    }
    if (L.wait >= 4) { p('#5a3520', 213, 164, 14, 26); p('#94603c', 213, 164, 14, 3); p('#3a2430', 215, 154, 9, 10); p('#e0584c', 216, 156, 2, 2); p('#fff', 220, 160, 3, 4); p('#a8d8e0', 215, 170, 4, 7); p('#fff', 221, 172, 4, 5); }
    if (L.wait >= 5) { p('#3a2430', 143, 58, 11, 16); p('#5a4a5a', 144, 59, 9, 14); p('#c9a45a', 146, 61, 5, 4); p('#c9a45a', 146, 67, 5, 5); p('#3a2430', 148, 69); }
  }
  function chair(p, x, lv) {
    var cush = lv >= 5 ? '#e0b060' : lv >= 3 ? '#4f9b8b' : null;
    p('#5a3520', x - 11, 168, 23, 21); p('#94603c', x - 9, 170, 19, 9); p('#7a4a2e', x - 9, 173, 19, 1);
    if (cush) p(cush, x - 9, 170, 19, 9);
    p(cush || '#a8754a', x - 11, 185, 23, 6); p('#5a3520', x - 11, 190, 3, 8); p('#5a3520', x + 9, 190, 3, 8);
  }
  function counter(p, S) {
    p('rgba(70,35,20,.25)', 44, 101, 110, 4);
    p('#5a3520', 44, 78, 110, 24); p('#a8683e', 46, 86, 106, 15); p('#7a4a2e', 46, 97, 106, 4);
    for (var i = 0; i < 6; i++) p('#94603c', 52 + i * 18, 88, 12, 8);
    p('#e0b27a', 43, 77, 112, 8); p('#f0c890', 43, 77, 112, 2); p('#5a3520', 43, 85, 112, 1);
    p('#3f7f4c', 96, 89, 6, 5); p('#5aa35e', 98, 88, 5, 4);
    if (S.lv.scan) { p('#3a2430', 143, 62, 11, 15); p('#d5dde2', 144, 63, 9, 13); p('#4cc08a', 145, 64, 7, 6); p('#e0584c', 146, 72, 2, 2); }
  }
  function benchArt(p, S, k) {
    var x = T.BENCH_X[k], lv = S.lv[k], c = { wipe: '#4f9bd0', hw: '#d58a34', os: '#4d9f62' }[k], top = lv >= 4 ? '#e6edf0' : lv >= 3 ? '#d8b98c' : '#d0965a', hi = lv >= 4 ? '#fff' : lv >= 3 ? '#ecd2a8' : '#e6b27a';
    p('rgba(70,35,20,.25)', x - 31, 101, 62, 4);
    p('#5a3520', x - 31, 74, 62, 27); p(lv >= 4 ? '#6b7b88' : '#94603c', x - 29, 84, 58, 15); p(c, x - 29, 87, 58, 3);
    for (var i = 0; i < lv; i++) p('#fff3b0', x + 9 + i * 5, 87, 3, 2);
    p('#5a3520', x - 32, 73, 64, 10); p(top, x - 31, 74, 62, 8); p(hi, x - 31, 74, 62, 2);
    var n = T.bays(S, k);
    for (i = 0; i < n; i++) { var bx = T.bayX(S, k, i); p('rgba(58,36,48,.28)', bx - 9, 77, 19, 4); p(c, bx - 9, 81, 19, 1); }
    if (k === 'wipe' && n < 3) { p('#fff', x + 23, 66, 4, 8); p('#4f9bd0', x + 23, 69, 4, 3); p('#3a2430', x + 24, 63, 3, 3); }
    if (k === 'hw' && n < 3) { p('#c8463c', x + 21, 68, 8, 6); p('#3a2430', x + 23, 66, 4, 2); p('#d5dde2', x - 28, 70, 7, 2); p('#d5dde2', x - 29, 68, 3, 5); }
    if (k === 'os' && n < 3) { p('#3a2430', x + 21, 64, 8, 10); p('#6f7b84', x + 22, 65, 6, 8); p('#4cc08a', x + 23, 67); p('#4cc08a', x + 25, 67); }
  }
  function shelves(p, S) {
    var n = Math.min(12, T.shelfSize(S)), rows = Math.ceil(n / 4), top = 94 - rows * 26;
    p('rgba(70,35,20,.25)', 366, 98, 110, 4);
    p('#5a3520', 366, top, 110, 98 - top);
    p('#7d5233', 368, top + 2, 106, 94 - top);
    for (var i = 0; i < rows * 4; i++) {
      var q = T.shelfPos(i), off = i >= n;
      p(off ? '#6b4428' : '#8f6340', q.x - 12, q.y - 11, 24, 21);
      if (off) { p('#5a3520', q.x - 12, q.y - 11, 24, 2); p('#5a3520', q.x - 12, q.y - 2, 24, 2); p('#7d5233', q.x - 12, q.y + 4, 24, 3); }
      p('#d0965a', q.x - 13, q.y + 10, 26, 3); p('#e6b27a', q.x - 13, q.y + 10, 26, 1);
    }
  }
  function rack(p) { // the free-standing rack: slots 12 to 17
    p('rgba(70,35,20,.25)', 350, 199, 80, 4); p('#5a3520', 351, 148, 78, 52); p('#7d5233', 353, 150, 74, 48);
    for (var i = 12; i < 18; i++) { var q = T.shelfPos(i); p('#8f6340', q.x - 12, q.y - 11, 24, 21); p('#d0965a', q.x - 13, q.y + 10, 26, 3); p('#e6b27a', q.x - 13, q.y + 10, 26, 1); }
  }
  function table(p, S) {
    var n = T.tableSize(S), w = n * 23 + 8, x = T.TABLE.x - w / 2;
    p('rgba(70,35,20,.25)', x, 196, w, 4); p('#5a3520', x, 172, w, 25); p('#2f7a68', x + 2, 182, w - 4, 11); p('#3a9280', x + 2, 182, w - 4, 2);
    for (var i = 0; i < w - 8; i += 8) p('#f2c14e', x + 4 + i, 191, 4, 2);
    p('#e0b27a', x - 1, 170, w + 2, 11); p('#f0c890', x - 1, 170, w + 2, 2); p('#5a3520', x - 1, 181, w + 2, 1);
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
    p('rgba(70,35,20,.25)', 432, 140, 46, 4); p('#5a3520', 433, 125, 45, 16); p('#7b5aa6', 435, 130, 41, 10); p('#9474bf', 435, 130, 41, 2);
    p('#e0b27a', 432, 122, 47, 6); p('#f0c890', 432, 122, 47, 2); p('#5a3520', 432, 128, 47, 1);
    p('#5a3520', 435, 141, 3, 3); p('#5a3520', 473, 141, 3, 3);
  }
  /* ---------- pictures for the wall: 17 x 21 with the frame ---------- */
  function painting(n) {
    return sprite('art' + n, 17, 21, function (p) {
      p('#5a3520', 0, 0, 17, 21); p('#d9a441', 1, 1, 15, 19); p('#f3cf74', 1, 1, 15, 1);
      var q = function (c, x, y, w, h) { p(c, 2 + x, 2 + y, w, h); }, i;
      if (n === 1) { q('#f7d9a0', 0, 0, 13, 17); q('#e08a3a', 0, 0, 5, 9); q('#f0b23e', 8, 0, 5, 8); q('#c8603a', 1, 2, 3, 3); q('#e08a3a', 9, 3, 3, 3); q('#6b4428', 2, 6, 1, 7); q('#6b4428', 10, 6, 1, 7); q('#b5733f', 0, 12, 13, 5); q('#ecd2a8', 5, 11, 3, 2); q('#ecd2a8', 4, 13, 4, 2); q('#ecd2a8', 3, 15, 6, 2); }
      if (n === 2) { q('#bfe3ea', 0, 0, 13, 17); q('#6f8fa8', 3, 4, 6, 6); q('#6f8fa8', 1, 7, 11, 3); q('#fff', 5, 3, 2, 3); q('#55748f', 8, 6, 5, 4); q('#3f7f5c', 0, 9, 13, 1); q('#4f9bd0', 0, 10, 13, 7); q('#8cc4e8', 3, 12, 6, 1); q('#8cc4e8', 5, 14, 5, 1); }
      if (n === 3) { q('#a8d8e0', 0, 0, 13, 17); q('#4f8f62', 0, 13, 13, 4); [[1, 4], [7, 2], [5, 8]].forEach(function (f) { q('#4f8f62', f[0] + 2, f[1] + 4, 1, 8); q('#ffcf3f', f[0], f[1], 5, 5); q('#fff0a0', f[0], f[1] + 1, 1, 1); q('#7a4a2e', f[0] + 1, f[1] + 1, 3, 3); }); }
      if (n === 4) { q('#d7e8c2', 0, 0, 13, 17); q('#5a8f5c', 0, 13, 13, 4); q('#e07a35', 3, 4, 7, 6); q('#e07a35', 3, 2, 2, 2); q('#e07a35', 8, 2, 2, 2); q('#fff6e2', 3, 8, 2, 2); q('#fff6e2', 8, 8, 2, 2); q('#3a2430', 4, 6); q('#3a2430', 8, 6); q('#3a2430', 6, 9); q('#e07a35', 4, 10, 5, 5); q('#fff6e2', 5, 11, 3, 3); q('#e07a35', 9, 12, 3, 2); q('#fff6e2', 12, 12); }
      if (n === 5) { q('#1f2f5a', 0, 0, 13, 17); q('#2f4478', 0, 6, 13, 5); q('#fff3b0', 9, 2, 3, 3); q('#1f2f5a', 9, 2, 1, 1); [[1, 2], [4, 1], [6, 4], [2, 6], [11, 7]].forEach(function (z) { q('#fff', z[0], z[1]); }); for (i = 0; i < 4; i++) { q('#173a35', i * 3 + 1, 8 + i % 2, 1, 9); q('#173a35', i * 3, 11 + i % 2, 3, 6); } }
      if (n === 6) { q('#f6d9b8', 0, 0, 13, 17); q('#f3a98a', 0, 0, 13, 4); q('#6fa3b5', 0, 12, 13, 5); q('#a8c9d2', 2, 14, 5, 1); q('#55748f', 5, 6, 4, 4); q('#55748f', 5, 2, 1, 5); q('#55748f', 4, 2, 2, 1); q('#e0a030', 2, 2, 2, 1); q('#3d5468', 8, 7, 3, 3); q('#3a2430', 6, 10, 1, 5); q('#3f7f4c', 11, 7, 1, 8); q('#3f7f4c', 1, 9, 1, 6); }
      if (n === 7) { q('#24402f', 0, 0, 13, 17); q('#ffcf3f', 5, 2, 3, 11); q('#ffcf3f', 3, 4, 7, 7); q('#ffcf3f', 2, 6, 9, 3); q('#fff0a8', 4, 4, 2, 4); q('#c98f2e', 6, 3, 1, 12); q('#c98f2e', 4, 7, 2, 1); q('#c98f2e', 7, 9, 2, 1); }
      if (n === 8) { q('#fbe3b0', 0, 0, 13, 17); q('#4f8a5c', 1, 0, 11, 6); q('#6ba36c', 3, 1, 4, 2); q('#3f7f4c', 0, 3, 13, 3); q('#6b4428', 6, 5, 2, 8); q('#7da765', 0, 13, 13, 4); q('#edbb4c', 3, 9, 2, 2); q('#27407a', 3, 11, 2, 3); q('#4a2f27', 9, 9, 2, 2); q('#c65b4a', 9, 11, 2, 3); q('#e8586a', 6, 8, 1, 1); }
    });
  }
  /* ---------- the break room, drawn for its tab ---------- */
  function breakRoom() {
    return sprite('breakroom', 300, 62, function (p) {
      p('#e9c79a', 0, 0, 300, 46); p('#dbb384', 0, 0, 300, 2); for (var i = 0; i < 10; i++) p('#e2bd8d', i * 31 + 8, 4, 1, 40); p('#8a5a3c', 0, 44, 300, 3); p('#c98f5e', 0, 47, 300, 15); for (i = 0; i < 8; i++) p('#b87f50', i * 40, 54, 38, 1);
      // window onto the trees
      p('#5a3520', 112, 6, 60, 28); p('#a8d8e0', 114, 8, 56, 24); for (i = 0; i < 6; i++) { p('#3f7f5c', 117 + i * 9, 17 - i % 2 * 4, 5, 16 + i % 2 * 4); p('#3f7f5c', 115 + i * 9, 23, 9, 9); } p('#5a3520', 141, 8, 2, 24); p('#7a4a2e', 109, 33, 66, 3);
      // coffee counter
      p('#5a3520', 8, 30, 62, 25); p('#b5733f', 10, 34, 58, 20); p('#ecd2a8', 6, 28, 66, 4); p('#94603c', 38, 35, 1, 18); p('#3a2430', 14, 10, 22, 18); p('#5a4a5a', 16, 12, 18, 5); p('#e0584c', 18, 14, 2, 2); p('#4cc08a', 22, 14, 2, 2); p('#1b1724', 18, 19, 14, 8); p('#fff', 22, 23, 6, 4); p('#7a4218', 23, 23, 4, 1); p('#fff', 28, 24, 2, 2); p('#fff', 24, 20, 1, 2);
      p('#c65b4a', 44, 22, 6, 6); p('#4f9bd0', 52, 22, 6, 6); p('#5cb85a', 60, 22, 6, 6); p('#5a3520', 42, 10, 28, 3); p('#fff6e2', 45, 5, 5, 5); p('#ffcf3f', 53, 5, 5, 5); p('#e8586a', 61, 5, 5, 5);
      // couch, rug and plant
      p('#a94f48', 84, 55, 112, 6); p('#e0b060', 86, 56, 108, 1); p('#2f6a5a', 92, 30, 84, 24); p('#3f8a72', 94, 32, 38, 12); p('#3f8a72', 134, 32, 40, 12); p('#4f9f84', 94, 43, 80, 7); p('#2f6a5a', 88, 38, 8, 17); p('#2f6a5a', 172, 38, 8, 17); p('#3a2430', 92, 54, 4, 3); p('#3a2430', 172, 54, 4, 3); p('#ffcf3f', 98, 36, 9, 8); plant(p, 192, 55);
      // arcade cabinets, one for each kind of trouble
      [['#4f9bd0', '#1f3550', '#ffcf3f'], ['#a57bd0', '#2a2342', '#e8586a'], ['#5cb85a', '#17352a', '#f0902f']].forEach(function (c, n) { var x = 212 + n * 29; p('#3a2430', x, 7, 24, 49); p(c[0], x + 2, 9, 20, 45); p('#fff6e2', x + 4, 10, 16, 5); p(c[2], x + 6, 11, 12, 3); p('#3a2430', x + 3, 17, 18, 16); p(c[1], x + 5, 19, 14, 12); p(c[2], x + 7, 21 + n * 2, 4, 3); p('#fff', x + 13, 26 - n * 2, 3, 3); p('#3a2430', x + 1, 35, 22, 6); p('#e0584c', x + 5, 34, 2, 4); p('#ffcf3f', x + 14, 36, 2, 2); p('#4cc08a', x + 18, 36, 2, 2); });
    });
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

  T.art = { petRest: petRest, bone: bone, ball: ball, catTree: catTree, painting: painting, pet: pet, make: make, sprite: sprite, person: person, LOOK: LOOK, staff: staff, breakRoom: breakRoom, visitor: visitor, device: device, badge: badge, star: star, icon: icon,
    paintShop: paintShop, counter: counter, bench: benchArt, shelves: shelves, rack: rack, sellTable: sellTable, table: table, bin: bin, grid: grid, plant: plant };
  // an <img>-ready picture of a sprite for the page's own panels
  T.pic = function (cv, scale) { return '<img alt="" class="px" src="' + cv.toDataURL() + '" style="width:' + cv.width * scale + 'px;height:' + cv.height * scale + 'px">'; };
})();
