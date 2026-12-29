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
T.OUT = [
  { n: [5, 6],   mix: { senior: 50, student: 50 } },
  { n: [7, 9],   mix: { senior: 30, student: 30, job: 40 } },
  { n: [9, 11],  mix: { senior: 20, student: 22, job: 28, art: 16, artist: 14 } },
  { n: [11, 14], mix: { senior: 18, student: 20, job: 28, art: 18, artist: 16 } }
];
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
      ['Workforce Center', 250, 'More clients. Job Seekers start visiting for ★★ machines.'],
      ['Arts & Schools Network', 650, 'Art Students and Digital Artists visit for ★★★ machines.'],
      ['Nonprofit Coalition', 1200, 'Community groups place bulk orders. Includes a 3-slot staging table.']] }] },
  { group: 'Refurbishing benches', items: [
    { k: 'wipe', name: 'Wipe Bench', base: 1, start: 'Basic bench', steps: [
      ['Faster wipes', 150, 'A laptop takes 5.5s instead of 8s.'],
      ['Second bay', 450, 'Wipe 2 machines at once.'],
      ['Third bay, fastest wipes', 900, 'Wipe 3 at once, 3.5s each.']] },
    { k: 'hw', name: 'Hardware Bench', base: 1, start: 'Basic bench', steps: [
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
    { k: 'table', name: 'Bulk Staging Table', base: 0, start: 'Comes with Nonprofit Coalition', steps: [
      ['5-slot table', 400, 'Allows bulk orders of 4 and 5. Used once you have Nonprofit Coalition.']] },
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
      ['Training', 4000, 'Works faster and plans ahead, keeping ★★ and ★★★ machines ready. Leaves you 2 spare parts.']] }] },
  { group: 'Break room', items: [
    { k: 'brk', name: 'Break room', base: 0, start: 'No breaks yet', steps: [
      ['Break time', 1000, 'Every 3 days, end the day with a surprise mini game. Win for cash, parts, and quicker feet the next day.'],
      ['A real break room', 2500, 'Visit between any two days. Pick any mini game, and pour a coffee to move faster.']] }] },
  { group: 'Shop pets', kind: 'pet', items: [
    { k: 'cat', name: 'Bit the cat', base: 0, steps: [['Adopt', 3000, 'Strolls the waiting room. Clients nearby stay patient much longer.'], ['Cat tree', 800, 'A tall perch by the door. Everyone waits a little more happily.']] },
    { k: 'dog', name: 'Byte the dog', base: 0, steps: [['Adopt', 3000, 'Trots over to whoever is getting impatient, and keeps them company.'], ['Chew bone', 800, 'His very own bone. Everyone waits a little more happily.']] }] },
  { group: 'Art for the walls', kind: 'art', items: [
    { k: 'art1', name: 'Autumn Path', base: 0, steps: [['Hang it', 400, 'A walk under golden leaves.']] },
    { k: 'art2', name: 'Mountain Lake', base: 0, steps: [['Hang it', 600, 'Still water, early morning.']] },
    { k: 'art3', name: 'Sunflowers', base: 0, steps: [['Hang it', 800, 'Bright, even on gray days.']] },
    { k: 'art4', name: 'Little Fox', base: 0, steps: [['Hang it', 1000, 'Curious about everything.']] },
    { k: 'art5', name: 'Starry Pines', base: 0, steps: [['Hang it', 1250, 'The forest after closing time.']] },
    { k: 'art6', name: 'The Heron', base: 0, steps: [['Hang it', 1500, 'Patience, in a frame.']] },
    { k: 'art7', name: 'Golden Leaf', base: 0, steps: [['Hang it', 2000, 'It looks a lot like her necklace.']] },
    { k: 'art8', name: 'Under the Old Oak', base: 0, steps: [['Hang it', 2500, 'Two people, one tree, all afternoon.']] }] },
  { group: 'The big dream', kind: 'dream', items: [
    { k: 'shop2', name: 'The Second Branch', base: 0, start: 'One shop', steps: [['Open a second shop', 30000, 'Everything has been leading here. It also sends home $500 a day.']] }] }
];
T.ART = [null, 214, 282, 346, 49, 69, 89, 109, 129]; // where each picture hangs
T.SHOP2_DAILY = 500;
T.CAT_TREE = { x: 12, y: 151, top: 34 }; T.BONE_X = 92;
T.UP = {};
T.UPGRADES.forEach(function (g) { g.items.forEach(function (u) { T.UP[u.k] = u; }); });

/* Grants. m: deliver | accept | scrap | pass | client | bulk. maxWalk: walk-outs allowed. */
T.GRANTS = [
  { id: 'chromebook', t: 1, days: 1, n: 3, pay: 140, name: 'Chromebook Express', desc: 'Distribute 3 Chromebooks', tag: 'Chromebook', m: 'deliver', type: 'c' },
  { id: 'school', t: 1, days: 1, n: 4, pay: 150, name: 'Back-to-School Basics', desc: 'Distribute 4 Student devices', tag: 'Student', m: 'deliver', who: ['student'] },
  { id: 'senior', t: 1, days: 1, n: 4, pay: 150, name: 'Senior Connectivity', desc: 'Distribute 4 Everyday/Senior devices', tag: 'Senior', m: 'deliver', who: ['senior'] },
  { id: 'door', t: 1, days: 1, n: 6, pay: 160, name: 'Open-Door Policy', desc: 'Accept 6 donations with no donor walk-outs', tag: 'Donations', m: 'accept', maxWalk: 0, donorOnly: true },
  { id: 'sweep', t: 1, days: 1, n: 4, pay: 200, name: 'Clean Sweep', desc: 'Finish a shift with no walk-outs and at least 4 deliveries', tag: 'No walk-outs', m: 'deliver', maxWalk: 0 },
  { id: 'zero', t: 1, days: 2, n: 4, pay: 175, name: 'Zero-Waste Workshop', desc: 'Scrap 4 dead machines for parts', tag: 'Scrap', m: 'scrap' },
  { id: 'laptop', t: 1, days: 2, n: 6, pay: 225, name: 'Laptop Lifeline', desc: 'Distribute 6 Laptops of any tier', tag: 'Laptop', m: 'deliver', type: 'l' },
  { id: 'access', t: 1, days: 2, n: 10, pay: 275, name: 'Neighborhood Access', desc: 'Distribute 10 devices of any type', tag: 'Any', m: 'deliver' },
  { id: 'weekend', t: 1, days: 3, n: 15, pay: 325, name: 'Weekend Momentum', desc: 'Distribute 15 devices of any type', tag: 'Any', m: 'deliver' },

  { id: 'sprint', t: 2, days: 1, n: 8, pay: 400, name: 'Speedy Service Sprint', desc: 'Distribute 8 devices in a single shift', tag: 'Any', m: 'deliver' },
  { id: 'friction', t: 2, days: 1, n: 7, pay: 425, name: 'Zero-Friction Shift', desc: 'Finish a shift with no walk-outs and at least 7 deliveries', tag: 'No walk-outs', m: 'deliver', maxWalk: 0 },
  { id: 'recycle', t: 2, days: 3, n: 8, pay: 400, name: 'Parts Recycling Drive', desc: 'Scrap 8 dead machines for parts', tag: 'Scrap', m: 'scrap' },
  { id: 'upgrade', t: 2, days: 2, n: 8, pay: 425, name: 'Upgrade Initiative', desc: 'Complete 8 Hardware Bench passes', tag: 'Hardware', m: 'pass' },
  { id: 'jobs', t: 2, days: 2, n: 6, pay: 450, name: 'Job Readiness Push', desc: 'Distribute 6 Job Seeker devices', tag: 'Job Seeker', m: 'deliver', who: ['job'] },
  { id: 'goodwill', t: 2, days: 2, n: 12, pay: 500, name: 'Community Goodwill', desc: 'Serve 12 clients with at most 1 walk-out', tag: 'Clients', m: 'client', maxWalk: 1 },
  { id: 'desktop', t: 2, days: 3, n: 8, pay: 550, name: 'Desktop Revival', desc: 'Distribute 8 Desktops of any tier', tag: 'Desktop', m: 'deliver', type: 'd' },
  { id: 'workforce', t: 2, days: 3, n: 10, pay: 650, name: 'Workforce Pipeline', desc: 'Distribute 10 devices at ★★ or better', tag: '★★+', m: 'deliver', tier: 2, bias: ['job', 'art', 'artist'], out: 2 },
  { id: 'county', t: 2, days: 3, n: 22, pay: 700, name: 'County Digital Bridge', desc: 'Distribute 22 devices of any type', tag: 'Any', m: 'deliver' },

  { id: 'blitz', t: 3, days: 1, n: 14, pay: 1000, name: 'Blitz Distribution', desc: 'Distribute 14 devices in a single shift', tag: 'Any', m: 'deliver' },
  { id: 'creative', t: 3, days: 3, n: 8, pay: 1150, name: 'Creative Futures Fund', desc: 'Distribute 8 devices to Art Students or Digital Artists', tag: 'Creative', m: 'deliver', who: ['art', 'artist'] },
  { id: 'mobile', t: 3, days: 3, n: 6, pay: 1200, name: 'Mobile Creator Fund', desc: 'Distribute 6 Art Student laptops', tag: 'Art Student', m: 'deliver', who: ['art'] },
  { id: 'studio', t: 3, days: 3, n: 5, pay: 1250, name: 'Studio Workstation Grant', desc: 'Distribute 5 Digital Artist desktops', tag: 'Artist', m: 'deliver', who: ['artist'] },
  { id: 'lab', t: 3, days: 3, n: 3, pay: 1350, name: 'School Lab Rollout', desc: 'Fulfill 3 Community Org bulk orders', tag: 'Bulk', m: 'bulk' },
  { id: 'heavy', t: 3, days: 3, n: 12, pay: 1400, name: 'Heavy-Duty Outreach', desc: 'Distribute 12 Desktops at ★★ or better', tag: 'Desktop ★★+', m: 'deliver', type: 'd', tier: 2, bias: ['job', 'artist'], out: 2 },
  { id: 'equity', t: 3, days: 4, n: 40, pay: 1650, name: 'Regional Digital Equity', desc: 'Distribute 40 devices of any type', tag: 'Any', m: 'deliver' },
  { id: 'coalition', t: 3, days: 4, n: 5, pay: 1900, name: 'Nonprofit Coalition Award', desc: 'Fulfill 5 Community Org bulk orders', tag: 'Bulk', m: 'bulk' },
  { id: 'flagship', t: 3, days: 3, n: 25, pay: 2100, name: 'Flagship Nonprofit Award', desc: 'Distribute 25 devices with no walk-outs', tag: 'No walk-outs', m: 'deliver', maxWalk: 0 }
];
T.G = {};
T.GRANTS.forEach(function (g) { T.G[g.id] = g; });

/* Shop layout in world units (one unit is one art pixel). */
T.W = 480; T.H = 204;
T.DOOR = { x: 21, y: 72 };
T.SPOTS = [64, 98, 132];
T.SEATS = [30, 71, 112, 153, 194];
T.BENCH_X = { wipe: 193, hw: 259, os: 325 };
T.BAY_DX = 19;
T.TABLE = { x: 289, y: 176 };
T.BIN = { x: 451, y: 175 };
T.SELL_X = [445, 467];
T.prize = function (S) { return { cash: Math.min(300, 40 + 10 * S.day), parts: 2 }; }; // one mini game prize a day
T.BREAK_EVERY = 3; T.PEP = .1; // days between breaks; extra walking speed from a win, and again from a coffee
T.TRAINED = { walk: 1.25, hands: .6 }; // trained staff walk faster and spend less time at each stop
T.shelfPos = function (i) { // slot 0 is bottom left, filling upward; 12 and up are the floor rack
  if (i >= 12) return { x: 365 + (i % 3) * 25, y: 187 - Math.floor((i - 12) / 3) * 26 };
  return { x: 382 + (i % 4) * 26, y: 80 - Math.floor(i / 4) * 26 };
};
T.stand = function (t) {
  if (t.k === 'spot') return { x: T.SPOTS[t.i], y: 116 };
  if (t.k === 'seat') return { x: T.SEATS[t.i], y: 146 };
  if (t.k === 'shelf' && t.i >= 12) return { x: T.shelfPos(t.i).x, y: 142 };
  if (t.k === 'shelf') return { x: Math.min(462, T.shelfPos(t.i).x), y: 114 };
  if (t.k === 'bin') return { x: 446, y: 152 };
  if (t.k === 'sell') return { x: 424, y: 136 };
  if (t.k === 'table') return { x: T.TABLE.x, y: 152 };
  return { x: T.BENCH_X[t.k], y: 116 };
};
