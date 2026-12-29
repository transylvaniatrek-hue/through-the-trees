/* Through the Trees: every balance number lives here. */
var T = (typeof window !== 'undefined' ? window : globalThis).T = {};

T.SHIFT = 150;          // seconds in a shift
T.DOORS_CLOSE = 130;    // no new visitors after this
T.BASE_SPEED = 420 / 2.4; // world units per second: 2.4s to cross the shop
T.DEVICES = {
  c: { name: 'Chromebook', plural: 'Chromebooks', mod: 0.65, hands: 1, maxTier: 1 },
  l: { name: 'Laptop', plural: 'Laptops', mod: 1, hands: 1, maxTier: 3 },
  d: { name: 'Desktop', plural: 'Desktops', mod: 1.15, hands: 2, maxTier: 3 }
};
T.PAY = { 1: { c: 25, l: 35, d: 45 }, 2: { l: 75, d: 95 }, 3: { l: 130, d: 160 } };
T.PERSONAS = {
  senior:  { name: 'Everyday / Senior', types: 'cld', tier: 1, patience: 40, say: 'Any working computer would be lovely.' },
  student: { name: 'Student', types: 'cl', tier: 1, patience: 40, say: 'Something I can carry to class, please!' },
  job:     { name: 'Job Seeker', types: 'ld', tier: 2, patience: 50, say: 'I need something quick for video interviews.' },
  art:     { name: 'Art Student', types: 'l', tier: 3, patience: 60, say: 'A powerful laptop for my design classes.' },
  artist:  { name: 'Digital Artist', types: 'd', tier: 3, patience: 60, say: 'A high-spec desktop for editing big files.' }
};
T.ORG_PATIENCE = 85;
T.DONOR_PATIENCE = 25;
T.BENCH = { // seconds and bays by level
  wipe: [[8, 1], [5.5, 1], [5.5, 2], [3.5, 3]],
  hw:   [[7, 1], [5, 1], [5, 2], [3.5, 2]],
  os:   [[8, 1], [5.5, 1], [5.5, 2], [3.5, 3]]
};
T.SHELF = [4, 6, 8, 12, 18];
T.ADV = [
  { n: [6, 7],   dead: .30, mix: { c: 45, l: 55, d: 0 },  parts: 1 },
  { n: [8, 9],   dead: .25, mix: { c: 28, l: 44, d: 28 }, parts: 1 },
  { n: [10, 12], dead: .15, mix: { c: 20, l: 46, d: 34 }, parts: 1 },
  { n: [13, 16], dead: .15, mix: { c: 16, l: 47, d: 37 }, parts: 2 }
];
T.OUT = [ // clients a day, and how many of each hundred need one, two or three stars
  { n: [5, 6],   mix: { 1: 100 } },
  { n: [7, 9],   mix: { 1: 60, 2: 40 } },
  { n: [9, 11],  mix: { 1: 42, 2: 28, 3: 30 } },
  { n: [11, 14], mix: { 1: 38, 2: 28, 3: 34 } }
];
T.PATIENCE = { 1: 40, 2: 50, 3: 60 };
T.WAIT = [ // patience drain, starting bonus, coffee recovery
  { drain: 1, bonus: 1 }, { drain: 1, bonus: 1 }, { drain: .85, bonus: 1 },
  { drain: .75, bonus: 1.1 }, { drain: .65, bonus: 1.1, sip: .08 }, { drain: .55, bonus: 1.1, sip: .08 }
];
/* Selling online: a share of the usual stipend for that machine and tier, rounded to $5. */
T.SELL = { ready: .6, wiped: .4, time: 10 };
T.sellPrice = function (d) { return Math.max(5, Math.round(T.PAY[d.tier][d.y] * (d.stage === 2 ? T.SELL.ready : T.SELL.wiped) / 5) * 5); };
T.PART_PRICE = 20; T.PACK_PRICE = 90; T.BOOST_PRICE = 50;

/* Upgrades. `base` is the level owned on a new save; steps are what can be bought, in order. */
T.UPGRADES = [
  { group: 'Community reach', items: [
    { k: 'adv', name: 'Advertising', base: 1, start: 'Flyers & Word of Mouth', steps: [
      ['Local Business Drives', 200, 'More donors, and they start bringing desktops.'],
      ['Corporate Tech Refresh', 600, 'Even more donors, with fewer dead machines.'],
      ['Regional E-Waste Partner', 1200, 'The most donors. Each dead machine gives 2 parts.']] },
    { k: 'out', name: 'Outreach', base: 1, start: 'Neighborhood Board', steps: [
      ['Workforce Center', 250, 'More clients, and some of them need a faster ★★ machine.'],
      ['Arts & Schools Network', 650, 'People with big projects visit for ★★★ machines.'],
      ['Nonprofit Coalition', 1200, 'Community groups place bulk orders. Includes a 3-slot staging table.']] }] },
  { group: 'Refurbishing benches', items: [
    { k: 'wipe', name: 'Wipe Bench', base: 1, start: 'Basic bench', steps: [
      ['Faster wipes', 150, 'A laptop takes 5.5s instead of 8s.'],
      ['Second bay', 450, 'Wipe 2 machines at once.'],
      ['Third bay, fastest wipes', 900, 'Wipe 3 at once, 3.5s each.']] },
    { k: 'hw', name: 'Upgrade Bench', base: 1, start: 'Basic bench', steps: [
      ['Better tools', 200, 'A pass takes 5s instead of 7s.'],
      ['Second bay', 550, 'Upgrade 2 machines at once.'],
      ['Pro toolkit', 1100, '2 bays, 3.5s a pass.']] },
    { k: 'os', name: 'OS Bench', base: 1, start: 'Basic bench', steps: [
      ['Faster installs', 150, 'A laptop takes 5.5s instead of 8s.'],
      ['Second bay', 450, 'Install on 2 machines at once.'],
      ['PXE server', 900, 'Install on 3 at once, 3.5s each.']] }] },
  { group: 'Capacity and mobility', items: [
    { k: 'shelf', name: 'Storage Shelves', base: 0, start: '4 slots', steps: [
      ['6 slots', 150, 'Room for 2 more machines.'],
      ['8 slots', 350, 'Room for 2 more machines.'],
      ['12 slots', 750, 'A full wall of storage.'],
      ['18 slots', 1400, 'A second rack by the Scrap Bin, with room for 6 more.']] },
    { k: 'table', name: 'Bulk Staging Table', base: 0, start: '3-slot table', steps: [
      ['5-slot table', 400, 'Allows bulk orders of 4 and 5.']] },
    { k: 'mob', name: 'Mobility Gear', base: 0, start: 'Everyday shoes', steps: [
      ['Comfy Sneakers', 150, 'Walk 20% faster.'],
      ['Heavy-Duty Straps', 400, 'Desktops no longer slow you down.'],
      ['Pro Running Shoes', 850, 'Walk 40% faster in total.']] },
    { k: 'scan', name: 'Diagnostic Scanner', base: 0, start: 'Not installed', steps: [
      ['Install scanner', 350, 'Dead machines are flagged as soon as they arrive.']] }] },
  { group: 'Waiting room', items: [
    { k: 'wait', name: 'Waiting Room', base: 0, start: '3 chairs, 2 donor spots', steps: [
      ['Extra Folding Chairs', 150, '5 chairs and 3 donor spots.'],
      ['Free Guest Wi-Fi', 300, 'Everyone’s patience drains 15% slower.'],
      ['Cushioned Chairs', 500, 'Drains 25% slower, and visitors start with more patience.'],
      ['Coffee & Water Station', 750, 'Drains 35% slower. Visitors perk up now and then.'],
      ['Ambient Music System', 1000, 'Drains 45% slower, with music in the shop.']] }] },
  { group: 'Tech Spa', items: [
    { k: 'spa', name: 'The Tech Spa', base: 0, start: 'Under a dust sheet', steps: [
      ['Open the Tech Spa', 2000, 'People come in for tech help. Some leave a donation, and new high-value grants open up.'],
      ['Second seat', 3000, 'Room to help 2 people, and more of them stop by.'],
      ['Third seat', 4500, 'Room to help 3 people, and even more stop by.']] },
    { k: 'spaKit', name: 'Support Materials', base: 0, start: 'Just good advice', steps: [
      ['Friendly how-to handouts', 800, 'Helping someone goes 25% faster.'],
      ['A full help library', 1600, 'Helping someone goes 60% faster in total.']] }] },
  { group: 'Grant writing', items: [
    { k: 'grant', name: 'Grant Office', base: 1, start: 'Local Grant Directory', steps: [
      ['Grant Writing Workshop', 300, '3 grants to choose from. All payouts +15%.'],
      ['AI Grant Assistant', 650, '4 grants to choose from, with one free reroll a day.'],
      ['Foundation Connections', 1100, 'Unlocks big prestige grants.'],
      ['Grant Strategist Software', 1800, 'Track 3 grants at once. All payouts another +20%.']] }] },
  { group: 'Team', items: [
    { k: 'clerk', name: 'Intake Clerk', base: 0, start: 'Open position', steps: [
      ['Hire', 1000, 'Greets donors and shelves what they bring.'],
      ['Training', 2000, 'Works faster, and takes donations straight to an open Wipe Bench.']] },
    { k: 'wipeT', name: 'Wipe Tech', base: 0, start: 'Open position', steps: [
      ['Hire', 1400, 'Runs the Wipe Bench and recycles dead machines.'],
      ['Training', 2800, 'Works faster, and carries wiped machines straight to the bench they need next.']] },
    { k: 'osT', name: 'OS Tech', base: 0, start: 'Open position', steps: [
      ['Hire', 1600, 'Runs the OS Bench and shelves finished machines.'],
      ['Training', 3200, 'Works faster, and fills and hands over bulk orders while you help everyone else.']] },
    { k: 'hwT', name: 'Hardware Tech', base: 0, start: 'Open position', steps: [
      ['Hire', 2000, 'Upgrades machines when a waiting client needs ★★ or ★★★.'],
      ['Training', 4000, 'Works faster and plans ahead, keeping ★★ and ★★★ machines ready. Leaves you 2 spare parts.']] },
    { k: 'spaT', name: 'Tech Spa Specialist', base: 0, start: 'Open position', steps: [
      ['Hire', 2500, 'Helps people at the Tech Spa all day, one at a time.']] }] },
  { group: 'Break room', items: [
    { k: 'brk', name: 'Break room', base: 0, start: 'No breaks yet', steps: [
      ['Break time', 1000, 'Every 3 days, end the day with a surprise mini game. Win for cash, parts, and quicker feet the next day.'],
      ['A real break room', 2500, 'Visit between any two days. Pick any mini game, and pour a coffee to move faster.']] }] },
  { group: 'Shop pets', kind: 'pet', items: [
    { k: 'cat', name: 'Bit the cat', base: 0, steps: [['Adopt', 3000, 'Explores the shop, hops up on the desks, and keeps waiting clients company so they stay patient.'], ['Cat tree', 800, 'A tall perch by the wall. Everyone waits a little more happily.']] },
    { k: 'dog', name: 'Byte the dog', base: 0, steps: [['Adopt', 3000, 'Trots around the shop, naps in cozy spots, and sits with whoever is getting impatient.'], ['Chew bone', 800, 'His very own bone. Everyone waits a little more happily.']] }] },
  { group: 'The big dream', kind: 'dream', items: [
    { k: 'shop2', name: 'The Second Branch', base: 0, start: 'One shop', steps: [['Open a second shop', 30000, 'Everything has been leading here. It also sends home $500 a day.']] }] }
];
T.OLD_ART = [400, 600, 800, 1000, 1250, 1500, 2000, 2500]; // wall art is gone; saves that bought art1 to art8 get these prices back
T.SHOP2_DAILY = 500;
T.CAT_TREE = { x: 12, y: 151, top: 34 }; T.BONE = { x: 10, y: 187 }; // both move further left when the screen has room beside the shop
// What has to be bought first: nothing in the shop shows up before there are clients who need it.
T.NEEDS = { hw: ['out', 2, 'Workforce Center'], hwT: ['out', 2, 'Workforce Center'], table: ['out', 4, 'Nonprofit Coalition'], spaKit: ['spa', 1, 'The Tech Spa'], spaT: ['spa', 1, 'The Tech Spa'] };
T.UP = {};
T.UPGRADES.forEach(function (g) { g.items.forEach(function (u) { T.UP[u.k] = u; }); });

/* Grants. m: deliver | accept | scrap | pass | client | bulk. maxWalk: walk-outs allowed. */
T.GRANTS = [
  { id: 'chromebook', t: 1, days: 1, n: 3, pay: 140, name: 'Chromebook Express', desc: 'Distribute 3 Chromebooks', tag: 'Chromebook', m: 'deliver', type: 'c' },
  { id: 'school', t: 1, days: 1, n: 4, pay: 150, name: 'Back-to-School Basics', desc: 'Give 4 students a computer', tag: 'Student', m: 'deliver', who: ['student'] },
  { id: 'senior', t: 1, days: 1, n: 4, pay: 150, name: 'Senior Connectivity', desc: 'Give 4 seniors a computer', tag: 'Senior', m: 'deliver', who: ['senior'] },
  { id: 'door', t: 1, days: 1, n: 6, pay: 160, name: 'Open-Door Policy', desc: 'Accept 6 donations with no donor walk-outs', tag: 'Donations', m: 'accept', maxWalk: 0, donorOnly: true },
  { id: 'sweep', t: 1, days: 1, n: 4, pay: 200, name: 'Clean Sweep', desc: 'Finish a shift with no walk-outs and at least 4 deliveries', tag: 'No walk-outs', m: 'deliver', maxWalk: 0 },
  { id: 'zero', t: 1, days: 2, n: 4, pay: 175, name: 'Zero-Waste Workshop', desc: 'Scrap 4 dead machines for parts', tag: 'Scrap', m: 'scrap' },
  { id: 'laptop', t: 1, days: 2, n: 6, pay: 225, name: 'Laptop Lifeline', desc: 'Distribute 6 Laptops of any tier', tag: 'Laptop', m: 'deliver', type: 'l' },
  { id: 'access', t: 1, days: 2, n: 10, pay: 275, name: 'Neighborhood Access', desc: 'Distribute 10 devices of any type', tag: 'Any', m: 'deliver' },
  { id: 'weekend', t: 1, days: 3, n: 15, pay: 325, name: 'Weekend Momentum', desc: 'Distribute 15 devices of any type', tag: 'Any', m: 'deliver' },

  { id: 'sprint', t: 2, days: 1, n: 8, pay: 400, name: 'Speedy Service Sprint', desc: 'Distribute 8 devices in a single shift', tag: 'Any', m: 'deliver' },
  { id: 'friction', t: 2, days: 1, n: 7, pay: 425, name: 'Zero-Friction Shift', desc: 'Finish a shift with no walk-outs and at least 7 deliveries', tag: 'No walk-outs', m: 'deliver', maxWalk: 0 },
  { id: 'recycle', t: 2, days: 3, n: 8, pay: 400, name: 'Parts Recycling Drive', desc: 'Scrap 8 dead machines for parts', tag: 'Scrap', m: 'scrap' },
  { id: 'upgrade', t: 2, days: 2, n: 8, pay: 425, name: 'Upgrade Initiative', desc: 'Complete 8 Upgrade Bench passes', tag: 'Upgrade', m: 'pass' },
  { id: 'jobs', t: 2, days: 2, n: 6, pay: 450, name: 'Job Readiness Push', desc: 'Give 6 people a computer for work or a job search', tag: 'Work', m: 'deliver', who: ['work'] },
  { id: 'goodwill', t: 2, days: 2, n: 12, pay: 500, name: 'Community Goodwill', desc: 'Serve 12 clients with at most 1 walk-out', tag: 'Clients', m: 'client', maxWalk: 1 },
  { id: 'desktop', t: 2, days: 3, n: 8, pay: 550, name: 'Desktop Revival', desc: 'Distribute 8 Desktops of any tier', tag: 'Desktop', m: 'deliver', type: 'd' },
  { id: 'workforce', t: 2, days: 3, n: 10, pay: 650, name: 'Workforce Pipeline', desc: 'Distribute 10 devices at ★★ or better', tag: '★★+', m: 'deliver', tier: 2, out: 2 },
  { id: 'county', t: 2, days: 3, n: 22, pay: 700, name: 'County Digital Bridge', desc: 'Distribute 22 devices of any type', tag: 'Any', m: 'deliver' },

  { id: 'blitz', t: 3, days: 1, n: 14, pay: 1000, name: 'Blitz Distribution', desc: 'Distribute 14 devices in a single shift', tag: 'Any', m: 'deliver' },
  { id: 'creative', t: 3, days: 3, n: 8, pay: 1150, name: 'Creative Futures Fund', desc: 'Give 8 artists and makers a computer', tag: 'Creative', m: 'deliver', who: ['art', 'artist'] },
  { id: 'mobile', t: 3, days: 3, n: 6, pay: 1200, name: 'Mobile Creator Fund', desc: 'Give 6 artists and makers a laptop', tag: 'Maker laptops', m: 'deliver', type: 'l', who: ['art', 'artist'] },
  { id: 'studio', t: 3, days: 3, n: 5, pay: 1250, name: 'Studio Workstation Grant', desc: 'Give 5 artists and makers a desktop', tag: 'Maker desktops', m: 'deliver', type: 'd', who: ['art', 'artist'] },
  { id: 'lab', t: 3, days: 3, n: 3, pay: 1350, name: 'School Lab Rollout', desc: 'Fulfill 3 Community Org bulk orders', tag: 'Bulk', m: 'bulk' },
  { id: 'heavy', t: 3, days: 3, n: 12, pay: 1400, name: 'Heavy-Duty Outreach', desc: 'Distribute 12 Desktops at ★★ or better', tag: 'Desktop ★★+', m: 'deliver', type: 'd', tier: 2, out: 2 },
  { id: 'equity', t: 3, days: 4, n: 40, pay: 1650, name: 'Regional Digital Equity', desc: 'Distribute 40 devices of any type', tag: 'Any', m: 'deliver' },
  { id: 'coalition', t: 3, days: 4, n: 5, pay: 1900, name: 'Nonprofit Coalition Award', desc: 'Fulfill 5 Community Org bulk orders', tag: 'Bulk', m: 'bulk' },
  { id: 'flagship', t: 3, days: 3, n: 25, pay: 2100, name: 'Flagship Nonprofit Award', desc: 'Distribute 25 devices with no walk-outs', tag: 'No walk-outs', m: 'deliver', maxWalk: 0 },

  // these open with the Tech Spa. `kind` is the sort of help, from issues.js
  { id: 'spaOpen', t: 3, spa: 1, days: 2, n: 6, pay: 900, name: 'Tech Help for All', desc: 'Help 6 people at the Tech Spa', tag: 'Tech Spa', m: 'spa' },
  { id: 'spaSenior', t: 3, spa: 1, days: 3, n: 5, pay: 1200, name: 'Never Too Late Fund', desc: 'Help 5 seniors at the Tech Spa', tag: 'Spa: Seniors', m: 'spa', who: ['senior'] },
  { id: 'spaJobs', t: 3, spa: 1, days: 3, n: 4, pay: 1300, name: 'Résumé Ready', desc: 'Help 4 people with jobs and résumés at the Tech Spa', tag: 'Spa: Jobs', m: 'spa', kind: 'job' },
  { id: 'spaAI', t: 3, spa: 1, days: 3, n: 4, pay: 1400, name: 'Future Skills Grant', desc: 'Help 4 people learn about AI and new software at the Tech Spa', tag: 'Spa: AI', m: 'spa', kind: 'ai' },
  { id: 'spaFamily', t: 3, spa: 1, days: 3, n: 5, pay: 1500, name: 'Family Connections Grant', desc: 'Help 5 people with family and memories at the Tech Spa', tag: 'Spa: Family', m: 'spa', kind: 'family' },
  { id: 'spaTrust', t: 3, spa: 2, days: 3, n: 14, pay: 1900, name: 'Digital Confidence Initiative', desc: 'Help 14 people at the Tech Spa', tag: 'Tech Spa', m: 'spa' },
  { id: 'spaHub', t: 3, spa: 3, days: 4, n: 26, pay: 2600, name: 'Community Tech Hub Award', desc: 'Help 26 people at the Tech Spa', tag: 'Tech Spa', m: 'spa' }
];
T.G = {};
T.GRANTS.forEach(function (g) { T.G[g.id] = g; });

/* Shop layout in world units (one unit is one art pixel). */
T.W = 578; T.H = 204; T.TOP = 14; // T.TOP: wall kept in view above y 0, for the top storage shelf
T.SPA = { x: 517, y: 84, at: [[], [517], [497, 537], [482, 517, 552]], w: [66, 66, 94, 108], n: [[0, 0], [3, 4], [5, 7], [8, 10]], time: 13, kit: [1, 1.25, 1.6] };
T.COLS = 3; T.EX = 0; T.D = 0; T.RISE = 0; T.GATE = 455;
/* Two ways to lay out the same room. Full screen: three shelves across. Short, wide screens (inside another app): four
   across, the Tech Spa further right, and less open floor, so everything is bigger. The game itself always runs on the
   full-depth floor; T.lift says how far up something standing at y is drawn. */
T.LAYOUTS = [{ w: 578, h: 204, top: 14, cols: 3, ex: 0, d: 0, up: 0 }, { w: 604, h: 186, top: 2, cols: 4, ex: 26, d: 18, up: 14 }];
T.layout = function (n) { // returns how far the Tech Spa moved
  var L = T.LAYOUTS[n], by = L.ex - T.EX;
  T.W = L.w; T.H = L.h; T.TOP = L.top; T.COLS = L.cols; T.EX = L.ex; T.D = L.d; T.RISE = L.up; T.GATE = 455 + L.ex;
  if (by) { T.SPA.x += by; T.SPA.at = T.SPA.at.map(function (a) { return a.map(function (x) { return x + by; }); }); }
  return by;
};
T.lift = function (y) { return Math.max(0, Math.min(T.D, Math.round((y - 104) / 41 * T.D))); };
T.DOOR = { x: 21, y: 72 };
T.SPOTS = [64, 98, 132];
T.SEATS = [30, 71, 112, 153, 194];
T.BENCH_X = { wipe: 193, hw: 259, os: 325 };
T.BAY_DX = 19;
T.TABLE = { x: 289, y: 176 };
T.BIN = { x: 451, y: 175 };
T.SELL_X = [418, 440];
T.prize = function (S) { return { cash: Math.min(300, 40 + 10 * S.day), parts: 2 }; }; // one mini game prize a day
T.BREAK_EVERY = 3; T.PEP = .1; // days between breaks; extra walking speed from a win, and again from a coffee
T.TRAINED = { walk: 1.25, hands: .6 }; // trained staff walk faster and spend less time at each stop
T.shelfPos = function (i) { // slot 0 is bottom left, filling upward; 12 and up are the floor rack
  if (i >= 12) return { x: 365 + (i % 3) * 25, y: 187 - T.D - Math.floor((i - 12) / 3) * 26 };
  return { x: 383 + (i % T.COLS) * 26, y: 80 - T.RISE - Math.floor(i / T.COLS) * 26 };
};
T.WALK_Y = 145; // the aisle, where people walk and wait, clear of the signs
T.DESK_Y = 118; // right up at a desk, while they work
T.stand = function (t) {
  if (t.k === 'spot') return { x: T.SPOTS[t.i], y: T.DESK_Y };
  if (t.k === 'seat') return { x: T.SEATS[t.i], y: 146 };
  if (t.k === 'shelf' && t.i >= 12) return { x: T.shelfPos(t.i).x, y: 142 };
  if (t.k === 'shelf') return { x: Math.min(462, T.shelfPos(t.i).x), y: 115 };
  if (t.k === 'spa') return { x: T.SPA.x + (t.dx || 0), y: 130 };
  if (t.k === 'bin') return { x: 446, y: 152 };
  if (t.k === 'sell') return { x: 397, y: 136 };
  if (t.k === 'table') return { x: T.TABLE.x, y: 152 };
  return { x: T.BENCH_X[t.k], y: T.DESK_Y };
};
