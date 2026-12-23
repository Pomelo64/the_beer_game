/* Marking a learner's stock-and-flow diagram of the retailer in the Beer Game, in three layers:

   1. notation(d)          rules of the notation, checked by code
   2. (the AI)             maps each of the learner's elements to concepts
   3. mechanisms(d, map)   the game's mechanisms as patterns, checked by code

   Every failure carries `evidence` for the slide's picture: which elements to
   show (focus), which links or flows are wrong (bad, badFlows), which already
   work (good), the fix to draw on request (ghost), short questions beside the
   spot (notes), and `whole` when the problem has no single place.

   d   = a diagram in the canvas's JSON ({stocks, auxiliaries, clouds, flows, connectors, junctions})
   map = { "<learner element label>": ["C1", ...], ... } */
const Marking = (function () {
  const CONCEPTS = [
    { id: 'C1', name: 'inventory', kind: 'stock', what: 'cases on hand at the retailer', names: ['stock', 'cases in stock', 'store inventory'] },
    { id: 'C2', name: 'cases on order', kind: 'stock', what: 'cases ordered but not yet arrived, including any the wholesaler holds on back order; may be drawn as several stocks in a row', names: ['supply line', 'on order', 'in transit', 'back order with the wholesaler'] },
    { id: 'C3', name: 'backlog', kind: 'stock', what: 'customer orders received and not yet filled: customers waiting for their cases', names: ['unfilled orders', 'customers waiting', 'cases owed', 'order backlog'] },
    { id: 'C4', name: 'total cost', kind: 'stock', what: 'the cost added up so far', names: ['cost', 'cost so far', 'cumulative cost'] },
    { id: 'C5', name: 'orders placed', kind: 'flow', what: 'the retailer\'s orders: the flow that fills the cases on order', names: ['order rate', 'ordering', 'orders'] },
    { id: 'C6', name: 'arrivals', kind: 'flow', what: 'cases arriving: the flow from the cases on order into the inventory (or between stocks of a chain of cases on order)', names: ['deliveries', 'receiving', 'dispatch'] },
    { id: 'C7', name: 'incoming orders', kind: 'flow', what: 'customer orders arriving each week: the flow that fills the backlog', names: ['new orders', 'customer orders', 'demand'] },
    { id: 'C8', name: 'orders filled', kind: 'flow', what: 'customer orders filled: the flow that empties the backlog', names: ['order fulfilment', 'orders delivered', 'customers served'] },
    { id: 'C9', name: 'shipments', kind: 'flow', what: 'cases going out of the inventory to customers', names: ['sales', 'cases shipped', 'cases out'] },
    { id: 'C10', name: 'cost per week', kind: 'flow', what: 'the cost added each week: the flow that fills the total cost', names: ['cost rate', 'weekly cost'] },
    { id: 'C11', name: 'customer demand', kind: 'input', what: 'how many cases customers order each week (an outside input)', names: ['demand pattern', 'customer orders by week'] },
    { id: 'C12', name: 'the wholesaler\'s capacity', kind: 'input', what: 'what the wholesaler is able to send (an outside input)', names: ['wholesaler stock', 'supplier capacity'] },
    { id: 'C13', name: 'the order decision', kind: 'input', what: 'how many cases the player orders (an outside input, or modelled)', names: ['player decision', 'my order'] },
    { id: 'C14', name: 'delivery delay', kind: 'constant', what: 'the three weeks a delivery takes (optional)', names: ['lead time', 'delivery time'] },
    { id: 'C15', name: 'holding cost per case', kind: 'constant', what: 'the £0.50 a week each case in inventory costs (optional)', names: ['inventory cost per case', 'storage cost'] },
    { id: 'C16', name: 'backlog cost per case', kind: 'constant', what: 'the £1 a week each case on backlog costs (optional)', names: ['penalty per case', 'cost per case owed'] }
  ];
  const CONCEPT = {}; CONCEPTS.forEach(function (c) { CONCEPT[c.id] = c; });

  /* ---------- reading a diagram ---------- */
  function read(d) {
    const kind = {};
    (d.stocks || []).forEach(function (s) { kind[s.label] = 'stock'; });
    (d.auxiliaries || []).forEach(function (a) { kind[a.label] = 'auxiliary'; });
    (d.flows || []).forEach(function (f) { kind[f.label] = 'flow'; });
    (d.junctions || []).forEach(function (j) { kind[j.label] = 'junction'; });
    const links = (d.connectors || []).map(function (c) { return { from: c.from, to: c.to }; });
    const flows = (d.flows || []).map(function (f) { return { label: f.label, from: f.from, to: f.to }; });
    return { kind: kind, links: links, flows: flows };
  }
  const isEnd = function (x) { return x == null || x === 'cloud'; };

  /* Same-named elements. The canvas saves every reference by name, so two elements
     called alike cannot be told apart in the saved diagram. For the check, the second
     and later copies get invisible marks (zero-width spaces) after their name: they look
     the same on screen but are separate elements. A flow's ends are matched by position.
     A link to a shared name cannot be resolved from the saved diagram, so it goes to the
     copy nearest where it comes from (its last bend point, or the element at its other
     end): links nearly always join nearby elements. N1 still asks the learner to rename them. */
  const ZW = '\u200B';
  const base = function (l) { return l == null ? l : String(l).split(ZW).join(''); };
  const copyNo = function (l) { return l == null ? 0 : String(l).split(ZW).length - 1; };
  /* a name for text: "arrival rate", "arrival rate (2)" */
  const shown = function (l) { return copyNo(l) ? base(l) + ' (' + (copyNo(l) + 1) + ')' : base(l); };
  function unique(d) {
    const c = JSON.parse(JSON.stringify(d || {}));
    ['stocks', 'auxiliaries', 'flows', 'clouds', 'junctions', 'connectors'].forEach(function (k) { c[k] = c[k] || []; });
    const els = [].concat(c.stocks, c.auxiliaries, c.flows), seen = {}, copies = {};
    els.forEach(function (e) {
      const n = seen[e.label] = (seen[e.label] || 0) + 1;
      if (n > 1) e.label = e.label + ZW.repeat(n - 1);
      (copies[base(e.label)] = copies[base(e.label)] || []).push(e);
    });
    const shared = function (l) { return copies[l] && copies[l].length > 1; };
    if (!Object.keys(copies).some(shared)) return c;
    const pos = function (e) { return e.valve_xy || [e.x, e.y]; };
    const at = {}; els.concat(c.junctions).forEach(function (e) { if (!(e.label in at)) at[e.label] = pos(e); });   // a name's position (its first copy)
    const near = function (l, xy, stocksOnly) {     // the copy of l nearest a position
      const cs = copies[l].filter(function (e) { return !stocksOnly || c.stocks.indexOf(e) >= 0; });
      if (!xy || !cs.length) return l;
      return cs.reduce(function (b, e) { const p = pos(e), q = pos(b); return Math.hypot(p[0] - xy[0], p[1] - xy[1]) < Math.hypot(q[0] - xy[0], q[1] - xy[1]) ? e : b; }).label;
    };
    c.flows.forEach(function (f) {
      if (shared(f.from)) f.from = near(f.from, f.from_xy, true);
      if (shared(f.to)) f.to = near(f.to, f.to_xy, true);
    });
    c.connectors.forEach(function (k) {
      const w = k.waypoints || [], first = w.length ? [w[0].x, w[0].y] : null, last = w.length ? [w[w.length - 1].x, w[w.length - 1].y] : null;
      const from0 = k.from;
      if (shared(k.from)) k.from = near(k.from, first || at[k.to]);
      if (shared(k.to)) k.to = near(k.to, last || at[from0]);
    });
    return c;
  }

  /* X informs Y: a chain of information links, through auxiliaries, flows or
     junctions, never through a stock. Returns the links of one such chain, or null. */
  function chain(R, a, b) {
    const prev = new Map([[a, null]]), q = [a];
    while (q.length) {
      const x = q.shift();
      for (const l of R.links) {
        if (l.from !== x || prev.has(l.to)) continue;
        prev.set(l.to, l);
        if (l.to === b) { const out = []; let k = l; while (k) { out.unshift(k); k = prev.get(k.from); } return out; }
        if (R.kind[l.to] !== 'stock') q.push(l.to);
      }
    }
    return null;
  }

  /* ---------- layer 1: notation ---------- */
  function notation(d) {
    const R = read(d), out = [];
    const add = function (id, type, text, ev) { out.push({ id: id, type: type, text: text, evidence: ev }); };
    // N1 by the names the learner sees (copies made separate by unique() still count)
    const labels = (d.stocks || []).concat(d.auxiliaries || [], d.flows || []).map(function (e) { return e.label; }), byName = {};
    labels.forEach(function (l) { (byName[base(l)] = byName[base(l)] || []).push(l); });
    Object.keys(byName).filter(function (n) { return byName[n].length > 1; }).forEach(function (n) {
      add('N1', 'error', (byName[n].length === 2 ? 'Two' : byName[n].length) + ' elements are called "' + n + '". Give each its own name, so anyone reading your diagram, and the check, can tell which one a link goes to.',
        { focus: byName[n], notes: byName[n].map(function (l) { return { at: l, text: 'same name' }; }) });
    });
    R.links.forEach(function (l) {
      if (R.kind[l.to] === 'stock') add('N2', 'error', 'The link from "' + l.from + '" points into the stock "' + l.to + '". Stocks change only through flows: make it a flow, or point the link at the flow it should affect.', { focus: [l.from, l.to], bad: [l], notes: [{ at: l.to, text: 'stocks change only through flows' }] });
      if (isEnd(l.from) || isEnd(l.to) || !R.kind[l.from] || !R.kind[l.to]) add('N3', 'error', 'A link starts or ends at a cloud. A cloud is outside your model: nothing can be read from it or sent to it by a link.', { focus: [l.from, l.to].filter(function (x) { return R.kind[x]; }), bad: [l] });
    });
    R.flows.forEach(function (f) {
      [f.from, f.to].forEach(function (e) {
        if (R.kind[e] === 'auxiliary' || R.kind[e] === 'flow') add('N4', 'error', 'The flow "' + f.label + '" runs to or from "' + e + '", which is not a stock. Flows carry material between stocks, or to and from clouds.', { focus: [f.label, e], badFlows: [f.label] });
      });
      if (f.from == null || f.to == null) add('N5', 'error', 'The flow "' + f.label + '" is not attached at one end.', { focus: [f.label], badFlows: [f.label] });
      else if (R.kind[f.from] !== 'stock' && R.kind[f.to] !== 'stock') add('N6', 'error', 'The flow "' + f.label + '" fills and empties nothing: it touches no stock.', { focus: [f.label], badFlows: [f.label] });
      if (f.from === f.to && R.kind[f.from] === 'stock') add('N7', 'error', 'The flow "' + f.label + '" leaves and enters the same stock, so it changes nothing.', { focus: [f.label, f.from], badFlows: [f.label] });
      if (!R.links.some(function (l) { return l.to === f.label; })) add('W1', 'warning', 'Nothing informs "' + f.label + '". What sets how fast it runs? This is fine if it is meant as an outside input.', { focus: [f.label], notes: [{ at: f.label, text: 'what sets its rate?' }] });
    });
    (d.stocks || []).forEach(function (s) {
      if (!R.flows.some(function (f) { return f.from === s.label || f.to === s.label; })) add('N8', 'error', 'Nothing fills or empties the stock "' + s.label + '", so it never changes.', { focus: [s.label], notes: [{ at: s.label, text: 'no flow in or out' }] });
    });
    (d.auxiliaries || []).forEach(function (a) {
      if (!R.links.some(function (l) { return l.from === a.label; })) add('W2', 'warning', '"' + a.label + '" affects nothing in your diagram.', { focus: [a.label], notes: [{ at: a.label, text: 'affects nothing' }] });
    });
    return out;
  }

  /* ---------- layer 3: mechanisms ---------- */
  const MECH = [
    { id: 'M1', weight: 'required', title: 'Deliveries take time', game: 'Cases you order take three weeks to reach your inventory. Until then they are on order.' },
    { id: 'M2', weight: 'required', title: 'Orders pile up while you wait', game: 'Each order adds to the cases you are waiting for.' },
    { id: 'M3', weight: 'required', title: 'Nothing you order is lost', game: 'When the wholesaler runs short, it sends what it can and keeps the rest on back order. Those cases still come, later.' },
    { id: 'M4', weight: 'required', title: 'You can ship only what you have', game: 'You can ship only the cases in your inventory. When it is empty, customer orders go unfilled.' },
    { id: 'M5', weight: 'important', title: 'Every case shipped fills an order', game: 'Each case that leaves your inventory fills one customer order.' },
    { id: 'M6', weight: 'required', title: 'Unfilled orders wait on the backlog', game: 'A customer order you cannot fill goes on your backlog. Customers never cancel: they wait for their cases.' },
    { id: 'M7', weight: 'required', title: 'The backlog is filled from inventory', game: 'What you ship each week depends on how many orders are waiting on the backlog and how many cases are in inventory. The orders waiting longest are filled first.' },
    { id: 'M8', weight: 'important', title: 'Demand comes from outside', game: 'You do not choose how many cases customers order: that is an input to the store.' },
    { id: 'M9', weight: 'required', title: 'Your cost adds up, and never falls', game: 'Each week, every case in inventory costs £0.50 and every case on backlog costs £1. The cost so far only ever grows.' },
    { id: 'M10', weight: 'required', title: 'Ordering costs nothing', game: 'Placing an order is free, and so are the cases. Only cases held and cases on backlog cost money.' },
    { id: 'O1', weight: 'optional', title: 'The delivery delay is shown', game: 'Deliveries take three weeks.' },
    { id: 'O2', weight: 'optional', title: 'The cost per case is shown', game: 'A case in inventory costs £0.50 a week; a case on backlog costs £1 a week.' }
  ];

  function mechanisms(d, mapIn) {
    const R = read(d), present = new Set(Object.keys(R.kind));
    const map = {}; Object.keys(mapIn || {}).forEach(function (l) { if (present.has(l)) map[l] = mapIn[l]; });
    const E = function (c) { return Object.keys(map).filter(function (l) { return map[l].indexOf(c) >= 0; }); };
    const flowsIn = function (c) { return E(c).filter(function (l) { return R.kind[l] === 'flow'; }); };
    const stocksIn = function (c) { return E(c).filter(function (l) { return R.kind[l] === 'stock'; }); };
    const F = function (l) { return R.flows.find(function (f) { return f.label === l; }); };
    const fills = function (f, s) { const x = F(f); return !!x && x.to === s; };
    const drains = function (f, s) { const x = F(f); return !!x && x.from === s; };
    const informs = function (a, b) { return !!chain(R, a, b); };
    const anyInf = function (as, bs) { return as.some(function (a) { return bs.some(function (b) { return informs(a, b); }); }); };
    const direct = function (as, b) { return R.links.filter(function (l) { return as.indexOf(l.from) >= 0 && l.to === b; }); };
    const uniq = function (a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); };
    const inv = stocksIn('C1'), onorder = stocksIn('C2'), backlog = stocksIn('C3'), cost = stocksIn('C4');
    const orders = flowsIn('C5'), deliv = flowsIn('C6'), incoming = flowsIn('C7'), filled = flowsIn('C8'), ship = flowsIn('C9'), costr = flowsIn('C10');
    const demand = E('C11'), limit = E('C12'), decision = E('C13'), dtime = E('C14'), hold = E('C15'), bcost = E('C16');
    const res = [];
    const put = function (m, pass, ev, hint, answer) {
      const def = MECH.find(function (x) { return x.id === m; });
      ev = ev || {}; ev.focus = uniq(ev.focus || []);
      res.push({ id: m, weight: def.weight, title: def.title, game: def.game, pass: !!pass, hint: pass ? '' : hint, answer: pass ? '' : answer, evidence: pass ? null : ev });
    };
    const first = function (a) { return a.length ? a[0] : null; };
    const q = function (a) { return a.map(function (t) { return '"' + t + '"'; }).join(' and '); };

    // M1 deliveries take time
    {
      const ok = onorder.length && deliv.some(function (f) { return onorder.some(function (s) { return drains(f, s); }) && inv.some(function (s) { return fills(f, s); }); });
      const shortcut = R.flows.filter(function (f) { return inv.indexOf(f.to) >= 0 && (orders.indexOf(f.label) >= 0 || deliv.indexOf(f.label) >= 0) && onorder.indexOf(f.from) < 0; }).map(function (f) { return f.label; });
      put('M1', ok, onorder.length
        ? { focus: onorder.concat(inv, deliv), notes: [{ at: first(onorder), text: 'how do these reach the inventory?' }] }
        : { focus: inv.concat(shortcut, orders), badFlows: shortcut, notes: [{ at: first(shortcut) || first(inv), text: shortcut.length ? 'arrives at once?' : 'where do cases come from?' }], whole: !inv.length },
        onorder.length ? 'Your cases on order never reach the inventory. What carries them there?'
          : shortcut.length ? 'In your diagram, ordered cases go straight into the inventory. In the game they take three weeks. Where are they in between?'
            : 'In the game, cases you order take three weeks to arrive. Where are they in your diagram while they are on their way?',
        onorder.length ? 'Add a flow from "' + first(onorder) + '" into "' + (first(inv) || 'the inventory') + '": the arrivals.'
          : 'Add a stock for cases ordered but not yet arrived. Your orders fill it, and an arrivals flow empties it into the inventory.');
    }
    // M2 orders pile up
    {
      const ok = orders.some(function (f) { return onorder.some(function (s) { return fills(f, s); }); });
      put('M2', ok, { focus: orders.concat(onorder), notes: [{ at: first(orders) || first(onorder), text: 'where do orders go?' }], whole: !orders.length && !onorder.length },
        'Where do your orders go before the cases arrive?',
        onorder.length ? 'Your orders flow should fill "' + first(onorder) + '".' : 'Orders should fill a stock of cases on order (see the previous point).');
    }
    // M3 nothing ordered is lost
    {
      const lost = R.flows.filter(function (f) { return onorder.indexOf(f.from) >= 0 && isEnd(f.to); }).map(function (f) { return f.label; });
      const limInf = anyInf(limit, deliv);
      const ok = onorder.length && limInf && !lost.length;
      const ghost = limit.length && deliv.length && !limInf ? [{ from: first(limit), to: first(deliv) }] : [];
      put('M3', ok, { focus: limit.concat(deliv, onorder, lost), badFlows: lost, ghost: ghost,
        notes: [lost.length ? { at: lost[0], text: 'are these cases lost?' } : !limit.length ? { at: first(deliv) || first(onorder), text: 'what limits this?' } : { at: first(limit), text: 'what does this limit?' }],
        whole: !onorder.length && !limit.length && !deliv.length },
        lost.length ? 'In your diagram, cases can leave the cases on order without arriving. In the game, nothing you order is lost.'
          : !onorder.length ? 'When the wholesaler runs short, where do the cases it could not send wait in your diagram?'
            : 'What decides how many of your cases on order can arrive, when the wholesaler runs short?',
        (lost.length ? 'Remove "' + lost[0] + '": cases on order only leave by arriving. ' : '') +
        (limit.length && deliv.length ? 'Link "' + first(limit) + '" to "' + first(deliv) + '": the wholesaler\'s capacity holds arrivals back, and the rest waits in the cases on order.' : 'Show the wholesaler\'s capacity as an input that informs the arrivals, so what it cannot send stays on order.'));
    }
    // M4 ship only what you have
    {
      const targets = ship.length ? ship : filled;
      const missing = targets.filter(function (t) { return !anyInf(inv, [t]); });
      const ok = inv.length && targets.length && !missing.length;
      put('M4', ok, { focus: inv.concat(targets), ghost: inv.length ? missing.map(function (t) { return { from: first(inv), to: t }; }) : [],
        good: [].concat.apply([], targets.map(function (t) { return direct(inv, t); })),
        notes: [{ at: first(missing) || first(inv), text: 'how many can be shipped?' }], whole: !inv.length || !targets.length },
        'What stops you shipping more cases than are in your inventory?',
        inv.length && missing.length ? 'Link "' + first(inv) + '" to ' + q(missing) + ': you can ship only what the inventory holds.' : 'Shipping needs to know what is in the inventory.');
    }
    // M5 every case shipped fills an order: the shipments and the orders filled are tied, one informing the other
    {
      const tied = function (a, b) { return a === b || informs(a, b) || informs(b, a); };
      const looseF = filled.filter(function (c) { return !ship.some(function (o) { return tied(o, c); }); });
      const looseS = ship.filter(function (o) { return !filled.some(function (c) { return tied(o, c); }); });
      const ok = ship.length && filled.length && !looseF.length && !looseS.length;
      const ghost = ship.length ? looseF.map(function (c) { return { from: first(ship), to: c }; }) : [];
      put('M5', ok, { focus: ship.concat(filled), ghost: ghost,
        notes: [{ at: first(looseF) || first(ship) || first(inv), text: 'tied to the cases shipped?' }], whole: !ship.length && !filled.length },
        !ship.length ? 'How do cases leave your inventory when customer orders are filled?'
          : !filled.length ? 'What happens to the backlog when cases are shipped?'
            : 'What ties the orders you fill to the cases leaving your inventory?',
        ship.length && looseF.length ? 'Link "' + first(ship) + '" to ' + q(looseF) + ': each case shipped fills an order.'
          : filled.length && looseS.length ? 'Link ' + q(looseS) + ' to "' + first(filled) + '": each case shipped fills an order.'
            : 'Show the cases leaving the inventory, tied to the orders filled.');
    }
    // M6 unfilled orders wait on the backlog: customers never cancel
    {
      const into = incoming.filter(function (f) { return backlog.some(function (s) { return fills(f, s); }); });
      const leaks = R.flows.filter(function (f) { return backlog.indexOf(f.from) >= 0 && filled.indexOf(f.label) < 0; }).map(function (f) { return f.label; });
      const ok = into.length && !leaks.length;
      put('M6', ok, { focus: backlog.concat(incoming, leaks), badFlows: leaks, notes: [{ at: first(leaks) || first(backlog) || first(incoming), text: leaks.length ? 'do they cancel?' : 'where do orders wait?' }], whole: !backlog.length && !incoming.length },
        leaks.length ? 'In your diagram, orders can leave the backlog without being filled. In the game, customers never cancel: they wait for their cases.'
          : backlog.length ? 'How do customer orders get onto your backlog?' : 'What happens, in your diagram, to customer orders you could not fill?',
        leaks.length ? 'Remove "' + leaks[0] + '", or make it the flow of orders filled.'
          : backlog.length ? 'Customer orders should flow into "' + first(backlog) + '".' : 'Add a stock of customer orders not yet filled (a backlog), filled by the incoming orders.');
    }
    // M7 the backlog is filled from inventory: what is shipped depends on the orders waiting
    {
      const cu = filled.filter(function (f) { return backlog.some(function (s) { return drains(f, s); }); });
      const t = first(cu), tgt = first(ship) || t;
      const bInf = !!t && anyInf(backlog, ship.concat(cu));
      const ok = t && bInf;
      const ghost = t && !bInf && backlog.length ? [{ from: first(backlog), to: tgt }] : [];
      const wrong = tgt ? R.links.filter(function (l) { return l.to === tgt && R.kind[l.from] === 'stock' && backlog.indexOf(l.from) < 0 && inv.indexOf(l.from) < 0; }) : [];
      put('M7', ok, { focus: backlog.concat(cu.length ? cu : filled, ship, wrong.map(function (l) { return l.from; })), ghost: ghost, bad: wrong,
        good: tgt ? direct(inv, tgt) : [],
        notes: [!t ? { at: first(backlog), text: 'how are these filled?' } : { at: first(backlog), text: 'how many are waiting?' }],
        whole: !backlog.length },
        !t ? 'How do orders leave your backlog once they are filled?'
          : 'Your "' + tgt + '" cannot tell how many orders are waiting.' + (wrong.length ? ' It reads "' + wrong[0].from + '" instead.' : '') + ' What would it need to know?',
        ghost.length ? ghost.map(function (g) { return 'Link "' + g.from + '" to "' + g.to + '".'; }).join(' ') + (wrong.length ? ' The link from "' + wrong[0].from + '" is not needed for this.' : '')
          : 'Add a flow out of the backlog, the orders filled, tied to the shipments, which are informed by the backlog and the inventory.');
    }
    // M8 demand comes from outside
    {
      const ok = anyInf(demand, incoming);
      put('M8', ok, { focus: demand.concat(incoming), ghost: demand.length && incoming.length ? [{ from: first(demand), to: first(incoming) }] : [],
        notes: [{ at: first(incoming) || first(demand), text: 'what sets how many orders come?' }], whole: !demand.length && !incoming.length },
        'What sets how many cases customers order each week?',
        demand.length && incoming.length ? 'Link "' + first(demand) + '" to "' + first(incoming) + '".' : 'Add customer demand as an outside input that informs the incoming orders.');
    }
    // M9 cost adds up and never falls
    {
      const cr = costr.filter(function (f) { return cost.some(function (s) { return fills(f, s); }); });
      const t = first(cr), falls = R.flows.filter(function (f) { return cost.indexOf(f.from) >= 0; }).map(function (f) { return f.label; });
      const iInf = t && anyInf(inv, [t]), bInf = t && anyInf(backlog, [t]);
      const ok = t && iInf && bInf && !falls.length;
      const ghost = [];
      if (t && !iInf && inv.length) ghost.push({ from: first(inv), to: t });
      if (t && !bInf && backlog.length) ghost.push({ from: first(backlog), to: t });
      put('M9', ok, { focus: cost.concat(cr.length ? cr : costr, inv, backlog, falls), ghost: ghost, badFlows: falls, good: t ? direct(inv.concat(backlog), t) : [],
        notes: [falls.length ? { at: falls[0], text: 'can cost fall?' } : { at: t || first(cost), text: 'what adds to the cost?' }], whole: !cost.length && !costr.length },
        falls.length ? 'In your diagram, the cost so far can go down. In the game it only ever grows.'
          : !t ? 'How does your cost grow each week?' : 'What adds to your cost each week?',
        (falls.length ? 'Remove "' + falls[0] + '". ' : '') + (ghost.length ? ghost.map(function (g) { return 'Link "' + g.from + '" to "' + g.to + '".'; }).join(' ') : !t ? 'Add a flow into the cost, informed by the inventory and the backlog.' : ''));
    }
    // M10 ordering costs nothing
    {
      const t = first(costr.length ? costr : []);
      const paths = t ? orders.concat(deliv).map(function (o) { return chain(R, o, t); }).filter(Boolean) : [];
      const bad = [].concat.apply([], paths);
      put('M10', t && !paths.length, { focus: orders.concat(deliv, costr), bad: bad, notes: [{ at: t || first(cost), text: t ? 'is ordering a cost?' : 'what adds to the cost?' }], whole: !t },
        t ? 'In your diagram, ordering adds to the cost. In this game, ordering and deliveries are free.' : 'First show how your cost is added each week.',
        bad.length ? 'Remove the link from "' + bad[0].from + '" toward "' + t + '": only cases held and cases on backlog cost money.' : 'Add a flow that adds to the cost each week.');
    }
    // optional
    put('O1', anyInf(dtime, deliv), { focus: deliv }, '', '');
    put('O2', hold.length && bcost.length && anyInf(hold, costr) && anyInf(bcost, costr), { focus: costr }, '', '');

    // the order decision: observed, never marked; nothing is said when the diagram has no order flow
    let decisionNote = null;
    const dec = first(decision);
    if (!orders.length) decisionNote = null;
    else if (dec && R.links.some(function (l) { return l.to === dec; })) {
      decisionNote = anyInf(onorder, [dec]) ? 'Your order decision takes the cases already on order into account. Most players forget them.'
        : 'Your order decision does not take the cases already on order into account. That is what most players of this game do, and it is why their orders swing.';
    } else if (!dec || !R.links.some(function (l) { return l.to === dec; })) {
      decisionNote = 'You treat the order decision as an input from outside the diagram, as the task allows.';
    }
    return { mechanisms: res, decisionNote: decisionNote };
  }

  /* Elements drawn as a different kind from the concept they were read as, and constants that
     something changes. K1: a stock drawn as a flow or auxiliary. K2: a rate drawn as a stock.
     K3: a constant drawn as a stock or a flow. K4: a constant with links into it. */
  function kindNotes(d, map) {
    const R = read(d), out = [];
    Object.keys(map || {}).forEach(function (l) {
      (map[l] || []).forEach(function (c) {
        const k = CONCEPT[c] && CONCEPT[c].kind, got = R.kind[l], name = CONCEPT[c] ? CONCEPT[c].name : '';
        if (k === 'stock' && got && got !== 'stock') out.push({ id: 'K1', element: l, text: '"' + l + '" is drawn as ' + (got === 'flow' ? 'a flow' : 'an auxiliary') + ', but the ' + name + ' accumulates: it is a stock.' });
        if (k === 'flow' && got === 'stock') out.push({ id: 'K2', element: l, text: '"' + l + '" is drawn as a stock, but ' + name + ' is a rate: a flow.' });
        if (k === 'constant' && (got === 'stock' || got === 'flow')) out.push({ id: 'K3', element: l, text: '"' + l + '" is drawn as ' + (got === 'flow' ? 'a flow' : 'a stock') + ', but the ' + name + ' is a constant: an auxiliary that nothing changes.' });
        if (k === 'constant' && got === 'auxiliary' && R.links.some(function (x) { return x.to === l; })) out.push({ id: 'K4', element: l, text: 'Links point into "' + l + '", but the ' + name + ' is a constant: nothing in the game changes it.' });
      });
    });
    return out.filter(function (n, i) { return out.findIndex(function (m) { return m.id === n.id && m.element === n.element; }) === i; });
  }

  /* How far the diagram is from the game: core concepts found. */
  function coreFound(map) {
    const core = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C8', 'C9', 'C10'];
    const got = new Set(); Object.keys(map || {}).forEach(function (l) { (map[l] || []).forEach(function (c) { got.add(c); }); });
    return core.filter(function (c) { return got.has(c); }).length;
  }

  function score(m) {
    const of = function (w) { const a = m.filter(function (x) { return x.weight === w; }); return { pass: a.filter(function (x) { return x.pass; }).length, of: a.length }; };
    return { required: of('required'), important: of('important'), optional: of('optional') };
  }

  return { CONCEPTS: CONCEPTS, CONCEPT: CONCEPT, MECH: MECH, notation: notation, mechanisms: mechanisms, kindNotes: kindNotes, coreFound: coreFound, score: score, read: read, unique: unique, base: base, shown: shown };
})();
if (typeof module !== 'undefined') module.exports = Marking;
