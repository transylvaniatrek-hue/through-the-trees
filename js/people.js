/* The people, drawn in the 16-bit style: two dots to every world unit, dark outlines, bright shaded clothes.
   Colors come from LOOK in art.js. A figure is 76 x 98 dots, feet at y 88, middle at x 38. */
(function () {
  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rgb(h) { if (Array.isArray(h)) return h; if (h[0] === 'r') return h.match(/[\d.]+/g).slice(0, 3).map(Number); if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; var n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  function mul(c, k) { c = rgb(c); return k <= 1 ? c.map(function (v, i) { return Math.round(v * (k + (i === 2 ? (1 - k) * .22 : 0))); }) : c.map(function (v) { return Math.round(v + (255 - v) * (k - 1)); }); }
  T.grade = function (im) { // richer, slightly deeper colors for everything painted
    var a = im.data, i, n, L, q = [1.015, 1, 1];
    for (i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; L = a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11; for (n = 0; n < 3; n++) a[i + n] = (L + (a[i + n] - L) * 1.2) * q[n] - 6; }
    return im;
  };
  function edge(im) { // a dark line around the whole figure
    var w = im.width, h = im.height, a = im.data, src = new Uint8Array(w * h), x, y, i;
    for (i = 0; i < src.length; i++) src[i] = a[i * 4 + 3] ? 1 : 0;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = y * w + x; if (src[i] || !((x && src[i - 1]) || (x < w - 1 && src[i + 1]) || (y && src[i - w]) || (y < h - 1 && src[i + w]))) continue; a[i * 4] = 32; a[i * 4 + 1] = 23; a[i * 4 + 2] = 34; a[i * 4 + 3] = 255; }
    return im;
  }
  // proportions: head, body, arms and legs, then where the face sits
  var P = { hw: 14, hh: 13.5, ov: 3, bw: 11.5, bh: 24, lh: 20, lw: 8, lg: 4.8, st: 3, al: 18, aw: 6.4, taper: .04, tall: 4, ey: .14, ex: .42, ew: 3, eh: 5, my: .6, shine: 1 };
  T.figure = function (L, dir, pose, f, face) {
    var W = 76, H = 98, im = new ImageData(W, H), a = im.data, cx = 38, clip = null;
    function dot(x, y, c) { if (x < 0 || y < 0 || x >= W || y >= H || (clip && !clip(x, y))) return; var i = (y * W + x) * 4; a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; a[i + 3] = 255; }
    var hit = new Uint8Array((W + 12) * (H + 12)), Q = W + 12; // room around the edge, so shading can look past it
    function shape(col, fn, flat) {
      var c = rgb(col), d = mul(c, .7), l = mul(c, 1.24), b = fn.b || [0, 0, W, H], x0 = Math.max(0, Math.floor(b[0]) - 1), y0 = Math.max(0, Math.floor(b[1]) - 1), x1 = Math.min(W, Math.ceil(b[2]) + 1), y1 = Math.min(H, Math.ceil(b[3]) + 1), x, y, i;
      if (!flat) hit.fill(0);
      for (y = y0; y < y1; y++) for (x = x0; x < x1; x++) if (fn(x, y)) { if (flat) dot(x, y, c); else hit[(y + 6) * Q + x + 6] = 1; }
      if (flat) return;
      for (y = y0; y < y1; y++) for (x = x0; x < x1; x++) { // light from the upper left, with a speckled edge to the shadow
        i = (y + 6) * Q + x + 6; if (!hit[i]) continue;
        dot(x, y, !hit[i + 2 * Q + 2] ? d : !hit[i - Q - 1] ? l : col !== skin && (x + y) & 1 && !hit[i + 5 * Q + 5] ? d : c);
      }
    }
    function E(x0, y0, rx, ry) { var q = function (x, y) { var u = (x + .5 - x0) / rx, v = (y + .5 - y0) / ry; return u * u + v * v <= 1; }; q.b = [x0 - rx, y0 - ry, x0 + rx, y0 + ry]; return q; }
    function R(x0, y0, w, h, r) { r = r === undefined ? 2 : r; var q = function (x, y) { x += .5; y += .5; if (x < x0 || y < y0 || x > x0 + w || y > y0 + h) return false; var dx = Math.max(x0 + r - x, x - x0 - w + r, 0), dy = Math.max(y0 + r - y, y - y0 - h + r, 0); return dx * dx + dy * dy <= r * r + .3; }; q.b = [x0, y0, x0 + w, y0 + h]; return q; }
    function px(col, x, y, w, h) { var c = rgb(col); x = Math.round(x); y = Math.round(y); for (var j = 0; j < (h || 1); j++) for (var i = 0; i < (w || 1); i++) dot(x + i, y + j, c); }
    var or = function () { var F = [].slice.call(arguments), q = function (x, y) { for (var i = 0; i < F.length; i++) if (F[i](x, y)) return true; return false; }; if (F.every(function (o) { return o.b; })) q.b = [0, 1, 2, 3].map(function (n) { return Math[n < 2 ? 'min' : 'max'].apply(null, F.map(function (o) { return o.b[n]; })); }); return q; };
    var back = dir === 'b', side = dir === 'r', sit = pose === 'sit', walk = pose === 'walk', tall = L.tall ? P.tall : 0;
    var lh = (sit ? Math.min(P.lh, 15) : P.lh) + (sit ? 0 : tall), fy = 88, up = walk && f % 2 ? 1 : 0, lt = fy - lh, tt = lt - P.bh + 2 - up, hw = P.hw, hh = P.hh, hy = tt - hh + P.ov;
    var skin, h; skin = [['#fbd3b4'], ['#e8b088'], ['#c58a5e'], ['#8d5a3c'], ['#f6c9a0'], ['#dfac84']][L.skin][0]; h = L.hair; var bw = P.bw - (L.fem ? 1 : 0), st = L.style;
    // hair that falls behind
    var hb = [];
    if (st === 'long') hb.push(R(cx - hw - 1, hy - 2, hw * 2 + 2, hh + P.bh * .55, 5));
    if (st === 'bob') hb.push(R(cx - hw - 2, hy - 3, hw * 2 + 4, hh + 5, 5));
    if (st === 'afro') hb.push(E(cx, hy - 3, hw + 5, hh + 4));
    if (st === 'curly' || st === 'wavy') { (st === 'wavy' ? [[0, 0], [.35, 1], [.7, 0], [1.02, 1], [1.36, 0], [1.7, 1], [2.02, 0]] : [[0, 0], [.35, 1], [.7, 0], [1.02, 1], [1.32, 0]]).forEach(function (q) { [-1, 1].forEach(function (s) { hb.push(E(cx + s * (hw - 1 + q[1] * 1.6), hy - hh * .25 + q[0] * (hh * .72 + 3), 5.4, 5.8)); }); }); hb.push(R(cx - hw, hy, hw * 2, hh * (st === 'wavy' ? 1.5 : 1) + 3, 4)); }
    if (st === 'pony' && !back) { var ps = side ? -1 : 1; hb.push(E(cx + ps * (hw + 2), hy + 1, 4.5, 6), E(cx + ps * (hw + 3), hy + 8, 4, 7), E(cx + ps * (hw + 2), hy + 14, 2.6, 5)); }
    if (hb.length) shape(mul(h, .86), or.apply(null, hb));
    if (st === 'bun') { shape(h, E(cx, hy - hh - 2, L.fem ? 6 : 5, L.fem ? 5 : 4.5)); if (L.fem) px('#a56bc8', cx - 4, hy - hh + 1, 8, 2); }
    // legs
    var lw = P.lw, g1 = cx - P.lg - lw / 2, g2 = cx + P.lg - lw / 2, r1 = walk && f === 1 ? 4 : 0, r2 = walk && f === 3 ? 4 : 0, leg = L.fem ? skin : L.pants;
    if (side && walk && f % 2) { g1 -= L.fem ? 1 : P.st; g2 += L.fem ? 1 : P.st; r1 = f === 3 ? 3 : 0; r2 = f === 1 ? 3 : 0; }
    if (sit) { shape(L.fem ? L.skirt : L.pants, R(cx - bw + 1, lt - 3, bw * 2 - 2, 9, 3)); }
    [[g1, r1, 1], [g2, r2, 0]].forEach(function (q) { var W0 = L.fem ? lw - 1.5 : lw, x = q[0] + (lw - W0) / 2; shape(q[2] && side ? mul(leg, .86) : leg, R(x, lt - 1, W0, lh - 1 - q[1], 1.5)); shape(L.shoes, R(x - (side ? 0 : .8), fy - 5 - q[1], W0 + (side ? 2.5 : 1.6), 5, 2)); });
    if (L.fem && !sit) shape(L.skirt, function (x, y) { var t = (y - lt + 5) / (lh * .5 + 5); return t >= 0 && t <= 1 && Math.abs(x + .5 - cx) <= bw - 1 + t * 1.2; });
    // arm on the far side when walking sideways
    var al = P.al, aw = P.aw, sw = walk ? (f === 1 ? 2 : f === 3 ? -2 : 0) : 0, sl = L.shirtLo && L.shirtLo[0] === '#' ? L.shirtLo : mul(L.shirt, .84);
    // torso
    var tor = function (x, y) { var t = (y + .5 - tt) / (P.bh + 1); if (t < 0 || t > 1) return false; var w = bw * (t < .16 ? .74 + t * 1.6 : 1) * (L.fem ? 1 - .16 * Math.sin(Math.min(1, t * 1.15) * Math.PI) : 1 - P.taper * t); if (side) w *= .84; return Math.abs(x + .5 - cx) <= w; };
    shape(L.blazer || L.shirt, tor); clip = tor;
    var B = P.bh, Y = function (v) { return tt + B * v; }, U = function (u) { return cx + bw * u; }, sx = side ? 3 : 0;
    if (!L.hood && !L.keffi && !back) { shape(skin, E(cx + sx, tt, 4, 3.6), 1); }
    if (L.plaid) { var pl = function (x0, w) { for (var i = 0; i < w; i += 5) px(L.plaid[0], x0 + i, tt, 1, B + 2); }; pl(cx - bw + 1, bw * 2); [.2, .55, .85].forEach(function (v) { px(L.plaid[0], cx - bw, Y(v), bw * 2, 1); }); px(L.plaid[1], cx - bw, Y(.38), bw * 2, 1); px(L.plaid[1], cx - bw, Y(.7), bw * 2, 1);
      if (!back) { shape(L.tee, R(cx - 4 + sx, tt - 2, 8, B + 6, 0)); px('#c9d3e6', cx - 2 + sx, Y(.32), 5, 1); px(L.print, cx - 4 + sx, Y(.52), 8, 2); px(L.print, cx - 2 + sx, Y(.52) + 3, 6, 1); shape(skin, E(cx + sx, tt, 3.4, 2.8), 1); shape(mul(L.shirt, .84), R(cx - 7 + sx, tt - 1, 3, 6, 1)); shape(mul(L.shirt, .84), R(cx + 4 + sx, tt - 1, 3, 6, 1)); } }
    if (L.blazer) { if (!back) { shape(L.blouse, function (x, y) { return Math.abs(x + .5 - cx - sx) < 4.6 - (y - tt) * 4.6 / (B * .62); }, 1); shape(skin, E(cx + sx, tt, 3, 3.6), 1); var ld = mul(L.blazer, .78); for (var i = 0; i < B * .6; i++) { var o = 5 - i * 5 / (B * .6); px(ld, cx + sx - o - 1.5, tt + i, 2); px(ld, cx + sx + o, tt + i, 2); } px('#ffcf3f', cx + sx - .5, Y(.72), 2, 2); if (L.chain) { px('#ffcf3f', cx - 2 + sx, tt + 4, 4); px('#ffcf3f', cx - 3 + sx, tt + 3); px('#ffcf3f', cx + 2 + sx, tt + 3); } else px(L.blouse, U(-.72), Y(.3), 4, 2); } }
    if (L.hood) { shape(mul(L.shirt, .78), E(cx, tt + 1, bw * .82, back ? B * .4 : 5)); if (!back) { shape('#c9d3dc', E(cx + sx, tt, 3.4, 3), 1); px(mul(L.shirt, 1.4), cx - 4 + sx, tt + 5, 1, 4); px(mul(L.shirt, 1.4), cx + 3 + sx, tt + 5, 1, 4); } }
    if (L.cat && !back) { var ky = Y(.6), kx = cx + sx; px(L.cat, kx - 5, ky - 2, 2, 3); px(L.cat, kx + 3, ky - 2, 2, 3); shape(L.cat, E(kx, ky + 2, 5.4, 3.6), 1); px(L.shirt, kx - 3, ky + 1, 1, 2); px(L.shirt, kx + 2, ky + 1, 1, 2); px(L.cat, kx - 8, ky + 5, 16, 1); }
    if (L.jacket) { if (!back) { shape(L.tee, R(cx - 5 + sx, tt - 2, 10, B + 6, 0)); px(mul(L.jacket, 1.25), cx - 6 + sx, tt, 1, B); px(mul(L.jacket, 1.25), cx + 5 + sx, tt, 1, B); px('#ffcf3f', U(.7), Y(.35), 3, 2); } else { px('#ffcf3f', cx - 1, Y(.4), 2, 8); px('#ffcf3f', cx - 4, Y(.4) + 2, 8, 2); px('#ffcf3f', cx - 3, Y(.4) + 5, 6, 1); } }
    if (L.leaf && !back) { [[-5, 0], [-4, 2], [-3, 3], [4, 0], [3, 2], [2, 3]].forEach(function (q) { px('#e8c04a', cx + q[0] + sx, tt + q[1] + 1); }); shape('#ffd95a', E(cx + sx, tt + 7, 2.8, 3.4), 1); px('#c9922e', cx + sx, tt + 6, 1, 6); }
    if (L.cardigan && !back) { px('#f4efe4', cx - 3 + sx, tt, 7, B + 2); px('#cfc6b4', cx + sx, Y(.35), 1, 1); px('#cfc6b4', cx + sx, Y(.65), 1, 1); }
    if (L.tie && !back) { px('#f4efe4', cx - 3 + sx, tt, 7, B * .5); px(L.tie, cx - 1 + sx, tt + 2, 3, B * .66); px(mul(L.tie, .8), cx - 1 + sx, tt + 2, 3, 2); }
    if (L.vest) { px(L.vest, cx - bw, tt, 6, B + 2); px(L.vest, cx + bw - 6, tt, 6, B + 2); if (back) px(L.vest, cx - bw, tt, bw * 2, B + 2); }
    if (L.pack) { if (back) shape(L.pack, R(cx - bw + 1, tt + 1, bw * 2 - 2, B - 2, 4)); else { px(L.pack, cx - bw + 3, tt, 3, B * .7); px(L.pack, cx + bw - 6, tt, 3, B * .7); } }
    clip = null;
    // arms
    function arm(s, dy, near) { var x = cx + s * (bw + aw * .22) - aw / 2, c = near ? L.blazer || L.shirt : sl; if (side) x = cx - aw / 2 + dy; shape(c, R(x, tt + 2, aw, al - (side ? 0 : dy * .8), aw * .45)); if (L.plaid) { px(L.plaid[0], x + 1, tt + 2 + al * .35, aw - 1, 1); px(L.plaid[0], x + 1, tt + 2 + al * .7, aw - 1, 1); } shape(skin, E(x + aw / 2, tt + 2 + al - (side ? 0 : dy * .8), aw * .52, aw * .5)); }
    if (pose === 'hold') { [-1, 1].forEach(function (s) { shape(sl, R(cx + s * (bw + aw * .2) - aw / 2, tt + 2, aw, B * .5, aw * .45)); shape(L.blazer || L.shirt, R(cx + (s < 0 ? -bw - 1 : 5), tt + B * .42, bw - 4, aw * .9, 2)); shape(skin, E(cx + s * 6, tt + B * .42 + aw * .45, aw * .5, aw * .5)); }); }
    else if (pose === 'cheer') [-1, 1].forEach(function (s) { var x = cx + s * (hw + 5); shape(L.blazer || L.shirt, R(cx + s * (bw + 3.5) - 5, tt + 1, 10, aw, 2)); shape(L.blazer || L.shirt, R(x - aw / 2, tt - al * .75, aw, al * .75 + aw, aw * .45)); shape(skin, E(x, tt - al * .75 - 1, aw * .54, aw * .54)); });
    else if (side) arm(1, sw * 1.2, 1); else { arm(-1, sw, 0); arm(1, -sw, 0); }
    if (L.keffi) { var ks = L.keffi; shape(ks[0], or(E(cx, tt + 1, bw * .86, 5), back ? E(cx, tt + 2, 4, 4) : function (x, y) { var t = (y - tt) / (B * .72); return t >= 0 && t < 1 && x - cx - 1 > -7 * (1 - t) && x - cx - 1 < 8 * (1 - t * .55); })); for (var yy = tt - 3; yy < tt + B * .68; yy += 3) for (var xx = cx - 9 + (yy / 3 & 1 ? 0 : 2); xx < cx + 10; xx += 4) { var ii = (Math.round(yy) * W + xx) * 4, kc = rgb(ks[0]); if (Math.abs(a[ii] - kc[0]) < 40 && Math.abs(a[ii + 1] - kc[1]) < 45 && Math.abs(a[ii + 2] - kc[2]) < 40) px(ks[1], xx, yy, 2, 1); } }
    if (L.scarf) { shape(L.scarf, E(cx, tt + 1, bw * .75, 3.6)); if (!back) shape(L.scarf, R(cx + 3, tt + 2, 4, B * .55, 1)); }
    // head
    var head = E(cx, hy, hw, hh), ex = side ? hw * .26 : 0, ey = hy + hh * P.ey, dx = hw * P.ex;
    if (!back) {
      shape(skin, side ? E(cx, hy + hh * .12, hw, hh * .88) : or(E(cx - hw + .5, hy + hh * .2, 2.6, 3.2), E(cx + hw - .5, hy + hh * .2, 2.6, 3.2)));
      shape(skin, head);
      if (L.stubble) shape(mul(skin, .84), function (x, y) { return head(x, y) && y > ey + hh * .36 && !E(cx + ex, ey + hh * .4, 3.6, 2.6)(x, y); }, 1);
      if (L.beard) { var bd = function (x, y) { return (head(x, y) || E(cx, hy + hh * .72, hw * .72, hh * (L.full ? .62 : .42))(x, y)) && (y > ey + hh * .3 || (Math.abs(x + .5 - cx) > hw * .78 && y > ey - 1)) && !E(cx + ex, ey + hh * .24, hw * .5, hh * .16)(x, y); }; shape(L.beard, bd); }
      // eyes
      [-1, 1].forEach(function (s) {
        var x = Math.round(cx + ex + s * dx - P.ew / 2 + (side && s > 0 ? -hw * .1 : 0)), y = Math.round(ey - P.eh / 2), dk = '#33222c';
        if (L.shades) return;
        if (face === 'happy') { for (var i = 0; i < P.ew + 1; i++) px(dk, x + i, y + P.eh * .4 + Math.abs(i - P.ew / 2) * .8, 1, 1); return; }
        px(dk, x, y, P.ew, P.eh); px('#fff', x, y, 1, 2); px('#fff', x + (s < 0 ? -1 : P.ew), y + 1, 1, P.eh - 2); px(mul(h, .8), x - 1, y - 3, P.ew + 2, 1);
        if (L.fem) px(dk, s < 0 ? x - 1 : x + P.ew, y);
        if (face === 'angry') { px(dk, x - (s < 0 ? 1 : 0), y - 3 + (s < 0 ? 0 : 1), P.ew, 1); px(dk, s < 0 ? x + P.ew - 1 : x - 1, y - 2, 2, 1); }
      });
      px(mul(skin, .8), cx + ex + (side ? 2 : 0) - .5, ey + hh * .22, 2, 1);
      var my = Math.round(ey + hh * P.my), mc = L.lips || (L.beard ? '#d98a7c' : '#a3463f'), mx = Math.round(cx + ex);
      if (face === 'happy') { px('#8f2f33', mx - 3, my, 6, 2); px('#e8707a', mx - 2, my + 2, 4, 1); } else if (face === 'angry') { px(mc, mx - 2, my, 4, 1); px(mc, mx - 3, my + 1); px(mc, mx + 2, my + 1); }
      else { px(mc, mx - 3, my); px(mc, mx - 2, my + 1, 4, 1); px(mc, mx + 2, my); }
      if (L.specs || L.glasses) { var gc = L.specs || '#5a4a5a', gw = P.ew + 4, gh = P.eh + 3; [-1, 1].forEach(function (s) { var x = Math.round(cx + ex + s * dx - gw / 2 + (side && s > 0 ? -hw * .1 : 0)), y = Math.round(ey - gh / 2); px(gc, x, y, gw, 1); if (!L.stubble) px(gc, x + 1, y + gh - 1, gw - 2, 1); px(gc, x, y, 1, gh - 1); px(gc, x + gw - 1, y, 1, gh - 1); }); px(gc, cx + ex - 1, ey - 1, 3, 1); }
      if (L.shades) { var s0 = Math.round(cx + ex - dx - P.ew / 2 - 2), sw0 = Math.round(dx * 2 + P.ew + 4), sh = Math.max(5, P.eh); px('#1b1724', s0, ey - sh / 2, sw0, 2); [-1, 1].forEach(function (s) { shape('#1b1724', R(cx + ex + s * dx - P.ew / 2 - 1.5, ey - sh / 2, P.ew + 3, sh, 2), 1); px('#6fd0e8', cx + ex + s * dx - P.ew / 2, ey - sh / 2 + 2, 2, 1); }); }
      if (L.fem) [-1, 1].forEach(function (s) { px(L.fem, cx + s * hw - 1, hy + hh * .52, 2, 3); });
    }
    // hair over the top
    var cap = E(cx, hy - 1, hw + 1.4, hh + 1), top = function (x, y) { return cap(x, y); }, line;
    if (back) line = function (x) { return hy + hh * (st === 'short' || st === 'cap' || st === 'quiff' || L.fem ? .55 : 1.2) - Math.pow((x - cx) / hw, 2) * 2; };
    else line = function (x) {
      var u = (x + .5 - cx - ex * .5) / hw, v = Math.abs(u), side0 = v > .84 ? .22 : 0;
      if (L.fem) return hy + hh * (v > .86 ? .5 : -.62 + (.75 - u) * .26);
      if (st === 'quiff') return hy + hh * (v > .84 ? .1 : -.52);
      if (st === 'wavy' || st === 'pony') return hy + hh * (v > .84 ? .16 : -.62 + v * .2);
      if (st === 'long' || st === 'bob') return hy + hh * (v > .8 ? .6 : -.34 - (u > .1 ? .16 : 0));
      if (st === 'curly') return hy + hh * (v > .78 ? .3 : -.34) + ((Math.round(x / 3)) & 1);
      return hy + hh * (side0 ? side0 : -.4 + (u > .2 ? -.12 : 0));
    };
    shape(h, function (x, y) { return top(x, y) && y < line(x); });
    if (st === 'quiff') shape(h, or(E(cx + 2, hy - hh * .82, hw * .8, hh * .34), E(cx + hw * .35, hy - hh * .98, hw * .5, hh * .22)));
    if (st === 'curly') [[-.7, -.62], [-.25, -.86], [.25, -.86], [.7, -.62], [-.95, -.2], [.95, -.2]].forEach(function (q) { shape(h, E(cx + q[0] * hw, hy + q[1] * hh, 4.6, 4.2)); });
    if (!L.beanie && st !== 'cap' && !L.beret) shape(L.hi || mul(h, 1.24), function (x, y) { var u = (x - cx) / hw; return top(x, y) && Math.abs(u) < .62 && Math.abs(y - (hy - hh * .74 + u * u * hh * .4)) < P.shine && (x % 5 !== 0); }, 1);
    if (back) {
      if (st === 'long') shape(h, R(cx - hw, hy, hw * 2, hh + B * .5, 5));
      if (st === 'wavy' || st === 'curly') { shape(h, or.apply(null, hb)); for (i = 0; i < 12; i++) shape(i % 2 ? L.hi : mul(h, .76), E(cx - hw + 4 + i * 7 % (hw * 2 - 6), hy + 1 + i * 5 % (hh * 1.3), 2.6, 1.3), 1); }
      if (st === 'pony') { shape(h, or(E(cx, hy + hh * .5, 5, 7), E(cx, hy + hh * .5 + 9, 4, 8))); px('#e0483c', cx - 3, hy + 1, 6, 2); }
    } else {
      if (st === 'long') [-1, 1].forEach(function (s) { shape(h, R(cx + s * (hw - 1) - 2.5, hy, 5, hh + B * .35, 2)); });
      if (st === 'wavy' || st === 'curly') [-1, 1].forEach(function (s) { (st === 'wavy' ? [0, 1, 2, 3, 4] : [0, 1, 2]).forEach(function (q) { shape(q === 1 ? L.hi || h : h, E(cx + s * (hw + (q & 1 ? 1.4 : -.4)), hy + hh * .35 + q * hh * .5, 3.8, 4.4)); }); });
      if (st === 'pony') px('#e0483c', cx + (side ? -1 : 1) * (hw - 1) - 2, hy - 4, 4, 2);
      if (L.fem) [-1, 1].forEach(function (s) { px(h, cx + s * (hw - .5) - 1, hy - 2, 2, hh * .5); });
    }
    if (L.beanie) { shape(L.beanie, function (x, y) { return E(cx, hy - 2, hw + 2, hh + 3)(x, y) && y < hy - hh * .36; }); shape(mul(L.beanie, 1.18), R(cx - hw - 2, hy - hh * .5, hw * 2 + 4, 5, 2)); for (i = -hw; i < hw + 2; i += 3) px(mul(L.beanie, .78), cx + i, hy - hh * .5 + 1, 1, 3); }
    if (st === 'cap') { shape(L.cap, function (x, y) { return E(cx, hy - 2, hw + 2, hh + 2)(x, y) && y < hy - hh * .34; }); if (!back) shape(mul(L.cap, .78), R(cx - hw * .8 + ex, hy - hh * .42, hw * 1.6 + 2, 4, 2)); }
    if (L.beret) { shape(L.beret, E(cx - 2, hy - hh * .82, hw + 2, hh * .4)); px(mul(L.beret, .7), cx - 2, hy - hh * 1.25, 2, 3); }
    if (L.phones) { shape(L.phones, function (x, y) { return E(cx, hy - 1, hw + 3.4, hh + 3.4)(x, y) && !E(cx, hy - 1, hw + 1, hh + 1)(x, y) && y < hy; }); [-1, 1].forEach(function (s) { shape(L.phones, R(cx + s * (hw + 1.5) - 3, hy - 3, 6, 10, 2.5)); }); }
    var c = mk(W, H); c.getContext('2d').putImageData(T.grade(edge(im)), 0, 0);
    c.r = 2; c.ox = c.oy = 6; c.w = 26; return c;
  };
})();
