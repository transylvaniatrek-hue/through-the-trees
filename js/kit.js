/* A small pixel-drawing kit: one dot to every world unit. Shapes are little tests, "is this dot inside?",
   that can be joined and cut; S() paints one with a brown outline, a lit top edge and a shaded lower right. */
(function () {
  var hexes = {}, OL = '#5f3f41';
  function rgb(h) { if (Array.isArray(h)) return h; if (hexes[h]) return hexes[h]; var s = h.slice(1); if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2]; var n = parseInt(s, 16); return (hexes[h] = [n >> 16, n >> 8 & 255, n & 255]); }
  function mix(a, b, t) { a = rgb(a); b = rgb(b); return a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }); }
  function dk(c, t) { return mix(c, '#6a3b4a', t === undefined ? .2 : t); }
  function lt(c, t) { return mix(c, '#fff3d8', t === undefined ? .3 : t); }
  function shape(b, t) { t.b = b; return t; }
  // rectangle with r dots cut from each corner; ellipse, turned by deg; polygon
  function R(x, y, w, h, r) { r = r || 0; var x1 = x + w, y1 = y + h; return shape([x, y, x1, y1], function (i, j) { if (i < x || j < y || i >= x1 || j >= y1) return false; return !r || Math.min(i - x, x1 - 1 - i) + Math.min(j - y, y1 - 1 - j) >= r; }); }
  function E(cx, cy, rx, ry, deg) { var m = Math.max(rx, ry), t = (deg || 0) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), a = deg ? m : rx, d = deg ? m : ry; return shape([Math.floor(cx - a), Math.floor(cy - d), Math.ceil(cx + a) + 1, Math.ceil(cy + d) + 1], function (x, y) { x -= cx; y -= cy; var u = (x * c + y * s) / rx, v = (y * c - x * s) / ry; return u * u + v * v <= 1; }); }
  function P(q) {
    var X = q.map(function (p) { return p[0]; }), Y = q.map(function (p) { return p[1]; });
    return shape([Math.floor(Math.min.apply(0, X)), Math.floor(Math.min.apply(0, Y)), Math.ceil(Math.max.apply(0, X)) + 1, Math.ceil(Math.max.apply(0, Y)) + 1], function (x, y) {
      var on = false, i, a, b; y += .01;
      for (i = 0; i < q.length; i++) { a = q[i]; b = q[(i + 1) % q.length]; if (a[1] === b[1] || y < Math.min(a[1], b[1]) || y >= Math.max(a[1], b[1])) continue; if (x <= (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]) + a[0]) on = !on; }
      return on;
    });
  }
  function or() { var F = [].concat.apply([], arguments); return shape([0, 1, 2, 3].map(function (n) { return Math[n < 2 ? 'min' : 'max'].apply(null, F.map(function (f) { return f.b[n]; })); }), function (x, y) { for (var i = 0; i < F.length; i++) if (F[i](x, y)) return true; return false; }); }
  function and(a, t) { return shape(a.b, function (x, y) { return a(x, y) && t(x, y); }); }
  function cut(a, t) { return shape(a.b, function (x, y) { return a(x, y) && !t(x, y); }); }
  function grow(a, n) { n = n || 1; return shape([a.b[0] - n, a.b[1] - n, a.b[2] + n, a.b[3] + n], function (x, y) { return a(x, y) || a(x - n, y) || a(x + n, y) || a(x, y - n) || a(x, y + n); }); }

  function Kit(w, h, ox, oy) { this.w = w; this.h = h; this.ox = ox || 0; this.oy = oy || 0; this.a = new Uint8ClampedArray(w * h * 4); }
  var K = Kit.prototype;
  K.dot = function (x, y, c) { x -= this.ox; y -= this.oy; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; var i = (y * this.w + x) * 4, a = this.a; a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; a[i + 3] = 255; };
  K.f = function (s, col) {
    var c = rgb(col), b = s.b, x0 = Math.max(b[0], this.ox), y0 = Math.max(b[1], this.oy), x1 = Math.min(b[2], this.ox + this.w), y1 = Math.min(b[3], this.oy + this.h), x, y;
    for (y = Math.floor(y0); y < y1; y++) for (x = Math.floor(x0); x < x1; x++) if (s(x, y)) this.dot(x, y, c);
    return s;
  };
  K.r = function (col, x, y, w, h) { var c = rgb(col), i, j; x = Math.round(x); y = Math.round(y); w = Math.round(w || 1); h = Math.round(h || 1); for (j = Math.max(y, this.oy); j < Math.min(y + h, this.oy + this.h); j++) for (i = Math.max(x, this.ox); i < Math.min(x + w, this.ox + this.w); i++) this.dot(i, j, c); };
  K.px = function (col) { var c = rgb(col); for (var i = 1; i < arguments.length; i += 2) this.dot(arguments[i], arguments[i + 1], c); };
  K.S = function (s, col, o) {
    o = o || {}; var line = o.line === undefined ? OL : o.line, n = o.n || 1, b = s.b, x0 = b[0] - 2, y0 = b[1] - 2, w = b[2] - b[0] + 5, h = b[3] - b[1] + 6 + n, m = new Uint8Array(w * h), x, y, i;
    var c = rgb(col), d = dk(col, o.d === undefined ? .2 : o.d), l = lt(col, o.l === undefined ? .3 : o.l); if (line) line = rgb(line);
    for (y = b[1]; y < b[3]; y++) for (x = b[0]; x < b[2]; x++) if (s(x, y)) m[(y - y0) * w + x - x0] = 1;
    for (y = 1; y < h - 1 - n; y++) for (x = 1; x < w - 1; x++) {
      i = y * w + x;
      if (m[i]) this.dot(x + x0, y + y0, !m[i - w] && m[i + 1] ? l : !m[i + 1 + n * w] ? d : c);
      else if (line && (m[i - 1] || m[i + 1] || m[i - w] || m[i + w])) this.dot(x + x0, y + y0, line);
    }
    return s;
  };
  K.art = function (x, y, rows, pal) { for (var j = 0; j < rows.length; j++) for (var i = 0; i < rows[j].length; i++) if (pal[rows[j][i]]) this.dot(x + i, y + j, rgb(pal[rows[j][i]])); };
  K.put = function (q, x, y, flip) { for (var j = 0; j < q.h; j++) for (var i = 0; i < q.w; i++) { var n = (j * q.w + (flip ? q.w - 1 - i : i)) * 4; if (q.a[n + 3]) this.dot(x + i, y + j, [q.a[n], q.a[n + 1], q.a[n + 2]]); } };
  K.shadow = function (cx, cy, rx, ry, col) { this.f(E(cx, cy, rx, ry || 2.4), col || '#d6ae85'); };
  K.canvas = function () { var c = document.createElement('canvas'); c.width = this.w; c.height = this.h; c.getContext('2d').putImageData(new ImageData(this.a, this.w, this.h), 0, 0); c.w = this.w; c.r = 1; c.kit = this; return c; };
  T.kit = { Kit: Kit, R: R, E: E, P: P, or: or, and: and, cut: cut, grow: grow, shape: shape, mix: mix, dk: dk, lt: lt, rgb: rgb, OL: OL };
})();
