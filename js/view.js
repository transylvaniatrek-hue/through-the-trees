/* Draws the shop and everything moving in it. */
(function () {
  var cv, g, V = T.view = { s: 1, ox: 0, oy: 0, W: 0, H: 0, rot: false }, k = 1, X0, Y0, X1, Y1, clock = 0, S0;
  V.scene = 0; // 1 for the title and the finale, which are drawn for a narrower picture than the shop
  var fx = [], cheer = 0, layers = {}, A = T.art;
  var FONT = 'Nunito, sans-serif', INK = '#5f3f41', PAPER = '#fdf6ea', SHADE = 'rgba(120,70,40,.24)';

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
    var fit = function (L) { return Math.min(V.W / L.w, (V.H - hud) / (L.h + L.top)); }, by = T.layout(fit(T.LAYOUTS[1]) > fit(T.LAYOUTS[0]) ? 1 : 0), now = T.app && T.app.S;
    if (by && now) { // the screen changed shape mid-shift: whoever is over there moves along
      if (now.px > 455) now.px += by;
      if (now.R) (now.R.spa || []).concat(now.R.emp || [], now.R.pets || []).forEach(function (c) { if (c.x > 455) c.x += by; (c.path || []).forEach(function (q) { if (q[0] >= 455) q[0] += by; }); if (c.to > 455) c.to += by; });
    }
    var w0 = V.scene ? 480 : T.W, h0 = V.scene ? 204 : T.H, top = V.scene ? 0 : T.TOP;
    V.s = Math.min(V.W / w0, (V.H - hud) / (h0 + top));
    V.ox = (V.W - w0 * V.s) / 2;
    V.oy = hud + top * V.s + (V.H - hud - (h0 + top) * V.s) * .6;
    k = Math.max(2, Math.min(6, Math.ceil(V.s * Math.min(3, window.devicePixelRatio || 1) - .45))); // whole, so every dot is the same size
    X0 = Math.floor(-V.ox / V.s) - 1; Y0 = Math.floor(-V.oy / V.s) - 1; X1 = Math.ceil((V.W - V.ox) / V.s) + 1; Y1 = Math.ceil((V.H - V.oy) / V.s) + 1;
    // the pets' things sit against the wall, past the door when the screen is wide enough
    T.CAT_TREE.x = Math.max(-24, Math.min(12, X0 + 19)); T.BONE.x = Math.max(-22, Math.min(12, X0 + 19)); T.BONE.y = T.BONE.x < -10 ? 187 : 201; T.CAT_TREE.y = 151;
    if (T.EX) { T.CAT_TREE.x = 490; T.CAT_TREE.y = 164; } // no room by the door, so it stands by the Tech Spa
    if (by && now && now.R) (now.R.pets || []).forEach(function (a) {
      if (a.act === 'tree') { a.x = T.CAT_TREE.x; a.y = T.CAT_TREE.y; } else if (a.go === 'tree') { a.go = null; a.path = []; }
      if (a.act === 'perch' && Math.abs(a.x - 409) < 3) a.y = 93 - T.RISE - Math.ceil(T.shelfSize(now) / T.COLS) * 26;
    });
    cv.width = Math.round(V.W / V.s * k); cv.height = Math.round(V.H / V.s * k);
    layers = {}; if (T.ui) T.ui.fit();
  };
  V.world = function (e) { // pointer event to world position
    var x = e.clientX, y = e.clientY;
    if (V.rot) { var t = x; x = y; y = window.innerWidth - t; }
    return { x: (x - V.ox) / V.s, y: (y - V.oy) / V.s, sx: x, sy: y };
  };
  V.screen = function (x, y) { return { x: x * V.s + V.ox, y: y * V.s + V.oy }; };

  function layer(name, key, paint) { // big painted pictures are kept until something about them changes
    var L = layers[name];
    if (!L || L.key !== key) { var q = new T.kit.Kit(X1 - X0, Y1 - Y0 + T.D, X0, Y0); paint(q); L = layers[name] = { key: key, c: q.canvas() }; }
    A.put(g, L.c, X0, Y0);
  }
  function img(c, x, y, flip) { // pixel-aligned sprite
    x = Math.round(x); y = Math.round(y);
    if (!flip) return A.put(g, c, x, y);
    g.save(); g.translate(x + c.width, y); g.scale(-1, 1); A.put(g, c, 0, 0); g.restore();
  }
  function text(s, x, y, size, col, edge, align) {
    g.font = '900 ' + size + 'px ' + FONT; g.textAlign = align || 'center';
    if (edge) { g.lineJoin = 'round'; g.lineWidth = size / 3.4; g.strokeStyle = edge; g.strokeText(s, x, y); }
    g.fillStyle = col; g.fillText(s, x, y);
  }
  function rect(c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function box(x, y, w, h, fill, edge) { rect(edge, x + 1, y, w - 2, h); rect(edge, x, y + 1, w, h - 2); rect(fill, x + 1, y + 1, w - 2, h - 2); }

  V.device = function (d, x, y) { // centred on x,y
    if (!d) return;
    img(A.device(d), x - 13, y - 12);
    if (d.known || d.stage !== 1) img(A.badge(d.known ? 'x' : d.stage), x + 3, y - 14); // wiped: the blue screen says it
    if (d.stage > 0) for (var i = 0; i < d.tier; i++) img(A.star(1), x - 13 + i * 6, y + 5);
  };
  function meter(p, x, y, w, h, vert) {
    var c = p > .5 ? '#79b57f' : p > .2 ? '#f2b957' : '#d9625a';
    if (p < .2) x += Math.sin(clock * 30) * .8;
    box(x - 1, y - 1, w + 2, h + 2, '#fbf3e4', INK);
    if (vert) rect(c, x, y + h * (1 - p), w, h * p); else rect(c, x, y, w * p, h);
  }
  function walker(L, key, o, moving, face, held) {
    var dir = o.dir || 'f', flip = dir === 'l', f = moving ? Math.floor(clock * 9) % 4 : 0;
    var pose = held ? 'hold' : moving ? 'walk' : face === 'cheer' ? 'cheer' : 'stand';
    rect(SHADE, Math.round(o.x) - 11, Math.round(o.y) - 1, 22, 3);
    img(A.person(key, L, flip ? 'r' : dir, pose, f, face === 'cheer' ? 'happy' : face || ''), o.x - 19, o.y - 45, flip);
  }

  V.bubble = function (c, S) {
    // chairs are 41 apart, so nothing here is wider than 40: every bubble stays in full view
    var x = c.x, q = T.need(c), many = !c.org && q.types.length > 1, row = q.types.split('').map(A.mini), wide = row.reduce(function (n, m) { return n + m.width + 1; }, -1);
    var w = c.org ? 40 : many ? Math.max(30, wide + 4) : 30, h = c.org ? 42 : many ? 25 : 33, y = 161 - h + (c.p < .2 ? Math.sin(clock * 25) * .7 : 0), i, t = q.tier;
    box(x - w / 2, y, w, h, PAPER, INK); rect(INK, x - 3, y + h, 6, 1); rect(PAPER, x - 2, y + h - 1, 4, 2); rect(INK, x - 1, y + h + 2, 2, 1);
    if (c.org) { // a slot for every machine in the order; each fills in as it lands on the table
      var got = T.staged(S, c).length, x0 = Math.round(x - (c.n * 7 - 1) / 2);
      img(A.device({ y: q.types[0], stage: 2, tier: 1 }), x - 20, y + 1); text('×' + c.n, x + 12, y + 16, 12, '#2f7a68');
      for (i = 0; i < 3; i++) img(A.star(i < t), x - 10 + i * 7, y + 24);
      for (i = 0; i < c.n; i++) { var on = i < got; box(x0 + i * 7, y + 33, 6, 6, on ? '#5fae70' : '#efe2cd', on ? '#3f6650' : '#b9a48e'); if (on) { rect('#fff', x0 + i * 7 + 2, y + 36, 1, 1); rect('#fff', x0 + i * 7 + 3, y + 35, 1, 1); } }
      return;
    }
    if (many) { var at = Math.round(x - wide / 2); row.forEach(function (r) { img(r, at, y + 3); at += r.width + 1; }); } // every computer that works
    else img(A.device({ y: q.types, stage: 2, tier: 1 }), x - 13, y + 1);
    for (i = 0; i < 3; i++) img(A.star(i < t), x - 10 + i * 7, y + h - 9);
    if (T.wanted(S, c)) img(A.ribbon(), x - w / 2 - 5, y - 5);
  };

  function brought(c) { // what they set on the desk, and how far along they are
    var a = A.brought(T.spaFor(c).item), now = S0.R.help === c.id || S0.R.emp.some(function (e) { return e.with === c.id && !e.moving; });
    img(a, c.x - a.width / 2, a.width > 20 ? 75 : 80);
    box(c.x - 13, 41, 26, 6, INK, INK); rect('#fbf3e4', c.x - 12, 42, 24, 4); rect(now ? '#2fc9b8' : '#8fcfc4', c.x - 12, 42, Math.round(24 * c.h), 4);
    if (now) rect('#fff', c.x - 12 + Math.floor(24 * c.h * (clock * 1.3 % 1)), 42, 1, 4);
  }
  function up(d, fn) { if (!d) return fn(); g.translate(0, -d); fn(); g.translate(0, d); } // draw something nearer the back wall
  function drawShop(S, app) {
    S0 = S;
    var R = S.R, i, open = T.hwOpen(S), key = JSON.stringify(S.lv) + open;
    layer('back', key, function (q) { A.paintShop(q, S, X0, Y0, X1, Y1); ['wipe', 'hw', 'os'].forEach(function (b) { A.bench(q, S, b); }); A.shelves(q, S); if (T.shelfSize(S) > 12) A.rack(q); A.bin(q); });
    text('WIPE', T.BENCH_X.wipe, 98.7, 9.6, PAPER); text('UPGRADE', T.BENCH_X.hw, 98.7, 9.6, open ? PAPER : '#8d8681'); text('OS', T.BENCH_X.os, 98.7, 9.6, PAPER);
    if (R) R.donors.forEach(function (c) { person(c); });
    layer('counter', key, function (q) { A.counter(q, S); });
    var guests = R && R.spa || [], behind = function (c) { return c.x > T.GATE + 2 && c.y < 104; };
    guests.forEach(function (c) { if (behind(c)) person(c); });
    layer('spa', key, function (q) { A.spaDesk(q, S); });
    guests.forEach(function (c) { if (c.st === 'wait') brought(c); });
    if (!S.lv.spa) { box(T.SPA.x - 31, 97, 62, 12, PAPER, '#8d8681'); text('COMING SOON', T.SPA.x, 105.8, 7.8, '#8d8681'); }
    text('DONATIONS', 75, 97.6, 8.6, PAPER);
    if (R) (R.pets || []).forEach(function (a) { if (a.act === 'perch' || a.leap) pet(a); }); // up on a desk, behind the machines
    if (R) R.donors.forEach(function (c) { if (c.st === 'wait') { V.device(c.dev, c.x, 80); meter(c.p, c.x - 11, 34, 22, 3); } });
    for (i = 0; i < 3; i++) V.device(S.counter[i], T.SPOTS[i], 80);
    ['wipe', 'hw', 'os'].forEach(function (b) {
      for (i = 0; i < T.bays(S, b); i++) {
        var j = S[b][i], x = T.bayX(S, b, i); if (!j) continue;
        var done = T.jobDone(j), yy = 69 - (done ? Math.abs(Math.sin(clock * 4 + i)) * 2 : 0);
        V.device(j.d, x, yy);
        if (!done) { box(x - 9, 49, 18, 5, INK, INK); rect('#fbf3e4', x - 8, 50, 16, 3); rect({ wipe: '#6fa6d4', hw: '#f0a03c', os: '#6fb07a' }[b], x - 8, 50, 16 * (1 - j.t / j.dur), 3);
          if (b === 'hw') { var goal = j.d.tier + 1 + (j.two ? 1 : 0); for (var n = 0; n < goal; n++) img(A.star(1), x - goal * 3 + n * 6 - .5, 41); } }
      }
    });
    for (i = 0; i < T.shelfSize(S); i++) { var q = T.shelfPos(i); V.device(S.shelf[i], q.x, q.y); }

    var movers = [];
    if (R) {
      R.clients.forEach(function (c) { if (c.st !== 'wait') movers.push({ y: c.y, d: function () { person(c); } }); });
      guests.forEach(function (c) { if (!behind(c)) movers.push({ y: c.y, d: function () { person(c); } }); });
      R.emp.forEach(function (e) { movers.push({ y: e.y, d: function () { var o = { x: e.x, y: e.y - (!e.moving && e.dir === 'b' && (e.wait > 0 || e.with) ? Math.abs(Math.sin(clock * 9)) * 2.4 : 0), dir: e.dir }; walker(A.LOOK[A.staff(S, e.k)], A.staff(S, e.k), o, e.moving, '', e.hold); if (e.hold) V.device(e.hold, e.x, e.y - 8); } }); });
    }
    if (R && R.ball && R.ball.y < 170) movers.push({ y: R.ball.y, d: ball });
    function ball() { var b = R.ball, y = b.y || 203; rect(SHADE, b.x - 3, y - 2, 6, 2); img(A.ball(Math.floor(b.x / 7) % 2), b.x - 5, y - 9 - b.h); }
    if (S.lv.cat > 1) movers.push({ y: T.CAT_TREE.y, d: function () { img(A.catTree(), T.CAT_TREE.x - 15, T.CAT_TREE.y - 43); } });
    if (R) (R.pets || []).forEach(function (a) { if (a.act !== 'perch' && !a.leap && a.y < 170) movers.push({ y: a.y + 1, d: function () { pet(a); } }); });
    movers.push({ y: 139, up: T.D, d: function () {
      layer('sell', 'x', function (q) { A.sellTable(q); });
      text('SELL', 429, 137.8, 9.4, PAPER);
      S.sell.forEach(function (j, i) {
        if (!j) return;
        V.device(j.d, T.SELL_X[i], 112);
        box(T.SELL_X[i] - 9, 95, 18, 5, INK, INK); rect('#fbf3e4', T.SELL_X[i] - 8, 96, 16, 3); rect('#a48cd0', T.SELL_X[i] - 8, 96, 16 * (1 - j.t / T.SELL.time), 3);
      });
    } });
    movers.push({ y: S.py + .1, d: function () { hero(S); } });
    movers.sort(function (a, b) { return a.y - b.y; }).forEach(function (m) { up(m.up || T.lift(m.y), m.d); });

    up(T.D, function () {
    if (T.tableSize(S)) layer('table', key, function (q) { A.table(q, S); });
    var org = R && T.org(S), staged = org ? T.staged(S, org) : [];
    if (T.tableSize(S)) {
      if (org && staged.length >= org.n) { g.globalAlpha = .35 + .25 * Math.sin(clock * 6); rect('#b6f0a8', T.TABLE.x - T.tableSize(S) * 11.5 - 6, 150, T.tableSize(S) * 23 + 12, 34); g.globalAlpha = 1; }
      var ghosts = org ? org.n - staged.length : 0;
      for (i = 0; i < T.tableSize(S); i++) {
        if (S.table[i]) V.device(S.table[i], T.tableX(S, i), 163);
        else if (org && ghosts-- > 0) { g.globalAlpha = .42 + .2 * Math.sin(clock * 4); img(A.device({ y: org.story ? T.need(org).types[0] : T.need(org).types.replace('c', '')[0], stage: 1, tier: 1 }), T.tableX(S, i) - 13, 151); g.globalAlpha = 1; }
      }
      text(org ? staged.length + '/' + org.n + ' READY' : 'BULK ORDERS', T.TABLE.x, 192, 9, PAPER);
    }
    if (R) R.clients.forEach(function (c) { if (c.st === 'wait') { person(c); meter(c.p, c.x + 15, 168, 4, 26, 1); } });
    if (R) {
      if (S.lv.dog > 1 && !(R.pets || []).some(function (a) { return a.act === 'chew'; })) img(A.bone(), T.BONE.x - 6, T.BONE.y - 8);
      (R.pets || []).forEach(function (a) { if (!(a.y < 170) && !a.leap) pet(a); });
      if (R.ball && !(R.ball.y < 170)) ball();
    }
    if (R) R.clients.slice().sort(function (a, b) { return a.org - b.org; }).forEach(function (c) { if (c.st === 'wait') V.bubble(c, S); });
    if (T.shelfSize(S) < 13) { text(String(S.parts), 418, 160, 14, PAPER, INK); text('PARTS', 416, 171, 8.6, PAPER, INK); } text('SCRAP', 452, 193.6, 8.8, PAPER);

    });
    if (R && R.q.length) queue(S, R.q);
    effects(S);
    if (app.focus) focus(app.focus, S);
  }
  function person(c) {
    var L = c.L; if (!L) { L = A.visitor(c); Object.defineProperty(c, 'L', { value: L, enumerable: false }); }
    var key = A.who(c);
    var face = c.mood || (c.p < .2 ? 'angry' : '');
    if (c.k === 'client' && c.st === 'wait') { img(A.person(key, L, 'f', 'sit', 0, face), c.x - 19, 157); return; }
    walker(L, key, c, c.st !== 'wait', face, c.got || (c.dev && c.st === 'in'));
    var d = c.got || (c.st === 'in' && c.dev); if (d) V.device(d, c.x, c.y - 8);
    if (c.st === 'out') { if (c.mood === 'happy') { rect('#e0707a', c.x - 3, c.y - 52, 2, 2); rect('#e0707a', c.x, c.y - 52, 2, 2); rect('#e0707a', c.x - 3, c.y - 51, 5, 2); rect('#e0707a', c.x - 2, c.y - 49, 3, 1); rect('#e0707a', c.x - 1, c.y - 48, 1, 1); } else text('!', c.x, c.y - 46, 12, '#d9625a', '#fff'); }
  }
  function hero(S) {
    var o = { x: S.px, y: S.py, dir: S.dir }, H = S.hands;
    if (S.R && S.R.help && !S.moving) o.y -= Math.abs(Math.sin(clock * 6)) * 1.6;
    if (cheer > 0) o.dir = 'f';
    if (cheer > 0 && !S.moving) o.y -= Math.abs(Math.sin(cheer * 12)) * 3;
    walker(A.LOOK.hero, 'hero', o, S.moving, cheer > 0 ? 'cheer' : '', H.length);
    if (H.length === 1) V.device(H[0], o.x, o.y - 8);
    if (H.length === 2) { V.device(H[0], o.x - 12, o.y - 8); V.device(H[1], o.x + 12, o.y - 8); }
    var busy = S.R && S.R.clients.concat(S.R.donors).filter(function (c) { return c.st === 'wait' && c.p < .35; }).length;
    if (busy >= 2 && cheer <= 0) { var y = o.y - 38 + (clock * 14 % 7); rect('#7fd0f0', o.x + 14, y, 2, 3); rect('#fff', o.x + 14, y + 1, 1, 1); }
  }

  V.focusBox = function (t, S) { var b = spotBox(t, S); if (t.k === 'seat' || t.k === 'bin' || t.k === 'sell' || t.k === 'table') b[1] -= T.D; return b; };
  function spotBox(t, S) {
    if (t.k === 'spot') return [T.SPOTS[t.i] - 16, 48, 32, 52];
    if (t.k === 'seat') return [T.SEATS[t.i] - 18, 136, 36, 66];
    if (t.k === 'shelf') { var q = T.shelfPos(t.i); return [q.x - 13, q.y - 12, 26, 25]; }
    if (t.k === 'spa' && t.dx === undefined) return [T.SPA.x - 42, 72, 84, 48];
    if (t.k === 'spa') return [T.SPA.x + (t.dx || 0) - 14, 40, 34, 76];
    if (t.k === 'bin') return [430, 159, 43, 42];
    if (t.k === 'sell') return [404, 101, 50, 43];
    if (t.k === 'table') return [T.TABLE.x - T.tableSize(S) * 11.5 - 5, 150, T.tableSize(S) * 23 + 10, 48];
    return [T.BENCH_X[t.k] - 33, 56, 66, 46];
  }
  function queue(S, q) {
    var px = S.px, py = S.py - T.lift(S.py) - 8, n = {};
    q.forEach(function (t) {
      var a = T.stand(t); a.y -= T.lift(a.y); var L = Math.hypot(a.x - px, a.y - 8 - py), i;
      for (i = 6; i < L; i += 7) { rect('rgba(58,36,48,.55)', px + (a.x - px) * i / L - 1.5, py + (a.y - 8 - py) * i / L - 1.5, 3, 3); rect('#fff3b0', px + (a.x - px) * i / L - 1, py + (a.y - 8 - py) * i / L - 1, 2, 2); }
      px = a.x; py = a.y - 8;
    });
    q.forEach(function (t, i) {
      var b = V.focusBox(t, S), id = t.k + (t.i === undefined ? '' : t.i) + (t.s === undefined ? '' : t.s), off = (n[id] = (n[id] || 0) + 1) - 1;
      var x = (t.s === undefined ? b[0] + b[2] / 2 : T.tableX(S, t.s)) + off * 13, y = t.k === 'seat' ? 188 - T.D : t.k === 'shelf' ? b[1] + 14 : t.k === 'table' || t.k === 'bin' || t.k === 'sell' ? b[1] + 26 : b[1] + b[3] - 12;
      var r = 7 + (i ? 0 : Math.sin(clock * 8) * .8);
      g.beginPath(); g.arc(x, y, r + 1.5, 0, 7); g.fillStyle = INK; g.fill();
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = i ? '#fdf0c4' : '#f7d05a'; g.fill();
      text(String(i + 1), x, y + 3.4, 10, INK);
    });
  }
  function focus(t, S) {
    var b = V.focusBox(t, S), q = 2 + Math.sin(clock * 6) * 1.5;
    g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(b[0] - q, b[1] - q, b[2] + q * 2, b[3] + q * 2);
    g.strokeStyle = '#ffd95a'; g.lineWidth = 2; g.strokeRect(b[0] - q, b[1] - q, b[2] + q * 2, b[3] + q * 2);
    var x = b[0] + b[2] / 2, y = b[1] - 6 - Math.abs(Math.sin(clock * 5)) * 5;
    if (y < 46) { y = b[1] + b[3] + 18; }
    for (var i = 0; i < 7; i++) rect(INK, x - 8 + i, y - 8 + i, 16 - i * 2, 3);
    for (i = 0; i < 6; i++) rect('#ffd95a', x - 6 + i, y - 7 + i, 12 - i * 2, 1.2);
  }
  function effects(S) {
    fx = fx.filter(function (f) {
      f.a += V.dt; if (f.a > f.life) return false;
      var u = f.a / f.life;
      if (f.t === 'float') { g.globalAlpha = Math.min(1, (1 - u) * 3); text(f.text, Math.max(X0 + (f.w = Math.max(34, f.text.length * (f.gold ? 4.2 : 2.9))), Math.min(X1 - f.w, f.x)), f.y - u * 14, f.gold ? 15 : 11, f.gold ? '#ffe9a0' : f.bad ? '#ffe0d8' : PAPER, f.bad ? '#a4484a' : INK); g.globalAlpha = 1; }
      else f.p.forEach(function (q) {
        var x = f.x + q[0] * u * 24, y = f.y + q[1] * u * 20 + (f.c === 'smoke' ? -u * 16 : u * u * 16), z = f.c === 'smoke' ? 3 + u * 4 : q[2] * (1 - u) + .6;
        g.globalAlpha = 1 - u; rect(f.c === 'heart' ? '#e0707a' : f.c === 'smoke' ? (q[2] > 2 ? '#5a4a50' : '#8a7a80') : f.c === 'part' ? '#aab5bd' : q[2] > 2 ? '#ffe27a' : '#fff', x - z / 2, y - z / 2, z, z); g.globalAlpha = 1;
      });
      return true;
    });
  }
  V.event = function (e) {
    if (e.y && T.D) { var q = {}; for (var z in e) q[z] = e[z]; q.y -= T.lift(q.y); e = q; }
    if (e.t === 'float') { fx = fx.filter(function (f) { return f.t !== 'float' || Math.abs(f.x - e.x) > 40 || f.a > .3 || f.gold; }); fx.push({ t: 'float', x: e.x, y: e.y, text: e.text, bad: e.bad, gold: e.gold, a: 0, life: e.gold ? 1.4 : 1.6 }); }
    if (e.t === 'burst' || e.t === 'dead' || e.t === 'sip' || e.t === 'heart') { var p = []; for (var i = 0; i < 10; i++) p.push([Math.cos(i * .628) * (.5 + Math.random() * .6), Math.sin(i * .628) * (.5 + Math.random() * .6), 1 + Math.random() * 3]); fx.push({ t: 'burst', x: e.x, y: e.y, c: e.t === 'dead' ? 'smoke' : e.t === 'heart' ? 'heart' : e.c || 'spark', p: p, a: 0, life: e.t === 'dead' ? 1.3 : .6 }); }
    if (e.t === 'cheer') cheer = .55;
    if (e.t === 'grant') cheer = 1.2;
  };

  /* ---------- title scene ---------- */
  function drawTitle() {
    layer('title', 'x', function (q) { A.paintTitle(q, X0, Y0, X1, Y1); });
    text('Through the Trees', 314, 93.5, 14, '#a4574f');
    rect(SHADE, 360, 198, 22, 3);
    var o = { x: 371, y: 199 - (Math.sin(clock * 2) > .97 ? 1 : 0), dir: 'f' };
    img(A.person('hero', A.LOOK.hero, 'f', clock % 7 > 5.6 ? 'cheer' : 'stand', 0, 'happy'), o.x - 19, o.y - 45);
    for (var i = 0; i < 9; i++) { var u = (clock * .05 + i * .137) % 1; rect(i % 2 ? '#f7c9d0' : '#f3b6c0', X0 + ((i * 73 + clock * 9) % (X1 - X0)), Y0 + u * (Y1 - Y0), 2, 2); }
  }

  /* ---------- the ending: two shops, everyone outside, confetti ---------- */
  var paper = [], COL = ['#f7d05a', '#e07f78', '#8cb6d9', '#8fc08a', '#b8a4d8', '#f0ac4a', '#fff'];
  V.party = function () { paper = []; for (var i = 0; i < 170; i++) paper.push([Math.random(), -Math.random() * 1.3, .1 + Math.random() * .12, Math.random() * 7, COL[i % 7]]); };
  function drawFinale(S) {
    layer('finale', 'x', function (q) { A.paintTitle(q, X0, Y0, X1, Y1); A.paintHouse(q, -204); });
    text('Through the Trees', 314, 93.5, 14, '#a4574f'); text('The Second Branch', 110, 93.5, 14, '#a4574f');
    var hop = function (n) { return Math.abs(Math.sin(clock * 5 + n)) * 5; }, stand = function (key, x, n) { rect(SHADE, x - 11, 199, 22, 3); if (key !== 'hero') key = A.staff(S, key); img(A.person(key, A.LOOK[key], 'f', 'cheer', 0, 'happy'), x - 19, 155 - hop(n)); };
    if (S.lv.clerk) stand('clerk', 128, 1); if (S.lv.wipeT) stand('wipeT', 162, 2); if (S.lv.osT) stand('osT', 286, 3); if (S.lv.hwT) stand('hwT', 320, 4); if (S.lv.spaT) stand('spaT', 94, 5);
    if (S.lv.cat) img(A.pet('cat', 0, Math.floor(clock * 2) % 2), 180, 177); if (S.lv.dog) img(A.pet('dog', 0, Math.floor(clock * 5) % 2), 238, 177, true);
    stand('hero', 224, 0);
    paper.forEach(function (c) {
      c[1] += c[2] * V.dt; if (c[1] > 1.05) c[1] = -.05;
      var x = X0 + (c[0] + Math.sin(clock + c[3]) * .015) * (X1 - X0), y = Y0 + c[1] * (Y1 - Y0), w = 1 + Math.abs(Math.sin(clock * 4 + c[3])) * 3;
      rect(c[4], x - w / 2, y, w, 3.4);
    });
  }

  function pet(a) {
    var hop = a.hop > 0 ? Math.sin((.3 - a.hop) / .3 * Math.PI) * 7 : 0, y = a.y || 203, slow = Math.floor(clock * 1.2) % 2;
    if (a.act === 'tree') return img(A.petRest('cat', slow), a.x - 16, y - T.CAT_TREE.top - 19 - hop);
    if (a.leap) return img(A.pet(a.k, 1, 0), a.x - 15, y - 25 - (a.air || 0), a.dir === 'l');
    if (a.act === 'perch') { rect(SHADE, a.x - 9, y - 1, 18, 1); return img(a.wait > 6 ? A.petRest('cat', slow) : A.pet('cat', 0, slow), a.x - (a.wait > 6 ? 14 : 15), y - (a.wait > 6 ? 17 : 25), a.dir === 'l'); }
    if (a.act === 'nap') { rect(SHADE, a.x - 12, y - 2, 24, 2); img(A.petRest('dog', slow, 1), a.x - 14, y - 18); for (var n = 0; n < 2; n++) { var u = (clock * .4 + n * .5) % 1; g.globalAlpha = 1 - u; text('z', a.x + 12 + u * 5, y - 16 - u * 10, 5 + u * 3, INK, PAPER); g.globalAlpha = 1; } return; }
    rect(SHADE, a.x - 10, y - 2, 20, 2);
    if (a.act === 'chew') { img(A.petRest('dog', Math.floor(clock * 5) % 2), a.x - 14, y - 18); return img(A.bone(), a.x + 5, y - 7); }
    img(A.pet(a.k, a.moving, Math.floor(clock * (a.moving ? 8 : 1.5)) % 2), a.x - 15, y - 26 - hop, a.dir === 'l');
  }
  V.draw = function (app, dt) {
    clock += dt; V.dt = dt; cheer = Math.max(0, cheer - dt);
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    var sc = app.screen === 'title' || app.screen === 'finale' ? 1 : 0; if (sc !== V.scene) { V.scene = sc; V.resize(); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    g.setTransform(k, 0, 0, k, V.ox / V.s * k, V.oy / V.s * k); g.imageSmoothingEnabled = false;
    if (app.screen === 'title') drawTitle(); else if (app.screen === 'finale') drawFinale(app.S); else drawShop(app.S, app);
  };

  /* ---------- what did that tap land on? ---------- */
  V.hit = function (S, w) {
    var x = w.x, y = w.y, i, near = function (list, d) { var b = -1, m = d; list.forEach(function (c, i) { if (Math.abs(x - c) < m) { m = Math.abs(x - c); b = i; } }); return b; };
    if (x > T.GATE && y < 134) { // the Tech Spa
      if (y < 26) return null;
      if (!S.lv.spa) return Math.abs(x - T.SPA.x) < 40 && y > 66 ? { k: 'spa', i: 0 } : null;
      i = near(T.SPA.at[S.lv.spa], 26); return i < 0 || !S.R || !T.spaAt(S, i) ? null : { k: 'spa', i: i };
    }
    if (x > 361 && y < 102 - T.RISE) {
      var c = Math.max(0, Math.min(T.COLS - 1, Math.floor((x - 370) / 26))), rows = Math.ceil(Math.min(12, T.shelfSize(S)) / T.COLS), r = Math.max(0, Math.min(rows - 1, Math.floor((93 - T.RISE - y) / 26)));
      i = r * T.COLS + c; if (i >= T.shelfSize(S)) i -= T.COLS;
      return { k: 'shelf', i: i };
    }
    if (y > 30 && y < 107) {
      if (x > 45 && x < 156) { i = near(T.SPOTS.slice(0, T.spots(S)), 40); return i < 0 ? null : { k: 'spot', i: i }; }
      if (x >= 158 && x <= 360) return x >= 226 && x < 292 ? { k: 'hw', b: T.bays(S, 'hw') > 1 && x > T.BENCH_X.hw ? 1 : 0 } : { k: x < 226 ? 'wipe' : 'os' };
    }
    y += T.D; // the rest is at the front of the room
    if (x > 400 && x <= 458 && y >= 102 && y < 147) return { k: 'sell' };
    if (y > 134) {
      if (T.shelfSize(S) > 12 && x > 351 && x < 429 && y > 146) return { k: 'shelf', i: 12 + (y < 174 ? 3 : 0) + Math.max(0, Math.min(2, Math.floor((x - 352.5) / 25))) };
      if (x > (T.shelfSize(S) > 12 ? 429 : 396) && x < 478 && y > 144) return { k: 'bin' };
      if (x < 218) { i = near(T.SEATS, 22); return i < 0 || !S.R.clients.some(function (c) { return c.st === 'wait' && c.seat === i; }) ? null : { k: 'seat', i: i }; }
      if (T.tableSize(S) && Math.abs(x - T.TABLE.x) < T.tableSize(S) * 11.5 + 10 && y > 143) return { k: 'table', s: Math.max(0, Math.min(T.tableSize(S) - 1, Math.round((x - T.tableX(S, 0)) / 23))) };
    }
    return null;
  };
})();
