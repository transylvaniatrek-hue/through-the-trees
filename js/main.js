/* Puts it together: saving, input, the frame loop. */
(function () {
  var KEY = 'through-the-trees.save.1', PREF = 'through-the-trees.sound', $ = function (id) { return document.getElementById(id); };
  var V = T.view, U = T.ui, app = T.app = { S: null, screen: 'title', paused: false, focus: null, card: null }, memory = null, canSave = true;

  /* ---------- saving ---------- */
  function valid(S) { return S && S.v === 1 && S.lv && Array.isArray(S.shelf) && typeof S.cash === 'number' && typeof S.day === 'number'; }
  function repair(S) { // older saves gain anything added later
    var N = T.newGame(), k; for (k in N) if (!(k in S)) S[k] = N[k];
    for (k in N.lv) if (!(k in S.lv)) S.lv[k] = N.lv[k];
    T.OLD_ART.forEach(function (cost, i) { var a = 'art' + (i + 1); if (S.lv[a]) { S.cash += cost; S.refund = (S.refund || 0) + cost; } delete S.lv[a]; }); // wall art went with the old look
    if (S.R && !S.R.spa) { S.R.spa = []; S.R.notes = []; S.R.help = S.R.helped = S.R.gifts = 0; } // a day saved before the Tech Spa existed
    if (S.R && S.lv.spa) S.R.spa.forEach(function (c) { var x = T.SPA.at[S.lv.spa][c.seat]; if (c.st === 'wait') c.x = x; else if (c.st === 'in') c.path[c.path.length - 1][0] = x; });
    while (S.shelf.length < N.shelf.length) S.shelf.push(null);
    S.grants = S.grants.filter(function (a) { return T.G[a.id]; }); S.board = S.board.filter(function (id) { return T.G[id]; });
    return S;
  }
  function read() {
    var s = memory; try { s = localStorage.getItem(KEY) || memory; } catch (e) { canSave = false; }
    try { var S = s && JSON.parse(s); return valid(S) ? repair(S) : null; } catch (e) { return null; }
  }
  app.save = function () {
    if (!app.S || app.S.phase === 'tut') return;
    memory = JSON.stringify(app.S);
    try { localStorage.setItem(KEY, memory); canSave = true; } catch (e) { canSave = false; }
    $('nosave').hidden = canSave;
  };
  app.exportCode = function () { app.save(); var S = read(); return S ? 'TTT1.' + btoa(unescape(encodeURIComponent(JSON.stringify(S)))) : ''; };
  app.importCode = function (t) {
    try {
      t = t.replace(/\s+/g, ''); if (t.indexOf('TTT1.') !== 0) return false;
      var S = JSON.parse(decodeURIComponent(escape(atob(t.slice(5))))); if (!valid(S)) return false;
      memory = JSON.stringify(S); app.S = null; try { localStorage.setItem(KEY, memory); } catch (e) {} return true;
    } catch (e) { return false; }
  };

  /* ---------- screens ---------- */
  app.coach = U.coach;
  app.toTitle = function () { app.save(); app.S = null; app.screen = 'title'; app.focus = null; app.paused = false; T.music(false); U.title(read()); };
  app.toHub = function () { app.focus = null; app.point = 0; app.S.phase = 'hub'; app.S.receipt = null; app.screen = 'hub'; app.save(); U.hub();
    var back = app.S.refund, game = function () { if (app.S && app.S.brk.due) T.mini.breakTime(app.S); };
    if (!back) return game();
    U.modal('<h2>The shop has a new look</h2><p>Fresh white walls, wood floors and a whole new drawing style. The wall art didn’t fit in anymore, so you got back the <b>' + U.money(back) + '</b> you spent on it.</p>', [{ t: 'Lovely', f: function () { delete app.S.refund; app.save(); game(); } }], 'party');
  };
  app.play = function () { // Continue or first start
    goFull();
    var S = read();
    if (!S) { app.startTutorial(); return; }
    app.S = S;
    if (S.phase === 'shift' && S.R) { app.screen = 'shift'; U.show(['hud']); app.paused = true; ambience(); U.tip('Welcome back', 'Day ' + S.day + ' is just as you left it.', function () { app.paused = false; }); }
    else if (S.phase === 'receipt' && S.receipt) { app.screen = 'receipt'; U.receipt(); }
    else app.toHub();
  };
  app.finale = function () {
    app.screen = 'finale'; U.show(['finale']); V.party(); T.sfx('fanfare'); setTimeout(function () { if (app.screen === 'finale') T.sfx('fanfare'); }, 1300); T.music(true);
    $('f-next').hidden = true; setTimeout(function () { $('f-next').hidden = false; }, 2500);
  };
  app.startTutorial = function () { app.replay = null; app.point = 0; app.screen = 'shift'; app.paused = false; U.show(['hud']); $('coach-skip').hidden = false; T.tut.begin(app); };
  app.replayTutorial = function () { var S = read(); app.startTutorial(); app.replay = S; };
  app.tutorialDone = function () {
    app.focus = null; U.coach('');
    if (app.replay) { app.S = app.replay; app.replay = null; return app.toTitle(); }
    T.freshDay1(app.S); app.screen = 'hub'; app.paused = true; app.save(); T.sfx('fanfare');
    U.hub();
    U.modal('<h2>Workshop open!</h2><p>That was practice, so Day 1 starts fresh with two donated machines on the shelf. First, pick two grants to aim for.</p>', [{ t: 'See the grants', f: function () { app.paused = false; } }], 'party');
  };
  var TIPS = [
    ['needs', function () { return true; }, 'Everyone has a story', 'A bubble now shows <b>every computer that works</b> for that person, and the stars they need. Any one of them is fine. <b>Press and hold</b> on someone to hear why they came in.'],
    ['desktop', function (S) { return S.lv.adv >= 2; }, 'Desktops are coming in', 'They pay more, but one fills both hands and slows her down until you buy Heavy-Duty Straps.'],
    ['hw', function (S) { return S.lv.out >= 2; }, 'The Upgrade Bench is open', 'Some clients now need a faster <b>★★</b> machine. Wipe a laptop or desktop, then set it on the Upgrade Bench. One pass uses 1 part and adds a star. After that it goes to the OS Bench as usual.', 'hw'],
    ['t3', function (S) { return S.lv.out >= 3; }, 'New: two passes in a row', 'People with big projects now need <b>★★★</b> machines. That takes two passes and 2 parts. Set a wiped machine on the Upgrade Bench, then <b>tap the bench again</b> while it works, and it stays for both passes.', 'hw'],
    ['bulk', function (S) { return S.lv.out >= 4; }, 'New: the bulk order table', '<b>Community groups</b> will ask for several machines at once. When one sits down, set matching finished machines on the new table. When it says they’re all ready, tap the table to hand over the whole batch. Until then, tap a machine on it to pick it back up.', 'table'],
    ['sell', function (S) { return S.day >= 2; }, 'Sell what you don’t need', 'Set a wiped or finished machine on the Sell table by the Scrap Bin. It pays about half the usual stipend, and doesn’t count toward grants.'],
    ['spa', function (S) { return S.lv.spa >= 1; }, 'The Tech Spa is open', 'People will come in for tech help. <b>Tap someone at the desk</b> to help them. Their bar fills while she’s with them. If she has to step away, it waits right where it was. <b>Press and hold</b> on someone to see what they need.', 'spa'],
    ['team', function (S) { return S.lv.clerk || S.lv.wipeT || S.lv.osT || S.lv.hwT; }, 'Your first teammate', 'They work on their own all shift, and you can still step in at any station.']
  ];
  app.startDay = function () {
    var S = app.S; if (T.tutPicks(S)) return; delete S.tutHub; app.focus = null; T.startShift(S); app.screen = 'shift'; app.paused = false; U.show(['hud']); ambience(); app.save();
    nextTip();
  };
  function nextTip() {
    var S = app.S, t = TIPS.filter(function (t) { return !S.seen[t[0]] && t[1](S); })[0];
    if (!t) { app.paused = false; return; }
    app.paused = true; S.seen[t[0]] = 1; U.tip(t[2], t[3], function () { if (t[4]) { app.focus = { k: t[4] }; app.point = 5; } nextTip(); }, t[4]);
  }
  function ambience() { T.music(app.S && app.S.lv.wait >= 5); }
  /* Full screen: on by default on phones, remembered if turned off. iPhones only allow it from a Home Screen icon. */
  var FULL = 'through-the-trees.full', de = document.documentElement;
  function isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  app.canFull = function () { return window.top === window && !!(de.requestFullscreen || de.webkitRequestFullscreen) && (document.fullscreenEnabled || document.webkitFullscreenEnabled || false) && !matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || isFull(); };
  app.isFull = isFull;
  function enter() {
    try {
      var p = (de.requestFullscreen || de.webkitRequestFullscreen).call(de, { navigationUI: 'hide' });
      if (p && p.then) p.then(function () { if (screen.orientation && screen.orientation.lock) return screen.orientation.lock('landscape'); }).catch(function () {});
    } catch (e) {}
  }
  function goFull() {
    var off = false; try { off = localStorage.getItem(FULL) === 'off'; } catch (e) {}
    if (!off && V.phone() && !isFull() && app.canFull()) enter();
  }
  app.toggleFull = function () {
    var on = !isFull(); try { localStorage.setItem(FULL, on ? 'on' : 'off'); } catch (e) {}
    if (on) enter(); else (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  };

  /* ---------- touch ---------- */
  var down = null;
  function clientUnder(w) {
    var S = app.S; if (!S || !S.R) return null;
    if (w.x > T.GATE && w.y < 134) { var t = V.hit(S, w); return t && t.k === 'spa' && S.lv.spa ? T.spaAt(S, t.i) : null; }
    return S.R.clients.filter(function (c) { return c.st === 'wait' && Math.abs(w.x - c.x) < 20 && w.y > 134 - T.D; })[0] || null;
  }
  function press(e) {
    T.wakeAudio(); if (app.screen !== 'shift' || app.paused || U.open() || down) return;
    e.preventDefault();
    var w = V.world(e), c = clientUnder(w);
    down = { id: e.pointerId, w: w, c: c };
    if (c) down.timer = setTimeout(function () { if (!down) return; app.card = c; down.used = true; app.sawCard = true; U.card(c); T.sfx('pick'); }, 300);
  }
  function lift(e) {
    if (!down || down.id !== e.pointerId) return;
    clearTimeout(down.timer); var d = down; down = null;
    if (app.card) { app.card = null; U.hideCard(); return; }
    if (e.type === 'pointercancel' || d.used || app.screen !== 'shift' || app.paused) return;
    var S = app.S, w = d.w, t = V.hit(S, w);
    if (S.phase === 'tut') {
      if (t && T.tut.allows(app, t)) T.tap(S, t);
      else if (t && T.tut.holdStep(app) && t.k === 'seat') U.coach('Keep your finger down a moment. <b>Press and hold</b> on the Student.');
      return;
    }
    if (!t || (t.k !== 'spa' && Math.abs(w.x - S.px) < 12 && w.y > S.py - T.lift(S.py) - 14 && w.y < S.py - T.lift(S.py) + 4 && w.y > 107)) return T.clearQueue(S);
    T.tap(S, t);
  }

  /* ---------- frame loop ---------- */
  var before = 0, saveAt = 0;
  function drain() {
    T.events.splice(0).forEach(function (e) {
      if (e.t === 'sfx') { T.sfx(e.s); if (e.s === 'buzz') T.buzz([60, 40, 60]); }
      else if (e.t === 'low') T.buzz(40);
      else if (e.t === 'closing') { banner('Doors closing: 20 seconds left'); T.sfx('end'); }
      else if (e.t === 'org') { banner('Bulk order: ' + e.n + ' machines at once. Gather them on the table.'); T.sfx('ready'); V.event({ t: 'burst', x: e.x, y: e.y }); }
      else if (e.t === 'gift') banner('Someone you helped at the Tech Spa left $' + e.n.toLocaleString('en-US') + '!');
      else if (e.t === 'grant') { V.event(e); T.sfx('fanfare'); banner((T.G[e.id].maxWalk != null ? 'On track: ' : 'Grant complete: ') + T.G[e.id].name); }
      else if (e.t === 'end') { app.screen = 'receipt'; app.card = null; U.hideCard(); if (down) { clearTimeout(down.timer); down = null; } T.music(false); T.sfx('end'); app.save(); U.receipt(); }
      else V.event(e);
    });
  }
  var bt;
  function banner(s) { var b = $('banner'); b.textContent = s; b.hidden = false; clearTimeout(bt); bt = setTimeout(function () { b.hidden = true; }, 2600); }
  app.advance = function (dt) { // also used by the automatic play-test
    var S = app.S;
    while (dt > 0 && S.R) {
      var d = Math.min(dt, 1 / 30); dt -= d;
      T.update(S, d);
      if (S.phase === 'tut' && S.R) T.tut.tick(app, d);
      S = app.S;
      if (app.screen !== 'shift') break;
    }
    drain();
  };
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(.1, (now - before) / 1000 || 0); before = now;
    if (document.hidden) return;
    if (app.screen === 'shift' && !app.paused && !app.card && app.S.R && !app.hold) {
      app.advance(dt);
      if (app.point > 0 && (app.point -= dt) <= 0) app.focus = null; // the arrow at something new
      if (now - saveAt > 3000) { saveAt = now; app.save(); }
    }
    if (app.screen !== 'mini' && (app.screen === 'title' || app.S)) V.draw(app, app.paused || app.card ? 0 : dt);
    if (app.screen === 'shift' && app.S.R) U.hud();
  }

  function away() { app.save(); if (app.screen === 'shift' && !app.paused && !U.open() && app.S && app.S.phase === 'shift') { app.paused = true; U.pause(); } }

  function start() {
    V.init($('game')); V.resize(); U.init(app); T.mini.init();
    try { T.muted = localStorage.getItem(PREF) === 'off'; } catch (e) {}
    U.sound();
    window.addEventListener('resize', V.resize); if (window.visualViewport) visualViewport.addEventListener('resize', V.resize);
    $('game').addEventListener('pointerdown', press); window.addEventListener('pointerup', lift); window.addEventListener('pointercancel', lift);
    document.addEventListener('contextmenu', function (e) { if (e.target.tagName !== 'TEXTAREA') e.preventDefault(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) away(); }); window.addEventListener('pagehide', away);
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    $('t-play').onclick = function () { T.wakeAudio(); T.sfx('bell'); app.play(); };
    $('t-new').onclick = function () { U.modal('<h2>Start a new shop?</h2><p>This replaces the shop saved on this device.</p>', [{ t: 'Keep my shop' }, { t: 'Start over', cls: 'danger', f: function () { memory = null; try { localStorage.removeItem(KEY); } catch (e) {} app.S = null; app.startTutorial(); } }]); };
    $('t-full').onclick = function () { T.sfx('tap'); app.toggleFull(); };
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (e) { document.addEventListener(e, function () { V.resize(); U.full(); }); });
    $('t-more').onclick = function () { T.sfx('tap'); U.settings(); };
    $('h-pause').onclick = function () { if (U.open()) return; app.paused = true; app.save(); T.sfx('tap'); U.pause(); };
    $('h-mute').onclick = function () { T.muted = !T.muted; try { localStorage.setItem(PREF, T.muted ? 'off' : 'on'); } catch (e) {} U.sound(); T.music(false); ambience(); T.sfx('tap'); };
    $('h-pills').onclick = function (e) { var b = e.target.closest('[data-peek]'); if (!b || U.open()) return; app.paused = true; U.peek(b.dataset.peek); $('modal-row').firstChild.addEventListener('click', function () { app.paused = false; }); };
    $('coach-skip').onclick = function () { T.sfx('tap'); app.step = 99; app.tutorialDone(); };
    ['grants', 'upgrades', 'shop', 'play'].forEach(function (t) { $('tab-' + t).onclick = function () { T.sfx('tap'); U.tab = t; U.hub(); }; });
    $('hub-in').onclick = function (e) { var b = e.target.closest('button'); if (b && !b.disabled) U.hubTap(b); };
    $('b-start').onclick = function () { goFull(); T.sfx('bell'); app.startDay(); };
    $('f-next').onclick = function () { T.music(false); T.sfx('tap'); app.toHub(); };
    $('b-home').onclick = function () { T.sfx('tap'); app.toTitle(); };
    window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && app.screen === 'shift' && !U.open()) $('h-pause').click(); });
    U.title(read()); $('loading').remove();
    if (navigator.storage && navigator.storage.persist && window.top === window) navigator.storage.persist().catch(function () {});
    if ('serviceWorker' in navigator && window.top === window && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
    requestAnimationFrame(frame);
  }
  var fonts = document.fonts ? Promise.race([Promise.all([document.fonts.load('900 16px Nunito')]), new Promise(function (r) { setTimeout(r, 2500); })]) : Promise.resolve();
  fonts.then(start, start);
})();
