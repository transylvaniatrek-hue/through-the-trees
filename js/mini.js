/* The Break Room: six small games. Each one is a function that returns {update, draw, down, move, up, key}
   and draws on its own W x H board; the shell below scales it, handles touch, and gives out the daily prize. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, M = T.mini = { games: {}, cur: null }, cv, g, k = 1, s = 1, ox = 0, oy = 0, top = 0, last = 0, run = 0;
  var FONT = '"Pixelify Sans", monospace', INK = '#3a2430', PAPER = '#fff6e2', RI = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
  function txt(t, x, y, z, c, al) { g.font = '600 ' + z + 'px ' + FONT; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillStyle = c || PAPER; g.fillText(t, x, y); g.textBaseline = 'alphabetic'; }
  function box(x, y, w, h, f, e, r) { r = r || 2; g.fillStyle = e || INK; g.fillRect(x + r / 2, y, w - r, h); g.fillRect(x, y + r / 2, w, h - r); g.fillStyle = f; g.fillRect(x + 1.5, y + 1.5, w - 3, h - 3); }
  function rect(c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function line(c, w, pts) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); }
  function button(x, y, w, h, icon, on) { box(x, on ? y + 2 : y, w, h, on ? '#e0a92a' : '#ffcf3f'); arrow(icon, x + w / 2, y + h / 2 + (on ? 2 : 0), Math.min(w, h) * .27); }
  function arrow(d, x, y, z) {
    g.save(); g.translate(x, y); g.fillStyle = g.strokeStyle = INK;
    if (d === 'turn') { g.lineWidth = z * .42; g.beginPath(); g.arc(0, 0, z * .85, -.4, 4.2); g.stroke(); g.rotate(-.4); g.beginPath(); g.moveTo(z * .2, 0); g.lineTo(z * 1.5, 0); g.lineTo(z * .85, -z * .9); g.fill(); }
    else { g.rotate({ r: 0, d: Math.PI / 2, l: Math.PI, u: -Math.PI / 2 }[d]); g.beginPath(); g.moveTo(z, 0); g.lineTo(-z * .7, -z); g.lineTo(-z * .7, z); g.fill(); }
    g.restore();
  }
  function inside(p, b) { return p.x >= b[0] && p.y >= b[1] && p.x < b[0] + b[2] && p.y < b[1] + b[3]; }

  /* ---------- 1. Disk Defrag: send out blocks, fill them from the line ---------- */
  var DC = ['#e8705c', '#4f9bd0', '#5cb85a', '#ffcf3f', '#a57bd0'], DIR = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] };
  function cells(p) { var a = []; for (var i = 0; i < p.n; i++) a.push([p.x + (p.v ? 0 : i), p.y + (p.v ? i : 0)]); return a; }
  function clear(p, others, C, R) { // can it slide off the disk?
    var v = DIR[p.d], c = cells(p), h = p.d === 'l' || p.d === 'u' ? c[0] : c[p.n - 1], x = h[0] + v[0], y = h[1] + v[1], used = {};
    others.forEach(function (o) { if (o !== p) cells(o).forEach(function (q) { used[q] = o; }); });
    while (x >= 0 && y >= 0 && x < C && y < R) { if (used[[x, y]]) return used[[x, y]]; x += v[0]; y += v[1]; }
    return null;
  }
  function trial(order, queue, max) { // does this order finish without a jam?
    var q = queue.slice(), slots = [];
    for (var i = 0; i < order.length; i++) {
      if (slots.length >= max) return false;
      slots.push({ c: order[i].c, n: 0 });
      for (var f; q.length && (f = slots.filter(function (z) { return z.c === q[0]; })[0]);) { q.shift(); if (++f.n === 3) slots.splice(slots.indexOf(f), 1); }
    }
    return !q.length && !slots.length;
  }
  M.games.defrag = { name: 'Disk Defrag', w: 400, h: 184, bg: '#1f3550',
    blurb: 'Clear a jammed disk, one folder at a time.',
    how: 'Tap a folder to slide it off the disk in the direction of its arrow. It parks in one of <b>4 slots</b> and collects <b>3 files of its color</b> from the front of the line. If all the slots fill up with the wrong colors, the disk jams.',
    start: function (api) {
      var C = 10, R = 7, Z = 23, GX = 163, GY = 12, ps = [], q, i, tries = 0, slots = [null, null, null, null], flow = 0, fly = [], over = 0;
      while (ps.length < 15 && tries++ < 900) {
        var v = Math.random() < .5, n = Math.random() < .3 ? 3 : 2, p = { v: v, n: n, d: v ? (Math.random() < .5 ? 'u' : 'd') : (Math.random() < .5 ? 'l' : 'r'), x: RI(0, C - (v ? 1 : n)), y: RI(0, R - (v ? n : 1)), c: RI(0, 4), sh: 0 };
        var used = {}; ps.forEach(function (o) { cells(o).forEach(function (z) { used[z] = 1; }); });
        if (!cells(p).some(function (z) { return used[z]; }) && !clear(p, ps, C, R)) ps.push(p); // placed last leaves first, so it can always be solved
      }
      var order = ps.slice().reverse(); q = [];
      order.forEach(function (p) { q.push(p.c, p.c, p.c); });
      for (i = 0; i < 260; i++) { var a = RI(0, q.length - 1), b = Math.min(q.length - 1, a + RI(1, 5)), w = q.slice(); w[a] = q[b]; w[b] = q[a]; if (trial(order, w, 3)) q = w; }
      var S = this.s = { ps: ps, slots: slots, order: order, q: q };
      function stuck() { return S.slots.every(Boolean) && !fly.length && !S.slots.some(function (z) { return z.c === S.q[0]; }); }
      return { s: S, busy: function () { return fly.length || S.slots.some(function (z) { return z && (z.n > 2 || z.c === S.q[0]); }); },
        tap: function (p) {
          if (over) return;
          var hit = clear(p, S.ps, C, R); if (hit) { p.sh = hit.sh = .35; return api.sfx('no'); }
          var i = S.slots.indexOf(null); if (i < 0) { p.sh = .35; return api.sfx('no'); }
          S.ps.splice(S.ps.indexOf(p), 1); S.slots[i] = { c: p.c, n: 0, a: 0 }; fly.push({ p: p, i: i, t: 0 }); api.sfx('pick');
        },
        down: function (m) { var x = Math.floor((m.x - GX) / Z), y = Math.floor((m.y - GY) / Z), p = S.ps.filter(function (p) { return cells(p).some(function (z) { return z[0] === x && z[1] === y; }); })[0]; if (p) this.tap(p); },
        update: function (dt) {
          S.ps.forEach(function (p) { p.sh = Math.max(0, p.sh - dt); });
          fly = fly.filter(function (f) { f.t += dt / .3; if (f.t >= 1) S.slots[f.i].a = 1; return f.t < 1; });
          if ((flow -= dt) <= 0) {
            flow = .1;
            var full = S.slots.findIndex(function (z) { return z && z.n > 2; });
            if (full >= 0) { S.slots[full] = null; api.sfx('chime'); }
            else { var z = S.slots.filter(function (z) { return z && z.a && z.c === S.q[0]; })[0]; if (z) { S.q.shift(); z.n++; api.sfx('tap'); } }
          }
          api.status(S.q.length + ' files to go');
          if (!over && !S.ps.length && !S.q.length && S.slots.every(function (z) { return !z; })) { over = 1; api.win('The disk is tidy again.'); }
          else if (!over && S.slots.every(function (z) { return z && z.a; }) && stuck()) { over = 1; api.lose('The disk jammed. Every slot was waiting for a different color.'); }
        },
        draw: function (t) {
          txt('NEXT FILES', 8, 9, 9, '#a8c9e0', 'left');
          S.q.slice(0, 21).forEach(function (c, i) { var x = 8 + (i % 7) * 20, y = 17 + Math.floor(i / 7) * 20; if (!i) box(x - 2, y - 2, 21, 21, PAPER); file(c, x, y, 17, i ? 1 : 1.05); });
          txt('PARKED', 8, 89, 9, '#a8c9e0', 'left');
          S.slots.forEach(function (z, i) {
            var x = 8 + (i % 2) * 72, y = 96 + Math.floor(i / 2) * 42; box(x, y, 67, 38, '#2c4a6c', '#14243a');
            if (z && z.a) { folder(x + 4, y + 5, 59, 28, DC[z.c]); for (var n = 0; n < 3; n++) n < z.n ? file(z.c, x + 9 + n * 18, y + 12, 14) : box(x + 9 + n * 18, y + 12, 14, 14, 'rgba(255,255,255,.35)', 'rgba(58,36,48,.4)'); }
          });
          box(GX - 6, GY - 6, C * Z + 12, R * Z + 12, '#16283f', '#0d1a2b'); g.fillStyle = '#20385a'; for (var y = 0; y < R; y++) for (var x = 0; x < C; x++) g.fillRect(GX + x * Z + 1, GY + y * Z + 1, Z - 2, Z - 2);
          S.ps.forEach(function (p) { block(p, GX + p.x * Z + (p.sh ? Math.sin(t * 60) * 1.6 : 0), GY + p.y * Z); });
          fly.forEach(function (f) { var u = f.t * f.t, x = 14 + (f.i % 2) * 72, y = 100 + Math.floor(f.i / 2) * 42; block(f.p, (GX + f.p.x * Z) * (1 - u) + x * u, (GY + f.p.y * Z) * (1 - u) + y * u); });
        } };
      function block(p, x, y) { var w = p.v ? Z : p.n * Z, h = p.v ? p.n * Z : Z; folder(x + 1, y + 1, w - 2, h - 2, DC[p.c]); mark(p.c, p.d === 'l' ? x + w - 9 : p.d === 'u' ? x + w / 2 : p.d === 'd' ? x + w / 2 : x + 9, p.d === 'u' ? y + h - 9 : p.d === 'd' ? y + 9 : y + h / 2); arrow(p.d, p.d === 'l' ? x + 11 : p.d === 'r' ? x + w - 11 : x + w / 2, p.d === 'u' ? y + 11 : p.d === 'd' ? y + h - 11 : y + h / 2, 5.5); }
      function folder(x, y, w, h, c) { box(x, y, w, h, c); rect('rgba(255,255,255,.35)', x + 2, y + 2, w - 4, 2); rect('rgba(40,20,40,.18)', x + 2, y + h - 4, w - 4, 2.5); }
      function file(c, x, y, z) { box(x, y, z, z, DC[c]); mark(c, x + z / 2, y + z / 2); }
      function mark(c, x, y) { // a shape for each color, for anyone who can't tell the colors apart
        g.fillStyle = 'rgba(58,36,48,.75)'; g.beginPath();
        if (c === 0) g.arc(x, y, 2.6, 0, 7); else if (c === 1) g.rect(x - 2.4, y - 2.4, 4.8, 4.8); else if (c === 2) { g.moveTo(x, y - 3); g.lineTo(x + 3, y + 2.4); g.lineTo(x - 3, y + 2.4); } else if (c === 3) { g.moveTo(x, y - 3.4); g.lineTo(x + 3.2, y); g.lineTo(x, y + 3.4); g.lineTo(x - 3.2, y); } else { g.rect(x - 3, y - 1, 6, 2); g.rect(x - 1, y - 3, 2, 6); }
        g.fill();
      }
    } };

  /* ---------- 2. Dust Off: compressed air against a dusty keyboard ---------- */
  M.games.dust = { name: 'Dust Off', w: 400, h: 184, bg: '#7a5a48',
    blurb: 'Blast the crumbs out of a very dusty keyboard.',
    how: '<b>Hold your finger down</b> to spray air. Dust flies away from the nozzle, so aim beside it and push it off the edge of the keyboard. The can ices up if you spray too long: let go for a moment to warm it. You have <b>45 seconds</b>.',
    start: function (api) {
      var K = [42, 18, 316, 134], P = [], hold = null, air = 1, iced = false, left = 45, over = 0, puff = 0, hiss = 0, N = 120;
      for (var i = 0; i < N; i++) P.push({ x: K[0] + 14 + Math.random() * (K[2] - 28), y: K[1] + 12 + Math.random() * (K[3] - 24), u: 0, v: 0, z: 2 + Math.random() * 3.4, c: ['#c9b79c', '#a8957c', '#e0cfae', '#8c7a66'][i % 4], cr: Math.random() < .12 });
      var S = { P: P, K: K }, rows = [[13, 1], [13, 1], [12, 1], [11, 1]];
      return { s: S, down: function (m) { hold = m; }, move: function (m) { if (hold) hold = m; }, up: function () { hold = null; },
        update: function (dt) {
          if (over) return; left -= dt;
          var on = hold && !iced; if (on) { air -= dt / 4.2; if (air <= 0) { air = 0; iced = true; api.sfx('no'); } if ((hiss -= dt) <= 0) { hiss = .09; api.hiss(); } } else { air = Math.min(1, air + dt / 2.2); if (air > .45) iced = false; }
          puff = on ? puff + dt : 0;
          for (var i = P.length - 1; i >= 0; i--) {
            var p = P[i];
            if (on) { var dx = p.x - hold.x, dy = p.y - hold.y, d = Math.hypot(dx, dy) || .1; if (d < 46) { var f = (1 - d / 46) * 900 / (.6 + p.z * .22) * dt; p.u += dx / d * f; p.v += dy / d * f; } }
            p.x += p.u * dt; p.y += p.v * dt; var e = Math.exp(-dt * 3.6); p.u *= e; p.v *= e;
            if (p.x < K[0] || p.x > K[0] + K[2] || p.y < K[1] || p.y > K[1] + K[3]) P.splice(i, 1);
          }
          api.status(Math.ceil(Math.max(0, left)) + 's · ' + Math.round((1 - P.length / N) * 100) + '% clean');
          if (P.length <= 3) { over = 1; api.win('Clean enough to eat off. Please don’t.'); } else if (left <= 0) { over = 1; api.lose('Time’s up, with ' + P.length + ' specks left.'); }
        },
        draw: function (t) {
          rect('#8a6850', 0, 0, 400, 184); for (var i = 0; i < 9; i++) rect('#7a5a48', 0, i * 22, 400, 1);
          box(K[0] - 5, K[1] - 5, K[2] + 10, K[3] + 14, '#55616e'); box(K[0], K[1], K[2], K[3], '#39434f', '#2a323c');
          var L = ['1234567890-=«', 'QWERTYUIOP[]\\', 'ASDFGHJKL;\'↵', 'ZXCVBNM,./↑'];
          L.forEach(function (r, y) { var w = (K[2] - 12) / r.length; for (var x = 0; x < r.length; x++) { box(K[0] + 6 + x * w, K[1] + 6 + y * 25, w - 2, 23, '#e8e2d4', '#20272f'); rect('#fff', K[0] + 8 + x * w, K[1] + 8 + y * 25, w - 6, 2); if ('«↵↑'.indexOf(r[x]) < 0) txt(r[x], K[0] + 5 + x * w + w / 2, K[1] + 18 + y * 25, 9, '#6b6470'); } });
          box(K[0] + 6, K[1] + 106, 46, 22, '#cfc6b4', '#20272f'); box(K[0] + 56, K[1] + 106, 180, 22, '#e8e2d4', '#20272f'); box(K[0] + 240, K[1] + 106, 68, 22, '#cfc6b4', '#20272f');
          P.forEach(function (p) { g.fillStyle = p.c; if (p.cr) { g.fillStyle = '#c98f4e'; g.fillRect(p.x - p.z * .9, p.y - p.z * .6, p.z * 1.8, p.z * 1.2); } else { g.fillRect(p.x - p.z / 2, p.y - p.z * .35, p.z, p.z * .7); g.fillRect(p.x - p.z * .3, p.y - p.z / 2, p.z * .6, p.z); } });
          if (puff) for (i = 0; i < 12; i++) { var a = i * .524 + t * 3, r = 8 + ((t * 90 + i * 11) % 34); g.globalAlpha = .5 * (1 - r / 46); rect('#fff', hold.x + Math.cos(a) * r - 1.5, hold.y + Math.sin(a) * r - 1.5, 3, 3); } g.globalAlpha = 1;
          if (hold) { box(hold.x - 2, hold.y - 24, 4, 20, '#e0483c'); box(hold.x - 9, hold.y - 60, 18, 38, iced ? '#bfe3f0' : '#4f9bd0'); txt('AIR', hold.x, hold.y - 41, 8, '#fff'); }
          txt('AIR', 21, 172, 10); box(36, 165, 120, 13, '#4a352a'); rect(iced ? '#bfe3f0' : air < .3 ? '#e0902f' : '#4f9bd0', 38, 167, 116 * air, 9); if (iced) txt('Iced up. Let go!', 164, 172, 10, '#d8f0ff', 'left');
        } };
    } };

  /* ---------- 3. Virus Buster: two-color patches, four in a row ---------- */
  var VC = [['#e8586a', '#ffb0b8'], ['#4f9bd0', '#b0dcf5'], ['#f0c02e', '#fff0a8']];
  M.games.virus = { name: 'Virus Buster', w: 400, h: 186, bg: '#2a2342',
    blurb: 'Line up patches to wipe out the viruses.',
    how: 'Steer each falling two-color patch. <b>Four or more of one color in a line</b>, across or down, disappear, and so do any viruses in it. Clear all the viruses to win. If the pile reaches the top, it’s over.',
    start: function (api) {
      var W = 8, H = 13, Z = 14, GX = 144, GY = 2, B = [], x, y, n = 0, P, next, fall = 0, st = 'play', wait = 0, over = 0, held = null, rep = 0;
      for (y = 0; y < H; y++) { B.push([]); for (x = 0; x < W; x++) B[y].push(null); }
      var S = { B: B, W: W, H: H };
      function runs() { // every cell in a line of four or more
        var out = {};
        [[1, 0], [0, 1]].forEach(function (d) { for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var c = B[y][x], l = 0; if (!c) continue; while (B[y + d[1] * l] && B[y + d[1] * l][x + d[0] * l] && B[y + d[1] * l][x + d[0] * l].c === c.c) l++; if (l > 3) for (var i = 0; i < l; i++) out[(x + d[0] * i) + ',' + (y + d[1] * i)] = 1; } });
        return Object.keys(out);
      }
      while (n < 8) { x = RI(0, W - 1); y = RI(5, H - 1); if (B[y][x]) continue; B[y][x] = { c: n % 3, v: 1 }; var near = 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var o = B[y + d[1]] && B[y + d[1]][x + d[0]]; if (o && o.c === n % 3) near = 1; }); if (near) B[y][x] = null; else n++; }
      var mk = function () { return { x: 3, y: 0, r: 0, a: RI(0, 2), b: RI(0, 2) }; }; next = mk(); spawn();
      function parts(p) { var h = p.r % 2 === 0, f = p.r > 1; return h ? [[p.x, p.y, f ? p.b : p.a], [p.x + 1, p.y, f ? p.a : p.b]] : [[p.x, p.y, f ? p.a : p.b], [p.x, p.y - 1, f ? p.b : p.a]]; }
      function ok(p) { return parts(p).every(function (c) { return c[0] >= 0 && c[0] < W && c[1] < H && (c[1] < 0 || !B[c[1]][c[0]]); }); }
      function spawn() { P = S.P = next; next = S.next = mk(); if (!ok(P)) { over = 1; P = S.P = null; api.lose('The pile reached the top with ' + left() + ' viruses left.'); } }
      function left() { var n = 0; B.forEach(function (r) { r.forEach(function (c) { if (c && c.v) n++; }); }); return n; }
      function shift(dx, dy) { if (!P || st !== 'play') return false; var q = { x: P.x + dx, y: P.y + dy, r: P.r, a: P.a, b: P.b }; if (!ok(q)) return false; P = S.P = q; return true; }
      function turn() { if (!P || st !== 'play') return; for (var i = 0; i < 3; i++) { var q = { x: P.x + [0, -1, 1][i], y: P.y, r: (P.r + 1) % 4, a: P.a, b: P.b }; if (ok(q)) { P = S.P = q; return api.sfx('tap'); } } }
      function lock() { var id = Math.random(); parts(P).forEach(function (c) { if (c[1] >= 0) B[c[1]][c[0]] = { c: c[2], id: id }; }); P = S.P = null; api.sfx('put'); st = 'check'; wait = .05; }
      function sink() { // loose halves fall alone, whole patches fall together
        var moved = false, y, x;
        for (y = H - 2; y >= 0; y--) for (x = 0; x < W; x++) {
          var c = B[y][x]; if (!c || c.v) continue;
          var side = c.id && B[y][x + 1] && B[y][x + 1].id === c.id ? 1 : c.id && B[y][x - 1] && B[y][x - 1].id === c.id ? -1 : 0;
          if (B[y + 1][x] || (side && B[y + 1][x + side])) continue;
          B[y + 1][x] = c; B[y][x] = null; if (side) { B[y + 1][x + side] = B[y][x + side]; B[y][x + side] = null; } moved = true;
        }
        return moved;
      }
      var BT = { l: [6, 60, 62, 72], r: [73, 60, 62, 72], turn: [265, 60, 62, 72], d: [332, 60, 62, 72] };
      function press(b) { if (b === 'l') shift(-1, 0) && api.sfx('tap'); else if (b === 'r') shift(1, 0) && api.sfx('tap'); else if (b === 'turn') turn(); else if (b === 'd') { if (!shift(0, 1) && P && st === 'play') lock(); fall = 0; } }
      return { s: S, press: press, parts: parts, ok: ok, state: function () { return st; },
        down: function (m) { for (var b in BT) if (inside(m, BT[b])) { held = { b: b, id: m.id }; rep = .24; press(b); return; } }, up: function (m) { if (held && held.id === m.id) held = null; },
        key: function (e) { var b = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'turn', ' ': 'turn', ArrowDown: 'd' }[e]; if (b) press(b); return b; },
        update: function (dt) {
          if (over) return; api.status(left() + ' viruses left');
          if (held && held.b !== 'turn' && (rep -= dt) <= 0) { rep = held.b === 'd' ? .045 : .09; press(held.b); }
          if (st === 'play') { if ((fall += dt) > .72) { fall = 0; if (!shift(0, 1)) lock(); } return; }
          if ((wait -= dt) > 0) return;
          if (st === 'check') { var r = runs(); if (r.length) { r.forEach(function (q) { q = q.split(','); B[q[1]][q[0]].x = 1; }); st = 'pop'; wait = .28; api.sfx('chime'); } else if (sink()) { wait = .07; } else if (!left()) { over = 1; api.win('Every virus is gone.'); } else { st = 'play'; fall = 0; spawn(); } }
          else if (st === 'pop') { for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (B[y][x] && B[y][x].x) B[y][x] = null; st = 'check'; wait = .07; }
        },
        draw: function (t) {
          box(GX - 4, GY - 2, W * Z + 8, H * Z + 4, '#171229', '#6f5fa8'); for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { if ((x + y) % 2) rect('#1f1936', GX + x * Z, GY + y * Z, Z, Z); }
          function half(x, y, c, z) { z = z || Z; box(x + .5, y + .5, z - 1, z - 1, VC[c][0], '#171229', 5); rect(VC[c][1], x + 3, y + 3, z - 8, 2.5); }
          for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var c = B[y][x]; if (!c) continue; var X = GX + x * Z, Y = GY + y * Z; if (c.x) { g.globalAlpha = .5 + .5 * Math.sin(t * 40); box(X + 1, Y + 1, Z - 2, Z - 2, '#fff', '#fff', 5); g.globalAlpha = 1; } else if (c.v) bug(X, Y, c.c, t + x); else half(X, Y, c.c); }
          if (P) parts(P).forEach(function (c) { if (c[1] >= 0) half(GX + c[0] * Z, GY + c[1] * Z, c[2]); });
          for (var b in BT) button(BT[b][0], BT[b][1], BT[b][2], BT[b][3], b, held && held.b === b);
          txt('NEXT', 330, 14, 11, '#cbbdf0'); half(312, 22, next.a, 18); half(330, 22, next.b, 18);
        } };
      function bug(x, y, c, t) { var w = Math.sin(t * 5) * .8; rect(VC[c][0], x + 1, y + 3 + w, 2, 2); rect(VC[c][0], x + 11, y + 3 - w, 2, 2); rect(VC[c][0], x + 1, y + 10 - w, 2, 2); rect(VC[c][0], x + 11, y + 10 + w, 2, 2); rect(VC[c][0], x + 3, y + 2, 8, 10); rect(VC[c][0], x + 2, y + 4, 10, 6); rect('#fff', x + 4, y + 5, 2.5, 3); rect('#fff', x + 7.6, y + 5, 2.5, 3); rect('#171229', x + 5, y + 6, 1.5, 2); rect('#171229', x + 8, y + 6, 1.5, 2); rect('#171229', x + 5, y + 9.6, 4, 1); }
    } };

  /* ---------- 4. Password Recovery: five letters, six tries ---------- */
  M.games.word = { name: 'Password Recovery', w: 400, h: 184, bg: '#23423a',
    blurb: 'Guess the forgotten five-letter password.',
    how: 'Someone forgot their password. It’s a <b>five-letter word</b>, and you get <b>six tries</b>. Green means the right letter in the right place. Yellow means the letter is in the word, but somewhere else.',
    start: function (api) {
      var S = { ans: T.ANSWERS[RI(0, T.ANSWERS.length - 1)], rows: [], cur: '', key: {} }, over = 0, shake = 0, note = '', nt = 0, flash = '';
      var KB = ['qwertyuiop', 'asdfghjkl', '>zxcvbnm<'], keys = [], X0 = 168, KW = 22.8;
      KB.forEach(function (r, y) { var x = X0 + [0, 11, 0][y]; r.split('').forEach(function (c) { var w = c === '>' || c === '<' ? KW * 1.5 : KW; keys.push({ c: c, b: [x, 50 + y * 43, w, 41] }); x += w; }); });
      function known(w) { for (var i = 0; i < T.GUESSES.length; i += 5) if (T.GUESSES.substr(i, 5) === w) return true; return false; }
      function score(w, a) { var r = [0, 0, 0, 0, 0], l = a.split(''), i; for (i = 0; i < 5; i++) if (w[i] === l[i]) { r[i] = 2; l[i] = ''; } for (i = 0; i < 5; i++) if (!r[i] && l.indexOf(w[i]) >= 0) { r[i] = 1; l[l.indexOf(w[i])] = ''; } return r; }
      function type(c) {
        if (over) return;
        if (c === '<') S.cur = S.cur.slice(0, -1);
        else if (c === '>') {
          if (S.cur.length < 5) { note = 'Five letters, please'; nt = 1.6; shake = .3; return api.sfx('no'); }
          if (!known(S.cur)) { note = 'Not in the word list'; nt = 1.6; shake = .3; return api.sfx('no'); }
          var r = score(S.cur, S.ans); S.rows.push({ w: S.cur, r: r, t: 0 }); for (var i = 0; i < 5; i++) S.key[S.cur[i]] = Math.max(r[i], S.key[S.cur[i]] === undefined ? -1 : S.key[S.cur[i]]);
          var good = S.cur === S.ans; S.cur = ''; api.sfx(good ? 'bulk' : 'put');
          if (good) { over = 1; setTimeout(function () { api.win('“' + S.ans.toUpperCase() + '” in ' + S.rows.length + (S.rows.length === 1 ? ' try.' : ' tries.')); }, 900); }
          else if (S.rows.length > 5) { over = 1; setTimeout(function () { api.lose('The password was “' + S.ans.toUpperCase() + '”.'); }, 900); }
          return;
        } else if (S.cur.length < 5) S.cur += c;
        flash = c; api.sfx('tap');
      }
      return { s: S, type: type, score: score, down: function (m) { var q = keys.filter(function (z) { return inside(m, z.b); })[0]; if (q) type(q.c); }, up: function () { flash = ''; }, keyup: function () { flash = ''; },
        key: function (e) { if (/^[a-z]$/i.test(e)) type(e.toLowerCase()); else if (e === 'Backspace') type('<'); else if (e === 'Enter') type('>'); else return false; return true; },
        update: function (dt) { shake = Math.max(0, shake - dt); nt -= dt; S.rows.forEach(function (r) { r.t += dt; }); api.status('Try ' + Math.min(6, S.rows.length + 1) + ' of 6'); },
        draw: function (t) {
          var Z = 30, C = ['#5d6b66', '#d9a52a', '#4ca85c'];
          for (var y = 0; y < 6; y++) for (var x = 0; x < 5; x++) { var r = S.rows[y], c = r ? r.w[x] : y === S.rows.length ? S.cur[x] : '', on = r && r.t > x * .12; box(4 + x * (Z + 1) + (y === S.rows.length && shake ? Math.sin(t * 60) * 2 : 0), 2 + y * Z, Z, Z - 1.5, on ? C[r.r[x]] : '#f5ecd6'); if (c) txt(c.toUpperCase(), 4 + x * (Z + 1) + Z / 2, 2 + y * Z + Z / 2 - .5, 19, on ? '#fff' : INK); }
          keys.forEach(function (q) { var v = S.key[q.c], f = v === undefined ? PAPER : C[v]; box(q.b[0] + 1, q.b[1] + (flash === q.c ? 2 : 0), q.b[2] - 2, q.b[3] - 3, q.c === '>' ? '#ffcf3f' : f); txt(q.c === '>' ? 'ENTER' : q.c === '<' ? 'DEL' : q.c.toUpperCase(), q.b[0] + q.b[2] / 2, q.b[1] + q.b[3] / 2 - 1, q.c < 'a' ? 10 : 16, v === undefined || q.c === '>' ? INK : '#fff'); });
          txt(nt > 0 ? note : 'HINT: FIVE LETTERS', X0 + KW * 5, 26, nt > 0 ? 14 : 11, nt > 0 ? '#ffcf3f' : '#a9c9b8');
        } };
    } };

  /* ---------- 5. RAM Snake ---------- */
  M.games.snake = { name: 'RAM Snake', w: 400, h: 184, bg: '#17352a',
    blurb: 'A hungry cable gobbles up sticks of memory.',
    how: '<b>Swipe anywhere</b> to steer the cable. Eat <b>12 sticks of RAM</b> to win. The edges wrap around, so only biting yourself ends the game. It gets a little faster as you grow.',
    start: function (api) {
      var W = 25, H = 11, Z = 15.6, GX = 5, GY = 6, S = { W: W, H: H, b: [[7, 5], [6, 5], [5, 5], [4, 5]], d: [1, 0], turns: [], eat: 0, food: null }, t0 = 0, over = 0, from = null;
      function food() { do { S.food = [RI(0, W - 1), RI(0, H - 1)]; } while (S.b.some(function (c) { return c[0] === S.food[0] && c[1] === S.food[1]; })); }
      food();
      function steer(x, y) { var l = S.turns[S.turns.length - 1] || S.d; if (S.turns.length < 3 && (x !== l[0] || y !== l[1]) && (x !== -l[0] || y !== -l[1])) { S.turns.push([x, y]); api.sfx('tap'); } }
      return { s: S, steer: steer, down: function (m) { from = m; }, up: function () { from = null; },
        move: function (m) { if (!from) return; var dx = m.x - from.x, dy = m.y - from.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 11) return; if (Math.abs(dx) > Math.abs(dy)) steer(dx > 0 ? 1 : -1, 0); else steer(0, dy > 0 ? 1 : -1); from = m; },
        key: function (e) { var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e]; if (d) steer(d[0], d[1]); return !!d; },
        update: function (dt) {
          if (over) return; api.status(S.eat + ' of 12');
          if ((t0 += dt) < 1 / (5.6 + S.eat * .25)) return; t0 = 0;
          if (S.turns.length) S.d = S.turns.shift();
          var h = [(S.b[0][0] + S.d[0] + W) % W, (S.b[0][1] + S.d[1] + H) % H], ate = h[0] === S.food[0] && h[1] === S.food[1];
          if (S.b.slice(0, ate ? S.b.length : -1).some(function (c) { return c[0] === h[0] && c[1] === h[1]; })) { over = 1; return api.lose('The cable tied itself in a knot after ' + S.eat + '.'); }
          S.b.unshift(h); if (ate) { S.eat++; api.sfx('chime'); if (S.eat > 11) { over = 1; api.status('12 of 12'); return api.win('All that memory, gobbled up.'); } food(); } else S.b.pop();
        },
        draw: function (t) {
          box(GX - 3, GY - 3, W * Z + 6, H * Z + 6, '#1f5a43', '#0d231b'); g.fillStyle = '#246750'; for (var y = 0; y < H; y++) for (var x = y % 2; x < W; x += 2) g.fillRect(GX + x * Z, GY + y * Z, Z, Z);
          g.fillStyle = '#d9a441'; for (x = 1; x < W; x += 4) g.fillRect(GX + x * Z + 6, GY + 1, 2, 2);
          var f = S.food, X = GX + f[0] * Z, Y = GY + f[1] * Z + Math.sin(t * 5) * 1; box(X - 3, Y + 2, Z + 6, 11, '#3a9d5c'); for (x = 0; x < 3; x++) rect(INK, X + x * 6, Y + 4, 4.4, 4); for (x = 0; x < 6; x++) rect('#ffd95a', X - .5 + x * 3, Y + 10, 1.8, 2.4);
          for (var i = S.b.length - 1; i >= 0; i--) { var c = S.b[i], a = GX + c[0] * Z, b = GY + c[1] * Z, n = S.b[i - 1]; if (n && Math.abs(n[0] - c[0]) + Math.abs(n[1] - c[1]) === 1) { var m = [a + Z / 2, b + Z / 2, GX + n[0] * Z + Z / 2, GY + n[1] * Z + Z / 2]; line('#5a2a20', 11, [[m[0], m[1]], [m[2], m[3]]]); } else if (i) line('#5a2a20', 11, [[a + Z / 2, b + Z / 2], [a + Z / 2 + .1, b + Z / 2]]); }
          for (i = S.b.length - 1; i > 0; i--) { c = S.b[i]; n = S.b[i - 1]; a = GX + c[0] * Z + Z / 2; b = GY + c[1] * Z + Z / 2; line(i % 2 ? '#f0902f' : '#ffae55', 7.5, Math.abs(n[0] - c[0]) + Math.abs(n[1] - c[1]) === 1 ? [[a, b], [GX + n[0] * Z + Z / 2, GY + n[1] * Z + Z / 2]] : [[a, b], [a + .1, b]]); }
          c = S.b[0]; a = GX + c[0] * Z + Z / 2; b = GY + c[1] * Z + Z / 2; g.save(); g.translate(a, b); g.rotate(Math.atan2(S.d[1], S.d[0])); box(-8, -7, 14, 14, '#e8e2d4'); rect('#aab5bd', 6, -5, 4, 3); rect('#aab5bd', 6, 2, 4, 3); rect(INK, 0, -4.5, 3, 3); rect(INK, 0, 1.5, 3, 3); g.restore();
        } };
    } };

  /* ---------- 6. Catch the Signal ---------- */
  M.games.signal = { name: 'Catch the Signal', w: 400, h: 184, bg: '#1d2c4d',
    blurb: 'Hold the antenna on a wandering Wi-Fi signal.',
    how: '<b>Hold to raise</b> the green bar and <b>let go to lower it</b>. Keep it over the Wi-Fi signal until the laptop connects. Lose the signal for too long and it drops. Get <b>3 laptops</b> online; each one is a bit trickier.',
    start: function (api) {
      var S = { y: .1, v: 0, sig: .3, to: .5, sv: 0, p: .5, n: 0, h: .34 }, on = false, tmr = 0, over = 0, rest = 1.1, inb = false, tick = 0;
      return { s: S, down: function () { on = true; }, up: function () { on = false; }, key: function (e) { if (e === ' ') { on = true; return true; } }, keyup: function () { on = false; }, hold: function (v) { on = v; },
        update: function (dt) {
          if (over) return; api.status(S.n + ' of 3 online');
          S.v += (on ? 2.5 : -2.3) * dt; S.v *= Math.exp(-dt * .9); S.y += S.v * dt;
          if (S.y < 0) { S.y = 0; S.v = Math.abs(S.v) * .35; if (S.v < .08) S.v = 0; } if (S.y > 1 - S.h) { S.y = 1 - S.h; S.v = -Math.abs(S.v) * .2; }
          if ((tmr -= dt) <= 0) { tmr = 1 + Math.random() * (1.4 - S.n * .3); do { S.to = .06 + Math.random() * .88; } while (Math.abs(S.to - S.sig) < .22); }
          S.sig += (S.to - S.sig) * Math.min(1, dt * (1.5 + S.n * .45));
          if (rest > 0) { rest -= dt; return; }
          inb = S.sig > S.y - .015 && S.sig < S.y + S.h + .015; S.p += dt * (inb ? .13 : -.13);
          if (inb && (tick -= dt) <= 0) { tick = .22; api.blip(S.p); }
          if (S.p >= 1) { S.n++; api.sfx('ready'); if (S.n > 2) { over = 1; api.status('3 of 3 online'); return api.win('Three laptops online, full bars.'); } S.p = .35; S.h -= .035; rest = 1.1; } else if (S.p <= 0) { over = 1; api.lose('The signal dropped after ' + S.n + ' of 3.'); }
        },
        draw: function (t) {
          for (var i = 0; i < 26; i++) rect(i % 3 ? '#33486f' : '#6f86b0', (i * 97) % 400, (i * 53) % 184, 1.5, 1.5);
          box(196, 6, 44, 172, '#0f1a30', '#6f86b0'); var L = 166, B = 175; box(199, B - (S.y + S.h) * L, 38, S.h * L, inb ? '#5fd07a' : '#3f9a5c', '#d8ffe0'); 
          var sy = B - S.sig * L; wifi(218, sy + 5, 1, '#fff', 3);
          box(248, 6, 14, 172, '#0f1a30', '#6f86b0'); rect(S.p > .6 ? '#5fd07a' : S.p > .3 ? '#ffcf3f' : '#e8586a', 250, B - Math.max(0, S.p) * L, 10, Math.max(0, S.p) * L);
          for (i = 0; i < 3; i++) { var ly = 10 + i * 57, done = i < S.n, cur = i === S.n; box(22, ly, 150, 52, cur ? '#2f4678' : '#24365e', cur ? '#ffcf3f' : '#101b32'); g.save(); g.imageSmoothingEnabled = false; g.drawImage(T.art.device({ y: 'l', stage: done ? 2 : 1, tier: 1 }), 30, ly + 5, 46, 42); g.restore(); wifi(98, ly + 38, 1.9, done ? '#5fd07a' : cur ? '#ffcf3f' : '#51689a', done ? 3 : cur ? Math.floor(t * 3) % 4 : 0); txt(done ? 'Online' : cur ? 'Finding…' : 'Waiting', 122, ly + 27, 11, done ? '#a6f0b8' : PAPER, 'left'); }
          box(284, 58, 96, 66, on ? '#e0a92a' : '#ffcf3f'); txt(on ? 'RAISING' : 'HOLD', 332, 84, 18, INK); txt(on ? 'let go to lower' : 'to raise', 332, 105, 10.5, INK);
        } };
      function wifi(x, y, z, c, n) { g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 2.2 * z; g.lineCap = 'butt'; g.beginPath(); g.arc(x, y, 1.7 * z, 0, 7); g.fill(); for (var i = 1; i <= 3; i++) { g.globalAlpha = i <= n ? 1 : .25; g.beginPath(); g.arc(x, y, (1.5 + i * 3.6) * z, -2.3, -.84); g.stroke(); } g.globalAlpha = 1; }
    } };

  var thumbs = {};
  function thumb(id) { // a little picture of the game itself
    if (!thumbs[id]) { var G = M.games[id], c = document.createElement('canvas'), old = g; c.width = 400; c.height = 172; g = c.getContext('2d'); g.fillStyle = G.bg; g.fillRect(0, 0, 400, 172); g.translate(0, -6); G.start(api).draw(1); g = old; thumbs[id] = '<img class="thumb" alt="" src="' + c.toDataURL() + '">'; }
    return thumbs[id];
  }
  /* ---------- the Break Room tab ---------- */
  M.list = function (S) {
    var pr = T.prize(S), got = S.mini.day === S.day;
    return '<h2>Break room <small>' + (got ? 'Today’s prize is won. Play on for fun.' : 'Win any game today for ' + T.ui.money(pr.cash) + ' and ' + pr.parts + ' parts') + '</small></h2><div class="cards">' + Object.keys(M.games).map(function (id) {
      var G = M.games[id], n = S.mini.wins[id] || 0;
      return '<div class="card game">' + thumb(id) + '<h3>' + G.name + '</h3><p>' + G.blurb + '</p><div class="row"><span>' + (n ? 'Won ' + n + (n === 1 ? ' time' : ' times') : 'Not won yet') + '</span><button class="go" data-mini="' + id + '">Play</button></div></div>';
    }).join('') + '</div>';
  };

  /* ---------- shell ---------- */
  function size() {
    if (!M.cur) return; var V = T.view, G = M.games[M.id]; top = V.H < 430 ? 36 : 44;
    s = Math.min(V.W / G.w, (V.H - top) / (G.h + 4)); ox = (V.W - G.w * s) / 2; oy = (V.H - top - G.h * s) / 2;
    k = Math.min(3, window.devicePixelRatio || 1); cv.width = Math.round(V.W * k); cv.height = Math.round((V.H - top) * k); cv.style.width = V.W + 'px'; cv.style.height = V.H - top + 'px';
  }
  function pt(e) { var w = T.view.world(e); return { x: (w.sx - ox) / s, y: (w.sy - top - oy) / s, id: e.pointerId }; }
  var api = {
    status: function (t) { if ($('m-status').textContent !== t) $('m-status').textContent = t; },
    sfx: function (n) { T.sfx(n); }, hiss: function () { T.noise(.1, .05); }, blip: function (p) { T.blip(420 + p * 500); },
    win: function (m) { end(true, m); }, lose: function (m) { end(false, m); }
  };
  function end(won, msg) {
    if (!M.cur || M.over) return; M.over = true; var S = T.app.S, pr = T.prize(S), prize = '', id = M.id;
    if (won) {
      S.mini.wins[id] = (S.mini.wins[id] || 0) + 1;
      if (S.mini.day !== S.day) { S.mini.day = S.day; S.cash += pr.cash; S.stats.earned += pr.cash; S.parts += pr.parts; prize = '<p><b>Today’s prize: ' + T.ui.money(pr.cash) + ' and ' + pr.parts + ' parts.</b></p>'; }
      T.app.save();
    }
    T.sfx(won ? 'fanfare' : 'sigh');
    var open = id; setTimeout(function () { if (M.id !== open || !M.cur) return; T.ui.modal('<h2>' + (won ? 'You did it!' : 'So close') + '</h2><p>' + msg + '</p>' + prize, [{ t: won ? 'Play again' : 'Try again', f: function () { begin(open); } }, { t: 'Break room', f: M.close }], won ? 'party' : ''); }, won ? 500 : 700);
  }
  function begin(id) { M.id = id; M.over = false; M.paused = false; M.cur = M.games[id].start(api); size(); }
  M.open = function (id) {
    var G = M.games[id]; T.app.screen = 'mini'; T.ui.show(['mini']); $('m-name').textContent = G.name; api.status(''); begin(id); M.paused = true; run++; last = 0; loop.n = run; requestAnimationFrame(loop);
    T.ui.modal('<h2>' + G.name + '</h2><p>' + G.how + '</p>', [{ t: 'Start', f: function () { M.paused = false; } }, { t: 'Back', f: M.close }]);
  };
  M.close = function () { M.cur = null; M.id = null; run++; T.ui.tab = 'play'; T.app.screen = 'hub'; T.ui.hub(); };
  M.step = function (dt) { while (dt > 0 && M.cur && !M.over) { var d = Math.min(dt, 1 / 60); dt -= d; M.cur.update(d); } };
  function loop(now) {
    if (!M.cur) return; if (loop.n === run) requestAnimationFrame(loop); else return;
    var dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    if (!M.paused && !M.hold && !document.hidden) M.step(dt);
    if (!M.cur) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = M.games[M.id].bg; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(s * k, 0, 0, s * k, ox * k, oy * k); g.globalAlpha = 1; M.cur.draw(now / 1000);
  }
  M.init = function () {
    cv = $('m-canvas'); g = cv.getContext('2d');
    var on = function (n) { return function (e) { if (!M.cur || M.paused || M.over || T.ui.open()) return; if (n === 'down') e.preventDefault(); if (M.cur[n]) M.cur[n](pt(e)); }; };
    cv.addEventListener('pointerdown', on('down')); window.addEventListener('pointermove', on('move')); window.addEventListener('pointerup', on('up')); window.addEventListener('pointercancel', on('up'));
    window.addEventListener('keydown', function (e) { if (M.cur && !M.paused && !M.over && !T.ui.open() && M.cur.key && M.cur.key(e.key)) e.preventDefault(); });
    window.addEventListener('keyup', function (e) { if (M.cur && M.cur.keyup) M.cur.keyup(e.key); });
    window.addEventListener('resize', function () { setTimeout(size, 0); }); document.addEventListener('fullscreenchange', function () { setTimeout(size, 60); });
    $('m-quit').onclick = function () { if (T.ui.open()) return; T.sfx('tap'); M.close(); };
  };
})();
