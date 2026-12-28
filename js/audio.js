/* Small chiptune effects and an optional shop tune, made with Web Audio. */
(function () {
  var ac = null, out = null, tune = null;
  T.muted = false;
  function on() {
    if (!ac) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return false; try { ac = new C(); out = ac.createGain(); out.gain.value = 3.2;
      var lim = ac.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12; out.connect(lim); lim.connect(ac.destination); } catch (e) { return false; } }
    if (ac.state !== 'running' && ac.resume) ac.resume().catch(function () {});
    return true;
  }
  T.wakeAudio = on;
  // phones only unlock sound when a finger lifts, and may pause it when the screen locks
  ['pointerup', 'touchend', 'click'].forEach(function (e) { window.addEventListener(e, function () { if (!T.muted) on(); }, true); });
  function note(f, at, len, vol, type, to) {
    var t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02);
  }
  var FX = {
    tap: function () { note(620, 0, .09, .13, 'triangle'); },
    clear: function () { note(420, 0, .08, .06, 'triangle', 260); },
    pick: function () { note(440, 0, .07, .08, 'triangle'); note(660, .05, .09, .08, 'triangle'); },
    put: function () { note(330, 0, .07, .09, 'triangle'); note(247, .04, .09, .08, 'triangle'); },
    no: function () { note(185, 0, .09, .05); note(165, .09, .12, .05); },
    bell: function () { note(1318, 0, .35, .06, 'sine'); note(1046, .13, .5, .06, 'sine'); },
    chime: function () { note(784, 0, .12, .06); note(1047, .09, .12, .06); note(1319, .18, .25, .06); },
    ready: function () { note(659, 0, .1, .07); note(880, .08, .1, .07); note(1109, .16, .3, .07); },
    buzz: function () { note(140, 0, .16, .1, 'sawtooth'); note(110, .2, .26, .1, 'sawtooth'); },
    scrap: function () { note(300, 0, .06, .08, 'square', 120); note(520, .07, .06, .06, 'square', 200); note(988, .16, .18, .06, 'triangle'); },
    cash: function () { note(988, 0, .07, .07); note(1319, .07, .32, .07); note(2637, .08, .2, .025, 'sine'); },
    bulk: function () { [784, 988, 1175, 1568].forEach(function (f, i) { note(f, i * .08, .28, .07); }); },
    sigh: function () { note(392, 0, .22, .07, 'triangle', 330); note(311, .22, .45, .07, 'triangle', 196); },
    fanfare: function () { [[523, 0], [659, .12], [784, .24], [1047, .38], [784, .54], [1047, .64]].forEach(function (n) { note(n[0], n[1], .24, .07); note(n[0] / 2, n[1], .24, .05, 'triangle'); }); },
    end: function () { [784, 659, 523, 659, 784].forEach(function (f, i) { note(f, i * .14, .25, .06, 'triangle'); }); },
    buy: function () { note(659, 0, .08, .07); note(988, .08, .22, .07); }
  };
  T.sfx = function (k) { if (!T.muted && FX[k] && on()) try { FX[k](); } catch (e) {} };
  T.blip = function (f) { if (!T.muted && on()) note(f, 0, .06, .03, 'sine'); };
  var nb = null;
  T.noise = function (len, vol) { // a puff of air
    if (T.muted || !on()) return;
    if (!nb) { nb = ac.createBuffer(1, ac.sampleRate * .3, ac.sampleRate); var d = nb.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = nb; f.type = 'highpass'; f.frequency.value = 2200;
    g.gain.setValueAtTime(vol, t); g.gain.linearRampToValueAtTime(0, t + len); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + len);
  };
  // the Ambient Music System upgrade: a slow, soft loop
  var CH = [[262, 330, 392, 494], [220, 262, 330, 392], [175, 220, 262, 330], [196, 247, 294, 349]], beat = 0;
  T.music = function (play) {
    if (!play || T.muted) { clearInterval(tune); tune = null; return; }
    if (tune || !on()) return;
    tune = setInterval(function () {
      if (T.muted || document.hidden) return;
      var c = CH[(beat >> 3) % 4], s = beat % 8;
      if (s === 0) note(c[0] / 2, 0, 1.6, .05, 'triangle');
      if (s !== 3 && s !== 6) note(c[[0, 2, 1, 3, 2, 3, 1, 2][s]] * (beat % 32 > 23 ? 2 : 1), 0, .5, .022, 'sine');
      beat++;
    }, 330);
  };
  T.buzz = function (p) { if (!T.muted && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };
})();
