/* The Break Room: six small games. Each one is a function that returns {update, draw, down, move, up, key}
   and draws on its own W x H board; the shell below scales it, handles touch, and gives out the daily prize. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, M = T.mini = { games: {}, cur: null }, cv, g, k = 1, s = 1, ox = 0, oy = 0, top = 0, last = 0, run = 0;
  var FONT = 'Nunito, sans-serif', INK = '#5f3f41', PAPER = '#fdf6ea', RI = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
  function txt(t, x, y, z, c, al) { g.font = '900 ' + z + 'px ' + FONT; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillStyle = c || PAPER; g.fillText(t, x, y); g.textBaseline = 'alphabetic'; }
  function box(x, y, w, h, f, e, r) { r = r || 2; g.fillStyle = e || INK; g.fillRect(x + r / 2, y, w - r, h); g.fillRect(x, y + r / 2, w, h - r); g.fillStyle = f; g.fillRect(x + 1.5, y + 1.5, w - 3, h - 3);
    if (f[0] !== '#' || w < 9 || h < 9) return; // a lit edge and a shaded one, like everything in the shop
    g.fillStyle = 'rgba(255,255,255,.32)'; g.fillRect(x + 1.5, y + 1.5, w - 3, 1); g.fillRect(x + 1.5, y + 2.5, 1, h - 5); g.fillStyle = 'rgba(30,15,30,.24)'; g.fillRect(x + 1.5, y + h - 2.5, w - 3, 1); g.fillRect(x + w - 2.5, y + 2.5, 1, h - 5);
  }
  function rect(c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function line(c, w, pts) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); }
  function button(x, y, w, h, icon, on) { box(x, on ? y + 2 : y, w, h, on ? '#e0b050' : '#f7c968'); arrow(icon, x + w / 2, y + h / 2 + (on ? 2 : 0), Math.min(w, h) * .27); }
  function arrow(d, x, y, z) {
    g.save(); g.translate(x, y); g.fillStyle = g.strokeStyle = INK;
    if (d === 'turn') { g.lineWidth = z * .42; g.beginPath(); g.arc(0, 0, z * .85, -.4, 4.2); g.stroke(); g.rotate(-.4); g.beginPath(); g.moveTo(z * .2, 0); g.lineTo(z * 1.5, 0); g.lineTo(z * .85, -z * .9); g.fill(); }
    else { g.rotate({ r: 0, d: Math.PI / 2, l: Math.PI, u: -Math.PI / 2 }[d]); g.beginPath(); g.moveTo(z, 0); g.lineTo(-z * .7, -z); g.lineTo(-z * .7, z); g.fill(); }
    g.restore();
  }
  function inside(p, b) { return p.x >= b[0] && p.y >= b[1] && p.x < b[0] + b[2] && p.y < b[1] + b[3]; }

  /* ---------- 1. Disk Defrag: send out folders, fill them from the ring of data ---------- */
  var DC = ['#e8705c', '#4f9bd0', '#5cb85a', '#f7c968', '#a57bd0', '#f4efe2'], DIR = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] };
  function cells(p) { var a = []; for (var i = 0; i < p.n; i++) a.push([p.x + (p.v ? 0 : i), p.y + (p.v ? i : 0)]); return a; }
  function clear(p, others, C, R) { // can it slide off the disk?
    var v = DIR[p.d], c = cells(p), h = p.d === 'l' || p.d === 'u' ? c[0] : c[p.n - 1], x = h[0] + v[0], y = h[1] + v[1], used = {};
    others.forEach(function (o) { if (o !== p) cells(o).forEach(function (q) { used[q] = o; }); });
    while (x >= 0 && y >= 0 && x < C && y < R) { if (used[[x, y]]) return used[[x, y]]; x += v[0]; y += v[1]; }
    return null;
  }
  function needs(p) { return p.n === 3 ? 5 : 3; } // long folders hold more
  function trial(order, runs, max) { // does this order finish without a jam? runs go to the left and right lines in turn
    var arms = [[], []], slots = []; runs.forEach(function (r, i) { for (var n = 0; n < r[1]; n++) arms[i % 2].push(r[0]); });
    for (var i = 0; i < order.length; i++) {
      if (slots.length >= max) return false;
      slots.push({ c: order[i].c, n: needs(order[i]) });
      for (var a = 0, idle = 0; idle < 2; a = 1 - a) {
        var f = slots.filter(function (z) { return z.c === arms[a][0]; })[0]; idle++;
        if (f) { arms[a].shift(); idle = 0; if (!--f.n) slots.splice(slots.indexOf(f), 1); }
      }
    }
    return !arms[0].length && !arms[1].length && !slots.length;
  }
  M.games.defrag = { name: 'Disk Defrag', w: 472, h: 184, bg: '#557c9e',
    blurb: 'Clear a jammed disk, one folder at a time.',
    how: 'Tap a folder to slide it off the disk the way its arrow points. It parks in one of <b>4 slots</b>, and <b>matching data hops in</b> from the front of the two lines at the bottom of the ring. The lines only step forward when a piece leaves. If all the slots are full and neither line can move, the disk jams.',
    start: function (api) {
      var C = 10, R = 7, Z = 23, GX = 236, GY = 12, CX = 110, CY = 62, RX = 62, RY = 30, PY = 10, ps = [], i, tries = 0, fly = [], over = 0, turn = 0, jam = 0, next = 0;
      while (ps.length < 18 && tries++ < 1400) {
        var v = Math.random() < .5, n = Math.random() < .3 ? 3 : 2, p = { v: v, n: n, d: v ? (Math.random() < .5 ? 'u' : 'd') : (Math.random() < .5 ? 'l' : 'r'), x: RI(0, C - (v ? 1 : n)), y: RI(0, R - (v ? n : 1)), c: RI(0, 5), sh: 0 };
        var used = {}; ps.forEach(function (o) { cells(o).forEach(function (z) { used[z] = 1; }); });
        if (!cells(p).some(function (z) { return used[z]; }) && !clear(p, ps, C, R)) ps.push(p); // placed last leaves first, so it can always be solved
      }
      var order = ps.slice().reverse(), runs = order.map(function (p) { return [p.c, needs(p)]; });
      for (i = 0; i < 900; i++) { var a = RI(0, runs.length - 1), b = Math.min(runs.length - 1, a + RI(1, 12)), w = runs.slice(); w[a] = runs[b]; w[b] = runs[a]; if (trial(order, w, 3)) runs = w; }
      var S = this.s = { ps: ps, slots: [null, null, null, null], order: order, arms: [[], []] };
      runs.forEach(function (r, i) { for (var n = 0; n < r[1]; n++) S.arms[i % 2].push({ c: r[0], at: S.arms[i % 2].length }); }); // `at` is where it stands: 0 is the front
      function left() { return S.arms[0].length + S.arms[1].length; }
      function wants(c) { return S.slots.filter(function (z) { return z && z.a && z.c === c && z.go < z.need; })[0]; }
      function ready(a) { var q = S.arms[a][0]; return q && wants(q.c); }
      var path = [[7, CY + RY]], t; // the way one line walks, backwards: around its side of the ring, up the chute, out along the pipe
      for (t = 1.44; t > -1.44; t -= .04) path.push([Math.cos(t) * RX, CY + Math.sin(t) * RY]);
      path.push([7, PY], [600, PY]);
      function spot(a, n) {
        var d = n * 13, i = 1, l; for (; i < path.length - 1; i++) { l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (d <= l) break; d -= l; }
        l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); var u = d / l;
        return [CX + (a ? 1 : -1) * (path[i - 1][0] + (path[i][0] - path[i - 1][0]) * u), path[i - 1][1] + (path[i][1] - path[i - 1][1]) * u];
      }
      function cellAt(i, j) { return [11 + i * 54 + (j % 3) * 14 + (j > 2 ? 7 : 0), 139 + Math.floor(j / 3) * 15]; }
      return { s: S, busy: function () { return fly.length || S.slots.some(function (z) { return z && (!z.a || z.n >= z.need); }) || ready(0) || ready(1); },
        tap: function (p) {
          if (over) return;
          var hit = clear(p, S.ps, C, R); if (hit) { p.sh = hit.sh = .35; return api.sfx('no'); }
          var i = S.slots.indexOf(null); if (i < 0) { p.sh = .35; return api.sfx('no'); }
          S.ps.splice(S.ps.indexOf(p), 1); S.slots[i] = { c: p.c, need: needs(p), n: 0, go: 0, a: 0, done: 0 }; fly.push({ p: p, i: i, t: 0 }); api.sfx('pick');
        },
        down: function (m) { var x = Math.floor((m.x - GX) / Z), y = Math.floor((m.y - GY) / Z), p = S.ps.filter(function (p) { return cells(p).some(function (z) { return z[0] === x && z[1] === y; }); })[0]; if (p) this.tap(p); },
        update: function (dt) {
          S.ps.forEach(function (p) { p.sh = Math.max(0, p.sh - dt); });
          fly = fly.filter(function (f) { // folders take .35s to park, data takes .75s to hop in
            f.t += dt / (f.p ? .35 : .75); if (f.t < 1) return true;
            if (f.p) S.slots[f.i].a = 1; else { f.z.n++; api.sfx('tap'); } return false;
          });
          S.slots.forEach(function (z, i) { if (z && z.n >= z.need && (z.done += dt) > .5) { S.slots[i] = null; api.sfx('chime'); } });
          S.arms.forEach(function (q) { // everyone stands still until there is room ahead, then the line shuffles up one after another
            q.forEach(function (o, i) { if (o.at > i) o.at = Math.max(i, i ? q[i - 1].at + .82 : 0, o.at - dt * 3.4); });
          });
          if ((next -= dt) <= 0) for (var k = 0; k < 2; k++) {
            turn = 1 - turn; var q = S.arms[turn], z = ready(turn); if (!z || q[0].at > .05) continue;
            var from = spot(turn, 0); fly.push({ c: q.shift().c, z: z, i: S.slots.indexOf(z), j: z.go++, t: 0, x: from[0], y: from[1] }); next = .3; break;
          }
          api.status(left() + ' files to go');
          if (over) return;
          if (!S.ps.length && !left() && !fly.length && S.slots.every(function (z) { return !z; })) { over = 1; return api.win('The disk is tidy again.'); }
          jam = !fly.length && !ready(0) && !ready(1) && S.slots.every(function (z) { return z && z.a && z.n < z.need; }) ? jam + dt : 0;
          if (jam > .6) { over = 1; api.lose('The disk jammed. Every slot was waiting for a color that wasn’t at the front.'); }
        },
        draw: function (t) {
          // pipes along the top, then the ring they pour into, then the way out
          box(-60, PY - 9, 292, 18, '#86aecb', '#5f3f41');
          g.strokeStyle = '#5f3f41'; g.lineWidth = 21; g.beginPath(); g.ellipse(CX, CY, RX, RY, 0, 0, 7); g.stroke(); g.strokeStyle = '#86aecb'; g.lineWidth = 17; g.stroke();
          rect('#86aecb', CX - 15, PY + 5, 30, CY - RY - PY); rect('#5f3f41', CX - .75, PY - 8, 1.5, CY - RY - PY + 16);
          rect('#86aecb', CX - 11, CY + RY + 5, 22, 8); g.fillStyle = '#f7c968'; g.beginPath(); g.moveTo(CX - 5, CY + RY + 12); g.lineTo(CX + 5, CY + RY + 12); g.lineTo(CX, CY + RY + 18); g.fill();
          S.arms.forEach(function (q, a) { for (var i = q.length - 1; i >= 0; i--) { var o = q[i], w = spot(a, o.at), step = o.at > i + .02 ? Math.abs(Math.sin(o.at * 3.14)) * 2.5 : 0; if (w[0] > -50 && w[0] < 226) file(o.c, w[0] - 6, w[1] - 6 - step, 12); } });
          txt(left(), CX, CY - 4, 17); txt('FILES', CX, CY + 10, 8, '#dcebf3');
          S.slots.forEach(function (z, i) {
            var x = 6 + i * 54; box(x, 118, 51, 60, '#41607e', '#5f3f41'); if (!z) { txt('FREE', x + 25.5, 148, 9, '#a9c6da'); return; }
            if (!z.a) return; folder(x + 3, 121, 45, 54, DC[z.c]); mark(z.c, x + 25.5, 130);
            for (var n = 0; n < z.need; n++) { var q = cellAt(i, n); n < z.n ? file(z.c, q[0], q[1], 13) : box(q[0], q[1], 13, 13, 'rgba(255,255,255,.35)', 'rgba(58,36,48,.45)'); }
          });
          box(GX - 6, GY - 6, C * Z + 12, R * Z + 12, '#41607e', '#5f3f41'); g.fillStyle = '#4c6f90'; for (var y = 0; y < R; y++) for (var x = 0; x < C; x++) g.fillRect(GX + x * Z + 1, GY + y * Z + 1, Z - 2, Z - 2);
          S.ps.forEach(function (p) { block(p, GX + p.x * Z + (p.sh ? Math.sin(t * 60) * 1.6 : 0), GY + p.y * Z); });
          fly.forEach(function (f) {
            var u = f.t * f.t * (3 - 2 * f.t), q;
            if (f.p) return block(f.p, (GX + f.p.x * Z) * (1 - u) + (12 + f.i * 54) * u, (GY + f.p.y * Z) * (1 - u) + 124 * u);
            q = cellAt(f.i, f.j); file(f.c, (f.x - 6) * (1 - u) + q[0] * u, (f.y - 6) * (1 - u) + q[1] * u - Math.sin(u * 3.14) * 9, 13);
          });
        } };
      function block(p, x, y) { var w = p.v ? Z : p.n * Z, h = p.v ? p.n * Z : Z; folder(x + 1, y + 1, w - 2, h - 2, DC[p.c]); mark(p.c, p.d === 'l' ? x + w - 9 : p.d === 'r' ? x + 9 : x + w / 2, p.d === 'u' ? y + h - 9 : p.d === 'd' ? y + 9 : y + h / 2); arrow(p.d, p.d === 'l' ? x + 11 : p.d === 'r' ? x + w - 11 : x + w / 2, p.d === 'u' ? y + 11 : p.d === 'd' ? y + h - 11 : y + h / 2, 5.5); }
      function folder(x, y, w, h, c) { box(x, y, w, h, c); rect('rgba(255,255,255,.35)', x + 2, y + 2, w - 4, 2); rect('rgba(40,20,40,.18)', x + 2, y + h - 4, w - 4, 2.5); }
      function file(c, x, y, z) { box(x, y, z, z, DC[c]); mark(c, x + z / 2, y + z / 2); }
      function mark(c, x, y) { // a shape for each color, for anyone who can't tell the colors apart
        g.fillStyle = 'rgba(58,36,48,.75)'; g.beginPath();
        if (c === 0) g.arc(x, y, 2.6, 0, 7); else if (c === 1) g.rect(x - 2.4, y - 2.4, 4.8, 4.8); else if (c === 2) { g.moveTo(x, y - 3); g.lineTo(x + 3, y + 2.4); g.lineTo(x - 3, y + 2.4); } else if (c === 3) { g.moveTo(x, y - 3.4); g.lineTo(x + 3.2, y); g.lineTo(x, y + 3.4); g.lineTo(x - 3.2, y); } else if (c === 4) { g.rect(x - 3, y - 1, 6, 2); g.rect(x - 1, y - 3, 2, 6); } else { g.rect(x - 3, y - 2.6, 6, 1.7); g.rect(x - 3, y + .9, 6, 1.7); }
        g.fill();
      }
    } };

  /* ---------- big device pictures, shared by the cleaning and signal games ----------
     parts: r is the outline, s the glass (if it has any). All sit inside x 100-400, y 8-146. */
  function keys(x, y, w, h, rows, cols) { box(x, y, w, h, '#39434f', '#3f3a46'); var a = (w - 6) / cols, b = (h - 6) / rows; for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) { if (r === rows - 1 && c > 2 && c < cols - 3) continue; box(x + 3 + c * a, y + 3 + r * b, a - 1.5, b - 1.5, '#e8e2d4', '#3f3a46'); } if (cols > 7) box(x + 3 + 3 * a, y + 3 + (rows - 1) * b, a * (cols - 6) - 1.5, b - 1.5, '#e8e2d4', '#3f3a46'); }
  function glass(s, face) { box(s[0], s[1], s[2], s[3], '#4f8590', '#3f3a46'); rect('#6ba0a8', s[0] + 3, s[1] + 3, s[2] - 6, s[3] * .3); if (face) { var x = s[0] + s[2] / 2, y = s[1] + s[3] / 2, z = Math.min(s[2], s[3]) / 12; rect('#d6f5d0', x - 3 * z, y - 2 * z, z, 2 * z); rect('#d6f5d0', x + 2 * z, y - 2 * z, z, 2 * z); rect('#d6f5d0', x - 2 * z, y + 1.4 * z, 4 * z, z); } }
  var DEV = {
    phone: { name: 'Cell phone', parts: [{ r: [158, 8, 74, 138], s: [165, 20, 60, 110] }, { r: [268, 8, 74, 138] }], draw: function (f) {
      box(158, 8, 74, 138, '#4a4f63', INK, 8); glass(this.parts[0].s, f); rect('#3f3a46', 185, 13, 20, 3);
      box(268, 8, 74, 138, '#7e9fc9', INK, 8); box(275, 15, 26, 34, '#5f7fa8', '#46608a', 4); [23, 39].forEach(function (y) { g.fillStyle = '#3f3a46'; g.beginPath(); g.arc(288, y, 6, 0, 7); g.fill(); rect('#a8d8e0', 286, y - 3, 2, 2); }); } },
    tablet: { name: 'Tablet', parts: [{ r: [150, 8, 200, 138], s: [168, 24, 164, 106] }], draw: function (f) { box(150, 8, 200, 138, '#d9dde2', INK, 8); glass(this.parts[0].s, f); g.fillStyle = '#8d97a3'; g.beginPath(); g.arc(341, 77, 4, 0, 7); g.fill(); } },
    laptop: { name: 'Laptop', parts: [{ r: [164, 6, 172, 84], s: [174, 14, 152, 66] }, { r: [146, 92, 208, 56] }], draw: function (f) { box(164, 6, 172, 84, '#b4b8c0'); glass(this.parts[0].s, f); box(146, 92, 208, 56, '#c9ccd2'); keys(158, 97, 184, 32, 3, 13); box(226, 132, 48, 12, '#b4b8c0', '#858993'); } },
    chrome: { name: 'Chromebook', parts: [{ r: [184, 18, 132, 70], s: [193, 26, 114, 53] }, { r: [174, 90, 152, 50] }], draw: function (f) { box(184, 18, 132, 70, '#33313a', '#1f1c24'); glass(this.parts[0].s, f); box(174, 90, 152, 50, '#4c4a56', '#1f1c24'); keys(183, 95, 134, 27, 3, 11); box(232, 124, 36, 11, '#6d6a78', '#1f1c24'); } },
    desktop: { name: 'Desktop', parts: [{ r: [112, 8, 178, 108], s: [122, 17, 158, 82] }, { r: [312, 8, 72, 138] }], draw: function (f) { rect(INK, 184, 116, 34, 16); box(160, 130, 82, 14, '#aebac4'); box(112, 8, 178, 108, '#d5dde2'); glass(this.parts[0].s, f); box(312, 8, 72, 138, '#c3ced6'); box(320, 18, 56, 10, '#8494a2', '#5d6b78'); box(320, 32, 56, 10, '#8494a2', '#5d6b78'); for (var i = 0; i < 5; i++) rect('#8494a2', 324, 104 + i * 7, 48, 3); g.fillStyle = '#4cc08a'; g.beginPath(); g.arc(348, 66, 7, 0, 7); g.fill(); } },
    keyboard: { name: 'Keyboard and mouse', parts: [{ r: [104, 30, 226, 96] }, { r: [344, 40, 48, 76] }], draw: function () { box(104, 30, 226, 96, '#55616e'); keys(110, 36, 214, 84, 5, 13); line('#39434f', 3, [[368, 40], [368, 22], [340, 18]]); box(344, 40, 48, 76, '#d5dde2', INK, 10); rect('#8494a2', 367, 44, 2, 26); box(364, 50, 8, 14, '#55616e'); } },
    printer: { name: 'Printer', parts: [{ r: [130, 34, 240, 100], s: [300, 44, 56, 34] }], draw: function (f) { box(176, 8, 148, 34, '#fff', '#8494a2'); box(130, 34, 240, 100, '#cfd6dc'); glass(this.parts[0].s, f); rect('#8494a2', 142, 48, 140, 3); rect('#8494a2', 142, 56, 140, 3); box(158, 92, 184, 14, '#39434f'); box(170, 100, 160, 44, '#fff', '#8494a2'); for (var i = 0; i < 3; i++) rect('#b9c6cf', 182, 112 + i * 9, 110 - i * 22, 3); } }
  };

  /* ---------- 2. Dust Off: three tools, one messy device ---------- */
  var TOOLS = [['air', 'AIR', 'dust'], ['wipe', 'WIPE', 'smudges'], ['rag', 'RAG', 'grime']], REACH = [-36, -32], SLOP = 20; // the air works up and left of the finger, so the finger never hides it
  M.games.dust = { name: 'Dust Off', w: 460, h: 184, bg: '#b98468',
    blurb: 'Clean up one very messy device.',
    how: '<b>Three tools for three messes.</b> Hold the <b>compressed air</b> beside dust to blow it off the edge. Rub smudges off glass with the <b>green wipe</b>, which is only for screens. Rub coffee stains off everything else with the <b>blue rag</b>. Each tool turns green with a check when its job is done. The tall bar shows the air left in the can. Finish before time runs out.',
    start: function (api) {
      var ids = Object.keys(DEV).sort(function () { return Math.random() - .5; }).slice(0, 1), S = { n: 0, tool: 'air', dust: [], marks: [], ids: ids, left: 45, dev: null };
      var hold = null, prev = null, air = 1, iced = false, over = 0, puff = 0, hiss = 0, shine = 0, note = '', nt = 0, told = {}, pop = {}, cheer = '', ct = 0;
      function into(r, m) { return [r[0] + m + Math.random() * (r[2] - 2 * m), r[1] + m + Math.random() * (r[3] - 2 * m)]; }
      function load() {
        S.dev = DEV[ids[S.n]]; S.dust = []; S.marks = []; var ps = S.dev.parts, i, q, t, scr = ps.filter(function (p) { return p.s; });
        for (i = 0; i < 34; i++) { var o = ps[i % ps.length]; q = into(o.r, 9); S.dust.push({ x: q[0], y: q[1], u: 0, v: 0, r: o.r, z: 2.4 + Math.random() * 3.4, c: ['#c9b79c', '#a8957c', '#e0cfae', '#8c7a66'][i % 4], cr: Math.random() < .14 }); }
        function spread(kind, n, pick) { for (var k = 0, tr = 0; k < n && tr < 300; tr++) { t = pick(); if (!t || S.marks.some(function (m) { return Math.hypot(m.x - t[0], m.y - t[1]) < (tr < 200 ? 26 : 14); })) continue; S.marks.push({ k: kind, x: t[0], y: t[1], hp: 1, s: Math.random() * 3 }); k++; } }
        if (scr.length) spread('wipe', scr[0].s[2] < 58 ? 2 : 4, function () { return into(scr[0].s, 10); });
        S.all = { wipe: S.marks.length };
        spread('rag', scr.length ? 3 : 5, function () { var p = ps[RI(0, ps.length - 1)], q = into(p.r, 7); return onGlass(q[0], q[1], 8) ? null : q; }); // never on or touching a screen
        S.all.rag = S.marks.length - S.all.wipe; S.all.air = S.dust.length - 1;
      }
      function onGlass(x, y, m) { return S.dev.parts.some(function (p) { var s = p.s; return s && x > s[0] - m && x < s[0] + s[2] + m && y > s[1] - m && y < s[1] + s[3] + m; }); }
      function done(k) { // how clean, from 0 to 1, for one tool
        if (shine > 0 || !S.all[k]) return 1; if (k === 'air') return Math.min(1, 1 - (S.dust.length - 1) / S.all.air);
        return 1 - S.marks.reduce(function (n, m) { return n + (m.k === k ? m.hp : 0); }, 0) / S.all[k];
      }
      load();
      function tip() { return hold && (S.tool === 'air' ? { x: hold.x + REACH[0], y: hold.y + REACH[1] } : { x: hold.x, y: hold.y }); }
      function pick(t) { S.tool = t; hold = null; api.sfx('tap'); }
      return { s: S, pick: pick, done: done, onGlass: onGlass,
        down: function (m) { for (var i = 0; i < 3; i++) if (inside(m, [2, 2 + i * 60, 62, 58])) return pick(TOOLS[i][0]); if (m.x < 66) return; hold = m; prev = tip(); },
        move: function (m) { if (hold && hold.id === m.id) hold = m; }, up: function (m) { if (hold && hold.id === m.id) hold = null; },
        key: function (e) { var i = '123'.indexOf(e); if (i >= 0) pick(TOOLS[i][0]); return i >= 0; },
        update: function (dt) {
          if (over) return; nt -= dt; var p = tip(), i;
          var clean = S.dust.length + S.marks.length;
          api.status(Math.ceil(Math.max(0, S.left)) + ' seconds left');
          if (shine > 0) { if ((shine -= dt) <= 0) { over = 1; api.win('The ' + S.dev.name.toLowerCase() + (S.dev === DEV.keyboard ? ' look' : ' looks') + ' brand new.'); } return; }
          S.left -= dt;
          var on = hold && S.tool === 'air' && !iced;
          if (on) { air -= dt / 4.2; if (air <= 0) { air = 0; iced = true; api.sfx('no'); } if ((hiss -= dt) <= 0) { hiss = .09; api.hiss(); } } else { air = Math.min(1, air + dt / 2.2); if (air > .45) iced = false; }
          puff = on ? puff + dt : 0;
          for (i = S.dust.length - 1; i >= 0; i--) {
            var q = S.dust[i], r = q.r;
            if (on) { var dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || .1; if (d < 46) { var f = (1 - d / 46) * 900 / (.6 + q.z * .22) * dt; q.u += dx / d * f; q.v += dy / d * f; } }
            q.x += q.u * dt; q.y += q.v * dt; var e = Math.exp(-dt * 3.6); q.u *= e; q.v *= e;
            if (q.x < r[0] || q.x > r[0] + r[2] || q.y < r[1] || q.y > r[1] + r[3]) S.dust.splice(i, 1);
          }
          if (hold && S.tool !== 'air') {
            var go = Math.min(30, Math.hypot(p.x - prev.x, p.y - prev.y)); prev = p; 
            var near = S.marks.some(function (m) { return m.k === S.tool && Math.hypot(m.x - p.x, m.y - p.y) < 34; }); // straying a little is fine, so only speak up when well off
            if (go && !near && S.tool === 'rag' && onGlass(p.x, p.y, -SLOP)) { note = 'No rag on the glass! Use the green wipe'; nt = 1.2; }
            else if (go && !near && S.tool === 'wipe' && !onGlass(p.x, p.y, SLOP)) { note = S.all.wipe ? 'The green wipe is only for screens' : 'No screen here. Use the air and the rag'; nt = 1.2; }
            for (i = S.marks.length - 1; i >= 0; i--) {
              q = S.marks[i]; if (Math.hypot(q.x - p.x, q.y - p.y) > 24) continue;
              if (q.k !== S.tool || (q.k === 'rag' && onGlass(p.x, p.y, -SLOP)) || (q.k === 'wipe' && !onGlass(p.x, p.y, SLOP))) continue;
              q.hp -= go / 75; if (go && (hiss -= dt) <= 0) { hiss = .12; api.hiss(); }
              if (q.hp <= 0) { S.marks.splice(i, 1); api.sfx('put'); }
            }
          }
          TOOLS.forEach(function (o) { // say so, loudly, the moment a tool's job is finished
            pop[o[0]] = Math.max(0, (pop[o[0]] || 0) - dt); if (told[o[0]] || !S.all[o[0]] || done(o[0]) < .995) return;
            told[o[0]] = 1; pop[o[0]] = 1.1; if (o[0] === 'air') S.dust = []; if (S.dust.length || S.marks.length) { api.sfx('ready'); cheer = { air: 'All the dust is gone!', wipe: 'The screen is spotless!', rag: 'Every stain is gone!' }[o[0]]; ct = 1.8; }
          });
          ct -= dt;
          if (S.dust.length < 2 && !S.marks.length) { S.dust = []; shine = 1; api.sfx('chime'); }
          else if (S.left <= 0) { over = 1; api.lose('Time’s up, and the ' + S.dev.name.toLowerCase() + (S.dev === DEV.keyboard ? ' are' : ' is') + ' still messy.'); }
        },
        draw: function (t) {
          var i, p = tip(); rect('#d3a283', 0, 0, 460, 184); for (i = 0; i < 9; i++) rect('#b98468', 0, i * 22, 460, 1);
          g.save(); g.fillStyle = 'rgba(58,30,20,.22)'; S.dev.parts.forEach(function (o) { g.fillRect(o.r[0] + 4, o.r[1] + 5, o.r[2], o.r[3]); }); S.dev.draw(shine > 0); g.restore();
          S.marks.forEach(function (m) { mess(m.k, m.x, m.y, .35 + m.hp * .65, m.s); });
          S.dust.forEach(speck);
          if (shine > 0) S.dev.parts.forEach(function (o, n) { for (i = 0; i < 5; i++) star(o.r[0] + (i * 47 + n * 20) % o.r[2], o.r[1] + (i * 61 + 9) % o.r[3], 5 * Math.abs(Math.sin(t * 5 + i))); });
          TOOLS.forEach(function (o, n) {
            var y = 2 + n * 60, on = S.tool === o[0], pc = done(o[0]), full = pc > .995, none = !S.all[o[0]], c = { air: '#cfe6f5', wipe: '#cdeccb', rag: '#c9dcf7' }[o[0]]; box(2, y, 62, 58, full ? on ? '#8fcf8a' : '#b9dcae' : on ? '#f7c968' : '#ecd3ad', on ? '#fff' : INK); box(6, y + 4, 54, 36, full ? '#e4f3dc' : c, 'rgba(58,36,48,.4)'); if (full) g.globalAlpha = .22;
            if (o[0] === 'air') can(26, y + 8, 28, false); else cloth(o[0], 26, y + 22, .8);
            if (n === 1) box(38, y + 9, 20, 26, '#4f8590', '#3f3a46'); if (n) mess(o[0], 48, y + 22, 1, 1); else [[44, 14], [50, 20], [46, 26], [52, 12]].forEach(function (q, i) { speck({ x: q[0], y: y + q[1], z: 4 + i % 2, c: '#8c7a66' }); });
            g.globalAlpha = 1; if (full && !none) check(33, y + 22, 13 + 9 * Math.sin((pop[o[0]] || 0) / 1.1 * Math.PI)); box(6, y + 43, 54, 12, '#7d5a56'); rect(full ? '#4c9a55' : { air: '#4f9bd0', wipe: '#5fa066', rag: '#3f7fd0' }[o[0]], 7.5, y + 44.5, 51 * pc, 9); txt(none ? 'NOT NEEDED' : full ? 'ALL DONE' : Math.floor(pc * 100) + '%', 33, y + 49.5, none ? 7.5 : 9, '#fff');
          });
          var pc = done(S.tool); box(300, 163, 152, 17, '#7d5a56'); rect(pc > .995 ? '#4c9a55' : { air: '#4f9bd0', wipe: '#5fa066', rag: '#3f7fd0' }[S.tool], 302, 165, 148 * pc, 13);
          txt(S.all[S.tool] && pc > .995 ? shine > 0 ? 'All clean!' : 'Done! Pick another tool' : { air: 'Dust', wipe: 'Screen', rag: 'Stains' }[S.tool] + (S.all[S.tool] ? ' ' + Math.floor(pc * 100 + .001) + '% clean' : ': none here'), 376, 172, 11, '#fff');
          if (S.tool === 'air') { // the can's level, clear of the finger
            box(69, 2, 18, 178, iced ? '#d8f0ff' : PAPER); box(71, 17, 14, 161, '#7d5a56', INK); rect(iced ? '#8fd0ea' : air < .3 ? '#e8702f' : '#4f9bd0', 72.5, 18.5 + 158 * (1 - air), 11, 158 * air); txt('AIR', 78, 10, 8, INK);
          }
          if (iced) txt('Iced up. Let go!', 290, 172, 11, '#3f6488', 'right');
          if (ct > 0 && shine <= 0) { box(134, 68, 244, 32, '#4c9a55', '#fff'); check(154, 84, 10); txt(cheer, 266, 85, 15, '#fff'); }
          else if (nt > 0) (box(120, 72, 272, 24, PAPER), txt(note, 256, 84, 12.5, INK)); 
          if (nt <= 0 && shine <= 0) txt(S.dev.name, 94, 174, 11, INK, 'left');
          if (p) {
            if (puff) { for (i = 0; i < 14; i++) { var a = i * .449 + t * 3, r = 8 + ((t * 90 + i * 11) % 34); g.globalAlpha = .6 * (1 - r / 46); rect('#fff', p.x + Math.cos(a) * r - 1.5, p.y + Math.sin(a) * r - 1.5, 3, 3); } g.globalAlpha = 1; }
            if (S.tool === 'air') { line('#e0483c', 2.5, [[p.x, p.y], [p.x + 22, p.y + 19]]); can(p.x + 33, p.y + 14, 42, iced); }
            else cloth(S.tool, p.x, p.y, 1.9);
          }
        } };
      function check(x, y, r) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r + 1.5, 0, 7); g.fill(); g.fillStyle = '#4c9a55'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); line('#fff', r * .3, [[x - r * .5, y + r * .02], [x - r * .12, y + r * .42], [x + r * .52, y - r * .38]]); }
      function speck(q) { g.fillStyle = q.c; if (q.cr) { g.fillStyle = '#c98f4e'; g.fillRect(q.x - q.z * .9, q.y - q.z * .6, q.z * 1.8, q.z * 1.2); } else { g.fillRect(q.x - q.z / 2, q.y - q.z * .35, q.z, q.z * .7); g.fillRect(q.x - q.z * .3, q.y - q.z / 2, q.z * .6, q.z); } }
      function can(x, y, h, ice) { box(x - 3, y - 4, 6, 6, '#e0483c'); box(x - h * .22, y, h * .44, h, ice ? '#bfe3f0' : '#4f9bd0'); rect('#fff', x - h * .22 + 2.5, y + h * .35, h * .44 - 5, h * .28); }
      function cloth(k, x, y, z) { var c = k === 'wipe' ? ['#5cb85a', '#8fdb84', '#3a8a45'] : ['#3f7fd0', '#7fb0ec', '#2a5a9c']; box(x - 13 * z, y - 9 * z, 26 * z, 18 * z, c[0], INK, 3); rect(c[1], x - 10 * z, y - 6 * z, 9 * z, 3 * z); rect(c[2], x - 2 * z, y + 2 * z, 12 * z, 2 * z); if (k === 'wipe') rect('#d6f5d0', x + 5 * z, y - 5 * z, 3 * z, 3 * z); else { rect('#dce9fb', x - 10 * z, y + 5 * z, 20 * z, 1.4 * z); rect('#dce9fb', x + 4 * z, y - 5 * z, 1.4 * z, 9 * z); } }
      function mess(k, x, y, al, s) {
        g.globalAlpha = al * (k === 'wipe' ? .8 : .95); g.save(); g.translate(x, y); g.rotate(s);
        if (k === 'wipe') { g.strokeStyle = '#d4e6c8'; g.lineWidth = 1.5; for (var i = 1; i < 5; i++) { g.beginPath(); g.ellipse(0, 0, i * 1.9, i * 2.5, 0, i % 2, 5.4 + i % 2); g.stroke(); } }
        else { g.strokeStyle = 'rgba(255,240,215,.55)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.stroke(); g.fillStyle = 'rgba(150,84,36,.55)'; g.beginPath(); g.arc(0, 0, 6.4, 0, 7); g.fill(); g.strokeStyle = '#7a4218'; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 0, 6, .5, 6.1); g.stroke(); g.fillStyle = '#7a4218'; [[8, 5, 1.6], [-8, 5, 1.2]].forEach(function (b) { g.beginPath(); g.arc(b[0], b[1], b[2], 0, 7); g.fill(); }); } // a coffee ring
        g.restore(); g.globalAlpha = 1;
      }
      function star(x, y, z) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - z); g.lineTo(x + z * .25, y - z * .25); g.lineTo(x + z, y); g.lineTo(x + z * .25, y + z * .25); g.lineTo(x, y + z); g.lineTo(x - z * .25, y + z * .25); g.lineTo(x - z, y); g.lineTo(x - z * .25, y - z * .25); g.fill(); }
    } };

  /* ---------- 3. Virus Buster: two-color patches, four in a row ---------- */
  var VC = [['#e8586a', '#ffb0b8'], ['#4f9bd0', '#b0dcf5'], ['#f0c02e', '#fff0a8']];
  M.games.virus = { name: 'Virus Buster', w: 400, h: 186, bg: '#8a7ab0',
    blurb: 'Line up patches to wipe out the viruses.',
    how: 'Steer each falling two-color patch. <b>Four or more of one color in a line</b>, across or down, disappear, and so do any viruses in it. Clear all 12 viruses to win. Patches fall faster as you go, and if the pile reaches the top, it’s over.',
    start: function (api) {
      var W = 8, H = 13, Z = 14, GX = 144, GY = 2, B = [], x, y, n = 0, P, next, fall = 0, st = 'play', wait = 0, over = 0, held = null, rep = 0, used = 0, BUGS = 12, TOPV = 4;
      for (y = 0; y < H; y++) { B.push([]); for (x = 0; x < W; x++) B[y].push(null); }
      var S = { B: B, W: W, H: H };
      function runs() { // every cell in a line of four or more
        var out = {};
        [[1, 0], [0, 1]].forEach(function (d) { for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var c = B[y][x], l = 0; if (!c) continue; while (B[y + d[1] * l] && B[y + d[1] * l][x + d[0] * l] && B[y + d[1] * l][x + d[0] * l].c === c.c) l++; if (l > 3) for (var i = 0; i < l; i++) out[(x + d[0] * i) + ',' + (y + d[1] * i)] = 1; } });
        return Object.keys(out);
      }
      while (n < BUGS) { x = RI(0, W - 1); y = RI(TOPV, H - 1); if (B[y][x]) continue; B[y][x] = { c: n % 3, v: 1 }; var near = 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var o = B[y + d[1]] && B[y + d[1]][x + d[0]]; if (o && o.c === n % 3) near = 1; }); if (near) B[y][x] = null; else n++; }
      var mk = function () { return { x: 3, y: 0, r: 0, a: RI(0, 2), b: RI(0, 2) }; }; next = mk(); spawn();
      function parts(p) { var h = p.r % 2 === 0, f = p.r > 1; return h ? [[p.x, p.y, f ? p.b : p.a], [p.x + 1, p.y, f ? p.a : p.b]] : [[p.x, p.y, f ? p.a : p.b], [p.x, p.y - 1, f ? p.b : p.a]]; }
      function ok(p) { return parts(p).every(function (c) { return c[0] >= 0 && c[0] < W && c[1] < H && (c[1] < 0 || !B[c[1]][c[0]]); }); }
      function spawn() { used++; P = S.P = next; next = S.next = mk(); if (!ok(P)) { over = 1; P = S.P = null; api.lose('The pile reached the top with ' + left() + ' viruses left.'); } }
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
          if (st === 'play') { if ((fall += dt) > Math.max(.4, .62 - used * .005)) // a little quicker with every patch
           { fall = 0; if (!shift(0, 1)) lock(); } return; }
          if ((wait -= dt) > 0) return;
          if (st === 'check') { var r = runs(); if (r.length) { r.forEach(function (q) { q = q.split(','); B[q[1]][q[0]].x = 1; }); st = 'pop'; wait = .28; api.sfx('chime'); } else if (sink()) { wait = .07; } else if (!left()) { over = 1; api.win('Every virus is gone.'); } else { st = 'play'; fall = 0; spawn(); } }
          else if (st === 'pop') { for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (B[y][x] && B[y][x].x) B[y][x] = null; st = 'check'; wait = .07; }
        },
        draw: function (t) {
          box(GX - 4, GY - 2, W * Z + 8, H * Z + 4, '#4a3f66', '#5f3f41'); for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { if ((x + y) % 2) rect('#544874', GX + x * Z, GY + y * Z, Z, Z); }
          function half(x, y, c, z) { z = z || Z; box(x + .5, y + .5, z - 1, z - 1, VC[c][0], '#4a3f66', 5); rect(VC[c][1], x + 3, y + 3, z - 8, 2.5); }
          for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var c = B[y][x]; if (!c) continue; var X = GX + x * Z, Y = GY + y * Z; if (c.x) { g.globalAlpha = .5 + .5 * Math.sin(t * 40); box(X + 1, Y + 1, Z - 2, Z - 2, '#fff', '#fff', 5); g.globalAlpha = 1; } else if (c.v) bug(X, Y, c.c, t + x); else half(X, Y, c.c); }
          if (P) parts(P).forEach(function (c) { if (c[1] >= 0) half(GX + c[0] * Z, GY + c[1] * Z, c[2]); });
          for (var b in BT) button(BT[b][0], BT[b][1], BT[b][2], BT[b][3], b, held && held.b === b);
          txt('NEXT', 330, 14, 11, '#fdf6ea'); half(312, 22, next.a, 18); half(330, 22, next.b, 18);
        } };
      function bug(x, y, c, t) { var w = Math.sin(t * 5) * .8; rect(VC[c][0], x + 1, y + 3 + w, 2, 2); rect(VC[c][0], x + 11, y + 3 - w, 2, 2); rect(VC[c][0], x + 1, y + 10 - w, 2, 2); rect(VC[c][0], x + 11, y + 10 + w, 2, 2); rect(VC[c][0], x + 3, y + 2, 8, 10); rect(VC[c][0], x + 2, y + 4, 10, 6); rect('#fff', x + 4, y + 5, 2.5, 3); rect('#fff', x + 7.6, y + 5, 2.5, 3); rect('#4a3f66', x + 5, y + 6, 1.5, 2); rect('#4a3f66', x + 8, y + 6, 1.5, 2); rect('#4a3f66', x + 5, y + 9.6, 4, 1); }
    } };

  /* ---------- 4. Password Recovery: five letters, six tries ---------- */
  M.games.word = { name: 'Password Recovery', w: 400, h: 184, bg: '#6f987e',
    blurb: 'Guess the forgotten five-letter password.',
    how: 'Someone forgot their password. It’s a <b>five-letter word</b>, and you get <b>six tries</b>. Green means the right letter in the right place. Yellow means the letter is in the word, but somewhere else. Stuck? Tap <b>Give up</b> to see the answer.',
    start: function (api) {
      var S = { ans: T.ANSWERS[RI(0, T.ANSWERS.length - 1)], rows: [], cur: '', key: {} }, over = 0, shake = 0, note = '', nt = 0, flash = '', ask = 0, QUIT = [328, 8, 68, 30];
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
      function quit() { // the first tap asks, the second one gives up
        if (over) return; if (ask <= 0) { ask = 3; return api.sfx('tap'); }
        over = 1; api.lose('The password was <b>“' + S.ans.toUpperCase() + '”</b>.', 'No worries');
      }
      return { s: S, type: type, score: score, quit: quit, down: function (m) { if (inside(m, [QUIT[0] - 4, 0, 80, 44])) return quit(); ask = 0; var q = keys.filter(function (z) { return inside(m, z.b); })[0]; if (q) type(q.c); }, up: function () { flash = ''; }, keyup: function () { flash = ''; },
        key: function (e) { if (/^[a-z]$/i.test(e)) type(e.toLowerCase()); else if (e === 'Backspace') type('<'); else if (e === 'Enter') type('>'); else return false; return true; },
        update: function (dt) { shake = Math.max(0, shake - dt); nt -= dt; ask -= dt; S.rows.forEach(function (r) { r.t += dt; }); api.status('Try ' + Math.min(6, S.rows.length + 1) + ' of 6'); },
        draw: function (t) {
          var Z = 30, C = ['#8a7d78', '#d39a34', '#5fa066'];
          for (var y = 0; y < 6; y++) for (var x = 0; x < 5; x++) { var r = S.rows[y], c = r ? r.w[x] : y === S.rows.length ? S.cur[x] : '', on = r && r.t > x * .12; box(4 + x * (Z + 1) + (y === S.rows.length && shake ? Math.sin(t * 60) * 2 : 0), 2 + y * Z, Z, Z - 1.5, on ? C[r.r[x]] : '#fdf6ea'); if (c) txt(c.toUpperCase(), 4 + x * (Z + 1) + Z / 2, 2 + y * Z + Z / 2 - .5, 19, on ? '#fff' : INK); }
          keys.forEach(function (q) { var v = S.key[q.c], f = v === undefined ? PAPER : C[v]; box(q.b[0] + 1, q.b[1] + (flash === q.c ? 2 : 0), q.b[2] - 2, q.b[3] - 3, q.c === '>' ? '#f7c968' : f); txt(q.c === '>' ? 'ENTER' : q.c === '<' ? 'DEL' : q.c.toUpperCase(), q.b[0] + q.b[2] / 2, q.b[1] + q.b[3] / 2 - 1, q.c === '>' ? 8.5 : q.c < 'a' ? 10 : 16, v === undefined || q.c === '>' ? INK : '#fff'); });
          txt(nt > 0 ? note : 'FIVE LETTERS', 244, 24, nt > 0 ? 13 : 11, PAPER);
          box(QUIT[0], QUIT[1], QUIT[2], QUIT[3], ask > 0 ? '#e8705c' : '#ecd3ad'); txt(ask > 0 ? 'REALLY?' : 'GIVE UP', QUIT[0] + QUIT[2] / 2, QUIT[1] + QUIT[3] / 2 + .5, 12, ask > 0 ? '#fff' : INK);
        } };
    } };

  /* ---------- 5. RAM Snake ---------- */
  M.games.snake = { name: 'RAM Snake', w: 512, h: 184, bg: '#6f987e',
    blurb: 'A hungry cable gobbles up sticks of memory.',
    how: 'Steer the cable with the <b>arrow pad</b>. You can slide your thumb around it without lifting, or swipe on the board. Eat <b>12 sticks of RAM</b> to win. The edges wrap around, so only biting yourself ends the game. It speeds up a little as you grow.',
    start: function (api) {
      var W = 25, H = 11, Z = 15.6, GX = 5, GY = 6, S = { W: W, H: H, b: [[7, 5], [6, 5], [5, 5], [4, 5]], d: [1, 0], turns: [], eat: 0, food: null }, t0 = 0, u = 1, tail = null, was = [1, 0], bite = null, over = 0, from = null, pad = null, PX = 455, PY = 112;
      function food() { do { S.food = [RI(0, W - 1), RI(0, H - 1)]; } while (S.b.some(function (c) { return c[0] === S.food[0] && c[1] === S.food[1]; })); }
      food();
      function steer(x, y) { var l = S.turns[S.turns.length - 1] || S.d; if (S.turns.length < 3 && (x !== l[0] || y !== l[1]) && (x !== -l[0] || y !== -l[1])) { S.turns.push([x, y]); api.sfx('tap'); } }
      function press(m) { // whichever way the thumb is from the middle of the pad
        var dx = m.x - PX, dy = m.y - PY; if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
        var d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u'); if (d === pad.d) return; pad.d = d; steer({ l: -1, r: 1 }[d] || 0, { u: -1, d: 1 }[d] || 0);
      }
      return { s: S, steer: steer, down: function (m) { if (m.x > 398) { pad = { id: m.id }; press(m); } else from = m; }, up: function (m) { if (pad && pad.id === m.id) pad = null; if (from && from.id === m.id) from = null; },
        move: function (m) { if (pad && pad.id === m.id) return press(m); if (!from || from.id !== m.id) return; var dx = m.x - from.x, dy = m.y - from.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 11) return; if (Math.abs(dx) > Math.abs(dy)) steer(dx > 0 ? 1 : -1, 0); else steer(0, dy > 0 ? 1 : -1); from = m; },
        key: function (e) { var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e]; if (d) steer(d[0], d[1]); return !!d; },
        update: function (dt) {
          if (over) return; api.status(S.eat + ' of 12');
          var beat = 1 / (4.4 + S.eat * .15); t0 += dt; u = Math.min(1, t0 / beat); if (t0 < beat) return; t0 -= beat; u = t0 / beat; bite = null; was = S.d;
          if (S.turns.length) S.d = S.turns.shift();
          var h = [(S.b[0][0] + S.d[0] + W) % W, (S.b[0][1] + S.d[1] + H) % H], ate = h[0] === S.food[0] && h[1] === S.food[1];
          if (S.b.slice(0, ate ? S.b.length : -1).some(function (c) { return c[0] === h[0] && c[1] === h[1]; })) { over = 1; u = 1; return api.lose('The cable tied itself in a knot after ' + S.eat + '.'); }
          S.b.unshift(h); tail = ate ? null : S.b[S.b.length - 1]; if (ate) { bite = S.food; S.eat++; api.sfx('chime'); if (S.eat > 11) { over = 1; u = 1; api.status('12 of 12'); return api.win('All that memory, gobbled up.'); } food(); } else S.b.pop();
        },
        draw: function (t) {
          box(PX - 18, PY - 18, 36, 36, '#e0b050'); [['u', 0, -1], ['d', 0, 1], ['l', -1, 0], ['r', 1, 0]].forEach(function (b) { button(PX - 18 + b[1] * 35, PY - 18 + b[2] * 35, 36, 36, b[0], pad && pad.d === b[0]); });
          txt(S.eat + ' / 12', PX, 28, 20); txt('RAM STICKS', PX, 45, 9, '#fdf6ea');
          box(GX - 3, GY - 3, W * Z + 6, H * Z + 6, '#bcd596', '#5f3f41'); g.fillStyle = '#c9dfa6'; for (var y = 0; y < H; y++) for (var x = y % 2; x < W; x += 2) g.fillRect(GX + x * Z, GY + y * Z, Z, Z);
          g.fillStyle = '#9ec07e'; for (x = 1; x < W; x += 4) g.fillRect(GX + x * Z + 6, GY + 1, 2, 2);
          function ram(f, bob) { var X = GX + f[0] * Z, Y = GY + f[1] * Z + bob; box(X - 3, Y + 2, Z + 6, 11, '#4f9088'); for (x = 0; x < 3; x++) rect(INK, X + x * 6, Y + 4, 4.4, 4); for (x = 0; x < 6; x++) rect('#ffd95a', X - .5 + x * 3, Y + 10, 1.8, 2.4); }
          ram(S.food, Math.sin(t * 5)); if (bite && u < .6) ram(bite, 0); // stays until the head really gets there
          // the cable glides from square to square: the head is on its way into the newest one, the tail is leaving the last
          var P = [S.b[0].slice()], near = function (d, n) { return d > n / 2 ? d - n : d < -n / 2 ? d + n : d; }, i, q;
          for (i = 1; i <= S.b.length; i++) { q = S.b[i] || tail; if (!q) break; P.push([P[i - 1][0] + near(q[0] - S.b[i - 1][0], W), P[i - 1][1] + near(q[1] - S.b[i - 1][1], H)]); }
          P[0] = [P[1][0] + (P[0][0] - P[1][0]) * u, P[1][1] + (P[0][1] - P[1][1]) * u];
          if (tail) { i = P.length - 1; P[i] = [P[i][0] + (P[i - 1][0] - P[i][0]) * u, P[i][1] + (P[i - 1][1] - P[i][1]) * u]; }
          P = P.map(function (p) { return [GX + (p[0] + .5) * Z, GY + (p[1] + .5) * Z]; });
          function trace() { // rounded corners
            g.beginPath(); g.moveTo(P[0][0], P[0][1]);
            for (var i = 1; i < P.length - 1; i++) {
              var a = P[i - 1], c = P[i], b = P[i + 1], la = Math.hypot(a[0] - c[0], a[1] - c[1]), lb = Math.hypot(b[0] - c[0], b[1] - c[1]), ra = Math.min(6.5, la / 2) / (la || 1), rb = Math.min(6.5, lb / 2) / (lb || 1);
              g.lineTo(c[0] + (a[0] - c[0]) * ra, c[1] + (a[1] - c[1]) * ra); g.quadraticCurveTo(c[0], c[1], c[0] + (b[0] - c[0]) * rb, c[1] + (b[1] - c[1]) * rb);
            }
            i = P.length - 1; g.lineTo(P[i][0], P[i][1]);
          }
          var A = Math.atan2(was[1], was[0]), turn = Math.atan2(S.d[1], S.d[0]) - A; if (turn > Math.PI) turn -= Math.PI * 2; if (turn < -Math.PI) turn += Math.PI * 2; A += turn * Math.min(1, u / .45);
          g.save(); g.beginPath(); g.rect(GX - 1.5, GY - 1.5, W * Z + 3, H * Z + 3); g.clip(); g.lineJoin = g.lineCap = 'round';
          [0, -1, 1].forEach(function (ox) { [0, -1, 1].forEach(function (oy) { // again on the far side while it wraps around an edge
            var X = ox * W * Z, Y = oy * H * Z; if ((ox || oy) && !P.some(function (p) { return p[0] + X > GX - 14 && p[0] + X < GX + W * Z + 14 && p[1] + Y > GY - 14 && p[1] + Y < GY + H * Z + 14; })) return;
            g.save(); g.translate(X, Y);
            trace(); g.strokeStyle = '#5a2a20'; g.lineWidth = 11; g.stroke(); g.strokeStyle = '#ffae55'; g.lineWidth = 7.5; g.stroke();
            g.lineCap = 'butt'; g.setLineDash([Z, Z]); g.lineDashOffset = Z / 2; g.strokeStyle = '#f0902f'; g.stroke(); g.setLineDash([]); g.lineCap = 'round';
            g.translate(P[0][0], P[0][1]); g.rotate(A); box(-8, -7, 14, 14, '#e8e2d4'); rect('#aab5bd', 6, -5, 4, 3); rect('#aab5bd', 6, 2, 4, 3); rect(INK, 0, -4.5, 3, 3); rect(INK, 0, 1.5, 3, 3); g.restore();
          }); });
          g.restore();
        } };
    } };

  /* ---------- 6. Catch the Signal ---------- */
  // each device: how tall the bar is, how fast the signal drifts, how often it changes its mind, how far it jumps
  var SIG = { tablet: [1, .4, 1.3, 1.5, .18], phone: [1, .37, 1.5, 1.4, .2], chrome: [2, .34, 1.7, 1.2, .22], laptop: [2, .32, 1.9, 1.1, .24], desktop: [3, .31, 2, 1.15, .24], printer: [3, .31, 2.1, 1.1, .25] };
  M.games.signal = { name: 'Catch the Signal', w: 400, h: 184, bg: '#7f9cc4',
    blurb: 'Hold the antenna on a wandering Wi-Fi signal.',
    how: '<b>Hold to raise</b> the green bar and <b>let go to lower it</b>. Keep it over the Wi-Fi signal until the device connects. Lose the signal for too long and it drops. You get a <b>random device</b> each time, and some are much more stubborn than others.',
    start: function (api) {
      var ids = Object.keys(SIG), id = ids[RI(0, ids.length - 1)], K = SIG[id], S = { id: id, y: .1, v: 0, sig: .3, to: .5, p: .4, h: K[1] }, on = false, tmr = 0, over = 0, rest = 1.2, inb = false, tick = 0;
      return { s: S, down: function () { on = true; }, up: function () { on = false; }, key: function (e) { if (e === ' ') { on = true; return true; } }, keyup: function () { on = false; }, hold: function (v) { on = v; },
        update: function (dt) {
          if (over) return; api.status(DEV[id].name + ' · ' + ['', 'Easy', 'Tricky', 'Stubborn'][K[0]]);
          S.v += (on ? 2.5 : -2.3) * dt; S.v *= Math.exp(-dt * .9); S.y += S.v * dt;
          if (S.y < 0) { S.y = 0; S.v = Math.abs(S.v) * .35; if (S.v < .08) S.v = 0; } if (S.y > 1 - S.h) { S.y = 1 - S.h; S.v = -Math.abs(S.v) * .2; }
          if ((tmr -= dt) <= 0) { tmr = K[3] * (.7 + Math.random() * .8); do { S.to = .06 + Math.random() * .88; } while (Math.abs(S.to - S.sig) < K[4]); }
          S.sig += (S.to - S.sig) * Math.min(1, dt * K[2]);
          if (rest > 0) { rest -= dt; return; }
          inb = S.sig > S.y - .015 && S.sig < S.y + S.h + .015; S.p += dt * (inb ? .06 : -.075);
          if (inb && (tick -= dt) <= 0) { tick = .22; api.blip(S.p); }
          if (S.p >= 1) { over = 1; S.p = 1; return api.win('The ' + DEV[id].name.toLowerCase() + ' is online, with full bars.'); } if (S.p <= 0) { over = 1; api.lose('The ' + DEV[id].name.toLowerCase() + ' lost the signal.'); }
        },
        draw: function (t) {
          for (var i = 0; i < 26; i++) rect(i % 3 ? '#93aed0' : '#c5d6e4', (i * 97) % 400, (i * 53) % 184, 1.5, 1.5);
          box(6, 6, 172, 172, '#5f7fa8', '#5f3f41'); g.save(); g.translate(92, 62); g.scale(.5, .5); g.translate(-250, -77); DEV[id].draw(S.p >= 1); g.restore();
          txt(DEV[id].name, 92, 117, 14); wifi(92, 154, 2, S.p >= 1 ? '#5fd07a' : '#f7c968', S.p >= 1 ? 3 : Math.floor(t * 3) % 4); txt(S.p >= 1 ? 'Online' : 'Finding a signal…', 92, 167, 10, '#e6f0f6');
          box(196, 6, 44, 172, '#4a5a78', '#5f3f41'); var L = 166, B = 175; box(199, B - (S.y + S.h) * L, 38, S.h * L, inb ? '#5fd07a' : '#3f9a5c', '#d8ffe0');
          wifi(218, B - S.sig * L + 5, 1, '#fff', 3);
          box(248, 6, 14, 172, '#4a5a78', '#5f3f41'); rect(S.p > .6 ? '#5fd07a' : S.p > .3 ? '#f7c968' : '#e8586a', 250, B - Math.max(0, S.p) * L, 10, Math.max(0, S.p) * L);
          box(284, 58, 96, 66, on ? '#e0b050' : '#f7c968'); txt(on ? 'RAISING' : 'HOLD', 332, 84, 18, INK); txt(on ? 'let go to lower' : 'to raise', 332, 105, 10.5, INK);
        } };
      function wifi(x, y, z, c, n) { g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 2.2 * z; g.lineCap = 'butt'; g.beginPath(); g.arc(x, y, 1.7 * z, 0, 7); g.fill(); for (var i = 1; i <= 3; i++) { g.globalAlpha = i <= n ? 1 : .25; g.beginPath(); g.arc(x, y, (1.5 + i * 3.6) * z, -2.3, -.84); g.stroke(); } g.globalAlpha = 1; }
    } };

  var thumbs = {};
  function thumb(id) { // a little picture of the game itself
    if (!thumbs[id]) { var G = M.games[id], c = document.createElement('canvas'), old = g; c.width = G.w; c.height = 176; g = c.getContext('2d'); g.fillStyle = G.bg; g.fillRect(0, 0, G.w, 176); g.translate(0, -4); G.start(api).draw(1); g = old; thumbs[id] = '<img class="thumb" alt="" src="' + c.toDataURL() + '">'; }
    return thumbs[id];
  }
  /* ---------- the Break Room tab ---------- */
  M.list = function (S) {
    var pr = T.prize(S), got = S.mini.day === S.day;
    return '<h2>Break room <small>' + (got ? 'Today’s prize is won. Play on for fun.' : 'First win today: ' + T.ui.money(pr.cash) + ', ' + pr.parts + ' parts and quicker feet') + '</small></h2><div class="lounge">' + T.pic(T.art.breakRoom(), 2) + '</div><div class="cards">' +
      '<div class="card cup"><h3>Fresh coffee</h3><p>' + (S.brk.cup ? 'That hit the spot. You’ll walk faster on Day ' + S.day + '.' : 'Walk 10% faster on Day ' + S.day + '. One cup a day, on the house.') + '</p><div class="row"><span></span>' + (S.brk.cup ? '<span class="owned">✓ Refreshed</span>' : '<button class="go" data-cup="1">Drink up</button>') + '</div></div>' +
      Object.keys(M.games).map(function (id) {
      var G = M.games[id], n = S.mini.wins[id] || 0;
      return '<div class="card game">' + thumb(id) + '<h3>' + G.name + '</h3><p>' + G.blurb + '</p><div class="row"><span>' + (n ? 'Won ' + n + (n === 1 ? ' time' : ' times') : 'Not won yet') + '</span><button class="go" data-mini="' + id + '">Play</button></div></div>';
    }).join('') + '</div>';
  };

  M.breakTime = function (S) { // break room level 1: a surprise game at the end of every third day
    var ids = Object.keys(M.games).filter(function (id) { return id !== S.brk.last; }), id = ids[RI(0, ids.length - 1)], pr = T.prize(S);
    T.ui.modal('<h2>Break time!</h2><p>You’ve earned one. Today it’s <b>' + M.games[id].name + '</b>. Win it for ' + T.ui.money(pr.cash) + ', ' + pr.parts + ' parts and quicker feet tomorrow. You get one try.</p>', [
      { t: 'Let’s play', f: function () { S.brk.due = 0; S.brk.last = id; T.app.save(); M.open(id, true); } }, { t: 'Skip it', f: function () { S.brk.due = 0; T.app.save(); } }]);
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
    win: function (m) { end(true, m); }, lose: function (m, head) { end(false, m, head); }
  };
  function end(won, msg, head) {
    if (!M.cur || M.over) return; M.over = true; var S = T.app.S, pr = T.prize(S), prize = '', id = M.id;
    if (won) {
      S.mini.wins[id] = (S.mini.wins[id] || 0) + 1;
      if (M.brk || S.mini.day !== S.day) { S.mini.day = S.day; S.cash += pr.cash; S.stats.earned += pr.cash; S.parts += pr.parts; S.brk.win = 1; prize = '<p><b>You win ' + T.ui.money(pr.cash) + ', ' + pr.parts + ' parts, and quicker feet on Day ' + S.day + '.</b></p>'; }
      T.app.save();
    }
    T.sfx(won ? 'fanfare' : 'sigh');
    var open = id; setTimeout(function () { if (M.id !== open || !M.cur) return; T.ui.modal('<h2>' + (head || (won ? 'You did it!' : 'So close')) + '</h2><p>' + msg + '</p>' + prize, M.brk ? [{ t: 'Back to work', f: M.close }] : [{ t: won ? 'Play again' : 'Try again', f: function () { begin(open); } }, { t: 'Break room', f: M.close }], won ? 'party' : ''); }, won ? 500 : 700);
  }
  function begin(id) { M.id = id; M.over = false; M.paused = false; M.cur = M.games[id].start(api); size(); }
  M.open = function (id, brk) {
    M.brk = !!brk;
    var G = M.games[id]; T.app.screen = 'mini'; T.ui.show(['mini']); $('m-name').textContent = G.name; api.status(''); begin(id); M.paused = true; run++; last = 0; loop.n = run; requestAnimationFrame(loop);
    T.ui.modal('<h2>' + G.name + '</h2><p>' + G.how + '</p>', [{ t: 'Start', f: function () { M.paused = false; } }, { t: brk ? 'Skip it' : 'Back', f: M.close }]);
  };
  M.close = function () { M.cur = null; M.id = null; run++; if (!M.brk) T.ui.tab = 'play'; T.app.screen = 'hub'; T.ui.hub(); };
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
