/* Draws the shop and everything moving in it. */
(function () {
  var cv, g, V = T.view = { s: 1, ox: 0, oy: 0, W: 0, H: 0, rot: false }, k = 1, X0, Y0, X1, Y1, clock = 0;
  var fx = [], cheer = 0, layers = {}, A = T.art;
  var FONT = '"Pixelify Sans", monospace';

  V.init = function (canvas) { cv = canvas; g = cv.getContext('2d'); };
  // some phones with a stylus report a mouse-like pointer, so ask about any pointer and the screen size
  V.phone = function () { return (matchMedia('(any-pointer: coarse)').matches || navigator.maxTouchPoints > 0) && Math.min(screen.width, screen.height) < 820; };
  V.resize = function () {
    var w = window.innerWidth, h = window.innerHeight, touch = V.phone(), st = document.getElementById('stage');
    // some phones enlarge all text; allow a little of that and rein in the rest so panels still fit
    var pr = document.createElement('div'); pr.style.cssText = 'position:absolute;visibility:hidden;font-size:100px;line-height:1;white-space:nowrap'; pr.textContent = 'M'; document.body.appendChild(pr);
    var z = pr.offsetHeight / 100 || 1; pr.remove();
    document.documentElement.style.setProperty('--fz', z > 1.15 ? 1.15 / z : 1);
    V.rot = touch && h > w; // phones held upright still get the landscape game
    V.W = V.rot ? h : w; V.H = V.rot ? w : h;
    st.style.width = V.W + 'px'; st.style.height = V.H + 'px';
    st.style.transform = V.rot ? 'translate(' + w + 'px,0) rotate(90deg)' : 'none';
    document.documentElement.classList.toggle('rot', V.rot);
    document.documentElement.classList.toggle('short', V.H < 430);
    var hud = V.hud = V.H < 430 ? 36 : 48;
    V.s = Math.min(V.W / T.W, (V.H - hud) / T.H);
    V.ox = (V.W - T.W * V.s) / 2;
    V.oy = hud + (V.H - hud - T.H * V.s) * .6;
    k = Math.max(1, Math.min(6, Math.ceil(V.s * Math.min(3, window.devicePixelRatio || 1))));
    X0 = Math.floor(-V.ox / V.s) - 1; Y0 = Math.floor(-V.oy / V.s) - 1; X1 = Math.ceil((V.W - V.ox) / V.s) + 1; Y1 = Math.ceil((V.H - V.oy) / V.s) + 1;
    cv.width = Math.round(V.W / V.s * k); cv.height = Math.round(V.H / V.s * k);
    layers = {}; if (T.ui) T.ui.fit();
  };
  V.world = function (e) { // pointer event to world position
    var x = e.clientX, y = e.clientY;
    if (V.rot) { var t = x; x = y; y = window.innerWidth - t; }
    return { x: (x - V.ox) / V.s, y: (y - V.oy) / V.s, sx: x, sy: y };
  };
  V.screen = function (x, y) { return { x: x * V.s + V.ox, y: y * V.s + V.oy }; };

  function layer(name, key, paint) {
    var L = layers[name];
    if (!L || L.key !== key) {
      var c = A.make(X1 - X0, Y1 - Y0), q = c.getContext('2d'); q.translate(-X0, -Y0);
      paint(q, function (col, x, y, w, h) { q.fillStyle = col; q.fillRect(Math.round(x), Math.round(y), w === undefined ? 1 : Math.round(w), h === undefined ? 1 : Math.round(h)); });
      L = layers[name] = { key: key, c: c };
    }
    g.drawImage(L.c, X0, Y0);
  }
  function img(c, x, y, flip) { // pixel-aligned sprite
    x = Math.round(x); y = Math.round(y);
    if (!flip) return g.drawImage(c, x, y);
    g.save(); g.translate(x + c.width, y); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore();
  }
  function text(s, x, y, size, col, edge, align) {
    g.font = '600 ' + size + 'px ' + FONT; g.textAlign = align || 'center';
    if (edge) { g.lineJoin = 'round'; g.lineWidth = size / 3.4; g.strokeStyle = edge; g.strokeText(s, x, y); }
    g.fillStyle = col; g.fillText(s, x, y);
  }
  function rect(c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function box(x, y, w, h, fill, edge) { rect(edge, x + 1, y, w - 2, h); rect(edge, x, y + 1, w, h - 2); rect(fill, x + 1, y + 1, w - 2, h - 2); }

  V.device = function (d, x, y) { // centred on x,y
    if (!d) return;
    img(A.device(d), x - 12, y - 11);
    img(A.badge(d.known ? 'x' : d.stage), x + 3, y - 13);
    if (d.stage > 0) for (var i = 0; i < d.tier; i++) img(A.star(1), x - 12 + i * 6, y + 4);
  };
  function meter(p, x, y, w, h, vert) {
    var c = p > .5 ? '#5cb85a' : p > .2 ? '#f0b429' : '#e0483c';
    if (p < .2) x += Math.sin(clock * 30) * .8;
    box(x - 1, y - 1, w + 2, h + 2, '#f7ecd2', '#3a2430');
    if (vert) rect(c, x, y + h * (1 - p), w, h * p); else rect(c, x, y, w * p, h);
  }
  function walker(L, key, o, moving, face, held) {
    var dir = o.dir || 'f', flip = dir === 'l', f = moving ? Math.floor(clock * 9) % 4 : 0;
    var pose = held ? 'hold' : moving ? 'walk' : face === 'cheer' ? 'cheer' : 'stand';
    rect('rgba(60,30,20,.25)', Math.round(o.x) - 8, Math.round(o.y) - 1, 16, 3);
    img(A.person(key, L, flip ? 'r' : dir, pose, f, face === 'cheer' ? 'happy' : face || ''), o.x - 13, o.y - 38, flip);
  }

  V.bubble = function (c, S) {
    var x = c.x, w = c.org ? 40 : 30, y = 137 + (c.p < .2 ? Math.sin(clock * 25) * .7 : 0);
    box(x - w / 2, y, w, 25, '#fffaf0', '#3a2430'); rect('#3a2430', x - 3, y + 25, 6, 1); rect('#fffaf0', x - 2, y + 24, 4, 2); rect('#3a2430', x - 1, y + 27, 2, 1);
    img(A.icon(c.who), x - 8 - (c.org ? 9 : 0), y + 1);
    if (c.org) text('×' + c.n, x + 11, y + 13, 11, '#2f7a68');
    var t = T.PERSONAS[c.who].tier;
    for (var i = 0; i < 3; i++) img(A.star(i < t), x - 10 + i * 7, y + 16);
  };

  function drawShop(S, app) {
    var R = S.R, i, key = JSON.stringify(S.lv);
    layer('back', key, function (q, p) { A.paintShop(q, S, X0, Y0, X1, Y1); ['wipe', 'hw', 'os'].forEach(function (b) { A.bench(p, S, b); }); A.shelves(p, S); if (T.shelfSize(S) > 12) A.rack(p); A.bin(p); });
    text('WIPE', T.BENCH_X.wipe, 98, 8, '#fff8e8'); text('HARDWARE', T.BENCH_X.hw, 98, 8, '#fff8e8'); text('OS', T.BENCH_X.os, 98, 8, '#fff8e8');
    if (R) R.donors.forEach(function (c) { person(c); });
    layer('counter', key, function (q, p) { A.counter(p, S); });
    text('DONATIONS', 70, 98, 8, '#fff3d6');
    if (R) R.donors.forEach(function (c) { if (c.st === 'wait') { V.device(c.dev, c.x, 77); meter(c.p, c.x - 11, 44, 22, 3); } });
    for (i = 0; i < 3; i++) V.device(S.counter[i], T.SPOTS[i], 77);
    ['wipe', 'hw', 'os'].forEach(function (b) {
      for (i = 0; i < T.bays(S, b); i++) {
        var j = S[b][i], x = T.bayX(S, b, i); if (!j) continue;
        var done = T.jobDone(j), yy = 69 - (done ? Math.abs(Math.sin(clock * 4 + i)) * 2 : 0);
        V.device(j.d, x, yy);
        if (!done) { box(x - 9, 49, 18, 5, '#3a2430', '#3a2430'); rect('#f7ecd2', x - 8, 50, 16, 3); rect({ wipe: '#4f9bd0', hw: '#e0902f', os: '#4cc08a' }[b], x - 8, 50, 16 * (1 - j.t / j.dur), 3);
          if (b === 'hw') { var goal = j.d.tier + 1 + (j.two ? 1 : 0); for (var n = 0; n < goal; n++) img(A.star(1), x - goal * 3 + n * 6 - .5, 41); } }
      }
    });
    for (i = 0; i < T.shelfSize(S); i++) { var q = T.shelfPos(i); V.device(S.shelf[i], q.x, q.y); }

    var movers = [];
    if (R) {
      R.clients.forEach(function (c) { if (c.st !== 'wait') movers.push({ y: c.y, d: function () { person(c); } }); });
      R.emp.forEach(function (e) { movers.push({ y: e.y, d: function () { walker(A.LOOK[A.staff(S, e.k)], A.staff(S, e.k), e, e.moving, '', e.hold); if (e.hold) V.device(e.hold, e.x, e.y - 15); } }); });
    }
    if (S.lv.cat > 1) movers.push({ y: T.CAT_TREE.y, d: function () { rect('rgba(60,30,20,.25)', T.CAT_TREE.x - 13, 149, 28, 4); img(A.catTree(), T.CAT_TREE.x - 15, T.CAT_TREE.y - 44); } });
    if (R) (R.pets || []).forEach(function (a) { if (a.y < 170) movers.push({ y: a.y + 1, d: function () { pet(a); } }); });
    movers.push({ y: 139, d: function () {
      layer('sell', 'x', function (q, p) { A.sellTable(p); });
      text('SELL ONLINE', 455.5, 138, 7, '#fff8e8');
      S.sell.forEach(function (j, i) {
        if (!j) return;
        V.device(j.d, T.SELL_X[i], 114);
        box(T.SELL_X[i] - 9, 99, 18, 5, '#3a2430', '#3a2430'); rect('#f7ecd2', T.SELL_X[i] - 8, 100, 16, 3); rect('#9474bf', T.SELL_X[i] - 8, 100, 16 * (1 - j.t / T.SELL.time), 3);
      });
    } });
    movers.push({ y: S.py + .1, d: function () { hero(S); } });
    movers.sort(function (a, b) { return a.y - b.y; }).forEach(function (m) { m.d(); });

    if (T.tableSize(S)) layer('table', key, function (q, p) { A.table(p, S); });
    var org = R && T.org(S), staged = org ? T.staged(S, org) : [];
    if (T.tableSize(S)) {
      if (org && staged.length >= org.n) { g.globalAlpha = .35 + .25 * Math.sin(clock * 6); rect('#7dff9a', T.TABLE.x - T.tableSize(S) * 11.5 - 6, 150, T.tableSize(S) * 23 + 12, 34); g.globalAlpha = 1; }
      var ghosts = org ? org.n - staged.length : 0;
      for (i = 0; i < T.tableSize(S); i++) {
        if (S.table[i]) V.device(S.table[i], T.tableX(S, i), 163);
        else if (org && ghosts-- > 0) { g.globalAlpha = .4; img(A.device({ y: T.PERSONAS[org.who].types.replace('c', '')[0], stage: 1, tier: 1 }), T.tableX(S, i) - 12, 152); g.globalAlpha = 1; }
      }
      text(org ? staged.length + '/' + org.n + ' READY' : 'BULK ORDERS', T.TABLE.x, 190.5, 8, '#fff8e8');
    }
    if (R) R.clients.forEach(function (c) { if (c.st === 'wait') { person(c); meter(c.p, c.x + 13, 168, 4, 26, 1); } });
    if (R) {
      if (S.lv.dog > 1 && !(R.pets || []).some(function (a) { return a.act === 'chew'; })) img(A.bone(), T.BONE_X, 195);
      (R.pets || []).forEach(function (a) { if (!(a.y < 170)) pet(a); });
      if (R.ball) { rect('rgba(60,30,20,.25)', R.ball.x - 3, 201, 6, 2); img(A.ball(Math.floor(R.ball.x / 7) % 2), R.ball.x - 4, 194 - R.ball.h); }
    }
    if (R) R.clients.forEach(function (c) { if (c.st === 'wait') V.bubble(c, S); });
    if (T.shelfSize(S) < 13) { text(String(S.parts), 418, 160, 14, '#fff8e8', '#3a2430'); text('PARTS', 418, 171, 8, '#fff8e8', '#3a2430'); } text('SCRAP', 451, 196, 8, '#fff8e8', '#3a2430');

    if (R && R.q.length) queue(S, R.q);
    effects(S);
    if (app.focus) focus(app.focus, S);
  }
  function person(c) {
    var L = c.L; if (!L) { L = A.visitor(c); Object.defineProperty(c, 'L', { value: L, enumerable: false }); }
    var key = c.k + (c.who || '') + c.look + (c.org || '');
    var face = c.mood || (c.p < .2 ? 'angry' : '');
    if (c.k === 'client' && c.st === 'wait') { img(A.person(key, L, 'f', 'sit', 0, face), c.x - 13, 161); return; }
    walker(L, key, c, c.st !== 'wait', face, c.got || (c.dev && c.st === 'in'));
    var d = c.got || (c.st === 'in' && c.dev); if (d) V.device(d, c.x, c.y - 15);
    if (c.st === 'out') { if (c.mood === 'happy') { rect('#e8586a', c.x - 3, c.y - 48, 2, 2); rect('#e8586a', c.x, c.y - 48, 2, 2); rect('#e8586a', c.x - 3, c.y - 47, 5, 2); rect('#e8586a', c.x - 2, c.y - 45, 3, 1); rect('#e8586a', c.x - 1, c.y - 44, 1, 1); } else text('!', c.x, c.y - 42, 12, '#e0483c', '#fff'); }
  }
  function hero(S) {
    var o = { x: S.px, y: S.py, dir: S.dir }, H = S.hands;
    if (cheer > 0) o.dir = 'f';
    if (cheer > 0 && !S.moving) o.y -= Math.abs(Math.sin(cheer * 12)) * 3;
    walker(A.LOOK.hero, 'hero', o, S.moving, cheer > 0 ? 'cheer' : '', H.length);
    if (H.length === 1) V.device(H[0], o.x, o.y - 14);
    if (H.length === 2) { V.device(H[0], o.x - 11, o.y - 14); V.device(H[1], o.x + 11, o.y - 14); }
    var busy = S.R && S.R.clients.concat(S.R.donors).filter(function (c) { return c.st === 'wait' && c.p < .35; }).length;
    if (busy >= 2 && cheer <= 0) { var y = o.y - 36 + (clock * 14 % 7); rect('#7fd0f0', o.x + 11, y, 2, 3); rect('#fff', o.x + 11, y + 1, 1, 1); }
  }

  V.focusBox = function (t, S) {
    if (t.k === 'spot') return [T.SPOTS[t.i] - 16, 48, 32, 52];
    if (t.k === 'seat') return [T.SEATS[t.i] - 18, 136, 36, 66];
    if (t.k === 'shelf') { var q = T.shelfPos(t.i); return [q.x - 13, q.y - 12, 26, 25]; }
    if (t.k === 'bin') return [430, 159, 43, 42];
    if (t.k === 'sell') return [431, 103, 48, 41];
    if (t.k === 'table') return [T.TABLE.x - T.tableSize(S) * 11.5 - 5, 150, T.tableSize(S) * 23 + 10, 48];
    return [T.BENCH_X[t.k] - 33, 56, 66, 46];
  };
  function queue(S, q) {
    var px = S.px, py = S.py - 8, n = {};
    q.forEach(function (t) {
      var a = T.stand(t), L = Math.hypot(a.x - px, a.y - 8 - py), i;
      for (i = 6; i < L; i += 7) { rect('rgba(58,36,48,.55)', px + (a.x - px) * i / L - 1.5, py + (a.y - 8 - py) * i / L - 1.5, 3, 3); rect('#fff3b0', px + (a.x - px) * i / L - 1, py + (a.y - 8 - py) * i / L - 1, 2, 2); }
      px = a.x; py = a.y - 8;
    });
    q.forEach(function (t, i) {
      var b = V.focusBox(t, S), id = t.k + (t.i === undefined ? '' : t.i), off = (n[id] = (n[id] || 0) + 1) - 1;
      var x = b[0] + b[2] / 2 + off * 13, y = t.k === 'seat' ? 188 : t.k === 'shelf' ? b[1] + 14 : t.k === 'table' || t.k === 'bin' || t.k === 'sell' ? b[1] + 26 : b[1] + b[3] - 12;
      var r = 7 + (i ? 0 : Math.sin(clock * 8) * .8);
      g.beginPath(); g.arc(x, y, r + 1.5, 0, 7); g.fillStyle = '#3a2430'; g.fill();
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = i ? '#ffe9a3' : '#ffcf3f'; g.fill();
      text(String(i + 1), x, y + 3.4, 10, '#3a2430');
    });
  }
  function focus(t, S) {
    var b = V.focusBox(t, S), q = 2 + Math.sin(clock * 6) * 1.5;
    g.strokeStyle = '#3a2430'; g.lineWidth = 4; g.strokeRect(b[0] - q, b[1] - q, b[2] + q * 2, b[3] + q * 2);
    g.strokeStyle = '#ffd95a'; g.lineWidth = 2; g.strokeRect(b[0] - q, b[1] - q, b[2] + q * 2, b[3] + q * 2);
    var x = b[0] + b[2] / 2, y = b[1] - 6 - Math.abs(Math.sin(clock * 5)) * 5;
    if (y < 46) { y = b[1] + b[3] + 18; }
    for (var i = 0; i < 7; i++) rect('#3a2430', x - 8 + i, y - 8 + i, 16 - i * 2, 3);
    for (i = 0; i < 6; i++) rect('#ffd95a', x - 6 + i, y - 7 + i, 12 - i * 2, 1.2);
  }
  function effects(S) {
    fx = fx.filter(function (f) {
      f.a += V.dt; if (f.a > f.life) return false;
      var u = f.a / f.life;
      if (f.t === 'float') { g.globalAlpha = Math.min(1, (1 - u) * 3); text(f.text, Math.max(X0 + 34, Math.min(X1 - 34, f.x)), f.y - u * 14, f.gold ? 14 : 9.5, f.gold ? '#ffe27a' : f.bad ? '#ffd9d0' : '#fff8e8', f.bad ? '#8f2f2a' : '#3a2430'); g.globalAlpha = 1; }
      else f.p.forEach(function (q) {
        var x = f.x + q[0] * u * 24, y = f.y + q[1] * u * 20 + (f.c === 'smoke' ? -u * 16 : u * u * 16), z = f.c === 'smoke' ? 3 + u * 4 : q[2] * (1 - u) + .6;
        g.globalAlpha = 1 - u; rect(f.c === 'heart' ? '#e8586a' : f.c === 'smoke' ? (q[2] > 2 ? '#5a4a50' : '#8a7a80') : f.c === 'part' ? '#aab5bd' : q[2] > 2 ? '#ffe27a' : '#fff', x - z / 2, y - z / 2, z, z); g.globalAlpha = 1;
      });
      return true;
    });
  }
  V.event = function (e) {
    if (e.t === 'float') { fx = fx.filter(function (f) { return f.t !== 'float' || Math.abs(f.x - e.x) > 40 || f.a > .3 || f.gold; }); fx.push({ t: 'float', x: e.x, y: e.y, text: e.text, bad: e.bad, gold: e.gold, a: 0, life: e.gold ? 1.4 : 1.6 }); }
    if (e.t === 'burst' || e.t === 'dead' || e.t === 'sip' || e.t === 'heart') { var p = []; for (var i = 0; i < 10; i++) p.push([Math.cos(i * .628) * (.5 + Math.random() * .6), Math.sin(i * .628) * (.5 + Math.random() * .6), 1 + Math.random() * 3]); fx.push({ t: 'burst', x: e.x, y: e.y, c: e.t === 'dead' ? 'smoke' : e.t === 'heart' ? 'heart' : e.c || 'spark', p: p, a: 0, life: e.t === 'dead' ? 1.3 : .6 }); }
    if (e.t === 'cheer') cheer = .55;
    if (e.t === 'grant') cheer = 1.2;
  };

  /* ---------- title scene ---------- */
  function tree(p, x, base, h, c, hi, tr) {
    p(tr, x - 2, base - h * .3, 5, h * .3); var n = 5;
    for (var i = 0; i < n; i++) { var w = (i + 1) / n * h * .42 + 3, y = base - h + i * h * .17; for (var j = 0; j < 4; j++) p(c, x - w * (j + 1) / 8 - 1, y + j * h * .055, w * (j + 1) / 4 + 2, h * .06 + 1); p(hi, x - w * .5, y + h * .16, w * .35, 2); }
  }
  function paintHouse(q, p) {
    var i;
    p('rgba(40,60,30,.3)', 206, 184, 216, 7);
    p('#8e4b3a', 212, 100, 204, 86);
    for (var y = 0; y < 12; y++) for (var x = -(y & 1) * 8; x < 200; x += 16) { var a = Math.max(214, 214 + x), b = Math.min(414, 214 + x + 15); p(['#b8674c', '#b05f46', '#c07255', '#a95841'][(x * 3 + y * 5 & 63) % 4], a, 102 + y * 7, b - a, 6); }
    p('#8e4b3a', 212, 100, 2, 86); p('#8e4b3a', 414, 100, 2, 86);
    for (i = 0; i < 9; i++) { p(i % 2 ? '#35594a' : '#3f6b57', 200 + i * 5, 96 - i * 5, 228 - i * 10, 6); p('#2b4a3d', 200 + i * 5, 101 - i * 5, 228 - i * 10, 1); }
    p('#8e4b3a', 366, 42, 16, 26); p('#6b372c', 364, 40, 20, 4);
    // sign
    p('#5a3520', 238, 78, 152, 25); p('#94603c', 240, 80, 148, 21); p('#a8754a', 240, 80, 148, 2);
    // windows and door
    [[226, 116], [352, 116]].forEach(function (w) { p('#5a3520', w[0], w[1], 48, 40); p('#ffe08a', w[0] + 3, w[1] + 3, 42, 34); p('#fff3b8', w[0] + 3, w[1] + 3, 42, 9); p('#5a3520', w[0] + 23, w[1], 3, 40); p('#5a3520', w[0], w[1] + 25, 48, 3); p('#94603c', w[0] - 3, w[1] + 40, 54, 7); for (var i = 0; i < 9; i++) { p(i % 2 ? '#5aa35e' : '#3f7f4c', w[0] - 2 + i * 6, w[1] + 34 + i % 3, 6, 7); if (i % 3 === 1) p('#f2a0a0', w[0] + i * 6, w[1] + 35, 3, 3); } });
    q.drawImage(A.device({ y: 'l', stage: 2, tier: 1 }), 228, 121); q.drawImage(A.device({ y: 'd', stage: 2, tier: 1 }), 376, 121);
    p('#5a3520', 290, 112, 46, 74); p('#3f7f5c', 294, 116, 38, 70); p('#ffe08a', 299, 121, 28, 26); p('#fff3b8', 299, 121, 28, 7); p('#5a3520', 312, 121, 2, 26); p('#336a4c', 299, 153, 28, 27); p('#ffd95a', 325, 150, 4, 4);
    for (i = 0; i < 24; i++) { p(['#3f7f4c', '#5aa35e', '#2f6340'][i % 3], 212 + i * 8.6, 100 + Math.sin(i) * 2, 8, 5); if (i % 3 === 0) p('#ffe27a', 215 + i * 8.6, 106, 2, 3); }
  }
  function paintTitle(q, p) {
    var sky = q.createLinearGradient(0, Y0, 0, 150); sky.addColorStop(0, '#f6c98a'); sky.addColorStop(.6, '#fbe3b0'); sky.addColorStop(1, '#fdf0cc'); q.fillStyle = sky; q.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    q.fillStyle = '#fff6d8'; q.beginPath(); q.arc(318, 52, 24, 0, 7); q.fill();
    var i, r = function (n) { return ((Math.sin(n * 127.1) * 43758.5) % 1 + 1) % 1; };
    for (i = X0 - 10; i < X1 + 20; i += 15) tree(p, i + r(i) * 8, 142, 70 + r(i + 3) * 34, '#c9c993', '#d8d6a4', '#b7b07c');
    for (i = X0 - 10; i < X1 + 20; i += 23) tree(p, i + r(i + 9) * 10, 154, 84 + r(i + 5) * 44, '#8bb07e', '#a3c290', '#8a7a58');
    p('#7da765', X0, 138, X1 - X0, Y1 - 138); p('#8fb870', X0, 138, X1 - X0, 3);
    for (i = X0 - 6; i < X1 + 20; i += 34) if (i < 176 || i > 432) tree(p, i + r(i + 2) * 12, 164 + r(i) * 6, 100 + r(i + 7) * 50, '#4f8a5c', '#6ba36c', '#6b4428');
    paintHouse(q, p);
    // path and foreground
    for (i = 0; i < 9; i++) p(i % 2 ? '#dcb888' : '#e6c598', 296 - i * 7, 186 + i * 5, 34 + i * 10, 5);
    q.save(); A.plant(p, 282, 189, 1); A.plant(p, 346, 189, 1); q.restore();
    for (i = X0; i < X1; i += 13) { var gy = 196 + r(i) * (Y1 - 200); p('#5f8f4e', i, gy, 1, 4); p('#5f8f4e', i + 2, gy - 1, 1, 5); if (r(i + 1) > .6) p(r(i) > .5 ? '#fff' : '#f7c948', i + 5, gy, 2, 2); }
  }
  function drawTitle() {
    layer('title', 'x', paintTitle);
    text('Through the Trees', 314, 95.5, 14, '#fff3d6', '#5a3520');
    rect('rgba(40,60,30,.3)', 362, 197, 18, 3);
    var o = { x: 371, y: 199 - (Math.sin(clock * 2) > .97 ? 1 : 0), dir: 'f' };
    img(A.person('hero', A.LOOK.hero, 'f', clock % 7 > 5.6 ? 'cheer' : 'stand', 0, 'happy'), o.x - 13, o.y - 38);
    for (var i = 0; i < 9; i++) { var u = (clock * .05 + i * .137) % 1; rect(i % 2 ? '#f0b23e' : '#8fca7c', X0 + ((i * 73 + clock * 9) % (X1 - X0)), Y0 + u * (Y1 - Y0), 2, 2); }
  }

  /* ---------- the ending: two shops, everyone outside, confetti ---------- */
  var paper = [], COL = ['#ffcf3f', '#e8586a', '#4f9bd0', '#5cb85a', '#9474bf', '#f0902f', '#fff'];
  V.party = function () { paper = []; for (var i = 0; i < 170; i++) paper.push([Math.random(), -Math.random() * 1.3, .1 + Math.random() * .12, Math.random() * 7, COL[i % 7]]); };
  function drawFinale(S) {
    layer('finale', 'x', function (q, p) { paintTitle(q, p); q.save(); q.translate(-204, 0); paintHouse(q, p); q.restore(); });
    text('Through the Trees', 314, 95.5, 14, '#fff3d6', '#5a3520'); text('The Second Branch', 110, 95.5, 14, '#fff3d6', '#5a3520');
    var hop = function (n) { return Math.abs(Math.sin(clock * 5 + n)) * 5; }, stand = function (key, x, n) { rect('rgba(40,60,30,.3)', x - 8, 199, 16, 3); if (key !== 'hero') key = A.staff(S, key); img(A.person(key, A.LOOK[key], 'f', 'cheer', 0, 'happy'), x - 13, 162 - hop(n)); };
    if (S.lv.clerk) stand('clerk', 128, 1); if (S.lv.wipeT) stand('wipeT', 162, 2); if (S.lv.osT) stand('osT', 286, 3); if (S.lv.hwT) stand('hwT', 320, 4);
    if (S.lv.cat) img(A.pet('cat', 0, Math.floor(clock * 2) % 2), 184, 185); if (S.lv.dog) img(A.pet('dog', 0, Math.floor(clock * 5) % 2), 242, 185, true);
    stand('hero', 224, 0);
    paper.forEach(function (c) {
      c[1] += c[2] * V.dt; if (c[1] > 1.05) c[1] = -.05;
      var x = X0 + (c[0] + Math.sin(clock + c[3]) * .015) * (X1 - X0), y = Y0 + c[1] * (Y1 - Y0), w = 1 + Math.abs(Math.sin(clock * 4 + c[3])) * 3;
      rect(c[4], x - w / 2, y, w, 3.4);
    });
  }

  function pet(a) {
    var hop = a.hop > 0 ? Math.sin((.3 - a.hop) / .3 * Math.PI) * 7 : 0, y = a.y || 203, slow = Math.floor(clock * 1.2) % 2;
    if (a.act === 'tree') return img(A.petRest('cat', slow), a.x - 16, y - T.CAT_TREE.top - 16 - hop);
    rect('rgba(60,30,20,.25)', a.x - 8, y - 2, 16, 2);
    if (a.act === 'chew') { img(A.petRest('dog', Math.floor(clock * 5) % 2), a.x - 13, y - 15); return img(A.bone(), a.x + 5, y - 7); }
    img(A.pet(a.k, a.moving, Math.floor(clock * (a.moving ? 8 : 1.5)) % 2), a.x - 12, y - 17 - hop, a.dir === 'l');
  }
  V.draw = function (app, dt) {
    clock += dt; V.dt = dt; cheer = Math.max(0, cheer - dt);
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    g.setTransform(k, 0, 0, k, V.ox / V.s * k, V.oy / V.s * k); g.imageSmoothingEnabled = false;
    if (app.screen === 'title') drawTitle(); else if (app.screen === 'finale') drawFinale(app.S); else drawShop(app.S, app);
  };

  /* ---------- what did that tap land on? ---------- */
  V.hit = function (S, w) {
    var x = w.x, y = w.y, i, near = function (list, d) { var b = -1, m = d; list.forEach(function (c, i) { if (Math.abs(x - c) < m) { m = Math.abs(x - c); b = i; } }); return b; };
    if (x > 361 && y < 106) {
      var c = Math.max(0, Math.min(3, Math.floor((x - 369) / 26))), rows = Math.ceil(Math.min(12, T.shelfSize(S)) / 4), r = Math.max(0, Math.min(rows - 1, Math.floor((93 - y) / 26)));
      i = r * 4 + c; if (i >= T.shelfSize(S)) i -= 4;
      return { k: 'shelf', i: i };
    }
    if (y > 30 && y < 107) {
      if (x > 45 && x < 156) { i = near(T.SPOTS.slice(0, T.spots(S)), 40); return i < 0 ? null : { k: 'spot', i: i }; }
      if (x >= 158 && x <= 360) return x >= 226 && x < 292 ? { k: 'hw', b: T.bays(S, 'hw') > 1 && x > T.BENCH_X.hw ? 1 : 0 } : { k: x < 226 ? 'wipe' : 'os' };
    }
    if (x > 429 && y >= 106 && y < 151) return { k: 'sell' };
    if (y > 134) {
      if (T.shelfSize(S) > 12 && x > 351 && x < 429 && y > 146) return { k: 'shelf', i: 12 + (y < 174 ? 3 : 0) + Math.max(0, Math.min(2, Math.floor((x - 352.5) / 25))) };
      if (x > (T.shelfSize(S) > 12 ? 429 : 396)) return { k: 'bin' };
      if (x < 218) { i = near(T.SEATS, 22); return i < 0 || !S.R.clients.some(function (c) { return c.st === 'wait' && c.seat === i; }) ? null : { k: 'seat', i: i }; }
      if (T.tableSize(S) && Math.abs(x - T.TABLE.x) < T.tableSize(S) * 11.5 + 10 && y > 143) return { k: 'table' };
    }
    return null;
  };
})();
