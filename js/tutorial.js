/* Day 0: the soft opening. The clock and patience stay frozen; only the highlighted spot responds. */
(function () {
  var is = function (k) { return function (t) { return t.k === k; }; };
  var held = function (S, stage) { return S.hands.some(function (d) { return d.stage === stage && !d.known; }); };
  function donor(S, dead) { S.R.donors = S.R.donors.filter(function (c) { return c.st === 'out'; }); T.admit(S, { k: 'donor', y: 'l', dead: dead }); }
  var STEPS = [
    { say: 'Welcome to your workshop! A neighbor has a laptop to donate. <b>Tap them</b> to accept it.', start: function (S) { donor(S, false); }, at: { k: 'spot', i: 0 }, ok: is('spot'), done: function (S) { return held(S, 0); } },
    { say: 'It needs a clean start. <b>Tap the Wipe Bench</b> to set it down.', at: { k: 'wipe' }, ok: is('wipe'), done: function (S) { return S.wipe[0]; } },
    { say: 'Wiping… The benches work on their own, so you can do other things meanwhile.', done: function (S) { return T.jobDone(S.wipe[0]); } },
    { say: 'The blue check means it’s wiped. <b>Tap the bench</b> to pick it up.', at: { k: 'wipe' }, ok: is('wipe'), done: function (S) { return held(S, 1); } },
    { say: 'Now it needs an operating system. <b>Tap the OS Bench.</b>', at: { k: 'os' }, ok: is('os'), done: function (S) { return S.os[0]; } },
    { say: 'Installing… Almost there.', done: function (S) { return T.jobDone(S.os[0]); } },
    { say: 'A lit screen and a green check: ready to go home with someone. <b>Pick it up.</b>', at: { k: 'os' }, ok: is('os'), done: function (S) { return held(S, 2); } },
    { say: 'Here comes a Student. <b>Press and hold on them</b> to see what they need.', start: function (S) { T.admit(S, { k: 'client', who: 'student', n: 1 }); }, at: { k: 'seat', i: 1 }, hold: true, done: function (S, app) { return app.sawCard && !app.card; } },
    { say: 'Your laptop is a match. <b>Tap the Student</b> to hand it over and earn a stipend.', at: { k: 'seat', i: 1 }, ok: is('seat'), done: function (S) { return S.R.served > 0; } },
    { say: 'You did it! Another donor is here. <b>Take their laptop.</b>', start: function (S) { donor(S, true); }, at: { k: 'spot', i: 0 }, ok: is('spot'), done: function (S) { return S.hands.length > 0; } },
    { say: 'Pop it on the <b>Wipe Bench.</b>', at: { k: 'wipe' }, ok: is('wipe'), done: function (S) { return S.wipe[0]; } },
    { say: 'Let’s see how this one does…', done: function (S) { return T.jobDone(S.wipe[0]); } },
    { say: 'It’s dead, but its parts are good. <b>Tap the Wipe Bench, then the Scrap Bin.</b> She’ll do both in order.', at: function (S) { return S.hands.length || S.R.q.some(is('wipe')) ? { k: 'bin' } : { k: 'wipe' }; },
      ok: function (t, S) { return t.k === (S.hands.length || S.R.q.some(is('wipe')) ? 'bin' : 'wipe') && !S.R.q.some(is(t.k)); }, done: function (S) { return S.parts > 0; } },
    { say: 'That part is saved for upgrades later on. That’s the whole job!', wait: 1.8 }
  ];
  T.tut = {
    begin: function (app) {
      var S = app.S = T.newGame(); T.startShift(S); S.phase = 'tut';
      S.R.tut = true; S.R.sched = []; app.sawCard = false; T.tut.go(app, 0);
    },
    go: function (app, n) {
      app.step = n; app.stepT = 0; var s = STEPS[n];
      if (!s) { app.focus = null; app.coach(''); app.tutorialDone(); return; }
      if (s.start) s.start(app.S);
      app.coach(s.say);
    },
    tick: function (app, dt) {
      var s = STEPS[app.step], S = app.S; if (!s) return;
      app.stepT += dt;
      var at = typeof s.at === 'function' ? s.at(S) : s.at, idle = !S.R.q.length || app.step === 12;
      if (at && at.k === 'spot' && !S.R.donors.some(function (c) { return c.st === 'wait'; })) at = null;
      if (at && at.k === 'seat' && !S.R.clients.some(function (c) { return c.st === 'wait'; })) at = null;
      app.focus = idle ? at : null;
      if (s.wait ? app.stepT > s.wait : s.done(S, app)) T.tut.go(app, app.step + 1);
    },
    allows: function (app, t) { var s = STEPS[app.step]; return !!(s && s.ok && s.ok(t, app.S)); },
    holdStep: function (app) { var s = STEPS[app.step]; return !!(s && s.hold); }
  };
})();
