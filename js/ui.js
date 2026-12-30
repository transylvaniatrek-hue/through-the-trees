/* The page's own panels: HUD, title, receipt, workshop hub, dialogs. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, A = T.art, app, U = T.ui = {};
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var money = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
  var stars = function (n) { return '<span class="stars">' + '★★★'.slice(0, n) + '<i>' + '★★★'.slice(n) + '</i></span>'; };
  var quote = function (s) { return '“' + s.replace(/“/g, '‘').replace(/”/g, '’') + '”'; }; // quotes inside a quote
  U.money = money; U.tab = 'grants';
  U.init = function (a) { app = a; };
  U.show = function (id) { ['title', 'hud', 'hub', 'receipt', 'mini', 'finale'].forEach(function (k) { $(k).hidden = id.indexOf(k) < 0; }); };

  /* HUD: only touch the page when something changed */
  var last = {};
  function set(id, v, html) { if (last[id] !== v) { last[id] = v; if (html) $(id).innerHTML = v; else $(id).textContent = v; } }
  U.hud = function () {
    var S = app.S, R = S.R; if (!R) return;
    var left = Math.max(0, Math.ceil(T.SHIFT - R.time));
    set('h-day', R.tut ? 'Practice' : 'Day ' + S.day);
    set('h-clock', R.tut ? 'no rush' : Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2));
    $('h-clock').classList.toggle('late', !R.tut && left <= 20);
    set('h-cash', money(S.cash)); set('h-parts', String(S.parts));
    set('h-pills', S.grants.map(function (a) {
      var g = T.G[a.id], st = T.grantState(a);
      return '<button class="pill ' + st + '" data-peek="' + g.id + '">' + (st === 'done' ? '✓ ' : '') + g.tag + ' ' + Math.min(a.p, g.n) + '/' + g.n + '</button>';
    }).join(''), 1);
  };
  U.sound = function () { $('h-mute').classList.toggle('off', T.muted); $('h-mute').setAttribute('aria-label', T.muted ? 'Turn sound on' : 'Turn sound off'); };
  U.coach = function (html) { $('coach').hidden = !html; $('coach-text').innerHTML = html || ''; U.fit(); };
  U.fit = function () { // keep the tutorial strip above the benches, whatever the text size
    var c = $('coach'), t = $('coach-text'), px = 17; if (c.hidden) return;
    t.style.fontSize = '';
    while (px > 11 && c.offsetTop + c.offsetHeight > T.view.oy + 43 * T.view.s) t.style.fontSize = 'calc(' + (--px) + 'px*var(--fz))';
  };
  function shrink(e, room) { e.style.transform = ''; var h = e.scrollHeight + 6; e.style.maxHeight = 'none'; if (h > room) e.style.transform = 'scale(' + room / h + ')'; }

  /* dialogs */
  U.modal = function (html, buttons, cls) {
    $('modal').hidden = false; $('modal').className = cls || '';
    $('modal-body').innerHTML = html;
    var row = $('modal-row'); row.innerHTML = '';
    (buttons || []).forEach(function (b, i) {
      var e = document.createElement('button'); e.className = b.cls || (i === 0 ? 'go' : 'quiet'); e.textContent = b.t;
      e.onclick = function () { T.sfx('tap'); if (b.keep) return b.f(e); U.close(); if (b.f) b.f(); };
      row.appendChild(e);
    });
    if (row.firstChild) row.firstChild.focus({ preventScroll: true });
  };
  U.close = function () { $('modal').hidden = true; };
  U.open = function () { return !$('modal').hidden; };

  function devPic(d, k) {
    var c = document.createElement('canvas'), g; c.width = 56; c.height = 52; c.r = 2; g = c.getContext('2d'); g.scale(2, 2); g.imageSmoothingEnabled = false; A.put(g, A.device(d), 1, 3); if (d.known || d.stage !== 1) A.put(g, A.badge(d.known ? 'x' : d.stage), 16, 0);
    if (d.stage) for (var i = 0; i < d.tier; i++) A.put(g, A.star(1), 1 + i * 6, 18);
    return T.pic(c, k || 2);
  }
  U.card = function (c) {
    var p = T.need(c), told = T.STORY[c.story];
    $('ref').hidden = false;
    if (c.k === 'spa') {
      var q = T.spaFor(c), it = A.brought(q.item);
      $('ref-in').innerHTML = '<div class="ref-top">' + T.pic(A.person(A.who(c), A.visitor(c), 'f', 'stand', 0, c.h > .6 ? 'happy' : ''), 2.4) + '<div><h2>' + q.name + '</h2><p>' + quote(q.say) + '</p></div></div>' +
        '<div class="spa-row">' + T.pic(it, it.width > 20 ? 1.7 : 2) + '<b>' + T.KINDS[q.kind] + '</b><span class="spa-bar"><i style="width:' + Math.round(c.h * 100) + '%"></i></span></div>';
      return shrink($('ref-in'), T.view.H - 14);
    }
    $('ref-in').innerHTML = '<div class="ref-top">' + T.pic(A.person(A.who(c), A.visitor(c), 'f', 'stand', 0, 'happy'), 2.4) +
      '<div><h2>' + (c.org && !told ? 'Community Org' : p.name) + '</h2><p>' + quote(p.say) + '</p>' + (c.org ? '<p class="small">Gather <b>' + c.n + ' machines</b> on the table.</p>' : T.wanted(app.S, c) ? '<p class="small"><b>Counts toward a grant you’re tracking.</b></p>' : '') + '</div></div>' +
      '<div class="ref-dev">' + ['c', 'l', 'd'].map(function (y) { var ok = p.types.indexOf(y) >= 0; return '<div class="' + (ok ? 'yes' : 'no') + '">' + T.pic(A.device({ y: y, stage: 2, tier: 1 }), 2) + '<b>' + T.DEVICES[y].name + '</b><span>' + (ok ? money(T.PAY[p.tier][y]) : 'No') + '</span></div>'; }).join('') + '</div>' +
      '<p class="need">' + stars(p.tier) + (p.tier < 3 ? ' or better' : ' required') + '</p>';
    shrink($('ref-in'), T.view.H - 14);
  };
  U.hideCard = function () { $('ref').hidden = true; };

  U.peek = function (id) {
    var g = T.G[id], a = app.S.grants.filter(function (x) { return x.id === id; })[0]; if (!a) return;
    U.modal('<h2>' + g.name + '</h2><p>' + g.desc + '.</p>' + bar(a) + '<p class="small">' + days(a.left) + ' · pays ' + money(T.grantPay(app.S, g)) + '</p>', [{ t: 'Back to work' }]);
  };
  function days(n) { return n === 1 ? 'Last day' : n + ' days left'; }
  function bar(a) {
    var g = T.G[a.id], st = T.grantState(a);
    return '<div class="bar ' + st + '"><i style="width:' + Math.min(100, a.p / g.n * 100) + '%"></i><span>' + (st === 'failed' ? 'Missed: someone walked out' : Math.min(a.p, g.n) + ' of ' + g.n) + '</span></div>';
  }

  U.full = function () { var b = $('t-full'); b.hidden = !app.canFull(); b.textContent = app.isFull() ? 'Exit full screen' : 'Full screen'; };

  /* title */
  U.title = function (save) {
    U.show(['title']); U.coach('');
    var on = save && save.phase !== 'tut';
    $('t-play').textContent = on ? 'Continue: Day ' + save.day : 'Open the shop';
    $('t-new').hidden = !on; U.full();
    var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    $('t-tip').hidden = !(ios && !navigator.standalone && window.top === window);
  };

  /* receipt */
  function thanks(n, spa) { // one person's thank-you, with their picture and what brought them in
    if (!n) return '';
    if (Array.isArray(n)) { var q = (spa ? T.ISSUES : T.FOLK.concat(T.GROUPS)).filter(function (q) { return q.name === n[1]; })[0]; if (!q) return ''; n = { k: spa ? 'spa' : 'client', who: q.who, look: 7, org: !spa && q.n ? 1 : 0, name: q.name, say: q.say, thanks: q.thanks }; } // saved before the cards
    if (spa ? n.iss == null : !n.story) (spa ? T.ISSUES : T.FOLK.concat(T.GROUPS)).forEach(function (q) { if (q.name === n.name) { if (spa) n.iss = q.i; else n.story = q.id; } }); // saved before everyone had their own look
    return '<article class="thx' + (spa ? ' spa' : '') + '"><div class="face">' + T.pic(A.person('thx' + A.who(n), A.visitor(n, 1), 'f', 'stand', 0, 'happy'), 2.4) + '</div><div><p><b>Why they came in' + (spa ? ' to the Tech Spa' : '') + '</b>' + quote(n.say) + '</p><h2>' + quote(n.thanks) + '</h2></div></article>';
  }
  U.receipt = function () {
    var S = app.S, r = S.receipt, stock = S.shelf.filter(Boolean).length + S.table.filter(Boolean).length + S.counter.filter(Boolean).length + S.hands.length;
    ['wipe', 'hw', 'os'].forEach(function (k) { stock += S[k].filter(Boolean).length; });
    var online = r.online || 0;
    U.show(['receipt']);
    var cards = thanks((r.words || [])[0]) + thanks(r.note, 1); $('receipt-in').className = cards ? 'two' : '';
    var walk = r.walkC + r.walkD;
    $('receipt-in').innerHTML = '<div class="slip"><div class="head"><button class="go" id="r-next">To the workshop hub</button><h1>Day ' + r.day + ' done</h1></div>' +
      '<div class="big"><div><b>' + r.delivered + '</b><span>machine' + (r.delivered === 1 ? '' : 's') + ' to new homes</span></div><div><b>' + money(r.stipends + r.bonus + r.paid + online + (r.branch || 0) + (r.gifts || 0)) + '</b><span>earned today</span></div></div>' +
      '<div class="cols"><dl><dt>Stipends</dt><dd>' + money(r.stipends) + '</dd>' + (r.bulk ? '<dt>Bulk order bonus (' + r.bulk + ')</dt><dd>' + money(r.bonus) + '</dd>' : '') +
      (r.sold ? '<dt>Sold online (' + r.sold + ')</dt><dd>' + money(online) + '</dd>' : '') + (r.helped ? '<dt>Tech Spa gifts (' + r.helped + ' helped)</dt><dd>' + money(r.gifts) + '</dd>' : '') + (r.branch ? '<dt>The Second Branch</dt><dd>' + money(r.branch) + '</dd>' : '') + '<dt>Grants</dt><dd>' + money(r.paid) + '</dd><dt>Walk-outs</dt><dd>' + (walk ? walk : 'None!') + '</dd>' + (r.away ? '<dt>Turned away, shop full</dt><dd>' + r.away + '</dd>' : '') + '<dt>Machines kept for tomorrow</dt><dd>' + stock + '</dd></dl>' +
      '<div class="gr">' + (r.grants.length ? r.grants.map(function (a) { var g = T.G[a.id]; return '<div class="' + a.st + '"><b>' + g.name + '</b><span>' + { done: 'Complete! +' + money(a.pay), open: Math.min(a.p, g.n) + ' of ' + g.n + ', ' + days(a.left).toLowerCase(), expired: 'Ended at ' + a.p + ' of ' + g.n + '. No penalty.', failed: 'Missed, too many walk-outs. No penalty.' }[a.st] + '</span></div>'; }).join('') : '<p>No grants were active today.</p>') + '</div></div>' + '</div>' +
      (cards ? '<div class="thxs">' + cards + '</div>' : '') + '<button class="go" id="r-end">To the workshop hub</button>';
    var e = $('receipt'); e.scrollTop = 0; $('r-end').hidden = true; $('r-end').hidden = e.scrollHeight <= e.clientHeight + 2; // when it scrolls, there's a second button at the end
    $('r-next').onclick = $('r-end').onclick = function () { T.sfx('tap'); app.toHub(); };
    if (r.paid) { T.sfx('fanfare'); }
  };

  /* hub */
  U.hub = function () {
    var S = app.S; U.show(['hub']);
    if (S.tutHub) U.tab = S.grants.length ? U.tab : 'grants';
    $('b-cash').textContent = money(S.cash); $('b-parts').textContent = S.parts + (S.parts === 1 ? ' part' : ' parts');
    $('b-start').textContent = 'Start Day ' + S.day;
    var more = T.tutPicks(S); $('b-start').disabled = !!more; if (more) $('b-start').textContent = 'Pick ' + (more > 1 ? '2 grants' : '1 more');
    $('b-start').classList.toggle('pulse', !!S.tutHub && !more);
    ['grants', 'upgrades', 'shop', 'play'].forEach(function (t) { $('tab-' + t).setAttribute('aria-selected', U.tab === t); });
    $('tab-play').hidden = S.lv.brk < 2; if (S.lv.brk < 2 && U.tab === 'play') { U.tab = 'grants'; return U.hub(); }
    var e = $('hub-in'), y = e.dataset.tab === U.tab ? e.scrollTop : 0;
    e.innerHTML = { grants: grants, upgrades: upgrades, shop: shop, play: T.mini.list }[U.tab](S); e.dataset.tab = U.tab; e.scrollTop = y;
  };
  function grants(S) {
    var n = T.grantSlots(S), full = S.grants.length >= n;
    var hint = (S.tutHub ? '<p class="hint">' + (!T.tutPicks(S) ? 'Both slots are full, so you’re ready. <b>Start Day 1!</b>' : S.grants.length ? 'Lovely choice. You have 2 slots, so <b>take the other one too</b>.' : '<b>You can work on 2 grants at once.</b> Take your first one. Matching deliveries count toward it.') + '</p>' : ''),
      active = (S.tutHub && !S.grants.length ? '' : '<h2>Active grants <small>' + S.grants.length + ' of ' + n + '</small></h2><div class="cards">' +
      (S.grants.map(function (a) { var g = T.G[a.id]; return '<div class="card on"><h3>' + g.name + '<b class="pay">' + money(T.grantPay(S, g)) + '</b></h3><p>' + g.desc + '.</p>' + bar(a) + '<div class="row"><span>' + days(a.left) + '</span>' + (S.tutHub ? '' : '<button class="quiet" data-drop="' + g.id + '">Drop</button>') + '</div></div>'; }).join('') || '<p class="empty">Nothing yet. Grants pay a bonus on top of your stipends.</p>') + '</div>'),
      board = '<h2>Grant board' + (S.lv.grant >= 3 ? '<button class="quiet" data-reroll="1"' + (S.rerolled ? ' disabled' : '') + '>' + (S.rerolled ? 'Reroll used today' : 'Reroll, free once a day') + '</button>' : '') + '</h2><div class="cards">' +
      (S.board.map(function (id) { var g = T.G[id]; return '<div class="card' + (T.tutPicks(S) ? ' glow' : '') + '"><h3>' + g.name + '<b class="pay">' + money(T.grantPay(S, g)) + '</b></h3><p>' + g.desc + '.</p><div class="row"><span>' + (g.days === 1 ? '1 day' : g.days + ' days') + '</span><button class="go" data-take="' + id + '"' + (full ? ' disabled' : '') + '>' + (full ? 'Slots full' : 'Take it') + '</button></div></div>'; }).join('') || '<p class="empty">That’s everything for today. New grants arrive tomorrow.</p>') + '</div>';
    if (S.tutHub && !S.board.length) board = '';
    return hint + (T.tutPicks(S) ? board + active : active + board);
  }
  function upgrades(S) {
    return T.UPGRADES.map(function (gr) {
      return '<h2>' + gr.group + '</h2><div class="cards">' + gr.items.map(function (u) {
        var lock = T.locked(S, u.k), lv = S.lv[u.k] - u.base, s = u.steps[lv], hire = gr.group === 'Team' || !!gr.kind, now = lv ? u.steps[lv - 1][0] : u.start;
        var pips = u.steps.length > 1 ? '<span class="pips">' + u.steps.map(function (_, i) { return '<i' + (i < lv ? ' class="on"' : '') + '></i>'; }).join('') + '</span>' : '';
        var face = gr.kind === 'pet' ? (s && lv ? u.k === 'cat' ? T.pic(A.catTree(), 1.6) : T.pic(A.bone(), 3.2) : T.pic(A.pet(u.k, 0, 0), 2)) : gr.kind ? '' : hire ? T.pic(A.person(A.staff(S, u.k), A.LOOK[A.staff(S, u.k)], 'f', 'stand', 0, 'happy'), 1.35) : '';
        if (lock && s) return '<div class="card locked' + (hire ? ' staff' : '') + '">' + face + '<h3>' + u.name + '</h3><p>' + { hw: 'Adds stars to machines, for clients who need something faster.', hwT: 'Runs the Upgrade Bench for you.', table: 'More room for bulk orders.', spaKit: 'Handouts and guides, so helping someone goes faster.', spaT: 'Helps people at the Tech Spa for you.' }[u.k] + '</p><div class="row"><span class="needs">Opens with ' + lock + (T.NEEDS[u.k][0] === 'out' ? ', under Outreach' : '') + '</span></div></div>';
        if (gr.kind) return '<div class="card ' + gr.kind + (s ? '' : ' max') + '">' + face + '<h3>' + u.name + '</h3><p>' + (s ? (gr.kind === 'pet' && lv ? '<b>' + s[0] + '.</b> ' : '') + s[2] : { pet: u.k === 'cat' ? 'Part of the family, and queen of the cat tree.' : 'Part of the family, with a bone to guard.', dream: 'Open, and doing wonderfully. It sends home $500 a day.' }[gr.kind]) + '</p><div class="row">' + (s ? '<span></span><button class="go" data-buy="' + u.k + '"' + (S.cash < s[1] ? ' disabled' : '') + '>' + (gr.kind === 'pet' && lv ? 'Buy' : s[0]) + ' ' + money(s[1]) + '</button>' : '<span class="owned">✓ Yours</span>' + (gr.kind === 'dream' ? '<button class="quiet" data-finale="1">See the party again</button>' : '')) + '</div></div>';
        return '<div class="card' + (hire ? ' staff' : '') + (s ? '' : ' max') + '">' + face + '<h3>' + u.name + pips + '</h3>' +
          (s ? (hire ? '' : '<p class="small">Now: ' + now + '</p>') + '<p>' + (hire && !lv ? '' : '<b>' + s[0] + '.</b> ') + s[2] + '</p><div class="row"><span></span><button class="go" data-buy="' + u.k + '"' + (S.cash < s[1] ? ' disabled' : '') + '>' + (hire ? lv ? 'Train ' : 'Hire ' : 'Buy ') + money(s[1]) + '</button></div>'
            : '<p>' + (hire ? u.steps[u.steps.length - 1][2] : now + '.') + '</p><div class="row"><span class="owned">✓ ' + (hire ? u.steps.length > 1 ? 'Hired and trained' : 'Hired' : 'Fully upgraded') + '</span></div>') + '</div>';
      }).join('') + '</div>';
    }).join('');
  }
  function shop(S) {
    var b = function (at, price, off, label) { return '<button class="go" ' + at + (S.cash < price || off ? ' disabled' : '') + '>' + (off ? label : money(price)) + '</button>'; };
    var lock = T.locked(S, 'hw');
    return '<h2>Spare parts <small>' + S.parts + ' in the pool</small></h2><p class="lead">' + (lock ? 'Parts are for the Upgrade Bench, which opens with ' + lock + '. Any you scrap now are saved for then.' : 'Each pass on the Upgrade Bench uses 1 part and adds a star.') + '</p><div class="cards">' +
      '<div class="card buy">' + T.pic(A.icon('part'), 2.4) + '<h3>1 part</h3>' + b('data-parts="1"', T.PART_PRICE, lock, 'Later') + '</div><div class="card buy">' + T.pic(A.icon('part'), 2.4) + '<h3>5-part pack</h3>' + b('data-parts="5"', T.PACK_PRICE, lock, 'Later') + '</div></div>' +
      '<h2>One-day campaigns</h2><div class="cards"><div class="card"><h3>Donation Drive</h3><p>40% more donors for the next shift.</p><div class="row"><span></span>' + b('data-boost="drive"', T.BOOST_PRICE, S.boost.drive, 'Booked') + '</div></div>' +
      '<div class="card"><h3>Outreach Push</h3><p>40% more clients for the next shift.</p><div class="row"><span></span>' + b('data-boost="push"', T.BOOST_PRICE, S.boost.push, 'Booked') + '</div></div></div>';
  }
  U.hubTap = function (b) {
    var d = b.dataset, S = app.S, ok = true;
    if (d.take) { ok = T.takeGrant(S, d.take); if (ok) T.sfx('ready'); }
    else if (d.drop) {
      return U.modal('<h2>Drop this grant?</h2><p>' + T.G[d.drop].name + ' will lose its progress. There’s no other penalty.</p>', [{ t: 'Keep it' }, { t: 'Drop it', f: function () { T.dropGrant(S, d.drop); app.save(); U.hub(); } }]);
    }
    else if (d.finale) return app.finale();
    else if (d.mini) return T.mini.open(d.mini);
    else if (d.cup) { S.brk.cup = 1; T.sfx('ready'); }
    else if (d.reroll) { ok = T.reroll(S); T.sfx('pick'); }
    else if (d.buy) { ok = T.buy(S, d.buy); if (ok) T.sfx('buy'); if (ok && d.buy === 'brk') { app.save(); if (S.lv.brk > 1) U.tab = 'play'; U.hub(); return U.modal(S.lv.brk > 1 ? '<h2>The break room is open</h2><p>Pour a coffee, or pick any mini game. You’ll find it in the new tab whenever you’re between days.</p>' : '<h2>Breaks are on the calendar</h2><p>The first one comes at the end of Day ' + S.day + ', then every ' + T.BREAK_EVERY + ' days. Which mini game you get is a surprise.</p>', [{ t: 'Lovely' }], 'party'); } if (ok && d.buy === 'shop2') { app.save(); return app.finale(); } if (ok && (d.buy === 'cat' || d.buy === 'dog') && S.lv.cat > 1 && S.lv.dog > 1) { app.save(); U.hub(); T.sfx('fanfare'); return U.modal('<h2>A surprise!</h2><p class="trio">' + T.pic(A.pet('cat', 0, 0), 2.5) + ' ' + T.pic(A.ball(0), 3) + ' ' + T.pic(A.pet('dog', 0, 0), 2.5) + '</p><p>Bit and Byte found a ball under the workbench. Watch for them playing together during the day.</p>', [{ t: 'Aww!' }], 'party'); } }
    else if (d.parts) { ok = T.buyParts(S, +d.parts); if (ok) T.sfx('buy'); }
    else if (d.boost) { ok = T.buyBoost(S, d.boost); if (ok) T.sfx('buy'); }
    if (ok) { app.save(); U.hub(); }
  };

  /* menus */
  U.guide = function (back) {
    var d = function (y, s, t, x) { return devPic({ y: y, stage: s, tier: t || 1, known: x }, 1.7); };
    U.modal('<h2>How the shop works</h2><div class="guide"><div>' + d('l', 0) + '<p><b>Raw.</b> Take it to the Wipe Bench.</p></div><div>' + d('l', 0, 1, 1) + '<p><b>Dead.</b> Take it to the Scrap Bin for parts.</p></div><div>' + d('l', 1) + '<p><b>Wiped.</b> Take it to the OS Bench, or first to the Upgrade Bench if someone needs more stars.</p></div><div>' + d('l', 2, 2) + '<p><b>Ready.</b> Hand it to someone who needs it.</p></div></div>' +
      '<ul><li>Tap several places in a row and she’ll visit them in order. Tap the floor to cancel.</li><li>A client’s bubble shows every computer that works for them. Any one of those is fine, with at least that many stars.</li><li>Press and hold a waiting client to hear their story. Time stops while you look.</li><li>A ribbon on a bubble means that person counts toward a grant you’re tracking.</li><li>She can carry two laptops or Chromebooks, or one desktop.</li><li>More stars than asked for is always fine.</li><li>The Upgrade Bench opens when clients start asking for ★★ machines.</li><li>Once clients ask for ★★★ machines, tap the Upgrade Bench again while it’s working to give that machine two passes in a row, using 2 parts in total.</li><li>Too many of one kind? Put wiped or finished machines on the Sell table. They sell in 10 seconds for about half the usual stipend, and don’t count toward grants.</li><li>A finished machine can go back to the Upgrade Bench for another star. It then needs its OS again.</li><li>At the Tech Spa, someone’s bar fills only while she or the specialist is helping them. It never drains, so it’s fine to step away. Press and hold on someone to see what they need.</li></ul>', [{ t: 'Got it', f: back }], 'wide');
  };
  U.pause = function () {
    var S = app.S, full = app.canFull() ? [{ t: app.isFull() ? 'Exit full screen' : 'Full screen', f: function () { app.toggleFull(); app.paused = false; } }] : [];
    U.modal('<h2>Paused</h2><p>' + (S.phase === 'tut' ? 'Practice shift' : 'Day ' + S.day) + '. Your progress is saved.</p>', [
      { t: 'Resume', f: function () { app.paused = false; } }, { t: 'How to play', f: function () { U.guide(U.pause); } }].concat(full, [{ t: 'Title screen', f: function () { app.toTitle(); } }]), 'stack');
  };
  U.settings = function () {
    U.modal('<h2>Backup and options</h2><p>The game saves by itself on this device. A backup code moves your shop to another phone or computer.</p>', [
      { t: 'Get a backup code', f: function () { U.code(); } }, { t: 'Restore from a code', cls: 'quiet', f: function () { U.restore(); } }, { t: 'How to play', f: function () { U.guide(); } }, { t: 'Play the tutorial again', f: function () { app.replayTutorial(); } }, { t: 'Close' }], 'stack');
  };
  U.code = function () {
    var s = app.exportCode(); if (!s) return U.modal('<h2>No shop yet</h2><p>Play a little first, then come back for a backup code.</p>', [{ t: 'OK' }]);
    U.modal('<h2>Your backup code</h2><p>Copy it and keep it somewhere safe, such as a note or an email to yourself.</p><textarea id="code" readonly rows="3"></textarea>', [
      { t: 'Copy code', keep: 1, f: function (b) { var t = $('code'); t.select(); var ok = function () { b.textContent = 'Copied'; }; var old = function () { try { document.execCommand('copy') ? ok() : (b.textContent = 'Select and copy it'); } catch (e) { b.textContent = 'Select and copy it'; } }; navigator.clipboard ? navigator.clipboard.writeText(s).then(ok, old) : old(); } }, { t: 'Done' }]);
    $('code').value = s;
  };
  U.restore = function () {
    U.modal('<h2>Restore a shop</h2><p>Paste a backup code. It replaces the shop saved on this device.</p><textarea id="code" rows="3" aria-label="Backup code"></textarea><p id="code-err" class="err"></p>', [
      { t: 'Restore', keep: 1, f: function () { if (app.importCode($('code').value)) { U.close(); app.toTitle(); } else $('code-err').textContent = 'That code isn’t complete. Copy the whole thing and try again.'; } }, { t: 'Cancel' }]);
    $('code').focus();
  };
  function tipPic(k, title) { // the steps, in pictures
    var d = function (y, s, t) { return devPic({ y: y, stage: s, tier: t }, 1.7); }, to = '<i>→</i>';
    return '<p class="steps">' + (k === 'table' ? d('l', 2, 1) + d('l', 2, 1) + d('l', 2, 1) + to + T.pic(A.icon('org'), 3) : d('l', 1, 1) + to + d('l', 1, 2) + (/two/.test(title) ? to + d('l', 1, 3) : '') + to + T.pic(A.icon('senior'), 3)) + '</p>';
  }
  U.tip = function (title, body, then, k) { U.modal('<h2>' + title + '</h2>' + (k && k !== 'spa' ? tipPic(k, title) : '') + '<p>' + body + '</p>', [{ t: 'Got it', f: then }]); };
  void esc;
})();
