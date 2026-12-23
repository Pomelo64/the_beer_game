// Tests of the marking rules (layers 1 and 3). The classifications here are written by hand:
// in the app the AI makes them (layer 2).
const M = require('./marking.js'), K = require('./key.js').plain, assert = require('assert'), fs = require('fs');
const v1 = JSON.parse(fs.readFileSync(__dirname + '/fixtures/author_v1.json'));
const MAP = { inventory: ['C1'], 'cases on order': ['C2'], backlog: ['C3'], 'total cost': ['C4'], 'orders placed': ['C5'], arrivals: ['C6'],
  'incoming orders': ['C7'], 'orders filled': ['C8'], shipments: ['C9'], 'cost per week': ['C10'], 'customer demand': ['C11'], "wholesaler's capacity": ['C12'],
  'order decision': ['C13'], 'delivery delay': ['C14'], 'holding cost per case': ['C15'], 'backlog cost per case': ['C16'] };
const MAP1 = Object.assign({}, MAP, { 'orders placed': ['C5', 'C6'] });
const clone = o => JSON.parse(JSON.stringify(o));
const D = (stocks, aux, flows, links) => ({ stocks: stocks.map(l => ({ label: l })), auxiliaries: aux.map(l => ({ label: l })), clouds: [], junctions: [],
  flows: flows.map(f => ({ label: f[0], from: f[1], to: f[2] })), connectors: links.map(l => ({ from: l[0], to: l[1] })) });
// the tie drawn the other way: orders filled read the inventory and the backlog, and the shipments follow them
const altA = D(['Inventory', 'Backlog', 'Supply line', 'Total cost'], ['Customer demand', 'Wholesaler stock', 'Order decision'],
  [['Orders', 'cloud', 'Supply line'], ['Receiving', 'Supply line', 'Inventory'], ['Shipments', 'Inventory', 'cloud'], ['New orders', 'cloud', 'Backlog'], ['Orders filled', 'Backlog', 'cloud'], ['Costs', 'cloud', 'Total cost']],
  [['Customer demand', 'New orders'], ['Inventory', 'Orders filled'], ['Backlog', 'Orders filled'], ['Orders filled', 'Shipments'], ['Supply line', 'Receiving'], ['Wholesaler stock', 'Receiving'], ['Order decision', 'Orders'], ['Inventory', 'Costs'], ['Backlog', 'Costs']]);
const mapA = { Inventory: ['C1'], 'Supply line': ['C2'], Backlog: ['C3'], 'Total cost': ['C4'], Orders: ['C5'], Receiving: ['C6'], 'New orders': ['C7'], 'Orders filled': ['C8'], Shipments: ['C9'], Costs: ['C10'], 'Customer demand': ['C11'], 'Wholesaler stock': ['C12'], 'Order decision': ['C13'] };
// the cases on order as two stocks in a row
const altB = clone(K.reference);
altB.stocks = altB.stocks.filter(s => s.label !== 'cases on order').concat([{ label: 'on back order' }, { label: 'in transit' }]);
altB.flows = altB.flows.filter(f => f.label !== 'arrivals' && f.label !== 'orders placed').concat([{ label: 'orders placed', from: 'cloud', to: 'on back order' }, { label: 'dispatch', from: 'on back order', to: 'in transit' }, { label: 'arrivals', from: 'in transit', to: 'inventory' }]);
altB.connectors = altB.connectors.filter(c => c.to !== 'arrivals').concat([{ from: "wholesaler's capacity", to: 'dispatch' }, { from: 'on back order', to: 'dispatch' }, { from: 'in transit', to: 'arrivals' }, { from: 'delivery delay', to: 'arrivals' }]);
const mapB = Object.assign({}, MAP, { 'on back order': ['C2'], 'in transit': ['C2'], dispatch: ['C6'], arrivals: ['C6'] });
// wrong on purpose
const bad = clone(altA); bad.connectors.push({ from: 'Wholesaler stock', to: 'Supply line' }, { from: 'Orders', to: 'Costs' });
bad.flows.push({ label: 'Cancelled', from: 'Supply line', to: 'cloud' });
// customers who cancel: a flow out of the backlog that is not the orders filled
const cancel = clone(K.reference); cancel.flows.push({ label: 'cancellations', from: 'backlog', to: 'cloud' }); cancel.connectors.push({ from: 'backlog', to: 'cancellations' });
// shipments that ignore the backlog (they read this week's orders instead)
const noBack = clone(K.reference); noBack.connectors = noBack.connectors.filter(c => !(c.from === 'backlog' && c.to === 'shipments')); noBack.connectors.push({ from: 'incoming orders', to: 'shipments' });
const fails = (d, m) => M.mechanisms(d, m).mechanisms.filter(x => !x.pass && x.weight !== 'optional').map(x => x.id);
const nota = d => M.notation(d).map(x => x.id);
const cases = [
  ['reference', K.reference, MAP, [], []],
  ['first draft', v1, MAP1, [], ['M1', 'M2', 'M3', 'M7']],
  ['tie the other way', altA, mapA, [], []],
  ['on order split', altB, mapB, [], []],
  ['wrong on purpose', bad, mapA, ['N2', 'W1'], ['M3', 'M10']],
  ['customers cancel', cancel, MAP, [], ['M6']],
  ['backlog ignored', noBack, MAP, [], ['M7']]
];
for (const [name, d, m, n, f] of cases) {
  assert.deepEqual(nota(d), n, name + ' notation ' + nota(d)); assert.deepEqual(fails(d, m), f, name + ' mechanisms ' + fails(d, m));
  console.log(('  ' + name).padEnd(24), 'notation', JSON.stringify(nota(d)).padEnd(14), 'fails', JSON.stringify(fails(d, m)));
}
// the optional parts: all shown in the reference; none when the three constants are left out
const opt = (d, m) => M.mechanisms(d, m).mechanisms.filter(x => x.weight === 'optional').map(x => x.id + ':' + x.pass).join(' ');
assert.equal(opt(K.reference, MAP), 'O1:true O2:true');
const bare = clone(K.reference); bare.auxiliaries = bare.auxiliaries.filter(a => !/delay|cost per case/.test(a.label)); bare.connectors = bare.connectors.filter(c => !/delay|cost per case/.test(c.from));
assert.equal(opt(bare, MAP), 'O1:false O2:false'); assert.deepEqual(fails(bare, MAP), []); assert.deepEqual(nota(bare), []);
// what the failures point at
const m7 = M.mechanisms(noBack, MAP).mechanisms.find(x => x.id === 'M7');
assert.deepEqual(m7.evidence.ghost, [{ from: 'backlog', to: 'shipments' }]);
assert.deepEqual(m7.evidence.good, [{ from: 'inventory', to: 'shipments' }]);
const m10 = M.mechanisms(bad, mapA).mechanisms.find(x => x.id === 'M10'); assert.deepEqual(m10.evidence.bad, [{ from: 'Orders', to: 'Costs' }]);
const m3 = M.mechanisms(bad, mapA).mechanisms.find(x => x.id === 'M3'); assert.deepEqual(m3.evidence.badFlows, ['Cancelled']);
const m1 = M.mechanisms(v1, MAP1).mechanisms.find(x => x.id === 'M1'); assert.deepEqual(m1.evidence.badFlows, ['orders placed']);
const m6 = M.mechanisms(cancel, MAP).mechanisms.find(x => x.id === 'M6'); assert.deepEqual(m6.evidence.badFlows, ['cancellations']);
// an unrelated diagram: little of the game found, problems shown on the whole diagram
const junk = D(['Happiness'], ['Music'], [['fun', 'cloud', 'Happiness']], [['Music', 'fun']]);
const r = M.mechanisms(junk, {}); assert.equal(M.coreFound({}), 0); assert.ok(r.mechanisms.filter(x => !x.pass && x.weight === 'required').every(x => x.evidence.whole));
// kinds: a stock part drawn as an auxiliary (K1), a rate drawn as a stock (K2), a constant drawn as a stock (K3), a constant that something changes (K4)
assert.deepEqual(M.kindNotes({ stocks: [], auxiliaries: [{ label: 'cost' }], flows: [], connectors: [] }, { cost: ['C4'] }).map(n => n.id), ['K1']);
assert.deepEqual(M.kindNotes({ stocks: [{ label: 'ordering' }], auxiliaries: [], flows: [], connectors: [] }, { ordering: ['C5'] }).map(n => n.id), ['K2']);
assert.deepEqual(M.kindNotes({ stocks: [{ label: 'delay' }], auxiliaries: [], flows: [], connectors: [] }, { delay: ['C14'] }).map(n => n.id), ['K3']);
assert.deepEqual(M.kindNotes({ stocks: [], auxiliaries: [{ label: 'delay' }, { label: 'x' }], flows: [], connectors: [{ from: 'x', to: 'delay' }] }, { delay: ['C14'] }).map(n => n.id), ['K4']);
assert.deepEqual(M.kindNotes(K.reference, MAP), []);
// a constant linked straight into the total cost: a link into a stock (N2)
const intoCost = clone(K.reference); intoCost.connectors = intoCost.connectors.filter(c => c.from !== 'holding cost per case'); intoCost.connectors.push({ from: 'holding cost per case', to: 'total cost' });
assert.deepEqual(nota(intoCost), ['N2']); assert.deepEqual(fails(intoCost, MAP), []);
// decision observation
assert.ok(/input from outside/.test(M.mechanisms(K.reference, MAP).decisionNote));
const dm = clone(altA); dm.connectors.push({ from: 'Inventory', to: 'Order decision' }); assert.ok(/does not take the cases already on order/.test(M.mechanisms(dm, mapA).decisionNote));
dm.connectors.push({ from: 'Supply line', to: 'Order decision' }); assert.ok(/takes the cases already on order/.test(M.mechanisms(dm, mapA).decisionNote));
// no order flow at all: nothing is said about the decision
assert.strictEqual(M.mechanisms({ stocks: [{ label: 'rabbits', x: 0, y: 0 }], auxiliaries: [], clouds: [], flows: [], connectors: [], junctions: [] }, {}).decisionNote, null);
// two elements with the same name (a learner's test diagram, rebuilt from screenshots)
{
  const L = require('./fixtures/learner_lshape.json'), U = M.unique(L), Z = '​';
  assert.deepEqual(U.flows.map(f => M.shown(f.label)).filter(l => /arrival/.test(l)), ['arrival rate', 'arrival rate (2)']);
  assert.equal(U.flows.find(f => f.label === 'arrival rate' + Z).from, 'ordered cases');               // the copies keep their own ends
  // a link to the shared name goes to the copy nearest where it comes from: all three here are the cases' arrival rate
  assert.deepEqual(U.connectors.filter(c => M.base(c.to) === 'arrival rate').map(c => c.from + ' -> ' + M.shown(c.to)),
    ['ordered cases -> arrival rate (2)', 'delay factor -> arrival rate (2)', 'serving rate -> arrival rate (2)']);
  assert.equal(U.connectors.length, L.connectors.length);
  assert.equal(M.unique(K.reference).flows.length, K.reference.flows.length);                         // nothing changes without duplicates
  assert.deepEqual(M.notation(U).map(n => n.id), ['N1', 'W1']);   // W1: nothing informs the customers' arrival rate
  assert.deepEqual(M.notation(U)[0].evidence.focus, ['arrival rate', 'arrival rate' + Z]);
  const mapL = { 'customers waiting': ['C3'], 'ordered cases': ['C2'], 'cases at the store': ['C1'], 'exogenous table': ['C11'],
    "player's decision": ['C13'], 'wholesaler provision capability': ['C12'], 'delay factor': ['C14'], 'arrival rate': ['C7'], 'serving rate': ['C8'],
    'order rate': ['C5'], ['arrival rate' + Z]: ['C6'], 'consumption rate': ['C9'] };
  const fl = fails(U, mapL);
  assert.deepEqual(fl, ['M3', 'M8', 'M9', 'M10']);           // the limit informs orders, the demand not linked to the orders coming in, no cost
  console.log('  same names'.padEnd(24), 'notation', JSON.stringify(M.notation(U).map(n => n.id)).padEnd(14), 'fails', JSON.stringify(fl));
}
console.log('marking: all tests passed');
