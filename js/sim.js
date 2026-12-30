/* Game rules. No drawing and no page code here: the whole game state is one plain object,
   so it can be saved at any moment, even mid-shift. */
(function () {
  var R0 = function (a, b) { return a + Math.random() * (b - a); };
  var RI = function (a, b) { return Math.floor(R0(a, b + 1)); };
  var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  function weighted(m) {
    var s = 0, k; for (k in m) s += m[k];
    var r = Math.random() * s;
    for (k in m) { r -= m[k]; if (r < 0) return k; }
    return Object.keys(m)[0];
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = RI(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  T.events = [];
  function emit(t, o) { o = o || {}; o.t = t; if (T.events.length < 200) T.events.push(o); }
  function say(S, text, bad) { emit('float', { x: S.px, y: S.py - 40, text: text, bad: bad }); if (bad) emit('sfx', { s: 'no' }); }

  T.newGame = function () {
    var S = { v: 1, day: 1, phase: 'tut', cash: 0, parts: 0, lv: {}, shelf: [], wipe: [null, null, null], hw: [null, null], os: [null, null, null],
      table: [null, null, null, null, null], counter: [null, null, null], sell: [null, null], hands: [], px: 230, py: 145, dir: 'f',
      mini: { day: 0, wins: {} }, brk: { next: 0, due: 0, win: 0, cup: 0, last: '' }, grants: [], board: [], rerolled: false, boost: {}, seen: { needs: 1 }, nid: 1, R: null, receipt: null,
      stats: { delivered: 0, earned: 0, grants: 0, scrapped: 0, best: 0, bulk: 0, spa: 0 }, spaSeen: [], folkSeen: [] };
    for (var k in T.UP) S.lv[k] = T.UP[k].base;
    for (var i = 0; i < 18; i++) S.shelf.push(null);
    return S;
  };
  T.freshDay1 = function (S) { // Day 0 earnings do not carry over
    var N = T.newGame();
    N.seen = S.seen; N.shelf[0] = T.dev(N, 'l'); N.shelf[1] = T.dev(N, 'c');
    N.phase = 'hub'; N.tutHub = !!S.R;
    T.rollBoard(N);
    for (var k in S) delete S[k];
    for (k in N) S[k] = N[k];
  };

  T.dev = function (S, type, o) {
    var d = { id: S.nid++, y: type, dead: false, known: false, stage: 0, tier: 1 };
    for (var k in o) d[k] = o[k];
    return d;
  };
  T.shelfSize = function (S) { return T.SHELF[S.lv.shelf]; };
  T.tableSize = function (S) { return S.lv.out < 4 ? 0 : S.lv.table ? 5 : 3; };
  T.locked = function (S, k) { var n = T.NEEDS[k]; return n && S.lv[n[0]] < n[1] ? n[2] : ''; }; // the upgrade that opens it, or nothing
  T.hwOpen = function (S) { return !T.locked(S, 'hw') || S.hw.some(Boolean); }; // a machine left there by an older save can still be picked up
  T.topTier = function (S, d) { return Math.min(T.DEVICES[d.y].maxTier, S.lv.out >= 3 ? 3 : 2); }; // no third star until someone asks for one
  T.bays = function (S, k) { return T.BENCH[k][S.lv[k] - 1][1]; };
  T.seats = function (S) { return S.lv.wait ? 5 : 3; };
  T.spots = function (S) { return S.lv.wait ? 3 : 2; };
  T.grantSlots = function (S) { return S.lv.grant >= 5 ? 3 : 2; };
  T.grantMult = function (S) { return 1 + (S.lv.grant >= 2 ? .15 : 0) + (S.lv.grant >= 5 ? .20 : 0); };
  T.grantPay = function (S, g) { return Math.round(g.pay * T.grantMult(S)); };
  T.speed = function (S) {
    var v = T.BASE_SPEED * [1, 1.2, 1.2, 1.4][S.lv.mob] * (S.R && S.R.pep || 1);
    if (S.lv.mob < 2 && S.hands.some(function (d) { return d.y === 'd'; })) v *= .7;
    return v;
  };
  var load = function (S) { return S.hands.reduce(function (n, d) { return n + T.DEVICES[d.y].hands; }, 0); };
  var fits = function (S, d) { return load(S) + T.DEVICES[d.y].hands <= 2; };
  var drop = function (S, d) { S.hands.splice(S.hands.indexOf(d), 1); };
  T.accepts = function (c, d) { var p = T.need(c); return d.stage === 2 && p.types.indexOf(d.y) >= 0 && d.tier >= p.tier; };

  /* ---------- upgrades, shop, grants ---------- */
  T.nextStep = function (S, k) { var u = T.UP[k]; return u.steps[S.lv[k] - u.base] || null; };
  T.buy = function (S, k) {
    var s = T.nextStep(S, k); if (!s || S.cash < s[1] || T.locked(S, k)) return false;
    S.cash -= s[1]; S.lv[k]++;
    if (k === 'brk' && S.lv.brk === 1) S.brk.next = S.day; // the first break comes at the end of the very next day
    if (k === 'brk' && S.lv.brk > 1) S.brk.due = 0;
    if (k === 'grant' && (S.lv.grant === 2 || S.lv.grant === 3)) fillBoard(S);
    if (k === 'grant' && S.lv.grant === 4) T.rollBoard(S);
    if (k === 'spa') spaGrant(S);
    return true;
  };
  T.buyParts = function (S, n) { if (T.locked(S, 'hw')) return false; var c = n === 5 ? T.PACK_PRICE : T.PART_PRICE; if (S.cash < c) return false; S.cash -= c; S.parts += n; return true; };
  T.buyBoost = function (S, k) { if (S.boost[k] || S.cash < T.BOOST_PRICE) return false; S.cash -= T.BOOST_PRICE; S.boost[k] = 1; return true; };

  function spaGrant(S) { // a new seat brings one of its grants to the board right away
    var L = T.GRANTS.filter(function (g) { return g.spa && eligible(S, g); });
    if (!L.length || S.board.some(function (id) { return T.G[id].spa; })) return;
    if (S.board.length >= boardSize(S)) S.board.pop();
    S.board.unshift(pick(L).id);
  }
  function boardSize(S) { return [0, 2, 3, 4, 4, 4][S.lv.grant]; }
  function eligible(S, g) {
    var L = S.lv;
    if (S.grants.some(function (a) { return a.id === g.id; }) || S.board.indexOf(g.id) >= 0) return false;
    if (g.spa) return L.spa >= g.spa && (!!g.who || !!g.kind || g.n <= T.SPA.n[L.spa][0] * g.days);
    if (g.t === 2 && L.adv < 2 && L.out < 2 && L.grant < 2) return false;
    if (g.t === 3 && L.grant < 4) return false;
    if (g.type === 'd' && L.adv < 2) return false;
    if (g.out && L.out < g.out) return false;
    var who = g.who || [];
    if (who.indexOf('work') >= 0 && L.out < 2) return false;
    if ((who.indexOf('art') >= 0 || who.indexOf('artist') >= 0) && L.out < 3) return false;
    if (g.m === 'bulk' && L.out < 4) return false;
    if (g.m === 'pass' && L.out < 2) return false;
    // never offer something the doors cannot bring in
    var perDay = T.OUT[L.out - 1].n[1] + (L.out >= 4 ? 3 : 0);
    if ((g.m === 'deliver' || g.m === 'client') && g.n > perDay * g.days) return false;
    if (g.m === 'deliver' && g.n > (T.ADV[L.adv - 1].n[1] * .9) * g.days) return false;
    return true;
  }
  function fillBoard(S) {
    var want = boardSize(S);
    while (S.board.length < want) {
      var m = {}, any = false;
      T.GRANTS.forEach(function (g) { if (eligible(S, g)) { m[g.id] = g.spa ? 1.3 : g.t === 1 ? (S.lv.grant >= 4 ? .5 : 1) : g.t === 2 ? 1.6 : 2.2; any = true; } });
      if (!any) break;
      S.board.push(weighted(m));
    }
  }
  T.rollBoard = function (S) { S.board = []; fillBoard(S); };
  T.reroll = function (S) { if (S.lv.grant < 3 || S.rerolled) return false; S.rerolled = true; T.rollBoard(S); return true; };
  T.takeGrant = function (S, id) {
    if (S.grants.length >= T.grantSlots(S) || S.board.indexOf(id) < 0) return false;
    S.board.splice(S.board.indexOf(id), 1);
    S.grants.push({ id: id, p: 0, left: T.G[id].days, walk: 0 });
    return true;
  };
  T.tutPicks = function (S) { return S.tutHub ? Math.min(S.board.length, T.grantSlots(S) - S.grants.length) : 0; }; // grants still to pick before the first day
  T.dropGrant = function (S, id) { S.grants = S.grants.filter(function (a) { return a.id !== id; }); };
  T.grantState = function (a) {
    var g = T.G[a.id];
    if (g.maxWalk != null && a.walk > g.maxWalk) return 'failed';
    return a.p >= g.n ? 'done' : 'open';
  };
  function credit(S, m, n, o) {
    S.grants.forEach(function (a) {
      var g = T.G[a.id];
      if (g.m !== m) return;
      if (g.kind && g.kind !== o.kind) return;
      if (g.type && g.type !== o.d.y) return;
      if (g.tier && o.d.tier < g.tier) return;
      if (g.who && !(o.tags || [o.who]).some(function (w) { return g.who.indexOf(w) >= 0; })) return;
      var was = a.p; a.p += n;
      if (was < g.n && a.p >= g.n && T.grantState(a) === 'done') emit('grant', { id: a.id });
    });
  }

  /* ---------- the day's visitors ---------- */
  function times(n, open, rush, late) { // spread n arrivals along the pacing curve
    var seg = [[1.5, 30, open], [30, 105, rush], [105, 111, .25], [111, 129, late]], tot = 0, out = [];
    seg.forEach(function (s) { tot += (s[1] - s[0]) * s[2]; });
    for (var i = 0; i < n; i++) {
      var u = (i + R0(.15, .85)) / n * tot;
      for (var j = 0; j < 4; j++) {
        var w = (seg[j][1] - seg[j][0]) * seg[j][2];
        if (u <= w || j === 3) { out.push(Math.min(129.5, seg[j][0] + u / seg[j][2])); break; }
        u -= w;
      }
    }
    return out;
  }
  T.plan = function (S) {
    var A = T.ADV[S.lv.adv - 1], O = T.OUT[S.lv.out - 1], i, j;
    var volume = S.grants.some(function (a) { var g = T.G[a.id]; return g.m === 'accept' || ((g.m === 'deliver' || g.m === 'client') && !g.who && !g.type); });
    var nd = RI(A.n[0], A.n[1]), nc = RI(O.n[0], O.n[1]);
    if (volume) { nd = A.n[1]; nc = O.n[1]; }
    if (S.boost.drive) nd = Math.round(nd * 1.4);
    if (S.boost.push) nc = Math.round(nc * 1.4);
    var deskOK = S.lv.adv >= 2 || S.shelf.concat(S.hands).some(function (d) { return d && d.y === 'd'; });
    var who = [], O2 = O.mix;
    for (i = 0; i < nc; i++) who.push(draw(S, T.FOLK, who, weighted(O2), deskOK));
    var nDead = Math.floor(nd * A.dead + Math.random()), don = [];
    for (i = 0; i < nd; i++) don.push({ y: weighted(A.mix), dead: i < nDead });

    // active grants for a certain person or device always get enough visitors to be winnable
    S.grants.forEach(function (a) {
      var g = T.G[a.id], need = Math.ceil((g.n - a.p + 1) / a.left);
      if (g.n <= a.p || g.m === 'spa') return;
      if (g.m === 'scrap') {
        var dead = don.filter(function (d) { return d.dead; }).length;
        for (i = 0; i < don.length && dead < need; i++) if (!don[i].dead) { don[i].dead = true; dead++; }
        while (dead++ < need) don.push({ y: weighted(A.mix), dead: true });
        return;
      }
      if (!g.who && !g.type && !g.tier) return;
      var fit = function (q) { return T.counts(g, q) && (deskOK || q.types !== 'd') && O2[q.tier]; }, have = who.filter(fit).length, tries = 0;
      while (have < need && tries++ < 60) {
        var add = draw(S, T.FOLK, who, 0, deskOK, fit); if (!add) break;
        add.keep = 1; have++;
        for (i = 0; i < who.length; i++) if (!fit(who[i]) && !who[i].keep) break;
        if (i < who.length) who[i] = add; else who.push(add);
      }
      var types = g.type || who.filter(fit).map(function (q) { return q.types; }).join('') || 'l';
      have = 0;
      don.forEach(function (d) { if (!d.dead && types.indexOf(d.y) >= 0 && have < need) { d.keep = 1; have++; } });
      for (i = 0; i < don.length && have < need; i++) if (!don[i].keep && !don[i].dead) { don[i] = { y: pick(types.split('')), dead: false, keep: 1 }; have++; }
      while (have++ < need) don.push({ y: pick(types.split('')), dead: false, keep: 1 });
    });
    who.forEach(function (q) { S.folkSeen.push(q.id); }); shuffle(who); shuffle(don);
    if (S.day === 1) { for (j = 0; don[0].dead && j < don.length; j++) if (!don[j].dead) { var t = don[0]; don[0] = don[j]; don[j] = t; } }
    var out = [];
    times(don.length, 1.35, 1, .9).forEach(function (t, i) { out.push({ t: i ? t : 1, k: 'donor', y: don[i].y, dead: don[i].dead }); });
    times(who.length, .45, 1.15, 1.15).forEach(function (t, i) { out.push({ t: Math.max(t, 9), k: 'client', who: who[i].who, story: who[i].id, n: 1 }); });
    if (S.lv.out >= 4) {
      var bulk = S.grants.some(function (a) { return T.G[a.id].m === 'bulk'; }) ? 2 : RI(1, 2);
      for (i = 0; i < bulk; i++) {
        var o = draw(S, T.GROUPS, out.map(function (e) { return T.STORY[e.story]; }), weighted({ 1: 45, 2: 40, 3: 15 }), deskOK, S.lv.table ? null : function (q) { return q.n === 3; });
        S.folkSeen.push(o.id); out.push({ t: i ? R0(88, 100) : R0(14, 32), k: 'client', org: 1, who: o.who, story: o.id, n: o.n });
      }
    }
    spaPlan(S).forEach(function (e) { out.push(e); });
    return out.sort(function (a, b) { return a.t - b.t; });
  };
  /* Someone who hasn't been in yet, until everybody has. `used` is who is already coming today. The bag is one array of ids. */
  function draw(S, list, used, tier, desk, ok) {
    var seen = S.folkSeen = S.folkSeen || [], all = list.filter(function (q) { return (!tier || q.tier === +tier) && (desk || q.types !== 'd') && (!ok || ok(q)); });
    var L = all.filter(function (q) { return !used.some(function (u) { return u && u.id === q.id; }); }), fresh = L.filter(function (q) { return seen.indexOf(q.id) < 0; });
    if (!L.length) L = ok && list === T.FOLK ? [] : all;
    if (!L.length) return null;
    if (!fresh.length) { S.folkSeen = seen.filter(function (id) { return !L.some(function (q) { return q.id === id; }); }); fresh = L; }
    return Object.assign({}, pick(fresh));
  }
  T.counts = function (g, q) { // would this person's visit help the grant along?
    return (!g.who || q.tags && q.tags.some(function (w) { return g.who.indexOf(w) >= 0; })) && (!g.type || q.types.indexOf(g.type) >= 0) && (!g.tier || q.tier >= g.tier);
  };
  T.wanted = function (S, c) { // a tracked grant is looking for people like this
    var q = T.STORY[c.story]; return !!q && !c.org && S.grants.some(function (a) { var g = T.G[a.id]; return g.m === 'deliver' && g.who && a.p < g.n && T.counts(g, q); });
  };
  /* Who stops by the Tech Spa today. Nobody comes back with the same problem until everyone else has had a turn. */
  function spaPlan(S) {
    if (!S.lv.spa) return [];
    var N = T.SPA.n[S.lv.spa], n = RI(N[0], N[1]), list = [], seen = S.spaSeen = S.spaSeen || [];
    function draw(ok) {
      var L = T.ISSUES.filter(function (q) { return !q.gone && ok(q) && list.indexOf(q) < 0; }), fresh = L.filter(function (q) { return seen.indexOf(q.i) < 0; });
      if (!L.length) return;
      if (!fresh.length) { L.forEach(function (q) { seen.splice(seen.indexOf(q.i), 1); }); fresh = L; }
      var kinds = {}, k; fresh.forEach(function (q) { kinds[q.kind] = 1; }); k = pick(Object.keys(kinds)); // each kind of help is as likely as the next
      var q = pick(fresh.filter(function (q) { return q.kind === k; })); list.push(q); seen.push(q.i);
    }
    S.grants.forEach(function (a) { // tracked spa grants always get enough of the right people
      var g = T.G[a.id]; if (g.m !== 'spa' || a.p >= g.n) return;
      var fits = function (q) { return (!g.who || g.who.indexOf(q.who) >= 0) && (!g.kind || g.kind === q.kind); }, need = Math.ceil((g.n - a.p) / a.left) + (g.who || g.kind ? 0 : 1);
      for (var i = list.filter(fits).length; i < need; i++) draw(fits);
    });
    while (list.length < n) draw(function () { return true; });
    shuffle(list);
    return list.map(function (q, i) { return { t: i ? Math.min(112, 6 + (i + R0(-.25, .25)) * 104 / list.length) : R0(4, 8), k: 'spa', iss: q.i }; });
  }

  T.startShift = function (S) {
    S.phase = 'shift'; S.receipt = null;
    S.px = 230; S.py = 145;
    S.R = { time: 0, donors: [], clients: [], spa: [], help: 0, helped: 0, gifts: 0, notes: [], sched: T.plan(S), hold: [], q: [], pause: 0, emp: [], n: 1,
      delivered: 0, stipends: 0, bonus: 0, walkD: 0, walkC: 0, accepted: 0, scrapped: 0, away: 0, served: 0, bulk: 0, partsGot: 0, types: { c: 0, l: 0, d: 0 } };
    [['clerk', 150], ['wipeT', 193], ['hwT', 259], ['osT', 325], ['spaT', 522 + T.EX]].forEach(function (e) {
      if (S.lv[e[0]]) S.R.emp.push({ k: e[0], x: e[1], y: T.WALK_Y, home: e[1], hold: null, task: null, wait: 1, dir: 'f' });
    });
    S.R.pets = ['cat', 'dog'].filter(function (k) { return S.lv[k]; }).map(function (k, i) { return { k: k, x: 235 + i * 60, y: 118 + i * 12, path: [], wait: 1 + i * 2, dir: 'l' }; });
    S.boost = {};
    S.R.pep = 1 + T.PEP * ((S.brk.win ? 1 : 0) + (S.brk.cup ? 1 : 0)); S.brk.win = S.brk.cup = 0;
    if (S.R.pep > 1) emit('float', { x: S.px, y: S.py - 40, text: 'Feeling quick today!', gold: 1 });
  };

  T.endShift = function (S) {
    var R = S.R, res = [], paid = 0;
    // whatever the team is carrying is put down safely
    R.emp.forEach(function (e) {
      if (!e.hold) return;
      var i = freeShelf(S);
      if (i >= 0) S.shelf[i] = e.hold;
      else { for (i = 0; i < 3 && S.counter[i]; i++); if (i < 3) S.counter[i] = e.hold; else (S.spill = S.spill || []).push(e.hold); }
      e.hold = null;
    });
    S.sell.forEach(function (j, i) { if (j) sold(S, i); }); // anything still listed sells overnight
    // tidy the counter overnight so leftovers never block tomorrow's donors
    for (var c = 0; c < 3; c++) { var f = S.counter[c] ? freeShelf(S) : -1; if (f >= 0) { S.shelf[f] = S.counter[c]; S.counter[c] = null; } }
    for (c = 0; c < 5; c++) { f = S.table[c] ? freeShelf(S) : -1; if (f >= 0) { S.shelf[f] = S.table[c]; S.table[c] = null; } } // the next group may want something else
    S.grants = S.grants.filter(function (a) {
      var g = T.G[a.id], st = T.grantState(a), pay = 0;
      a.left--;
      if (st === 'done') { pay = T.grantPay(S, g); paid += pay; S.stats.grants++; }
      else if (st === 'open' && a.left <= 0) st = 'expired';
      res.push({ id: a.id, p: a.p, st: st, pay: pay, left: a.left });
      return st === 'open';
    });
    S.cash += paid;
    S.stats.earned += R.stipends + R.bonus + paid + (R.online || 0) + (R.gifts || 0);
    S.stats.best = Math.max(S.stats.best, R.stipends + R.bonus);
    S.receipt = { day: S.day, delivered: R.delivered, types: R.types, stipends: R.stipends, bonus: R.bonus, grants: res, paid: paid,
      walkD: R.walkD, walkC: R.walkC, away: R.away, scrapped: R.scrapped, bulk: R.bulk };
    if (S.lv.shop2) { S.cash += T.SHOP2_DAILY; S.stats.earned += T.SHOP2_DAILY; S.receipt.branch = T.SHOP2_DAILY; }
    S.receipt.helped = R.helped || 0; S.receipt.gifts = R.gifts || 0; if (R.notes && R.notes.length) S.receipt.note = pick(R.notes); S.receipt.words = shuffle(R.words || []).slice(0, 1);
    S.receipt.sold = R.sold || 0; S.receipt.online = R.online || 0;
    if (S.lv.brk === 1 && S.day >= S.brk.next) { S.brk.due = 1; S.brk.next = S.day + T.BREAK_EVERY; }
    S.R = null; S.phase = 'receipt'; S.day++;
    S.rerolled = false; T.rollBoard(S);
  };

  /* ---------- helpers for places ---------- */
  function freeShelf(S) { for (var i = 0; i < T.shelfSize(S); i++) if (!S.shelf[i]) return i; return -1; }
  function countFree(S) { var n = 0; for (var i = 0; i < T.shelfSize(S); i++) if (!S.shelf[i]) n++; return n; }
  function freeBay(S, k) { for (var i = 0; i < T.bays(S, k); i++) if (!S[k][i]) return i; return -1; }
  function jobDone(j) { return j && j.t <= 0; }
  T.jobDone = jobDone;
  function canBench(S, k, d) {
    if (k === 'wipe') return d.stage === 0 && !d.known;
    if (k === 'os') return d.stage === 1;
    return !T.locked(S, 'hw') && d.stage >= 1 && d.tier < T.topTier(S, d); // a finished machine may go back; it needs its OS again after
  }
  function putBench(S, k, i, d) {
    var dur = (S.R && S.R.tut ? 2.6 : T.BENCH[k][S.lv[k] - 1][0]) * T.DEVICES[d.y].mod;
    if (k === 'hw') S.parts--;
    S[k][i] = { d: d, t: dur, dur: dur, at: S.R.time };
    emit('sfx', { s: 'put' });
  }
  function scrap(S, d, x) {
    var n = d.dead ? T.ADV[S.lv.adv - 1].parts : 1;
    S.parts += n; S.R.partsGot += n;
    if (d.dead) { S.R.scrapped++; S.stats.scrapped++; credit(S, 'scrap', 1, { d: d }); }
    emit('sfx', { s: 'scrap' }); emit('float', { x: T.BIN.x, y: 140, text: '+' + n + (n > 1 ? ' parts' : ' part') }); emit('burst', { x: T.BIN.x, y: 158, c: 'part' });
  }
  function clientAt(S, i) { return S.R.clients.filter(function (c) { return c.st === 'wait' && c.seat === i; })[0]; }
  function donorAt(S, i) { return S.R.donors.filter(function (c) { return c.st === 'wait' && c.spot === i; })[0]; }
  T.org = function (S) { return S.R && S.R.clients.filter(function (c) { return c.st === 'wait' && c.org; })[0]; };
  T.staged = function (S, c) {
    var a = [];
    for (var i = 0; i < 5; i++) if (S.table[i] && a.length < c.n && T.accepts(c, S.table[i])) a.push(i);
    return a;
  };

  function pay(S, c, d) { return T.PAY[T.need(c).tier][d.y]; }
  function handed(S, c, d) {
    S.R.delivered++; S.stats.delivered++; S.R.types[d.y]++;
    credit(S, 'deliver', 1, { d: d, who: c.who, tags: c.org ? [c.who] : T.need(c).tags });
    return pay(S, c, d);
  }
  function card(c, q) { return { k: c.k, story: c.story, iss: c.iss, who: c.who, look: c.look, org: c.org || 0, name: q.name, say: q.say, thanks: q.thanks }; } // for the Day done screen: who said thank you, and why they came in
  function serve(S, c, list, x, y) {
    var sum = 0;
    list.forEach(function (d) { sum += handed(S, c, d); });
    var bonus = c.org ? 25 * list.length : 0;
    S.R.stipends += sum; S.R.bonus += bonus; S.cash += sum + bonus;
    S.R.served++; credit(S, 'client', 1, {});
    if (c.org) { S.R.bulk++; S.stats.bulk++; credit(S, 'bulk', 1, {}); }
    leave(c, 'happy'); c.got = list[0];
    var q = T.STORY[c.story]; if (q) { (S.R.words = S.R.words || []).push(card(c, q)); }
    emit('sfx', { s: c.org ? 'bulk' : 'cash' });
    emit('float', { x: x, y: y, text: '+$' + (sum + bonus), gold: 1 });
    emit('burst', { x: x, y: y + 12, c: 'spark' });
    emit('cheer', {});
  }
  function leave(c, mood) {
    c.st = 'out'; c.mood = mood;
    c.path = c.k === 'donor' ? [[T.DOOR.x, 84], [T.DOOR.x, T.DOOR.y]] : [[c.x, 190], [48, 180], [48, 122], [T.DOOR.x + 1, 102], [T.DOOR.x, T.DOOR.y]] /* around the cat tree */;
  }
  function takeDonation(S, c) {
    var d = c.dev; c.dev = null; S.R.accepted++; credit(S, 'accept', 1, {});
    leave(c, 'happy'); emit('sfx', { s: 'pick' });
    return d;
  }

  /* ---------- what a tap does when you arrive ---------- */
  T.interact = function (S, t) {
    var R = S.R, H = S.hands, d, i, c;
    if (t.k !== 'table') R.took = [];
    if (t.k === 'spot') {
      if (t.i >= T.spots(S)) return;
      if ((c = donorAt(S, t.i))) {
        if (!fits(S, c.dev)) return say(S, 'Hands full', 1);
        H.push(takeDonation(S, c)); return;
      }
      if ((d = S.counter[t.i])) {
        if (fits(S, d)) { H.push(d); S.counter[t.i] = null; return emit('sfx', { s: 'pick' }); }
        if (H.length === 1) { S.counter[t.i] = H[0]; S.hands = [d]; return emit('sfx', { s: 'put' }); }
        return say(S, 'Hands full', 1);
      }
      if (H.length && !R.donors.some(function (o) { return o.spot === t.i && o.st !== 'out'; })) { S.counter[t.i] = H.shift(); return emit('sfx', { s: 'put' }); }
      return;
    }
    if (t.k === 'spa') { c = spaAt(S, t.i); R.help = c ? c.id : 0; R.helpQ = R.q.length; return; }
    if (t.k === 'shelf') {
      if (t.i >= T.shelfSize(S)) return;
      d = S.shelf[t.i];
      if (!d) { if (H.length) { S.shelf[t.i] = H.shift(); emit('sfx', { s: 'put' }); } return; }
      if (fits(S, d)) { H.push(d); S.shelf[t.i] = null; return emit('sfx', { s: 'pick' }); }
      if (T.DEVICES[d.y].hands === 2 && H.length === 2) { // both laptops go down for one desktop
        i = freeShelf(S); if (i < 0) return say(S, 'Shelves full', 1);
        S.shelf[i] = H.pop();
      }
      S.shelf[t.i] = H.shift(); H.push(d);
      return emit('sfx', { s: 'put' });
    }
    if (t.k === 'bin') {
      var dead = H.filter(function (d) { return d.known; });
      if (dead.length) { dead.forEach(function (d) { drop(S, d); scrap(S, d); }); R.sure = 0; return; }
      if (!H.length) return say(S, 'Nothing to scrap');
      if (R.sure === H[0].id) { d = H.shift(); d.known = d.dead; scrap(S, d); R.sure = 0; return; }
      R.sure = H[0].id; return say(S, 'Still good! Tap again to scrap', 1);
    }
    if (t.k === 'sell') {
      var can = H.filter(function (d) { return d.stage > 0 && !d.known; }), listed = 0;
      can.forEach(function (d) {
        i = S.sell.indexOf(null); if (i < 0) return;
        drop(S, d); S.sell[i] = { d: d, t: T.SELL.time, price: T.sellPrice(d) }; listed += S.sell[i].price;
      });
      if (listed) { say(S, 'Listed for $' + listed); return emit('sfx', { s: 'put' }); }
      if (can.length) return say(S, 'Both spots are taken', 1);
      if (H.length) return say(S, H[0].known ? 'Dead. Take it to scrap' : 'Wipe it first', 1);
      for (i = 1; i >= 0; i--) if (S.sell[i]) { H.push(S.sell[i].d); S.sell[i] = null; say(S, 'Taken off sale'); return emit('sfx', { s: 'pick' }); }
      return say(S, 'Bring a machine to sell');
    }
    if (t.k === 'table') {
      if (!T.tableSize(S)) return;
      var o = T.org(S), full = o && T.staged(S, o).length >= o.n, did = false;
      var on = t.s === undefined ? null : S.table[t.s], took = R.took || []; // the machine right under the tap, and what she just picked up from here
      if (t.dup && !full) return; // a double tap isn't a change of mind
      if (on && !full && !H.some(function (d) { return took.indexOf(d.id) < 0 && (o ? T.accepts(o, d) : d.stage === 2 && slot(S) >= 0); })) { // nothing new to set down, so pick this one up, even if the group could use it
        if (fits(S, on)) { H.push(on); S.table[t.s] = null; R.took = took.concat(on.id); return emit('sfx', { s: 'pick' }); }
        if (H.every(function (d) { return took.indexOf(d.id) >= 0; })) return say(S, 'Hands full', 1);
      }
      if (o && !full) {
        H.slice().forEach(function (d) {
          i = slot(S); if (i >= 0 && T.accepts(o, d) && T.staged(S, o).length < o.n) { S.table[i] = d; drop(S, d); did = true; }
        });
        H.slice().forEach(function (d) { // no room, because something they can't use is in the way: trade places with it
          if (slot(S) >= 0 || !T.accepts(o, d) || T.staged(S, o).length >= o.n) return;
          for (i = 0; i < T.tableSize(S); i++) if (!T.accepts(o, S.table[i]) && load(S) - T.DEVICES[d.y].hands + T.DEVICES[S.table[i].y].hands <= 2) { drop(S, d); H.push(S.table[i]); S.table[i] = d; did = true; return; }
        });
        if (!did && H.length && slot(S) < 0) return say(S, 'Table full', 1);
        if (T.staged(S, o).length >= o.n) { emit('sfx', { s: 'ready' }); return; }
        if (did) return emit('sfx', { s: 'put' });
        if (H.some(function (d) { return !T.accepts(o, d); })) return say(S, needText(o), 1);
      }
      if (full) return handBulk(S, o);
      if (!o) H.slice().forEach(function (d) { i = slot(S); if (i >= 0 && d.stage === 2) { S.table[i] = d; drop(S, d); did = true; } });
      if (did) return emit('sfx', { s: 'put' });
      if (H.length && H[0].stage < 2) return say(S, 'Finished machines only', 1);
      for (i = 4; i >= 0; i--) {
        d = S.table[i];
        if (d && fits(S, d) && !(o && T.accepts(o, d))) { H.push(d); S.table[i] = null; did = true; }
      }
      if (did) return emit('sfx', { s: 'pick' });
      if (o) say(S, needText(o));
      return;
    }
    if (t.k === 'seat') {
      if (!(c = clientAt(S, t.i))) return;
      if (c.org) {
        if (T.staged(S, c).length >= c.n) return handBulk(S, c);
        return say(S, 'Set all ' + c.n + ' on the table: ' + T.staged(S, c).length + '/' + c.n, 1);
      }
      var ok = H.filter(function (d) { return T.accepts(c, d); }).sort(function (a, b) { return a.tier - b.tier; });
      if (!ok.length) return say(S, needText(c), 1);
      drop(S, ok[0]);
      return serve(S, c, [ok[0]], c.x, 150);
    }
    bench(S, t.k, t.b || 0);
  };
  function sold(S, i) {
    var j = S.sell[i], R = S.R; S.sell[i] = null;
    S.cash += j.price; R.online = (R.online || 0) + j.price; R.sold = (R.sold || 0) + 1;
    emit('sfx', { s: 'cash' }); emit('float', { x: T.SELL_X[i], y: 112, text: '+$' + j.price, gold: 1 });
  }
  function slot(S) { for (var i = 0; i < T.tableSize(S); i++) if (!S.table[i]) return i; return -1; }
  function needText(c) { var p = T.need(c); return 'Needs ' + '★★★'.slice(0, p.tier) + (p.types === 'cld' ? ' any' : ' ' + p.types.split('').map(function (y) { return T.DEVICES[y].name; }).join(' or ')); }
  function handBulk(S, o) {
    var list = T.staged(S, o).map(function (i) { var d = S.table[i]; S.table[i] = null; return d; });
    serve(S, o, list, T.TABLE.x, 146);
  }
  // Tapping the Upgrade Bench again while it works asks for a second pass straight after the first.
  function twice(S, bay, holding) {
    if (S.lv.out < 3) return false; // one pass at a time until someone needs three stars
    var c = [bay, 0, 1].map(function (i) { return S.hw[i]; }).filter(function (j) {
      return j && j.t > 0 && !j.two && j.d.tier + 1 < T.DEVICES[j.d.y].maxTier && (!holding || S.R.time - j.at < 2.5); // with another machine in hand, only right after setting one down
    });
    if (!c[0]) return false;
    if (S.parts < 1) { say(S, 'A second pass needs a part', 1); return true; }
    c[0].two = 1; say(S, 'Two passes: ★★★'); emit('sfx', { s: 'ready' });
    return true;
  }
  function bench(S, k, bay) {
    var H = S.hands, B = S[k], n = T.bays(S, k), did = false, i, j, max = k === 'hw' ? 1 : 9, used = 0;
    var mine = H.filter(function (d) { return canBench(S, k, d); });
    if (k === 'hw') mine.sort(function (a, b) { return a.stage - b.stage; });
    if (mine.length && k === 'hw' && S.parts < 1) {
      if (!B.some(jobDone)) return say(S, 'No parts left', 1);
      mine = [];
    }
    while (mine.length && used < max && (i = freeBay(S, k)) >= 0) { j = mine.shift(); drop(S, j); putBench(S, k, i, j); did = true; used++; }
    if (mine.length && used < max) // swap with a finished machine
      for (i = 0; i < n && mine.length && used < max; i++) if (jobDone(B[i])) {
        var out = B[i].d, inn = mine[0];
        if (load(S) - T.DEVICES[inn.y].hands + T.DEVICES[out.y].hands > 2) continue;
        mine.shift(); drop(S, inn); H.push(out); putBench(S, k, i, inn); did = true; used++;
      }
    for (i = 0; i < n; i++) if (jobDone(B[i]) && fits(S, B[i].d)) { H.push(B[i].d); B[i] = null; did = true; emit('sfx', { s: 'pick' }); }
    if (did || (k === 'hw' && twice(S, bay, mine.length))) return;
    if (B.some(jobDone)) return say(S, 'Hands full', 1);
    if (H.length) {
      if (mine.length) return say(S, 'Bench is busy', 1);
      var d = H[0];
      return say(S, d.known ? 'Dead. Take it to scrap' : k === 'wipe' ? 'Already wiped' : d.stage === 0 ? 'Wipe it first' : k === 'hw' ? (d.y === 'c' ? 'Chromebooks can’t upgrade' : d.tier < T.DEVICES[d.y].maxTier ? 'Enough stars for now' : 'Fully upgraded') : 'Already finished', 1);
    }
  }

  T.tap = function (S, t) {
    var R = S.R; if (!R) return;
    if (t.k === 'hw' && !T.hwOpen(S)) { emit('sfx', { s: 'no' }); return emit('float', { x: T.BENCH_X.hw, y: 58, text: 'Opens with ' + T.locked(S, 'hw'), bad: 1 }); }
    if (t.k === 'spa' && !S.lv.spa) { emit('sfx', { s: 'no' }); return emit('float', { x: T.SPA.x, y: 72, text: 'Opens in Upgrades', bad: 1 }); }
    if (t.k === 'spa' && !spaAt(S, t.i)) return;
    if (t.k === 'spa' && R.help && !R.q.length && spaAt(S, t.i).id === R.help) return emit('sfx', { s: 'tap' }); // already helping them
    if (R.q.length >= 8) return emit('sfx', { s: 'no' });
    if (t.k === 'spa') t.dx = T.SPA.at[S.lv.spa][t.i] - T.SPA.x - 3;
    if (t.k === 'table' && t.s !== undefined) {
      var last = R.tabbed; if (last && last.s === t.s && (R.time - last.at < .8 || R.q.some(function (q) { return q.k === 'table' && q.s === t.s; }))) t.dup = 1;
      R.tabbed = { s: t.s, at: R.time };
    }
    R.q.push(t); emit('sfx', { s: 'tap' });
  };
  T.clearQueue = function (S) { if (S.R && S.R.q.length) { S.R.q = []; S.R.helpQ = 0; emit('sfx', { s: 'clear' }); } };

  /* ---------- the clock ---------- */
  function step(o, x, y, v) { // move toward a point; true on arrival
    var dx = x - o.x, dy = y - o.y, l = Math.hypot(dx, dy);
    if (l <= v) { o.x = x; o.y = y; return true; }
    o.x += dx / l * v; o.y += dy / l * v;
    o.dir = Math.abs(dx) > Math.abs(dy) * .8 ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'f' : 'b';
    return false;
  }

  function walk(o, x, y, v) { // between desks people step back into the aisle, and only step up once they're nearly there
    var far = Math.abs(x - o.x);
    if (y < T.WALK_Y - 10 && far > 30) { step(o, x + (o.x < x ? -22 : 22), Math.min(T.WALK_Y, o.y + far, 999), v); return false; }
    return step(o, x, y, v);
  }
  function admit(S, e) {
    var R = S.R, i;
    if (e.k === 'spa') {
      var at = T.SPA.at[S.lv.spa]; if (!at) return true;
      for (i = 0; i < at.length; i++) if (!R.spa.some(function (c) { return c.seat === i && c.st !== 'out'; })) break;
      if (i >= at.length) return false;
      R.spa.push({ id: R.n++, k: 'spa', look: RI(0, 999), who: T.ISSUES[e.iss].who, iss: e.iss, seat: i, st: 'in', h: 0, need: T.SPA.time * R0(.8, 1.25), x: T.DOOR.x, y: T.DOOR.y, path: [[T.DOOR.x + 1, 102], [48, 122], [T.GATE, 122], [T.GATE, 92], [at[i], 96]] });
    } else if (e.k === 'donor') {
      for (i = 0; i < T.spots(S); i++) if (!S.counter[i] && !R.donors.some(function (c) { return c.spot === i && c.st !== 'out'; })) break;
      if (i >= T.spots(S)) return false;
      var d = T.dev(S, e.y, { dead: !!e.dead });
      if (S.lv.scan && d.dead) d.known = true;
      R.donors.push({ id: R.n++, k: 'donor', look: RI(0, 999), spot: i, dev: d, st: 'in', x: T.DOOR.x, y: T.DOOR.y, path: [[T.DOOR.x, 84], [T.SPOTS[i], 84]], p: 1, max: T.DONOR_PATIENCE * T.WAIT[S.lv.wait].bonus });
    } else {
      if (e.org && R.clients.some(function (c) { return c.org && c.st !== 'out'; })) return false;
      var order = [1, 0, 2, 3, 4];
      for (i = 0; i < T.seats(S); i++) if (!R.clients.some(function (c) { return c.seat === order[i] && c.st !== 'out'; })) break;
      if (i >= T.seats(S)) return false;
      i = order[i];
      R.clients.push({ id: R.n++, k: 'client', look: RI(0, 999), seat: i, who: e.who, story: e.story || '', org: e.org ? 1 : 0, n: e.n, st: 'in', x: T.DOOR.x, y: T.DOOR.y,
        path: [[T.DOOR.x + 1, 102], [48, 122], [48, 180], [T.SEATS[i], 190], [T.SEATS[i], 200]], p: 1, max: (e.org ? T.ORG_PATIENCE : T.PATIENCE[T.need(e).tier]) * T.WAIT[S.lv.wait].bonus });
    }
    emit('sfx', { s: 'bell' });
    return true;
  }
  T.admit = admit;

  function people(S, list, dt) {
    var R = S.R, W = T.WAIT[S.lv.wait];
    for (var i = list.length - 1; i >= 0; i--) {
      var c = list[i];
      if (c.st === 'in' || c.st === 'out') {
        var w = c.path[0];
        if (step(c, w[0], w[1], (c.st === 'out' ? 120 : 105) * dt)) {
          c.path.shift();
          if (!c.path.length) { if (c.st === 'out') list.splice(i, 1); else { c.st = 'wait'; c.dir = 'f'; c.sip = 15; if (c.org) emit('org', { n: c.n, x: T.TABLE.x, y: 158 }); } }
        }
        continue;
      }
      if (R.tut) continue;
      var was = c.p;
      var calm = c.k === 'client' && (R.pets || []).some(function (a) { return Math.abs(a.x - c.x) < 30 && !(a.y < 190); }) ? .45 : 1; // a pet at your feet
      if (c.k === 'client') calm *= Math.pow(.91, (R.pets || []).length); // they're fun to watch from across the room too
      if (S.lv.cat > 1) calm *= .95; if (S.lv.dog > 1) calm *= .95; if (R.ball && R.ball.on) calm *= .7; // everyone watches the ball
      c.p -= dt * W.drain * calm / c.max;
      if (W.sip && (c.sip -= dt) <= 0) { c.sip = 15; if (c.p < .95) { c.p = Math.min(1, c.p + W.sip); emit('sip', { x: c.x, y: c.k === 'donor' ? 50 : 160 }); } }
      if (was >= .2 && c.p < .2) emit('low', {});
      if (c.p <= 0) {
        if (c.k === 'donor') R.walkD++; else R.walkC++;
        S.grants.forEach(function (a) { var g = T.G[a.id]; if (g.maxWalk != null && (!g.donorOnly || c.k === 'donor')) a.walk++; });
        leave(c, 'angry'); emit('sfx', { s: 'sigh' });
        emit('float', { x: c.x, y: c.k === 'donor' ? 46 : 150, text: 'Walked out', bad: 1 });
      }
    }
  }

  /* ---------- the Tech Spa: a bar only fills while someone is there helping, and never drains ---------- */
  function spaAt(S, i) { return S.R.spa.filter(function (c) { return c.st === 'wait' && c.seat === i; })[0]; }
  T.spaAt = spaAt;
  T.spaFor = function (c) { return T.ISSUES[c.iss] || T.ISSUES[0]; };
  function gift() { // now and then someone leaves a little something. Most are around $20, and once in a long while it's a big one
    var z = Math.random();
    return z < .1 ? RI(5, 11) : z < .82 ? RI(12, 30) : z < .93 ? RI(7, 15) * 5 : z < .985 ? RI(8, 30) * 10 : RI(7, 20) * 50;
  }
  T.gift = gift;
  function help(S, c, dt) { // true once they're all set
    c.h += dt * T.SPA.kit[S.lv.spaKit] / c.need; c.by = S.R.time;
    if (c.h < 1) return false;
    var R = S.R, q = T.spaFor(c), g = Math.random() < .4 ? gift() : 0;
    c.h = 1; c.st = 'out'; c.mood = 'happy'; c.path = [[T.GATE, 92], [T.GATE, 122], [48, 122], [T.DOOR.x + 1, 102], [T.DOOR.x, T.DOOR.y]];
    R.helped++; S.stats.spa = (S.stats.spa || 0) + 1; R.notes.push(card(c, q)); credit(S, 'spa', 1, { who: c.who, kind: q.kind });
    if (g) { R.gifts += g; S.cash += g; }
    emit('sfx', { s: g ? 'cash' : 'ready' }); emit('heart', { x: c.x, y: 60 });
    emit('float', { x: c.x, y: 60, text: g ? '+$' + g + ' donation' : 'Thank you!', gold: g >= 100 ? 1 : 0 });
    if (g >= 100) emit('gift', { n: g });
    return true;
  }
  function spa(S, dt) {
    var R = S.R, i;
    for (i = R.spa.length - 1; i >= 0; i--) {
      var c = R.spa[i]; if (c.st === 'wait') continue;
      if (!step(c, c.path[0][0], c.path[0][1], (c.st === 'out' ? 120 : 105) * dt)) continue;
      c.path.shift(); if (c.path.length) continue;
      if (c.st === 'out') R.spa.splice(i, 1); else { c.st = 'wait'; c.dir = 'f'; }
    }
  }
  function specialist(S, e, dt) { // sits with one person until they're done, and leaves whoever the player is helping to the player
    var R = S.R, next = R.q[0], c, v = T.BASE_SPEED * .8 * dt;
    var free = R.spa.filter(function (c) { return c.st === 'wait' && c.id !== R.help && !(next && next.k === 'spa' && next.i === c.seat); });
    if (e.wait > 0) { e.wait -= dt; e.moving = false; return; }
    c = free.filter(function (c) { return c.id === e.with; })[0] || free.sort(function (a, b) { return b.h - a.h || a.id - b.id; })[0];
    if (!c) { e.with = 0; e.moving = !step(e, e.home, T.WALK_Y, v); if (!e.moving) e.dir = 'f'; return; }
    e.with = c.id; e.moving = true;
    if (!walk(e, c.x + 6, 132, v)) return;
    e.moving = false; e.dir = 'b';
    if (help(S, c, dt)) { e.with = 0; e.wait = .6; }
  }

  function benches(S, dt) {
    ['wipe', 'hw', 'os'].forEach(function (k) {
      S[k].forEach(function (j, i) {
        if (!j || j.t <= 0) return;
        j.t -= dt;
        var x = T.bayX(S, k, i);
        if (k === 'wipe' && j.d.dead && j.t <= j.dur / 2) {
          j.t = 0; j.d.known = true;
          emit('sfx', { s: 'buzz' }); emit('dead', { x: x, y: 62 });
          return;
        }
        if (j.t <= 0) {
          j.t = 0;
          if (k === 'wipe') j.d.stage = 1;
          else if (k === 'os') j.d.stage = 2;
          else {
            j.d.tier++; j.d.stage = 1; credit(S, 'pass', 1, { d: j.d });
            if (j.two) { // straight into the second pass, so nobody takes it in between
              j.two = 0;
              if (S.parts > 0) { S.parts--; j.t = j.dur; }
              else emit('float', { x: x, y: 60, text: 'No part for ★★★', bad: 1 });
            }
          }
          emit('sfx', { s: 'chime' }); emit('burst', { x: x, y: 66, c: 'spark' });
        }
      });
    });
  }
  T.bayX = function (S, k, i) { return T.BENCH_X[k] + (i - (T.bays(S, k) - 1) / 2) * T.BAY_DX; };

  function player(S, dt) {
    var R = S.R;
    if (R.pause > 0) { R.pause -= dt; return; }
    if (R.help) { // helping goes on until they're done, or until something new is tapped
      var who = R.spa.filter(function (c) { return c.id === R.help && c.st === 'wait'; })[0];
      if (!who || R.q.length > R.helpQ) R.help = 0;
      else { S.moving = false; S.dir = 'b'; R.back = 0; if (help(S, who, dt)) { R.help = 0; R.pause = .3; emit('cheer', {}); } return; }
    }
    var t = R.q[0]; S.moving = !!t;
    if (!t) { // nothing to do: step back so the desk and its sign are in view
      if (S.py < T.WALK_Y - 1 && (R.back = (R.back || 0) + dt) > .5) { var b = { x: S.px, y: S.py, dir: S.dir }; S.moving = !step(b, S.px, T.WALK_Y, T.speed(S) * .6 * dt); S.py = b.y; S.dir = 'f'; }
      return;
    }
    R.back = 0;
    var g = T.stand(t), o = { x: S.px, y: S.py, dir: S.dir };
    var there = walk(o, g.x, g.y, T.speed(S) * dt);
    S.px = o.x; S.py = o.y; S.dir = o.dir;
    if (there) {
      S.dir = t.k === 'sell' ? 'r' : t.k === 'seat' || t.k === 'table' || t.k === 'bin' || t.i >= 12 ? 'f' : 'b';
      S.moving = false; R.q.shift(); T.interact(S, t); R.pause = .12;
      emit('did', { k: t.k, i: t.i });
    }
  }

  /* Bit and Byte. They live on two strips of floor: the aisle by the desks, and the front row by the chairs.
     Bit also jumps up on desks and window sills. An act is what they do once they get there. */
  var AISLE = 150, FRONT = 203, LINK = 220, FLOOR = 112;
  T.perches = function (S) { // where Bit can hop up: x and y of the paws
    var L = [[226, 76], [292, 76], [345, 76], [152, 79], [188, 44], [256, 44], [340, 44]];
    if (T.shelfSize(S) < 9) L.push([409, 93 - T.RISE - Math.ceil(T.shelfSize(S) / T.COLS) * 26]); // on top of the storage shelves
    return L;
  };
  T.naps = function (S) { // where Byte can curl up without covering anything
    var L = [[168, 116], [372, 118], [T.BONE.x + 4, T.BONE.y]];
    if (T.shelfSize(S) < 13) L.push([414, 200]);
    if (!T.tableSize(S)) L.push([290, 178], [325, 196]);
    if (S.lv.spa) L.push([511 + T.EX, 188], [511 + T.EX, 188]); // by the Tech Spa rug
    return L;
  };
  var SPA = [488, AISLE];
  function send(a, x, y) { // plan the walk, going around the chairs between the two strips
    SPA[0] = 488 + T.EX;
    if (x > 478 + T.EX && y > 165) { if (a.x > 478 + T.EX && a.y > 165 && !a.up) a.path = []; else { send(a, SPA[0], SPA[1]); } a.path.push([x, y]); a.to = x; a.ty = y; a.act = null; a.wait = 0; return; } // the Tech Spa's floor is open, so it's straight in from the aisle
    if (a.x > 478 + T.EX && a.y > 165 && !a.up) { var ox = a.x, oy = a.y; a.x = SPA[0]; a.y = SPA[1]; send(a, x, y); a.x = ox; a.y = oy; a.path.unshift(SPA.slice()); return; }
    a.path = []; if (a.up) { a.path.push([a.x, FLOOR, 1]); a.up = 0; }
    var from = a.path.length ? FLOOR : a.y, cx = a.x;
    if ((from > 165) !== (y > 165)) { var l = Math.max(cx, x) < 60 ? T.BONE.x : LINK, low = [l, FRONT], high = [l, AISLE]; a.path.push(from > 165 ? low : high, from > 165 ? high : low); }
    else if (y > 165 && Math.abs(x - cx) > 40 && (y < 200 || from < 200)) a.path.push([cx, FRONT], [x, FRONT]);
    a.path.push([x, y]); a.to = x; a.ty = y; a.act = null; a.wait = 0;
  }
  function chase(R, P) { // once around the shop, Bit in front
    var way = [[250, 130], [400, 126], [330, 148], [LINK, AISLE], [LINK, FRONT], [70, FRONT], [150, FRONT]];
    P.forEach(function (a) { send(a, way[0][0], way[0][1]); a.path = a.path.concat(way.slice(1)); a.to = way[6][0] + (a.k === 'dog' ? -34 : 0); a.path[a.path.length - 1] = [a.to, FRONT]; a.ty = FRONT; a.go = 'sit'; a.run = 1; if (a.k === 'dog') a.wait = .5; });
  }
  function pets(S, dt) {
    var R = S.R, P = R.pets || [], pair = P.length > 1, toys = S.lv.cat > 1 && S.lv.dog > 1 && pair, B = R.ball, idle = pair && P.every(function (a) { return !a.act && !a.go; });
    P.forEach(function (a) { if (!a.path) { a.path = []; a.y = FRONT; a.act = a.go = null; a.to = a.x; a.ty = a.y; a.wait = 1; if (B) B = R.ball = null; } }); // saved mid-shift by an older version
    if (pair && !B && (R.ballT = (R.ballT === undefined ? R0(10, 20) : R.ballT) - dt) <= 0 && idle) {
      if (!toys || Math.random() < .4) { chase(R, P); R.ballT = R0(26, 40); }
      else { // a game of ball, by the chairs or out in the aisle
        var at = pick([[106, FRONT], [106, FRONT], [262, 126], [330, 140]]);
        B = R.ball = { x: at[0], y: at[1], c: at[0], h: 0, dir: 1, t: 9, on: false };
        P.forEach(function (a) { send(a, at[0] + (a.k === 'cat' ? -32 : 32), at[1]); a.go = 'ball'; a.run = 1; });
      }
    }
    if (B) {
      if (!B.on) B.on = P.every(function (a) { return a.act === 'ball'; });
      else {
        B.x += B.dir * 46 * dt; B.h = Math.abs(Math.sin((B.x - B.c + 22) / 44 * Math.PI)) * 13; B.t -= dt;
        if ((B.dir > 0 && B.x > B.c + 21) || (B.dir < 0 && B.x < B.c - 21)) { B.dir *= -1; P.forEach(function (a) { if ((a.k === 'dog') === (B.dir < 0)) a.hop = .3; }); }
        if (B.t <= 0) { P.forEach(function (a) { a.act = a.go = null; a.wait = 1; emit('heart', { x: a.x, y: a.y - 17 }); }); R.ball = null; R.ballT = R0(28, 45); }
      }
    }
    P.forEach(function (a, n) {
      var o = P[1 - n];
      a.moving = false; a.hop = Math.max(0, (a.hop || 0) - dt);
      if (a.leap) { // in the air, on the way up or down
        a.leap.t += dt / .5; var u = Math.min(1, a.leap.t); a.y = a.leap.a + (a.leap.b - a.leap.a) * u; a.air = Math.sin(u * Math.PI) * 12;
        if (u < 1) return; a.leap = null; a.air = 0; if (a.go === 'perch') { a.act = 'perch'; a.go = null; a.wait = R0(8, 14); } return;
      }
      if (a.act === 'ball') { a.dir = a.k === 'cat' ? 'r' : 'l'; return; }
      if (a.wait > 0) { a.wait -= dt; return; }
      if (a.path.length) {
        a.act = null; var w = a.path[0], dx = w[0] - a.x, dy = w[1] - a.y, d = Math.sqrt(dx * dx + dy * dy), go = Math.min(d, (a.k === 'dog' ? 58 : 46) * (a.run ? 1.7 : 1) * dt);
        if (w[2]) { a.leap = { a: a.y, b: w[1], t: 0 }; a.up = w[2] === 2 ? 1 : 0; a.path.shift(); return; }
        a.moving = true; if (Math.abs(dx) > 1) a.dir = dx > 0 ? 'r' : 'l'; if (d > 0) { a.x += dx / d * go; a.y += dy / d * go; }
        if (d - go > .5) return;
        a.path.shift(); if (a.path.length) return;
        a.moving = false; a.run = 0;
        if (a.go) { a.act = a.go; a.go = null; if (a.act === 'sit') { a.act = null; a.wait = R0(4, 7); emit('heart', { x: a.x, y: a.y - 17 }); } else if (a.act !== 'ball') { a.wait = R0(9, 15); a.dir = 'r'; if (a.act === 'tree') a.hop = .3; } return; }
        a.wait = a.y > 190 ? R0(6, 10) : R0(2.5, 5); if (a.y > 190 && R.clients.some(function (c) { return c.st === 'wait' && Math.abs(c.x - a.x) < 30; })) emit('heart', { x: a.x, y: a.y - 17 });
        return;
      }
      a.act = null;
      var clear = function (x, y) { return !o || Math.abs((o.to === undefined ? o.x : o.to) - x) > 32 || Math.abs((o.ty === undefined ? o.y : o.ty) - y) > 24; };
      // someone waiting alone comes first, about half the time; the rest is for fun
      var c = R.clients.filter(function (c) { return c.st === 'wait' && clear(c.x, FRONT); }).sort(function (x, y) { return x.p - y.p; })[0], z = Math.random(), q;
      if (c && (a.last !== 'visit' ? z < .62 : z < .4)) { send(a, c.x + (c.x > 180 ? -17 : 17), FRONT); a.last = 'visit'; return; }
      z = Math.random();
      if (S.lv[a.k] > 1 && a.last !== 'toy' && z < .3) {
        q = a.k === 'cat' ? [T.CAT_TREE.x, T.CAT_TREE.y] : [T.BONE.x, T.BONE.y];
        if (clear(q[0], q[1])) { send(a, q[0], q[1]); a.go = a.k === 'cat' ? 'tree' : 'chew'; a.last = 'toy'; return; }
      }
      if (a.last !== 'rest' && z < .8) {
        if (a.k === 'cat' && S.lv.spa && Math.random() < .3 && clear(494 + T.EX, 158)) { send(a, 494 + T.EX, 158); a.go = 'perch'; a.last = 'rest'; return; } // the spa rug
        if (a.k === 'cat') { q = pick(T.perches(S)); send(a, q[0], FLOOR); a.path.push([q[0], q[1], 2]); a.go = 'perch'; a.ty = q[1]; a.last = 'rest'; return; }
        q = pick(T.naps(S).filter(function (q) { return clear(q[0], q[1]); })); if (q) { send(a, q[0], q[1]); a.go = 'nap'; a.last = 'rest'; return; }
      }
      q = [R0(60, S.lv.spa ? 560 + T.EX : 400), R0(114, 148)]; if (q[0] > T.GATE) q[1] = R0(136, 158); if (Math.random() < .3) q = [R0(30, 205), FRONT];
      if (clear(q[0], q[1])) { send(a, q[0], q[1]); a.last = 'walk'; } else a.wait = .5;
    });
  }

  /* ---------- the team ---------- */
  // Which wiped machines should be upgraded for people waiting right now: {deviceId: targetTier}
  // With `ahead`, a trained Hardware Tech also counts clients still walking in, then keeps upgraded machines in stock.
  T.demand = function (S, ahead) {
    var need = [], pool = [], want = {}, used = {};
    S.R.clients.forEach(function (c) {
      if ((c.st !== 'wait' && !(ahead && c.st === 'in')) || T.need(c).tier < 2) return;
      for (var i = 0; i < c.n; i++) need.push(T.need(c));
    });
    if (!need.length && !ahead) return want;
    function add(d, fixed) { if (d) pool.push({ d: d, fixed: fixed }); }
    S.hands.forEach(function (d) { add(d, 1); }); S.table.forEach(function (d) { add(d, 1); });
    // work already under way comes first, so an equal machine on the shelf never steals its place
    S.hw.forEach(function (j) { if (j) add(j.d); }); S.R.emp.forEach(function (e) { add(e.hold); });
    S.shelf.forEach(function (d) { add(d); }); S.wipe.forEach(function (j) { if (j) add(j.d); });
    S.os.forEach(function (j) { if (j) add(j.d, 1); });
    need.sort(function (a, b) { return b.tier - a.tier; });
    need.forEach(function (p) {
      var best = null;
      pool.forEach(function (o) {
        var d = o.d; if (used[d.id] || d.stage < 1 || p.types.indexOf(d.y) < 0) return;
        if (d.tier < p.tier && o.fixed) return;
        if (!best || (d.tier >= p.tier) > (best.tier >= p.tier) || (d.tier < p.tier && best.tier < p.tier && (d.tier > best.tier || (d.tier === best.tier && d.stage < best.stage)))) best = d;
      });
      if (best) { used[best.id] = 1; if (best.tier < p.tier) want[best.id] = p.tier; }
    });
    if (ahead) (S.lv.out >= 3 ? [['l', 3], ['d', 3], ['l', 2], ['d', 2]] : S.lv.out === 2 ? [['l', 2], ['d', 2]] : []).forEach(function (n) {
      var fit = pool.filter(function (o) { return o.d.y === n[0] && !used[o.d.id] && o.d.stage > 0; }), got = fit.filter(function (o) { return o.d.tier === n[1]; })[0];
      if (!got) got = fit.filter(function (o) { return !o.fixed && o.d.stage === 1 && o.d.tier < n[1] && S.parts >= n[1] - o.d.tier + 2; }).sort(function (a, b) { return b.d.tier - a.d.tier; })[0]; // leaves 2 parts for you
      if (got) { used[got.d.id] = 1; if (got.d.tier < n[1]) want[got.d.id] = n[1]; }
    });
    return want;
  };
  function plan(S) { return T.demand(S, S.lv.hwT > 1); }
  function handy(S, e, k) { // an open bay no teammate is already walking to
    for (var i = 0; i < T.bays(S, k); i++) if (!S[k][i] && !S.R.emp.some(function (o) { return o !== e && o.hold && o.task && o.task.k === k && o.task.i === i; })) return i;
    return -1;
  }
  function spares(S) { return S.shelf.filter(function (d) { return d && d.stage === 1 && d.tier === 1; }); }

  function source(S, e) { // what this teammate should pick up next
    var R = S.R, busy = {}, i, j, d, free = countFree(S), size = T.shelfSize(S);
    R.emp.forEach(function (o) { if (o !== e && o.task && o.task.id) busy[o.task.id] = 1; });
    var ok = function (d) { return d && !busy[d.id]; };
    var raws = S.shelf.filter(function (d) { return d && d.stage === 0; }).length;
    if (e.k === 'clerk') {
      var room = (free > 0 && raws < Math.max(2, size - 2)) || freeBay(S, 'wipe') >= 0;
      var ds = R.donors.filter(function (c) { return c.st === 'wait' && ok(c.dev) && (room || c.dev.known); }).sort(function (a, b) { return a.p - b.p; });
      if (ds.length) return { k: 'spot', i: ds[0].spot, id: ds[0].dev.id };
      for (i = 0; i < 3; i++) if (ok(S.counter[i]) && S.counter[i].stage === 0 && (room || S.counter[i].known)) return { k: 'spot', i: i, id: S.counter[i].id };
      return null;
    }
    if (e.k === 'wipeT') {
      for (i = 0; i < 3; i++) if ((j = S.wipe[i]) && jobDone(j) && ok(j.d) && j.d.known) return { k: 'wipe', i: i, id: j.d.id };
      for (i = 0; i < size; i++) if (ok(S.shelf[i]) && S.shelf[i].known) return { k: 'shelf', i: i, id: S.shelf[i].id };
      if (free > 0) for (i = 0; i < 3; i++) if ((j = S.wipe[i]) && jobDone(j) && ok(j.d)) return { k: 'wipe', i: i, id: j.d.id };
      if (freeBay(S, 'wipe') >= 0) {
        for (i = 0; i < size; i++) if (ok(S.shelf[i]) && S.shelf[i].stage === 0) return { k: 'shelf', i: i, id: S.shelf[i].id };
        for (i = 0; i < 3; i++) if (ok(S.counter[i]) && S.counter[i].stage === 0) return { k: 'spot', i: i, id: S.counter[i].id };
        if (!S.lv.clerk && free === 0) { d = R.donors.filter(function (c) { return c.st === 'wait' && ok(c.dev); })[0]; if (d) return { k: 'spot', i: d.spot, id: d.dev.id }; }
      }
      return null;
    }
    var want = plan(S);
    if (e.k === 'hwT') {
      for (i = 0; i < 2; i++) if ((j = S.hw[i]) && jobDone(j) && ok(j.d)) {
        if (want[j.d.id] > j.d.tier && S.parts > 0) return { k: 'hw', i: i, id: j.d.id, again: 1 };
        if (free > 0 || freeBay(S, 'os') >= 0) return { k: 'hw', i: i, id: j.d.id };
      }
      if (S.parts > 0 && freeBay(S, 'hw') >= 0) {
        for (i = 0; i < size; i++) if (ok(S.shelf[i]) && want[S.shelf[i].id]) return { k: 'shelf', i: i, id: S.shelf[i].id };
        for (i = 0; i < 3; i++) if ((j = S.wipe[i]) && jobDone(j) && ok(j.d) && want[j.d.id]) return { k: 'wipe', i: i, id: j.d.id };
      }
      return null;
    }
    // OS tech
    var full = S.lv.osT > 1 && T.org(S);
    if (full && T.staged(S, full).length >= full.n && !R.q.some(function (t) { return t.k === 'table' || t.k === 'seat'; })) return { k: 'table', i: 0, give: 1 }; // hand over a finished bulk order
    if (full && free > 0 && slot(S) < 0) for (i = 0; i < T.tableSize(S); i++) if (ok(S.table[i]) && !T.accepts(full, S.table[i])) return { k: 'table', i: i, id: S.table[i].id }; // clear what this group can't use
    if (free > 0) for (i = 0; i < 3; i++) if ((j = S.os[i]) && jobDone(j) && ok(j.d)) return { k: 'os', i: i, id: j.d.id };
    if (freeBay(S, 'os') >= 0) {
      var c = [], spare = { l: S.lv.out >= 2 ? 1 : 0, d: S.lv.out >= 2 && S.lv.adv >= 2 ? 1 : 0, c: 0 };
      if (free === 0) spare = { l: 0, d: 0, c: 0 };
      for (i = 0; i < size; i++) if (ok(S.shelf[i]) && S.shelf[i].stage === 1) c.push({ k: 'shelf', i: i, id: S.shelf[i].id, d: S.shelf[i] });
      ['hw', 'wipe'].forEach(function (k) { S[k].forEach(function (j, i) { if (jobDone(j) && ok(j.d) && j.d.stage === 1) c.push({ k: k, i: i, id: j.d.id, d: j.d }); }); });
      // keep a laptop and a desktop un-installed so there is something to upgrade
      c = c.filter(function (o) { if (want[o.id] && S.parts > 0) return false; if (o.d.tier === 1 && spare[o.d.y] > 0) { spare[o.d.y]--; return false; } return true; });
      if (S.lv.osT > 1) { // trained: whatever a waiting client could take comes first
        var asks = R.clients.filter(function (q) { return q.st === 'wait'; }).sort(function (a, b) { return a.p - b.p; }), made = S.shelf.concat(S.table, S.hands).filter(function (d) { return d && d.stage === 2; });
        asks = asks.filter(function (q) { var i = made.findIndex(function (d) { return T.accepts(q, d); }); if (i >= 0) made.splice(i, 1); return i < 0; });
        c.forEach(function (o) { o.rank = asks.findIndex(function (q) { return T.accepts(q, { y: o.d.y, tier: o.d.tier, stage: 2 }); }); if (o.rank < 0) o.rank = 99; });
        c.sort(function (a, b) { return a.rank - b.rank || b.d.tier - a.d.tier; });
      } else
      c.sort(function (a, b) { return b.d.tier - a.d.tier; });
      if (c[0]) return { k: c[0].k, i: c[0].i, id: c[0].id };
    }
    return null;
  }
  function needed(S, d) { // is someone in a chair counting on this one? Bulk orders are more patient, so they come second
    var ready = S.shelf.concat(S.hands).filter(function (x) { return x && x.stage === 2; });
    return S.R.clients.filter(function (c) { return c.st !== 'out' && !c.org; }).some(function (c) {
      var i = ready.findIndex(function (x) { return T.accepts(c, x); }); if (i >= 0) { ready.splice(i, 1); return false; }
      return T.accepts(c, d);
    }) || !ready.some(function (x) { return x.y === d.y && x.tier >= d.tier; }) && T.org(S).p > .35; // and keep a spare like it on the shelf for whoever walks in next, unless the order is getting urgent
  }
  function dest(S, e) { // where the machine in hand goes
    var d = e.hold, s = freeShelf(S), i;
    if (d.known) return { k: 'bin' };
    if (e.k === 'clerk' && S.lv.clerk > 1 && (i = handy(S, e, 'wipe')) >= 0) return { k: 'wipe', i: i };
    if (e.k === 'clerk' || (e.k === 'wipeT' && d.stage === 0)) {
      i = freeBay(S, 'wipe');
      var raws = S.shelf.filter(function (d) { return d && d.stage === 0; }).length;
      if (e.k === 'wipeT' && i >= 0) return { k: 'wipe', i: i };
      if (s >= 0 && (raws < Math.max(2, T.shelfSize(S) - 2) || i < 0)) return { k: 'shelf', i: s };
      return i >= 0 ? { k: 'wipe', i: i } : null;
    }
    if (e.k === 'wipeT' && S.lv.wipeT > 1 && d.stage === 1) {
      if (plan(S)[d.id] > d.tier && S.parts > 0) { if ((i = handy(S, e, 'hw')) >= 0) return { k: 'hw', i: i }; }
      else if ((d.y === 'c' || S.lv.out < 2 || s < 0 || spares(S).some(function (o) { return o.y === d.y; })) && (i = handy(S, e, 'os')) >= 0) return { k: 'os', i: i }; // one plain laptop and desktop stay back for upgrades
    }
    var o = e.k === 'osT' && S.lv.osT > 1 && d.stage === 2 && T.org(S);
    if (o && T.accepts(o, d) && T.staged(S, o).length < o.n && (i = slot(S)) >= 0 && !needed(S, d)) return { k: 'table', i: i };
    if (e.k === 'hwT') { if (S.parts > 0 && e.goal > d.tier && (i = freeBay(S, 'hw')) >= 0) return { k: 'hw', i: i }; }
    if ((e.k === 'hwT' || e.k === 'osT') && d.stage === 1 && (i = freeBay(S, 'os')) >= 0) return { k: 'os', i: i };
    if (s >= 0) return { k: 'shelf', i: s };
    if (d.stage === 1 && (i = freeBay(S, 'os')) >= 0) return { k: 'os', i: i };
    return null;
  }
  function grab(S, t) {
    var c, d, j;
    if (t.k === 'spot') {
      if ((c = donorAt(S, t.i)) && c.dev.id === t.id) return takeDonation(S, c);
      if ((d = S.counter[t.i]) && d.id === t.id) { S.counter[t.i] = null; return d; }
    } else if (t.k === 'table') { if ((d = S.table[t.i]) && d.id === t.id) { S.table[t.i] = null; return d; } }
    else if (t.k === 'shelf') { if ((d = S.shelf[t.i]) && d.id === t.id) { S.shelf[t.i] = null; return d; } }
    else if ((j = S[t.k][t.i]) && jobDone(j) && j.d.id === t.id) {
      if (t.again) { if (S.parts > 0) putBench(S, t.k, t.i, j.d); return null; }
      S[t.k][t.i] = null; return j.d;
    }
    return null;
  }
  /* What the player has queued belongs to the player. This acts the queue out on a copy of the shop and notes
     every machine, slot and bay it touches, so the team can work around them. */
  function claims(S) {
    var C = { at: {}, hands: [], parts: 0 }, n = T.events.length, X = JSON.parse(JSON.stringify(S)), P = ['shelf', 'counter', 'wipe', 'hw', 'os', 'table'], ids = {};
    function look() { var o = {}; P.forEach(function (k) { X[k].forEach(function (v, i) { o[(k === 'counter' ? 'spot' : k) + i] = JSON.stringify(v); }); }); X.R.donors.forEach(function (c) { if (c.dev) o['donor' + c.id] = c.dev.id; }); return o; }
    X.R.q.forEach(function (t) {
      if (T.BENCH[t.k]) X[t.k].forEach(function (j) { if (j && j.t < 5) j.t = 0; }); // may well be done by the time you get there
      if (t.k === 'shelf' || t.k === 'spot') C.at[t.k + t.i] = 1; // tapped is taken, even if your hands are full right now
      var a = look(); T.interact(X, t); var b = look();
      for (var k in a) if (a[k] !== b[k]) C.at[k] = 1;
      X.hands.forEach(function (d) { ids[d.id] = d; });
    });
    T.events.length = n;
    S.hands.forEach(function (d) { delete ids[d.id]; });
    for (var k in ids) C.hands.push(ids[k]);
    C.parts = Math.max(0, S.parts - X.parts);
    return C;
  }
  var TAKEN = { id: -1, y: '-', stage: 9, tier: 9 };
  function around(S, C) { // the shop as a teammate sees it: claimed places look busy, and claimed machines are already yours
    var V = Object.create(S), hide = function (k, name, v) { return S[k].map(function (o, i) { return C.at[name + i] ? v : o; }); };
    V.shelf = hide('shelf', 'shelf', TAKEN); V.counter = hide('counter', 'spot', TAKEN); V.table = hide('table', 'table', TAKEN);
    ['wipe', 'hw', 'os'].forEach(function (k) { V[k] = hide(k, k, { d: TAKEN, t: 99, dur: 99 }); });
    V.hands = S.hands.concat(C.hands); V.parts = Math.max(0, S.parts - C.parts);
    V.R = Object.create(S.R); V.R.donors = S.R.donors.filter(function (c) { return !C.at['donor' + c.id] && !(C.at['spot' + c.spot] && c.st !== 'out'); });
    return V;
  }
  function team(S, dt) {
    var R = S.R, V = null, view = function () { if (!R.q.length) return S; return V || (V = around(S, claims(S))); };
    if (!R.emp.length) return;
    var sig = R.q.map(function (t) { return t.k + t.i + t.b + t.s; }).join(), fresh = sig !== R.qsig; R.qsig = sig;
    function mine(t) { // is this spot still free for the team?
      if (!R.q.length || t.k === 'bin') return true;
      var v = view(), a = { spot: 'counter' }[t.k] || t.k;
      return v[a][t.i] === S[a][t.i] && !(t.k === 'spot' && donorAt(S, t.i) && v.R.donors.indexOf(donorAt(S, t.i)) < 0);
    }
    R.emp.forEach(function (e) {
      if (e.k === 'spaT') return specialist(S, e, dt);
      var pro = S.lv[e.k] > 1, v = T.BASE_SPEED * .8 * (pro ? T.TRAINED.walk : 1) * dt, rest = pro ? T.TRAINED.hands : 1;
      if (fresh && e.task && !mine(e.task)) { e.task = null; e.wait = 0; }
      if (e.wait > 0) { e.wait -= dt; e.moving = false; return; }
      if (!e.task) {
        e.task = e.hold ? dest(view(), e) : source(view(), e);
        if (!e.task) { e.moving = !step(e, e.home, T.WALK_Y, v); if (!e.moving) { e.dir = 'f'; e.wait = .25; } return; }
      }
      var t = e.task, g = T.stand(t);
      e.moving = true;
      if (!walk(e, g.x + 7, g.y + 3, v)) return;
      e.moving = false; e.task = null; e.dir = t.k === 'bin' || t.k === 'table' || t.i >= 12 ? 'f' : 'b';
      if (t.give) { var o = T.org(S); if (o && T.staged(S, o).length >= o.n && !R.q.some(function (q) { return q.k === 'table' || q.k === 'seat'; })) handBulk(S, o); e.wait = rest; return; }
      if (!mine(t) || (t.k === 'hw' && (e.hold || t.again) && view().parts < 1)) { V = null; e.wait = .2; return; }
      V = null;
      if (!e.hold) { e.goal = e.k === 'hwT' ? plan(view())[t.id] || 0 : 0; e.hold = grab(S, t); e.wait = (e.hold ? .15 : t.again ? 1 : .2) * rest; V = null; return; }
      if (t.k === 'bin') scrap(S, e.hold);
      else if (t.k === 'table') { if (S.table[t.i]) { e.wait = .2; return; } S.table[t.i] = e.hold; }
      else if (t.k === 'shelf') { if (S.shelf[t.i]) { e.wait = .2; return; } S.shelf[t.i] = e.hold; }
      else { if (S[t.k][t.i] || (t.k === 'hw' && S.parts < 1)) { e.wait = .2; return; } putBench(S, t.k, t.i, e.hold); }
      e.hold = null; e.wait = rest;
    });
  }

  T.update = function (S, dt) {
    var R = S.R; if (!R) return;
    if (!R.tut) {
      var before = R.time; R.time += dt;
      while (R.sched.length && R.sched[0].t <= R.time) { var e = R.sched.shift(); e.till = R.time + 10; R.hold.push(e); }
      R.hold = R.hold.filter(function (e) { // a full room: wait outside a little, then give up
        if (admit(S, e)) return false;
        if ((R.time < e.till || e.k === 'spa') && R.time < T.DOORS_CLOSE) return true;
        if (e.k === 'spa') return false; // they'll come back another day
        R.away++; return false;
      });
      if (before < T.DOORS_CLOSE && R.time >= T.DOORS_CLOSE) emit('closing', {});
      if (S.spill && S.spill.length) { var f = freeShelf(S); if (f >= 0) { S.shelf[f] = S.spill.shift(); } }
    }
    if (!R.tut) S.sell.forEach(function (j, i) { if (j && (j.t -= dt) <= 0) sold(S, i); });
    pets(S, dt); player(S, dt); team(S, dt); benches(S, dt); people(S, R.donors, dt); people(S, R.clients, dt); spa(S, dt);
    if (!R.tut && R.time >= T.SHIFT) { T.endShift(S); emit('end', {}); }
  };
})();
