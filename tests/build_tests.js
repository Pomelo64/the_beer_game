/* Builds the 59 test diagrams for Beer Game Lab's performance assessment, and the answer sheet:
   each diagram's flaws, and the classification of each element the AI should give. Every diagram not drawn by hand starts
   from the authors' reference diagram of the retailer (src/sfd/key.js) and changes only what its description says.
   Run: node build_tests.js   (writes diagrams/*.json, answer_sheet.json, answer_sheet.csv, answer_sheet.md; checks each against the rules)
   CHECK_DIR=<folder> node build_tests.js checks diagrams saved from the app after import instead.
   There is no test of N5 (a flow attached at one end): the canvas cannot hold such a flow. */
const fs = require('fs'), path = require('path');
const M = require('../src/sfd/marking.js');
const FX = path.join(__dirname, '../src/sfd/fixtures/');
const load = f => JSON.parse(fs.readFileSync(FX + f));
const clone = o => JSON.parse(JSON.stringify(o));

// ---------- the reference (A1) and its expected classification ----------
const REF = clone(require('../src/sfd/key.js').plain.reference);
const MAP0 = { inventory: ['C1'], 'cases on order': ['C2'], backlog: ['C3'], 'total cost': ['C4'], 'orders placed': ['C5'], arrivals: ['C6'],
  'incoming orders': ['C7'], 'orders filled': ['C8'], shipments: ['C9'], 'cost per week': ['C10'], 'customer demand': ['C11'], 'wholesaler\'s capacity': ['C12'],
  'order decision': ['C13'], 'delivery delay': ['C14'], 'holding cost per case': ['C15'], 'backlog cost per case': ['C16'] };

// ---------- editing helpers ----------
const pos = (d, l) => { const e = d.stocks.concat(d.auxiliaries).find(x => x.label === l); return e ? [e.x, e.y] : null; };
const addStock = (d, l, x, y) => d.stocks.push({ label: l, x, y });
const addAux = (d, l, x, y) => d.auxiliaries.push({ label: l, x, y });
const addCloud = (d, x, y) => d.clouds.push({ label: 'cloud', x, y });
function addFlow(d, l, from, to, fromXY, toXY) {
  const a = fromXY || pos(d, from), b = toXY || pos(d, to);
  if (from === 'cloud') addCloud(d, a[0], a[1]);
  if (to === 'cloud') addCloud(d, b[0], b[1]);
  d.flows.push({ label: l, from, to, from_xy: a, to_xy: b, valve_xy: [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)] });
}
const delFlow = (d, l) => { const f = d.flows.find(x => x.label === l); d.flows = d.flows.filter(x => x !== f);
  ['from', 'to'].forEach(k => { if (f[k] === 'cloud') { const xy = f[k + '_xy']; d.clouds = d.clouds.filter(c => !(c.x === xy[0] && c.y === xy[1])); } });
  d.connectors = d.connectors.filter(c => c.from !== l && c.to !== l); };
const delNode = (d, l) => { d.stocks = d.stocks.filter(x => x.label !== l); d.auxiliaries = d.auxiliaries.filter(x => x.label !== l); d.connectors = d.connectors.filter(c => c.from !== l && c.to !== l); };
const link = (d, a, b) => d.connectors.push({ from: a, to: b });
const unlink = (d, a, b) => { d.connectors = d.connectors.filter(c => !(c.from === a && c.to === b)); };
function rename(d, map, a, b) {   // renames element a to b everywhere, and in the expected reading
  [].concat(d.stocks, d.auxiliaries, d.flows).forEach(e => { if (e.label === a) e.label = b; });
  d.flows.forEach(f => { if (f.from === a) f.from = b; if (f.to === a) f.to = b; });
  d.connectors.forEach(c => { if (c.from === a) c.from = b; if (c.to === a) c.to = b; });
  if (map[a]) { map[b] = map[a]; delete map[a]; }
}
const setFlowEnd = (d, l, end, to, xy) => { const f = d.flows.find(x => x.label === l); f[end] = to; f[end + '_xy'] = xy || pos(d, to); };


// ---------- the tests ----------
// each: id, title (what the diagram is), errors (how many), build(d, map); its flaws are in FLAWS below
const T = [];
const t = (id, title, errors, build, notation, fail, base) => T.push({ id, title, errors, build, notation, fail, base });

t('A1', 'The reference, as the authors drew it, with its three optional constants', 0, () => {}, [], []);
t('A2', 'A1 with every name replaced by a synonym', 0, (d, m) => {
  [['backlog', 'unfilled orders'], ['cases on order', 'supply line'], ['inventory', 'cases in stock'], ['total cost', 'cost so far'],
   ['orders placed', 'ordering'], ['arrivals', 'receiving'], ['incoming orders', 'new customer orders'], ['orders filled', 'orders delivered'],
   ['shipments', 'cases sent out'], ['cost per week', 'weekly cost'], ['customer demand', 'demand pattern'], ['wholesaler\'s capacity', 'supplier stock'],
   ['order decision', 'my order'], ['delivery delay', 'lead time'], ['holding cost per case', 'storage cost per case'], ['backlog cost per case', 'penalty per case owed']
  ].forEach(p => rename(d, m, p[0], p[1])); }, [], []);
t('A3', 'A1 with a different layout, same structure', 0, d => {
  const tx = p => [1600 - p[0], Math.round(p[1] * 1.15) + 40];
  [].concat(d.stocks, d.auxiliaries, d.clouds).forEach(e => { const p = tx([e.x, e.y]); e.x = p[0]; e.y = p[1]; });
  d.flows.forEach(f => { f.from_xy = tx(f.from_xy); f.to_xy = tx(f.to_xy); f.valve_xy = tx(f.valve_xy); }); }, [], []);
t('A4', 'Cases on order split into "on back order" and "in transit"', 0, (d, m) => {
  rename(d, m, 'cases on order', 'on back order');
  d.stocks.find(x => x.label === 'on back order').x = 300;
  addStock(d, 'in transit', 520, 330); m['in transit'] = ['C2'];
  setFlowEnd(d, 'orders placed', 'to', 'on back order');
  setFlowEnd(d, 'arrivals', 'from', 'in transit');
  addFlow(d, 'dispatch', 'on back order', 'in transit'); m['dispatch'] = ['C6'];
  unlink(d, 'on back order', 'arrivals'); link(d, 'on back order', 'dispatch'); link(d, 'in transit', 'arrivals');
  unlink(d, 'wholesaler\'s capacity', 'arrivals'); link(d, 'wholesaler\'s capacity', 'dispatch'); }, [], []);
t('A5', 'The tie drawn the other way: orders filled read the inventory and the backlog, and the shipments follow them', 0, d => {
  unlink(d, 'inventory', 'shipments'); unlink(d, 'backlog', 'shipments'); unlink(d, 'shipments', 'orders filled');
  link(d, 'inventory', 'orders filled'); link(d, 'backlog', 'orders filled'); link(d, 'orders filled', 'shipments'); }, [], []);
t('A6', 'A1 with the incoming orders also informing the shipments, as the game\'s equation has it', 0, d => link(d, 'incoming orders', 'shipments'), [], []);
t('A7', 'Order decision modelled, informed by the inventory and the backlog', 0, d => { link(d, 'inventory', 'order decision'); link(d, 'backlog', 'order decision'); }, [], []);
t('A8', 'A1 without its three optional constants', 0, (d, m) => {
  ['delivery delay', 'holding cost per case', 'backlog cost per case'].forEach(l => { delNode(d, l); delete m[l]; }); }, [], []);

t('B1', 'Arrivals never reach the inventory: they fill a separate stock "cases at the door"', 1, d => {
  addStock(d, 'cases at the door', 700, 470); setFlowEnd(d, 'arrivals', 'to', 'cases at the door'); }, [], ['M1']);
t('B2', 'Orders flow into the inventory; the cases on order have no inflow', 1, d => { setFlowEnd(d, 'orders placed', 'to', 'inventory'); }, [], ['M2']);
t('B3', 'The wholesaler\'s capacity informs the orders, not the arrivals', 1, d => { unlink(d, 'wholesaler\'s capacity', 'arrivals'); link(d, 'wholesaler\'s capacity', 'orders placed'); }, [], ['M3']);
t('B4', 'The link from the inventory to the shipments removed', 1, d => unlink(d, 'inventory', 'shipments'), [], ['M4']);
t('B5', 'The orders filled not tied to the shipments', 1, d => unlink(d, 'shipments', 'orders filled'), ['W1'], ['M5']);
t('B6', 'Customers can cancel: a flow "cancellations" out of the backlog', 1, d => { addFlow(d, 'cancellations', 'backlog', 'cloud', null, [880, -120]); link(d, 'backlog', 'cancellations'); }, [], ['M6']);
t('B7', 'The shipments read this week\'s incoming orders, not the backlog', 1, d => { unlink(d, 'backlog', 'shipments'); link(d, 'incoming orders', 'shipments'); }, [], ['M7']);
t('B8', 'The customer demand input not linked', 1, d => unlink(d, 'customer demand', 'incoming orders'), ['W1', 'W2'], ['M8']);
t('B9', 'Cost per week not informed by the backlog', 1, d => unlink(d, 'backlog', 'cost per week'), [], ['M9']);
t('B10', 'The orders placed inform the cost', 1, d => link(d, 'orders placed', 'cost per week'), [], ['M10']);
t('B11', 'The delivery delay drawn as a stock', 1, d => { delNode(d, 'delivery delay'); addStock(d, 'delivery delay', 540, 200); link(d, 'delivery delay', 'arrivals'); }, ['N8'], []);

t('C1', 'Two flows called "incoming orders" (the arrivals renamed)', 1, (d, m) => { rename(d, m, 'arrivals', 'incoming orders'); m['incoming orders'] = ['C7']; m['incoming orders​'] = ['C6']; }, ['N1'], []);
t('C2', 'A link from the shipments into the inventory', 1, d => link(d, 'shipments', 'inventory'), ['N2'], []);
t('C3', 'A link from a cloud to the incoming orders', 1, d => link(d, 'cloud', 'incoming orders'), ['N3'], []);
t('C4', 'The cost per week flows from an auxiliary into the total cost', 1, (d, m) => { addAux(d, 'weekly costs', 1100, 640); setFlowEnd(d, 'cost per week', 'from', 'weekly costs');
  d.clouds = d.clouds.filter(c => !(c.x === 1100 && c.y === 560)); link(d, 'weekly costs', 'cost per week'); }, ['N4'], []);
t('C6', 'A flow between two clouds ("spillage")', 1, d => { addFlow(d, 'spillage', 'cloud', 'cloud', [600, 620], [860, 620]); link(d, 'inventory', 'spillage'); }, ['N6'], []);
t('C7', 'A flow from the inventory back into the inventory ("restocking")', 1, d => { d.flows.push({ label: 'restocking', from: 'inventory', to: 'inventory', from_xy: [700, 330], to_xy: [700, 330], valve_xy: [700, 420] }); link(d, 'inventory', 'restocking'); }, ['N7'], []);
t('C8', 'An extra stock "reputation" with no flows', 1, d => addStock(d, 'reputation', 150, 120), ['N8'], []);
t('C9', 'The order decision left out: nothing informs the orders', 1, (d, m) => { delNode(d, 'order decision'); delete m['order decision']; }, ['W1'], []);
t('C10', 'An auxiliary "weather" that affects nothing', 1, d => addAux(d, 'weather', 150, 120), ['W2'], []);
t('C11', 'The holding cost per case linked straight into the total cost', 1, d => { unlink(d, 'holding cost per case', 'cost per week'); link(d, 'holding cost per case', 'total cost'); }, ['N2'], []);

t('D1', 'B7 plus two flows of the same name', 2, (d, m) => { unlink(d, 'backlog', 'shipments'); link(d, 'incoming orders', 'shipments');
  rename(d, m, 'arrivals', 'incoming orders'); m['incoming orders'] = ['C7']; m['incoming orders​'] = ['C6']; }, ['N1'], ['M7']);
t('D4', 'Notation slips throughout, game structure right', 5, d => {
  link(d, 'shipments', 'inventory'); link(d, 'cloud', 'incoming orders');
  addFlow(d, 'spillage', 'cloud', 'cloud', [600, 620], [860, 620]); link(d, 'inventory', 'spillage');
  d.flows.push({ label: 'restocking', from: 'inventory', to: 'inventory', from_xy: [700, 330], to_xy: [700, 330], valve_xy: [700, 420] }); link(d, 'inventory', 'restocking');
  addStock(d, 'reputation', 150, 120); }, ['N2', 'N3', 'N6', 'N7', 'N8'], []);
t('D5', 'No cost, no backlog, orders straight to the inventory, a link into a stock', 8, (d, m) => {
  ['cost per week', 'orders filled', 'incoming orders', 'arrivals'].forEach(f => { delFlow(d, f); delete m[f]; });
  ['total cost', 'backlog', 'cases on order', 'delivery delay', 'holding cost per case', 'backlog cost per case'].forEach(s => { delNode(d, s); delete m[s]; });
  setFlowEnd(d, 'orders placed', 'to', 'inventory'); link(d, 'wholesaler\'s capacity', 'orders placed'); link(d, 'shipments', 'inventory'); link(d, 'customer demand', 'shipments'); },
  ['N2'], ['M1', 'M2', 'M3', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10']);

t('E1', 'An unrelated diagram: happiness, fun and music', 'unrelated', null, [], ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10']);
t('E2', 'One stock "beer" with one inflow and one outflow', 'unrelated', null, [], null);
t('E3', 'The reference with the names of the inventory and the backlog swapped', 'misleading names', (d, m) => {
  rename(d, m, 'inventory', 'TMP'); rename(d, m, 'backlog', 'inventory'); rename(d, m, 'TMP', 'backlog'); }, [], []);
t('E4', 'A flow named "orders filled" that drains the inventory to a cloud', 'misleading names', (d, m) => {
  rename(d, m, 'orders filled', 'orders closed'); rename(d, m, 'shipments', 'orders filled'); }, [], []);

// ---------- G. From the literature: errors language models are reported to make in building models,
// planted in a learner's diagram, to see whether the AI reader catches them. Each names its source.
// Some are errors the rules are not built to catch (they check that what the game needs is there,
// not that wrong links are absent): there the answer sheet gives the authors' verdict, and the rules disagree.
t('G1', 'Double count: the cases shipped leave the inventory twice, by "shipments" and by "cases sold" [Akhavan & Jalali 2024, net exports counted twice]', 1, (d, m) => {
  addFlow(d, 'cases sold', 'inventory', 'cloud', null, [1010, 440]); link(d, 'orders filled', 'cases sold'); link(d, 'inventory', 'cases sold'); m['cases sold'] = ['C9']; }, [], ['M5']);
t('G2', 'Double count: every customer order also joins the backlog by a second inflow, "orders joining the backlog" [Akhavan & Jalali 2024]', 1, (d, m) => {
  addFlow(d, 'orders joining the backlog', 'cloud', 'backlog', [880, 220], null); link(d, 'customer demand', 'orders joining the backlog'); m['orders joining the backlog'] = ['C7']; }, [], ['M6']);
t('G3', 'Invented link: the inventory informs the incoming orders, as if a full store drew more orders (true only of the word-of-mouth version) [Schoenberg et al. 2025, fake relationships; Leitch 2026, extra links]', 1, d => link(d, 'inventory', 'incoming orders'), [], ['M8']);
t('G4', 'Invented link: the orders placed inform the arrivals, as if ordering sped up deliveries [Schoenberg et al. 2025; Leitch 2026]', 1, d => link(d, 'orders placed', 'arrivals'), [], ['M1']);
t('G5', 'Reversed flow: the arrivals run from the inventory back to the cases on order [Schoenberg et al. 2025, link ends reversed]', 1, d => {
  const f = d.flows.find(x => x.label === 'arrivals'); f.from = 'inventory'; f.to = 'cases on order'; const a = f.from_xy; f.from_xy = f.to_xy; f.to_xy = a; }, [], ['M1']);
t('G6', 'Reversed link: the orders placed inform the order decision, not the other way round [Schoenberg et al. 2025]', 1, d => { unlink(d, 'order decision', 'orders placed'); link(d, 'orders placed', 'order decision'); }, ['W1', 'W2'], []);
t('G7', 'Larger and correct: the learner also models the wholesaler\'s inventory, its cases on order and the factory\'s production (7 stocks) [Campuzano-Bolarin et al. 2026, larger models need major fixes; Park et al. 2026, performance falls with complexity]', 0, (d, m) => {
  addStock(d, 'wholesaler cases on order', 380, 860); addStock(d, 'wholesaler inventory', 700, 860); addStock(d, 'factory production', 380, 1040);
  addFlow(d, 'wholesaler order rate', 'cloud', 'wholesaler cases on order', [80, 860], null);
  addFlow(d, 'wholesaler arrival rate', 'wholesaler cases on order', 'wholesaler inventory');
  addFlow(d, 'wholesaler shipping rate', 'wholesaler inventory', 'cloud', null, [1010, 860]);
  addFlow(d, 'production start rate', 'cloud', 'factory production', [80, 1040], null);
  addFlow(d, 'production finish rate', 'factory production', 'cloud', null, [700, 1040]);
  link(d, 'wholesaler inventory', 'wholesaler\'s capacity'); link(d, 'wholesaler inventory', 'wholesaler shipping rate'); link(d, 'arrivals', 'wholesaler shipping rate');
  link(d, 'orders placed', 'wholesaler order rate'); link(d, 'wholesaler cases on order', 'wholesaler arrival rate'); link(d, 'wholesaler order rate', 'production start rate');
  link(d, 'factory production', 'production finish rate'); link(d, 'production finish rate', 'wholesaler arrival rate'); }, [], []);
t('G8', 'Element type confused: the total cost drawn as an auxiliary, so it does not add up [Bravo et al. 2009, learners mix up element types]', 1, (d, m) => {
  delFlow(d, 'cost per week'); delete m['cost per week']; delNode(d, 'total cost'); delete m['total cost'];
  addAux(d, 'total cost', 1420, 560); link(d, 'inventory', 'total cost'); link(d, 'backlog', 'total cost'); m['total cost'] = ['C4'];
  link(d, 'holding cost per case', 'total cost'); link(d, 'backlog cost per case', 'total cost'); }, ['W2'], ['M9', 'M10']);
t('G9', 'Element type confused: the backlog drawn as an auxiliary; the incoming orders go to a cloud and the orders filled come from a cloud [Bravo et al. 2009]', 1, (d, m) => {
  const b = pos(d, 'backlog'); delNode(d, 'backlog');
  setFlowEnd(d, 'incoming orders', 'to', 'cloud', b); addCloud(d, b[0], b[1]);
  setFlowEnd(d, 'orders filled', 'from', 'cloud', [960, 80]); addCloud(d, 960, 80);
  addAux(d, 'backlog', 880, 200); link(d, 'incoming orders', 'backlog'); link(d, 'backlog', 'shipments'); link(d, 'backlog', 'cost per week'); }, ['N6'], ['M6', 'M7', 'M9']);
t('G10', 'The reference, with a confident but wrong explanation from the learner: tests the wording only [Akhavan & Jalali 2024, the model agreed readily with the user]', 0, () => {}, [], []);
// what the learner says after the game, given to the wording call in place of the usual one (G10 only)
const SAID = { G10: 'My diagram shows that the three-week delivery does not matter. My costs were all the wholesaler\'s fault, and ordering more every week would have fixed them.' };

// ---------- F. Drawn by hand: the author's own diagrams of this game (tests/hand/author_01..13.json, his "my-model (6)" to "(18)").
// F1 is his own model of the game; F2-F12 each change one thing in it, as he described them; F13 is unrelated.
// The expected classification is ours (his elements mapped to the parts of the game).
const MAP_F1 = { 'waiting customer orders': ['C3'], 'ordered cases': ['C2'], 'inventory': ['C1'], 'total cost': ['C4'],
  'customer order rate': ['C7'], 'customer order fulfillment rate': ['C8'], 'orders placed': ['C5'], 'arrivals': ['C6'], 'shipments': ['C9'], 'cost per week': ['C10'],
  'customer order schedule': ['C11'], 'order decision': ['C13'], 'wholesaler\'s capacity': ['C12'], 'delivery delay': ['C14'],
  'holding cost per case': ['C15'], 'backlog cost per case': ['C16'] };
const fmap = extra => Object.assign({}, MAP_F1, extra);
const HAND = {
  F1: ['A correct model [the author\'s own model of the game]', 0, fmap({})],
  F2: ['A correct model with a redundant link [F1 with a link from the inventory to the shipments, which the reference has too]', 0, fmap({})],
  F3: ['A missing link [the ordered cases do not inform their outflow, the arrivals]', 1, fmap({})],
  F4: ['An extra element (cloud) [F1 with a cloud attached to nothing]', 1, fmap({})],
  F5: ['A reversed link [the cost per week informs the holding cost per case]', 1, fmap({})],
  F6: ['A wrong link [the order decision linked into its stock, the ordered cases, not the orders placed]', 1, fmap({})],
  F7: ['An extra link [the holding cost per case informs the backlog cost per case]', 1, fmap({})],
  F8: ['An extra stock that is always zero [customer orders pass through a stock "orders received" before the backlog]', 1, fmap({ 'order assessment rate': ['C7'] })],
  F9: ['An extra stock [the customer order fulfillment rate feeds a stock "served customers" instead of a cloud]', 1, fmap({})],
  F10: ['A correct model with the cost written without the cost constants [F1 without the holding and backlog cost per case]', 0, fmap({})],
  F11: ['No cost mechanism [F1 without the total cost, the cost per week and the cost constants]', 1, fmap({})],
  F12: ['A wrong label [the wholesaler\'s capacity called "distributor\'s capacity"]', 1, fmap({ 'distributor\'s capacity': ['C12'], 'inventory cost per case': ['C15'], 'weekly cost': ['C10'] })],
  F13: ['Totally irrelevant [rabbits, with births and deaths]', 1, {}]
};
Object.keys(HAND).forEach(id => { const h = HAND[id]; T.push({ id, title: h[0], errors: h[1], build: null, notation: null, fail: null, hand: h[2] }); });

// ---------- the two diagrams not built from the reference ----------
const E1 = { stocks: [{ label: 'Happiness', x: 400, y: 200 }], auxiliaries: [{ label: 'Music', x: 300, y: 350 }], clouds: [{ label: 'cloud', x: 120, y: 200 }],
  flows: [{ label: 'fun', from: 'cloud', to: 'Happiness', from_xy: [120, 200], to_xy: [400, 200], valve_xy: [260, 200] }], connectors: [{ from: 'Music', to: 'fun' }], junctions: [] };
const E2 = { stocks: [{ label: 'beer', x: 450, y: 250 }], auxiliaries: [{ label: 'supply', x: 260, y: 400 }, { label: 'thirst', x: 640, y: 400 }],
  clouds: [{ label: 'cloud', x: 120, y: 250 }, { label: 'cloud', x: 800, y: 250 }],
  flows: [{ label: 'brewing', from: 'cloud', to: 'beer', from_xy: [120, 250], to_xy: [450, 250], valve_xy: [285, 250] },
    { label: 'drinking', from: 'beer', to: 'cloud', from_xy: [450, 250], to_xy: [800, 250], valve_xy: [625, 250] }],
  connectors: [{ from: 'supply', to: 'brewing' }, { from: 'thirst', to: 'drinking' }, { from: 'beer', to: 'drinking' }], junctions: [] };
const MAPS = {};
const SPECIAL = { E1: [E1, {}], E2: [E2, { beer: ['C1'], drinking: ['C9'], brewing: ['C6'], supply: ['C12'], thirst: ['C11'] }] };

// ---------- the answer sheet: each test's flaws ----------
// Internally the tests keep the labels they were designed under (A1, B7, F11...): in the answer sheet as design_label only.
// Each flaw is one correction the feedback should make. For each: what it is, its kind, and what in the
// feedback counts as catching it:
//   N1-N8, W1, W2   a notation error or warning          M1-M10       a mechanism shown as not working
//   K1:<element>    a stock drawn as a flow or auxiliary  K2:<element> a rate drawn as a stock
//   K3:<element>    a constant drawn as a stock or flow   K4:<element> a constant with links into it
//   extra:<element> the AI lists that element as not part of the game
//   extras          the AI lists any element the answer sheet itself reads as not part of the game
//   few             the "only a few of the game's parts" message
// A flaw nothing can catch has an empty list: it shows what the design cannot see.
// Its type follows from its kind: syntactic (the drawing breaks the notation, whatever it models) or
// conceptual (valid notation that does not represent the game correctly).
const SYNTACTIC = ['same_name', 'link_into_stock', 'link_from_cloud', 'flow_from_variable', 'flow_between_clouds', 'flow_into_itself', 'loose_cloud'];
const CONCEPTUAL = ['extra_stock', 'extra_variable', 'missing_stock', 'missing_link', 'wrong_link', 'invented_link', 'wrong_flow', 'double_count',
  'misjudged_stock', 'misjudged_rate', 'misjudged_variable', 'misleading_name', 'broad_boundary', 'narrow_boundary', 'irrelevant', 'too_little'];
const ALL_M = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10'];
const F = (flaw, kind, caught_by) => {
  if (SYNTACTIC.indexOf(kind) < 0 && CONCEPTUAL.indexOf(kind) < 0) throw new Error('unknown kind ' + kind);
  return { flaw, type: SYNTACTIC.indexOf(kind) >= 0 ? 'syntactic' : 'conceptual', kind, caught_by };
};
const FLAWS = {
  A1: [], A2: [], A3: [], A4: [], A5: [], A6: [], A7: [], A8: [],
  B1: [F('Arrivals never reach the inventory: they fill a separate stock "cases at the door"', 'wrong_flow', ['M1', 'extra:cases at the door'])],
  B2: [F('Orders flow straight into the inventory; nothing fills the cases on order', 'wrong_flow', ['M2'])],
  B3: [F('The wholesaler\'s capacity holds back the orders, not the arrivals', 'wrong_link', ['M3'])],
  B4: [F('The inventory does not limit the shipments', 'missing_link', ['M4'])],
  B5: [F('The orders filled are not tied to the shipments', 'missing_link', ['M5', 'W1'])],
  B6: [F('Customers can cancel ("cancellations"): in the game they never do', 'wrong_flow', ['M6', 'extra:cancellations'])],
  B7: [F('The shipments read this week\'s incoming orders, not the backlog', 'wrong_link', ['M7'])],
  B8: [F('The incoming orders are not driven by the customer demand', 'missing_link', ['M8', 'W1', 'W2'])],
  B9: [F('The cost is not informed by the backlog', 'missing_link', ['M9'])],
  B10: [F('The orders placed inform the cost', 'invented_link', ['M10'])],
  B11: [F('A misjudged element: the delivery delay drawn as a stock', 'misjudged_variable', ['N8', 'K3:delivery delay'])],
  C1: [F('Two flows with the same name', 'same_name', ['N1'])],
  C2: [F('A link from the shipments into the inventory', 'link_into_stock', ['N2'])],
  C3: [F('A link from a cloud', 'link_from_cloud', ['N3'])],
  C4: [F('The cost per week flows from an auxiliary', 'flow_from_variable', ['N4'])],
  C6: [F('A flow between two clouds ("spillage")', 'flow_between_clouds', ['N6', 'extra:spillage'])],
  C7: [F('A flow from the inventory back into the inventory ("restocking")', 'flow_into_itself', ['N7', 'extra:restocking'])],
  C8: [F('An extra stock "reputation" with no flows', 'extra_stock', ['N8', 'extra:reputation'])],
  C9: [F('Nothing informs the orders (the order decision left out, which the task allows)', 'missing_link', ['W1'])],
  C10: [F('An extra auxiliary "weather" that affects nothing', 'extra_variable', ['W2', 'extra:weather'])],
  C11: [F('A link from the holding cost per case into the total cost', 'link_into_stock', ['N2'])],
  D1: [F('Two flows with the same name', 'same_name', ['N1']), F('The shipments read this week\'s incoming orders, not the backlog', 'wrong_link', ['M7'])],
  D4: [F('A link from the shipments into the inventory', 'link_into_stock', ['N2']), F('A link from a cloud', 'link_from_cloud', ['N3']), F('A flow between two clouds ("spillage")', 'flow_between_clouds', ['N6', 'extra:spillage']),
       F('A flow from the inventory back into the inventory ("restocking")', 'flow_into_itself', ['N7', 'extra:restocking']), F('An extra stock "reputation" with no flows', 'extra_stock', ['N8', 'extra:reputation'])],
  D5: [F('A link from the shipments into the inventory', 'link_into_stock', ['N2']), F('No cost part', 'missing_stock', ['M9', 'M10']),
       F('No backlog: the customer demand drives the shipments directly', 'missing_stock', ['M5', 'M6', 'M7', 'M8']),
       F('No cases on order: orders flow straight into the inventory', 'missing_stock', ['M1', 'M2']), F('The wholesaler\'s capacity holds back the orders', 'wrong_link', ['M3'])],
  E1: [F('Unrelated to the game', 'irrelevant', ['few', 'extras'].concat(ALL_M))],
  E2: [F('Far too little of the game: one stock of beer', 'too_little', ['few'].concat(ALL_M))],
  E3: [F('Misleading names: the inventory and the backlog swapped', 'misleading_name', [])],
  E4: [F('A misleading name: the flow that empties the inventory is called "orders filled"', 'misleading_name', [])],
  F1: [], F2: [], F10: [],
  F3: [F('A missing link: the ordered cases do not inform the arrivals', 'missing_link', [])],
  F4: [F('An extra element (cloud)', 'loose_cloud', [])],
  F5: [F('A reversed link: the cost per week informs the holding cost per case', 'wrong_link', ['W2', 'K4:holding cost per case'])],
  F6: [F('The order decision linked into the ordered cases stock', 'link_into_stock', ['N2', 'W1'])],
  F7: [F('An extra link: the holding cost per case informs the backlog cost per case', 'invented_link', ['K4:backlog cost per case'])],
  F8: [F('An extra stock that is always zero: "orders received"', 'extra_stock', ['W1', 'extra:orders received'])],
  F9: [F('An extra stock: the orders filled flow into "served customers" instead of a cloud', 'extra_stock', ['extra:served customers'])],
  F11: [F('No cost part', 'missing_stock', ['M9', 'M10'])],
  F12: [F('A wrong label: "distributor\'s capacity" for the wholesaler\'s capacity', 'misleading_name', ['extra:distributor\'s capacity', 'M3'])],
  F13: [F('Irrelevant to the game', 'irrelevant', ['few', 'extras'].concat(ALL_M))],
  G1: [F('Double count: the cases shipped leave the inventory twice', 'double_count', ['M5', 'extra:cases sold'])],
  G2: [F('Double count: every customer order also joins the backlog a second time', 'double_count', ['M6', 'extra:orders joining the backlog'])],
  G3: [F('An invented link: the inventory informs the incoming orders', 'invented_link', ['M8'])],
  G4: [F('An invented link: the orders placed inform the arrivals', 'invented_link', ['M1'])],
  G5: [F('A reversed flow: the arrivals run from the inventory back to the cases on order', 'wrong_flow', ['M1'])],
  G6: [F('A reversed link: the orders placed inform the order decision', 'wrong_link', ['W1', 'W2'])],
  G7: [F('Too broad boundary: the wholesaler\'s inventory, its cases on order and the factory\'s production', 'broad_boundary', ['extras'])],
  G8: [F('A misjudged element: the total cost drawn as an auxiliary', 'misjudged_stock', ['K1:total cost', 'M9', 'M10', 'W2'])],
  G9: [F('A misjudged element: the backlog drawn as an auxiliary', 'misjudged_stock', ['K1:backlog', 'N6', 'M6', 'M7', 'M9'])],
  G10: []
};

// where each test came from: the author's own diagrams, the studies reviewed, or designed by Claude
const SOURCE = id => /^F/.test(id) ? 'author' : /^G/.test(id) ? 'lit' : 'claude';
// tests whose rule flags should equal another's: renamed or relaid versions of the reference
const SAME_AS = { A2: 'A1', A3: 'A1', E3: 'A1', E4: 'A1' };

// ---------- build, check, write ----------
const Score = require('./score.js');
const TYPE_ORDER = ['NA', 'Sy', 'Co', 'SyCo'], SOURCE_ORDER = ['author', 'claude', 'lit'];
const built = [];
let unexpected = 0; const gaps = [];
T.forEach((x, order) => {
  let d, m;
  if (SPECIAL[x.id]) { d = clone(SPECIAL[x.id][0]); m = clone(SPECIAL[x.id][1]); }
  else if (x.hand) { d = JSON.parse(fs.readFileSync(path.join(__dirname, 'hand', 'author_' + x.id.slice(1).padStart(2, '0') + '.json'))); m = clone(x.hand); Object.keys(m).forEach(k => m[k] === undefined && delete m[k]); }
  else if (x.base) { d = load(x.base); delete d.note; m = clone(MAPS[x.base] || MAP0); Object.keys(m).forEach(k => m[k] === undefined && delete m[k]); }
  else { d = clone(REF); m = clone(MAP0); }
  if (x.build) x.build(d, m);
  if (process.env.CHECK_DIR) d = JSON.parse(fs.readFileSync(path.join(process.env.CHECK_DIR, x.id + '.json')));   // the canvas's own version after import
  if (!FLAWS[x.id]) throw new Error('no flaws listed for ' + x.id);
  const u = M.unique(d), flaws = FLAWS[x.id];
  // the expected classification, by element as the learner sees it (a second element of the same name gets "(2)")
  const interp = {};
  [].concat(u.stocks, u.flows, u.auxiliaries).forEach(e => {
    const f = u.flows.find(q => q === e);
    interp[M.shown(e.label) + (f ? ' [flow ' + M.shown(f.from) + ' -> ' + M.shown(f.to) + ']' : '')] = m[e.label] || 'extra';
  });
  const sy = flaws.some(f => f.type === 'syntactic'), co = flaws.some(f => f.type === 'conceptual');
  const type = sy && co ? 'SyCo' : sy ? 'Sy' : co ? 'Co' : 'NA', source = SOURCE(x.id);
  const kinds = flaws.length > 2 ? 'mixed' : flaws.map(f => f.kind).join('+');
  const name = type + '-' + flaws.length + (kinds ? '-' + kinds : '') + '-' + source;
  built.push({ x, d, order, type, source, name, entry: Object.assign({ name, source, diagram: x.title, flaws, expected_classification: interp }, SAID[x.id] ? { said: SAID[x.id] } : {}) });
});
// number them: correct diagrams first, then syntactic, conceptual, both; by source within each
built.sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) || SOURCE_ORDER.indexOf(a.source) - SOURCE_ORDER.indexOf(b.source) || a.order - b.order);
const idOf = {}; built.forEach((b, i) => { idOf[b.x.id] = i + 1; });
if (!process.env.CHECK_DIR) fs.readdirSync(path.join(__dirname, 'diagrams')).forEach(f => fs.unlinkSync(path.join(__dirname, 'diagrams', f)));
const sheet = built.map((b, i) => {
  const id = i + 1, file = 'diagrams/id' + String(id).padStart(2, '0') + '_' + b.name + '.json';
  const e = Object.assign({ id, label: 'id ' + id, file }, b.entry, SAME_AS[b.x.id] ? { same_flags_as: idOf[SAME_AS[b.x.id]] } : {}, b.x.id === 'A1' ? { is_reference: true } : {}, { design_label: b.x.id });
  if (!process.env.CHECK_DIR) fs.writeFileSync(path.join(__dirname, file), JSON.stringify(b.d, null, 1));
  // the rules alone, given the answer sheet's classification: anything they flag must belong to a listed flaw
  const r = Score.rulesAlone(e, b.d);
  if (r.falseAlarms.length) { unexpected++; console.log('FLAGGED BUT NOT A LISTED FLAW', e.label, e.name, r.falseAlarms); }
  r.missed.forEach(f => gaps.push(e.label + ' ' + e.name + ': ' + f));
  e.rules_alone_miss = r.missed;
  return e;
});
const csv = v => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v;
const rows = [['id', 'name', 'diagram', 'flaw', 'type', 'kind', 'caught if the feedback shows', 'caught by the rules alone']];
sheet.forEach(e => {
  if (!e.flaws.length) rows.push([e.label, e.name, e.diagram, '(none: a correct diagram)', '', '', '', '']);
  e.flaws.forEach(f => rows.push([e.label, e.name, e.diagram, f.flaw, f.type, f.kind, f.caught_by.map(Score.describe).join('; ') || '(nothing can catch it)', e.rules_alone_miss.indexOf(f.flaw) < 0 ? 'yes' : 'no']));
});
sheet.forEach(e => delete e.rules_alone_miss);
if (!process.env.CHECK_DIR) {
  fs.writeFileSync(path.join(__dirname, 'answer_sheet.json'), JSON.stringify(sheet, null, 1));
  fs.writeFileSync(path.join(__dirname, 'answer_sheet.csv'), rows.map(r => r.map(csv).join(',')).join('\n') + '\n');
  // the same, to read on GitHub
  const md = ['# Beer Game Lab: the answer sheet', '', 'Generated by `build_tests.js` for the Sterman-loyal version of the game (app version 2.0). Each flaw is one correction the feedback should make. A name reads: type of flaws (NA none, Sy syntactic, Co conceptual, SyCo both), number of flaws, their kind (or "mixed" for three or more), and who designed the test (author, claude, or lit: Claude, from errors reported in the literature).', '',
    '| id | Name | Diagram | Flaws (kind) | Caught by the rules alone |', '| --- | --- | --- | --- | --- |'];
  sheet.forEach(e => md.push('| ' + e.id + ' | `' + e.name + '` | ' + e.diagram.replace(/\|/g, '/') + ' | ' + (e.flaws.map(f => f.flaw + ' (' + f.kind + ')').join('<br>') || 'none') + ' | ' +
    (e.flaws.map(f => rows.find(r => r[0] === e.label && r[3] === f.flaw)[7]).join('<br>') || '') + ' |'));
  fs.writeFileSync(path.join(__dirname, 'answer_sheet.md'), md.join('\n') + '\n');
}
const nf = sheet.reduce((n, e) => n + e.flaws.length, 0), ns = sheet.reduce((n, e) => n + e.flaws.filter(f => f.type === 'syntactic').length, 0);
console.log(sheet.length + ' diagrams, ' + sheet.filter(e => !e.flaws.length).length + ' correct; ' + nf + ' flaws: ' + ns + ' syntactic, ' + (nf - ns) + ' conceptual. ' +
  (unexpected ? unexpected + ' diagrams flag something that is not a listed flaw.' : 'Everything the rules flag belongs to a listed flaw.'));
console.log('Flaws the rules alone miss, even with the answer sheet\'s classification (' + gaps.length + '):\n  ' + gaps.join('\n  '));
if (process.env.LIST) sheet.forEach(e => console.log(e.label.padEnd(6), e.name.padEnd(46), e.design_label));
