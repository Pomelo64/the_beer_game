/* The answer keys the AI marks against, one per game.

   Shape of a key:
     status     'author' (the course's own key) or 'provisional'
     source     where the key comes from
     game       how the game works, in words (for the AI that reads the learner's diagram)
     task       what the learner is asked to draw (shown on screen)
     scope      what the diagram should cover (for the AI)
     reference  the reference stock-and-flow diagram, in the canvas's JSON format
     inputs     what the reference treats as outside inputs. A learner may model
                any of these instead; that is not an error
     items      what the marking checks, derived from the reference. id: short and
                unique; kind: stock | flow | auxiliary | link; what: the element's
                role, in words; names: names a learner might use (examples, not a
                closed list); level: required | important | optional
     variants   other structures to accept as correct

   The word-of-mouth game has no key yet (null): the learner can draw and record,
   but the diagram cannot be marked. */
const KEYS = {
  plain: {
    status: 'author',
    source: 'The authors\' reference diagram of the retailer in the Beer Game as Sterman (1989) describes it (13 December 2026): ' +
      'a backlog of customer orders, the cases on order, the inventory and the total cost, with three optional constants.',
    // how the game works, as the player is told it on screen; given to the AI that reads the learner's diagram
    game: 'The learner plays the retailer in a one-player version of the Beer Game (factory, distributor, wholesaler, retailer). Each week customers order cases of beer, one case each. ' +
      'The retailer ships cases to them from its inventory and orders more cases from its wholesaler. The wholesaler gets the order at once and says what it can send; ' +
      'the cases reach the retailer three weeks after it ordered them. When the wholesaler runs short it sends what it can and keeps the rest on back order, to send later: nothing ordered is lost. ' +
      'A customer order the retailer cannot fill goes on its backlog. Customers never cancel: they wait, and the backlog is filled first when cases arrive. ' +
      'Each week every case in inventory costs £0.50 and every case on backlog costs £1. These are the only costs: ordering and the cases themselves are free. ' +
      'The player\'s one decision each week is how many cases to order, and the goal is to keep the total cost low.',
    task: 'Draw a stock-and-flow diagram of your store that shows how the game works: how cases reach your inventory and leave it, ' +
      'what happens to customer orders you cannot fill, and what your cost depends on. Your orders can come from outside the diagram, as an input. ' +
      'Name things in your own words. No equations are needed.',
    scope: 'One position in the chain: the retailer, as the game works. The player\'s ordering decision, customer demand and the wholesaler\'s ' +
      'ability to deliver are inputs from outside the diagram. Structure only, no equations.',
    reference: {
      stocks: [
        { label: 'backlog', x: 880, y: 80 }, { label: 'cases on order', x: 380, y: 330 }, { label: 'inventory', x: 700, y: 330 }, { label: 'total cost', x: 1520, y: 560 }],
      auxiliaries: [
        { label: 'customer demand', x: 680, y: -50 }, { label: 'order decision', x: 230, y: 460 }, { label: 'wholesaler\'s capacity', x: 540, y: 460 },
        { label: 'delivery delay', x: 540, y: 200 }, { label: 'holding cost per case', x: 1200, y: 710 }, { label: 'backlog cost per case', x: 1420, y: 710 }],
      clouds: [
        { label: 'cloud', x: 480, y: 80 }, { label: 'cloud', x: 1280, y: 80 }, { label: 'cloud', x: 80, y: 330 }, { label: 'cloud', x: 1010, y: 330 }, { label: 'cloud', x: 1100, y: 560 }],
      flows: [
        { label: 'incoming orders', from: 'cloud', to: 'backlog', from_xy: [480, 80], to_xy: [880, 80], valve_xy: [680, 80] },
        { label: 'orders filled', from: 'backlog', to: 'cloud', from_xy: [880, 80], to_xy: [1280, 80], valve_xy: [1080, 80] },
        { label: 'orders placed', from: 'cloud', to: 'cases on order', from_xy: [80, 330], to_xy: [380, 330], valve_xy: [230, 330] },
        { label: 'arrivals', from: 'cases on order', to: 'inventory', from_xy: [380, 330], to_xy: [700, 330], valve_xy: [540, 330] },
        { label: 'shipments', from: 'inventory', to: 'cloud', from_xy: [700, 330], to_xy: [1010, 330], valve_xy: [855, 330] },
        { label: 'cost per week', from: 'cloud', to: 'total cost', from_xy: [1100, 560], to_xy: [1520, 560], valve_xy: [1310, 560] }],
      connectors: [
        { from: 'customer demand', to: 'incoming orders' },
        { from: 'order decision', to: 'orders placed' },
        { from: 'wholesaler\'s capacity', to: 'arrivals' }, { from: 'cases on order', to: 'arrivals' }, { from: 'delivery delay', to: 'arrivals' },
        { from: 'inventory', to: 'shipments' }, { from: 'backlog', to: 'shipments' }, { from: 'shipments', to: 'orders filled' },
        { from: 'inventory', to: 'cost per week' }, { from: 'backlog', to: 'cost per week' },
        { from: 'holding cost per case', to: 'cost per week' }, { from: 'backlog cost per case', to: 'cost per week' }],
      junctions: []
    },
    inputs: ['order decision (how many cases to order)', 'customer demand (how many cases customers order each week)', 'wholesaler\'s capacity (what the wholesaler can send)'],
    items: [
      { id: 'S1', kind: 'stock', what: 'inventory: cases on hand', names: ['stock', 'cases in stock', 'store inventory'], level: 'required' },
      { id: 'S2', kind: 'stock', what: 'backlog: customer orders received and not yet filled (customers waiting for a case)', names: ['unfilled orders', 'customers waiting', 'cases owed', 'order backlog'], level: 'required' },
      { id: 'S3', kind: 'stock', what: 'cases on order: cases ordered but not yet arrived, including any the wholesaler holds on back order (the supply line)', names: ['on order', 'supply line', 'in transit', 'cases on the way'], level: 'required' },
      { id: 'S4', kind: 'stock', what: 'total cost: the cost so far', names: ['cumulative cost', 'cost so far'], level: 'required' },
      { id: 'F1', kind: 'flow', what: 'orders placed: fills the cases on order (S3)', names: ['orders', 'ordering', 'order rate'], level: 'required' },
      { id: 'F2', kind: 'flow', what: 'arrivals: drains the cases on order (S3) into the inventory (S1)', names: ['deliveries', 'receiving', 'acquisition'], level: 'required' },
      { id: 'F3', kind: 'flow', what: 'incoming orders: customer orders arriving (fills S2)', names: ['new orders', 'customer orders', 'order rate of customers'], level: 'required' },
      { id: 'F4', kind: 'flow', what: 'orders filled: customer orders filled (drains S2)', names: ['order fulfilment', 'orders delivered', 'deliveries to customers'], level: 'required' },
      { id: 'F5', kind: 'flow', what: 'shipments: cases leaving the inventory to customers (drains S1); every case shipped fills one order', names: ['sales', 'cases shipped', 'cases out'], level: 'required' },
      { id: 'F6', kind: 'flow', what: 'cost per week: the cost added each week (fills S4)', names: ['weekly cost', 'cost rate', 'cost increase'], level: 'required' },
      { id: 'A1', kind: 'auxiliary', what: 'customer demand: how many cases customers order each week (an outside input)', names: ['demand', 'demand pattern'], level: 'important' },
      { id: 'A2', kind: 'auxiliary', what: 'wholesaler\'s capacity: what the wholesaler can send (an outside input)', names: ['wholesaler stock', 'supplier capacity'], level: 'important' },
      { id: 'A3', kind: 'auxiliary', what: 'order decision: how many cases to order (an outside input)', names: ['player decision', 'my order'], level: 'important' },
      { id: 'L1', kind: 'link', what: 'order decision (A3) informs the orders placed (F1)', level: 'important' },
      { id: 'L2', kind: 'link', what: 'cases on order (S3) inform the arrivals (F2)', level: 'required' },
      { id: 'L3', kind: 'link', what: 'wholesaler\'s capacity (A2) informs the arrivals (F2): it limits what arrives, and the rest stays in S3', level: 'required' },
      { id: 'L4', kind: 'link', what: 'customer demand (A1) informs the incoming orders (F3)', level: 'important' },
      { id: 'L5', kind: 'link', what: 'inventory (S1) informs the shipments (F5): you can ship only what you have', level: 'required' },
      { id: 'L6', kind: 'link', what: 'backlog (S2) informs the shipments (F5): you ship what customers have ordered', level: 'required' },
      { id: 'L7', kind: 'link', what: 'shipments (F5) inform the orders filled (F4): each case shipped fills an order', level: 'important' },
      { id: 'L8', kind: 'link', what: 'inventory (S1) informs the cost per week (F6): each case in inventory costs £0.50 a week', level: 'required' },
      { id: 'L9', kind: 'link', what: 'backlog (S2) informs the cost per week (F6): each case on backlog costs £1 a week', level: 'required' },
      { id: 'O1', kind: 'auxiliary', what: 'delivery delay: the three weeks a delivery takes, informing the arrivals (F2)', names: ['delivery time', 'lead time'], level: 'optional' },
      { id: 'O2', kind: 'auxiliary', what: 'holding cost per case: £0.50 a week, informing the cost per week (F6)', names: ['inventory cost per case', 'storage cost'], level: 'optional' },
      { id: 'O3', kind: 'auxiliary', what: 'backlog cost per case: £1 a week, informing the cost per week (F6)', names: ['penalty per case', 'cost per case owed'], level: 'optional' }
    ],
    variants: [
      'The cases on order (S3) may be drawn as two or more stocks in a row (for example "on back order at the wholesaler" and "in transit"), with flows between them. This counts as S3, F2 and L2; the capacity limit (L3) then acts on the flow out of the first of them.',
      'The tie between shipments (F5) and orders filled (F4) may be drawn the other way: orders filled informed by the inventory and the backlog, and the shipments informed by the orders filled. This counts as L5, L6 and L7.',
      'The incoming orders (F3) may also inform the shipments (F5), since this week\'s orders can be filled this week. This is correct.',
      'The three constants (O1-O3) are welcome, not required. Costs written into the cost per week without them are correct.',
      'A learner may model the player\'s decision instead of treating it as an input, for example with links from the inventory, the backlog or the cases on order into it. This is not an error and is not marked: comment on it as an extra. Leaving out a link from the cases on order (S3) to such a decision is what most players of this game do, so if they model a decision without it, say so as an observation, not a fault.'
    ]
  },
  wom: null
};
if (typeof module !== 'undefined') module.exports = KEYS;
